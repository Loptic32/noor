// التنبيهات: نحسب مواعيد ٣٠ يوم جاية ونرسلها للخادم، وهو يرسلها بوقتها حتى لو التطبيق مسكر
import * as S from './store.js'; import * as T from './time.js'; import * as A from './acts.js'; import { MONTHS } from '../data/events.js'; import { CFG } from './config.js'; import { rpc, setPlans } from './sync.js';
export const REM = { m: { on: 1, at: '08:00' }, n: { on: 1, at: '21:00' }, s: { on: 1 }, b: { on: 1 } };
export const rem = () => { const o = S.get('set/rem', {}); return Object.fromEntries(Object.entries(REM).map(([k, v]) => [k, { ...v, ...o[k] }])); };
export const can = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const iso = (d, h) => { const x = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8), 0, Math.round(h * 60)); return x.toISOString(); }, hr = s => +s.slice(0, 2) + +s.slice(3) / 60;
export function plan(days = 30, owner = S.get('l/role') === 'owner') {
  const r = rem(), n = A.today(), pl = S.get('set/place', A.PLACE), tz = -new Date().getTimezoneOffset() / 60, out = [], names = l => l.slice(0, 3).map(a => a.t).join('، ') + (l.length > 3 ? ` و${T.ar(l.length - 3)} غيرهم` : '');
  for (let i = 0; i < days; i++) {
    const d = T.add(n.day, i), h = T.hijri(d), nx = T.add(d, 1), hn = T.hijri(nx), s = T.sun(d, pl, tz);
    if (r.m.on) { const g = A.general(d, 'm').filter(a => a.sl?.includes('m') || !a.sl); if (g.length) out.push({ id: 'm' + d, due: iso(d, hr(r.m.at)), title: 'أذكار الصبح', body: names(g), url: '/' }); }
    if (r.n.on) { const g = A.general(d, 'n').filter(a => a.sl?.includes('n')); if (g.length) out.push({ id: 'n' + d, due: iso(d, hr(r.n.at)), title: 'أذكار الليل', body: names(g), url: '/' }); }
    if (r.s.on) { const L = A.special(hn, 'n'), D = A.special(h, 'd'), e = A.headline(hn), e2 = A.headline(h); if (L.length) out.push({ id: 'sn' + d, due: iso(d, s.maghrib + .4), title: `أعمال ليلة ${T.htext(hn, false)}`, body: [e, names(L)].filter(Boolean).join('. '), url: `/day/${nx}?pt=n` }); if (D.length) out.push({ id: 'sd' + d, due: iso(d, Math.max(s.rise + 1, 7.5)), title: `أعمال يوم ${T.htext(h, false)}`, body: [e2, names(D)].filter(Boolean).join('. '), url: `/day/${d}?pt=d` }); }
    if (r.b.on && owner && h.d === 29) { const m = T.nextMonth(h.y, h.m); if (!S.get(`s/start/${m.y}-${m.m}`)) out.push({ id: 'b' + m.y + '-' + m.m, due: iso(d, s.maghrib + 1), title: `متى يبدي ${MONTHS[m.m]}؟`, body: 'ثبّت بداية الشهر إذا ثبت عندك.', url: '/start' }); }
  }
  const now = new Date().toISOString(); return out.filter(x => x.due > now);
}
let sent = ''; export async function send() { if (!S.get('l/push') || !['owner', 'member'].includes(S.get('l/role'))) return; const p = plan(), k = JSON.stringify(p); if (k === sent) return; try { await rpc('plan', { p_rows: p }); sent = k; } catch (e) { console.warn('plan', e); } }
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
export async function enable() { if (await Notification.requestPermission() !== 'granted') return 'denied'; const r = await navigator.serviceWorker.ready, s = await r.pushManager.getSubscription() || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(CFG.vapid) }), j = s.toJSON(); await rpc('push_on', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }); S.set('l/push', j.endpoint); sent = ''; await send(); return 'ok'; }
export async function disable() { const e = S.get('l/push'); S.del('l/push'); try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); await s?.unsubscribe(); if (e) await rpc('push_off', { p_endpoint: e }); } catch (x) { console.warn(x); } }
export function init() { setPlans(send); }
