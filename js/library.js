// الكتب: رفع، تعرّف، وقائمة
import * as S from './store.js'; import * as A from './acts.js'; import { ar } from './time.js'; import { BOOKS } from '../data/books.js'; import { H, top, go } from './pages.js'; import { esc, $, ico, toast, confirmBox, askText, sheet, norm } from './ui.js'; import { openPdf, draw } from './pdf.js';
let have = new Set(), ed = false, sel = new Set(), sec = '', find = '', busy = '', render = () => {}, cloud = null; export const setCloud = c => { cloud = c; };
let known; export const loaded = new Promise(r => { known = r; });                // عرفنا شنو الي موجود بالجهاز، فما ننزل كتاب مرتين
export const refresh = async () => { have = new Set((await S.files()).map(String).filter(k => k.startsWith('pdf/')).map(k => k.slice(4))); known(); };
export const hasFile = id => have.has(id), nudge = () => { if (location.hash.startsWith('#/lib')) render(); }, got = id => { have.add(id); nudge(); };
// ينزل الكتاب من السحابة إذا موجود فيها
export const bring = (id, prog) => cloud?.ready?.() && A.book(id) && cloud.has(id, A.book(id)) ? cloud.download(id, prog) : null;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async b => hex(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()));
export async function identify(f) { const h = (await sha(f.slice(0, 65536))).slice(0, 16); for (const [k, b] of Object.entries(BOOKS)) if (b.h === h && b.size === f.size) return { id: k, t: b.t, h }; const u = await sha(new Blob([f.slice(0, 65536), f.slice(-65536), String(f.size)]));               // أول الملف وآخره وحجمه، عشان ما يختلط كتابين
  return { id: 'b' + u.slice(0, 12), t: f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || 'كتاب', h }; }

export async function addBook(f, quiet, sc) {
  const { id, t, h } = await identify(f), old = A.book(id); let doc; try { doc = await openPdf(f); } catch (e) { console.warn(e); throw new Error(e?.name === 'PasswordException' ? 'الملف عليه باسوورد' : 'الملف مو PDF صحيح'); }
  let cv = old?.cv; if (!cv) { const p = await doc.getPage(1), v = p.getViewport({ scale: 1 }), { c } = await draw(p, 640 / v.width), o = document.createElement('canvas'); o.width = 212; o.height = 304; const r = Math.max(212 / c.width, 304 / c.height), x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, 212, 304); x.drawImage(c, (212 - c.width * r) / 2, (304 - c.height * r) / 2, c.width * r, c.height * r); cv = o.toDataURL('image/jpeg', .8); }
  const n = doc.numPages; await doc.loadingTask?.destroy?.(); await S.saveFile('pdf/' + id, f); have.add(id); if (!old) S.set('mb/' + id, { t, n, cv, size: f.size, h, at: Date.now(), ...(sc ? { sec: sc } : {}) }); else if (old.seed) S.set('mb/' + id, { ...A.book(id), seed: undefined }); if (!quiet) cloud?.upload?.(); return id;
}
H.pickBook = async e => {
  const fs = [...e.files]; e.value = ''; for (const [i, f] of fs.entries()) { busy = fs.length > 1 ? `كتاب ${ar(i + 1)} من ${ar(fs.length)}` : 'لحظة'; render(); try { const id = await addBook(f, 0, sec !== NONE && sec); toast(`انضاف ${A.book(id).t}`); } catch (x) { console.warn(x); toast(x?.name === 'QuotaExceededError' ? 'المساحة بالجهاز ما تكفي' : x.message || 'ما انفتح الملف'); } } busy = ''; render();
};

// ---------- الأقسام والتعديل: تختار كتاب أو أكثر، وبعدها القسم أو الاسم أو الحذف
const NONE = '-', IDEAS = ['أدعية', 'روايات', 'تفسير', 'فقه', 'عقائد', 'تاريخ'];
export const secs = () => A.ordered([...new Set(A.books().map(x => x[2].sec).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar')), 'secs', x => x);
// الي قريته آخر شي أول وبعدهم كتب التصفح، إلا إذا رتبتهم أنت. والكتاب الجديد يطلع أول شي
export const sorted = () => A.ordered(A.books().map(([k, id, b]) => ({ k, id, b, br: A.browse(id), pos: S.get('b/' + id), t: S.rec('b/' + id)?.t || 0 })).sort((a, b) => a.br - b.br || b.t - a.t || (a.b.at || 0) - (b.b.at || 0)), 'books', x => x.id, -1);
H.libEd = () => { ed = !ed; sel.clear(); render(); };
H.libNew = () => { ed = true; sel.clear(); render(); toast('اختار الكتب، وبعدها اضغط «القسم»'); };
H.libSec = e => { sec = e.dataset.v2; find = ''; const i = $('#lbq'); if (i) i.value = ''; sel.clear(); render(); };
H.bkSel = e => { const k = e.dataset.k; sel.has(k) ? sel.delete(k) : sel.add(k); render(); };
H.bkSec = async () => {
  const ks = [...sel], old = secs(), cur = new Set(ks.map(k => S.get(k)?.sec || NONE)), one = cur.size === 1 ? [...cur][0] : null, chip = (v, t) => `<button class="${v === one ? 'on' : ''}" data-v="${esc(v)}">${esc(t)}</button>`;
  const v = await sheet(`<h3>القسم</h3><div class="ch g3">${[...old, ...IDEAS.filter(x => !old.includes(x))].map(x => chip(x, x)).join('')}${one === NONE ? '' : chip(NONE, 'بدون قسم')}</div><input class="txt" id="nsec" maxlength="30" autocomplete="off" placeholder="أو اكتب قسم جديد" aria-label="قسم جديد" style="margin-top:14px"><button class="go" data-ok style="margin-top:12px">احفظ</button>`, (d, close) => { const i = $('#nsec', d), ok = () => i.value.trim() ? close(i.value.trim().replace(/\s+/g, ' ')) : i.focus(); $('[data-ok]', d).onclick = ok; i.onkeydown = e => { if (e.key === 'Enter') ok(); }; });
  if (!v) return; for (const k of ks) { const b = S.get(k); if (b) S.set(k, { ...b, sec: v === NONE ? undefined : v }); } ed = false; sel.clear(); sec = v === NONE ? '' : v; render(); toast(v === NONE ? 'شلتهم من القسم' : ks.length > 1 ? `${ar(ks.length)} كتب صاروا بقسم ${v}` : `صار بقسم ${v}`);
};
H.secRen = async () => { const old = sec, v = (await askText('اسم القسم', '', old))?.replace(/\s+/g, ' '); if (!v || v === old) return; for (const [k, , b] of A.books()) if (b.sec === old) S.set(k, { ...b, sec: v }); sec = v; render(); };
H.bkRen = async () => { const k = [...sel][0], b = S.get(k), v = await askText('اسم الكتاب', '', b.t); if (v) { S.set(k, { ...S.get(k), t: v }); ed = false; sel.clear(); render(); } };
// للتصفح: ما يطلع بمربع «كمّل»، وصفحاته ما تنحسب بالي قريته. وإذا كلهم للتصفح يرجعون للقراءة
const allBr = () => sel.size > 0 && [...sel].every(k => A.browse(k.split('/').pop()));
H.bkBr = () => { const ks = [...sel], on = allBr() ? 0 : 1, old = ks.map(k => [k, S.get(k)]); for (const [k, b] of old) if (b) S.set(k, { ...b, br: on }); ed = false; sel.clear(); render(); toast(on ? (ks.length > 1 ? 'صاروا للتصفح، ما ينحسبون بالقراءة' : 'صار للتصفح، ما ينحسب بالقراءة') : ks.length > 1 ? 'صاروا للقراءة، وينحسبون' : 'صار للقراءة، وينحسب', 'تراجع', () => { for (const [k, b] of old) S.set(k, { ...S.get(k), br: b.br }); }); };
H.bkDel = async () => {
  const ks = [...sel], n = ks.length, w = n > 1; const all = ks.filter(k => A.forAll(k.split('/').pop())).length; if (!await confirmBox(w ? `تحذف ${ar(n)} كتب؟` : 'تحذف الكتاب؟', `${w ? ks.map(k => S.get(k).t).slice(0, 4).join('، ') + (n > 4 ? ' وغيرهم' : '') + ' ينشالون' : `«${S.get(ks[0]).t}» ينشال`} من أجهزتك${all ? ' بس' : ''}. ${all === n ? `ويظل${w ? 'ون' : ''} عند باجي الحسابات. وإذا تبي${w ? 'هم' : 'ه'} مرة ثانية، اضغط «افتح الصفحة» تحت أي رواية من${w ? 'هم' : 'ه'}.` : 'مكانك والتظليل والعلامات تبقى محفوظة إذا رفعته مرة ثانية.'}`, 'احذف', 1)) return;
  for (const k of ks) { const id = k.split('/').pop(), b = S.get(k) || {}; S.del(k); await S.dropFile('pdf/' + id); have.delete(id); if (S.get('last') === id) S.del('last'); cloud?.remove?.(id, k.startsWith('s/') ? { ...b, sh: 1 } : b); } ed = false; sel.clear(); render();
};
addEventListener('hashchange', () => { if (!location.hash.startsWith('#/lib')) { ed = false; sel.clear(); find = ''; } });
document.addEventListener('input', e => { if (e.target.id === 'lbq') { find = e.target.value; render(); } });
H.bkOpen = e => { const id = e.dataset.id, b = A.book(id), w = cloud?.where?.(id, b); if (have.has(id) || cloud?.ready?.() && cloud.has(id, b)) return go('/book/' + id); if (w === 'add') return toast(`باقي ملف «${b.t}». أضفه هني ويوصل للكل`, 'أضفه', () => $('.ad input')?.click()); toast(w === 'full' ? 'ما وصل لأن المساحة المجانية خلصت. ارفعه هني بنفسك ويكمل من نفس مكانك' : w === 'there' ? 'الكتاب ما خلص رفعه من الجهاز الثاني. افتح نور هناك والنت شغال' : 'الكتاب مو بهالجهاز. ارفعه هني ويكمل من نفس مكانك'); };
const WH = { up: 'قاعد ينرفع', full: 'ما كفت المساحة', disk: 'ما كفت المساحة', wifi: 'ينزل بالواي فاي', soon: 'ينتظر دوره', there: 'مو بهالجهاز', add: 'أضف ملفه' }, at = (id, b) => { const w = cloud?.where?.(id, b); return typeof w === 'number' ? `قاعد ينزل ${ar(w)}٪` : WH[w] || (have.has(id) ? '' : 'مو بهالجهاز'); };

export function lib() {
  const day = A.today().day, all = sorted(), n = A.pagesOn(day);
  const sc = secs(), loose = all.some(x => !x.b.sec); if (sec && !(sec === NONE ? sc.length && loose : sc.includes(sec))) sec = '';
  const nq = norm(find), L = nq ? all.filter(x => norm(x.b.t).includes(nq)) : sec ? all.filter(x => (x.b.sec || NONE) === sec) : all, any = all.length > 0;
  const chip = (v, t, c) => `<button class="${!nq && v === sec ? 'on' : ''}" data-do="libSec" data-v2="${esc(v)}" aria-pressed="${!nq && v === sec}">${esc(t)} <small>${ar(c)}</small></button>`, num = v => all.filter(x => (x.b.sec || NONE) === v).length;
  const tools = all.length > 3 ? `<label class="fnd">${ico('find', 20)}<input id="lbq" type="search" placeholder="ابحث باسم الكتاب" aria-label="ابحث باسم الكتاب" autocomplete="off" value="${esc(find)}"></label>` : '';
  const bar = all.length > 3 || sc.length ? `<div class="secs">${chip('', 'الكل', all.length)}${sc.map(x => chip(x, x, num(x))).join('')}${sc.length && loose ? chip(NONE, 'بدون قسم', num(NONE)) : ''}${any && !ed ? `<button class="nw" data-do="libNew">${ico('plus', 16, 2.2)}قسم</button>` : ''}</div>` : '';
  const act = ed ? `<div class="sbar" role="toolbar" aria-label="تعديل الكتب"><b>${sel.size ? `${ar(sel.size)} مختار` : 'اختار الكتب'}</b><button data-do="bkSec" ${sel.size ? '' : 'disabled'}>${ico('shelf', 20)}القسم</button><button data-do="bkRen" ${sel.size === 1 ? '' : 'disabled'}>${ico('pen', 20)}الاسم</button><button data-do="bkBr" ${sel.size ? '' : 'disabled'}>${ico(allBr() ? 'book' : 'find', 20)}${allBr() ? 'للقراءة' : 'للتصفح'}</button><button class="dl" data-do="bkDel" ${sel.size ? '' : 'disabled'}>${ico('trash', 20)}احذف</button></div>` : '';
  return { nav: 1, html: top('الكتب', `<button data-go="/find" aria-label="ابحث">${ico('find', 22, 2)}</button>` + (all.length > 1 && !ed ? `<button data-go="/sort?k=books" aria-label="غيّر الترتيب">${ico('sort', 22)}</button>` : '') + (any ? `<button data-do="libEd" aria-pressed="${ed}" aria-label="${ed ? 'خلصت' : 'عدّل الكتب'}">${ico(ed ? 'check' : 'pen', 22)}</button>` : '')) + `<div class="ct"><div class="pdr"><button class="cd pd" data-go="/log"><div>${ico('book', 22)}<span>قريت اليوم</span></div><b>${ar(n)} ${n > 2 && n < 11 ? 'صفحات' : 'صفحة'}</b></button>${A.studyDua() ? `<button class="cd pdd" data-go="/act/${A.studyDua().id}">دعاء المطالعة</button>` : ''}</div>${tools}${bar}${ed && sec && sec !== NONE && !nq ? `<button class="lk" data-do="secRen">غيّر اسم قسم ${esc(sec)}</button>` : ''}
    <div class="lg">${L.map(({ k, id, b, br, pos }) => `<button class="${ed ? 'pk' : ''} ${sel.has(k) ? 'on' : ''}" ${ed ? `data-do="bkSel" data-k="${k}" aria-pressed="${sel.has(k)}"` : `data-do="bkOpen" data-id="${id}"`}>${b.cv ? `<img class="${have.has(id) ? '' : 'off'}" src="${b.cv}" alt="">` : `<div class="nc">${ico('book', 30)}</div>`}<b>${esc(b.t)}</b><small>${at(id, b) || (br ? 'للتصفح' : pos ? `ص ${ar(pos.p)} من ${ar(b.n)}` : `${ar(b.n)} صفحة`)}</small>${br ? '' : `<div class="br"><i style="width:${pos ? pos.p / b.n * 100 : 0}%"></i></div>`}</button>`).join('')}
    ${nq || ed ? '' : `<label class="ad" style="cursor:pointer"><i style="${busy ? 'font:600 13px Plex;text-align:center;padding:8px' : ''}">${busy || ico('plus', 28)}</i><b>${busy ? 'اصبر شوي' : sec && sec !== NONE ? 'أضف هني' : 'أضف كتاب'}</b><input type="file" accept="application/pdf,.pdf" multiple data-ch="pickBook" ${busy ? 'disabled' : ''} style="position:absolute;width:1px;height:1px;opacity:0"></label>`}</div>${nq && !L.length ? '<div class="cd ls"><div class="emp">ما لقيت كتاب بهالاسم.</div></div>' : ''}</div>${act}` };
}
// كتب مرآة الكمال الي انضافت قبل لا يعرفها البرنامج خذت رقم ثاني (was)، فصار الكتاب مرتين: مرة بملفه ومرة «أضف ملفه».
// نجمعهم برقم واحد مع ملفه ومكانك فيه وعلاماته وتظليله وترتيبه. الملف ينتقل أول، وإذا ما انتقل ما نلمس شي
const WAS = Object.entries(BOOKS).flatMap(([id, b]) => (b.was || []).map(w => [w, id])); let joining = null;
export const join = () => joining ??= (async () => {
  await loaded;
  for (const [w, id] of WAS) {
    const o = S.get('mb/' + w), f = have.has(w) && (o || A.book(id)) ? await S.file('pdf/' + w) : null;
    if (f) { if (!have.has(id)) await S.saveFile('pdf/' + id, f); have.add(id); await S.dropFile('pdf/' + w); have.delete(w); }
    if (!o) continue;
    const c = S.get('mb/' + id) || A.card(id), own = !/لمن رام مصالح/.test(o.t || '') && o.t, at = p => S.list(p).filter(([k]) => k.split('/').includes(w));
    S.set('mb/' + id, { ...c, t: own || c.t, sec: c.sec || o.sec, br: c.br ?? o.br, at: o.at || c.at, seed: f || have.has(id) ? undefined : c.seed, ...(o.up && !c.up && { up: 1, src: w }), ...(o.sh && { sh: 1, src: w }), ...(o.r2 && { r2: 1, src: w }) }); S.set('gv/' + id, 1);
    if (S.get('b/' + w) && !S.get('b/' + id)) S.set('b/' + id, S.get('b/' + w)); S.del('b/' + w); if (S.get('last') === w) S.set('last', id);
    for (const p of ['bm/', 'hl/', 'idx/', 'rp/', 'ord/bm/']) for (const [k, v] of at(p)) { const n = p + k.split('/').map(x => x === w ? id : x).join('/'); if (S.get(n) == null) S.set(n, v); S.del(p + k); }
    const L = S.get('ord/books'); if (L?.includes(w)) S.set('ord/books', [...new Set(L.map(x => x === w ? id : x))]);
    for (const p of ['s/act/', 'o/act/']) for (const [k, v] of S.list(p)) { const a = v.v || v; if (a.b?.[0] === w) { const y = { ...a, b: [id, a.b[1]] }; S.set(p + k, v.v ? { ...v, v: y } : y); } }
    S.del('mb/' + w);
  }
})().catch(e => console.warn('join', e)).finally(() => { joining = null; });
const twice = () => WAS.some(([w]) => S.get('mb/' + w) || have.has(w));
// ملف كتاب انحذف من جهاز ثاني، أو كان واصل من حساب ثاني: ما له مكان بالقائمة، فينشال من الجهاز
async function tidy() { for (const id of [...have]) { const r = [S.rec('mb/' + id), S.rec('s/book/' + id)].filter(Boolean); if (!A.book(id) && r.length && r.every(x => x.v == null && Date.now() - x.t > 6e5)) { await S.dropFile('pdf/' + id); have.delete(id); } }
  for (const k of (await S.files()).map(String)) if (k.startsWith('part/')) { const id = k.split('/')[1]; if (!A.book(id) || have.has(id)) await S.dropFile(k); } }
export async function init(x) { render = x.render; await refresh(); if (twice()) await join(); S.on(k => { if (k === '*' && twice()) join().then(nudge); }); tidy().catch(e => console.warn('tidy', e)); x.route(/^\/lib$/, lib); const R = await import('./reader.js'); x.route(/^\/book\/([\w-]+)$/, (o, id) => R.reader(id, o)); }
