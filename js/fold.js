// قلب البحث: يوحد كتابة الكلام، ويفهم السؤال، ويطابق. بدون أي شي من الصفحة، فيشتغل بعامل بعد
const MARK = /[\u0610-\u061a\u064b-\u0655\u0657-\u065f\u06d6-\u06ed\u0640\u200b-\u200f\u202a-\u202e]/, ALEF = '\u0670', L = '\u0621-\u064a0-9', OUT = `[^${L}]`, IS = new RegExp(`[${L}]`), DIG = '٠١٢٣٤٥٦٧٨٩';
// يرجع [الكلام موحد، ومكان كل حرف بالأصل]. بدون تشكيل ولا همزات، و ة = ه، و ى = ي
// alt حق الرسم العثماني: الألف الصغيرة تصير ألف (ٱلسَّمَٰوَٰت = السماوات، ٱلصَّلَوٰة = الصلاة)
export function fold(s, alt) {
  let o = ''; const m = [];
  for (let i = 0; i < s.length; i++) {
    let c = s[i];
    if (c === ALEF || c === '\u0656') { if (!alt || c !== ALEF || s[i - 1] === 'ى') continue; if (s[i - 1] === 'و') { o = o.slice(0, -1); m.pop(); } o += 'ا'; m.push(i); continue; }
    if (MARK.test(c) || c === 'ء') { if (c === 'ء' && i + 1 < s.length && !IS.test(s[i + 1])) continue; continue; }
    if (c === 'أ' || c === 'إ' || c === 'آ' || c === 'ٱ') c = 'ا'; else if (c === 'ى' || c === 'ئ') c = 'ي'; else if (c === 'ة') c = 'ه'; else if (c === 'ؤ') c = 'و'; else { const d = DIG.indexOf(c); if (d >= 0) c = String(d); }
    // يَٰٓأَيُّهَا بالرسم العثماني كلمة وحدة، والناس تكتبها كلمتين
    if (c === 'ي' && /^[\u064b-\u0652\u06e1]*\u0670/.test(s.slice(i + 1, i + 4)) && /(^|[^\u0621-\u064a])([وف][\u064b-\u0652\u06e1]*)?$/.test(s.slice(Math.max(0, i - 4), i))) { o += 'يا '; m.push(i, i, i); while (i + 1 < s.length && (MARK.test(s[i + 1]) || s[i + 1] === ALEF)) i++; continue; }
    o += c; m.push(i);
  }
  m.push(s.length); return [o, m];
}
// نفس fold(s)[0] بس أسرع عشر مرات وبدون أماكن الحروف، حق كلام الكتب
export const quick = s => s.replace(/[\u0610-\u061a\u064b-\u0655\u0657-\u065f\u06d6-\u06ed\u0640\u200b-\u200f\u202a-\u202eء\u0670\u0656]+/g, '').replace(/[أإآٱ]/g, 'ا').replace(/[ىئ]/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/[٠-٩]/g, d => DIG.indexOf(d));
export const isUth = s => /[\u0671\u06e1\u0656\u0657\u065e]/.test(s);
const PRE = '(?:[وف])?(?:[بكل])?(?:ال|لل)?', esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// «الرزق» و«للرزق» و«رزقك» كلها رزق. والكلمة لازم تبدي من أولها: «قضاء» ما تطلع «انقضاء»
const core = w => w === 'الله' ? '(?:ا?لله|اله)' : esc(w.replace(/^(?:[وف]?[بك]?ال|[وف]?لل)(?=.{3})/, ''));
export function ask(q) {
  const w = [...new Set(fold(q)[0].split(new RegExp(OUT + '+')).filter(Boolean))].slice(0, 12); if (!w.length || w.join('').length < 2) return null;
  const c = w.map(core), one = c.map((x, i) => new RegExp(`(?:^|${OUT})(${PRE})(${x})`, 'g')), all = fold(q)[0].split(new RegExp(OUT + '+')).filter(Boolean).map(core);
  return { q, w, c, raw: w.map(x => x === 'الله' ? 'لله' : x.replace(/^(?:[وف]?[بك]?ال|[وف]?لل)(?=.{3})/, '')), one, full: new RegExp(`(?:^|${OUT})(${PRE})(${all.join(`${OUT}+${PRE}`)})`, 'g') };
}
const at = (r, f) => { const o = []; r.lastIndex = 0; let m; while ((m = r.exec(f)) && o.length < 400) { const a = m.index + m[0].length - m[1].length - m[2].length; let z = m.index + m[0].length, e = z; while (e < f.length && IS.test(f[e])) e++; o.push([a, e, e === z ? 1 : 0]); r.lastIndex = Math.max(r.lastIndex, z); } return o; };
// t: ٣ نفس الجملة، ٢ الكلمات قريبة من بعض، ١ متفرقة بنفس النص. x: كم كلمة طابقت بالضبط. R: مواضعها
export function hit(f, Q) {
  for (const r of Q.raw) if (!f.includes(r)) return null; const P = at(Q.full, f); if (P.length) return { t: 3, x: P.some(p => p[2]) ? 1 : 0, R: P, a: (P.find(p => p[2]) || P[0])[0], n: P.length };
  if (Q.w.length < 2) return null; const W = Q.one.map(r => at(r, f)); if (W.some(x => !x.length)) return null;
  const GAP = 24 + 14 * Q.w.length; let best = null; for (const s of W[0]) { const g = W.map(x => x.reduce((b, y) => Math.abs(y[0] - s[0]) < Math.abs(b[0] - s[0]) ? y : b)), lo = Math.min(...g.map(y => y[0])), hi = Math.max(...g.map(y => y[0])); if (!best || hi - lo < best.d) best = { d: hi - lo, g, lo }; }
  return best.d <= GAP ? { t: 2, x: best.g.every(y => y[2]) ? 1 : 0, R: best.g, a: best.lo, n: 1 } : { t: 1, x: 0, R: best.g, a: best.lo, n: 1 };
}
export const score = (h, f) => h.t * 100 + h.x * 25 + (h.a < 3 ? 12 : 0) - Math.min(20, f.length / 40);
const html = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// يلون المواضع بالكلام الأصلي. W: كم حرف قبل وبعد أول موضع، وإذا ما انعطى يرجع الكلام كامل
export function paint(s, m, R, W) {
  const L2 = R.map(([a, z]) => { let e = m[z]; while (e > m[z - 1] + 1 && !/[\u0621-\u064a\u0671\u064b-\u0655\u0670\u06d6-\u06ed0-9٠-٩]/.test(s[e - 1])) e--; return [m[a], e]; }).sort((x, y) => x[0] - y[0]); let b = 0, z = s.length;
  if (W) { const a = L2[0][0]; b = a <= W ? 0 : s.lastIndexOf(' ', a - W) + 1; z = a + W * 2.6 >= s.length ? s.length : s.indexOf(' ', a + W * 2.4); if (z < 0) z = s.length; }
  let o = b ? '…' : '', p = b; for (const [a, e] of L2) { if (a < p || a >= z) continue; const q = Math.min(e, z); o += html(s.slice(p, a)) + '<mark>' + html(s.slice(a, q)) + '</mark>'; p = q; } return o + html(s.slice(p, z)) + (z < s.length ? '…' : '');
}
// أقرب كلمة لكلمة ما لقيناها: حرف واحد غلط، أو حرفين إذا طويلة
export function close(w, words) {
  const D = w.length > 6 ? 2 : 1; let best = null, bd = D + .5; for (const [x, n] of words) { if (Math.abs(x.length - w.length) > D || x === w) continue; const d = dist(w, x, D) - Math.min(.4, n / 1000) + (x[0] === w[0] ? 0 : .3); if (d < bd) { bd = d; best = x; } } return best;
}
function dist(a, b, D) { let p = Array.from({ length: b.length + 1 }, (_, i) => i), pp; for (let i = 1; i <= a.length; i++) { const c = [i]; let lo = i; for (let j = 1; j <= b.length; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1); c.push(v); lo = Math.min(lo, v); } if (lo > D) return 9; pp = p; p = c; } return p[b.length]; }
