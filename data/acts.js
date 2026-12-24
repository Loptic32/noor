// كل الأعمال الجاهزة. الي يضيفه أو يعدله صاحب البرنامج ينحفظ بحسابه مو هني
import { ADHKAR } from './adhkar.js'; import { TAQ, BEFORE } from './taqibat.js'; import { RAJAB } from './rajab.js';
export const ACTS = [...ADHKAR, ...RAJAB, ...BEFORE, ...TAQ];
