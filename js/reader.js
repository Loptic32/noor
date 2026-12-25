// قارئ الكتب
import * as S from './store.js'; import * as A from './acts.js'; import { ar } from './time.js'; import { H, top, go, owner } from './pages.js'; import { $, $$, ico, esc, toast, sheet, askText, confirmBox, norm } from './ui.js'; import { openPdf, draw } from './pdf.js'; import { bring } from './library.js'; import { parts } from './fihris.js';
const MODES = [{ n: 'نهاري', b: [255, 255, 255], f: [27, 27, 27], s: '#F1F1F1', a: [23, 69, 138], h: '#FFD94D' }, { n: 'ورقي', b: [243, 230, 203], f: [59, 42, 24], s: '#E9D8B5', a: [138, 90, 30], h: '#F0B93A' }, { n: 'ليلي', b: [21, 27, 46], f: [239, 230, 210], s: '#222A44', a: [233, 199, 117], h: '#E9C775' }];
const STEP = [1, 1.5, 2, 2.5], STN = ['الحجم الأصلي', 'أكبر مرة ونص', 'أكبر مرتين', 'أكبر مرتين ونص'], css = c => `rgb(${c})`;
const lut = (f, b) => { const o = new Uint32Array(256); for (let i = 0; i < 256; i++) { const m = k => Math.round(f[k] + (b[k] - f[k]) * i / 255); o[i] = (255 << 24 | m(2) << 16 | m(1) << 8 | m(0)) >>> 0; } return o; };
let W = null, wid = 0; const wait = new Map();
const ask = (m, tr = []) => { if (!W) { W = new Worker(new URL('./reflow.worker.js', import.meta.url), { type: 'module' }); W.onmessage = ({ data }) => { const p = wait.get(data.id); wait.delete(data.id); data.e ? p[1](new Error(data.e)) : p[0](data.r); }; W.onerror = e => { for (const p of wait.values()) p[1](new Error(e.message || 'worker')); wait.clear(); }; } return new Promise((a, b) => { const id = ++wid; wait.set(id, [a, b]); W.postMessage({ ...m, id }, tr); }); };
const once = new Map();                                          // آخر كتاب مفتوح
async function docOf(id) { if (!once.has(id)) { for (const d of once.values()) d.then(x => x.loadingTask?.destroy?.()).catch(() => {}); once.clear(); const f = await S.file('pdf/' + id); if (!f) throw new Error('nofile'); once.set(id, openPdf(f)); } return once.get(id); }

export function reader(id, o) {
  const bk = A.book(id); if (!bk) return { nav: 1, html: top('الكتاب') + `<div class="ct"><div class="cd ls"><div class="emp">هالكتاب مو موجود. <button data-go="/lib">روح للكتب</button></div></div></div>` };
  const key = 'book/' + id + (o.p ? '?' + o.p : ''); return { key, nav: -1, mount: el => new Reader(el, id, bk, o), again() {}, leave() { cur?.close(); cur = null; } };
}
let cur = null;

class Reader {
  constructor(el, id, bk, o) {
    cur = this; Object.assign(this, { el, id, bk, n: bk.n, pages: new Map(), tool: false, zoom: 1, boxes: [], ui: true, br: A.browse(id) }); const saved = S.get('b/' + id);
    this.mode = S.get('l/mode') ?? (document.documentElement.classList.contains('n') ? 2 : 0); this.fz = S.get('l/fz', 0); this.visit = !this.br && !!(o.p && (!saved || +o.p !== saved.p)) && !!saved; this.p = Math.min(this.n, Math.max(1, +o.p || saved?.p || 1)); this.f = o.p ? 0 : saved?.f || 0; if (!this.br && (!o.p || !saved)) S.set('last', id);
    el.innerHTML = `<div class="rd"><header class="rt"><button data-a="back" aria-label="رجوع">${ico('back', 24, 2)}</button><b>${esc(bk.t)}</b><button data-a="index" aria-label="الفهرس">${ico('list', 22)}</button><button data-a="tool" aria-label="التظليل" aria-pressed="false">${ico('hl', 22)}</button><button data-a="mark" aria-label="علامة" aria-pressed="false">${ico('mark', 22)}</button></header>
      <div class="vs" hidden></div><div class="pgv" tabindex="0" aria-label="الصفحة"><div class="pgi"></div></div><div class="ld" role="status">لحظة</div>
      <footer class="rb"><div class="sl"><span class="pn"></span><input type="range" min="1" max="${this.n}" step="1" aria-label="الصفحة"><button class="pt" aria-label="اكتب رقم الصفحة">${ar(this.n)}</button></div><div class="fz"><span>أ</span><input type="range" min="0" max="3" step="1" aria-label="حجم الكلام"><span class="bg0">أ</span></div><div class="mds">${MODES.map((m, i) => `<button data-m="${i}"><i style="background:${css(m.b)};color:${css(m.f)}">أ</i><span>${m.n}</span></button>`).join('')}</div></footer></div>`;
    this.v = $('.pgv', el); this.i = $('.pgi', el); this.rng = $('.sl input', el); this.fr = $('.fz input', el); this.bind(); this.paint(); this.head(); this.start();
  }
  async start() {
    const ld = $('.ld', this.el), lib = '<br><button data-a="lib">روح للكتب</button>', say = x => { if (cur === this) ld.innerHTML = x + lib; };
    try { this.doc = await docOf(this.id); if (cur !== this) return; if (this.doc.numPages !== this.n) this.n = this.doc.numPages; await this.show(this.p, { f: this.f }); }
    catch (e) {
      console.warn(e); if (e.message !== 'nofile') return say('ما انفتح الكتاب.'); const job = cur === this && bring(this.id, p => { if (cur === this) ld.textContent = `قاعد ينزل ${ar(p)}٪`; }); if (!job) return say('الكتاب مو بهالجهاز.');
      ld.classList.add('on'); try { await job; } catch (x) { console.warn(x); return say(x.name === 'QuotaExceededError' ? 'المساحة بالجهاز ما تكفي.' : 'ما نزل الكتاب، تأكد من النت.'); } if (cur === this) { ld.textContent = 'لحظة'; this.start(); }
    }
  }
  close() { this.save(true); clearTimeout(this.rt); clearTimeout(this.st); this.ac.abort(); this.ro.disconnect(); this.off(); this.dead = true; document.documentElement.style.overflow = ''; }

  // ---------- الألوان والعناوين
  paint() { const m = MODES[this.mode], r = $('.rd', this.el); r.style.cssText = `--rb:${css(m.b)};--rf:${css(m.f)};--rs:${m.s};--ra:${css(m.a)};--hl:${m.h}`; r.dataset.m = this.mode; $('meta[name=theme-color]').content = css(m.b).replace('rgb', 'rgb'); this.lut = lut(m.f, m.b); this.lutA = lut(m.a, m.b); $$('.mds button', r).forEach((b, i) => { b.classList.toggle('on', i === this.mode); b.setAttribute('aria-pressed', i === this.mode); }); this.fr.value = this.fz; this.fr.style.setProperty('--v', this.fz / 3 * 100 + '%'); this.fr.setAttribute('aria-valuetext', STN[this.fz]); document.documentElement.style.overflow = 'hidden'; }
  head() { $('.pn', this.el).textContent = ar(this.p); this.rng.value = this.p; this.rng.style.setProperty('--v', (this.p - 1) / Math.max(1, this.n - 1) * 100 + '%'); this.rng.setAttribute('aria-valuetext', 'صفحة ' + ar(this.p)); const b = $('[data-a=mark]', this.el), on = !!S.get(`bm/${this.id}/${this.p}`); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); const t = $('[data-a=tool]', this.el); t.classList.toggle('on', this.tool); t.setAttribute('aria-pressed', this.tool); this.v.classList.toggle('sel', this.tool); const s = S.get('b/' + this.id), v = $('.vs', this.el); v.hidden = !this.visit; if (this.visit) v.innerHTML = `<span>صفحتك المحفوظة ${ar(s?.p || 1)}</span><button data-a="mine">ارجع لها</button><button data-a="here">كمّل من هني</button>`; }

  // ---------- تجهيز الصفحة
  page(p) {
    if (this.pages.has(p)) { const x = this.pages.get(p); this.pages.delete(p); this.pages.set(p, x); return x; }
    const j = (async () => {
      const pg = await this.doc.getPage(p), v = pg.getViewport({ scale: 1 }), nk = 'l/sc/' + this.id; let s = S.get(nk) || Math.min(4.6, 1700 / v.width), r;
      for (let t = 0; t < 2; t++) {
        const d = await draw(pg, s), { width: w, height: h } = d.c, px = d.x.getImageData(0, 0, w, h), u = px.data, g = new Uint8Array(w * h); let col = 0; for (let i = 0, k = 0; k < g.length; i += 4, k++) { const a = u[i], b = u[i + 1], c = u[i + 2]; g[k] = (a * 77 + b * 150 + c * 29) >> 8; if (!(k & 63) && Math.max(a, b, c) - Math.min(a, b, c) > 45) col++; }
        const color = col > g.length / 64 * .04, key = `${this.id}/${p}`; const an = await ask({ do: 'run', key, g: g.slice(), W: w, H: h }).catch(e => (console.warn(e), { W: w, H: h, k: 1, ok: false, A: { L: 0, R: w, T: 0, B: h }, ink: { L: 0, R: w, T: 0, B: h }, box: [] })); r = { p, key, w, h, g: color ? null : g, cv: color ? d.c : null, color, an };
        if (!t && an.ok && !S.get(nk)) { const s2 = s * an.k; S.set(nk, Math.max(1.2, Math.min(7, s2))); if (Math.abs(an.k - 1) > .15) { s = s2; continue; } } break;
      } pg.cleanup(); return r;
    })(); this.pages.set(p, j); j.catch(() => this.pages.delete(p)); while (this.pages.size > 4) this.pages.delete(this.pages.keys().next().value); return j;
  }
  // الجزء الي ينعرض: التليفون ياخذ الكلام بس، والآيباد الصفحة كاملة
  crop(r) { const { an } = r, m = an.W * .012, wide = this.v.clientWidth >= 700; if (r.color) return { L: 0, R: an.W, T: 0, B: an.H }; const c = !wide && an.ok && an.text ? { L: an.text.L, R: an.text.R, T: Math.min(an.text.T, an.head ?? 1e9), B: an.text.B } : an.ink; return { L: Math.max(0, c.L - m), R: Math.min(an.W, c.R + m), T: Math.max(0, c.T - m), B: Math.min(an.H, c.B + m) }; }
  async show(p, { f = 0, end = false, dir = 0 } = {}) {
    const my = this.job = (this.job || 0) + 1; this.p = p; this.zoom = 1; this.v.classList.remove('zm'); this.head(); const ld = $('.ld', this.el), lt = setTimeout(() => { if (this.job === my) ld.classList.add('on'); }, 220); if (dir) { this.i.style.transition = 'transform .13s ease-in,opacity .13s'; this.i.style.transform = `translateX(${dir * 26}%)`; this.i.style.opacity = 0; }
    let r; try { r = await this.page(p); } catch (e) { clearTimeout(lt); if (this.job === my) { console.warn(e); ld.classList.add('on'); ld.textContent = 'ما طلعت هالصفحة'; } return; } if (this.job !== my || this.dead) return; this.r = r;
    const el = await this.build(r); if (this.job !== my || this.dead) return; clearTimeout(lt); ld.classList.remove('on'); this.i.replaceChildren(...el.nodes); this.i.style.width = el.w + 'px'; this.i.style.height = ''; Object.assign(this, { boxes: el.boxes, sc: el.sc, off: this.off, crp: el.crop, flow: el.flow, bw: el.w }); this.marks();
    if (dir) { this.i.style.transition = 'none'; this.i.style.transform = `translateX(${-dir * 16}%)`; this.i.getBoundingClientRect(); this.i.style.transition = 'transform .16s ease-out,opacity .16s'; } this.i.style.transform = ''; this.i.style.opacity = ''; this.v.scrollLeft = 0; this.seek(end ? 2 : f); this.at = end ? null : f; this.at0 = this.v.scrollTop;
    this.save(); clearTimeout(this.rt); this.rt = setTimeout(() => { if (!this.dead && !this.br && document.visibilityState === 'visible') A.markPage(A.today().day, this.id, p); }, 8000);
    setTimeout(() => { if (this.job === my && !this.dead) for (const q of [p + 1, p - 1]) if (q >= 1 && q <= this.n) this.page(q).catch(() => {}); }, 350);
  }
  canvas(g, w, h, y0 = 0, lutOf) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { alpha: false }), im = x.createImageData(w, h), d = new Uint32Array(im.data.buffer), o = y0 * w; if (!lutOf) for (let i = 0, L = this.lut; i < d.length; i++) d[i] = L[g[o + i]]; else lutOf(d, w, h); x.putImageData(im, 0, 0); return c; }
  async build(r) {
    const vw = this.v.clientWidth, vh = this.v.clientHeight, pad = vw < 700 ? 11 : 26, C = this.crop(r), { an } = r, cw = C.R - C.L, ch = C.B - C.T; let base = (vw - 2 * pad) / cw; if (vw >= 700) { const fit = (vh - 24) / ch; base = fit * cw > (vw - 2 * pad) * .62 ? Math.min(base, fit) : Math.min(base, 860 / cw); }
    const fz = vw >= 740 ? 0 : this.fz, k = STEP[fz];
    if (fz && an.ok && !r.color) {
      const tw = an.text.R - an.text.L, w = vw - 2 * pad, s = Math.min(w, 820) / tw * k, L = await ask({ do: 'flow', key: r.key, width: Math.min(w, 820), scale: s }); if (!L) { this.pages.delete(r.p); return this.build(await this.page(r.p)); }
      const nodes = [], T = 2000; for (let y = 0; y < L.H; y += T) { const h = Math.min(T, L.H - y), c = this.canvas(L.g, L.W, h, y); c.style.cssText = `width:${L.W * s}px;height:${h * s}px;display:block`; nodes.push(c); } const nx = document.createElement('button'); nx.className = 'nxp'; nx.dataset.a = 'next'; nx.textContent = r.p < this.n ? `الصفحة ${ar(r.p + 1)}` : 'خلص الكتاب'; nx.disabled = r.p >= this.n; nodes.push(nx);
      return { nodes, w: L.W * s, sc: s, flow: true, crop: null, boxes: L.box.map((b, i) => ({ i, x: b[0] * s, y: b[1] * s, w: b[2] * s, h: b[3] * s, b: b[4] * s, l: b[5] })) };
    }
    // الصفحة مثل ما هي، والإطار بلون ذهبي
    if (vw < 700 && an.framed && an.ok && !r.cl) { const c = await ask({ do: 'clean', key: r.key }).catch(() => null); if (c) r.cl = c; } const G = vw < 700 && r.cl ? { g: r.cl.g, w: r.cl.W, h: r.cl.H, fr: false } : { g: r.g, w: r.w, h: r.h, fr: an.framed };
    const sw = G.w / an.W, x0 = Math.round(C.L * sw), y0 = Math.round(C.T * sw), w = Math.min(G.w - x0, Math.round(cw * sw)), h = Math.min(G.h - y0, Math.round(ch * sw)); let c;
    if (r.color) { c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(r.cv, -x0, -y0); if (this.mode === 2) c.style.filter = 'brightness(.8)'; }
    else { const Al = G.fr ? { L: an.A.L * sw, R: an.A.R * sw, T: an.A.T * sw, B: an.A.B * sw } : null; c = this.canvas(null, w, h, 0, (d, w, h) => { for (let y = 0, i = 0; y < h; y++) { const yy = y + y0, out = Al && (yy < Al.T || yy > Al.B); let q = yy * G.w + x0; for (let x = 0; x < w; x++, i++, q++) d[i] = (out || Al && (x + x0 < Al.L || x + x0 > Al.R) ? this.lutA : this.lut)[G.g[q]]; } }); }
    const zz = fz && !an.ok ? k : 1, s = base * zz; c.style.cssText += `;width:100%;display:block`; const sx = s; return { nodes: [c], w: cw * s, sc: sx, flow: false, crop: C, boxes: an.box.map((b, i) => ({ i, x: (b[0] - C.L) * sx, y: (b[1] - C.T) * sx, w: b[2] * sx, h: b[3] * sx, b: (b[4] - C.T) * sx, l: b[5] })) };
  }

  // ---------- المكان بالصفحة: نسبة من الصفحة الأصلية، فتضبط على أي جهاز وأي حجم
  seek(f) { const v = this.v, an = this.r.an; if (f >= 2) { v.scrollTop = v.scrollHeight; return; } if (!f) { v.scrollTop = 0; return; } if (this.flow) { const y = f * an.H, i = an.box.findIndex(b => b[4] >= y - 2); if (i > 0) { v.scrollTop = Math.max(0, this.boxes[i].b - 66 * this.sc + this.i.offsetTop); return; } v.scrollTop = 0; } else v.scrollTop = Math.max(0, (f * an.H - this.crp.T) * this.sc * this.zoom + this.i.offsetTop); }
  // at: المكان الي انفتحت عليه الصفحة، يبقى مثل ما هو لحد ما تتحرك الصفحة بإيدك
  place() { const v = this.v, an = this.r?.an; if (this.at != null) return this.at; if (!an || v.scrollTop < 6) return 0; const y = v.scrollTop - this.i.offsetTop; if (this.flow) { const b = this.boxes.find(b => b.b - 20 * this.sc > y); return b ? +(an.box[b.i][4] / an.H).toFixed(4) : 0; } return +((y / (this.sc * this.zoom) + this.crp.T) / an.H).toFixed(4); }
  save(now) { clearTimeout(this.st); if (this.visit || !this.r) return; const go = () => { if (!this.r) return; const v = { p: this.p, f: this.r.p === this.p ? this.place() : 0 }; const o = S.get('b/' + this.id); if (o && o.p === v.p && o.f === v.f) return; this.mineAt = Date.now(); S.set('b/' + this.id, v); }; if (now) go(); else this.st = setTimeout(go, 500); }
  turn(d) { const p = this.p + d; if (p < 1 || p > this.n) { toast(d > 0 ? 'هذي آخر صفحة' : 'هذي أول صفحة'); return; } this.save(true); this.show(p, { end: d < 0 && this.fz > 0, dir: d }); }
  jump(p) { this.show(Math.min(this.n, Math.max(1, p))); }

  // ---------- التظليل: ينحفظ على إحداثيات الصفحة الأصلية
  marks(tmp) {
    $$('.hlm', this.i).forEach(e => e.remove()); const { an } = this.r || {}; if (!an) return; const L = S.get(`hl/${this.id}/${this.p}`, []), all = tmp ? [...L, tmp] : L; const f = document.createDocumentFragment(), w0 = this.bw;
    for (const h of all) { const by = new Map(); this.boxes.forEach(b => { const o = an.box[b.i], cx = (o[0] + o[2] / 2) / an.W, cy = (o[4] - 14) / an.H; if (h.r.some(r => cx >= r[0] && cx <= r[0] + r[2] && cy >= r[1] && cy <= r[1] + r[3])) { const q = by.get(b.l), e = b.x + b.w; if (!q) by.set(b.l, { a: b.x, z: e, b: b.b }); else { q.a = Math.min(q.a, b.x); q.z = Math.max(q.z, e); } } });
      for (const q of by.values()) { const e = document.createElement('i'), u = this.sc; e.className = 'hlm' + (h === tmp ? ' tmp' : ''); e.dataset.h = h.id || ''; e.style.cssText = `right:${(1 - (q.z + 5 * u) / w0) * 100}%;width:${(q.z - q.a + 10 * u) / w0 * 100}%;top:${(q.b - 52 * u) * this.zoom}px;height:${74 * u * this.zoom}px`; f.append(e); } }
    this.i.append(f);
  }
  near(x, y) { if (!this.boxes.length) return -1; x /= this.zoom; y /= this.zoom; let bl = null, bd = 1e9; for (const b of this.boxes) { const d = Math.abs(b.b - 20 * this.sc - y); if (d < bd - .01) { bd = d; bl = b.l; } } let r = -1, v = 1e9; for (const b of this.boxes) if (b.l === bl) { const d = x < b.x ? b.x - x : x > b.x + b.w ? x - b.x - b.w : 0; if (d < v) { v = d; r = b.i; } } return r; }
  rects(a, b) { const { an } = this.r, [i, j] = a < b ? [a, b] : [b, a], by = new Map(); for (let k = i; k <= j; k++) { const o = an.box[k], q = by.get(o[5]); if (!q) by.set(o[5], [o[0], o[0] + o[2], o[4]]); else { q[0] = Math.min(q[0], o[0]); q[1] = Math.max(q[1], o[0] + o[2]); } } return [...by.values()].map(([x, z, b]) => [(x - 1) / an.W, (b - 52) / an.H, (z - x + 2) / an.W, 74 / an.H].map(v => +v.toFixed(4))); }
  pos(e) { const r = this.i.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  // ---------- اللمس
  bind() {
    this.ac = new AbortController(); const sg = { signal: this.ac.signal }, v = this.v, pts = new Map(); let sw = null, pin = null, sel = null, moved = false;
    this.el.addEventListener('click', e => { const b = e.target.closest('[data-a]'), m = e.target.closest('[data-m]'); if (m && m.closest('.mds')) { this.mode = +m.dataset.m; S.set('l/mode', this.mode); this.paint(); const f = this.place(); if (this.r) this.show(this.p, { f }); } else if (b) this[{ back: 'back', index: 'index', tool: 'toggle', mark: 'mark', next: 'next', mine: 'mine', here: 'here', lib: 'toLib' }[b.dataset.a]](); }, sg);
    this.rng.addEventListener('input', () => { $('.pn', this.el).textContent = ar(this.rng.value); this.rng.style.setProperty('--v', (this.rng.value - 1) / Math.max(1, this.n - 1) * 100 + '%'); }, sg); this.rng.addEventListener('change', () => this.jump(+this.rng.value), sg);
    this.fr.addEventListener('input', () => { const z = +this.fr.value; if (z === this.fz) return; const f = this.place(); this.fz = z; S.set('l/fz', z); this.paint(); this.show(this.p, { f }); }, sg);
    $('.pt', this.el).addEventListener('click', async () => { const { askNumber } = await import('./ui.js'); const p = await askNumber('روح لصفحة', `من ١ إلى ${ar(this.n)}`, '', 'روح'); if (p) this.jump(p); }, sg);
    v.addEventListener('scroll', () => { if (Math.abs(v.scrollTop - this.at0) > 4) this.at = null; this.save(); }, { ...sg, passive: true });
    v.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; pts.set(e.pointerId, e); moved = false; if (pts.size === 2) { sel = null; sw = null; this.marks(); const [a, b] = [...pts.values()]; pin = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: this.zoom }; return; } if (this.tool && this.boxes.length) { const [x, y] = this.pos(e), i = this.near(x, y); if (i >= 0) { sel = { a: i, b: i, t: e.target.closest('.hlm')?.dataset.h }; v.setPointerCapture?.(e.pointerId); } } else sw = { x: e.clientX, y: e.clientY, t: e.timeStamp, l: v.scrollLeft }; }, sg);
    v.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; const o = pts.get(e.pointerId); if (Math.hypot(e.clientX - (sw?.x ?? o.clientX), e.clientY - (sw?.y ?? o.clientY)) > 8) moved = true; if (pin && pts.size === 2) { pts.set(e.pointerId, e); const [a, b] = [...pts.values()], z = Math.min(4, Math.max(1, pin.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pin.d)); this.setZoom(z, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2); return; } if (sel) { const [x, y] = this.pos(e), i = this.near(x, y); if (i !== sel.b || moved) { sel.b = i; this.marks({ r: this.rects(sel.a, sel.b) }); } } }, sg);
    const up = e => { if (!pts.delete(e.pointerId)) return; if (pin) { if (pts.size < 2) { pin = null; pts.clear(); this.save(); } return; }
      if (sel) { const s = sel; sel = null; if (e.type === 'pointercancel') return this.marks(); const k = `hl/${this.id}/${this.p}`, L = S.get(k, []); if (!moved && s.t) { S.set(k, L.filter(h => h.id !== s.t).length ? L.filter(h => h.id !== s.t) : null); toast('انمسح التظليل', 'تراجع', () => { S.set(k, L); this.marks(); }); } else S.set(k, [...L, { id: Math.random().toString(36).slice(2, 8), r: this.rects(s.a, s.b) }]); return this.marks(); }
      if (!sw || e.type === 'pointercancel') { const s = sw; sw = null; return; } const dx = e.clientX - sw.x, dy = e.clientY - sw.y, s = sw; sw = null; this.end(dx, dy, e, s, moved); }; v.addEventListener('pointerup', up, sg); v.addEventListener('pointercancel', up, sg);
    // السحب باللمس: المتصفح ياخذ العمودي، واحنا ناخذ الأفقي
    v.addEventListener('touchstart', e => { if (e.touches.length > 1) e.preventDefault(); }, { ...sg, passive: false }); v.addEventListener('touchmove', e => { if (e.touches.length > 1 || this.tool) e.preventDefault(); }, { ...sg, passive: false });
    v.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); this.setZoom(Math.min(4, Math.max(1, this.zoom * (1 - e.deltaY / 200))), e.clientX, e.clientY); } }, { ...sg, passive: false });
    document.addEventListener('keydown', e => { if (e.target.closest('input,dialog')) return; if (e.key === 'ArrowLeft' || e.key === 'PageDown') this.turn(1); else if (e.key === 'ArrowRight' || e.key === 'PageUp') this.turn(-1); }, sg); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { this.save(true); S.flush(); } }, sg);
    let vw = v.clientWidth, vh = v.clientHeight, rz = 0; this.ro = new ResizeObserver(() => { const w = v.clientWidth, h = v.clientHeight; if (w === vw && (w < 700 || Math.abs(h - vh) < 90)) return; vw = w; vh = h; clearTimeout(rz); rz = setTimeout(() => { if (this.r && !this.dead) this.show(this.p, { f: this.place() }); }, 160); }); this.ro.observe(v);
    const un = S.on((k) => { if (k === '*') { this.head(); if (this.r) this.marks(); const r = S.rec('b/' + this.id); if (r?.v && r.t > (this.mineAt || 0) + 1000 && !r.d && r.v.p !== this.p && !this.visit && !this.told) { this.told = 1; toast(`وقفت عند صفحة ${ar(r.v.p)} بالجهاز الثاني`, 'روح لها', () => { this.told = 0; this.show(r.v.p, { f: r.v.f }); }); } } else if (String(k).startsWith('bm/')) this.head(); }); this.off = un;
  }
  end(dx, dy, e, s, moved) {
    const v = this.v, wide = this.i.offsetWidth * 1 > v.clientWidth + 4; if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6 && (!wide || this.zoom === 1)) return this.turn(dx > 0 ? 1 : -1);
    if (moved || Math.hypot(dx, dy) > 8 || e.timeStamp - s.t > 450 || e.target.closest('[data-a]')) return; const x = (e.clientX - v.getBoundingClientRect().left) / v.clientWidth; if (this.zoom === 1 && x < .16) return this.turn(1); if (this.zoom === 1 && x > .84) return this.turn(-1); this.ui = !this.ui; $('.rd', this.el).classList.toggle('bare', !this.ui);
  }
  setZoom(z, cx, cy) { if (!this.r || z === this.zoom) return; const v = this.v, r = this.i.getBoundingClientRect(), fx = (cx - r.left) / r.width, fy = (cy - r.top) / r.height, w = this.bw * z; this.zoom = z; v.classList.toggle('zm', z > 1.01); this.i.style.width = w + 'px'; for (const c of $$('canvas', this.i)) if (this.flow) { c.style.width = '100%'; c.style.height = 'auto'; } this.marks(); const q = this.i.getBoundingClientRect(); v.scrollLeft += q.left + fx * q.width - cx; v.scrollTop += q.top + fy * q.height - cy; }

  // ---------- الأزرار
  back() { P0.back(); } toLib() { go('/lib'); } next() { this.turn(1); }
  mine() { const s = S.get('b/' + this.id); this.visit = false; S.set('last', this.id); this.show(s?.p || 1, { f: s?.f || 0 }); } here() { this.visit = false; S.set('last', this.id); this.save(true); this.head(); toast('زين، صارت هذي صفحتك'); }
  toggle() { if (!this.tool && !this.boxes.length) return toast('هالصفحة ما فيها كلام ينظلل'); this.tool = !this.tool; this.head(); if (this.tool) toast('مرر صبعك على الكلام. اضغط على التظليل تمسحه'); }
  mark() { const k = `bm/${this.id}/${this.p}`; if (S.get(k)) { const o = S.get(k); S.del(k); toast('شلت العلامة', 'تراجع', () => S.set(k, o)); } else { S.set(k, { t: '' }); toast(`علّمت صفحة ${ar(this.p)}`, 'سمّها', async () => { const t = await askText('اسم العلامة', '', ''); if (t) S.set(k, { t }); }); } }
  async index() {
    const id = this.id, own = b => [...S.list(`idx/${b}/`).map(([p, t]) => [t, +p, 0, `idx/${b}/${p}`]), ...(owner() ? S.list(`s/idx/${b}/`).map(([p, t]) => [t, +p, 0, `s/idx/${b}/${p}`]) : [])]; let tab = 'i', at; const P = this.pt ??= await parts(id, this.bk, this.doc).catch(e => { console.warn(e); return [{ id, k: id, t: '', a: 1, z: Infinity, I: [] }]; });
    const many = P.some(x => x.t), mem = IXO.get(P[0].id) || IXO.set(P[0].id, { o: new Set(), y: 0 }).get(P[0].id), all = x => [...x.I, ...own(x.id).filter(y => y[1] >= x.a && y[1] <= x.z)].sort((a, b) => a[1] - b[1]), here = x => x.id === id && this.p >= x.a && this.p <= x.z;
    const rows = (x, L, now) => { let on = -1; if (now) L.forEach((y, i) => { if (y[1] <= this.p) on = i; }); return L.map((y, i) => `<div class="ixr ${i === on ? 'on' : ''} ${y[2] ? 's' + y[2] : ''}"><button data-p="${y[1]}" data-b="${x.id}"><span>${esc(y[0])}</span><em>${ar(y[1])}</em></button>${y[3] ? `<button class="dl" data-x="${esc(y[3])}" aria-label="احذف">${ico('trash', 18)}</button>` : ''}</div>`).join(''); };
    const list = nq => P.map(x => { const L = all(x), f = nq ? L.filter(y => norm(y[0]).includes(nq)) : L, op = !!nq || mem.o.has(x.k); if (nq && !f.length) return ''; if (!x.t) return rows(x, f, !nq && here(x)); return `<section class="ixv ${here(x) ? 'on' : ''}"><button class="ixh" data-vo="${esc(x.k)}" aria-expanded="${op}"><span>${esc(x.t)}</span>${ico('dn', 20, 2)}</button>${op ? rows(x, f, !nq && here(x)) : ''}</section>`; }).join('');
    const html = q => {
      const I = P.filter(x => x.id === id).flatMap(all).sort((a, b) => a[1] - b[1]), nq = norm(q || '');
      if (tab === 'i') return `<input class="txt" id="ixq" placeholder="ابحث بالفهرس" value="${esc(q || '')}" aria-label="ابحث بالفهرس"><div class="ixl">${list(nq) || `<div class="emp">${nq ? 'ما لقيت شي.' : 'ما في فهرس.'}</div>`}</div><button class="go soft" data-add style="margin-top:12px">أضف صفحة ${ar(this.p)} للفهرس</button>`;
      if (tab === 'b') return `<div class="ixl">${A.marks(id).length > 1 ? `<button class="lk" data-so>${ico('sort', 17, 1.8)} غيّر الترتيب</button>` : ''}${A.marks(id).map(([p, b]) => `<div class="ixr"><button data-p="${p}"><span>${esc(b.t || title(I, +p) || 'علامة')}</span><em>${ar(p)}</em></button><button class="dl" data-n="bm/${id}/${p}" aria-label="سمّها">${ico('pen', 18)}</button><button class="dl" data-x="bm/${id}/${p}" aria-label="احذف">${ico('trash', 18)}</button></div>`).join('') || '<div class="emp">ما في علامات. اضغط العلامة فوق الصفحة وتنحفظ هني.</div>'}</div>`;
      return `<div class="ixl">${S.list(`hl/${id}/`).sort((a, b) => a[0] - b[0]).map(([p, h]) => `<div class="ixr"><button data-p="${p}"><span>${esc(title(I, +p) || 'صفحة')}، ${ar(h.length)} تظليل</span><em>${ar(p)}</em></button></div>`).join('') || '<div class="emp">ما في تظليل للحين.</div>'}</div>`; };
    const draw = (d, q) => { const b = $('.shb', d); b.innerHTML = `<h3>${esc(this.bk.t)}</h3><div class="sg" style="margin:8px 0 4px">${[['i', 'الفهرس'], ['b', 'العلامات'], ['h', 'التظليل']].map(([k, t]) => `<button class="${k === tab ? 'on' : ''}" data-t="${k}">${t}</button>`).join('')}</div>${html(q)}`; const i = $('#ixq', d); if (i) i.oninput = () => { const v = i.value; draw(d, v); const j = $('#ixq', d); j.focus(); j.setSelectionRange(v.length, v.length); }; if (q) return; if (many && tab === 'i') $('.ixl', d).scrollTop = mem.y; else $('.ixr.on', d)?.scrollIntoView({ block: 'center' }); };
    // يفتح الجزء تحت اسمه أو يسكره، والباجي يظلون مثل ما هم
    const flip = (d, k) => { const op = !mem.o.delete(k); if (op) mem.o.add(k); const l = $('.ixl', d), y = l.scrollTop; mem.y = y; draw(d); const s = [...d.querySelectorAll('.ixh')].find(b => b.dataset.vo === k)?.parentNode, n = $('.ixl', d); if (s) { n.scrollTop = op ? s.offsetTop : Math.min(y, s.offsetTop); s.firstChild.focus({ preventScroll: true }); } };
    const p = await sheet('', (d, close) => { d.classList.add('ix'); draw(d); d.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; if (many && tab === 'i') mem.y = $('.ixl', d).scrollTop; if (b.dataset.vo) { if (!$('#ixq', d).value) flip(d, b.dataset.vo); } else if (b.dataset.t) { tab = b.dataset.t; draw(d); } else if (b.dataset.p) { at = b.dataset.b; close(+b.dataset.p); } else if ('so' in b.dataset) close('so'); else if (b.dataset.x) { S.del(b.dataset.x); draw(d); } else if (b.dataset.n) { const t = await askText('اسم العلامة', '', S.get(b.dataset.n)?.t); if (t !== undefined) { S.set(b.dataset.n, { t }); draw(d); } } else if ('add' in b.dataset) { const t = await askText(`عنوان صفحة ${ar(this.p)}`, '', ''); if (t) { S.set(`idx/${id}/${this.p}`, t); draw(d); } } }); });
    if (p === 'so') go('/sort?k=' + encodeURIComponent('bm/' + id)); else if (p) at && at !== id ? H.page({ dataset: { b: at, p } }) : this.jump(p);
  }
}
const IXO = new Map();                                           // أي أجزاء مفتوحة بالفهرس، عشان يرجع مثل ما تركته
const title = (I, p) => { let t = ''; for (const x of I) if (x[1] <= p) t = x[0]; return t; };
const P0 = { back: () => H.back() };
