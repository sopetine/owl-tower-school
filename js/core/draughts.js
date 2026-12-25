// Русские шашки без графики: правила, соперник, задачи. Доска = массив n×n, a1 = 0; 1 простая, 2 дамка, минус = чёрные. Белые идут вверх.
const D = [[1, 1], [1, -1], [-1, 1], [-1, -1]], rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
export const start = (n = 8, rows = 3) => Array.from({ length: n * n }, (_, i) => { const r = i / n | 0; return (r + i % n) % 2 ? 0 : r < rows ? 1 : r >= n - rows ? -1 : 0; });
// Бой: побитые шашки остаются на доске до конца хода, дважды через одну прыгать нельзя. Простая, дойдя до края, бьёт дальше как дамка.
function jumps(b, n, at, p, path, cap, out) {
  const side = Math.sign(p), king = p * side === 2, r = at / n | 0, c = at % n; let any = false;
  for (const [y, x] of D) {
    let R = r + y, C = c + x; if (king) while (R >= 0 && C >= 0 && R < n && C < n && !b[R * n + C]) R += y, C += x;
    if (R < 0 || C < 0 || R >= n || C >= n) continue; const e = R * n + C; if (b[e] * side >= 0 || cap.includes(e)) continue;
    R += y; C += x; const land = []; while (R >= 0 && C >= 0 && R < n && C < n && !b[R * n + C]) { land.push(R * n + C); if (!king) break; R += y; C += x; }
    if (!land.length) continue; any = true; const next = [...cap, e], more = [], stop = [];
    for (const l of land) { const row = l / n | 0, q = row === (side > 0 ? n - 1 : 0) ? 2 * side : p; if (!jumps(b, n, l, q, [...path, l], next, more)) stop.push({ path: [...path, l], cap: next, to: l, p: q }); }
    out.push(...(more.length ? more : stop)); // если с какого-то поля можно бить дальше, надо выбрать его
  }
  return any;
}
export function moves(b, side, n = 8) {
  const out = []; for (let i = 0; i < b.length; i++) if (b[i] * side > 0) { const p = b[i]; b[i] = 0; jumps(b, n, i, p, [i], [], out); b[i] = p; }
  if (out.length) { const seen = new Set(); return out.filter(m => { const k = m.path[0] + ',' + m.to + ',' + [...m.cap].sort(); return !seen.has(k) && seen.add(k); }); }
  for (let i = 0; i < b.length; i++) { const p = b[i]; if (p * side <= 0) continue; const king = p * side === 2, r = i / n | 0, c = i % n; for (const [y, x] of D) { if (!king && y !== side) continue; let R = r + y, C = c + x; while (R >= 0 && C >= 0 && R < n && C < n && !b[R * n + C]) { out.push({ path: [i, R * n + C], cap: [], to: R * n + C, p: !king && R === (side > 0 ? n - 1 : 0) ? 2 * side : p }); if (!king) break; R += y; C += x; } } }
  return out;
}
export const apply = (b, m) => { const a = b.slice(); a[m.path[0]] = 0; for (const e of m.cap) a[e] = 0; a[m.to] = m.p; return a; };
export const count = (b, side) => b.reduce((s, p) => s + (p * side > 0), 0);

// Соперник: перебор с отсечением, форсированный бой досматривается до конца
const worth = (b, n) => { let s = 0; for (let i = 0; i < b.length; i++) { const p = b[i]; if (!p) continue; const r = i / n | 0, c = i % n, k = Math.sign(p), up = k > 0 ? r : n - 1 - r; s += k * (p * k === 2 ? 330 : 100 + up * 3 + (c > 1 && c < n - 2 ? 4 : 0) + (up === 0 ? 7 : 0)); } return s; };
let stopAt, nodes; function deep(b, side, n, d, lo, hi, ply) {
  if (!(++nodes & 511) && Date.now() > stopAt) throw 0; const L = moves(b, side, n); if (!L.length) return ply - 1e5; if (d <= 0 && (!L[0].cap.length || d < -10)) return worth(b, n) * side;
  L.sort((x, y) => y.cap.length - x.cap.length); for (const m of L) { const v = -deep(apply(b, m), -side, n, d - 1, -hi, -lo, ply + 1); if (v > lo) lo = v; if (lo >= hi) break; } return lo;
}
// depth = глубина, slip = вероятность случайного хода, ms = предел времени
export function think(b, side, n = 8, { depth = 4, slip = 0, ms = 350 } = {}) {
  let L = moves(b, side, n); if (L.length < 2) return L[0]; if (Math.random() < slip) return pick(L); L = L.map(m => ({ m, v: Math.random() })); stopAt = Date.now() + ms; nodes = 0;
  try { for (let d = 1; d <= depth; d++) { let lo = -1e9; const V = []; for (const x of L) { const v = -deep(apply(b, x.m), -side, n, d - 1, -1e9, -lo + 12, 1); V.push(v); lo = Math.max(lo, v); } L.forEach((x, i) => { x.v = V[i] + Math.random() * 6; }); L.sort((x, y) => y.v - x.v); } } catch (e) { if (e !== 0) throw e; } return L[0].m;
}

// Задачи. kind: 'max' = найди самый большой бой, 'gift' = отдай шашку и побей больше
const best = L => L.reduce((s, m) => Math.max(s, m.cap.length), 0);
export function puzzle(step = 1, kid = false, ms = 900) {
  const n = kid ? 6 : 8, end = Date.now() + ms, gift = !kid && step > 4 && Math.random() < .75, want = kid ? (step < 4 ? 1 : 2) : gift ? 2 : Math.min(2 + (step > 2) + (step > 7), 4); let spare = null;
  const free = Array.from({ length: n * n }, (_, i) => i).filter(i => ((i / n | 0) + i % n) % 2 === 0);
  for (let k = 0; Date.now() < end; k++) {
    const b = Array(n * n).fill(0), w = kid ? rnd(1, 3) : rnd(3, 6), a = kid ? rnd(want, 4) : rnd(Math.max(3, want), 7); let put = (c, side) => { while (c) { const i = pick(free), r = i / n | 0; if (b[i] || r === (side > 0 ? n - 1 : 0) || (side > 0 ? r > n - 3 : r < 2)) continue; b[i] = side; c--; } }; put(w, 1); put(a, -1); if (!kid && step > 3 && Math.random() < .3) b[b.indexOf(1)] = 2;
    const L = moves(b, 1, n); if (!L.length) continue;
    if (!gift) { const m = best(L); if (m !== want) continue; const top = L.filter(x => x.cap.length === m); if (top.length > 1 || !kid && L.length < 2) continue; return { n, b, kind: 'max', win: m, move: top[0] }; }
    if (L[0].cap.length) { if (!spare && best(L) > 1 && L.filter(x => x.cap.length === best(L)).length === 1 && L.length > 1) spare = { n, b, kind: 'max', win: best(L), move: L.find(x => x.cap.length === best(L)) }; continue; }
    if (moves(b, -1, n)[0]?.cap.length) continue; const good = L.filter(m => { const c = apply(b, m), Q = moves(c, -1, n); return Q[0]?.cap.length && Q.every(q => { const e = moves(apply(c, q), 1, n); return best(e) >= q.cap.length + want - (q.cap.length > 1 ? 1 : 0) && best(e) >= 2; }); }); if (good.length === 1) return { n, b, kind: 'gift', win: 0, move: good[0] };
  }
  return spare ?? puzzle(Math.min(step, 4), kid, 4000);
}
// Этот же файл работает в отдельном потоке, чтобы размышления соперника не тормозили картинку
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = e => { const { id, f, a } = e.data; postMessage({ id, r: f === 'think' ? think(...a) : puzzle(...a) }); };
let W, id = 0; const back = new Map(); export function ask(f, ...a) { if (!W) { W = new Worker(new URL('./draughts.js', import.meta.url), { type: 'module' }); W.onmessage = e => { back.get(e.data.id)?.(e.data.r); back.delete(e.data.id); }; } return new Promise(r => { back.set(++id, r); W.postMessage({ id, f, a }); }); }
