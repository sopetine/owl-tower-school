// Дача: секретная земля в сосновом лесу, попасть можно только самолётом. Сценарий: tools/guide/plan-dacha.md.
// Районы по z: аэродром 100, дача 84..-20, озеро -84, зоопарк -156, снежная гора Игора севернее. Железная дорога вдоль x = RAIL_X.
import { bark, twig, foliage, firSkirt, fronds, bloom, mushroom } from './core/flora.js';
import { profile, outcrop, bead, petal } from './core/forms.js';
import { T, rnd, pick, clamp } from './core/engine.js';
import { Batch, wallMat } from './core/assets.js';
import { clay, LOW } from './core/clay.js';
import { GLOW, LEAF, SMOKE } from './core/fx.js';
import { lift, noise } from './core/round.js';
const PI = Math.PI, Q = PI / 2, LR = [-1, 1], soft = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, wave = (x, z) => Math.sin(x * .29 + z * .19) * .5 + Math.sin(z * .37 - x * .13) * .5;
export const RAIL_X = 462, LAKE_D = [408, -84, 35, 38], POND = [386, -157, 9], PEAK_D = [404, -254, 34], HOME = [374, 14], STRIP = [364, 444, 102], HALT = [30, -160], TARZAN = [377, -72], HEAP = [430, -38], SAND = [412, 40], ARBOR = [436, 26], NET = [414, -34], PARK = [433, 83], CAFE = [377, -179];
export const lakeAt = (x, z) => Math.hypot((x - LAKE_D[0]) / LAKE_D[2], (z - LAKE_D[1]) / LAKE_D[3]); // 1 = кромка воды
export const OPEN = [], ISLE = [387, -97, 6.5], CREEK = [[400, -117], [400, -130], [396.4, -139], [391, -150]], BANYA = [444.5, -44]; // OPEN: [x, z, r] ровные места занятий
const seg = (x, z, a, b, c, d) => { const L = (c - a) ** 2 + (d - b) ** 2, t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / L); return Math.hypot(x - a - t * (c - a), z - b - t * (d - b)); }, FLATS = [[364, 2, 386, 26], [398, -14, 450, 78], [360, 28, 398, 78], [364, 74, 460, 98], [356, 94, 452, 110], [396, -174, 452, -142], [386, -266, 424, -172], [370, -186, 440, -168], [424, -46, 438, -28], [402, -42, 424, -28], [440, -50, 449, -38]];
// Где можно расти скалам: 0 у дорожек, домов и занятий, 1 в глухом лесу
const wild = (x, z) => { let m = soft(5, 11, Math.abs(x - RAIL_X)) * soft(1.25, 1.5, lakeAt(x, z)) * soft(13, 17, Math.hypot(x - POND[0], z - POND[1])); for (const [a, b, c, d] of FLATS) if (m > 0) m *= soft(.5, 5, Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d))); for (const [a, b, c, d, w] of PATHS) if (m > 0) m *= soft(w / 2 + .8, w / 2 + 5, seg(x, z, a, b, c, d)); for (const [a, b, r] of OPEN) if (m > 0) m *= soft(r, r + 4, Math.hypot(x - a, z - b)); return m; };
export const creek = (x, z) => Math.min(...CREEK.slice(1).map(([c, d], i) => seg(x, z, ...CREEK[i], c, d)));
export const snowy = z => soft(-170, -180, z);
// Верхняя терраса дома и нижняя площадка песочницы соединены длинным склоном.
const terrace = (x,z) => soft(406,382,x + (z-32)*.18) * soft(-24,1,z) * soft(91,70,z);
const dune = (x,z) => soft(1,0,Math.hypot((x-HEAP[0])/7.3,(z-HEAP[1])/6.7));
const PATHS = [[406,-26,396,-28,1.6], [375,25,375,35,1.5], [408, 4, 430, 6, 2.6], [430, 6, 453, 8, 2.4], [430, 6, 427, 16, 2.4], [406, -22, 424, -29, 2.5], [374, 24, 384, 30, 2.4], [384, 30, 402, 34, 2.4], [402, 34, 426, 30, 2.6], [426, 30, 452, 30, 2.6], [402, 34, 400, 62, 2.4], [400, 62, 404, 92, 2.6], [426, 30, 428, 56, 2.2], [428, 56, 400, 62, 2.2], [402, 34, 408, 4, 2.6], [408, 4, 406, -26, 2.8], [406, -26, 404, -40, 2.8],
  ...Array.from({ length: 16 }, (_, i) => { const p = k => [LAKE_D[0] + Math.sin(k / 16 * PI * 2) * 43, LAKE_D[1] + Math.cos(k / 16 * PI * 2) * 46]; return [...p(i), ...p(i + 1), 2.4]; }), [408, -130, 406, -146, 2.6], [406, -146, 420, -156, 2.4], [420, -156, 452, -160, 2.4], [406, -146, 404, -174, 2.8], [452, 30, 454, -8, 2.2], [454, -8, 452, -60, 2.2], [403, 82, 424, 83.6, 2.4], [424, 83.6, 452, 83.6, 2.2], [403, 82, 372, 92, 2.2], [404, -173, 380, -172, 2.4]];
export const DACHA = {
  id: 'dacha', name: 'Дача', box: [352, -300, 474, 150],
  // Занятия на горе стоят на ровных площадках
  h(x, z) { let h = this.raw(x, z); if (z < -186) for (const o of OPEN) { if (o[1] > -188 || o[2] < 5) continue; const d = Math.hypot(x - o[0], z - o[1]); if (d < o[2] + 4) h += ((o[3] ??= this.raw(o[0], o[1])) - h) * soft(o[2] + 4, o[2] - .5, d); } return h; },
  raw(x, z) {
    const W = wave(x, z); let h = 1 + W * .22; const rk = wild(x, z); if (rk > 0) { const r = 1 - Math.abs(2 * noise(x + 40, z + 700, 15) - 1), u = soft(.4, .95, r) * (3 + 6 * noise(x, z + 500, 34)) + noise(x, z + 300, 5) * .7, s = Math.floor(u / 1.7); h += rk * (s + soft(.62, .95, u / 1.7 - s)) * 1.7; }
    h += 6.8 * terrace(x,z);
    if(Math.abs(z+31)<11 && Math.abs(x-390)<11) h+=(5.4-h)*soft(10.2,6.6,Math.hypot(x-390,z+31));
    if (Math.abs(z+38)<8 && Math.abs(x-430)<9) h += dune(x,z)*(3.5+.23*W) + .72*dune(x-2.6,z+1);
    const q = lakeAt(x, z); if (q < 1.3) h += (-5.4 - h) * soft(1.16, .5, q); const il = Math.hypot(x - ISLE[0], z - ISLE[1]); if (il < 11) h += (1.3 - h) * soft(10.5, 4, il); if (x > 384 && x < 407 && z < -112 && z > -153) h += (-1.5 - h) * soft(3.4, .9, creek(x, z) + W * .3);
    const r = Math.hypot(x - POND[0], z - POND[1]); if (r < POND[2] + 3) h += (-3.2 - h) * soft(POND[2] + 1.6, 2, r);
    const m = soft(-178, -246, z) * soft(-276, -263, z) * soft(354, 366, x) * soft(458, 446, x); h += m * (PEAK_D[2] - 1 + W * .5 * soft(-240, -190, z));
    h += (1 - h) * soft(8, 4, Math.abs(x - RAIL_X)); return h;
  },
  hue(x, z, c) {
    const h = this.h(x, z), W = wave(x * 2.1, z * 1.9), q = lakeAt(x, z), set = (n, k) => c.lerp(C[n], clamp(k)), s = snowy(z);
    c.copy(C.grass); set('needle', soft(.1, .8, W) * .6); if (z > -14 && z < 78 && x > 398 && x < 450) set('yard', soft(-.3, .7, wave(x * .8, z * .9)) * .8);
    set('sand', soft(1.42, 1.14, q + W * .04) * soft(-94, -60, z)); set('wet', soft(1.1, 1, q)); set('bed', soft(.95, .8, q)); if (Math.hypot(x - POND[0], z - POND[1]) < POND[2] + 1) set('bed', 1);
    if (Math.abs(z - STRIP[2]) < 7 && x > STRIP[0] && x < STRIP[1]) set('mow', .8); if (Math.abs(x - RAIL_X) < 3) set('ballast', 1); if (Math.hypot(x - ISLE[0], z - ISLE[1]) < 10) set(h > .8 ? 'grass' : 'sand', soft(-.6, .3, h)); if (creek(x, z) < 2.4 && z < -112) set('bed', .7); set('moss', soft(.55, .8, noise(x + 90, z + 800, 9)) * .8 * (z > -14 && x > 398 ? .2 : 1)); if (h > .2) { set('snow', s); set('ice', s * soft(.35, .85, noise(x, z + 900, 11)) * .8); if (x > 388 && x < 422 && z < -188) set('ice', (Math.floor(x / 2) % 2 ? .42 : .06)); } if (z > 0 && z < 66 && x < 407) set('meadow', .45 + .24*wave(x*.6,z*.7));
    if (Math.abs(z+38)<15) set('sunSand', soft(14,8,Math.hypot(x-430,z+38)) * (.93+W*.07));
    c.multiplyScalar(.94 + W * .06);
  },
  air: { fog: '#c4dcc8', far: 130, up: '#e4f4ff', low: '#8a9a5a', k: .95, mk: 1.6, moon: '#fff0c4', sky: ['#3a86d8', '#8ac4f0', '#e8f4e8', 0] },
  frost: { fog: '#d8e8fa', far: 150, up: '#e4f0ff', low: '#a8b8d8', k: .9, mk: 1.35, moon: '#fff0dc', sky: ['#2a68c0', '#78b0ea', '#e8f0fc', 0] },
  motes(S, at, n) { if (DACHA.now === DACHA.frost) { if (n(24)) S.add(...at(2, 8), { color: '#ffffff', solid: .9, kind: GLOW, size: rnd(.12, .26), life: 4, vy: -1.2, vx: rnd(-.5, .3) }); return; } if (n(4)) S.add(...at(.4, 4), { color: '#fff0b0', kind: GLOW, size: rnd(.1, .2), life: 3, vx: rnd(-.3, .3), vy: rnd(-.1, .3) }); if (n(1)) S.add(...at(2, 6), { color: pick(['#ffffff', '#f4f0d8']), solid: .8, kind: SMOKE, size: .18, life: 5, vy: -.2, vx: rnd(.2, .7) }); if (n(.6)) S.add(...at(3, 7), { color: pick(['#b8d85a', '#e8c04a']), solid: 1, kind: LEAF, size: .2, life: 4, vy: -.7, spin: 2 }); },
  decks: [[404, -42, 404, -66, 3.4, .001], [394, -66, 415, -66, 4.4, .001], [404.8, -129.4, 395.2, -127.3, 3, .5]],
  roads: PATHS, squares: [],
  places: [['dhome', 'Дача', 384, 22, 26, [375, 27], '#e8a04a'], ['dtown', 'Моя деревня', 390, -31, 8, [390,-25], '#5da857'], ['dlake', 'Большое Борковское Озеро', 408, -74, 34, [404, -40], '#3a8ac0'], ['dcastle', 'Песочный город', 430, -38, 11, [425, -29], '#ffbd55'], ['dmarket', 'Дачный рынок', 431, 0, 10, [431, 8], '#f46a52'], ['digora', 'Гора Игора', 404, -224, 40, [404, -178], '#a8d0f8'], ['dzoo', 'Лесной зоопарк', 424, -156, 17, [418, -154], '#8a6a3a'], ['dnorv', 'Норвежский парк', 433, 84, 20, [414, 84], '#3a9a5a'], ['dair', 'Аэродром «Сосновый»', 404, 104, 11, [404, 94], '#e8505a'], ['drail', 'Платформа', 454, 30, 12, [448, 30], '#8a94a8']].map(([id, name, x, z, r, at, c]) => ({ id, name, x, z, r, at, c })),
  chart({ g, X, U, disc }) { for (const [x, z, a, b] of [[...LAKE_D.slice(0, 2), 34, 37], [...POND.slice(0, 2), 9, 9]]) { g.beginPath(); g.ellipse(X(x), X(z), a * U, b * U, 0, 0, 7); g.fillStyle = '#4a90b8'; g.fill(); g.strokeStyle = '#f0dca8'; g.lineWidth = 3; g.stroke(); } g.strokeStyle = '#5a4a4a'; g.lineWidth = 4; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(X(RAIL_X), X(-275)); g.lineTo(X(RAIL_X), X(125)); g.stroke(); g.setLineDash([]); { const zone = (x, z, a, b, f, s) => { g.beginPath(); g.ellipse(X(x), X(z), a * U, b * U, 0, 0, 7); g.fillStyle = f; g.fill(); g.strokeStyle = s; g.lineWidth = 4; g.setLineDash([10, 7]); g.stroke(); g.setLineDash([]); }; zone(404, -222, 44, 49, 'rgba(120,190,255,.32)', '#3a7ac8'); zone(426, 84, 34, 11, 'rgba(90,220,120,.38)', '#1f7a3e'); } disc(HOME[0], HOME[1], 4, '#6a3a34', '#fff4d8', 3); }
};
const C = Object.fromEntries(Object.entries({ sunSand: '#ffd589', meadow: '#9bce53', grass: '#7eae4c', needle: '#a8804e', yard: '#d8b47c', sand: '#f0d49a', wet: '#a88a5c', bed: '#6a5636', mow: '#a4d060', ballast: '#8a7a70', moss: '#5a8a34', ice: '#b4cdea', snow: '#ffffff' }).map(([k, v]) => [k, new T.Color(v)]));

// ——— Постройки по фотографиям
const SIDE = ['#cfc7ac', '#fffbe6'], ROOF = ['#3a2424', '#7a5048'], DARK = ['#2e2220', '#6a5044'], BARK = ['#8a4a26', '#e08a4c'], GRAY = ['#5a4434', '#a8866a'], WHITE = ['#c8ccd0', '#ffffff'], IRON = ['#2a3038', '#6a7480'], WOODY = ['#8a5a34', '#d8a870'], PINEG = ['#245238', '#6aa85a'], FIRG = ['#1a4434', '#4a8a5a'], RAIN = ['#ff5a6a', '#ffa03a', '#ffe04a', '#4ad08a', '#3ab0ff', '#8a7aff', '#ff7ad0'], GLASS = ['#4a90b8', '#d8f4ff'], WARM = ['#e8a04a', '#ffe8a8'];
const round = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / n * PI * 2)).flat(), line = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / (n - 1))).flat(), wedge = new T.CylinderGeometry(1, 1, 1, 3, 1).rotateX(-Q);
// Двускатная крыша вдоль x: w длина, d глубина, h высота, y низ
const gable = (w, d, h, y, wall, roof) => { const a = Math.atan2(h, d / 2), L = Math.hypot(h, d / 2) + .7; return [[wedge, wall, 0, y + h / 3, 0, [d / 1.732, h / 1.5, w - .1], [0, Q, 0]], ...LR.flatMap(s => [
    ['slab', roof, 0, y + h / 2 - .1, s * (d / 4 + .12), [w + .9, .2, L], [s * a, 0, 0]],
    ['slab', DARK, 0, y + h / 2 - .24, s * (d / 4 + .12), [w + .88, .16, L], [s * a, 0, 0]],
    ...LR.map(e => ['slab', WHITE, e * (w / 2 + .39), y + h / 2 - .17, s * (d / 4 + .12), [.12, .32, L], [s * a, 0, 0]])
  ])]; };
const windowS = (x, y, z, ry = 0, w = 1.1) => {
  const part = (c, h, f, size) => ['slab', c, x + Math.sin(ry) * f, y + h, z + Math.cos(ry) * f, size, [0, ry, 0]];
  return [part(['#4a2c1c', '#8a5a3a'], 0, 0, [w + .24, 1.5, .1]), part(WARM, 0, .06, [w, 1.26, .08]),
    part(WHITE, 0, .115, [.07, 1.3, .06]), part(WHITE, .23, .12, [w, .075, .06]), part(WHITE, -.73, .09, [w + .4, .13, .36])];
};
const pot = (x, y, z) => [['cup', ['#8a4a2a', '#d08050'], x, y, z, [.24, .3, .24]], ...round(5, (i, a) => [[bloom, i % 2 ? '#ff4a8a' : '#ff8ac0', x + Math.sin(a) * .22, y + .26, z + Math.cos(a) * .22, .18, [1, a, 0]]])];
// Деревянная веранда. Большое слуховое окно под своим поперечным коньком.
const enamel = ['#195750','#50aaa1'], linen = ['#dec99e','#fffae4'], tile = ['#7f382b','#b64d37'];
const porch = [
  ...[-3,-.4,2.6].flatMap(x=>[
    ...LR.flatMap(k=>[['slab',enamel,x+k*1.01,2.48,3.68,[.48,1.63,.08]],['slab',linen,x+k*.73,2.5,3.72,[.09,1.6,.1]],
      ...line(5,j=>[['slab',linen,x+k*1.01,1.95+j*.26,3.74,[.39,.038,.065]]])]),
    ['slab',linen,x,2.5,3.72,[.06,1.4,.07]],['slab',linen,x,2.59,3.73,[1.5,.075,.06]],
    ['slab',linen,x,3.28,3.68,[1.86,.15,.26]],['slab',enamel,x,1.68,3.7,[1.76,.14,.38]]]),
  ...line(23,(i,k)=>[['slab',i%2 ? '#986034' : '#ac7447',.6+(k-.5)*10.6,.709,5,[.46,.04,2.96]]]),
  ...[-3.5,3.1,5.3].flatMap(x=>line(7,(j,k)=>[['slab',linen,x+(k-.5)*1.92,1.09,6.35,[.092,.78,.09]],['gem',enamel,x+(k-.5)*1.92,1.2,6.36,[.106,.23,.09]]])),
  ...[-4.6,-2.4,-.2,2,4.2,6.4].flatMap(x=>[['slab',linen,x,2.15,6.34,[.19,3.16,.19]],...LR.map(k=>['slab',linen,x+k*.31,3.33,6.35,[.11,.99,.12],[0,0,-k*.78]])]),
  ['slab',enamel,.8,3.62,6.52,[11.84,.31,.18]],['slab',linen,.8,3.84,6.55,[11.92,.1,.22]],
  ...line(38,(i,k)=>[['gem',linen,.8+(k-.5)*11.55,3.58,6.64,[.12,.13,.058]]]),
  ['slab',enamel,1,5.04,2.46,[3.15,1.94,2.15]],
  ...LR.flatMap(k=>[['slab',tile,1+k*.82,6.61,2.32,[2.59,.19,3.25],[0,0,-k*.74]],
    ['slab',linen,1+k*.82,6.61,3.99,[2.58,.18,.14],[0,0,-k*.74]],
    ['slab',enamel,1+k*.46,5.97,3.44,[1.28,1.39,.23],[0,0,-k*.74]]]),
  ['ball',WARM,1,5.43,3.62,[.98,1.06,.09]],['thin',linen,1,5.43,3.73,[1,1.08,.68]],
  ['slab',linen,1,5.43,3.75,[.096,2.14,.09]],['slab',linen,1,5.43,3.75,[2,.11,.1]],
  ...LR.map(k=>['slab',linen,1+k*.57,5.43,3.74,[.065,1.76,.09]]),
  ...line(17,(i,k)=>[['slab',DARK,(k-.5)*9.6,6.77,1.8,[.05,.058,6.36],[.946,0,0]]]),
  ...line(14,(i,k)=>[['tube',DARK,1+(k-.5)*9.8,3.32-.46*Math.sin(k*PI),6.63,[.022,.78,.022],[0,0,Q+.14*Math.cos(k*PI)]],
    ['ball',i%3===0?'#ff9a79':'#fff2a4',1+(k-.5)*9.8,3.17-.46*Math.sin(k*PI),6.66,.097]])
];
const house = [...porch, ['slab', GRAY, .6, .1, .8, [11, 1, 10]], ['slab', ['#557a70','#a9c3a5'], 0, 2.4, 0, [9, 3.8, 7]], ...line(8, i => [['slab', '#739484', 0, .9 + i * .46, 0, [9.05, .04, 7.05]]]), ...gable(9, 7.2, 5, 4.2, SIDE, tile),
  ...[-3, -.4, 2.6].flatMap(x => windowS(x, 2.5, 3.52, 0, 1.4)), ...[-1.2, 1.2].flatMap(z => windowS(4.52, 5.6, z, Q, .9)), ...windowS(4.52, 2.5, -1.4, Q), ['slab', DARK, 4.54, 1.9, 1.6, [.1, 2.4, 1.2]],
  ['slab', DARK, .6, .62, 5, [11, .14, 3]], ['slab', DARK, 5.6, .62, .6, [2.2, .14, 9]], ['slab', ROOF, .5, 4, 4.9, [11.6, .16, 3.4], [.2, 0, 0]], ['slab', ROOF, 5.6, 4, .3, [2.6, .16, 8], [0, 0, -.2]], ...[-4.6, -2.4, -.2, 2, 4.2, 6.4].map(x => ['slab', DARK, x, 2.2, 6.3, [.18, 3.4, .18]]), ...[-3, -.4, 2.2].map(z => ['slab', DARK, 6.5, 2.2, z, [.18, 3.4, .18]]),
  ...[0, 1, 2].map(i => ['slab', DARK, 1, .5 - i * .22, 6.8 + i * .42, [2.8, .14, .5]]), ...[[-3.5, -.2 + .1], [2.9]].flatMap(([a]) => [['slab', DARK, a, 1.5, 6.3, [2.6, .1, .1]], ['slab', DARK, a, 1.1, 6.3, [2.6, .08, .08]]]), ...[-3.5, 3.1, 5.3].flatMap(x => pot(x, 3, 6.3)), ['tube', ['#8a4a3a', '#c87a5a'], -2.4, 8.4, -1, [.4, 2, .4]]];
const arbor = [['slab', DARK, 0, .16, 0, [7, .3, 5.4]], ...LR.flatMap(s => LR.map(e => ['slab', DARK, s * 3.2, 1.7, e * 2.4, [.26, 3, .26]])), ['slab', DARK, 0, 1.7, 2.4, [.22, 3, .22]], ...gable(7.4, 6, 1.6, 3.2, DARK, ROOF).slice(1), ['slab', DARK, 0, 3.2, 2.5, [7, .22, .22]], ['slab', ['#8aa0a0', '#d8e8e8'], 0, 1.6, -2.5, [6.4, 2.6, .08]], ['slab', DARK, 1.4, 1.15, -.6, [3.2, .12, .7]], ['slab', GRAY, 1.4, .7, -.6, [2.8, .8, .3]], ...pot(-2.6, 2.4, 2.4), ...pot(2.6, 2.4, 2.4), ['tube', IRON, 2.6, 4.7, -1, [.16, 1.4, .16]], ['slab', IRON, 2.7, .8, -1.8, [.8, 1, .7]]];
const pine = h => [
  [bark, ['#543127', '#c17544'], 0, h * .417, 0, [.301, h * .857, .301]],
  ...round(5, (i, a) => {
    const r = h * .098, y = h * (.75 + i % 3 * .062);
    return [[twig, BARK, Math.sin(a) * r * .5, y - r * .56, Math.cos(a) * r * .5, [.086, r * 1.48, .086], [.747, a, 0, 'YXZ']],
      [foliage, i % 2 ? PINEG : ['#1d533e', '#7db756'], Math.sin(a) * r, y, Math.cos(a) * r, [h * .118, h * .064, h * .113], [0, a, .127]]];
  }), [foliage, PINEG, 0, h * .93, 0, [h * .122, h * .1, h * .121]]];
const fir = (h, snow) => [[twig, ['#4a3424', '#7a5a40'], 0, h * .08, 0, [.2, h * .2, .2]], ...line(5, (i, k) => {
  const r = h * (.24 - i * .042), y = h * (.24 + k * .68);
  return [[firSkirt, FIRG, 0, y, 0, [r, h * .27, r], [0, i, 0]],
    ...(snow ? [[firSkirt, ['#aecbeb', '#fffefa'], 0, y + h * .05, 0, [r * .815, h * .2, r * .815], [0, i, 0]]] : [])];
})];
const birch = [[bark, WHITE, 0, 3.42, 0, [.167, 6.9, .167]],
  ...line(11, (i, k) => { const a = i * 2.4, r = .166 - .065 * k;
    return [['slab', '#443a36', Math.sin(a) * r, .51 + k * 4.81, Math.cos(a) * r, [.148 + .047 * (i % 2), .063, .052], [0, a, .14]]]; }),
  ...round(5, (i, a) => [[twig, WHITE, Math.sin(a) * .45, 5.44 + i % 2 * .55, Math.cos(a) * .45, [.069, 1.71, .069], [.589, a, 0, 'YXZ']],
    [foliage, i % 2 ? ['#4c8034', '#bdda66'] : ['#427639', '#9acf54'], Math.sin(a) * .91, 6 + i % 2 * .9, Math.cos(a) * .91, [1.045, .9, .972], [0, a, 0]],
    [petal, ['#b2d45c', '#408444'], Math.sin(a) * 1.416, 5.47 + i % 2 * .8, Math.cos(a) * 1.416, [.412, 1.093, .55], [Math.PI, a, .1, 'YXZ']]])];
const lounge = [...line(6, (i, k) => [['slab', DARK, (k - .5) * .9, .78, -.5, [.13, .07, 1.7], [.75, 0, 0]], ['slab', DARK, (k - .5) * .9, .34, .55, [.13, .07, 1], [-.12, 0, 0]]]), ...LR.map(s => ['slab', DARK, s * .4, .24, .1, [.08, .08, 1.3], [.5, 0, 0]])], chair = [['slab', ['#1a7a5a', '#4ac08a'], 0, .5, 0, [.6, .08, .56]], ['slab', ['#1a7a5a', '#4ac08a'], 0, .92, -.28, [.6, .7, .07], [-.15, 0, 0]], ...LR.flatMap(s => [['slab', ['#1a7a5a', '#4ac08a'], s * .32, .74, 0, [.07, .06, .6]], ...LR.map(e => ['slab', ['#1a7a5a', '#4ac08a'], s * .27, .24, e * .24, [.07, .5, .07]])])];
const sandbox = [['slab', ['#d8a868', '#f8dca0'], 0, .1, 0, [8.6, .16, 6.6]], ...LR.flatMap(s => [['slab', GRAY, 0, .26, s * 3.6, [10, .3, .9]], ['slab', GRAY, s * 4.6, .26, 0, [.9, .3, 7.2]]])], duck = [['low', ['#e8b020', '#ffe84a'], 0, .3, 0, [1.1, .4, .9]], ['disc', ['#d89a10', '#ffd83a'], 0, .5, 0, [.8, .12, .62]], ['ball', ['#e8b020', '#ffe84a'], 1, .8, 0, .42], ['cone', '#ff4a3a', 1.44, .78, 0, [.14, .3, .14], [0, 0, -Q]], ...LR.map(s => ['ball', '#2a2030', 1.3, .95, s * .2, .06])];
const raspberry = [...round(5, (i, a) => [['low', ['#3a7a34', '#9ad06a'], Math.sin(a) * .5, .7 + i % 2 * .5, Math.cos(a) * .5, [.55, .6, .5]]]), ...round(9, (i, a) => [['ball', ['#c81a4a', '#ff6a8a'], Math.sin(a) * .92, .5 + i % 3 * .4, Math.cos(a) * .92, .1]])], flowers = round(9, (i, a) => { const x = Math.sin(a * 2.3) * .7, z = Math.cos(a * 1.7) * .6, y = .5 + i % 3 * .2; return [['tube', '#5a9a3a', x, y / 2, z, [.02, y, .02]], ['ball', [['#ff8a1a', '#ffd04a'], ['#ff3a8a', '#ffa0d0'], ['#d83a3a', '#ff8a6a']][i % 3], x, y, z, [.15, .1, .15]]]; });
const glassH = [...LR.map(s => ['slab', GLASS, s * 1.4, 1, 0, [.08, 2, 5]]), ['slab', GLASS, 0, 1, -2.5, [2.8, 2, .08]], ...LR.map(s => ['slab', GLASS, s * .72, 2.4, 0, [1.8, .08, 5.1], [0, 0, -s * .62]]), ...[-2.5, 0, 2.5].flatMap(z => LR.map(s => ['slab', WHITE, s * 1.42, 1, z, [.1, 2.1, .1]])), ...LR.map(s => ['slab', ['#4a3424', '#7a5a40'], s * .8, .14, 0, [.9, .3, 4.6]])];
const fence = [...line(5, (i, k) => [['slab', WHITE, (k - .5) * 3.3, .95, 0, [.76, 1.9, .08]]]), ['slab', IRON, 0, .1, 0, [4, .2, .1]]], logs = [['slab', GRAY, 0, 2, 0, [3, .12, 1.6], [.12, 0, 0]], ...LR.map(s => ['slab', GRAY, s * 1.4, 1, 0, [.12, 2, 1.2]]), ...line(4, j => line(6, (i, k) => [['tube', ['#a87a4a', '#f0cc90'], (k - .5) * 2.4, .24 + j * .4, 0, [.19, 1.1, .19], [Q, 0, 0]]]))], well = [['tube', GRAY, 0, .5, 0, [.8, 1, .8]], ...LR.map(s => ['slab', GRAY, s * .9, 1.4, 0, [.14, 2.4, .14]]), ...gable(2.4, 1.8, .8, 2.4, GRAY, ROOF), ['tube', DARK, 0, 1.9, 0, [.12, 1.7, .12], [0, 0, Q]]];
const mast = [['tube', WHITE, 0, 6, 0, [.14, 12, .14]], ['disc', ['#c83a2a', '#ff7a4a'], 0, .5, 0, [.5, 1, .5]], ...[-.9, -.3, .3, .9].map(x => ['slab', '#fff8d8', x, 12.1, .1, [.5, .5, .2]]), ['slab', IRON, 0, 12.1, -.1, [2.6, .16, .16]]], net = [...LR.map(s => ['tube', '#ff4a2a', s * 2, .7, 0, [.05, 1.4, .05]]), ...[.3, .6, .9, 1.2].map(y => ['slab', ['#ff5a3a', '#ff9a6a'], 0, y, 0, [4, .05, .03]]), ...line(9, (i, k) => [['slab', '#ff7a5a', (k - .5) * 3.8, .75, 0, [.03, .95, .03]]])];
const lodge = c => [['slab', WHITE, 0, .1, 0, [7, .4, 6]], ...line(6, i => [...LR.map(s => ['slab', ['#7a4a28', '#c88a54'], s * 2.63, .5 + i * .46, 0, [.36, .42, 4.9 + i % 2 * .18]]), ['slab', ['#8a5630', '#d89a60'], 0, .5 + i * .46, 0, [5.6, .44, 4.4]]]), ...gable(6.4, 5.2, 2.6, 3, ['#8a5630', '#d89a60'], WHITE), ...[-1.7, 1.7].flatMap(x => windowS(x, 1.9, 2.26)), ['slab', DARK, 0, 1.45, 2.23, [1.38, 2.4, .14]], ['slab', c, 0, 1.4, 2.3, [1.1, 2.2, .1]],
  ['slab', WARM, 0, 2, 2.36, [.66, .56, .04]], [bead, '#ffc65a', .38, 1.35, 2.39, .08]];
const planks = (L, w) => [...Array.from({ length: Math.round(L / .5) }, (_, i) => ['slab', i % 2 ? ['#9a7450', '#e0b888'] : ['#8a6644', '#d0a878'], (i + .5) * .5 - L / 2, -.06, 0, [.46, .12, w]]), ...Array.from({ length: Math.ceil(L / 4) + 1 }, (_, i) => LR.map(s => ['tube', GRAY, Math.min(i * 4, L) - L / 2, -1.6, s * (w / 2 - .1), [.13, 3.6, .13]])).flat()];
export function plantDacha(Y, FUN) {
  const { F, scene: s, blobs } = Y, M = new Batch(wallMat, 20), made = new Map(), g = (id, p) => { if (!made.has(id)) made.set(id, clay(p, LOW)); return made.get(id); }; let sd = 991; const R = (a = 0, b = 1) => a + (b - a) * ((sd = sd * 16807 % 2147483647) / 2147483647);
  const put = (geo, x, z, ry = 0, k = 1, dy = 0) => M.add(geo, x, lift(x, z) + dy, z, ry, k), post = (x, z, r) => { F.post(x, z, r); blobs.push([x, z, r * 1.8 + .4, .45]); }, box = (x, z, a, b, ry = 0) => { F.box(x, z, a, b, ry, 2); blobs.push([x, z, Math.max(a, b) * 1.4, .5]); };
  Y.dachaLights = [];
  const lamp = (x,y,z,size=1.85,c='#ffd473') => Y.dachaLights.push(Y.glows.push({x,y,z,c,s:size,k:1.32,w:.9,on:.2})-1);
  for(let i=0;i<14;i++) lamp(375+(i/13-.5)*9.8,3.07-.46*Math.sin(i/13*PI),20.66,1.22);
  lamp(375,5.34,17.9,4.1); for (const x of [371,373.6,376.6]) lamp(x,2.44,17.8,2.7);
  for(const [x,z] of [[382,27],[396,37],[436,26],[366,66],[431,3],[375,32],[390,-33],[404,-43]]) lamp(x,2.1,z,2.6);
  // Дом на пригорке, веранда проходная сбоку
  { const [x, z] = HOME; put(g('house', house), x, z, 0, 1, -.1); box(x + .6, z + 1, 5.7, 5.4); }
  [[360, 34, 0], [360, 44, 1], [361, 53, 2], [368, 36, 3], [369, 48, 4]].forEach(([x, z, i]) => { for (let k = 0; k < 3; k++) { put(g('rasp', raspberry), x + k * 1.7, z, i + k, 1.1); post(x + k * 1.7, z, .6); } });
  put(g('glass', glassH), 382, 52, 0, 1.2); for (const e of LR) F.box(382 + e * 1.7, 52, .3, 3, 0, 1); F.box(382, 49, 1.8, .3, 0, 1);
  put(g('arbor', arbor), 366, 66, 0, .9); for (const [a, b] of [[-2.9, 2.2], [2.9, 2.2], [-2.9, -2.2], [2.9, -2.2]]) post(366 + a, 66 + b, .25);
  // Двор: песочница, беседка, шезлонги, стулья, поленница, забор, колодец
  put(g('sand', sandbox), ...SAND); put(g('duck', duck), SAND[0] + 7.4, SAND[1] + 1.4, -.5); post(SAND[0] + 7.4, SAND[1] + 1.4, .9); put(g('arbor', arbor), ...ARBOR); for (const [a, b] of [[-3.2, 2.4], [0, 2.4], [3.2, 2.4], [-3.2, -2.4], [3.2, -2.4]]) post(ARBOR[0] + a, ARBOR[1] + b, .25); F.box(ARBOR[0], ARBOR[1] - 2.5, 3.2, .2, 0, 1); F.box(ARBOR[0] + 1.4, ARBOR[1] - .6, 1.6, .4, 0, 1);
  for (const [x, z, a] of [[404, 46, .5], [406.4, 48, .2], [421, 34, -.8], [423, 36, -.6], [396, -38, 2.8], [398, -36, 3]]) { put(g('lounge', lounge), x, z, a); post(x, z, .5); } for (const [x, z, a] of [[430, 33, 2], [431.4, 34.4, 2.8], [441, 32, -2], [380, 24, .4]]) { put(g('chair', chair), x, z, a); post(x, z, .35); }
  put(g('logs', logs), 443, 25); box(443, 25, 1.5, .7); put(g('well', well), 392, 58); post(392, 58, 1); for (let i = 0; i < 9; i++) { put(g('fence', fence), 430 + i * 3.9 - 12, 72, 0); F.box(418 + i * 3.9, 72, 2, .2, 0, 1); }
  for (const [x, z] of [[388, 40], [390, 24], [386, 12], [396, 26], [378, 28], [420, 60], [414, 52], [444, 40], [364, 26]]) put(g('flow', flowers), x, z, x, 1.2); { put(g('ball', [['tube', GRAY, 0, .8, 0, [.12, 1.6, .12]], ['low', ['#3a7a34', '#8ac85a'], 0, 2.4, 0, [1.4, 1.2, 1.4]]]), 384, 24); post(384, 24, .4); }
  // Озеро: мостки буквой Т, лесенка, полотенца, сетка, куча песка, камыш
  for (const [a, b, c, d, w] of DACHA.decks) { const L = Math.hypot(c - a, d - b); M.add(g('pl' + L, planks(L, w)), (a + c) / 2, a === c ? .02 : 0, (b + d) / 2, a === c ? Q : -Math.atan2(d - b, c - a)); }
  for (let i = 0; i < 10; i++) { const x = 384 + i * 5.2, z = -40 + Math.abs(i - 4.5) * -.9; if (Math.abs(x - 404) < 3 || Math.abs(x - 430) < 6 || Math.abs(x - NET[0]) < 7) continue; put(g('tow' + i % 4, [['slab', [RAIN[i % 7], '#ffffff'], 0, .06, 0, [1.1, .06, 2]], ['slab', '#ffffff', 0, .1, .7, [1.1, .02, .2]]]), x, z, R(-.4, .4)); }
  put(g('vnet', [...LR.map(e => ['tube', ['#2a9a3a', '#7aea6a'], e * 4, 1.5, 0, [.08, 3, .08]]), ['slab', '#ffffff', 0, 2.7, 0, [8, .14, .05]], ['slab', '#ffffff', 0, 1.7, 0, [8, .08, .05]], ...line(17, (i, k) => [['slab', '#e8f0f4', (k - .5) * 8, 2.2, 0, [.03, 1, .03]]])]), ...NET); for (const e of LR) post(NET[0] + e * 4, NET[1], .15);
  // Цветочная дорожка от крыльца вниз. Каждый куст сидит на своей высоте.
  const petals = clay(flowers,{...LOW,ball:LOW.ico,tube:new T.CylinderGeometry(1,1,1,4)});
  for (let i = 0; i < 30; i++) {
    const u = i / 29, x = 376 + 29*u, z = 26 + Math.sin(u*1.9)*7 + (i%2 ? 2.5 : -2.6);
    put(petals, x, z, i, .55+.42*Math.sin(i*1.8)**2);
  }
  for (const [x,z] of [[381,31],[389,34],[398,36],[406,31],[421,-27],[425,-26],[434,-29]]) {
    lamp(x,1.54,z); put(g('lantern', [['tube', DARK, 0, .68, 0, [.07,1.42,.07]], ['cup', WARM, 0, 1.52, 0, [.23,.42,.23]], ['cone', ROOF, 0, 1.84, 0, [.34,.26,.34]]]), x,z);
  }
  for (let i = 0; i < 90; i++) { const a = R(2.1, 5.2), k = R(.93, 1.04), x = LAKE_D[0] + Math.sin(a) * LAKE_D[2] * k, z = LAKE_D[1] + Math.cos(a) * LAKE_D[3] * k; if (Math.hypot(x - TARZAN[0], z - TARZAN[1]) < 9 || z > -56) continue; put(g('reed' + i % 3, round(6, (j, b) => [['tube', ['#5a8a3a', '#b0d86a'], Math.sin(b + i) * .4, .9, Math.cos(b) * .4, [.035, 1.8 + j % 3 * .4, .035], [j % 2 * .14, 0, .1]], ...(j % 3 ? [] : [['pill', ['#5a3420', '#9a6440'], Math.sin(b + i) * .4, 1.9, Math.cos(b) * .4, [.08, .26, .08]]])])), x, z, i); }
  // Железная дорога: рельсы, столбы с проводами, две платформы
  for (let i = 0; i < 50; i++) M.add(g('rails', [...LR.map(e => ['slab', ['#555365', '#ccd6dd'], e * .75, .26, 0, [.091, .16, 8.05]]), ...LR.map(e => ['slab', '#5e5151', e * .75, .2, 0, [.204, .043, 8.05]]), ...line(9, (j, k) => [['slab', j % 2 ? GRAY : ['#543724', '#907254'], 0, .12, (k - .5) * 7.2, [2.4, .14, .4]]])]), RAIL_X, 1, -271 + i * 8);
  for (let i = 0; i < 20; i++) M.add(g('pole', [['tube', ['#8a8a8a', '#d0d0cc'], 2.6, 3.4, 0, [.13, 7, .13]], ['slab', IRON, 1.2, 6.2, 0, [3, .08, .08]], ['tube', IRON, 0, 5.7, 10, [.025, 20, .025], [Q, 0, 0]]]), RAIL_X, 1, -265 + i * 20);
  for (const z of HALT) { put(g('halt', [['slab', ['#7a7068', '#c8bcb0'], 0, .3, 0, [5, .7, 26]], ['slab', '#ffe04a', 1.9, .67, 0, [.16, .03, 26]], ...line(14, (i, k) => [['slab', WHITE, -2.4, 1.2, (k - .5) * 25, [.12, 1.1, .12]]]), ['slab', WHITE, -2.4, 1.7, 0, [.1, .1, 25]], ['slab', '#e8505a', -2.4, .8, 0, [.08, .08, 25]], ['slab', ['#2a5a8a', '#6aa8e0'], -1.7, 2.9, -8, [.1, .8, 3]], ...LR.map(e => ['tube', WHITE, -1.7, 1.8, -8 + e * 1.3, [.05, 2.2, .05]])]), RAIL_X - 4.4, z); F.box(RAIL_X - 1.5, z, .2, 13, 0, 2); F.box(RAIL_X - 6.8, z + 8, .2, 5, 0, 1); F.box(RAIL_X - 6.8, z - 8, .2, 5, 0, 1); }
  // Игора: мачты, красные сетки, домики, ели в снегу
  for (const [x, z] of [[380, -186], [428, -186], [378, -212], [430, -212], [380, -240], [428, -240]]) { put(g('mast', mast), x, z); post(x, z, .4); } for (let i = 0; i < 15; i++) for (const x of [386, 424]) { const z = -186 - i * 4.1; if (i % 5 === 2) continue; put(g('net', net), x, z, Q); }
  [[392, -178, .3, 0], [420, -177, -.3, 4], [430, -174, -.5, 2], [394, -258, .2, 3]].forEach(([x, z, a, c]) => { put(g('lodge' + c, lodge([RAIN[c], '#ffffff'])), x, z, a); box(x, z, 2.9, 2.3, a); });
  // Кофейня: домик с витриной, навесом и огромной чашкой на крыше. Норвежский парк: красные домики и ворота с флажками
  put(g('cafe', [...lodge(['#8a5a34', '#ffffff']), ['slab', GLASS, 0, 1.8, 2.34, [3.6, 1.5, .1]], ...line(8, (i, k) => [['slab', i % 2 ? '#ffffff' : '#c83a3a', (k - .5) * 4.9, 3, 3, [.7, .1, 1.6], [.35, 0, 0]]]), ['cup', ['#c83a3a', '#ff9a8a'], 0, 6.6, 0, [1, 1.5, 1]], ['disc', '#5a2f18', 0, 7.3, 0, [.88, .1, .88]], ['ring', '#e8604a', 1.1, 6.6, 0, [.5, .5, 1.2]], ...round(3, (i, a) => [['ball', '#ffffff', Math.sin(a) * .4, 7.45, Math.cos(a) * .4, .26]])]), ...CAFE); box(...CAFE, 2.9, 2.3);
  for (const [x, z] of [[414, 77.4], [388, 79]]) { put(g('hytte', [['slab', ['#a82a20', '#e8604a'], 0, 1.5, 0, [4.4, 3, 3.4]], ...LR.map(s => ['slab', WHITE, s * 2.2, 1.5, 1.7, [.2, 3, .1]]), ...gable(4.8, 4, 2, 3, ['#a82a20', '#e8604a'], ['#3a6a34', '#8ab85a']), ...windowS(-1, 1.7, 1.72), ['slab', WHITE, 1, 1.2, 1.72, [1.1, 2.2, .1]]]), x, z); box(x, z, 2.2, 1.7); }
  put(g('vorota', [...LR.map(s => ['tube', BARK, 0, 2.2, s * 2.4, [.22, 4.4, .22]]), ['tube', BARK, 0, 4.3, 0, [.18, 6, .18], [Q, 0, 0]], ...line(7, (i, k) => [['pyr', RAIN[i], 0, 3.8, (k - .5) * 4, [.06, .5, .24], [PI, 0, 0]]]), ['tube', WHITE, 0, 6, 2.4, [.05, 3.6, .05]], ['slab', '#c8202a', .75, 7.2, 2.4, [1.5, 1, .05]], ['slab', '#ffffff', .5, 7.2, 2.4, [.3, 1.02, .07]], ['slab', '#ffffff', .75, 7.2, 2.4, [1.52, .3, .07]], ['slab', '#1a2a6a', .5, 7.2, 2.4, [.15, 1.03, .09]], ['slab', '#1a2a6a', .75, 7.2, 2.4, [1.53, .15, .09]]]), 410, 83); for (const e of LR) post(410, 83 + e * 2.4, .3);
  // Аэродром: будка с вышкой, огни полосы
  put(g('tower', [['slab', SIDE, 0, 1.6, 0, [4, 3.2, 3.4]], ...windowS(-.9, 1.8, 1.72), ['slab', ['#c83a3a', '#ff7a6a'], 1, 1.3, 1.72, [1, 2.2, .1]], ['slab', ['#c83a3a', '#ff7a6a'], 0, 3.3, 0, [4.4, .2, 3.8]], ['slab', GLASS, 0, 4.3, 0, [2.4, 1.8, 2.2]], ['pyr', ['#c83a3a', '#ff7a6a'], 0, 5.8, 0, [2, 1.2, 1.9]]]), 396, 89.6); box(396, 89.6, 2, 1.7); for (let x = STRIP[0]; x <= STRIP[1]; x += 8) for (const e of LR) put(g('lamp', [['tube', IRON, 0, .2, 0, [.05, .4, .05]], ['ball', WARM, 0, .46, 0, .14]]), x, STRIP[2] + e * 6.6);
  // Лес: сосны с рыжими стволами, ели, берёзы. Ближе к горе всё в снегу
  const line0 = (x, z, [a, b, c, d]) => { const L = (c - a) ** 2 + (d - b) ** 2, t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / L); return Math.hypot(x - a - t * (c - a), z - b - t * (d - b)); }, spots = [[...HOME, 11], [375, 26, 8], [374, 38, 6], [390,-31,7], [382, 52, 6], [366, 66, 7], [...SAND, 9], [...ARBOR, 8], [404, 47, 4], [422, 35, 5], [443, 25, 4], [392, 58, 3], [...HEAP, 9], [426, -23, 8], [...NET, 9], [396, 89, 5], [364, 44, 9], [416, 56, 8], [430, 52, 8], [424, -156, 15], [392, -178, 6], [424, -176, 9], [...POND, 0], [...TARZAN, 5], [442, 50, 6], [384, 24, 4], ...FUN.flatMap(K => K.at.map(([a, b]) => [a, b, (K.clear ?? 2.4) + .8]))], tree = Array.from({ length: 4 }, (_, i) => clay(pine(9 + i * 1.2), LOW)), firs = [4.6, 6.4].map(h => clay(fir(h), LOW)), white = [4.6, 6.4].map(h => clay(fir(h, 1), LOW)), bir = clay(birch, LOW), old = [];
  for (let i = 0; i < 9000 && old.length < 950; i++) { const x = R(355, 471), z = R(-274, 124), h = lift(x, z), cold = snowy(z) > .1; if (lakeAt(x, z) < 1.2 && Math.hypot(x - ISLE[0], z - ISLE[1]) > 4.4 || creek(x, z) < 3.4 || OPEN.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || Math.hypot(x - BANYA[0], z - BANYA[1]) < 7 || Math.hypot(x - POND[0], z - POND[1]) < POND[2] + 3 || Math.abs(x - RAIL_X) < 5.6 || Math.abs(z - STRIP[2]) < 8.4 && x > STRIP[0] - 8 && x < STRIP[1] + 8 || x > 384 && x < 426 && z < -174 || HALT.some(q => Math.abs(z - q) < 15 && x > 452) || PATHS.some(p => line0(x, z, p) < p[4] / 2 + 1.1) || spots.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || old.some(([a, b]) => Math.hypot(x - a, z - b) < 2.7) || x > 411 && x < 458 && z > 74 && z < 95) continue; const steep = Math.abs(lift(x + 1, z) - lift(x - 1, z)) + Math.abs(lift(x, z + 1) - lift(x, z - 1)); if (steep > 4.6) continue;
    old.push([x, z]); const v = Math.floor(R(0, 100)); Y.leaf.add(cold ? white[v % 2] : v < 62 ? tree[v % 4] : v < 86 ? firs[v % 2] : bir, x, h - .1, z, R(0, 6), R(.85, 1.15), { sway: true }); post(x, z, .36); }
  // Подлесок: папоротник, черника, мухоморы, валуны во мху, пни, бурелом; на горе сугробы, льдины и заснеженные камни
  const L2 = p => clay(p, LOW), fern = L2([[foliage, ['#174526', '#528940'], 0, .187, 0, [.328, .323, .332]],
    ...fronds(.416, 8, .95, ['#1b5f35', '#92cf5a'], .6)]);
  const berry = L2([...round(5, (i, a) => [[foliage, ['#224735', '#648d45'], Math.sin(a) * .32, .26, Math.cos(a) * .32, [.32, .28, .3]]]),
    ...round(8, (i, a) => { const x = Math.sin(a) * .515, z = Math.cos(a) * .515, y = .34 + i % 2 * .14;
      return [[bead, ['#181944', '#9099ee'], x, y, z, .07], ['gem', '#232757', x, y + .06, z, [.028, .014, .028]]]; })]);
  const amanita = L2([0, 1, 2].flatMap(i => {
    const x = [0, .5, -.3][i], z = [0, .2, .4][i], k = [1, .6, .45][i];
    return [[twig, ['#c8a680', '#fff7de'], x, .3 * k, z, [.107 * k, .6 * k, .107 * k]],
      ['pyr', WHITE, x, .413 * k, z, [.149 * k, .127 * k, .149 * k]],
      [mushroom, ['#a3182c', '#ff704a'], x, .56 * k, z, [.36 * k, .28 * k, .36 * k]],
      ...round(7, (j, a) => { const r = j % 2 ? .212 : .298;
        return [[bead, '#fff4ce', x + Math.sin(a) * r * k, (.56 + (j % 2 ? .225 : .149)) * k, z + Math.cos(a) * r * k, [.054 * k, .025 * k, .054 * k], [.53 + .33 * (j % 2 === 0), a, 0, 'YXZ']]]; })];
  }));
  const boulder = L2([[outcrop, GRAY, 0, .5, 0, [1.3, .95, 1.1]], ['ico', ['#5a5a64', '#b0acac'], 1.1, .3, .5, [.7, .6, .6]],
    [foliage, ['#4a6c31', '#93bc48'], -.1, 1.15, 0, [.97, .34, .86]], ['ico', ['#4e673d', '#9dc156'], .737, .95, .42, [.385, .17, .356]]]);
  const stump = L2([[bark, ['#482d24', '#956747'], 0, .35, 0, [.43, .7, .43]], ['disc', ['#bf894e', '#f4cf8e'], 0, .7, 0, [.24, .055, .24]],
    ['disc', '#cf914f', 0, .727, 0, [.142, .01, .142]], [foliage, ['#4a7a34', '#a0d060'], .38, .2, .1, [.24, .24, .3]],
    ...[0, 1].map(i => [mushroom, ['#c87a3a', '#ffc07a'], -.328, .3 + i * .2, .1, [.18, .07, .16]])]);
  const fallen = L2([['tube', ['#5a4030', '#94705a'], 0, .34, 0, [.32, 4.6, .32], [0, 0, Q]], ...LR.map(s => [twig, '#dfa967', s * 2.298, .34, 0, [.254, .022, .254], [0, 0, Q]]),
    ...[-1.4, 0, 1.2].map(x => [foliage, ['#4a7a34', '#a0d060'], x, .6, 0, [.6, .16, .32]]), [twig, BARK, 1, .9, .1, [.07, 1, .07], [.4, 0, .3]]]);
  const daisy = L2(round(7, (i, a) => {
    const x = Math.sin(a * 2.3) * .6, z = Math.cos(a * 1.7) * .6, y = .34 + i % 3 * .12;
    return [[twig, '#539345', x, y / 2, z, [.018, y, .018]],
      [bloom, i % 3 ? ['#ffdfd4', '#fffef8'] : ['#6649af', '#b9a7ff'], x, y, z, [.163, .045, .163], [.16, a, 0, 'YXZ']],
      [bead, ['#e6811a', '#ffdc42'], x, y + .03, z, [.064, .06, .064]], [petal, '#70ab43', x, y / 2, z, [.05, .14, .11], [.835, a, 0, 'YXZ']]];
  }));
  const drift = L2([[foliage, ['#7894c4', '#fff'], 0, -.1, 0, [1.78, .7, 1.1]], [foliage, ['#8ca7cd', '#fff'], 1.1, -.1, .5, [1, .45, .8]]]);
  const snowrock = L2([[outcrop, ['#4a5468', '#9aa8bc'], 0, .7, 0, [1.4, 1.4, 1.2]], [foliage, ['#b5cdf1', '#fff'], 0, 1.6, 0, [1.18, .45, 1]],
    ['ico', WHITE, .534, 1.27, .484, [.46, .296, .404]]]);
  const icicle = L2(round(5, (i, a) => [['pyr', ['#4389c9', '#f0ffff'], Math.sin(a) * .5, .8 + i % 3 * .3, Math.cos(a) * .5, [.28, 1.6 + i % 3 * .6, .28], [.25, a, 0, 'YXZ']],
    ['gem', ['#497fba', '#acebff'], Math.sin(a) * .31, .36, Math.cos(a) * .31, [.174, .535, .187], [.247, a, 0, 'YXZ']]])), low = [];
  for (let i = 0; i < 7000 && low.length < 1300; i++) { const x = R(354, 471), z = R(-274, 124), cold = snowy(z) > .1; if (lakeAt(x, z) < 1.16 && Math.hypot(x - ISLE[0], z - ISLE[1]) > 5 || creek(x, z) < 2.4 || Math.hypot(x - POND[0], z - POND[1]) < POND[2] + 1.6 || Math.abs(x - RAIL_X) < 4 || HALT.some(q => Math.abs(z - q) < 15 && x > 452) || Math.abs(z - STRIP[2]) < 7.6 && x > STRIP[0] - 4 && x < STRIP[1] + 4 || x > 385 && x < 425 && z < -172 || PATHS.some(p => line0(x, z, p) < p[4] / 2 + .8) || Math.hypot(x - HOME[0], z - HOME[1]) < 9 || Math.hypot(x - BANYA[0], z - BANYA[1]) < 5 || OPEN.some(([a, b, r]) => Math.hypot(x - a, z - b) < r - 1.4) || x > 401 && x < 450 && z > 10 && z < 72 && i % 3) continue;
    low.push(1); const v = Math.floor(R(0, 100)), big = cold ? v < 45 : v >= 66 && v < 84; if (big && old.some(([a, b]) => Math.hypot(x - a, z - b) < 1.6)) continue; const o = cold ? v < 22 ? snowrock : v < 45 ? icicle : drift : v < 30 ? fern : v < 44 ? berry : v < 54 ? daisy : v < 66 ? amanita : v < 75 ? boulder : v < 80 ? stump : v < 84 ? fallen : daisy, k = R(.8, 1.35); Y.leaf.add(o, x, lift(x, z) - .05, z, R(0, 6), k, { sway: !cold && !big && 'grass' }); if (big) post(x, z, k * (o === fallen ? .5 : .9)); }
  // Баня у озера и пристань острова
  put(g('banya', [...lodge(['#8a4a2a', '#d89a60']), ['tube', IRON, 1.6, 6, -.6, [.2, 2, .2]], ...line(3, i => [['tube', WOODY, -2.4 + i * .5, .9, 2.7, [.05, 1.2, .05], [.2, 0, .1]], ['low', ['#3a7a34', '#8ac85a'], -2.4 + i * .5, 1.6, 2.6, [.24, .5, .2]]])]), ...BANYA, Q); box(...BANYA, 2.4, 2.9);
  put(g('mayak', [['tube', WHITE, 0, 1.6, 0, [.8, 3.2, .8]], ['tube', ['#c83a3a', '#ff7a6a'], 0, 1.7, 0, [.82, .7, .82]], ['disc', IRON, 0, 3.3, 0, [1, .16, 1]], ['ball', WARM, 0, 3.8, 0, .5], ['cone', ['#c83a3a', '#ff7a6a'], 0, 4.6, 0, [.8, .8, .8]]]), ISLE[0] - 1.4, ISLE[1] - 1.6); post(ISLE[0] - 1.4, ISLE[1] - 1.6, .9);
  // Живые края тропинок. Два вида травы и кисти иван-чая собираются в группы.
  const blade = profile([[-.5, 0], [-.139, 1, .32, .386], [.5, 0, 0, 3.096]], 3);
  const sedge = clay(round(10, (i, a) => {
    const h = .395 + .091 * (i % 3), r = .123 + .041 * (i % 2);
    return [[blade, i % 2 ? ['#4c6f32', '#bdd864'] : ['#286437', '#8abc4c'], r * Math.sin(a), h / 2 - .019, r * Math.cos(a),
      [.061, h, .038], [.172 + .05 * (i % 3), a, -.31 * Math.sin(a * 3), 'YXZ']]];
  }), LOW);
  const spray = clay(round(3,(i,a)=>[[twig,'#527831',.22*Math.sin(a),.41+.1*i,.22*Math.cos(a),[.02,.94+.2*i,.02]],
    ...line(6,(j,k)=>[[bloom,j<3?'#de548f':'#ffa4c8',.22*Math.sin(a)+.05*(j%2),.64+i*.2+.47*k,.22*Math.cos(a),.105-k*.057]])]),LOW);
  const bank = clay([...round(7,(i,a)=>[['ico',i%2?GRAY:['#635949','#c3bda0'],Math.sin(a)*.68,.08,Math.cos(a)*.43,[.21,.14+i%3*.06,.32],[0,a,0]]]),[foliage,['#4c703a','#a1b459'],0,.15,0,[.65,.39,.48]]],LOW);
  for(const [x,z,u,v,w] of PATHS) {
    if(z>67 || z< -130 || x>446) continue;
    const n=Math.ceil(Math.hypot(u-x,v-z)/3.2), a=Math.atan2(v-z,u-x);
    for(let i=0;i<n;i++) {
      const k=(i+.5)/n, side=R()<.5?1:-1;
      for(let j=0;j<3;j++) {
        const l=side*(w*.5+R(.4,1.85)), X=x+(u-x)*k-Math.sin(a)*l+R(-.48,.48), Z=z+(v-z)*k+Math.cos(a)*l+R(-.48,.48);
        if(lift(X,Z)<.3 || X>408 && X<440 && Z< -26 && Z> -46) continue;
        Y.leaf.add(j===1 && i%3===0?spray:sedge,X,lift(X,Z)-.04,Z,i,R(.66,1.32),{sway:'grass'});
      }
    }
  }
  for(let i=0;i<55;i++) {
    const a=i*.114, x=408+Math.sin(a)*36, z=-84+Math.cos(a)*39;
    if(z> -55 || Math.abs(x-377)<3 || Math.abs(x-400)<3) continue;
    put(bank,x,z,a,R(.52,1.3));
    for(let j=0;j<4;j++) Y.leaf.add(sedge,x+j*.32,lift(x+j*.32,z)-.06,z,a,1.64,{sway:'grass'});
  }
  Y.dachaTrees = old.length; M.build(s);
}
