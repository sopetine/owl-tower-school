// Кубогорье: земля из лоскутных кубиков, которую можно копать и строить. Сценарий: tools/guide/plan-kubo.md. Занятия и жители: js/kubo-life.js.
// Сетка W × D столбиков по HM блоков, низ на высоте LOW_Y. top[c] = сколько блоков подряд лежит снизу: по ним ходят. Кроны деревьев висят выше.
import { T, rnd, pick, clamp } from './core/engine.js';
import { dress } from './core/assets.js';
import { GLOW, LEAF, FLAKE } from './core/fx.js';
import { PERCH, EZ, SZ, near, nearZ, noise, wrap, wrapZ } from './core/round.js';
export const X0 = 496, W = 112, D = SZ, HM = 36, LOW_Y = -6, CH = 16;
// Блоки: имя, верх, бок, сколько ударов, светится ли. Номер в списке = номер в сетке, 0 = воздух
export const BLOCKS = [null,
  { id: 'moss', name: 'Лоскуток', top: '#8fd8c0', side: '#c08aa8', hp: 1 }, { id: 'loam', name: 'Глина', top: '#d09ab4', side: '#b87e9c', hp: 1 },
  { id: 'rock', name: 'Камень', top: '#9a94b4', side: '#847ea2', hp: 2 }, { id: 'sand', name: 'Янтарный песок', top: '#f2c56e', side: '#e0ae58', hp: 1 },
  { id: 'sugar', name: 'Сахарный снег', top: '#f8f6ff', side: '#d4dcf4', hp: 1 }, { id: 'log', name: 'Бревно', top: '#e8b98a', side: '#8a5a48', hp: 2 },
  { id: 'leaf', name: 'Листва', top: '#3fae9a', side: '#2f9486', hp: 1 }, { id: 'coral', name: 'Коралловая листва', top: '#ff9a7a', side: '#ea7c66', hp: 1 },
  { id: 'coal', name: 'Уголёк', top: '#5a5470', side: '#4a4460', hp: 2, gem: '#2a2438' }, { id: 'copper', name: 'Медная руда', top: '#a89ab0', side: '#968aa4', hp: 3, gem: '#ff9a4a' },
  { id: 'star', name: 'Звёздный камень', top: '#8a80c0', side: '#756bb0', hp: 4, gem: '#8affea', glow: 1 }, { id: 'plank', name: 'Доски', top: '#e8b678', side: '#d8a264', hp: 1 },
  { id: 'brick', name: 'Кирпич', top: '#e08a78', side: '#d07664', hp: 2 }, { id: 'glass', name: 'Леденцовое стекло', top: '#a8e8f0', side: '#8ad8ea', hp: 1 },
  { id: 'lamp', name: 'Фонарный блок', top: '#ffdc8a', side: '#ffc860', hp: 1, glow: 1 }, { id: 'wool', name: 'Пуховый блок', top: '#ffd8ec', side: '#f8b8d8', hp: 1 },
  { id: 'water', name: 'Вода', top: '#4ab8d8', side: '#3a9ac8', hp: 99 }, { id: 'path', name: 'Дорожка', top: '#dcc09a', side: '#c08aa8', hp: 1 }], QUILT = ['#8fd8c0', '#a8c8f0', '#c8b0ee', '#ffc8b0', '#b4e0a0'].map(c => { const q = new T.Color(c).convertLinearToSRGB(); return [q.r * 255, q.g * 255, q.b * 255]; });
export const ID = Object.fromEntries(BLOCKS.map((b, i) => [b?.id ?? 'air', i]));
const soft = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const VILLAGE = [552, -4, 25], POOL = [540, 58, 13], TEMPLE = [566, 105], SITE = [580, 14, 8], RIVER = z => 526 + Math.sin(z * .045) * 7;
const V = new Uint8Array(W * D * HM), top = new Uint8Array(W * D), at = (i, j, y) => V[(j * W + i) * HM + y];
export const inside = x => { x = wrap(x); return x >= X0 && x < X0 + W; };
const col = (x, z) => Math.floor(wrapZ(z) - EZ) % D * W + Math.floor(wrap(x) - X0);
export const height = (x, z) => LOW_Y + top[col(x, z)];
export const block = (x, y, z) => { const q = Math.floor(y - LOW_Y); return inside(x) && q >= 0 && q < HM ? V[col(x, z) * HM + q] : 0; };
export const base = new Uint8Array(W * D), topAt = (x, z) => LOW_Y + base[col(x, z)], cellOf = (x, y, z) => col(x, z) * HM + Math.floor(y - LOW_Y), placeOf = o => { const c = Math.floor(o / HM); return [X0 + c % W + .5, LOW_Y + o % HM + .5, EZ + Math.floor(c / W) + .5]; };
const recount = c => { let y = 0; while (y < HM && V[c * HM + y]) y++; top[c] = y; };

// ——— Рельеф. Шум считается по кругу: у края карты две копии плавно сливаются
const loop = (x, z, k) => { const e = soft(EZ + D - 24, EZ + D, z); return e ? noise(x, z, k) * (1 - e) + noise(x, z - D, k) * e : noise(x, z, k); };
const band = (z, a, b, s = 9) => soft(a - s, a + s, z) * (1 - soft(b - s, b + s, z));
function shapeAt(x, z) {
  const n = loop(x, z, 24), m = loop(x + 300, z, 9), r = 1 - Math.abs(2 * loop(x + 90, z, 19) - 1), peak = 1 - soft(-222, -196, z) + soft(116, 125, z) * .4, mine = band(z, -205, -125), wood = band(z, -125, -45), dune = band(z, 85, 118);
  let h = 2 + n * 4 + m * 2; h += peak * (4 + r * r * 15 + m * 3); h += mine * (r > .55 ? 5 + Math.floor(n * 3) * 3 : -1); h += wood * (n * 5 + (m > .62 ? 3 : 0)); h += dune * Math.floor(loop(x, z, 13) * 3) * 2;
  if (z > -200 && z < 45) { const d = Math.abs(x - RIVER(z)); h += (-2 - h) * (1 - soft(2, 8, d)); }
  const v = Math.hypot(x - VILLAGE[0], z - VILLAGE[1]); h += (2 - h) * (1 - soft(VILLAGE[2], VILLAGE[2] + 9, v)); const s = Math.hypot(x - SITE[0], z - SITE[1]); h += (2 - h) * (1 - soft(9, 14, s));
  const p = Math.hypot(x - POOL[0], z - POOL[1]) / POOL[2]; h += (-3 - h) * (1 - soft(.6, 1.15, p)); const t = Math.hypot(x - TEMPLE[0], z - TEMPLE[1]); h += (3 - h) * (1 - soft(9, 14, t));
  const e = Math.min(x - X0, X0 + W - x); return Math.round(clamp(h * soft(-3, 7, e) + (1 - soft(0, 7, e)) * 1, -4, 24));
}
// Площадки занятий [x, z]: земля под ними ровная, деревья отступают
export const PADS = [];
// n свободных мест вокруг точки: не в воде, не на круче, не ближе gap метров к занятым
export function spots(cx, cz, R, n, used, free = () => true, gap = 7.2) {
  const L = []; for (let i = 0; i < 1400 && L.length < n; i++) { const a = i * 2.39996, r = R * Math.sqrt(i / 1400), x = Math.round(cx + Math.sin(a) * r), z = Math.round(cz + Math.cos(a) * r); if (x < X0 + 8 || x > X0 + W - 8 || !free(x, z) || [...used, ...L].some(p => Math.hypot(p[0] - x, p[1] - z) < gap)) continue;
    const h = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].map(([a, b]) => shapeAt(x + a + .5, z + b + .5)); if (Math.min(...h) < 0 || Math.max(...h) - Math.min(...h) > 3) continue; L.push([x + .5, z + .5]); } PADS.push(...L); return L;
}
export function generate() {
  const flat = new Map(); for (const [x, z] of PADS) { const h = shapeAt(x, z); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) flat.set(col(x + a, z + b), h); }
  let sd = 4711; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, put = (i, j, y, b) => { if (i >= 0 && i < W && y >= 0 && y < HM) V[(((j % D) + D) % D * W + i) * HM + y] = b; };
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const x = X0 + i + .5, z = EZ + j + .5, h = flat.get(j * W + i) ?? shapeAt(x, z), t = h - LOW_Y, cold = z < -205 || h > 15, hot = z > 88 && z < 121, wet = h < 0, stony = z > -205 && z < -125 && h > 4;
    for (let y = 0; y < t; y++) { const deep = t - 1 - y, n = noise(x + y * 7.3, z - y * 5.1, 3.2); let b = deep > 2 || stony ? ID.rock : hot || wet ? ID.sand : cold ? ID.sugar : deep ? ID.loam : ID.moss; if (b === ID.rock) b = n > .86 && (z < -125 || y < 5) ? ID.star : n > .78 ? ID.copper : n < .16 ? ID.coal : b; put(i, j, y, b); }
    // Вода лежит вровень с берегом, по ней можно шлёпать
    if (wet) for (let y = t; y < -LOW_Y; y++) put(i, j, y, ID.water);
  }
  const ground = (i, j) => { let y = 0; while (y < HM && at(i, (j + D) % D, y)) y++; return y; };
  // Деревья: гриб-зонтик, шар и кораллово-рыжая ёлочка
  for (let n = 0; n < 420; n++) {
    const i = 4 + Math.floor(R() * (W - 8)), j = Math.floor(R() * D), x = X0 + i, z = EZ + j, wood = z > -122 && z < -48; if (!wood && R() < .55 || z > 86 || z < -262) continue;
    if (Math.hypot(x - VILLAGE[0], z - VILLAGE[1]) < 29 || Math.hypot(x - SITE[0], z - SITE[1]) < 12 || PADS.some(p => Math.hypot(x - p[0], z - p[1]) < 4)) continue; const g = ground(i, j), b = at(i, j, g - 1); if (b !== ID.moss && b !== ID.sugar || g > HM - 13) continue;
    const kind = Math.floor(R() * 3), H = 4 + Math.floor(R() * (wood ? 4 : 2)), L = R() < .4 ? ID.coral : ID.leaf; for (let y = 0; y < H; y++) put(i, j, g + y, ID.log);
    for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) for (let y = -1; y < 5; y++) { const d = Math.hypot(a, c), on = kind === 0 ? y < 2 && d < 3.3 - y : kind === 1 ? Math.hypot(d, y - 1) < 2.4 : d < 2.9 - (y + 1) * .55; if (on && i + a > 0 && i + a < W - 1 && !(a === 0 && c === 0 && y < 0) && g + H + y < HM && !at(i + a, (j + c + D) % D, g + H + y)) put(i + a, j + c, g + H + y, L); }
  }
  build(put);
  for (let c = 0; c < W * D; c++) recount(c); base.set(top);
}
// Дома деревни, храм и мостики: стены пустые внутри, крыша низкая и заметная
function build(put) {
  const I = x => x - X0, J = z => z - EZ, y0 = 2 - LOW_Y;
  for (const [x, z, w, d, wall, roof] of [[538, -16, 7, 6, ID.plank, ID.coral], [563, -18, 8, 6, ID.brick, ID.leaf], [536, 6, 6, 7, ID.brick, ID.wool], [566, 4, 6, 6, ID.plank, ID.brick]]) for (let a = 0; a < w; a++) for (let c = 0; c < d; c++) {
    const edge = a === 0 || c === 0 || a === w - 1 || c === d - 1, corner = (a === 0 || a === w - 1) && (c === 0 || c === d - 1), door = c === d - 1 && a === w >> 1;
    if (edge) for (let y = 0; y < 4; y++) if (!(door && y < 3)) put(I(x) + a, J(z) + c, y0 + y, corner ? ID.log : y === 1 && (a + c) % 2 ? ID.glass : wall);
    for (let y = 0; y < 3; y++) if (a >= y && a < w - y) put(I(x) + a, J(z) + c, y0 + 4 + y, roof);
  }
  for (let k = -24; k <= 24; k++) for (const o of [0, 1]) { put(I(552) + k, J(-4) + o, y0 - 1, ID.path); put(I(552) + o, J(-4) + k, y0 - 1, ID.path); }
  for (const z of [-90, -4, 24]) { const x = Math.round(RIVER(z)); for (let a = -9; a <= 9; a++) for (let c = 0; c < 3; c++) { for (let y = 0; y < -LOW_Y; y++) if (!at(I(x) + a, J(z) + c, y)) put(I(x) + a, J(z) + c, y, ID.log); if (!at(I(x) + a, J(z) + c, -LOW_Y) || Math.abs(a) < 6) put(I(x) + a, J(z) + c, -LOW_Y, ID.plank); } }
  for (let s = 0; s < 4; s++) for (let a = -8 + s * 2; a <= 8 - s * 2; a++) for (let c = -8 + s * 2; c <= 8 - s * 2; c++) put(I(TEMPLE[0]) + a, J(TEMPLE[1]) + c, 3 - LOW_Y + s, (a + c) % 4 ? ID.sand : ID.brick);
  put(I(TEMPLE[0]), J(TEMPLE[1]), 7 - LOW_Y, ID.lamp);
  for (const [a, c] of [[-4, -4], [6, -4], [-4, 6], [6, 6]]) { put(I(552) + a, J(-4) + c, y0, ID.log); put(I(552) + a, J(-4) + c, y0 + 1, ID.lamp); }
}

// ——— Рисование: у каждого куска своя модель из видимых граней
const hex = c => { const q = new T.Color(c).convertLinearToSRGB(); return [q.r * 255, q.g * 255, q.b * 255]; }, PAINT = BLOCKS.map(b => b && { t: hex(b.top), s: hex(b.side), g: b.gem && hex(b.gem), k: b.gem ? 1 : b.glow ? 2 : b.id === 'water' ? 3 : /log|leaf|coral|plank|brick|wool|glass/.test(b.id) ? 4 : 0 }); // 4 = дерево и дом: просвечивают перед героем
const FACE = [[0, 1, 0, [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]]], [1, 0, 0, [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]], [-1, 0, 0, [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]], [0, 0, 1, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [0, 0, -1, [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]], [0, -1, 0, [[0, 0, 1], [0, 0, 0], [1, 0, 0], [1, 0, 1]]]], SHADE = [1, .86, .82, .92, .74, .6];
// Кто стоит между камерой и героем, тот не рисуется: uHe = место героя, w = высота ног
const HE = { value: new T.Vector4() };
export const cubeMat = dress(new T.MeshLambertMaterial(), { rim: .16, grain: .5 });
{ const f = cubeMat.onBeforeCompile; cubeMat.onBeforeCompile = s => { f(s); s.uniforms.uHe = HE;
  s.vertexShader = 'attribute vec3 cell; varying vec3 vCell;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCell = cell;');
  // Скруглённая плитка: тёмный шов, светлый стежок внутри и тканый узор. Руда = гранёная капля, огонь = сияние
  s.fragmentShader = 'varying vec3 vCell; uniform vec4 uHe;\n' + s.fragmentShader.replace('void main() {', 'void main() {\n{ vec3 to = vec3(uHe.x, uHe.w + 1., uHe.z) - cameraPosition, w = vWP - cameraPosition; float L = length(to), s = dot(w, to) / L, r = length(w - to * s / L); if (vCell.z > 3.5 && s < L - 1.2 && vWP.y > uHe.w + 1.6 && r < 3.4) { vec2 b = mod(floor(gl_FragCoord.xy), 4.); if (r < 2.6 || b.x + b.y != 0.) discard; } }').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { vec2 f = fract(vCell.xy) - .5; float r = length(max(abs(f) - .3, 0.)), px = fwidth(vCell.x) + fwidth(vCell.y), far = smoothstep(.5, .12, px), seam = smoothstep(.17, .215, r) * far;
      float st = smoothstep(.035, .015, abs(max(abs(f.x), abs(f.y)) - .37)) * step(.45, fract((f.x + f.y) * 5.)) * far, we = sin((f.x + f.y) * 38.) * sin((f.x - f.y) * 38.) * far;
      diffuseColor.rgb *= (1. - seam * .45) * (1. + st * .22 + we * .035);
      if (vCell.z > .5 && vCell.z < 1.5) { float g = abs(f.x) * 1.2 + abs(f.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .62, .3) * (1.2 - g * 2.), smoothstep(.25, .22, g) * .8); }
      if (vCell.z > 1.5 && vCell.z < 2.5) totalEmissiveRadiance += diffuseColor.rgb * (.9 - r); }`); };
  cubeMat.customProgramCacheKey = () => 'kubo'; }
const chunks = [], CX = W / CH, CZ = D / CH;
function mesh(ci, cj) {
  const pos = [], nor = [], tin = [], cel = [], idx = []; let n = 0; const solid = (i, j, y) => i < 0 || i >= W ? 0 : y < 0 ? 1 : y >= HM ? 0 : at(i, (j + D) % D, y);
  for (let c = 0; c < CH; c++) for (let a = 0; a < CH; a++) { const i = ci * CH + a, j = cj * CH + c; for (let y = 0; y < HM; y++) { const b = at(i, j, y); if (!b) continue; const p = PAINT[b], v = .94 + ((i * 7 + j * 13 + y * 5) % 9) * .014;
    FACE.forEach(([dx, dy, dz, q], f) => { const o = solid(i + dx, j + dz, y + dy); if (o && (o !== ID.glass || b === ID.glass)) return; const k = f ? p.s : b === 1 ? QUILT[Math.floor(2.5 * (noise(i, j, 21) + noise((i >> 2) * 3.7, (j >> 2) * 5.3, 1.3))) % 5] : p.t;
      for (const [x, h, z] of q) { pos.push(i + x, y + h, j + z); nor.push(dx, dy, dz); // тень в углах от соседей сверху
        let ao = 1; if (!f) { const u = x ? 1 : -1, w = z ? 1 : -1; ao -= ((solid(i + u, j, y + 1) ? 1 : 0) + (solid(i, j + w, y + 1) ? 1 : 0) + (solid(i + u, j + w, y + 1) ? 1 : 0)) * .13; } else if (!h && solid(i + dx, j + dz, y - 1)) ao = .74;
        tin.push(k[0] * v, k[1] * v, k[2] * v, 255 * SHADE[f] * ao); cel.push(f === 1 || f === 2 ? z : x, f === 0 || f === 5 ? z : h, p.k); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('tint', new T.BufferAttribute(Uint8Array.from(tin, v => Math.min(255, v)), 4, true)); g.setAttribute('cell', new T.Float32BufferAttribute(cel, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
export function plantKubo(Y) { for (let j = 0; j < CZ; j++) for (let i = 0; i < CX; i++) { const o = new T.Mesh(undefined, cubeMat); o.matrixAutoUpdate = false; o.visible = false; o.castShadow = o.receiveShadow = true; Y.scene.add(o); chunks.push({ o, i, j, old: 1 }); } }
// Модели строятся, когда герой подходит: не больше одной за кадр. После удара киркой свой кусок обновляется сразу
export function showCubes(Y, on) {
  const f = Y.focus, far = Y.reach() + 14; let work = 2; HE.value.set(Y.pos.x, 0, Y.pos.z, (PERCH.on ? PERCH.y : height(Y.pos.x, Y.pos.z)) + Y.air + (Y.lift || 0));
  for (const c of chunks) { const x = near(X0 + c.i * CH, f.x), z = nearZ(EZ + c.j * CH, f.z), d = Math.hypot(x + CH / 2 - f.x, z + CH / 2 - f.z), see = on && d < far; if (see && c.old && (c.now || work-- > 0)) { if (c.made) c.o.geometry.dispose(); c.o.geometry = mesh(c.i, c.j); c.made = 1; c.old = c.now = 0; } c.o.visible = see && !!c.made; if (c.o.visible) { c.o.matrix.makeTranslation(x - c.i * CH, LOW_Y, z - c.j * CH); c.o.matrixWorldNeedsUpdate = true; } }
}
const stale = (i, j) => { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = i + a, w = (j + b + D) % D; if (q >= 0 && q < W) { const c = chunks[Math.floor(w / CH) * CX + Math.floor(q / CH)]; if (c) c.old = c.now = 1; } } };
// Поставить или убрать блок. Возвращает прежний
export function setBlock(x, y, z, b) { const c = col(x, z), q = Math.floor(y - LOW_Y); if (!inside(x) || q < 1 || q >= HM) return 0; const was = V[c * HM + q]; V[c * HM + q] = b; recount(c); stale(c % W, Math.floor(c / W)); return was; }

// Стены и ступеньки. Блок в метр герой перепрыгивает сам, выше нужен прыжок или кирка. Шаг вниз превращается в падение
const full = (x, z, q) => q < 0 || q < HM && V[col(x, z) * HM + q] > 0, level = y => Math.floor(y - LOW_Y + .15);
// На чём стоят ноги на высоте y: ближайший верх снизу. Кто оказался внутри листвы, выныривает наверх
export function floorAt(x, z, y) { let q = level(y); if (full(x, z, q)) { while (full(x, z, q)) q++; return LOW_Y + q; } while (q > 0 && !full(x, z, q - 1)) q--; return LOW_Y + q; }
// Верх столбика впереди, если до него от y больше блока и не больше m метров
export function ledge(x, z, y, m) { for (let q = Math.min(HM - 1, level(y) + m - 1); q > level(y); q--) if (full(x, z, q)) return LOW_Y + q + 1; return 0; }
export function cubeWalk(Y, p) {
  const x0 = Y.pos.x, z0 = Y.pos.z, in0 = inside(x0), in1 = inside(p.x); if (!in0 && !in1) return false; if (!in0 || Y.wonders?.trip || Math.hypot(p.x - x0, p.z - z0) > 6) { PERCH.on = 0; return false; }
  const h0 = PERCH.on ? PERCH.y : height(x0, z0), feet = h0 + Y.air + (Y.ride?.D.h > .9 ? Y.lift : 0), r = .32; let moved = false;
  const top = (x, z) => full(x, z, level(feet)) ? floorAt(x, z, feet) : -99, wall = (x, z) => !inside(x) ? 99 : Math.max(top(x - r, z - r), top(x + r, z - r), top(x - r, z + r), top(x + r, z + r)), can = (x, z) => { const h = wall(x, z); if (h <= feet + .15 || h <= wall(x0, z0) && top(x, z) <= feet + .15) return true; if (h - h0 < 1.1 && !Y.air && !Y.ride) Y.leap(1.25); return h - h0 < 1.1 && !!Y.ride; };
  if (!can(p.x, z0)) { p.x = x0; moved = true; } if (!can(p.x, p.z)) { p.z = z0; moved = true; }
  if (Y.ride) { PERCH.on = 0; return moved; } stand(Y, p, h0); return moved;
}
// Пересчитать опору: шаг вниз и выкопанный блок превращаются в падение, блок под ногами поднимает
export function stand(Y, p, h0) { const h1 = floorAt(p.x, p.z, h0 + Y.air); if (h1 !== h0) { Y.air = Math.max(Y.air && Y.vy < 0 ? .001 : 0, Y.air + h0 - h1); if (Y.air > 0 && !Y.vy) Y.vy = -.01; } PERCH.on = 0; if (h1 !== height(p.x, p.z)) Object.assign(PERCH, { on: 1, x: wrap(p.x), z: wrapZ(p.z), y: h1 }); }

export const KUBO = {
  id: 'kubo', name: 'Кубогорье', box: [X0, -300, X0 + W, 150], h: () => LOW_Y, hue(x, z, c) { c.set('#847ea2'); },
  air: { fog: '#ffd9b8', far: 135, up: '#fff0dc', low: '#7a6aa0', k: .95, mk: 1.6, moon: '#ffe8bc', sky: ['#3a8ab8', '#8ad0d0', '#ffe0b8', 0] },
  dusk: { fog: '#5a4a86', far: 95, up: '#8a8ae0', low: '#4a3a5a', k: .62, mk: .8, moon: '#b8c0ff', sky: ['#141038', '#4a3a86', '#c87a9a', .5] },
  motes(S, p, n) { if (KUBO.now === KUBO.dusk ? n(9) : n(3)) S.add(...p(.4, 4), { color: pick(['#ffe08a', '#8affea', '#ffb0d0']), kind: GLOW, size: rnd(.14, .3), life: 3, vx: rnd(-.4, .4), vy: rnd(-.1, .4) }); if (n(2)) S.add(...p(3, 7), { color: pick(['#ff9a7a', '#3fae9a']), solid: .9, kind: S.eye.z < -205 ? FLAKE : LEAF, size: .24, life: 4, vy: -.9, vx: rnd(-.5, .5), spin: 2 }); },
  decks: [], roads: [], squares: [],
  places: [['kvill', 'Кубышкино', 552, -4, 25, [553, 6], '#ff9a7a'], ['kwood', 'Тыквенный лес', 560, -85, 34, [556, -66], '#3fae9a'], ['kmine', 'Гулкие шахты', 556, -165, 36, [560, -140], '#847ea2'], ['kpeak', 'Сахарные пики', 552, -238, 32, [552, -212], '#c8d4ff'], ['kpool', 'Лоскутное озеро', 540, 58, 18, [556, 56], '#4ab8d8'], ['ktemple', 'Янтарный храм', 566, 105, 18, [566, 92], '#f2b04e']].map(([id, name, x, z, r, at, c]) => ({ id, name, x, z, r, at, c })),
  chart({ g, X, U }) { for (let j = 0; j < D; j += 2) for (let i = 0; i < W; i += 2) { const h = top[j * W + i], b = BLOCKS[at(i, j, Math.max(0, h - 1))]; if (!b) continue; const k = .74 + h * .014, q = new T.Color(b.top).convertLinearToSRGB(); g.fillStyle = `rgb(${[q.r, q.g, q.b].map(v => Math.min(255, v * 255 * k) | 0)})`; g.fillRect(X(X0 + i), X(EZ + j), 2 * U + .5, 2 * U + .5); } }
};
