// النسخة الاحتياطية: كل شهر وحدة تنحفظ بروحها بمخزن Cloudflare (آخر ٤)، وتنزل كملف، وترجع
import * as S from './store.js'; import * as T from './time.js'; import * as A from './acts.js'; import * as Y from './sync.js'; import { H } from './pages.js'; import { $, ico, esc, star, toast, sheet, confirmBox } from './ui.js';
let redraw = () => {}; const now = () => new Date(), day = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, DAY = /^\d{4}-\d\d-\d\d$/;

// ---------- المحتوى
// rows: كل الي عند الشخص مثل ما هو. own: أعمال صاحب البرنامج وترتيبه وتثبيته مثل ما يشوفها هو، حتى الي وصّلها للباجي (مكانها s/).
// keep: كتبه وبداية الشهر، ما ترجع إلا إذا ما كانت موجودة أصلاً، لأنها مربوطة بملفات وبحسابات ثانية. وl/ حق الجهاز نفسه ما تدخل
const OWN = /^(act|ord|pin)\//, KEEP = /^(mb|gv)\//, SECRET = /^key\//, boss = () => S.get('l/role') !== 'member' && S.get('l/role') !== 'pending', mineKeys = () => new Set(S.all().filter(r => S.isOwners(r.k) && OWN.test(r.k.slice(2))).map(r => r.k.slice(2)));
export function snap() {
  const o = { app: 'noor', v: 1, at: Date.now(), u: S.get('l/uid') || '', rows: {}, own: {}, mine: [], keep: {} };
  for (const { k, v } of S.all()) { if (v == null || S.isLocal(k) || SECRET.test(k)) continue; if (S.isOwners(k)) { if (boss() && k.startsWith('s/') && !OWN.test(k.slice(2)) && !/^s\/(lib|book)\//.test(k)) o.keep[k] = v; } else (KEEP.test(k) ? o.keep : o.rows)[k] = v; }
  if (boss()) for (const k of mineKeys()) { const v = A.own(k); if (v != null) o.own[k] = v; if (S.get('o/' + k)?.own) o.mine.push(k); } return o;
}
// السحابة تغير ترتيب الخانات، فنقارن المحتوى نفسه
const norm = v => JSON.stringify(v ?? null, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort((a, b) => a[0] < b[0] ? -1 : 1)) : x), same = (a, b) => norm(a) === norm(b);
// يرجع كل شي مثل ما كان: الي تغير يتعدل، والي انضاف بعدها ينشال، والي انمسح يرجع. والباجين ما يوصلهم شي
export function put(o) {
  for (const { k, v } of S.all()) if (v != null && !S.isLocal(k) && !S.isOwners(k) && !KEEP.test(k) && !SECRET.test(k) && !(k in o.rows)) S.del(k);
  for (const k in o.rows) if (!S.isLocal(k) && !S.isOwners(k) && !KEEP.test(k) && !SECRET.test(k) && !same(S.get(k), o.rows[k])) S.set(k, o.rows[k]);
  if (boss()) for (const k of new Set([...mineKeys(), ...Object.keys(o.own)])) { if (!OWN.test(k)) continue; const v = o.own[k] ?? null, s = S.get('s/' + k); if (!same(A.own(k), v)) A.setOwn(k, same(s, v) ? s ?? null : v); const d = S.get('o/' + k); if (d && !d.own && o.mine.includes(k)) S.set('o/' + k, { ...d, own: 1 }); }
  for (const k in o.keep) if (!S.rec(k) && (KEEP.test(k) || boss() && k.startsWith('s/'))) S.set(k, o.keep[k]);
}
const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
export function read(t) { let o; try { o = JSON.parse(t); } catch { return null; } if (!obj(o) || o.app !== 'noor' || o.v !== 1 || !obj(o.rows) || !Object.keys(o.rows).length || !(o.at > 0)) return null; for (const k of ['own', 'keep']) if (!obj(o[k])) o[k] = {}; if (!Array.isArray(o.mine)) o.mine = []; for (const k in o.rows) if (k.length > 200 || k.startsWith('c/') && typeof o.rows[k] !== 'number') delete o.rows[k]; return o; }
const zip = async s => { const b = new Blob([s]); return window.CompressionStream ? new Response(b.stream().pipeThrough(new CompressionStream('gzip'))).blob() : b; }, unzip = async b => { const [x, y] = new Uint8Array(await b.slice(0, 2).arrayBuffer()); return x === 31 && y === 139 ? new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).text() : b.text(); };

// ---------- الشهرية: بعد كل مزامنة كاملة، إذا هالشهر ما له نسخة
const on = () => Y.bells && !!S.get('l/auth') && S.get('l/role') && S.get('l/role') !== 'pending', days = () => S.get('l/bks', []); let wait = 0, busy = false;
async function monthly() {
  const d = day(now()), has = L => L.some(x => x.slice(0, 7) === d.slice(0, 7)); if (busy || !on() || Date.now() < wait || has(days())) return; busy = true;
  try { let L = await Y.copies(); const o = snap(); if (!has(L) && Object.keys(o.rows).length + Object.keys(o.own).length) L = await Y.copies(d, await zip(JSON.stringify(o))); S.set('l/bks', L); redraw(); } catch (e) { console.warn('backup', e); wait = Date.now() + 36e5; } finally { busy = false; }
}

// ---------- الشكل
const g = (d, y) => { const [Y0, m, n] = d.split('-').map(Number); return `${T.ar(n)} ${T.GM[m - 1]}${y ? ' ' + T.ar(Y0) : ''}`; };
export const card = () => {
  const L = days(), n = L.length; return `<div class="cd ls"><div class="srw">${ico('check', 23)}<div class="tx"><b>تنحفظ بروحها أول كل شهر</b><small>${!on() ? 'تشتغل بعد ما تسجل حسابك.' : n ? `آخر نسخة: ${T.gtext(L.at(-1), false)}` : 'أول نسخة تنحفظ بعد شوي.'}</small></div></div><button class="srw" data-do="bkGet">${ico('share', 23)}<div class="tx"><b>نزّل نسخة</b><small>ملف يتحفظ بجهازك</small></div>${ico('left', 17, 2)}</button><button class="srw" data-do="bkBack">${ico('cal', 23)}<div class="tx"><b>رجّع نسخة</b><small>${on() && n ? `عندك ${n === 1 ? 'نسخة وحدة' : n === 2 ? 'نسختين' : `${T.ar(n)} نسخ`}` : 'من ملف عندك'}</small></div>${ico('left', 17, 2)}</button></div>`;
};
H.bkGet = async () => {
  const f = new File([JSON.stringify(snap())], `noor-${day(now())}.json`, { type: 'application/json' });
  // بالآيفون والآيباد التطبيق المضاف ما ينزل ملفات، فيطلع زر المشاركة: «حفظ في الملفات»
  if (navigator.standalone !== undefined && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); toast('انحفظت النسخة'); } catch (e) { if (e.name !== 'AbortError') toast('ما انحفظت، جرب مرة ثانية'); } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast(`نزلت النسخة: ${f.name}`);
};
const UNDO = 'bk/undo', pick = () => new Promise(r => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.oncancel = () => r(null); i.onchange = () => r(i.files[0] || null); i.click(); });
H.bkBack = async () => {
  let L = days(); if (on() && navigator.onLine) try { L = await Y.copies(); S.set('l/bks', L); } catch (e) { console.warn(e); } if (!on()) L = [];
  const u = await S.file(UNDO).catch(() => null), un = u && Date.now() - u.at < 6048e5;
  const row = (v, on, b, s) => `<button class="mrow" data-v="${v}">${star(28, on)}<b>${b}</b><span>${s}</span></button>`, v = await sheet(`<h3>أي نسخة ترجع؟</h3><div class="ixl">${un ? row('undo', 0, 'قبل آخر ترجيع', T.gtext(day(new Date(u.at)), false)) : ''}${[...L].reverse().map((d, i) => row(d, i === 0, g(d, 1), T.htext(T.hijri(d)))).join('')}</div>${L.length || un ? '' : '<p>ما عندك نسخ محفوظة للحين.</p>'}<div class="shr"><button class="go soft" data-v="f">من ملف عندك</button></div>`); if (!v) return;
  let o; if (v === 'undo') return apply(u.o, 'مثل ما كان'); if (v === 'f') { const f = await pick(); if (!f) return; o = f.size < 5e7 ? read(await f.text()) : null; if (!o) return toast('هالملف مو نسخة من نور'); } else { toast('قاعد يجيب النسخة'); try { o = read(await unzip(await Y.copies(v))); } catch (e) { console.warn(e); } if (!o) return toast(navigator.onLine ? 'ما قدر يجيبها، جرب مرة ثانية' : 'ما في نت'); }
  const name = `نسخة ${g(day(new Date(o.at)))}`, other = o.u && S.get('l/uid') && o.u !== S.get('l/uid');
  if (!await confirmBox(`ترجع ${name}؟`, `${other ? 'انتبه: هالنسخة من حساب ثاني. ' : ''}أعمالك وعداداتك ترجع مثل ما كانت بذاك اليوم، والي سويته بعده يروح. كتبك ما تتغير${S.get('l/role') === 'owner' && S.get('l/members', []).length > 1 ? '، والباجين ما يوصلهم شي' : ''}. وتقدر تتراجع على طول.`, 'رجّعها', 1)) return;
  await Y.sync().catch(() => {}); const was = snap(); await S.saveFile(UNDO, { at: Date.now(), o: was }).catch(() => {}); await apply(o, `رجعت ${name}`, was);
};
async function apply(o, say, was) { put(o); await S.flush(); if (!was) await S.dropFile(UNDO).catch(() => {}); redraw(); toast(say, was && 'تراجع', () => apply(was, 'رجع مثل ما كان')); Y.sync(); }
export function init(x) { redraw = () => location.hash === '#/set' && x.render(); Y.setPlans(monthly); }
