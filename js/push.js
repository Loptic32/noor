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
// يرسلها أي جهاز يتحدث، حتى الي ما يوصله تنبيه، فالي ينقرا بالآيباد ما ينبه له التليفون
let sent = null; export async function send() { if (!inside()) return; let rows = plan(), k = JSON.stringify(rows); while (new Blob([k]).size > 39e4) { rows = rows.slice(0, -50); k = JSON.stringify(rows); } if (k === sent || sent === null && !rows.length && !S.list('rem/').length) return; try { await Y.bell({ rows }); sent = k; } catch (e) { console.warn('plan', e); } }

// ---------- هالجهاز
// l/bell: يبيها شغالة بهالجهاز، وما تنشال إلا إذا سكرها هو بنفسه. l/push: عنوان الجهاز المسجل بالمخزن
// الإذن يقدر يسحبه الجهاز أو المتصفح بأي وقت (وأحياناً لحظة ويرجع)، فما نسكرها عنه: ننتظر الإذن يرجع ونسجله من يديد
export const state = () => !S.get('l/bell') ? 'off' : can() && Notification.permission === 'granted' ? 'on' : 'no';
const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function join(hello, again) {
  const k = raw((await Y.bell()).key), pm = (await navigator.serviceWorker.ready).pushManager; let s = await pm.getSubscription(); const old = s?.options?.applicationServerKey && new Uint8Array(s.options.applicationServerKey);
  if (s && again || old && (old.length !== k.length || old.some((x, i) => x !== k[i]))) { await s.unsubscribe(); s = null; } s ||= await pm.subscribe({ userVisibleOnly: true, applicationServerKey: k });
  const j = s.toJSON(), r = await Y.bell({ sub: { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, had: !again && S.get('l/push') === j.endpoint ? 1 : undefined, ...(hello && { hello: { title: 'نور', body: 'اشتغلت التنبيهات بهالجهاز.', url: '/set' } }) }); if (r.lost) return join(hello, 1); S.set('l/push', j.endpoint); S.set('l/pushAt', Date.now());   // lost: كان مسجل وخدمة التنبيه لغته، فناخذ عنوان يديد
}
export async function enable() { if (await Notification.requestPermission() !== 'granted') return 'denied'; await join(1); S.set('l/bell', 1); sent = null; await send(); return 'ok'; }
export async function disable(out) { const e = S.get('l/push'); S.del('l/push'); if (!out) S.del('l/bell');   // out: طلع من حسابه، فترجع لمن يدخل
  try { if (e) await Y.bell({ off: e }); await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe(); } catch (x) { console.warn(x); } }
// مع كل مزامنة: إذا المتصفح بدل عنوانه نسجله، ومرتين باليوم نتأكد إن المخزن للحين يعرفه. وإذا الجهاز مانعها نقول له مرة باليوم
let bad = 0; async function check() {
  const st = state(); if (st === 'off' || !can() || !inside() || Date.now() < bad) return;
  if (st === 'no') { if (Date.now() - S.get('l/told', 0) > 864e5 && document.visibilityState === 'visible') { S.set('l/told', Date.now()); toast('الجهاز سكّر التنبيهات', 'شغّلها', () => start()); } return; }
  try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (!s || s.endpoint !== S.get('l/push') || Date.now() - S.get('l/pushAt', 0) > 432e5) await join(); } catch (e) { console.warn(e); bad = Date.now() + 3e5; }
}
// الإذن مسكر من الجهاز نفسه، والبرنامج ما يقدر يفتحه
const BLOCK = () => `<h3>الجهاز مانع التنبيهات</h3>${navigator.standalone === undefined ? '<p>اضغط ضغطة طويلة على أيقونة نور، وبعدها «معلومات التطبيق»، وبعدها «الإشعارات» وشغّلها. وإذا فاتح نور من المتصفح: من العلامة الي يم العنوان فوق، «الأذونات».</p><p>وبالسامسونج بعد: الإعدادات، البطارية، «حدود الاستخدام في الخلفية»، وحط نور والمتصفح مع «التطبيقات التي لا تدخل في وضع السكون أبداً».</p>' : '<p>افتح إعدادات الجهاز، «الإشعارات»، «نور»، وشغّل «السماح بالإشعارات».</p>'}<div class="shr"><button class="go" data-v="">تمام</button></div>`;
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
