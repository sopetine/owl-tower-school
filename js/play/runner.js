// Большая погоня: бесконечный бег по трём дорожкам. Палец вбок = соседняя дорожка, вверх = прыжок, вниз = подкат.
// Участок с препятствиями → задание вслух → ворота с ответами → снова бег. Позади спешит Клякса. Места и препятствия описаны в js/data/places.js, сборы букв в js/data/run.js.
import { T, V3, rnd, pick, clamp, damp, shuffle, back, line } from '../core/engine.js';
import { Game } from '../core/game.js';
import { Batch, propMat, inMat, clayMat, dress, env, geo } from '../core/assets.js';
import { clay, LOW } from '../core/clay.js';
import { words, film, Glows, STAR, SMOKE } from '../core/fx.js';
import { sky, clouds, road, noise } from '../core/land.js';
import { Blot } from '../core/blot.js';
import { broom } from '../core/hero.js';
import { bag } from '../core/learn.js';
import { say, sfx, hush } from '../core/sound.js';
import { coins, toast, h, icon, round } from '../core/ui.js';
import { P, save } from '../core/save.js';
import { BARS, PAD, PLACES } from '../data/places.js';
import { RUSH } from '../data/run.js';

const LANE = 2.2, GRAV = 27, JUMP = 9.5, STOP = 7.4, TILE = 24, OFF = 500, LR = [-1, 1], Q = Math.PI / 2, HUE = ['#4ab8ff', '#ff7ac8', '#ffc23a'], INK = ['#2a1a5e', '#5a3fc0', '#8a6af0'];
const KEYS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], Space: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] }, HINT = { side: ['right', 'Проведи пальцем вбок!'], up: ['up', 'Проведи вверх, чтобы прыгнуть!'], down: ['down', 'Проведи вниз, чтобы проехать!'] }, TURN = { right: [0, '46px', '0'], up: [-90, '0', '-46px'], down: [90, '0', '46px'] };
const M = new T.Matrix4(), A = V3(), B = new T.Quaternion(), C = V3(), E = new T.Euler(), bin = new T.Scene();
// Собрать одну модель из списка [что, x, y, z, поворот, размер, …]
function join(fill, light) { const b = new Batch(propMat, 1e6); fill({ add: (n, x = 0, y = 0, z = 0, ...r) => { b.add(n, OFF + x, y, OFF + z, ...r); } }); b.build(bin); light?.(b); const g = b.meshes[0].geometry; bin.clear(); return g.translate(-OFF, 0, -OFF); }
// Одинаковые вещи рисуются одной командой, список собирается заново каждый кадр
class Stock {
  constructor(scene) { this.scene = scene; this.kinds = new Map(); }
  put(g, x, y, z, ry = 0, s = 1, rx = 0, rz = 0, mat = propMat, cast = true) { let k = this.kinds.get(g); if (!k) { const o = new T.InstancedMesh(g, mat, 90); o.frustumCulled = false; o.castShadow = cast; o.receiveShadow = cast; this.scene.add(o); this.kinds.set(g, k = { o, n: 0 }); } if (k.n < 90) k.o.setMatrixAt(k.n++, M.compose(A.set(x, y, z), B.setFromEuler(E.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? C.setScalar(s) : C.set(...s))); }
  flush() { for (const k of this.kinds.values()) { k.o.count = k.n; k.o.visible = k.n > 0; k.o.instanceMatrix.needsUpdate = k.n > 0; k.n = 0; } }
}
// Водоворот света в арке
const DOOR = (() => { const s = new T.Shape(); s.moveTo(-.8, 0); s.lineTo(-.8, 1.25); s.absarc(0, 1.25, .8, Math.PI, 0, true); s.lineTo(.8, 0); return new T.ShapeGeometry(s, 14); })();
const swirl = c => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: env.t, n: { value: noise() }, c: { value: new T.Color(c) }, k: { value: 1 }, uBend: env.bend }, vertexShader: 'uniform vec2 uBend; varying vec2 v; void main(){ v = position.xy - vec2(0., 1.05); vec4 m = modelViewMatrix * vec4(position, 1.); float bz = max(0., -m.z - 9.); m.xy += uBend * bz * bz; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 v; uniform sampler2D n; uniform vec3 c; uniform float t, k; void main(){ float r = length(v), a = atan(v.y, v.x) + r * 2.6 - t * 1.6, f = texture2D(n, vec2(a * .318, r * .5 - t * .2)).r, e = smoothstep(.5, 1.05, r); gl_FragColor = vec4(mix(c * .16, c, e * .8 + smoothstep(.45, .8, f) * .6) * (1. + e * .7) * k, .86); }' });
const GEM = { // подарки на дороге
  broom: () => clay([['tube', ['#5a3a20', '#a8713e'], 0, 0, .1, [.05, 1.1, .05], [Q, 0, 0]], ['cone', ['#8a6a34', '#e0b860'], 0, 0, -.5, [.2, .5, .2], [Q, 0, 0]], ['ring', '#c23a3a', 0, 0, -.3, [.09, .09, .5]]], LOW),
  magnet: () => clay([['thin', ['#c8202e', '#ff5a4a'], 0, .05, 0, [.34, .34, 1.6]], ['slab', '#1b1238', 0, .4, 0, [.52, .42, .3]], ...LR.map(s => ['slab', ['#c8202e', '#e8eefc'], s * .34, .36, 0, [.16, .42, .16]])], LOW),
  shield: () => clay([['star', ['#5ae0ff', '#e8fbff'], 0, 0, 0, [.42, .42, .5]]]) };
const TIP = { broom: 'Полёт на метле! Пылесосы отдыхают!', magnet: 'Магнит для звёздочек! Сами летят в карман!', shield: 'Волшебный пузырь защитит! Пальцем не тыкать!' }, STARG = () => clay([['star', ['#ffb01e', '#fff2a8'], 0, 0, 0, [.34, .34, .3]]], LOW), BALL = new T.SphereGeometry(1, 20, 14);
const goldMat = dress(new T.MeshStandardMaterial({ roughness: .28, metalness: .2, emissive: '#ff9a1e', emissiveIntensity: .55 }), { rim: .9 });

export default class Runner extends Game {
  constructor() {
    super(60, 1100); this.bowAt = { side: .3, rise: 1.2, far: 1, aim: 1.06 }; this.look = { bloom: .8, th: .95, ex: 1.1, vg: .72, sat: 1.05 }; this.duo = this.lowOwl = true; this.hudCls = 'rn'; const s = this.scene; s.fog = new T.Fog('#334', 26, 100);
    s.add(this.sky = sky(), this.sea = clouds({ y: -10, far: 130 }), this.track = road(), this.hemi = new T.HemisphereLight('#aab', '#445', 1)); const m = this.sun = new T.DirectionalLight('#fff', 1.6); m.position.set(-7, 15, 2); m.target.position.set(0, 0, -9); m.castShadow = true; m.shadow.mapSize.set(1024, 1024); m.shadow.bias = -.0012; m.shadow.normalBias = .03; m.shadow.radius = 3; Object.assign(m.shadow.camera, { left: -13, right: 13, top: 17, bottom: -13, near: 1, far: 40 }); s.add(m, m.target); this.lamp = new T.PointLight('#ffc48a', 9, 11, 1.2); s.add(this.lamp);
    this.skies = { sky: this.sky, sea: this.sea, hemi: this.hemi, sun: m, fog: s.fog, h: 1, s: 1.5, dim: .6 }; this.stock = new Stock(s); this.kinds = {}; this.made = {}; this.folks = []; this.brooms = [broom(), broom()]; this.pad = PAD(); this.starG = STARG(); this.gem = Object.fromEntries(Object.entries(GEM).map(([k, f]) => [k, f()]));
    this.castle = new T.Mesh(geo('building_castle_blue'), new T.ShaderMaterial({ uniforms: { c: { value: new T.Color() }, f: { value: s.fog.color } }, vertexShader: 'varying float y; void main(){ y = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 c, f; varying float y; void main(){ gl_FragColor = vec4(mix(f, c, smoothstep(.3, 1.9, y) * .92), 1.); }' })); this.castle.scale.setScalar(13); this.castle.position.set(-9, -9, -165); s.add(this.castle); this.lights = new Glows(s, [[0, 2.5], [-.17, 2.15], [.16, 1.95], [.02, 1.75], [-.52, 1.5], [.5, 1.42], [-.2, 1.3], [.22, 1.22], [-.62, 1.12], [.64, 1.08]].map(([x, y]) => ({ x: -9 + x * 13, y: -9 + y * 13, z: -152, c: '#ffc060', s: 2, k: 1.3, w: rnd(.3, 1) })));
    this.blot = new Blot(); s.add(this.blot.root); this.film = new T.Mesh(BALL, film); s.add(this.film); this.doors = HUE.map(c => { const o = new T.Mesh(DOOR, swirl(c)); o.visible = false; s.add(o); return o; });
    this.kd = e => { const k = KEYS[e.code]; if (k) { e.preventDefault(); if (!e.repeat) this.swipe(...k); } const g = this.gates['123'.indexOf(e.key)]; if (e.key && g) this.choose(g); }; this.eye = () => { if (document.hidden) this.halt(true); };
  }
  frameUp(w, h) { this.wide = w / h > 1; }
  size(w, h) { super.size(w, h); this.res(); }
  res() { for (const o of [this.lights, ...Object.values(this.made).flatMap(m => m.map(t => t.gl))]) o.size(this.h * this.eng.dpr); }
  leave() { super.leave(); removeEventListener('keydown', this.kd); document.removeEventListener('visibilitychange', this.eye); this.halt(false); this.hint(); this.clear(); env.bend.value.set(0, 0); env.snow.value = 1; for (const [i, o] of [this.hero, this.pal].entries()) if (o) { o.pose = null; o.gust = 0; this.brooms[i].removeFromParent(); } }
  clear() { for (const i of [...this.items ?? [], ...this.gates ?? []]) i.tag?.removeFromParent(); this.items = []; this.gates = []; this.doors.forEach(o => { o.visible = false; }); }
  reset() {
    this.clear(); Object.assign(this, { dist: 0, v: 0, px: 0, py: 0, vy: 0, cx: 0, lane: 0, was: 0, duck: 0, stand: true, safe: 1, stun: 0, cool: 0, near: 0, trap: false, flyT: 0, air0: false, mag: 0, shield: 0, wins: 0, laps: 0, got: 0, bits: 0, hist: [], slow: 1, kick: 0, flash: 0, fling: 0, phase: 'go', choice: null, touch: null, rushQ: null, tally: null, pd: 0, bz: 9, cz: 0, old: null, askAt: null, shown: null, lesson: null }); this.folks = [];
    addEventListener('keydown', this.kd); document.addEventListener('visibilitychange', this.eye); this.teach = P.seen.run ? [] : P.grade ? ['side', 'up', 'down'] : ['side', 'up']; this.owl.flap = 1; this.owl.root.visible = true; this.place = null; this.go(this.soonAt ?? bag('place', PLACES.length));
    const b = h(round('pause', 'pause', 'Пауза')); b.onclick = e => { e.stopPropagation(); sfx.tap(); this.halt(true); }; this.hud.el.querySelector('header .round').after(b); this.hud.el.querySelector('header').after(this.meter = h('<div class="meters"></div>')); this.count();
  }
  get far0() { return P.best.meters || 0; }
  count() { const m = Math.floor(this.dist); this.meter.innerHTML = `${icon('star')}${this.got} <b>${m} м</b>`; if (!this.run.topic && m > 60) { const was = this.old ??= this.far0; if (m > this.far0) P.best.meters = m; this.run.note = `Метров: ${m}. ${m > was && was ? 'Новый рекорд!' : `Рекорд: ${P.best.meters}`}`; } }
  // ——— Пауза и подсказки
  tick(dt) { if (!this.stopped) super.tick(dt); }
  halt(on) { if (on && (!this.hud || this.stopped || this.bowK !== null)) return; this.stopped = on; document.querySelector('.pause')?.remove(); if (!on) return; hush(); const e = h(`<div class="pause"><button class="btn gold">${icon('play')}<span>Продолжить</span></button></div>`); e.querySelector('button').onclick = () => { sfx.tap(); this.halt(false); this.speak(); }; document.getElementById('ui').append(e); }
  hint(kind) { document.querySelector('.swipe')?.remove(); this.shown = kind; if (!kind) return; const [way, text] = HINT[kind], [r, x, y] = TURN[way]; document.getElementById('ui').append(h(`<div class="swipe" style="--r:${r}deg;--x:${x};--y:${y}">${icon('play')}</div>`)); toast(text, 5000); say(text); }

  // ——— Места: куски дороги по 24 м, соседнее место строится заранее
  make(i, j) { const L = PLACES[i], T1 = this.made[i] ??= []; if (T1[j]) return; const G = [], g = join(b => L.build(b, j, G), b => G.forEach(q => q.r && b.light({ x: q.x + OFF, y: q.y, z: q.z + OFF, r: q.r, k: q.l, c: new T.Color(q.c) }))); for (const k of [j, j + 3]) { const o = new T.Mesh(g, propMat); o.receiveShadow = true; o.frustumCulled = false; o.visible = false; this.scene.add(o); const gl = new Glows(o, G); gl.size(this.h * this.eng.dpr); T1[k] = { o, gl }; } for (const n of Object.values(L.bars).flat()) this.kind(n); }
  kind(n) { return this.kinds[n] ??= { ...BARS[n], g: join(b => BARS[n].model().forEach(q => b.add(...q))) }; }
  go(i) {
    for (let j = 0; j < 3; j++) this.make(i, j); for (const t of this.tiles ?? []) t.o.visible = false; this.tiles = this.made[i]; this.tiles.forEach(t => { t.o.visible = true; }); const L = this.place = PLACES[i], u = this.track.u; u.kind.value = L.kind; ['s0', 's1', 'c0', 'c1'].forEach((k, j) => u[k].value.set(L.cols[j])); u.lamp.value.set(L.lamp); u.gap.value.forEach(g => g.set(-9, -9)); env.snow.value = L.snow; this.sea.visible = L.kind === 4; Object.assign(this.skies, { dim: L.dim, h: L.room ? .62 : .8, s: L.room ? .6 : 1.15 }); this.weather(1); this.castle.material.uniforms.c.value.copy(this.sky.material.uniforms.b.value).multiplyScalar(.5);
    this.folks.forEach(f => f.b.gone()); this.folks = L.folk.map((id, j) => { const b = this.guest(id, 0, 1); b.o.castShadow = false; b.cry = 'chime'; return { b, id, s: this.dist + 8 + j * 15, q: LR[j % 2], y: ['phoenix', 'dragonet', 'flyer', 'post', 'pixie', 'dom'].includes(id) ? 1.6 : 0 }; }); this.soonAt = bag('place', PLACES.length); [0, 1, 2].forEach(j => this.after(1.5 + j * 1.3, () => this.make(this.soonAt, j)));
  }
  async travel() { sfx.spell(1); await this.tween(.3, k => { this.flash = k; }); this.go(this.soonAt); toast(this.place.name); await this.tween(.7, k => { this.flash = 1 - k; }); }

  // ——— Что лежит на дороге
  get base() { const n = this.run.got; return P.grade ? Math.min(15.5, 10.4 + (this.run.topic ? this.run.step * .3 : 0) + n * .2) : Math.min(10, 7 + n * .12); }
  bar(what, s, lane, o) { const n = Array.isArray(what) ? pick(what) : what, b = this.kind(n); if (b.u) s += b.u * (s - this.dist) / this.base; this.items.push({ t: 'bar', b, s, x: lane * LANE, y: 0, k: 0, a: rnd(6), ...o }); }
  trail(s, lane, { arc = 0, y = .75, n = 7, step = 1.5 } = {}) { for (let i = 0; i < n; i++) { const u = (i / (n - 1) - .5) * 2; this.items.push({ t: 'star', s: s + (i - (n - 1) / 2) * step, x: lane * LANE, y: y + arc * (1 - u * u), k: 0, a: i * .4 }); } }
  row(s, hard) {
    const K = this.place.bars, [a, b, c] = shuffle([-1, 0, 1]), jump = this.base * .36, G = P.grade, lv = (this.run.topic ? this.run.step : 1 + this.run.got / 4) + this.laps * .3, L = ['dodge', 'jump', ...(G || lv > 3 ? ['slide'] : []), 'long', 'pad', ...(lv > 1.5 ? ['mix', 'roll'] : []), ...(this.place.gaps && G ? ['gap', 'gap'] : [])].filter(q => q !== this.last), how = this.last = pick(L);
    if (how === 'dodge') { this.bar(K.full, s, a); if (hard) this.bar(K.full, s, b); this.trail(s, c); }
    else if (how === 'jump') { [a, b, ...(hard && lv > 2 ? [c] : [])].forEach(l => this.bar(K.low, s, l)); this.trail(s, a, { arc: 1.5, step: jump / 3 }); }
    else if (how === 'slide') { [a, b, ...(hard && lv > 2 ? [c] : [])].forEach(l => this.bar(K.high, s, l)); this.trail(s, a, { y: .45 }); }
    else if (how === 'mix') { this.bar(K.full, s, a); this.bar(K.low, s, b); this.bar(K.high, s, c); this.trail(s, b, { arc: 1.5, step: jump / 3 }); this.trail(s, c, { y: .45, n: 5 }); }
    else if (how === 'roll') { this.bar(K.roll, s, a); this.bar(K.full, s, b); this.trail(s, c); }
    else if (how === 'pad') { this.items.push({ t: 'pad', s: s - 3, x: a * LANE, y: 0, k: 0, a: 0 }); this.bar(K.full, s + 2, a); this.bar(K.low, s + 1, b); this.trail(s + this.base * .52, a, { arc: 2.4, y: 1.7, n: 9, step: this.base * .115 }); }
    else if (how === 'gap') { this.gapAt = ((this.gapAt ?? 0) + 1) % 3; this.track.u.gap.value[this.gapAt].set(s - 1.6, s + 1.6); this.items.push({ t: 'gap', s, x: 0, y: 0, k: 1, d: 1.6 }); this.trail(s, a, { arc: 1.5, step: jump / 3 }); }
    else { const B0 = this.kind(K.long), m = s + B0.d + 2; this.bar(K.long, m, a); this.trail(m, a, { y: B0.top + .75, n: 6, step: 1.2 }); this.bar(K.low, s, b); if (hard) this.bar(K.full, m + 1, c); return m + B0.d; }
    return s;
  }
  stretch() {
    const v = this.base, gap = v * (P.grade ? 1.12 : 1.7); let s = this.dist + Math.max(30, v * 2.7); this.items = this.items.filter(i => i.s < s - 7 || (i.tag?.removeFromParent(), false)); this.tally = this.rushQ = null;
    if (this.teach.length) { const K = this.place.bars; for (const q of this.teach) { if (q === 'side') { this.bar(K.full, s, 0, { teach: q }); this.bar(K.full, s, -1); this.trail(s + 3, 1); } else { for (const l of [-1, 0, 1]) this.bar(q === 'up' ? K.low : K.high, s, l, l ? {} : { teach: q }); this.trail(s, 1, q === 'up' ? { arc: 1.5, step: v * .12 } : { y: .45 }); } s += v * 1.9; } this.teach = []; }
    else if (++this.laps % 3 === 0) return this.rush();
    else { const n = P.grade ? 5 : 3; for (let i = 0; i < n; i++) { s = this.row(s, P.grade && (i % 2 || this.run.got > 3)); if (i === 1 && Math.random() < .45) this.items.push({ t: 'gift', id: pick(Object.keys(GEM)), s: s + gap * .5, x: pick([-1, 0, 1]) * LANE, y: 1.1, k: 0, a: 0 }); s += gap; } }
    this.askAt = s - gap * .4;
  }
  // Сбор: лови на бегу только то, что просят
  rush() { const L = RUSH.filter(r => !r.kid === !!P.grade), R = L[bag('rush' + P.grade, L.length)], n = P.grade ? 9 : 6, gap = Math.max(8, this.base * .78); this.rushQ = R.say ?? R.q; this.hud.task(R.q, 'text'); say(this.rushQ); let s = this.dist + Math.max(34, this.base * 3.4); for (let i = 0; i < n; i++, s += gap) { const two = Math.random() < .3; shuffle([-1, 0, 1]).forEach((l, j) => { const ok = j < (two ? 2 : 1); this.items.push({ t: 'sym', s, x: l * LANE, y: 1.1, k: 0, a: j * 2, ok, v: ok ? R.ok() : R.no() }); }); } this.tally = { n, ok: 0, end: s - gap + 3 }; this.askAt = s + 4; }

  // ——— Ход урока
  show() { this.phase = 'go'; this.gates.forEach(g => g.tag.removeFromParent()); this.gates = []; this.hud.task(''); this.stretch(); }
  async speak() { if (this.phase === 'ask') return super.speak(); if (this.rushQ) say(this.rushQ); }
  ask(list, d) {
    const t = this.task, L = list ?? shuffle(t.opts), n = L.length, at = n === 3 ? [-1, 0, 1] : n === 2 ? LR : [0], s = this.dist + (d ?? Math.max(34, this.base * 3.3)); this.phase = 'ask'; this.sure = false; this.think = 0; this.choice = null; this.lock = false; this.rushQ = this.tally = null; if (!list) { this.hud.task(t.q, t.text ? 'text' : ''); if (this.gold) this.hud.golden(); this.style = bag('gate', 4); }
    this.gates.forEach(g => g.tag.removeFromParent()); this.gates = L.map((v, i) => { const len = String(v).length, tag = words(v, { size: [0, 1.35, 1.2, .92][len] ?? .7, edge: '#1c0f46', depth: false }); tag.userData.s = tag.scale.clone(); this.scene.add(tag); return { v, i, lane: at[i], x: at[i] * LANE, s, k: 0, open: 0, tag }; }); this.speak();
  }
  choose(g) { if (this.choice || this.phase !== 'ask' || this.lock || !this.gates.includes(g)) return; this.choice = g; this.was = this.lane = g.lane; sfx.whoosh(); sfx.tap(); }
  puff(x, y, z, cols, n = 6) { for (let i = 0; i < n; i++) { const e = pick(LR); this.sparks.add(x + e * rnd(.2, .7), y + rnd(-.1, .3), z + .2, { color: pick(cols), solid: .7, kind: SMOKE, size: rnd(.25, .6), grow: 1.2, vx: e * rnd(1.4, 4), vy: rnd(.2, 1.6), vz: rnd(0, 3), life: rnd(.35, .6), a: .45 }); } }
  splat(x, y, z, n = 26) { for (let i = 0; i < n; i++) this.sparks.add(x + rnd(-.4, .4), y + rnd(-.4, .4), z, { color: pick(INK), solid: .95, size: rnd(.16, .5), vx: rnd(-6, 6), vy: rnd(-1, 7), vz: rnd(-3, 3), grav: 13, life: rnd(.5, 1) }); }
  async pass(g) {
    const ok = g.v === this.task.a, run = this.run, p = V3(g.x, 1.3, -1), q = this.screen(p), alive = () => this.run === run && this.hud; this.phase = 'free'; this.lock = true; this.choice = null; const rest = this.gates.filter(o => o !== g).map(o => o.v);
    if (ok) {
      this.right(q.x, q.y); sfx.gate(); this.kick = 1; this.safe = 3; this.sparks.burst(p, 70, { color: [HUE[g.i], '#ffd24a', '#fff'], speed: 8, up: .2, kind: STAR, spin: 6, size: .5, grav: 2 }); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; this.sparks.add(p.x + Math.cos(a), p.y + Math.sin(a), p.z, { color: HUE[g.i], vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, vz: 2, size: .5, life: .8, drag: 2 }); } if (this.style === 3) for (let i = 0; i < 40; i++) this.sparks.add(g.x, .8, -1, { color: '#ffd24a', kind: STAR, size: .4, vx: rnd(-3, 3), vy: rnd(4, 10), vz: rnd(-6, 0), grav: 11, life: 1.4, spin: 6 });
      this.gates.forEach(o => { o.tag.visible = false; if (o !== g) o.gone = 1; }); this.rise(g.v); this.hero.play(pick(['Cheer', 'Jump_Full_Short']), { speed: 1.4 }); this.after(.3, () => this.pal.play('Cheer', { speed: 1.3 })); if (this.trap || this.near > 0) { this.fling = 1; this.near = 0; this.trap = false; sfx.boing(); toast('Клякса отстала! Села чинить тапок!'); }
      for (let i = 0; i < 5; i++) this.trail(this.dist + 22 + i * 13, [0, 1, 0, -1, 0][i], i % 2 ? { arc: 1.2 } : {}); this.wins++; if (this.wins % 2 === 0 && !run.done) this.after(.45, () => this.travel()); await this.wait(1.35); await this.wow(); if (alive()) this.next();
    } else {
      this.shake = .35; this.hero.play('Hit_A'); g.gone = 1; g.tag.visible = false; if (this.style === 1) { sfx.shut(); this.v = -13; this.stun = .5; } else { sfx.ink(); this.v *= .4; this.stun = .8; } this.splat(g.x, 1.2, -1, 60); this.blot.laugh = 1.4; sfx.giggle(); this.gates.forEach(o => { o.gone = 1; o.tag.visible = false; }); const lost = this.trap && !run.topic && P.grade; this.near = Math.max(this.near, 6);
      await this.wait(.7); if (lost) { this.phase = 'end'; this.hud.task(''); this.near = 99; this.blot.laugh = 3; await this.wrong({ auto: true }); if (alive()) this.exit(null); return; } await this.wrong({ auto: true }); if (alive()) this.ask(rest, 30);
    }
  }
  // Верный ответ вырастает и улетает вперёд
  rise(v) { const w = words(v, { size: String(v).length > 2 ? 1.3 : 2, color: '#fff3c0', edge: '#3a1c00', depth: false }), s = w.scale.clone(); this.scene.add(w); this.tween(1.5, k => { w.position.set(this.px * (1 - k), 2.6 + k * 2.4, -2 - k * 3); w.scale.copy(s).multiplyScalar(.6 + k); w.material.opacity = clamp((1 - k) * 3); this.sparks.add(w.position.x + rnd(-1, 1), w.position.y + rnd(-.6, .6), w.position.z, { color: pick(['#ffd24a', '#fff', ...HUE]), kind: STAR, size: .34, life: .8, vz: 5, spin: 4 }); }, line).then(() => w.removeFromParent()); }
  async wow() { const n = this.run.streak; if (!n || n % (P.grade ? 3 : 2) || this.run.done || !this.hud) return; this.odd = !this.odd; if (this.odd) return super.wow(); toast('Летим на мётлах! Держи шляпу!'); this.fly(6.2); await this.wait(6); }
  fly(sec) { this.flyT = sec; sfx.spell(0); sfx.whoosh(); const v = this.base * 1.2; for (let i = 0; i < sec * 6 - 6; i++) this.items.push({ t: 'star', s: this.dist + v * .9 + i * v / 6.2, x: Math.sin(i * .28) * LANE, y: 4.6 + Math.sin(i * .5) * .5, k: 0, a: i * .3, high: 1 }); }
  cheer() { this.sparks.fireworks(V3(0, 4, -5), 9, .24, this); }
  bow() { this.phase = 'end'; this.hint(); this.flyT = this.duck = this.near = 0; this.clear(); super.bow(); }

  // ——— Управление
  down(x, y) { this.touch = { x, y, x0: x, y0: y, t: this.t, n: 0 }; }
  move(x, y) { const g = this.touch; if (!g) return; const dx = x - g.x, dy = y - g.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return; Math.abs(dx) > Math.abs(dy) ? this.swipe(Math.sign(dx), 0) : this.swipe(0, -Math.sign(dy)); g.x = x; g.y = y; g.n++; }
  up(x, y) { const g = this.touch; this.touch = null; if (!g || g.n || this.phase === 'end' || Math.hypot(x - g.x0, y - g.y0) > 26) return; if (this.phase === 'ask') { const q = this.gates.map(o => { const a = this.screen(o.tag.position); return [Math.hypot(a.x - x, (a.y - y) * .6), o]; }).sort((a, b) => a[0] - b[0])[0]; if (q && q[0] < Math.max(52, this.w * .13)) return this.choose(q[1]); } if (this.poke(x, y)) return; const k = x / this.w; k < .34 ? this.swipe(-1, 0) : k > .66 ? this.swipe(1, 0) : this.swipe(0, 1); }
  swipe(x, y) {
    if (this.phase === 'end' || this.stopped || !this.hud) return; const T1 = this.shown; if (T1 && T1 !== (x ? 'side' : y > 0 ? 'up' : 'down') || T1 === 'side' && x < 0) return; if (T1) { this.hint(); this.lesson.teach = null; if (!this.items.some(i => i.teach)) { P.seen.run = 1; save(); } }
    if (x) { const l = clamp(this.lane + x, -1, 1); if (l === this.lane) return; this.was = this.lane; this.lane = l; sfx.hop(); if (this.phase === 'ask' && !this.lock) { this.sure = true; this.think = 0; } }
    else if (y > 0) { if (this.phase === 'ask' && !this.choice) { const g = this.gates.find(g => g.lane === this.lane) ?? (this.gates.length === 1 && this.gates[0]); if (g && g.s - this.dist < 30) return this.choose(g); } if (this.flyT > 0) return; if (this.stand) this.leap(JUMP); else this.again = this.t; }
    else if (this.flyT <= 0) { this.duck = .82; if (!this.stand) this.vy = -16; else sfx.whoosh(); }
  }
  leap(v) { this.vy = v; this.stand = false; this.duck = 0; this.hero.play('Jump_Full_Short', { speed: v > 12 ? 1.1 : 1.6 }); if (this.hero.shot) this.hero.shot.time = .2; sfx.hop(); this.pj = this.dist; this.puff(this.px, .1 + this.py, .2, this.place.snow ? ['#c8d2ec'] : ['#9a90a8'], 4); }

  // ——— Столкновения. Первый раз прощается, но Клякса подбирается ближе; второй раз подряд она догоняет
  harm() {
    if (this.safe > 0 || this.phase !== 'go') return; this.safe = 1.7; if (this.shield > 0) { this.shield = 0; sfx.pop(); this.sparks.burst(V3(this.px, this.py + 1, 0), 40, { color: ['#5ae0ff', '#fff', '#ff9ad0'], speed: 5, kind: STAR, spin: 4 }); return; }
    this.stun = .7; this.v *= .4; this.shake = .4; sfx.hit(); this.hero.play('Hit_A'); this.hero.face('wow', 1.4); for (let i = 0; i < 9; i++) this.sparks.add(this.px, this.py + 1.7, 0, { color: '#ffd24a', kind: STAR, size: .4, vx: Math.cos(i * .7) * 2.4, vy: rnd(.5, 2), vz: Math.sin(i * .7) * 2.4, life: .9, spin: 5, drag: 1 }); if (this.near > 0 && P.grade) return this.caught(); this.near = P.grade ? 9 : 5; this.blot.laugh = 1.2; this.after(.4, () => sfx.giggle()); if (!P.seen.blot) { P.seen.blot = 1; toast('Клякса рядом! Беги без ошибок, и она отстанет!', 3600); }
  }
  async caught() { const run = this.run; this.trap = true; this.near = 99; this.phase = 'free'; this.askAt = null; this.hud.task(''); for (const i of this.items) if (i.t !== 'star') { if (i.b && !i.b.big) i.hit = { t: 0, vx: rnd(-5, 5), vy: rnd(5, 9), vz: rnd(-6, 0) }; else i.gone = 1; } sfx.ink(); toast('Клякса догнала! Верный ответ спасёт!', 3200); this.praise = say('Клякса догнала! Верный ответ спасёт!'); await this.wait(1.3); if (this.run === run && this.hud) this.ask(null, 28); }
  floor(x, S, y) { let f = 0; this.wall = null; for (const i of this.items) { if (i.t === 'gap') { if (Math.abs(S - i.s) < i.d - .25) f = Math.min(f, -9); continue; } const b = i.b; if (!b?.top || i.gone || Math.abs(i.x - x) > 1.2) continue; const r = S - i.s + b.d, e = r >= 0 && r <= b.d * 2 ? b.top : r < 0 && r > -3.2 ? b.top * (1 + r / 3.2) : 0; if (!e) continue; if (e - y > .62) this.wall = i; else f = Math.max(f, e); } return f; }
  drive(dt, end) {
    const G0 = this.gates[0], left = G0 && !G0.gone && this.phase === 'ask' ? G0.s - this.dist : 1e9; let v = end ? 0 : this.base; if (this.phase === 'free') v *= this.flyT > 0 ? 1.2 : .85; if (this.choice) v = 20; else if (left < 1e8) v = Math.min(v, Math.max(0, (left - STOP) * 1.5)); if (this.stun > 0) { this.stun -= dt; v = Math.min(v, 5); } this.v = damp(this.v, v, this.choice || left < 26 ? 9 : end ? 5 : 2.6, dt); this.kick *= Math.exp(-dt * 1.3); this.dist += (this.v + this.kick * 9) * dt;
    for (const k of ['safe', 'cool', 'duck', 'mag', 'shield']) this[k] = Math.max(0, this[k] - dt); if (!this.trap && this.near > 0 && this.phase === 'go') this.near = Math.max(0, this.near - dt);
    if (this.phase === 'ask' && !this.choice && !this.lock) { this.think += dt; const g = this.gates.find(g => g.lane === this.lane), one = this.gates.length === 1; if ((this.sure && this.think > (P.grade ? .9 : 1.5) || one && this.think > 2) && left < 26 && (g || one)) this.choose(g ?? this.gates[0]); if (this.think > 5 && !this.nudge && left < 9) { this.nudge = 1; toast('Коснись верных ворот! Неверные нарисованы!'); } } if (this.choice && left < .4) this.pass(this.choice);
    if (this.phase === 'go' && this.askAt && this.dist > this.askAt) { this.askAt = null; this.nudge = 0; this.ask(); } if (this.tally && this.dist > this.tally.end) { const { ok, n } = this.tally; this.tally = this.rushQ = null; this.hud.task(''); toast(`Собрано: ${ok} из ${n}`); const c = Math.round(ok / 2) + (ok === n ? 4 : 0); if (c) coins(c, this.w / 2, this.h * .6); ok === n ? sfx.win() : sfx.good(); }
    this.px = damp(this.px, this.lane * LANE, 13, dt); const fly = this.flyT > 0, f = this.floor(this.px, this.dist, this.py);
    if (fly) { this.flyT -= dt; this.py = damp(this.py, 3.9 + Math.sin(this.t * 2) * .15, 3, dt); this.vy = 0; this.stand = false; this.safe = Math.max(this.safe, 1.4); }
    else { this.vy -= GRAV * dt; this.py += this.vy * dt; if (this.py <= f && this.vy <= 0 && f > -5) { if (!this.stand && this.vy < -5) { sfx.stone(); this.puff(this.px, f + .1, 0, this.place.snow ? ['#c8d2ec'] : ['#9a90a8']); if (this.t - (this.again ?? -9) < .16) { this.py = f; this.again = null; return this.leap(JUMP); } } this.py = f; this.vy = 0; this.stand = true; } else if (this.py - f > .06) this.stand = false; }
    if (this.wall && !this.cool && !fly) { this.cool = .45; if (this.was !== this.lane && Math.abs(this.lane * LANE - this.px) > .5) { this.lane = this.was; sfx.knock(); this.shake = .15; } else { this.py += .1; this.vy = Math.sqrt(2 * GRAV * (this.wall.b.top - this.py + .8)); this.stand = false; this.harm(); } }
    if (this.py < -1.4) { this.py = -1.3; this.vy = 13; sfx.boing(); this.puff(this.px, -1, 0, ['#fff', '#dcdcff'], 16); this.harm(); }
  }
  // Препятствия, звёздочки, буквы, подарки
  things(dt) {
    const S = this.stock, H = this.py + .75, px = this.px, t = this.t; let teach = null;
    for (const i of this.items) {
      if (i.b?.u && !i.hit && i.s - this.dist < 88) { i.s -= i.b.u * dt; i.a += dt * i.b.u / (i.b.roll ?? 1); if (i.b.cry && !i.cried && i.s - this.dist < 45) { i.cried = 1; sfx[i.b.cry](); } } const z = this.dist - i.s, b = i.b; if (z > (b?.d ?? 0) + 9 || i.gone && (i.k -= dt * 3) <= 0) { i.dead = 1; i.tag?.removeFromParent(); continue; } if (z < -86) continue; if (!i.gone) i.k = Math.min(1, i.k + dt * 2.2); const k = i.k < 1 ? Math.max(.01, back(i.k)) : 1;
      if (i.t === 'bar') {
        if (i.hit) { const q = i.hit; q.t += dt; if (q.t > 1.3) { i.dead = 1; continue; } S.put(b.g, i.x + q.vx * q.t, i.y + (b.roll ?? 0) + q.vy * q.t - 9 * q.t * q.t, z + q.vz * q.t, q.t * q.vx, Math.max(.01, 1 - q.t * .6), q.t * 7, b.lie ? Q : 0); continue; }
        const hop = b.roll && b.u ? Math.abs(Math.sin(i.a * .5)) * .12 : 0; S.put(b.g, i.x, (b.roll ?? 0) * k + hop, z, 0, k, b.roll ? i.a : 0, b.lie ? Q : 0); if (i.teach && !teach) teach = i;
        if (!b.top && this.phase === 'go' && this.flyT <= 0 && Math.abs(z) < b.d + .3 && Math.abs(i.x - px) < 1.25 && this.py < b.h - .2 && this.py + (this.duck > 0 ? .8 : 1.5) > (b.y ?? 0)) { if (!this.safe) this.harm(); if (b.big) { if (this.py < .4) { this.vy = 13.5; this.stand = false; } } else { i.hit = { t: 0, vx: (i.x - px + rnd(-1, 1)) * 4 + rnd(-2, 2), vy: rnd(5, 8), vz: -rnd(6, 11) }; this.puff(i.x, .8, z, this.place.snow ? ['#c8d2ec', '#b8a890'] : ['#a89a8a', '#6a6078'], 8); } }
      } else if (i.t === 'star') { if (z > 1.6) { i.dead = 1; continue; }
        if (this.mag > 0 && z > -12 || i.pull) { i.pull = 1; i.x = damp(i.x, px, 9, dt); i.y = damp(i.y, H, 9, dt); } S.put(this.starG, i.x, i.y + Math.sin(t * 3 + i.a) * .06, z, t * 3 + i.a, k, 0, 0, goldMat, false);
        if (Math.abs(z) < .8 && Math.abs(i.x - px) < 1 && Math.abs(i.y - H) < 1.05) { i.dead = 1; sfx.chime(this.bits % 10); this.got++; this.sparks.burst(V3(i.x, i.y, z), 7, { color: ['#ffd24a', '#fff'], speed: 3, kind: STAR, spin: 5, size: .26 }); if (++this.bits % 8 === 0) { const q = this.screen(V3(i.x, i.y, 0)); coins(1, q.x, q.y); } }
      } else if (i.t === 'sym') { if (z > 1.8) { i.dead = 1; i.tag?.removeFromParent(); continue; }
        const near = clamp((z + 38) / 8); if (near) { if (!i.tag) { i.tag = words(i.v, { size: String(i.v).length > 1 ? 1 : 1.25, edge: '#1c0f46', depth: false }); i.sz = i.tag.scale.clone(); this.scene.add(i.tag); } const y = i.y + Math.sin(t * 2.4 + i.a) * .1; this.curve(i.tag, i.x, y, z); i.tag.scale.copy(i.sz).multiplyScalar(k * clamp(-z / 24, 1, 1.7)); i.tag.material.opacity = Math.min(near, clamp((2 - z) / 2), i.k); } S.put(BALL, i.x, i.y + Math.sin(t * 2.4 + i.a) * .1, z, 0, .84 * k, 0, 0, film, false);
        if (!i.done && Math.abs(z) < .8 && Math.abs(i.x - px) < 1.05 && Math.abs(i.y - H) < 1.4) { i.done = i.dead = 1; i.tag?.removeFromParent(); for (const o of this.items) if (o.t === 'sym' && o.s === i.s && o !== i) { o.done = o.gone = 1; } const p = V3(i.x, i.y, z); sfx.pop(); if (i.ok) { if (this.tally) this.tally.ok++; sfx.chime(this.bits++ % 10); this.sparks.burst(p, 34, { color: ['#ffd24a', '#fff', '#8dff6a'], speed: 6, kind: STAR, spin: 5 }); this.flyUp(i.v, i.x, i.y); } else { sfx.ink2(); this.splat(i.x, i.y, z); this.shake = .12; this.hero.face('sad', .9); } }
      } else if (i.t === 'gift') {
        S.put(BALL, i.x, i.y, z, 0, .8 * k * (1 + Math.sin(t * 4) * .04), 0, 0, film, false); S.put(this.gem[i.id], i.x, i.y, z, t * 2, k * .9, i.id === 'broom' ? -.5 : 0, 0, clayMat, false); if (Math.random() < dt * 14) this.sparks.add(i.x + rnd(-.8, .8), i.y + rnd(-.8, .8), z, { color: '#fff2b0', kind: STAR, size: .3, life: .7, spin: 4 });
        if (Math.abs(z) < .8 && Math.abs(i.x - px) < 1.1 && Math.abs(i.y - H) < 1.5) { i.dead = 1; sfx.merge(); toast(TIP[i.id], 1800); this.sparks.burst(V3(i.x, i.y, z), 50, { color: ['#5ae0ff', '#fff', '#ff9ad0', '#ffd24a'], speed: 6, kind: STAR, spin: 5 }); if (i.id === 'broom') this.fly(5); else this[i.id === 'magnet' ? 'mag' : 'shield'] = i.id === 'magnet' ? 9 : 25; }
      } else if (i.t === 'pad') { i.a = Math.max(0, i.a - dt * 2.4); const q = 1 + Math.sin(i.a * 14) * i.a * .4; S.put(this.pad, i.x, 0, z, 0, [k / Math.sqrt(q), k * q, k / Math.sqrt(q)], 0, 0, inMat); if (!i.done && Math.abs(z) < .9 && Math.abs(i.x - px) < 1.1 && this.py < 1.3 && this.flyT <= 0) { i.done = 1; i.a = 1; this.leap(14.6); this.safe = Math.max(this.safe, .25); sfx.boing(); this.ring(i.x, .9, 0); } }
      else if (i.t === 'gap') for (const e of LR) for (const x of [-3, -1, 1, 3]) S.put(this.edge ??= clay([['ico', ['#4c4668', '#9a93b8'], 0, 0, 0, [.8, .34, .4]]], LOW), x + e * .3, -.12, z + e * 1.62, x + e, .9);
    }
    this.items = this.items.filter(i => !i.dead); if (teach && this.phase === 'go') { const d = teach.s - this.dist; if (d < this.v * { side: .72, up: .4, down: .5 }[teach.teach] && d > 0 && !this.shown) { if (teach.teach === 'side' && this.lane === 1) teach.teach = null; else if (this.stand) { this.lesson = teach; this.hint(teach.teach); } } } this.slow = damp(this.slow, this.shown ? .02 : 1, 14, Math.max(dt, .008));
  }
  ring(x, y, z, c = '#ffd98a') { for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; this.sparks.add(x, y, z, { color: c, vx: Math.cos(a) * 5, vz: Math.sin(a) * 5, vy: .5, size: .4, life: .6, drag: 2 }); } }
  flyUp(v, x, y) { const w = words(v, { size: 1.3, color: '#fff3c0', edge: '#3a1c00', depth: false }); this.scene.add(w); this.tween(.7, k => { w.position.set(x, y + k * 2.6, -k * 2); w.material.opacity = 1 - k * k; }).then(() => w.removeFromParent()); }
  // Надписи изгибаются вместе с дорогой: у спрайтов это делает не шейдер, а мы
  curve(o, x, y, z) { const c = this.cam, b = env.bend.value; A.set(x, y, z).applyMatrix4(c.matrixWorldInverse); const q = Math.max(0, -A.z - 9) ** 2; A.x += b.x * q; A.y += b.y * q; o.position.copy(A.applyMatrix4(c.matrixWorld)); }
  // Четыре вида ворот: портал, двери, пузырь, сундук
  portal(dt) {
    const S = this.stock, t = this.t, st = this.style; this.doors.forEach(o => { o.visible = false; });
    for (const g of this.gates) {
      const z = this.dist - g.s; if (g.gone) g.k = Math.max(0, g.k - dt * 3.4); else g.k = Math.min(1, g.k + dt * 2.4); if (!g.k || z > 9 || z < -90) { g.tag.visible = false; continue; } const k = Math.max(.01, back(g.k)), hot = this.choice === g || !this.choice && this.sure && this.lane === g.lane, u = 1 + (hot ? .08 : 0) + (z > -9 ? Math.sin(t * 3 + g.i * 2) * .02 : 0); g.open = damp(g.open, this.choice === g && g.v === this.task.a && z > -5 || this.phase === 'free' && !g.gone ? 1 : 0, 12, dt); let y = 1.2;
      if (st === 0) { S.put(geo('arch'), g.x, 0, z, 0, [.5 * k, .62 * k * u, .6 * k]); const d = this.doors[g.i]; d.visible = true; d.position.set(g.x, 0, z); d.scale.set(k, k * u * .95, 1); d.material.uniforms.k.value = hot ? 1.7 : 1; }
      else if (st === 1) { S.put(geo('arch_gate'), g.x, 0, z, 0, [.5 * k, .62 * k * u, .6 * k]); LR.forEach(e => S.put(geo('arch_gate/arch_gate_' + (e > 0 ? 'left' : 'right')), g.x + e * .75 * k, 0, z, e * g.open * 1.7, [.5 * k, .62 * k * u, .6 * k])); }
      else if (st === 2) { y = 1.35 + Math.sin(t * 1.7 + g.i * 2) * .12; S.put(BALL, g.x, y, z, 0, 1.06 * k * u, 0, 0, film, false); S.put(this.ped ??= clay([['cup', ['#4c4668', '#9a93b8'], 0, .08, 0, [.62, .18, .62]], ['ring', '#ffd86a', 0, .2, 0, [.5, .5, .3], [Q, 0, 0]]], LOW), g.x, 0, z, 0, k); }
      else { y = 1.75 + Math.sin(t * 1.7 + g.i * 2) * .06; S.put(geo('chest_gold'), g.x, 0, z, 0, 1.05 * k * u); S.put(geo('chest_gold/chest_gold_lid'), g.x, .62 * 1.05 * k * u, z - .4, 0, 1.05 * k * u, -.15 - g.open * 1.7); }
      this.curve(g.tag, g.x, y, z + .2); const far = clamp((-z + 7) / 17, 1, 2.6), wmax = 2.05 / g.tag.userData.s.x; g.tag.visible = !g.gone && this.phase === 'ask'; g.tag.scale.copy(g.tag.userData.s).multiplyScalar(Math.min(far, Math.max(1, wmax)) * k * (hot ? 1.14 : 1)); if (Math.random() < dt * (hot ? 30 : 5)) this.sparks.add(g.x + rnd(-1, 1), rnd(.1, 2.6), z + .3, { color: HUE[g.i], kind: STAR, size: .3, vy: .8, life: .8, spin: 4 });
    }
    if (this.gates.length === 2 && this.gates[0].k) { const g = this.gates[0], z = this.dist - g.s; if (z < 9) S.put(this.kind('statue').g, 0, 0, z, 0, Math.max(.01, g.k)); } if (this.gates.length && this.dist - this.gates[0].s > 9) { this.gates.forEach(g => g.tag.removeFromParent()); this.gates = []; }
  }
  // Герои, совёнок, Клякса и жители у дороги
  crew(dt, end) {
    const H = this.hero, D = this.pal, t = this.t, fly = this.flyT > 0, v = this.v + this.kick * 9, run = end ? v * .5 : Math.max(this.phase === 'ask' ? 3.4 : 0, Math.min(7.6, v * .62)), L = this.hist; if (fly !== this.air0) { this.air0 = fly; [H, D].forEach((o, i) => { fly ? o.root.add(this.brooms[i]) : this.brooms[i].removeFromParent(); o.gust = fly ? .6 : 0; }); if (!fly) { this.vy = -1; sfx.whoosh(); } } const duck = this.duck > 0 && !fly, lean = clamp((this.lane * LANE - this.px) * .24, -.5, .5);
    H.pose = fly || duck ? 'sit' : null; H.root.position.set(this.px, this.py - (duck ? .22 : 0), 0); H.root.scale.setScalar(H.L.scale); if (this.bowK === null) H.root.rotation.set(duck ? .62 : fly ? -.12 : -.06 * clamp(v / 12), Math.PI - lean, lean * (fly ? 1.2 : .5)); H.update(dt, fly || duck ? 0 : run); if (duck && this.stand && Math.random() < dt * 60) this.sparks.add(this.px + rnd(-.3, .3), this.py + .08, .3, { color: pick(['#ffd24a', '#ff9a3a', '#fff']), size: .3, vz: v * .5, vy: rnd(.5, 2.5), vx: rnd(-1.6, 1.6), grav: 6, life: .4 });
    // спутник повторяет путь героя чуть позже
    L.push([this.dist, this.px, this.py, duck, fly]); while (L.length > 2 && L[1][0] < this.dist - 1.7) L.shift(); const [, ax, ay, ad, af] = L[0], side = this.px > .5 ? -1 : this.px < -.5 ? 1 : this.sd > 0 ? 1 : -1; this.sd = damp(this.sd ?? 1, side, 3, dt); const x = ax + this.sd * (this.wide ? 1.1 : .85); D.pose = af || ad ? 'sit' : null; if (ay > .3 && !this.pj1 && !af && this.vy > 0) { this.pj1 = 1; D.play('Jump_Full_Short', { speed: 1.6 }); if (D.shot) D.shot.time = .2; } if (ay < .1) this.pj1 = 0; D.root.position.set(x, ay - (ad ? .22 : 0), end ? .5 : 1.6); D.root.scale.setScalar(D.L.scale); D.root.rotation.set(ad ? .62 : af ? -.12 : -.05 * clamp(v / 12), Math.PI - lean * .6, lean * .4); D.update(dt, af || ad ? 0 : run);
    if (this.film.visible = this.shield > 0 && (this.shield > 3 || Math.sin(t * 14) > -.3)) { this.film.position.set(this.px, this.py + .85, 0); this.film.scale.setScalar(1.15 + Math.sin(t * 5) * .04); } if (this.mag > 0) for (let i = 0; i < 2; i++) { const a = t * 9 + i * 3.14; this.sparks.add(this.px + Math.cos(a), this.py + .9 + Math.sin(a * .7) * .5, Math.sin(a), { color: '#ff6a5a', size: .3, life: .4, vz: 3 }); }
    if (!end && this.stand && v > 6 && (this.pd -= dt * v) < 0) { this.pd = 2.1; sfx.step(); if (!this.place.room) this.sparks.add(this.px + rnd(-.2, .2), this.py + .1, .3, { color: this.place.snow ? '#c8d2ec' : '#8a8078', solid: .7, kind: SMOKE, size: .28, grow: 1.1, vz: v * .3, vy: rnd(.4, 1.1), vx: rnd(-.8, .8), life: .4, a: .4 }); }
    const o = this.owl; o.root.position.set(damp(o.root.position.x, this.px * .6 + (this.px > 0 ? -1.7 : 1.7), 3, dt), 3.35 + this.py * .8 + Math.sin(t * 2.3) * .16, -1.2); o.root.rotation.set(.2, Math.PI + Math.sin(t) * .2, 0); o.root.scale.setScalar(.52); o.update(dt); if (Math.random() < dt * 9) this.sparks.add(o.root.position.x, o.root.position.y, -1, { color: '#ffd98a', kind: STAR, size: .2, vz: v * .4, life: .6, spin: 4 });
    const K = this.blot, bz = this.trap ? 1.9 : this.near > 0 ? 2.5 : 8.5; this.fling = Math.max(0, this.fling - dt * .8); this.bz = damp(this.bz, bz, this.near > 0 ? 3 : 1.5, dt); if (K.root.visible = this.bz < 7 || this.fling > 0) { K.root.position.x = damp(K.root.position.x, this.px - this.sd * (this.wide ? 1.8 : .95), 4, dt); K.root.rotation.set(0, this.sd * .5 + Math.sin(t * 2.1) * .5, Math.sin(t * 9) * .08); K.update(dt, .62); K.root.position.y += this.py * .6; K.root.position.z = this.bz; if (this.fling > 0) { const q = 1 - this.fling; K.root.position.y += Math.sin(q * 3.14) * 5; K.root.position.x += q * 6 * -this.sd; K.root.rotation.z = q * 14; } if (Math.random() < dt * 20) this.sparks.add(K.root.position.x + rnd(-.4, .4), .15, this.bz, { color: pick(INK), solid: .9, size: rnd(.2, .5), vz: v * .4, vy: rnd(0, 2), grav: 6, life: .5 }); }
    for (const f of this.folks) { let z = this.dist - f.s; if (z > 8) { f.s += 90 + rnd(8); f.q = pick(LR); f.b.cry = 'chime'; z = this.dist - f.s; } const b = f.b, q = b.o; q.visible = z > -80; if (!q.visible) continue; q.position.set(f.q * (this.place.kind === 2 ? 4.3 : this.place.kind === 4 && !f.y ? 3.95 : 5) , f.y ? f.y + Math.sin(t * 1.6 + f.s) * .3 : 0, z); q.rotation.set(0, z < -4 ? -f.q * .5 : -f.q * (.5 + (z + 4) * .2), b.spin ?? 0); b.wave = z > -22 ? .8 + .2 * Math.sin(t * 12) : 0; b.amp = f.y ? .8 : z > -22 ? .25 : 0; }
  }
  frame(dt0) {
    const end = this.phase === 'end', dt = dt0 * this.slow, t = this.t, w = this.wide; this.drive(dt, end); this.things(dt); this.portal(dt); this.stock.flush(); this.crew(dt, end); const v = this.v + this.kick * 9, d = this.dist; if (!end && this.hud && Math.floor(d) !== this.shownM) { this.shownM = Math.floor(d); this.count(); }
    // дорога и куски мира
    this.track.u.off.value = d; const n = Math.floor((d - (end ? 72 : 30)) / TILE); for (let j = 0; j < 6; j++) { const i = n + j; this.tiles[((i % 6) + 6) % 6].o.position.z = d - i * TILE; } env.bend.value.set(Math.sin(d * .006) * .0014, -.0012); this.sea.material.uniforms.off.value.y = -d; if (!this.place.room) this.fall(dt, A.set(0, 0, 0).clone(), Math.max(3, v)); this.look.ex = 1.1 + this.flash * this.flash * 7;
    this.lamp.position.set(this.px, this.py + 2.7, end ? -3.6 : 1.2); this.lamp.intensity = (end ? 7 : 9) + Math.sin(t * 9) * .7 + (this.flyT > 0 ? 5 : 0);
    // камера
    if (Math.random() < dt * (v - 9) * 3) { const a = rnd(6.28), r = rnd(4, 7); this.sparks.add(this.px + Math.cos(a) * r, 2.5 + Math.abs(Math.sin(a)) * r * .8, -30, { color: '#dfe8ff', size: .15, vz: v * 2.6, life: 1.3, a: .6 }); } if (this.kick > .1) for (let i = 0; i < 2; i++) this.sparks.add(this.px + rnd(-4, 4), rnd(.5, 5), -22, { color: pick(['#fff', '#ffe6a8', ...HUE]), kind: STAR, size: .4, vz: 46, life: .7, spin: 4 });
    if (this.bowK !== null) return; this.cx = damp(this.cx, this.px * .74, 8, dt0); this.cy = damp(this.cy ?? 0, this.py * .62, 6, dt0); this.cz = damp(this.cz, this.phase === 'ask' && this.v < 5 && !this.choice ? 1 : 0, 3, dt0); const c = this.cam, fov = (w ? 47 : 62) + this.kick * 12 + clamp((v - 10) / 8) * 4, up = this.cy; if (Math.abs(c.fov - fov) > .05) { c.fov = damp(c.fov, fov, 6, dt0); c.updateProjectionMatrix(); } c.position.set(this.cx, (w ? 3.9 : 4.6) + up - this.cz * .5, 7 - this.cz * .9); c.lookAt(this.cx * .94, (w ? .8 : 1.3) + up * .95, -7); c.rotateZ(clamp((this.lane * LANE - this.px) * -.022, -.05, .05));
  }
}
