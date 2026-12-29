// Шахматы без графики: правила, соперник, задачи. Доска n×n, a1 = 0. 1 пешка, 2 конь, 3 слон, 4 ладья, 5 ферзь, 6 король, минус = чёрные. Белые идут вверх.
// Позиция: { b: доска, n, side: чей ход, castle: биты рокировок (1 и 2 белые, 4 и 8 чёрные), ep: поле за пешкой после двойного хода, pawns: 1 = битва пешек }
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
const STR = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIA = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ALL = [...STR, ...DIA], HOP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const WAY = { 2: HOP, 3: DIA, 4: STR, 5: ALL, 6: ALL }, SLIDE = p => p > 2 && p < 6;
export const pos = (b, n, side = 1, more = {}) => ({ b, n, side, castle: 0, ep: -1, pawns: 0, ...more });
export function start(kind = 'big') {
  if (kind === 'big') { const R = [4, 2, 3, 5, 6, 3, 2, 4]; return pos([...R, ...Array(8).fill(1), ...Array(32).fill(0), ...Array(8).fill(-1), ...R.map(x => -x)], 8, 1, { castle: 15 }); }
  if (kind === 'small') { const R = [4, 2, 3, 5, 6]; return pos([...R, ...Array(5).fill(1), ...Array(5).fill(0), ...Array(5).fill(-1), ...R.map(x => -x)], 5); }
  // Битва пешек: [ширина доски, с королями]
  const [n, kings] = kind, b = Array(n * n).fill(0); for (let i = 0; i < n; i++) { b[n + i] = 1; b[n * (n - 2) + i] = -1; } if (n === 5) for (const i of [0, 4]) b[n + i] = b[n * (n - 2) + i] = 0; if (kings) { b[n >> 1] = 6; b[n * (n - 1) + (n >> 1)] = -6; } return pos(b, n, 1, { pawns: 1 });
}
// Бьёт ли сторона side поле at
export function hits({ b, n }, at, side) {
  const r = at / n | 0, c = at % n, on = (y, x) => y >= 0 && x >= 0 && y < n && x < n;
  for (const x of [-1, 1]) if (on(r - side, c + x) && b[(r - side) * n + c + x] === side) return true;
  for (const [y, x] of HOP) if (on(r + y, c + x) && b[(r + y) * n + c + x] === 2 * side) return true;
  for (const [y, x] of ALL) { let R = r + y, C = c + x, d = 1; while (on(R, C)) { const p = b[R * n + C] * side; if (p) { if (p === 5 || p === 6 && d === 1 || p === (y && x ? 3 : 4)) return true; break; } R += y; C += x; d++; } } return false;
}
export const king = (s, side) => s.b.indexOf(6 * side), check = (s, side = s.side) => { const k = king(s, side); return k >= 0 && hits(s, k, -side); };
// Все ходы фигур без проверки, цел ли король. one = только с этого поля
export function pseudo(s, one = -1) {
  const { b, n, side } = s, out = []; for (let i = 0; i < b.length; i++) {
    const p = b[i] * side; if (p <= 0 || one >= 0 && i !== one) continue; const r = i / n | 0, c = i % n;
    if (p === 1) {
      const put = (to, more) => { const last = (to / n | 0) === (side > 0 ? n - 1 : 0); if (last && !s.pawns) for (const q of [5, 4, 3, 2]) out.push({ from: i, to, promo: q, ...more }); else out.push({ from: i, to, ...more }); }, R = r + side; if (R < 0 || R >= n) continue;
      if (!b[R * n + c]) { put(R * n + c); if (n === 8 && r === (side > 0 ? 1 : 6) && !b[(R + side) * n + c]) out.push({ from: i, to: (R + side) * n + c, dbl: 1 }); }
      for (const x of [-1, 1]) { const C = c + x, to = R * n + C; if (C < 0 || C >= n) continue; if (b[to] * side < 0) put(to, { cap: to }); else if (to === s.ep) out.push({ from: i, to, cap: r * n + C, passing: 1 }); } continue;
    }
    for (const [y, x] of WAY[p]) { let R = r + y, C = c + x; while (R >= 0 && C >= 0 && R < n && C < n) { const to = R * n + C, v = b[to] * side; if (v > 0) break; out.push(v < 0 ? { from: i, to, cap: to } : { from: i, to }); if (v < 0 || !SLIDE(p)) break; R += y; C += x; } }
    if (p === 6 && n === 8 && s.castle) { const base = side > 0 ? 0 : 56; if (i === base + 4 && !hits(s, i, -side)) { if (s.castle & (side > 0 ? 1 : 4) && b[base + 7] === 4 * side && !b[base + 5] && !b[base + 6] && !hits(s, base + 5, -side)) out.push({ from: i, to: base + 6, rook: [base + 7, base + 5] }); if (s.castle & (side > 0 ? 2 : 8) && b[base] === 4 * side && !b[base + 1] && !b[base + 2] && !b[base + 3] && !hits(s, base + 3, -side)) out.push({ from: i, to: base + 2, rook: [base, base + 3] }); } }
  } return out;
}
const LOSE = { 0: 2, 4: 3, 7: 1, 56: 8, 60: 12, 63: 4 };
export function apply(s, m) {
  const b = s.b.slice(), p = b[m.from]; if (m.cap !== undefined) b[m.cap] = 0; b[m.from] = 0; b[m.to] = m.promo ? m.promo * s.side : p; if (m.rook) { b[m.rook[1]] = b[m.rook[0]]; b[m.rook[0]] = 0; }
  return { ...s, b, side: -s.side, castle: s.castle & ~(LOSE[m.from] ?? 0) & ~(LOSE[m.to] ?? 0), ep: m.dbl ? (m.from + m.to) / 2 : -1 };
}
export const moves = s => { const k = king(s, s.side) >= 0; return pseudo(s).filter(m => !k || !check(apply(s, m), s.side)); };
// Чем кончилась партия: null = ещё идёт, иначе сторона-победитель или 0 = ничья
export function over(s, L = moves(s)) {
  if (s.pawns) { const n = s.n; for (let i = 0; i < n; i++) { if (s.b[i] === -1) return -1; if (s.b[n * (n - 1) + i] === 1) return 1; } }
  if (!L.length) return check(s) ? -s.side : 0; return s.b.every(p => !p || Math.abs(p) === 6) ? 0 : null;
}
// ——— Соперник
const COST = [0, 100, 300, 320, 500, 900, 0]; let stopAt = 0, nodes = 0;
function score(s) { const { b, n } = s, m = (n - 1) / 2; let v = 0; for (let i = 0; i < b.length; i++) { const p = b[i]; if (!p) continue; const q = Math.abs(p), e = Math.sign(p), r = i / n | 0, far = Math.max(Math.abs(r - m), Math.abs(i % n - m)); let x = COST[q]; if (q === 1) { const up = e > 0 ? r : n - 1 - r; x += s.pawns ? up * up * 14 : up * 6 + (m + .5 - far) * 5; } else if (q === 6) x += s.pawns ? -far * 8 : far * 6; else x += (m + .5 - far) * (q === 5 ? 3 : 9); v += e * x; } return v * s.side; }
const order = (s, L) => L.map(m => [m, (m.cap !== undefined ? 1000 + COST[Math.abs(s.b[m.cap])] - Math.abs(s.b[m.from]) : 0) + (m.promo === 5 ? 900 : 0)]).sort((x, y) => y[1] - x[1]).map(x => x[0]);
function deep(s, d, lo, hi, ply) {
  if (!(++nodes & 255) && Date.now() > stopAt) throw 0; if (s.pawns) { const w = over(s, [1]); if (w !== null) return w === 0 ? 0 : (w === s.side ? 1 : -1) * (90000 - ply); }
  if (d <= 0) { const v = score(s); if (v >= hi || d < -4) return v; lo = Math.max(lo, v); for (const m of order(s, pseudo(s).filter(m => m.cap !== undefined))) { if (Math.abs(s.b[m.cap]) === 6) return 90000 - ply; const q = apply(s, m); if (check(q, s.side)) continue; lo = Math.max(lo, -deep(q, d - 1, -hi, -lo, ply + 1)); if (lo >= hi) break; } return lo; }
  const L = moves(s); if (!L.length) return check(s) ? ply - 90000 : 0; for (const m of order(s, L)) { lo = Math.max(lo, -deep(apply(s, m), d - 1, -hi, -lo, ply + 1)); if (lo >= hi) break; } return lo;
}
// depth = глубина, slip = вероятность случайного хода, ms = предел времени
export function think(s, { depth = 2, slip = 0, ms = 700 } = {}) {
  let L = moves(s).filter(m => !m.promo || m.promo === 5); if (L.length < 2) return L[0]; if (Math.random() < slip) return pick(L); L = order(s, L).map(m => ({ m, v: 0 })); stopAt = Date.now() + ms; nodes = 0;
  try { for (let d = 1; d <= depth; d++) { let lo = -1e9; const V = []; for (const x of L) { const v = -deep(apply(s, x.m), d - 1, -1e9, -lo + 12, 1); V.push(v); lo = Math.max(lo, v); } L.forEach((x, i) => { x.v = V[i] + Math.random() * 8; }); L.sort((x, y) => y.v - x.v); } } catch (e) { if (e !== 0) throw e; } return L[0].m;
}
// ——— Задачи. Каждая придумана случайно и проверена перебором
const empty = n => Array(n * n).fill(0), free = b => { let i; do i = rnd(0, b.length - 1); while (b[i]); return i; }, near = (n, a, b) => Math.max(Math.abs((a / n | 0) - (b / n | 0)), Math.abs(a % n - b % n)) < 2;
// Куда ходит одинокая фигура
const go = (b, n, at) => pseudo(pos(b, n), at).map(m => m.to);
// Наименьшее число ходов, чтобы собрать звёзды
export function least(n, p, at, stars) { const full = (1 << stars.length) - 1, seen = new Set([at * 64]); let Q = [[at, 0]]; for (let d = 1; d < 12; d++) { const N = []; for (const [a, k] of Q) { const b = empty(n); b[a] = p; for (const to of go(b, n, a)) { const j = stars.indexOf(to), w = j < 0 ? k : k | 1 << j; if (w === full) return d; const key = to * 64 + w; if (!seen.has(key)) { seen.add(key); N.push([to, w]); } } } Q = N; } return 99; }
const eat = (b, n, at) => { if (b.every((p, i) => i === at || !p)) return []; for (const to of go(b, n, at)) if (b[to] < 0) { const c = b.slice(); c[to] = c[at]; c[at] = 0; const r = eat(c, n, to); if (r) return [to, ...r]; } return null; };
export const canEat = (b, n, at) => !!eat(b, n, at);
const MAKE = {
  star(k, kid) { const n = kid || k < 3 ? 5 : 8, p = kid ? [4, 4, 6, 5, 3][Math.min(k, 5) - 1] : k > 6 ? pick([2, 3, 4, 5, 6]) : [4, 3, 5, 6, 2, 2][k - 1], c = kid ? Math.min(3, 1 + (k >> 1)) : Math.min(4, 2 + (k >> 2)), b = empty(n), at = free(b); b[at] = p; const stars = []; while (stars.length < c) { const i = rnd(0, n * n - 1); if (i !== at && !stars.includes(i)) stars.push(i); } const par = least(n, p, at, stars); return par <= c + (p === 6 ? 4 : 2) && par >= Math.min(c, 2) && { n, b, at, stars, par }; },
  take(k, kid) { const n = kid || k < 3 ? 5 : 8, p = kid ? [4, 4, 5, 3, 5][Math.min(k, 5) - 1] : k > 6 ? pick([2, 3, 4, 5]) : [4, 3, 5, 2, 2, 5][k - 1], c = kid ? Math.min(3, 1 + (k >> 1)) : Math.min(6, 2 + (k >> 1)), b = empty(n), at = free(b); b[at] = p; let a = at; const t = [at]; for (let i = 0; i < c; i++) { const e = empty(n); e[a] = p; const L = go(e, n, a).filter(x => !t.includes(x)); if (!L.length) return; a = pick(L); t.push(a); b[a] = -pick([1, 1, 2, 3, 4]); } const path = eat(b, n, at); return path && { n, b, at, path }; },
  safe(k) { const n = k < 4 ? 5 : 8, b = empty(n), p = k < 3 ? pick([4, 6]) : pick([2, 3, 4, 5, 6]), at = free(b); b[at] = p; for (let i = 0; i < (k < 3 ? 1 : k < 7 ? 2 : 3); i++) b[free(b)] = -pick(k < 3 ? [4, 5] : [1, 2, 3, 4, 5]); const s = pos(b, n), L = pseudo(s, at), ok = L.filter(m => !hits(apply(s, m), m.to, -1)); return L.length > 2 && ok.length === 1 && { n, b, at, move: ok[0] }; },
  check(k) { const n = k < 3 ? 5 : 8, b = empty(n), a = free(b); b[a] = 6; let e; do e = free(b); while (near(n, a, e)); b[e] = -6; for (let i = 0; i < (k < 3 ? 1 : 2); i++) b[free(b)] = pick([2, 3, 4]); for (let i = 0; i < (k < 5 ? 1 : 2); i++) b[free(b)] = -pick([4, 5, 3, 2]); const s = pos(b, n), L = moves(s); return check(s) && !hits(s, e, 1) && L.length && L.length < 8 && pseudo(s).length > L.length + 2 && { n, b, move: L[0] }; },
  mate(k) { const n = k < 3 ? 5 : 8, b = empty(n), W = k < 3 ? [5, 4] : k < 5 ? pick([[5, 4], [4, 4], [5, 3], [5, 2]]) : pick([[4, 4, 2], [5, 2, 1], [4, 3, 2], [5, 3, 1], [4, 2, 3]]), e = rnd(0, 3) ? pick(b.map((_, i) => i).filter(i => i < n || i >= n * n - n || i % n === 0 || i % n === n - 1)) : free(b); b[e] = -6; let a; do a = free(b); while (near(n, a, e)); b[a] = 6; for (const p of W) { let i; do i = free(b); while (p === 1 && (i < n || i >= n * n - n)); b[i] = p; } for (let i = 0; i < (k < 4 ? 0 : k < 7 ? 2 : 3); i++) { const p = pick([1, 1, 2, 3, 4]); let q; do q = free(b); while (p === 1 && (q < n || q >= n * n - n)); b[q] = -p; } const s = pos(b, n); if (check(s) || hits(s, e, 1)) return; const M = moves(s).filter(m => { const q = apply(s, m); return check(q) && !moves(q).length; }); return M.length === 1 && (!M[0].promo) && { n, b, move: M[0] }; },
  // Мат, пат или ни то ни другое: ход чёрных
  stale(k) { const want = MAKE.want ??= pick(['mate', 'pat', 'none']), n = k < 4 ? 5 : 8, b = empty(n), e = pick(b.map((_, i) => i).filter(i => i < n || i >= n * n - n || i % n === 0 || i % n === n - 1)); b[e] = -6; let a; do a = free(b); while (near(n, a, e)); b[a] = 6; for (const p of k < 4 ? [5] : pick([[5], [4, 4], [5, 2], [4, 3], [5, 4]])) b[free(b)] = p; const s = pos(b, n, -1), L = moves(s), c = check(s), is = L.length ? 'none' : c ? 'mate' : 'pat'; if (is !== want || is === 'none' && L.length > 3) return; MAKE.want = null; return { n, b, is, c, left: L.length ? L[0].to : -1 }; },
};
export function puzzle(kind, step = 1, kid = false) { let z, k = Math.min(step, 10); MAKE.want = null; for (let i = 1; !z; i++) { if (i % 60000 === 0 && k > 1) k--; z = MAKE[kind](k, kid); } return { ...z, kind }; }
// Этот же файл работает в отдельном потоке, чтобы размышления соперника не тормозили картинку
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = e => { const { id, f, a } = e.data; postMessage({ id, r: f === 'think' ? think(...a) : puzzle(...a) }); };
let W, id = 0; const wait = new Map(); export function ask(f, ...a) { if (!W) { W = new Worker(new URL('./chess.js', import.meta.url), { type: 'module' }); W.onmessage = e => { wait.get(e.data.id)?.(e.data.r); wait.delete(e.data.id); }; } return new Promise(r => { wait.set(++id, r); W.postMessage({ id, f, a }); }); }
