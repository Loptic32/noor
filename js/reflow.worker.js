import { components, textSize, SIZE, analyze, layout } from './reflow.js';
const C = new Map(), KEEP = 3;                                   // آخر صفحات محللة (واحد حق الفردي وواحد حق الزوجي)
const box = (g, W, H, k) => { const w = Math.round(W * k), h = Math.round(H * k), o = new Uint8Array(w * h); for (let y = 0; y < h; y++) { const a = Math.floor(y / k), b = Math.max(a + 1, Math.min(H, Math.ceil((y + 1) / k))); for (let x = 0; x < w; x++) { const c = Math.floor(x / k), d = Math.max(c + 1, Math.min(W, Math.ceil((x + 1) / k))); let s = 0, n = 0; for (let i = a; i < b; i++) for (let j = c; j < d; j++) { s += g[i * W + j]; n++; } o[y * w + x] = s / n; } } return { g: o, W: w, H: h }; };
const inkOf = g => { const o = new Uint8Array(g.length); for (let i = 0; i < g.length; i++) o[i] = g[i] < 140 ? 1 : 0; return o; };

function run({ key, g, W, H }) {
  let ink = inkOf(g), c = components(ink, W, H); const ts = textSize(c, W, H), k = ts ? SIZE / ts : 1, k0 = k;
  if (Math.abs(k - 1) > .15 && k < 3 && k > .3) { ({ g, W, H } = box(g, W, H, k)); ink = inkOf(g); c = components(ink, W, H); }
  const R = ts ? analyze(ink, W, H, c) : { paras: [], lines: [], A: { framed: false, L: 0, R: W, T: 0, B: H }, ink: 1, placed: 0 }, P = R.paras.flatMap(p => p.pcs), ok = P.length > 12 && R.ink === R.placed && R.lines.length > 1; P.forEach((p, i) => { p.i = i; });
  C.delete(key); C.set(key, { R, c, g, W, H }); while (C.size > KEEP) C.delete(C.keys().next().value);
  let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (ink[i] && c.area[c.lab[i]] > 5) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const T = R.lines.length ? { L: Math.min(...R.lines.map(l => Math.min(...l.pcs.map(p => p.x)))), R: Math.max(...R.lines.map(l => Math.max(...l.pcs.map(p => p.x + p.bw)))), T: R.lines[0].top, B: R.lines.at(-1).bot } : null, head = R.skip?.filter(l => l.b < H * .2) || [];
  // at: مكان القطعة بترتيب القراءة (سطرها، ووين هي منه)، عشان الرجوع يوقف على نفس الكلمة
  const L = new Map(R.lines.map((l, i, a) => [l.pcs[0].k, [l, i < a.length - 1 ? a[i + 1].b - l.b : 75]])), at = p => { const q = L.get(p.k); if (!q) return p.y + p.up; const [l, d] = q; return l.b + Math.max(0, Math.min(1, (l.x1 - (p.a + p.z) / 2) / Math.max(1, l.x1 - l.x0))) * d * .9; };
  return { W, H, k: k0, ok, framed: R.A.framed, A: { L: R.A.L, R: R.A.R, T: R.A.T, B: R.A.B }, text: T, ink: x1 > x0 ? { L: x0, R: x1 + 1, T: y0, B: y1 + 1 } : { L: 0, R: W, T: 0, B: H }, head: head.length ? Math.min(...head.map(l => l.top)) : null, box: P.map(p => [p.x, p.y, p.bw, p.bh, p.y + p.up, p.k, at(p)]) };
}
function flow({ key, width, scale }) {
  const E = C.get(key); if (!E) return null; const { R, c, g, W } = E, L = layout(R, width, scale), w = Math.ceil(L.width), h = Math.ceil(L.height), o = new Uint8Array(w * h).fill(255), on = new Uint8Array(c.n + 1), box = []; let line = -1, last = null;
  for (const it of L.items) {
    if (it.rule) { const y = Math.round(it.y); for (let x = Math.round(w * .62); x < w - 14; x++) { o[y * w + x] = 120; o[(y + 1) * w + x] = 120; } continue; }
    const p = it.p, X = Math.round(it.x) - p.x, Y = Math.round(it.y) - p.y; if (it.base !== last) { last = it.base; line++; } box.push([it.x, it.y, p.bw, p.bh, it.base, line]); for (const q of p.ids) on[q] = 1;
    for (let y = Math.max(0, p.y - 1); y <= Math.min(E.H - 1, p.y + p.bh); y++) for (let x = Math.max(0, p.x - 1), i = y * W + x; x <= Math.min(W - 1, p.x + p.bw); x++, i++) { const l = c.lab[i]; if (l ? !on[l] : g[i] > 236 || !(on[c.lab[i - 1]] || on[c.lab[i + 1]] || on[c.lab[i - W]] || on[c.lab[i + W]])) continue; const u = X + x, v = Y + y; if (u < 0 || v < 0 || u >= w || v >= h) continue; const q = v * w + u; if (g[i] < o[q]) o[q] = g[i]; }
    for (const q of p.ids) on[q] = 0;
  }
  return { g: o, W: w, H: h, box };
}
// الصفحة بكلامها بس، بدون بقايا الإطار (حق التليفون)
function clean({ key }) {
  const E = C.get(key); if (!E) return null; const { R, c, g, W, H } = E, o = new Uint8Array(W * H).fill(255), on = new Uint8Array(c.n + 1); for (const l of [...R.lines, ...(R.skip || [])]) for (const p of l.pcs) for (const q of p.ids) on[q] = 1;
  for (const r of R.rules || []) for (let y = Math.max(0, r.a - 2), e = Math.min(H, r.b + 2); y < e; y++) for (let x = r.x0; x < r.x1; x++) { const l = c.lab[y * W + x]; if (l && !R.A.fr[l]) on[l] = 1; }
  for (let i = W; i < o.length - W; i++) { const l = c.lab[i]; if (l ? on[l] : g[i] <= 236 && (on[c.lab[i - 1]] || on[c.lab[i + 1]] || on[c.lab[i - W]] || on[c.lab[i + W]])) o[i] = g[i]; } return { g: o, W, H };
}
onmessage = ({ data: d }) => { let r = null, e = null; try { r = { run, flow, clean }[d.do](d); } catch (x) { e = String(x.stack || x); } postMessage({ id: d.id, r, e }, r?.g ? [r.g.buffer] : []); };
