// حاسبة القضاء. كل واحد قضاه بحسابه بس، وما يوصل لغيره.
// q/z/<صلاة> {n الي عليه، b الي قضاه قبل البرنامج}   q/r/<سنة> رمضان   q/k10 كفارة قضاء رمضان   q/plan جم باليوم
// والي ينقضى ينكتب بيومه مثل باقي العدادات: c/<اليوم>/qz-<صلاة>، qr-<سنة>، qf-<سنة> فدية، qk-<سنة> كفارة
import * as S from './store.js'; import * as T from './time.js'; import * as A from './acts.js'; import { MONTHS } from '../data/events.js';
import { H, BOX, top, go } from './pages.js'; import { $, $$, ico, frame, arch, head, ring, star, toast, sheet, confirmBox, askNumber, digits } from './ui.js';
const { ar, N, add: plus } = T; let render = () => {}; const buzz = n => { try { navigator.vibrate?.(n); } catch {} }, sum = (L, f) => L.reduce((s, x) => s + f(x), 0);
const FULL = A.PR.map(p => p[0]), QASR = ['dhuhrq', 'asrq', 'ishaq'], ALL = [...FULL, ...QASR], NM = { ...A.PN, dhuhrq: 'الظهر قصر', asrq: 'العصر قصر', ishaq: 'العشاء قصر', ayat: 'صلاة الآيات' };
const cnt = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : `${N(n)} ${n > 2 && n < 11 ? few : many}`, cz = n => cnt(n, 'صلاة وحدة', 'صلاتين', 'صلوات', 'صلاة'), cd = n => cnt(n, 'يوم واحد', 'يومين', 'أيام', 'يوم'), cm = n => cnt(n, 'مسكين واحد', 'مسكينين', 'مساكين', 'مسكين');
export const kg = n => n === 1 ? '٧٥٠ غرام طعام' : `${N(Math.floor(n * .75))}${n % 4 ? '٫' + ar(String(n * .75 % 1).slice(2)) : ''} كيلو طعام`;   // المد: ثلاثة أرباع الكيلو
const num = v => +digits(v) || 0, gx = n => n === 5 ? 'g5' : n === 4 || n > 6 ? 'g4' : 'g3';   // جم زر بالسطر

// ---------- الأحكام: منهاج الصالحين للسيد السيستاني، من موقعه
const LAW = { z: ['منهاج الصالحين ج١، صلاة القضاء', '23720/4667'], y: ['منهاج الصالحين ج١، قضاء شهر رمضان', '23720/4707'], k: ['منهاج الصالحين ج١، كفارة الصوم', '23720/4702'], a: ['منهاج الصالحين ج١، صلاة الآيات', '23720/4664'], t: ['منهاج الصالحين ج٣، أحكام الكفارات', '16/906'] };
const law = (...L) => `<div class="cd qlw">${L.map(([t, k, m]) => `<p>${t} <a href="https://www.sistani.org/arabic/book/${LAW[k][1]}/" target="_blank" rel="noopener">${LAW[k][0]}، مسألة ${m}</a></p>`).join('')}</div>`;

// ---------- الحساب
const made = (id, from = '0', to = '9') => S.total(id, from, to);
export const z = b => { const r = S.get('q/z/' + b) || { n: 0, b: 0 }, m = made('qz-' + b), left = Math.max(0, r.n - r.b - m); return { n: r.n, m, left, done: r.n - left }; };
const setZ = (b, n, done) => S.set('q/z/' + b, n || done ? { n, b: done - made('qz-' + b) } : null);
// رمضان: d جم يوم، w السبب (m مرض، s سفر، o عذر ثاني، x بدون عذر)، c المرض ظل لين رمضان الي بعده، b1 قضاها قبله، b2 قضاها بعده، k أيام أفطر فيها متعمد
export function calcYr(y, r, from = {}) {
  const nx = T.hkey(y + 1, 9, 1), late = A.today().curDay >= nx, m1 = from.m1 ?? made('qr-' + y, '0', plus(nx, -1)), m2 = from.m2 ?? made('qr-' + y, nx, '9'), drop = late && r.w === 'm' && r.c === 1;
  const left = drop ? 0 : Math.max(0, r.d - (r.b1 || 0) - (r.b2 || 0) - m1 - m2), fd = late ? Math.max(0, r.d - (r.b1 || 0) - m1) : 0, kt = r.w === 'x' ? Math.min(r.k || 0, r.d) * 60 : 0;
  return { ...r, y, late, drop, left, due: drop ? 0 : r.d, fd, fl: Math.max(0, fd - made('qf-' + y)), kt, kl: Math.max(0, kt - made('qk-' + y)), ask: late && r.w === 'm' && r.c == null, m1, m2 };
}
const years = () => S.list('q/r/').map(([y, r]) => calcYr(+y, r)).sort((a, b) => b.y - a.y);
const k10 = () => { const n = S.get('q/k10', 0), t = n * 10; return { n, t, left: Math.max(0, t - made('qk-10')) }; };
const plan = () => S.get('q/plan', {});
// الي باقي على الخطة: صفر يعني اليوم، وبعدها جم يوم من الحين
const endOf = (left, p, d) => { const r = Math.max(0, p - d); return left <= r ? 0 : Math.ceil((left - r) / p); };
const dayAt = k => plus(A.today().day, k), hAt = k => k ? T.htext(T.hijri(dayAt(k))) : 'اليوم';
export function todayPlan() { const day = A.today().day, P = plan(), L = ALL.filter(b => P[b] > 0).map(b => { const x = z(b), c = S.count(day, 'qz-' + b), t = Math.min(P[b], x.left + c); return { b, t, d: Math.min(c, t), c, left: x.left, end: x.left ? endOf(x.left, P[b], c) : 0 }; }).filter(x => x.t > 0); return { L, t: sum(L, x => x.t), d: sum(L, x => x.d) }; }

// ---------- الصفحة الرئيسية حق القضاء
export function page() {
  const n = A.today(), P = plan(), X = Object.fromEntries(ALL.map(b => [b, z(b)])), any = ALL.some(b => X[b].n), left = sum(ALL, b => X[b].left), D = todayPlan(), un = ALL.filter(b => X[b].left && !(P[b] > 0)), Y = years(), a = z('ayat'), k = k10(), black = n.cur.m <= 2;
  const one = !any ? `<div class="cd pad qz0">${frame}<h3>جم عليك صلاة؟</h3><p>احسبهم هني، وبعدها تحدد أي صلاة تقضي وجم وحدة باليوم.</p><button class="go" data-go="/qada/calc">احسب الصلوات</button></div>`
    : `<div class="cd pad qtd"><div class="tt"><b>قضاء اليوم</b><span>${D.t ? `${ar(D.d)} من ${ar(D.t)}` : left ? 'بدون خطة' : 'خلصت كلهم'}</span></div>${D.t ? `<div class="br"><i style="width:${D.d / D.t * 100}%"></i></div>` : ''}<p>${left ? `باقي ${cz(left)}.${D.L.some(x => x.left) ? ` على خطتك تخلص ${un.length ? D.L.filter(x => x.left).map(x => NM[x.b]).join(' و') + ' ' : ''}${hAt(Math.max(...D.L.map(x => x.end)))}.` : ''}` : 'ما باقي عليك صلوات، تقبل الله.'}</p>${left ? `<button class="go soft" data-go="/qada/plan">${D.t ? 'غيّر الخطة' : 'حدد خطتك'}</button>` : ''}</div>`;
  const dome = ([b, t, im]) => { const x = X[b], c = S.count(n.day, 'qz-' + b), g = Math.min(P[b] || 0, x.left + c); return arch(im, `${t}<em>${x.n && !x.left ? 'خلصت' : N(x.left)}</em>${D.t ? `<u>${g ? `${ar(c)} من ${ar(g)}` : ''}</u>` : ''}`, { done: g > 0 && c >= g || x.n > 0 && !x.left, black, attr: `data-do="qAdd" data-b="${b}"`, label: `قضيت ${t} وحدة. باقي ${ar(x.left)}` }); };
  const pr = any ? `<div class="cd tq qpz"><div class="tt"><b>الصلوات</b><span>اضغط القبة إذا قضيت وحدة</span></div><div class="pr">${A.PR.map(dome).join('')}</div><div class="qb2"><button class="go soft" data-do="qDay">قضيت يوم كامل</button><button class="go soft" data-do="qMany">اكتب جم قضيت</button></div></div>` : '';
  const qs = sum(QASR, b => X[b].left), op = S.get('l/qsf'), sf = QASR.some(b => X[b].n) ? `<div class="cd ls qsf"><button class="rw" data-do="qSf" aria-expanded="${!!op}"><span class="qn">${N(qs)}</span><div class="tx"><b>صلوات السفر، قصر</b><small>${QASR.map(b => `${NM[b].split(' ')[0]} ${N(X[b].left)}`).join('، ')}</small></div>${ico(op ? 'up' : 'dn', 18, 2)}</button>${op ? QASR.filter(b => X[b].n).map(b => `<div class="rw">${ring(X[b].done / X[b].n)}<div class="tx"><b>${NM[b]}</b><small>باقي ${N(X[b].left)} من ${N(X[b].n)}</small></div>${X[b].left ? `<button class="pl" data-do="qAdd" data-b="${b}" aria-label="قضيت ${NM[b]}">+١</button>` : ''}</div>`).join('') : ''}</div>` : '';
  const sq = (t, all, lf, s, url) => `<button class="cd" data-go="${url}">${all ? ring((all - lf) / all, 70) : `<span class="qpl">${ico('plus', 26)}</span>`}<b>${t}</b><small>${all ? lf ? s : 'خلصت' : 'ما كتبت شي'}</small></button>`;
  const fl = sum(Y, x => x.left), fd = sum(Y, x => x.fl), kt = sum(Y, x => x.kt) + k.t, kl = sum(Y, x => x.kl) + k.left;
  const sqs = `<div class="qbx">${sq('الصيام', sum(Y, x => x.due), fl, `باقي ${cd(fl)}`, '/qada/fast')}${sq('صلاة الآيات', a.n, a.left, `باقي ${ar(a.left)}`, '/qada/ayat')}${sq('الفدية', sum(Y, x => x.fd), fd, `${cd(fd)}، ${kg(fd)}`, '/qada/fidya')}${sq('الكفارات', kt, kl, `باقي ${cm(kl)}`, '/qada/kaff')}</div>`;
  return { nav: 4, html: top('القضاء', `<button data-do="qNew" aria-label="ضيف قضاء">${ico('plus', 24, 2)}</button>`) + `<div class="ct two2"><div>${one}${pr}${sf}</div><div>${sqs}${any ? `<div class="qb2"><button class="ob" data-go="/hist/qz">${ico('cal', 20)}التقويم</button><button class="ob" data-go="/qada/calc?t=n">${ico('pen', 20)}عدّل الأعداد</button></div>` : ''}${law(['القضاء مو لازم على الفور، بس لا تتهاون فيه.', 'z', '٧٢٩'], ['وتقدر تقضيه بأي وقت، بالليل والنهار، والي فاتك بالسفر تقضيه قصر حتى لو إنك بديرتك.', 'z', '٧٢١'])}</div></div>` };
}
const add = (id, v, msg) => { const day = A.today().day; S.addCount(day, id, v); buzz(12); toast(msg(), 'تراجع', () => S.addCount(day, id, -v)); };
H.qAdd = e => { const b = e.dataset.b, x = z(b); if (!x.left) return x.n ? toast(`خلصت قضاء ${NM[b]}`) : toast(`ما كتبت إن عليك ${NM[b]}`, 'اكتب', () => go('/qada/calc?t=n')); add('qz-' + b, 1, () => `قضيت ${NM[b]}. باقي ${N(z(b).left)}`); };
H.qDay = () => { const L = FULL.filter(b => z(b).left), day = A.today().day; if (!L.length) return toast('خلصت الصلوات التمام'); for (const b of L) S.addCount(day, 'qz-' + b, 1); buzz([18, 50, 30]); toast(L.length === 5 ? 'قضيت يوم كامل' : 'قضيت ' + L.map(b => NM[b]).join(' و'), 'تراجع', () => { for (const b of L) S.addCount(day, 'qz-' + b, -1); }); };
H.qSf = () => { S.set('l/qsf', S.get('l/qsf') ? null : 1); render(); };
H.qMany = async () => {
  const L = ALL.filter(b => z(b).left); if (!L.length) return toast('ما باقي عليك صلوات'); let b = todayPlan().L.find(x => x.left)?.b || L[0];
  const v = await sheet(`<h3>جم صلاة قضيت؟</h3><div class="ch ${gx(L.length)}">${L.map(x => `<button data-p="${x}" class="${x === b ? 'on' : ''}" aria-pressed="${x === b}">${NM[x]}</button>`).join('')}</div><input class="big" inputmode="numeric" autocomplete="off" placeholder="اكتب الرقم" aria-label="جم صلاة"><div class="shr"><button class="go" data-ok>احفظ</button><button class="go soft" data-v="">إلغاء</button></div>`, (d, close) => { const i = $('input', d), ok = () => close(num(i.value)); d.addEventListener('click', e => { const q = e.target.closest('[data-p]'); if (!q) return; b = q.dataset.p; for (const x of $$('[data-p]', d)) { x.classList.toggle('on', x === q); x.setAttribute('aria-pressed', x === q); } i.focus(); }); $('[data-ok]', d).onclick = ok; i.onkeydown = e => { if (e.key === 'Enter') ok(); }; i.focus(); });
  if (!v) return; const m = Math.min(v, z(b).left); add('qz-' + b, m, () => `قضيت ${NM[b]} ${ar(m)}. باقي ${N(z(b).left)}`);
};
H.qNew = async () => { const v = await sheet(`<h3>شنو تبي تضيف؟</h3><div class="qnw">${[['calc', 'صلوات', 'تحسبهم من تاريخ، أو جم سنة، أو تكتب العدد'], ['fast?y=new', 'صيام رمضان', 'ويحسب لك الفدية والكفارة'], ['ayat', 'صلاة الآيات', 'كسوف وخسوف'], ['kaff', 'كفارة', 'إذا أفطرت بقضاء رمضان بعد الظهر']].map(([k, t, s]) => `<button class="srw" data-v="${k}"><div class="tx"><b>${t}</b><small>${s}</small></div>${ico('left', 17, 2)}</button>`).join('')}</div>`); if (v) go('/qada/' + v); };

// ---------- تحسب جم عليك صلاة
const leave = (u = '/qada') => history.state?.i > 0 ? history.back() : go(u, 1);
addEventListener('hashchange', () => { if (!location.hash.startsWith('#/qada/calc')) C = null; if (!location.hash.startsWith('#/qada/fast?')) E = null; });
const blank = () => { const y = A.today().h.y; return { t: 'd', from: T.hkey(y - 1, 1, 1), to: T.add(T.hkey(y, 1, 1), -1), yy: 1, mm: 0, p: [], sf: 0, ok: 0, ed: {}, n: null }; };
let C = null;
const dateBtn = (f, v) => `<button type="button" class="in qdt" data-do="qDate" data-f="${f}"><b>${T.htext(T.hijri(v))}</b><small>${T.gtext(v).replace(/^\S+ /, '')}</small></button>`;
const inp = (f, v, l, c = '') => `<input class="in qi ${c}" inputmode="numeric" autocomplete="off" data-qi="${f}" value="${ar(v)}" aria-label="${l}">`;
const span = () => C.t === 'y' ? Math.round((C.yy * 12 + C.mm) * 29.530589) : Math.max(0, T.num(C.to) - T.num(C.from) + 1);
// النتيجة: التمام والقصر حق كل صلاة
export function calcZ({ days, ok = 0, sf = 0, p = [] }) { const net = Math.max(0, days - ok), q = Math.min(sf, net), o = {}; for (const b of FULL) { if (p.length && !p.includes(b)) continue; const s = b === 'fajr' || b === 'maghrib' ? 0 : q; o[b] = net - s; if (s) o[b + 'q'] = s; } return o; }
export function calc(o) {
  C ??= blank(); if (o.t && C.o !== o.t) { C.t = C.o = o.t; } const tab = C.t, seg = `<div class="sg">${[['d', 'من تاريخ'], ['y', 'جم سنة'], ['n', 'أعرف العدد']].map(([k, t]) => `<button class="${k === tab ? 'on' : ''}" data-do="qTab" data-t="${k}" aria-pressed="${k === tab}">${t}</button>`).join('')}</div>`; let body;
  if (tab === 'n') {
    C.n ??= Object.fromEntries([...ALL].map(b => { const x = z(b); return [b, { n: x.n, d: x.done }]; }));
    const tb = (L, t) => `${head(t)}<div class="cd qtb q4"><div class="hh"><span></span><span>علي</span><span>قضيت</span><span>باقي</span></div>${L.map(b => `<div><span>${NM[b].split(' ')[0]}</span>${inp('n.' + b, C.n[b].n, `${NM[b]}، جم عليك`)}${inp('v.' + b, C.n[b].d, `${NM[b]}، جم قضيت`)}<b>${N(Math.max(0, C.n[b].n - C.n[b].d))}</b></div>`).join('')}</div>`;
    body = `${tb(FULL, 'الصلوات تمام')}${tb(QASR, 'صلوات السفر، قصر')}<button class="go" data-do="qSaveN">احفظ</button>${law(['مو متأكد من العدد؟ يكفي تكتب أقل عدد أنت متأكد منه.', 'z', '٧٢٨'])}`;
  } else {
    const D = span(), R = calcZ({ days: D, ok: C.ok, sf: C.sf, p: C.p }), v = b => C.ed[b] ?? R[b] ?? 0, on = b => b in R || b in C.ed;
    const when = tab === 'd' ? `<div class="two"><div><span class="lb">من</span>${dateBtn('from', C.from)}</div><div><span class="lb">إلى</span>${dateBtn('to', C.to)}</div></div>` : `<div class="two"><div><label>جم سنة هجرية</label>${inp('yy', C.yy, 'جم سنة هجرية', 'c')}</div><div><label>وجم شهر</label>${inp('mm', C.mm, 'وجم شهر', 'c')}</div></div>`;
    body = `<div class="cd pad fl">${when}<p class="qds">${D ? `يعني ${cd(D)}` : 'التاريخ الثاني لازم يكون بعد الأول'}</p><span class="lb">أي صلاة فاتتك</span><div class="ch g3">${[['*', 'كلهم'], ...A.PR].map(([k, t]) => { const y = k === '*' ? !C.p.length : C.p.includes(k); return `<button class="${y ? 'on' : ''}" data-do="qPr" data-b="${k}" aria-pressed="${y}">${t}</button>`; }).join('')}</div>
      <div class="two"><div><label>كنت مسافر جم يوم؟</label>${inp('sf', C.sf, 'كنت مسافر جم يوم', 'c')}</div><div><label>صليت فيها جم يوم؟</label>${inp('ok', C.ok, 'صليت فيها جم يوم', 'c')}</div></div></div>
      ${head('الي يطلع عليك', 'تقدر تعدل أي رقم')}<div class="cd qtb q3"><div class="hh"><span></span><span>تمام</span><span>قصر</span></div>${FULL.filter(on).map(b => `<div><span>${NM[b]}</span>${inp('ed.' + b, v(b), NM[b] + ' تمام')}${QASR.includes(b + 'q') ? inp('ed.' + b + 'q', v(b + 'q'), NM[b] + ' قصر') : '<i></i>'}</div>`).join('')}</div>
      <button class="go" data-do="qAddZ">ضيفهم على الي علي</button>${law(['مو متأكد من العدد؟ يكفي تحط أقل عدد أنت متأكد منه.', 'z', '٧٢٨'], ['الي فاتك بالسفر ينقضى قصر، والي فاتك ببلدك ينقضى تمام حتى لو كنت مسافر.', 'z', '٧٢١'])}`;
  }
  return { nav: -1, html: top('جم علي صلاة؟') + `<div class="ct">${seg}${body}</div>` };
}
H.qTab = e => { C.t = e.dataset.t; C.n = null; render(); };
H.qPr = e => { const b = e.dataset.b; C.p = b === '*' ? [] : C.p.includes(b) ? C.p.filter(x => x !== b) : [...C.p, b]; if (C.p.length === 5) C.p = []; C.ed = {}; render(); };
H.qAddZ = () => { const R = { ...calcZ({ days: span(), ok: C.ok, sf: C.sf, p: C.p }), ...C.ed }, L = Object.entries(R).filter(x => x[1] > 0); if (!L.length) return toast('ما في شي ينضاف'); const old = L.map(([b]) => [b, S.get('q/z/' + b, null)]); for (const [b, v] of L) { const r = S.get('q/z/' + b) || { n: 0, b: 0 }; S.set('q/z/' + b, { ...r, n: r.n + v }); } C = null; leave(); toast(`انضافت ${cz(sum(L, x => x[1]))}`, 'تراجع', () => { for (const [b, r] of old) S.set('q/z/' + b, r); }); };
H.qSaveN = () => { const old = ALL.map(b => [b, S.get('q/z/' + b, null)]); for (const b of ALL) setZ(b, C.n[b].n, Math.min(C.n[b].d, C.n[b].n)); C = null; leave(); toast('انحفظ', 'تراجع', () => { for (const [b, r] of old) S.set('q/z/' + b, r); }); };
// اختيار التاريخ: هجري أو ميلادي
const pickDate = async (v, t) => { const h = T.hijri(v), y1 = A.today().h.y + 10, opt = (a, b, s) => Array.from({ length: b - a + 1 }, (_, i) => `<option value="${a + i}" ${a + i === s ? 'selected' : ''}>${ar(a + i)}</option>`).join(''); const r = await sheet(`<h3>${t}</h3><div class="ch g2" style="margin-bottom:12px"><button data-g="h" class="on">هجري</button><button data-g="g">ميلادي</button></div><div class="q3s" data-p="h"><select class="in" aria-label="اليوم">${opt(1, 30, h.d)}</select><select class="in" aria-label="الشهر">${MONTHS.slice(1).map((x, i) => `<option value="${i + 1}" ${i + 1 === h.m ? 'selected' : ''}>${x}</option>`).join('')}</select><select class="in" aria-label="السنة">${opt(1370, y1, h.y)}</select></div><div data-p="g" hidden><input type="date" class="in" value="${v}" aria-label="التاريخ الميلادي"></div><div class="shr"><button class="go" data-ok>احفظ</button><button class="go soft" data-v="">إلغاء</button></div>`, (d, close) => { let m = 'h'; for (const b of $$('[data-g]', d)) b.onclick = () => { m = b.dataset.g; for (const x of $$('[data-g]', d)) x.classList.toggle('on', x === b); for (const x of $$('[data-p]', d)) x.hidden = x.dataset.p !== m; }; $('[data-ok]', d).onclick = () => { if (m === 'g') return close($('input', d).value || undefined); const [dd, mm, yy] = $$('select', d).map(x => +x.value); close(T.hkey(yy, mm, Math.min(dd, T.monthLen(yy, mm)))); }; }); return typeof r === 'string' && /^\d{4}-/.test(r) ? r : undefined; };
H.qDate = async e => { const f = e.dataset.f, w = f === 'by', v = await pickDate(w ? BY() : C[f], w ? 'تبي تخلص قبل متى؟' : f === 'from' ? 'من متى؟' : 'لي متى؟'); if (!v) return; if (w) by = v; else { C[f] = v; C.ed = {}; } render(); };

// ---------- الخطة: أي صلاة، وجم وحدة باليوم
let by = null; const BY = () => by || T.hkey(A.today().h.y + (A.today().h.m >= 8 ? 1 : 0), 9, 1);
export function planPage() {
  const P = plan(), day = A.today().day, L = ALL.filter(b => z(b).left), tot = sum(L, b => P[b] || 0), G = quick(L), same = v => L.length && (v ? G : L).every(b => (P[b] || 0) === v), dl = Math.max(1, T.num(BY()) - T.num(day)), F = L.filter(b => P[b] > 0).length ? L.filter(b => P[b] > 0) : L, need = F.map(b => [b, Math.ceil(z(b).left / dl)]);
  const row = b => { const x = z(b), p = P[b] || 0; return `<div class="rw qpr"><div class="tx"><b>${NM[b]}</b><small>باقي ${N(x.left)}${p ? `، تخلص ${hAt(endOf(x.left, p, S.count(day, 'qz-' + b)))}` : '، بدون خطة'}</small></div><div class="qst"><button data-do="qPl" data-b="${b}" data-n="1" aria-label="زيد ${NM[b]}">${ico('plus', 19, 2.2)}</button><button class="v" data-do="qPv" data-b="${b}" aria-label="${NM[b]}، ${ar(p)} باليوم">${ar(p)}</button><button data-do="qPl" data-b="${b}" data-n="-1" ${p ? '' : 'disabled'} aria-label="نقّص ${NM[b]}">${ico('minus', 19, 2.2)}</button></div></div>`; };
  const top1 = L.length ? `<div class="cd pad fl qpc"><h3>جم تقضي باليوم؟</h3><p>أنت تحدد كل صلاة بروحها. الي ما تبي تقضيها الحين خلها ٠.</p><div class="ch g4">${[[1, 'يوم كامل'], [2, 'يومين'], [3, '٣ أيام'], [0, 'صفّرهم']].map(([v, t]) => `<button class="${same(v) ? 'on' : ''}" data-do="qPa" data-n="${v}" aria-pressed="${!!same(v)}">${t}</button>`).join('')}</div><div class="qpl0">${L.map(row).join('')}</div></div>${tot ? `<div class="nd"><b>${cz(tot)}</b><span>باليوم. آخر وحدة تخلص ${hAt(Math.max(...L.filter(b => P[b]).map(b => endOf(z(b).left, P[b], S.count(day, 'qz-' + b)))))}</span></div>` : ''}` : `<div class="cd ls"><div class="emp">ما عليك صلوات. <button data-go="/qada/calc">احسبهم</button></div></div>`;
  const end = L.length ? `<div class="cd pad fl qpc"><h3>أبي أخلص قبل تاريخ</h3>${dateBtn('by', BY())}<div class="ch ${gx(need.length)} qnd">${need.map(([b, v]) => `<span>${NM[b]}<b>${N(v)}</b></span>`).join('')}</div><p>هذا الي لازم تقضيه كل يوم، حق ${F.length === L.length ? 'كل الصلوات الي عليك' : 'الصلوات الي بخطتك'}.</p><button class="go soft" data-do="qPt">خلها خطتي</button></div>` : '';
  return { nav: -1, html: top('خطة القضاء') + `<div class="ct two2"><div>${top1}</div><div>${end}<div class="cd ls"><div class="srw">${ico('home', 23)}<div class="tx"><b>قضاء اليوم بالصفحة الرئيسية</b><small>مربع صغير: جم قضيت من الي بخطتك</small></div><button class="sw ${S.get('set/qhome') ? 'on' : ''}" role="switch" aria-checked="${!!S.get('set/qhome')}" aria-label="قضاء اليوم بالصفحة الرئيسية" data-do="qHome"></button></div></div>${law(['ابدي بأي صلاة تبي. بس ظهر وعصر نفس اليوم، الظهر أول، ومغرب وعشاء نفس اليوم، المغرب أول.', 'z', '٧٢٤'])}</div></div>` };
}
const quick = L => { const f = L.filter(b => FULL.includes(b)); return f.length ? f : L; };                 // «يوم كامل» حق الصلوات التمام
const setP = o => S.set('q/plan', Object.fromEntries(Object.entries({ ...plan(), ...o }).filter(x => x[1] > 0)));
H.qPl = e => { const b = e.dataset.b; setP({ [b]: Math.max(0, Math.min(99, (plan()[b] || 0) + +e.dataset.n)) }); };
H.qPv = async e => { const b = e.dataset.b, v = await askNumber(`جم ${NM[b]} باليوم؟`, 'إذا ما تبي تقضيها الحين اكتب ٠.', plan()[b] || ''); if (v !== undefined) setP({ [b]: Math.min(99, v) }); };
H.qPa = e => { const v = +e.dataset.n, L = ALL.filter(b => z(b).left); setP(Object.fromEntries((v ? quick(L) : L).map(b => [b, v]))); };
H.qPt = () => { const P = plan(), L = ALL.filter(b => z(b).left), F = L.filter(b => P[b] > 0), dl = Math.max(1, T.num(BY()) - T.num(A.today().day)); setP(Object.fromEntries((F.length ? F : L).map(b => [b, Math.min(99, Math.ceil(z(b).left / dl))]))); toast('صارت خطتك'); };
H.qHome = () => { S.set('set/qhome', S.get('set/qhome') ? null : 1); toast(S.get('set/qhome') ? 'يطلع لك بالصفحة الرئيسية' : 'شلته من الصفحة الرئيسية'); };

// ---------- الصيام
const WHY = [['m', 'مرض'], ['s', 'سفر'], ['o', 'عذر ثاني'], ['x', 'بدون عذر']], why = w => WHY.find(x => x[0] === w)?.[1] || '';
let E = null;
const note = x => x.drop ? `المرض ظل معاك لين رمضان ${ar(x.y + 1)}، فالقضاء يسقط وعليك الفدية بس` : [why(x.w), x.left ? `باقي ${ar(x.left)} من ${ar(x.d)}` : 'خلصت القضاء', x.fl ? 'عليه فدية' : '', x.kl ? 'عليه كفارة' : ''].filter(Boolean).join('، ');
export function fast(o) {
  if (o.y) return fastForm(o.y); E = null; const Y = years(), left = sum(Y, x => x.left);
  return { nav: -1, html: top('قضاء الصيام', `<button data-go="/qada/fast?y=new" aria-label="ضيف رمضان">${ico('plus', 24, 2)}</button>`) + `<div class="ct"><div class="cd pad qbg">${frame}<small>باقي عليك</small><div>${N(left)}</div><small>${left > 2 && left < 11 ? 'أيام' : 'يوم'} صيام</small></div>${Y.length ? `<div class="cd ls">${Y.map(x => `<div class="rw">${ring(x.due ? (x.due - x.left) / x.due : 1)}<button class="tx" data-go="/qada/fast?y=${x.y}"><b>رمضان ${ar(x.y)}</b><small>${x.ask ? 'افتحه وجاوب: ظل المرض معاك؟' : note(x)}</small></button>${x.left ? `<button class="pl" data-do="qFast" data-y="${x.y}" aria-label="قضيت يوم من رمضان ${ar(x.y)}">+١</button>` : ico('left', 17, 2)}</div>`).join('')}</div><button class="ob" data-go="/hist/qr">${ico('cal', 20)}تقويم الصيام</button>` : ''}<button class="go ${Y.length ? 'soft' : ''}" data-go="/qada/fast?y=new">ضيف رمضان</button>${law(['القضاء مو لازم على الفور، ولا بالترتيب بين سنة وسنة.', 'y', '١٠٤٧'], ['إذا شاك بالعدد، يكفي الأقل.', 'y', '١٠٤٦'], ['لا تفطر بقضاء رمضان بعد الظهر.', 'y', '١٠٥٦'])}</div>` };
}
H.qFast = e => { const y = +e.dataset.y; add('qr-' + y, 1, () => `قضيت يوم من رمضان ${ar(y)}. باقي ${ar(years().find(x => x.y === y).left)}`); };
function fastForm(y) {
  const isNew = y === 'new', hy = A.today().cur.y, last = A.today().cur.m >= 9 ? hy : hy - 1; if (!E || E.key !== y) { const r = !isNew && S.get('q/r/' + y); E = { key: y, y: isNew ? last : +y, d: 1, w: 's', b1: 0, b2: 0, k: 0, ...(r || {}) }; }
  const m = isNew ? { m1: 0, m2: 0 } : {}, x = calcYr(E.y, E, m), q = (f, t, L) => `<span class="lb">${t}</span><div class="ch g2">${L.map(([v, l]) => `<button class="${E[f] === v ? 'on' : ''}" data-do="qE" data-f="${f}" data-val="${v}" aria-pressed="${E[f] === v}">${l}</button>`).join('')}</div>`;
  const res = (on, t, s, v, u) => `<div class="rw"><span class="ck0">${star(32, on)}</span><div class="tx"><b>${t}</b><small>${s}</small></div><span class="qn">${v}<small>${u}</small></span></div>`;
  return { nav: -1, html: top(isNew ? 'صيام رمضان' : `رمضان ${ar(y)}`, `<button data-do="qSaveY" aria-label="احفظ">${ico('check', 24, 2)}</button>`) + `<div class="ct"><div class="cd pad fl"><div class="two"><div>${isNew ? `<label for="q-y">رمضان سنة</label><select class="in c" id="q-y" data-qi="e.y">${Array.from({ length: 70 }, (_, i) => last - i).map(v => `<option value="${v}" ${v === E.y ? 'selected' : ''}>${ar(v)}</option>`).join('')}</select>` : `<span class="lb" style="margin-top:0">رمضان سنة</span><div class="in qi c qyr">${ar(E.y)}</div>`}</div><div><label>جم يوم فاتك</label>${inp('e.d', E.d, 'جم يوم فاتك', 'c')}</div></div>
    <span class="lb">ليش</span><div class="ch g4">${WHY.map(([v, l]) => `<button class="${E.w === v ? 'on' : ''}" data-do="qE" data-f="w" data-val="${v}" aria-pressed="${E.w === v}">${l}</button>`).join('')}</div>
    ${x.late && E.w === 'm' ? q('c', `ظل المرض معاك لين رمضان ${ar(E.y + 1)}؟`, [[1, 'إي'], [0, 'لا']]) : ''}${E.w === 'x' ? `<label>جم يوم منهم أفطرت فيه متعمد وأنت تدري إنه يفطّر؟</label>${inp('e.k', E.k, 'جم يوم أفطرت فيه متعمد', 'c')}` : ''}
    ${x.drop ? '' : x.late ? `<div class="two qal"><div><label>قضيت منها قبل رمضان ${ar(E.y + 1)}</label>${inp('e.b1', E.b1 + x.m1, 'قضيت منها قبل رمضان الي بعده', 'c')}</div><div><label>وقضيت بعده</label>${inp('e.b2', E.b2 + x.m2, 'قضيت منها بعد رمضان الي بعده', 'c')}</div></div>` : `<label>قضيت منها</label>${inp('e.b1', E.b1 + x.m1, 'قضيت منها', 'c')}`}</div>
    ${head('الي يطلع عليك')}<div class="cd ls">${res(!x.left, x.drop ? 'القضاء' : `قضاء ${cd(x.d)}`, x.drop ? 'يسقط، لأن المرض ظل معاك' : 'مو لازم على الفور، ولا بالترتيب', N(x.left), 'باقي')}${res(!x.fl, 'فدية التأخير', x.fd ? `${kg(x.fd)}. طعام مو فلوس` : x.late ? 'ما عليك' : `ما عليك، إلا إذا دش رمضان ${ar(E.y + 1)} وما قضيتها`, N(x.fl), 'يوم')}${res(!x.kl, 'كفارة إفطار متعمد', x.kt ? `عن كل يوم ٦٠ مسكين، أو صيام شهرين ورا بعض` : 'ما عليك', N(x.kl), 'مسكين')}</div>
    ${law(...(x.drop ? [['إذا فاتك بسبب المرض وظل معاك لين رمضان الي بعده، القضاء يسقط وعليك مد طعام عن كل يوم، والقضاء ما يكفي عنه.', 'y', '١٠٥٠']] : x.late ? [[E.w === 'x' ? 'الي فاته بدون عذر وما قضاه لين رمضان الي بعده، عليه القضاء، وعليه الفدية على الأحوط وجوباً.' : 'الي أخر القضاء لين رمضان الي بعده وهو يقدر، عليه القضاء والفدية. وإذا العذر الي مو مرض ظل معاه، الفدية على الأحوط وجوباً.', 'y', E.w === 'x' ? '١٠٥١' : '١٠٥٠ و١٠٥١']] : [['القضاء مو لازم على الفور، ولا بالترتيب.', 'y', '١٠٤٧']]), ...(x.kt ? [['كفارة كل يوم: ٦٠ مسكين لكل واحد مد طعام، أو صيام شهرين متتابعين.', 'k', '١٠١٦']] : []), ...(x.fd ? [['الفدية طعام مو فلوس، وتقدر تعطيها كلها لفقير واحد.', 'y', '١٠٥٣ و١٠٥٥']] : []))}
    <button class="go" data-do="qSaveY">${isNew ? 'ضيفه على الي علي' : 'احفظ'}</button>${isNew ? '' : `<button class="lk" style="color:var(--bad)" data-do="qDelY">احذف رمضان ${ar(y)}</button>`}</div>` };
}
H.qE = e => { const { f, val } = e.dataset; E[f] = f === 'w' ? val : +val; if (f === 'w' && val === 'x' && !E.k) E.k = E.d; render(); };
H.qSaveY = async () => {
  const k = 'q/r/' + E.y, old = S.get(k, null), x = calcYr(E.y, E, E.key === 'new' ? { m1: 0, m2: 0 } : {}); if (!E.d) return toast('اكتب جم يوم فاتك'); if (x.ask) return toast(`جاوب: ظل المرض معاك لين رمضان ${ar(E.y + 1)}؟`);
  if (E.key === 'new' && old && !await confirmBox(`رمضان ${ar(E.y)} موجود`, `كاتب له ${cd(old.d)}. تبدله بالي كتبته الحين؟`, 'بدّله')) return;
  const { d, w, b1, b2, c, k: kk } = E; S.set(k, { d, w, b1, b2, k: w === 'x' ? Math.min(kk, d) : 0, ...(w === 'm' && c != null ? { c } : {}) }); E = null; leave('/qada/fast'); toast('انحفظ', 'تراجع', () => S.set(k, old));
};
H.qDelY = async () => { const k = 'q/r/' + E.y, o = S.get(k); if (!await confirmBox(`تحذف رمضان ${ar(E.y)}؟`, 'ينشال من الي عليك، هو وفديته وكفارته.', 'احذف', 1)) return; S.del(k); E = null; leave('/qada/fast'); toast('انحذف', 'تراجع', () => S.set(k, o)); };

// ---------- صلاة الآيات
export function ayat() {
  const x = z('ayat');
  return { nav: -1, html: top('صلاة الآيات') + `<div class="ct"><div class="cd pad qbg">${frame}<small>باقي عليك</small><div>${N(x.left)}</div><small>${x.n ? `قضيت ${N(x.done)} من ${N(x.n)}` : 'اكتب تحت جم عليك'}</small></div>${x.left ? '<button class="go" data-do="qAdd" data-b="ayat">قضيت وحدة</button>' : ''}<div class="cd pad fl"><div class="two"><div><label>علي</label>${inp('ay.n', x.n, 'جم صلاة آيات عليك', 'c')}</div><div><label>قضيت منها</label>${inp('ay.d', x.done, 'جم قضيت منها', 'c')}</div></div></div>${x.n ? `<button class="ob" data-go="/hist/qz-ayat">${ico('cal', 20)}التقويم</button>` : ''}${law(['كسوف الشمس وخسوف القمر: عليك القضاء إذا دريت وما صليت، أو إذا احترق القرص كله حتى لو ما دريت.', 'a', '٧٠٣'], ['غيرهم، مثل الزلزلة: إذا راح وقتها ما عليك قضاء.', 'a', '٧٠٤'])}</div>` };
}

// ---------- الفدية والكفارات
const payRow = (id, t, s, left, all, unit) => `<div class="rw">${ring(all ? (all - left) / all : 1)}<div class="tx"><b>${t}</b><small>${s}</small></div>${left ? `<button class="pl" data-do="qPay" data-k="${id}" data-l="${left}" data-u="${unit}">دفعت</button>` : `<span class="ck0">${star(30, 1)}</span>`}</div>`;
export function fidya() {
  const Y = years().filter(x => x.fd), left = sum(Y, x => x.fl);
  return { nav: -1, html: top('فدية التأخير') + `<div class="ct"><div class="cd pad qbg">${frame}<small>باقي عليك</small><div>${N(left)}</div><small>${left ? `${left > 2 && left < 11 ? 'أيام' : 'يوم'}، ${kg(left)}` : 'ما عليك فدية'}</small></div>${Y.length ? `<div class="cd ls">${Y.map(x => payRow('qf-' + x.y, `رمضان ${ar(x.y)}`, x.fl ? `${cd(x.fl)}، ${kg(x.fl)}` : 'دفعتها', x.fl, x.fd, 'd')).join('')}</div>` : `<div class="cd ls"><div class="emp">تنحسب بروحها من صفحة الصيام. <button data-go="/qada/fast">افتحها</button></div></div>`}${law(['عن كل يوم مد طعام، والمد يكفي تحسبه ٧٥٠ غرام.', 't', '٧٦٦'], ['لازم طعام، ما تكفي الفلوس.', 'y', '١٠٥٥'], ['وتقدر تعطيها كلها لفقير واحد.', 'y', '١٠٥٣'])}</div>` };
}
export function kaff() {
  const Y = years().filter(x => x.kt), k = k10(), left = sum(Y, x => x.kl) + k.left;
  return { nav: -1, html: top('الكفارات') + `<div class="ct"><div class="cd pad qbg">${frame}<small>باقي عليك</small><div>${N(left)}</div><small>${left ? `${left > 2 && left < 11 ? 'مساكين' : 'مسكين'}، ${kg(left)}` : 'ما عليك كفارة'}</small></div>${Y.length || k.n ? `<div class="cd ls">${Y.map(x => payRow('qk-' + x.y, `إفطار متعمد، رمضان ${ar(x.y)}`, x.kl ? `${cm(x.kl)}، ${kg(x.kl)}` : 'خلصتها', x.kl, x.kt, 'k')).join('')}${k.n ? payRow('qk-10', `إفطار بقضاء رمضان بعد الظهر${k.n > 1 ? `، ${cnt(k.n, '', 'مرتين', 'مرات', 'مرة')}` : ''}`, k.left ? `${cm(k.left)}، ${kg(k.left)}` : 'خلصتها', k.left, k.t, 'k') : ''}</div>` : ''}<div class="cd pad fl"><label>كنت صايم قضاء رمضان وأفطرت بعد الظهر جم مرة؟</label>${inp('k10', k.n, 'أفطرت بقضاء رمضان بعد الظهر جم مرة', 'c')}<p class="qds">كفارة الإفطار المتعمد برمضان نفسه تنحسب بروحها من صفحة الصيام. <button data-go="/qada/fast">افتحها</button></p></div>${law(['إفطار يوم من رمضان متعمد: ٦٠ مسكين لكل واحد مد طعام، أو صيام شهرين متتابعين. والي ما يقدر يعطي الي يقدر عليه.', 'k', '١٠١٦ و١٠١٨'], ['شهرين متتابعين: شهر ويوم ورا بعض، والباقي يجوز تفرقه، والأحوط وجوباً ما تفرقه إلا لعذر.', 't', '٧٦٤'], ['إفطار قضاء رمضان بعد الظهر: ١٠ مساكين، والي ما يقدر يصوم ٣ أيام.', 'k', '١٠١٦'], ['لازم العدد كامل، ما يكفي تعطي مسكين واحد مرتين.', 't', '٧٦٦'])}</div>` };
}
H.qPay = async e => { const { k, l, u } = e.dataset, v = await askNumber(u === 'd' ? 'جم يوم دفعت فديته؟' : 'جم مسكين أطعمت؟', u === 'd' ? `الباقي ${cd(+l)}. إذا دفعتها كلها اضغط احفظ.` : `الباقي ${cm(+l)}. إذا خلصتها، أو صمت شهرين بدالها، اضغط احفظ.`, +l); if (v) add(k, Math.min(v, +l), () => 'انكتبت، تقبل الله'); };

// ---------- الأرقام الي تنكتب
document.addEventListener('focusin', e => { if (e.target.matches?.('input[data-qi]')) e.target.select(); });
document.addEventListener('input', e => {
  const i = e.target.closest?.('[data-qi]'); if (!i) return; const [f, b] = i.dataset.qi.split('.'), v = num(i.value);
  if (f === 'e') { if (!E) return; if (b === 'y') { E.y = v; E.c = undefined; } else if (b === 'b1' || b === 'b2') { const x = calcYr(E.y, E, E.key === 'new' ? { m1: 0, m2: 0 } : {}); E[b] = Math.min(v, E.d) - (b === 'b1' ? x.m1 : x.m2); } else { E[b] = Math.min(v, b === 'd' ? 30 : E.d); if (b === 'd' && E.w === 'x') E.k = Math.min(E.k || v, v); } }
  else if (f === 'ay') { const x = z('ayat'); b === 'n' ? setZ('ayat', v, Math.min(x.done, v)) : setZ('ayat', x.n, Math.min(v, x.n)); }
  else if (f === 'k10') S.set('q/k10', v || null);
  else if (!C) return; else if (f === 'n') C.n[b].n = v; else if (f === 'v') C.n[b].d = v; else if (f === 'ed') C.ed[b] = v; else { C[f] = f === 'mm' ? Math.min(v, 11) : v; C.ed = {}; }
  render();
});

document.addEventListener('focusout', e => { if (e.target.matches?.('input[data-qi]')) render(); });   // إذا خلص كتابة، الرقم يرجع بحدوده

// ---------- مربع الصفحة الرئيسية، والتقويم
BOX.qada = () => { if (!S.get('set/qhome')) return ''; const D = todayPlan(), any = ALL.some(b => z(b).left); return `<button class="cd bfr" data-go="/qada">${ring(D.t ? D.d / D.t : 0)}<div class="tx"><b>قضاء اليوم</b><small>${D.t ? `${ar(D.d)} من ${ar(D.t)}، ${D.L.map(x => `${NM[x.b]} ${ar(x.d)} من ${ar(x.t)}`).slice(0, 2).join('، ')}` : any ? 'حدد خطتك: أي صلاة، وجم باليوم' : 'ما كتبت جم عليك للحين'}</small></div>${ico('left', 18, 2)}</button>`; };
A.EXTRA.set('qz', () => ({ id: 'qz', t: 'تقويم القضاء', did: 'قضيت', free: 1, keys: ALL.filter(b => z(b).n || made('qz-' + b)).map(b => ['qz-' + b, NM[b]]) })); A.EXTRA.set('qz-ayat', () => ({ id: 'qz-ayat', t: 'قضاء صلاة الآيات', did: 'قضيت', free: 1 })); A.EXTRA.set('qr', () => ({ id: 'qr', t: 'تقويم الصيام', did: 'قضيت', free: 1, keys: years().map(x => ['qr-' + x.y, 'رمضان ' + ar(x.y)]) }));
export function init(x) { render = x.render; for (const [re, f] of [[/^\/qada$/, page], [/^\/qada\/calc$/, calc], [/^\/qada\/plan$/, planPage], [/^\/qada\/fast$/, fast], [/^\/qada\/ayat$/, ayat], [/^\/qada\/fidya$/, fidya], [/^\/qada\/kaff$/, kaff]]) x.route(re, f); }
