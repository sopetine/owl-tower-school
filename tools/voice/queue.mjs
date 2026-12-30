// Очередь записи: кто что говорит. lines.json (фразы заданий) + script.json (реплики героев) -> master/queue.json
// Запись «голос|ключ» нужна, когда один кусочек задания звучит в играх с разными ведущими
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'; import { parts } from '../../js/core/speech.js'; import { walk } from './walk.mjs';
const up = t => t[0].toUpperCase() + t.slice(1), of = { 1: 'одного', 3: 'трёх', 4: 'четырёх', 5: 'пяти', 6: 'шести', 7: 'семи', 8: 'восьми', 10: 'десяти', 16: 'шестнадцати' }; // «три из шести»
const num = n => n < 21 ? 'ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать двадцать'.split(' ')[n] : ({ 30: 'тридцать', 40: 'сорок', 50: 'пятьдесят' })[n];
const at = f => new URL(f, import.meta.url), { L, X, NG } = JSON.parse(readFileSync(at('lines.json'))), { hosts, lines } = JSON.parse(readFileSync(at('script.json')));
const key = s => String(s).toLowerCase().replace(/[«»"!?.,:;…()—]/g, '').replace(/\s+/g, ' ').trim(), en = k => /[a-z]/.test(k), Q = {}, tag = {}, task = new Map(L.map(x => [x.k, x]));
const put = (k, v, o) => { Q[k] ??= { k, v, ...o }; };
// Реплики героев. Правило из задания игра читает по предложениям, поэтому целиком его не пишем
for (const [v, list] of Object.entries(lines)) for (const s of list) {
  const [, t = '', text] = s.match(/^(\[[^\]]+\])? ?([^]*)$/), P = (text.includes('${') ? text.split(/\$\{(?:[^{}]|\{[^}]*\})*\}/) : [text]).flatMap(x => parts(x)).filter(p => typeof p === 'string' && !/^\d+\.$/.test(p) && /[а-яё]/i.test(p));
  if (!task.has(key(text)) && (P.every(p => task.has(key(p))) || text.includes('${'))) { for (const p of P) { tag[key(p)] ??= t; if (!task.has(key(p))) put(key(p), v, { t: p + (/[.!?…]$/.test(p) ? '' : ','), tag: t, line: 1, n: 1 }); } continue; }
  put(key(text), v, { t: text, tag: t, line: 1 });
}
// Кусочки заданий голосом ведущего
for (const x of L) {
  if (en(x.k) || Q[x.k] || !/[а-яё]/i.test(x.k)) continue; const V = [...new Set(x.s.map(s => hosts[s.split('.')[0]]))].filter(Boolean);
  V.forEach((v, i) => put(V.length > 1 && i ? v + '|' + x.k : x.k, v, { x, tag: tag[x.k] ?? '', line: (x.t.length > 24 || tag[x.k]) ? 1 : 0 }));
}
// Отдельные объявления, которые ещё есть в коде
const src = readdirSync(at('../../js/'), { recursive: true }).filter(f => f.endsWith('.js') && !f.includes('languages')).map(f => readFileSync(at('../../js/' + f), 'utf8')).join('\n');
for (const [v, list] of [['fairy', X.narr], ['fairy', X.mid ?? []], ['owl', X.owl]]) for (const t of list) if (!Q[key(t)] && src.includes(t.replace(/[.!?]$/, ''))) put(key(t), v, { t, tag: '', line: 1 });
// Прогулка: счёт с числами и строки, которых не было в списках выше
for (const t of walk(k => !!Q[k])) put(key(t), 'fairy', { t: up(t.replace(/(из|до|больше|От) (\d+)/g, (_, w, n) => w + ' ' + of[n]).replace(/\d+/g, n => num(+n)).replaceAll(' + ', ' плюс ').replaceAll(' = ', ' равно ')) + (/[.!?…]$/.test(t) ? '' : '.'), tag: '', line: 1 });
// «3 кг»: после числа нужна своя форма слова, игра выбирает её в own() из sound.js
for (const q of Object.values(Q).filter(q => /^кг/.test(q.k))) { const t = q.t; q.t = t.replace('кг', 'килограммов'); [[1, 'килограмм'], [2, 'килограмма']].forEach(([n, w]) => put(q.k + '#' + n, q.v, { t: t.replace('кг', w), tag: q.tag, line: 1, n: 1 })); }
// Числа: каждому ведущему свои, рассказчице все
const N = { fairy: new Set() }; for (let n = 0; n <= 1000; n += n < 100 ? 1 : 100) if (n < 1000) N.fairy.add(n + '').add(n + 'f');
for (const [g, o] of Object.entries(NG)) { const S = N[hosts[g]] ??= new Set(); for (const q of Object.keys(o)) { const f = q.endsWith('f') ? 'f' : '', n = parseInt(q); if (n >= 1000) continue; if (n > 100) { S.add(n - n % 100 + (n % 100 ? '' : f)); if (n % 100) S.add(n % 100 + f); } else S.add(n + f); } }
for (const [v, S] of Object.entries(N)) for (const n of S) put((v === 'fairy' ? '' : v + '|') + n, v, { num: n, line: 0 });
mkdirSync(at('master/'), { recursive: true }); const A = Object.values(Q); writeFileSync(at('master/queue.json'), JSON.stringify(A)); const c = {}; for (const q of A) (c[q.v] ??= [0, 0])[q.line ? 0 : 1]++;
console.log('всего', A.length, 'реплик', A.filter(q => q.line).length, 'коротких', A.filter(q => !q.line).length, 'знаков', A.reduce((a, q) => a + (q.t ?? q.x?.t ?? 'девять').length, 0)); console.log(Object.entries(c).sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1]).map(([v, n]) => v + ':' + n.join('+')).join(' '));
