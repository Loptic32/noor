import * as S from './store.js'; import * as T from './time.js'; import * as A from './acts.js'; import * as P from './pages.js'; import { $, $$, frames, moon, toast } from './ui.js';
const V = $('#v'), NV = $('#n'); const SKY = { fajr: '#17224F', day: '#2F80C6', asr: '#4A86BC', maghrib: '#2C2F6B', night: '#16204C' };
if (location.hostname === 'localhost') { const t = new URLSearchParams(location.search).get('now'); if (t) A.setClock(t); globalThis.noor = { S, A, T }; }

// ---------- شاشة الفتح: صورة وحدة، والآية فيها من أول لحظة. ثانية ونص بالضبط
function splash(n) {
  try { if (sessionStorage.noorOpen) return; sessionStorage.noorOpen = 1; } catch {} const w = innerWidth >= 760 && innerWidth > innerHeight, d = document.createElement('div'), b = n.cur.m <= 2 ? 'b' : '', sky = new Image(); sky.src = `img/sky${w ? 'w' : 't'}-${n.part}.webp`;
  d.id = 'sp'; d.className = w ? 'w' : ''; d.setAttribute('aria-label', 'يهدي الله لنوره من يشاء'); d.style.backgroundColor = SKY[n.part]; d.innerHTML = `<div hidden>${n.part === 'night' || n.part === 'fajr' ? moon(n.cur.d, 42) : ''}<img class="bh" src="img/sc${w ? 'w' : ''}${b}-${n.part}.webp" alt=""><img class="ay" src="img/ayah.webp" alt=""></div>`; document.body.append(d);
  const end = () => { if (d.classList.contains('out')) return; d.classList.add('out'); setTimeout(() => d.remove(), 200); }; d.onclick = end;
  // السما والقبتين والآية يطلعون مع بعض
  Promise.race([Promise.all([sky, ...$$('img', d)].map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 400))]).then(() => { d.style.backgroundImage = `url(${sky.src})`; d.firstChild.hidden = false; setTimeout(end, 1300); });
}

// ---------- الصفحات
const R = [[/^\/?$/, () => P.home()], [/^\/taq\/(\w+)$/, (o, a) => P.taq(a, o)], [/^\/before\/(\w+)$/, (o, a) => P.before(a, o)], [/^\/one\/([gmd])$/, (o, a) => P.onePage(a)], [/^\/count\/([\w-]+)$/, (o, a) => P.countPage(a)], [/^\/act\/([\w-]+)$/, (o, a) => P.actPage(a, o)], [/^\/hist\/([\w-]+)$/, (o, a) => P.hist(a, o)], [/^\/cal$/, P.calendar], [/^\/day\/([\d-]+)$/, (o, a) => P.dayPage(a, o)], [/^\/start$/, P.startPage], [/^\/acts$/, P.actsPage], [/^\/add$/, P.addPage], [/^\/log$/, P.logPage]];
export const route = (re, f) => R.push([re, f]);
const parse = () => { const h = location.hash.slice(1) || '/', [p, s] = h.split('?'); return { h, p, o: Object.fromEntries(new URLSearchParams(s || '')) }; };

// نحدث الي تغير بس، فالصور ما ترمش
function morph(a, b) {
  const x = [...a.childNodes], y = [...b.childNodes];
  y.forEach((n, i) => { const o = x[i]; if (!o) return a.append(n); if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) return o.replaceWith(n); if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; } if (o.classList?.contains('ca') && n.classList.contains('ca')) return;
    for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name); for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
    if ((o.nodeName === 'INPUT' || o.nodeName === 'TEXTAREA') && o !== document.activeElement && !o.closest('#af')) o.value = o.nodeName === 'INPUT' ? n.getAttribute('value') ?? '' : n.textContent; if (o.nodeName !== 'TEXTAREA') morph(o, n); });
  for (const n of x.slice(y.length)) n.remove();
}
let live = null, lastP = '', depth = 0, ready = false; const scrolls = {};
const idx = () => history.state?.i ?? 0;
let hold = () => false;                                           // قاعد يسحب بصفحة الترتيب؟ ننتظر يخلص
function render(keep) {
  if (!ready || hold()) return;
  const { p, o } = parse(); let r; for (const [re, f] of R) { const m = p.match(re); if (m) { r = f(o, m[1]); break; } } if (!r) return P.go('/', 1);
  if (r.mount) { if (live?.key !== r.key) { live?.leave?.(); V.innerHTML = ''; NV.innerHTML = ''; V.className = 'rdr'; live = r; r.mount(V); } else r.again?.(); lastP = p; return; }
  if (live) { live.leave?.(); live = null; V.innerHTML = ''; }
  const t = document.createElement('main'); t.innerHTML = r.html; V.className = r.cls || ''; if (p.split('/')[1] !== lastP.split('/')[1]) V.replaceChildren(...t.childNodes); else morph(V, t); const nv = document.createElement('div'); nv.innerHTML = r.nav >= 0 ? P.nav(r.nav) : ''; morph(NV, nv);
  document.body.classList.toggle('nonav', !(r.nav >= 0)); frames(V); if (p !== lastP) { if (!keep) scrollTo(0, scrolls[idx()] || 0); } lastP = p; document.title = p === '/' ? 'نور' : ($('.tb b', V)?.textContent || 'نور') + '، نور'; r.after?.(V);
}
let queued = 0; const later = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; theme(); render(true); }); };
P.setRedraw(toTop => { later(); if (toTop) { const y = $('.tz', V)?.getBoundingClientRect().top; if (y != null && y < 60) scrollTo({ top: Math.max(0, scrollY + y - 80) }); } });
S.on((k) => { if (k === 'error') return toast('ما قدر يحفظ بالجهاز، شوف المساحة'); if (!String(k).startsWith('l/')) later(); });
addEventListener('hashchange', () => {
  if (!ready) return; if (history.state?.i == null) { depth++; history.replaceState({ i: depth }, ''); } else depth = history.state.i; theme(); render(); });
let st = 0; addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => { if (!live) scrolls[idx()] = scrollY; }, 80); }, { passive: true });

P.H.back = () => { if (depth > 0) history.back(); else P.go('/'); };
document.addEventListener('click', e => { const b = e.target.closest('[data-do],[data-go],[data-rep]'); if (!b || b.disabled) return; if (b.dataset.do) P.H[b.dataset.do]?.(b, e); else if (b.dataset.go) P.go(b.dataset.go); else P.go(b.dataset.rep, 1); });
document.addEventListener('change', e => { const b = e.target.closest('[data-ch]'); if (b) P.H[b.dataset.ch]?.(b, e); });

// ---------- الوقت والمظهر
let tick = ''; function theme() { const n = A.today(), m = S.get('set/theme', 'auto'), dark = m === 'auto' ? n.dark : m === 'n'; document.documentElement.classList.toggle('n', dark); try { localStorage.noorDark = dark ? 1 : 0; } catch {} if (!live) $('meta[name=theme-color]').content = SKY[n.part]; return `${n.day}${n.night}${n.part}${n.prayer}${n.dark}`; }
export const retheme = theme;
const beat = () => { const k = theme(); if (k !== tick) { tick = k; later(); } }; setInterval(beat, 20000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') beat(); else S.flush(); }); addEventListener('pagehide', () => S.flush());

// نزلت نسخة أحدث: زر تحت يتم لين ينضغط، بالصفحات الي فيها الشريط بس، عشان ما يغطي على القراءة
function fresh() { const b = $('#upd'); b.innerHTML = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7"/></svg><span>حدّث</span>`; b.hidden = false; b.onclick = async () => { b.lastElementChild.textContent = 'لحظة…'; await S.flush(); location.reload(); }; }

(async () => {
  await S.open(); P.textZoom(); A.starts(); history.replaceState({ i: 0 }, ''); if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; const n = A.today(); if ((location.hash.slice(1) || '/') === '/') splash(n); tick = theme();
  const more = await Promise.allSettled([import('./library.js'), import('./settings.js'), import('./sort.js').then(m => { hold = m.dragging; return m; }), import('./qada.js'), import('./search.js'), import('./words.js')]); await Promise.allSettled(more.map(m => m.status === 'fulfilled' ? m.value.init?.({ route, render: later, retheme }) : console.warn(m.reason)));   // ننتظر صفحات الكتب تجهز، عشان يفتح على نفس المكان الي تسكر فيه
  ready = true; render(); try { navigator.storage?.persist?.(); } catch {}
  if ('serviceWorker' in navigator && isSecureContext && !/[?&]now=/.test(location.search)) { const r = await navigator.serviceWorker.register('sw.js'); navigator.serviceWorker.addEventListener('message', e => { if (e.data?.go) location.href = e.data.go; }); let had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) fresh(); had = true; }); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); }); }
})();
