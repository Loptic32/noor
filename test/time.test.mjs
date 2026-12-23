import assert from 'node:assert/strict'; import * as T from '../js/time.js'; import { STARTS, EVENTS } from '../data/events.js';
process.env.TZ = 'Asia/Kuwait'; const KW = { lat: 29.3759, lon: 47.9774 };
// الرزنامة: كل شهر ٢٩ أو ٣٠، والحساب الفلكي يطابقها
let miss = []; for (const k in STARTS) { const [y, m] = k.split('-').map(Number); assert.ok([29, 30].includes(T.monthLen(y, m)), k); const d = T.moonStart(y, m) - T.num(STARTS[k]); if (d) miss.push(k + ':' + d); }
console.log('astronomical vs calendar differences:', miss.join(' ') || 'none');
assert.deepEqual((({ y, m, d }) => [y, m, d])(T.hijri('2026-12-23')), [1448, 7, 13]); assert.equal(T.gtext('2026-12-23'), 'الأربعاء ٢٣ ديسمبر ٢٠٢٦'); assert.equal(T.hkey(1448, 7, 27), '2027-01-06');
for (let n = T.num('2025-01-01'); n < T.num('2032-01-01'); n++) { const h = T.hijri(T.key(n)); assert.equal(T.hkey(h.y, h.m, h.d), T.key(n)); assert.ok(h.len == 29 || h.len == 30, T.key(n) + ' ' + h.len); }
// تثبيت شعبان قبل بيوم يغير رجب وما يخرب الي بعده
T.setStarts({ '1448-8': '2027-01-09' }); assert.equal(T.monthLen(1448, 7), 29); assert.equal(T.hijri('2027-01-09').m, 8); assert.equal(T.hijri('2027-01-09').st, 'ok'); assert.ok([29, 30].includes(T.monthLen(1448, 8))); T.setStarts({});
for (const m in EVENTS) for (const e of EVENTS[m]) assert.ok(e[0] >= 1 && e[0] <= 30 && 'bse'.includes(e[1]) && e[2]);
const f = h => `${Math.floor(h)}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`, s = T.sun('2026-12-23', KW, 3); console.log('Kuwait 23 Dec:', Object.entries(s).map(([k, v]) => k + ' ' + f(v)).join('  '));
const at = (d, h) => T.now(KW, new Date(`${d}T${h}:00+03:00`)); let w = at('2026-12-23', '13:10'); assert.deepEqual([w.day, w.night, w.part, w.prayer], ['2026-12-23', false, 'day', 'dhuhr']);
w = at('2026-12-23', '19:40'); assert.deepEqual([w.day, w.night, w.part, w.dark], ['2026-12-23', true, 'night', true]); w = at('2026-12-24', '03:00'); assert.deepEqual([w.day, w.night], ['2026-12-23', true]); w = at('2026-12-24', '05:40'); assert.deepEqual([w.day, w.night, w.part], ['2026-12-24', false, 'fajr']);
console.log('time ok');
