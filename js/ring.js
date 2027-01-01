// Большое кольцо: северная земля с холмами, горами и гоночной дорогой через шесть миров.
// Форма дороги = точки PTS, вершины = PEAK, миры = ZONES (цвет земли, свет, что растёт). Новый предмет = запись в grow своего мира.
import { profile, bead, pearl, petal, plume } from './core/forms.js';
import { fronds, twig, kelp, firSkirt, mushroom, spike, foliage } from './core/flora.js';
import { T, V3, rnd, pick, clamp, damp } from './core/engine.js';
import { clay, LOW } from './core/clay.js';
import { mistMaterial, clayMat, shinyMat } from './core/assets.js';
import { landAt, LANDS } from './far.js';
import { STAR, SMOKE, FLAKE, GLOW, RING as BUB, LEAF, HEART } from './core/fx.js';
import { SIZE, SX as WIDTH, FAR, EDGE, EZ, HILL, HUE3, gap, near, nearZ, wrap, lift } from './core/round.js';
const Q = Math.PI / 2, LR = [-1, 1], GOLD = ['#a8741e', '#ffd873'], WOOD = ['#5a3420', '#b8804c'], STONE = ['#66636e', '#a8a5b0'], RAIN = ['#ff5a5a', '#ffa03a', '#ffe25a', '#6ae07a', '#5ac8ff', '#6a7aff', '#c87aff'];
const soft = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// ——— Дорога: [x, z, высота]. Старт в первой точке, едут по порядку
const PTS = [[-48, -125, 0], [-53, -160, 1.6], [-45, -204, 5], [-18, -236, 7], [20, -227, 4], [52, -246, 7.5], [88, -234, 9.5], [104, -202, 7], [80, -176, 3.6], [97, -146, 3], [92, -112, 1], [60, -99, 0], [28, -121, 2.6], [-6, -103, 1], [-35, -101, 0]];
export const HALF = 4.6, LAKE = [-18, -172, 10]; // половина ширины дороги; озеро внутри кольца
const WAY = (() => { const c = new T.CatmullRomCurve3(PTS.map(([x, z, h]) => V3(x, h, z)), true, 'centripetal'); c.arcLengthDivisions = 2000; const L = c.getLength(), n = Math.round(L), P = c.getSpacedPoints(n).slice(0, n); return { L: n, P: P.map((p, i) => { const a = P[(i + 2) % n], b = P[(i - 2 + n) % n]; return { x: p.x, z: p.z, h: p.y, a: Math.atan2(a.x - b.x, a.z - b.z) }; }) }; })();
export const LEN = WAY.L, SITES = [1.8, 4.55, 11.55].map(k => { const i = Math.floor(k), u = k - i, x = PTS[i][0] * (1 - u) + PTS[i + 1][0] * u, z = PTS[i][1] * (1 - u) + PTS[i + 1][1] * u; return spotOn(x, z).s; }); // где стоят ворота с ответами
// Точка дороги: s = метров от старта, off = вбок от середины
export function road(s, off = 0) { s = (s % LEN + LEN) % LEN; const i = Math.floor(s), u = s - i, p = WAY.P[i], q = WAY.P[(i + 1) % LEN], a = p.a + Math.atan2(Math.sin(q.a - p.a), Math.cos(q.a - p.a)) * u; return { x: p.x + (q.x - p.x) * u + Math.cos(a) * off, z: p.z + (q.z - p.z) * u - Math.sin(a) * off, a }; }
// Где на дороге точка: s, вбок off, расстояние d. from = где искать (рядом с прошлым местом), иначе везде
export function spotOn(x, z, from) { let b = 1e9, s = 0; const n = from === undefined ? LEN : 24, o = from === undefined ? 0 : Math.round(from) - 12; for (let k = 0; k < n; k++) { const i = ((o + k) % LEN + LEN) % LEN, p = WAY.P[i], d = gap(x - p.x) ** 2 + (z - p.z) ** 2; if (d < b) { b = d; s = i; } } const p = WAY.P[s], dx = gap(x - p.x), dz = z - p.z; return { s: s + dx * Math.sin(p.a) + dz * Math.cos(p.a), off: dx * Math.cos(p.a) - dz * Math.sin(p.a), d: Math.sqrt(b) }; }
// Дорожки из старых земель к кольцу: [x1, z1, x2, z2]
const JOIN = [[4.8, -76, 6, -106], [48, -76, 56, -99], [-44, -76, -40, -106], [102, -76, 94, -108], [4.8, -274, 2, -233], [48, -274, 49, -245], [-44, -274, -28, -230], [102, -274, 90, -234]];
export const LANES = JOIN.map(j => [...j, 2.6]);
// ——— Горы: [x, z, высота, ширина]. Мир замкнут, поэтому хребет у края виден с обеих сторон
export const PEAK = [[22, -176, 25, 21], [48, -198, 15, 15], [44, -158, 11, 14], [2, -198, 9, 13], [118, -128, 20, 17], [122, -172, 29, 20], [-72, -196, 22, 17], [-71, -146, 17, 15], [119, -224, 20, 16], [-64, -240, 15, 15], [70, -262, 9, 12], [24, -258, 10, 12], [-16, -262, 8, 11], [28, -88, 5, 10], [-22, -86, 4, 9], [76, -90, 4, 9], [62, -214, 6, 11], [68, -132, 7, 12]];
export const TOP = [22, -176]; // самая высокая вершина внутри кольца

// ——— Миры по порядку дороги. ground = цвет земли, air = воздух: туман, свет сверху и снизу, луна; mote = что летает вокруг
export const ZONES = [
  { id: 'fir', name: 'Зимняя аллея', ground: '#ffffff', post: '#ffc46a', air: { fog: '#1c2450', far: 100, up: '#7c90d8', low: '#33304a', k: .55, moon: '#b8ccff' } },
  { id: 'candy', name: 'Сладкое царство', ground: '#ffb4d6', post: '#ff7ab8', air: { fog: '#6a3064', far: 95, up: '#ffb4dc', low: '#6a3a58', k: .72, moon: '#ffd8ee' } },
  { id: 'sea', name: 'Подводный мир', ground: '#4fb0b8', post: '#5affe0', air: { fog: '#0a4460', far: 78, up: '#6ae0f0', low: '#0e4a58', k: .72, moon: '#a8f4ff' } },
  { id: 'space', name: 'Звёздная долина', ground: '#8474c0', post: '#b08aff', air: { fog: '#120a34', far: 105, up: '#8a78e8', low: '#2a1a58', k: .6, moon: '#d0c4ff' } },
  { id: 'wild', name: 'Грибные джунгли', ground: '#6aa85a', post: '#b8ff5a', air: { fog: '#12402c', far: 80, up: '#a8e88a', low: '#24482a', k: .66, moon: '#e4ffc8' } },
  { id: 'sky', name: 'Радужные облака', ground: '#ffdfe0', post: '#ffe27a', air: { fog: '#8a6aa0', far: 100, up: '#ffdcc0', low: '#8a78b8', k: .85, moon: '#fff0d4' } },
];
export const zoneAt = s => Math.floor(((s / LEN + 1 / 12) % 1 + 1) % 1 * 6);
const COL = ZONES.map(q => new T.Color(q.ground));

// Высоты и цвет земли. Считается один раз при запуске
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z, n) => { x *= n / SIZE; z *= n / SIZE; const i = Math.floor(x), j = Math.floor(z), u = soft(0, 1, x - i), v = soft(0, 1, z - j), a = i => (i % n + n) % n; return (hash(a(i), j) * (1 - u) + hash(a(i + 1), j) * u) * (1 - v) + (hash(a(i), j + 1) * (1 - u) + hash(a(i + 1), j + 1) * u) * v; };
export function shape() {
  const N = SIZE, W = new Float32Array(N * N), H = new Float32Array(N * N), D = new Float32Array(N * N).fill(99), R = 23;
  const press = (x, z, h, half) => { const X = Math.round(x - EDGE), Z = Math.round(z - EZ); for (let j = Math.max(0, Z - R); j <= Math.min(N - 1, Z + R); j++) for (let i = X - R; i <= X + R; i++) { const d = Math.hypot(i + EDGE - x, j + EZ - z); if (d > R) continue; const o = j * N + (i % N + N) % N, k = 1 / (d * d + 1.5) ** 2; W[o] += k; H[o] += k * h; D[o] = Math.min(D[o], d - half); } };
  for (const p of WAY.P) press(p.x, p.z, p.h, HALF); for (let r = 0; r < LAKE[2]; r += 1.5) for (let a = 0; a < 6.28; a += 1.5 / (r + 1)) press(LAKE[0] + Math.sin(a) * r, LAKE[1] + Math.cos(a) * r, 1.4, 1.5);
  for (const [a, b, c, d] of JOIN) { const n = Math.ceil(Math.hypot(c - a, d - b)), e = WAY.P[Math.round(spotOn(c, d).s) % LEN].h; for (let i = 0; i <= n; i++) press(a + (c - a) * i / n, b + (d - b) * i / n, e * soft(.1, 1, i / n), 1.4); }
  for (const q of NEST) for (const [x, z, R] of [q.boss, q.make]) { const e = WAY.P[Math.round(spotOn(x, z).s + LEN) % LEN].h + .5; for (let r = 0; r < R; r += 1.5) for (let a = 0; a < 6.28; a += 1.5 / (r + 1)) press(x + Math.sin(a) * r, z + Math.cos(a) * r, e, 1); }
  const c = new T.Color(), white = new T.Color('#fff');
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i, g = j * WIDTH + i, x = i + EDGE, z = j + EZ, edge = soft(1, 16, j) * soft(1, 16, N - j); let t = noise(x, z, 8) * 4.4 + noise(x, z, 17) * 1.9 + noise(x, z, 41) * .7 - 1.6; const crag = 1 - Math.abs(noise(x, z, 22) * 2 - 1);
    for (const [a, b, h, r] of PEAK) { const d = Math.hypot(gap(x - a), z - b) / r; if (d < 2.4) t += h * Math.exp(-d * d * 1.5) * (.78 + crag * .4); }
    const w = soft(1.2, 19, D[o]), flat = W[o] ? H[o] / W[o] : 0, k = w * w * (3 - 2 * w) * .5 + w * .5; HILL[g] = Math.max(0, (flat * (1 - k) + Math.max(0, t) * k)) * edge;
    // Цвет: миры плавно переходят друг в друга, на вершинах лежит снег, у старых земель всё белое
    let sw = 0; c.setRGB(0, 0, 0); for (let q = 0; q < LEN; q += 9) { const p = WAY.P[q], k = 1 / (gap(x - p.x) ** 2 + (z - p.z) ** 2 + 40) ** 2.5, C = COL[zoneAt(q)]; sw += k; c.r += C.r * k; c.g += C.g * k; c.b += C.b * k; }
    c.multiplyScalar(1 / sw).lerp(white, Math.max(1 - soft(2, 22, Math.min(j, N - j)), soft(9, 14, HILL[g] - 2 + noise(x, z, 41) * 4))); HUE3[g * 3] = c.r; HUE3[g * 3 + 1] = c.g; HUE3[g * 3 + 2] = c.b;
  }
}
// ——— Гнёзда: где в каждом мире живёт босс (ровная поляна), где злюки, где собирают большую вещь и где пружины. Ищутся сами: в стороне от дороги, тропинок, озера и друг от друга
export const NEST = (() => {
  const used = [], far = (x, z, R) => { if (z < EZ + 12 + R || z > EDGE - 10 - R || Math.hypot(gap(x - TOP[0]), z - TOP[1]) < 6 + R || Math.hypot(x - LAKE[0], z - LAKE[1]) < LAKE[2] + R + 1 || Math.hypot(x + 39, z + 124) < 5 + R || spotOn(x, z).d < HALF + R + 1.2) return false; for (const [a, b, c, d] of LANES) { const t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)); if (Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) < R + 1.6) return false; } return used.every(([a, b, r]) => Math.hypot(gap(x - a), z - b) > r + R + .6); };
  const find = (i, R, d0, at) => { for (let e = 0; e < 14; e += 1.5) for (let k = 0; k < 18; k++) for (const s of LR) { const m = LEN * i / 6 + at + (k % 2 ? 1 : -1) * k * 2.2, p = road(m, s * (HALF + R + d0 + e)), x = wrap(p.x); if (far(x, p.z, R)) { used.push([x, p.z, R]); return [x, p.z, R]; } } return [road(LEN * i / 6, HALF + 3).x, road(LEN * i / 6, HALF + 3).z, R]; };
  const N = ZONES.map((_, i) => ({ boss: find(i, 6.5, 2.5, 6) })); ZONES.forEach((_, i) => { N[i].make = find(i, 4.6, 1.8, -18); }); ZONES.forEach((_, i) => { N[i][0] = [find(i, 2.4, 2.5, 26), find(i, 2.4, 2.5, -30)]; N[i][1] = [find(i, 2.4, 4, 34), find(i, 2.4, 4, -6)]; N[i].pads = [find(i, 1.2, 1.4, 16), find(i, 1.2, 1.4, -10), find(i, 1.2, 1.4, 36)]; }); for (let j = 0; j < 15; j++) ZONES.forEach((_, i) => { (N[i].fun ??= []).push(find(i, 1.9, 1.2 + j % 3 * 2.6, -42 + (j * 5 % 15) * 6)); }); return N;
})();
// ——— Обочина: места вдоль всей дороги в два ряда, по мирам. Из них по очереди берут место злюки, жители, вещи и сундуки
export const SIDE = (() => {
  const L = ZONES.map(() => []), big = NEST.flatMap(q => [q.boss, q.make, ...q.pads, ...q.fun]), clear = (x, z) => !big.some(([a, b, r]) => Math.hypot(gap(x - a), z - b) < r + 1.2) && Math.hypot(x - LAKE[0], z - LAKE[1]) > LAKE[2] + 2.5 && Math.hypot(x + 39, z + 124) > 7 && !LANES.some(([a, b, c, d]) => { const t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)); return Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) < 3.4; });
  for (const [row, step] of [[2.3, 4.6], [6.4, 6.2], [11, 6.4], [16, 7.6]]) for (let m = 0; m < LEN; m += step) for (const e of LR) { const p = road(m + (e > 0 ? step / 2 : 0), e * (HALF + row + (m * 7 % 3) * .5)), x = wrap(p.x), i = zoneAt(m), q = spotOn(x, p.z); if (Math.abs(((m / LEN * 6 + .5) % 1) * 91 - 0) < 4 || q.d < HALF + 1.6 || !clear(x, p.z) || L.some(l => l.some(([a, b]) => Math.hypot(gap(x - a), p.z - b) < 3))) continue; L[i].push([x, p.z]); }
  return L.map((l, i) => { const out = [], n = l.length; let k = i; for (let j = 0, st = [7, 11, 13, 17].find(s => n % s); j < n; j++) { out.push(l[k % n]); k += st; } return out; });
})();
// Взять n следующих мест мира i
const used = ZONES.map(() => 0);
export const seat = (i, n, R) => Array.from({ length: n }, () => { const q = SIDE[i][used[i]++ % SIDE[i].length]; return R ? [...q, R] : q; });
export const race = () => WAY.P.map(p => [p.x, p.z, HALF]);

// ——— Предметы. У каждого детали обычные (p) и светящиеся (l), r = радиус преграды, k = размер от и до, n = как часто, at = от какого до какого расстояния от края дороги, up = парит на высоте, top = любит горы
const spiral = (n, h0, h1, r0, r1, s, c) => Array.from({ length: n }, (_, i) => { const k = i / (n - 1), a = i * 1.05, r = r0 + (r1 - r0) * k; return [bead, c[i % c.length], Math.sin(a) * r, h0 + (h1 - h0) * k, Math.cos(a) * r, s]; });
const petals = (n, r, y, s, c, tip = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return [plume, c, Math.sin(a) * r, y, Math.cos(a) * r, s, [tip, a, 0, 'YXZ']]; });
const stick = new T.CylinderGeometry(.172, .172, .37, 10);
const cane = Array.from({ length: 13 }, (_, i) => { const k = i / 12, a = Math.max(0, k - .6) / .4 * 3.3, y = k < .6 ? k / .6 * 2.6 : 2.6 + Math.sin(a) * .62, x = k < .6 ? 0 : .62 - Math.cos(a) * .62; return [stick, i % 2 ? '#ffffff' : ['#c8203a', '#ff5a6a'], x, y + .1, 0, [1, k < .6 ? 1.061 : 1.292, 1], [0, 0, k < .6 ? 0 : -a]]; });
const postBase = profile([[0, 0], [.009, .148], [.077, .15], [.14, .081], [.431, .064], [.536, .174], [.592, .138], [.599, 0]], 8);
const crystal = profile([[-1, 0], [-.41, 1], [.58, .741], [1, 0, 0, .134]], 6);
const bell = profile([[-1, 0], [-.736, .68], [-.19, 1], [.536, .954], [1, 0]], 8);
const branch = (c, list) => list.flatMap(([x, z, h, lx, lz]) => {
  const len = Math.hypot(lx, lz), a = Math.atan2(lx, lz);
  return [[twig, c, x + lx / 2, h / 2, z + lz / 2, [.134, Math.hypot(h, len), .134], [Math.atan2(len, h), a, 0, 'YXZ']],
    [bead, c[1], x + lx, h * .98, z + lz, .2], [petal, c, x + lx * .75, h * .714, z + lz * .75, [.122, .354, .313], [.869, a + 1.3, 0, 'YXZ']]];
});
const cap = (c, x, y, z, s, dots = 6) => [[mushroom, c, x, y, z, [s, s * .72, s]], ['disc', ['#e8d8b8', '#fff2d8'], x, y, z, [s * .93, .08, s * .93]], ...Array.from({ length: dots }, (_, i) => { const a = i * 2.4, r = .34 + (i % 3) * .2; return [bead, '#fff6e0', x + Math.sin(a) * r * s, y + Math.sqrt(1 - r * r) * s * .71, z + Math.cos(a) * r * s, [.12 * s, .05 * s, .12 * s]]; })];
const envelope = profile([[.438, 0], [.597, .289], [1.57, 1.055], [2.38, 1.466], [3.06, 1.449], [3.669, 1.209], [4.153, .731], [4.35, 0]], 24,
  (p, i) => { if (i % 2) { p[0] *= .941; p[2] *= .941; } });
const KIND = {
  fir: { model: ['tree_pine_orange_large', 'tree_pine_orange_medium', 'tree_pine_orange_small'], r: .5 },
  xmas: { p: [['tube', WOOD, 0, .5, 0, [.24, 1.1, .24]], ...[0, 1, 2, 3].map(i => [firSkirt, ['#0b3a36', '#2f9468'], 0, 1.5 + i * .85, 0, [1.5 - i * .32, 1.5, 1.5 - i * .32]])], l: [...spiral(24, 1.05, 4.5, 1.36, .2, .085, ['#ffd24a', '#ff5a7a', '#5ad8ff', '#8dff7a']), ['star', '#ffe88a', 0, 5, 0, .34]], r: .7 },
  ice: { p: [[crystal, ['#7ab8ff', '#e6f4ff'], 0, .9, 0, [.42, 1.4, .42]], [crystal, ['#7ab8ff', '#e6f4ff'], .5, .5, .1, [.26, .9, .26], [0, 0, -.4]], [crystal, ['#8ac8ff', '#ffffff'], -.42, .45, .2, [.24, .8, .24], [.2, 0, .45]]], r: .6, shiny: 1 },
  gifts: { p: [['box', '#b83a4a', 0, .45, 0, .9], ['slab', '#ffe08a', 0, .45, 0, [.18, .93, .93]], ['box', '#3a7ac8', .8, .32, .3, .64], ['slab', '#ffffff', .8, .32, .3, [.66, .66, .13]], ['box', '#4aa86a', .2, 1.12, .05, .46], ['ring', '#ffe08a', .2, 1.4, .05, [.14, .12, .4]]], r: 1 },
  lolly: { p: [['tube', '#fff6ec', 0, 1.2, 0, [.08, 2.4, .08]], ['tube', '#ffffff', 0, 2.9, 0, [.92, .22, .92], [Q, 0, 0]]], l: [0, 1, 2].flatMap(i => LR.map(s => ['ring', ['#ff4a8a', '#ffb03a', '#5ad8ff'][i], 0, 2.9, s * .1, [.24 + i * .27, .24 + i * .27, .32]])), r: .35 },
  cane: { p: cane, r: .35 },
  cupcake: { p: [['cup', ['#c8783a', '#ffc88a'], 0, .55, 0, [1, 1.1, 1]], ['ball', ['#ff8ac0', '#ffd0e8'], 0, 1.2, 0, [1.1, .55, 1.1]], ['ball', ['#ff9acb', '#ffe0f0'], .05, 1.65, 0, [.82, .46, .82]], ['ball', ['#ffaad4', '#fff0f8'], 0, 2.05, 0, [.5, .4, .5]], ['ball', ['#b8182e', '#ff4a5a'], 0, 2.5, 0, .24], ...Array.from({ length: 12 }, (_, i) => ['pill', RAIN[i % 7], Math.sin(i * 2.4) * .92, 1.42 + i % 3 * .16, Math.cos(i * 2.4) * .92, [.09, .12, .09], [i, i, 0]])], r: 1.1 },
  cream: { p: [['cup', ['#a8662e', '#e8b070'], 0, .9, 0, [.72, 1.8, .72]], ['ball', ['#ffd8a8', '#fff2dc'], 0, 2.1, 0, .85], ['ball', ['#a86ad8', '#e0b8ff'], .12, 3, .05, .68], ['ball', ['#5ac8b0', '#c0ffe8'], -.05, 3.75, 0, .5], ['tube', ['#8a4a24', '#d89a5a'], .5, 3.6, 0, [.09, 1.5, .09], [0, 0, -.5]]], r: .8 },
  gum: { p: [['half', '#ffffff', 0, 0, 0, [.62, .74, .62]]], dye: RAIN, r: .55, shiny: 1 },
  donut: { p: [['ring', ['#a8662e', '#e8b070'], 0, 1.1, 0, [1, 1, 1.5]], ['ring', ['#ff6ab0', '#ffb0dc'], 0, 1.1, .1, [1, 1, 1.35]], ...Array.from({ length: 14 }, (_, i) => [bead, RAIN[i % 7], Math.sin(i * .449) * (1 + (i % 3 - 1) * .1), 1.1 + Math.cos(i * .449) * (1 + (i % 3 - 1) * .1), .4, [.043, .096, .048], [0, 0, i]])], r: .8 },
  coral: { p: branch(['#c8324a', '#ff9a7a'], [[0, 0, 2.4, 0, 0], [0, 0, 2, .7, .1], [0, 0, 1.9, -.7, .2], [.3, 0, 2.7, .35, -.3], [-.3, 0, 1.4, -.3, .6], [.1, 0, 1.3, .5, .6]]), r: .7 },
  fan: { p: branch(['#7a3ad8', '#e0a0ff'], [[0, 0, 1.5, 0, 0], [0, 0, 1.8, .45, 0], [0, 0, 1.8, -.45, 0], [0, 0, 1.5, .9, 0], [0, 0, 1.5, -.9, 0], [0, 0, 1, 1.15, .1], [0, 0, 1, -1.15, .1]]), r: .7 },
  weed: { p: [0, 1, 2, 3, 4].flatMap(i => { const x = Math.sin(i * 2.5) * .5, z = Math.cos(i * 2.5) * .5, h = 1.5 + i * .45; return [[kelp, ['#0e6a52', '#5ae0a0'], x, h * .505, z, [.143, h * .519, .149], [0, i, 0]]]; }), r: 0 },
  anemone: { p: [['cup', ['#c85a8a', '#ff9ac0'], 0, .35, 0, [.6, .7, .6]]], l: Array.from({ length: 14 }, (_, i) => { const a = i * 2.4, r = .12 + i % 3 * .19; return [spike, ['#ff7ad0', '#ffe0a0'], Math.sin(a) * r, 1, Math.cos(a) * r, [.064, .363, .064], [Math.cos(a) * r, 0, -Math.sin(a) * r]]; }), r: .6 },
  shell: { p: [['ball', ['#d89ac8', '#fff0f8'], 0, .24, 0, [1, .26, .8]], ...[-3, -2, -1, 0, 1, 2, 3].map(i => [petal, i % 2 ? '#ffb8d8' : '#ffe8f4', Math.sin(i * .36) * .72, .32 + Math.cos(i * .36) * .72, -.5, [.196, .661, .521], [-.35, 0, -i * .36]])], l: [['ball', '#fff6e8', 0, .62, .12, .28]], r: .9 },
  reef: { p: [['low', ['#1a4a5a', '#5a9aa0'], 0, .5, 0, [1.4, .9, 1.1]], ['low', ['#1a4a5a', '#6aaaa8'], 1, .3, .4, [.8, .6, .7]], ['star', ['#ff7a2a', '#ffc06a'], .3, 1.32, .4, [.36, .36, .5], [-1, 0, .3]]], r: 1.4 },
  orb: { p: [['ball', '#ffffff', 0, 0, 0, 1], ['thin', ['#c8a868', '#ffe8b0'], 0, 0, 0, [1.6, 1.6, .5], [1.25, .3, 0]], ['thin', ['#a88a5a', '#ffd890'], 0, 0, 0, [1.95, 1.95, .35], [1.25, .3, 0]]], dye: ['#ff9a6a', '#7ac8ff', '#c89aff', '#ffd86a', '#7ae0b0'], up: [3.4, 5.6], r: 0 },
  moon: { p: [['ball', ['#7a78a0', '#d8d4f0'], 0, 0, 0, 1], ...[[.3, .5, .8], [-.6, .1, .75], [.2, -.4, .88], [-.2, .85, .4]].map(([x, y, z]) => ['ball', '#8a88b0', x, y, z, .2])], up: [3, 5], r: 0 },
  prism: { p: [[foliage, ['#20163b', '#765cad'], 0, .15, 0, [.889, .4, .78]], ['ico', '#7263b8', .511, .197, .193, [.347, .211, .257]]], l: [[crystal, ['#6a3aff', '#d8b0ff'], 0, 1.3, 0, [.36, 1.3, .36]], [crystal, ['#3a8aff', '#b0e8ff'], .5, .8, .15, [.24, .85, .24], [0, 0, -.35]], [crystal, ['#ff4ac8', '#ffc0f0'], -.45, .75, .1, [.22, .8, .22], [0, 0, .4]]], r: .7 },
  crater: { p: [['ring', ['#3a2e6a', '#8a7ac0'], 0, .06, 0, [1.9, 1.9, 1.6], [Q, 0, 0]], ['disc', '#241a4a', 0, .06, 0, [1.7, .06, 1.7]]], r: 0 },
  rocket: { p: [['pill', ['#c8d0e8', '#ffffff'], 0, 2.3, 0, [1.3, 1.7, 1.3]], ['cone', ['#c82a3a', '#ff6a5a'], 0, 4.5, 0, [.52, 1.2, .52]], ['tube', '#3a4a8a', 0, 2.9, .58, [.3, .12, .3], [Q, 0, 0]], ...[0, 1, 2].map(i => ['slab', ['#c82a3a', '#ff6a5a'], Math.sin(i * 2.094) * .75, .9, Math.cos(i * 2.094) * .75, [.12, 1.5, .8], [0, i * 2.094, 0]])], l: [['ball', '#8af0ff', 0, 2.9, .62, .22], ['cone', ['#ffe08a', '#ff7a2a'], 0, .25, 0, [.4, .8, .4], [Math.PI, 0, 0]]], r: .9 },
  shroom: { p: [['cup', ['#d8c8a0', '#fff2d8'], 0, 1.3, 0, [.42, 2.6, .42], [Math.PI, 0, 0]], ...cap('#ffffff', 0, 2.5, 0, 1.7, 8)], dye: ['#ff5a4a', '#ff9a3a', '#c86aff', '#4ab8e0'], r: .6 },
  caps: { p: [[twig, '#f0e0c0', 0, .4, 0, [.12, .8, .12]], [twig, '#f0e0c0', .5, .28, .2, [.1, .56, .1]], [twig, '#f0e0c0', -.4, .22, .3, [.09, .44, .09]]], l: [[mushroom, ['#2affc0', '#c0ffe8'], 0, .75, 0, [.5, .38, .5]], [mushroom, ['#2affc0', '#c0ffe8'], .5, .52, .2, [.36, .28, .36]], [mushroom, ['#2affc0', '#c0ffe8'], -.4, .4, .3, [.3, .24, .3]]], r: .4 },
  palm: { p: [...[0, 1, 2, 3, 4, 5].map(i => ['cup', ['#6a4424', '#b0804a'], i * i * .035, .4 + i * .72, 0, [.27 - i * .015, .8, .27 - i * .015], [0, 0, -i * .035]]), ...fronds(4.37, 8, 2.641, ['#1a6a32', '#6ad05a'], 1.071).map(q => (q[2] += .9, q)), ...[0, 1, 2].map(i => [pearl, WOOD, .9 + Math.sin(i * 2.1) * .28, 4.2, Math.cos(i * 2.1) * .28, .2])], r: .4 },
  fern: { p: [[foliage, ['#195836', '#72ba52'], 0, .137, 0, [.361, .266, .37]], ...fronds(.324, 9, 1.25, ['#145a2a', '#7ae06a'], .511)], r: 0 },
  bloom: { p: [['tube', ['#1a5a2a', '#4aa04a'], 0, .8, 0, [.07, 1.6, .07]], [petal, ['#1d723e', '#80c350'], .235, .5, 0, [.159, .356, .197], [0, .31, -1.051]], [petal, '#41984e', -.139, .795, 0, [.146, .29, .19], [-.31, 0, .72]]], l: [...petals(6, .36, 1.66, [.3, .1, .3], ['#ff6a3a', '#ffd06a'], -.5), ['ball', '#fff6b0', 0, 1.74, 0, .2]], r: .2 },
  totem: { p: [...[0, 1, 2].flatMap(i => [['box', [['#7a5a3a', '#c89a5a'], ['#3a7a6a', '#6ac0a0'], ['#a8483a', '#e88a5a']][i], 0, .6 + i * 1.15, 0, [1.1, 1.1, 1]], ...LR.map(s => ['ball', '#fff6e0', s * .25, .75 + i * 1.15, .5, .16]), ...LR.map(s => ['ball', '#241a14', s * .25, .75 + i * 1.15, .63, .07]), ['slab', '#2a1a14', 0, .36 + i * 1.15, .5, [.5, .14, .06]]]), ...LR.map(s => ['slab', GOLD, s * .85, 2.95, 0, [.8, .4, .16], [0, 0, s * .4]])], r: .8 },
  puff: { p: [['ball', ['#d8c8f0', '#ffffff'], 0, .6, 0, [1.3, .95, 1.1]], ['ball', ['#d8c8f0', '#ffffff'], 1.05, .4, .2, [.9, .7, .8]], ['ball', ['#e0c8e8', '#ffffff'], -1.05, .45, .1, [.95, .72, .85]], ['ball', ['#e8d0e8', '#fffaf4'], .3, 1.15, -.1, [.8, .65, .7]]], r: 1.4 },
  bow: { l: RAIN.map((c, i) => [new T.TorusGeometry(1, .045, 5, 26, Math.PI), c, 0, 0, 0, [2.3 - i * .19, 2.3 - i * .19, 2]]), p: LR.flatMap(s => [['ball', '#ffffff', s * 1.75, .2, 0, [.8, .5, .7]], ['ball', '#fff4ec', s * 2.2, .15, .3, [.5, .36, .5]]]), r: 0 },
  balloon: { p: [[envelope, ['#b49c9a', '#fff']], ['slab', GOLD, 0, -.084, 0, [.854, .068, .854]], ['box', WOOD, 0, -.35, 0, [.8, .6, .8]], ...LR.flatMap(s => LR.map(q => [twig, '#c8a878', s * .34, .339, q * .34, [.028, .916, .028]])), ['ring', GOLD, 0, 2.5, 0, [1.483, 1.483, .423], [Q, 0, 0]]], dye: ['#ff8a7a', '#7ac8ff', '#ffd86a', '#b89aff', '#8ae0a0'], up: [2.6, 5], r: 0 },
  wand: { p: [[twig, ['#8068af', '#fff3de'], 0, 1.1, 0, [.086, 2.2, .086]], [twig, GOLD, 0, 1.696, 0, [.102, .161, .102]], ['ring', '#ffb0d8', 0, 1.9, 0, [.13, .13, .5], [Q, 0, 0]]], l: [['star', ['#ffb03a', '#fff2a8'], 0, 2.55, 0, .5], ['gem', '#fffce6', 0, 2.55, .061, [.133, .133, .097]]], r: .25 },
  spin: { p: [['tube', '#ffffff', 0, 1.1, 0, [.05, 2.2, .05]], ...[0, 1, 2, 3, 4, 5].map(i => [petal, RAIN[i], Math.sin(i * 1.047) * .42, 2.2 + Math.cos(i * 1.047) * .42, .1, [.207, .427, .192], [.16, .321, -i * 1.047 - .437, 'ZXY']]), [bead, GOLD, 0, 2.2, .2, .12]], r: .25 },
};
// Что растёт в каждом мире: [предмет, как часто, размер от, до, от края дороги от, до]
const GROW = {
  fir: [['fir', 9, .85, 1.4, 3, 30], ['xmas', 4, .9, 1.25, 2.6, 8], ['ice', 3, .8, 1.6, 2.4, 20], ['gifts', 1, .8, 1, 2.4, 6]],
  candy: [['lolly', 5, .9, 1.7, 2.4, 22], ['cane', 5, .9, 1.7, 2.4, 22], ['cupcake', 3, .8, 1.6, 3, 24], ['cream', 3, .8, 1.5, 3, 24], ['gum', 6, .6, 1.6, 2, 20], ['donut', 2, .9, 1.4, 2.8, 14]],
  sea: [['coral', 5, .8, 1.7, 2.6, 24], ['fan', 4, .8, 1.6, 2.6, 22], ['weed', 7, .9, 1.9, 2.2, 26], ['anemone', 4, .7, 1.5, 2.2, 16], ['shell', 2, .8, 1.3, 2.4, 12], ['reef', 4, .7, 1.7, 3.4, 26]],
  space: [['orb', 4, .8, 2, 6, 24], ['moon', 2, .6, 1.3, 5, 22], ['prism', 6, .8, 1.8, 2.6, 24], ['crater', 4, .7, 1.5, 4, 22], ['rocket', 1, 1, 1.3, 4, 12]],
  wild: [['shroom', 5, .7, 1.7, 3.2, 26], ['caps', 5, .8, 1.7, 2.2, 18], ['palm', 5, .85, 1.35, 3, 26], ['fern', 7, .8, 1.7, 2.4, 22], ['bloom', 5, .8, 1.5, 2.2, 14], ['totem', 1, .9, 1.2, 3, 8]],
  sky: [['puff', 7, .8, 2, 3.6, 26], ['bow', 2, .8, 1.5, 4, 20], ['balloon', 3, .8, 1.3, 6, 24], ['wand', 5, .8, 1.4, 2.2, 14], ['spin', 4, .8, 1.3, 2.2, 14]],
};
// Арки на границах миров: ноги стоят по бокам дороги, sx и sy = полуширина и высота
const SX = HALF + 1.9, SY = 8.6, arc = (n, f) => Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * Math.PI; return f(Math.cos(a) * SX, Math.sin(a) * SY, a, i); }).flat();
const ARCH = {
  fir: { p: arc(17, (x, y, a, i) => [['low', ['#0f4a3a', '#3a9a6a'], x, y, 0, [.85, .8, .7]], ['gem', ['#8ac8ff', '#ffffff'], x * .93, y - .8, 0, [.12, .5, .12]]]), l: arc(24, (x, y, a, i) => [['ball', ['#ffd24a', '#ff5a7a', '#5ad8ff', '#8dff7a'][i % 4], x * 1.02, y, i % 2 ? .66 : -.66, .17]]) },
  candy: { p: arc(26, (x, y, a, i) => [['pill', i % 2 ? '#ffffff' : ['#c8203a', '#ff5a6a'], x, y, 0, [.95, .62, .95], [0, 0, a]]]), l: LR.flatMap(s => petals(6, .55, 0, .3, '#ff9ad0').map(([f, c, x, , z, k]) => [f, c, s * SX * .7 + x, SY * .72 + z, .5, k])) },
  sea: { p: arc(15, (x, y, a, i) => [['low', ['#a83a5a', '#ff8a7a'], x, y, 0, [.7, .7, .6]], ['pill', ['#c8324a', '#ffb09a'], x * 1.1, y * 1.07, i % 2 ? .3 : -.3, [.26, .5, .26], [0, 0, a - Q]]]), l: arc(12, (x, y) => [['ball', '#c0fff4', x * .9, y * .9, .3, .2]]) },
  space: { p: [[new T.TorusGeometry(1, .05, 8, 44, Math.PI), ['#4a3a8a', '#b8a0ff'], 0, 0, 0, [SX, SY, 7]], ...LR.map(s => ['ball', ['#ff9a6a', '#ffe0b0'], s * SX * .72, SY * .74, 0, .9]), ['ball', ['#5a8aff', '#c0e8ff'], 0, SY + .5, 0, 1.1], ['thin', GOLD, 0, SY + .5, 0, [1.8, 1.8, 2], [1.2, .3, 0]]], l: arc(16, (x, y, a, i) => [['star', i % 2 ? '#fff2a8' : '#a8e0ff', x * 1.08, y * 1.06, .2, .3]]) },
  wild: { p: [...arc(16, (x, y, a, i) => [['pill', ['#4a3a20', '#7a9a4a'], x, y, Math.sin(i * 1.4) * .3, [.7, .8, .7], [0, 0, a]], ['ball', ['#1a6a32', '#6ad05a'], x * .94, y * .93 - .3, .2, [.42, .6, .12], [0, 0, a]]]), ...LR.flatMap(s => cap(['#c83a2a', '#ff7a5a'], s * (SX + .5), 3.2, 0, 1.5))], l: arc(9, (x, y) => [['ball', '#d8ff7a', x * .86, y * .84 - .5, .3, .2]]) },
  sky: { l: RAIN.map((c, i) => [new T.TorusGeometry(1, .026, 6, 46, Math.PI), c, 0, 0, 0, [SX + 1 - i * .28, SY + 1 - i * .28, 8]]), p: LR.flatMap(s => [['ball', ['#e0d0f0', '#ffffff'], s * (SX + .3), .5, 0, [1.6, 1, 1.4]], ['ball', '#ffffff', s * (SX + 1.2), .4, .6, [1, .7, 1]]]) },
};
const START = { p: [...LR.flatMap(s => [['tube', STONE, s * SX, 3.6, 0, [.42, 7.2, .42]], ['disc', STONE, s * SX, .3, 0, [.9, .6, .9]], ['cone', ['#5a2ab0', '#a87aff'], s * SX, 8, 0, [.8, 1.7, .8]], ['ball', GOLD, s * SX, 9, 0, .22]]), ...Array.from({ length: 24 }, (_, i) => ['slab', (i % 12 + (i > 11)) % 2 ? '#ffffff' : '#241a3a', (i % 12 - 5.5) * 1.05, 6.1 + (i > 11 ? .72 : 0), 0, [1.05, .72, .16]])], l: [...Array.from({ length: 13 }, (_, i) => ['ball', i % 2 ? '#ffd24a' : '#ff9ad0', (i - 6) * 1.03, 7.4, 0, .15]), ['star', '#ffe88a', 0, 8.4, 0, .85]] };
const LINE = Array.from({ length: 36 }, (_, i) => ['slab', (i % 12 + Math.floor(i / 12)) % 2 ? '#ffffff' : '#1a1428', (i % 12 - 5.5) * HALF / 6, .05, (Math.floor(i / 12) - 1) * .76, [HALF / 6, .08, .76]]);
// Стрелки-ускорители на дороге: сколько метров от старта и вбок
export const PADS = [[38, 1.5], [150, -1.6], [205, 1.6], [262, -1], [300, 1.8], [352, -1.6], [398, 1.2], [LEN - 38, 0]];
const CHEV = [0, 1, 2].flatMap(i => LR.map(s => ['slab', ['#ffd24a', '#ff9a3a', '#ff5a8a'][i], s * .5, .1, .9 - i * .85, [1.25, .07, .32], new T.Quaternion().setFromEuler(new T.Euler(0, s * .7, 0))]));

// Поставить всё на карту. L = { lit(детали), lightMat, Field } из world.js и assets.js
export function plant(Y, { lit, lightMat }) {
  const { F, scene: s, blobs, field, leaf, lite } = Y; let sd = 41; const R = (a = 0, b = 1) => a + (b - a) * ((sd = sd * 16807 % 2147483647) / 2147483647), G = {};
  const set = (id, x, z, ry, k, sink = 0) => {
    const D = KIND[id], y = lift(x, z) - sink + (D.up ? R(...D.up) * Math.max(1, k * .8) : 0), tint = D.dye ? D.dye[Math.floor(R(0, D.dye.length))] : '#fff';
    if (D.model) { const it = field.add(D.model[Math.floor(R(0, 3))], x, y - .05, z, ry, k); Y.trees.push(it); } else { G[id] ??= [D.p && clay(D.p, LOW), D.l && lit(D.l)]; const [p, l] = G[id]; const a = p && leaf.add(p, x, y, z, ry, k, { tint, sway: ['weed', 'anemone', 'fern', 'bloom', 'caps', 'shroom'].includes(id) ? 'grass' : id === 'palm' }), c = l && lite.add(l, x, y, z, ry, k); (Y.plants ??= []).push({ id, x, z, a, c, r: (D.r || .45) * k + .75, k, dye: tint, t: 0 }); }
    if (D.r) { F.post(x, z, D.r * k); blobs.push([x, z, D.r * k * 1.9 + .3, .6]); } else if (D.up) blobs.push([x, z, k * 1.6, .35]);
  };
  // Посадка: случайное место, дорога и мир под ним решают, что вырастет
  const nests = [...NEST.flatMap(q => [q.boss, q.make, ...q[0], ...q[1], ...q.pads, ...q.fun]), ...SIDE.flat().map(([x, z]) => [x, z, .5])], put = [], clear = [...LANES], off = (x, z) => clear.some(([a, b, c, d]) => { const t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)); return Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) < 3.2; }), slope = (x, z) => Math.hypot(lift(x + 1, z) - lift(x - 1, z), lift(x, z + 1) - lift(x, z - 1)) / 2;
  for (let i = 0; i < 11500; i++) {
    const near0 = i < 3400, w0 = near0 && road(R(0, LEN), (R() < .5 ? 1 : -1) * (HALF + R(2.2, 11))), x = near0 ? wrap(w0.x) : R(EDGE, EDGE + SIZE), z = near0 ? w0.z : R(EZ + 4, EDGE - 4); if (!near0 && put.length > 1350) break; const q = spotOn(x, z), e = q.d - HALF; if (e < 2 || off(x, z) || Math.hypot(x - LAKE[0], z - LAKE[1]) < LAKE[2] + 2 || Math.hypot(x - TOP[0], z - TOP[1]) < 5 || nests.some(([a, b, r]) => Math.hypot(gap(x - a), z - b) < r + .6) || Math.hypot(x + 39, z + 124) < 7) continue; const st = slope(x, z); if (st > .95) continue;
    if (e > 24 || st > .6) { if (R() < .4 && !put.some(p => Math.hypot(p[0] - x, p[1] - z) < 3.4)) { set('fir', x, z, R(0, 6.28), R(.7, 1.3), .1); put.push([x, z, 1]); } continue; }
    const L = GROW[ZONES[zoneAt(q.s)].id].filter(k => e >= k[4] && e <= k[5]); let w = R(0, L.reduce((a, k) => a + k[1], 0)); const k = L.find(k => (w -= k[1]) < 0); if (!k || k[0] === 'crater' && st > .14) continue; const D = KIND[k[0]], r = (D.r || .5) * k[3] + 1.25; if (put.some(p => Math.hypot(p[0] - x, p[1] - z) < r + p[2])) continue;
    set(k[0], x, z, k[0] === 'spin' || k[0] === 'bow' ? R(-.5, .5) : R(0, 6.28), R(k[2], k[3]) * (e < 5 ? .9 : 1), st * .4); put.push([x, z, D.r || .5]);
  }
  // Огоньки по краям дороги, у каждого мира свой цвет
  const post = clay([[postBase, ['#343251', '#c49956']]], LOW), bulb = lit([[bell, ['#ffe7ab', '#ffffff'], 0, .721, 0, [.181, .199, .181]]]); for (let m = 3; m < LEN; m += 6) for (const e of LR) { const p = road(m, e * (HALF + .75)); if (off(p.x, p.z)) continue; const y = lift(p.x, p.z), c = ZONES[zoneAt(m)].post; leaf.add(post, p.x, y, p.z); lite.add(bulb, p.x, y, p.z, 0, 1, { tint: c }); if (m % 12 < 6) Y.lampAt({ x: p.x, y: 1, z: p.z, r: 5.5, c, k: .8 }); }
  // Арки, старт, стрелки: отдельные фигуры, их поднимает Yard.hillUp
  const mesh = (g, m, x, z, a, cast = true) => { const o = new T.Mesh(g, m); o.position.set(x, 0, z); o.rotation.set(0, a, 0, 'YXZ'); o.castShadow = o.receiveShadow = cast && m !== lightMat; s.add(o); return o; }, pair = (D, x, z, a) => { if (D.p) mesh(clay(D.p, LOW), clayMat, x, z, a); if (D.l) mesh(lit(D.l), lightMat, x, z, a); };
  ZONES.forEach((q, i) => { const m = LEN * (i - .5) / 6, p = road(m), c = Math.cos(p.a), n = Math.sin(p.a); pair(ARCH[q.id], p.x, p.z, p.a); for (const e of LR) { const x = p.x + c * e * SX, z = p.z - n * e * SX; F.post(x, z, .8); blobs.push([x, z, 1.8, .7]); } Y.lampAt({ x: p.x, y: 2, z: p.z, r: 10, c: q.post, k: 1.1 }); });
  { const p = road(0); pair(START, p.x, p.z, p.a); mesh(clay(LINE, LOW), clayMat, p.x, p.z, p.a); for (const e of LR) { const x = p.x + Math.cos(p.a) * e * SX, z = p.z - Math.sin(p.a) * e * SX; F.post(x, z, .8); blobs.push([x, z, 2, .7]); } Y.lampAt({ x: p.x, y: 3, z: p.z, r: 12, c: '#ffd27a', k: 1.5 }); }
  const chev = lit(CHEV); Y.pads = PADS.map(([m, e]) => { const p = road(m, e), a = road(m + 1, e), b = road(m - 1, e), o = mesh(chev, lightMat, p.x, p.z, p.a); o.rotation.x = -Math.atan((lift(a.x, a.z) - lift(b.x, b.z)) / 2); return { ...p, o, t: 0 }; });
  // Вершина: хрустальный пик, который видно отовсюду; луч уходит в небо
  { const [x, z] = TOP, g = clay([[0, 0, 2.6, 0], [.9, .3, 1.7, -.3], [-.9, .2, 1.8, .32], [.2, -.9, 1.4, .1], [-.3, .9, 1.2, -.1]].map(([a, b, h, t]) => ['gem', ['#5a8aff', '#f0faff'], a, h * .8, b, [h * .3, h, h * .3], [t * .6, 0, t]])); mesh(g, shinyMat, x, z, 0); F.post(x, z, 1.6);
    const beam = new T.Mesh(new T.CylinderGeometry(2.2, .5, 46, 16, 1, true).translate(0, 25, 0), mistMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.AdditiveBlending, vertexShader: 'varying float y; varying vec3 n, v; void main(){ y = uv.y; vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float y; varying vec3 n, v; void main(){ float e = abs(dot(n, v)); gl_FragColor = vec4(vec3(.45, .75, 1.3) * e * e * (1. - y) * .5, 1.); }' })); beam.position.set(x, 0, z); s.add(beam); Y.lampAt({ x, y: 2, z, r: 13, c: '#8ac0ff', k: 1.8 });
    Y.alive.push({ x, z, f: (dt, t) => { if (Math.random() < dt * 14) Y.sparks.add(x + rnd(-2, 2), rnd(.5, 4), z + rnd(-2, 2), { color: pick(['#a8d8ff', '#ffffff', '#d8c0ff']), kind: STAR, size: .35, life: 1.6, vy: .8, spin: 3 }); } }); }
}
// Воздух мира: туман, свет и летающие огоньки плавно меняются там, где герой. Вне кольца всё как раньше
const BASE = { fog: '#27294f', near: 40, far: 105, up: '#798ed3', low: '#533653', k: .51, moon: '#accaff', mk: .96, snow: 1, sky: ['#060825', '#18245a', '#684879', .8] }, now = { fog: new T.Color(BASE.fog), up: new T.Color(BASE.up), low: new T.Color(BASE.low), moon: new T.Color(BASE.moon), far: BASE.far, k: BASE.k, mk: BASE.mk, z: -1 }, tc = new T.Color();
export const zoneNow = () => now.z;
export function mood(Y, dt, still) {
  const p = Y.pos, land = !still && landAt(p.x, p.z), on = !still && p.z < EDGE - 6 && p.x < FAR + 6, i = now.z = land ? ZONES.length + LANDS.indexOf(land) : on ? zoneAt(spotOn(p.x, p.z).s) : -1, A = land ? land.now ?? land.air : i < 0 ? BASE : ZONES[i].air, q = still ? 1 : 1 - Math.exp(-dt * 1.3), go = (c, to) => c.lerp(tc.set(to), q);
  Y.scene.fog.color.copy(go(now.fog, A.fog)); Y.hemi.color.copy(go(now.up, A.up)); Y.hemi.groundColor.copy(go(now.low, A.low)); Y.moon.color.copy(go(now.moon, A.moon)); now.far += (A.far - now.far) * q; now.k += (A.k - now.k) * q; now.mk += ((A.mk ?? (i < 0 ? BASE.mk : 1.05)) - now.mk) * q; Y.scene.fog.far = now.far; Y.scene.fog.near = now.far * .38; Y.hemi.intensity = now.k; Y.moon.intensity = now.mk; Y.snow.o.visible = i < 1; { const u = Y.sky.material.uniforms, K = A.sky ?? BASE.sky; ['a', 'b', 'c'].forEach((n, j) => go(u[n].value, K[j])); u.k.value += (K[3] - u.k.value) * q; }
  if (i < 1) return; const S = Y.sparks, f = Y.focus, at = (y0, y1) => [f.x + rnd(-11, 11), rnd(y0, y1), f.z + rnd(-13, 9)], n = v => Math.random() < dt * v;
  if (land) return land.motes(S, at, n);
  if (i === 1 && n(7)) S.add(...at(4, 8), { color: pick(RAIN), solid: .8, kind: pick([HEART, STAR]), size: .22, life: 3.4, vy: -1.6, vx: rnd(-.4, .4), spin: 3 });
  if (i === 2 && n(16)) S.add(...at(0, 2), { color: pick(['#c0fff8', '#8ae8ff', '#ffffff']), kind: BUB, size: rnd(.15, .5), life: 3.6, vy: rnd(1, 2.2), vx: rnd(-.3, .3) });
  if (i === 3 && n(14)) S.add(...at(.5, 7), { color: pick(['#fff2b8', '#b8a0ff', '#8ad8ff', '#ffb0e8']), kind: STAR, size: rnd(.15, .42), life: 2.4, vx: .5, spin: 1.5 });
  if (i === 4 && n(12)) S.add(...at(.4, 3.4), { color: pick(['#d8ff5a', '#ffe07a', '#7affc0']), kind: GLOW, size: rnd(.18, .34), life: 3, vx: rnd(-.8, .8), vy: rnd(-.2, .5), vz: rnd(-.8, .8) });
  if (i === 5 && n(8)) S.add(...at(2, 6), { color: pick(['#ffffff', '#ffe0b0', '#ffc8e8']), solid: .5, kind: pick([LEAF, FLAKE, STAR]), size: .3, life: 3.4, vy: -.7, vx: rnd(.2, 1), spin: 1.4 });
}
