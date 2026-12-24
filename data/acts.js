// كل الأعمال الجاهزة. الي يضيفه أو يعدله صاحب البرنامج ينحفظ بحسابه مو هني
import { ADHKAR } from './adhkar.js'; import { TAQ, BEFORE } from './taqibat.js'; import { RAJAB } from './rajab.js'; import { SHABAN } from './shaban.js'; import { SHAHR } from './shahr.js';
export const ACTS = [...ADHKAR, ...RAJAB, ...SHABAN, ...SHAHR, ...BEFORE, ...TAQ];
