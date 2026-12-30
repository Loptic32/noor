// التنبيهات: كل شخص يختار أعماله وأوقاتها (rem/<عمل>)، ونحسب مواعيد ٣٠ يوم جاية ونرسلها للمخزن، وهو ينبه بوقتها والتطبيق مسكر
import * as S from './store.js'; import * as T from './time.js'; import * as A from './acts.js'; import * as Y from './sync.js'; import { MONTHS } from '../data/events.js'; import { H, BOX, go, note, dys } from './pages.js'; import { $, ico, esc, toast, sheet } from './ui.js';
export const can = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, inside = () => Y.cloud() && Y.bells && !!S.get('l/auth') && S.get('l/role') !== 'pending';
const ar = T.ar, GAP = 15, day0 = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, place = () => S.get('set/place', A.PLACE);
const get = id => { const r = S.get('rem/' + id) || {}; return { on: r.on ? 1 : 0, t: r.t || [], d: r.d || null }; }, night = a => (a.w === 'd' || a.w === 'k') && a.pt === 'n', free = a => 'gmpb'.includes(a.w) && !(a.wd && a.wd.length < 7);

// ---------- الأوقات: 'f' بعد الفجر بربع ساعة، 'm' بعد المغرب بربع ساعة، أو ساعة ثابتة '08:00'
function when(c, t) {
  const at = m => new Date(+c.slice(0, 4), +c.slice(5, 7) - 1, +c.slice(8), 0, m); if (t !== 'f' && t !== 'm') return at(+t.slice(0, 2) * 60 + +t.slice(3));
  const s = T.sun(c, place(), -at(720).getTimezoneOffset() / 60); return at(Math.round((t === 'f' ? s.fajr : s.maghrib) * 60) + GAP);
}
const clk = d => { const h = d.getHours(); return `${ar(h % 12 || 12)}:${ar(String(d.getMinutes()).padStart(2, '0'))} ${h < 4 ? 'الليل' : h < 12 ? 'الصبح' : h < 15 ? 'الظهر' : h < 18 ? 'العصر' : 'الليل'}`; };
const REL = { f: 'بعد الفجر بربع ساعة', m: 'بعد المغرب بربع ساعة' }, say = t => REL[t] || clk(when('2026-01-01', t)), order = L => [...L].sort((x, y) => when('2026-01-01', x) - when('2026-01-01', y));
const names = d => d.map(x => T.WD[x].slice(2)).join(' و');
const days = (a, r) => a.w === 'k' ? `كل ${night(a) ? 'ليلة ' : ''}${names(a.wd)}` : a.w === 'd' ? night(a) ? 'بليلتها' : 'بيومها' : (free(a) ? r.d : a.wd) ? `كل ${names(free(a) ? r.d : a.wd)}` : a.w === 'm' ? `كل يوم بشهر ${MONTHS[a.m]}` : 'كل يوم';

// ---------- المواعيد
// العمل يطلع بهالوقت؟ يرجع يومه ومكان عداده، عشان الي انقرا ما ينبه له مرة ثانية
function hit(a, r, c, x) {
  if (a.w === 'd' || a.w === 'k') { const D = night(a) && x.getHours() >= 12 ? T.add(c, 1) : c; return A.onDay(a, T.hijri(D)) && { day: night(a) ? T.add(D, -1) : D }; }
  const n = A.at(x); if (free(a) ? r.d && !r.d.includes(T.wday(c)) : !a.wd.includes(T.wday(n.day))) return; if (a.w === 'm' && n.cur.m !== a.m || a.mo && !a.mo.includes(n.cur.m)) return;
  return { day: a.w === 'm' ? A.dayFor(a, n) : n.day, h: n.cur, p: A.byPr(a) ? a.p && !a.p.includes(n.prayer) ? a.p.at(-1) : n.prayer : undefined, sl: a.sl ? a.sl.includes(A.slotNow(n)) ? A.slotNow(n) : a.sl[0] : undefined };
}
const done = (a, k) => { const s = A.state(a, k.day, k); return s.ok || s.month && s.d > 0; };
export function plan(span = 31) {
  const now = A.clock(), c0 = day0(now), today = A.today().day, out = [];
  for (const [id] of S.list('rem/')) {
    const r = get(id), a = A.act(id); if (!r.on || !a) continue; const run = a.st ? A.run(a, today).now : 0, read = a.st && done(a, { day: today, sl: a.sl?.[0] });
    for (let i = 0; i < span; i++) { const c = T.add(c0, i); for (const t of r.t) {
      const x = when(c, t); if (x <= now) continue; const k = hit(a, r, c, x); if (!k || done(a, k)) continue;
      const go = run > 1 && k.day === (read ? T.add(today, 1) : today); out.push({ id: `${id}.${c}`, due: +x, title: a.t, body: go ? `قريته ${dys(run)} ورا بعض، كمّلها اليوم.` : note(a), url: '/act/' + id });
    } }
  }
  return out.sort((x, y) => x.due - y.due).slice(0, 700);
}
// ---------- القفل: اسم العمل وكلامه ورابطه ينقفلون هني (AES-GCM)، والمخزن يعرف الوقت بس.
// المفتاح key/bell حق الشخص، ينتقل بين أجهزته مع المزامنة (Supabase)، وما يروح للمخزن ولا يدخل بالنسخة الاحتياطية
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function lockRows(rows) {
  let k = S.get('key/bell'); if (!k) S.set('key/bell', k = b64(crypto.getRandomValues(new Uint8Array(32)))); const key = await crypto.subtle.importKey('raw', raw(k), 'AES-GCM', false, ['encrypt']);
  return Promise.all(rows.map(async ({ due, ...x }) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(x)))), a = new Uint8Array(12 + c.length); a.set(iv); a.set(c, 12); return { due, c: b64(a) }; }));
}
let locks = null; const canLock = async () => locks ??= !!(await Y.bell()).c;   // المخزن القديم ما يعرف القفل
// يرسلها أي جهاز يتحدث، حتى الي ما يوصله تنبيه، فالي ينقرا بالآيباد ما ينبه له التليفون
let sent = null; export async function send() { if (!inside()) return; let rows = plan(), k = JSON.stringify(rows); while (new Blob([k]).size > 39e4) { rows = rows.slice(0, -50); k = JSON.stringify(rows); } const kk = k + (S.get('key/bell') || ''); if (kk === sent || sent === null && !rows.length && !S.list('rem/').length) return; try { let out = await canLock() ? await lockRows(rows) : rows; while (JSON.stringify(out).length > 39e4) out = out.slice(0, -50); await Y.bell({ rows: out }); sent = k + (S.get('key/bell') || ''); S.set('l/due', rows.slice(0, 80).map(x => [x.id, x.due])); } catch (e) { console.warn('plan', e); } }

// ---------- هالجهاز
// l/bell: يبيها شغالة بهالجهاز، وما تنشال إلا إذا سكرها هو بنفسه. l/push: عنوان الجهاز المسجل بالمخزن
// الإذن يقدر يسحبه الجهاز أو المتصفح بأي وقت (وأحياناً لحظة ويرجع)، فما نسكرها عنه: ننتظر الإذن يرجع ونسجله من يديد
export const state = () => !S.get('l/bell') ? 'off' : can() && Notification.permission === 'granted' ? 'on' : 'no';
const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
let code = 0; async function join(hello, again) {   // code: رد خدمة التنبيه على تنبيه التجربة (٢٠١ يعني استلمته)
 
  const k = raw((await Y.bell()).key), pm = (await navigator.serviceWorker.ready).pushManager; let s = await pm.getSubscription(); const old = s?.options?.applicationServerKey && new Uint8Array(s.options.applicationServerKey);
  if (s && again || old && (old.length !== k.length || old.some((x, i) => x !== k[i]))) { await s.unsubscribe(); s = null; } s ||= await pm.subscribe({ userVisibleOnly: true, applicationServerKey: k });
  const j = s.toJSON(), r = await Y.bell({ sub: { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, had: !again && S.get('l/push') === j.endpoint ? 1 : undefined, ...(hello && { hello: { title: 'نور', body: 'اشتغلت التنبيهات بهالجهاز.', url: '/set' } }) }); if (r.lost) { log('L'); return join(hello, 1); } if (hello) code = r.sent; S.set('l/push', j.endpoint); S.set('l/pushAt', Date.now());   // lost: كان مسجل وخدمة التنبيه لغته، فناخذ عنوان يديد
}
export async function enable() { if (await Notification.requestPermission() !== 'granted') return 'denied'; const t0 = Date.now(); await join(1); S.set('l/bell', 1); prove(t0); sent = null; await send(); return 'ok'; }
export async function disable(out) { const e = S.get('l/push'); S.del('l/push'); if (!out) S.del('l/bell');   // out: طلع من حسابه، فترجع لمن يدخل
  try { if (e) await Y.bell({ off: e }); await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe(); } catch (x) { console.warn(x); } }
// مع كل مزامنة: إذا المتصفح بدل عنوانه نسجله، وكل ساعة (والبرنامج مفتوح) نتأكد إن المخزن للحين يعرفه. وإذا الجهاز مانعها نقول له مرة باليوم
let bad = 0; async function check() {
  const st = state(); if (st === 'off' || !can() || !inside()) return; missed(); if (Date.now() < bad) return;
  if (st === 'no') { log('P-' + Notification.permission); if (Date.now() - S.get('l/told', 0) > 864e5 && document.visibilityState === 'visible') { S.set('l/told', Date.now()); toast('الجهاز سكّر التنبيهات', 'شغّلها', () => start()); } return; }
  try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (!s && S.get('l/push')) log('N'); if (!s || s.endpoint !== S.get('l/push') || Date.now() - S.get('l/pushAt', 0) > 36e5) await join(); } catch (e) { console.warn(e); log('F-' + (e.status || e.name)); bad = Date.now() + 3e5; }
}
// تنبيه التجربة: ننتظر عامل الخدمة يقول وصله (l/got). 1 وصل، 0 وصل والجهاز رفض يطلعه، -1 ما وصل، وفاضي ما انجرب
export const works = () => { const g = S.get('l/got'), p = S.get('l/proof'), m = S.get('l/miss', 0); if (m && !(g?.at >= m)) return -1; return g && (!p || g.at >= p.t0) ? g.e ? 0 : 1 : p?.ok; };
export const last = () => { const g = S.get('l/got'); if (!g || g.e) return ''; const d = new Date(g.at), n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(g.at).setHours(0, 0, 0, 0)) / 864e5); return `${n < 1 ? 'اليوم' : n === 1 ? 'أمس' : `قبل ${dys(n)}`} ${clk(d)}`; };
// سجل صغير بالجهاز نفسه، يطلع بصفحة الحل عشان نعرف وين وقف: W وصل، M فات وقته وما وصل، P الجهاز سحب الإذن، N المتصفح شال التسجيل، L خدمة التنبيه لغته، F ما قدر يسجل
const log = (c, at = Date.now()) => { const L = S.get('l/log', []); if (L.at(-1)?.[1] !== c || at - L.at(-1)[0] > 36e5) S.set('l/log', [...L, [at, c]].slice(-16)); };
const diary = () => [...S.get('l/log', []), ...(S.get('l/got')?.L || []).map(t => [t, 'W'])].sort((a, b) => a[0] - b[0]).slice(-10).map(([t, c]) => { const d = new Date(t), z = n => String(n).padStart(2, '0'); return `${z(d.getDate())}/${z(d.getMonth() + 1)} ${z(d.getHours())}:${z(d.getMinutes())} ${esc(c)}`; }).join('<br>');
// موعد فات من ٥ دقايق وما وصل لهالجهاز، والعمل للحين ما انقرا
function missed() {
  const L = S.get('l/got')?.L || [], from = Math.max(S.get('l/miss', 0), S.get('l/proof')?.t0 || 0); for (const [id, due] of S.get('l/due', [])) {
    if (due <= from || due > Date.now() - 3e5 || L.some(t => t > due - 6e4)) continue; const i = id.lastIndexOf('.'), a = A.act(id.slice(0, i)), r = get(id.slice(0, i)), k = a && r.on && hit(a, r, id.slice(i + 1), new Date(due)); if (k && !done(a, k)) { log('M', due); S.set('l/miss', due); }
  }
}
let turn = 0; async function prove(t0) {
  const me = ++turn; let g; for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 500)); if (me !== turn || state() !== 'on') return; g = S.get('l/got'); if (g?.at >= t0) break; g = null; }
  const ok = !g ? -1 : g.e ? 0 : 1; S.set('l/miss', 0); S.set('l/proof', { ok, t0, code, e: g?.e }); redraw(); if (ok === 1) toast('وصل التنبيه لهالجهاز', 'ما شفته؟', () => help(1)); else toast('تنبيه التجربة ما وصل', 'شنو الحل', () => help());
}
const phone = navigator.standalone === undefined;
export async function help(hid) {
  const x = S.get('l/proof', {}), got = hid || x.ok === 0, li = L => L.map((t, i) => `${ar(i + 1)}. ${t}`).join('<br>'); if (await sheet(`<h3>${got ? 'التنبيه وصل، والجهاز ما طلّعه' : works() === 1 ? 'ما توصلك التنبيهات؟' : 'التنبيه انرسل، وما وصل لجهازك'}</h3><p>${!phone ? li(['الإعدادات، «الإشعارات»، «نور»: شغّل «السماح بالإشعارات» و«الأصوات».', 'سكّر «التركيز» و«عدم الإزعاج».', 'إذا ما ضبط: احذف نور من الشاشة، وضيفه مرة ثانية من سفاري.']) : got ? li(['إعدادات الجهاز، «الإشعارات»، «إشعارات التطبيقات»: شغّل نور، وشغّل كروم بعد.', 'سكّر «عدم الإزعاج» و«الأوضاع».', 'إعدادات كروم، «الإشعارات»: شغّل كل الي فيها.']) : li(['إعدادات الجهاز، «البطارية»، «حدود الاستخدام في الخلفية»: شيل كروم ونور من التطبيقات النايمة، وحطهم مع الي ما تنام أبداً.', 'إعدادات الجهاز، «التطبيقات»، «كروم»، «البطارية»: اختار «غير مقيد». ونفس الشي حق نور.', 'سكّر «توفير الطاقة»، والـ VPN أو مانع الإعلانات إذا عندك.', 'سكّر كروم ونور وافتحهم، وجرب مرة ثانية.'])}</p><p>الرمز حق المساعدة: <b dir="ltr">${got ? 'B' : 'A'}-${esc(x.code || 0)}${x.e ? ' ' + esc(x.e.slice(0, 60)) : ''}<br>${diary()}</b></p><div class="shr"><button class="go" data-v="1">جرّب مرة ثانية</button><button class="go soft" data-v="">تمام</button></div>`)) test();
}
export async function test() { toast('انرسل تنبيه تجربة، انتظر شوي'); const t0 = Date.now(); try { await join(1); await prove(t0); } catch (e) { console.warn(e); S.set('l/proof', { ok: -1, t0, code: e.name === 'Err' ? e.status : e.name }); redraw(); toast('ما قدر يسجل الجهاز', 'شنو الحل', () => help()); } }
let redraw = () => {}; export const onProof = f => { redraw = f; };
// الإذن مسكر من الجهاز نفسه، والبرنامج ما يقدر يفتحه
const BLOCK = () => `<h3>الجهاز مانع التنبيهات</h3>${phone ? '<p>اضغط ضغطة طويلة على أيقونة نور، وبعدها «معلومات التطبيق»، وبعدها «الإشعارات» وشغّلها. وإذا فاتح نور من المتصفح: من العلامة الي يم العنوان فوق، «الأذونات».</p><p>وبالسامسونج بعد: الإعدادات، البطارية، «حدود الاستخدام في الخلفية»، وحط نور والمتصفح مع «التطبيقات التي لا تدخل في وضع السكون أبداً».</p>' : '<p>افتح إعدادات الجهاز، «الإشعارات»، «نور»، وشغّل «السماح بالإشعارات».</p>'}<div class="shr"><button class="go" data-v="">تمام</button></div>`;
export async function start() {
  if (!inside()) { toast('سجل دخولك أول، وبعدها شغّل التنبيهات', 'الإعدادات', () => go('/set')); return false; } if (state() === 'on' && S.get('l/push')) return true;
  if (!can()) { await sheet(navigator.standalone === undefined ? '<h3>التنبيهات ما تشتغل هني</h3><p>هالمتصفح ما يدعمها. افتح نور من كروم وجرب.</p><div class="shr"><button class="go" data-v="">تمام</button></div>' : '<h3>أضف نور للشاشة الرئيسية أول</h3><p>بالآيباد والآيفون التنبيهات تشتغل من التطبيق المضاف بس: اضغط زر المشاركة بسفاري، واختار «إضافة إلى الشاشة الرئيسية»، وافتح نور من هناك.</p><div class="shr"><button class="go" data-v="">تمام</button></div>'); return false; }
  try { if (await enable() === 'ok') { toast('اشتغلت التنبيهات بهالجهاز'); return true; } await sheet(BLOCK()); return false; } catch (e) { console.warn(e); toast('ما اشتغلت، جرب مرة ثانية'); return false; }
}

// ---------- الشكل
const sw = (on, d, l) => `<button class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}" aria-label="${l}" ${d}></button>`, put = (id, r) => { S.set('rem/' + id, r); setTimeout(send, 300); };
BOX.bell = a => {
  if (!Y.bells || !'gmdkpb'.includes(a.w)) return ''; const r = get(a.id), d = `data-id="${a.id}"`, off = r.on && inside() && state() !== 'on';
  return `<div class="cd ls bell"><div class="srw">${ico('bell', 23)}<div class="tx"><b>نبهني</b><small>${r.on ? days(a, r) : 'يوصلك تنبيه والتطبيق مسكر'}</small></div>${sw(r.on, `data-do="belOn" ${d}`, 'نبهني')}</div>${!r.on ? '' : `${off ? `<div class="srw"><div class="tx"><b>${state() === 'no' ? 'الجهاز مانعها' : 'مسكرة بهالجهاز'}</b><small>${state() === 'no' ? 'اضغط «شغّلها» ونقول لك شلون' : 'التنبيه يوصل للجهاز الي شغلتها فيه بس'}</small></div><button class="pl" data-do="pushSw">شغّلها</button></div>` : ''}${r.t.map((t, i) => `<div class="srw"><button class="tx" data-do="belAt" ${d} data-i="${i}"><b>${say(t)}</b></button><button class="bx" data-do="belDel" ${d} data-i="${i}" aria-label="شيل ${say(t)}">${ico('x', 18, 2)}</button></div>`).join('')}<button class="more" data-do="belAt" ${d}>أضف وقت ثاني</button>${free(a) ? `<div class="ch g7" role="group" aria-label="الأيام">${T.WD.map((w, i) => `<button class="${!r.d || r.d.includes(i) ? 'on' : ''}" data-do="belDay" ${d} data-d="${i}" aria-pressed="${!r.d || r.d.includes(i)}">${w.slice(2)}</button>`).join('')}</div>` : ''}${r.t.length > 1 ? '<p>لمن تعلّم إنك سويته، الباجي ما ينبهونك.</p>' : ''}`}</div>`;
};
export const list = () => S.list('rem/').map(([id]) => [A.act(id), get(id)]).filter(x => x[0] && x[1].t.length).map(([a, r]) => `<div class="srw"><button class="tx" data-go="/act/${a.id}"><b>${esc(a.t)}</b><small>${days(a, r)}، ${r.t.map(say).join('، ')}</small></button>${sw(r.on, `data-do="belOn" data-id="${a.id}"`, esc(a.t))}</div>`).join('');
async function ask(a, t) {
  // الساعة المقترحة: آخر وقت حاطه وبعده بساعة، أو ٨ الصبح (و٩ الليل حق أعمال الليالي)
  const k = night(a) ? 'm' : 'f', c = day0(A.clock()), was = get(a.id).t.filter(x => !REL[x]).at(-1); if (!t || REL[t]) t = was ? String((+was.slice(0, 2) + 1) % 24).padStart(2, '0') + was.slice(2) : night(a) || a.sl?.join() === 'n' ? '21:00' : '08:00'; return sheet(`<h3>متى ينبهك؟</h3><input class="big" type="time" value="${t}" aria-label="الوقت"><div class="shr"><button class="go" data-ok>احفظ</button><button class="go soft" data-v="${k}">${REL[k]}<small>${clk(when(c, k))} اليوم</small></button></div>`, (d, close) => { const i = $('input', d); $('[data-ok]', d).onclick = () => /^\d\d:\d\d/.test(i.value) ? close(i.value.slice(0, 5)) : (i.focus(), i.showPicker?.()); });
}
const okT = t => t && (REL[t] || /^\d\d:\d\d$/.test(t)) ? t : '';
H.belOn = async e => { const id = e.dataset.id, a = A.act(id), r = get(id); if (r.on) { put(id, { ...r, on: 0 }); return toast('سكرت تنبيهه'); } if (!await start()) return; if (!r.t.length) { const t = okT(await ask(a)); if (!t) return; r.t = [t]; } put(id, { ...r, on: 1 }); toast(`بينبهك ${days(a, r)}، ${r.t.map(say).join('، ')}`); };
H.belAt = async e => { const id = e.dataset.id, r = get(id), i = e.dataset.i, t = okT(await ask(A.act(id), r.t[i])); if (!t) return; const L = r.t.filter((x, j) => String(j) !== i); if (L.includes(t)) return toast('هالوقت موجود'); put(id, { ...r, t: order([...L, t]) }); };
H.belDel = e => { const id = e.dataset.id, r = get(id), L = r.t.filter((x, j) => j !== +e.dataset.i); if (L.length) put(id, { ...r, t: L }); else { S.del('rem/' + id); setTimeout(send, 300); toast('انشال التنبيه', 'تراجع', () => put(id, r)); } };
// كل الأيام مختارة؟ الضغطة تخلي هاليوم بس. وبعدها كل ضغطة تزيد يوم أو تشيله
H.belDay = e => { const id = e.dataset.id, r = get(id), d = +e.dataset.d, L = !r.d ? [d] : r.d.includes(d) ? r.d.filter(x => x !== d) : [...r.d, d].sort(); put(id, { ...r, d: L.length && L.length < 7 ? L : null }); };
export function init() { if (S.get('l/push') && !S.rec('l/bell')?.v) S.set('l/bell', 1); Y.setPlans(async () => { await check(); send(); }); }
