// Заклинания: цвет, полёт, взрыв, оболочки. Что станет с тем, в кого попали, решает тот, кто колдует (прогулка или битва).
import { T, V3, rnd, pick, clamp, line, back } from './engine.js';
import { clay } from './clay.js';
import { clayMat, shinyMat, propMat, geo } from './assets.js';
import { STAR, SMOKE, GLOW, FLAKE, HEART, NOTE, LEAF, RING, film, glow } from './fx.js';
import { sfx } from './sound.js';
// cost = цена в лавке, cool = отдых в секундах, v = скорость полёта, arc = дуга; all = действует вокруг героя, а не летит в цель
export const SPELLS = {
  light: { name: 'Луч света', about: 'Зажигает, будит и толкает. Кофе с искрами', c: ['#ffe28a', '#ffffff', '#ffb84a'], cost: 0, cool: .25, v: 30 },
  frost: { name: 'Заморозка', about: 'Ледяная глыба на три секунды. Нос не лизать', c: ['#8fdcff', '#ffffff', '#5ab8f0'], cost: 40, cool: .4, v: 24 },
  bubble: { name: 'Пузырь', about: 'Уносит вверх в мыльном пузыре. Мыться не надо', c: ['#c8f0ff', '#ffc8f0', '#ffffff'], cost: 60, cool: .4, v: 11 },
  lift: { name: 'Невесомость', about: 'Поднимает и кружит в воздухе. Завтрак держите', c: ['#c08aff', '#ffffff', '#8a7aff'], cost: 80, cool: .4, v: 18 },
  size: { name: 'Великан и кроха', about: 'То огромный, то крошечный. Штаны растут вместе', c: ['#8dff7a', '#fff6a0', '#ff8ad0'], cost: 100, cool: .5, v: 18 },
  change: { name: 'Превращение', about: 'Был волшебник, стала тыква. Умная тыква', c: ['#ff9ae0', '#8affd0', '#ffe07a'], cost: 130, cool: .6, v: 16 },
  fire: { name: 'Огненный шар', about: 'Большой взрыв с искрами. Брови пригладить', c: ['#ff7a2a', '#ffe07a', '#ff3a1e'], cost: 160, cool: 1, v: 14, arc: 1.7 },
  wind: { name: 'Вихрь', about: 'Смерч кружит всех на пути. Шапки в нём навсегда', c: ['#bfe8e0', '#ffffff', '#8fd0c8'], cost: 200, cool: 3, all: 1 },
  dance: { name: 'Весёлый танец', about: 'Все вокруг пускаются в пляс. Даже ворчуны', c: ['#ff7ad8', '#ffd24a', '#6ae0ff'], cost: 240, cool: 5, all: 1 },
  stars: { name: 'Звездопад', about: 'Звёзды падают прямо с неба. Каску надеть', c: ['#ffe07a', '#ffffff', '#8fc8ff'], cost: 320, cool: 7, all: 1 },
};
const ICE = new T.MeshStandardMaterial({ color: '#bfeaff', emissive: '#2a78b8', emissiveIntensity: .5, roughness: .08, transparent: true, opacity: .5, depthWrite: false }), HOT = new T.MeshBasicMaterial({ color: new T.Color('#ffd86a').multiplyScalar(2.2) });
const G = {}, once = (k, f) => G[k] ??= f(), Q = Math.PI / 2;
const shard = () => once('shard', () => clay([['gem', ['#5ac8ff', '#ffffff'], 0, 0, 0, [.09, .34, .09], [Q, 0, 0]], ['gem', '#c8f2ff', .1, .05, -.08, [.05, .18, .05], [Q, .3, 0]], ['gem', '#c8f2ff', -.09, -.05, -.05, [.05, .2, .05], [Q, -.3, 0]]]));
const block = () => once('block', () => clay([['gem', ['#6ac0f0', '#ffffff'], 0, .72, 0, [.62, 1.05, .62]], ['gem', '#d8f6ff', .42, .42, .2, [.3, .66, .3], [0, .4, -.35]], ['gem', '#d8f6ff', -.44, .4, .12, [.28, .6, .28], [.1, 0, .4]], ['gem', '#d8f6ff', .1, .36, -.44, [.28, .56, .28], [-.4, 0, 0]], ['gem', '#d8f6ff', -.05, .3, .48, [.26, .48, .26], [.42, .3, 0]]]));
// Во что превращает заклинание превращения
const MASKS = [() => [geo('pumpkin_orange_jackolantern'), propMat, 1.5], () => [geo('pumpkin_yellow'), propMat, 1.7], () => [geo('barrel_small'), propMat, 1.2],
  () => [once('mush', () => clay([['tube', ['#d8c4a0', '#fff6e0'], 0, .26, 0, [.2, .52, .2]], ['half', ['#c8283a', '#ff6a5a'], 0, .44, 0, [.52, .42, .52]], ...[[.2, .74, .2], [-.24, .7, .14], [.02, .8, -.2], [.3, .62, -.12], [-.1, .64, .36]].map(p => ['ball', '#fff6ea', ...p, .075]), ...[-1, 1].map(s => ['ball', '#1b1230', s * .08, .32, .19, .032])])), clayMat, 1.3],
  () => [once('tea', () => clay([['ball', ['#5a8ad8', '#e6f0ff'], 0, .42, 0, [.46, .38, .46]], ['disc', '#ffd24a', 0, .78, 0, [.24, .05, .24]], ['ball', '#ffd24a', 0, .86, 0, .07], ['bent', ['#8ab0f0', '#e6f0ff'], .5, .5, 0, [.1, .5, .1], [0, 0, -.9]], ['ring', '#8ab0f0', -.5, .46, 0, [.19, .22, .5]], ['disc', '#5a8ad8', 0, .06, 0, [.3, .1, .3]], ...[-1, 1].map(s => ['ball', '#1b1230', s * .13, .48, .42, .045])])), clayMat, 1.25],
  () => [once('cheese', () => clay([['ball', ['#3f8a3a', '#a8e07a'], 0, .22, 0, [.34, .24, .38]], ['ball', '#e8f0b0', 0, .17, .1, [.25, .17, .3]], ...[-1, 1].flatMap(s => [['ball', '#a8e07a', s * .16, .46, .18, .1], ['ball', '#fff', s * .17, .48, .25, .06], ['ball', '#15101c', s * .17, .485, .3, .03], ['ball', '#5fa04a', s * .32, .1, -.1, [.13, .1, .24]]])])), clayMat, 1.5]];
const TWIST = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 } }, vertexShader: 'varying vec2 v; uniform float t; void main(){ v = uv; vec3 p = position; float h = uv.y; p.xz *= 1. + .12 * sin(h * 9. + t * 7.); p.x += sin(h * 4. + t * 3.) * .35 * h; p.z += cos(h * 3. + t * 2.6) * .3 * h; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: 'varying vec2 v; uniform float t, k; void main(){ float a = sin((v.x * 3. + v.y * 2.6 - t * 1.7) * 6.283), b = sin((v.x * 5. - v.y * 1.6 - t * 2.4) * 6.283); float s = smoothstep(.1, 1., a) * .5 + smoothstep(.4, 1., b) * .4 + .07; gl_FragColor = vec4(vec3(.72, .95, .92) * s, 1.) * k * smoothstep(0., .12, v.y) * smoothstep(1., .55, v.y) * .8; }' });
const ZAP = new T.MeshBasicMaterial({ color: new T.Color('#d8c8ff').multiplyScalar(2.6), side: T.DoubleSide, transparent: true, blending: T.AdditiveBlending, depthWrite: false });

export class Magic {
  // mode = сцена с искрами, tween и after; flare в ней может и не быть
  constructor(mode) { this.m = mode; this.free = {}; this.on = []; }
  // Светящееся тело заклинания: берётся из запаса
  body(id, C) {
    const o = this.free[id]?.pop() ?? (() => { const g = new T.Group(); g.add(g.halo = glow(C[0], 1.3, 1.5)); if (id === 'frost') g.add(new T.Mesh(shard(), shinyMat)); else if (id === 'bubble') g.add(new T.Mesh(new T.SphereGeometry(.42, 20, 14), film)); else if (id === 'fire') g.add(new T.Mesh(new T.IcosahedronGeometry(.26, 1), HOT)); else if (id === 'light') g.add(new T.Mesh(new T.SphereGeometry(.1, 10, 8), HOT)); return g; })(); o.halo.material.color.set(C[0]).multiplyScalar(1.6); this.m.scene.add(o); return o;
  }
  // Полёт от a к цели; to() каждый раз говорит, где она сейчас. Вернёт точку попадания
  async bolt(id, a, to, { c, kind = STAR, bend = 0, v } = {}) {
    const m = this.m, D = SPELLS[id], C = c ?? D.c, o = this.body(id, C), S = m.sparks, b = V3().copy(to()), side = V3(b.z - a.z, 0, a.x - b.x).normalize(), old = V3().copy(a), P = o.position; let spin = 0;
    await m.tween(clamp(a.distanceTo(b) / (v ?? D.v), .14, 1.5), k => {
      b.copy(to()); P.lerpVectors(a, b, k); const h = Math.sin(k * Math.PI); P.y += h * (D.arc ?? .3); P.addScaledVector(side, h * bend); o.lookAt(b); spin += .4; const n = 3, e = (q, r) => rnd(-r, r) + q;
      for (let i = 0; i < n; i++) { const x = old.x + (P.x - old.x) * i / n, y = old.y + (P.y - old.y) * i / n, z = old.z + (P.z - old.z) * i / n;
        if (id === 'light') S.add(x, y, z, { color: pick(C), kind, size: rnd(.2, .46), life: rnd(.3, .6), spin: 5 }); else if (id === 'frost') S.add(e(x, .1), e(y, .1), e(z, .1), { color: pick(C), kind: i ? FLAKE : GLOW, size: rnd(.18, .4), life: rnd(.5, .9), grav: 1, spin: 3 });
        else if (id === 'fire') { S.add(e(x, .12), e(y, .12), e(z, .12), { color: pick(C), size: rnd(.5, .95), life: rnd(.25, .5), vy: .8 }); if (!i) S.add(x, y, z, { color: '#3a2a2a', solid: .7, kind: SMOKE, size: .5, grow: 1.4, life: .8, vy: .9, a: .4 }); }
        else if (id === 'bubble') S.add(e(x, .3), e(y, .3), e(z, .3), { color: pick(C), kind: RING, size: rnd(.12, .3), life: rnd(.5, 1), vy: .4 }); else { const w = spin * 1.6 + i * 2.1, r = .28; S.add(x + side.x * Math.cos(w) * r, y + Math.sin(w) * r, z + side.z * Math.cos(w) * r, { color: C[i % C.length], kind: id === 'change' ? pick([HEART, STAR, LEAF, NOTE]) : GLOW, size: .34, life: .5, spin: 4 }); } }
      old.copy(P);
    }, line); this.m.scene.remove(o); (this.free[id] ??= []).push(o); return b;
  }
  // Взрыв в точке. k = сила
  boom(id, p, k = 1, C = SPELLS[id].c, kind = STAR) {
    const m = this.m, S = m.sparks, F = (r, hold = .15, fade = .7, q = 2.2) => m.flare?.({ x: p.x, y: 1.6, z: p.z, r: r * k, c: C[0], k: q, hold, fade });
    if (id === 'light') { sfx.pop(); S.burst(p, 34 * k, { color: C, speed: 4.6 * k, kind, spin: 5, life: .95, size: .36 }); S.ring(p, 22, { color: C[0], speed: 5.5 * k, size: .3 }); F(7); }
    else if (id === 'frost') { sfx.chime(7); sfx.crack(); S.burst(p, 40 * k, { color: C, speed: 4 * k, kind: FLAKE, spin: 3, life: 1.4, size: .42, grav: 2.4 }); S.burst(p, 16, { color: '#e6f6ff', solid: .8, kind: SMOKE, speed: 2.4, size: .7, life: .9, a: .5, grav: .4 }); F(8, .3, 1.1); }
    else if (id === 'bubble') { sfx.bubble(); S.burst(p, 26 * k, { color: C, speed: 2.6, kind: RING, life: 1.6, size: .34, grav: -.7 }); F(6); }
    else if (id === 'lift') { sfx.spell(2); S.ring(p, 30, { color: C[0], speed: 4 * k, size: .34, vy: 1.4 }); S.burst(p, 26 * k, { color: C, speed: 2.4, kind: STAR, spin: 4, life: 1.5, grav: -1.8 }); F(7, .4, 1); }
    else if (id === 'size') { sfx.boing(); for (let i = 0; i < 3; i++) m.after(i * .1, () => S.ring(p, 24, { color: C[i], speed: 3 + i * 1.6, size: .34 })); F(6); }
    else if (id === 'change') { sfx.sneeze?.(); S.burst(p, 30 * k, { color: ['#ffd0f0', '#d0fff0', '#fff0c0'], solid: .75, kind: SMOKE, speed: 3, size: 1, life: 1.1, a: .75, grav: -.4, grow: 1 }); S.burst(p, 30 * k, { color: C, speed: 4.4, kind: HEART, spin: 4, life: 1.3 }); F(7); }
    else if (id === 'fire') { sfx.fire(); sfx.thud(); m.shake = Math.max(m.shake ?? 0, .16 * k); S.burst(p, 70 * k, { color: C, speed: 7 * k, size: .8, life: .8, grav: 1.5, up: .5 }); S.burst(p, 26 * k, { color: ['#4a3a38', '#2a2224'], solid: .85, kind: SMOKE, speed: 3.4, size: 1.2, grow: 1.4, life: 1.5, a: .6, grav: -1.2 }); S.burst(p, 40 * k, { color: ['#fff0b0', '#ff9a3a'], speed: 9 * k, kind: STAR, size: .3, life: 1.5, grav: 9, spin: 6 }); S.ring(V3(p.x, .2, p.z), 34, { color: '#ffb04a', speed: 9 * k, size: .5, life: .5 }); F(12, .2, 1.1, 3.4); }
    else { sfx.merge(); S.burst(p, 40 * k, { color: C, speed: 5, kind: STAR, spin: 5, life: 1.2 }); F(8); }
  }
  // Оболочка вокруг цели на t секунд. at() вернёт { x, y, z, s } или null, если цели больше нет
  wrap(what, at, t, end) {
    const o = what === 'ice' ? new T.Mesh(block(), ICE) : what === 'bubble' ? new T.Mesh(once('ball', () => new T.SphereGeometry(1, 26, 18)), film) : (() => { const [g, m, s] = pick(MASKS)(); const q = new T.Mesh(g, m); q.k = s; q.castShadow = true; return q; })(); o.renderOrder = what === 'mask' ? 0 : 7; const q = { what, o, at, t, T: t, end, a: rnd(6.28) }; this.m.scene.add(o); this.on.push(q); this.lay(q, 0); return q;
  }
  lay(q, dt) {
    const p = q.at(), o = q.o, age = q.T - q.t; if (!p) return false; const pop = back(clamp(age / .22)); o.position.set(p.x, p.y, p.z); if (q.what === 'ice') { o.rotation.y = q.a; o.scale.setScalar(Math.max(.01, pop) * p.s); if (q.t < .7) o.position.x += Math.sin(q.t * 70) * .035; }
    else if (q.what === 'bubble') { const w = Math.sin(age * 5) * .05; o.position.y += .72 * p.s; o.scale.set(1 + w, 1 - w, 1 + w).multiplyScalar(Math.max(.01, pop) * 1.02 * p.s); } else { const h = Math.abs(Math.sin(age * 7)); o.position.y += h * .34; o.rotation.set(0, (p.a ?? 0) + Math.sin(age * 6) * .3, Math.sin(age * 7) * .12); o.scale.set(1 + (1 - h) * .12, 1 - (1 - h) * .16, 1 + (1 - h) * .12).multiplyScalar(Math.max(.01, pop) * o.k * p.s); } return true;
  }
  // Смерч идёт по земле; step(p) зовут каждый кадр, чтобы закружить тех, кто рядом
  async gale(a, dir, len, step, d = 2.6) {
    const m = this.m, S = m.sparks, o = new T.Mesh(once('cone', () => new T.CylinderGeometry(1.75, .3, 4.4, 24, 14, true).translate(0, 2.2, 0)), TWIST), p = V3().copy(a), T0 = m.t; o.frustumCulled = false; o.renderOrder = 8; m.scene.add(o); sfx.whoosh(); let last = 0;
    await m.tween(d, k => { p.set(a.x + Math.sin(dir) * len * k + Math.cos(dir) * Math.sin(k * 9) * 1.1, 0, a.z + Math.cos(dir) * len * k - Math.sin(dir) * Math.sin(k * 9) * 1.1); o.position.copy(p); TWIST.uniforms.t.value = m.t - T0; TWIST.uniforms.k.value = clamp(k * 6) * clamp((1 - k) * 5); o.scale.setScalar(.6 + .5 * clamp(k * 4)); step(p, k); if (m.t - last > .4) { last = m.t; sfx.flap(); } for (let i = 0; i < 5; i++) { const w = rnd(6.28), h = rnd(.1, 4), r = .3 + h * .4, v = 5; S.add(p.x + Math.sin(w) * r, h, p.z + Math.cos(w) * r, { color: pick(['#ffffff', '#d8f0e8', '#ffb06a', '#e8d07a', '#8fd07a']), kind: i < 2 ? SMOKE : LEAF, solid: .8, a: i < 2 ? .35 : .9, size: i < 2 ? .7 : .3, life: .7, vx: Math.cos(w) * v, vz: -Math.sin(w) * v, vy: rnd(.6, 2.4), spin: 6 }); } }, line); m.scene.remove(o);
  }
  // Звезда падает с неба в точку
  async meteor(p, C = SPELLS.stars.c, kind = STAR) { const S = this.m.sparks, a = V3(p.x + rnd(3, 6), 11, p.z - rnd(1, 4)), o = this.body('light', C); sfx.whoosh(); await this.m.tween(.62, k => { o.position.lerpVectors(a, p, k * k); const q = o.position; for (let i = 0; i < 4; i++) S.add(q.x + rnd(-.14, .14), q.y + rnd(-.14, .14), q.z + rnd(-.14, .14), { color: pick(C), kind: i ? kind : GLOW, size: rnd(.25, .75), life: rnd(.4, .8), spin: 5 }); }, line); this.m.scene.remove(o); (this.free.light ??= []).push(o); S.ring(V3(p.x, .15, p.z), 26, { color: C[0], speed: 6, size: .4, life: .6 }); S.burst(p, 34, { color: C, speed: 5, kind, spin: 5, life: 1.2, up: .8 }); this.m.flare?.({ x: p.x, y: 1.4, z: p.z, r: 8, c: C[0], k: .6, hold: .1, fade: .9 }); sfx.chime(Math.floor(rnd(9))); }
  // Молния: ломаная лента от a до b, горит мгновение
  zap(a, b, w = .11) { const n = 9, P = [], d = V3().subVectors(b, a), u = V3(-d.z, 0, d.x).normalize(); if (u.lengthSq() < .1) u.set(1, 0, 0); let pr; for (let i = 0; i <= n; i++) { const k = i / n, j = i && i < n ? .55 : 0, q = V3().copy(a).addScaledVector(d, k).add(V3(rnd(-j, j), rnd(-j, j) * .5, rnd(-j, j))), l = q.clone().addScaledVector(u, -w * (1.2 - k)), r = q.clone().addScaledVector(u, w * (1.2 - k)); if (pr) P.push(pr[0], l, pr[1], pr[1], l, r); pr = [l, r]; } const o = new T.Mesh(new T.BufferGeometry().setFromPoints(P), ZAP); o.frustumCulled = false; o.renderOrder = 9; this.m.scene.add(o); this.m.after(.13, () => { this.m.scene.remove(o); o.geometry.dispose(); }); }
  // Дыхание дракона: порода, откуда = () => { p, a }, сколько секунд, насколько далеко. hit(p) = куда достало
  breath(kind, from, t = 1.4, reach = 6, hit) {
    const m = this.m, S = m.sparks, C = { fire: ['#ff5a1e', '#ffb02e', '#ffe89a'], ice: ['#8fdcff', '#ffffff', '#c8f0ff'], storm: ['#b48aff', '#e6dcff', '#7a9aff'], forest: ['#8dff7a', '#ffb0e0', '#fff0a0'], star: ['#ffe07a', '#ffffff', '#8fa8ff'] }[kind], v = reach * 1.7; let n = 0, g = 0; ({ fire: () => { sfx.fire(); sfx.roar(); }, ice: () => { sfx.whoosh(); sfx.chime(8); }, storm: () => { sfx.roar(); sfx.crack(); }, forest: () => { sfx.spell(1); sfx.flap(); }, star: () => { sfx.spell(2); sfx.chime(4); } })[kind]();
    return m.tween(t, k => { const { p, a, down = .25 } = from(), sx = Math.sin(a), sz = Math.cos(a); for (let i = 0; i < 6; i++) { const e = rnd(-.24, .24), q = v * rnd(.75, 1.1), kd = kind === 'ice' ? (i % 2 ? FLAKE : SMOKE) : kind === 'forest' ? (i % 3 ? LEAF : HEART) : kind === 'star' ? STAR : kind === 'storm' ? GLOW : i ? GLOW : SMOKE, sm = kd === SMOKE; S.add(p.x + sx * .3, p.y, p.z + sz * .3, { color: sm && kind === 'fire' ? '#4a3632' : pick(C), kind: kd, solid: sm || kd === LEAF ? .7 : 0, a: sm ? .4 : kd === GLOW ? .34 : .75, size: rnd(.35, .75) * (sm ? 1.3 : 1), grow: 1.5, life: rnd(.5, .75), vx: (sx * Math.cos(e) + sz * Math.sin(e)) * q, vz: (sz * Math.cos(e) - sx * Math.sin(e)) * q, vy: -down * q + rnd(-.6, .9), drag: .7, spin: 4, grav: kind === 'fire' ? -2 : .8 }); }
      const at = V3(p.x + sx * reach * .8, Math.max(.3, p.y - down * reach * .8), p.z + sz * reach * .8); if (kind === 'storm' && (n += 1) % 7 === 0) { this.zap(p, V3(at.x + rnd(-2, 2), at.y + rnd(-.6, .6), at.z + rnd(-2, 2))); sfx.crack(); } if (k > g) { g += .34; hit?.(at, k); m.flare?.({ x: at.x, y: 1.6, z: at.z, r: 9, c: C[0], k: 2, hold: .1, fade: .7 }); } }, line);
  }
  update(dt) { for (const q of [...this.on]) { q.t -= dt; const ok = q.t > 0 && this.lay(q, dt); if (ok) continue; this.on.splice(this.on.indexOf(q), 1); this.m.scene.remove(q.o); q.end?.(q); } }
  clear() { for (const q of this.on) this.m.scene.remove(q.o); this.on = []; }
}
