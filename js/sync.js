// المزامنة مع Supabase: الجهاز يحفظ أول، وبعدين يوصل التغييرات ويجيب الجديد
import * as S from './store.js'; import { CFG } from './config.js'; import { setCloud, hasFile } from './library.js'; import * as A from './acts.js';
export const cloud = () => !!CFG.url; let state = 'off', last = 0, busy = null, subs = new Set(), again = false; export const status = () => ({ state, last, user: S.get('l/auth')?.email, role: S.get('l/role'), members: S.get('l/members', []) }); export const onStatus = f => subs.add(f); const say = s => { state = s; for (const f of subs) f(s); };
const J = { 'content-type': 'application/json', apikey: CFG.key };
class Err extends Error { constructor(m, st) { super(m); this.status = st; } }
async function call(path, { method = 'POST', body, auth = true, raw, headers } = {}) { const h = { ...J, ...headers }; if (auth) h.authorization = 'Bearer ' + await token(); const r = await fetch(CFG.url + path, { method, headers: h, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)) }); if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Err(e.error_code || e.msg || e.message || e.error_description || String(r.status), r.status); } return r; }
let refreshing = null;
async function token() { const a = S.get('l/auth'); if (!a) throw new Err('no-auth', 401); if (a.exp - Date.now() > 60000) return a.at; refreshing ??= call('/auth/v1/token?grant_type=refresh_token', { auth: false, body: { refresh_token: a.rt } }).then(r => r.json()).then(keep).catch(e => { if (e.status === 400 || e.status === 401 || e.status === 403) { S.del('l/auth'); say('out'); } throw e; }).finally(() => { refreshing = null; }); return (await refreshing).at; }
const keep = d => { const a = { at: d.access_token, rt: d.refresh_token, exp: Date.now() + d.expires_in * 1000, id: d.user.id, email: d.user.email }; S.set('l/auth', a); return a; };
const MSG = { invalid_credentials: 'الإيميل أو كلمة السر غلط', user_already_exists: 'هالإيميل مسجل، ادخل فيه', email_exists: 'هالإيميل مسجل، ادخل فيه', weak_password: 'كلمة السر قصيرة، خلها ٨ حروف أو أكثر', signup_disabled: 'التسجيل مسكر', email_address_invalid: 'الإيميل مو صحيح', validation_failed: 'تأكد من الإيميل وكلمة السر', email_not_confirmed: 'لازم تأكد الإيميل من الرسالة الي وصلتك', over_request_rate_limit: 'حاولت وايد، اصبر دقيقة' };
export const explain = e => MSG[e.message] || (e.status ? 'صار خطأ، جرب مرة ثانية' : 'ما في نت');
export async function enter(email, pass, isNew) {
  const prev = S.get('l/uid'), d = await (await call(isNew ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', { auth: false, body: { email, password: pass } })).json(); if (!d.access_token) throw new Err('email_not_confirmed', 400);
  if (prev && prev !== d.user.id) await S.wipe().then(() => S.set('l/dev', Math.random().toString(36).slice(2, 8))); keep(d); S.set('l/uid', d.user.id); if (!prev || prev !== d.user.id) { S.set('l/cur', 0); } await sync();
}
export async function leave() { await sync().catch(() => {}); try { await call('/auth/v1/logout?scope=local', {}); } catch {} S.del('l/auth'); say('out'); }

// ---------- تبادل: نرسل الي تغير، ونجيب الي تغير من آخر مرة
export function sync() { if (!cloud() || !S.get('l/auth')) return Promise.resolve(); if (busy) { again = true; return busy; } busy = run().finally(() => { busy = null; if (again) { again = false; soon(); } }); return busy; }
// أول مرة يدخل فيها الشخص الثاني: نشيل أي أعمال أو ترتيب انسوى بجهازه قبل، وياخذ شغل صاحب البرنامج كامل من الأول
function fresh() { S.forget('o/'); const o = S.forget('s/').filter(r => r.v != null); S.set('l/shr0', o); S.set('l/cur', 0); S.set('l/shr', 1); }
// والكتب الي رفعها بجهازه قبل الموافقة تصير كتبه هو
function books0() { const o = S.get('l/shr0'); if (!o || S.get('l/role') !== 'member') return; for (const r of o) { const id = r.k.startsWith('s/book/') && r.k.slice(7); if (id && !S.get('mb/' + id)) S.set('mb/' + id, { ...r.v, up: undefined }); } S.set('l/shr0', o.filter(r => !r.k.startsWith('s/book/'))); }
// تثبيت صاحب البرنامج مع شغله، يوصل للباجي لمن يوصّله
function ownPins() { for (const [id, v] of S.list('pin/')) { if (v) A.setOwn('pin/' + id, 1); S.del('pin/' + id); } }
// النسخ القديمة كانت تحط كتب صاحب البرنامج وترتيبها وفهارسها بالمشترك فتوصل للكل. هني تنتقل لحسابه بس، وتختفي من عند الباجي
// sh: الملف للحين بمجلد المشترك، وbring تنقله
function privy() {
  for (const [id, b] of S.list('s/book/')) { if (!S.get('mb/' + id)) S.set('mb/' + id, b.up ? { ...b, sh: 1 } : b); S.del('s/book/' + id); }
  for (const [k, v] of S.list('s/idx/')) { if (!S.get('idx/' + k)) S.set('idx/' + k, v); S.del('s/idx/' + k); }
  for (const k of ['books', 'secs']) { const v = A.own('ord/' + k); if (v && !S.get('ord/' + k)) S.set('ord/' + k, v); S.del('o/ord/' + k); S.del('s/ord/' + k); }
}
// وإذا ما في حساب للحين، الي بالجهاز كله حق صاحبه
export function local() { if (S.get('l/uid') && S.get('l/role') !== 'pending') return; for (const { k, v } of S.forget('s/book/')) { const id = k.slice(7); if (v && !S.get('mb/' + id)) S.set('mb/' + id, { ...v, up: undefined }); } }
async function run() {
  if (!navigator.onLine) return say('wait'); say('busy');
  try {
    const own = S.get('l/role') !== 'member' && S.get('l/role') !== 'pending'; let more = true, n = 0;
    while (more && n++ < 80) {
      const rows = S.dirty().filter(r => own || !S.isOwners(r.k)).slice(0, 400), r = await (await call('/rest/v1/rpc/sync', { body: { p_rows: rows.map(({ k, v, t }) => ({ k, v, t })), p_since: S.get('l/cur', 0) } })).json(); S.set('l/role', r.role); if (r.role === 'pending') { say('pending'); return; }
      if (r.role === 'member' && !S.get('l/shr')) { fresh(); more = true; continue; }
      S.clean(rows); S.apply(r.rows, r.role === 'member'); S.set('l/cur', r.cur); if (r.members) S.set('l/members', r.members); more = r.more || S.dirty().some(x => own || !S.isOwners(x.k)) && rows.length === 400; if (rows.length && !r.more && S.dirty().length && rows.length < 400) more = false;
    }
    if (S.get('l/role') === 'owner') { ownPins(); privy(); } else books0();
    last = Date.now(); say('ok'); plans?.(); uploadAll();
  } catch (e) { console.warn('sync', e); say(e.status === 401 ? 'out' : navigator.onLine ? 'err' : 'wait'); }
}
let tm = 0; const soon = (ms = 1500) => { clearTimeout(tm); tm = setTimeout(sync, ms); };
let plans = null; export const setPlans = f => { plans = f; };
export const approve = async (uid, role) => { await call('/rest/v1/rpc/set_role', { body: { p_uid: uid, p_role: role } }); await sync(); };
export const rpc = async (f, body) => (await call('/rest/v1/rpc/' + f, { body })).text();

// ---------- ملفات الكتب
// كل ملف بمجلد صاحبه. الي للحين ما انتقل من المشترك يجي من هناك
const mine = id => `${S.get('l/auth').id}/${id}.pdf`, old = id => `shared/${id}.pdf`, was = id => S.get('l/role') === 'owner' && (S.get('mb/' + id)?.sh || !S.get('mb/' + id));
const ready = () => cloud() && !!S.get('l/auth') && S.get('l/role') !== 'pending';
// الرفع واحد واحد، والي ينقطع يكمل بروحه مع المزامنة الجاية (وننتظر أكثر كل ما فشل)
const MAX = 50 * 1024 * 1024, tryAt = new Map(); let upq = null;
const waiting = (k, b) => ready() && !b.up && !b.big && !S.isShared(k);
const next = () => S.list('mb/').map(([id, b]) => ['mb/' + id, id, b]).find(([k, id, b]) => waiting(k, b) && hasFile(id) && (tryAt.get(id)?.at || 0) <= Date.now());
async function upload(k, id) {
  const f = await S.file('pdf/' + id); if (!f) { tryAt.set(id, { at: Infinity }); return; } if (f.size > MAX) { S.set(k, { ...S.get(k), big: 1 }); return; }
  try { await call('/storage/v1/object/books/' + mine(id), { raw: f, headers: { 'content-type': 'application/pdf', 'x-upsert': 'true' } }); if (S.get(k)) S.set(k, { ...S.get(k), up: 1 }); tryAt.delete(id); }
  catch (e) { console.warn('upload', id, e); const n = (tryAt.get(id)?.n || 0) + 1; tryAt.set(id, { n, at: Date.now() + Math.min(60, 2 ** n) * 60000 }); }
}
// ينقل الملف من المشترك لمجلد صاحبه بدون ما يرفعه مرة ثانية
const inside = async f => new Set((await (await call('/storage/v1/object/list/books', { body: { prefix: f, limit: 1000, offset: 0, sortBy: { column: 'name', order: 'asc' } } })).json()).map(x => x.name));
async function bring() {
  if (S.get('l/role') !== 'owner') return;
  for (const [id, b] of S.list('mb/')) {
    if (!b.sh || (tryAt.get('>' + id)?.at || 0) > Date.now()) continue; const done = up => { const x = S.get('mb/' + id); if (x) S.set('mb/' + id, { ...x, sh: undefined, up }); };
    try { await call('/storage/v1/object/move', { body: { bucketId: 'books', sourceKey: old(id), destinationKey: mine(id) } }); done(1); }
    catch (e) {
      if (!e.status) return console.warn('move', e);                      // ما في نت: يكمل المزامنة الجاية
      try { const f = id + '.pdf'; if ((await inside(S.get('l/auth').id)).has(f)) { done(1); drop(old(id)); } else if (!(await inside('shared')).has(f)) done(); else throw e; }   // جهازه الثاني سبقه، أو الملف مو هناك فينرفع من يديد
      catch (x) { console.warn('move', id, x); const n = (tryAt.get('>' + id)?.n || 0) + 1; tryAt.set('>' + id, { n, at: Date.now() + Math.min(60, 2 ** n) * 60000 }); }
    }
  }
}
export function uploadAll() { return upq ??= (async () => { await bring(); for (let x; navigator.onLine && (x = next());) await upload(x[0], x[1]); })().finally(() => { upq = null; }); }
const fetchBook = async id => { const get = p => call('/storage/v1/object/authenticated/books/' + p, { method: 'GET' }), L = was(id) ? [old(id), mine(id)] : [mine(id)]; try { return await get(L[0]); } catch (e) { if (!e.status || !L[1]) throw e; return get(L[1]); } };
async function download(id, prog) { const r = await fetchBook(id), tot = +r.headers.get('content-length') || A.book(id)?.size || 1, rd = r.body.getReader(), parts = []; let n = 0, p = -1; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; const q = Math.min(99, Math.floor(n / tot * 100)); if (q >= p + 3) prog?.(p = q); } await S.saveFile('pdf/' + id, new Blob(parts, { type: 'application/pdf' })); }
const drop = p => call('/storage/v1/object/books/' + p, { method: 'DELETE' }).catch(() => {}), remove = (id, sh) => { if (ready()) { drop(mine(id)); if (sh) drop(old(id)); } };

export function init() {
  local(); if (!cloud()) return; setCloud({ ready, upload: uploadAll, waiting, download, remove }); say(S.get('l/auth') ? 'ok' : 'out');
  S.on(k => { if (k !== '*' && !S.isLocal(k)) soon(); }); addEventListener('online', () => soon(200)); addEventListener('offline', () => say('wait')); document.addEventListener('visibilitychange', () => { document.visibilityState === 'visible' ? soon(100) : S.get('l/auth') && S.dirty().length && sync(); }); setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 45000); sync(); addEventListener('online', () => tryAt.clear());
}
