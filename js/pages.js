// صفحات الأعمال كلها
import * as S from './store.js'; import * as T from './time.js'; import * as A from './acts.js'; import { MONTHS } from '../data/events.js'; import { BOOKS } from '../data/books.js';
import { esc, $, $$, ico, star, pinIco, frame, scene, arch, head, ring, toast, sheet, confirmBox, askNumber, kh } from './ui.js';
const { ar, N, add: plus } = T;
export const BOX = {};                                           // مربعات تجي من ملفات ثانية (القضاء)
export const H = {};                                             // الأفعال: data-do
const q = o => { const s = Object.entries(o).filter(e => e[1] != null && e[1] !== '').map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'); return s ? '?' + s : ''; };
export const go = (h, rep) => { if (rep) { history.replaceState(history.state, '', '#' + h); dispatchEvent(new HashChangeEvent('hashchange')); } else location.hash = h; };
export const owner = () => S.get('l/role', 'owner') === 'owner';
const black = h => h.m <= 2;
export const bookShort = b => BOOKS[b]?.sh || A.book(b)?.t || 'كتاب';
// زر الترتيب يمّ كل قائمة، وكل شخص يرتب عنده
export const srt = (k, n = 2) => n > 1 ? `<button class="sbt" data-go="/sort?k=${encodeURIComponent(k)}" aria-label="غيّر الترتيب">${ico('sort', 19, 1.8)}</button>` : '';
const src = a => a.b ? `${esc(bookShort(a.b[0]))} ص ${ar(a.b[1])}` : '';

export const top = (t, right = '') => { const n = A.today(); return `<header class="tp">${scene(n.part, { black: black(n.cur) })}<div class="ov"></div><div class="tb"><button data-do="back" aria-label="رجوع">${ico('back', 24, 2)}</button><b class="${t.length > (right.split('<button').length > 2 ? 17 : 21) ? 'l2' : ''}">${esc(t)}</b>${right || '<i></i>'}</div></header>`; };
export const nav = k => `<nav class="nv">${[['home', 'اليوم', '/'], ['book', 'الكتب', '/lib'], ['beads', 'المستحبات', '/acts'], ['cal', 'التقويم', '/cal'], ['qada', 'القضاء', '/qada']].map((x, i) => `<button class="${i === k ? 'on' : ''}" data-go="${x[2]}" ${i === k ? 'aria-current="page"' : ''}>${ico(x[0], 23)}<span>${x[1]}</span></button>`).join('')}</nav>`;
const tb = (i, d, l) => `<button ${d} aria-label="${l}">${ico(i, 22)}</button>`;

// ---------- سطر العمل
export const dys = n => `${ar(n)} ${n > 2 && n < 11 ? 'أيام' : 'يوم'}`, note = a => A.moText(a) || a.s || src(a) || 'وقته الحين.'; const inRow = (a, day) => { const n = a.st ? A.run(a, day).now : 0; return n > 1 ? `${dys(n)} ورا بعض` : ''; };
const seen = {};                                                  // عرض المزيد مفتوح؟
export const dataOf = (a, c) => `data-id="${a.id}" data-day="${c.day}"${c.sl && a.sl ? ` data-sl="${c.sl}"` : ''}${c.p ? ` data-p="${c.p}"` : ''}${c.tot ? ` data-tot="${c.tot}"` : ''}${c.g ? ` data-g="${c.g}"` : ''}`;
export function row(a, c) {
  const s = A.state(a, c.day, c), d = dataOf(a, c), url = `/act/${a.id}${q({ day: c.link === false ? '' : c.day, sl: a.sl && c.sl, p: c.p })}`, big = !s.tally && s.n >= 10 && !a.parts, ro = c.ro;
  const sub = s.free ? s.v ? `<em>${N(s.v)}</em> ${a.w === 'p' || a.w === 'b' ? 'مرة' : 'اليوم'}` : esc(a.s || src(a)) : s.tally ? `${s.v ? `${a.tally} ${T.ar(s.v)} ${s.v > 2 && s.v < 11 ? 'أيام' : 'يوم'}` : a.s || src(a)}` : s.n > 1 ? `<em>${N(s.v)}</em> من ${N(s.n)}${a.u ? ' ' + a.u : ''}` : esc(inRow(a, c.day) || A.moText(a) || a.s || src(a) || (a.wd && a.wd.length < 7 ? a.wd.map(x => T.WD[x]).join('، ') : ''));
  const lead = big ? `<button class="ck0" data-go="${url}" tabindex="-1" aria-hidden="true">${ring(s.v / s.n)}</button>` : ro ? `<span class="ck0">${star(32, s.ok)}</span>` : `<button class="ck0" data-do="tick" ${d} aria-pressed="${s.ok}" aria-label="${s.ok ? 'خلص' : 'علّم إنه خلص'}: ${esc(a.t)}">${star(32, s.ok)}</button>`;
  const inc = !ro && (s.free || s.n > 1 && !a.parts && (!s.ok || s.month) || s.tally && !s.ok) ? `<button class="pl" data-do="inc" ${d} aria-label="زيد واحد: ${esc(a.t)}">+١</button>` : '';
  const pin = c.pin ? `<button class="pnb" data-do="pin" data-id="${a.id}" aria-pressed="${A.pinned(a.id)}" aria-label="ثبّت: ${esc(a.t)}">${pinIco(A.pinned(a.id))}</button>` : '';
  return `<div class="rw ${s.ok ? 'dn' : ''}">${lead}<button class="tx" data-go="${url}"><b>${esc(a.t)}</b><small>${sub}</small></button>${inc}${pin}</div>`;
}
const foot = (...b) => (b = b.filter(Boolean)).length > 1 ? `<div class="mrs">${b.join('')}</div>` : b.join('');
export function lst(k, a, c, empty) {
  if (!a.length) return `<div class="cd ls"><div class="emp">${empty || 'ما في أعمال هني.'}</div></div>`;
  const l = A.sort(a, x => A.state(x, c.day, c).ok), op = seen[k] || c.full, m = l.length - 2;
  return `<div class="cd ls">${(op ? l : l.slice(0, 2)).map(x => row(x, c)).join('')}${foot(m > 0 && !c.full && `<button class="more" data-do="more" data-k="${k}" aria-expanded="${!!op}">${op ? 'عرض أقل' : `عرض المزيد (${ar(m)})`}${ico(op ? 'up' : 'dn', 18, 2)}</button>`, c.g && l.length > 1 && `<button class="more" data-go="/one/${c.g}">واحد واحد${ico('left', 16, 2.2)}</button>`)}</div>`;
}
const doneOf = (l, c) => l.filter(x => A.state(x, c.day, c).ok).length;

H.more = e => { seen[e.dataset.k] = !seen[e.dataset.k]; redraw(); };
let redraw = () => {}; export const setRedraw = f => { redraw = f; };
const buzz = n => { try { navigator.vibrate?.(n); } catch {} };
const ctx = e => { const { id, day, sl, p, g } = e.dataset, a = A.act(id); return { a, c: { day, sl, p, g }, s: A.state(a, day, { sl, p }) }; };
H.tick = e => { const { a, c, s } = ctx(e), was = s.d ?? s.v; const on = s.tally || s.month ? !s.ok : !s.ok; if (s.month && s.n > 1) S.addCount(c.day, s.key, on ? s.n - s.v : -s.d); else S.setCount(c.day, s.key, on ? s.tally || s.free ? 1 : s.n : 0); buzz(12); if (was > 1 && !on) toast('انمسح', 'تراجع', () => S.setCount(c.day, s.key, was)); };
// بعد ما يخلص العدد ما يزيد بالضغط. الي عدده بالشهر أو بدون عدد يكمل يزيد
H.inc = e => { const { c, s } = ctx(e); if (s.ok && !s.free && !s.month) return; S.addCount(c.day, s.key, 1); buzz(A.state(A.act(e.dataset.id), c.day, c).ok && !s.ok ? [18, 50, 30] : 8); };
H.dec = e => { const { c, s } = ctx(e); if ((s.d ?? s.v) > 0) { S.addCount(c.day, s.key, -1); buzz(8); } };
H.num = async e => {
  const { a, c, s } = ctx(e), cur = s.d ?? s.v, P = a.parts && seg(a, s.v); const v = s.month ? await askNumber('جم مرة قلته هاليوم؟', `${esc(a.t)}. الرقم الي تكتبه يصير مجموع اليوم.`, cur || '') : await askNumber('جم وصلت؟', `${esc(P ? P.t : a.t)}${s.free ? '' : `، من ${N(P ? P.n : s.n)}`}`, (P ? P.v : cur) || '');
  if (v === undefined) return; S.setCount(c.day, s.key, P ? P.o + Math.min(P.n, v) : v); if (e.dataset.nx && !s.ok && !s.free && A.state(a, c.day, c).ok) { buzz([18, 50, 30]); nextUp(a, c); }
};
// العداد نفسه بكل مكان: زر كبير يزيد واحد، وفوقه «اكتب العدد» و«−١». الي له أقسام (تسبيح الزهراء) يعد القسم الي واصل له
const seg = (a, v) => { let o = 0, r; for (const [t, n] of a.parts) { r = { t, n, o, v: Math.min(n, v - o) }; if (v < o + n) break; o += n; } return r; };
const pad = (a, s, d, { inc = 'inc', first = '', nx = '', tag = '' } = {}) => {
  const P = a.parts && seg(a, s.v), v = P ? P.v : s.v, n = P ? P.n : s.n, ok = s.ok && !s.free;
  return `<div class="cnt"><div>${ok ? '' : first}<button data-do="num" ${nx} ${d}>${s.month ? 'اكتب عدد اليوم' : 'اكتب العدد'}</button><button class="mn" data-do="dec" ${d} ${(s.d ?? s.v) > 0 ? '' : 'disabled'} aria-label="نقّص واحد">−١</button></div><button class="cnx ${ok ? 'ok' : ''}" data-do="${inc}" ${d} aria-label="زيد واحد" style="--v:${n ? Math.min(100, v / n * 100) : 0}%"><b>${N(v)}</b><span>${s.free ? 'مرة' : `من ${N(n)}${s.month ? ' هالشهر' : ''}`}${tag ? '، ' + tag : ''}${ok ? ' ✓' : ''}</span></button></div>`;
};
H.pin = e => { const id = e.dataset.id, on = !A.pinned(id); A.pin(id, on); toast(on ? 'ثبتّه، يطلع لك أول' : 'شلت التثبيت'); };
H.start = () => go('/start');

// ---------- الرئيسية
export function home() {
  const n = A.today(), nt = n.night, h = n.cur, pt = nt ? 'n' : 'd', [{ L: G, c: cg }, { L: M, c: cm }, { L: D, c: cd }] = ['g', 'm', 'd'].map(w => { const x = group(w, n); return { L: x.L, c: { ...x.c, link: false, ...(w === 'd' ? { pin: 1 } : {}) } }; });
  const hl = A.headline(h), ev = A.events(h), last = A.reading(), bk = last && A.book(last), pos = last && S.get('b/' + last);
  const card = `<div class="cd dc">${frame}<h1>${nt ? 'ليلة ' : ''}${T.htext(h, !nt)}</h1><div class="d2"><span>${nt ? 'مساء ' : ''}${T.gtext(n.day)}</span></div>${hl ? `<div class="d3">${esc(hl)}</div>` : ev[0] ? `<div class="d3">${esc(ev[0][2])}</div>` : ''}</div>`;
  const book = bk ? `<div class="cd bk">${bk.cv ? `<img src="${bk.cv}" alt="">` : `<div class="nc">${ico('book')}</div>`}<button class="tx" data-go="/book/${last}"><b>${esc(bk.t)}</b><small>صفحة ${ar(pos?.p || 1)} من ${ar(bk.n)}</small><div class="br"><i style="width:${(pos?.p || 1) / bk.n * 100}%"></i></div></button><button class="bt" data-go="/book/${last}">كمّل</button></div>`
    : `<button class="cd bk" data-go="/lib"><div class="nc">${ico('book')}</div><div class="tx"><b>كتبك</b><small>${A.books().length ? 'افتح كتاب تقراه، وكمّل من نفس المكان كل مرة' : 'ارفع أول كتاب وكمّل من نفس المكان كل مرة'}</small></div><span class="bt" style="display:grid;place-items:center">${A.books().length ? 'افتح' : 'ارفع'}</span></button>`;
  const tq = `<div class="cd tq"><button class="tt" data-go="/taq/${n.prayer}"><b>تعقيبات الصلاة</b>${ico('left', 18, 2)}</button><div class="pr">${A.PR.map(([k, t, im]) => arch(im, t, { done: A.taqDone(n.day, k), cur: k === n.prayer, black: black(h), x: '/taq/' + k })).join('')}</div></div>`;
  const nx = suggestStart(n), B = A.before(), bd = B.filter(a => A.state(a, n.day, { p: n.prayer }).ok).length;
  const bf = `<button class="cd bfr" data-go="/before/${n.prayer}">${star(32, B.length && bd === B.length)}<div class="tx"><b>قبل الصلاة</b><small>${B.length ? `صلاة ${A.PN[n.prayer]}، ${ar(bd)} من ${ar(B.length)}` : 'ضيف أذكار تنقال قبل الصلاة'}</small></div>${ico('left', 18, 2)}</button>`;
  // ترتيب مربعات الصفحة. بالشاشة العريضة كل عمود بروحه
  const O = A.ordered(HOME, 'home', x => x[0]).map(x => x[0]), box = (k, x) => x ? `<section class="hb" style="order:${O.indexOf(k) + 1}">${x}</section>` : '';
  return { nav: 0, cls: 'hm', html: `${scene(n.part, { black: black(h), d: h.d })}<button class="gb" data-go="/set" aria-label="الإعدادات">${ico('gear', 23)}</button><button class="gb gs" data-go="/find" aria-label="ابحث">${ico('find', 23, 2)}</button><div class="ct"><div class="c1">${card}${nx}${box('book', book)}${box('before', bf)}${box('taq', tq)}${box('qada', BOX.qada?.())}</div><div class="c2">
    ${box('g', head('الأعمال العامة', (G.length ? `${nt ? 'الليل' : 'الصبح'}، ${ar(doneOf(G, cg))} من ${ar(G.length)}` : '') + srt('g', G.length)) + lst('g', G, cg, `<button data-go="/add">ضيف أذكارك اليومية</button>`))}
    ${box('m', head('أعمال ' + A.monthName(h), (M.length ? ar(M.length) : '') + srt('m' + h.m, M.length)) + lst('m', M, cm, 'أعمال هالشهر ما جهزت للحين.'))}
    ${box('d', head(`أعمال ${nt ? 'ليلة' : 'يوم'} ${ar(h.d)}`, (D.length ? ar(D.length) : '') + srt(`d${h.m}-${h.d}${pt}`, D.length)) + lst('d', D, cd, `ما في أعمال خاصة ${nt ? 'بهالليلة' : 'بهاليوم'}.`))}<button class="lk hso" data-go="/sort?k=home">${ico('sort', 17, 1.8)}رتّب مربعات الصفحة</button></div></div>` };
}
export const HOME = [['book', 'الكتاب الي تقراه'], ['before', 'قبل الصلاة'], ['taq', 'تعقيبات الصلاة'], ['qada', 'قضاء اليوم'], ['g', 'الأعمال العامة'], ['m', 'أعمال الشهر'], ['d', 'أعمال اليوم والليلة']];
// قبل نهاية الشهر بيومين نذكّر صاحب البرنامج يثبت بداية الشهر الجاي
function suggestStart(n) { const { h } = n; if (!owner() || h.d < 28) return ''; const m = T.nextMonth(h.y, h.m); if (S.get(`s/start/${m.y}-${m.m}`)) return ''; return `<button class="rvw" data-go="/start"><span style="text-align:right">متى يبدي ${MONTHS[m.m]}؟ المتوقع ${T.gtext(T.hkey(m.y, m.m, 1), false)}.</span><b>ثبّته</b></button>`; }

// ---------- التعقيبات
// نفس الصفحة حق التعقيبات (w = p) وحق أذكار قبل الصلاة (w = b)
export const before = (p, o) => taq(p, o, 'b');
export function taq(p, o, w = 'p') {
  const bf = w === 'b', U = bf ? '/before/' : '/taq/', n = A.today(), day = o.day || n.day, L = bf ? A.before() : A.taq(p, day), one = S.get('l/taq', 'one') === 'one', c = { day, p }, im = A.PR.find(x => x[0] === p);
  const seg = `<div class="sg" role="group" aria-label="طريقة العرض"><button class="${one ? '' : 'on'}" data-do="taqMode" data-m="list" aria-pressed="${!one}">قائمة</button><button class="${one ? 'on' : ''}" data-do="taqMode" data-m="one" aria-pressed="${one}">واحد واحد</button></div>`, past = day !== n.day ? `<div class="rvw"><span>قاعد تعدل ${T.gtext(day, false)}</span></div>` : '';
  let body; if (!L.length) body = `<div class="cd ls"><div class="emp">${bf ? 'ما في أذكار قبل الصلاة للحين.' : 'ما في تعقيبات للحين.'}${` <button data-go="/add?w=${w}${bf ? '' : '&p=' + p}">ضيف</button>`}</div></div>`;
  else if (!one) body = `<div class="cd ls">${L.map(a => row(a, { ...c, full: 1 })).join('')}</div>`;
  else body = flow(w, L, c, `${bf ? 'أذكار قبل صلاة ' : 'تعقيبات '}${im[1]}`);
  const pick = `<div class="ch g5" role="group" aria-label="الصلاة">${A.PR.map(x => `<button class="${x[0] === p ? 'on' : ''}" data-rep="${U}${x[0]}${q({ day: o.day })}">${x[1]}</button>`).join('')}</div>`;
  return { nav: 0, html: top((bf ? 'قبل صلاة ' : 'تعقيبات ') + im[1], (L.length > 1 ? tb('sort', `data-go="/sort?k=${bf ? 'b' : 'p-' + p}"`, 'غيّر الترتيب') : '') + tb('pen', `data-go="/acts?t=p&p=${bf ? 'before' : p}"`, 'أضف أو عدّل')) + `<div class="ct">${past}${pick}${seg}${body}</div>` };
}
let cur = {};
H.taqMode = e => { S.set('l/taq', e.dataset.m); redraw(); };
H.taqGo = e => { cur = { w: e.dataset.w, p: e.dataset.p, day: e.dataset.day, id: e.dataset.to, see: 1 }; redraw(1); };
// السور بخط المصحف: الي معلم عليه إنه قرآن، أو أي سطر مكتوب بالرسم العثماني. رقم الآية يطلع بدائرته، فما نحط أقواس
const UTH = /[\u0656\u0657\u065e\u0671\u06e1]/, ayat = s => s.replace(/\s*﴿([٠-٩]+)﴾/g, '\u00a0$1');
// السطر الي يبدي بـ ~ شرح صغير، والباقي هو الذكر نفسه
// الي ينقال ١٠٠ مرة داخل العمل (زيارة عاشوراء): [رقم السطر، النص]. إذا تغير النص وما لقيناهم، ما يطلع زر العداد
const hund = a => { if (!a.cn) return []; const L = (a.x || '').split('\n'), r = L.flatMap((l, i) => l[0] === '~' && /١٠٠ مرة/.test(l) && L[i + 1] && L[i + 1][0] !== '~' ? [[i + 1, L[i + 1]]] : []); return r.length === a.cn.length ? r : []; };
const lines = a => { const o = [], af = (hund(a).at(-1)?.[0] ?? -9) + 1; for (const [i, l] of a.x.split('\n').entries()) { const k = l[0] === '~' ? 'hn' : a.q || UTH.test(l) ? 'q' : '', t = k === 'hn' ? l.slice(1) : l, e = o.at(-1); if (e && e[0] === k) e[1] += '\n' + t; else o.push([k, t, i]); } return o.map(([k, t, i]) => `<p class="${k}"${i === af ? ' data-af' : ''}>${esc(k === 'q' ? ayat(t) : t)}</p>`).join(''); };
// السطر الي يبدي بـ ~ بالرواية عنوان: من أي كتاب وأي صفحة. الرواية الي كاتبها صاحب البرنامج بدون عنوان، ينكتب فوقها كتابها الي مختاره
const from = a => a.r[0] === '~' ? '' : a.sc ? `~من ${ar(a.sc)}:\n` : a.b ? `~من ${BOOKS[a.b[0]]?.sh || A.book(a.b[0])?.t || 'الكتاب'} (ص ${ar(a.b[1])}):\n` : '';
// ومكان [الدعاء] ينكتب نص الدعاء نفسه، فالرواية تطلع كاملة. إذا طويل وايد نقول إنه فوق
const saying = a => { const L = (a.x || '').split('\n'), i = L.findIndex(l => l[0] !== '~'), j = L.findIndex((l, k) => k > i && l[0] === '~'); return i < 0 ? '' : L.slice(i, j < 0 ? undefined : j).join(' ').trim().replace(/[.،]$/, ''); };
export const fullR = a => { const t = saying(a); return a.r.replace(/\[(الدعاء|الذكر)\]/g, t && t.length < 1000 ? `[${t}]` : '[الدعاء مكتوب كامل فوق]'); };
const riwaya = a => (from(a) + fullR(a)).split('\n').filter(Boolean).map(l => l[0] === '~' ? `<h4>${esc(l.slice(1)).replace(/ص (?=[٠-٩])/g, 'ص&nbsp;')}</h4>` : `<p>${esc(l)}</p>`).join('');
export const bodyText = a => (a.how || !a.x ? `<p class="how">${esc(a.how || a.t)}</p>` : '') + (a.x ? lines(a) : '');
// حجم كلام الأدعية ورواياتها، حق هالجهاز
const TZ = [.8, .9, 1, 1.15, 1.3, 1.5, 1.75, 2, 2.3], tzAt = () => { const i = TZ.indexOf(S.get('l/tz', 1)); return i < 0 ? 2 : i; };
export const textZoom = () => document.documentElement.style.setProperty('--tz', TZ[tzAt()]);
const sizer = (mid = '') => { const i = tzAt(); return `<div class="tzr"><button data-do="tz" data-n="-1" aria-label="صغّر الكلام" ${i ? '' : 'disabled'}>أ</button>${mid}<button data-do="tz" data-n="1" aria-label="كبّر الكلام" ${i < TZ.length - 1 ? '' : 'disabled'}>أ</button></div>`; };
H.tz = e => { const i = Math.max(0, Math.min(TZ.length - 1, tzAt() + +e.dataset.n)); S.set('l/tz', TZ[i]); textZoom(); for (const b of document.querySelectorAll('.tzr button')) b.disabled = b.dataset.n < 0 ? !i : i === TZ.length - 1; };
function parts(a, v) { let o = 0; return `<div class="t3">${a.parts.map(([t, n]) => { const s = o; o += n; const d = v >= o, w = !d && v >= s; return `<div class="${d ? 'ok' : w ? 'nw' : ''}"><b>${esc(t)}</b><span>${w ? `${ar(v - s)} من ${ar(n)}` : ar(n)}</span></div>`; }).join('')}</div>`; }
// مجموعات الصفحة الرئيسية: العامة g، والشهر m، واليوم أو الليلة d. k مفتاح ترتيبها
function group(w, n = A.today()) {
  const nt = n.night, h = n.cur, sl = A.slotNow(n), pt = nt ? 'n' : 'd'; if (w === 'g') return { L: A.general(n.day, sl), c: { g: w, day: n.day, sl }, t: 'الأعمال العامة', k: 'g', ed: 't=g' };
  if (w === 'm') { const L = A.month(h.m, nt ? n.nx : n.day, sl); return { L, c: { g: w, day: L[0] ? A.dayFor(L[0], n) : n.day, sl, h }, t: 'أعمال ' + A.monthName(h), k: 'm' + h.m, ed: 't=m&m=' + h.m }; }
  return { L: A.special(h, pt), c: { g: 'd', day: n.day }, t: `أعمال ${nt ? 'ليلة' : 'يوم'} ${ar(h.d)}`, k: `d${h.m}-${h.d}${pt}`, ed: `t=d&m=${h.m}&d=${h.d}&pt=${pt}` };
}
const pins = L => A.sort(L, () => false);                         // المثبت أول، والي خلص يبقى مكانه
// نفس «واحد واحد» حق التعقيبات
export function onePage(w) { const x = group(w), L = pins(x.L); return { nav: 0, html: top(x.t, (L.length > 1 ? tb('sort', `data-go="/sort?k=${x.k}"`, 'غيّر الترتيب') : '') + tb('pen', `data-go="/acts?${x.ed}"`, 'أضف أو عدّل')) + `<div class="ct">${L.length ? flow(w, L, x.c, x.t) : '<div class="cd ls"><div class="emp">ما في أعمال هني.</div></div>'}</div>`, after: () => landing(jump)() }; }
// البطاقة الي عليها الدور، وتحتها الي بعده والي خلص. of اسم المجموعة لمن تخلص
function flow(w, L, c, of) {
  const { p, day } = c, ok = a => A.state(a, day, c).ok, ds = L.filter(ok), td = L.filter(a => !ok(a)), same = cur.w === w && cur.p === p && cur.day === day; let i = same ? L.findIndex(a => a.id === cur.id) : -1; if (i < 0) i = Math.max(0, L.findIndex(a => !ok(a))); const a = L[i], see = same && cur.see; cur = { w, p, day, id: a.id, see };
  const more = (k, l, t) => l.length ? head(t, ar(l.length)) + `<div class="cd ls">${(seen[k] ? l : l.slice(0, 3)).map(a => row(a, c)).join('')}${l.length > 3 ? `<button class="more" data-do="more" data-k="${k}" aria-expanded="${!!seen[k]}">${seen[k] ? 'عرض أقل' : `عرض المزيد (${ar(l.length - 3)})`}</button>` : ''}</div>` : '';
  return (!td.length && !see ? `<div class="cd tz">${frame}<div style="display:grid;place-items:center;padding:8px 0 4px">${star(74, 1)}</div><h3>تقبل الله</h3><small>خلصت ${of} كلها، ${ar(L.length)} من ${ar(L.length)}</small></div>` : single(a, c, i, L)) + more('tq1', L.slice(i + 1).concat(L.slice(0, i)).filter(x => td.includes(x)), 'الي بعده') + more('tq2', ds, 'خلصتهم');
}
function single(a, c, i, L) {
  const s = A.state(a, c.day, c), long = ((a.x || '') + (a.how || '')).length > 150, d = dataOf(a, c), pv = L[i - 1], nx = L[i + 1], to = x => `data-do="taqGo" data-w="${c.g || a.w}"${c.p ? ` data-p="${c.p}"` : ''} data-day="${c.day}" data-to="${x?.id || ''}" ${x ? '' : 'disabled'}`, big = s.month && s.n > 1;
  // العمل الي عدده بالشهر كله ما فيه «خلصته»، عشان ما يخلص بالغلط
  const btn = s.n === 1 || s.tally ? `<button class="tap wr" data-do="taqInc" ${d}>${s.ok ? 'خلص' : 'خلصته'}</button>` : pad(a, s, d, { inc: 'taqInc', nx: 'data-nx="1"', first: big || s.free ? '' : `<button data-do="all" data-nx="1" ${d}>خلصته</button>` });
  return `<div class="cd tz">${frame}${sizer(`<small>${c.g ? '' : (A.moText(a) || (a.p ? 'خاص' : 'عام')) + '، '}${ar(i + 1)} من ${ar(L.length)}</small>`)}<h3>${esc(a.t)}</h3>${c.g && (inRow(a, c.day) || a.s) ? `<small>${esc(inRow(a, c.day) || a.s)}</small>` : ''}${a.parts ? parts(a, s.v) : `<div class="txt0 ${long ? 'lng' : ''}">${bodyText(a)}</div>${a.note ? `<p class="note">${esc(a.note)}</p>` : ''}`}${rvTag(a)}
  ${cntBtn(a)}${nextBtn(a)}${btn}<div class="skip"><button ${to(pv)}>${ico('back', 18, 2)}الي قبله</button><button data-go="/act/${a.id}${q({ day: c.day, p: c.p, sl: a.sl && c.sl })}">${c.g && !a.r ? 'صفحته' : 'الرواية'}</button><button ${to(nx)}>الي بعده${ico('left', 18, 2)}</button></div></div>`;
}
// ---------- عداد الي ينقال ١٠٠ مرة: يخلص الأول ويطلع الثاني، وبعدها يرجع للزيارة على الباجي منها
let jump = ''; const landing = id => () => { if (jump !== id) return; jump = ''; const e = document.querySelector('[data-af]'); if (e) scrollTo(0, Math.max(0, scrollY + e.getBoundingClientRect().top - (document.querySelector('.tb')?.offsetHeight || 0) - 14)); };
const tally = a => { const d = A.today().day, s = S.get('l/cn/' + a.id); return s?.d === d ? s : { d, i: 0, v: a.cn.map(() => 0) }; };
const cntBtn = a => { if (!hund(a).length) return ''; const s = tally(a), n = s.v.reduce((x, y) => x + y, 0), all = s.v.every(v => v >= 100); return `<button class="ob cnb" data-go="/count/${a.id}"><span>عداد ${a.cn.join(' و')} ١٠٠ مرة</span>${n ? `<small>${all ? 'خلصتهم اليوم' : a.cn.map((t, i) => `${t} ${ar(s.v[i])}`).join('، ')}</small>` : ''}</button>`; };
// الدعاء الي بعده (دعاء علقمة): زر بروحه، يفتحه الي يبيه
const nextBtn = a => { const x = a.nx && A.act(a.nx); return x ? `<button class="ob" data-go="/act/${x.id}">${esc(x.t)}</button>` : ''; };
export function countPage(id) {
  const a = A.act(id), H = a ? hund(a) : []; if (!H.length) return actPage(id, {}); let s = tally(a); if (s.v.every(v => v >= 100)) S.set('l/cn/' + id, s = { d: s.d, i: 0, v: a.cn.map(() => 0) });
  const v = s.v[s.i]; return { nav: -1, html: top(a.t) + `<div class="ct cnp"><div class="sg">${a.cn.map((t, i) => `<button class="${i === s.i ? 'on' : ''}" data-do="cntAt" data-id="${id}" data-i="${i}" aria-pressed="${i === s.i}">${t}${s.v[i] ? ` ${s.v[i] >= 100 ? '✓' : ar(s.v[i])}` : ''}</button>`).join('')}</div><div class="cd dk">${frame}${sizer()}<p>${esc(H[s.i][1])}</p></div></div><div class="cnt"><div><button data-do="cntSet" data-id="${id}">اكتب العدد</button><button class="mn" data-do="cntSet" data-n="-1" data-id="${id}" ${v ? '' : 'disabled'} aria-label="نقّص واحد">−١</button></div><button class="cnx" data-do="cnt" data-id="${id}" aria-label="زيد واحد" style="--v:${Math.min(100, v)}%"><b>${ar(v)}</b><span>من ١٠٠</span></button></div>` };
}
H.cntAt = e => { const a = A.act(e.dataset.id); S.set('l/cn/' + a.id, { ...tally(a), i: +e.dataset.i }); redraw(); scrollTo(0, 0); };
H.cnt = e => { const a = A.act(e.dataset.id), s = tally(a); if (s.v[s.i] < 100) reach(a, s, s.v[s.i] + 1); };
// يكتب العدد الي واصل له، أو ينقص واحد
H.cntSet = async e => { const a = A.act(e.dataset.id), s = tally(a), was = s.v[s.i]; if (e.dataset.n) return reach(a, s, Math.max(0, was - 1)); const v = await askNumber('جم وصلت؟', `${a.cn[s.i]}، من ٠ إلى ١٠٠`, was || ''); if (v !== undefined) reach(a, s, Math.min(100, v)); };
function reach(a, s, n) {
  const v = [...s.v]; v[s.i] = n; const nx = v.findIndex(x => x < 100), full = n >= 100; S.set('l/cn/' + a.id, { d: s.d, i: full && nx >= 0 ? nx : s.i, v }); buzz(full ? [30, 60, 40] : 8);
  if (!full) return redraw(); if (nx >= 0) { toast(`خلصت ${a.cn[s.i]}، الحين ${a.cn[nx]}`); redraw(); return scrollTo(0, 0); }
  jump = a.id; toast('خلصتهم، كمّل الباجي'); if (history.state?.i > 0) history.back(); else go('/act/' + a.id, 1);
}
// ينتقل للي بعده من الي ما خلصوا
const nextUp = (a, c) => { const G = c.g && group(c.g), L = G ? pins(G.L) : a.w === 'b' ? A.before() : A.taq(c.p, c.day), i = L.findIndex(x => x.id === a.id), nx = [...L.slice(i + 1), ...L.slice(0, Math.max(0, i))].find(x => !A.state(x, c.day, G ? G.c : c).ok); cur = { w: c.g || a.w, p: c.p, day: c.day, id: (nx || a).id }; redraw(1); };
H.taqInc = e => { const { a, c, s } = ctx(e); if (!s.ok || s.free) S.addCount(c.day, s.key, 1); const now = A.state(a, c.day, c); buzz(now.ok ? [18, 50, 30] : 8); if (now.ok && !s.free) nextUp(a, c); };
// الي يعد بسبحة: يخلص العدد كله بضغطة وحدة
H.all = e => { const { a, c, s } = ctx(e), nx = e.dataset.nx, was = s.d ?? s.v; S.setCount(c.day, s.key, s.month ? was + Math.max(0, s.n - s.v) : Math.max(s.n || 1, was)); buzz([18, 50, 30]); if (nx) nextUp(a, c); toast(`خلصت ${a.t}`, 'تراجع', () => { S.setCount(c.day, s.key, was); if (nx) { cur = { w: c.g || a.w, p: c.p, day: c.day, id: a.id, see: 1 }; redraw(1); } }); };

// ---------- صفحة الذكر
export const dqText = t => esc(t).replace(/«([^»]+)»/g, '«<b>$1</b>»');   // الكلمات الي عليها الشك تطلع بخط الأدعية، عشان التشكيل يبين
const rvTag = a => A.doubt(a) && owner() ? '<small style="display:block;margin-top:4px"><span class="tg">للمراجعة</span></small>' : '';
H.rev = e => { S.set('s/rev/' + e.dataset.id, A.RV); toast('زين، راجعته'); };
export function actPage(id, o) {
  const a = A.act(id); if (!a) return { nav: 2, html: top('الذكر') + '<div class="ct"><div class="cd ls"><div class="emp">هالعمل انحذف.</div></div></div>' };
  const n = A.today(), sl = a.sl ? (o.sl || (a.sl.includes(A.slotNow(n)) ? A.slotNow(n) : a.sl[0])) : undefined, dk = a.w === 'd' || a.w === 'k', night = dk && a.pt === 'n', day = o.day || (a.w === 'm' ? A.dayFor(a, n) : n.day), h = a.w === 'm' && day === n.day && n.night ? n.cur : T.hijri(day), p = A.byPr(a) ? o.p || n.prayer : undefined;
  const c = { day, sl, p, h }, s = A.state(a, day, c), d = dataOf(a, c), live = a.w !== 'm' || h.m === a.m, dh = dk ? T.hijri(night ? plus(day, 1) : day) : null, on = !dk || A.onDay(a, dh), fut = day > n.day && !(a.w === 'm' && n.night) || !on || !live;
  const left = a.n - s.v, [f, t] = A.range(h), rem = T.num(t) - T.num(n.curDay) + 1, per = s.month && left > 0 && live && rem > 0 && a.n >= 10 ? Math.ceil(left / rem) : 0;
  const what = s.month ? 'قريت هالشهر' : p ? (a.w === 'b' ? 'قبل ' : 'بعد ') + A.PN[p] : day === n.day ? sl ? sl === 'n' ? 'الليل' : 'الصبح' : 'اليوم' : T.gtext(day, false);
  const one = s.n === 1 || s.tally, counter = fut ? '' : one ? `<button class="go" data-do="tick" ${d} style="${s.ok ? 'background:var(--ok);color:var(--okt)' : ''}">${s.ok ? 'سويته' : 'علّم إني سويته'}</button>${s.tally && s.v ? `<div class="nd"><b>${a.tally} ${ar(s.v)}</b><span>هالشهر</span></div>` : ''}` : per ? `<div class="nd"><b>${N(per)} كل يوم</b><span>وتخلص الباقي (${N(left)}) قبل نهاية ${MONTHS[h.m]}</span></div>` : '';
  // العداد ثابت تحت، والذكر فوقه
  const cn = fut || one ? '' : pad(a, s, d, { tag: s.month || !p && day === n.day ? '' : what, first: A.byPr(a) && !s.free ? `<button data-do="all" ${d}>خلصته</button>` : '' });
  const slots = a.sl?.length > 1 && !fut ? `<div class="sg">${a.sl.map(x => `<button class="${x === sl ? 'on' : ''}" data-rep="/act/${id}${q({ ...o, sl: x })}" aria-pressed="${x === sl}">${x === 'n' ? 'الليل' : 'الصبح'}</button>`).join('')}</div>` : '';
  const txt = `<div class="cd dk">${frame}${sizer()}${a.parts ? parts(a, s.v) : bodyText(a)}${a.note ? `<p class="note">${esc(a.note)}</p>` : ''}</div>`;
  const so = [a.b, ...(a.b2 || [])].filter(Boolean).map(([b, pg]) => `<div class="so"><span>${esc(BOOKS[b]?.t || A.book(b)?.t || 'كتاب')}، ص ${ar(pg)}</span><button data-do="page" data-b="${b}" data-p="${pg}">افتح الصفحة ${ico('left', 14, 2.2)}</button></div>`).join('') + (a.sc && !a.r ? `<div class="so"><span>${esc(ar(a.sc))}</span></div>` : '');
  const riw0 = a.r || so ? `<div class="cd rv">${a.r ? `<h3>الرواية</h3>${riwaya(a)}` : ''}${so}</div>` : '';
  // جاي من البحث: الكلمة ملونة
  const pt0 = h => o.q && BOX.paint ? BOX.paint(h, o.q) : h, tx = pt0(txt), riw = pt0(riw0);
  const rv = A.doubt(a) && owner() ? `<div class="rvw"><p>${dqText(A.doubt(a))}</p><span>إذا صح اضغط «راجعته»، وإذا غلط عدله بالقلم.</span><button data-do="rev" data-id="${id}">راجعته</button></div>` : '';
  const when = a.w === 'd' && fut && on === false ? '' : '';
  if (a.w === 'r') return { nav: -1, html: top(a.t, tb('pen', `data-go="/add?id=${id}"`, 'عدّل')) + `<div class="ct">${tx}${rv}${riw}</div>`, after: () => BOX.land?.(o.f) };
  return { nav: -1, html: top(a.t, `<button data-do="pin" data-id="${id}" aria-pressed="${A.pinned(id)}" aria-label="ثبّت" class="${A.pinned(id) ? 'pon' : ''}">${pinIco(A.pinned(id))}</button>${tb('pen', `data-go="/add?id=${id}"`, 'عدّل')}`) + `<div class="ct two2 ${cn ? 'cnp' : ''}"><div>${cn ? slots : ''}${tx}${cntBtn(a)}${nextBtn(a)}${rv}${riw}</div><div>${when}${cn ? '' : slots}${counter}${a.st && !fut ? runs(a, day) : ''}${BOX.bell?.(a) || ''}<button class="ob" data-go="/hist/${id}${q({ p, m: `${h.y}-${h.m}` })}">${ico('cal', 20)}تقويم هذا ${a.x || a.parts ? 'الذكر' : 'العمل'}</button></div></div>${cn}`, after: () => { landing(id)(); BOX.land?.(o.f); } };
}
H.page = e => { const { b, p } = e.dataset; if (!A.book(b) && A.forAll(b)) S.set('mb/' + b, A.card(b)); if (!A.book(b)) { toast(`ارفع كتاب ${BOOKS[b]?.t || ''} أول`, 'الكتب', () => go('/lib')); return; } go(`/book/${b}?p=${p}`); };

// ---------- تقويم الذكر
const runs = (a, day) => { const r = A.run(a, day); return `<div class="cd run">${[[r.now, 'ورا بعض'], [r.best, 'أطول مرة'], [r.all, 'كل الأيام']].map(([n, t]) => `<div><b>${ar(n)}</b><span>${t}</span></div>`).join('')}</div>`; };
const keysOf = (a, p) => a.keys ? a.keys : A.byPr(a) ? (p ? [p] : A.PR.map(x => x[0]).filter(x => !a.p || a.p.includes(x))).map(x => [`${a.id}@${x}`, A.PN[x]]) : a.sl ? a.sl.map(x => [`${a.id}.${x}`, x === 'n' ? 'الليل' : 'الصبح']) : [[a.id, '']];
export const monthNav = (y, m, url, sub = '') => { const b = T.nextMonth(y, m, -1), f = T.nextMonth(y, m, 1); return `<div class="mh"><button data-rep="${url(`${b.y}-${b.m}`)}" aria-label="الشهر الي قبله">${ico('back', 20, 2)}</button><b>${MONTHS[m]} ${ar(y)}${sub}</b><button data-rep="${url(`${f.y}-${f.m}`)}" aria-label="الشهر الي بعده">${ico('left', 20, 2)}</button></div>`; };
export const WDH = `<div class="g7 wd">${['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map(x => `<span>${x}</span>`).join('')}</div>`;
export function hist(id, o) {
  const a = A.act(id), n = A.today(); if (!a) return actPage(id, o); const [y, m] = (o.m || `${n.h.y}-${n.h.m}`).split('-').map(Number), s0 = T.hkey(y, m, 1), len = T.monthLen(y, m), K = keysOf(a, o.p), sum = d => K.reduce((s, k) => s + S.count(d, k[0]), 0);
  const last = a.w === 'm' && n.night ? n.nx : n.day, sel = o.d && o.d <= last ? o.d : T.hijri(n.day).m === m && T.hijri(n.day).y === y ? n.day : ''; let tot = 0, mx = 1, c = '<div></div>'.repeat(T.wday(s0)); const vs = Array.from({ length: len }, (_, i) => { const v = sum(plus(s0, i)); tot += v; if (v > mx) mx = v; return v; }), one = (a.n || 1) === 1 && !a.free;
  vs.forEach((v, i) => { const d = plus(s0, i), f = d > last; c += `<button class="dy ${d === n.day ? 'td' : ''} ${d === sel && d !== n.day ? 'se' : ''} ${f ? 'ft' : ''}" ${f ? 'disabled' : `data-rep="/hist/${id}${q({ ...o, m: `${y}-${m}`, d })}"`} style="${v ? `background:rgba(var(--pr),${(.09 + v / mx * .27).toFixed(2)})` : ''}"><small>${ar(+d.slice(8))}</small><b>${ar(i + 1)}</b><em>${f ? '' : one && K.length === 1 ? v ? '✓' : '' : N(v)}</em></button>`; });
  const goal = a.w === 'm' && a.per !== 'day' && a.m === m && a.n > 1 ? a.n : 0, days = vs.filter(v => v).length;
  const dayw = d => d === n.day ? 'اليوم' : T.gtext(d, false);
  const many = K.length > 2, ed = sel ? `<div class="cd ed"><div class="tt"><b>${T.htext(T.hijri(sel), false)}</b><span>${dayw(sel)}</span></div>${K.map(([k, t]) => { const v = S.count(sel, k), dd = `data-k="${k}" data-day="${sel}"`; return many ? `<div class="rw qpr"><div class="tx"><b>${t}</b></div><div class="qst"><button data-do="step" data-n="1" ${dd} aria-label="زيد ${t}">${ico('plus', 19, 2.2)}</button><button class="v" data-do="setv" ${dd} aria-label="${t}، اكتب الرقم">${N(v)}</button><button data-do="step" data-n="-1" ${dd} aria-label="نقّص ${t}">${ico('minus', 19, 2.2)}</button></div></div>` : `<div class="stp"><button data-do="step" data-n="1" ${dd} aria-label="زيد ${t}">${ico('plus', 20, 2.2)}</button><button class="vl" data-do="setv" ${dd} aria-label="اكتب الرقم">${N(v)}${t ? `<small>${t}</small>` : ''}</button><button data-do="step" data-n="-1" ${dd} aria-label="نقّص ${t}">${ico('minus', 20, 2.2)}</button></div>`; }).join('')}<p>اضغط على أي يوم تبي تعدله، أو على الرقم وتكتبه.</p></div>` : '';
  const left = goal - tot, rem = T.num(plus(s0, len - 1)) - T.num(n.curDay) + 1;
  return { nav: -1, html: top(a.t, '') + `<div class="ct two2 ${many ? 'cf' : ''}"><div><div class="cd su"><div><b>${N(tot)}</b><small>${goal ? `من ${N(goal)}` : `بشهر ${MONTHS[m]}`}</small></div>${goal ? `<div class="br"><i style="width:${Math.min(100, tot / goal * 100)}%"></i></div>` : ''}<p>${goal && left > 0 && n.cur.m === m && n.cur.y === y ? `باقي ${N(left)}. إذا قريت ${N(Math.ceil(left / rem))} كل يوم تخلصها آخر ${MONTHS[m]}.` : goal && left <= 0 ? 'خلصتها، تقبل الله.' : days ? `${a.did || 'سويته'} ${ar(days)} ${days > 2 && days < 11 ? 'أيام' : 'يوم'} هالشهر.` : 'ما في شي مكتوب بهالشهر.'}</p></div>${ed}</div><div><div class="cd gr">${monthNav(y, m, x => `/hist/${id}${q({ p: o.p, m: x })}`)}${WDH}<div class="g7">${c}</div></div></div></div>` };
}
H.step = e => S.addCount(e.dataset.day, e.dataset.k, +e.dataset.n);
H.setv = async e => { const { day, k } = e.dataset, v = await askNumber('جم مرة؟', T.gtext(day), S.count(day, k) || ''); if (v !== undefined) S.setCount(day, k, v); };

// ---------- التقويم الهجري
const EC = { b: 'eb', s: 'es', e: 'ee' };
export function calendar(o) {
  const n = A.today(), [y, m] = (o.m || `${n.cur.y}-${n.cur.m}`).split('-').map(Number), s = T.monthStart(y, m), len = T.monthLen(y, m), s0 = T.key(s.n); let c = '<div></div>'.repeat(T.wday(s0)), pm = 0;
  for (let i = 0; i < len; i++) { const d = plus(s0, i), g = T.gparts(d), ev = A.events({ y, m, d: i + 1, len }), b = ev.find(e => e[3]) || ev[0]; c += `<button class="cx ${d === n.day ? 'td' : ''} ${n.night && d === n.nx ? 'nt' : ''}" data-go="/day/${d}" aria-label="${ar(i + 1)} ${MONTHS[m]}${b ? '، ' + esc(b[2]) : ''}"><b>${ar(i + 1)}</b><small>${ar(g.d)}${g.m !== pm ? ' ' + T.GM[g.m - 1].slice(0, 3) : ''}</small>${b ? `<u class="${EC[b[1]]}"></u>` : ''}</button>`; pm = g.m; }
  const up = []; for (let i = 0; i < len; i++) for (const e of A.events({ y, m, d: i + 1, len })) if (y !== n.cur.y || m !== n.cur.m || i + 1 > n.cur.d) up.push([i + 1, e]);
  const k = 'ev' + y + m, op = seen[k], show = op ? up : up.slice(0, 6), tag = { ok: ['مثبت', 'ok'], cal: ['متوقع', ''], est: ['تقديري', ''] }[s.st];
  return { nav: 3, html: top('التقويم', owner() ? tb('gear', 'data-go="/start"', 'بداية الشهر') : '') + `<div class="ct two2"><div><div class="cd gr">${monthNav(y, m, x => `/cal?m=${x}`)}${WDH}<div class="g7">${c}</div><div class="lgd"><span><i class="eb"></i>ولادة</span><span><i class="es"></i>شهادة أو وفاة</span><span><i class="ee"></i>مناسبة</span></div></div>${owner() ? `<button class="cd srw" style="padding:0 16px;border:0" data-go="/start">${ico('moon', 21)}<div class="tx"><b>بداية ${MONTHS[m]}</b><small>${T.gtext(s0)}</small></div><span class="tg ${tag[1]}">${tag[0]}</span></button>` : ''}</div><div>${head(y === n.cur.y && m === n.cur.m ? 'مناسبات جاية' : 'مناسبات ' + MONTHS[m], up.length ? ar(up.length) : '')}<div class="cd ls">${show.map(([d, e]) => `<button class="evt" data-go="/day/${T.hkey(y, m, d)}"><b>${ar(d)}</b><span>${esc(e[2])}</span><i class="${EC[e[1]]}"></i></button>`).join('') || '<div class="emp">ما في مناسبات باقية بهالشهر.</div>'}${up.length > 6 ? `<button class="more" data-do="more" data-k="${k}">${op ? 'عرض أقل' : `عرض المزيد (${ar(up.length - 6)})`}${ico(op ? 'up' : 'dn', 18, 2)}</button>` : ''}</div></div></div>` };
}

export function dayPage(day, o) {
  const n = A.today(), h = T.hijri(day), pt = o.pt || (day === n.day && !n.night || day < n.day ? 'd' : day === n.nx && n.night ? 'n' : 'd'), kd = pt === 'n' ? plus(day, -1) : day, ro = kd > n.day, diff = T.num(day) - T.num(n.curDay), ev = A.events(h), hl = A.headline(h) || ev[0]?.[2] || '', rest = ev.filter(e => e[2] !== hl), D = A.special(h, pt), M = A.month(h.m, day, pt === 'n' ? 'n' : 'm'), G = A.general(kd, pt === 'n' ? 'n' : 'm');
  const c = { day: kd, ro, sl: pt === 'n' ? 'n' : 'm', h }, cd = { ...c, pin: 1, full: 1 }, when = diff === 0 ? n.night ? 'الليلة' : 'اليوم' : diff > 0 ? diff === 1 ? 'باجر' : diff === 2 ? 'باقي يومين' : `باقي ${ar(diff)} ${diff < 11 ? 'أيام' : 'يوم'}` : diff === -1 ? 'أمس' : diff === -2 ? 'قبل يومين' : `قبل ${ar(-diff)} ${diff > -11 ? 'أيام' : 'يوم'}`;
  const seg = `<div class="sg">${[['n', 'أعمال الليلة'], ['d', 'أعمال اليوم']].map(([k, t]) => `<button class="${k === pt ? 'on' : ''}" data-rep="/day/${day}?pt=${k}" aria-pressed="${k === pt}">${t}</button>`).join('')}</div>`;
  const spec = head(`أعمال ${pt === 'n' ? 'ليلة' : 'يوم'} ${ar(h.d)}`, (D.length ? ar(D.length) : '') + srt(`d${h.m}-${h.d}${pt}`, D.length)) + lst('x', D, cd, 'ما في أعمال خاصة هني.'), mon = head('أعمال ' + A.monthName(h), (M.length ? ar(M.length) : '') + srt('m' + h.m, M.length)) + lst('dm', M, c, 'أعمال هالشهر ما جهزت للحين.');
  const old = ro ? '' : head('الأعمال العامة', (G.length ? ar(G.length) : '') + srt('g', G.length)) + lst('dg', G, c, 'ما في أعمال عامة.') + (pt === 'd' ? `<div class="cd tq"><div class="tt"><b>التعقيبات</b><button class="sbt w" data-go="/before/${A.PR[0][0]}?day=${day}">قبل الصلاة</button></div><div class="pr">${A.PR.map(([k, t, im]) => arch(im, t, { done: A.taqDone(day, k), black: black(h), x: `/taq/${k}?day=${day}` })).join('')}</div></div>` : '');
  return { nav: 3, html: top(hl && hl.length < 22 ? hl : T.htext(h, false)) + `<div class="ct two2"><div><div class="cd dd">${frame}<h1>${T.htext(h)}</h1><p>${T.gtext(day)}</p>${hl ? `<h4>${esc(hl)}</h4>` : ''}<em>${when}</em></div>${rest.length ? `<div class="cd ls">${rest.map(e => `<div class="evt"><span>${esc(e[2])}</span><i class="${EC[e[1]]}"></i></div>`).join('')}</div>` : ''}${seg}${spec}</div><div>${mon}${old}</div></div>` };
}

// ---------- بداية الشهر
let pick0 = null;
export function startPage() {
  const n = A.today(), nm = T.nextMonth(n.h.y, n.h.m), curFix = S.get(`s/start/${n.h.y}-${n.h.m}`), tgt = pick0 || (!curFix && n.h.d <= 3 ? { y: n.h.y, m: n.h.m } : nm), k = `${tgt.y}-${tgt.m}`, pr = T.nextMonth(tgt.y, tgt.m, -1), ps = T.monthStart(pr.y, pr.m), a = T.key(ps.n + 29), b = T.key(ps.n + 30), cur = T.key(T.monthStart(tgt.y, tgt.m).n), fixed = S.get('s/start/' + k), sel = draft.start || cur;
  const opt = (d, l) => `<button class="${sel === d ? 'on' : ''}" data-do="stPick" data-d="${d}" aria-pressed="${sel === d}"><b>${T.gtext(d, false)}</b><small>${MONTHS[pr.m]} ${ar(l)} يوم</small></button>`, other = sel !== a && sel !== b;
  const rows = []; for (let i = -1; i < 9; i++) { const x = T.nextMonth(n.h.y, n.h.m, i), s = T.monthStart(x.y, x.m), t = { ok: ['مثبت', 'ok'], cal: ['متوقع', ''], est: ['تقديري', ''] }[s.st]; rows.push(`<button class="mrow" data-do="stMonth" data-y="${x.y}" data-m="${x.m}"><b>${MONTHS[x.m]}</b><span>${T.gtext(T.key(s.n), false)}</span><span class="tg ${t[1]}">${t[0]}</span></button>`); }
  if (!owner()) return { nav: 3, html: top('بداية الشهر') + `<div class="ct"><div class="cd ls">${rows.join('').replace(/data-do="stMonth"/g, '')}</div></div>` };
  return { nav: 3, html: top('بداية الشهر') + `<div class="ct two2"><div><div class="cd pad"><h3>متى يبدي ${MONTHS[tgt.m]}؟</h3><p>${fixed ? `ثبّته على ${T.gtext(fixed)}.` : `المتوقع${T.monthStart(tgt.y, tgt.m).st === 'cal' ? ' برزنامة مكتب السيد' : ''}: ${T.gtext(cur)}.`} تقدر تغيره بأي وقت.</p><div class="opt">${opt(a, 29)}${opt(b, 30)}</div>${other ? `<div class="opt" style="margin-top:10px"><button class="on"><b>${T.gtext(sel)}</b></button></div>` : ''}<button class="go" data-do="stSave" data-k="${k}">ثبّت البداية</button><label class="lk" style="display:grid;place-items:center;position:relative">اختار تاريخ ثاني<input type="date" value="${sel}" data-ch="stDate" style="position:absolute;inset:0;opacity:0;width:100%"></label>${fixed ? `<button class="lk" style="margin-top:0" data-do="stClear" data-k="${k}">شيل التثبيت</button>` : ''}</div></div><div>${head('الأشهر')}<div class="cd ls">${rows.join('')}</div>${S.get('l/role') ? '<div class="cd pad" style="font-size:14px;line-height:1.8;color:var(--mu)">أنت بس تقدر تثبت بداية الشهر، وتتغير عند الثاني بروحها.</div>' : ''}</div></div>` };
}
const draft = {};
H.stPick = e => { draft.start = e.dataset.d; redraw(); }; H.stDate = e => { if (e.value) { draft.start = e.value; redraw(); } }; H.stMonth = e => { pick0 = { y: +e.dataset.y, m: +e.dataset.m }; draft.start = null; redraw(1); };
H.stClear = e => { S.del('s/start/' + e.dataset.k); draft.start = null; toast('رجع على المتوقع'); };
H.stSave = async e => { const k = e.dataset.k, [y, m] = k.split('-').map(Number), d = draft.start || T.hkey(y, m, 1), pr = T.nextMonth(y, m, -1), len = T.num(d) - T.monthStart(pr.y, pr.m).n; if (len < 29 || len > 30) { if (!await confirmBox('متأكد من التاريخ؟', `جذي يصير ${MONTHS[pr.m]} ${ar(len)} يوم، والشهر ٢٩ أو ٣٠. إذا بداية ${MONTHS[pr.m]} غلط، عدلها أول.`, 'ثبّته')) return; } S.set('s/start/' + k, d); draft.start = null; pick0 = null; toast(`ثبّت ${MONTHS[m]} على ${T.gtext(d, false)}`); };

// ---------- المستحبات
let editing = false;
const WD7 = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
export function actsPage(o) {
  const n = A.today(), t = o.t || 'g', m = +(o.m || n.cur.m), p = o.p || n.prayer, tabs = [['g', 'عامة'], ['k', 'الأسبوع'], ['p', 'الصلوات'], ['m', 'الشهر'], ['d', 'الأيام']], ed = editing;
  const seg = `<div class="sg">${tabs.map(([k, l]) => `<button class="${k === t ? 'on' : ''}" data-rep="/acts?t=${k}" aria-pressed="${k === t}">${l}</button>`).join('')}</div>`;
  const mp = `<div class="cd gr" style="padding-bottom:9px">${monthNavM(m, x => `/acts?t=${t}&m=${x}`)}</div>`;
  let L = [], key = '', sub = '', c = { day: n.day, sl: A.slotNow(n), pin: 1, full: 1, link: false }, addq = { w: t }, H2 = '';
  if (t === 'g') { L = A.everyDay(); key = 'g'; H2 = 'كل يوم'; }
  if (t === 'p') { const bf = p === 'before'; L = bf ? A.before() : A.taq(p); key = bf ? 'b' : 'p-' + p; c.p = bf ? n.prayer : p; if (bf) addq = { w: 'b' }; else addq.p = p; sub = `<div class="ch g5 pch">${[['before', 'قبل الصلاة'], ...A.PR].map(x => `<button class="${x[0] === p ? 'on' : ''}" data-rep="/acts?t=p&p=${x[0]}">${x[1]}</button>`).join('')}</div>`; H2 = bf ? 'قبل كل صلاة' : 'تعقيبات ' + A.PN[p]; }
  if (t === 'm') { L = A.month(m); key = 'm' + m; addq.m = m; sub = mp; c.h = { y: n.cur.y, m, len: T.monthLen(n.cur.y, m) }; H2 = 'أعمال ' + A.monthName({ m }); }
  if (t === 'd') {
    addq.m = m; sub = mp; if (o.d) { const d = +o.d, pt = o.pt || 'd', y = n.cur.y; L = A.dated({ y, m, d, len: T.monthLen(y, m) }, pt); key = `d${m}-${d}${pt}`; addq.d = d; addq.pt = pt; c.ro = 1; H2 = `أعمال ${pt === 'n' ? 'ليلة' : 'يوم'} ${ar(d)} ${MONTHS[m]}`; }
    else { const g = new Map(), len = T.monthLen(n.cur.y, m); for (let d = 1; d <= 30; d++) for (const x of ['n', 'd']) { const v = A.dated({ y: n.cur.y, m, d, len }, x).length; if (v) g.set(d + (x === 'n' ? 0 : .5), v); } const ks = [...g.keys()];
      return page(`${head('أيام ' + MONTHS[m], ks.length ? ar(ks.length) : '')}<div class="cd ls">${ks.map(k => { const d = Math.floor(k), nt = k === d; return `<button class="evt" data-go="/acts?t=d&m=${m}&d=${d}&pt=${nt ? 'n' : 'd'}"><b>${ar(d)}</b><span>${nt ? 'ليلة' : 'يوم'} ${ar(d)}</span><small style="color:var(--mu);font-size:13px">${(v => v === 1 ? 'عمل واحد' : v === 2 ? 'عملين' : `${ar(v)} ${v < 11 ? 'أعمال' : 'عمل'}`)(g.get(k))}</small>${ico('left', 16, 2)}</button>`; }).join('') || '<div class="emp">ما في أعمال أيام بهالشهر للحين.</div>'}</div>`); }
  }
  if (t === 'k') {
    const wd = o.d ? +o.d : T.wday(n.curDay); addq.d = wd; addq.pt = n.night ? 'n' : 'd'; c.ro = 1; sub = `<div class="ch g7" role="group" aria-label="اليوم">${WD7.map((x, i) => `<button class="${i === wd ? 'on' : ''}" data-rep="/acts?t=k&d=${i}" aria-pressed="${i === wd}">${x}</button>`).join('')}</div>`;
    return page([['n', 'ليلة '], ['d', 'يوم ']].map(([pt, w]) => { const l = A.weekly(wd, pt); return l.length || pt === 'd' ? block(l, `k${wd}${pt}`, w + T.WD[wd]) : ''; }).join(''));
  }
  return page(block(L, key, H2));
  function block(L, key, H2) {
  const body = !L.length ? `<div class="cd ls"><div class="emp">ما في أعمال هني. اضغط + فوق وتضيف.</div></div>` : ed ? `<div class="cd ls">${L.map(a => `<div class="rw"><button class="tx" data-go="/add?id=${a.id}"><b>${esc(a.t)}</b><small>${esc(A.moText(a) || a.s || src(a) || '')}</small></button><div class="mv"><button data-go="/add?id=${a.id}" aria-label="عدّل: ${esc(a.t)}">${ico('pen', 20)}</button><button class="dl" data-do="rm" data-id="${a.id}" aria-label="احذف: ${esc(a.t)}">${ico('trash', 20)}</button></div></div>`).join('')}</div>` : `<div class="cd ls">${L.map(a => row(a, { ...c, sl: a.sl ? a.sl.includes(c.sl) ? c.sl : a.sl[0] : undefined })).join('')}</div>`;
  return head(H2, L.length ? `${ed || L.length < 2 ? '' : `<button data-go="/sort?k=${key}">رتّب</button>`}<button data-do="edMode">${ed ? 'خلصت' : 'عدّل أو احذف'}</button>` : '') + body;
  }
  function page(b) { return { nav: 2, html: top('المستحبات', tb('find', 'data-go="/find"', 'ابحث') + tb('plus', `data-go="/add${q(addq)}"`, 'أضف')) + `<div class="ct">${seg}${sub}${b}</div>` }; }
}
const monthNavM = (m, url) => `<div class="mh"><button data-rep="${url(m === 1 ? 12 : m - 1)}" aria-label="الشهر الي قبله">${ico('back', 20, 2)}</button><b>${MONTHS[m]}</b><button data-rep="${url(m === 12 ? 1 : m + 1)}" aria-label="الشهر الي بعده">${ico('left', 20, 2)}</button></div>`;
H.edMode = () => { editing = !editing; redraw(); };
H.rm = async e => { const a = A.act(e.dataset.id); if (!await confirmBox('تحذف هالعمل؟', `«${a.t}» ما يطلع لك بعدها${a.w === 'd' && a.m === 0 ? ' بكل الشهور' : ''}، والأرقام الي سجلتها تبقى محفوظة.`, 'احذف', 1)) return; const k = 'act/' + a.id, o = A.own(k); A.setOwn(k, A.base(a.id) || S.get('s/' + k) ? { ...o, del: 1 } : null); toast('انحذف', 'تراجع', () => A.setOwn(k, o ? { ...o, del: 0 } : null)); if (location.hash.startsWith('#/add')) history.back(); };

// يشيل تعديل الشخص ويرجع العمل مثل ما كان: عند صاحب البرنامج النص الجاهز، وعند غيره الي وصله منه
H.undoEd = async e => { const id = e.dataset.id, k = 'act/' + id, o = A.own(k); if (!await confirmBox('ترجّعه مثل الأصل؟', `تعديلاتك على «${A.act(id).t}» تنشال، والأرقام الي سجلتها تبقى محفوظة.`, 'رجّعه')) return; A.setOwn(k, null); F = null; toast('رجع مثل الأصل', 'تراجع', () => A.setOwn(k, o)); history.back(); };

// ---------- إضافة وتعديل
let F = null, fk = '';
const TEXTS = ['t', 's', 'x', 'r', 'bp', 'n', 'd', 'how'];
// الي ينحفظ: بس الخانات الي تغيرت عن النص الجاهز، فأي تصحيح بالنصوص بعدين يوصل بروحه
const canon = a => ({ t: a.t, s: (a.s || '').trim() || null, x: (a.x || '').trim(), r: (a.r || '').trim(), how: a.how || null, n: a.n || 1, free: a.free ? 1 : null, w: a.w, b: a.b || null, wd: a.wd?.length && (a.w === 'k' || a.wd.length < 7) ? a.wd : null, sl: a.sl?.length ? a.sl : null, m: 'md'.includes(a.w) ? a.m : null, d: a.w === 'd' ? a.d : null, pt: a.w === 'd' || a.w === 'k' ? a.pt || 'd' : null, per: a.w === 'm' ? a.per || 'month' : null, p: a.w === 'p' && a.p?.length ? a.p : null, mo: a.w === 'p' && a.mo?.length ? a.mo : null, parts: a.parts || null });
const readF = () => { for (const k of TEXTS) { const e = $('#f-' + k); if (e) F[k] = e.value; } const b = $('#f-b'); if (b) F.b = b.value; const m = $('#f-m'); if (m) F.m = +m.value; const mo = $('#f-mo'); if (mo) F.mo = [+mo.value]; };
export function addPage(o) {
  const key = JSON.stringify(o);
  if (!F || fk !== key) { fk = key; const a = o.id && A.act(o.id), h = A.today().cur; F = a ? { ...a, sl: a.sl || [], wd: a.wd || [0, 1, 2, 3, 4, 5, 6], b: a.b?.[0] || '', bp: a.b?.[1] || '', n: a.n || 1, de: a.d?.[0] < 0, d: a.d ? a.d.map(Math.abs).join('، ') : h.d, p: a.p || [], pt: a.pt || 'd', m: a.m ?? h.m } : { w: o.w || 'g', t: '', x: '', r: '', how: '', n: 1, sl: [], wd: o.w === 'k' ? [+(o.d ?? 5)] : [0, 1, 2, 3, 4, 5, 6], m: +(o.m || h.m), d: o.w === 'k' ? h.d : o.d || h.d, pt: o.pt || 'd', p: o.p ? [o.p] : [], per: 'month', b: '', bp: '' }; }
  if (F.w === 'm' && !F.m) F.m = A.today().cur.m;
  const on = v => v ? 'on' : '', ch = (f, v, l, act) => `<button type="button" class="${on(act)}" data-do="fch" data-f="${f}" data-val="${v}" aria-pressed="${!!act}">${l}</button>`, books = [...new Map([...Object.entries(BOOKS).map(([k, b]) => [k, b.t]), ...A.books().map(([, k, b]) => [k, b.t])])];
  const noText = o.id && !F.x && F.how;
  return { nav: -1, html: top(o.id ? 'تعديل' : 'ذكر جديد', tb('check', 'data-do="fsave"', 'احفظ')) + `<div class="ct"><div class="cd pad fl">
    ${o.id && F.how ? `<label for="f-how">الشرح</label><textarea class="in q" id="f-how" rows="4">${esc(F.how)}</textarea>` : ''}${noText ? '' : `<label for="f-x">الذكر</label><textarea class="in q${UTH.test(F.x || '') ? ' hf' : ''}" id="f-x" rows="${(F.x || '').length > 200 ? 8 : 3}" placeholder="اكتب الذكر أو الصقه هني">${esc(F.x || '')}</textarea>${/^~/m.test(F.x || '') ? '<p style="margin-top:6px">السطر الي يبدي بعلامة ~ يطلع شرح صغير مو ذكر.</p>' : ''}`}
    <label for="f-t">الاسم الي يطلع بالقائمة</label><input class="in" id="f-t" value="${esc(F.t)}" placeholder="إذا خليته فاضي نحط أول الذكر">
    <label for="f-s">الكلام الصغير تحت الاسم، إذا تبي</label><input class="in" id="f-s" value="${esc(F.s || '')}" placeholder="إذا خليته فاضي يطلع الكتاب والصفحة">${F.n > 1 && !F.free ? '<p style="margin-top:6px">هالعمل ينعد، فيطلع مكانه العدد.</p>' : ''}
    ${F.w === 'r' ? '' : `<span class="lb">جم مرة</span><div class="ch g2" style="margin-bottom:8px">${ch('free', '', 'عدد محدد', !F.free)}${ch('free', '1', 'بدون عدد محدد', F.free)}</div>${F.free ? '' : `<div class="num"><button type="button" data-do="fnum" data-n="1" aria-label="زيد">${ico('plus', 20, 2.2)}</button><input id="f-n" inputmode="numeric" value="${ar(F.n)}" aria-label="جم مرة"><button type="button" data-do="fnum" data-n="-1" aria-label="نقّص">${ico('minus', 20, 2.2)}</button></div>`}
    <span class="lb">وين يطلع</span><div class="ch g3">${[['g', 'كل يوم'], ['k', 'يوم بالأسبوع'], ['d', 'يوم بالشهر'], ['m', 'شهر'], ['b', 'قبل الصلاة'], ['p', 'بعد الصلاة']].map(([k, l]) => ch('w', k, l, F.w === k)).join('')}</div>`}
    ${F.w === 'm' || F.w === 'd' ? `<div class="two"><div><label for="f-m">الشهر</label><select class="in" id="f-m">${F.w === 'd' ? `<option value="0" ${F.m === 0 ? 'selected' : ''}>كل شهر</option>` : ''}${MONTHS.slice(1).map((x, i) => `<option value="${i + 1}" ${F.m === i + 1 ? 'selected' : ''}>${x}</option>`).join('')}</select></div>${F.w === 'd' ? `<div><label for="f-d">أي يوم</label><input class="in" id="f-d" value="${ar(F.d)}" autocomplete="off"></div>` : ''}</div>` : ''}${F.w === 'd' ? `<div class="ch g2" style="margin-top:8px">${ch('de', '', 'من أول الشهر', !F.de)}${ch('de', '1', 'من آخر الشهر', F.de)}</div><p style="margin-top:6px">${F.de ? '١ يعني آخر يوم بالشهر، و٢ الي قبله. ' : ''}أكثر من يوم: اكتبهم وبينهم فاصلة، مثل ${F.de ? '١، ٢، ٣' : '١٣، ١٤، ١٥'}.${F.wk === undefined ? '' : ` ويطلع بس إذا صار يوم ${T.WD[F.wk]}.`}</p>` : ''}
    ${F.w === 'k' ? `<span class="lb">أي يوم</span><div class="ch g7">${WD7.map((x, i) => ch('wd', i, x, F.wd.includes(i))).join('')}</div>` : ''}
    ${F.w === 'd' || F.w === 'k' ? `<span class="lb">متى</span><div class="ch g2">${ch('pt', 'n', 'ليلته', F.pt === 'n')}${ch('pt', 'd', 'يومه', F.pt !== 'n')}</div>` : ''}
    ${F.w === 'm' ? `<span class="lb">العدد هذا</span><div class="ch g2">${ch('per', 'month', 'بالشهر كله', F.per !== 'day')}${ch('per', 'day', 'كل يوم', F.per === 'day')}</div>` : ''}
    ${F.w === 'p' ? `<span class="lb">بعد أي صلاة</span><div class="ch g3">${ch('p', '*', 'كلهم', !F.p.length)}${A.PR.map(x => ch('p', x[0], x[1], F.p.includes(x[0]))).join('')}</div><span class="lb">بأي شهر</span><div class="ch g2">${ch('mo', '', 'كل السنة', !F.mo?.length)}${ch('mo', '1', 'شهر معين بس', F.mo?.length)}</div>${F.mo?.length ? `<select class="in" id="f-mo" aria-label="الشهر" style="margin-top:8px">${MONTHS.slice(1).map((x, i) => `<option value="${i + 1}" ${F.mo[0] === i + 1 ? 'selected' : ''}>${x}</option>`).join('')}</select>` : ''}` : ''}
    ${F.w === 'g' || F.w === 'm' && F.per === 'day' ? `<span class="lb">الوقت</span><div class="ch g3">${ch('sl', 'm', 'الصبح', F.sl.includes('m'))}${ch('sl', 'n', 'الليل', F.sl.includes('n'))}${ch('sl', '*', 'أي وقت', !F.sl.length)}</div>` : ''}
    ${F.w === 'g' || F.w === 'p' || F.w === 'm' && F.wd.length < 7 ? `<span class="lb">الأيام</span><div class="ch g7">${WD7.map((x, i) => ch('wd', i, x, F.wd.includes(i))).join('')}</div>${F.w === 'p' && F.wd.length < 7 && (!F.p.length || F.p.some(x => x === 'maghrib' || x === 'isha')) ? '<p style="margin-top:6px">المغرب والعشاء من ليلة اليوم: ليلة الجمعة يعني مغرب الخميس.</p>' : ''}` : ''}
    <label for="f-r">الرواية، إذا تبي</label><textarea class="in" id="f-r" rows="${(F.r || '').length > 90 ? 7 : 2}" placeholder="الصقها هني">${esc(F.r || '')}</textarea>
    <div class="two"><div><label for="f-b">الكتاب، إذا تبي</label><select class="in" id="f-b"><option value="">بدون</option>${books.map(([k, t]) => `<option value="${k}" ${F.b === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div><div><label for="f-bp">الصفحة</label><input class="in" id="f-bp" inputmode="numeric" value="${ar(F.bp || '')}"></div></div>
  </div><button class="go" data-do="fsave">${o.id ? 'احفظ' : 'أضف الذكر'}</button>${o.id && A.edited(o.id) ? `<button class="lk" data-do="undoEd" data-id="${o.id}">رجّعه مثل الأصل</button>` : ''}${o.id ? `<button class="lk" style="color:var(--bad)" data-do="rm" data-id="${o.id}">احذفه</button>` : ''}</div>` };
}
H.fch = e => { readF(); const { f, val } = e.dataset, tog = (a, v) => a.includes(v) ? a.filter(x => x !== v) : [...a, v]; if (f === 'wd') F.wd = tog(F.wd, +val).sort(); else if (f === 'sl' || f === 'p') { F[f] = val === '*' ? [] : tog(F[f], val); if (f === 'p' && F.p.length === 5) F.p = []; } else if (f === 'mo') F.mo = val ? F.mo?.length ? F.mo : [A.today().cur.m] : null; else F[f] = val; if (f === 'w') { if (val === 'k' && F.wd.length === 7) F.wd = [T.wday(A.today().curDay)]; else if (val !== 'k' && val !== 'm' && F.wd.length < 7 && !F.id) F.wd = [0, 1, 2, 3, 4, 5, 6]; } redraw(); };
const numOf = s => +String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '') || 0;
const daysOf = (s, end, len = 30) => [...new Set((String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/\d+/g) || []).map(Number))].map(d => end ? -d : d).filter(d => Math.abs(d) >= 1 && Math.abs(d) <= len);
H.fnum = e => { const i = $('#f-n'); i.value = ar(Math.max(1, numOf(i.value) + +e.dataset.n)); };
H.fsave = () => {
  readF(); const x = (F.x || '').trim(), t = F.t.trim() || x.split(/\s+/).slice(0, 5).join(' '); if (!t) { toast('اكتب الذكر أول'); $('#f-x')?.focus(); return; }
  const id = F.id || 'u' + Date.now().toString(36), old = F.id && A.act(F.id), bs = F.id && A.base(F.id); let d = null;
  if (F.w === 'd') { d = daysOf(F.d, F.de); if (!d.length) { toast('اكتب اليوم من ١ إلى ٣٠'); return; } if (!F.de) d.sort((a, b) => a - b); }
  if (F.w === 'k' && !F.wd.length) { toast('اختار أي يوم'); return; }
  const v = canon({ ...old, t, s: F.s, x, r: F.r, how: F.how, n: numOf(F.n) || 1, free: F.free, w: F.w, b: F.b ? [F.b, numOf(F.bp) || 1] : null, wd: 'gmkp'.includes(F.w) ? F.wd : null, sl: F.w === 'g' || F.w === 'm' && (F.per === 'day' || old?.sl) ? ['m', 'n'].filter(k => F.sl.includes(k)) : null, m: F.m, d, pt: F.pt, per: F.per, p: F.p, mo: F.mo, parts: x === (old?.x || '') && !F.free ? old?.parts : null });
  // خانات ما تنعدل من هني تبقى مع العمل الي ضافه صاحب البرنامج
  if (bs) { const o = canon(bs), df = Object.fromEntries(Object.entries(v).filter(([k, y]) => JSON.stringify(y) !== JSON.stringify(o[k]))); A.setOwn('act/' + id, Object.keys(df).length ? { ...df, e: 1 } : null); if (owner()) S.set('s/rev/' + id, A.RV); } else A.setOwn('act/' + id, { ...A.own('act/' + id), ...v, del: 0, e: 1 });
  F = null; toast(old ? 'انحفظ التعديل' : 'انضاف'); history.back();
};

// ---------- السجل
export function logPage(o) {
  const n = A.today(), set = A.activeDays(), [y, m] = (o.m || `${n.h.y}-${n.h.m}`).split('-').map(Number), s0 = T.hkey(y, m, 1), len = T.monthLen(y, m), to = plus(s0, len - 1); let c = '<div></div>'.repeat(T.wday(s0)), days = 0, pages = 0; const score = d => { let k = 0; for (const p of A.PR) if (A.taqDone(d, p[0])) k++; const g = A.general(d); return (k + g.filter(a => (a.sl || ['']).every(s => A.state(a, d, { sl: s }).ok)).length) / (5 + g.length); };
  for (let i = 0; i < len; i++) { const d = plus(s0, i), f = d > n.day, a = set.has(d), pg = f ? 0 : A.pagesOn(d); if (a && !f) days++; pages += pg; c += `<button class="dy ${d === n.day ? 'td' : ''} ${f ? 'ft' : ''}" ${f ? 'disabled' : `data-go="/day/${d}"`} style="${a ? `background:rgba(var(--pr),${(.1 + score(d) * .3).toFixed(2)})` : ''};height:54px"><small>${ar(+d.slice(8))}</small><b>${ar(i + 1)}</b></button>`; }
  const tq = A.PR.reduce((s, p) => { for (let i = 0; i < len; i++) { const d = plus(s0, i); if (d <= n.day && A.taqDone(d, p[0])) s++; } return s; }, 0), tot = [...new Set([...S.acts()].map(k => k.split(/[.@]/)[0]))].map(id => { const a = A.act(id); return a && a.w !== 'p' && [a, keysOf(a).reduce((s, k) => s + S.total(k[0], s0, to), 0)]; }).filter(x => x && x[1] && (x[0].n || 1) > 1).sort((a, b) => b[1] - a[1]);
  const k = 'lg', op = seen[k], show = op ? tot : tot.slice(0, 5);
  return { nav: 0, html: top('السجل') + `<div class="ct two2"><div><div class="st4"><div class="cd"><b>${ar(A.streak(n.day, set))}</b><span>أيام متواصلة</span></div><div class="cd"><b>${ar(days)}</b><span>يوم سويت فيه أعمال، ${MONTHS[m]}</span></div><div class="cd"><b>${ar(tq)}</b><span>تعقيب صلاة كامل</span></div><div class="cd"><b>${N(pages)}</b><span>صفحة قريتها</span></div></div><div class="cd gr">${monthNav(y, m, x => `/log?m=${x}`)}${WDH}<div class="g7">${c}</div><p style="font-size:12.500px;color:var(--mu);text-align:center;margin-top:10px">اضغط أي يوم وتعدله. اللون أغمق إذا سويت أكثر.</p></div></div><div>${head('مجموع ' + MONTHS[m])}<div class="cd ls">${show.map(([a, v]) => `<button class="mrow" data-go="/hist/${a.id}?m=${y}-${m}"><b style="font:600 15px Plex">${esc(a.t)}</b><span style="font-weight:700;color:var(--ink);font-size:16px">${N(v)}</span></button>`).join('') || '<div class="emp">ما في شي مكتوب بهالشهر للحين.</div>'}${tot.length > 5 ? `<button class="more" data-do="more" data-k="lg">${op ? 'عرض أقل' : `عرض المزيد (${ar(tot.length - 5)})`}</button>` : ''}</div></div></div>` };
}
