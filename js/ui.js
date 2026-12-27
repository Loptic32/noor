// الرسم: أيقونات، إطارات، السما والقمر، ونوافذ صغيرة
import { ar } from './time.js';
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

const I = {
  home: '<path d="M4 11.5 12 4.5l8 7V20h-5.500v-5.500h-5V20H4z"/>', book: '<path d="M12 6.500C9.800 5 7 4.600 3.500 4.800v13.400c3.500-.2 6.300.2 8.500 1.800 2.200-1.600 5-2 8.500-1.800V4.800C17 4.600 14.200 5 12 6.500zM12 6.500V20"/>',
  beads: '<circle cx="12" cy="10" r="6.500" stroke-dasharray="1.200 2.880" stroke-width="3.400"/><path d="M12 16.500v5"/>', cal: '<rect x="4" y="5.500" width="16" height="15" rx="3"/><path d="M4 10.200h16M8.500 3.500v4M15.500 3.500v4"/>',
  back: '<path d="m9 5 7 7-7 7"/>', left: '<path d="m15 5-7 7 7 7"/>', pen: '<path d="m5 19 1-4L16.500 4.500l3 3L9 18z"/>', 
  mark: '<path d="M7 4h10v16l-5-3.800L7 20z"/>', list: '<path d="M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.1M4.500 12h.1M4.500 17.500h.1"/>', hl: '<path d="m9 14-3 5h6l1.500-2.500M9 14l7-9.500 4 3-6.500 9z"/>', check: '<path d="m6 12.500 4 4 8-9"/>', plus: '<path d="M12 5.500v13M5.500 12h13"/>', minus: '<path d="M5.500 12h13"/>',
  up: '<path d="m6 15 6-6 6 6"/>', dn: '<path d="m6 9 6 6 6-6"/>', trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7M10.500 10.500v5.500M13.500 10.500v5.500"/>', x: '<path d="m6.500 6.500 11 11M17.500 6.500l-11 11"/>', bell: '<path d="M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5zM10.500 20.500h3"/>',
  find: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
  gear: '<path d="M10.300 3.800h3.400l.5 2.300 1.700 1 2.300-.8 1.700 2.900-1.800 1.600v2.400l1.800 1.600-1.700 2.900-2.300-.8-1.700 1-.5 2.300h-3.400l-.5-2.300-1.700-1-2.300.8-1.700-2.900 1.800-1.600v-2.400L4.100 9.200l1.700-2.900 2.300.8 1.700-1z"/><circle cx="12" cy="12" r="2.900"/>', user: '<circle cx="12" cy="8.500" r="3.700"/><path d="M4.500 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>', cloud: '<path d="M7 18.500a4 4 0 0 1-.4-8A5.500 5.500 0 0 1 17.200 9.500 4.500 4.500 0 0 1 17 18.500z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>', moon: '<path d="M19 14.500A7.500 7.500 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z"/>', pin: '<path d="M12 20.500c4-4.500 6-7.500 6-10.500a6 6 0 0 0-12 0c0 3 2 6 6 10.500z"/><circle cx="12" cy="10" r="2.200"/>', find: '<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5 5"/>', shelf: '<path d="M4 7.500h6l2 2.200h8V19H4z"/>', grip: '<path d="M6 9.500h12M6 14.500h12"/>', share: '<path d="M12 15V4M7.500 8.300 12 4l4.500 4.300M5 12.500V19.500h14v-7"/>', qada: '<path d="M4.300 4.500v4.200h4.200M4.800 8.500a8 8 0 1 1-.6 5"/><path d="M12 8v4.500l3.200 1.900"/>', undo: '<path d="M8.500 5 4.500 9l4 4M5 9h9a5 5 0 0 1 0 10h-4"/>', sort: '<path d="M8 4.500v15M4.500 16 8 19.500l3.500-3.500M16 19.500v-15M12.500 8 16 4.500 19.500 8"/>', text: '<path d="M4.500 19 10 5.500 15.500 19M6.500 14.500h7M15 9.500h5.500M17.800 9.500V19"/>',
};
export const ico = (k, s = 22, w = 1.7) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

export const kh = (R, cx = 0, cy = 0, rot = -90) => { let s = ''; for (let i = 0; i < 16; i++) { const r = i % 2 ? R * .7654 : R, a = (rot + i * 22.5) * Math.PI / 180; s += (i ? 'L' : 'M') + (cx + r * Math.cos(a)).toFixed(2) + ',' + (cy + r * Math.sin(a)).toFixed(2); } return s + 'Z'; };
export const star = (s, on) => `<svg class="st ${on ? 'on' : ''}" width="${s}" height="${s}" viewBox="-16 -16 32 32" aria-hidden="true"><path d="${kh(14.5)}"/><path class="in" d="${kh(10.8)}"/>${on ? '<path class="ck" d="m-5.200.4 3.700 3.800 6.900-7.700"/>' : ''}</svg>`;
export const pinIco = on => `<svg class="pin ${on ? '' : 'of'}" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3.500h6l-.8 6 3.300 3.200v1.800H6.500v-1.800L9.800 9.500zM12 14.500V21"/></svg>`;

// إطار المخطوطة: ينرسم على مقاس الصندوق نفسه
export const frame = '<svg class="ca" fill="none" stroke="var(--g)" aria-hidden="true"></svg>';
const drawFrame = el => {
  const w = el.parentElement.clientWidth, h = el.parentElement.clientHeight, r = 16, g = 5; if (!w || el.dataset.s === w + 'x' + h) return; el.dataset.s = w + 'x' + h; el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.setAttribute('width', w); el.setAttribute('height', h);
  const p = (o, q) => `M${o + q},${o}H${w - o - q}Q${w - o - q},${o + q} ${w - o},${o + q}V${h - o - q}Q${w - o - q},${h - o - q} ${w - o - q},${h - o}H${o + q}Q${o + q},${h - o - q} ${o},${h - o - q}V${o + q}Q${o + q},${o + q} ${o + q},${o}Z`;
  el.innerHTML = `<path d="${p(9, r)}" stroke-width="1.300"/><path d="${p(9 + g, r)}" stroke-width=".6" opacity=".7"/>` + [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]].map(([x, y]) => `<path d="${kh(4.2, x, y)}" fill="var(--g)" stroke="none"/>`).join('');
};
const RO = new ResizeObserver(a => { for (const e of a) { const c = e.target.querySelector(':scope > .ca'); if (c) drawFrame(c); } });
export const frames = root => { RO.disconnect(); for (const c of $$('.ca', root)) { RO.observe(c.parentElement); drawFrame(c); } };

// ---------- المنظر
let u = 0;
export function moonSvg(d, x, y, r) {
  const age = (d + .5) % 29.53, k = Math.cos(2 * Math.PI * age / 29.53), wx = age < 14.765, i = 'mo' + (++u), lit = `M0,${-r}A${r},${r} 0 0 1 0,${r}A${Math.max(.01, Math.abs(k) * r)},${r} 0 0 ${k > 0 ? 0 : 1} 0,${-r}Z`;
  return `<g transform="translate(${x},${y})"><circle r="${r * 4.5}" fill="url(#${i}g)"/><radialGradient id="${i}g"><stop stop-color="#FFF3D0" stop-opacity=".5"/><stop offset="1" stop-color="#FFE9B0" stop-opacity="0"/></radialGradient><circle r="${r}" fill="#8E93BE" opacity=".22"/><g transform="rotate(${wx ? 18 : -18})"><g transform="scale(${wx ? 1 : -1},1)"><clipPath id="${i}"><path d="${lit}"/></clipPath><path d="${lit}" fill="#FBF3DC"/><g clip-path="url(#${i})" fill="#DCCFAE" opacity=".6"><circle cx="${-r * .28}" cy="${-r * .24}" r="${r * .24}"/><circle cx="${r * .34}" cy="${r * .15}" r="${r * .17}"/><circle cx="${-r * .14}" cy="${r * .43}" r="${r * .13}"/><circle cx="${r * .2}" cy="${-r * .52}" r="${r * .1}"/></g></g></g></g>`;
}
export const moon = (d, s, cls = 'mn') => `<svg class="${cls}" width="${s * 5}" height="${s * 5}" viewBox="${-s * 2.5} ${-s * 2.5} ${s * 5} ${s * 5}" aria-hidden="true">${moonSvg(d, 0, 0, s / 2)}</svg>`;
// flag: محرم وصفر الراية سودة
export const scene = (part, { black, d, wide = innerWidth >= 760, cls = '' } = {}) => { const b = black ? 'b' : ''; return `<div class="sc ${cls} ${wide ? 'w' : ''}" style="background-image:url(img/sky${wide ? 'w' : ''}-${part}.webp)">${d && (part === 'night' || part === 'fajr') ? moon(d, part === 'night' ? 42 : 30) : ''}<img src="img/sc${wide ? 'w' : ''}${b}-${part}.webp" alt="بين الحرمين"></div>`; };
const og = (w, h) => `M0,${h}V${h * .42}C0,${h * .22} ${w * .30},${h * .13} ${w / 2},0C${w * .70},${h * .13} ${w},${h * .22} ${w},${h * .42}V${h}Z`;
export const arch = (t, name, { done, cur, black, x, attr, label }) => `<button class="p1 ${done ? 'dn' : ''} ${cur ? 'cu' : ''}" ${attr || `data-go="${x}"`} aria-label="${label || `تعقيبات ${name}${done ? '، خلصت' : ''}`}"><i class="ar" style="clip-path:path('${og(60, 92)}');background-image:url(img/ar${black ? 'b' : ''}-${t}.webp)"></i><svg width="68" height="100" viewBox="-4 -4 68 100" fill="none" aria-hidden="true"><path d="${og(60, 92)}"/></svg>${done ? `<i class="md">${star(26, 1)}</i>` : ''}<span>${name}</span></button>`;

export const head = (t, s = '') => `<h2 class="h"><svg width="15" height="15" viewBox="-8 -8 16 16" aria-hidden="true"><path d="${kh(7.5)}" fill="var(--g)"/><path d="${kh(3.6)}" fill="var(--c0)"/></svg><b>${t}</b><i></i><span>${s}</span></h2>`;
export const ring = (p, s = 46) => { const c = 2 * Math.PI * 19; return `<svg class="rg" width="${s}" height="${s}" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="19"/>${p > 0 ? `<circle class="v" cx="23" cy="23" r="19" stroke-dasharray="${c * Math.min(1, p)} ${c}" transform="rotate(-90 23 23)"/>` : ''}<text x="23" y="27" text-anchor="middle">${ar(Math.floor(Math.min(1, p) * 100))}٪</text></svg>`; };

// ---------- رسالة صغيرة ونوافذ
let tt = 0;
export function toast(msg, act, fn) { let t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${act ? `<button>${esc(act)}</button>` : ''}`; t.className = 'on'; clearTimeout(tt); tt = setTimeout(() => { t.className = ''; }, act ? 5000 : 2600); if (act) $('button', t).onclick = () => { t.className = ''; fn(); }; }
// الآيفون يحط الكيبورد فوق الصفحة وما يصغرها، فالنافذة نرفعها فوقه بالضبط. IOS: نرفعها من أول، قبل لا يوصل خبر الكيبورد
const IOS = window.CSS?.supports?.('-webkit-touch-callout', 'none');
function lift(d) {
  const w = window.visualViewport, put = y => { d.style.translate = y > 1 ? `0 ${-Math.round(y)}px` : ''; d.classList.toggle('up', y > 1); }, fit = () => {
    if (w.scale > 1.02) return; put(0); d.style.maxHeight = ''; d.classList.toggle('tight', w.height < 300); const H = document.documentElement.clientHeight, end = w.offsetTop + w.height; if (end < H - 90) d.style.maxHeight = w.height - 12 + 'px'; put(d.getBoundingClientRect().bottom - end);
  }, early = e => { if (IOS && e.target.matches('input:not([type=time]),textarea') && innerWidth < 700 && (!w || w.height > document.documentElement.clientHeight - 90)) put(document.documentElement.clientHeight * .41); };
  d.addEventListener('focusin', early); if (!w) return () => {}; w.addEventListener('resize', fit); w.addEventListener('scroll', fit); return () => { w.removeEventListener('resize', fit); w.removeEventListener('scroll', fit); };
}
export function sheet(html, ready) {
  const d = document.createElement('dialog'); d.className = 'sheet'; d.innerHTML = `<div class="shb">${html}</div>`; document.body.append(d);
  return new Promise(ok => { let out; const close = v => { out = v; d.close(); }, off = lift(d); d.addEventListener('close', () => { off(); d.remove(); ok(out); }); d.addEventListener('click', e => { if (e.target === d) close(); const b = e.target.closest('[data-v]'); if (b) close(b.dataset.v); }); d.showModal(); ready?.(d, close); });
}
export const confirmBox = (t, p, yes, danger) => sheet(`<h3>${esc(t)}</h3>${p ? `<p>${esc(p)}</p>` : ''}<div class="shr"><button class="go ${danger ? 'bad' : ''}" data-v="1">${esc(yes)}</button><button class="go soft" data-v="">لا</button></div>`).then(v => v === '1');
export const digits = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^\d]/g, '');
export const askNumber = (t, p, val, yes = 'احفظ') => sheet(`<h3>${esc(t)}</h3>${p ? `<p>${esc(p)}</p>` : ''}<input class="big" inputmode="numeric" pattern="[0-9٠-٩]*" autocomplete="off" value="${val ?? ''}" aria-label="${esc(t)}"><div class="shr"><button class="go" data-ok>${esc(yes)}</button><button class="go soft" data-v="">إلغاء</button></div>`, (d, close) => { const i = $('input', d), ok = () => { const v = digits(i.value); close(v === '' ? undefined : +v); }; $('[data-ok]', d).onclick = ok; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } }; i.focus({ preventScroll: true }); i.select(); });
// يعدل الرقم الي بالعداد نفسه. «خله» يصير مكانه، و«زيد» ينزاد عليه. of: من كم، max: أكبر رقم
export const askCount = (t, cur, { of = '', max = 999999 } = {}) => sheet(`<div class="edh"><h3>عدّل الرقم</h3><button data-v="" aria-label="إلغاء">${ico('x', 20, 2)}</button></div><p>${esc(t)}</p><label class="cnx ed"><input class="big" inputmode="numeric" pattern="[0-9٠-٩]*" autocomplete="off" value="${ar(cur)}" aria-label="الرقم"><span>${of}</span></label><div class="shr edb"><button class="go" data-ok></button>${cur ? '<button class="go soft" data-add></button>' : ''}</div>`, (d, close) => {
  const i = $('input', d), ok = $('[data-ok]', d), add = $('[data-add]', d), top = v => Math.min(max, v), val = () => { const v = digits(i.value).slice(0, 6); return v === '' ? undefined : +v; };
  const show = () => { const v = val(), s = v === undefined ? '' : ar(v); if (i.value !== s) i.value = s; i.style.width = Math.max(1, s.length) * .62 + .35 + 'em'; const same = v === undefined || v === cur; ok.disabled = v === undefined; ok.innerHTML = same ? '<b>احفظ</b>' : `<b>خله ${ar(top(v))}</b>${cur ? `<small>بدال ${ar(cur)}</small>` : ''}`; if (add) { add.disabled = same || !v || cur >= max; add.innerHTML = same || !v ? '<b>زيد عليه</b>' : `<b>زيد ${ar(v)}</b><small>يصير ${ar(top(cur + v))}</small>`; } };
  ok.onclick = () => { const v = val(); if (v !== undefined) close(top(v)); }; if (add) add.onclick = () => close(top(cur + val())); i.oninput = show; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok.click(); } }; show(); i.focus({ preventScroll: true }); i.select();
}).then(v => typeof v === 'number' ? v : undefined);
export const askText = (t, p, val, yes = 'احفظ') => sheet(`<h3>${esc(t)}</h3>${p ? `<p>${esc(p)}</p>` : ''}<input class="txt" autocomplete="off" value="${esc(val ?? '')}" aria-label="${esc(t)}"><div class="shr"><button class="go" data-ok>${esc(yes)}</button><button class="go soft" data-v="">إلغاء</button></div>`, (d, close) => { const i = $('input', d), ok = () => close({ v: i.value.trim() }); $('[data-ok]', d).onclick = ok; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } }; i.focus(); }).then(r => r && typeof r === 'object' ? r.v : undefined);
// للبحث: بدون تشكيل، والألف والهاء والياء بشكل واحد
export const norm = s => s.replace(/[\u064B-\u0652\u0670ـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
