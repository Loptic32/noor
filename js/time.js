// التاريخ الهجري وأوقات اليوم. اليوم يبدي من الفجر، وبعد المغرب تصير ليلة اليوم الي بعده.
import { STARTS, MONTHS } from '../data/events.js';

export const ar = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export const N = x => ar(String(x).replace(/\B(?=(\d{3})+$)/g, '٬'));
export const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const GM = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

// ---------- أيام ميلادية كأرقام
const DAY = 864e5;
export const num = k => Math.round(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) / DAY);
export const key = n => new Date(n * DAY).toISOString().slice(0, 10);
export const add = (k, d) => key(num(k) + d);
export const wday = k => (num(k) + 4) % 7;                       // 0 = الأحد
export const gparts = k => ({ y: +k.slice(0, 4), m: +k.slice(5, 7), d: +k.slice(8, 10) });
export const gtext = (k, year = true) => { const p = gparts(k); return `${WD[wday(k)]} ${ar(p.d)} ${GM[p.m - 1]}${year ? ' ' + ar(p.y) : ''}`; };
const localKey = t => { const p = x => String(x).padStart(2, '0'); return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`; };

// ---------- الشمس (بالتوقيت المحلي، بالساعات)
const rad = Math.PI / 180, sin = x => Math.sin(x * rad), cos = x => Math.cos(x * rad), tan = x => Math.tan(x * rad);
function solar(jd) {
  const D = jd - 2451545, g = (357.529 + .98560028 * D) % 360, q = (280.459 + .98564736 * D) % 360, L = q + 1.915 * sin(g) + .020 * sin(2 * g), e = 23.439 - .00000036 * D;
  let ra = Math.atan2(cos(e) * sin(L), cos(L)) / rad / 15; ra = (ra + 24) % 24;
  let eq = ((q / 15) % 24 + 24) % 24 - ra; if (eq > 12) eq -= 24; if (eq < -12) eq += 24;
  return { dec: Math.asin(sin(e) * sin(L)) / rad, eq };
}
const FAJR = 16, MAGHRIB = 4;                                     // حساب معهد الجيوفيزياء ومؤسسة ليفا بقم
export function sun(k, place, tz) {
  const { lat, lon } = place, jd = num(k) + 2440587.5 - lon / 360;
  const noon = t => 12 - solar(jd + t / 24).eq;
  const ang = (a, t, dir) => { const s = solar(jd + t / 24), c = (-sin(a) - sin(s.dec) * sin(lat)) / (cos(s.dec) * cos(lat)); return noon(t) + dir * (c > 1 ? 12 : c < -1 ? 0 : Math.acos(c) / rad / 15); };
  const asr = t => { const s = solar(jd + t / 24), a = -Math.atan(1 / (1 + tan(Math.abs(lat - s.dec)))) / rad; return ang(a, t, 1); };
  const fix = h => h + tz - lon / 15;
  return { fajr: fix(ang(FAJR, 5, -1)), rise: fix(ang(.833, 6, -1)), noon: fix(noon(12)), asr: fix(asr(15)), set: fix(ang(.833, 18, 1)), maghrib: fix(ang(MAGHRIB, 18, 1)), isha: fix(ang(14, 19, 1)) };
}

// ---------- وين احنا الحين من اليوم
export function now(place, t = new Date()) {
  const tz = -t.getTimezoneOffset() / 60, h = t.getHours() + t.getMinutes() / 60 + t.getSeconds() / 3600, civil = localKey(t);
  const s = sun(civil, place, tz), before = h < s.fajr, day = before ? add(civil, -1) : civil, night = before || h >= s.maghrib;
  const part = before ? 'night' : h < s.rise + .25 ? 'fajr' : h < s.asr ? 'day' : h < s.set ? 'asr' : h < s.isha ? 'maghrib' : 'night';
  const prayer = before ? 'isha' : h < s.noon ? 'fajr' : h < s.asr ? 'dhuhr' : h < s.set ? 'asr' : h < s.isha ? 'maghrib' : 'isha';
  return { day, night, part, prayer, slot: h < s.noon && !before ? 'm' : night ? 'n' : 'd', dark: before || h < s.rise || h >= s.set, h, sun: s, civil };
}

// ---------- الأشهر الهجرية
// بداية كل شهر: الي ثبته صاحب البرنامج أول، بعده رزنامة مكتب السيد، بعدها حساب الهلال
function newMoon(k) {                                             // Meeus، بالأيام اليوليانية
  const T = k / 1236.85, r = x => x * rad;
  const M = r(2.5534 + 29.10535670 * k), F = r(201.5643 + 385.81693528 * k), P = r(160.7108 + 390.67050284 * k), O = r(124.7746 - 1.56375588 * k), E = 1 - .002516 * T;
  return 2451550.09766 + 29.530588861 * k + .00015437 * T * T - .40720 * Math.sin(F) + .17241 * E * Math.sin(M) + .01608 * Math.sin(2 * F) + .01039 * Math.sin(2 * P) + .00739 * E * Math.sin(F - M) - .00514 * E * Math.sin(F + M) + .00208 * E * E * Math.sin(2 * M) - .00111 * Math.sin(F - 2 * P) - .00057 * Math.sin(F + 2 * P) + .00056 * E * Math.sin(2 * F + M) - .00042 * Math.sin(3 * F) + .00042 * E * Math.sin(M + 2 * P) + .00038 * E * Math.sin(M - 2 * P) - .00024 * E * Math.sin(2 * F - M) - .00017 * Math.sin(O);
}
const K0 = Math.round((num('2026-06-17') + 2440587.5 - 2451550) / 29.530588861);   // محرم ١٤٤٨
export function moonStart(y, m) {
  const conj = newMoon(K0 + (y - 1448) * 12 + (m - 1)) - 2440587.5;                // أيام من ١٩٧٠
  let eve = Math.floor(conj); while (eve + 15.4 / 24 - conj < 27 / 24) eve++;      // الهلال عمره ٢٧ ساعة وقت غروب النجف
  return eve + 1;
}
const idx = (y, m) => y * 12 + m - 1, unidx = i => ({ y: Math.floor(i / 12), m: i % 12 + 1 });
const mk = (y, m) => `${y}-${m}`;
let fixed = {}, cache = new Map();
export const setStarts = o => { fixed = o || {}; cache = new Map(); };
export function monthStart(y, m) {
  const i = idx(y, m); if (cache.has(i)) return cache.get(i);
  let out; const f = fixed[mk(y, m)];
  if (f) out = { n: num(f), st: 'ok' };
  else {
    const base = STARTS[mk(y, m)] ? num(STARTS[mk(y, m)]) : moonStart(y, m), st = STARTS[mk(y, m)] ? 'cal' : 'est'; let n = base;
    if (i > idx(1448, 1) - 24) { const p = unidx(i - 1), q = Object.keys(fixed).some(k => { const [a, b] = k.split('-'); return idx(+a, +b) < i; }) ? monthStart(p.y, p.m).n : null; if (q != null) n = Math.min(q + 30, Math.max(q + 29, n)); }
    const nx = fixed[mk(...Object.values(unidx(i + 1)))]; if (nx) n = Math.min(num(nx) - 29, Math.max(num(nx) - 30, n));
    out = { n, st };
  }
  cache.set(i, out); return out;
}
export const monthLen = (y, m) => { const q = unidx(idx(y, m) + 1); return monthStart(q.y, q.m).n - monthStart(y, m).n; };
export function hijri(k) {
  const n = num(k); if (n !== n) throw new RangeError('تاريخ غلط: ' + k); let i = idx(1448, 1) + Math.floor((n - num('2026-06-17')) / 29.530588861) - 1;
  for (;; i++) { const a = unidx(i), b = unidx(i + 1), s = monthStart(a.y, a.m), e = monthStart(b.y, b.m); if (n >= s.n && n < e.n) return { y: a.y, m: a.m, d: n - s.n + 1, st: s.st, len: e.n - s.n }; if (n < s.n) i -= 2; }
}
export const hkey = (y, m, d) => key(monthStart(y, m).n + d - 1);
export const nextMonth = (y, m, s = 1) => unidx(idx(y, m) + s);
export const htext = (h, year = true) => `${ar(h.d)} ${MONTHS[h.m]}${year ? ' ' + ar(h.y) : ''}`;
