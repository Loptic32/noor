// البحث: الأعمال ونصوصها ورواياتها، وفهارس الكتب، والأيام. كله بالجهاز نفسه وبدون نت
import * as S from './store.js'; import * as T from './time.js'; import * as A from './acts.js'; import { MONTHS, EVENTS } from '../data/events.js'; import { H, BOX, top, go } from './pages.js'; import { ico, esc, head } from './ui.js'; import { fold, ask, hit, score, paint, close, isUth } from './fold.js'; import { heads } from './fihris.js'; import * as W from './words.js'; import { BOOKS } from '../data/books.js';
const ar = T.ar, TABS = [['', 'الكل'], ['t', 'الأعمال'], ['x', 'الأدعية'], ['r', 'الروايات'], ['i', 'الفهارس'], ['p', 'الكتب', 'صفحات الكتب']], STEP = 30; let render = () => {};

// ---------- الي نبحث فيه: سطر سطر. k نوعه: t عمل، x نصه، r روايته، i عنوان بفهرس
let E = null, busy = null, stale = true, words = null; const nap = () => new Promise(r => setTimeout(r));
async function build() {
  const L = []; let t0 = performance.now(); const put = o => { o.f = fold(o.l)[0]; if (isUth(o.l)) o.g = fold(o.l, 1)[0]; L.push(o); }, rest = async () => { if (performance.now() - t0 > 14) { await nap(); t0 = performance.now(); } };
  for (const a of A.allActs()) {
    put({ k: 't', a: a.id, l: a.t, w: 60 }); for (const l of [a.s, a.how, a.note]) if (l) put({ k: 't', a: a.id, l, w: 0 }); if (a.parts) put({ k: 'x', a: a.id, l: a.parts.map(x => x[0]).join('، '), w: 0 });
    for (const l of (a.x || '').split('\n')) if (l.trim()) put({ k: 'x', a: a.id, l: l.replace(/^~/, '').replace(/﴿[٠-٩]+﴾/g, ''), w: l[0] === '~' ? -20 : 0 });
    let from = ''; for (const l of (a.r || '').split('\n')) if (l[0] === '~') from = l.slice(1).replace(/:$/, ''); else if (l.trim()) put({ k: 'r', a: a.id, l, from, w: 0 }); await rest();
  }
  for (const [, id, b] of A.books()) { put({ k: 'i', b: id, l: b.t, p: 0, w: 40 }); for (const x of await heads(id, b)) for (const [t, p, s] of x.I) if (t && p) put({ k: 'i', b: id, v: x.v, bt: b.t + (x.t ? '، ' + x.t : ''), l: t, p, w: s ? 0 : 6 }); for (const k of [`idx/${id}/`, `s/idx/${id}/`]) for (const [p, t] of S.list(k)) if (typeof t === 'string') put({ k: 'i', b: id, bt: b.t, l: t, p: +p, w: 5 }); for (const [p, m] of S.list(`bm/${id}/`)) if (m?.t) put({ k: 'i', b: id, bt: b.t + '، علامة', l: m.t, p: +p, w: 5 }); await rest(); }
  E = L; words = null; last.q = null;
}
const ready = () => { if (!stale && E && !busy) return null; return busy ||= (stale = false, build().catch(e => { console.warn('search', e); E ||= []; }).finally(() => { busy = null; })); };

// ---------- النتايج
const last = { q: null, r: null };
function scan(Q) {
  const G = { t: [], x: [], r: [], i: [] }, seen = new Map(); for (const e of E) {
    let h = hit(e.f, Q); if (e.g) { const h2 = hit(e.g, Q); if (h2 && (!h || h2.t > h.t)) h = h2; } if (!h) continue;
    // نفس العمل مرة وحدة بكل قسم، بأحسن سطر له. والي نصه مكرر بأكثر من مكان ما يتكرر
    const s = score(h, e.f) + e.w, k = e.k === 'i' ? `${e.b}|${e.v ?? ''}|${e.p}|${e.f}` : e.k + e.a, o = seen.get(k); if (o) { o.n++; if (s > o.s) Object.assign(o, { e, s, h }); } else { const r = { e, s, h, n: 1 }; seen.set(k, r); G[e.k].push(r); }
  }
  for (const k in G) { const had = new Set(); let L = G[k].sort((a, b) => b.s - a.s); if (k !== 'i') L = L.filter(r => { const x = A.act(r.e.a)?.t + '|' + r.e.f; return !had.has(x) && had.add(x); }); const near = L.filter(r => r.h.t > 1); G[k] = near.length > 2 ? near : L; } G.p = W.find(Q); return G;
}
const count = G => Object.values(G).reduce((n, L) => n + L.length, 0);
function find(q) {
  const id = q + (W.on() && W.may() ? '|' : ''); if (last.q === id) return last.r; let Q = ask(q), G = Q && scan(Q), fix = ''; if (Q && !count(G)) {
    if (!words) { words = new Map(); for (const e of E) for (const w of (e.g || e.f).split(/[^\u0621-\u064a0-9]+/)) if (w.length > 2) { const c = w.replace(/^(?:[وف]?[بك]?ال|[وف]?لل)(?=.{3})/, ''); words.set(c, (words.get(c) || 0) + 1); } }
    const L = Q.raw.map((w, i) => { if (w.length < 3 || [...words.keys()].some(x => x.startsWith(w))) return Q.w[i]; return close(w, words) || Q.w[i]; }), q2 = L.join(' '); if (q2 !== Q.w.join(' ')) { const Q2 = ask(q2), G2 = scan(Q2); if (count(G2)) { Q = Q2; G = G2; fix = q2; } }
  }
  last.q = id; return last.r = { Q, G, fix, days: when(q) };
}

// ---------- الأيام: «١٥ شعبان»، «ليلة القدر»، «ليلة الجمعة»
const flat = s => fold(s)[0].replace(/[^\u0621-\u064a0-9]+/g, ' ').trim(), MF = MONTHS.map(m => m && flat(m)), ALT = { 5: ['جمادي الاول', 'جماد الاول'], 6: ['جمادي الثانيه', 'جمادي الاخره', 'جماد الثاني'], 4: ['ربيع الثاني'], 9: ['شهر رمضان'], 11: ['ذي القعده', 'ذو القعده'], 12: ['ذي الحجه', 'ذو الحجه'] }, ONE = { اول: 1, غره: 1, نصف: 15, النصف: 15, نص: 15, منتصف: 15 };
function when(q) {
  const s = ' ' + flat(q) + ' ', n = A.today(), out = [], add = (m, d, pt, name) => { const y = m > n.cur.m || m === n.cur.m && d >= n.cur.d ? n.cur.y : n.cur.y + 1, len = T.monthLen(y, m); if (d > len) d = len; for (const p of pt ? [pt] : ['n', 'd']) { const c = A.special({ y, m, d, len }, p).length, k = T.hkey(y, m, d), url = c ? `/acts?t=d&m=${m}&d=${d}&pt=${p}` : `/day/${k}?pt=${p}`; if (!out.some(x => x.url === url) && (c || p === 'd' || pt)) out.push({ url, t: `${p === 'n' ? 'ليلة' : 'يوم'} ${ar(d)} ${MONTHS[m]}`, s: [name, `${p === 'n' ? 'مساء ' : ''}${T.gtext(p === 'n' ? T.add(k, -1) : k)}`, c ? `${ar(c)} ${c > 2 && c < 11 ? 'أعمال' : 'عمل'}` : ''].filter(Boolean).join('، ') }); } };
  const pt = / (ليله|ليالي|مساء) /.test(s) ? 'n' : / (يوم|نهار) /.test(s) ? 'd' : '', M = MF.map((m, i) => i && [m, ...(ALT[i] || [])].some(x => s.includes(` ${x} `)) ? i : 0).filter(Boolean).at(0);
  if (M) { const num = s.match(/ (\d{1,2}) /)?.[1] || Object.entries(ONE).find(([w]) => s.includes(` ${w} `))?.[1]; if (+num >= 1 && +num <= 30) add(M, +num, pt); else if (s.trim().split(' ').length <= 3) out.push({ url: `/acts?t=m&m=${M}`, t: `أعمال ${MONTHS[M]}`, s: 'أعمال الشهر كله' }); }
  const W = T.WD.findIndex(w => s.includes(` ${flat(w)} `)); if (W >= 0 && !M && s.trim().split(' ').length <= 3) out.push({ url: `/acts?t=k&d=${W}`, t: `أعمال ${pt === 'n' ? 'ليلة' : 'يوم'} ${T.WD[W]}`, s: 'كل أسبوع' });
  // المناسبات: مولد، شهادة، مبعث
  const Q = !M && ask(q); if (Q && Q.w.join('').length > 3) { const L = []; for (const [m, E2] of Object.entries(EVENTS)) for (const [d, , t] of E2) { const f = flat(t), h = hit(f, Q); if (h?.t > 1) L.push([score(h, f), +m, d, t]); } for (const [, m, d, t] of L.sort((a, b) => b[0] - a[0]).slice(0, 3)) add(m, d, pt || (/ليلة/.test(t) ? 'n' : 'd'), t); }
  return out.slice(0, 4);
}

// ---------- الشكل
const WD = T.WD.map(w => w), list = d => [d].flat(), place = a => a.w === 'g' ? 'الأعمال العامة' : a.w === 'b' ? 'قبل الصلاة' : a.w === 'p' ? A.moText(a) || 'تعقيبات الصلاة' : a.w === 'k' ? `${a.pt === 'n' ? 'ليلة' : 'يوم'} ${a.wd.map(x => WD[x]).join(' و')}` : a.w === 'm' ? `أعمال ${MONTHS[a.m]}` : a.w === 'd' ? (() => { const D = list(a.d), m = a.m ? MONTHS[a.m] : 'كل شهر', n = a.pt === 'n' ? 'ليلة' : 'يوم'; return D.length > 3 || D[0] < 0 ? `أيام من ${m}` : `${n} ${D.map(ar).join(' و')} ${m}`; })() : a.of ? A.act(a.of)?.t || '' : 'صفحة الكتب';
let lim = STEP, shown = [];
function item(r, Q) {
  if (r.Q) Q = r.Q; const { e } = r, both = hit(e.f, Q), alt = !both || e.g && hit(e.g, Q)?.t > both.t, [f, m] = fold(e.l, alt), h = hit(f, Q), i = shown.push(r) - 1, a = e.a && A.act(e.a), s = paint(e.l, m, h.R, 38);
  if (e.k === 'i') return `<button class="fr" data-do="fnd" data-i="${i}"><b>${paint(e.l, m, h.R)}</b><small>${e.p ? `${esc(e.bt)}، ص ${ar(e.p)}` : 'كتاب'}</small></button>`;
  if (e.k === 'p') return `<button class="fr" data-do="fnd" data-i="${i}"><b>${esc(BOOKS[e.b].t)}، ص ${ar(e.p)}</b><p>${paint(e.l, m, h.R, 46)}</p></button>`;
  const name = e.k === 't' && e.w; return `<button class="fr" data-do="fnd" data-i="${i}"><b>${name ? paint(e.l, m, h.R) : esc(a.t)}</b>${name ? '' : `<p class="${alt || isUth(e.l) ? 'q' : ''}">${s}</p>`}<small>${esc([place(a), e.k === 'r' && e.from, r.n > 1 && e.k !== 't' && `${ar(r.n)} ${r.n < 11 ? 'مواضع' : 'موضع'}`].filter(Boolean).join('، '))}</small></button>`;
}
function page(o) {
  const q = (o.q || '').trim(), k = o.k || '', wait = q && ready(); shown = []; let body = '', pg = '';
  // صفحات الكتب توصل بعد الباجي، وما نوقف البحث عشانها
  if (W.may() && !W.on()) { const x = Date.now() - W.tried() > 2e4 && W.load(); if (x) x.then(() => { last.q = null; if (location.hash.startsWith('#/find')) render(); }); if (q) pg = `<p class="fh">${x ? 'صفحات الكتب توصل الحين…' : 'صفحات الكتب تبيلها نت أول مرة بس.'}</p>`; }
  if (!q) body = `<p class="fh">اكتب كلمة من دعاء أو رواية، أو اسم عمل، أو باب بكتاب، أو يوم مثل «١٥ شعبان».</p>`;
  else if (wait) { wait.then(() => render()); body = '<p class="fh">لحظة…</p>'; }
  else {
    const { Q, G, fix, days } = find(q), url = (k2, x = '') => `/find?q=${encodeURIComponent(q)}${k2 ? '&k=' + k2 : ''}${x}`; const n = Q ? count(G) : 0;
    const D = days.length && !k ? `<div class="cd ls">${days.map(d => `<button class="fr dy0" data-go="${d.url}">${ico('cal', 22)}<span><b>${d.t}</b><small>${esc(d.s)}</small></span>${ico('left', 17, 2)}</button>`).join('')}</div>` : '';
    const tabs = n ? `<div class="ch fch${TABS.every(([x]) => !x || G[x].length || x === k) ? ' six' : ''}" role="group" aria-label="وين نبحث">${TABS.filter(([x]) => !x || G[x].length || x === k).map(([x, t]) => `<button class="${x === k ? 'on' : ''}" data-rep="${url(x)}" aria-pressed="${x === k}">${t}</button>`).join('')}</div>` : '', say = fix ? `<p class="fh">ما لقيت «${esc(q)}»، وهذي نتايج «${esc(fix)}».</p>` : '';
    if (!n) body = D || (!Q ? '<p class="fh">اكتب حرفين أو أكثر.</p>' : `<div class="cd ls"><div class="emp">ما لقيت «${esc(q)}». جرب كلمة وحدة، أو كلمة ثانية من نفس الدعاء.</div></div>`);
    else if (k) { const L = G[k] || []; body = tabs + say + head(TABS.find(x => x[0] === k).at(-1), ar(L.length)) + `<div class="cd ls">${L.slice(0, lim).map(r => item(r, Q)).join('') || '<div class="emp">ما في شي هني.</div>'}${L.length > lim ? `<button class="more" data-do="fmore">عرض المزيد (${ar(L.length - lim)})</button>` : ''}</div>`; }
    else { const had = new Set(); body = tabs + say + D + TABS.slice(1).map(([x, t0, t = t0]) => { const L = G[x]; if (!L.length) return ''; const S3 = L.filter(r => !r.e.a || !had.has(r.e.a)).slice(0, 3); if (!S3.length) return ''; for (const r of S3) if (r.e.a) had.add(r.e.a); return head(t, ar(L.length)) + `<div class="cd ls">${S3.map(r => item(r, Q)).join('')}${L.length > S3.length ? `<button class="more" data-rep="${url(x)}">كل ${t} (${ar(L.length)})</button>` : ''}</div>`; }).join(''); }
  }
  return { nav: -1, html: top('البحث') + `<div class="ct srp"><div class="cd fbx">${ico('find', 21, 2)}<input id="q" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="ابحث" value="${esc(o.q || '')}" aria-label="ابحث">${q ? `<button data-do="fclr" aria-label="امسح">${ico('x', 19, 2)}</button>` : ''}</div>${body}${wait ? '' : pg}</div>`,
    after: V => { const i = V.querySelector('#q'); if (i && !i._r) { i._r = 1; if (!q) i.focus(); } } };
}
let tm = 0; const set = v => { const k = new URLSearchParams(location.hash.split('?')[1] || '').get('k'); lim = STEP; go('/find' + (v ? `?q=${encodeURIComponent(v)}${k ? '&k=' + k : ''}` : ''), 1); scrollTo(0, 0); };
document.addEventListener('input', e => { if (e.target.id === 'q') { clearTimeout(tm); tm = setTimeout(() => set(e.target.value), 140); } }); document.addEventListener('keydown', e => { if (e.target.id === 'q' && e.key === 'Enter') { clearTimeout(tm); set(e.target.value); e.target.blur(); } });
H.fclr = () => { const i = document.querySelector('#q'); i.value = ''; set(''); i.focus(); }; H.fmore = () => { lim += STEP; render(); };
let seek = 0; H.fnd = b => { const { e } = shown[+b.dataset.i], q = last.r.Q.q; if (e.a) { seek = 1; return go(`/act/${e.a}?q=${encodeURIComponent(q)}&f=${e.k}`); } go(e.p ? `/book/${e.b}?${e.v == null ? '' : `v=${e.v}&`}p=${e.p}` : '/book/' + e.b); };

// ---------- صفحة العمل: الكلمة ملونة، وننزل على أحسن موضع
const un = s => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, x) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[x]);
BOX.paint = (html, q) => {
  const Q = q && ask(q); if (!Q) return html; const see = l => { let r = null; for (const alt of isUth(l) ? [0, 1] : [0]) { const [f, m] = fold(l, alt), h = hit(f, Q); if (h && (!r || h.t > r.h.t)) r = { h, m, s: score(h, f) }; } return r; }, P = html.split(/(<[^>]*>)/).map(x => x[0] === '<' ? x : x.split('\n').map(l => { const t = un(l), r = t.trim() && see(t); return [l, t, r]; }));
  const all = P.flat().filter(x => Array.isArray(x) && x[2]), top = Math.max(0, ...all.map(x => x[2].h.t)); let best = null; for (const x of all) if (!best || x[2].s > best[2].s) best = x;
  return P.map(x => typeof x === 'string' ? x : x.map(y => !y[2] || y[2].h.t < Math.min(2, top) ? y[0] : paint(y[1], y[2].m, y[2].h.R).replace('<mark>', y === best ? '<mark class="bst">' : '<mark>')).join('\n')).join('');
};
BOX.land = f => { if (!seek) return; seek = 0; const e = document.querySelector(`${f === 'r' ? '.rv' : '.dk'} .bst`) || document.querySelector('.bst'); if (e) scrollTo(0, Math.max(0, scrollY + e.getBoundingClientRect().top - innerHeight * .36)); };
export function init(x) { render = x.render; x.route(/^\/find$/, page); S.on(k => { if (k === '*' || /^(s\/act|o\/act|me\/act|mb\/|bm\/|idx\/|s\/idx|s\/lib)/.test(String(k))) stale = true; }); }
