import { int, shuffle } from '../core/engine.js';

function sum(step, op, kid = false) {
  const n = kid ? Math.min(10, 4 + step) : Math.min(100, 12 + step * 8);
  let x = int(2, n), y = int(1, x - 1), a = x - y;
  if (op === '+') [x,a] = [a,x];
  if (op === '·') { x = int(2, Math.min(9, step+1)); y = int(2, 10); a = x*y; }
  const q = x+' '+op+' '+y, opts = [a, a === 1 ? 3 : a-1, a === n && n > 3 ? a-2 : a+1];
  return { q: q+' = ?', a, opts: shuffle(opts), why: q+' = '+a, kid };
}
export const BROOK = [
  { id: 'add', name: 'Сложение', sub: 'до ста', gen: s => sum(s,'+') },
  { id: 'sub', name: 'Вычитание', sub: 'до ста', gen: s => sum(s,'−') },
  { id: 'times', name: 'Умножение', sub: 'от двойки до девятки', gen: s => sum(s,'·') },
  { id: 'plus', kid: 1, name: 'Прибавь', sub: 'в пределах десяти', gen: s => sum(s,'+',true) },
  { id: 'minus', kid: 1, name: 'Отними', sub: 'в пределах десяти', gen: s => sum(s,'−',true) },
];
