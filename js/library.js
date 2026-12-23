// الكتب: رفع، تعرّف، وقائمة
import * as S from './store.js'; import * as A from './acts.js'; import { ar } from './time.js'; import { BOOKS } from '../data/books.js'; import { H, top, go, owner } from './pages.js'; import { esc, $, ico, toast, confirmBox, askText } from './ui.js'; import { openPdf, draw } from './pdf.js';
let have = new Set(), ed = false, busy = '', render = () => {}, cloud = null; export const setCloud = c => { cloud = c; };
export const refresh = async () => { have = new Set((await S.files()).map(k => String(k).replace('pdf/', ''))); };
export const hasFile = id => have.has(id);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async b => hex(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()));
export async function identify(f) { const h = (await sha(f.slice(0, 65536))).slice(0, 16); for (const [k, b] of Object.entries(BOOKS)) if (b.h === h && b.size === f.size) return { id: k, t: b.t, h }; const u = await sha(new Blob([f.slice(0, 65536), f.slice(-65536), String(f.size)]));               // أول الملف وآخره وحجمه، عشان ما يختلط كتابين
  return { id: 'b' + u.slice(0, 12), t: f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || 'كتاب', h }; }

export async function addBook(f, quiet) {
  const { id, t, h } = await identify(f), old = A.book(id); let doc; try { doc = await openPdf(f); } catch (e) { console.warn(e); throw new Error(e?.name === 'PasswordException' ? 'الملف عليه باسوورد' : 'الملف مو PDF صحيح'); }
  let cv = old?.cv; if (!cv) { const p = await doc.getPage(1), v = p.getViewport({ scale: 1 }), { c } = await draw(p, 640 / v.width), o = document.createElement('canvas'); o.width = 212; o.height = 304; const r = Math.max(212 / c.width, 304 / c.height), x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, 212, 304); x.drawImage(c, (212 - c.width * r) / 2, (304 - c.height * r) / 2, c.width * r, c.height * r); cv = o.toDataURL('image/jpeg', .8); }
  const n = doc.numPages; await doc.loadingTask?.destroy?.(); await S.saveFile('pdf/' + id, f); have.add(id); if (!old) S.set((owner() ? 's/book/' : 'mb/') + id, { t, n, cv, size: f.size, h, at: Date.now() }); if (!quiet) cloud?.upload?.(); return id;
}
H.pickBook = async e => {
  const fs = [...e.files]; e.value = ''; for (const [i, f] of fs.entries()) { busy = fs.length > 1 ? `كتاب ${ar(i + 1)} من ${ar(fs.length)}` : 'لحظة'; render(); try { const id = await addBook(f); toast(`انضاف ${A.book(id).t}`); } catch (x) { console.warn(x); toast(x?.name === 'QuotaExceededError' ? 'المساحة بالجهاز ما تكفي' : x.message || 'ما انفتح الملف'); } } busy = ''; render();
};
H.libEd = () => { ed = !ed; render(); };
H.bkRen = async e => { const k = e.dataset.k, b = S.get(k), v = await askText('اسم الكتاب', '', b.t); if (v) S.set(k, { ...b, t: v }); };
H.bkDel = async e => { const k = e.dataset.k, id = k.split('/').pop(), b = S.get(k); if (!await confirmBox('تحذف الكتاب؟', `«${b.t}» ينشال من كل الأجهزة. مكانك والتظليل والعلامات تبقى محفوظة إذا رفعته مرة ثانية.`, 'احذف', 1)) return; S.del(k); await S.dropFile('pdf/' + id); have.delete(id); if (S.get('last') === id) S.del('last'); cloud?.remove?.(id, k.startsWith('mb/')); render(); };
H.bkOpen = async e => { const id = e.dataset.id; if (have.has(id)) return go('/book/' + id); const bk = A.book(id); if (cloud?.ready?.() && !bk.up) return toast(bk.big ? 'هالكتاب أكبر من ٥٠ ميجا. ارفعه هني بنفسك ويكمل من نفس مكانك' : 'الكتاب ما خلص رفعه من الجهاز الثاني. افتح نور هناك والنت شغال'); if (cloud?.ready?.()) { busy = 'قاعد ينزل'; render(); try { await cloud.download(id, p => { busy = `قاعد ينزل ${ar(p)}٪`; render(); }); have.add(id); busy = ''; render(); go('/book/' + id); } catch (x) { console.warn(x); busy = ''; render(); toast('ما نزل الكتاب، تأكد من النت'); } return; } toast('الكتاب مو بهالجهاز. ارفعه هني ويكمل من نفس مكانك'); };

export function lib() {
  const day = A.today().day, L = A.books().map(([k, id, b]) => ({ k, id, b, pos: S.get('b/' + id), t: S.rec('b/' + id)?.t || 0 })).sort((a, b) => b.t - a.t || (a.b.at || 0) - (b.b.at || 0)), n = A.pagesOn(day);
  const mine = k => owner() || !k.startsWith('s/');
  return { nav: 1, html: top('الكتب', L.length ? `<button data-do="libEd" aria-pressed="${ed}" aria-label="عدّل الكتب">${ico(ed ? 'check' : 'pen', 22)}</button>` : '') + `<div class="ct"><button class="cd pd" data-go="/log"><div>${ico('book', 22)}<span>قريت اليوم</span></div><b>${ar(n)} ${n > 2 && n < 11 ? 'صفحات' : 'صفحة'}</b></button><div class="lg">${L.map(({ k, id, b, pos }) => `<div><button data-do="bkOpen" data-id="${id}" style="display:block;width:100%;text-align:right">${b.cv ? `<img class="${have.has(id) ? '' : 'off'}" src="${b.cv}" alt="">` : `<div class="nc">${ico('book', 30)}</div>`}<b>${esc(b.t)}</b><small>${!have.has(id) ? 'مو بهالجهاز' : cloud?.waiting?.(k, b) ? 'قاعد ينرفع' : pos ? `ص ${ar(pos.p)} من ${ar(b.n)}` : `${ar(b.n)} صفحة`}</small><div class="br"><i style="width:${pos ? pos.p / b.n * 100 : 0}%"></i></div></button>${ed && mine(k) ? `<div class="mv" style="margin:4px 0 0;justify-content:space-between"><button data-do="bkRen" data-k="${k}" aria-label="غيّر الاسم">${ico('pen', 19)}</button><button class="dl" data-do="bkDel" data-k="${k}" aria-label="احذف">${ico('trash', 19)}</button></div>` : ''}</div>`).join('')}
    <label class="ad" style="cursor:pointer"><i style="${busy ? 'font:600 13px Plex;text-align:center;padding:8px' : ''}">${busy || ico('plus', 28)}</i><b>${busy ? 'اصبر شوي' : 'أضف كتاب'}</b><input type="file" accept="application/pdf,.pdf" multiple data-ch="pickBook" ${busy ? 'disabled' : ''} style="position:absolute;width:1px;height:1px;opacity:0"></label></div></div>` };
}
export async function init(x) { render = x.render; await refresh(); x.route(/^\/lib$/, lib); const R = await import('./reader.js'); x.route(/^\/book\/([\w-]+)$/, (o, id) => R.reader(id, o)); }
