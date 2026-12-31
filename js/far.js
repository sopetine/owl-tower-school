// Новые земли за обрывом: x от FAR до FAR + 200. Миры лежат в списке LANDS, всё остальное место занимает пропасть с облаками.
// Мир = { box: [x1, z1, x2, z2], h(x, z) высота, hue(x, z, цвет) краска земли, air воздух, motes что летает }. Новый мир = новый файл по образцу js/tbilisi.js и строка здесь.
import { bark, twig } from './core/flora.js';
import { T, rnd, pick, clamp } from './core/engine.js';
import { clay, LOW } from './core/clay.js';
import { clouds } from './core/land.js';
import { SX, SZ, EDGE, EZ, FAR, HILL, HUE3, DECKS, CUBE, deep, deck, lift, wrap, wrapZ, gap, gapZ, noise } from './core/round.js';
import { TBILISI } from './tbilisi.js';
import { CIRCUS } from './circus.js';
import { ANTALYA, gulfStep } from './antalya.js';
import { DACHA } from './dacha.js';
import { KUBO, generate, height } from './kubo.js';
export const LANDS = [TBILISI, CIRCUS, ANTALYA, DACHA, KUBO], ABYSS = -26, SEA = -9;
const soft = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, END = EDGE + SX;
export { noise };
// Сколько метров до края мира, внутри больше нуля
const inside = ([a, b, c, d], x, z) => { const X = Math.min(x - a, c - x), Z = Math.min(z - b, d - z), r = 12; return X < r && Z < r ? r - Math.hypot(r - X, r - Z) : Math.min(X, Z); };
export const landAt = (x, z) => { x = wrap(x); z = wrapZ(z); return x < FAR + 8 ? undefined : LANDS.find(L => inside(L.box, x, z) > -8); };
// Мосты через пропасть: [x1, z1, x2, z2, ширина, подъём]. Поезд идёт по виадукам
export const RAILS = [[FAR - 1.5, 62.4, TBILISI.box[0] + 3, 62.4, 4.4, 0], [TBILISI.box[2] - 3, 62.4, 336, 62.4, 4.4, 0], [END - 12, 62.4, END + 1.5, 62.4, 4.4, 0]], EAST = [TBILISI.box[2] - 4, 0, ANTALYA.box[0] + 4, 0, 5.4, 0], GATE = [FAR - 1.5, 0, TBILISI.box[0] + 4, 0, 5.4, 0];

export function farShape() {
  generate();
  // У моста в цирк старый склон опускается до моста
  for (let z = -108; z < -84; z++) for (let x = 108; x < FAR; x++) { const o = (z - EZ) * SX + x - EDGE, k = soft(108, 119, x) * (1 - soft(4, 11, Math.abs(z + 96))); HILL[o] *= 1 - k; }
  const c = new T.Color(), rock = new T.Color('#8a7a9a');
  for (let j = 0; j < SZ; j++) for (let i = FAR - EDGE; i < SX; i++) {
    const o = j * SX + i, x = i + EDGE, z = j + EZ, n = noise(x, z, 9) * .65 + noise(x, z, 3.5) * .35, d = Math.min(x - FAR, END - x), side = HILL[j * SX + (x - FAR < 100 ? FAR - EDGE - 1 : 0)];
    let h = ABYSS + n * 7; h += (side - h) * (1 - soft(.2 + n * 2.4, 3.4 + n * 2.4, d)); c.copy(rock);
    for (const L of LANDS) { const e = inside(L.box, x, z); if (e < -4) continue; const k = soft(-1.5, 2.2, e + (n - .5) * 4); h += (L.h(x, z) - h) * k; if (k > .3) L.hue(x, z, c); }
    HILL[o] = h; HUE3[o * 3] = c.r; HUE3[o * 3 + 1] = c.g; HUE3[o * 3 + 2] = c.b;
  }
  CUBE.h = height;
  DECKS.push(GATE, EAST, ...RAILS, ...LANDS.flatMap(L => L.decks));
}
// Крутые обрывы не пускают: одинаковые клетки подряд сливаются в одну стену
export function cliffs(F) {
  for (let x = FAR - 1; x < END + 1; x += 2) { if (x > CUBE.a - 3 && x < CUBE.b + 3) continue; let a = null; const end = z => { if (a !== null) F.box(x, (a + z) / 2 - 1, 1, (z - a) / 2, 0, 2); a = null; }; for (let z = EZ + 1; z <= EZ + SZ + 1; z += 2) { const q = [deep(x - 1, z - 1), deep(x + 1, z - 1), deep(x - 1, z + 1), deep(x + 1, z + 1)], top = Math.max(...q), bad = z < EZ + SZ && top - Math.min(...q) > 2.7 && top > -2.4 && deck(x, z, .9) === null; if (bad) a ??= z; else end(z); } }
}
// Всё, что стоит у пропасти: перила, каменный мост, виадуки, летающие островки, море облаков
export function plantFar(Y) {
  const { b, F, field, leaf } = Y, STONE = ['#5a5468', '#b0a8b8'], WOOD = ['#5a3420', '#b8804c'], LR = [-1, 1];
  // Перила вдоль старых земель
  const post = clay([[bark, WOOD, 0, .5, 0, [.093, 1.1, .093]],
    ['slab', ['#60371d', '#cf9356'], 0, .85, 1.5, [.095, .122, 3]],
    [twig, WOOD, 0, .5, 1.5, [.055, 3, .055], [Math.PI / 2, 0, 0]],
    ['pyr', ['#6b492f', '#e8ba69'], 0, .973, 0, [.132, .154, .132]]], LOW);
  for (const x of [FAR - 2.6, EDGE + 1.6]) for (let z = -74; z < 124; z += 3) if (Math.abs(z + 1.5 - 62.4) > 5 && (x < 0 || z > 3 || z + 3 < -3)) leaf.add(post, x, 0, z);
  F.box(FAR - 2.6, 64, .3, 61, 0, .6); F.box(FAR - 2.6, -48, .3, 45, 0, .6); F.box(FAR - 2.6, -112, .3, 13, 0, .6); // проём на z = -96: мост в цирк
  for (const s of LR) { F.box(EDGE + 1.6, s * 52, .3, 52, 0, .6); }
  // Каменный мост: быки уходят в облака, по краям перила и огни
  const [x0, z0, x1, , w] = GATE, L = x1 - x0, mx = (x0 + x1) / 2;
  b.add(clay([['slab', STONE, 0, -.32, 0, [L, .52, w]],
    ...Array.from({ length: 18 }, (_, i) => ['slab', ['#807487', '#ccc0b4'], L * ((i + .5) / 18 - .5), -.04, 0, [L / 18 - .045, .04, w - .6]]),
    ...LR.map(s => ['slab', ['#6e6077', '#ead5b9'], 0, .93, s * (w / 2 - .15), [L, .14, .44]]), ...LR.flatMap(s => [['slab', STONE, 0, .45, s * (w / 2 - .15), [L, .9, .3]], ...Array.from({ length: 8 }, (_, i) => ['slab', ['#8a8298', '#d8d0dc'], -L / 2 + 1 + i * (L - 2) / 7, .62, s * (w / 2 - .15), [.5, 1.25, .5]])]), ...[-6.6, 0, 6.6].map(x => ['slab', ['#3a3450', '#a098ac'], x, -8, 0, [2, 15, w - .6]]), ...[-9.9, -3.3, 3.3, 9.9].map(x => [new T.TorusGeometry(1, .28, 5, 12, Math.PI), STONE, x, -3, 0, [2.2, 2.2, w * 1.7]])], LOW), mx, 0, z0);
  for (const s of LR) { F.box(mx, z0 + s * (w / 2), L / 2 + .6, .25, 0, 1); for (const x of [x0 + 1, mx, x1 - 1]) { Y.glows.push({ x, y: 1.7, z: z0 + s * (w / 2 - .15), c: '#ffb45a', s: 2.2, k: 1.3, w: 3 }); Y.lampAt({ x, y: 1.6, z: z0 + s * 2, r: 7, c: '#ffb45a', k: 1.2 }); } }
  // Виадуки поезда
  const span = clay([['slab', STONE, 0, -.35, 0, [8.05, .6, 4]], ...LR.map(s => ['slab', STONE, 0, .14, s * 1.9, [8.05, .38, .22]]), ...LR.map(s => ['slab', ['#70667c', '#dac7ac'], 0, .38, s * 1.9, [8, .14, .34]]),
    ['slab', ['#3a3450', '#a098ac'], 0, -8, 0, [1.7, 15, 3]], ['slab', STONE, 0, -2.9, 0, [2.08, .45, 3.52]],
    ['slab', ['#81738a', '#efd6b1'], 4, -.92, 0, [.82, 1.1, 3.76]], [new T.TorusGeometry(1, .22, 5, 12, Math.PI), STONE, 4, -3.4, 0, [3.2, 2.8, 12]]], LOW);
  for (const [a, z, c] of RAILS) { for (let x = a + 4; x < c + 3; x += 8) field.add(span, x, 0, z); }
  for (const x of [FAR - 2, TBILISI.box[0] + 3.4, TBILISI.box[2] - 3.4, EDGE + 1.4]) F.box(x, 62.4, .3, 2.4, 0, 1);
  // Летающие островки с деревцами
  const isle = clay([['cone', ['#4a3a5a', '#9a86a8'], 0, -1.6, 0, [2.2, 3.4, 2.2], [Math.PI, 0, 0]], ['disc', ['#5a7a3a', '#9ac05a'], 0, .1, 0, [2.2, .4, 2.2]], ['tube', WOOD, .4, .9, 0, [.13, 1.5, .13]], ['low', ['#c85a2a', '#ffb45a'], .4, 2.1, 0, [.95, .85, .95]], ['low', ['#5a8a3a', '#b0d86a'], -.9, .5, .6, .42]], LOW); Y.isles = [];
  for (const [x, z, y, k] of [[133, -14, -2.4, 1], [134, 16, -3.4, 1.3], [131, 38, -1.6, .8], [135, 84, -3, 1.2], [132, -46, -3.6, 1.4], [135, -72, -2, .9]]) { const o = new T.Mesh(isle, Y.clayM); o.position.set(x, y + 1.6, z); o.scale.setScalar(k); o.matrixAutoUpdate = true; o.userData.y = y + 1.6; Y.scene.add(o); Y.isles.push(o); Y.alive.push({ x, z, f: (dt, t) => { o.position.y = o.userData.y + Math.sin(t * .6 + x) * .35; o.rotation.y += dt * .08; } }); }
  const sea = Y.sea = clouds({ y: SEA, dark: '#4a3a80', light: '#ffd0b8', low: '#6a5088', far: 110 }); sea.matrixAutoUpdate = false; sea.visible = false; sea.renderOrder = 1; Y.scene.add(sea);
}
// Каждый кадр: облака внизу видны только у пропасти. Кто сел мимо земли, того облачко возвращает на берег
export function farStep(Y) {
  gulfStep(Y); const f = Y.focus, p = Y.pos, s = Y.sea; s.visible = !Y.title && (f.x > FAR - 45 && f.x < ANTALYA.box[0] + 34 || f.x > 440 || f.x < EDGE + 45); if (s.visible) { s.position.set(f.x, SEA, f.z); s.updateMatrix(); s.matrixWorldNeedsUpdate = true; }
  if (Y.title || Y.race) return; const low = p.x > FAR - 1 && p.x < 262 && deck(p.x, p.z) === null && deep(p.x, p.z) < -1.2; if (!low) { if (!Y.phys.busy(p.x, p.z, .45)) Y.safe = [p.x, p.z]; return; }
  if (Y.ride?.D.h > .9 || Y.wonders.trip || Y.air > .3 || !Y.safe) return; const [x, z] = Y.safe, X = p.x, Z = p.z, dx = gap(x - X), dz = gapZ(z - Z), W = Y.wonders; if (Y.ride) Y.rides.drop();
  W.fly(1.2 + Math.hypot(dx, dz) / 14, k => [X + dx * k, Z + dz * k, Math.sin(k * Math.PI) * 4 + .02], () => W.trail(['#ffffff', '#ffe0e8'], 1, 2, .1)); Y.onJoy?.('Облачко вернуло тебя на берег! Просит чаевые!');
}
export { lift };
