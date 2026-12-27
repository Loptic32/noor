// منطق الأعمال: شنو يطلع بأي يوم وليلة، والعدادات، والترتيب
import * as S from './store.js'; import * as T from './time.js'; import { ACTS } from '../data/acts.js'; import { OLD } from '../data/old.js'; import { MONTHS, EVENTS } from '../data/events.js'; import { BOOKS } from '../data/books.js';
export const PR = [['fajr', 'الفجر', 'fajr'], ['dhuhr', 'الظهر', 'day'], ['asr', 'العصر', 'asr'], ['maghrib', 'المغرب', 'maghrib'], ['isha', 'العشاء', 'night']];
export const PN = Object.fromEntries(PR.map(p => [p[0], p[1]]));
export const PLACE = { lat: 29.3759, lon: 47.9774, name: 'الكويت' };

// ---------- شغل صاحب البرنامج
// تعديلاته على الأعمال والترتيب والتثبيت تنحفظ بحسابه هو (o/…) وتمشي بين أجهزته. ما توصل للباجي (s/…) إلا لمن يضغط «وصّلهم»
const boss = () => S.get('l/role', 'owner') === 'owner', same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
// وباجي الأشخاص كل واحد يضيف ويعدل ويرتب بكيفه، وينحفظ بحسابه هو (me/…) فوق الي وصله من صاحب البرنامج. me/act فيها بس الخانات الي غيرها
export const own = k => { const o = S.get((boss() ? 'o/' : 'me/') + k); return o ? o.v ?? undefined : boss() || !k.startsWith('act/') ? S.get('s/' + k) : undefined; };
export const setOwn = (k, v) => { if (!boss()) return v == null || same(S.get('s/' + k), v) ? S.del('me/' + k) : S.set('me/' + k, { v }); if (same(S.get('s/' + k), v)) S.del('o/' + k); else S.set('o/' + k, { v: v ?? null, ...(S.get('o/' + k)?.own && { own: 1 }) }); };
export function listOwn(p) { if (!boss()) return S.list('s/' + p); const m = new Map(S.list('s/' + p)); for (const [k, o] of S.list('o/' + p)) if (o.v == null) m.delete(k); else m.set(k, o.v); return [...m].sort((a, b) => a[0] < b[0] ? -1 : 1); }
// الي تغير وما وصل للباجي: [النوع، المعرّف]
export const waiting = () => S.list('o/').map(([k, o]) => { const i = k.indexOf('/'), t = k.slice(0, i), id = k.slice(i + 1), was = S.get('s/' + k), v = o.v; return { t, id, k, own: !!o.own, kind: t === 'act' ? !v ? 'back' : v.del ? 'del' : !was && !BASE.has(id) ? 'new' : 'edit' : t === 'pin' ? v ? 'pin' : 'unpin' : 'ord', name: v?.t || was?.t || BASE.get(id)?.t }; });
// يختار أي تعديلات توصل. الي ما اختاره يظل عنده بس (own) وما ينحسب من الي ينتظر
export const publish = keys => { for (const [k, o] of S.list('o/')) if (keys.includes(k)) { S.set('s/' + k, o.v ?? null); S.del('o/' + k); } else if (!o.own) S.set('o/' + k, { ...o, own: 1 }); };

let A = null; S.on(k => { if (k === '*' || k === 'l/role' || /^(s|o|me)\/act\//.test(k)) A = null; if (k === '*' || k.startsWith('s/start/')) starts(); });
export const starts = () => T.setStarts(Object.fromEntries(S.list('s/start/')));
// النسخ القديمة كانت تحفظ العمل كله حتى لو تعدلت خانة وحدة. البصمة تعرف الخانات الي ما تغيرت، فتاخذ النص الجديد
const hash = v => { const s = JSON.stringify(v ?? null); let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const strip = (id, v) => { const o = OLD[id]; return v.e || !o ? v : Object.fromEntries(Object.entries(v).filter(([k, x]) => !(k in o) || o[k] !== hash(x))); };
const BASE = new Map(ACTS.map(a => [a.id, a])); let G = null;                 // G: الي وصل من صاحب البرنامج، قبل تعديلات الشخص نفسه
// العمل قبل تعديله: عند صاحب البرنامج النص الجاهز، وعند غيره الي وصله
export const base = id => boss() ? BASE.get(id) : (table(), G.get(id)), edited = id => !!(base(id) && own('act/' + id));
const lay = (m, L) => { for (const [id, v] of L) { const o = m.get(id); if (v.del) m.delete(id); else if (o || v.w) m.set(id, { ...o, ...(o ? strip(id, v) : v), id, own: !o }); } return m; };
function table() { if (A) return A; G = lay(new Map(BASE), listOwn('act/')); return A = boss() ? G : lay(new Map(G), S.list('me/act/').map(([id, o]) => [id, o.v || {}])); }
// أعمال ما تطلع بالقوائم، مثل القضاء، بس لها تقويم
export const EXTRA = new Map();
export const act = id => table().get(id) || EXTRA.get(id)?.(); export const allActs = () => [...table().values()];
// dq = سبب الشك بالنص، يروح لمن يضغط «راجعته» أو يعدل النص بنفسه. «راجعته» القديمة (١) كانت على كل النصوص، فالجديدة تنحفظ برقم النسخة
export const RV = 12; export const doubt = a => { const b = BASE.get(a.id); return b?.dq && a.x === b.x && a.how === b.how && same(a.d, b.d) && !(S.get('s/rev/' + a.id) >= RV) ? b.dq : ''; };

// ---------- الحين
let fake = null; export const setClock = d => { fake = d; };
export const clock = () => fake ? new Date(fake) : new Date(), today = () => at(clock());
export function at(date) {
  const n = T.now(S.get('set/place', PLACE), date), h = T.hijri(n.day), nx = T.add(n.day, 1), hn = T.hijri(nx);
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

// أعمال الصلاة (قبلها b وبعدها p) لها عداد حق كل صلاة
export const byPr = a => a.w === 'p' || a.w === 'b';
// حالة العمل بيوم معين: v الي سويته، n المطلوب، ok خلص
export function state(a, day, { sl, p, h } = {}) {
  const key = byPr(a) ? `${a.id}@${p}` : keyOf(a, sl), v = S.count(day, key);
  if (a.free) return { key, v, n: 0, ok: v > 0, free: 1 };                                    // بدون عدد محدد: تعد جم ما تبي
  if (byPr(a)) return { key, v, n: a.n || 1, ok: v >= (a.n || 1) };
  if (a.w === 'm' && a.per !== 'day') { h = h || T.hijri(day); const t = inMonth(a.id, h); if (a.tally) return { key, v: t, d: v, n: 0, ok: v > 0, tally: 1 }; return { key, v: t, d: v, n: a.n || 1, ok: t >= (a.n || 1), month: 1 }; }
  return { key, v, n: a.n || 1, ok: v >= (a.n || 1) };
}

// يخلي مجموع الشهر رقم معين: الزيادة على هاليوم، والنقص من هاليوم وبعدين الأيام الي قبله
export function setMonth(a, day, to) { const d = Math.max(0, to) - state(a, day).v; if (d >= 0) return S.addCount(day, a.id, d); let left = -d; const [from, end] = range(T.hijri(day)), L = [...S.days(a.id)].filter(([k, v]) => v > 0 && k >= from && k <= end).map(x => x[0]).sort((x, y) => (y === day) - (x === day) || (x < y ? 1 : -1)); for (const k of L) { const n = S.count(k, a.id), c = Math.min(n, left); S.setCount(k, a.id, n - c); if (!(left -= c)) break; } }

// ---------- القوائم
// ترتيب الأعمال حق صاحب البرنامج، ويوصل للباجي لمن يوصّله. ترتيب الكتب وأقسامها وعلاماتها حق كل شخص بروحه
const mineOrd = k => k.startsWith('bm/') || k === 'books' || k === 'secs';
export const ordGet = k => mineOrd(k) ? S.get('ord/' + k) ?? (boss() ? own('ord/' + k) : undefined) : own('ord/' + k), ordSet = (k, v) => mineOrd(k) ? S.set('ord/' + k, v ?? null) : setOwn('ord/' + k, v);
export function ordered(a, k, id = x => x.id, fresh = 1e4) { const o = ordGet(k); if (!o) return a; const i = new Map(o.map((x, j) => [x, j])); return a.map((x, j) => [x, (i.get(id(x)) ?? fresh) + j / 1e3]).sort((x, y) => x[1] - y[1]).map(x => x[0]); }
export const marks = id => ordered(S.list(`bm/${id}/`).sort((a, b) => a[0] - b[0]), 'bm/' + id, x => x[0]);
// دعاء المطالعة (r): ما ينحسب من الأعمال، زره فوق بصفحة الكتب
export const studyDua = () => allActs().find(a => a.w === 'r' && !a.of);
export const everyDay = () => ordered(allActs().filter(a => a.w === 'g'), 'g');
export const general = (day, sl) => ordered(allActs().filter(a => a.w === 'g' && (!a.wd || a.wd.includes(T.wday(day))) && (!sl || !a.sl || a.sl.includes(sl))), 'g');
// أيام ما يطلع فيها العمل: no فيها شهر كامل '9' أو يوم '10-1'
// w: اليوم بالأسبوع حق الصيام الي ثلاث أيام ورا بعض. إذا طاح العيد بواحد منهم ما يطلعون الثلاثة
const off = (a, h, w) => (a.no || []).some(k => k === String(h.m) || (w == null ? k === `${h.m}-${h.d}` : a.wd.some(x => k === `${h.m}-${h.d + x - w}`)));
// بدون يوم: كل القائمة للترتيب. مع يوم ووقت: بس الي ينسوى الحين (أعمال الليل بالليل، والجمعة يوم الجمعة)
export const month = (m, day, sl) => ordered(allActs().filter(a => a.w === 'm' && a.m === m && (!day || (!a.wd || a.wd.includes(T.wday(day))) && !off(a, T.hijri(day), a.wd && T.wday(day)) && (!sl || !a.sl || a.sl.includes(sl)))), 'm' + m);
// m = 0 يعني كل شهر
const monthHit = (a, h) => (a.m === h.m || a.m === 0) && !off(a, h);
const dayHit = (a, h) => monthHit(a, h) && (a.wk === undefined || T.wday(T.hkey(h.y, h.m, h.d)) === a.wk) && a.d.some(d => (d < 0 ? h.len + 1 + d : d) === h.d);
export const dated = (h, pt) => ordered(allActs().filter(a => a.w === 'd' && dayHit(a, h) && (a.pt || 'd') === pt), `d${h.m}-${h.d}${pt}`);
// أعمال أيام الأسبوع (w: 'k'): كميل ليلة الجمعة والندبة يومها... ما لها مربع بروحها، تطلع مع أعمال نفس التاريخ وبعدها
export const weekly = (wd, pt) => ordered(allActs().filter(a => a.w === 'k' && a.wd?.includes(wd) && (a.pt || 'd') === pt), `k${wd}${pt}`), hday = h => T.wday(T.hkey(h.y, h.m, h.d));
export const special = (h, pt) => { const L = dated(h, pt); return ordered([...L, ...weekly(hday(h), pt).filter(a => !L.some(x => x.t === a.t))], `d${h.m}-${h.d}${pt}`); };
// هالعمل حق هاليوم؟ (d وk بس)
export const onDay = (a, h) => a.w === 'k' ? !!a.wd?.includes(hday(h)) : special(h, a.pt || 'd').includes(a);
// تعقيب ينقال بشهر معين بس (mo) أو بيوم من الأسبوع بس (wd). المغرب والعشا يتبعون اليوم الجاي، فليلة الجمعة = مغرب الخميس. بدون يوم: كل القائمة
const prDay = (day, p) => p === 'maghrib' || p === 'isha' ? T.add(day, 1) : day;
export const taq = (p, day) => { const d = day && prDay(day, p), m = d && T.hijri(d).m; return ordered(allActs().filter(a => a.w === 'p' && (!a.p || a.p.includes(p)) && (!d || (!a.mo || a.mo.includes(m)) && (!a.wd || a.wd.includes(T.wday(d))))), 'p-' + p); };
export const before = () => ordered(allActs().filter(a => a.w === 'b'), 'b');
export const moText = a => a.w === 'p' && (a.mo || a.wd) ? [a.wd && `يوم ${a.wd.map(x => T.WD[x]).join(' و')}`, a.mo && `بشهر ${a.mo.map(m => MONTHS[m]).join(' و')}`].filter(Boolean).join(' ') + ' بس' : a.w === 'd' && a.m === 0 ? 'كل شهر' : '';
// تثبيت صاحب البرنامج يطلع عند الكل لمن يوصّله، والثاني يقدر يغيره عنده
export const pinned = id => !!(S.get('pin/' + id) ?? own('pin/' + id));
export const pin = (id, on) => { if (boss()) { S.del('pin/' + id); setOwn('pin/' + id, on ? 1 : null); } else S.set('pin/' + id, on ? 1 : 0); };
// المثبت أول، بعده الي ما خلص، والي خلص ينزل آخر شي
export const sort = (a, done) => a.map((x, i) => [x, (done(x) ? 2 : 0) + (pinned(x.id) ? 0 : 1) + i / 1e3]).sort((x, y) => x[1] - y[1]).map(x => x[0]);

export const taqDone = (day, p) => { const l = taq(p, day); return l.length > 0 && l.every(a => state(a, day, { p }).ok); };
export const events = h => (EVENTS[h.m] || []).filter(e => e[0] === h.d || e[0] === 30 && h.len === 29 && h.d === 29);
export const headline = h => { const e = events(h); return (e.find(x => x[3]) || [])[2] || (h.d >= 13 && h.d <= 15 && [7, 8, 9].includes(h.m) ? 'من الأيام البيض' : ''); };
export const monthName = h => (['رجب', 'شعبان', 'رمضان'].includes(MONTHS[h.m]) ? 'شهر ' : '') + MONTHS[h.m];

// ---------- الكتب: كل حساب كتبه بروحه (mb/…). s/book مكانها القديم عند صاحب البرنامج، و sync.js ينقلها لحسابه
export const book = id => S.get('mb/' + id) || (boss() ? S.get('s/book/' + id) : undefined);
export const books = () => { const L = S.list('mb/').map(([id, b]) => ['mb/' + id, id, b]), h = new Set(L.map(x => x[1])); return boss() ? [...L, ...S.list('s/book/').filter(x => !h.has(x[0])).map(([id, b]) => ['s/book/' + id, id, b])] : L; };
// الثمانية حق الكل: s/lib/<كتاب> يعني ملفه موجود بالمشترك. وهذي بطاقته بقائمة الشخص قبل ما ينزل الملف
export const forAll = id => id in BOOKS && !!S.get('s/lib/' + id), card = id => { const { t, n, size, h } = BOOKS[id]; return { t, n, size, h, cv: `img/bk/${id}.webp`, at: Object.keys(BOOKS).indexOf(id) + 1, seed: 1 }; };
// كتاب للتصفح: ما ينحسب من القراءة. كتب الأعمال جذي من البداية، وصاحبها يغيرها من صفحة الكتب (br)
export const browse = id => { const b = book(id)?.br; return b == null ? id in BOOKS : !!b; };
// الكتاب الي قاعد يقراه: آخر واحد فتحه، غير كتب التصفح
export const reading = () => { const ok = id => id && book(id) && !browse(id), l = S.get('last'); return ok(l) ? l : books().map(x => x[1]).filter(id => ok(id) && S.get('b/' + id)).sort((a, b) => S.rec('b/' + b).t - S.rec('b/' + a).t)[0]; };

// ---------- السجل
export function activeDays() { const s = new Set(); for (const id of S.acts()) for (const [d, v] of S.days(id)) if (v > 0) s.add(d); for (const [k, v] of S.list('rp/')) { const [d, b] = k.split('/'); if (v.length && !browse(b)) s.add(d); } return s; }
export function streak(day, set = activeDays()) { let n = 0, d = set.has(day) ? day : T.add(day, -1); while (set.has(d)) { n++; d = T.add(d, -1); } return n; }
// العمل الي عليه st (مثل دعاء العهد): الأيام الي انقرا فيها. ورا بعض now (اليوم الي ما خلص ما يقطعها)، وأطول مرة best، وكلها all
export function run(a, day) {
  const s = new Set(); for (const k of a.sl ? a.sl.map(x => `${a.id}.${x}`) : [a.id]) for (const [d, v] of S.days(k)) if (v >= (a.n || 1) && d <= day) s.add(d);
  let best = 0, n = 0, was; for (const d of [...s].sort()) { n = was && T.add(was, 1) === d ? n + 1 : 1; best = Math.max(best, n); was = d; } return { now: streak(day, s), best, all: s.size };
}
export const pagesOn = day => S.list(`rp/${day}/`).reduce((m, [k, v]) => { const b = k.split('/')[0]; if (!browse(b)) for (const p of v) m.add(b + ':' + p); return m; }, new Set()).size;
export function markPage(day, book, p) { const k = `rp/${day}/${book}/${S.get('l/dev')}`, a = S.get(k, []); if (!a.includes(p)) S.set(k, [...a, p].sort((x, y) => x - y)); }
