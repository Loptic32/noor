// تكبير الكلام: يقص الصفحة المصورة بين الكلمات ويعيد ترتيب السطور. ما يقرا الحروف ولا يغيرها، فالنص يبقى مثل المطبوع.
// ink: Uint8Array فيها 1 مكان الحبر. كل الأرقام على أساس صفحة سطورها تقريباً ٧٥ بكسل.

// ---------- القطع المتصلة
export function components(ink, W, H) {
  const lab = new Int32Array(W * H), par = [0]; let n = 0;
  const find = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  for (let y = 0; y < H; y++) for (let x = 0, i = y * W; x < W; x++, i++) {
    if (!ink[i]) continue; let l = 0;
    if (x && lab[i - 1]) l = lab[i - 1];
    if (y) for (let k = -1; k < 2; k++) { if (x + k < 0 || x + k >= W) continue; const q = lab[i - W + k]; if (!q) continue; if (!l) l = q; else if (q !== l) { const a = find(l), b = find(q); if (a !== b) { if (a < b) par[b] = a; else par[a] = b; } } }
    if (!l) { l = ++n; par[l] = l; } lab[i] = l;
  }
  const map = new Int32Array(n + 1); let c = 0; for (let i = 1; i <= n; i++) if (find(i) === i) map[i] = ++c; for (let i = 1; i <= n; i++) map[i] = map[find(i)];
  const x0 = new Int32Array(c + 1).fill(1e9), y0 = new Int32Array(c + 1).fill(1e9), x1 = new Int32Array(c + 1), y1 = new Int32Array(c + 1), area = new Int32Array(c + 1);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (lab[i]) { const l = lab[i] = map[lab[i]]; area[l]++; if (x < x0[l]) x0[l] = x; if (x >= x1[l]) x1[l] = x + 1; if (y < y0[l]) y0[l] = y; if (y >= y1[l]) y1[l] = y + 1; }
  return { lab, n: c, x0, y0, x1, y1, area };
}

// ارتفاع الحروف بالصفحة (وسيط الارتفاع موزون بالحبر، عشان الحركات ما تأثر)، نوحد فيه مقاس الكتب
export const SIZE = 33;
export function textSize(C, W, H) {
  const a = []; let tot = 0; for (let i = 1; i <= C.n; i++) { const h = C.y1[i] - C.y0[i]; if (h < H * .06 && C.x1[i] - C.x0[i] < W * .3 && C.area[i] > 30) { a.push([h, C.area[i]]); tot += C.area[i]; } }
  if (a.length < 60) return 0; a.sort((x, y) => x[0] - y[0]); let s = 0; for (const [h, q] of a) { s += q; if (s > tot / 2) return h; } return 0;
}

const near = (arr, f) => { let b = 0, v = Infinity; for (let i = 0; i < arr.length; i++) { const q = f(arr[i], i); if (q < v) { v = q; b = i; } } return b; };

// ---------- إطار الصفحة (مثل إطار المفاتيح) والخطوط
export function textArea(C, W, H) {
  const fr = new Uint8Array(C.n + 1); let big = 0;
  for (let i = 1; i <= C.n; i++) if (C.x1[i] - C.x0[i] > W * .6 && C.y1[i] - C.y0[i] > H * .6 || C.y1[i] - C.y0[i] > H * .5 && C.x1[i] - C.x0[i] < W * .15) { fr[i] = 1; big++; }
  let L = 0, R = W, T = 0, B = H;
  if (big) {
    const cx = W >> 1, cy = H >> 1, on = (x, y) => fr[C.lab[y * W + x]];
    const col = x => { let s = 0; for (let y = H * .3 | 0; y < H * .7; y += 2) s += on(x, y); return s > H * .2 * .04; }, row = y => { let s = 0; for (let x = W * .25 | 0; x < W * .75; x += 2) s += on(x, y); return s > W * .25 * .04; };
    L = cx; while (L > 0 && !col(L)) L--; R = cx; while (R < W - 1 && !col(R)) R++; T = cy; while (T > 0 && !row(T)) T--; B = cy; while (B < H - 1 && !row(B)) B++; L++; T++;
  }
  return { framed: big > 0, L, R, T, B, fr };
}

// ميل الصفحة المصورة: نجرب ميول وناخذ الي يخلي السطور أوضح. الرقم: كم بكسل ينزل السطر لكل بكسل يمين
export function tilt(ink, W, H) {
  const P = []; for (let y = 0; y < H; y++) for (let x = (y * 3) % 5; x < W; x += 5) if (ink[y * W + x]) P.push(x - W / 2, y); if (P.length < 2000) return 0; let best = 0, bv = -1;
  const val = t => { const h = new Float32Array(H + 1); for (let i = 0; i < P.length; i += 2) { const y = P[i + 1] - t * P[i]; if (y >= 0 && y < H) h[y | 0]++; } let s = 0; for (let y = 3; y < H; y++) { const d = h[y] + h[y - 1] - h[y - 2] - h[y - 3]; s += d * d; } return s; }, go = t => { const v = val(t); if (v > bv) { bv = v; best = t; } };
  go(0); for (let t = -.03; t <= .0301; t += .002) go(t); for (const d of [.001, .0005, .00025]) { const c = best; go(c - d); go(c + d); } return best;
}

function baselines(prof, H) {
  const k = [], sm = new Float32Array(H); let s = 0; for (let i = 0; i < 23; i++) { k[i] = .5 - .5 * Math.cos(2 * Math.PI * i / 22); s += k[i]; }
  let mx = 0; for (let y = 0; y < H; y++) { let v = 0; for (let j = 0; j < 23; j++) { const q = y + j - 11; if (q >= 0 && q < H) v += prof[q] * k[j]; } sm[y] = v / s; if (sm[y] > mx) mx = sm[y]; }
  const o = Array.from(sm.keys()).sort((a, b) => sm[b] - sm[a]), pk = []; for (const y of o) { if (sm[y] < mx * .13) break; if (pk.every(p => Math.abs(y - p) > 50)) pk.push(y); }
  // سطر فيه كلمة وحدة ما يعطي قمة عالية، ندور عليه بالمكان الفاضي بين السطور
  const g = pk.slice().sort((a, b) => a - b).map((v, i, a) => i ? v - a[i - 1] : 0).slice(1).sort((a, b) => a - b), pitch = g.length ? g[g.length >> 1] : 75;
  for (const y of o) { if (sm[y] < mx * .02) break; if (sm[y] < mx * .13) { const s = pk.slice().sort((a, b) => a - b), i = near(s, p => Math.abs(p - y)), lg = Math.min(pitch, i ? s[i] - s[i - 1] : 1e9, i < s.length - 1 ? s[i + 1] - s[i] : 1e9); if (Math.abs(s[i] - y) > Math.max(50, lg * .74)) pk.push(y); } }   // الحاشية سطورها أقرب من المتن
  // سطر قصير: لازم يكون قمة حقيقية مو طرف سطر ثاني
  return { pk: pk.filter(y => { for (let q = Math.max(0, y - 8); q <= Math.min(H - 1, y + 8); q++) if (sm[q] > sm[y] * 1.001) return false; return true; }).sort((a, b) => a - b), sm };
}

// ---------- الصفحة كلها: سطور وقطع
const WG = 15;
// ---------- وين تخلص الكلمة: صورة صغيرة لطرف القطعتين حول الفراغ، ومعاها مقاسات الفراغ بالنسبة لسطره. gaps.js تعلم منها على كتب المستخدم
import { sure } from './gaps.js';
export const FX = 40, FU = 48, FD = 24, FS = 4, FN = 2 * (FX / FS) * ((FU + FD) / FS) + 12;
export function feats(pcs, base, lab, side, W, H) {   // side: رقم القطعة + ١ حق كل قطعة حبر بهالسطر، و٠ للباجي. والفراغ الي أقل من ٤ دايماً داخل الكلمة
  const g = pcs.filter(p => !p.nl).map(p => Math.min(p.gap, 60)), s = g.slice().sort((a, b) => a - b), md = s.length ? s[s.length >> 1] : 10; let a = 6, b = 24; for (let t = 0; t < 10 && s.length > 5; t++) { let sa = 0, na = 0, sb = 0, nb = 0; for (const v of s) if (v < (a + b) / 2) { sa += v; na++; } else { sb += v; nb++; } if (!na || !nb) break; a = sa / na; b = sb / nb; }
  const nx = FX / FS, ny = (FU + FD) / FS, out = []; for (let j = 1; j < pcs.length; j++) {
    const r = pcs[j - 1], l = pcs[j]; if (l.gap < 4) { out.push(null); continue; } const f = new Float32Array(FN), y0 = Math.round(base((r.a + l.z) / 2)) - FU;
    for (let q = 0; q < 2; q++) { const x0 = q ? l.z - FX : r.a, xa = Math.max(0, -x0), xb = Math.min(FX, W - x0), o = q * nx * ny; for (let y = Math.max(0, -y0), ye = Math.min(FU + FD, H - y0); y < ye; y++) { const p = (y0 + y) * W + x0, d = o + (y / FS | 0) * nx; for (let x = xa; x < xb; x++) { const c = lab[p + x]; if (c) { const s = side[c]; if (s && (q ? s > j : s <= j)) f[d + (x / FS | 0)] += .0625; } } } }
    const n0 = 2 * nx * ny, G = Math.min(l.gap, 60), pv = j > 1 ? Math.min(r.gap, 60) : b, nv = j + 1 < pcs.length ? Math.min(pcs[j + 1].gap, 60) : b, rk = s.findIndex(v => v >= G) / Math.max(1, s.length); [G / 20, (G - a) / Math.max(4, b - a), (G - md) / 20, rk, a / 20, b / 20, pv / 20, nv / 20, Math.min(r.w, 120) / 60, Math.min(l.w, 120) / 60, Math.min(r.h, 80) / 40, Math.min(l.h, 80) / 40].forEach((v, i) => { f[n0 + i] = v; }); out.push(f);
  } return out;
}
export function analyze(ink, W, H, C = components(ink, W, H), slope = tilt(ink, W, H)) {
  // كل الحسبة على صفحة معدولة (Y0 و Y1)، والرسم من الصفحة نفسها
  const sh = x => slope * (x - W / 2), Y0 = new Float32Array(C.n + 1), Y1 = new Float32Array(C.n + 1); for (let i = 1; i <= C.n; i++) { const d = sh((C.x0[i] + C.x1[i]) / 2); Y0[i] = C.y0[i] - d; Y1[i] = C.y1[i] - d; }
  const A = textArea(C, W, H), n = C.n, use = new Uint8Array(n + 1), rules = []; let ink0 = 0, dropped = 0;
  for (let i = 1; i <= n; i++) {
    const cx = (C.x0[i] + C.x1[i]) / 2, cy = (C.y0[i] + C.y1[i]) / 2, w = C.x1[i] - C.x0[i], h = C.y1[i] - C.y0[i];
    if (A.fr[i] || cx < A.L || cx > A.R || cy < A.T || cy > A.B) continue;
    if (w > W * .16 && h - Math.abs(slope) * w < 16) { rules.push({ y: cy - sh(cx), x0: C.x0[i], x1: C.x1[i], a: C.y0[i], b: C.y1[i] }); continue; }
    if (C.area[i] <= 5 || h > 56 && w < 8) {   // غبار، أو خط السكانر الطويل
      dropped += C.area[i]; continue; } use[i] = 1; ink0 += C.area[i];
  }
  rules.sort((a, b) => a.y - b.y);
  const prof = new Float32Array(H), dx = Int16Array.from({ length: W }, (_, x) => Math.round(sh(x))); for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) if (use[C.lab[p]]) { const q = y - dx[x]; if (q >= 0 && q < H) prof[q]++; }
  const { pk } = baselines(prof, H); if (!pk.length) return { W, H, A, paras: [], lines: [], ink: ink0, placed: 0, rules, dropped };
  const line = new Int16Array(n + 1).fill(-1), body = new Uint8Array(n + 1);
  for (let i = 1; i <= n; i++) if (use[i]) {
    const h = Y1[i] - Y0[i], w = C.x1[i] - C.x0[i]; let best = -1, bv = 1e9;
    for (let k = 0; k < pk.length; k++) if (Y0[i] - 4 <= pk[k] + 6 && Y1[i] + 4 >= pk[k] - 8) { const v = h < 70 ? Math.abs(Y1[i] - pk[k]) : Math.abs((Y0[i] + Y1[i]) / 2 - pk[k] + 18); if (v < bv) { bv = v; best = k; } }
    // والدال والواو والراء الصغار قاعدين على السطر، فهم حروف مو حركات
    if (best >= 0 && (C.area[i] > 90 && (h > 20 || w > 24) || C.area[i] > 40 && h > 14 && w < 12 && Math.abs(Y1[i] - pk[best]) < 8 || C.area[i] > 55 && h > 13 && w > 11 && Y0[i] < pk[best] - 2 && Y1[i] > pk[best] - 7 && Y1[i] < pk[best] + 20)) { body[i] = 1; line[i] = best; }
  }
  // ختم (صلى الله عليه وآله) يطلع نقاط وايد: نخليه قطعة وحدة
  const gl = new Map(); {
    const g = 6, gw = Math.ceil(W / g), gh = Math.ceil(H / g), sp = new Uint8Array(gw * gh); for (let i = 1; i <= n; i++) if (use[i] && C.area[i] < 60) { const a = ((C.x0[i] + C.x1[i]) / 2 / g) | 0, b = ((C.y0[i] + C.y1[i]) / 2 / g) | 0; for (let y = Math.max(0, b - 1); y <= Math.min(gh - 1, b + 1); y++) for (let x = Math.max(0, a - 1); x <= Math.min(gw - 1, a + 1); x++) sp[y * gw + x] = 1; }
    const S = components(sp, gw, gh); for (let s = 1; s <= S.n; s++) {
      const bx0 = S.x0[s] * g, bx1 = S.x1[s] * g, by0 = S.y0[s] * g, by1 = S.y1[s] * g; if (bx1 - bx0 < 60 || by1 - by0 < 45 || bx1 - bx0 > 190 || by1 - by0 > 120) continue;
      const q = []; for (let i = 1; i <= n; i++) if (use[i] && C.area[i] < 900 && C.y1[i] - C.y0[i] < 60) { const cx = (C.x0[i] + C.x1[i]) / 2, cy = (C.y0[i] + C.y1[i]) / 2; if (cx >= bx0 && cx < bx1 && cy >= by0 && cy < by1) q.push(i); }
      if (q.length >= 14) { const k = near(pk, p => Math.abs(p - 18 - (by0 + by1) / 2 + sh((bx0 + bx1) / 2))); for (const i of q) { line[i] = k; body[i] = 1; gl.set(i, s); } }
    }
  }
  // كل نقطة أو حركة تروح للسطر الي حروفه أقرب لها
  {
    // على نص الدقة: أسرع أربع مرات ونفس النتيجة
    const w = W + 1 >> 1, h = H + 1 >> 1, d = new Uint16Array(w * h).fill(60000), src = new Int16Array(w * h).fill(-1); for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) { const l = C.lab[p]; if (l && body[l]) { const q = (y >> 1) * w + (x >> 1); d[q] = 0; src[q] = line[l]; } }
    for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) { let m = d[p], s = -1; if (!m) continue; if (x && d[p - 1] + 10 < m) { m = d[p - 1] + 10; s = p - 1; } if (y) { let q = p - w; if (d[q] + 10 < m) { m = d[q] + 10; s = q; } if (x && d[q - 1] + 14 < m) { m = d[q - 1] + 14; s = q - 1; } if (x < w - 1 && d[q + 1] + 14 < m) { m = d[q + 1] + 14; s = q + 1; } } if (s >= 0) { d[p] = m; src[p] = src[s]; } }
    for (let y = h - 1, p = w * h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--, p--) { let m = d[p], s = -1; if (!m) continue; if (x < w - 1 && d[p + 1] + 10 < m) { m = d[p + 1] + 10; s = p + 1; } if (y < h - 1) { let q = p + w; if (d[q] + 10 < m) { m = d[q] + 10; s = q; } if (x && d[q - 1] + 14 < m) { m = d[q - 1] + 14; s = q - 1; } if (x < w - 1 && d[q + 1] + 14 < m) { m = d[q + 1] + 14; s = q + 1; } } if (s >= 0) { d[p] = m; src[p] = src[s]; } }
    const bd = new Int32Array(n + 1).fill(1e9); for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) { const l = C.lab[p]; if (l && use[l] && !body[l]) { const q = (y >> 1) * w + (x >> 1); if (d[q] < bd[l]) { bd[l] = d[q]; line[l] = src[q]; } } }
    // نقطة قاعدة على السطر أو رقم حاشية مرفوع، وبعيدين عن الحروف: حق هالسطر حتى لو حرف من السطر الي فوق أقرب لهم
    for (let i = 1; i <= n; i++) if (use[i] && !body[i] && bd[i] > 40) { const k = pk.findIndex((p, q) => Math.abs(Y1[i] - p) <= 8 || Y1[i] <= p - 8 && Y1[i] >= Math.max(p - 38, q ? pk[q - 1] + (p - pk[q - 1]) * .55 : 0)); if (k >= 0) line[i] = k; }
    for (let i = 1; i <= n; i++) if (use[i] && line[i] < 0) line[i] = near(pk, p => Math.abs(p - Y1[i]));
  }
  // القطع بكل سطر، من اليمين لليسار
  // حركة فوق قطعتين متداخلتين: ننزل من مكانها عمودي ونشوف أي قطعة تحتها (أو فوقها)
  const under = (i, r) => { const x = (C.x0[i] + C.x1[i]) >> 1, y = (C.y0[i] + C.y1[i]) >> 1; for (let d = 1; d < 60; d++) for (const u of [0, -2, 2]) for (const v of [y + d, y - d]) { const l = x + u >= 0 && x + u < W && v >= 0 && v < H ? C.lab[v * W + x + u] : 0; if (l && body[l] && line[l] === line[i]) { const q = r.find(w => w.ids.includes(l)); if (q) return q; } } return null; };
  const by = pk.map(() => []); for (let i = 1; i <= n; i++) if (use[i]) by[line[i]].push(i);
  let lines = [], placed = 0; const pi = new Int16Array(n + 1);
  // خط السطر بالضبط: وين يقعد أغلب الحروف تحت قمة الحبر. نفس الرقم تقريباً بكل سطور الصفحة، فناخذ الوسط عشان سطر فيه آية ما يطلع مرفوع
  const seat = (ids, b) => ids.filter(i => body[i] && !gl.has(i) && Math.abs(Y1[i] - b) < 16), off = pk.map((b, k) => { const hs = new Float32Array(41), bd = seat(by[k], b); if (bd.length < 5) return null; for (const i of bd) { const q = Math.round(Y1[i] - b) + 20, w = Math.min(60, C.x1[i] - C.x0[i]); for (let d = -2; d < 3; d++) if (q + d >= 0 && q + d < 41) hs[q + d] += w * (3 - Math.abs(d)); } let m = 20; for (let q = 0; q < 41; q++) if (hs[q] > hs[m]) m = q; return m - 20; }), so = off.filter(v => v !== null).sort((a, b) => a - b), m0 = so.length ? so[so.length >> 1] : 0;
  pk.forEach((b, k) => {
    const ids = by[k]; if (!ids.length) return; const r = [];
    const bd = seat(ids, b), b1 = b + m0 + Math.max(-1, Math.min(1, (off[k] ?? m0) - m0)); let sl = 0, xm = 0; const on = bd.filter(i => Math.abs(Y1[i] - b1) < 6); if (on.length > 8) { const X = on.map(i => (C.x0[i] + C.x1[i]) / 2); xm = X.reduce((s, x) => s + x, 0) / X.length; let a = 0, z = 0; X.forEach((x, j) => { a += (x - xm) * (Y1[on[j]] - b1); z += (x - xm) ** 2; }); if (z > on.length * 1e4) sl = Math.max(-.01, Math.min(.01, a / z)); } const base = x => b1 + sl * (x - xm) + sh(x);
    for (const i of ids.filter(i => body[i]).sort((a, c) => C.x0[a] - C.x0[c])) { const a = C.x0[i], z = C.x1[i], t = r.at(-1); if (t && (t.z - a > Math.min(12, .45 * Math.min(z - a, t.z - t.a)) || (gl.has(i) && gl.get(i) === gl.get(t.ids.at(-1))))) { t.z = Math.max(t.z, z); t.ids.push(i); } else r.push({ a, z, ids: [i] }); }
    // الحركات تتبع حرفها، والنقطتين والنقطة لهم مكانهم بالسطر، ورقم الحاشية قطعة بروحه
    for (const i of ids.filter(i => !body[i]).sort((a, c) => C.x1[c] - C.x1[a])) { const c = (C.x0[i] + C.x1[i]) / 2, f = w => w.a <= c && c <= w.z ? 0 : Math.min(Math.abs(c - w.a), Math.abs(c - w.z)); if (r.length) { let q = r[near(r, f)]; if (r.some(w => w !== q && f(w) === f(q))) q = under(i, r) || q; const far = f(q), low = Y1[i] > b - 30 && Y0[i] < b + 6; if (far < 14 && (far < 3 || low || C.y1[i] - C.y0[i] < 16)) { q.ids.push(i); if (far > 2 && low) { q.a = Math.min(q.a, C.x0[i]); q.z = Math.max(q.z, C.x1[i]); } continue; } } r.push({ a: C.x0[i], z: C.x1[i], ids: [i] }); }
    r.sort((p, q) => q.z - p.z);
    // غبار: نقطة صغيرة بروحها بعيدة عن كل شي، ما تنرسم
    for (let j = r.length - 1; j >= 0; j--) { const w = r[j], s = w.ids.reduce((s, i) => s + C.area[i], 0); if (s < 60 && w.ids.every(i => !body[i]) && (!j || r[j - 1].a - w.z > 45) && (j === r.length - 1 || w.a - r[j + 1].z > 45)) { r.splice(j, 1); ink0 -= s; dropped += s; } } if (!r.length) return;
    let prev = null; const pcs = r.map(w => {
      let ya = 1e9, yb = 0, xa = 1e9, xb = 0, cnt = 0; for (const i of w.ids) { ya = Math.min(ya, C.y0[i]); yb = Math.max(yb, C.y1[i]); xa = Math.min(xa, C.x0[i]); xb = Math.max(xb, C.x1[i]); cnt += C.area[i]; }
      placed += cnt; const o = { ids: w.ids, x: xa, y: ya, bw: xb - xa, bh: yb - ya, up: base((w.a + w.z) / 2) - ya, w: w.z - w.a, a: w.a, z: w.z, off: xa - w.a, ov: Math.max(0, xb - w.z), lo: Math.max(0, w.a - xa), gap: prev === null ? 26 : prev - w.z, gl: gl.has(w.ids[0]) ? 1 : 0, nl: prev === null, h: yb - ya, n: cnt, k }; prev = w.a; return o;
    });
    pcs.forEach((p, j) => { for (const i of p.ids) pi[i] = j + 1; }); const F = feats(pcs, base, C.lab, pi, W, H); for (const p of pcs) for (const i of p.ids) pi[i] = 0; F.forEach((f, j) => { pcs[j + 1].sr = f ? sure(f) : 0; });
    lines.push({ b, x0: Math.min(...r.map(w => w.a)), x1: Math.max(...r.map(w => w.z)), pcs, top: Math.min(...pcs.map(p => p.y)), bot: Math.max(...pcs.map(p => p.y + p.bh)) });
  });
  // رأس الصفحة ورقمها ما يدخلون بالنص المكبر
  const full = lines.length ? Math.max(...lines.map(l => l.x1 - l.x0)) : 1; let headY = -1; const skip = [];
  if (!A.framed) { const hr = rules.find(r => r.y < H * .2 && r.x1 - r.x0 > full * .5); if (hr) headY = hr.y; }
  lines = lines.filter((l, i, a) => {
    const w = l.x1 - l.x0, num = w < full * .09 && l.pcs.length <= 6, edge = i === 0 && l.b < H * .16 || i === a.length - 1 && l.b > H * .8;
    const lead = i === 0 && l.b < H * .16 && l.pcs.reduce((s, p) => s + p.ids.filter(q => C.area[q] < 60 && C.y1[q] - C.y0[q] < 10).length, 0) > 28;   // رأس صفحة فيه خط نقاط
    if (l.b < headY || lead && !A.framed || num && edge && !A.framed) { skip.push(l); placed -= l.pcs.reduce((s, p) => s + p.n, 0); ink0 -= l.pcs.reduce((s, p) => s + p.n, 0); return false; } return true;
  });
  // الفقرات
  const q = (f, p) => { const v = lines.map(f).sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.floor(v.length * p))] ?? 0; }, peak = (f, s) => { const v = lines.map(f); let b = null, m = 0; for (const x of v) { const n = v.filter(y => Math.abs(y - x) < 13).length + s * x / 1e6; if (n > m) { m = n; b = x; } } const near = v.filter(y => Math.abs(y - b) < 13); return near.length > 2 ? near.reduce((a, c) => a + c, 0) / near.length : null; };
  // طرف العمود: وين تنتهي أغلب السطور. رقم الحديث الي طالع برا ما يخرب الحسبة
  const colR = peak(l => l.x1, 1) ?? q(l => l.x1, .85), colL = peak(l => l.x0, -1) ?? q(l => l.x0, .15), cw = colR - colL;
  const paras = []; let cur = null; const foot = rules.find(r => r.y > H * .3 && r.y > (lines[0]?.b ?? 0)); let inFoot = false; const close = () => { if (cur && cur.pcs.length) paras.push(cur); cur = null; };
  // بيت شعر: فراغ كبير بنص السطر، ويمه بيت ثاني أو داخل عن الحافتين. كل شطر بسطره
  for (const l of lines) { const big = l.pcs.reduce((m, p) => !p.nl && p.gap > (m?.gap ?? 0) ? p : m, null), at = big && (big.z + big.gap / 2 - l.x0) / (l.x1 - l.x0); l.v = big && big.gap > 38 && at > .4 && at < .6 && l.x1 - l.x0 > cw * .55 && l.pcs.filter(p => !p.nl && p.gap > big.gap * .62).length === 1 ? big : null; }
  for (const [li, l] of lines.entries()) {
    const mr = colR - l.x1, ml = l.x0 - colL, mid = mr > 45 && ml > 45 && Math.abs(mr - ml) < cw * .16 && l.x1 - l.x0 < cw * .86;
    if (foot && !inFoot && l.b > foot.y) { close(); inFoot = true; paras.push({ rule: true, pcs: [] }); }
    if (Math.abs(mr) > 32 || mid || (cur && cur.mid)) close();
    if (l.v && (mr > 20 && ml > 20 || lines[li - 1]?.v || lines[li + 1]?.v)) { close(); const k = l.pcs.indexOf(l.v); for (const h of [l.pcs.slice(0, k), l.pcs.slice(k)]) paras.push({ pcs: h, mid: true, verse: true, foot: inFoot, ind: false }); continue; }
    if (!cur) cur = { pcs: [], mid, foot: inFoot, ind: mr > 32 && !mid }; for (const p of l.pcs) cur.pcs.push(p); if (ml > 60 || mid) close();
  } close();
  // السطر ينكسر بس بين كلمتين. pr: شكثر واثقين إن قبل القطعة كلمة يديدة
  const wide = []; for (const { pcs: p } of paras) p.forEach((i, j) => {
    if (!j) { i.brk = false; i.pr = 0; return; } i.pr = i.nl ? 1 : i.sr; const pv = p[j - 1], small = i.w <= 24 && i.h <= 40, comma = i.w <= 18 && i.h <= 34 && i.up <= 25 || small && i.up - i.bh > 14;   // فاصلة أو نقطة أو رقم هامش: ما تبدي سطر
    if (comma && !i.nl) i.pr = Math.min(i.pr, .2); if (!i.nl) { if (pv.gl) i.pr = Math.max(i.pr, comma ? 0 : .99); else if (i.gl) i.pr = .55; } i.brk = i.pr > .5; if (i.pr > .9 && !i.nl) wide.push(i.gap);
  });
  // ألف أو دال أو راء بروحها مو كلمة، والقوس يتبع الي يمه: القطعة الوحيدة تلصق بالجهة الأقرب لها
  for (const { pcs: p } of paras) for (let j = 1; j < p.length; j++) { const i = p[j], nx = p[j + 1]; if (!i.brk || i.nl || i.gl || !nx?.brk || nx.nl) continue; const a = Math.max(1, i.gap), b = Math.max(1, nx.gap); if (i.w < 22 && i.h > 14 && !(i.pr > .97 && nx.pr > .97)) (i.pr < nx.pr ? i : nx).brk = false; else if (i.w < 36 && Math.min(a, b) < .6 * Math.max(a, b)) (a < b ? i : nx).brk = false; }
  wide.sort((a, b) => a - b); const space = wide.length > 8 ? Math.min(26, Math.max(11, wide[wide.length >> 1])) : WG;
  // فراغ أصغر وايد من العادي: ما ينحسب بين كلمتين إلا إذا أكيد
  for (const { pcs: p } of paras) for (const i of p) if (i.brk && !i.nl && i.gap < space * .55 && i.pr < .95) i.brk = false;
  const end = lines.at(-1), more = !!end && end.x0 - colL < 40;
  return { W, H, A, slope, space, more, paras, lines, skip, rules, foot, ink: ink0, placed, dropped, colL, colR };
}

// ---------- ترتيب السطور على عرض الشاشة. scale: جم بكسل شاشة لكل بكسل صفحة
export function layout(R, width, scale, { pad = 14, ind = 30 } = {}) {
  const W = width / scale - 2 * pad, lh = 90, out = [], SP = R.space, last = R.paras.at(-1); let y = Math.max(64, ...(R.paras[0]?.pcs || []).map(p => p.up + 4));
  R.paras.forEach((p, pi) => {
    if (p.rule) { out.push({ rule: true, y: y - 40 }); y += 26; return; }
    // كلمات الفقرة. gp: الفراغ قبلها، نفسه لكل الكلمات عشان السطر يطلع موحد
    let g = []; for (const it of p.pcs) if (it.brk || !g.length) g.push([it]); else g.at(-1).push(it);
    const sum = a => a.reduce((s, i, j) => s + i.w + (j ? i.gap : 0), 0), parts = [], cut = a => { if (sum(a) + a[0].ov + a.at(-1).lo <= W || a.length < 2) { parts.push(a); return; } let b = 1; for (let j = 1; j < a.length; j++) if (a[j].pr + a[j].gap / 200 > a[b].pr + a[b].gap / 200) b = j; cut(a.slice(0, b)); cut(a.slice(b)); }; for (const q of g) cut(q);
    const T = parts.map(q => ({ q, w: sum(q), gp: q[0].brk ? SP : q[0].gap, ov: q[0].ov, lo: q.at(-1).lo, pr: Math.max(.02, q[0].pr) })), n = T.length, id = p.ind && !p.mid ? ind : 0;
    // أحسن توزيع للفقرة كلها: سطور مليانة، وفراغاتها متقاربة، والكسر بالأماكن الأكيدة
    const best = new Float64Array(n + 1).fill(1e15), from = new Int32Array(n + 1), room = new Float64Array(n + 1); best[0] = 0; const cont = R.more && p === last;
    for (let i = 0; i < n; i++) { if (best[i] > 1e14) continue; const w0 = W - (i ? 0 : id) - T[i].ov; let w = 0, sp = 0; for (let j = i; j < n; j++) { if (j > i) { w += T[j].gp; sp++; } w += T[j].w; const rm = w0 - w - T[j].lo, end = j === n - 1; if (rm < -sp * SP * .22 && j > i) break; const s = sp ? rm / sp / SP : rm > W * .12 ? 9 : 1; let c = end && (!cont || rm > W * .4) ? (rm < 0 ? s * s * 20 : 0) : p.mid ? (rm / W) ** 2 * 4 : s < 0 ? s * s * 20 : s * s + (s > 2.2 ? (s - 2.2) * 6 : 0); if (!end) c += -Math.log(T[j + 1].pr) * 7 + (T[j + 1].q.length < 2 && T[j + 1].w < 45 ? .6 : 0); c += .15; if (best[i] + c < best[j + 1]) { best[j + 1] = best[i] + c; from[j + 1] = i; room[j + 1] = rm; } } }
    const L = []; for (let j = n; j > 0; j = from[j]) L.push([from[j], j]); L.reverse();
    for (const [i, j] of L) {
      const ln = T.slice(i, j), rm = room[j], end = j === n, use = ln.length - 1, just = !p.mid && use && (!end || cont && rm < W * .4 || rm < 0), ex = just ? Math.min(SP * 3.4, rm / use) : 0;
      let x = W - (i ? 0 : id) + pad - ln[0].ov - (p.mid ? rm / 2 : 0); const mine = []; ln.forEach((t, k) => { if (k) x -= t.gp + ex; t.q.forEach((q, m) => { if (m) x -= q.gap; x -= q.w; mine.push({ p: q, x: x + q.off, y: y - q.up, base: y, pi }); }); }); out.push(...mine);
      // حرف طالع عن الحافة شعرة: نرجّع السطر كله داخل الصفحة
      const lo = Math.min(...mine.map(q => q.x)), hi = Math.max(...mine.map(q => q.x + q.p.bw)), full = W + 2 * pad; if (lo < 1 || hi > full - 1) { const d = hi - lo > full - 2 ? 1 - lo : lo < 1 ? 1 - lo : full - 1 - hi; for (const q of mine) q.x += d; }
      y += lh;
    }
    y += lh * (p.mid ? .1 : .14);
  });
  return { items: out, height: y + 8, width: width / scale };
}
