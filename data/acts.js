// كل الأعمال الجاهزة. الي يضيفه أو يعدله صاحب البرنامج ينحفظ بحسابه مو هني
import { ADHKAR } from './adhkar.js'; import { ZIYARAT } from './ziyarat.js'; import { TAQ, BEFORE } from './taqibat.js'; import { RAJAB } from './rajab.js'; import { SHABAN } from './shaban.js'; import { RAMADAN } from './ramadan.js'; import { SHAHR } from './shahr.js'; import { WEEK } from './usbu.js'; import { BOOKS } from './books.js';
// فوق كل رواية من أي كتاب وأي صفحة: سطر ~maf:166 يصير «من المفاتيح (ص ١٦٦):»، و~iq3:217-218|مية مرة يصير «مية مرة، من الإقبال ج٣ (ص ٢١٧ و٢١٨):»
// الي بعد ثاني خط ينكتب آخر شي. وإذا روايتين ورا بعض من نفس المكان، العنوان مرة وحدة
const ar = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const TAG = /^~([a-z]+\d?):(\d+)(?:-(\d+))?(?:\|([^|]*))?(?:\|(.*))?$/;
const heads = r => { let was; return r.split('\n').filter(l => l[0] !== '~' || l !== was && (was = l, true)).map(l => l.replace(TAG, (_, b, p, q, a, z) => `~${a ? a + '، ' : ''}من ${BOOKS[b].sh} (ص ${ar(p)}${q ? (q - p > 1 ? ' إلى ' : ' و') + ar(q) : ''})${z ? '، ' + z : ''}:`)).join('\n'); };
export const ACTS = [...ADHKAR, ...ZIYARAT, ...RAJAB, ...SHABAN, ...RAMADAN, ...SHAHR, ...WEEK, ...BEFORE, ...TAQ].map(a => a.r ? { ...a, r: heads(a.r) } : a);
