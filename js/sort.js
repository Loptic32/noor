// صفحة ترتيب وحدة حق كل القوائم: تسحب من اليمين، أو بالسهم، أو تكتب رقم المكان
import * as S from './store.js'; import * as T from './time.js'; import * as A from './acts.js'; import { MONTHS } from '../data/events.js'; import { H, top, owner, HOME, bookShort } from './pages.js'; import { sorted, secs } from './library.js'; import { esc, $, $$, ico, head, toast, askNumber } from './ui.js';
const { ar } = T; let render = () => {}, ids = [], key = '', drag = false;
const sl = a => a.sl?.length === 1 ? a.sl[0] === 'n' ? 'الليل' : 'الصبح' : '', acts = L => L.map(a => [a.id, a.t, [sl(a), A.moText(a), a.s || (a.b ? `${bookShort(a.b[0])} ص ${ar(a.b[1])}` : '')].filter(Boolean).join('، '), A.pinned(a.id)]);

// اسم القائمة وعناصرها: [المعرّف، الاسم، سطر صغير، مثبت]
export function listOf(k) {
  let m; const n = A.today();
  if (k === 'home') return { t: 'مربعات الصفحة الرئيسية', L: A.ordered(HOME, 'home', x => x[0]).filter(x => x[0] !== 'qada' || S.get('set/qhome')).map(([id, t]) => [id, t, '']) };
  if (k === 'g') return { t: 'الأعمال العامة', L: acts(A.everyDay()) };
  if (k === 'b') return { t: 'أذكار قبل الصلاة', L: acts(A.before()) };
  if (k === 'books') return { t: 'الكتب', L: sorted().map(x => [x.id, x.b.t, [x.b.sec, x.br ? 'للتصفح' : ''].filter(Boolean).join('، ')]), auto: 'الي قريته آخر شي يطلع أول', mine: 1 };
  if (k === 'secs') return { t: 'أقسام الكتب', L: secs().map(x => [x, x, '']), auto: 'حسب الحروف', mine: 1 };
  if (m = k.match(/^p-(\w+)$/)) return A.PN[m[1]] && { t: 'تعقيبات ' + A.PN[m[1]], L: acts(A.taq(m[1])), pr: 1 };
  if (m = k.match(/^m(\d+)$/)) return { t: 'أعمال ' + A.monthName({ m: +m[1] }), L: acts(A.month(+m[1])) };
  if (m = k.match(/^d(\d+)-(\d+)([nd])$/)) return { t: `أعمال ${m[3] === 'n' ? 'ليلة' : 'يوم'} ${ar(m[2])} ${MONTHS[m[1]]}`, L: acts((+m[1] === n.cur.m && +m[2] === n.cur.d ? A.special : A.dated)({ y: n.cur.y, m: +m[1], d: +m[2], len: T.monthLen(n.cur.y, +m[1]) }, m[3])) };
  if (m = k.match(/^k([0-6])([nd])$/)) return { t: `أعمال ${m[2] === 'n' ? 'ليلة' : 'يوم'} ${T.WD[m[1]]}`, L: acts(A.weekly(+m[1], m[2])) };
  if (m = k.match(/^bm\/(.+)$/)) return { t: 'علامات ' + bookShort(m[1]), L: A.marks(m[1]).map(([p, b]) => [p, b.t || 'صفحة ' + ar(p), b.t ? 'صفحة ' + ar(p) : '']), auto: 'حسب الصفحة', mine: 1 };
}

export function sortPage(o) {
  key = o.k || ''; const l = listOf(key); if (!l || !l.mine && !owner()) return { nav: -1, html: top('الترتيب') + '<div class="ct"><div class="cd ls"><div class="emp">ما في شي ترتبه هني.</div></div></div>' };
  ids = l.L.map(x => x[0]); const man = !!A.ordGet(key), pins = l.L.some(x => x[3]);
  return { nav: -1, html: top('الترتيب', '<button data-do="back" aria-label="خلصت">' + ico('check', 24, 2) + '</button>') + `<div class="ct">${head(l.t, ar(ids.length))}<p class="sth">اسحب من ${ico('grip', 18, 2)} لفوق أو تحت، أو اضغط على الرقم وتكتب مكانه.${pins ? ' المثبت يطلع أول بالقائمة دايماً.' : ''}${!man && l.auto ? ` الترتيب الحين: ${l.auto}. أول ما تغيره يصير ترتيبك أنت.` : ''}</p>
    <div class="cd ls so1">${l.L.map(([id, t, s, p], i) => `<div class="rw sr0" data-id="${esc(id)}"><button class="grp" aria-label="اسحب: ${esc(t)}">${ico('grip', 22, 2)}</button><button class="num0" data-do="sPos" data-i="${i}" aria-label="رقم المكان ${ar(i + 1)}: ${esc(t)}">${ar(i + 1)}</button><div class="tx"><b>${esc(t)}</b>${s || p ? `<small>${esc([p ? 'مثبت' : '', s].filter(Boolean).join('، '))}</small>` : ''}</div><div class="mv"><button data-do="sMv" data-i="${i}" data-n="-1" ${i ? '' : 'disabled'} aria-label="ارفع: ${esc(t)}">${ico('up', 20, 2)}</button><button data-do="sMv" data-i="${i}" data-n="1" ${i < ids.length - 1 ? '' : 'disabled'} aria-label="نزّل: ${esc(t)}">${ico('dn', 20, 2)}</button></div></div>`).join('') || '<div class="emp">ما في شي ترتبه هني.</div>'}</div>
    ${l.pr ? `<button class="go soft" data-do="sAll">نفس هالترتيب حق كل الصلوات</button>` : ''}${key === 'books' && secs().length > 1 ? `<button class="go soft" data-go="/sort?k=secs">رتّب الأقسام</button>` : ''}${man ? `<button class="lk" data-do="sOff">رجّع الترتيب الأصلي${l.auto ? `، ${l.auto}` : ''}</button>` : ''}</div>` };
}
const save = L => { ids = L; A.ordSet(key, L); }, move = (i, j) => { const L = [...ids], [x] = L.splice(i, 1); L.splice(Math.max(0, Math.min(L.length, j)), 0, x); save(L); };
H.sMv = e => { const i = +e.dataset.i, n = +e.dataset.n, id = ids[i]; move(i, i + n); requestAnimationFrame(() => requestAnimationFrame(() => { const r = $$('.sr0').find(x => x.dataset.id === String(id)), b = r && $(`.mv [data-n="${n}"]`, r); (b?.disabled ? $('.mv button:not(:disabled)', r) : b)?.focus({ preventScroll: true }); r?.scrollIntoView({ block: 'nearest' }); })); };
H.sPos = async e => { const i = +e.dataset.i, v = await askNumber('أي مكان تبيه؟', `اكتب رقم من ١ إلى ${ar(ids.length)}.`, i + 1); if (v) move(i, Math.min(v, ids.length) - 1); };
H.sOff = () => { const k = key, o = A.ordGet(k); A.ordSet(k, null); toast('رجع الترتيب الأصلي', 'تراجع', () => A.ordSet(k, o)); };
H.sAll = () => { const L = ids, old = A.PR.map(p => ['p-' + p[0], A.ordGet('p-' + p[0])]); for (const [k] of old) A.ordSet(k, L); toast('صار حق الصلوات الخمس', 'تراجع', () => { for (const [k, v] of old) A.ordSet(k, v); }); };

// ---------- السحب بالصبع أو الماوس
export const dragging = () => drag;
document.addEventListener('pointerdown', e => {
  const g = e.target.closest?.('.grp'); if (!g || drag || e.button > 0) return; e.preventDefault(); const r = g.closest('.sr0'), R = $$('.sr0', r.parentElement), from = R.indexOf(r), h = R.map(x => x.offsetHeight), tops = R.map(x => x.offsetTop), y0 = e.clientY + scrollY; let to = from, cy = e.clientY, raf = 0;
  drag = true; r.classList.add('dg'); g.setPointerCapture(e.pointerId);
  const paint = () => {
    const dy = Math.max(tops[0] - tops[from], Math.min(tops.at(-1) + h.at(-1) - tops[from] - h[from], cy + scrollY - y0)), mid = tops[from] + dy + h[from] / 2; r.style.transform = `translateY(${dy}px)`; to = from;
    R.forEach((x, i) => { if (i === from) return; const c = tops[i] + h[i] / 2, up = i > from && mid > c, dn = i < from && mid < c; if (up) to = Math.max(to, i); if (dn) to = Math.min(to, i); x.style.transform = up ? `translateY(${-h[from]}px)` : dn ? `translateY(${h[from]}px)` : ''; });
  };
  // قرب طرف الشاشة تمشي الصفحة بروحها
  const roll = () => { const b = innerHeight - 90, v = cy < 120 ? (cy - 120) / 6 : cy > b ? (cy - b) / 6 : 0; if (v) { scrollBy(0, v); paint(); } raf = requestAnimationFrame(roll); }; raf = requestAnimationFrame(roll);
  const mv = x => { if (x.pointerId === e.pointerId) { cy = x.clientY; paint(); } }, end = x => { if (x.pointerId !== e.pointerId) return; cancelAnimationFrame(raf); g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', end); g.removeEventListener('pointercancel', end); for (const q of R) q.style.transform = ''; r.classList.remove('dg'); drag = false; if (x.type === 'pointerup' && to !== from) { try { navigator.vibrate?.(12); } catch {} move(from, to); } render(); };
  g.addEventListener('pointermove', mv); g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
});
export function init(x) { render = x.render; x.route(/^\/sort$/, sortPage); }
