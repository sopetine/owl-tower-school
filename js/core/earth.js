// Земля: материки, страны, океаны и природные зоны. Очертания: Natural Earth (общественное достояние), файл делает tools/earth.py.
import { T, MAX_ANISOTROPY, clamp } from './engine.js';
import { unzip } from './assets.js';
export const W = 1440, H = 720, map = new Uint8Array(W * H); // номер страны в клетке, 0 = вода
export const LANDS = ['', 'Евразия', 'Африка', 'Северная Америка', 'Южная Америка', 'Австралия', 'Антарктида', 'Океания'];
const of = new Uint8Array(256).fill(1); of[0] = 0; [[2, 3, 4, 16, 20, 24, 25, 27, 29, 30, 34, 40, 41, 43, 46, 48, 49, 51, 58, 59, 62, 66, 67, 84, 91, 92, 93, 97, 98, 100, 101, 106, 107, 110, 116, 117, 134, 135, 137, 139, 143, 144, 145, 149, 156, 159, 161, 164, 174, 176, 177, 178], [3, 11, 15, 28, 35, 37, 44, 47, 64, 65, 69, 70, 80, 102, 115, 123, 130, 160, 168], [4, 6, 18, 21, 31, 33, 45, 52, 55, 68, 125, 126, 150, 169, 172], [5, 8], [6, 5], [7, 53, 113, 114, 124, 142, 171]].forEach(([k, ...l]) => l.forEach(i => { of[i] = k; }));
export const ready = unzip('assets/earth.bin').then(b => { const a = new Uint8Array(b); for (let i = 0, o = 0; i < a.length; i += 3) { const n = a[i + 1] + a[i + 2] * 256; map.fill(a[i], o, o += n); } });
const cell = (lon, lat) => Math.min(H - 1, Math.max(0, Math.floor((90 - lat) / 180 * H))) * W + (Math.floor((lon + 180) / 360 * W) % W + W) % W;
// Номер страны, а если рядом с берегом промахнулись, ближайшая страна не дальше r градусов
export function country(lon, lat, r = 0) { const c = map[cell(lon, lat)]; if (c || !r) return c; for (let q = .5; q <= r; q += .5) for (let i = 0; i < 16; i++) { const a = i * .3927, n = map[cell(lon + Math.sin(a) * q / Math.max(.2, Math.cos(lat * .01745)), clamp(lat + Math.cos(a) * q, -89.9, 89.9))]; if (n) return n; } return 0; }
export const land = (lon, lat, r) => of[country(lon, lat, r)];
export function ocean(lon, lat) { if (lat > 67) return 'Северный Ледовитый'; if (lat >= 0) return lon >= 100 || lon < -100 || lon < -77 && lat < 17 - (lon + 100) * .39 ? 'Тихий' : lon > 32 && lat < 30 ? 'Индийский' : 'Атлантический'; return lon > -70 && lon < 20 ? 'Атлантический' : lon >= 20 && (lon < 120 || lon < 147 && lat < -9) ? 'Индийский' : 'Тихий'; }
// Точка шара по долготе и широте (как у SphereGeometry) и обратно
export const dir = (lon, lat, r = 1) => { const a = lon * .0174533, b = lat * .0174533; return new T.Vector3(Math.cos(b) * Math.cos(a) * r, Math.sin(b) * r, -Math.cos(b) * Math.sin(a) * r); };
export const lonlat = v => [Math.atan2(-v.z, v.x) * 57.2958, Math.asin(clamp(v.y / v.length(), -1, 1)) * 57.2958];

// Природные зоны: пояса по широте и пятна [долгота, широта, ширина, высота, цвет]
const BELT = [[0, '#2f8a3c'], [11, '#5f9a40'], [18, '#a8a64c'], [28, '#b8a75c'], [38, '#7fa84a'], [50, '#5f9c48'], [58, '#3c7a4c'], [66, '#6a8a6c'], [71, '#b4bcb0'], [76, '#eef4ff'], [91, '#ffffff']];
const SAND = '#e2b96c', DRY = '#c4aa66', WOOD = '#1f7a36', ROCK = '#94785a', SNOW = '#f2f6ff', STEPPE = '#b4b060';
const SPOT = [[3, 23, 24, 9, SAND], [24, 23, 14, 9, SAND], [47, 23, 10, 10, SAND], [58, 37, 13, 6, DRY], [93, 41, 20, 5, DRY], [71, 27, 5, 4, SAND], [131, -25, 16, 9, '#d98a48'], [19, -24, 7, 6, SAND], [-69, -22, 3, 8, SAND], [-69, -45, 6, 9, DRY], [-109, 32, 9, 8, DRY], [-101, 41, 7, 9, STEPPE], [66, 49, 18, 4, STEPPE], [-61, -4, 14, 9, WOOD], [21, 0, 10, 6, WOOD], [115, 0, 24, 8, WOOD], [88, 32, 13, 4, '#c0ad90'], [84, 29, 11, 1.4, SNOW], [-69, -19, 2.4, 13, ROCK], [-76, 0, 2, 11, ROCK], [-71, -38, 1.6, 12, SNOW], [-113, 47, 5, 13, ROCK], [-134, 62, 9, 4, ROCK], [60, 59, 1.6, 9, ROCK], [44, 42.6, 6, 1, ROCK], [10, 46.6, 4, 1.1, SNOW], [132, 63, 15, 5, '#6f7f62'], [13, 65, 2.6, 6, ROCK], [39, 9, 4, 5, '#9c8a50'], [47, -20, 3, 7, '#b07a48'], [-42, 73, 16, 13, SNOW], [0, -80, 400, 17, SNOW]].map(([x, y, a, b, c]) => [x, y, a, b, new T.Color(c)]);
const belt = BELT.map(([a, c]) => [a, new T.Color(c)]), RN = Float32Array.from({ length: 65536 }, (_, i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5; return s - Math.floor(s); });
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = (a, b) => RN[(b & 255) * 256 + (a & 255)], s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (f(i, j) * (1 - s) + f(i + 1, j) * s) * (1 - t) + (f(i, j + 1) * (1 - s) + f(i + 1, j + 1) * s) * t; };
// Картинка Земли: цвет суши и расстояние до берега (в прозрачности), берег рисует шейдер и он чёткий при любом приближении
function picture(w) {
  const h = w / 2, k = W / w, d = new Float32Array(w * h), px = new Uint8Array(w * h * 4), c = new T.Color(), wet = (i, j) => !map[Math.floor((j + .5) * k) * W + Math.floor((i + .5) * k)], far = 60 / k;
  for (const side of [0, 1]) { // расстояние внутрь суши и внутрь воды, в два прохода
    const D = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) D[j * w + i] = wet(i, j) === !!side ? 1e3 : 0;
    const at = (i, j) => j < 0 || j >= h ? 1e3 : D[j * w + (i + w) % w]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = j * w + i; if (D[o]) D[o] = Math.min(D[o], at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + 1.41, at(i + 1, j - 1) + 1.41); }
    for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) { const o = j * w + i; if (D[o]) D[o] = Math.min(D[o], at(i + 1, j) + 1, at(i, j + 1) + 1, at(i + 1, j + 1) + 1.41, at(i - 1, j + 1) + 1.41); } for (let o = 0; o < d.length; o++) d[o] += side ? -D[o] : D[o];
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const lon = (i + .5) / w * 360 - 180, lat = 90 - (j + .5) / h * 180, n = noise(lon * .22 + 400, lat * .22 + 90) * .6 + noise(lon * .7 + 900, lat * .7 + 200) * .4, y = Math.min(90, Math.abs(lat + (n - .5) * 13)); let q = 1; while (belt[q][0] < y) q++; c.copy(belt[q - 1][1]).lerp(belt[q][1], (y - belt[q - 1][0]) / (belt[q][0] - belt[q - 1][0]));
    for (const [x, z, a, b, col] of SPOT) { const u = (lon - x) / a, v = (lat - z) / b; if (u > 1.5 || u < -1.5 || v > 1.5 || v < -1.5) continue; const f = clamp((1.15 - Math.hypot(u, v) + (n - .5) * .9) * 2.4, 0, 1); if (f) c.lerp(col, f); }
    const s = .82 + noise(lon * 1.9 + 1300, lat * 1.9 + 700) * .36, o = ((h - 1 - j) * w + i) * 4; c.multiplyScalar(s).convertLinearToSRGB(); px[o] = Math.min(255, c.r * 255); px[o + 1] = Math.min(255, c.g * 255); px[o + 2] = Math.min(255, c.b * 255); px[o + 3] = clamp(127.5 + d[j * w + i] / far * 127.5, 0, 255);
  }
  return px;
}
const pics = {};
export function texture(w = 720) { if (pics[w]) return pics[w]; const t = pics[w] = new T.DataTexture(new Uint8Array(w * w * 2), w, w / 2); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = T.RepeatWrapping; t.anisotropy = MAX_ANISOTROPY; ready.then(() => { t.image.data.set(picture(w)); t.needsUpdate = true; }); return t; }
// Глобус: суша с картинки, океан от бирюзового у берега до синего
export function earth(w = 720, Mat = T.MeshLambertMaterial) { const m = new Mat({ map: texture(w) }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 mp = texture2D(map, vMapUv); float cw = fwidth(mp.a) * .8 + .004, ld = smoothstep(.5 - cw, .5 + cw, mp.a); vec3 sea = mix(vec3(.012, .06, .24), vec3(.03, .3, .5), smoothstep(.1, .5, mp.a)); diffuseColor.rgb = mix(sea, mp.rgb, ld) * (1. - .45 * smoothstep(cw * 2.5, 0., abs(mp.a - .5)));'); }; m.customProgramCacheKey = () => 'earth'; return m; }
