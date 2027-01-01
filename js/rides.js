// На чём можно кататься: метла, звери, драконы, машина, корабль. Новый транспорт = запись в RIDES.
import { T, V3, rnd, pick, clamp, damp } from './core/engine.js';
import { clay, LOW, SHAPE } from './core/clay.js';
import { profile, bead, petal, pearl } from './core/forms.js';
import { clayMat, shinyMat } from './core/assets.js';
import { STAR, SMOKE, GLOW, FLAKE, LEAF, RING, film, paint } from './core/fx.js';
import { Being } from './core/crowd.js';
import { Owl } from './core/owl.js';
import { DRAKES, FOLK, BEASTS } from './data/folk.js';
import { gap, dist, gapZ, lift } from './core/round.js';
import { sfx } from './core/sound.js';
import { P, S as settings, save } from './core/save.js';
const Q = Math.PI / 2, LR = [-1, 1], GOLD = ['#b8801e', '#ffe08a'], WOOD = ['#5a3420', '#b8804c'];
const enamel = { ...LOW, box: SHAPE.box, tube: new T.CylinderGeometry(1, 1, 1, 16), half: new T.SphereGeometry(1, 16, 7, 0, 2 * Math.PI, 0, 1.62) };
const wheel = (s, z) => [
  ['half', ['#127a86', '#3fd0d4'], s * .72, .44, z, [.3, .46, .58]],
  ['tube', ['#1c1a24', '#3a3644'], s * .78, .34, z, [.34, .22, .34], [0, 0, Q]],
  ['tube', '#fff3cc', s * .9, .34, z, [.227, .04, .227], [0, 0, Q]],
  ['half', GOLD, s * .92, .34, z, [.153, .066, .153], [0, 0, -s * Q]]];
// Сечения вдоль кузова. Оставляем выемку под сиденья.
const coach = profile([[-1.71, 0], [-1.65, .663, .25], [-1.28, .766, .32], [-.72, .79, .31], [-.53, .78, .217, .05], [.5, .78, .217, .05], [.7, .8, .32], [1.32, .78, .32], [1.65, .695, .245], [1.71, 0]], 20,
  (p, i, j, a) => { const k = (Math.sin(a) ** 4 + Math.cos(a) ** 4) ** -.25; p[0] *= k; p[2] *= k; }).rotateX(Q);
const handle = profile([[-.84, 0], [-.8, .045], [.38, .039], [.68, .042, .042, -.05], [.93, .05, .05, -.12], [1.04, .076, .076, -.11], [1.1, 0, 0, -.07]], 9).rotateX(Q);
const straw = profile([[-.36, 0, 0, -.1], [-.28, .094, .064, -.046], [.02, .063, .052], [.31, .026, .028], [.33, 0]], 6);
const puff = profile([[-.21, 0], [-.145, .72, .88], [.04, 1.06, 1.27], [.31, 1.15, 1.34], [.55, 1.03, 1.2], [.666, .81, .98], [.72, .52, .64], [.82, 0]], 48,
  (p, i, j, a) => {
    const k = Math.cos(7 * a) + .34 * Math.sin(4 * a), b = Math.sin(j * Math.PI / 7);
    p[0] *= 1 + k * .092 * b; p[2] *= 1 + k * .085 * b;
    p[1] += b * (.11 * k + .056 * Math.cos(3 * a));
  });
const sail = new T.BoxGeometry(2, 2, .022, 8, 8, 1), cloth = sail.attributes.position;
for (let i = 0; i < cloth.count; i++) {
  const x = cloth.getX(i), y = cloth.getY(i), billow = 1 - y * y;
  cloth.setXYZ(i, x * (1 - .12 * billow), y, cloth.getZ(i) + .28 + billow * (.72 - .17 * x * x));
}
sail.computeVertexNormals();
// Полупрозрачный на вид перламутр: светлые прожилки с обеих сторон крыла.
const wing = s => [
  ...[[.68, .5, .31, .81, 1.02], [.62, -.06, .24, .66, 1.85], [.39, -.33, .17, .49, 2.49]].flatMap(([x, y, w, h, a], i) => [
    [petal, i === 1 ? ['#8055c9', '#ffc5ed'] : ['#337dc5', '#bdffff'], s * x, y, -.07 * i, [w, h, .18], [0, 0, -s * a]],
    [petal, ['#ebbc58', '#fff8cb'], s * x, y, -.07 * i, [.033, h * .945, .205], [0, 0, -s * a]],
    [pearl, '#fff5c8', s * (x + .46 * h * Math.sin(a)), y + .46 * h * Math.cos(a), .03 - i * .07, [.078, .078, .063]]
  ]),
  [pearl, GOLD, s * .24, .15, .045, [.132, .147, .081]], ['gem', '#81fbff', s * .24, .15, .12, .079]];
const blade = profile([[-.19, 0], [-.145, .014, .035], [.118, .014, .035], [.178, .014, .026, -.026], [.207, 0, 0, -.072]], 6);
const PARTS = {
  broom: [[handle, WOOD, 0, .42, 0], ...Array.from({ length: 7 }, (_, i) => {
    const a = i * 2 * Math.PI / 7;
    return [straw, i % 2 ? ['#bd7035', '#ffe39a'] : ['#95502a', '#efac48'], .072 * Math.sin(a), .421 + .07 * Math.cos(a), -1.01, 1, [Q + .195 * Math.cos(a), 0, .2 * Math.sin(a)]];
  }), ['tube', '#b62246', 0, .42, -.747, [.095, .14, .095], [Q, 0, 0]],
    ...[-.82, -.69].map(z => ['tube', GOLD, 0, .42, z, [.099, .024, .099], [Q, 0, 0]]), [bead, GOLD, 0, .54, 1.044, .062]],
  skates: LR.flatMap(s => [['ball', ['#b8283c', '#ff6a72'], s * .2, .2, .07, [.12, .1, .27]], ['tube', ['#c8324a', '#ff7a7a'], s * .2, .36, -.1, [.11, .34, .12]], ['ring', '#ffffff', s * .2, .53, -.1, [.12, .13, .5], [Q, 0, 0]], ...[.14, .2, .26].map(z => ['slab', '#ffffff', s * .2, .3, z - .12, [.13, .02, .03]]), [blade, ['#7a94b8', '#f0faff'], s * .2, .05, .03, 1.62, [Q, 0, 0]], ['gem', GOLD, s * .31, .36, -.085, .06]]),
  car: [[coach, ['#076379', '#66f3df'], 0, .683, 0], ...LR.map(s => ['pill', GOLD, s * .787, .683, 0, [.044, .86, .047], [Q, 0, 0]]),
    ...LR.flatMap(s => [...wheel(s, 1.05), ...wheel(s, -1.05)]), ['slab', '#5a2f1e', 0, .84, 0, [1.18, .1, 1.2]], ['box', ['#8a4a2e', '#c87a4a'], 0, 1.08, -.62, [1.22, .62, .24]], ['slab', '#2a5a62', 0, .98, .56, [1.24, .16, .14]], ['thin', '#e8ecf4', 0, 1.16, .62, [.6, .3, .6], [-.4, 0, 0]], ['thin', '#2a2028', -.31, 1.16, .34, [.16, .16, .9], [-.7, 0, 0]],
    ...LR.flatMap(s => [['ball', ['#fff0b0', '#ffffff'], s * .5, .76, 1.68, [.17, .17, .09]], ['ring', '#e8ecf4', s * .5, .76, 1.7, [.17, .17, .3]], ['ball', '#e8364a', s * .56, .7, -1.68, [.1, .08, .05]], ['ball', ['#cfe8ff', '#ffffff'], s * 1.06, .86, -.45, [.46, .05, .3], [0, s * .45, s * .35]], ['ball', '#ffffff', s * .98, .8, -.75, [.34, .05, .2], [0, s * .8, s * .25]]]), ['slab', '#e8ecf4', 0, .62, 1.68, [.52, .24, .06]], ...[-.15, 0, .15].map(x => ['slab', '#5a6472', x, .62, 1.71, [.05, .2, .03]]), ['pill', '#e8ecf4', 0, .4, 1.74, [.13, .72, .13], [0, 0, Q]], ['pill', '#e8ecf4', 0, .4, -1.72, [.13, .72, .13], [0, 0, Q]], ['star', GOLD, 0, 1.08, 1.5, .1]],
  sled: [...LR.flatMap(s => [['tube', GOLD, s * .5, .08, -.15, [.045, 2.3, .045], [Q, 0, 0]], [new T.TorusGeometry(1, .13, 8, 18, 2.6).rotateY(Q).rotateX(2.2), GOLD, s * .5, .4, 1, [1, .34, .34]], ['tube', GOLD, s * .5, .28, .5, [.03, .42, .03]], ['tube', GOLD, s * .5, .28, -.8, [.03, .42, .03]]]), ['box', ['#8a1c2a', '#d83a4a'], 0, .64, -.1, [1.24, .42, 1.95]], ['box', ['#a8283a', '#f06a74'], 0, 1.02, -1.02, [1.28, .84, .22]], ['box', ['#a8283a', '#f06a74'], 0, .86, .8, [1.2, .4, .2], [-.35, 0, 0]], ['slab', GOLD, 0, .86, -.1, [1.27, .05, 1.97]], ['box', ['#e6d2b0', '#fff6e4'], 0, .88, -.55, [1.06, .16, .7]], [pearl, '#ffd24a', 0, 1.5, -1.02, .1],
    ...LR.flatMap(k => [['slab', GOLD, k * .616, .64, -.13, [.068, .058, 1.86]],
      ['slab', GOLD, k * .608, 1.15, -1.045, [.066, .65, .2]], [pearl, '#fff2cc', k * .61, 1.46, -1.04, .085],
      ['gem', '#71efce', k * .655, .64, -.14, [.055, .16, .235]], ['slab', '#ffdd96', k * .52, .316, -.15, [.06, .077, 1.66]]]),
    ['box', ['#9f1e39', '#ff7583'], 0, 1.14, -.88, [1.04, .44, .136]], ['low', ['#2f6a44', '#5ab078'], 0, 1, -1.42, [.5, .56, .4]], ['ring', '#ffd24a', 0, 1.46, -1.42, [.18, .18, .3], [Q, 0, 0]], ...LR.map(s => ['tube', '#5a2f1e', s * .13, 1.02, 1.55, [.014, 1.7, .014], [Q, s * .06, 0]])],
  ship: [[profile([[.12, 0], [.18, .24, 1.26], [.488, .743, 2.07], [.8, .994, 2.386], [1.085, 1.12, 2.6], [1.1, 0]], 24), ['#411f27', '#cd7543']],
    ['ring', GOLD, 0, 1.075, 0, [1.104, 2.559, .205], [Q, 0, 0]],
    ...LR.flatMap(s => [-1.24, -.43, .43, 1.24].flatMap(z => {
      const x = s * .971 * Math.sqrt(1 - (z / 2.37) ** 2), rot = [0, s * Q - z * .2, 0];
      return [['ring', GOLD, x, .793, z, [.139, .139, .25], rot], [bead, ['#123969', '#8ffbff'], x, .794, z, [.08, .143, .138]]];
    })),
    ['disc', ['#b88a54', '#e6c694'], 0, 1.1, 0, [1.06, .06, 2.5]], ['ring', GOLD, 0, 1.44, 0, [1.12, 2.6, .24], [Q, 0, 0]], ...Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283; return ['tube', WOOD, Math.sin(a) * 1.1, 1.26, Math.cos(a) * 2.56, [.035, .36, .035]]; }), ['tube', ['#6a4426', '#b08050'], 0, 2.7, -.1, [.065, 3.3, .065]], ['tube', '#8a5a34', 0, 3.8, .02, [.045, 2, .045], [0, 0, Q]], ['tube', '#8a5a34', 0, 1.86, .02, [.045, 1.9, .045], [0, 0, Q]], [sail, ['#f4e2c0', '#ffffff'], 0, 2.84, -.24, [1.02, 1.02, .9]], ['star', ['#d8283a', '#ff7a6a'], 0, 2.84, .66, .32], ['pyr', '#e8364a', 0, 4.3, -.42, [.17, .66, .03], [-Q, 0, 0]], ['pill', GOLD, 0, 1.75, 2.52, [.22, .5, .26], [.5, 0, 0]], ['ball', GOLD, 0, 2.24, 2.78, [.2, .18, .3]], ['cone', ['#e86a2a', '#ffb04a'], 0, 2.2, 3.12, [.08, .22, .06], [Q, 0, 0]], ...LR.flatMap(s => [['ball', '#1b1230', s * .15, 2.3, 2.9, .035], ...[-1, 0, 1].map(i => [petal, ['#94c7ff', '#ffffff'], s * 1.61, 1.02, i * .8, [.27, .711, .126], [Q, s * 1.27, 0, 'YXZ']])]), ['box', ['#8a4a2a', '#c88a54'], 0, 1.46, -2, [1.3, .6, .66]], ['ball', '#ffe6a0', 0, 2, -2.2, .15]],
  pot: [[new T.LatheGeometry([[.3, 0], [.42, .08], [.4, .3], [.52, .72], [.6, .96], [.52, .98], [.44, .7], [.34, .3]].map(p => new T.Vector2(...p)), 22), WOOD, 0, 0, 0, 1.08], ['ring', GOLD, 0, .24, 0, [.44, .44, .3], [Q, 0, 0]], ['ring', GOLD, 0, .84, 0, [.61, .61, .3], [Q, 0, 0]], ...Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6;
    return ['slab', i % 2 ? '#5a331f' : '#814224', .502 * Math.sin(a), .54, .502 * Math.cos(a), [.025, .63, .047], [.28, a, 0, 'YXZ']];
  }), ...LR.map(k => ['gem', '#8fece2', 0, .55, k * .519, [.151, .223, .085]]),
    ['tube', ['#3a2418', '#9a6a40'], .62, .8, .1, [.03, 1.7, .03], [.3, 0, -.25]], ['cone', ['#8a6a34', '#e0b868'], .42, .02, -.16, [.16, .5, .16], [.3, 0, -.25]], ...[0, 1, 2].flatMap(i => { const a = 2 + i * 1.5; return [['tube', '#f0e2c8', Math.sin(a) * .52, .5 + i * .06, Math.cos(a) * .52, [.03, .12, .03]], ['half', ['#c8283a', '#ff6a5a'], Math.sin(a) * .54, .55 + i * .06, Math.cos(a) * .54, [.09, .07, .09]]]; })],
  cloud: [[puff, ['#96a9ed', '#fffefd']], ...LR.flatMap(s => [[LOW.ball, ['#bbd6ff', '#ffffff'], .89 * s, .51, -.12, [.356, .322, .44]],
    [LOW.ball, ['#cadaff', '#ffffff'], s * .55, .48, -.926, [.36, .28, .405]], [bead, '#ffe39b', s * .942, .49, .775, .088]])],
};
const beam = (c, k = 1.8) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) });
let knot; const ornament = () => knot ??= paint(256, 384, (g, w, h) => { g.fillStyle = '#7a1c34'; g.fillRect(0, 0, w, h); const B = (m, c, l) => { g.strokeStyle = c; g.lineWidth = l; g.strokeRect(m, m, w - m * 2, h - m * 2); }; B(8, '#ffd24a', 8); B(24, '#1c5a6a', 14); B(38, '#ffd24a', 4); g.fillStyle = '#ffe6a0'; for (let i = 0; i < 12; i++) for (const s of [0, 1]) { g.beginPath(); g.arc(s ? w - 24 : 24, 30 + i * 29.5, 4, 0, 7); g.fill(); } g.translate(w / 2, h / 2); for (const [r, c] of [[88, '#ffd24a'], [76, '#c83a4a'], [58, '#1c6a7a'], [40, '#ffe6a0'], [24, '#c83a4a']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, q = i % 2 ? r * .72 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q * 1.35); } g.fill(); } g.fillStyle = '#ffd24a'; for (const [x, y] of [[-70, -130], [70, -130], [-70, 130], [70, 130]]) { g.save(); g.translate(x, y); g.rotate(.785); g.fillRect(-13, -13, 26, 26); g.restore(); } });
const RAIN = ['#ff4a4a', '#ff9a2e', '#ffe04a', '#5ae06a', '#4ac8ff', '#5a6aff', '#c86aff'];
// h = высота полёта (меньше .9 = едет по земле и не проходит сквозь стены), v = скорость, soft = как быстро слушается, turn = поворот в секунду, seat и pal = места седоков, two = едут вместе на одном,
// eye = высота глаз и смещение вперёд от центра транспорта, без крена и трюков.
// pose = как сидит герой, trail = след, act = особое действие, snd = голос, cost = цена в лавке
export const RIDES = {
  broom: { name: 'Метла', cost: 120, h: 3.1, v: 10.5, soft: 2.6, turn: 7, seat: [0, 0, 0], eye: [1.32, .22], parts: PARTS.broom, act: 'roll', say: 'Бочка в воздухе', trail: { c: ['#ffd24a', '#ff9a5a', '#c8a8ff'], kind: STAR, z: -1.1, y: .4 } },
  skates: { name: 'Волшебные коньки', cost: 60, h: 0, v: 9.5, soft: 1.9, turn: 8, seat: [0, .09, 0], eye: [1.75, .18], pose: null, glide: 1, feet: 1, parts: PARTS.skates, act: 'pirouette', say: 'Пируэт', trail: { c: ['#e6f6ff', '#8fd8ff'], kind: FLAKE, z: -.2, y: .06, up: 1.6, grav: 4 } },
  ball: { name: 'Пузырь-шар', cost: 90, h: 0, v: 9, soft: 2.4, turn: 8, seat: [0, .12, 0], eye: [1.78, .18], pose: null, act: 'bounce', say: 'Большой прыжок', trail: { c: ['#c8f0ff', '#ffc8f0'], kind: RING, z: -.8, y: .5, up: .8 } },
  toad: { name: 'Жаба-скакун', cost: 140, h: 0, v: 8.5, soft: 5, turn: 6, seat: [0, 1.08, -.12], eye: [2.38, .1], being: ['toad', null, 4], hop: 1.5, act: 'tongue', say: 'Длинный язык' },
  pot: { name: 'Летучая ступа', cost: 180, h: 2.8, v: 9.5, soft: 2, turn: 6, seat: [0, .16, 0], eye: [1.83, .15], pose: null, parts: PARTS.pot, act: 'brew', say: 'Зелёные пузыри', trail: { c: ['#8dff7a', '#c8ffb0'], kind: RING, z: -.3, y: .1, up: -.4 } },
  cloud: { name: 'Облачко', cost: 160, h: 3.4, v: 7.5, soft: 1.8, turn: 5, two: 1, seat: [-.05, .98, .3], eye: [1.68, .49], pal: [.1, .98, -.6], pose: 'floor', parts: PARTS.cloud, act: 'storm', say: 'Молния и радуга', trail: { c: RAIN, kind: GLOW, z: -1.2, y: .3, fan: 1 } },
  carpet: { name: 'Ковёр-самолёт', cost: 220, h: 2.7, v: 11.5, soft: 2.2, turn: 5, two: 1, seat: [0, .5, .55], eye: [1.2, .75], pal: [0, .5, -.6], pose: 'floor', act: 'dust', say: 'Золотая пыль', trail: { c: ['#ffd24a', '#fff2b8', '#ff9a5a'], kind: STAR, z: -1.5, y: .1 } },
  unicorn: { name: 'Единорог', cost: 260, h: 0, v: 11, soft: 3.4, turn: 5, seat: [0, 1.06, -.1], eye: [2.4, .16], being: ['unicorn', null, 1.25], gallop: 1, act: 'rainbow', say: 'Радужный круг', trail: { c: RAIN, kind: GLOW, z: -.9, y: .5, fan: 1 } },
  cape: { name: 'Крылья феи', cost: 300, h: 3.3, v: 12, soft: 3, turn: 7, seat: [0, .3, 0], eye: [1.5, .48], pose: 'fly', act: 'dash', say: 'Рывок', trail: { c: ['#9fe8ff', '#ffb8e0', '#ffffff'], kind: STAR, z: -.6, y: .5 } },
  sled: { name: 'Сани с оленем', cost: 340, h: 2.4, v: 11.5, soft: 1.7, turn: 3.6, two: 1, seat: [-.28, .5, -.42], eye: [1.8, -.22], pal: [.3, .5, -.42], parts: PARTS.sled, act: 'gifts', say: 'Подарки с неба', trail: { c: ['#ffffff', '#ffe07a'], kind: FLAKE, z: -1.4, y: .2 } },
  hippo: { name: 'Гиппогриф', cost: 380, h: 4.4, v: 12, soft: 2.2, turn: 4.4, seat: [0, 1.1, -.16], eye: [2.44, .22], being: ['hippo', null, 1.3], act: 'gust', say: 'Взмах крыльев', trail: { c: ['#e6ddd0', '#ffffff'], kind: LEAF, z: -.9, y: .8, rate: .4 } },
  owl: { name: 'Большой Уголёк', cost: 420, h: 4, v: 11.5, soft: 2.4, turn: 5, seat: [0, .92, -.5], eye: [2.25, -.26], act: 'hoot', say: 'Уханье', trail: { c: ['#ffb45c', '#b8a8ff'], kind: LEAF, z: -.8, y: .5, rate: .5 } },
  car: { name: 'Летающая машина', cost: 600, h: 4.2, v: 13.5, soft: 1.9, turn: 3.6, two: 1, seat: [-.31, .56, .02], eye: [1.92, .26], pal: [.33, .56, -.02], pose: 'drive', pose2: 'sit', parts: PARTS.car, act: 'horn', say: 'Гудок и салют', trail: { c: ['#8af4ee', '#ffffff', '#ffd24a'], kind: STAR, z: -1.8, y: .4, wide: .5 } },
  ship: { name: 'Летучий корабль', cost: 1000, h: 5.4, v: 11, soft: 1.1, turn: 2.2, two: 1, seat: [0, 1.14, 1.35], eye: [2.82, 1.53], pal: [.1, 1.14, -.95], pose: null, parts: PARTS.ship, act: 'cannon', say: 'Пушка с конфетти', trail: { c: ['#8fd8ff', '#ffffff', '#c8f0ff'], kind: GLOW, z: -2.2, y: .5, wide: .8 } },
  ...Object.fromEntries(DRAKES.map(([k, name, c], i) => ['drake' + i, { name, cost: [700, 700, 900, 900, 1400][i], h: 6, v: [13.5, 13.5, 15, 13, 15][i], soft: 1.7, turn: 3, two: 1, seat: [0, 1.32, .16], eye: [2.66, .43], pal: [0, 1.3, -.5], being: ['drake', c, 1.12], drake: k, act: 'breath', say: 'Дыхание дракона', trail: { fire: { c: ['#ff8a2e', '#ffd05a'], kind: GLOW }, ice: { c: ['#c8f0ff', '#ffffff'], kind: FLAKE }, storm: { c: ['#b48aff', '#8fd8ff'], kind: STAR }, forest: { c: ['#8dff7a', '#ffb0e0'], kind: LEAF }, star: { c: ['#ffe07a', '#8fa8ff', '#ffffff'], kind: STAR } }[k] }])),
};
// Поездка длится RIDE секунд, столько же транспорт отдыхает. Отдых можно пропустить за монеты. DEAR = во сколько раз транспорт дороже, чем записано выше
export const RIDE = 25, DEAR = 1.8, resting = id => Math.min(RIDE, Math.max(0, Math.ceil(((P.rest[id] ?? 0) - Date.now()) / 1000))), skip = id => 5 + Math.round(RIDES[id].cost / 100);
for (const D of Object.values(RIDES)) D.cost = Math.round(D.cost * DEAR / 10) * 10;
for (const D of Object.values(RIDES)) if (D.trail) D.trail = { z: -2.4, y: .9, rate: 1, ...D.trail };
// Модель транспорта. Картинка для лавки: portrait(id) = детали для clay
export const portrait = id => { const D = RIDES[id]; if (D.parts) return D.parts; if (D.being) { const k = [...FOLK, ...BEASTS].find(q => q.id === D.being[0]); return k.parts.map(([s, c, ...p]) => [s, p[5]?.[4] && D.being[1] ? [].concat(c).map(x => '#' + new T.Color(x).multiply(new T.Color(D.being[1])).getHexString()) : c, ...p.slice(0, 5)]).map(p => Array.isArray(p[1]) && p[1].length === 1 ? [p[0], p[1][0], ...p.slice(2)] : p); }
  return { carpet: [['slab', ['#7a1c34', '#b83a50'], 0, 0, 0, [1.9, .08, 2.8]], ['slab', '#ffd24a', 0, .03, 0, [1.7, .06, 2.6]], ['slab', '#1c6a7a', 0, .05, 0, [1.5, .06, 2.4]], ['slab', '#c83a4a', 0, .07, 0, [1.3, .06, 2.2]], ['star', GOLD, 0, .13, 0, .5, [Q, 0, 0]], ...LR.flatMap(s => [-1, 1].map(z => ['ball', '#ffd24a', s * .95, 0, z * 1.42, .11]))], cape: LR.flatMap(wing), ball: [['thin', '#ff8ad0', 0, 0, 0, 1], ['thin', '#8af0ff', 0, 0, 0, 1, [0, Q, 0]], ['thin', '#ffe07a', 0, 0, 0, 1, [Q, 0, 0]], ['ball', '#ffffff', -.35, .4, .4, .12]], owl: [['ball', ['#33235e', '#6b53d0'], 0, 0, 0, [.8, .9, .7]], ['ball', '#ffdcae', 0, -.1, .3, [.6, .7, .5]], ...LR.flatMap(s => [['ball', '#fff', s * .3, .5, .5, .26], ['ball', '#170d26', s * .3, .5, .7, .13], ['cone', '#ff8a34', s * .5, 1, 0, [.18, .5, .15], [0, 0, -s * .5]], ['ball', ['#ff8a34', '#7d66e6'], s * 1.1, .1, -.1, [.6, .14, .4], [0, 0, s * .4]]]), ['cone', '#ffcf5a', 0, .3, .72, [.1, .26, .1], [2.35, 0, 0]]] }[id]; };
export class Mount {
  constructor(id, n) {
    const D = this.D = RIDES[id], o = this.o = new T.Group(); this.id = id; this.n = n; this.t = rnd(9); o.rotation.order = 'YXZ'; const mesh = (g, m = clayMat) => { const q = new T.Mesh(g, m); q.castShadow = true; o.add(q); return q; };
    if (D.being) { const [k, c, s] = D.being; this.b = new Being(k, n && k === 'unicorn' ? '#fff' : c ?? undefined); this.b.o.scale.setScalar(s); o.add(this.b.o); } else if (id === 'carpet') { const m = this.rug = mesh(new T.PlaneGeometry(2.1, 3.1, 8, 14).rotateX(-Q), new T.MeshLambertMaterial({ map: ornament(), side: T.DoubleSide })); m.position.y = .1; for (const s of LR) for (const z of LR) this['c' + s + z] = mesh(clay([[pearl, GOLD, 0, 0, 0, .083], ['tube', '#c63b58', 0, -.071, 0, [.048, .06, .048]],
      ...[-1, 0, 1].map(k => ['cup', GOLD, k * .04, -.18, 0, [.038, .19, .038], [0, 0, Math.PI + k * .32]])], LOW)); }
    else if (id === 'cape') { this.w = LR.map(s => { const g = new T.Group(); g.add(new T.Mesh(clay(wing(s), LOW), shinyMat)); o.add(g); return g; }); } else if (id === 'ball') { this.sp = mesh(new T.SphereGeometry(1.12, 30, 20), film); this.sp.castShadow = false; this.sp.position.y = 1.12; this.sp.renderOrder = 7; this.r3 = mesh(clay([['thin', '#ff8ad0', 0, 0, 0, [1.12, 1.12, .3]], ['thin', '#8af0ff', 0, 0, 0, [1.12, 1.12, .3], [0, Q, 0]], ['thin', '#ffe07a', 0, 0, 0, [1.12, 1.12, .3], [Q, 0, 0]],
      ...LR.flatMap(k => [[pearl, GOLD, k * 1.12, 0, 0, .1], ['gem', '#9affff', 0, k * 1.12, 0, .071], ['gem', '#fface2', 0, 0, k * 1.12, .071]])],
      { ...LOW, thin: new T.TorusGeometry(1, .09, 4, 36) }), shinyMat); this.r3.position.y = 1.12; }
    else if (id === 'owl') { this.w3 = new Owl(3, { fly: true }); this.w3.root.scale.setScalar(1.55); o.add(this.w3.root); } else if (D.feet) { this.f = LR.map(() => mesh(clay([
      [pearl, ['#ac233a', '#ff7474'], 0, .023, .014, [.081, .076, .162]], ['slab', '#68283c', 0, -.029, -.006, [.144, .037, .284]],
      [blade, ['#6e8ab2', '#effbff'], 0, -.07, .02, 1, [Q, 0, 0]], ...[.036, .088].map(z => ['slab', '#fff0db', 0, .086, z, [.117, .017, .02]])
    ], LOW), shinyMat)); } else mesh(clay(D.parts, id === 'ship' || id === 'car' || id === 'broom' || id === 'pot' || id === 'sled' ? enamel : SHAPE));
    if (id === 'sled') { this.b = new Being('rein'); this.b.o.position.set(0, .1, 2.35); o.add(this.b.o); } if (id === 'car') { this.lamp = mesh(clay(LR.map(s => ['ball', '#fff', s * .5, .76, 1.72, [.13, .13, .08]]), LOW), beam('#fff0b0', 2)); this.lamp.castShadow = false; }
  }
  // v = скорость, turn = поворот от -1 до 1
  update(dt, v, turn, h) {
    const t = this.t += dt, D = this.D, k = clamp(v / D.v); if (this.b) { const b = this.b, air = D.h > .9; b.amp = damp(b.amp, D.id === 'sled' ? 1 : air ? .75 + .25 * k : k * 1.15, 5, dt); b.f = air && this.id !== 'sled' ? 5 + k * 3.4 : 5 + k * 9; b.look = damp(b.look, turn * .5, 5, dt); b.update(dt); }
    if (this.rug) { const p = this.rug.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getZ(i) * 1.9 + t * (4 + k * 5)) * (.05 + .07 * k) + Math.sin(p.getX(i) * 2 + t * 3) * .03); p.needsUpdate = true; if (Math.floor(t * 20) % 3 === 0) this.rug.geometry.computeVertexNormals(); for (const s of LR) for (const z of LR) this['c' + s + z].position.set(s * 1.05, .1 + Math.sin(z * 1.5 * 1.9 + t * (4 + k * 5)) * (.05 + .07 * k), z * 1.5); }
    if (this.w) this.w.forEach((w, i) => { w.position.set(0, .62, -.14); w.rotation.y = (i ? 1 : -1) * (.35 + Math.sin(t * 26) * .55); }); if (this.w3) { this.w3.update(dt); this.w3.root.position.y = 0; } if (this.r3) { this.r3.rotation.x += v * dt / 1.12; this.sp.scale.setScalar(1 + Math.sin(t * 4) * .015); }
    if (this.f && h) LR.forEach((s, i) => { const b = h.bone[i ? 'footL' : 'footR'], p = b.getWorldPosition(V3()), f = this.f[i]; this.o.worldToLocal(p); f.position.set(p.x, Math.max(.02, p.y - .06), p.z + .03); f.scale.setScalar(h.L.scale); });
  }
}
const BURST = (S, p, c, n = 40, o = {}) => S.burst(p, n, { color: c, speed: 5, kind: STAR, spin: 5, life: 1.3, ...o });
export class Rides {
  constructor(Y) { this.Y = Y; this.all = {}; }
  mount(id, n) { return this.all[id + n] ??= new Mount(id, n); }
  // Сесть. sec = на сколько секунд; без него RIDE
  // own = свой транспорт: после поездки он отдыхает
  start(id, sec = RIDE, own) {
    const Y = this.Y, D = RIDES[id], S = Y.sparks; if (Y.ride) this.drop(); D.id = id; Y.ride = { id, D, t: sec ?? Infinity, all: sec, own, vx: 0, vz: 0, turn: 0, cool: 0, spin: 0, a: Y.hero.root.rotation.y }; Y.air = Y.vy = 0; Y.idle = 0; this.cars = D.two || Y.race ? [this.mount(id, 0)] : [this.mount(id, 0), this.mount(id, 1)]; for (const m of this.cars) Y.scene.add(m.o);
    Y.hero.pose = D.pose === undefined ? 'sit' : D.pose; Y.pal.pose = D.pose2 ?? Y.hero.pose; this.b = { x: Y.pal.root.position.x, z: Y.pal.root.position.z }; const p = V3(Y.pos.x, .8, Y.pos.z); S.ring(p, 30, { color: D.trail?.c[0] ?? '#fff', speed: 6, size: .36 }); BURST(S, p, D.trail?.c ?? ['#fff', '#c8ff9a'], 50); Y.puff(Y.pos, 14); sfx.whoosh(); (D.drake ? sfx.roar : id === 'unicorn' ? sfx.neigh : id === 'toad' ? sfx.croak : id === 'car' ? sfx.horn : id === 'sled' ? sfx.jingle : id === 'owl' ? sfx.hoot : id === 'hippo' ? sfx.flap : () => sfx.spell(0))(); Y.onRide?.(Y.ride);
  }
  // Попросить приземлиться
  off() { const R = this.Y.ride; if (R) R.t = -.001; }
  drop(soft) {
    const Y = this.Y, R = Y.ride; if (!R) return; if (R.own) { P.rest[R.id] = Date.now() + RIDE * 1000; save(); } for (const m of this.cars) Y.scene.remove(m.o); for (const h of [Y.hero, Y.pal]) { h.pose = null; h.root.rotation.x = h.root.rotation.z = 0; } Y.ride = null; if (R.D.h > .9) Y.body.setTranslation({ x: Y.pos.x, y: 1, z: Y.pos.z }, true); Y.trail = []; Y.pal.root.position.set(this.b.x, Y.pal.root.position.y, this.b.z); const p = V3(Y.pos.x, .6 + Y.lift, Y.pos.z); BURST(Y.sparks, p, R.D.trail?.c ?? ['#fff'], 34); if (soft) Y.after(.45, () => { Y.puff(Y.pos, 16); sfx.thud(); }); Y.onRide?.(null);
  }
  // Высота, на которой не задеть дома и горы
  over(x, z) { let h = 0; for (const [a, b, r, H] of this.Y.tall) { const d = Math.hypot(gap(a - x), gapZ(b - z)) - r; if (d < 3 && H < 13) h = Math.max(h, (H * .82 + .6) * clamp((3 - d) / 2)); } return Math.min(9.5, h); }
  // Движение: w = куда ведёт палец. Возвращает скорость
  drive(dt, w, p) {
    const Y = this.Y, R = Y.ride, D = Y.race ? Y.race.tune(R.D) : R.D; R.cool -= dt; R.t -= dt; const to = w.dir ?? R.a, d = Math.atan2(Math.sin(to - R.a), Math.cos(to - R.a)), s = clamp(d * 3.2, -1, 1); R.turn = damp(R.turn, w.v ? s : 0, 6, dt); R.a += clamp(d, -D.turn * dt, D.turn * dt); const v = w.v * (.45 + .55 * Math.max(0, Math.cos(d))) * (R.dash > 0 ? 2.1 : 1); R.dash = Math.max(0, (R.dash ?? 0) - dt);
    const dir = Y.race ? R.a : to; R.vx = damp(R.vx, Math.sin(dir) * v, D.soft, dt); R.vz = damp(R.vz, Math.cos(dir) * v, D.soft, dt); if (D.h > .9) { let x = p.x + R.vx * dt, z = p.z + R.vz * dt; for (const [a, b, r, H] of Y.tall) if (H >= 13) { const dx = gap(x - a), dz = gapZ(z - b), q = Math.hypot(dx, dz); if (q < r + 1.4) { x += dx / q * (r + 1.4 - q); z += dz / q * (r + 1.4 - q); } } p.x = x; p.z = z; }
    if (R.t < 0) this.land(dt); return Math.hypot(R.vx, R.vz);
  }
  // Время вышло: летим к свободному месту и садимся
  land() {
    const Y = this.Y, R = Y.ride, X = Y.pos.x, Z = Y.pos.z; if (R.D.h <= .9) return this.drop(true); const bad = (x, z) => Y.phys.busy(x, z, .7); if (!bad(X, Z)) return this.drop(true);
    if (!R.land) for (let i = 0; !R.land && i < 200; i++) { const r = .6 + i * .06, x = X + Math.sin(i * 2.4) * r, z = Z + Math.cos(i * 2.4) * r; if (Y.free(x, z) && !bad(x, z)) R.land = [x, z]; } if (!R.land && !Y.free(X, Z)) return this.drop(true); if (R.land) { const [x, z] = R.land, L = Math.hypot(x - X, z - Z) || 1; R.vx = (x - X) / L * 6; R.vz = (z - Z) / L * 6; }
  }
  height(t) { const R = this.Y.ride, D = R?.D; if (!D || R.t < 0 || D.h <= .9) return 0; if (this.Y.race) return Math.min(D.h, 1.5) + Math.sin(t * 2) * .12 + (this.Y.race.hopY || 0); return Math.max(D.h + Math.sin(t * 2) * .16, this.over(this.Y.pos.x, this.Y.pos.z)); }
  // Расставить модель и седоков. up = высота
  place(dt, up, v) {
    const Y = this.Y, R = Y.ride, D = R.D, S = Y.sparks, t = Y.t, H = [Y.hero, Y.pal], p = Y.pos; let hop = 0; if (D.hop) { const run = clamp(v / 3); R.ph = (R.ph ?? 0) + dt * (run > .2 ? 1.75 : 0); const k = R.ph % 1; hop = Math.sin(k * Math.PI) * D.hop * run; if (k < (R.k0 ?? 0) && run > .2) { sfx.boing(); Y.shake = .05; S.ring(V3(p.x, .15, p.z), 18, { color: '#e6ecd8', solid: .8, kind: SMOKE, speed: 4, size: .5, a: .5 }); this.shock(p, 2.2, 3); } R.k0 = k; } if (D.gallop) hop = Math.abs(Math.sin(t * 7)) * .16 * clamp(v / 5);
    R.up = Math.max(0, (R.up ?? 0) + (R.vy ?? 0) * dt); if (R.vy !== undefined) { R.vy -= 16 * dt; if (R.up <= 0 && R.vy < 0) { if (R.vy < -4) { sfx.boing(); this.shock(p, 3, 5); S.ring(V3(p.x, .2, p.z), 26, { color: '#c8f0ff', speed: 6, size: .4 }); } R.vy = undefined; R.up = R.jumps = 0; } } hop += R.up; Y.hopY = hop;
    this.cars.forEach((m, i) => { let x = p.x, z = p.z, a = R.a; if (i) { const b = this.b, tx = p.x + Math.sin(R.a + 2.5) * 2.3, tz = p.z + Math.cos(R.a + 2.5) * 2.3; b.x = damp(b.x, tx, 4.5, dt); b.z = damp(b.z, tz, 4.5, dt); x = b.x; z = b.z; } const hill = Math.atan((lift(x + Math.sin(a), z + Math.cos(a)) - lift(x - Math.sin(a), z - Math.cos(a))) / 2); m.o.position.set(x, up + hop, z); m.o.rotation.set(-hill + (D.h > .9 ? clamp(v / D.v) * .1 + (D.hop ? 0 : Math.sin(t * 1.7 + i) * .025) : D.hop ? -Math.cos((R.ph ?? 0) % 1 * Math.PI) * .22 * clamp(v / 3) : 0), a + R.spin, -R.turn * (D.two ? .28 : .42) * clamp(v / 4) + (R.roll ?? 0)); m.o.updateMatrixWorld(true); });
    H.forEach((h, i) => { if (i && Y.race) return; const m = this.cars[i] ?? this.cars[0], q = i && D.two ? D.pal : D.seat, k = V3(...q); m.o.localToWorld(k); h.root.rotation.order = 'YXZ'; h.root.position.copy(k); h.root.rotation.set(m.o.rotation.x, m.o.rotation.y, m.o.rotation.z); }); if (D.two) { this.b.x = p.x - Math.sin(R.a) * 1.4 + Math.cos(R.a) * .8; this.b.z = p.z - Math.cos(R.a) * 1.4 - Math.sin(R.a) * .8; } this.cars.forEach((m, i) => m.update(dt, v, R.turn, H[i]));
    // Две световые нити за крыльями. Шаг по расстоянию, чтобы след не рвался при редких кадрах.
    if (settings.lightTrail && !Y.race && D.h > .9 && v > 3) {
      const wing = .55 + (D.trail?.wide ?? 0) + .22 * Math.abs(R.turn);
      R.wake ??= [];
      for (const [i, side] of LR.entries()) {
        const tip = this.cars[0].o.localToWorld(V3(side * wing, .36 + .09 * Math.sin(t * 5 + side), -.7));
        const last = R.wake[i] ??= tip.clone(), dx = gap(tip.x - last.x), dz = gapZ(tip.z - last.z), dy = tip.y - last.y;
        const d = Math.hypot(dx, dy, dz), count = d > 2 ? 1 : Math.floor(d / .11);
        for (let j = 0; j < count; j++) {
          const f = j / count;
          S.add(tip.x - dx * f, tip.y - dy * f, tip.z - dz * f, { color: i ? '#ffbf69' : '#75eaff', size: .42, life: .36 + .14 * Math.abs(R.turn), a: .36, vy: .18 });
        }
        if (count) last.copy(tip);
      }
    } else R.wake = null;
    const L = D.trail; if (L && v > 1) for (const m of this.cars) for (let i = 0; i < (L.fan ? 6 : 1); i++) if (Math.random() < dt * 60 * L.rate * (L.fan ? .8 : 1)) { const k = V3((L.wide ?? .1) * rnd(-1, 1), L.y + (L.fan ? i * .13 : rnd(-.1, .1)), L.z); m.o.localToWorld(k); S.add(k.x, k.y, k.z, { color: L.fan ? L.c[i % L.c.length] : pick(L.c), kind: L.kind, size: L.fan ? .36 : rnd(.2, .42), life: L.fan ? 1.1 : rnd(.7, 1.3), spin: 4, vy: L.up ? rnd(.3, L.up) : rnd(-.3, .3), grav: L.grav ?? .5, solid: L.kind === LEAF ? .7 : 0 }); }
  }
  // Толчок по кругу: вещи отлетают, жители подпрыгивают
  shock(p, r, v) { this.Y.deeds.shock(p, r, v); }
  // Особое действие транспорта
  act() {
    const Y = this.Y, R = Y.ride, D = R.D, S = Y.sparks, p = V3(Y.pos.x, Y.lift + .8, Y.pos.z), a = R.a; if (R.cool > 0 || R.t < 0) return false; R.cool = 1.6; const ahead = r => V3(p.x + Math.sin(a) * r, 0, p.z + Math.cos(a) * r), whirl = (key, n, d) => Y.tween(d, k => { R[key] = k * Math.PI * 2 * n; }).then(() => { R[key] = 0; }); for (const h of [Y.hero, Y.pal]) h.face('joy', 1.8);
    ({ roll: () => { sfx.whoosh(); whirl('roll', 1, .7); S.ring(p, 34, { color: '#ffd24a', speed: 7, size: .4 }); BURST(S, p, ['#ffd24a', '#c8a8ff', '#fff'], 60, { speed: 7 }); }, pirouette: () => { sfx.chime(6); sfx.whoosh(); whirl('spin', 3, 1.1); for (let i = 0; i < 4; i++) Y.after(i * .22, () => S.ring(V3(Y.pos.x, .1, Y.pos.z), 26, { color: pick(['#8fd8ff', '#ffffff']), kind: FLAKE, speed: 5 + i, size: .4, spin: 3 })); Y.after(.5, () => this.shock(Y.pos, 3, 4)); },
      bounce: () => { sfx.boing(); R.vy = 11; R.up = .01; }, tongue: () => { sfx.croak(); const q = Y.finds.list.filter(f => dist(f, Y.pos) < 9)[0], to = q ? q.o.position.clone() : ahead(4).setY(1); Y.tween(.35, k => { const e = Math.sin(k * Math.PI); for (let i = 0; i < 8; i++) { const j = i / 8 * e; S.add(p.x + (to.x - p.x) * j, 1.4 + (to.y - 1.4) * j, p.z + (to.z - p.z) * j, { color: '#ff7a9a', solid: 1, size: .34, life: .12 }); } }).then(() => { if (q && Y.finds.list.includes(q)) { sfx.plop(1); Y.finds.take(q); } }); },
      brew: () => { sfx.bubble(); for (let i = 0; i < 40; i++) Y.after(i * .02, () => S.add(p.x + rnd(-.6, .6), Y.lift + .3, p.z + rnd(-.6, .6), { color: pick(['#8dff7a', '#c8ffb0', '#5affb4']), kind: RING, size: rnd(.3, .9), life: rnd(1, 2), vy: rnd(-3, 1), vx: rnd(-3, 3), vz: rnd(-3, 3), drag: 1 })); Y.deeds.around(p, 6).slice(0, 5).forEach(q => Y.deeds.zap('bubble', q)); }, storm: () => { sfx.crack(); sfx.thud(); Y.shake = .1; Y.deeds.around(p, 8).slice(0, 4).forEach(q => { Y.magic.zap(p, Y.deeds.at(q)); Y.deeds.zap('light', q); }); for (let i = 0; i < 60; i++) S.add(p.x + rnd(-1.4, 1.4), Y.lift + .2, p.z + rnd(-1.4, 1.4), { color: '#8fc8ff', size: .2, life: .9, vy: -rnd(5, 9) }); },
      dust: () => { sfx.merge(); for (let i = 0; i < 90; i++) Y.after(i * .012, () => S.add(p.x + rnd(-1.4, 1.4), Y.lift, p.z + rnd(-1.6, 1.6), { color: pick(['#ffd24a', '#fff2b8', '#ffb03a']), kind: STAR, size: rnd(.2, .5), life: rnd(1, 2), vy: -rnd(.6, 3), vx: rnd(-2, 2), vz: rnd(-2, 2), spin: 5 })); Y.deeds.around(p, 7).slice(0, 6).forEach(q => Y.deeds.zap('lift', q)); }, rainbow: () => { sfx.neigh(); sfx.merge(); RAIN.forEach((c, i) => Y.after(i * .06, () => S.ring(V3(p.x, .5 + i * .16, p.z), 34, { color: c, speed: 5 + i * .6, size: .5, life: 1.1 }))); this.shock(Y.pos, 6, 5); },
      dash: () => { sfx.whoosh(); R.dash = .8; S.ring(p, 40, { color: '#9fe8ff', speed: 8, size: .4 }); BURST(S, p, ['#9fe8ff', '#ffb8e0', '#fff'], 50); }, gifts: () => { sfx.jingle(); R.cool = 9; for (let i = 0; i < 3; i++) Y.after(i * .3, () => { const x = Y.pos.x + rnd(-2, 2), z = Y.pos.z + rnd(-2, 2); if (Y.free(x, z)) Y.finds.put(pick(['gift', 'candy', 'coin']), x, z, true, Y.lift).life = 30; }); BURST(S, p, ['#fff', '#ffd24a', '#e8364a'], 60); }, gust: () => { sfx.flap(); sfx.neigh(); Y.shake = .08; for (let i = 0; i < 3; i++) Y.after(i * .12, () => S.ring(V3(p.x, .4, p.z), 34, { color: '#e6ecf4', solid: .7, kind: SMOKE, speed: 8 + i * 2, size: 1, a: .4, life: .8 })); this.shock(Y.pos, 7, 8); },
      hoot: () => { sfx.hoot(); for (let i = 0; i < 4; i++) Y.after(i * .16, () => S.ring(p, 30, { color: pick(['#ffb45c', '#b8a8ff']), speed: 5 + i * 1.5, size: .36 })); Y.lamps.forEach((l, i) => { if (dist(l, Y.pos) < 12) Y.blaze(i); }); }, horn: () => { sfx.horn(); S.fireworks(V3(ahead(5).x, Y.lift + 2.4, ahead(5).z), 4, .16, Y); const q = this.cars[0].lamp; Y.tween(1.2, k => { q.scale.setScalar(1 + .7 * Math.abs(Math.sin(k * 12))); }).then(() => q.scale.setScalar(1)); }, cannon: () => { sfx.thud(); sfx.fire(); Y.shake = .16; const f = ahead(3), e = ahead(11); BURST(S, V3(f.x, p.y + .6, f.z), ['#fff', '#d8dce8'], 40, { kind: SMOKE, solid: .8, size: 1, a: .6, speed: 3 }); Y.tween(.7, k => { S.add(f.x + (e.x - f.x) * k, p.y + .6 + Math.sin(k * 3.14) * 2.4 - k * Y.lift, f.z + (e.z - f.z) * k, { color: '#ffd86a', size: 1, life: .4 }); }).then(() => { sfx.pop(); BURST(S, V3(e.x, 2.6, e.z), RAIN, 110, { speed: 8, solid: 1, kind: GLOW, size: .28, grav: 4, life: 2 }); BURST(S, V3(e.x, 2.6, e.z), RAIN, 40, { speed: 6 }); Y.flare({ x: e.x, y: 2, z: e.z, r: 12, c: '#ffd07a', k: 2.6, hold: .1, fade: 1 }); this.shock(e, 5, 7); }); },
      breath: () => { R.cool = 2.4; const kind = D.drake, SP = { fire: 'fire', ice: 'frost', storm: 'light', forest: 'change', star: 'dance' }[kind], done = new Set(); Y.magic.breath(kind, () => { const k = V3(0, 2.4, 2.2); this.cars[0]?.o.localToWorld(k); return { p: k, a: R.a, down: .55 }; }, 1.5, 8, q => { for (const g of Y.deeds.around(q, 4.4)) { const key = g.r ?? g.q ?? g.th ?? g.tree ?? g.l; if (done.has(key) || done.size > 14) continue; done.add(key); Y.deeds.zap(SP, g, null, true); } if (kind === 'star') for (let i = 0; i < 2; i++) Y.magic.meteor(V3(q.x + rnd(-3, 3), .2, q.z + rnd(-3, 3))); }); } })[D.act](); return true;
  }
  shift(x, z) { const R = this.Y.ride; if (!R) return; if (R.land) { R.land[0] += x; R.land[1] += z; } this.b.x += x; this.b.z += z; }
}
