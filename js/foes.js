// Злюки карты: замечают героя, дразнятся своими приёмами, получают заклинаниями и добреют. Кто они и как выглядят: js/data/foes.js.
// Проигрыша нет: герой только отскакивает, кружится или прилипает на секунду. Снаряд можно отбить посохом, волну перепрыгнуть, злюку сбить брошенной вещью.
import { perched } from './perch.js';
import { T, V3, rnd, pick, clamp, damp, smooth, line } from './core/engine.js';
import { clay, LOW } from './core/clay.js';
import { clayMat, shinyMat } from './core/assets.js';
import { STAR, SMOKE, GLOW, FLAKE, HEART, NOTE, RING, paint, film } from './core/fx.js';
import { dist, gap, near, gapZ, nearZ, wrap, wrapZ } from './core/round.js';
import { hasLine, sfx, mutter } from './core/sound.js';
import { SPELLS } from './core/spells.js';
import { P, save } from './core/save.js';
import { FOES, RAINBOW_BOSSES } from './data/foes.js';
import { NEST, seat } from './ring.js';
import { PLACES } from './world.js';
const Q = Math.PI / 2, HURT = new T.Color('#ff9a8a'), COLD = new T.Color('#8fd0ff'), LR = [-1, 1];
// На кольце используем готовые места у дороги. В остальных местах выбираем свободные точки
// подальше от входа, станций игр и друг от друга, даже если участок совсем небольшой.
export function place(Y) {
  const taken = new Map();
  function local(id) {
    if (id.startsWith('ring')) return seat(+id.slice(4), 1, 2)[0];
    const p = PLACES.find(q => q.id === id), entry = { x: p.at[0], z: p.at[1] };
    if (!taken.has(id)) taken.set(id, []);
    const group = taken.get(id);
    let best, score = -Infinity;
    for (let i = 1; i <= 100; i++) {
      const a = i * 2.4, d = p.r * .78 * Math.sqrt(i / 100);
      const q = { x: wrap(p.x + Math.sin(a) * d), z: wrapZ(p.z + Math.cos(a) * d) };
      if (!Y.free(q.x, q.z)) continue;
      const value = Math.min(12, dist(q, entry), ...group.map(o => dist(q, o)), ...Y.stations.map(o => dist(q, o) * 1.5));
      if (value > score) { best = q; score = value; }
    }
    best ??= entry; group.push(best);
    return [best.x, best.z, 1];
  }
  for (const k of FOES) {
    k.foe = 1; k.mode = 'foe'; k.do = 'wave';
    if (k.places) k.at = k.places.map(local);
    else if (k.boss) k.at = [[...NEST[k.zone].boss.slice(0, 2), 3]];
    else k.at = [...NEST[k.zone][FOES.filter(q => q.zone === k.zone).indexOf(k)], ...seat(k.zone, 6, 2.6)];
    k.n = k.at.length;
  }
}
// Чем бросаются
const SHOT = { snow: [['low', ['#c4d4ec', '#ffffff'], 0, 0, 0, .3], ['ball', '#ffffff', .1, .12, .1, .17]], goo: [['drop', ['#a8561a', '#ffc87a'], 0, 0, 0, [.26, .24, .26]], ['ball', '#fff0c8', -.08, .06, .2, .05]], cherry: [['ball', ['#98102a', '#ff5a6a'], 0, 0, 0, .27], ['ball', '#ffd8e0', -.09, .1, .21, .05], ['tube', '#4a8a3a', .05, .34, 0, [.02, .26, .02], [0, 0, -.35]]], ink: [['ball', ['#1a0c2a', '#7a4ab0'], 0, 0, 0, .27], ['ball', '#c8a0ff', -.1, .1, .2, .05], ['ball', ['#1a0c2a', '#5a3a8a'], .2, .08, -.1, .13]], star: [['star', ['#ffb02a', '#fff6b0'], 0, 0, 0, .36]] };
// Полоска сердечек над головой. Картинка для каждого числа рисуется один раз
const PIP = {}, pips = (n, all) => PIP[n + '/' + all] ??= paint(all * 32 + 12, 44, (g, w, h) => { g.fillStyle = 'rgba(24,12,48,.72)'; g.beginPath(); g.roundRect(0, 0, w, h, 22); g.fill(); for (let i = 0; i < all; i++) { const x = 22 + i * 32, y = 21; g.beginPath(); g.moveTo(x, y + 12); g.bezierCurveTo(x - 18, y - 1, x - 9, y - 15, x, y - 5); g.bezierCurveTo(x + 9, y - 15, x + 18, y - 1, x, y + 12); g.fillStyle = i < n ? '#ff5a7a' : 'rgba(255,255,255,.16)'; g.fill(); } });
// Круг на земле: сюда сейчас ударит
const SPOT = c => new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: new T.Color(c) } }, vertexShader: 'varying vec2 v; void main(){ v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform float k; uniform vec3 c; void main(){ float r = length(v), e = smoothstep(.8, .95, r) * smoothstep(1., .96, r), f = smoothstep(k, k - .12, r) * .4; gl_FragColor = vec4(c * (e * 1.5 + f), 1.) * step(r, 1.); }' });

export class Foes {
  constructor(Y) {
    this.Y = Y; this.all = Y.crowd.all.filter(r => r.K.k.foe); this.shots = []; this.pool = {}; this.bars = new Map(); this.kick = V3(); this.fx = {}; this.said = 0; this.hazards = []; Y.crowd.brain = (r, dt, d, dx, dz, t, high) => this.live(r, dt, d, dx, dz, t, high);
    this.wrap = new T.Mesh(new T.SphereGeometry(1.05, 22, 16), film); this.wrap.visible = false; Y.scene.add(this.wrap);
    const disc = new T.CircleGeometry(1, 40).rotateX(-Q); this.spots = Array.from({ length: 5 }, () => { const o = new T.Mesh(disc, SPOT('#ffd21e')); o.visible = false; o.renderOrder = 4; Y.scene.add(o); return o; });
  }
  // Один двор на два профиля. Счётчик вида остаётся для альбома, дружба — у конкретного жителя.
  enter() {
    if (this.kid === P) return;
    this.kid = P; this.clear();
    for (const r of this.all) {
      const k = r.K.k;
      this.Y.crowd.unhex(r);
      const id = k.places?.[r.i];
      r.key = k.id + '/' + (id ?? r.i);
      if (id && !id.startsWith('ring')) r.area = PLACES.find(p => p.id === id);
      r.good = !!(P.peace?.[r.key] || !k.places && k.boss && (P.foes?.[k.id] > 0 || P.gems?.includes(k.id)));
      r.hp = r.good ? 0 : k.hp; r.cd = rnd(1, 2.5); r.n = r.mad = r.stun = r.guard = r.small = r.hurt = r.safe = 0;
      this.Y.crowd.place(r);
    }
  }
  nearby(r) { return !r.area || dist(r.area, this.Y.pos) < r.area.r + (r.war ? 2 : 0); }
  // Где злюка сейчас, в той копии мира, что рядом с героем
  at(r, h = 0) { const f = this.Y.focus; return V3(near(r.x, f.x), r.y + (r.dy ?? 0) + h * r.s, nearZ(r.z, f.z)); }
  // ——— Голос: свой говор у обычных жителей, запись для боссов и первой встречи
  voice(r, what, loud) {
    const k = r.K.k, L = k.say[what], Y = this.Y; if (!L || !loud && Y.t < this.said) return;
    this.said = Y.t + (k.boss ? 3.4 : 2.6);
    const voice = loud || k.boss ? { pitch: k.talk.pitch, rate: k.talk.pace } : false;
    const t = pick(L), own = voice || hasLine(t); if (Y.onNote?.(t, voice ? 1 : 0, own, r) && !own) mutter(k.talk, what);
  }

  // ——— Один шаг жизни. d = расстояние до героя
  live(r, dt, d, dx, dz, t, high) {
    const k = r.K.k, Y = this.Y, A = Math.atan2(dx, dz), H = k.h ? k.h + Math.sin(t * 1.7 + r.q) * .16 : 0, mid = k.mid ? k.mid * r.s : 0, turn = (to, v) => { r.a += Math.atan2(Math.sin(to - r.a), Math.cos(to - r.a)) * Math.min(1, v * dt); }, go = (a, v, any) => { const x = r.x + Math.sin(a) * v * dt, z = r.z + Math.cos(a) * v * dt; if (k.h || any || Y.free(x, z)) { r.x = x; r.z = z; return true; } };
    r.hurt = Math.max(0, (r.hurt ?? 0) - dt); r.stun = Math.max(0, (r.stun ?? 0) - dt); r.guard = Math.max(0, (r.guard ?? 0) - dt); r.wave = Math.max(0, r.wave - dt); r.look = damp(r.look, 0, 5, dt); r.col = r.hurt > .12 && k.tint ? HURT : null; r.pitch = damp(r.pitch ?? 0, 0, 6, dt); r.bank = damp(r.bank ?? 0, 0, 5, dt); let f = 3, amp = .3, v = 0, base = H + mid;
    const home = Math.hypot(gap(r.x - r.cx), gapZ(r.z - r.cz)), big = k.boss ? 1 : 0, see = k.places ? (big ? 6 : 5) : big ? 10 : 8; if (high && d > 12) { r.war = 0; r.hide = false; }
    r.k = damp(r.k ?? 1, (r.small > 0 ? .5 : 1) * (r.hurt > .15 ? 1.16 : 1) * (r.puffed ?? 1), 12, dt); if (r.small > 0) r.small -= dt;
    if (r.good) { // Помахать из дома. За героем больше не идти.
      if (home > 1.2) { turn(Math.atan2(gap(r.cx - r.x), gapZ(r.cz - r.z)), 5); go(r.a, Math.min(k.v, 2)); }
      else if (d < 9) { turn(A, 3); if (r.wave <= 0 && Math.random() < dt * .4) { r.wave = 1.6; r.up = 1; } }
      r.up = Math.max(0, r.up - dt * 1.4); r.y = base + Math.abs(Math.sin(r.up * 9.4)) * r.up * .6; amp = .5; f = 6;
      if (d < 9 && Math.random() < dt * .6) { const p = this.at(r, k.bar * .8); Y.sparks.add(p.x, p.y, p.z, { color: '#ff7a9a', kind: HEART, size: .34, life: 1.3, vy: .8 }); }
    } else if (r.stun > 0) { r.y = damp(r.y, base, 8, dt); r.bank = Math.sin(t * 7) * .16; amp = .1; if (Math.random() < dt * 9) { const p = this.at(r, k.bar * .85), a = t * 5; Y.sparks.add(p.x + Math.sin(a) * .5 * r.s, p.y, p.z + Math.cos(a) * .5 * r.s, { color: '#ffe07a', kind: STAR, size: .3, life: .5, spin: 4 }); } r.act = null;
    } else if (r.act) { // идёт приём
      const S = r.act; S.t += dt; r.y = damp(r.y, base, 9, dt); const e = ATK[S.id].step(this, r, S, dt, { d, A, turn, go, base, k }); f = S.f ?? 5; amp = S.amp ?? .6; if (e) { r.act = null; r.cd = (big ? 1.7 : 2.2) * (r.mad ? .62 : 1) * (P.grade ? 1 : 1.5) * rnd(.85, 1.25); r.tip = 0; }
    } else if (!high && d < see + (k.places && r.war ? 3 : 0) && home < 15 + big * 4 && this.nearby(r) && Y.title === 0 && !Y.wonders.trip && (!big || !this.boss || this.boss === r)) { // рядом герой: подойти на своё расстояние и дразнить
      if (!r.war) { r.war = 1; r.cd = big ? 1.8 : 1.1; r.wave = 1.2; r.up = 1; (P.foes ??= {}); const first = P.foes[k.id] === undefined; if (first) { P.foes[k.id] = 0; save(); } this.voice(r, 'hi', first || big); sfx[k.cry]?.(2); if (big) this.show(r); }
      const id = k.atk[r.n % k.atk.length], R = Math.min(ATK[id].range ?? 5.5, k.places ? see - 1 : Infinity), far = d - R * (big ? 1.1 : 1); turn(A, 5); r.cd -= dt; r.up = Math.max(0, (r.up ?? 0) - dt * 1.4);
      if (k.move === 'side') { v = k.v; const a = r.a + (Math.sin(t * .9 + r.q) > 0 ? Q : -Q); go(a, v); if (far > .5) go(A, v * .8); if (k.guard && r.cd < .1 && !r.shy) { r.shy = 1; r.guard = 1.3; r.cd = 1.3; } }
      else if (Math.abs(far) > .7) { v = k.v * (far > 0 ? 1 : -.7); if (!go(A, v)) go(A + 1.2, k.v); } else if (k.h) go(A + Q, k.v * .4);
      if (r.cd < 0 && d < R + 3.5 && (big || this.all.filter(q => q.act && !q.K.k.boss).length < (P.grade ? 2 : 1))) { r.act = { id, t: 0, x: 0 }; r.n++; r.shy = 0; if (Math.random() < .3) mutter(k.talk, 'hi'); }
    } else { // дома: бродит и ворчит
      if (r.war) { r.war = 0; r.hide = false; } r.w -= dt; const gx = gap(r.tx - r.x), gz = gapZ(r.tz - r.z), g = Math.hypot(gx, gz); if (g > 40) { r.x = r.cx; r.z = r.cz; Y.crowd.goal(r); } if (r.w < 0) { if (g < .6) { r.w = rnd(1, 4); Y.crowd.goal(r); } else { v = k.v * .45; turn(Math.atan2(gx, gz), 4); if (!go(r.a, v)) { r.w = .4; Y.crowd.goal(r); } } } if (r.hp < k.hp && d > 13) { r.hp = Math.min(k.hp, r.hp + dt * .3); r.mad = 0; }
    }
    // Как двигается: прыгает, катится, парит, роется
    if (!r.act && !(r.good > 0) && !(r.stun > 0)) { const s = Math.abs(v); if (k.move === 'hop') { r.ph2 = (r.ph2 ?? rnd(3)) + dt * (s > .2 ? 7 : 2.4); r.y = base + Math.abs(Math.sin(r.ph2)) * (s > .2 ? .42 : .07); } else if (k.move === 'leap') { r.ph2 = (r.ph2 ?? 0) + dt * (s > .2 ? 4.6 : 1.6); r.y = base + Math.max(0, Math.sin(r.ph2)) * (s > .2 ? 1 : .05); } else if (k.move === 'spin') { r.tw = (r.tw ?? 0) + dt * (r.war ? 9 : 2.4) * (Math.sin(t * .8 + r.q) > -.4 ? 1 : 0); r.y = base + .1 + Math.sin(t * 3 + r.q) * .08; if (Math.sin(t * .8 + r.q) <= -.4) r.tw = damp(r.tw % 6.283, 0, 6, dt); } else r.y = damp(r.y, base + (Math.sin((r.up ?? 0) * 3.14) * .5), 9, dt); if (k.move === 'roll') r.tip = s > .2 ? (r.tip ?? 0) + dt * v / (k.mid * r.s) : damp((r.tip ?? 0) % 6.283, 0, 7, dt); amp = Math.max(amp, clamp(s / 2.2, .15, 1)); f = k.h ? 5 : 4 + s * 2.4; r.w0 = v; }
    if (k.puff) r.puffed = damp(r.puffed ?? 1, r.act ? 1.5 : r.war ? 1.12 : .95, 5, dt); if (r.guard > 0) { amp = 0; r.y = base * .7; if (Math.random() < dt * 8) { const p = this.at(r, .7); Y.sparks.add(p.x + rnd(-.6, .6), p.y, p.z + rnd(-.6, .6), { color: '#ffe8b0', size: .22, life: .5, kind: STAR }); } }
    if (k.rain && d < 20 && Math.random() < dt * (r.good > 0 ? 0 : 9)) { const p = this.at(r); Y.sparks.add(p.x + rnd(-.6, .6) * r.s, p.y - .3 * r.s, p.z + rnd(-.3, .3), { color: '#a8d0ff', solid: .6, size: .13, life: .8, vy: -4 }); }
    r.ph += dt * f; r.amp = damp(r.amp ?? 0, amp, 8, dt);
  }

  // ——— Попали в злюку
  hit(r, n = 1, from, soft) {
    const k = r.K.k, Y = this.Y, S = Y.sparks, p = this.at(r, k.hy); if (r.good || r.gone > 0 || r.hide || r.hp <= 0 || Y.t < (r.safe ?? 0)) return false; if (r.guard > 0) { sfx.stone(); sfx.clink(); S.ring(p, 18, { color: '#fff2c8', speed: 4, size: .26, kind: STAR }); Y.bubble('Дзынь! Панцирь! Стучите громче!', r, r.y + (k.bar + .2) * r.s); return false; }
    if (!r.war) { r.war = 1; r.cd = .8; if (k.boss) this.show(r); } r.hp = Math.max(0, r.hp - n); r.hurt = .28; r.safe = Y.t + .12; if (!k.boss) r.act = r.act?.id === 'dash' ? null : r.act; const c = k.c ?? ['#' + r.c.getHexString(), '#ffffff']; S.burst(p, k.boss ? 40 : 24, { color: c, speed: 5, kind: STAR, spin: 5, life: 1, size: .34 }); S.ring(p, 16, { color: c[0], speed: 5, size: .26 }); sfx.pop(); if (from && !k.boss) { const L = Math.hypot(gap(r.x - from.x), gapZ(r.z - from.z)) || 1, x = r.x + gap(r.x - from.x) / L * .5, z = r.z + gapZ(r.z - from.z) / L * .5; if (Y.free(x, z)) { r.x = x; r.z = z; } }
    this.bar(r); if (r.hp <= 0) { this.kind(r); return true; } if (k.boss && !r.mad && r.hp <= k.hp / 2) { r.mad = 1; r.act = null; r.cd = 1.2; r.wave = 1.6; this.said = 0; this.voice(r, 'mad', true); sfx[k.cry]?.(); Y.shake = .14; for (let i = 0; i < 3; i++) Y.after(i * .15, () => S.ring(this.at(r, .5), 40, { color: c[i % 2], speed: 7 + i * 2, size: .5, kind: STAR })); } else if (!soft && Math.random() < .5) this.voice(r, 'hit'); else mutter(k.talk, 'hit'); return true;
  }
  // Подобрел: салют, монеты, а от босса ещё и осколок радуги
  kind(r) {
    const k = r.K.k, Y = this.Y, S = Y.sparks, p = this.at(r, k.hy); r.good = true; r.war = r.mad = 0; (P.peace ??= {})[r.key] = 1; r.act = null; r.hide = false; r.stun = r.guard = r.small = 0; r.tip = r.tw = 0; r.wave = 2; r.up = 1; if (r.hex) Y.crowd.unhex(r); this.bars.get(r)?.material.dispose(); this.bars.get(r)?.removeFromParent(); this.bars.delete(r); (P.foes ??= {})[k.id] = (P.foes[k.id] ?? 0) + 1; this.said = 0; this.voice(r, 'bye', true); sfx.win(); this.shots = this.shots.filter(q => q.r !== r || (this.free(q), false)); for (const o of this.spots) if (o.r === r) { o.visible = false; o.r = null; }
    S.burst(p, 60, { color: ['#ff7a9a', '#ffd0e0', '#fff2b8'], speed: 5, kind: HEART, spin: 2, life: 1.6, size: .44 }); Y.onCoin?.(k.boss ? 15 : 3, p); if (!k.boss) return void save(); if (this.boss === r) this.show(null); S.fireworks(V3(p.x, p.y + 3, p.z), 9, .24, Y); Y.shake = .12; Y.hero.play('Cheer'); Y.hero.face('joy', 4);
    if (k.places) return void save();
    const first = !(P.gems ??= []).includes(k.id); if (first) P.gems.push(k.id); save();
    Y.after(1.7, () => { const n = P.gems.length; Y.onJoy?.(!first ? `${k.name} снова подобрел! Обнимать можно!` : n < RAINBOW_BOSSES.length ? `Осколок радуги: ${n} из ${RAINBOW_BOSSES.length}! Не лизать!` : 'Все осколки радуги собраны! Небо склеено!'); if (first && n === RAINBOW_BOSSES.length) { Y.onCoin?.(50, V3(Y.pos.x, 1, Y.pos.z)); for (let i = 0; i < 4; i++) Y.after(i * .8, () => S.fireworks(V3(Y.pos.x + rnd(-4, 4), 5, Y.pos.z + rnd(-4, 0)), 8, .2, Y)); } });
  }
  // Заклинание попало в злюку: минус одно сердечко и своё действие
  spell(id, r, from) {
    const Y = this.Y, k = r.K.k, C = Y.crowd; if (!this.hit(r, 1, from) || r.good > 0) return; const small = !k.boss, at = () => ({ x: near(r.x, Y.focus.x), y: r.y - (k.mid ?? 0) * r.s + (r.dy ?? 0) - (k.h ? .6 * r.s : 0), z: nearZ(r.z, Y.focus.z), a: r.a, s: r.s * (r.k ?? 1) });
    if (id === 'frost') { r.stun = small ? 2 : 1; Y.magic.wrap('ice', at, r.stun, () => { sfx.crack(); Y.sparks.burst(this.at(r, .5), 26, { color: SPELLS.frost.c, speed: 4, kind: FLAKE, spin: 5 }); }); } else if ((id === 'bubble' || id === 'lift') && small && !r.hex) { r.act = null; if (id === 'bubble') Y.magic.wrap('bubble', at, 1.6, () => sfx.pop()); C.hex(r, 1.8, (r, dt, q) => { r.dy = 2 * Math.sin(q * Math.PI); r.tw += dt * 6; }, () => { r.stun = .8; }, true); } else if (id === 'size') { r.small = 5; sfx.boing(); } else if (id === 'dance') { r.stun = small ? 3 : 1.4; r.wave = 3; } else if (id === 'change' && small && !r.hex) { r.act = null; Y.magic.wrap('mask', at, 2.4, () => sfx.pop()); C.hex(r, 2.4, r => { r.hide = true; }, null, true); } else if (id === 'fire' && small) r.stun = .7; else if (id === 'wind') { r.act = null; r.stun = 1; }
  }
  // Взмах посохом отбивает снаряды: они летят обратно и бьют того, кто бросил
  parry(R = 3.2) { const p = this.Y.pos; let n = 0; for (const q of this.shots) if (!q.mine && Math.hypot(gap(q.o.position.x - p.x), gapZ(q.o.position.z - p.z)) < R) { q.mine = 1; q.t = 0; const a = this.at(q.r, q.r.K.k.hy), o = q.o.position, L = Math.max(.35, o.distanceTo(a) / 15); q.v.set((a.x - o.x) / L, (a.y - o.y) / L + 4 * L, (a.z - o.z) / L); q.g = 8; q.life = L + .4; n++; } if (n) { sfx.clink(); sfx.chime(6); this.Y.sparks.ring(V3(p.x, 1, p.z), 30, { color: '#fff2b8', speed: 8, kind: STAR, size: .4, spin: 5 }); this.Y.bubble('Отбил! Вот это лапка!', p, 2.4); } return n; }

  // ——— Что бывает с героем
  touch(eff, from, r, force = 7) {
    const Y = this.Y, F = this.fx, p = Y.pos, S = Y.sparks; if (Y.t < (this.safe ?? 0) || Y.title || Y.race || perched(Y)) return; this.safe = Y.t + 1.5; if (!Y.ride) { const dx = gap(p.x - from.x), dz = gapZ(p.z - from.z), L = Math.hypot(dx, dz) || 1; this.kick.set(dx / L * force, 0, dz / L * force); Y.hero.face('wow', 1.4); if (!Y.air) { Y.vy = 4; Y.air = .01; } } Y.shake = Math.max(Y.shake ?? 0, .07); sfx.boing(); const c = V3(p.x, 1 + (Y.lift ?? 0), p.z);
    if (eff === 'cold') { F.cold = 1.8; S.burst(c, 34, { color: ['#ffffff', '#bfe6ff'], solid: .8, speed: 4, kind: FLAKE, size: .4, spin: 3 }); } else if (eff === 'sticky') { F.sticky = 2; sfx.plop(1); S.burst(c, 24, { color: ['#ffb04a', '#ffd8a0'], solid: .9, speed: 3, grav: 8, size: .34 }); } else if (eff === 'ink') { F.ink = 2; Y.deeds.inky = 2; Y.deeds.inkC = new T.Color('#5a3a8a'); sfx.ink(); S.burst(c, 34, { color: ['#2a1640', '#7a4ab0'], solid: .9, speed: 4, grav: 8, size: .4 }); } else if (eff === 'dizzy') { F.dizzy = 2.2; S.burst(c, 24, { color: ['#d8ff8a', '#ffe07a'], solid: .5, kind: SMOKE, speed: 2.4, size: .8, a: .6 }); } else if (eff === 'zap') { F.dizzy = 1; sfx.crack(); S.burst(c, 40, { color: ['#fff6a0', '#8ad8ff'], speed: 6, kind: STAR, spin: 6 }); } else S.burst(c, 18, { color: '#ffffff', speed: 4, kind: STAR, spin: 5 });
    if (r) this.voice(r, 'ha');
  }
  // Двор спрашивает, куда на самом деле пойдёт герой: липкое тормозит, пыльца кружит, ветер и дыра тянут
  sway(w, dt) {
    const F = this.fx, K = this.kick; if (perched(this.Y) && !this.Y.air) K.set(0, 0, 0); for (const k in F) if (F[k] > 0) F[k] -= dt; let x = w.x, z = w.z; const m = F.sticky > 0 ? .4 : F.cold > 0 ? .62 : 1; x *= m; z *= m; if (F.dizzy > 0) { const a = Math.sin(this.Y.t * 5) * .9 * Math.min(1, F.dizzy), s = Math.sin(a), c = Math.cos(a), q = x; x = q * c + z * s; z = z * c - q * s; } if (F.float > 0) { x *= .3; z *= .3; } x += K.x; z += K.z; K.multiplyScalar(Math.exp(-3.4 * dt)); if (K.lengthSq() < .02) K.set(0, 0, 0); return { ...w, x, z, v: w.v };
  }
  // ——— Снаряды
  shoot(r, to, { arc = .9, speed = 8.5, eff, s = 1, fx } = {}) { const k = r.K.k, D = k.shot, id = D.geo, a = this.at(r, k.hy + .25), o = this.pool[id]?.pop() ?? new T.Mesh(clay(SHOT[id], LOW), id === 'star' || id === 'cherry' || id === 'ink' ? shinyMat : clayMat); o.castShadow = true; const L = clamp(Math.hypot(to.x - a.x, to.z - a.z) / speed, .55, 1.6), g = 9 * arc; o.position.copy(a); o.scale.setScalar((D.s ?? 1) * s * (r.small > 0 ? .6 : 1)); this.Y.scene.add(o); const q = { o, id, r, D, v: V3((to.x - a.x) / L, (.35 - a.y) / L + g * L / 2, (to.z - a.z) / L), g, t: 0, life: L + .3, bounce: D.bounce ? 2 : 0, eff: eff ?? D.eff }; this.shots.push(q); return q; }
  free(q) { this.Y.scene.remove(q.o); (this.pool[q.id] ??= []).push(q.o); }
  spot(r, x, z, R, T0, c, done) { const o = this.spots.find(q => !q.visible); if (!o) return done?.(); o.visible = true; o.r = r; o.position.set(x, .14, z); o.scale.setScalar(R); o.material.uniforms.c.value.set(c); this.hazards.push({ r, t: 0, T: T0, step: k => { o.material.uniforms.k.value = k; }, end: () => { if (o.r !== r) return; o.visible = false; o.r = null; if (!r.good) done?.(); } }); }
  // Облако или лужа на земле: стоит t секунд и действует на того, кто вошёл
  cloud(r, x, z, R, t, eff, c, kind) { this.hazards.push({ r, t: 0, T: t, step: (k, dt) => { const Y = this.Y; for (let i = 0; i < 2; i++) if (Math.random() < dt * 26) { const a = rnd(6.28), q = Math.sqrt(Math.random()) * R; Y.sparks.add(x + Math.sin(a) * q, kind === SMOKE ? rnd(.2, 1.2) : .1, z + Math.cos(a) * q, { color: pick(c), solid: .7, kind, size: kind === SMOKE ? 1 : .6, life: 1, a: .5, vy: .2 }); } if (!r.good && Y.air < .5 && !Y.ride && Math.hypot(gap(Y.pos.x - x), gapZ(Y.pos.z - z)) < R) this.fx[eff] = Math.max(this.fx[eff] ?? 0, .8); } }); }
  // Волна по земле: перепрыгни
  wave(r, c) { const p = this.at(r); p.y = .25; sfx.thud(); this.Y.shake = .18; const R = 11; let done = false; this.hazards.push({ r, t: 0, T: 1.5, step: k => { const q = .8 + k * R, n = 26; for (let i = 0; i < n; i++) { const a = rnd(6.28); this.Y.sparks.add(p.x + Math.sin(a) * q, .2, p.z + Math.cos(a) * q, { color: pick(c), size: .5, life: .3, vy: 1.6, solid: .3 }); } const d = Math.hypot(gap(this.Y.pos.x - p.x), gapZ(this.Y.pos.z - p.z)); if (!done && Math.abs(d - q) < .6) { if (this.Y.air > .25 || this.Y.ride) { done = true; this.Y.bubble('Перепрыгнул! Кузнечик!', this.Y.pos, 2.6); sfx.chime(5); } else { done = true; if (!r.good) this.touch('', p, r, 8); } } } }); }
  fly(dt) {
    const Y = this.Y, S = Y.sparks, me = Y.pos; for (const q of [...this.shots]) { if (q.r.good) continue; const p = q.o.position; q.t += dt; q.v.y -= q.g * dt; p.addScaledVector(q.v, dt); q.o.rotation.x += dt * 7; q.o.rotation.z += dt * 4; if (Math.random() < dt * 40) S.add(p.x, p.y, p.z, { color: pick(q.D.c), size: .3, life: .5, kind: q.id === 'snow' ? FLAKE : q.id === 'star' ? STAR : GLOW, solid: q.id === 'ink' ? .8 : 0 }); let end = q.t > q.life + 1;
      if (q.mine) { const k = q.r.K.k; if (p.distanceTo(this.at(q.r, k.hy)) < .9 * q.r.s) { this.hit(q.r, 1, me); end = true; } } else if (!Y.ride && Math.hypot(gap(p.x - me.x), gapZ(p.z - me.z)) < .62 * q.o.scale.x && p.y < 1.7 + Y.air && p.y > Y.air - .2) { this.touch(q.eff, p, q.r); end = true; }
      if (!end && p.y < .25 && q.v.y < 0) { if (q.bounce-- > 0) { q.v.y = 4.6; p.y = .26; sfx.plop(1); } else { end = true; if (q.D.pool) this.cloud(q.r, p.x, p.z, 1.3, q.D.pool, q.eff, q.D.c, GLOW); } } if (end) { S.burst(p, 16, { color: q.D.c, solid: .5, speed: 3, size: .32, grav: 6, kind: q.id === 'snow' ? FLAKE : STAR }); const index = this.shots.indexOf(q); if (index >= 0) { this.shots.splice(index, 1); this.free(q); } } }
  }
  // Брошенная или разогнанная вещь тоже попадает
  thrown() { const L = this.all.filter(r => r.seen && r.hp > 0 && !(r.good > 0) && !(r.gone > 0)); if (!L.length) return; for (const q of this.Y.toys.all) { const v = q.v.length(); if (v < 4 || q.fixed || q === this.Y.builds.hold || q.b.isSleeping() || this.Y.t < (q.hot ?? 0)) continue; const p = q.o.position; for (const r of L) { const a = this.at(r, r.K.k.hy); if (p.distanceTo(a) < .75 * r.s + q.s * .6) { q.hot = this.Y.t + .6; const d = p.clone().sub(a).setY(0).normalize(); q.b.setLinvel({ x: d.x * 4, y: 4, z: d.z * 4 }, true); this.hit(r, 1, p); break; } } } }

  // ——— Сердечки и имя босса
  bar(r) { const k = r.K.k; if (k.boss) return this.show(r); let o = this.bars.get(r); if (!o) { o = new T.Sprite(new T.SpriteMaterial({ depthTest: false, transparent: true, fog: false })); o.renderOrder = 12; o.scale.set((k.hp * 32 + 12) / 44 * .42, .42, 1); this.bars.set(r, o); this.Y.scene.add(o); } o.material.map = pips(r.hp, k.hp); o.material.needsUpdate = true; o.t = 7; }
  show(r) { this.boss = r; if (!r) { this.el?.remove(); this.el = null; return; } const k = r.K.k; if (!this.el?.isConnected) { this.el = document.createElement('div'); this.el.className = 'foebar'; document.getElementById('ui').append(this.el); } this.el.style.setProperty('--c', k.gem); this.el.innerHTML = `<b>${k.name}</b><p>${Array.from({ length: k.hp }, (_, i) => `<i class="${i < r.hp ? 'on' : ''}"></i>`).join('')}</p>`; }
  update(dt, t) {
    const Y = this.Y; this.fly(dt); this.thrown(); for (const h of [...this.hazards]) { h.t += dt; if (!h.r.good) h.step?.(Math.min(1, h.t / h.T), dt); if (h.r.good || h.t >= h.T) { this.hazards.splice(this.hazards.indexOf(h), 1); h.end?.(); } }
    for (const [r, o] of this.bars) { o.t -= dt; const on = r.seen && !(r.good > 0) && o.t > 0; if (!on && o.t <= 0) { Y.scene.remove(o); o.material.dispose(); this.bars.delete(r); continue; } o.visible = on; o.position.copy(this.at(r, r.K.k.bar)); }
    const b = this.boss; if (b && (!b.war || b.good > 0 || Math.hypot(gap(b.x - Y.pos.x), gapZ(b.z - Y.pos.z)) > 17)) this.show(null); else if (b && !this.el?.isConnected) this.show(b);
    const F = this.fx.float > 0; this.wrap.visible = F; if (F) { this.wrap.position.set(Y.pos.x, Y.air + .8, Y.pos.z); this.wrap.scale.setScalar(1 + Math.sin(t * 5) * .04); Y.air = damp(Y.air, 2.4, 2.2, dt); Y.vy = .2; } else if (this.wasF) { sfx.pop(); Y.sparks.burst(V3(Y.pos.x, Y.air + .8, Y.pos.z), 26, { color: '#c8f0ff', kind: RING, speed: 3, life: 1 }); } this.wasF = F; if (this.fx.dizzy > 0 && Math.random() < dt * 12) { const a = t * 6; Y.sparks.add(Y.pos.x + Math.sin(a) * .5, 2 + Y.air, Y.pos.z + Math.cos(a) * .5, { color: '#ffe07a', kind: STAR, size: .28, life: .5 }); } if (this.fx.sticky > 0 && Math.random() < dt * 16) Y.sparks.add(Y.pos.x + rnd(-.3, .3), .15, Y.pos.z + rnd(-.3, .3), { color: '#ffb04a', solid: .9, size: .3, life: .6 });
  }
  shift(x, z) { for (const q of this.shots) { q.o.position.x += x; q.o.position.z += z; } for (const o of this.spots) { o.position.x += x; o.position.z += z; } }
  // Герой ушёл с карты или начал гонку
  clear() { for (const q of this.shots) this.free(q); this.shots = []; for (const h of this.hazards) h.o?.removeFromParent(); this.hazards = []; for (const o of this.spots) { o.visible = false; o.r = null; } for (const o of this.bars.values()) { this.Y.scene.remove(o); o.material.dispose(); } this.bars.clear(); this.show(null); this.fx = {}; this.kick.set(0, 0, 0); this.wrap.visible = this.wasF = false; for (const r of this.all) { r.act = null; r.war = 0; r.hide = false; } }
}

// ——— Приёмы. range = с какого расстояния, step каждый кадр: S.t = сколько идёт; вернуть true = закончил
const aim = (F, lead = .35) => { const p = F.Y.pos, v = F.Y.body.linvel(); return V3(p.x + v.x * lead, 0, p.z + v.z * lead); }, once = (S, t, k) => S.t > t && !S[k] && (S[k] = 1), C = k => k.c ?? ['#ffffff', '#ffe07a'];
const ATK = {
  ball: { range: 6, step(F, r, S, dt, { A, turn, k }) { turn(A, 6); r.pitch = S.t < .55 ? -.35 * smooth(clamp(S.t / .5)) : .3; r.wave = .3; if (once(S, .6, 'a')) { sfx.whoosh(); F.shoot(r, aim(F)); } return S.t > 1.1; } },
  ball3: { range: 7.5, step(F, r, S, dt, { A, turn }) { turn(A, 4); r.wave = .4; const n = r.mad ? 5 : 3; S.i ??= 0; if (S.i < n && S.t > .6 + S.i * .3) { const p = aim(F, .3), a = S.i % 2 ? 1.5 : -1.5; if (S.i) { p.x += rnd(-1, 1) + a; p.z += rnd(-1.4, 1.4); } sfx.whoosh(); F.shoot(r, p, { speed: 9 }); S.i++; r.pitch = .3; } return S.t > 1.1 + n * .3; } },
  // Разгон по прямой: отойди в сторону. Промахнулся = кружится голова
  dash: { range: 6, step(F, r, S, dt, { d, A, turn, go, k, base }) { S.f = 14; S.amp = 1.2; const big = k.boss; if (S.t < .8) { turn(A, 8); r.y = base + Math.abs(Math.sin(S.t * 16)) * .18; r.pitch = -.2; if (k.move === 'roll') r.tip = (r.tip ?? 0) - dt * 9; if (Math.random() < dt * 30) F.Y.puff(F.at(r).setY(0), 2, .5); S.a = r.a; return false; } if (once(S, .8, 'a')) { sfx.whoosh(); sfx[k.cry]?.(2); } const v = big ? 8.5 : 9.5; if (k.move === 'roll') r.tip = (r.tip ?? 0) + dt * v / (k.mid * r.s); else r.pitch = .35; const ok = go(S.a, v); if (Math.random() < dt * 40) F.Y.sparks.add(F.at(r).x, r.y, F.at(r).z, { color: pick(C(k)), kind: STAR, size: .4, life: .6, spin: 4 }); if (d < .75 * r.s + .35 && F.Y.air < 1 && !S.b) { S.b = 1; F.touch(k.boss ? 'cold' : '', r, r, 9); return true; } if (!ok || S.t > 1.75) { if (!S.b) { r.stun = ok ? .9 : 1.7; if (!ok) { sfx.hit(); F.Y.shake = .06; } } return true; } } },
  ring: { range: 6.5, step(F, r, S, dt, { A, turn, go, base, k, d }) { S.amp = .9; const up = .55, air = k.move === 'leap' ? 1.05 : .75, H = k.move === 'leap' ? 5 : 2.4; if (S.t < up) { turn(A, 4); r.pitch = -.15; r.k = 1 - .14 * smooth(S.t / up); return false; } const q = (S.t - up) / air; if (q < 1) { r.y = base + 4 * q * (1 - q) * H; if (k.move === 'leap' && d > 3) go(r.a, 4.5); return false; } if (once(S, up + air, 'a')) { r.y = base; F.wave(r, C(k)); F.Y.puff(F.at(r).setY(0), 24, 1); if (r.mad) F.hazards.push({ r, t: 0, T: .55, end: () => !r.good && F.wave(r, C(k)) }); } return S.t > up + air + .6; } },
  // Молнии: сначала круг на земле
  bolt: { range: 4.5, step(F, r, S, dt, o) { r.wave = .4; if (once(S, .1, 'a')) strike(F, r, aim(F, .2)); if (S.t < .9) o.go(o.A, 1.4); return S.t > 1.5; } },
  bolt3: { range: 7, step(F, r, S, dt, { A, turn }) { turn(A, 3); r.wave = .4; S.i ??= 0; S.amp = 1; const n = r.mad ? 5 : 3; if (S.i < n && S.t > .2 + S.i * .42) { const p = aim(F, .3); if (S.i % 2) { p.x += rnd(-2.4, 2.4); p.z += rnd(-2.4, 2.4); } strike(F, r, p); sfx.thud(); S.i++; } return S.t > 1.4 + n * .42; } },
  beam: { range: 3.4, step(F, r, S, dt, { d, A, go }) { const Y = F.Y, p = F.at(r), me = Y.pos; if (S.t < .7) { if (d > 1) go(A, 3.4); r.bank = Math.sin(S.t * 22) * .1; return false; } if (once(S, .7, 'a')) sfx.spell(1); for (let i = 0; i < 3; i++) { const h = rnd(1), a = rnd(6.28), q = (1 - h) * 1.3 * r.s * .8; Y.sparks.add(p.x + Math.sin(a) * q, p.y * h, p.z + Math.cos(a) * q, { color: pick(C(r.K.k)), kind: RING, size: .3, life: .5, vy: 2.4 }); } if (d < 1.9 * r.s * .8 && !Y.ride) { F.fx.dizzy = 0; Y.air = damp(Y.air, Math.max(.6, p.y - 1.3), 3, dt); Y.vy = .3; F.kick.set(gap(r.x - me.x) * 2, 0, gapZ(r.z - me.z) * 2); Y.hero.root.rotation.y += dt * 8; S.got = 1; } else if (d > 1) go(A, 2); if (S.t > 2.5) { if (S.got) { F.fx.dizzy = 1; F.voice(r, 'ha'); } return true; } } },
  // Ветер сдувает героя и вещи
  gust: { range: 4.6, step(F, r, S, dt, { d, A, turn }) { const Y = F.Y; if (S.t < .8) { turn(A, 6); r.pitch = -.3 * S.t; return false; } if (once(S, .8, 'a')) { sfx.whoosh(); mutter(r.K.k.talk, 'ha'); } r.pitch = .25; const p = F.at(r, .4), R = 6.5 + r.s; for (let i = 0; i < 3; i++) Y.sparks.add(p.x + rnd(-.4, .4), p.y + rnd(-.3, .3), p.z + rnd(-.4, .4), { color: '#ffffff', solid: .5, kind: i ? SMOKE : RING, size: rnd(.4, .9), grow: 1.4, a: .35, life: .7, vx: Math.sin(r.a) * 9 + rnd(-2, 2), vz: Math.cos(r.a) * 9 + rnd(-2, 2) }); const off = Math.abs(Math.atan2(Math.sin(A - r.a), Math.cos(A - r.a))); if (d < R && off < .6 && !Y.ride) { F.kick.x = damp(F.kick.x, Math.sin(r.a) * 8, 6, dt); F.kick.z = damp(F.kick.z, Math.cos(r.a) * 8, 6, dt); S.got = 1; } blow(F, r, dt, R, 1); if (S.t > 2) { if (S.got) F.voice(r, 'ha'); return true; } } },
  // Дыра затягивает всё вокруг, а потом икает и всё отбрасывает
  pull: { range: 7, step(F, r, S, dt, { d }) { const Y = F.Y, p = F.at(r); S.amp = 1.2; if (S.t < .5) return false; if (once(S, .5, 'a')) sfx.gate(); if (S.t < 3) { r.bank = Math.sin(S.t * 10) * .08; for (let i = 0; i < 3; i++) { const a = rnd(6.28), q = rnd(3, 6.5); Y.sparks.add(p.x + Math.sin(a) * q, rnd(.3, 3), p.z + Math.cos(a) * q, { color: pick(C(r.K.k)), kind: STAR, size: .34, life: .8, vx: -Math.sin(a) * q * 1.1 + Math.cos(a) * 2, vz: -Math.cos(a) * q * 1.1 - Math.sin(a) * 2, vy: .7 }); } const g = Math.max(0, 1 - d / 12) * 7.5; if (!Y.ride) { F.kick.x = damp(F.kick.x, gap(r.x - Y.pos.x) / (d || 1) * g, 5, dt); F.kick.z = damp(F.kick.z, gapZ(r.z - Y.pos.z) / (d || 1) * g, 5, dt); } blow(F, r, dt, 9, -1); if (d < 1.5 && !Y.ride) S.t = 3; return false; } if (once(S, 3, 'b')) { sfx.croak(); sfx.pop(); r.k = 1.3; Y.sparks.ring(p, 50, { color: C(r.K.k)[0], speed: 10, size: .6, kind: STAR }); if (d < 3) F.touch('dizzy', r, r, 11); F.thrust(r, 8); } return S.t > 3.7; } },
  tongue: { range: 6.5, step(F, r, S, dt, { d, A, turn }) { const Y = F.Y; if (S.t < .7) { turn(A, 7); r.pitch = -.2; S.p = V3(Y.pos.x, 0, Y.pos.z); return false; } if (once(S, .7, 'a')) sfx.croak(); r.pitch = .15; const q = clamp((S.t - .7) / .28), e = S.got || q >= 1 ? clamp(1 - (S.t - .98) / .45) : q, a = F.at(r, 1), to = S.got ? V3(Y.pos.x, 0, Y.pos.z) : S.p; for (let i = 0; i < 16; i++) { const j = i / 16 * e; Y.sparks.add(a.x + (to.x - a.x) * j, a.y + (.9 - a.y) * j, a.z + (to.z - a.z) * j, { color: '#ff7a9a', solid: 1, size: .5, life: .09 }); } if (!S.got && q > .8 && q < 1 && !Y.ride && Y.air < .8 && Math.hypot(gap(Y.pos.x - S.p.x), gapZ(Y.pos.z - S.p.z)) < 1.1) { S.got = 1; sfx.plop(1); F.kick.set(gap(r.x - Y.pos.x) * 2.6, 0, gapZ(r.z - Y.pos.z) * 2.6); F.voice(r, 'ha'); } if (S.t > 1.45) { if (S.got) F.touch('sticky', r, null, 6); return true; } } },
  spore: { range: 4.6, step(F, r, S, dt, { A, turn, base }) { turn(A, 5); if (S.t < .7) { r.k = 1 - .2 * smooth(S.t / .7); return false; } if (once(S, .7, 'a')) { r.k = 1.25; sfx.sneeze(); const p = aim(F, .3); F.Y.puff(F.at(r).setY(0), 14); F.cloud(r, p.x, p.z, r.K.k.boss ? 3 : 1.9, 4.2, 'dizzy', ['#d8ff8a', '#ffe08a', '#c8a0ff'], SMOKE); } return S.t > 1.2; } },
  // Пузырь догоняет медленно; поймал = герой всплыл. Лопается посохом или заклинанием
  bubble: { range: 7, step(F, r, S, dt, { A, turn }) { const Y = F.Y; turn(A, 3); r.wave = .3; if (once(S, .5, 'a')) { sfx.bubble(); const n = r.mad ? 3 : 2, a = F.at(r, 1); for (let i = 0; i < n; i++) { const o = new T.Mesh(F.wrap.geometry, film), w = r.a + (i - (n - 1) / 2) * .9; o.position.set(a.x + Math.sin(w), 1.4, a.z + Math.cos(w)); Y.scene.add(o); let pop = false; const p = o.position; F.hazards.push({ r, o, t: 0, T: 6, step: (k, dt) => { if (pop) return; const dx = gap(Y.pos.x - p.x), dz = gapZ(Y.pos.z - p.z), d = Math.hypot(dx, dz) || 1, v = 2.5 + k; p.x += (dx / d * v + Math.sin(Y.t * 2 + i * 3) * 1.2) * dt; p.z += (dz / d * v + Math.cos(Y.t * 2 + i * 3) * 1.2) * dt; p.y = 1.1 + Math.sin(Y.t * 2.4 + i) * .2; o.scale.setScalar(.7 * Math.min(1, k * 14)); if (d < .9 && !Y.ride && Y.t > (F.safe ?? 0)) { pop = true; o.visible = false; F.safe = Y.t + 2.6; F.fx.float = 2.2; sfx.bubble(); Y.hero.face('wow', 2); F.voice(r, 'ha'); } else if (r.good > 0 || d < 2.6 && Y.deeds.rest > .3) { pop = true; o.visible = false; sfx.pop(); Y.sparks.burst(p, 20, { color: '#c8f0ff', kind: RING, speed: 3 }); } }, end: () => Y.scene.remove(o) }); } } return S.t > 1.3; } },
  // Подкрался и щипнул. Росянка для этого ныряет под землю и выныривает рядом
  pinch: { range: 3.2, step(F, r, S, dt, { d, A, turn, go, k, base }) { const Y = F.Y, dig = k.move === 'dig'; if (dig && S.t < 1.5) { if (once(S, .01, 'z')) { sfx.crack(); Y.puff(F.at(r).setY(0), 16); } r.hide = S.t > .2; if (r.hide) { S.x = S.t > 1 ? S.x : 1; if (S.t < 1.1 && d > 1.3) go(A, 7, true); if (Math.random() < dt * 40) { const p = F.at(r); Y.sparks.add(p.x + rnd(-.5, .5), .15, p.z + rnd(-.5, .5), { color: ['#8a5a34', '#5a8a3a'][Math.random() * 2 | 0], solid: .9, size: .34, life: .5, vy: 2.4, grav: 9 }); } } return false; } if (dig && once(S, 1.5, 'u')) { r.hide = false; sfx.plop(1); Y.puff(F.at(r).setY(0), 20); r.k = 1.3; } const T0 = dig ? 1.5 : 0; if (S.t < T0 + .55) { turn(A, 8); if (!dig && d > 1.7) go(A, k.v * 1.7); r.pitch = -.3 * clamp((S.t - T0) / .5); return false; } if (once(S, T0 + .55, 'a')) { sfx.hit(); r.pitch = .55; r.wave = .4; if (d < 1.1 + r.s * .95 && Y.air < 1) F.touch(k.zone === 2 && k.boss ? 'ink' : '', r, r, 8); } return S.t > T0 + 1.1; } },
  // Босс зовёт помощников: двое из его мира просыпаются рядом
  summon: { range: 7, step(F, r, S, dt) { r.wave = .4; S.amp = 1; if (once(S, .6, 'a')) { sfx.horn(); let n = r.mad ? 2 : 1; for (const q of F.all) if (n && q.K.k.zone === r.K.k.zone && !q.K.k.boss && !(q.good > 0) && !q.war) { const a = rnd(6.28), x = wrap(r.x + Math.sin(a) * 3), z = wrapZ(r.z + Math.cos(a) * 3); if (!F.Y.free(x, z)) continue; q.gone = 0; q.x = x; q.z = z; q.hp = Math.min(2, q.K.k.hp); q.war = 0; q.cd = 1.5; F.Y.puff(F.at(q).setY(0), 20, 1); F.Y.sparks.burst(F.at(q, .6), 24, { color: C(r.K.k), kind: STAR, speed: 4 }); n--; } } return S.t > 1.4; } },
};
// Молния с неба в круг
function strike(F, r, p) { const Y = F.Y, c = C(r.K.k); F.spot(r, p.x, p.z, 1.7, P.grade ? .95 : 1.3, c[0], () => { sfx.crack(); sfx.thud(); Y.shake = .1; const g = V3(p.x, .2, p.z), up = r.seen ? F.at(r) : V3(p.x + rnd(-1, 1), 8, p.z); Y.magic.zap(up, g); Y.sparks.burst(g, 40, { color: ['#fff6a0', c[0], '#ffffff'], speed: 6, kind: STAR, spin: 6, up: .6 }); Y.flare({ x: p.x, y: 1, z: p.z, r: 9, c: '#ffe98a', k: 2.6, hold: .1, fade: .5 }); if (Math.hypot(gap(Y.pos.x - p.x), gapZ(Y.pos.z - p.z)) < 1.6 && !Y.ride && Y.air < 2) F.touch('zap', p, r, 6); }); }
// Ветер (1) или притяжение (-1) для вещей вокруг
function blow(F, r, dt, R, s) { for (const q of F.Y.toys.all) { const p = q.o.position, dx = gap(p.x - r.x), dz = gapZ(p.z - r.z), d = Math.hypot(dx, dz); if (d > R || d < .5 || q.fixed || q === F.Y.builds?.hold) continue; if (s > 0 && Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - r.a), Math.cos(Math.atan2(dx, dz) - r.a))) > .7) continue; const u = q.b.linvel(), k = 22 * dt * (1 - d / R * .6); q.b.setLinvel({ x: u.x + dx / d * k * s, y: u.y + k * .55, z: u.z + dz / d * k * s }, true); } }
Foes.prototype.thrust = function (r, v) { for (const q of this.Y.toys.all) { const p = q.o.position, dx = gap(p.x - r.x), dz = gapZ(p.z - r.z), d = Math.hypot(dx, dz); if (d < 6 && !q.fixed) { q.hot = this.Y.t + 1; this.Y.deeds.push(q, dx, dz, v, 4); } } };
