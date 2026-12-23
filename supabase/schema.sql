-- نور: قاعدة البيانات. ينفذ مرة وحدة، وينعاد بدون ضرر.
-- الجداول مقفولة على الكل (RLS بدون أي سماح)، والوصول بس من الدوال تحت.
create table if not exists public.members (uid uuid primary key references auth.users(id) on delete cascade, role text not null check (role in ('owner','member','pending','blocked')), email text, at timestamptz not null default now());
create unique index if not exists one_owner on public.members ((role)) where role = 'owner';
create sequence if not exists public.rev;
create table if not exists public.items (uid uuid not null references public.members(uid) on delete cascade, k text not null check (length(k) <= 200), v jsonb, t bigint not null, rev bigint not null, primary key (uid, k));
create index if not exists items_rev on public.items (uid, rev);
create table if not exists public.shared (k text primary key check (length(k) <= 200), v jsonb, t bigint not null, rev bigint not null);
create index if not exists shared_rev on public.shared (rev);
create table if not exists public.subs (endpoint text primary key, uid uuid not null references public.members(uid) on delete cascade, p256dh text not null, auth text not null, at timestamptz not null default now());
create table if not exists public.reminders (uid uuid not null references public.members(uid) on delete cascade, id text not null, due timestamptz not null, title text not null, body text not null default '', url text not null default '/', sent boolean not null default false, primary key (uid, id));
create index if not exists reminders_due on public.reminders (due) where not sent;
alter table public.members enable row level security; alter table public.items enable row level security; alter table public.shared enable row level security; alter table public.subs enable row level security; alter table public.reminders enable row level security;
revoke all on public.members, public.items, public.shared, public.subs, public.reminders from anon, authenticated; revoke all on sequence public.rev from anon, authenticated;

-- أول واحد يسجل يصير صاحب البرنامج، والي بعده ينتظر موافقته
create or replace function public.my_role() returns text language plpgsql security definer set search_path = '' as $$
declare r text; me uuid := auth.uid();
begin
  if me is null then raise exception 'no user' using errcode = '28000'; end if;
  select role into r from public.members where uid = me; if r is not null then return r; end if;
  perform pg_advisory_xact_lock(7001);
  insert into public.members (uid, role, email) values (me, case when exists (select 1 from public.members where role = 'owner') then 'pending' else 'owner' end, (select email from auth.users where id = me)) on conflict (uid) do nothing;
  select role into r from public.members where uid = me; return r;
end $$;

create or replace function public.sync(p_rows jsonb, p_since bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); r text := public.my_role(); x record; cur bigint; out jsonb; n int; lim constant int := 1500; cap bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint + 86400000;
begin
  if r not in ('owner','member') then return jsonb_build_object('role', case when r = 'blocked' then 'pending' else r end, 'rows', '[]'::jsonb, 'cur', 0, 'more', false); end if;
  if jsonb_array_length(coalesce(p_rows, '[]')) > 1000 then raise exception 'too many rows'; end if;
  perform pg_advisory_xact_lock(7001);                                   -- ترتيب rev يطابق ترتيب الحفظ
  for x in select e->>'k' as k, nullif(e->'v', 'null'::jsonb) as v, least((e->>'t')::bigint, cap) as t from jsonb_array_elements(coalesce(p_rows, '[]')) e loop
    if x.k is null or x.k like 'l/%' or pg_column_size(x.v) > 200000 then continue; end if;
    if x.k like 's/%' then
      if r = 'owner' then insert into public.shared as s (k, v, t, rev) values (x.k, x.v, x.t, nextval('public.rev')) on conflict (k) do update set v = excluded.v, t = excluded.t, rev = excluded.rev where s.t < excluded.t; end if;
    else insert into public.items as i (uid, k, v, t, rev) values (me, x.k, x.v, x.t, nextval('public.rev')) on conflict (uid, k) do update set v = excluded.v, t = excluded.t, rev = excluded.rev where i.t < excluded.t; end if;
  end loop;
  with a as (select k, v, t, rev from public.items where uid = me and rev > p_since union all select k, v, t, rev from public.shared where rev > p_since order by rev limit lim)
    select count(*), max(rev), coalesce(jsonb_agg(jsonb_build_object('k', k, 'v', v, 't', t) order by rev), '[]') into n, cur, out from a;
  return jsonb_build_object('role', r, 'rows', out, 'cur', coalesce(cur, p_since), 'more', n = lim) || case when r = 'owner' then jsonb_build_object('members', (select coalesce(jsonb_agg(jsonb_build_object('uid', uid, 'role', role, 'email', email) order by at), '[]') from public.members)) else '{}'::jsonb end;
end $$;

create or replace function public.set_role(p_uid uuid, p_role text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.my_role() <> 'owner' then raise exception 'owner only' using errcode = '42501'; end if;
  if p_uid = auth.uid() or p_role not in ('member','blocked') then raise exception 'bad role'; end if;
  update public.members set role = p_role where uid = p_uid and role <> 'owner'; if p_role = 'blocked' then delete from public.subs where uid = p_uid; delete from public.reminders where uid = p_uid; end if;
end $$;

-- التنبيهات: الجهاز يحسب مواعيد الشهر الجاي ويرسلها، والخادم يرسل بوقتها
create or replace function public.push_on(p_endpoint text, p_p256dh text, p_auth text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.my_role() not in ('owner','member') then raise exception 'not allowed' using errcode = '42501'; end if;
  if p_endpoint !~ '^https://([a-z0-9-]+\.)*(googleapis\.com|push\.apple\.com|mozilla\.com|windows\.com)/' or length(p_endpoint) > 1000 then raise exception 'bad endpoint'; end if;
  insert into public.subs (endpoint, uid, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth) on conflict (endpoint) do update set uid = excluded.uid, p256dh = excluded.p256dh, auth = excluded.auth, at = now();
end $$;
create or replace function public.push_off(p_endpoint text) returns void language sql security definer set search_path = '' as $$ delete from public.subs where endpoint = p_endpoint and uid = auth.uid() $$;
create or replace function public.plan(p_rows jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.my_role() not in ('owner','member') then raise exception 'not allowed' using errcode = '42501'; end if;
  if jsonb_array_length(p_rows) > 400 then raise exception 'too many'; end if;
  delete from public.reminders where uid = auth.uid() and (due > now() or due < now() - interval '3 days');
  insert into public.reminders (uid, id, due, title, body, url) select auth.uid(), left(e->>'id', 80), (e->>'due')::timestamptz, left(e->>'title', 120), left(coalesce(e->>'body', ''), 300), left(coalesce(e->>'url', '/'), 200) from jsonb_array_elements(p_rows) e where (e->>'due')::timestamptz > now() on conflict (uid, id) do nothing;
end $$;
-- ياخذ المستحق ويعلمه مرسل بنفس اللحظة، فما ينرسل مرتين. حق الخادم بس.
create or replace function public.take_due() returns table (endpoint text, p256dh text, auth text, id text, title text, body text, url text) language sql security definer set search_path = '' as $$
  with d as (update public.reminders r set sent = true where not r.sent and r.due <= now() returning r.*) select s.endpoint, s.p256dh, s.auth, d.id, d.title, d.body, d.url from d join public.subs s on s.uid = d.uid where d.due > now() - interval '45 minutes'
$$;

create or replace function public.is_in() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.members where uid = auth.uid() and role in ('owner','member')) $$;
create or replace function public.is_owner() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.members where uid = auth.uid() and role = 'owner') $$;
revoke all on function public.my_role(), public.sync(jsonb, bigint), public.set_role(uuid, text), public.push_on(text, text, text), public.push_off(text), public.plan(jsonb), public.take_due(), public.is_in(), public.is_owner() from public, anon, authenticated;
grant execute on function public.my_role(), public.sync(jsonb, bigint), public.set_role(uuid, text), public.push_on(text, text, text), public.push_off(text), public.plan(jsonb), public.is_in(), public.is_owner() to authenticated;
grant execute on function public.take_due() to service_role;

-- الكتب: مخزن خاص. المشترك يشوفونه الاثنين ويعدله صاحب البرنامج بس، وكل واحد له مجلد.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('books', 'books', false, 52428800, array['application/pdf']) on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "noor read" on storage.objects; drop policy if exists "noor add" on storage.objects; drop policy if exists "noor edit" on storage.objects; drop policy if exists "noor drop" on storage.objects;
create policy "noor read" on storage.objects for select to authenticated using (bucket_id = 'books' and (select public.is_in()) and (storage.foldername(name))[1] in ('shared', (select auth.uid())::text));
create policy "noor add" on storage.objects for insert to authenticated with check (bucket_id = 'books' and (((storage.foldername(name))[1] = 'shared' and (select public.is_owner())) or ((storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_in()))));
create policy "noor edit" on storage.objects for update to authenticated using (bucket_id = 'books' and (((storage.foldername(name))[1] = 'shared' and (select public.is_owner())) or ((storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_in())))) with check (bucket_id = 'books' and (((storage.foldername(name))[1] = 'shared' and (select public.is_owner())) or ((storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_in()))));
create policy "noor drop" on storage.objects for delete to authenticated using (bucket_id = 'books' and (((storage.foldername(name))[1] = 'shared' and (select public.is_owner())) or ((storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_in()))));
grant select, delete on public.subs to service_role;
