// زر «حدّث»: يطلع لمن تنزل نسخة أحدث، ويتم لين ينضغط، وما يطلع وقت القراءة. node test/update.test.mjs (يحتاج Playwright)
import assert from 'node:assert/strict'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { createRequire } from 'node:module'; import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(import.meta.dirname, '..'), over = {}, sw = fs.readFileSync(root + '/sw.js', 'utf8'), css = fs.readFileSync(root + '/css/app.css', 'utf8') + '\n:root{--new:1}', next = n => { over['/sw.js'] = sw.replace(/const V = '[^']+'/, `const V = 'noor-${n}'`); };
const s = await serve(), front = http.createServer(async (q, r) => { const u = q.url.split('?')[0]; if (over[u]) { r.writeHead(200, { 'content-type': u.endsWith('.css') ? 'text/css' : 'text/javascript' }); return r.end(over[u]); } const x = await fetch(`http://127.0.0.1:${s.port}${q.url}`); r.writeHead(x.status, { 'content-type': x.headers.get('content-type') || 'text/plain', 'cache-control': 'no-store' }); r.end(Buffer.from(await x.arrayBuffer())); });
await new Promise(ok => front.listen(0, '127.0.0.1', ok)); const U = `http://127.0.0.1:${front.address().port}/`;
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, timezoneId: 'Asia/Kuwait' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
const isNew = () => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--new').trim()), check = () => p.evaluate(async () => { await (await navigator.serviceWorker.ready).update(); });
await p.goto(U); await p.waitForSelector('.nv'); await p.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated', null, { timeout: 60000 }); await p.waitForTimeout(1800);
assert.equal(await p.isVisible('#upd'), false, 'أول تثبيت ما فيه زر');
await p.evaluate(async () => { await (await caches.open('waqti-9')).put('x', new Response('1')); });
next(998); over['/css/app.css'] = css; await check(); await p.waitForSelector('#upd', { state: 'visible', timeout: 60000 });
const [u, n] = await p.evaluate(() => ['#upd', '.nv'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.top, r.bottom]; })); assert.ok(u[1] <= n[0] && u[0] > 555, 'فوق الشريط');
await p.waitForTimeout(6000); assert.ok(await p.isVisible('#upd'), 'يتم وما يروح بروحه'); assert.equal(await isNew(), '');
for (const g of ['/lib', '/acts']) { await p.click(`.nv [data-go="${g}"]`); await p.waitForTimeout(300); assert.ok(await p.isVisible('#upd'), g); }
await p.evaluate(() => { document.querySelector('#n').innerHTML = ''; }); assert.equal(await p.isVisible('#upd'), false, 'بدون شريط (القراءة) ما يطلع');
await p.click('body', { position: { x: 5, y: 5 } }).catch(() => {}); await p.goto(U + '#/'); await p.reload(); await p.waitForSelector('.nv'); assert.equal(await isNew(), '1');
next(999); await check(); await p.waitForSelector('#upd', { state: 'visible', timeout: 60000 }); await Promise.all([p.waitForNavigation(), p.click('#upd')]); await p.waitForSelector('.nv'); await p.waitForTimeout(500); assert.equal(await p.isVisible('#upd'), false);
assert.deepEqual(await p.evaluate(async () => (await caches.keys()).sort()), ['noor-999', 'waqti-9']); assert.deepEqual(errs, []);
await b.close(); front.closeAllConnections(); front.close(); s.close(); console.log('التحديث: كله صح'); process.exit(0);
