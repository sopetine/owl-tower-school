// Мир без края: кто ушёл за правый край, выходит слева. По x круг длиной SIZE начинается с EDGE.
// По z мир вдвое длиннее: SZ и EZ. Старые земли лежат от EDGE до 125, севернее, от EZ до EDGE, лежит Большое кольцо с холмами (js/ring.js).
export const SIZE = 200, EDGE = -75, SZ = 400, EZ = -275;
export const wrap = v => v - SIZE * Math.floor((v - EDGE) / SIZE), wrapZ = v => v - SZ * Math.floor((v - EZ) / SZ);        // настоящее место на карте
export const gap = v => v - SIZE * Math.round(v / SIZE), gapZ = v => v - SZ * Math.round(v / SZ);                          // кратчайшая разница двух мест
export const near = (v, o) => v - SIZE * Math.round((v - o) / SIZE), nearZ = (v, o) => v - SZ * Math.round((v - o) / SZ);  // ближайшая к o копия места
export const dist = (a, b) => Math.hypot(gap(a.x - b.x), gapZ(a.z - b.z)); // расстояние напрямик, хоть через край

// Рельеф северной земли: высоты по клеткам в метр. Вся игра считает землю плоской, а высота прибавляется только при рисовании (Yard.rise)
export const HILL = new Float32Array(SIZE * SIZE), HUE3 = new Float32Array(SIZE * SIZE * 3).fill(1);
const cell = (i, j) => j < 0 || j >= SIZE ? 0 : HILL[j * SIZE + (i % SIZE + SIZE) % SIZE];
export function lift(x, z) {
  z = wrapZ(z) - EZ; if (z >= SIZE) return 0; x -= EDGE; const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j;
  return (cell(i, j) * (1 - u) + cell(i + 1, j) * u) * (1 - v) + (cell(i, j + 1) * (1 - u) + cell(i + 1, j + 1) * u) * v;
}
