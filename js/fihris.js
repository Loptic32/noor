// فهرس الكتاب مقسم أجزاء: كتاب بجزء واحد، أو أجزاء بملف واحد (الكافي والبصائر)، أو كل جزء بملفه (الإقبال ومرآة الكمال)
import * as A from './acts.js'; import { INDEX } from '../data/index.js'; import { norm } from './ui.js';
const ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن'], SETS = [['iq1', 'iq2', 'iq3'], ['mk1', 'mk2', 'mk3']];
// كتب ينعرفون من عدد صفحاتهم مع اسمهم (أو حجم ملفهم إذا تغير الاسم)
const KNOW = [['kafi', 2674], ['basair', 1230, /بصائر/, 37368531], ['mikyal', 648, /مكيال/, 18312696], ['kamil', 611, /زيارات/, 16725348], ['ghayba', 599, /غيب/, 17452763], ['muraj', 489, /مراجعات/, 9643127]];
const parse = (s, k = 0) => s.trim().split('\n').map(l => { const h = l[0] === '%' ? 2 : l[0] === '#' ? 1 : 0, i = l.lastIndexOf(' '); return [l.slice(h ? 1 : 0, i), +l.slice(i + 1) + k, h ? 0 : 1, , h === 2]; });
// ترتيب أجزاء الكافي بالملف من قياس غلاف كل جزء. إذا ما تطابقوا نمشي على الترتيب العادي
async function order(doc, V) {
  const left = V.map((_, i) => i), r = []; let p = 1; try { while (left.length) { const [, , w, h] = (await doc.getPage(p)).view, d = i => Math.hypot(V[i].s[0] - w, V[i].s[1] - h), b = left.reduce((x, y) => d(y) < d(x) ? y : x); if (d(b) > .3) throw 0; r.push(b); left.splice(left.indexOf(b), 1); p += V[b].n; } return r; } catch { return V.map((_, i) => i); }
}
// العلامات الي داخل ملف الـ PDF، بكل مستوياتها
async function marks(doc) {
  const page = async d => { if (typeof d === 'string') d = await doc.getDestination(d); return d ? (typeof d[0] === 'number' ? d[0] + 1 : await doc.getPageIndex(d[0]).then(i => i + 1)) : 0; }, r = [], vol = t => /(^|\s)(ال)?(جزء|مجلد)(\s|$)|^ج\s*[\d٠-٩]/.test(t);
  const walk = async (L, s) => { for (const x of L || []) { const p = await page(x.dest).catch(() => 0), t = x.title.trim(); if (p && t) r.push([t, p, s, , !s && x.items?.length && vol(t)]); await walk(x.items, 1); } }; await walk(await doc.getOutline(), 0); return r;
}
// كل جزء: id ملفه، k رقمه، t اسمه (فاضي إذا الكتاب جزء واحد)، a و z أول وآخر صفحة له، I عناوينه
function cut(id, L) { const r = []; for (const x of L) { if (x[4]) r.push({ id, k: id + ':' + r.length, t: x[0], a: x[1], I: [] }); else { if (!r.length) r.push({ id, k: id, t: '', a: 1, I: [] }); r.at(-1).I.push(x); } } if (!r.length) r.push({ id, k: id, t: '', a: 1, I: [] }); r.forEach((x, i) => { x.z = r[i + 1] ? r[i + 1].a - 1 : Infinity; }); return r; }
export async function parts(id, bk, doc) {
  const { TEXT, KAFI } = await import('../data/fihris.js'), of = x => INDEX[x] || parse(TEXT[x]), set = SETS.find(s => s.includes(id))?.filter(x => A.book(x) || A.forAll(x));
  if (set?.length > 1) return set.map(x => ({ id: x, k: x, t: 'الجزء ' + ORD[x[2] - 1], a: 1, z: Infinity, I: of(x) }));
  if (INDEX[id] || TEXT[id]) return cut(id, of(id)); const n = doc.numPages, t = norm(bk.t || ''), kn = KNOW.find(([, m, r, s]) => m === n && (!r || r.test(t) || s === bk.size))?.[0];
  if (kn === 'kafi') { let p = 0; return (await order(doc, KAFI)).map(v => { const b = KAFI[v], r = { id, v, k: id + ':' + v, t: 'الجزء ' + ORD[v], a: p + 1, z: p + b.n, I: parse(b.x, p) }; p += b.n; return r; }).sort((a, b) => a.v - b.v); }
  return cut(id, kn ? of(kn) : await marks(doc).catch(() => []));
}
// حق البحث: عناوين الكتاب بدون ما نفتح ملفه. الكافي كل جزء بروحه (v)، وصفحاته من أول الجزء
export async function heads(id, bk) {
  const { TEXT, KAFI } = await import('../data/fihris.js'); if (INDEX[id] || TEXT[id]) return [{ t: '', I: INDEX[id] || parse(TEXT[id]) }];
  const t = norm(bk.t || ''), kn = KNOW.find(([, m, r, s]) => m === bk.n && (!r || r.test(t) || s === bk.size))?.[0]; return kn === 'kafi' ? KAFI.map((b, v) => ({ v, t: 'الجزء ' + ORD[v], I: parse(b.x) })) : kn ? [{ t: '', I: parse(TEXT[kn]) }] : [];
}
