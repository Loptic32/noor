// المزامنة مع Supabase: الجهاز يحفظ أول، وبعدين يوصل التغييرات ويجيب الجديد
import * as S from './store.js'; import { CFG } from './config.js'; import { setCloud, hasFile, loaded, refresh, got, nudge, join } from './library.js'; import * as A from './acts.js'; import { BOOKS } from '../data/books.js';
export const cloud = () => !!CFG.url; let state = 'off', last = 0, busy = null, subs = new Set(), again = false; export const status = () => ({ state, last, user: S.get('l/auth')?.email, role: S.get('l/role'), members: S.get('l/members', []) }); export const onStatus = f => subs.add(f); const say = s => { state = s; for (const f of subs) f(s); };
const J = { 'content-type': 'application/json', apikey: CFG.key };
class Err extends Error { constructor(m, st) { super(m); this.status = st; } }
async function call(path, { method = 'POST', body, auth = true, raw, headers } = {}) { const h = { ...J, ...headers }; if (auth) h.authorization = 'Bearer ' + await token(); const r = await fetch(CFG.url + path, { method, headers: h, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)) }); if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Err(e.error_code || e.msg || e.message || e.error_description || String(r.status), r.status); } return r; }
let refreshing = null;
async function token() { const a = S.get('l/auth'); if (!a) throw new Err('no-auth', 401); if (live(a)) return a.at; refreshing ??= turn(renew).finally(() => { refreshing = null; }); return (await refreshing).at; }
// نور ممكن يكون مفتوح مرتين بنفس الجهاز (التطبيق والمتصفح). واحد بس يجدد الدخول، والثاني ياخذ الي جدده، لأن Supabase يسكر الجلسة كلها إذا انرسل له رمز قديم
const turn = f => navigator.locks ? navigator.locks.request('noor-auth', f) : f(), live = a => a && a.exp - Date.now() > 60000;
async function renew() {
  const a = await S.reread('l/auth'); if (!a) throw new Err('no-auth', 401); if (live(a)) return a;
  try { const d = keep(await (await call('/auth/v1/token?grant_type=refresh_token', { auth: false, body: { refresh_token: a.rt } })).json()); await S.flush(); return d; }
  catch (e) { if (![400, 401, 403].includes(e.status)) throw e; const b = await S.reread('l/auth'); if (b && b.rt !== a.rt && live(b)) return b; S.del('l/auth'); say('out'); throw e; }
}
const keep = d => { const a = { at: d.access_token, rt: d.refresh_token, exp: Date.now() + d.expires_in * 1000, id: d.user.id, email: d.user.email }; S.set('l/auth', a); return a; };
const MSG = { invalid_credentials: 'الإيميل أو كلمة السر غلط', user_already_exists: 'هالإيميل مسجل، ادخل فيه', email_exists: 'هالإيميل مسجل، ادخل فيه', weak_password: 'كلمة السر قصيرة، خلها ٨ حروف أو أكثر', signup_disabled: 'التسجيل مسكر', email_address_invalid: 'الإيميل مو صحيح', validation_failed: 'تأكد من الإيميل وكلمة السر', email_not_confirmed: 'لازم تأكد الإيميل من الرسالة الي وصلتك', over_request_rate_limit: 'حاولت وايد، اصبر دقيقة' };
export const explain = e => MSG[e.message] || (e.status ? 'صار خطأ، جرب مرة ثانية' : 'ما في نت');
export async function enter(email, pass, isNew) {
  const prev = S.get('l/uid'), d = await (await call(isNew ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', { auth: false, body: { email, password: pass } })).json(); if (!d.access_token) throw new Err('email_not_confirmed', 400);
  if (prev && prev !== d.user.id) await S.wipe().then(() => S.set('l/dev', Math.random().toString(36).slice(2, 8))).then(refresh); keep(d); S.set('l/uid', d.user.id); if (!prev || prev !== d.user.id) { S.set('l/cur', 0); } await sync();
}
export async function leave(before) { await sync().catch(() => {}); await before?.(); try { await call('/auth/v1/logout?scope=local', {}); } catch {} S.del('l/auth'); say('out'); }

// ---------- تبادل: نرسل الي تغير، ونجيب الي تغير من آخر مرة
export function sync() { if (!cloud() || !S.get('l/auth')) return Promise.resolve(); if (busy) { again = true; return busy; } busy = run().finally(() => { busy = null; if (again) { again = false; soon(); } }); return busy; }
// أول مرة يدخل فيها الشخص الثاني: ياخذ شغل صاحب البرنامج كامل من الأول. والي ضافه أو رتبه بجهازه قبل الموافقة يصير حقه هو (me/)
function fresh() { for (const { k, v } of S.forget('o/')) if (/^o\/(act|ord)\//.test(k) && v?.v && !S.get('me/' + k.slice(2))) S.set('me/' + k.slice(2), { v: v.v }); const o = S.forget('s/').filter(r => r.v != null); S.set('l/shr0', o); S.set('l/cur', 0); S.set('l/shr', 1); }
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
    if (S.get('l/role') === 'owner') { ownPins(); privy(); } else books0(); await join(); seed();
    last = Date.now(); say('ok'); for (const f of plans) f(); uploadAll(); pull();
  } catch (e) { console.warn('sync', e); say(e.status === 401 ? 'out' : navigator.onLine ? 'err' : 'wait'); }
}
let tm = 0; const soon = (ms = 1500) => { clearTimeout(tm); tm = setTimeout(sync, ms); };
const plans = []; export const setPlans = f => { plans.push(f); };   // تشتغل بعد كل مزامنة كاملة
export const approve = async (uid, role) => { await call('/rest/v1/rpc/set_role', { body: { p_uid: uid, p_role: role } }); await sync(); };
export const rpc = async (f, body) => (await call('/rest/v1/rpc/' + f, { body })).text();

// ---------- ملفات الكتب
// مكانين: R2 (عنوانه CFG.books، والكتاب الي وصله عليه r2) وهو الأساس إذا مفعّل، ومخزن Supabase (عليه up).
// أول ما يتفعل R2 تنتقل له الكتب بروحها: الجهاز الي عنده الملف يرفعه هناك، وبعدها ينشال من Supabase
const R2 = CFG.books || '', there = x => !!(x && (R2 && x.r2 || x.up)), name = id => id + '.pdf', path = (f, sh) => `${sh ? 'shared' : S.get('l/auth').id}/${f}`;
// كتب الأعمال الثمانية (BOOKS) حق الكل: ملف واحد بمجلد المشترك، وs/lib/<كتاب> يقول وين هو (up أو r2).
// ينرفع من جهاز صاحب البرنامج، ويطلع لكل حساب موافق عليه، وما ينحسب من مساحته. وباجي الكتب كل واحد كتبه حقه بس
const boss = () => S.get('l/role') === 'owner', lib = id => id in BOOKS ? S.get('s/lib/' + id) : undefined, kept = (id, b) => { const l = lib(id); return boss() && id in BOOKS ? R2 ? l?.r2 : !!l : l || b.r2 || !R2 && b.up; }, inCloud = (id, b) => lib(id) ? there(lib(id)) : there(b);
// أول مرة بس (gv): الي يحذف كتاب منهم من قائمته ما يرجع له. وعند صاحب البرنامج يطلعون الثمانية كلهم، فيعرف أي واحد ناقص ملفه
function seed() { for (const id in BOOKS) { if (!(boss() || lib(id)) || S.get('gv/' + id)) continue; if (!S.get('mb/' + id)) S.set('mb/' + id, A.card(id)); S.set('gv/' + id, 1); } }
// كل ملف بمجلد صاحبه. الي للحين ما انتقل من المشترك يجي من هناك
const old = id => path(name(id), 1), was = id => boss() && (S.get('mb/' + id)?.sh || !S.get('mb/' + id));
const ready = () => cloud() && !!S.get('l/auth') && S.get('l/role') !== 'pending';
const inside = async f => new Set((await (await call('/storage/v1/object/list/books', { body: { prefix: f, limit: 1000, offset: 0, sortBy: { column: 'name', order: 'asc' } } })).json()).map(x => x.name));
const get = p => call('/storage/v1/object/authenticated/books/' + p, { method: 'GET' }), drop = p => call('/storage/v1/object/books/' + p, { method: 'DELETE' }).catch(() => {});
const SB = { put: (f, raw, sh) => call('/storage/v1/object/books/' + path(f, sh), { raw, headers: { 'content-type': 'application/pdf', 'x-upsert': 'true' } }), get: (f, sh) => get(path(f, sh)), drop: (f, sh) => drop(path(f, sh)), names: sh => inside(sh ? 'shared' : S.get('l/auth').id) };
export const words = () => !!R2 && ready(), unlock = async w => (await (await r2('PUT', '/box', JSON.stringify(w), 'application/json')).json()).k;   // كلام الكتب
export const bells = !!R2, bell = async b => (await r2(b ? 'PUT' : 'GET', '/push', b && JSON.stringify(b), 'application/json')).json();   // التنبيهات
// النسخ الاحتياطية: قائمة أيامها، أو نسخة يوم، أو حفظ وحدة يديدة
export const copies = async (day, blob) => { const r = await r2(blob ? 'PUT' : 'GET', '/bk' + (day ? '/' + day : ''), blob, 'application/octet-stream'); return day && !blob ? r.blob() : (await r.json()).days; };
const r2 = async (method, p, raw, type = 'application/pdf') => { const r = await fetch(R2 + p, { method, headers: { authorization: 'Bearer ' + await token(), ...(raw && { 'content-type': type }) }, body: raw }); if (!r.ok) throw new Err((await r.json().catch(() => ({}))).error || String(r.status), r.status); return r; };
const at = sh => sh ? '/s/' : '/f/', CF = { put: (f, raw, sh) => r2('PUT', at(sh) + f, raw), get: (f, sh) => r2('GET', at(sh) + f), drop: (f, sh) => r2('DELETE', at(sh) + f).catch(() => {}), names: async sh => new Set(Object.keys((await (await r2('GET', '/list')).json())[sh ? 'shared' : 'files'])) }, box = R2 ? CF : SB, from = b => R2 && b.r2 ? CF : SB;
// السحابة تقبل ٥٠ ميجا بالملف، فالكتاب الأكبر يروح قطع (b.pn عددها) ويتجمع بالجهاز الثاني
const MAX = 50 * 1024 * 1024, PART = 16 * 1024 * 1024, piece = (id, n, i) => `${id}.${n}-${i}.pdf`, parts = (id, b) => b.pn ? Array.from({ length: b.pn }, (_, i) => piece(id, b.pn, i)) : [name(id)];
// Supabase جيجا لكل الحسابات، وإذا زادت توقف السحابة كلها حتى العدادات. فنوقف رفع الكتب قبلها.
// وR2 عشر جيجا: ٢ لصاحب البرنامج ونص جيجا لكل شخص (نفس الي بـ cloudflare/worker.js، وهو الي يوقف الرفع قبل ما تنحسب فلوس)
// الثمانية المشتركة محسوبة على صاحب البرنامج بس، ولهم الأولوية بالرفع
const ROOM = 900e6, SHARE = 250e6, room = () => { const m = S.get('l/role') === 'member'; return R2 ? m ? 5e8 : 2e9 : m ? SHARE : Math.max(SHARE, ROOM - SHARE * S.get('l/members', []).filter(m => m.role === 'member').length); };
const used = () => S.list('mb/').reduce((n, [i, x]) => n + (!lib(i) && kept(i, x) ? x.size || 0 : 0), boss() ? Object.keys(BOOKS).reduce((n, i) => n + (lib(i) ? BOOKS[i].size : 0), 0) : 0), fits = (id, b) => boss() && id in BOOKS || !!lib(id) || used() + (b.size || 0) <= room();
// الرفع واحد واحد، والي ينقطع يكمل بروحه مع المزامنة الجاية (وننتظر أكثر كل ما فشل)
const tryAt = new Map(), later = k => { const n = (tryAt.get(k)?.n || 0) + 1; tryAt.set(k, { n, at: Date.now() + Math.min(60, 2 ** n) * 60000 }); }, held = k => (tryAt.get(k)?.at || 0) > Date.now(); let upq = null; const retry = () => { for (const [k, x] of tryAt) if (!x.full) tryAt.delete(k); };
const next = () => ready() && S.list('mb/').sort((a, b) => (b[0] in BOOKS) - (a[0] in BOOKS)).find(([id, b]) => !kept(id, b) && hasFile(id) && fits(id, b) && !held(id));
async function upload(id) {
  const k = 'mb/' + id, f = await S.file('pdf/' + id); if (!f) { tryAt.set(id, { at: Infinity }); return; } const pn = f.size > MAX ? Math.ceil(f.size / PART) : undefined;
  try {
    if (boss() && id in BOOKS) { if (!(await box.names(1)).has(name(id))) await box.put(name(id), f, 1); S.set('s/lib/' + id, R2 ? { r2: 1 } : { up: 1 }); tryAt.delete(id); if (R2) SB.drop(name(id), 1); return; }
    const there = pn || R2 ? await box.names() : new Set(); if (!pn) { if (!there.has(name(id))) await box.put(name(id), f); } else { for (let i = 0; i < pn; i++) if (!there.has(piece(id, pn, i))) await box.put(piece(id, pn, i), f.slice(i * PART, (i + 1) * PART, 'application/pdf')); }
    const b = S.get(k); if (b) S.set(k, { ...b, ...(R2 ? { r2: 1, up: undefined, sh: undefined } : { up: 1 }), pn, big: undefined }); tryAt.delete(id); if (R2 && b?.up) wipe(id, b);
  } catch (e) { console.warn('upload', id, e); if (e.status === 507) { tryAt.set(id, { at: Date.now() + 216e5, full: 1 }); nudge(); } else later(id); }
}
const wipe = (id, b) => { for (const f of parts(id, b)) SB.drop(f); if (b.sh) drop(old(id)); };
// ينقل الملف من المشترك لمجلد صاحبه بدون ما يرفعه مرة ثانية
async function bring() {
  if (R2 || !boss()) return; await give();
  for (const [id, b] of S.list('mb/')) {
    if (!b.sh || id in BOOKS || held('>' + id)) continue; const done = up => { const x = S.get('mb/' + id); if (x) S.set('mb/' + id, { ...x, sh: undefined, up }); };
    try { await call('/storage/v1/object/move', { body: { bucketId: 'books', sourceKey: old(id), destinationKey: path(name(id)) } }); done(1); }
    catch (e) {
      if (!e.status) return console.warn('move', e);                      // ما في نت: يكمل المزامنة الجاية
      try { const f = name(id); if ((await SB.names()).has(f)) { done(1); drop(old(id)); } else if (!(await inside('shared')).has(f)) done(); else throw e; }   // جهازه الثاني سبقه، أو الملف مو هناك فينرفع من يديد
      catch (x) { console.warn('move', id, x); later('>' + id); }
    }
  }
}
// وبالعكس حق الثمانية: الي منهم بمجلد صاحب البرنامج ينتقل للمشترك بدون ما ينرفع مرة ثانية
async function give() {
  const L = S.list('mb/').filter(([id, b]) => id in BOOKS && !lib(id) && (b.up || b.sh) && !held('>' + id)); if (!L.length) return;
  try {
    const all = await SB.names(1), my = await SB.names();
    for (const [id, b] of L) try { const f = name(id), s = [f, b.src && name(b.src)].find(x => my.has(x)); if (!all.has(f) && s) { await call('/storage/v1/object/move', { body: { bucketId: 'books', sourceKey: path(s), destinationKey: path(f, 1) } }); all.add(f); } if (all.has(f)) S.set('s/lib/' + id, { up: 1 }); if (b.sh || b.src || !all.has(f)) S.set('mb/' + id, { ...S.get('mb/' + id), sh: undefined, src: undefined, up: all.has(f) ? 1 : undefined }); } catch (e) { console.warn('give', id, e); later('>' + id); }
  } catch (e) { console.warn('give', e); }
}
export function uploadAll() { return upq ??= (async () => { await loaded; await bring(); for (let x; navigator.onLine && (x = next());) await upload(x[0]); await sweep().catch(() => {}); })().finally(() => { upq = null; if (navigator.onLine && next()) uploadAll(); }); }   // كتاب وصل وإحنا ننظف: ما ينتظر المزامنة الجاية
const fetchBook = async (id, b) => { const l = lib(id); if (l) return from(l).get(name(id), 1); const own = name(b.src || id); if (from(b) === CF) return CF.get(own); const L = b.src && !b.sh ? [path(own)] : was(id) ? [old(id), path(name(id))] : [path(name(id))]; try { return await get(L[0]); } catch (e) { if (!e.status || !L[1]) throw e; return get(L[1]); } };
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
    if (!b.pn) f = await body(await fetchBook(id, b), say);
    else { const P = []; for (const [i, k] of keys.entries()) { let x = await S.file(k); if (!x) { x = await body(await from(b).get(piece(id, b.pn, i)), say); await S.saveFile(k, x); } P.push(x); n += x.size; say(0); } f = new Blob(P, { type: 'application/pdf' }); }   // القطعة الي نزلت ما تنزل مرة ثانية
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
const seen = ([id, b]) => Math.max(S.rec('b/' + id)?.t || 0, b.at || 0), lack = () => ready() ? S.list('mb/').filter(([id, b]) => inCloud(id, b) && !hasFile(id) && !held('<' + id)).sort((a, b) => seen(b) - seen(a)) : []; let dlq = null;
export function pull() {
  return dlq ??= (async () => { await loaded; if (S.solid()) for (let x; navigator.onLine && !paid() && ([x] = lack(), x);) try { await download(x[0]); } catch (e) { console.warn('download', x[0], e); if (e.status >= 400 && e.status < 500 && ![401, 402, 403, 429].includes(e.status)) await lost(x[0]).catch(() => {}); } })().finally(() => { dlq = null; if (R2 && next()) uploadAll(); });
}
// مكتوب إنه بالسحابة وملفه مو هناك: الجهاز الي عنده الملف يرفعه من يديد
async function lost(id) {
  await sync(); const b = S.get('mb/' + id), l = lib(id); if (!b || !inCloud(id, b) || b.sh) return; if (l) { if (boss() && !(await from(l).names(1)).has(name(id))) { S.set('mb/' + id, { ...b, up: undefined, r2: undefined }); S.del('s/lib/' + id); } return; }
  const there = await from(b).names(); if (![...there].some(n => n.startsWith((b.src || id) + '.'))) S.set('mb/' + id, { ...b, up: undefined, r2: undefined, pn: undefined, src: undefined });
}
// وين وصل الكتاب، حق صفحة الكتب
const where = (id, b) => !ready() ? '' : dl.has(id) ? dl.get(id).p : hasFile(id) ? inCloud(id, b) ? '' : fits(id, b) && !tryAt.get(id)?.full ? 'up' : 'full' : !inCloud(id, b) ? b.seed ? 'add' : fits(id, b) ? 'there' : 'full' : tryAt.get('<' + id)?.full ? 'disk' : paid() ? 'wifi' : 'soon';
// الثمانية: الحذف من قائمته بس، وملفهم المشترك يظل للباجي
const remove = (id, b) => { if (!ready() || lib(id)) return; if (R2 && b.r2) for (const f of parts(id, b)) CF.drop(f); if (!R2 || b.up) wipe(id, b); };
// كتاب انحذف والنت مقطوع، أو انتقل لـ R2 وظلت نسخته بـ Supabase، أو صار من المشترك: ملفه يظل ماخذ من المساحة، فنشيله (مرة باليوم)
async function sweep() {
  if (Date.now() - S.get('l/swept', 0) < 864e5) return; const L = [[box, await box.names()]]; if (R2) L.push([SB, await SB.names()]); S.set('l/swept', Date.now());
  for (const [b, all] of L) for (const n of all) { const id = n.split('.')[0], r = S.rec('mb/' + id); if (S.list('mb/').some(([i, x]) => x.src === id && !there(lib(i)))) continue; if (there(lib(id)) || r && (r.v == null ? Date.now() - r.t > 6e5 : b !== box && r.v.r2)) await b.drop(n); }
}

export function init() {
  local(); if (!cloud()) return; setCloud({ ready, has: inCloud, upload: uploadAll, where, download, remove }); say(S.get('l/auth') ? 'ok' : 'out');
  S.on(k => { if (k !== '*' && !S.isLocal(k)) soon(); }); addEventListener('online', () => soon(200)); addEventListener('offline', () => say('wait')); document.addEventListener('visibilitychange', () => { document.visibilityState === 'visible' ? (retry(), soon(100)) : S.get('l/auth') && S.dirty().length && sync(); }); setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 45000); sync(); addEventListener('online', retry); navigator.connection?.addEventListener?.('change', () => { nudge(); if (S.get('l/auth')) pull(); });
}
