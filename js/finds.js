// Находки: лежат по всему миру и сами появляются то тут, то там. Новая находка = запись в FINDS.
import { RU } from './data/english.js';
import { road, LEN, HALF, spotOn, zoneAt } from './ring.js';
import { TREATS } from './data/treats.js';
import { T, V3, rnd, pick, clamp, back } from './core/engine.js';
import { clay, LOW } from './core/clay.js';
import { clayMat, shinyMat } from './core/assets.js';
import { STAR, GLOW, words } from './core/fx.js';
import { SOUVENIRS } from './data/tbilisi.js';
import { PROPS } from './data/circus.js';
import { SHELLS } from './data/antalya.js';
import { GOODIES } from './data/dacha.js';
import { GEMS } from './data/kubo.js';
import { landAt, LANDS } from './far.js';
import { SIZE, EDGE, gap, wrap, gapZ, wrapZ } from './core/round.js';
import { sfx } from './core/sound.js';
const Q = Math.PI / 2, LR = [-1, 1];
// w = как часто встречается, n = монет, act = что случится
const FINDS = {
  coin: { w: 30, n: 1, shiny: 1, c: '#ffd24a', parts: [['tube', ['#c98a1e', '#ffe07a'], 0, 0, 0, [.3, .08, .3], [Q, 0, 0]], ['star', '#fff2b0', 0, 0, .04, .15]] },
  star: { w: 14, n: 1, shiny: 1, c: '#fff0a0', parts: [['star', ['#ff9d1e', '#fff0a0'], 0, 0, 0, .34]] },
  candy: { w: 12, n: 1, c: '#ff8aa8', parts: [['ball', ['#c8324a', '#ff8aa0'], 0, 0, 0, .2], ...LR.map(s => ['cone', '#ffd0dc', s * .3, 0, 0, [.15, .22, .15], [0, 0, s * Q]])] },
  gem: { w: 10, n: 2, shiny: 1, c: '#8fd8ff', parts: [['gem', ['#4a8ad8', '#c8f0ff'], 0, 0, 0, [.22, .36, .22]]] },
  feather: { w: 7, n: 1, c: '#ffffff', parts: [['ball', ['#b8c8e8', '#ffffff'], 0, .06, 0, [.11, .42, .03], [0, 0, .3]], ['tube', '#8a7a5a', .11, -.36, 0, [.014, .3, .014], [0, 0, .3]]], act: Y => Y.leap(2.6) },
  scroll: { w: 9, n: 1, c: '#ffe6b0', parts: [['tube', ['#c9a86a', '#f6e6bc'], 0, 0, 0, [.12, .56, .12], [0, 0, 1.2]], ['ring', '#c23a3a', 0, 0, 0, [.13, .13, .4], [1.2, Q, 0]]], act: (Y, p) => { [...RU() ? 'АБВГДЕЖЗ' : 'ABCDEFGH'].sort(() => rnd() - .5).slice(0, 7).forEach((l, i) => { const o = words(l, { size: .8, color: pick(['#ffe07a', '#9fe0ff', '#ffb0d0', '#b8ffb0']), edge: '#2a1c4a' }), a = i / 7 * 6.28; Y.scene.add(o); Y.tween(1.9, k => { o.position.set(p.x + Math.sin(a + k * 2.4) * (.4 + k * 2), 1.1 + k * 2.6, p.z + Math.cos(a + k * 2.4) * (.4 + k * 2)); o.material.opacity = Math.min(1, 3 - k * 3); }).then(() => Y.scene.remove(o)); }); } },
  gift: { w: 7, n: 3, c: '#ff8a9a', parts: [['box', '#b03a4a', 0, 0, 0, .46], ['box', '#f2dca8', 0, 0, 0, [.1, .47, .47]], ['box', '#f2dca8', 0, 0, 0, [.47, .47, .1]], ['ring', '#f2dca8', .08, .27, 0, [.08, .06, .3], [0, .5, .5]], ['ring', '#f2dca8', -.08, .27, 0, [.08, .06, .3], [0, -.5, -.5]]], act: (Y, p) => { for (let i = 0; i < 70; i++) Y.sparks.add(p.x, 1, p.z, { color: pick(['#ff5a7a', '#ffd24a', '#5ad8ff', '#8dff7a', '#c88aff']), solid: 1, kind: GLOW, size: .16, life: rnd(1.4, 2.8), vx: rnd(-3, 3), vy: rnd(3, 7), vz: rnd(-3, 3), grav: 5, drag: 1.4 }); } },
  frog: { w: 6, n: 4, hop: 1, c: '#a8713e', parts: [['ball', ['#3a2016', '#7a4a2c'], 0, 0, 0, [.24, .19, .28]], ...LR.flatMap(s => [['ball', '#8a5836', s * .12, .19, .12, .075], ['ball', '#ffe6b0', s * .13, .21, .18, .032], ['ball', '#4a2a1a', s * .22, -.08, -.08, [.1, .09, .2]]])] },
  wing: { w: 2, n: 10, fly: 1, shiny: 1, c: '#ffe07a', parts: [['ball', ['#c98a1e', '#ffe58a'], 0, 0, 0, .2], ...LR.flatMap(s => [0, 1, 2].map(i => ['ball', ['#cfe0ff', '#ffffff'], s * (.3 + i * .14), .06 + i * .05, 0, [.17, .03, .1 - i * .02], [0, 0, s * .3]]))] },
  potion: { w: 13, n: 0, shiny: 1, c: '#c88aff', charm: 1, parts: [['ball', ['#7a3cd8', '#e0b0ff'], 0, -.06, 0, .25], ['tube', '#e6f2ff', 0, .22, 0, [.08, .22, .08]], ['ring', '#f6faff', 0, .32, 0, [.09, .09, .3], [Q, 0, 0]], ['tube', '#9a6a3a', 0, .38, 0, [.06, .12, .06]], ['ball', '#ffffff', -.1, .04, .19, .045]] },
};
Object.assign(FINDS, TREATS, SOUVENIRS, PROPS, SHELLS, GOODIES, GEMS);
// Зелья меняют героя на несколько секунд
export const CHARMS = { grow: ['Зелье роста', '#8dff7a'], tiny: ['Зелье крошки', '#ffb0e0'], fast: ['Зелье скорости', '#ffe04a'], rainbow: ['Радужное зелье', '#ff8ad8'], hop: ['Прыгучее зелье', '#6affc8'], magnet: ['Зелье притяжения', '#6ab8ff'], light: ['Зелье сияния', '#fff0b0'] };
const bag = z => Object.entries(FINDS).filter(([, f]) => f.z === z).flatMap(([k, f]) => Array(f.w).fill(k)), BAG = bag(undefined), BAGS = [0, 1, 2, 3, 4, 5, ...LANDS.map((_, i) => 6 + i)].map(bag);
const local = (kind, x, z) => landAt(x, z) ? pick(BAGS[6 + LANDS.indexOf(landAt(x, z))]) : z < EDGE ? pick(BAGS[zoneAt(spotOn(x, z).s)]) : FINDS[kind]?.z === undefined && FINDS[kind] ? kind : pick(BAG); // на севере всё своё
export class Finds {
  constructor(Y) { this.Y = Y; this.list = []; this.way = 0; for (const f of Object.values(FINDS)) f.geo = clay(f.parts, LOW); for (let i = 0; i < 210; i++) { const x = rnd(EDGE, EDGE + SIZE), z = rnd(EDGE, EDGE + SIZE); if (Y.free(x, z)) this.put(pick(BAG), x, z, false); } for (let i = 0; i < 190; i++) { const p = road(rnd(LEN), pick([-1, 1]) * (i % 5 ? rnd(HALF + 1, HALF + 15) : rnd(HALF))); if (Y.free(p.x, p.z)) this.put(pick(BAG), wrap(p.x), wrapZ(p.z), false); } for (const { box: [a, b, c, d] } of LANDS) for (let i = 0; i < 170; i++) { const x = rnd(a, c), z = rnd(b, d); if (Y.free(x, z)) this.put(pick(BAG), x, z, false); } }
  put(kind, x, z, fresh = true, y = 0) { x = wrap(x); z = wrapZ(z); kind = local(kind, x, z); const f = FINDS[kind], o = new T.Mesh(f.geo, f.shiny ? shinyMat : clayMat); o.position.set(x, .8, z); o.castShadow = true; this.Y.scene.add(o); const q = { kind, f, o, x, z, y, t: fresh ? 0 : 9, a: rnd(6.28), hop: 0 }; this.list.push(q); if (fresh) { sfx.pop(); this.Y.sparks.burst(V3(x, .8, z), 16, { color: [f.c, '#fff'], speed: 2.2, kind: STAR, spin: 4 }); } return q; }
  // Впереди героя появляется что-нибудь новое. Стоит герой на месте = ничего не появляется; рядом лежит не больше MANY
  near(p, a0, r0 = 6, r1 = 11) { for (let i = 0; i < 12; i++) { const a = a0 + rnd(-1, 1), r = rnd(r0, r1), x = wrap(p.x + Math.sin(a) * r), z = wrapZ(p.z + Math.cos(a) * r); if (this.Y.free(x, z)) { this.put(pick(BAG), x, z).life = 40; return; } } }
  update(dt, t, p, pal, go) {
    const Y = this.Y, MANY = 6; if ((this.way += go.v * dt) > 16) { this.way = 0; if (this.list.filter(q => Math.hypot(gap(q.x - p.x), gapZ(q.z - p.z)) < 13).length < MANY) this.near(p, go.a); }
    for (const q of [...this.list]) {
      const dx = gap(p.x - q.x), dz = gapZ(p.z - q.z), d = Math.hypot(dx, dz), f = q.f; if (q.life && (q.life -= dt) < 0 && (d > 5 || q.life < -20)) { if (d < 30) Y.sparks.burst(V3(q.x, .8, q.z), 12, { color: [f.c, '#fff'], speed: 1.6, kind: STAR, spin: 4 }); this.drop(q); continue; }
      if (d > 32) continue; q.t += dt; let y = .8 + Math.sin(t * 2.2 + q.a) * .12, k = q.t < .5 ? back(clamp(q.t / .5)) : 1; if (q.y > 0) { q.y = Math.max(0, q.y - dt * 5); y += q.y; }
      if (f.hop) { y = .22; if (q.hop > 0) { q.hop -= dt * 2.1; y += Math.sin(Math.max(0, q.hop) * 3.14) * .8; const x = q.x + q.vx * dt, z = q.z + q.vz * dt; if (Y.free(x, z)) { q.x = x; q.z = z; } } else if ((q.rest = (q.rest ?? 1) - dt) < 0) { const run = d < 4.4, a = run ? Math.atan2(-dx, -dz) + rnd(-.7, .7) : rnd(6.28), v = run ? 4.2 : 1.6; q.rest = run ? .2 : rnd(.8, 2.6); q.hop = 1; q.vx = Math.sin(a) * v; q.vz = Math.cos(a) * v; q.o.rotation.y = a; if (run) sfx.hop(); } }
      else if (f.fly) { q.a += dt * 1.5; q.x += Math.cos(q.a * 1.3) * dt * 3.4 + (d > 9 ? dx / d * dt * 2 : 0); q.z += Math.sin(q.a * .9) * dt * 3.4 + (d > 9 ? dz / d * dt * 2 : 0); y = 1.5 + Math.sin(t * 3) * .4; q.o.rotation.z = Math.sin(t * 30) * .25; if (Math.random() < dt * 14) Y.sparks.add(q.x, y, q.z, { color: '#ffe07a', kind: STAR, size: .2, life: .8, spin: 3 }); }
      if (!f.hop) q.o.rotation.y = t * 1.7 + q.a; if (Y.charm?.id === 'magnet' && d < 8 && q.t > .5) { q.x += dx / d * dt * 9; q.z += dz / d * dt * 9; }
      q.o.position.set(q.x, y, q.z); q.o.scale.setScalar(k * (f.fly ? 1 + Math.sin(t * 24) * .05 : 1)); const mate = pal && Math.hypot(gap(pal.x - q.x), gapZ(pal.z - q.z)) < .8; if (q.t > .45 && (d < 1.15 || mate)) this.take(q);
    }
  }
  drop(q) { this.Y.scene.remove(q.o); this.list.splice(this.list.indexOf(q), 1); }
  take(q) { const Y = this.Y, p = q.o.position.clone(), f = q.f; this.drop(q); Y.deeds.tama.did('finds'); Y.sparks.burst(p, 26, { color: [f.c, '#fff2b8'], speed: 3.6, kind: STAR, spin: 5, life: 1.2 }); Y.sparks.ring(p, 14, { color: f.c, speed: 3, size: .24 }); if (f.n) Y.onCoin?.(f.n, p); f.act?.(Y, p, Y.wonders); if (f.wear) Y.wonders.wear(f.wear); if (f.name) Y.onCharm?.(f.name); if (f.charm) Y.drink(pick(Object.keys(CHARMS))); if (f.hop || f.fly) Y.joy(f.yes ?? (f.fly ? 'Золотой летун пойман! А как он вертелся!' : 'Шоколадный лягушонок пойман! Лапы липкие!'), p); }
}
