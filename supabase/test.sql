-- تجربة محلية: يقلد جداول Supabase ويجرب كل صلاحية. شغله: test/db.sh
\set ON_ERROR_STOP on
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage; grant usage on schema auth, storage, public to anon, authenticated, service_role;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$; grant execute on function auth.uid() to public;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]); create table storage.objects (id serial, bucket_id text, name text); alter table storage.objects enable row level security; grant all on storage.objects to authenticated, anon; grant usage on sequence storage.objects_id_seq to authenticated, anon;
create function storage.foldername(t text) returns text[] language sql immutable as $$ select (string_to_array(t, '/'))[1:array_length(string_to_array(t, '/'), 1) - 1] $$;
\ir schema.sql
\ir schema.sql
insert into auth.users values ('00000000-0000-0000-0000-00000000000a', 'a@x'), ('00000000-0000-0000-0000-00000000000b', 'b@x'), ('00000000-0000-0000-0000-00000000000c', 'c@x');
create function pg_temp.ok(c boolean, m text) returns void language plpgsql as $$ begin if c is not true then raise exception 'FAIL %', m; end if; raise notice 'ok %', m; end $$;
create function pg_temp.fails(q text, m text) returns void language plpgsql as $$ begin begin execute q; exception when others then raise notice 'ok % (%)', m, sqlerrm; return; end; raise exception 'FAIL % did not fail', m; end $$; grant execute on all functions in schema pg_temp to public; select 'grant usage on schema ' || nspname || ' to public' from pg_namespace where oid = pg_my_temp_schema() \gexec
set role authenticated;
select pg_temp.fails('select public.sync(''[]'', 0)', 'no user');
set request.uid = '00000000-0000-0000-0000-00000000000a';
select pg_temp.ok(public.sync('[{"k":"s/start/1448-8","v":"2027-01-10","t":100},{"k":"c/2026-12-23/x/d1","v":5,"t":100},{"k":"l/auth","v":"secret","t":1}]', 0)->>'role' = 'owner', 'first is owner');
select pg_temp.ok(jsonb_array_length(public.sync('[]', 0)->'rows') = 2, 'local keys never stored');
select pg_temp.ok((public.sync('[{"k":"c/2026-12-23/x/d1","v":3,"t":50}]', 0)->'rows') @> '[{"k":"c/2026-12-23/x/d1","v":5}]', 'older write ignored');
select pg_temp.ok((public.sync('[{"k":"c/2026-12-23/x/d1","v":null,"t":200}]', 0)->'rows') @> '[{"k":"c/2026-12-23/x/d1","v":null}]', 'delete travels');
select pg_temp.ok(jsonb_array_length(public.sync('[]', (public.sync('[]', 0)->>'cur')::bigint)->'rows') = 0, 'cursor moves');
set request.uid = '00000000-0000-0000-0000-00000000000b';
select pg_temp.ok(public.sync('[{"k":"c/1/x/d","v":1,"t":1}]', 0) @> '{"role":"pending","rows":[]}', 'second waits');
select pg_temp.fails('select public.set_role(auth.uid(), ''member'')', 'pending cannot approve self'); select pg_temp.fails('select public.push_on(''https://fcm.googleapis.com/x'',''a'',''b'')', 'pending has no push');
insert into storage.objects (bucket_id, name) select 'books', 'x' where false; select pg_temp.fails('insert into storage.objects (bucket_id, name) values (''books'', ''00000000-0000-0000-0000-00000000000b/a.pdf'')', 'pending cannot upload');
set request.uid = '00000000-0000-0000-0000-00000000000a'; select public.set_role('00000000-0000-0000-0000-00000000000b', 'member'); insert into storage.objects (bucket_id, name) values ('books', 'shared/maf.pdf'); select pg_temp.ok(jsonb_array_length(public.sync('[]', 0)->'members') = 2, 'owner sees members');
set request.uid = '00000000-0000-0000-0000-00000000000b';
select pg_temp.ok(public.sync('[{"k":"s/start/1448-8","v":"2027-01-09","t":999},{"k":"s/act/z","v":{},"t":999},{"k":"c/2026-12-23/x/d2","v":7,"t":100}]', 0)->'rows' @> '[{"k":"s/start/1448-8","v":"2027-01-10"},{"k":"c/2026-12-23/x/d2","v":7}]', 'member sees shared, cannot change it');
select pg_temp.ok(not (public.sync('[]', 0)->'rows' @> '[{"k":"c/2026-12-23/x/d1"}]') and not (public.sync('[]', 0)->'rows' @> '[{"k":"s/act/z"}]') and public.sync('[]', 0)->'members' is null, 'member does not see owner ticks');
select pg_temp.ok((select count(*) from storage.objects) = 1, 'member reads shared book'); select pg_temp.fails('insert into storage.objects (bucket_id, name) values (''books'', ''shared/z.pdf'')', 'member cannot add shared'); insert into storage.objects (bucket_id, name) values ('books', '00000000-0000-0000-0000-00000000000b/a.pdf');
delete from storage.objects where name = 'shared/maf.pdf'; select pg_temp.fails('select public.set_role(''00000000-0000-0000-0000-00000000000a'', ''blocked'')', 'member cannot change roles'); select pg_temp.fails('select * from public.items', 'tables closed'); select pg_temp.fails('select * from public.shared', 'shared closed'); select pg_temp.fails('select * from public.members', 'members closed'); select pg_temp.fails('select * from public.take_due()', 'take_due is server only');
select public.push_on('https://fcm.googleapis.com/fcm/send/abc', 'k', 'a'); select pg_temp.fails('select public.push_on(''https://evil.example/x'',''a'',''b'')', 'only real push hosts'); select pg_temp.fails('select public.push_on(''https://evil.example/fcm.googleapis.com/'',''a'',''b'')', 'host must match');
select public.plan(jsonb_build_array(jsonb_build_object('id', 'a', 'due', now() + interval '1 second', 'title', 'تذكير'), jsonb_build_object('id', 'b', 'due', now() + interval '3 days', 'title', 'بعدين'), jsonb_build_object('id', 'c', 'due', now() - interval '1 day', 'title', 'قديم')));
set request.uid = '00000000-0000-0000-0000-00000000000a'; select pg_temp.ok((select count(*) from storage.objects) = 1, 'owner does not see member folder, shared survived');
set request.uid = '00000000-0000-0000-0000-00000000000c'; select pg_temp.ok((select count(*) from storage.objects) = 0, 'stranger sees no books'); select pg_temp.ok(public.sync('[]', 0) @> '{"role":"pending"}', 'stranger pending');
reset role; set role anon; select pg_temp.fails('select public.sync(''[]'', 0)', 'anon closed'); reset role; select pg_sleep(1.2); set role service_role;
select pg_temp.ok((select count(*) from public.take_due()) = 1, 'due once'); select pg_temp.ok((select count(*) from public.take_due()) = 0, 'never twice');
reset role; select 'db ok' as result;
