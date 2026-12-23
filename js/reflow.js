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

function baselines(prof, H) {
  const k = [], sm = new Float32Array(H); let s = 0; for (let i = 0; i < 23; i++) { k[i] = .5 - .5 * Math.cos(2 * Math.PI * i / 22); s += k[i]; }
  let mx = 0; for (let y = 0; y < H; y++) { let v = 0; for (let j = 0; j < 23; j++) { const q = y + j - 11; if (q >= 0 && q < H) v += prof[q] * k[j]; } sm[y] = v / s; if (sm[y] > mx) mx = sm[y]; }
  const o = Array.from(sm.keys()).sort((a, b) => sm[b] - sm[a]), pk = []; for (const y of o) { if (sm[y] < mx * .13) break; if (pk.every(p => Math.abs(y - p) > 50)) pk.push(y); }
  // سطر فيه كلمة وحدة ما يعطي قمة عالية، ندور عليه بالمكان الفاضي بين السطور
  const g = pk.slice().sort((a, b) => a - b).map((v, i, a) => i ? v - a[i - 1] : 0).slice(1).sort((a, b) => a - b), pitch = g.length ? g[g.length >> 1] : 75;
  for (const y of o) { if (sm[y] < mx * .02) break; if (sm[y] < mx * .13 && pk.every(p => Math.abs(y - p) > pitch * .74)) pk.push(y); }
  // سطر قصير: لازم يكون قمة حقيقية مو طرف سطر ثاني
  return { pk: pk.filter(y => { for (let q = Math.max(0, y - 8); q <= Math.min(H - 1, y + 8); q++) if (sm[q] > sm[y] * 1.001) return false; return true; }).sort((a, b) => a - b), sm };
}

// ---------- الصفحة كلها: سطور وقطع
// الفراغ بين الكلمات يختلف من سطر لسطر، فنحسبه لكل سطر: فراغات صغيرة داخل الكلمة وكبيرة بين الكلمات
function wordGap(gaps) {
  const g = gaps.filter(v => v > 3).map(v => Math.min(v, 60)); if (g.length < 6) return WG; let a = 8, b = 32;
  for (let t = 0; t < 12; t++) { let sa = 0, na = 0, sb = 0, nb = 0; const m = (a + b) / 2; for (const v of g) if (v < m) { sa += v; na++; } else { sb += v; nb++; } if (!na || !nb) return WG; a = sa / na; b = sb / nb; }
  return b - a < 8 ? WG : Math.min(24, Math.max(12, a * .4 + b * .6));
}
const WG = 15;
export function analyze(ink, W, H, C = components(ink, W, H)) {
  const A = textArea(C, W, H), n = C.n, use = new Uint8Array(n + 1), rules = []; let ink0 = 0, dropped = 0;
  for (let i = 1; i <= n; i++) {
    const cx = (C.x0[i] + C.x1[i]) / 2, cy = (C.y0[i] + C.y1[i]) / 2, w = C.x1[i] - C.x0[i], h = C.y1[i] - C.y0[i];
    if (A.fr[i] || cx < A.L || cx > A.R || cy < A.T || cy > A.B) continue;
    if (w > W * .16 && h < 16) { rules.push({ y: cy, x0: C.x0[i], x1: C.x1[i] }); continue; }
    if (C.area[i] <= 5) { dropped += C.area[i]; continue; } use[i] = 1; ink0 += C.area[i];
  }
  rules.sort((a, b) => a.y - b.y);
  const prof = new Float32Array(H); for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) if (use[C.lab[p]]) prof[y]++;
  const { pk } = baselines(prof, H); if (!pk.length) return { W, H, A, paras: [], lines: [], ink: ink0, placed: 0, rules, dropped };
  const line = new Int16Array(n + 1).fill(-1), body = new Uint8Array(n + 1);
  for (let i = 1; i <= n; i++) if (use[i]) {
    const h = C.y1[i] - C.y0[i], w = C.x1[i] - C.x0[i]; let best = -1, bv = 1e9;
    for (let k = 0; k < pk.length; k++) if (C.y0[i] - 4 <= pk[k] + 6 && C.y1[i] + 4 >= pk[k] - 8) { const v = h < 70 ? Math.abs(C.y1[i] - pk[k]) : Math.abs((C.y0[i] + C.y1[i]) / 2 - pk[k] + 18); if (v < bv) { bv = v; best = k; } }
    if (best >= 0 && C.area[i] > 90 && (h > 20 || w > 24)) { body[i] = 1; line[i] = best; }
  }
  // ختم (صلى الله عليه وآله) يطلع نقاط وايد: نخليه قطعة وحدة
  const gl = new Map(); {
    const g = 6, gw = Math.ceil(W / g), gh = Math.ceil(H / g), sp = new Uint8Array(gw * gh); for (let i = 1; i <= n; i++) if (use[i] && C.area[i] < 60) { const a = ((C.x0[i] + C.x1[i]) / 2 / g) | 0, b = ((C.y0[i] + C.y1[i]) / 2 / g) | 0; for (let y = Math.max(0, b - 1); y <= Math.min(gh - 1, b + 1); y++) for (let x = Math.max(0, a - 1); x <= Math.min(gw - 1, a + 1); x++) sp[y * gw + x] = 1; }
    const S = components(sp, gw, gh); for (let s = 1; s <= S.n; s++) {
      const bx0 = S.x0[s] * g, bx1 = S.x1[s] * g, by0 = S.y0[s] * g, by1 = S.y1[s] * g; if (bx1 - bx0 < 60 || by1 - by0 < 45 || bx1 - bx0 > 190 || by1 - by0 > 120) continue;
      const q = []; for (let i = 1; i <= n; i++) if (use[i] && C.area[i] < 900 && C.y1[i] - C.y0[i] < 60) { const cx = (C.x0[i] + C.x1[i]) / 2, cy = (C.y0[i] + C.y1[i]) / 2; if (cx >= bx0 && cx < bx1 && cy >= by0 && cy < by1) q.push(i); }
      if (q.length >= 14) { const k = near(pk, p => Math.abs(p - 18 - (by0 + by1) / 2)); for (const i of q) { line[i] = k; body[i] = 1; gl.set(i, s); } }
    }
  }
  // كل نقطة أو حركة تروح للسطر الي حروفه أقرب لها
  {
    const d = new Uint16Array(W * H).fill(60000), src = new Int16Array(W * H).fill(-1); for (let p = 0; p < W * H; p++) { const l = C.lab[p]; if (l && body[l]) { d[p] = 0; src[p] = line[l]; } }
    const rl = (p, q, c) => { const v = d[q] + c; if (v < d[p]) { d[p] = v; src[p] = src[q]; } };
    for (let y = 0; y < H; y++) for (let x = 0, p = y * W; x < W; x++, p++) { if (!d[p]) continue; if (x) rl(p, p - 1, 5); if (y) { rl(p, p - W, 5); if (x) rl(p, p - W - 1, 7); if (x < W - 1) rl(p, p - W + 1, 7); } }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1, p = y * W + x; x >= 0; x--, p--) { if (!d[p]) continue; if (x < W - 1) rl(p, p + 1, 5); if (y < H - 1) { rl(p, p + W, 5); if (x) rl(p, p + W - 1, 7); if (x < W - 1) rl(p, p + W + 1, 7); } }
    const bd = new Int32Array(n + 1).fill(1e9); for (let p = 0; p < W * H; p++) { const l = C.lab[p]; if (l && use[l] && !body[l] && d[p] < bd[l]) { bd[l] = d[p]; line[l] = src[p]; } }
    for (let i = 1; i <= n; i++) if (use[i] && line[i] < 0) line[i] = near(pk, p => Math.abs(p - C.y1[i]));
  }
  // القطع بكل سطر، من اليمين لليسار
  const by = pk.map(() => []); for (let i = 1; i <= n; i++) if (use[i]) by[line[i]].push(i);
  let lines = [], placed = 0;
  pk.forEach((b, k) => {
    const ids = by[k]; if (!ids.length) return; const r = [];
    for (const i of ids.filter(i => body[i]).sort((a, c) => C.x0[a] - C.x0[c])) { const a = C.x0[i], z = C.x1[i], t = r.at(-1); if (t && (a - t.z < 4 || (gl.has(i) && gl.get(i) === gl.get(t.ids.at(-1))))) { t.z = Math.max(t.z, z); t.ids.push(i); } else r.push({ a, z, ids: [i] }); }
    for (const i of ids) if (!body[i]) { const c = (C.x0[i] + C.x1[i]) / 2, f = w => w.a <= c && c <= w.z ? 0 : Math.min(Math.abs(c - w.a), Math.abs(c - w.z)); if (r.length) { const q = r[near(r, f)]; if (f(q) < 14) { q.ids.push(i); continue; } } r.push({ a: C.x0[i], z: C.x1[i], ids: [i] }); }
    r.sort((p, q) => q.z - p.z); let prev = null; const pcs = r.map(w => {
      let ya = 1e9, yb = 0, xa = 1e9, xb = 0, cnt = 0; for (const i of w.ids) { ya = Math.min(ya, C.y0[i]); yb = Math.max(yb, C.y1[i]); xa = Math.min(xa, C.x0[i]); xb = Math.max(xb, C.x1[i]); cnt += C.area[i]; }
      placed += cnt; const o = { ids: w.ids, x: xa, y: ya, bw: xb - xa, bh: yb - ya, up: b - ya, w: w.z - w.a, a: w.a, z: w.z, off: xa - w.a, ov: Math.max(0, xb - w.z), lo: Math.max(0, w.a - xa), gap: prev === null ? 26 : Math.max(prev - w.z, 2), nl: prev === null, h: yb - ya, n: cnt, k }; prev = w.a; return o;
    });
    const wg = wordGap(pcs.filter(p => !p.nl).map(p => p.gap)); for (const p of pcs) p.wg = wg;
    lines.push({ b, x0: Math.min(...r.map(w => w.a)), x1: Math.max(...r.map(w => w.z)), pcs, top: Math.min(...pcs.map(p => p.y)), bot: Math.max(...pcs.map(p => p.y + p.bh)) });
  });
  // رأس الصفحة ورقمها ما يدخلون بالنص المكبر
  const full = lines.length ? Math.max(...lines.map(l => l.x1 - l.x0)) : 1; let headY = -1; const skip = [];
  if (!A.framed) { const hr = rules.find(r => r.y < H * .2 && r.x1 - r.x0 > full * .5); if (hr) headY = hr.y; }
  lines = lines.filter((l, i, a) => {
    const w = l.x1 - l.x0, num = w < full * .09 && l.pcs.length <= 6, edge = i === 0 && l.b < H * .16 || i === a.length - 1 && l.b > H * .8;
    if (l.b < headY || num && edge && !A.framed) { skip.push(l); placed -= l.pcs.reduce((s, p) => s + p.n, 0); ink0 -= l.pcs.reduce((s, p) => s + p.n, 0); return false; } return true;
  });
  // الفقرات
  const q = (f, p) => { const v = lines.map(f).sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.floor(v.length * p))] ?? 0; }, colR = q(l => l.x1, .85), colL = q(l => l.x0, .15), cw = colR - colL;
  const paras = []; let cur = null; const foot = rules.find(r => r.y > H * .3 && r.y > (lines[0]?.b ?? 0)); let inFoot = false; const close = () => { if (cur && cur.pcs.length) paras.push(cur); cur = null; };
  for (const l of lines) {
    const mr = colR - l.x1, ml = l.x0 - colL, mid = mr > 45 && ml > 45 && Math.abs(mr - ml) < cw * .16 && l.x1 - l.x0 < cw * .86;
    if (foot && !inFoot && l.b > foot.y) { close(); inFoot = true; paras.push({ rule: true, pcs: [] }); }
    if (mr > 32 || mid || (cur && cur.mid)) close();
    if (!cur) cur = { pcs: [], mid, foot: inFoot, ind: mr > 32 && !mid }; for (const p of l.pcs) cur.pcs.push(p); if (ml > 60 || mid) close();
  } close();
  // السطر ينكسر بس بين كلمتين، مو داخل الكلمة ولا قبل الفاصلة والنقطة
  for (const { pcs: p } of paras) p.forEach((i, j) => {
    if (!j) { i.brk = false; return; } const nx = p[j + 1], nxt = nx && !nx.nl ? nx.gap : 99, pv = p[j - 1], small = i.w <= 24 && i.h <= 40, ps = pv.w <= 30 && pv.h <= 40, popen = ps && !(pv.w <= 18 && pv.h <= 34) && j > 1 && pv.gap > i.gap, comma = i.w <= 18 && i.h <= 34 || small && i.up - i.bh > 14;   // فاصلة أو رقم هامش
    i.brk = !comma && (i.nl || (i.gap >= i.wg && !(small && i.gap <= nxt + 6) && !popen));
  });
  return { W, H, A, paras, lines, skip, rules, foot, ink: ink0, placed, dropped, colL, colR };
}

// ---------- ترتيب السطور على عرض الشاشة. scale: جم بكسل شاشة لكل بكسل صفحة
export function layout(R, width, scale, { pad = 14, ind = 30 } = {}) {
  const W = width / scale - 2 * pad, lh = 90, out = []; let y = Math.max(64, ...(R.paras[0]?.pcs || []).map(p => p.up + 4));
  R.paras.forEach((p, pi) => {
    if (p.rule) { out.push({ rule: true, y: y - 40 }); y += 26; return; }
    const g = []; for (const it of p.pcs) if (it.brk || !g.length) g.push([it]); else g.at(-1).push(it);
    const lines = []; let line = [], w = 0, first = true; const id = p.ind ? ind : 0;
    // كلمة أعرض من الشاشة: نكسرها عند أوسع فراغ
    const parts = []; for (const q of g) { const sum = a => a.reduce((s, i, j) => s + i.w + (j ? i.gap : 0), 0), cut = a => { if (sum(a) <= W || a.length < 2) { parts.push(a); return; } let b = 1; for (let j = 1; j < a.length; j++) if (a[j].gap > a[b].gap) b = j; cut(a.slice(0, b)); cut(a.slice(b)); }; cut(q); }
    for (const q of parts) { let gp = line.length ? q[0].gap : 0; const gw = q.reduce((s, i, j) => s + i.w + (j ? i.gap : 0), 0) + (line.length ? 0 : q[0].ov); if (line.length && w + gp + gw + q.at(-1).lo > W - (first ? id : 0)) { lines.push([line, first, false]); first = false; line = []; w = 0; gp = 0; } line.push(...q.map((i, j) => ({ i, brk: !j }))); w += gp + gw; }
    lines.push([line, first, true]);
    for (const [ln, f, last] of lines) {
      const tot = ln.reduce((s, q, j) => s + q.i.w + (j ? q.i.gap : 0), 0), ov = ln[0].i.ov, room = W - (f ? id : 0) - tot - ov - ln.at(-1).i.lo, big = ln.filter((q, j) => j && q.brk).length, ex = last || p.mid || !big || room > W * .05 ? 0 : room / big;
      let x = W - (f ? id : 0) + pad - ov - (p.mid ? room / 2 : 0); ln.forEach((q, j) => { if (j) x -= q.i.gap + (q.brk ? ex : 0); x -= q.i.w; out.push({ p: q.i, x: x + q.i.off, y: y - q.i.up, base: y, pi }); });
      // حرف طالع عن الحافة شعرة: نرجّع السطر كله داخل الصفحة
      const mine = out.slice(-ln.length), lo = Math.min(...mine.map(q => q.x)), hi = Math.max(...mine.map(q => q.x + q.p.bw)), full = W + 2 * pad; if (lo < 1 || hi > full - 1) { const d = hi - lo > full - 2 ? 1 - lo : lo < 1 ? 1 - lo : full - 1 - hi; for (const q of mine) q.x += d; }
      y += lh;
    }
    y += lh * (p.mid ? .1 : .14);
  });
  return { items: out, height: y + 8, width: width / scale };
}
