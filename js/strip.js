// القراءة نزول: الصفحات تحت بعض. نبني الي قريب من العين بس، والباقي مكانه محسوب
// كل صفحة مكانها ثابت (y) بشريط طويل، فإذا انبنت صفحة فوق ما يتحرك الكلام من تحت العين
import { ar } from './time.js'; import { $ } from './ui.js';
const GAP = 20, TOP = 12, END = 40, FAR = 1.5e6;                // FAR أبعد مسافة نحجزها فوق وتحت، فما يوصل طول الشريط لحد المتصفح
export class Strip {
  constructor(rd) { this.rd = rd; this.v = rd.v; this.i = rd.i; this.L = []; this.avg = 0; this.job = 0; this.run = 0; this.hold = false; this.i.classList.add('st'); this.i.style.cssText = ''; this.i.replaceChildren(); }
  end() { this.job++; this.run++; clearTimeout(this.it); this.clear(); this.i.classList.remove('st'); this.i.style.cssText = ''; }
  clear() { for (const c of this.L) this.drop(c); this.L = []; }
  drop(c) { for (const x of c.host.querySelectorAll('canvas')) x.width = x.height = 0; c.host.remove(); }

  // ---------- صفحة وحدة
  async make(p) {
    const rd = this.rd, host = document.createElement('div'); host.className = 'pgc'; host.dataset.p = p;
    try { const r = await rd.page(p), b = await rd.build(r, true); host.append(...b.nodes); return { p, host, r: { p, an: r.an, color: r.color }, boxes: b.boxes, sc: b.sc, flow: b.flow, crp: b.crop, w: b.w, bw: b.w, h: b.h }; }
    catch (e) { if (rd.dead) throw e; console.warn(e); host.innerHTML = `<div class="emp">ما طلعت صفحة ${ar(p)}</div>`; const w = Math.min(this.v.clientWidth, 400); return { p, host, bad: 1, r: { p, an: { H: 1, W: 1, box: [] } }, boxes: [], sc: 1, flow: false, crp: { T: 0 }, w, bw: w, h: 160 }; }
  }
  put(c, first) { this.L[first ? 'unshift' : 'push'](c); this.i.append(c.host); const n = this.L.length; this.avg = Math.max(120, this.L.reduce((s, x) => s + x.h, 0) / n); this.lay(); this.rd.marks(0, c); }
  // z تكبير الأصبعين
  lay() {
    const { rd, v, L } = this, z = rd.zoom, W = Math.max(v.clientWidth, Math.max(0, ...L.map(c => c.w)) * z + (z > 1 ? 20 : 0)), b = L.at(-1); this.i.style.width = W + 'px';
    for (const c of L) { const s = c.host.style; s.top = c.y * z + 'px'; s.left = (W - c.w * z) / 2 + 'px'; s.width = c.w * z + 'px'; s.height = c.h * z + 'px'; } if (b) this.i.style.height = (b.y + b.h + (b.p === rd.n ? END : Math.min(FAR, (rd.n - b.p) * (this.avg + GAP)))) * z + 'px';
  }
  shift(d) { for (const c of this.L) c.y += d; const z = this.rd.zoom, y = this.v.scrollTop + d * z; if (d < 0) { this.v.scrollTop = y; this.lay(); } else this.lay(); this.v.scrollTop = y; this.rd.at0 += d * z; }

  // ---------- يفتح صفحة على مكان معين (f نسبة من الصفحة)
  async open(p, f = 0, z = this.rd.zoom) {
    const my = ++this.job, { rd, v } = this, ld = $('.ld', rd.el), lt = setTimeout(() => { if (this.job === my) ld.classList.add('on'); }, 220); rd.p = p; rd.head(); let c; const w = this.make(p); if (p < rd.n) rd.page(p + 1).catch(() => {}); try { c = await w; } catch { return; } finally { clearTimeout(lt); } if (my !== this.job || rd.dead) return;
    ld.classList.remove('on'); this.run++; const x = v.scrollLeft; this.clear(); rd.zoom = z; v.classList.toggle('zm', z > 1.01); c.y = p === 1 ? TOP : Math.round(Math.min(FAR, (p - 1) * (Math.max(c.h, v.clientHeight * .7) * 1.15 + GAP))) + 600; this.put(c); this.cell = c; Object.assign(rd, this.face(c)); v.scrollLeft = z > 1.01 ? x : 0; v.scrollTop = (c.y + this.off(c, f)) * z; rd.at = f; rd.at0 = v.scrollTop; rd.seen(p); rd.save(); this.fill();
  }
  face(c) { return { r: c.r, boxes: c.boxes, sc: c.sc, flow: c.flow, crp: c.crp, bw: c.bw, host: c.host }; }
  off(c, f) { const { an } = c.r; if (!f) return -TOP; const y = f * an.H; if (f < 0) return y * c.sc; if (c.flow) { const i = an.box.findIndex(b => b[4] >= y - 2); return i > 0 ? c.boxes[i].b - 66 * c.sc : -TOP; } return (y - c.crp.T) * c.sc; }
  // المكان الحين: الصفحة الي تقراها، ووين واصل أعلى الشاشة منها (ناقص يعني للحين تبين الي قبلها)
  pos() { const { rd } = this, c = this.cell; if (rd.at != null || !c) return { p: rd.p, f: rd.at || 0 }; const y = this.v.scrollTop / rd.zoom - c.y, H = c.r.an.H; let f; if (y < 0) f = y > -TOP - 4 ? 0 : y / (c.sc * H); else if (c.flow) { const b = c.boxes.find(b => b.b - 20 * c.sc > y); f = b ? c.r.an.box[b.i][4] / H : 0; } else f = (y / c.sc + c.crp.T) / H; return { p: c.p, f: +f.toFixed(4) }; }
  at(el) { const h = el.closest?.('.pgc'); return this.L.find(c => c.host === h && !c.bad); }

  // ---------- وهو نازل
  view() { const z = this.rd.zoom, a = this.v.scrollTop / z, h = this.v.clientHeight / z; return { a, b: a + h, h }; }
  tick() { this.now(); clearTimeout(this.it); this.it = setTimeout(() => this.rest(), 160); this.fill(); }
  // أي صفحة قدام العين (ثلث الشاشة الأول). قبل لا تتحرك بإيدك تبقى الصفحة الي انفتحت
  now() { const { a, h } = this.view(), y = a + h * .35, { rd } = this, c = rd.at == null && this.L.find(x => y >= x.y - GAP && y < x.y + x.h + GAP / 2); if (!c || c === this.cell) return; this.cell = c; Object.assign(rd, this.face(c)); if (c.p !== rd.p) { rd.p = c.p; rd.head(); rd.seen(c.p); } }
  rest() { const a = this.L[0]; if (!this.hold && a?.p === 1 && Math.abs(a.y - TOP) > .5) this.shift(TOP - a.y); }
  async fill() {
    if (this.busy) return; this.busy = true; const my = this.run, { rd, v } = this, ld = $('.ld', rd.el); let lt = 0;
    try {
      while (my === this.run && !rd.dead && this.L.length) {
        const { a, b, h } = this.view(), A = this.L[0], B = this.L.at(-1), st = this.avg + GAP, low = B.y + B.h; let q = 0, y = null, up = false;
        // نزل بسرعة وايد عن الي مبني: يبدي من الصفحة الي وصل لها
        if (a > low + st && B.p < rd.n) { q = Math.min(rd.n, B.p + 1 + Math.floor((a - low) / st)); if (q > B.p + 2) y = low + GAP + (q - B.p - 1) * st; else { q = B.p + 1; } }
        else if (b < A.y - st && A.p > 1) { q = Math.max(1, A.p - 1 - Math.floor((A.y - b) / st)); if (q < A.p - 2) y = Math.max(TOP, A.y - (A.p - q) * st); else { q = A.p - 1; up = true; } }
        else if (A.y > a + GAP * 2 && A.p > 1) { q = A.p - 1; up = true; } else if (low < b + Math.max(h * 1.2, st * 2) && B.p < rd.n) q = B.p + 1; else if (A.y > a - Math.max(h * .8, st) && A.p > 1) { q = A.p - 1; up = true; }
        if (!q) break; const blank = low < a + h * .5 || A.y > a + h * .5; if (blank && !lt) lt = setTimeout(() => ld.classList.add('on'), 220);
        const w = this.make(q), q2 = q + (up ? -1 : 1); if (q2 > 0 && q2 <= rd.n) rd.page(q2).catch(() => {}); const c = await w; if (my !== this.run || rd.dead) { this.drop(c); break; } clearTimeout(lt); lt = 0; ld.classList.remove('on');
        if (y != null) { this.clear(); c.y = y; this.put(c); } else if (up) { let t = A.y - GAP - c.h; if (t < TOP && q > 1) { this.shift(Math.min(FAR, (q - 1) * st) + 2000); t = A.y - GAP - c.h; } else if (t < 0) { this.shift(TOP - t); t = TOP; } c.y = t; this.put(c, true); if (q === 1) this.rest(); } else { c.y = low + GAP; this.put(c); }
        this.now(); this.trim();
      }
    } catch (e) { if (!rd.dead) console.warn(e); } finally { clearTimeout(lt); this.busy = false; if (my !== this.run && !rd.dead && this.L.length) this.fill(); }
  }
  trim() { const { a, b, h } = this.view(), L = this.L, st = this.avg + GAP; while (L.length > 2 && L[0] !== this.cell && L[0].y + L[0].h < a - Math.max(h * 2.2, st * 2)) this.drop(L.shift()); while (L.length > 2 && L.at(-1) !== this.cell && L.at(-1).y > b + Math.max(h * 2.6, st * 3.2)) this.drop(L.pop()); }
  zoom(z, cx, cy) { const { rd, v } = this, r = v.getBoundingClientRect(), k = z / rd.zoom, x = cx - this.i.getBoundingClientRect().left, y = v.scrollTop + cy - r.top, w = this.i.offsetWidth; rd.zoom = z; v.classList.toggle('zm', z > 1.01); this.lay(); for (const c of this.L) rd.marks(0, c); v.scrollTop = y * k - (cy - r.top); const q = this.i.getBoundingClientRect().left; v.scrollLeft += q + x * (this.i.offsetWidth / w) - cx; rd.at = null; }
}
