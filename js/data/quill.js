// «Письмо пером»: слово на слух, без вариантов. Слова и правила берём из «Дуэли» (words.js), своих списков здесь нет, кроме слов для дошкольника
import { shuffle } from '../core/engine.js';
import { deal } from '../core/learn.js';
import { DUEL } from './words.js';
import { both, QUILL_EN } from './english.js';
const LIKE = { а: 'оя', о: 'а', е: 'иэ', и: 'еы', ы: 'и', я: 'еа', ю: 'у', у: 'ю', э: 'е', ё: 'е', б: 'п', п: 'б', д: 'т', т: 'д', г: 'к', к: 'г', в: 'ф', ф: 'в', ж: 'ш', ш: 'жщ', з: 'с', с: 'з', ч: 'щ', щ: 'чш', ь: 'й', й: 'и' }, ABC = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя';
// Клавиши: буквы слова, их «двойники» и случайные соседи, всего n
const keys = (w, n) => { const S = new Set(w); for (const c of shuffle([...w])) for (const x of LIKE[c] ?? '') if (S.size < n) S.add(x); for (const x of shuffle([...'аоеинтслрвкмь'])) if (S.size < n) S.add(x); return [...ABC].filter(c => S.has(c)); };
const write = (id, name, sub) => { const T = DUEL.find(t => t.id === id); return { id, name, sub, gen: s => { let t; do t = T.gen(s); while (!t.word || /[^а-яё]/i.test(t.word) || t.word.length > 11); const w = t.word.toLowerCase(); return { q: `${t.hint || 'Послушай и напиши слово'}<small data-n="${[...w].map(c => c.charCodeAt(0) - 1000).join('')}">${t.hint ? 'послушай и напиши' : ''}</small>`, say: t.hint ? [t.word, t.hint] : [t.word], word: w, a: w, keys: s < 5 ? keys(w, 12) : [...ABC], why: t.why }; } }; };
const K3 = 'дом кот нос сок мак лук сыр суп рот рак сон зал шар кит пол ком лес мох'.split(' '), K4 = 'стол волк парк мама папа рыба каша луна рука утка муха роза коза лапа зима нора'.split(' ');
const easy = L => s => { const w = deal(L, Math.min(L.length, 7 + s * 2)); return { q: `Напиши слово<small data-n="${[...w].map(c => c.charCodeAt(0) - 1000).join('')}"></small>`, say: [w], word: w, a: w, keys: keys(w, s < 4 ? new Set(w).size + 1 : 7), why: `Скажи медленно каждый звук: <b>${[...w].join('-')}</b>` }; };
export const QUILL = both([
  write('voc', 'Словарные слова', 'пишем по памяти'), write('vowel', 'Безударные гласные', 'проверь ударением'), write('pair', 'Парные согласные', 'проверь гласной'), write('zhi', 'ЖИ–ШИ, ЧА–ЩА, ЧУ–ЩУ', 'главные сочетания'), write('chk', 'ЧК, ЧН, НЧ, ЩН', 'без мягкого знака'), write('soft', 'Мягкий знак', 'смягчает и разделяет'), write('dbl', 'Двойные согласные', 'одна или две'),
  { id: 'k3', name: 'Слова из трёх букв', sub: 'пишем как слышим', kid: 1, gen: easy(K3) }, { id: 'k4', name: 'Слова из четырёх букв', sub: 'чуть длиннее', kid: 1, gen: easy(K4) },
], QUILL_EN);
