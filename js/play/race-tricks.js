// Чудеса гоночной дороги. POWERS = что даёт шар с дороги, FIELDS = особая физика каждого мира, STARS = звёздочки.
// Место = s метров от старта (вся дорога LEN) и вбок off. У ворот с ответами (js/ring.js, SITES) и у старта чудес нет: там думают.
import { T, V3, rnd, pick, clamp, damp, smooth } from '../core/engine.js';
import { clay, LOW } from '../core/clay.js';
import { shinyMat, clayMat, env } from '../core/assets.js';
import { STAR, SMOKE, GLOW, FLAKE, HEART, LEAF, RING, film } from '../core/fx.js';
import { gap, near, nearZ, lift } from '../core/round.js';
import { sfx } from '../core/sound.js';
import { toast } from '../core/ui.js';
import { P, save } from '../core/save.js';
import { lit, lightMat } from '../world.js';
import { road, SITES, LEN, HALF } from '../ring.js';
const Q = Math.PI / 2, LR = [-1, 1], GOLD = ['#b8741e', '#ffe07a'], RAIN = ['#ff5a5a', '#ffa03a', '#ffe25a', '#6ae07a', '#5ac8ff', '#6a7aff', '#c87aff'], round = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / n * Math.PI * 2)).flat(), mod = s => (s % LEN + LEN) % LEN, way = (a, b) => { const d = mod(a - b); return d > LEN / 2 ? d - LEN : d; };

// ——— Шары с чудесами: name, цвет, фигурка внутри, t = сколько секунд, on = начало, step = каждый кадр, off = конец. X = Tricks
export const POWERS = {
  rocket: { name: 'Ракета!', c: '#ff8a3a', t: 2.4, p: [['tube', ['#a8b0d0', '#fff'], 0, 0, 0, [.2, .5, .2]], ['cone', ['#c8203a', '#ff7a7a'], 0, .4, 0, [.2, .3, .2]], ...LR.map(s => ['slab', '#ff5a5a', s * .24, -.2, 0, [.16, .24, .06]])], on: X => { sfx.fire(); sfx.whoosh(); X.R.Y.shake = .12; }, step: (X, dt) => { X.v *= 1.75; for (let i = 0; i < 4; i++) X.spark(-1.2, rnd(.2, .8), pick(['#ff7a2a', '#ffd24a', '#ffffff']), { size: rnd(.5, 1), life: .5 }); } },
  spring: { name: 'Суперпрыжок!', c: '#8dff7a', t: .1, p: [...[0, 1, 2, 3].map(i => ['ring', GOLD, 0, -.3 + i * .16, 0, [.26, .26, .5], [Q + .2, 0, 0]]), ['ball', '#8dff7a', 0, .36, 0, .16]], on: X => { X.hop(11.5, 15); X.flip(2); X.R.boost = 1.5; sfx.boing(); } }, // летит через соперников с двойным сальто
  magnet: { name: 'Магнит!', c: '#c88aff', t: 7, p: [['tube', ['#c8203a', '#ff6a7a'], -.2, .1, 0, [.11, .36, .11]], ['tube', ['#2a5ac8', '#7ab0ff'], .2, .1, 0, [.11, .36, .11]], ['tube', ['#6a2a7a', '#c88aff'], 0, -.12, 0, [.11, .5, .11], [0, 0, Q]]], step: (X, dt) => { X.pull = 9; if (Math.random() < dt * 14) X.R.sparks.ring(X.me(.8), 12, { color: '#c88aff', speed: -4, size: .24, life: .5 }); } },
  giant: { name: 'Великан!', c: '#ffd24a', t: 6, p: [['ball', '#ffd24a', 0, 0, 0, .34], ['cone', '#ff8a3a', 0, .42, 0, [.2, .3, .2]], ...LR.map(s => ['ball', '#1a1030', s * .13, .06, .3, .05])], on: () => sfx.horn(), step: X => { X.big = 1.9; for (const c of X.R.cars) if (Math.abs(c.s - X.R.prog) < 3 && Math.abs(c.at - X.R.off) < 2.6) X.spinCar(c, 1.4); } }, // растолкает соперников
  bubble: { name: 'Пузырь!', c: '#8affff', t: 8, p: [['ball', ['#5ad8e8', '#e8ffff'], 0, 0, 0, .38], ['ball', '#ffffff', -.12, .16, .28, .08]], on: () => sfx.bubble(), step: X => { X.safe = 1; }, off: X => { sfx.pop(); X.R.sparks.burst(X.me(1), 30, { color: '#c8f8ff', kind: RING, speed: 4 }); } }, // ничто не собьёт
  lasso: { name: 'Лассо!', c: '#ff7ac8', t: 4, p: [['ring', ['#c84a8a', '#ffb0dc'], 0, .06, 0, [.3, .3, .5]], ['pill', '#ffb0dc', .1, -.32, 0, [.05, .16, .05], [0, 0, .4]]], on: X => { X.prey = [...X.R.cars].sort((a, b) => b.s - a.s)[0]; if (X.prey.s < X.R.prog + 3) X.prey = null; sfx.whoosh(); if (!X.prey) X.R.boost = 2.4; }, step: (X, dt, u) => { const c = X.prey; if (!c) return; const d = c.s - X.R.prog, a = X.me(.8), b = c.m.o.position; X.v += clamp(d * .14, 0, 1); X.side += clamp(c.at - X.R.off, -3, 3) * .8; for (let i = 0; i < 12; i++) { const k = i / 12; X.R.sparks.add(a.x + gap(b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * Math.sin(u * 30) * .3, a.z + (b.z - a.z) * k, { color: '#ff9ad8', solid: .8, size: .28, life: .07 }); } if (d < 1.5) { X.prey = null; X.spinCar(c, 1.2); X.R.boost = 1.8; sfx.boing(); toast('Рогатка! Дзы-ы-ынь, поехали!', 1200); } } }, // резинка притянет к лидеру и выстрелит вперёд
  frost: { name: 'Заморозка!', c: '#a8e8ff', t: 3, p: [['ico', ['#6ab8f0', '#ffffff'], 0, 0, 0, .3], ...round(6, (i, a) => [['cone', ['#8ad0ff', '#fff'], Math.sin(a) * .32, Math.cos(a) * .32, 0, [.07, .3, .07], [0, 0, -a]]])], on: X => { sfx.crack(); sfx.chime(7); for (const c of X.R.cars) if (c.s > X.R.prog - 6) { c.ice = 2.6; X.R.sparks.burst(c.m.o.position.clone(), 30, { color: ['#d8f4ff', '#8ad0ff'], kind: FLAKE, speed: 4, spin: 4 }); } } },
  storm: { name: 'Вихрь!', c: '#b8ffe0', t: 3.4, p: [0, 1, 2, 3].map(i => ['ring', ['#7ad8b8', '#ffffff'], Math.sin(i * 2) * .04, -.28 + i * .18, 0, [.1 + i * .08, .1 + i * .08, .6], [Q, 0, 0]]), on: () => sfx.whoosh(), step: (X, dt, u) => { X.v *= 1.25; X.spinK = u * 22; X.lane = Math.sin(u * 4) * 3; for (const c of X.R.cars) if (Math.abs(c.s - X.R.prog) < 5) { c.s -= dt * 5; X.spinCar(c, .8); } for (let i = 0; i < 3; i++) { const a = rnd(6.28), h = rnd(.1, 2.6), r = .6 + h * .5; X.spark(Math.cos(a) * r, h, '#d8fff0', { kind: SMOKE, solid: .5, a: .5, size: .6, life: .4 }, Math.sin(a) * r); } } }, // сам лавирует и раскручивает всех рядом
};
const ORBS = [[36, -1], [78, 1], [104, 0], [131, -1], [152, 1], [202, 0], [231, -1], [266, 1], [297, -1], [331, 0], [368, 1], [401, -1], [410, 1], [462, 0], [500, -1], [527, 1]];

// ——— Особая дорога миров: kind, s, длина, вбок, полширины
const FIELDS = [
  { kind: 'ice', s: 22, len: 24, off: 0, w: HALF - .3, c: ['#8ad8ff', '#f4fcff'] }, { kind: 'ice', s: 508, len: 14, off: 0, w: HALF - .3, c: ['#8ad8ff', '#f4fcff'] },
  { kind: 'jelly', s: 84, len: 5, off: 0, w: 3, c: ['#ff7ac8', '#ffe0f2'] }, { kind: 'goo', s: 112, len: 12, off: -2.2, w: 2.1, c: ['#b8641a', '#ffc87a'] }, { kind: 'goo', s: 128, len: 9, off: 2.3, w: 2, c: ['#b8641a', '#ffc87a'] },
  { kind: 'flow', s: 190, len: 24, off: 2.3, w: 1.9, c: ['#2ac8d8', '#c8fff8'] }, { kind: 'geyser', s: 222, len: 3, off: -1.6, w: 1.5, c: ['#5affe0', '#ffffff'] },
  { kind: 'moon', s: 246, len: 5, off: 0, w: 3, c: ['#8a5aff', '#e8d8ff'] }, { kind: 'planet', s: 284, len: 22, off: 7.4, w: 9, c: ['#ffb04a', '#ffe8a8'] },
  { kind: 'shroom', s: 340, len: 3, off: 1.8, w: 1.5, c: ['#8dff5a', '#f4ffd8'] }, { kind: 'coco', s: 356, len: 2, off: 0, w: 1.2, c: ['#a86a3a', '#e0b080'] }, { kind: 'shroom', s: 377, len: 3, off: -1.8, w: 1.5, c: ['#8dff5a', '#f4ffd8'] }, { kind: 'coco', s: 392, len: 2, off: 0, w: 1.2, c: ['#a86a3a', '#e0b080'] },
  { kind: 'wind', s: 447, len: 14, off: 0, w: HALF, c: ['#ffffff', '#ffe8c8'] }, { kind: 'rail', s: 472, len: 30, off: 0, w: 1.6, c: RAIN },
];
// Что делает поле. d = метров от его начала, F = запись поля, X = Tricks. enter один раз, step каждый кадр внутри
const DO = {
  ice: { name: 'Лёд! Скользим!', step: (X, F, dt) => { X.slip = 1; X.v *= 1.18; X.side += Math.sin(X.R.t * 1.7) * 2.2; if (Math.random() < dt * 40) X.spark(rnd(-.5, .5), .1, '#e8f8ff', { kind: FLAKE, size: .3, life: .6, vy: 1 }); } },
  jelly: { name: 'Прыг-скок!', enter: X => { X.hop(7.5, 17); X.bounces = 2; sfx.boing(); } }, // отскочит ещё дважды, всё ниже
  goo: { name: 'Липкая карамель!', low: 1, step: (X, F, dt) => { if (X.safe) return; X.v *= .55; if (Math.random() < dt * 20) X.spark(rnd(-.5, .5), .1, '#ffb04a', { solid: .9, size: .34, life: .5, vy: 1.4, grav: 7 }); } },
  flow: { name: 'Попутное течение!', step: (X, F, dt) => { X.v *= 1.5; X.side += (F.off - X.R.off) * .8; if (Math.random() < dt * 30) X.spark(rnd(-1, 1), rnd(.1, 1.4), '#c8fff8', { kind: RING, size: .3, life: .8, vy: 1 }); } },
  geyser: { name: 'Гейзер!', enter: X => { X.hop(8, 7); X.R.boost = 1.2; sfx.splash(); X.R.sparks.burst(X.me(.4), 50, { color: ['#a8fff0', '#fff'], kind: RING, speed: 6, up: 1 }); } },
  moon: { name: 'Невесомость!', enter: X => { X.hop(5.6, 4.6); X.flip(1); X.R.boost = 2.2; sfx.gate(); } },
  planet: { name: 'Планета притягивает!', step: (X, F, dt, d) => { const k = Math.sin(clamp(d / F.len) * Math.PI); X.side += k * 5.5; X.v *= 1 + k * .55; X.bank = -k * .5; if (Math.random() < dt * 30) X.spark(rnd(-.5, .5), rnd(.3, 1.4), pick(F.c), { kind: STAR, size: .3, life: .7 }); }, exit: X => { X.R.rush(1.6); sfx.whoosh(); } },
  shroom: { name: 'Гриб-попрыгун!', enter: X => { X.hop(9.5, 18); X.flip(1); sfx.boing(); sfx.croak(); } },
  coco: { low: 1, name: '', enter: X => { if (X.safe) { X.R.sparks.ring(X.me(1), 24, { color: '#c8f8ff', kind: RING, speed: 5 }); sfx.pop(); return; } X.twirl(1); X.slow = .7; sfx.hit(); X.R.Y.shake = .08; } },
  wind: { name: 'Боковой ветер!', step: (X, F, dt) => { if (!X.safe) X.side += Math.sin(X.R.t * 1.1) > 0 ? 4.6 : -4.6; X.v *= 1.12; for (let i = 0; i < 2; i++) if (Math.random() < dt * 30) X.spark(rnd(-4, 4), rnd(.3, 2.4), '#ffffff', { kind: SMOKE, solid: .4, a: .4, size: .5, life: .6 }); } },
  rail: { name: 'Едем по радуге!', step: (X, F, dt, d) => { X.lane = 0; X.v *= 1.4; X.rail = Math.sin(clamp(d / F.len) * Math.PI) * 3.4; if (Math.random() < dt * 50) X.spark(rnd(-.8, .8), 0, pick(RAIN), { kind: GLOW, size: .5, life: .8 }); } },
};
const mat = c => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { t: env.t, a: { value: new T.Color(c[0]) }, b: { value: new T.Color(c[1]) }, m: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 v; uniform float t, m; uniform vec3 a, b; void main(){ float e = smoothstep(0., .1, v.x) * smoothstep(1., .9, v.x), q = v.y, f; vec3 c;
  if (m < .5) { f = sin(v.x * 9. + sin(q * 1.7) * 2.) * sin(q * 1.3 + v.x * 4.); c = mix(a, b, smoothstep(.1, .8, f) * .8 + .2); gl_FragColor = vec4(c * .75, e * .5); }
  else if (m < 1.5) { f = fract(q * .5 - t * 1.7 + abs(v.x - .5) * 1.2); c = mix(a, b, smoothstep(.55, .95, f)); gl_FragColor = vec4(c, e * (.2 + .7 * smoothstep(.5, .95, f))); }
  else if (m < 2.5) { f = sin(q * 2. + sin(v.x * 8. + t) + t * .6) * .5 + .5; c = mix(a, b, f * f); gl_FragColor = vec4(c * .9, e * .85); }
  else { float h = floor(v.x * 7.); c = .55 + .45 * cos(6.283 * (h / 7. * .8 + vec3(0., .33, .67))); gl_FragColor = vec4(c * (.8 + .3 * sin(q * 2. - t * 9.)), .8); } }` });
// Лента вдоль дороги. up(k) = высота над землёй, k от 0 до 1
function ribbon(F, up = () => .07) { const n = Math.max(4, Math.round(F.len)), m = 6, P = [], U = [], I = []; const o = road(F.s + F.len / 2); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = road(F.s + F.len * i / n, F.off + (j / m * 2 - 1) * F.w); P.push(gap(p.x - o.x), lift(p.x, p.z) - lift(o.x, o.z) + up(i / n), p.z - o.z); U.push(j / m, F.len * i / n); if (i < n && j < m) { const k = i * (m + 1) + j; I.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); const q = new T.Mesh(g, mat(F.c)); q.position.set(o.x, 0, o.z); q.renderOrder = 2; q.frustumCulled = false; return q; }
const MODE = { ice: 0, goo: 2, flow: 1, jelly: 1, moon: 1, rail: 3, wind: 1 }, PROP = {
  jelly: [...[-2, -1, 0, 1, 2].map(i => ['half', i % 2 ? ['#d83a8a', '#ffb0dc'] : ['#c86ad8', '#f0c8ff'], i * 1.15, 0, 0, [.72, .55, .9]])],
  geyser: [['ring', ['#2a8a9a', '#a0ffee'], 0, .14, 0, [1.1, 1.1, 1.8], [Q, 0, 0]], ['disc', ['#5affe0', '#fff'], 0, .12, 0, [1, .08, 1]]],
  moon: [...LR.flatMap(s => [['gem', ['#8a5aff', '#e8d8ff'], s * 3, .8, 0, [.4, .8, .4]]]), ['disc', ['#5a3ab8', '#c8a8ff'], 0, .08, 0, [2.6, .14, 1.4]]],
  planet: [['ball', ['#c8602a', '#ffd08a'], 0, 3.4, 0, 2.2], ['thin', ['#ffb04a', '#fff2c8'], 0, 3.4, 0, [3.4, 3.4, 2], [1.25, .3, 0]], ...round(5, (i, a) => [['ball', ['#a84a1e', '#e8a05a'], Math.sin(a) * 1.7, 3.4 + Math.cos(i * 2) * .9, Math.cos(a) * 1.7, .5]])],
  shroom: [['tube', ['#c9b494', '#f2e6cf'], 0, .25, 0, [.5, .5, .5]], ['half', ['#c8283a', '#ff7a6a'], 0, .42, 0, [1.3, .75, 1.3]], ...round(6, (i, a) => [['ball', '#fff6e0', Math.sin(a) * .8, .95, Math.cos(a) * .8, [.2, .09, .2]]]), ['ball', '#fff6e0', 0, 1.15, 0, [.24, .08, .24]]],
  coco: [['ball', ['#4a2a14', '#a86a3a'], 0, 0, 0, .8], ...[[-.2, .16], [.2, .16], [0, -.14]].map(([x, y]) => ['ball', '#2a1408', x, y, .72, .11]), ...round(10, i => [['pill', '#c8986a', Math.sin(i * 2.4) * .7, Math.cos(i * 1.3) * .56, Math.cos(i * 2.4) * .64, [.05, .2, .05], [i, 0, i]]])],
};

export class Tricks {
  constructor(R) {
    this.R = R; this.all = new T.Group(); this.list = []; const add = o => { this.list.push(o); return o; };
    this.fields = FIELDS.map(F => { const f = { ...F, in: 0, t: rnd(6) }; if (F.kind in MODE) { f.strip = add(ribbon(F, F.kind === 'rail' ? k => Math.sin(k * Math.PI) * 3.4 + .1 : undefined)); f.strip.material.uniforms.m.value = MODE[F.kind]; } if (PROP[F.kind]) { const g = this['g' + F.kind] ??= clay(PROP[F.kind], LOW), p = road(F.s + F.len / 2, F.off); f.o = add(new T.Mesh(g, F.kind === 'coco' ? clayMat : shinyMat)); f.o.position.set(p.x, 0, p.z); f.o.rotation.y = p.a; f.o.castShadow = true; } return f; });
    const shell = new T.SphereGeometry(.78, 18, 12), G = {}; for (const id in POWERS) G[id] = clay(POWERS[id].p, LOW); this.G = G; this.orbs = ORBS.flatMap(([s, lat]) => (lat ? [lat * 2.2] : [-2.3, 2.3]).map(off => { const p = road(s, off), o = add(new T.Group()), a = new T.Mesh(G.rocket, shinyMat), b = new T.Mesh(shell, film); a.scale.setScalar(1.25); o.add(a, b); o.position.set(p.x, 1.35, p.z); return { s, off, o, a, cool: 0 }; }));
    const free = s => SITES.every(q => Math.abs(way(s, q)) > 7) && Math.abs(way(s, 0)) > 12, S = []; for (let s = 14; s < LEN - 10; s += 21) if (free(s) && free(s + 8)) for (let i = 0; i < 6; i++) { const off = Math.sin(s * .13 + i * .45) * 3; S.push({ s: s + i * 1.5, off, ...road(s + i * 1.5, off), t: 0, k: 1 }); }
    this.stars = S; this.mesh = new T.InstancedMesh(lit([['star', ['#ffb42a', '#fff2a0'], 0, 0, 0, .6]]), lightMat, S.length); this.mesh.frustumCulled = false; this.list.push(this.mesh); this.ball = add(new T.Mesh(new T.SphereGeometry(1.7, 22, 16), film)); this.m4 = new T.Matrix4(); this.e = new T.Euler(); this.q = new T.Quaternion(); this.none(); this.on = {};
  }
  start() { const Y = this.R.Y; for (const o of this.list) Y.scene.add(o); this.bag = []; for (const o of this.orbs) { o.cool = 0; this.fill(o); } for (const s of this.stars) { s.t = 0; s.k = 1; } this.on = {}; this.y = this.vy = this.g = this.bounces = this.slow = this.n = this.tw = this.fl = this.scale = 0; this.scale = 1; this.none(); for (const c of this.R.cars) c.ice = c.turnT = c.y = c.vy = 0; }
  stop() { for (const o of this.list) this.R.Y.scene.remove(o); for (const id in this.on) delete this.on[id]; this.R.hopY = 0; const Y = this.R.Y; if (Y.ride) { Y.ride.spin = 0; Y.ride.roll = 0; } for (const m of Y.rides?.cars ?? []) m.o.scale.setScalar(1); for (const c of this.R.cars) c.m.o.scale.setScalar(1); }
  // Чудеса раздаются из мешка: пока все не выпали, повторов нет
  fill(o) { if (!this.bag.length) this.bag = Object.keys(POWERS).sort(() => Math.random() - .5); o.id = this.bag.pop(); o.a.geometry = this.G[o.id]; }
  none() { this.v = 1; this.side = 0; this.slip = this.safe = this.pull = this.spinK = this.rail = this.bank = 0; this.lane = null; this.big = 1; }
  me(h = 0) { const p = this.R.Y.pos; return V3(p.x, this.R.Y.lift + h, p.z); }
  spark(x, h, color, o = {}, z = 0) { const Y = this.R.Y, a = Y.ride?.a ?? 0, b = x === -1.2 ? 1 : 0; this.R.sparks.add(Y.pos.x + (b ? -Math.sin(a) * 1.3 + rnd(-.3, .3) : Math.cos(a) * x + Math.sin(a) * z), Y.lift + h, Y.pos.z + (b ? -Math.cos(a) * 1.3 + rnd(-.3, .3) : -Math.sin(a) * x + Math.cos(a) * z), { color, kind: GLOW, size: .4, life: .6, ...o }); }
  hop(vy, g) { this.vy = vy; this.g = g; this.y = Math.max(this.y, .01); this.R.Y.hero.face('joy', 1.4); }
  flip(n) { this.fl = n * Math.PI * 2; this.flN = n; } twirl(n) { this.tw = n * Math.PI * 2; }
  spinCar(c, t) { if (c.turnT > .1) return; c.turnT = t; sfx.boing(); this.R.sparks.burst(c.m.o.position.clone(), 20, { color: ['#ffd24a', '#fff'], kind: STAR, speed: 4, spin: 5 }); }
  take(id) { const D = POWERS[id]; this.on[id] = { t: D.t, u: 0 }; D.on?.(this); this.R.big(D.name); sfx.chime(5); }
  // Скорость и сдвиг: их спрашивает want() гонки. Возвращает множитель
  frame(dt, run) {
    const R = this.R, Y = R.Y, S = R.sparks, t = R.t, s = mod(R.prog); this.none(); this.slow = Math.max(0, this.slow - dt); if (run) for (const id in this.on) { const q = this.on[id], D = POWERS[id]; q.t -= dt; q.u += dt; if (q.t <= 0) { delete this.on[id]; D.off?.(this); } else D.step?.(this, dt, q.u); }
    // Прыжок: у каждого свой толчок и своя тяжесть
    if (this.y > 0 || this.vy > 0) { this.vy -= this.g * dt; this.y = Math.max(0, this.y + this.vy * dt); if (!this.y) { if (this.bounces-- > 0) { this.hop(-this.vy * .72, this.g); sfx.boing(); } else { this.vy = 0; this.bounces = 0; sfx.thud(); S.ring(this.me(-.8), 24, { color: '#ffffff', solid: .6, kind: SMOKE, speed: 5, size: .6, a: .5 }); } } }
    // Поля миров
    for (const f of this.fields) {
      f.t += dt; if (f.kind === 'coco') { const o = f.o.position, p = road(f.s, f.off = Math.sin(f.t * 1.15) * 3.6), h = Math.abs(Math.sin(f.t * 5)) * .9; o.set(p.x, .8 + h, p.z); f.o.rotation.set(0, p.a, -f.off * 1.2); } else if (f.kind === 'planet') f.o.rotation.y += dt * .4; else if (f.kind === 'shroom' || f.kind === 'jelly') { const k = 1 + Math.sin(t * 4 + f.s) * .05 + Math.max(0, (f.sq ?? 0)) * .3; f.sq = Math.max(0, (f.sq ?? 0) - dt * 3); f.o.scale.set(k, 2 - k, k); } else if (f.kind === 'geyser' && Math.random() < dt * 30 && Math.abs(way(s, f.s)) < 45) { const p = f.o.position; S.add(p.x + rnd(-.6, .6), .3, p.z + rnd(-.6, .6), { color: '#c8fff4', kind: RING, size: .4, life: 1, vy: rnd(3, 6), grav: 4 }); }
      const d = way(s, f.s) + (f.kind === 'coco' ? 1 : 0), D = DO[f.kind], inside = run && d >= 0 && d < f.len && Math.abs(R.off - f.off) < f.w + .6 && (this.y < .9 || f.kind === 'planet' || f.kind === 'wind' || f.kind === 'rail' && f.in); if (inside) { if (!f.in) { f.in = 1; f.sq = 1; D.enter?.(this, f); if (D.name && !(this.told ??= {})[f.kind]) { this.told[f.kind] = 1; toast(D.name, 1500); } } D.step?.(this, f, dt, d); } else if (f.in) { f.in = 0; if (run) D.exit?.(this, f); }
    }
    // Шары и звёзды
    for (const o of this.orbs) { o.cool -= dt; const v = o.cool <= 0 && Math.abs(way(s, o.s)) < 70; if (!o.o.visible && o.cool <= 0 && v) o.o.visible = true; if (!v) o.o.visible = false; if (!v) continue; o.a.rotation.y = t * 2; o.o.position.y = 1.35 + Math.sin(t * 2.4 + o.s) * .16; if (run && Math.abs(way(s, o.s)) < 1.5 && Math.abs(R.off - o.off) < 1.5 && this.y < 2.4) { o.cool = 14; const p = o.o.position; S.burst(p.clone(), 40, { color: [POWERS[o.id].c, '#ffffff'], kind: STAR, speed: 6, spin: 5 }); this.take(o.id); this.fill(o); } }
    let n = 0; const me = Y.pos, H = Y.lift; for (const q of this.stars) { q.t -= dt; const w = way(q.s, s); if (q.t > 0 || Math.abs(w) > 60) continue; let x = near(q.x, me.x), z = nearZ(q.z, me.z), y = .95 + Math.sin(t * 3 + q.s) * .1; const d = Math.hypot(x - me.x, z - me.z), R0 = Math.max(1.35, this.pull * .9) * (this.big > 1 ? 1.5 : 1); if (run && (d < R0 || q.k < 1) && (this.y < 2.6 || this.pull)) { q.k -= dt * 5; const k = smooth(1 - clamp(q.k)); x += (me.x - x) * k; z += (me.z - z) * k; y += (H - y) * k; if (q.k <= 0) { q.k = 1; q.t = 12; this.n++; sfx.chime(this.n % 8); S.burst(V3(me.x, H + .5, me.z), 8, { color: '#ffe07a', kind: STAR, speed: 3, size: .26 }); R.show2(); continue; } } this.mesh.setMatrixAt(n++, this.m4.compose(V3(x, y + lift(x, z), z), this.q.setFromEuler(this.e.set(0, t * 2.6 + q.s, 0)), V3(1, 1, 1).multiplyScalar(clamp(q.k, .3, 1)))); } this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true;
    // Вид: рост, вращение, пузырь
    if (this.slow > 0) this.v *= .45; this.tw = Math.max(0, this.tw - dt * 9); this.fl = Math.max(0, this.fl - dt * 7.5); const G = Y.ride; if (G) { G.spin = this.tw + this.spinK; G.roll = this.fl + this.bank; } this.scale = damp(this.scale, this.big, 6, dt); const k = this.scale; for (const m of Y.rides.cars) m.o.scale.setScalar(k); Y.hero.root.scale.setScalar(Y.hero.L.scale * k); this.ball.visible = !!this.safe; if (this.safe) { this.ball.position.copy(this.me(.9)); this.ball.scale.setScalar(1 + Math.sin(t * 5) * .04); }
    R.hopY = Math.max(0, this.y + this.rail); if (R.tuned) R.tuned.soft = this.slip ? 1.1 : Math.max(R.tuned.soft0 ??= R.tuned.soft, 3);
  }
  // Соперник на поле: тоже прыгает, скользит и вязнет. Возвращает множитель скорости
  car(c, i, dt) {
    c.ice = Math.max(0, (c.ice ?? 0) - dt); c.turnT = Math.max(0, (c.turnT ?? 0) - dt); let k = c.ice > 0 ? .08 : c.turnT > 0 ? .4 : 1; const s = mod(c.s); for (const f of this.fields) { const d = way(s, f.s), hit = d >= 0 && d < f.len && Math.abs(c.at - f.off) < f.w; if (hit && !(c.y > .5)) { if (f.kind === 'jelly' || f.kind === 'shroom' || f.kind === 'geyser' || f.kind === 'moon') { if (!(c.vy > 0)) { c.vy = f.kind === 'moon' ? 4 : 7; c.g = f.kind === 'moon' ? 4.6 : 15; c.y = .01; } } else if (f.kind === 'goo') k *= .7; else if (f.kind === 'flow') k *= 1.2; else if (f.kind === 'coco' && !c.turnT) this.spinCar(c, .8); } }
    if (c.y > 0) { c.vy -= c.g * dt; c.y = Math.max(0, c.y + c.vy * dt); if (!c.y) c.vy = 0; } return k;
  }
}
