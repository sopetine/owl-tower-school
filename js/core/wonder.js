// Чудеса: длинные представления поверх любой игры за несколько верных ответов подряд. Своя сцена и камера: по высоте экран идёт от -1 до 1, по ширине от -a до a.
// Добавить чудо = функция в ACTS: s = сцена чудес, o.answer = верный ответ, o.sky = сколько места сверху занято заданием.
import { T, Mode, rnd, int, pick, clamp, smooth, line, shuffle } from './engine.js';
import { Being } from './crowd.js';
import { Sparks, film, GLOW, STAR } from './fx.js';
import { clay } from './clay.js';
import { clayMat } from './assets.js';
import { Owl } from './owl.js';
import { owlStage } from './save.js';
import { bag } from './learn.js';
import { coins } from './ui.js';
import { sfx } from './sound.js';
const RAIN = ['#ff6b7a', '#ffb14a', '#ffe66a', '#7dff8a', '#5ae0ff', '#7a9bff', '#d98aff'], GOLD = ['#ffd24a', '#fff2b8', '#ffb03a'], FAR = 1 / Math.tan(20 * Math.PI / 180);
let giftG; const gift = c => { giftG ??= RAIN.map(a => clay([['box', a, 0, 0, 0, 1], ['box', '#fff6d8', 0, 0, 0, [.22, 1.03, 1.03]], ['box', '#fff6d8', 0, 0, 0, [1.03, 1.03, .22]], ['ring', '#fff6d8', .18, .62, 0, [.18, .14, .4], [0, .5, .5]], ['ring', '#fff6d8', -.18, .62, 0, [.18, .14, .4], [0, -.5, -.5]]])); return new T.Mesh(giftG[c % 7], clayMat); };
// Точки, из которых складывается буква, число или рисунок
function dots(text, step = 5) { const c = document.createElement('canvas'), W = c.width = 200, H = c.height = 120, g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; if (!text) { g.translate(W / 2, H / 2); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 24 : 58, a = i * .6283 - 1.571; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.resetTransform(); } let px = 104; if (text) do { g.font = `900 ${px}px Text, sans-serif`; px -= 6; } while (g.measureText(text).width > W - 8); g.textAlign = 'center'; g.textBaseline = 'middle'; if (text) g.fillText(text, W / 2, H / 2 + 5); const d = g.getImageData(0, 0, W, H).data, L = []; for (let y = 2; y < H; y += step) for (let x = 2; x < W; x += step) if (d[(y * W + x) * 4 + 3] > 128) L.push([(x - W / 2) / 60, (H / 2 - y) / 60]); return L; }
const heart = t => [16 * Math.sin(t) ** 3 / 17, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17];

const ACTS = {
  // Феникс пролетает петлёй и рассыпается золотыми перьями
  async phoenix(s) {
    const b = s.being('phoenix', { k: .3 }), a = s.a; sfx.fire(); s.after(1.1, () => sfx.fire()); const at = k => [(-1.25 + 2.3 * k) * a + Math.sin(k * 9) * .28, -.62 + k * .95 + Math.sin(k * 7) * .34]; let q = at(0);
    await s.tween(3.1, k => { const p = at(k); b.o.position.set(p[0], p[1], Math.sin(k * 6) * .3); b.o.rotation.set(0, Math.PI / 2 * Math.sign(p[0] - q[0] || 1) * .8, clamp((p[1] - q[1]) * 12, -.7, .7)); q = p; for (let i = 0; i < 3; i++) s.sparks.add(p[0] + rnd(-.06, .06), p[1] + rnd(-.05, .05), 0, { color: pick(['#ff7a2a', '#ffc24a', '#ff4a3a']), size: rnd(.08, .2), life: rnd(.7, 1.4), vy: -.12, vx: rnd(-.1, .1), kind: i ? GLOW : STAR, spin: 4 }); if (Math.random() < .08) sfx.flap(); }, line);
    b.gone(); s.boom(q[0], q[1], 90, GOLD, 1.5); sfx.win(); for (let i = 0; i < 60; i++) s.sparks.add(rnd(-a, a), rnd(1, 1.9), 0, { color: pick(GOLD), kind: STAR, size: rnd(.07, .14), life: 3.2, vy: rnd(-.8, -.45), vx: rnd(-.2, .2), spin: rnd(-3, 3) }); await s.wait(1.5);
  },
  // Светлый олень скачет, встаёт посередине и превращается в светлячков
  async deer(s) {
    const b = s.being('deer', { k: .5, y: -.75 }), a = s.a; b.amp = 1.1; b.o.rotation.y = 1.35; sfx.spell(2); const run = (x0, x1, d) => s.tween(d, k => { const y = -.78 + Math.abs(Math.sin(k * 9.4)) * .2; b.o.position.set(x0 + (x1 - x0) * k, y, 0); for (let i = 0; i < 3; i++) s.sparks.add(b.o.position.x + rnd(-.25, .2), y + rnd(0, .6), 0, { color: pick(['#a8e0ff', '#ffffff', '#6ab8ff']), size: rnd(.05, .13), life: rnd(.6, 1.3), kind: STAR, spin: 3, vy: rnd(-.1, .15) }); if (y < -.755) sfx.note(int(0, 7)); }, line);
    await run(-a - .4, .05, 1.7); b.amp = 0; b.look = -.9; sfx.neigh(); s.ringAt(.05, -.5, 40, '#bfe8ff'); await s.wait(.8); s.after(.1, () => sfx.merge()); for (let i = 0; i < 120; i++) s.sparks.add(rnd(-.2, .35), rnd(-.75, -.1), 0, { color: pick(['#cfeeff', '#fff', '#8ad0ff', '#fff3b0']), size: rnd(.05, .12), life: rnd(1.6, 3), vx: rnd(-.7, .7), vy: rnd(.1, .8), drag: .7, kind: i % 3 ? GLOW : STAR, spin: 3 }); b.gone(); await s.wait(1.8);
  },
  // Почтовые совы приносят подарки: каждый можно поймать касанием
  async owls(s) {
    const a = s.a; sfx.hoot(); s.after(1, () => sfx.hoot()); for (let i = 0; i < 6; i++) { const b = s.being('post', { k: .3 }), d = i * .42, y = .5 - (i % 3) * .2, dir = i % 2 ? -1 : 1; b.amp = .8; b.o.rotation.y = dir * 1.2; let g = gift(i); g.scale.setScalar(.13); b.o.position.x = 99; s.add(g); g.visible = false; let drop = false; s.after(d, () => { sfx.flap(); g.visible = true; s.tween(2.6, k => { b.o.position.set(dir * (-1.25 + 2.5 * k) * a, y + Math.sin(k * 6 + i) * .08, 0); if (!drop) g.position.set(b.o.position.x, b.o.position.y - .14, .1); if (k > .3 + i * .05 && !drop) { drop = true; s.catch(g, { v: [dir * .15, 0], g: .55, c: i }); } }, line).then(() => b.gone()); }); }
    await s.wait(6.2);
  },
  // Салют рисует в небе верный ответ
  async sign(s, { answer = '', sky }) {
    const L = dots(String(answer).toUpperCase().slice(0, 5), String(answer).length > 2 ? 4 : 5), k = Math.min(.8, s.a / 1.75), cy = .12 - sky * .2; for (const [x, d] of [[-.35, 0], [.35, .22], [0, .5]]) s.after(d, () => { sfx.fuse(); s.tween(.75, q => { for (let i = 0; i < 2; i++) s.sparks.add(x * s.a * (1 - q), -1 + (1 + cy) * q, 0, { color: pick(GOLD), size: .1, life: .5, vy: -.3, vx: rnd(-.05, .05) }); }, line).then(() => { sfx.crack(); s.boom(0, cy, 26, RAIN, 1.3); }); });
    await s.wait(1.32); s.shakeUp(); sfx.win(); for (const [x, y] of L) for (let i = 0; i < 2; i++) { const r = 4.5; s.sparks.add(0, cy, 0, { vx: x * k * r, vy: y * k * r, drag: r, color: pick(i ? GOLD : RAIN), kind: i ? STAR : GLOW, size: i ? .1 : .14, life: rnd(2.6, 3.4), spin: 2 }); } await s.wait(3.1);
  },
  // Звёздный вихрь сжимается в точку и взрывается
  async whirl(s) {
    sfx.whoosh(); s.after(.9, () => sfx.spell(1)); await s.tween(2.4, k => { for (let i = 0; i < 7; i++) { const r = (1 - k) * 1.5 + .06, an = k * 15 + i * .898, x = Math.cos(an) * r * Math.min(1.4, s.a), y = Math.sin(an) * r * .75; s.sparks.add(x, y - .05, 0, { color: RAIN[i], size: rnd(.07, .17) * (1.2 - k * .5), life: .75, vx: -y * 1.1, vy: x * .7, kind: i % 2 ? STAR : GLOW, spin: 4 }); } }, k => k * k);
    sfx.crack(); sfx.win(); s.shakeUp(); s.flash('#fff3d0'); s.boom(0, -.05, 160, RAIN, 2.6); for (let i = 0; i < 3; i++) s.after(i * .22, () => s.ringAt(0, -.05, 46, RAIN[i * 2])); await s.wait(1.9);
  },
  // Шляпы танцуют и поют
  async hats(s) {
    const n = s.a > 1 ? 7 : 5, H = Array.from({ length: n }, (_, i) => { const b = s.being('cap', { k: .42, x: (i - (n - 1) / 2) * s.a * 1.7 / n, y: -1.8 }); s.touchy(b, () => { b.jump = 1; sfx.giggle(); }); return b; }); s.tween(.5, k => H.forEach((b, i) => { b.y0 = -1.8 + .95 * smooth(clamp(k * 1.6 - i * .08)); }));
    H.forEach(b => { b.jump = 0; b.y0 = -1.8; b.tick = dt => { b.jump = Math.max(0, b.jump - dt * 2.1); b.o.position.y = b.y0 + Math.sin(b.jump * 3.14) * .42; b.o.rotation.z = Math.sin(b.jump * 6.28) * .3; }; }); const hop = (i, note) => { const b = H[((i % n) + n) % n]; b.jump = 1; sfx.note(note); s.sparks.add(b.o.position.x, b.o.position.y + .3, 0, { color: RAIN[note % 7], kind: STAR, size: .2, life: 1, vy: .5, spin: 3 }); };
    [0, 2, 4, 5, 4, 2, 4, 0, 2, 4, 5, 7].forEach((q, j) => s.after(.6 + j * .23, () => hop(j < 6 ? j : 11 - j, q))); await s.wait(3.6); H.forEach(b => { b.jump = 1; s.boom(b.o.position.x, b.y0 + .5, 14, RAIN, .9); }); sfx.good(); await s.wait(.7); await s.tween(.5, k => H.forEach(b => { b.y0 = -.85 - k; }));
  },
  // Мыльные пузыри: лопай касанием
  async bubbles(s) {
    const n = 13, o = new T.InstancedMesh(new T.SphereGeometry(1, 24, 16), film, n), L = Array.from({ length: n }, (_, i) => ({ x: rnd(-.85, .85) * s.a, y: -1.3 - i * .17, r: rnd(.1, .2), p: rnd(6), v: rnd(.42, .6), i })); o.frustumCulled = false; s.add(o); const M = new T.Matrix4(); let got = 0; const pop = b => { b.r = 0; sfx.pop(); sfx.note(got % 8); s.boom(b.x, b.y, 16, RAIN, .8); if (++got % 3 === 0) { const [x, y] = s.at(b.x, b.y); coins(1, x, y); } };
    s.taps.push((x, y) => { const b = L.find(b => b.r && Math.hypot(b.x - x, b.y - y) < b.r + .06); if (b) pop(b); return !!b; }); sfx.bubble(); s.ticks.push(dt => { L.forEach((b, i) => { b.y += b.v * dt; b.x += Math.sin(s.t * 1.6 + b.p) * dt * .08; if (b.r && b.y > 1.25) b.r = 0; o.setMatrixAt(i, M.makeScale(b.r, b.r * (1 + Math.sin(s.t * 5 + b.p) * .04), b.r).setPosition(b.x, b.y, 0)); }); o.instanceMatrix.needsUpdate = true; }); await s.wait(4.6); for (const b of L) if (b.r) { pop(b); await s.wait(.09); } await s.wait(.6);
  },
  // Звездопад: там, где упала звезда, распускается цветок света
  async comets(s) {
    for (let i = 0; i < 9; i++) s.after(i * .3, () => { const x1 = rnd(-.8, .8) * s.a, y1 = rnd(-.85, -.45), x0 = x1 + .9, y0 = 1.2; sfx.whoosh(); s.tween(.8, k => { const x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k; for (let j = 0; j < 3; j++) s.sparks.add(x + rnd(-.02, .02), y + rnd(-.02, .02), 0, { color: RAIN[i % 7], k: 1.1, size: j ? .1 : .17, life: rnd(.4, .9), kind: j ? GLOW : STAR, spin: 4 }); }, k => k * k).then(() => { sfx.note(i); sfx.chime(i); for (let q = 0; q < 24; q++) { const an = q / 24 * 6.283, r = 1 + .5 * Math.cos(an * 5); s.sparks.add(x1, y1, 0, { vx: Math.cos(an) * r * .9, vy: Math.sin(an) * r * .9, drag: 4, color: RAIN[i % 7], size: .13, life: rnd(1.4, 2), kind: STAR, spin: 2 }); } }); }); await s.wait(4.9);
  },
  // Хор привидений поёт и пугает в шутку
  async ghosts(s) {
    const G = ['lady', 'sir', 'lady'].map((id, i) => { const b = s.being(id, { k: .52, x: (i - 1) * Math.min(.72, s.a * .62), y: -2.2 }); b.i = i; b.y0 = -2.2; b.tick = () => { b.o.position.y = b.y0 + Math.sin(s.t * 2.4 + i * 2) * .06; b.o.rotation.z = Math.sin(s.t * 2 + i) * .13; }; s.touchy(b, () => { sfx.giggle(); s.boom(b.o.position.x, b.y0 + .5, 12, ['#cfe0ff', '#fff'], .8); }); return b; });
    s.tween(.9, k => G.forEach(b => { b.y0 = -2.2 + 1.35 * k; })); for (let i = 0; i < 7; i++) s.after(.8 + i * .33, () => { sfx.note([0, 2, 4, 2, 4, 5, 4][i]); const b = G[i % 3]; s.sparks.add(b.o.position.x, b.y0 + .8, 0, { color: '#cfe0ff', kind: STAR, size: .16, vy: .4, life: 1, spin: 3 }); }); await s.wait(3.3); sfx.boo(); s.flash('#8ab0ff'); await s.tween(.5, k => G.forEach(b => { b.o.scale.setScalar(.52 * (1 + k * 1.1)); b.o.position.z = k * .8; })); sfx.giggle(); G.forEach(b => { s.boom(b.o.position.x, b.y0 + .6, 40, ['#cfe0ff', '#fff', '#9ab8ff'], 1.4); b.gone(); }); await s.wait(1);
  },
  // Парад жителей с маршем
  async parade(s) {
    const L = shuffle(['cat', 'gnome', 'toad', 'pawn', 'frost', 'cap', 'dom', 'dragonet', 'goblin', 'spider', 'horse', 'troll']).slice(0, 7), a = s.a, K = { troll: .24, horse: .3, pawn: .32, cat: .42, gnome: .5, frost: .32, spider: .4, dragonet: .42 }; L.forEach((id, i) => { const b = s.being(id, { k: K[id] ?? .36, x: -a - .3 - i * .36, y: -.97 }); b.o.rotation.y = 1.15; b.amp = 1; b.f = 11; b.tick = dt => { b.o.position.x += dt * (a * 2 + 2.6) / 5.6; b.o.position.y = -.97 + Math.abs(Math.sin(s.t * 6 + i)) * .07; }; s.touchy(b, () => { b.o.rotation.y += 6.283; s.tween(.6, k => { b.o.rotation.y = 1.15 + 6.283 * (1 - k); }); sfx.boing(); s.boom(b.o.position.x, -.6, 14, RAIN, .9); }); return b; }); const tune = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0]; tune.forEach((q, i) => s.after(.3 + i * .36, () => { sfx.note(q); if (i % 2 === 0) sfx.step(); }));
    for (let i = 0; i < 34; i++) s.after(i * .15, () => s.sparks.add(rnd(-a, a), 1.1, 0, { color: pick(RAIN), solid: 1, kind: STAR, size: .08, vy: -.6, vx: rnd(-.2, .2), life: 3, spin: 5 })); await s.wait(5.7);
  },
  // Дракон заглядывает в экран и чихает цветным огнём
  async dragon(s) {
    const a = s.a, b = s.being('dragon', { k: .46, x: a + 1.2, y: -.9 }), at = a - Math.min(.35, a * .3); b.f = 2; b.o.rotation.y = -1.05; await s.tween(.8, k => { b.o.position.x = a + 1.2 + (at - a - 1.2) * k; }); sfx.croak(); b.look = .5; await s.wait(.55); sfx.roar(); b.wave = 1; s.shakeUp();
    await s.tween(1.9, k => { const y = b.o.position.y + .76; for (let i = 0; i < (a > 1 ? 4 : 2); i++) s.sparks.add(b.o.position.x - .55, y + rnd(-.05, .05), .1, { vx: -rnd(1.1, 2.4) * Math.max(.7, a), vy: rnd(-.35, .5), drag: .6, color: k < .35 ? pick(['#ff7a2a', '#ffc24a', '#fff3a0']) : pick(RAIN), size: rnd(.08, .2) * (a > 1 ? 1 : .7), k: a > 1 ? 1.1 : .75, life: rnd(.8, 1.5), kind: i % 3 ? GLOW : STAR, spin: 3, grow: .7 }); if (Math.random() < .2) sfx.chime(int(0, 9)); }, line); b.wave = 0; sfx.giggle(); s.boom(-.2, 0, 60, RAIN, 1.8); await s.wait(.7); await s.tween(.7, k => { b.o.position.x = at + k * 1.8; });
  },
  // Летучие ключи и книги складываются в сердце
  async keys(s) {
    const n = 16, k0 = Math.min(.78, s.a * .8), B = Array.from({ length: n }, (_, i) => { const b = s.being(i % 4 ? 'key' : 'tome', { k: i % 4 ? .26 : .22 }); b.amp = .7; const from = [rnd(-1.4, 1.4) * s.a, pick([-1.4, 1.4])]; b.tick = () => { const p = clamp((s.t - t0) / 1.3 - i * .02), out = clamp((s.t - t0 - 3.9) / .8), q = heart(i / n * 6.283 + (s.t - t0) * .9), e = smooth(p) * (1 - smooth(out)); b.o.position.set((from[0] * (1 - e) + q[0] * k0 * e) * (1 + out * .6), from[1] * (1 - e) + (q[1] * k0 - .06) * e, 0); b.o.rotation.y = Math.sin(s.t * 2 + i) * .6; if (Math.random() < .12) s.sparks.add(b.o.position.x, b.o.position.y, 0, { color: pick(GOLD), kind: STAR, size: .08, life: .9, vy: -.15, spin: 3 }); }; return b; }), t0 = s.t; sfx.whoosh(); s.after(1.3, () => { sfx.merge(); s.ringAt(0, 0, 40, '#ff9ad0'); }); s.after(2.5, () => { sfx.chime(6); s.boom(0, 0, 40, ['#ff9ad0', '#fff', '#ffd24a'], 1.2); }); s.after(3.9, () => sfx.whoosh()); await s.wait(4.8); B.forEach(b => b.gone());
  },
  // Уголёк прилетает издалека прямо в экран
  async owl(s) {
    const w = new Owl(Math.max(1, owlStage()), { fly: true }), r = w.root; s.add(r); w.flap = 1; s.ticks.push(dt => w.update(dt)); sfx.hoot(); await s.tween(1.8, k => { r.position.set(Math.sin(k * 9) * (1 - k) * 1.6 * s.a, .9 * (1 - k) - .45, -14 * (1 - k) + .2); r.rotation.set(0, Math.cos(k * 9) * (1 - k), Math.sin(k * 9) * .3 * (1 - k)); r.scale.setScalar(.72); if (Math.random() < .5) s.sparks.add(r.position.x, r.position.y, r.position.z, { color: pick(GOLD), size: .2, life: 1, kind: STAR, spin: 3 }); }); sfx.boing(); s.shakeUp(); s.boom(0, 0, 70, RAIN, 1.7); await s.tween(1.5, k => { r.position.y = -.45 + Math.abs(Math.sin(k * 9.4)) * .12; r.rotation.z = Math.sin(k * 12.6) * .16; }); sfx.hoot(); sfx.whoosh(); await s.tween(.8, k => { r.position.set(k * 1.7 * s.a, -.45 + k * 1.6, .2 + k); r.rotation.z = -k * .8; });
  },
};
const NAMES = Object.keys(ACTS);

class Show extends Mode {
  constructor() { super(40); this.cam.position.z = FAR; const s = this.scene; s.add(new T.HemisphereLight('#cfd8ff', '#6a5080', 1.7)); const l = new T.DirectionalLight('#fff0d8', 2.2); l.position.set(-1, 2, 3); s.add(l); this.sparks = new Sparks(s, 1100); this.root = new T.Group(); s.add(this.root); this.veil = new T.Mesh(new T.PlaneGeometry(9, 5), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: T.AdditiveBlending })); this.veil.position.z = -.5; s.add(this.veil); this.hot = 0; this.reset(); }
  reset() { this.jobs = []; this.kin?.forEach(b => b.free()); this.kin = []; this.root.clear(); this.ticks = []; this.taps = []; this.falling = []; this.busy = false; this.veil.material.opacity = 0; }
  frameUp(w, h) { this.a = w / h; this.cam.aspect = this.a; }
  get on() { return this.busy || this.hot > 0; }
  add(o) { this.root.add(o); return o; }
  being(id, { k = .4, x = 0, y = 0, z = 0 } = {}) { const b = new Being(id); b.o.castShadow = false; b.o.scale.setScalar(k); b.o.position.set(x, y, z); this.add(b.o); const f = dt => { b.update(dt); b.tick?.(dt); }; this.ticks.push(f); b.gone = () => { this.root.remove(b.o); this.ticks = this.ticks.filter(q => q !== f); b.free(); }; this.kin.push(b); return b; }
  // Касание жителя: он отвечает
  touchy(b, f) { this.taps.push((x, y) => { const p = b.o.position; if (!b.o.parent || Math.abs(p.x - x) > .22 || y < p.y - .05 || y > p.y + .75) return false; f(); return true; }); }
  // Падающий подарок: поймать касанием или рассыпается сам
  catch(o, { v: [vx, vy], g, c }) { const q = { o, vx, vy, g, c, r: rnd(-2, 2) }; this.falling.push(q); }
  boom(x, y, n, color, speed) { for (let i = 0; i < n; i++) { const a = rnd(6.283), v = speed * Math.sqrt(rnd(.05, 1)); this.sparks.add(x, y, 0, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 1.8, grav: .35, color: Array.isArray(color) ? pick(color) : color, size: rnd(.05, .15), life: rnd(.7, 1.7), kind: i % 2 ? STAR : GLOW, spin: 3 }); } }
  ringAt(x, y, n, color) { for (let i = 0; i < n; i++) { const a = i / n * 6.283; this.sparks.add(x, y, 0, { vx: Math.cos(a) * 1.7, vy: Math.sin(a) * 1.7, drag: 1.5, color, size: .12, life: 1.1 }); } }
  flash(c) { const m = this.veil.material; m.color.set(c); this.tween(.7, k => { m.opacity = (1 - k) * .55; }); }
  shakeUp() { if (this.host) this.host.shake = .12; }
  at(x, y) { return [(x / this.a + 1) / 2 * this.w, (1 - y) / 2 * this.h]; }
  // Искры от любого касания; true = касание поймало предмет чуда
  touch(px, py) {
    const x = (px / this.w * 2 - 1) * this.a, y = 1 - py / this.h * 2; this.hot = 1.4; for (let i = 0; i < 9; i++) { const a = i * .698 + rnd(.3), v = rnd(.12, .5); this.sparks.add(x, y, .1, { vx: Math.cos(a) * v, vy: Math.sin(a) * v + .1, drag: 2, grav: .5, color: pick(RAIN), size: rnd(.03, .09), life: rnd(.4, .9), kind: STAR, spin: 4 }); }
    const g = this.falling.find(q => Math.hypot(q.o.position.x - x, q.o.position.y - y) < .2); if (g) { this.open(g, true); return true; } return this.taps.some(f => f(x, y));
  }
  open(q, mine) { this.falling.splice(this.falling.indexOf(q), 1); const p = q.o.position; this.root.remove(q.o); this.boom(p.x, p.y, mine ? 40 : 16, mine ? [RAIN[q.c % 7], '#fff', '#ffd24a'] : RAIN, mine ? 1.2 : .7); if (mine) { sfx.pop(); sfx.chime(q.c); const [x, y] = this.at(p.x, p.y); coins(2, x, y); } else sfx.plop(); }
  update(dt) { this.hot -= dt; for (const f of [...this.ticks]) f(dt); for (const q of [...this.falling]) { q.vy -= q.g * dt; const p = q.o.position; p.x += q.vx * dt; p.y += Math.max(q.vy, -.55) * dt; q.o.rotation.y += q.r * dt; q.o.rotation.z = Math.sin(this.t * 3 + q.c) * .25; if (p.y < -.93) this.open(q); } this.sparks.update(dt, this.h * (this.host?.eng.dpr ?? 1)); }
  // Одно представление. Следующее не повторится, пока не пройдут остальные
  async play(o = {}, name = NAMES[bag('wonder', NAMES.length)]) { this.reset(); this.busy = true; await ACTS[name](this, { sky: .3, ...o }); this.reset(); this.hot = 2.5; }
}
let one; export const show = host => { one ??= new Show(); one.host = host; one.size(host.w, host.h); return one; };
export const WONDERS = NAMES;
