// Чем можно играть во дворе и в большом мире. Списки «вид, место» и действия: новая вещь = строка в списке.
import { T, V3, rnd, pick, clamp } from './core/engine.js';
import { profile, bead, pearl } from './core/forms.js';
import { mushroom } from './core/flora.js';
import { clay, LOW } from './core/clay.js';
import { geo, clayMat, shinyMat, propMat } from './core/assets.js';
import { STAR, SMOKE, GLOW } from './core/fx.js';
import { FOLK } from './data/folk.js';
import { SHROOMS, GEMS, RAIL } from './world.js';
import { SX, wrap, near, gap, gapZ, nearZ } from './core/round.js';
import { sfx } from './core/sound.js';
import { RIDES, portrait } from './rides.js';
import { wareKinds } from './builds.js';
const Q = Math.PI / 2, LR = [-1, 1];
// Модель, у которой начало координат посередине
const mid = (g, s = 1) => { g = g.clone().scale(s, s, s); g.computeBoundingBox(); const c = g.boundingBox.getCenter(V3()); g.translate(-c.x, -c.y, -c.z); return g; }, size = g => { g.computeBoundingBox(); return g.boundingBox.getSize(V3()); };

// ——— Катать и толкать
const brass = ['#a55b1a', '#ffda76'];
const gift = (a, b) => clay([['box', a, 0, 0, 0, .8], ['slab', a, 0, .311, 0, [.84, .16, .84]], ['slab', brass, 0, .23, 0, [.827, .034, .827]],
  [pearl, brass, 0, .47, 0, .091], ['slab', '#fff5c5', .153, .22, .43, [.19, .25, .02], [0, 0, .34]], ['box', b, 0, 0, 0, [.17, .815, .85]], ['box', b, 0, 0, 0, [.85, .815, .17]], ['ring', b, .13, .46, 0, [.13, .1, .3], [0, .5, .5]], ['ring', b, -.13, .46, 0, [.13, .1, .3], [0, -.5, -.5]]], LOW);
const chess = id => { const g = mid(clay(FOLK.find(f => f.id === id).parts.map(p => p.slice(0, 7)), LOW), 1.35); return g; };
export function toyKinds() {
  const K = {}, box = (id, g, o = {}) => { const s = size(g); K[id] = { geo: g, ...o, body: { half: [s.x / 2, s.y / 2, s.z / 2], d: .16, ...o.body } }; }, ball = (id, g, r, o = {}) => { K[id] = { geo: g, ...o, body: { r, d: .13, rest: .3, ang: .5, ...o.body } }; }, cyl = (id, g, o = {}) => { const s = size(g); K[id] = { geo: g, ...o, body: { cyl: [s.y, Math.max(s.x, s.z) / 2], d: .14, ...o.body } }; };
  ball('snow', clay([['low', ['#b8c4de', '#fff'], 0, 0, 0, 1],
    ...[0, 1, 2, 3, 4].map(i => ['ico', '#f5fcff', .81 * Math.sin(i * 2.4), i % 2 ? -.42 : .42, .81 * Math.cos(i * 2.4), .19])]), 1, { snd: 'step', dust: '#eef4ff', body: { rest: .15, ang: .4, d: .1 }, live(q, dt, on) { // снежок растёт, пока катится, а большой рассыпается
    const v = Math.hypot(q.v.x, q.v.z); if (v < .8 || q.o.position.y > q.s + .3) return; q.s += v * dt * .035; if (q.s > 1.35) { on(q, 'burst', 1); q.s = .45; q.b.setTranslation({ x: q.home[0] + rnd(-1, 1), y: 3, z: q.home[1] + rnd(-1, 1) }, true); q.b.setLinvel({ x: 0, y: 0, z: 0 }, true); } if (Math.abs(q.s - (q.r0 ?? 0)) > .04) { q.r0 = q.s; q.b.collider(0).setRadius(q.s); } } });
  ball('pump', mid(geo('pumpkin_orange'), 1.15), .46, { snd: 'thud2', dust: '#ffb46a', body: { d: .2, ang: .9 } }); ball('pumpy', mid(geo('pumpkin_yellow'), 1.15), .46, { snd: 'thud2', dust: '#ffe08a', body: { d: .2, ang: .9 } }); ball('jack', mid(geo('pumpkin_orange_jackolantern'), .85), .55, { snd: 'boing', dust: '#ffb46a', body: { d: .16, ang: .8 } });
  cyl('barrel', mid(geo('barrel_small'), 1), { snd: 'stone', dust: '#c9a070' }); cyl('keg', mid(geo('barrel_large'), .62), { snd: 'thud2', dust: '#c9a070' }); box('trunk', mid(geo('trunk_small_C'), 1.5), { snd: 'stone', dust: '#c9a070' }); box('case', mid(geo('trunk_medium_B'), 1), { snd: 'stone', dust: '#c9a070' });
  const pot = [[.3, 0], [.62, .06], [.8, .4], [.72, .74], [.82, .84], [.7, .82], [.6, .5]].map(p => new T.Vector2(...p)); cyl('pot', mid(clay([[new T.LatheGeometry(pot, 20), ['#26232e', '#5c5768']], ['ring', '#c9963a', 0, .82, 0, [.76, .76, .3], [Q, 0, 0]], ['disc', '#3dffa8', 0, .7, 0, [.66, .02, .66]]])), { snd: 'dong2', dust: '#6affb8', body: { tumble: .74, d: .1, ang: 1.2 } });
  for (const [id, f] of [['pawn', 'pawn'], ['horse', 'horse']]) cyl(id, chess(f), { snd: 'stone', dust: '#d8d2c8', tint: ['#f4efe6', '#54496a'], body: { tumble: .46, d: .08, ang: 1.2 } });
  ball('orb', clay([['ball', ['#5a7ad8', '#e6f0ff'], 0, 0, 0, .42], [bead, '#ffffff', -.12, .22, .319, .063],
    ['thin', brass, 0, 0, 0, [.414, .414, .19], [Q, 0, -.42]], ...LR.map(k => ['star', '#fff3a6', 0, .011, k * .414, .134])], LOW), .42, { mat: shinyMat, snd: 'chime2', dust: '#a8c8ff', tint: ['#a8c8ff', '#ffb0e0', '#b0ffd0', '#ffe0a0'], body: { rest: .55, ang: .25, d: .12 } });
  ball('red', clay([...LR.map(k => ['disc', '#ffe69c', 0, k * .605, 0, [.121, .046, .121]]),
    ['ball', ['#8a2020', '#d84a3a'], 0, 0, 0, .62], ...[0, 1, 2].map(i => ['thin', '#f2d8a8', 0, 0, 0, [.6, .6, .7], [i === 2 ? Q : 0, i * Q, 0]])], LOW), .64, { snd: 'boing', dust: '#ffb09a', body: { rest: .75, ang: .3, d: .09 } });
  ball('wild', clay([...[-.18, .18].map(y => ['thin', brass, 0, y, 0, [.358, .358, .22], [Q, 0, 0]]),
    ['ball', ['#1c1a22', '#5a5664'], 0, 0, 0, .4], ...[[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(v => [pearl, ['#ba361e', '#ff9568'], ...v.map(q => q * .36), .1])], LOW), .4, { snd: 'hit2', dust: '#ff8a6a', body: { rest: .8, ang: .2, d: .16 } });
  for (const [i, c] of [['#b03a4a', '#f2dca8'], ['#2f6ea8', '#f4f4f4'], ['#3f8a5a', '#f2dca8']].entries()) box('gift' + i, gift(...c), { snd: 'step', dust: c[0], body: { half: [.4, .4, .4] } });
  ball('candy', clay([['tube', '#fff0d5', 0, 0, 0, [.5, .21, .5], [Q, 0, 0]],
    ...Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4;
      return [pearl, i % 2 ? '#ef4556' : '#ffe5d1', Math.sin(a) * .257, Math.cos(a) * .257, 0, [.115, .235, .17], [0, 0, .38 - a]];
    }), ['ring', '#cf264b', 0, 0, 0, [.443, .443, .64]], [pearl, '#f54e6b', 0, 0, 0, [.126, .126, .164]]], LOW), .5, { snd: 'plop', dust: '#ffc0d0' });
  box('book', clay([['slab', '#f2e8cf', .03, 0, 0, [.6, .14, .77]],
    ...LR.map(k => ['slab', '#fff', 0, k * .085, 0, [.62, .03, .82]]), ['slab', '#b8a6ac', -.269, 0, 0, [.082, .198, .81]],
    ...LR.map(k => ['slab', '#f3c367', -.26, 0, k * .26, [.1, .2, .048]]),
    ['slab', '#ebc073', .02, .101, 0, [.325, .01, .325], [0, .785, 0]], ['slab', '#ffe4ba', .23, 0, .386, [.1, .15, .03]]], LOW), { snd: 'step', dust: '#f2e8cf', tint: ['#a83a3a', '#3a5aa8', '#3a8a5a', '#8a5aa8'], body: { d: .2 } });
  ball('egg', clay([[profile([[-.55, 0], [-.49, .24], [-.3, .393], [-.08, .432], [.21, .366], [.48, .201], [.55, 0]], 14), ['#5a4636', '#dab98f']], ...Array.from({ length: 14 }, (_, i) => { const y = 1 - i / 6.5, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; return [bead, i % 2 ? '#926341' : '#ffe3a1', Math.sin(a) * r * .4, y * .52, Math.cos(a) * r * .39, .078]; })]), .46, { snd: 'crack2', dust: '#e6c8a0', body: { ang: 1.4, d: .2 } });
  box('ice', clay([['slab', ['#6a9ac8', '#d8f0ff'], 0, 0, 0, [.9, .62, .9]], ['low', '#ffffff', .1, .3, .05, [.42, .07, .36]],
    ...LR.map(k => ['slab', '#d7f9ff', k * .19, .04, .449, [.048, .386, .002], [0, 0, -.42]])]), { mat: shinyMat, snd: 'chime2', dust: '#d8f0ff', body: { slip: true, lin: .12, d: .1 } });
  return Object.assign(K, wareKinds());
}
export const TOYS = [['snow', 5, 12.6, .75], ['snow', -5.4, 13.6, .62], ['snow', -9.4, 1.8, .7], ['snow', 9, 2.4, .6], ['snow', -5, -14, .7], ['orb', 3.4, 6, 1], ['orb', -8.6, -9.4, 1.1], ['pawn', -9, 12.4, 1], ['horse', -17.6, 12.8, 1], ['pawn', -11.4, 5.2, 1], ['pot', -18.2, 2.6, .8], ['book', 4.6, -11.8, 1], ['book', 5.2, -11, 1], ['red', -3.4, 4.6, .9], ['candy', -2.2, 14.6, 1],
  // улица
  ['barrel', -8, 42.6, 1], ['barrel', -7, 43.4, 1], ['keg', 7.4, 33.4, 1], ['barrel', 7.6, 44.6, 1], ['candy', 4, 39, 1], ['candy', 4.8, 38, .8], ['candy', -4.4, 53.4, 1], ['book', -4.4, 31.6, 1], ['book', -4.8, 32.4, 1], ['snow', 3.2, 50, .6], ['snow', -3.6, 41.8, .5], ['orb', 4.4, 57.4, 1], ['pot', -4.6, 56, 1], ['gift0', 4.4, 47.8, 1], ['gift1', 3.8, 48.8, .8], ['gift2', -4, 48.6, 1],
  // вокзал
  ['trunk', -44, 53.4, 1], ['trunk', -45, 54.6, 1.15], ['case', -48.4, 52.4, 1], ['case', -50, 55, .9], ['trunk', -49.4, 53.8, .9], ['keg', -39.8, 54.6, 1], ['book', -46.6, 51, 1], ['candy', -42, 50.6, 1],
  // огород
  ['pump', -43.6, 3.4, 1.3], ['pump', -45, 4.6, 1], ['pumpy', -42.4, 5.4, 1.2], ['pump', -40.8, 3, 1.6], ['jack', -44, -5.4, 1], ['jack', -50.4, -3.4, 1.2], ['pumpy', -49.6, 1.6, .9], ['pump', -35.6, -4.4, 1.2], ['pot', -53.4, -3.6, 1.1], ['pump', -33.6, 3.4, 1],
  // поле
  ['red', 44, 1.6, 1.3], ['red', 49, -4, 1], ['red', 40.6, -5, 1.1], ['wild', 47, 4, 1.1], ['wild', 51, 2, 1], ['wild', 44, -7, 1],
  // озеро
  ['ice', 43, 43, 1], ['ice', 45, 42, .8], ['ice', 50, 43.4, 1.1], ['ice', 41.4, 48, .9], ['ice', 47, 55, 1], ['ice', 53, 46.4, .8], ['snow', 36.4, 41.6, .7], ['snow', 38, 53.8, .6], ['red', 45, 48.8, 1],
  // шахматы
  ['pawn', -51, -43, 1.2], ['pawn', -47, -43, 1.2], ['pawn', -43, -43, 1.2], ['pawn', -41, -51, 1.2], ['pawn', -45, -51, 1.2], ['pawn', -49, -51, 1.2], ['horse', -53, -41, 1.35], ['horse', -39, -53, 1.35], ['horse', -39, -41, 1.35], ['orb', -36.6, -44, 1.3],
  // дракон и лес
  ['egg', 10.4, -54, 1.1], ['egg', 15.6, -53.4, 1], ['egg', 9.2, -55.2, .9], ['keg', 4, -53, 1.1], ['orb', 44, -44.6, 1.2], ['orb', 51.6, -49.4, 1], ['orb', 40, -51.4, 1.1], ['pot', 52.4, -42.4, 1.2], ['snow', 34, -40, .7], ['book', 45.4, -50, 1.1]];

// ——— Трогать: вид, x, z, номер (нота, цвет, рост). Срабатывает, когда герой подходит, и сразу готово снова
export const PLAY = [['bell', -4.2, 26.6, 0], ['bell', 4.6, 49.8, 2], ['bell', -53.6, 53.2, 1], ['bell', -34.6, -37.6, 3], ['bell', 36.6, 8, 2],
  ...SHROOMS.map((_, i) => ['shroom', 37 + i * 1.75, -40.4 + Math.sin(i * .9) * 1.3, i]), ...SHROOMS.map((_, i) => ['shroom', -60.4 + i * 1.6, 1.2 + Math.cos(i * .8) * .5, i]),
  ['jump', 42, -36.6, 0], ['jump', 55, -39.6, 1], ['jump', -34, 6.4, 2], ['jump', 5.8, 20, 0], ['jump', 34.6, 39.8, 1], ['jump', -38, 42.6, 2],
  ['bowl', -3.4, -11.8, 0], ['bowl', 3.4, -11.8, 3], ['bowl', -4.6, 45, 1], ['bowl', 4.6, 45, 4], ['bowl', -37.4, -38.6, 2], ['bowl', -54.6, -38.6, 5], ['bowl', 6, -44.6, 0], ['bowl', 12.4, -44.6, 0], ['bowl', 40.4, 33.4, 3], ['bowl', -50.6, 47.4, 1],
  ['chest', -10.6, -9.6, 0], ['chest', 20, -58.6, 1], ['chest', -57.4, -58, 1], ['chest', 57.6, -57, 1], ['chest', 60.4, 38, 0], ['chest', -61.4, 24, 0], ['chest', 31, 11, 0], ['chest', -26.6, -58, 0], ['chest', 28.8, 57, 0], ['chest', -30, 40, 0],
  ['gem', 56, -51.6, 0], ['gem', 43.4, -54.6, 1], ['gem', 58.4, -44, 2], ['gem', 4, -47, 0], ['gem', 24, -44, 1], ['gem', -58.4, -47.6, 2], ['gem', 58, 47, 0], ['gem', -18, 30, 1], ['gem', 26, -20, 2], ['gem', -30, -16, 0],
  ['rocket', 3.6, 30.4, 0], ['rocket', -9.6, 20, 0], ['rocket', 33.2, -6.4, 0], ['rocket', 39.4, 56, 0], ['rocket', -42.6, 43, 0],
  // на чём прокатиться: код из rides.js
  ['ride', 39.6, -2.8, 'broom'], ['ride', -5.6, 20.6, 'broom'], ['ride', 4.2, 32, 'carpet'], ['ride', -38.8, 50.6, 'car'], ['ride', -38.6, 2.6, 'hippo'], ['ride', -35, -42, 'cape'], ['ride', 40.8, -39.4, 'unicorn'], ['ride', 14.6, -46.6, 'drake3'], ['ride', 35.2, 44.4, 'skates'], ['ride', -6, 38, 'sled'], ['ride', 53, -36, 'pot'], ['ride', 90, 6, 'cloud'], ['ride', 92, 53, 'ball'], ['ride', 106, 105, 'drake4'], ['ride', 55, 104, 'toad'], ['ride', 8, 103, 'ship'], ['ride', -40, 104, 'owl'],
  ['ride', 94, -47, 'drake0'], ['ride', 105, -43, 'drake1'], ['ride', 98, -60, 'drake2'], ['ride', 20, 44, 'broom']];
const FIRE = ['#ff8a2e', '#5affa0', '#6ab8ff', '#ff7ad8', '#c88aff', '#ffe04a'];
const post = (x, h = 2.5) => ['tube', ['#3a2a20', '#7a5a40'], x, h / 2, 0, [.08, h, .08]], shell = [[.02, .62], [.2, .6], [.26, .42], [.3, .16], [.42, 0], [.36, .02], [.25, .18]].map(p => new T.Vector2(...p));

export class Things {
  constructor(Y) {
    this.Y = Y; const s = Y.scene, F = Y.phys, bell = clay([
      [new T.LatheGeometry(shell, 18), ['#7a5420', '#ecc05a'], 0, -.7, 0], [pearl, '#5b3316', 0, -.735, 0, .096],
      ['tube', brass, 0, -.043, 0, [.091, .15, .091]], ['tube', '#754020', 0, -.592, 0, [.354, .052, .354]],
      ['disc', brass, 0, -.675, 0, [.42, .06, .42]], ...LR.map(k => ['gem', '#51deca', 0, -.422, k * .276, [.09, .13, .043]])], LOW),
    frame = clay([post(-.75), post(.75), ['tube', ['#3a2a20', '#7a5a40'], 0, 2.4, 0, [.07, 1.8, .07], [0, 0, Q]],
      ...LR.flatMap(k => [['cup', brass, k * .75, 2.39, 0, [.12, .22, .12]], ['slab', '#86532f', k * .55, 2.2, 0, [.082, .54, .09], [0, 0, k * .76]]])], LOW),
    cap = clay([['cup', ['#c9b494', '#f2e6cf'], 0, .16, 0, [.42, .32, .42]],
      ['disc', '#ffd7a1', 0, .265, 0, [.96, .1, .96]], [mushroom, ['#5a2f8a', '#cb8dff'], 0, .28, 0, [1.05, .5, 1.05]],
      ...Array.from({ length: 8 }, (_, i) => [pearl, '#f0dcff', Math.sin(i * Q / 2) * .69, .631, Math.cos(i * Q / 2) * .69, [.125, .06, .125]]),
      ...LR.map(k => ['slab', '#fff0a0', k * .14, .772, 0, [.112, .078, .44], [0, -k * .8, 0]])], LOW),
    bowl = clay([['cup', ['#4a4854', '#8a8794'], 0, .55, 0, [.34, .7, .34]], ['disc', '#4a4854', 0, .08, 0, [.42, .16, .42]],
      ['ring', '#c9963a', 0, .9, 0, [.33, .33, .3], [Q, 0, 0]], ['cup', brass, 0, .24, 0, [.284, .12, .284]],
      ...Array.from({ length: 6 }, (_, i) => ['gem', '#efad43', Math.sin(i * 1.047) * .302, .63, Math.cos(i * 1.047) * .302, [.062, .156, .062]])], LOW),
    box = clay([['slab', ['#6a2a24', '#b04a3a'], 0, .28, 0, [.9, .56, .6]], ['slab', '#e0b050', 0, .28, 0, [.92, .1, .62]], ...[-.27, 0, .27].flatMap((x, i) => [['tube', ['#d8485a', '#4a8ad8', '#e8c04a'][i], x, .74, 0, [.08, .5, .08]], ['cone', '#f4ece0', x, 1.08, 0, [.12, .2, .12]],
      ['tube', brass, x, .86, 0, [.088, .072, .088]], ['gem', brass, x, .28, .317, [.083, .137, .038]]])], LOW);
    const rack = clay([['disc', ['#4a4854', '#8a8794'], 0, .1, 0, [.8, .2, .8]], ['ring', '#c9963a', 0, .2, 0, [.68, .68, .4], [Q, 0, 0]],
      ['disc', ['#253564', '#36549c'], 0, .2, 0, [.558, .046, .558]], ['star', '#ffe799', 0, .244, 0, [.414, .414, .091], [-Q, 0, 0]],
      ...LR.map(k => ['gem', '#67ffeb', k * .677, .21, 0, [.091, .073, .124]])], LOW), toy = {}, small = id => toy[id] ??= (g => { const s = size(g); return mid(g, 1.35 / Math.max(s.x * .8, s.y, s.z * .8)); })(clay(portrait(id), LOW));
    const mesh = (g, x, y, z, ry = 0, k = 1, mat = clayMat) => { const o = new T.Mesh(g, mat); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(k); o.castShadow = o.receiveShadow = true; s.add(o); return o; };
    this.list = PLAY.map(([kind, x, z, i], n) => {
      if (kind === 'ride') for (let j = 1; j < 60 && F.busy(x, z, .9); j++) { x += Math.sin(j * 2.4) * .14 * j; z += Math.cos(j * 2.4) * .14 * j; } // занято: встаём рядом
      const q = { kind, x, z, i, r: 1.5, cool: 0, k: 0, t: 0 }; Y.blobs.push([x, z, 1.2, .5]); Y.spots.push({ x, z });
      if (kind === 'bell') { Y.b.add(frame, x, 0, z); for (const o of LR) F.post(x + o * .75, z, .12); q.o = mesh(bell, x, 2.36, z, 0, 1, shinyMat); }
      else if (kind === 'shroom') { q.o = mesh(SHROOMS[i][0], x, 0, z, n, 1.25); q.r = 1.15; }
      else if (kind === 'jump') { q.o = mesh(cap, x, 0, z, n, 1.15); q.r = .95; }
      else if (kind === 'bowl') { Y.b.add(bowl, x, 0, z, 0, 1.1); F.post(x, z, .4); q.g = Y.glows.push({ x, y: 1.25, z, c: FIRE[i], s: 1.9, k: 1, w: 8, on: .3 }) - 1; }
      else if (kind === 'chest') { const c = i ? 'chest_gold' : 'chest', a = n * 2.3; Y.b.add(c, x, 0, z, a, .8); const at = V3(0, .5, -.56).multiplyScalar(.8).applyAxisAngle(V3(0, 1, 0), a); q.o = mesh(geo(`${c}/${c}_lid`), x + at.x, at.y, z + at.z, a, .8, propMat); q.o.rotation.order = 'YXZ'; F.post(x, z, .75); q.r = 1.9; }
      else if (kind === 'gem') { q.o = mesh(GEMS[i][0], x, 0, z, n, 1.2, shinyMat); F.post(x, z, .55); q.r = 1.8; q.g = Y.glows.push({ x, y: .9, z, c: GEMS[i][1], s: 2.4, k: .8, w: 1.2, on: .35 }) - 1; }
      else if (kind === 'ride') { Y.b.add(rack, x, 0, z, 0, 1); q.o = mesh(small(i), x, 1.15, z); q.g = Y.glows.push({ x, y: 1.2, z, c: RIDES[i].trail?.c[0] ?? '#ffd86a', s: 3, k: .8, w: 2 }) - 1; q.r = 1.1; }
      else { Y.b.add(box, x, 0, z, n, 1); F.post(x, z, .5); q.r = 1.7; }
      return q;
    });
  }
  // Коснулись вещи пальцем
  tap(x, z) { const q = this.list.find(q => Math.hypot(gap(q.x - x), gapZ(q.z - z)) < 1.3); if (!q) return false; this.fire(q); return true; }
  // up = герой в воздухе и вещей не касается
  update(dt, t, hx, hz, up) {
    for (const q of this.list) { const d = Math.hypot(gap(q.x - hx), gapZ(q.z - hz)); q.cool -= dt; if (d > 34) continue; if (d < q.r && !up) { if (!q.in) { q.in = true; this.fire(q); } } else if (d > q.r + .4) q.in = false; q.t += dt; q.k = Math.max(0, q.k - dt / (q.len ?? 1)); this.live(q, dt, t); }
  }
  live(q, dt, t) {
    const S = this.Y.sparks, k = q.k; if (q.kind === 'bell') q.o.rotation.z = Math.sin(q.t * 6.5) * k * .75; else if (q.kind === 'shroom') { const a = Math.sin(q.t * 17) * k; q.o.scale.set(1.25 * (1 + a * .16), 1.25 * (1 - a * .24), 1.25 * (1 + a * .16)); q.o.rotation.z = Math.sin(t * 1.3 + q.i) * .05; }
    else if (q.kind === 'jump') { const a = Math.sin(q.t * 15) * k; q.o.scale.set(1.15 * (1 + a * .2), 1.15 * (1 - a * .4), 1.15 * (1 + a * .2)); } else if (q.kind === 'chest') q.o.rotation.x = -1.9 * clamp(k * 4) * clamp(q.len > 2 ? q.t * 5 : 0);
    else if (q.kind === 'bowl') { const c = FIRE[q.i % 6], h = k > 0 ? 1 : .3; if (Math.random() < dt * (k > 0 ? 34 : 7)) S.add(q.x + rnd(-.16, .16), 1, q.z + rnd(-.16, .16), { color: c, size: .5 * (.5 + h), life: .4 + h * .5, vy: 1.2 + h * 2.2 }); }
    else if (q.kind === 'gem') { q.o.rotation.y += dt * k * 3; if (k > 0 && Math.random() < dt * 16) S.add(q.x + rnd(-.5, .5), rnd(.3, 1.4), q.z + rnd(-.5, .5), { color: GEMS[q.i][1], kind: STAR, size: .3, life: .9, vy: 1.1, spin: 4 }); }
    else if (q.kind === 'ride') { q.o.visible = this.Y.ride?.id !== q.i; q.o.position.y = 1.3 + Math.sin(t * 2 + q.x) * .12; q.o.rotation.set(.16, t * .9, 0, 'YXZ'); }
    else if (q.kind === 'rocket' && k > 0 && Math.random() < dt * 50) S.add(q.x + rnd(-.3, .3), 1.2, q.z, { color: '#ffd86a', kind: STAR, size: .22, life: .4, vy: rnd(1, 3), vx: rnd(-1, 1), grav: 6 });
  }
  fire(q) {
    const Y = this.Y, S = Y.sparks, p = V3(q.x, 1.2, q.z); if (q.cool > 0) return; q.t = 0; q.k = 1; q.len = 1;
    if (q.kind === 'bell') { q.len = 3.2; q.cool = .5; sfx.dong(q.i); p.y = 2; S.ring(p, 22, { color: '#ffe08a', speed: 3.6, kind: STAR, size: .28 }); Y.flare({ x: q.x, y: 2, z: q.z, r: 6, c: '#ffd07a', k: 1.4, hold: .6, fade: 1.4 }); }
    else if (q.kind === 'shroom') { const c = SHROOMS[q.i][1]; q.cool = .25; sfx.note(q.i); S.burst(p, 16, { color: [c, '#fff'], speed: 2.4, kind: STAR, spin: 4 }); Y.flare({ x: q.x, y: 1.6, z: q.z, r: 5, c, k: 2, hold: .3, fade: 1 }); }
    else if (q.kind === 'jump') { q.cool = .4; sfx.boing(); S.ring(p.setY(.4), 20, { color: '#d8a8ff', speed: 4, size: .3 }); Y.leap(4.2); }
    else if (q.kind === 'bowl') { q.i++; q.len = 2.8; q.cool = .5; const c = FIRE[q.i % 6]; sfx.fire(); S.burst(p, 30, { color: [c, '#fff2c8'], speed: 3, up: .9, size: .5, grav: -1.5, life: 1 }); Y.glows.tint(q.g, c); Y.flare({ x: q.x, y: 1.6, z: q.z, r: 8, c, k: 2.4, hold: 1.8, fade: 1, on: k => Y.glows.on(q.g, .3 + k * 1.2) }); }
    else if (q.kind === 'chest') { q.len = 5; q.cool = 40; sfx.gate(); S.burst(p, 46, { color: ['#ffd24a', '#fff2b8', '#ffb02e'], speed: 4, up: .8, kind: STAR, spin: 5, life: 1.4 }); Y.flare({ x: q.x, y: 1, z: q.z, r: 6, c: '#ffc84a', k: 2, hold: 2, fade: 1.5 }); Y.after(.45, () => Y.onCoin?.(q.i ? 5 : 3, p)); }
    else if (q.kind === 'gem') { q.len = 2; q.cool = .4; const c = GEMS[q.i][1]; [0, 1, 2].forEach(i => Y.after(i * .16, () => sfx.chime(q.i * 2 + i))); S.ring(p, 26, { color: c, speed: 4.4, size: .34 }); Y.flare({ x: q.x, y: 1.4, z: q.z, r: 8, c, k: 2, hold: 1, fade: 1.6, on: k => Y.glows.on(q.g, .35 + k) }); }
    else if (q.kind === 'ride') { q.cool = 3; Y.rides.start(q.i, 25); }
    else { q.len = 1; q.cool = 7; sfx.fuse(); Y.after(.95, () => { for (let i = 0; i < 6; i++) Y.after(i * .42, () => { sfx.whoosh(); const x = q.x + rnd(-3, 3), z = q.z - rnd(1, 4); Y.tween(.5, k => S.add(q.x + (x - q.x) * k, 1 + k * 5.5, q.z + (z - q.z) * k, { color: '#ffe0a0', size: .3, life: .35 })).then(() => { sfx.pop(); const c = pick(FIRE); S.burst(V3(x, 6.5, z), 54, { color: [c, '#fff'], speed: 5.5, up: .1, size: .36, life: 1.5, grav: 2, drag: 1.8, kind: i % 2 ? STAR : GLOW, spin: 3 }); Y.flare({ x, y: 2, z, r: 11, c, k: 1.5, hold: .15, fade: .9 }); }); }); }); }
  }
}
// Поезд: едет вокруг всего мира, стоит у перрона, свистит и пускает пар
export class Train {
  constructor(Y) {
    const hub = new T.CylinderGeometry(1, 1, 1, 8), wheel = (x, r = .42) => LR.flatMap(s => [['tube', ['#1c1a20', '#5a5660'], x, r, s * .8, [r, .14, r], [Q, 0, 0]],
      [hub, brass, x, r, s * .89, [r * .4, .07, r * .4], [Q, 0, 0]]]), car = x => [
      ...LR.flatMap(k => [['slab', brass, x, 2.64, k * 1.105, [6.22, .083, .085]],
        ...[-2.2, -1.1, 0, 1.1, 2.2].map(dx => ['slab', '#50242f', x + dx, 1.95, k * 1.103, [.854, .8, .042]]),
        ...LR.map(e => ['slab', '#e2b570', x + e * 2.89, 1.7, k * 1.11, [.067, 1.59, .09]])]),['slab', ['#5a1c1c', '#a83a32'], x, 1.75, 0, [6.2, 2.1, 2.2]], ['slab', '#d8b05a', x, 1.05, 0, [6.24, .12, 2.24]], ['half', ['#2a2630', '#5a5660'], x, 2.75, 0, [3.15, .5, 1.15]], ['slab', '#1c1a20', x, .62, 0, [6, .24, 1.7]], ...[-2.2, -1.3, 1.3, 2.2].flatMap(o => wheel(x + o)), ['slab', '#1c1a20', x + 3.3, .7, 0, [.6, .14, .3]]], loco = [
      ...[8.14, 9.95, 11.16].map(x => ['tube', brass, x, 1.75, 0, [.85, .096, .85], [0, 0, Q]]),
      ...LR.flatMap(k => [['slab', brass, 8.55, .55, k * .97, [2.74, .093, .076]], ['slab', '#e3bc74', 7, 2.5, k * 1.105, [1.07, .8, .044]],
        ['slab', '#46292b', 7, 1.37, k * 1.114, [1.36, .76, .051]], ['gem', '#ffd777', 7, 1.39, k * 1.15, [.36, .28, .046]]]),
      ['disc', brass, 10.7, 3.38, 0, [.357, .12, .357]], ['tube', ['#5a1c1c', '#a83a32'], 9.6, 1.75, 0, [.82, 3.6, .82], [0, 0, Q]], ['ball', '#2a2630', 11.4, 1.75, 0, [.2, .78, .78]], ['slab', ['#5a1c1c', '#a83a32'], 7, 2.1, 0, [1.9, 2.5, 2.2]], ['slab', '#2a2630', 7, 3.42, 0, [2.3, .18, 2.5]], ['cup', '#2a2630', 10.7, 2.95, 0, [.3, .9, .3]], ['half', '#d8b05a', 9.3, 2.5, 0, [.32, .4, .32]], ['slab', '#1c1a20', 9, .72, 0, [5.2, .3, 1.7]], ['pyr', '#1c1a20', 11.9, .5, 0, [.7, .8, 1], [0, 0, -1.2]], ...[-1.9, -.7, .6].flatMap(o => wheel(9.2 + o, .58)), ...wheel(11.2, .36), ['ring', '#d8b05a', 11.5, 1.75, 0, [.5, .5, .4], [0, Q, 0]]];
    this.Y = Y; this.o = new T.Group(); const m = new T.Mesh(clay([...loco, ...car(2.6), ...car(-4.4), ...car(-11.4)], LOW), propMat); m.castShadow = m.receiveShadow = true; this.o.add(m); const w = [], win = (x, y, k) => LR.forEach(s => w.push(['slab', '#fff', x, y, s * 1.11, [k, .62, .04]])); for (const c of [2.6, -4.4, -11.4]) for (const i of [-2.2, -1.1, 0, 1.1, 2.2]) win(c + i, 1.95, .7); win(7, 2.5, .9); w.push(['ball', '#fff', 11.62, 1.75, 0, [.12, .3, .3]]); this.o.add(new T.Mesh(clay(w, LOW), new T.MeshBasicMaterial({ color: new T.Color('#ffc46a').multiplyScalar(1.25) }))); this.o.position.set(-47, .1, RAIL); Y.scene.add(this.o); this.t = 30; this.x = 0; this.stop = null;
  }
  // Две станции: Вокзал и Тбилиси. x = где поезд сейчас, v = скорость: разгон, ровный ход и торможение за время GO, потом стоянка STOP. stop = у какой станции стоит
  update(dt, hx, hz) {
    const STOP = 9, U = .16, o = this.o, A = -47, B = 204, one = 34, two = 22; this.T = ((this.T ?? 28) + dt) % (one + two + STOP * 2); const leg = this.T < one + STOP, GO = leg ? one : two, X = leg ? A : B, way = leg ? B - A : SX - 160 - B + A, t = this.t = leg ? this.T : this.T - one - STOP, k = Math.min(1, t / GO), e = k < U ? k * k / 2 / U : k > 1 - U ? 1 - U - (1 - k) ** 2 / 2 / U : k - U / 2; this.v = t < GO ? Math.min(1, k / U, (1 - k) / U) : 0; { const v = X + e / (1 - U) * way; this.x = wrap(v > 325 ? v + 160 : v); } this.stop = t < GO ? null : leg ? 1 : 0; this.left = GO + STOP - t; const x = near(this.x, hx), z = nearZ(RAIL, hz); o.position.set(x, .1, z);
    const d = Math.hypot(x - hx, z - hz), v = this.v, by = d < 30, S = this.Y.sparks, at = (a, y) => [x + a, y, z]; o.visible = d < 60; if (!by) { this.last = t; return; }
    if ((this.puff = (this.puff ?? 0) - dt * (.6 + v * 5)) < 0) { this.puff = 1; sfx.chuff(); for (let i = 0; i < 4; i++) S.add(...at(10.7, 3.6), { color: '#c8ccd8', solid: .8, kind: SMOKE, size: 1, grow: 2, life: 2.2, vy: rnd(1.4, 2.2), vx: rnd(-.5, .5), a: .5 }); } if (v < .02 && Math.random() < dt * 14) S.add(...at(rnd(7, 11), .5).map((q, i) => q + (i === 2 ? -1.1 : 0)), { color: '#dfe4ee', solid: .8, kind: SMOKE, size: .7, grow: 2, life: 1.4, vy: .5, vz: -1.6, vx: rnd(-.8, .8), a: .5 });
    for (const c of [GO - 3, GO + STOP - 1.4, 9, 18]) if (t > c && this.last <= c) sfx.whistle(); this.last = t;
  }
}
