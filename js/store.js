// التخزين: كل شي ينحفظ بالجهاز أول (يشتغل بدون نت)، وبعدين sync.js يوصله للجهاز الثاني.
// المفاتيح:  s/… مشترك (صاحب البرنامج بس يعدله)   o/… شغل صاحب البرنامج الي ما وصّله للباجي   l/… حق هالجهاز بس   والباقي حق كل شخص بروحه
let db = null; const M = new Map(), subs = new Set(), C = new Map();   // C: عمل ← يوم ← مجموع
export const isLocal = k => k.startsWith('l/'), isShared = k => k.startsWith('s/'), isOwners = k => k.startsWith('s/') || k.startsWith('o/');
const req = r => new Promise((a, b) => { r.onsuccess = () => a(r.result); r.onerror = () => b(r.error); });

let nm; const link = async () => { const o = indexedDB.open(nm, 1); o.onupgradeneeded = () => { o.result.createObjectStore('kv', { keyPath: 'k' }); o.result.createObjectStore('files'); }; const d = await req(o); d.onversionchange = () => d.close(); db = d; };
// الجهاز أحياناً يقطع التخزين والبرنامج مفتوح (مثل الآيفون لمن يرجع من الخلفية)، فنشبك من يديد
const alive = async () => { try { db.transaction('kv'); } catch { await link(); } };
// نور مفتوح مرتين بنفس الجهاز: الي ينكتب بواحد يوصل للثاني على طول
const bc = typeof BroadcastChannel === 'function' ? new BroadcastChannel('noor') : null; if (bc) bc.onmessage = e => { if (e.data === 'wipe') return location.reload(); let n = 0; for (const r of e.data) { const o = M.get(r.k); if (o && o.t >= r.t) { if (o.t === r.t && !r.d) o.d = 0; continue; } tally(r.k, o?.v, -1); M.set(r.k, r); tally(r.k, r.v, 1); n++; } if (n) emit('*'); };
export async function open(name = 'noor') {
  try {
    nm = name; await link();
    for (const r of await req(db.transaction('kv').objectStore('kv').getAll())) { M.set(r.k, r); tally(r.k, r.v, 1); }
  } catch (e) { console.warn('storage', e); db = null; }
  if (!get('l/dev')) set('l/dev', Math.random().toString(36).slice(2, 8)); return !!db;
}

// ---------- كتابة مجمّعة
let pend = new Map(), timer = 0;
function put(r) { pend.set(r.k, r); if (!timer) timer = setTimeout(flush, 40); }
const save = a => { const t = db.transaction('kv', 'readwrite'), s = t.objectStore('kv'); for (const r of a) s.put(r); return new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); };
export async function flush() {
  clearTimeout(timer); timer = 0; if (!db || !pend.size) return pend.clear();
  const a = [...pend.values()]; pend = new Map(); try { await save(a); } catch (e) { try { await link(); await save(a); } catch (x) { console.warn('save failed', e, x); return emit('error', x); } } bc?.postMessage(a);
}
const emit = (k, v) => { for (const f of subs) f(k, v); };
export const on = f => (subs.add(f), () => subs.delete(f));

export const get = (k, d) => { const r = M.get(k); return r && r.v != null ? r.v : d; };
export const rec = k => M.get(k);
// آخر قيمة محفوظة بالجهاز، حتى لو الي كتبها شباك ثاني
export async function reread(k) { if (db) try { await flush(); await alive(); const r = await req(db.transaction('kv').objectStore('kv').get(k)), o = M.get(k); if (r && (!o || r.t > o.t)) M.set(k, r); } catch (e) { console.warn(e); } return get(k); }
export function set(k, v) {
  const o = M.get(k); if (o && JSON.stringify(o.v) === JSON.stringify(v)) return; tally(k, o?.v, -1);
  const r = { k, v, t: Math.max(Date.now(), (o?.t || 0) + 1), d: isLocal(k) ? 0 : 1 }; M.set(k, r); tally(k, v, 1); put(r); emit(k, v);
}
export const del = k => { if (M.has(k)) set(k, null); };
export const list = p => { const o = []; for (const [k, r] of M) if (r.v != null && k.startsWith(p)) o.push([k.slice(p.length), r.v]); return o.sort((a, b) => a[0] < b[0] ? -1 : 1); };

// ---------- للمزامنة
export const dirty = () => [...M.values()].filter(r => r.d);
export const clean = rows => { for (const r of rows) { const m = M.get(r.k); if (m && m.t === r.t && m.d) { m.d = 0; put(m); } } };
// force: الشخص الثاني ياخذ المشترك (s/) من الخادم دايماً، حتى لو ساعة جهازه مقدمة
export function apply(rows, force) { let n = 0; for (const { k, v, t } of rows) { const o = M.get(k); if (o && (force && isShared(k) ? o.t === t : o.t >= t)) continue; tally(k, o?.v, -1); const r = { k, v, t, d: 0 }; M.set(k, r); tally(k, v, 1); put(r); n++; } if (n) emit('*'); return n; }
// يشيل صفوف من الجهاز نفسه بدون ما يعلّم إنها انمسحت
export function forget(p) { const o = []; for (const [k, r] of [...M]) if (k.startsWith(p)) { M.delete(k); tally(k, r.v, -1); pend.delete(k); o.push(r); } if (db && o.length) { const s = db.transaction('kv', 'readwrite').objectStore('kv'); for (const r of o) s.delete(r.k); } if (o.length) emit('*'); return o; }
export const all = () => [...M.values()];
export async function wipe() { M.clear(); C.clear(); pend.clear(); if (db) { await alive(); const t = db.transaction(['kv', 'files'], 'readwrite'); t.objectStore('kv').clear(); t.objectStore('files').clear(); await new Promise(r => { t.oncomplete = r; }); } bc?.postMessage('wipe'); }

// ---------- العدادات: c/<اليوم>/<العمل>/<الجهاز>. كل جهاز له سطره والمجموع يجمعهم، فما يضيع شي
function tally(k, v, s) { if (!k.startsWith('c/') || typeof v !== 'number') return; const [, day, act] = k.split('/'); let m = C.get(act); if (!m) C.set(act, m = new Map()); m.set(day, (m.get(day) || 0) + s * v); }
export const count = (day, act) => Math.max(0, C.get(act)?.get(day) || 0);
export const days = act => C.get(act) || new Map();
export const acts = () => C.keys();
export function total(act, from, to) { let s = 0; for (const [d, v] of days(act)) if (d >= from && d <= to && v > 0) s += v; return s; }
export function setCount(day, act, v) { const k = `c/${day}/${act}/${get('l/dev')}`; set(k, (get(k) || 0) + Math.max(0, Math.round(v)) - (C.get(act)?.get(day) || 0)); }
export const addCount = (day, act, n) => setCount(day, act, count(day, act) + n);

// ---------- الملفات (الكتب)
export const solid = () => !!db;                                    // ينحفظ بالجهاز، مو بالذاكرة بس
export const file = async k => db ? (await alive(), req(db.transaction('files').objectStore('files').get(k))) : mem.get(k);
export const files = async () => db ? (await alive(), req(db.transaction('files').objectStore('files').getAllKeys())) : [...mem.keys()];
const mem = new Map();
export async function saveFile(k, blob) { if (!db) { mem.set(k, blob); return; } await alive(); const t = db.transaction('files', 'readwrite'); t.objectStore('files').put(blob, k); await new Promise((a, b) => { t.oncomplete = a; t.onerror = t.onabort = () => b(t.error); }); }
export async function dropFile(k) { mem.delete(k); if (db) await alive().then(() => req(db.transaction('files', 'readwrite').objectStore('files').delete(k))); }
