// منطق الأعمال: شنو يطلع بأي يوم وليلة، والعدادات، والترتيب
import * as S from './store.js'; import * as T from './time.js'; import { ACTS } from '../data/acts.js'; import { MONTHS, EVENTS } from '../data/events.js';
export const PR = [['fajr', 'الفجر', 'fajr'], ['dhuhr', 'الظهر', 'day'], ['asr', 'العصر', 'asr'], ['maghrib', 'المغرب', 'maghrib'], ['isha', 'العشاء', 'night']];
export const PN = Object.fromEntries(PR.map(p => [p[0], p[1]]));
export const PLACE = { lat: 29.3759, lon: 47.9774, name: 'الكويت' };

let A = null; S.on(k => { if (k === '*' || k.startsWith('s/act/')) A = null; if (k === '*' || k.startsWith('s/start/')) starts(); });
export const starts = () => T.setStarts(Object.fromEntries(S.list('s/start/')));
function table() { if (A) return A; A = new Map(ACTS.map(a => [a.id, a])); for (const [id, v] of S.list('s/act/')) { const o = A.get(id); if (v.del) A.delete(id); else A.set(id, { ...o, ...v, id, own: !o }); } return A; }
export const act = id => table().get(id); export const allActs = () => [...table().values()];

// ---------- الحين
let fake = null; export const setClock = d => { fake = d; };
export function today() {
  const n = T.now(S.get('set/place', PLACE), fake ? new Date(fake) : new Date()), h = T.hijri(n.day), nx = T.add(n.day, 1), hn = T.hijri(nx);
  return { ...n, h, nx, hn, cur: n.night ? hn : h, curDay: n.night ? nx : n.day };
}

// ---------- مفتاح العداد
// ليلة اليوم الهجري تبدي بعد مغرب اليوم الي قبله، فأعمالها تنحسب على يوم المغرب
export const keyOf = (a, sl) => a.sl ? `${a.id}.${sl}` : a.id;
export const slotNow = n => n.night ? 'n' : 'm';
export function range(h) { const s = T.hkey(h.y, h.m, 1); return [T.add(s, 0), T.add(s, h.len - 1)]; }
export const inMonth = (id, h) => S.total(id, ...range(h));
// بعد مغرب آخر يوم بالشهر، أعمال الشهر الجديد تنحسب على أول يوم فيه
export const dayFor = (a, n) => a.w === 'm' && n.night && n.hn.m !== n.h.m ? n.nx : n.day;

// حالة العمل بيوم معين: v الي سويته، n المطلوب، ok خلص
export function state(a, day, { sl, p, h } = {}) {
  if (a.w === 'p') { const v = S.count(day, `${a.id}@${p}`); return { key: `${a.id}@${p}`, v, n: a.n || 1, ok: v >= (a.n || 1) }; }
  const key = keyOf(a, sl), v = S.count(day, key);
  if (a.w === 'm' && a.per !== 'day') { h = h || T.hijri(day); const t = inMonth(a.id, h); if (a.tally) return { key, v: t, d: v, n: 0, ok: v > 0, tally: 1 }; return { key, v: t, d: v, n: a.n || 1, ok: t >= (a.n || 1), month: 1 }; }
  return { key, v, n: a.n || 1, ok: v >= (a.n || 1) };
}

// ---------- القوائم
export const listKey = a => a.w === 'g' ? 'g' : a.w === 'm' ? 'm' + a.m : a.w === 'p' ? 'p' : `d${a.m}-${a.d[0]}${a.pt || 'd'}`;
function ordered(a, k) { const o = S.get('s/ord/' + k); if (!o) return a; const i = id => { const q = o.indexOf(id); return q < 0 ? 1e4 : q; }; return a.map((x, j) => [x, i(x.id) + j / 1e3]).sort((x, y) => x[1] - y[1]).map(x => x[0]); }
export const general = (day, sl) => ordered(allActs().filter(a => a.w === 'g' && (!a.wd || a.wd.includes(T.wday(day))) && (!sl || !a.sl || a.sl.includes(sl))), 'g');
// بدون يوم: كل القائمة للترتيب. مع يوم ووقت: بس الي ينسوى الحين (أعمال الليل بالليل، والجمعة يوم الجمعة)
export const month = (m, day, sl) => ordered(allActs().filter(a => a.w === 'm' && a.m === m && (!day || (!a.wd || a.wd.includes(T.wday(day))) && (!sl || !a.sl || a.sl.includes(sl)))), 'm' + m);
const dayHit = (a, h) => a.m === h.m && (a.wk === undefined || T.wday(T.hkey(h.y, h.m, h.d)) === a.wk) && (a.d.includes(h.d) || a.d.includes(-1) && h.d === h.len);
export const special = (h, pt) => ordered(allActs().filter(a => a.w === 'd' && dayHit(a, h) && (a.pt || 'd') === pt), `d${h.m}-${h.d}${pt}`);
export const taq = p => ordered(allActs().filter(a => a.w === 'p' && (!a.p || a.p.includes(p))), 'p-' + p);
export const orderKey = { g: () => 'g', m: h => 'm' + h.m, d: (h, pt) => `d${h.m}-${h.d}${pt}`, p: p => 'p-' + p };
export const pinned = id => !!S.get('pin/' + id);
// المثبت أول، بعده الي ما خلص، والي خلص ينزل آخر شي
export const sort = (a, done) => a.map((x, i) => [x, (done(x) ? 2 : 0) + (pinned(x.id) ? 0 : 1) + i / 1e3]).sort((x, y) => x[1] - y[1]).map(x => x[0]);

export const taqDone = (day, p) => { const l = taq(p); return l.length > 0 && l.every(a => state(a, day, { p }).ok); };
export const events = h => (EVENTS[h.m] || []).filter(e => e[0] === h.d || e[0] === 30 && h.len === 29 && h.d === 29);
export const headline = h => { const e = events(h); return (e.find(x => x[3]) || [])[2] || (h.d >= 13 && h.d <= 15 && [7, 8, 9].includes(h.m) ? 'من الأيام البيض' : ''); };
export const monthName = h => (['رجب', 'شعبان', 'رمضان'].includes(MONTHS[h.m]) ? 'شهر ' : '') + MONTHS[h.m];

// ---------- الكتب: s/book مشترك، و mb كتب الشخص الثاني بروحه
export const book = id => S.get('s/book/' + id) || S.get('mb/' + id);
export const books = () => [...S.list('s/book/').map(([id, b]) => ['s/book/' + id, id, b]), ...S.list('mb/').map(([id, b]) => ['mb/' + id, id, b])];

// ---------- السجل
export function activeDays() { const s = new Set(); for (const id of S.acts()) for (const [d, v] of S.days(id)) if (v > 0) s.add(d); for (const [k, v] of S.list('rp/')) if (v.length) s.add(k.split('/')[0]); return s; }
export function streak(day, set = activeDays()) { let n = 0, d = set.has(day) ? day : T.add(day, -1); while (set.has(d)) { n++; d = T.add(d, -1); } return n; }
export const pagesOn = day => S.list(`rp/${day}/`).reduce((m, [k, v]) => { const b = k.split('/')[0]; for (const p of v) m.add(b + ':' + p); return m; }, new Set()).size;
export function markPage(day, book, p) { const k = `rp/${day}/${book}/${S.get('l/dev')}`, a = S.get(k, []); if (!a.includes(p)) S.set(k, [...a, p].sort((x, y) => x - y)); }
