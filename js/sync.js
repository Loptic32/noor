// المزامنة مع Supabase: الجهاز يحفظ أول، وبعدين يوصل التغييرات ويجيب الجديد
import * as S from './store.js'; import { CFG } from './config.js'; import { setCloud, hasFile, loaded, refresh, got, nudge } from './library.js'; import * as A from './acts.js';
export const cloud = () => !!CFG.url; let state = 'off', last = 0, busy = null, subs = new Set(), again = false; export const status = () => ({ state, last, user: S.get('l/auth')?.email, role: S.get('l/role'), members: S.get('l/members', []) }); export const onStatus = f => subs.add(f); const say = s => { state = s; for (const f of subs) f(s); };
const J = { 'content-type': 'application/json', apikey: CFG.key };
class Err extends Error { constructor(m, st) { super(m); this.status = st; } }
async function call(path, { method = 'POST', body, auth = true, raw, headers } = {}) { const h = { ...J, ...headers }; if (auth) h.authorization = 'Bearer ' + await token(); const r = await fetch(CFG.url + path, { method, headers: h, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)) }); if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Err(e.error_code || e.msg || e.message || e.error_description || String(r.status), r.status); } return r; }
let refreshing = null;
async function token() { const a = S.get('l/auth'); if (!a) throw new Err('no-auth', 401); if (a.exp - Date.now() > 60000) return a.at; refreshing ??= call('/auth/v1/token?grant_type=refresh_token', { auth: false, body: { refresh_token: a.rt } }).then(r => r.json()).then(keep).catch(e => { if (e.status === 400 || e.status === 401 || e.status === 403) { S.del('l/auth'); say('out'); } throw e; }).finally(() => { refreshing = null; }); return (await refreshing).at; }
const keep = d => { const a = { at: d.access_token, rt: d.refresh_token, exp: Date.now() + d.expires_in * 1000, id: d.user.id, email: d.user.email }; S.set('l/auth', a); return a; };
const MSG = { invalid_credentials: 'الإيميل أو كلمة السر غلط', user_already_exists: 'هالإيميل مسجل، ادخل فيه', email_exists: 'هالإيميل مسجل، ادخل فيه', weak_password: 'كلمة السر قصيرة، خلها ٨ حروف أو أكثر', signup_disabled: 'التسجيل مسكر', email_address_invalid: 'الإيميل مو صحيح', validation_failed: 'تأكد من الإيميل وكلمة السر', email_not_confirmed: 'لازم تأكد الإيميل من الرسالة الي وصلتك', over_request_rate_limit: 'حاولت وايد، اصبر دقيقة', over_email_send_rate_limit: 'انطلب وايد، اصبر شوي وجرب', email_address_not_authorized: 'البرنامج للحين ما يقدر يرسل لهالإيميل، كلم صاحب البرنامج', same_password: 'هذي نفس القديمة، اكتب وحدة ثانية', session_not_found: 'الرابط انتهى، اطلب واحد يديد', bad_jwt: 'الرابط انتهى، اطلب واحد يديد' };
export const explain = e => MSG[e.message] || (e.status ? 'صار خطأ، جرب مرة ثانية' : 'ما في نت');
export async function enter(email, pass, isNew) {
  const prev = S.get('l/uid'), d = await (await call(isNew ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', { auth: false, body: { email, password: pass } })).json(); if (!d.access_token) throw new Err('email_not_confirmed', 400);
  if (prev && prev !== d.user.id) await S.wipe().then(() => S.set('l/dev', Math.random().toString(36).slice(2, 8))).then(refresh); keep(d); S.set('l/uid', d.user.id); if (!prev || prev !== d.user.id) { S.set('l/cur', 0); } await sync();
}
// ---------- نسيت كلمة السر: رابط يوصل بالإيميل، ويفتح البرنامج ومعاه إذن مؤقت (back) يحط فيه كلمة سر يديدة
export const forgot = email => call('/auth/v1/recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { auth: false, body: { email } });
let back = null; export const setBack = q => { back = q && q.get('access_token') ? q : null; }; export const backMail = () => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(back.get('access_token').split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))).email || ''; } catch { return ''; } }; export const hasBack = () => !!back;
// يرجع true إذا الجهاز حق نفس الحساب فدخل فيه على طول. وإذا لا، يدخل من الأيقونة بنفسه
export async function newPass(password) {
  const at = back.get('access_token'), h = { authorization: 'Bearer ' + at }, user = await (await call('/auth/v1/user', { method: 'PUT', auth: false, headers: h, body: { password } })).json(), same = S.get('l/uid') === user.id;
  if (same) { keep({ access_token: at, refresh_token: back.get('refresh_token'), expires_in: +back.get('expires_in') || 3600, user }); sync(); } else call('/auth/v1/logout?scope=local', { auth: false, headers: h, body: {} }).catch(() => {}); back = null; return same;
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
    last = Date.now(); say('ok'); plans?.(); uploadAll(); pull();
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
// السحابة تقبل ٥٠ ميجا بالملف، فالكتاب الأكبر يروح قطع (b.pn عددها) ويتجمع بالجهاز الثاني
const MAX = 50 * 1024 * 1024, PART = 16 * 1024 * 1024, piece = (id, n, i) => `${id}.${n}-${i}.pdf`, path = f => `${S.get('l/auth').id}/${f}`;
// المساحة المجانية جيجا لكل الحسابات، وإذا زادت توقف السحابة كلها حتى العدادات. فنوقف رفع الكتب قبلها
const ROOM = 900e6, SHARE = 300e6, room = () => S.get('l/role') === 'member' ? SHARE : Math.max(SHARE, ROOM - SHARE * S.get('l/members', []).filter(m => m.role === 'member').length);
const fits = b => S.list('mb/').reduce((n, [, x]) => n + (x.up ? x.size || 0 : 0), b.size || 0) <= room();
// الرفع واحد واحد، والي ينقطع يكمل بروحه مع المزامنة الجاية (وننتظر أكثر كل ما فشل)
const tryAt = new Map(), later = k => { const n = (tryAt.get(k)?.n || 0) + 1; tryAt.set(k, { n, at: Date.now() + Math.min(60, 2 ** n) * 60000 }); }, held = k => (tryAt.get(k)?.at || 0) > Date.now(); let upq = null; const retry = () => { for (const [k, x] of tryAt) if (!x.full) tryAt.delete(k); };
const next = () => ready() && S.list('mb/').find(([id, b]) => !b.up && hasFile(id) && fits(b) && !held(id));
const put = (p, raw) => call('/storage/v1/object/books/' + p, { raw, headers: { 'content-type': 'application/pdf', 'x-upsert': 'true' } });
async function upload(id) {
  const k = 'mb/' + id, f = await S.file('pdf/' + id); if (!f) { tryAt.set(id, { at: Infinity }); return; } const pn = f.size > MAX ? Math.ceil(f.size / PART) : undefined;
  try {
    if (!pn) await put(mine(id), f); else { const there = await inside(S.get('l/auth').id); for (let i = 0; i < pn; i++) if (!there.has(piece(id, pn, i))) await put(path(piece(id, pn, i)), f.slice(i * PART, (i + 1) * PART, 'application/pdf')); }
    if (S.get(k)) S.set(k, { ...S.get(k), up: 1, pn, big: undefined }); tryAt.delete(id);
  } catch (e) { console.warn('upload', id, e); later(id); }
}
// ينقل الملف من المشترك لمجلد صاحبه بدون ما يرفعه مرة ثانية
const inside = async f => new Set((await (await call('/storage/v1/object/list/books', { body: { prefix: f, limit: 1000, offset: 0, sortBy: { column: 'name', order: 'asc' } } })).json()).map(x => x.name));
async function bring() {
  if (S.get('l/role') !== 'owner') return;
  for (const [id, b] of S.list('mb/')) {
    if (!b.sh || held('>' + id)) continue; const done = up => { const x = S.get('mb/' + id); if (x) S.set('mb/' + id, { ...x, sh: undefined, up }); };
    try { await call('/storage/v1/object/move', { body: { bucketId: 'books', sourceKey: old(id), destinationKey: mine(id) } }); done(1); }
    catch (e) {
      if (!e.status) return console.warn('move', e);                      // ما في نت: يكمل المزامنة الجاية
      try { const f = id + '.pdf'; if ((await inside(S.get('l/auth').id)).has(f)) { done(1); drop(old(id)); } else if (!(await inside('shared')).has(f)) done(); else throw e; }   // جهازه الثاني سبقه، أو الملف مو هناك فينرفع من يديد
      catch (x) { console.warn('move', id, x); later('>' + id); }
    }
  }
}
export function uploadAll() { return upq ??= (async () => { await loaded; await bring(); for (let x; navigator.onLine && (x = next());) await upload(x[0]); await sweep().catch(() => {}); })().finally(() => { upq = null; }); }
const get = p => call('/storage/v1/object/authenticated/books/' + p, { method: 'GET' });
const fetchBook = async id => { const L = was(id) ? [old(id), mine(id)] : [mine(id)]; try { return await get(L[0]); } catch (e) { if (!e.status || !L[1]) throw e; return get(L[1]); } };
// إذا وقف النت دقيقة بدون ما ينقطع، نسكره ونعيد بعدين
async function body(r, prog) {
  const rd = r.body.getReader(), parts = []; let n = 0, t, cut; const watch = () => { clearTimeout(t); t = setTimeout(() => { cut = 1; rd.cancel(); }, 60000); };
  try { for (;;) { watch(); const { done, value } = await rd.read(); if (done) break; parts.push(value); prog(n += value.length); } } finally { clearTimeout(t); } if (cut) throw new Err('slow'); return new Blob(parts, { type: 'application/pdf' });
}
const tight = async n => { try { const { quota, usage } = await navigator.storage.estimate(); return quota - usage < n * 1.2; } catch { return false; } };
async function grab(id, prog) {
  const b = A.book(id), size = b.size || 0, keys = Array.from({ length: b.pn || 0 }, (_, i) => `part/${id}/${b.pn}-${i}`), clean = async () => { for (const k of keys) await S.dropFile(k); }; let f, n = 0;
  if (size && await tight(size)) throw new DOMException('disk', 'QuotaExceededError'); const say = x => prog(Math.min(99, Math.floor((n + x) / (size || 1e9) * 100)));
  try {
    if (!b.pn) f = await body(await fetchBook(id), say);
    else { const P = []; for (const [i, k] of keys.entries()) { let x = await S.file(k); if (!x) { x = await body(await get(path(piece(id, b.pn, i))), say); await S.saveFile(k, x); } P.push(x); n += x.size; say(0); } f = new Blob(P, { type: 'application/pdf' }); }   // القطعة الي نزلت ما تنزل مرة ثانية
    if (size && f.size !== size) { await clean(); throw new Err('size'); } if (!A.book(id)) return clean();                // انحذف وهو ينزل
    await S.saveFile('pdf/' + id, f); await clean(); got(id);
  } catch (e) { if (e.name === 'QuotaExceededError') await clean(); throw e; }
}
// مرة وحدة لكل كتاب حتى لو انطلب من مكانين
const dl = new Map();
function download(id, prog) {
  let x = dl.get(id); if (!x) { x = { p: 0, fs: new Set() }; dl.set(id, x); nudge(); x.job = grab(id, p => { if (p >= x.p + 3) { x.p = p; for (const f of x.fs) f(p); nudge(); } }).then(() => { tryAt.delete('<' + id); }, e => { if (e.name === 'QuotaExceededError') tryAt.set('<' + id, { at: Infinity, full: 1 }); else later('<' + id); throw e; }).finally(() => { dl.delete(id); nudge(); }); }
  if (prog) { x.fs.add(prog); prog(x.p); } return x.job;
}
// أي كتاب ينحط بجهاز ينزل بروحه بباجي أجهزة نفس الحساب. وبشبكة التليفون ما ينزل إلا لمن تضغطه، عشان الباقة
const paid = () => { const c = navigator.connection; return !!c && (c.saveData || c.type === 'cellular'); };
const seen = ([id, b]) => Math.max(S.rec('b/' + id)?.t || 0, b.at || 0), lack = () => ready() ? S.list('mb/').filter(([id, b]) => b.up && !hasFile(id) && !held('<' + id)).sort((a, b) => seen(b) - seen(a)) : []; let dlq = null;
export function pull() {
  return dlq ??= (async () => { await loaded; if (S.solid()) for (let x; navigator.onLine && !paid() && ([x] = lack(), x);) try { await download(x[0]); } catch (e) { console.warn('download', x[0], e); if (e.status >= 400 && e.status < 500 && ![401, 402, 403, 429].includes(e.status)) await lost(x[0]).catch(() => {}); } })().finally(() => { dlq = null; });
}
// مكتوب إنه بالسحابة وملفه مو هناك: الجهاز الي عنده الملف يرفعه من يديد
async function lost(id) { const b = S.get('mb/' + id), there = await inside(S.get('l/auth').id); if (b?.up && !b.sh && ![...there].some(n => n.startsWith(id + '.'))) S.set('mb/' + id, { ...b, up: undefined, pn: undefined }); }
// وين وصل الكتاب، حق صفحة الكتب
const where = (id, b) => !ready() ? '' : dl.has(id) ? dl.get(id).p : hasFile(id) ? b.up ? '' : fits(b) ? 'up' : 'full' : !b.up ? fits(b) ? 'there' : 'full' : tryAt.get('<' + id)?.full ? 'disk' : paid() ? 'wifi' : 'soon';
const drop = p => call('/storage/v1/object/books/' + p, { method: 'DELETE' }).catch(() => {}), remove = (id, b) => { if (!ready()) return; drop(mine(id)); if (b.sh) drop(old(id)); for (let i = 0; i < (b.pn || 0); i++) drop(path(piece(id, b.pn, i))); };
// كتاب انحذف والنت مقطوع: ملفه يظل ماخذ من المساحة، فنشيله (مرة باليوم)
async function sweep() { if (Date.now() - S.get('l/swept', 0) < 864e5) return; const there = await inside(S.get('l/auth').id); S.set('l/swept', Date.now()); for (const n of there) { const r = S.rec('mb/' + n.split('.')[0]); if (r && r.v == null && Date.now() - r.t > 6e5) await drop(path(n)); } }

export function init() {
  local(); if (!cloud()) return; setCloud({ ready, upload: uploadAll, where, download, remove }); say(S.get('l/auth') ? 'ok' : 'out');
  S.on(k => { if (k !== '*' && !S.isLocal(k)) soon(); }); addEventListener('online', () => soon(200)); addEventListener('offline', () => say('wait')); document.addEventListener('visibilitychange', () => { document.visibilityState === 'visible' ? (retry(), soon(100)) : S.get('l/auth') && S.dirty().length && sync(); }); setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 45000); sync(); addEventListener('online', retry); navigator.connection?.addEventListener?.('change', () => { nudge(); if (S.get('l/auth')) pull(); });
}
