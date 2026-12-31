// «Банк гоблинов»: примеры столбиком. nums = числа друг под другом, op = знак, a = ответ. Ступень = новая запись в списке
import { int, pick } from '../core/engine.js';
export const D = n => [n % 10, Math.floor(n / 10) % 10, Math.floor(n / 100) % 10];
const until = (make, ok) => { let z; do z = make(); while (!ok(...z)); return z; }, two = () => int(12, 98), three = () => int(112, 987);
// Где занимаем: u = единицам, t = десяткам. Где переносим: из единиц, из десятков
const lend = (a, b) => { const x = D(a), y = D(b), u = x[0] < y[0]; return [u, x[1] - u < y[1]]; }, keep = (...L) => { const u = L.reduce((s, n) => s + D(n)[0], 0) > 9 ? 1 : 0; return [!!u, L.reduce((s, n) => s + D(n)[1], u) > 9]; };
const step = (L, s) => { const i = Math.min(s, L.length) - 1; return L[i > 1 && Math.random() < .2 ? int(1, i) : i](); };
const minus = ([a, b]) => ({ q: `${a} − ${b}`, op: '−', nums: [a, b], a: a - b, why: `${a} − ${b} = ${a - b}. Проверь: ${a - b} + ${b} = ${a}` });
const plus = L => { const a = L.reduce((x, y) => x + y); return { q: L.join(' + '), op: '+', nums: L, a, why: `Начинай с единиц. ${L.join(' + ')} = ${a}` }; };
const pair = (make, u, t, more = () => true) => until(() => [make(), make()], (a, b) => a - b > 10 && lend(a, b)[0] === u && lend(a, b)[1] === t && more(a, b));
const SUB = [
  () => minus(pair(two, false, false)), () => minus(pair(two, true, false)), () => minus(pair(three, false, false)), () => minus(pair(three, true, false)), () => minus(pair(three, false, true)), () => minus(pair(three, true, true, a => D(a)[1] > 0)),
  () => minus(pair(three, true, true, a => D(a)[1] === 0)), () => { const a = int(3, 10) * 100; return a === 1000 ? minus([900, int(112, 788)]) : minus([a, until(() => [int(112, a - 60)], b => b % 10)[0]]); }, () => minus(pair(three, true, Math.random() < .7)), () => minus(pair(three, true, true)),
];
const both = (make, u, t) => until(() => [make(), make()], (a, b) => a + b < 1000 && (make === three || a + b < 100) && keep(a, b)[0] === u && keep(a, b)[1] === t);
const ADD = [
  () => plus(both(two, false, false)), () => plus(both(two, true, false)), () => plus(both(three, false, false)), () => plus(both(three, true, false)), () => plus(both(three, false, true)), () => plus(both(three, true, true)), () => plus(both(three, true, true)),
];
const TRIO = [() => plus(until(() => [int(11, 40), int(11, 40), int(11, 30)], (a, b, c) => a + b + c < 100)), () => plus([two(), two(), two()]), () => plus(until(() => [three(), two(), two()], (a, b, c) => a + b + c < 1000)), () => plus(until(() => [three(), three(), two()], (a, b, c) => a + b + c < 1000))];
// Гоблин испортил одну цифру: вычел наоборот или забыл про заём и перенос
const oops = s => {
  const t = Math.random() < .6 ? step(SUB, Math.min(9, s + 1)) : step(ADD, Math.min(7, s + 1)), r = D(t.a), n = String(t.a).length, [x, y] = t.nums.map(D), L = [];
  for (let i = 0; i < n; i++) { const wrong = t.op === '−' ? [Math.abs(x[i] - y[i]), r[i] + 1] : [r[i] - 1, (r[i] + 1) % 10]; for (const w of wrong) if (w !== r[i] && w >= 0 && w < 10 && !(i === n - 1 && !w)) L.push([i, w]); }
  if (!L.length) return oops(s); // изредка испортить нечего: берём другой пример
  const [at, w] = pick(L), bad = r.slice(0, n); bad[at] = w; const shown = +[...bad].reverse().join(''), W = ['единицах', 'десятках', 'сотнях'];
  return { ...t, q: `${t.q} = ${shown}<small>В каком столбике гоблин ошибся?</small>`, say: ['Гоблин ошибся. Найди столбик с ошибкой! Он уже прячет глаза!'], a: at, show: t.a, bad, why: `Ошибка в ${W[at]}: там должно быть ${r[at]}. Верный ответ ${t.a}` };
};
const coins = s => { const n = s < 5 ? int(2, Math.min(9, 3 + s * 2)) : int(11, 19); return { q: 'Сколько здесь?<small>сосчитай монеты</small>', say: ['Сколько здесь монет? Сосчитай! Только не чихни на них!'], op: '', nums: [n], a: n, key: n, why: n > 9 ? `Слиток — это десять монет. Ещё ${n - 10}. Вместе ${n}` : `Считай по одной. Здесь ${n}` }; };
const small = s => { const a = int(1, Math.min(5, 1 + s)), b = int(1, Math.min(4, 1 + s)); return { ...plus([a, b]), why: `Сосчитай все монеты вместе: ${a} + ${b} = ${a + b}` }; };
const uniq = f => s => { const t = f(s); return { ...t, q: t.q.replace('<small>', `<small data-n="${t.key}">`) }; };
export const BANK = [
  { id: 'sub', name: 'Вычитание столбиком', sub: 'занимаем у соседа', gen: s => step(SUB, s) }, { id: 'add', name: 'Сложение столбиком', sub: 'переносим десяток', gen: s => step(ADD, s) }, { id: 'oops', name: 'Гоблин ошибся', sub: 'найди неверную цифру', gen: oops }, { id: 'trio', name: 'Три числа столбиком', sub: 'сложи все сразу', gen: s => step(TRIO, Math.ceil(s / 2)) },
  { id: 'coins', name: 'Сосчитай монеты', sub: 'до десяти и дальше', kid: 1, gen: uniq(coins) }, { id: 'small', name: 'Монеты вместе', sub: 'сложи две кучки', kid: 1, gen: small },
];
