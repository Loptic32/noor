// يجرب تكبير الكلام على صفحات من الكتب: node test/reflow.test.mjs out.json file.pgm...
import fs from 'node:fs'; import { components, textSize, SIZE, analyze, layout } from '../js/reflow.js';
const pgm = f => { const b = fs.readFileSync(f); let p = 0, t = []; while (t.length < 4) { while (b[p] <= 32) p++; let s = p; while (b[p] > 32) p++; t.push(b.toString('latin1', s, p)); } p++; return { W: +t[1], H: +t[2], g: b.subarray(p) }; };
const rs = ({ W, H, g }, k) => { if (Math.abs(k - 1) < .03) return { W, H, g }; const w = Math.round(W * k), h = Math.round(H * k), o = new Uint8Array(w * h); for (let y = 0; y < h; y++) { const a = Math.floor(y / k), b = Math.max(a + 1, Math.min(H, Math.ceil((y + 1) / k))); for (let x = 0; x < w; x++) { const c = Math.floor(x / k), d = Math.max(c + 1, Math.min(W, Math.ceil((x + 1) / k))); let s = 0, n = 0; for (let i = a; i < b; i++) for (let j = c; j < d; j++) { s += g[i * W + j]; n++; } o[y * w + x] = s / n; } } return { W: w, H: h, g: o }; };
let bad = 0; for (const f of process.argv.slice(3)) {
  let im = pgm(f), ink = Uint8Array.from(im.g, v => v < 140 ? 1 : 0); const t0 = performance.now(); let C = components(ink, im.W, im.H); const ts = textSize(C, im.W, im.H), k = ts ? SIZE / ts : 1;
  if (Math.abs(k - 1) > .15) { im = rs(im, k); ink = Uint8Array.from(im.g, v => v < 140 ? 1 : 0); C = components(ink, im.W, im.H); }
  const R = analyze(ink, im.W, im.H, C), ms = performance.now() - t0; let miss = 0; const N = R.paras.reduce((s, p) => s + p.pcs.length, 0), res = [];
  for (const s of [.68, 1.02, 1.36, 1.75]) { const L = layout(R, 1056, s), W = Math.ceil(L.width), H = Math.ceil(L.height), cv = new Uint8Array(W * H); let drawn = 0, clip = 0; const it = L.items.filter(q => q.p); if (it.length !== N) miss++;
    for (const { p, x, y } of it) { const S = new Set(p.ids), X = Math.round(x), Y = Math.round(y); for (let b = 0; b < p.bh; b++) for (let a = 0; a < p.bw; a++) if (S.has(C.lab[(p.y + b) * im.W + p.x + a])) { const u = X + a, v = Y + b; drawn++; if (u < 0 || v < 0 || u >= W || v >= H) clip++; else cv[v * W + u] = 1; } }
    if (drawn !== R.ink || clip) miss++; res.push(clip); if (s === 1.36) { const o = Buffer.alloc(W * H); for (let i = 0; i < o.length; i++) o[i] = cv[i] ? 235 : 28; fs.writeFileSync(f.replace('.pgm', '.out.pgm'), Buffer.concat([Buffer.from(`P5\n${W} ${H}\n255\n`), o])); } }
  if (R.placed !== R.ink) miss++; if (miss) bad++; console.log(f.split('/').pop(), 'size', ts.toFixed(1), 'k', k.toFixed(2), 'lines', R.lines.length, 'paras', R.paras.length, 'pieces', N, 'framed', R.A.framed, 'skip', R.skip.length, 'clip', res.join('/'), miss ? 'FAIL' : 'ok', ms.toFixed(0) + 'ms');
}
if (bad) { console.log('FAILED', bad); process.exit(1); } console.log('reflow ok');
