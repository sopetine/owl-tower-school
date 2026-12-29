// Мир без края: кто ушёл за правый край, выходит слева. По x круг длиной SX начинается с EDGE, по z круг длиной SZ начинается с EZ.
// Старые земли: x от EDGE до FAR (SIZE метров), южнее EDGE двор и посёлок, севернее Большое кольцо с холмами (js/ring.js). За обрывом, от FAR, новые земли (js/far.js).
export const SIZE = 200, EDGE = -75, SX = 810, SZ = 400, EZ = -275, FAR = EDGE + SIZE;
export const wrap = v => v - SX * Math.floor((v - EDGE) / SX), wrapZ = v => v - SZ * Math.floor((v - EZ) / SZ);        // настоящее место на карте
export const gap = v => v - SX * Math.round(v / SX), gapZ = v => v - SZ * Math.round(v / SZ);                          // кратчайшая разница двух мест
export const near = (v, o) => v - SX * Math.round((v - o) / SX), nearZ = (v, o) => v - SZ * Math.round((v - o) / SZ);  // ближайшая к o копия места
export const dist = (a, b) => Math.hypot(gap(a.x - b.x), gapZ(a.z - b.z)); // расстояние напрямик, хоть через край

// Рельеф: высоты по клеткам в метр, строка = SX клеток. Вся игра считает землю плоской, а высота прибавляется только при рисовании (Yard.rise)
export const HILL = new Float32Array(SX * SZ), HUE3 = new Float32Array(SX * SZ * 3).fill(1);
const cell = (i, j) => HILL[(j + SZ) % SZ * SX + (i + SX) % SX];
// Мосты над рекой и пропастью: [x1, z1, x2, z2, ширина, подъём середины]. На мосту высоту даёт настил, а не земля под ним. FLOOR = ниже никто не стоит: это вода
// CUBE = земля из кубиков (js/kubo.js): между a и b высоту даёт сетка блоков, без сглаживания
export const CUBE = { a: 496, b: 608, h: null }, DECKS = [], FLOOR = -1.6, WET = { y: -1.15 }; // WET.y = на какой глубине держит море Анталии (в маске герой идёт по дну)
// PERCH = опора героя выше земли (js/perch.js): дерево, крыша, листва. Действует только прямо под ним
export const PERCH = { on: 0, x: 0, z: 0, y: 0 };
export function lift(x, z) { return PERCH.on && Math.abs(gap(x - PERCH.x)) < .5 && Math.abs(gapZ(z - PERCH.z)) < .5 ? PERCH.y : soil(x, z); }
export function soil(x, z) {
  x = wrap(x); z = wrapZ(z); if (z > EDGE && x < FAR - 2 && x > EDGE + 3) return 0; if (CUBE.h && x >= CUBE.a && x < CUBE.b) return CUBE.h(x, z); const d = deck(x, z); return d !== null && (x < 262 || WET.y > -2) ? d : Math.max(x > 262 ? WET.y : FLOOR, deep(x, z));
}
export function deck(x, z, m = 0) { if (x < FAR - 2) return null; for (const [a, b, c, d, w, h] of DECKS) { const X = c - a, Z = d - b, L = Math.hypot(X, Z), t = ((x - a) * X + (z - b) * Z) / L / L; if (t >= 0 && t <= 1 && Math.abs((x - a) * Z - (z - b) * X) / L < w / 2 + m) return Math.sin(t * Math.PI) * h; } return null; }
// Настоящая высота земли, хоть дно пропасти
export function deep(x, z) {
  if (CUBE.h) { const q = wrap(x); if (q >= CUBE.a && q < CUBE.b) return CUBE.h(q, z); }
  z = wrapZ(z) - EZ; x = wrap(x) - EDGE; const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j;
  return (cell(i, j) * (1 - u) + cell(i + 1, j) * u) * (1 - v) + (cell(i, j + 1) * (1 - u) + cell(i + 1, j + 1) * u) * v;
}
// Плавный шум 0..1 с клеткой k метров: горы и склоны
const ease = k => k * k * (3 - 2 * k);
const hash = (i, j) => { const s = Math.sin(i * 91.7 + j * 263.3) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, z, k) => { x /= k; z /= k; const i = Math.floor(x), j = Math.floor(z), u = ease(x - i), v = ease(z - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
