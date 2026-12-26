// كلام صفحات الكتب الثمانية: ينزل مرة وحدة مقفول، ينفتح بمفتاح من المخزن حق الحسابات الموافق عليها، وينحفظ بالجهاز ويشتغل بدون نت
import * as S from './store.js'; import * as Y from './sync.js'; import { WORDS } from '../data/words.js'; import { ask, hit, score, quick } from './fold.js';
const KEY = 'words/' + WORDS.f, un = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), nap = () => new Promise(r => setTimeout(r)); let P = null, busy = null, bad = 0;
export const may = () => Y.words() && !!window.DecompressionStream, on = () => !!P, tried = () => bad;
async function bring() {
  let raw = await S.file(KEY); if (!raw) {
    const r = await fetch('data/' + WORDS.f); if (!r.ok) throw new Error(r.status); const c = await r.arrayBuffer(), k = await crypto.subtle.importKey('raw', un(await Y.unlock(WORDS.box)), 'AES-GCM', false, ['decrypt']);
    raw = new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(WORDS.iv) }, k, c)]); await S.saveFile(KEY, raw).catch(() => {}); for (const f of (await S.files()).map(String)) if (f.startsWith('words/') && f !== KEY) S.dropFile(f);
  }
  return new Response((raw instanceof Blob ? raw : new Blob([raw])).stream().pipeThrough(new DecompressionStream('gzip'))).json();
}
// يرجع وعد إذا للحين ما وصل، و null إذا جاهز أو ما يصير
export const load = () => P || !may() ? null : busy ||= (async () => { const B = await bring(), L = []; for (const b in B) { B[b].forEach((t, p) => { if (t) L.push({ k: 'p', b, p, l: t, f: quick(t) }); }); await nap(); } P = L; bad = 0; })().catch(e => { bad = Date.now(); console.warn('words', e); }).finally(() => { busy = null; });
export const drop = () => { P = null; };
export function find(Q) {
  if (!P || !may()) return []; const go = (Q, less) => { const o = []; for (const e of P) { const h = hit(e.f, Q); if (h) o.push({ e, h, s: score(h, '') + Math.min(8, h.n) - less, n: h.n, Q }); } return o; }, top = L => L.sort((a, b) => b.s - a.s || (a.e.b === b.e.b ? a.e.p - b.e.p : 0));
  let L = go(Q, 0); const near = L.filter(r => r.h.t > 1); if (near.length) return top(near);
  // القراءة من صورة ممكن تغلط بكلمة: نجرب بدون وحدة
  if (Q.w.length > 2) { const seen = new Map(); Q.w.forEach((_, i) => { const Q2 = ask(Q.w.filter((_, j) => j !== i).join(' ')); if (Q2) for (const r of go(Q2, 30)) { const o = seen.get(r.e); if (r.h.t > 1 && (!o || o.s < r.s)) seen.set(r.e, r); } }); if (seen.size) return top([...seen.values()]); } return top(L).slice(0, 60);
}
export function init() { setTimeout(() => load(), 9000); }
