// Что герой умеет на прогулке: заклинания, взмах посохом, прыжок с сальто. Кляксята с буквами, питомец и следы за героем.
import { RU, HUNT_EN, LETTERS_EN } from './data/english.js';
import { deepJump } from './antalya-life.js';
import { T, V3, rnd, pick, clamp, damp, smooth, line } from './core/engine.js';
import { Magic, SPELLS } from './core/spells.js';
import { WANDS } from './core/hero.js';
import { Being } from './core/crowd.js';
import { STAR, SMOKE, FLAKE, RING, words } from './core/fx.js';
import { DRAKES } from './data/folk.js';
import { PETS, TRAILS } from './data/shop.js';
import { P, save } from './core/save.js';
import { gap, near, gapZ, nearZ } from './core/round.js';
import { bag } from './core/learn.js';
import { sfx } from './core/sound.js';
import { inside } from './kubo.js';
import { reachUp } from './perch.js';
import { Tama } from './tama.js';
import { zoo } from './data/zoo.js';
// Слова, которые возвращают буквами кляксята: словарные для школы и короткие для малышей
export const WORDS = [['кот', 'дом', 'лес', 'сова', 'луна', 'лиса', 'снег', 'мяч', 'шар', 'сок', 'рыба', 'зима', 'суп', 'нос', 'мышь', 'санки'], ['ворона', 'собака', 'корова', 'мороз', 'город', 'пенал', 'тетрадь', 'ученик', 'учитель', 'молоко', 'одежда', 'петух', 'заяц', 'лисица', 'медведь', 'воробей', 'сорока', 'деревня', 'машина', 'берёза', 'ягода', 'погода', 'капуста', 'посуда', 'лопата', 'яблоко', 'огурец', 'ветер', 'платье', 'сапоги', 'коньки', 'картина', 'дорога', 'ребята', 'мебель', 'помидор', 'класс', 'мальчик', 'девочка', 'русский', 'народ', 'герой', 'совёнок', 'дракон']];
const ABC = [...'АБВГДЕЖЗИКЛМНОПРСТУЧШЯ'], ARC = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: new T.Color() } }, vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 p; uniform float k; uniform vec3 c; void main(){ float a = fract(atan(p.x, p.y) / 6.2832 + .5), h = k * 1.25, d = h - a, r = length(p); float s = step(0., d) * smoothstep(.5, 0., d) * smoothstep(.55, .8, r) * smoothstep(1., .93, r) * (1. - smoothstep(.75, 1., k)); gl_FragColor = vec4(c * s * 2.4, 1.); }' });
export class Deeds {
  constructor(Y) {
    this.Y = Y; Y.magic = new Magic(Y); this.tama = new Tama(Y); this.cool = this.rest = 0; this.wait = 1; this.tags = new Map(); this.best = null; this.beat = 0; this.blots = Y.crowd.all.filter(r => r.K.k.id === 'blot'); const s = Y.scene;
    const m = this.mark = new T.Group(); m.add(...[0, 1, 2].map(i => { const q = new T.Mesh(new T.RingGeometry(.62, .78, 14, 1, i * 2.094, 1.35).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffe07a', transparent: true, opacity: .9, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); q.renderOrder = 3; return q; })); m.visible = false; s.add(m);
    this.arc = new T.Mesh(new T.RingGeometry(.4, 1, 48, 1).rotateX(-Math.PI / 2), ARC); this.arc.frustumCulled = false; this.arc.renderOrder = 8; this.arc.visible = false; s.add(this.arc);
  }
  get spell() { return SPELLS[P.spell] ? P.spell : 'light'; }
  // ——— Цели
  at(q) { const f = this.Y.focus; if (q.r) { const r = q.r; return V3(near(r.x, f.x), r.y + (r.dy ?? 0) + (r.K.k.hy ?? (r.K.k.mode === 'fly' ? 0 : .6)) * r.s, nearZ(r.z, f.z)); } if (q.q) return q.q.o.position.clone(); if (q.th) return V3(near(q.th.x, f.x), 1.1, nearZ(q.th.z, f.z)); if (q.l !== undefined) { const l = this.Y.lamps[q.l]; return V3(near(l.lx, f.x), 2.6, nearZ(l.z, f.z)); } if (q.tree) return V3(near(q.tree.x, f.x), 2, nearZ(q.tree.z, f.z)); if (q.man) return V3(near(-3.9, f.x), 1.4, nearZ(9.2, f.z)); return V3(q.x, .6, q.z); }
  // Всё, до чего можно дотянуться, вокруг точки p
  *all(p, R, freeze = false) {
    const Y = this.Y, d = (x, z) => Math.hypot(gap(x - p.x), gapZ(z - p.z)); let k;
    for (const r of Y.crowd.all) if (r.seen && !(r.gone > 0) && (!r.hex || freeze && r.hex.bubble?.t > 0) && (k = d(r.x, r.z)) < R + r.s * .3) yield [{ r }, k, r.x, r.z]; for (const q of Y.toys.all) if (!q.fixed && q !== Y.builds.hold && (k = d(q.o.position.x, q.o.position.z)) < R) yield [{ q }, k, q.o.position.x, q.o.position.z]; for (const th of Y.things.list) if (th.cool <= 0 && !/jump|ride/.test(th.kind) && (k = d(th.x, th.z)) < R) yield [{ th }, k, th.x, th.z];
    for (let l = 0; l < Y.lamps.length; l++) { const L = Y.lamps[l]; if (!L.busy && (k = d(L.lx, L.z)) < R) yield [{ l }, k, L.lx, L.z]; } for (const tree of Y.trees) if (!tree.busy && Math.abs(gap(tree.x - p.x)) < R && (k = d(tree.x, tree.z)) < R) yield [{ tree }, k, tree.x, tree.z]; if ((k = d(-3.9, 9.2)) < R) yield [{ man: 1 }, k, -3.9, 9.2];
  }
  around(p, R) { return [...this.all(p, R)].sort((a, b) => a[1] - b[1]).map(x => x[0]); }
  // Кого заденет заклинание: чем ближе и прямее перед героем, тем лучше; сначала отбиваемся от тех, кто нападает
  select(x, y) {
    if (SPELLS[this.spell].all) return false;
    this.chosen = this.aim(1, { x, y })[0]?.r;
    this.beat = 0;
    return !!this.chosen;
  }
  aim(n = 1, tap) {
    const Y = this.Y, p = Y.pos, a = Y.hero.root.rotation.y, L = [], orbit = Y.orbit();
    let locked = false;
    for (const [q, d, x, z] of this.all(p, 12.5, this.spell === 'frost')) { if (q.r?.K.k.foe ? q.r.good || q.r.hide || !Y.foes.nearby(q.r) : d < .4) continue;
      if (orbit) {
        if (tap && !q.r?.K.k.foe) continue;
        const s = Y.screen(this.at(q));
        if (s.z < -1 || s.z > 1 || s.x < 0 || s.x > Y.w || s.y < 0 || s.y > Y.h) continue;
        const miss = Math.hypot(s.x - (tap?.x ?? Y.w / 2), s.y - (tap?.y ?? Y.h / 2));
        if (!tap && this.chosen && q.r === this.chosen) { locked = true; L.push([-1, q]); }
        else if (miss < (tap ? 46 : clamp(Math.min(Y.w, Y.h) * .15, 46, 86))) L.push([miss, q]);
        continue;
      }
      const t = Math.atan2(gap(x - p.x), gapZ(z - p.z)) - a, off = Math.abs(Math.atan2(Math.sin(t), Math.cos(t))), w = q.r ? (q.r.hex?.bubble ? 14 : q.r.K.k.id === 'blot' ? 9 : q.r.K.k.foe ? (q.r.war ? 24 : 10) : 2) : q.th ? 1 : q.q ? 1.4 : q.tree ? -4 : 0; L.push([d + off * 3.4 - w, q]);
    }
    if (!locked && !tap) this.chosen = null;
    return L.sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]); }
  // Когда под прицелом никого нет, посылаем луч к земле по центру кадра.
  sightPoint() {
    const Y = this.Y, p = Y.pos, g = Y.ground(Y.w / 2, Y.h / 2, .5);
    if (g && g.distanceTo(p) <= 9) return g;
    return V3(p.x - Math.sin(Y.yaw) * 9, .5, p.z - Math.cos(Y.yaw) * 9);
  }
  // ——— Заклинание
  cast() {
    const Y = this.Y, id = this.spell, D = SPELLS[id], h = Y.hero, S = Y.sparks; if (this.cool > 0 || Y.title) return false; this.cool = this.wait = D.cool; const W = WANDS[P.wand] ?? WANDS.wand0, beam = id === 'light', c = beam ? W.c : undefined, kind = beam ? W.kind : STAR, L = D.all ? [] : this.aim(beam ? W.n ?? 1 : 1); const point = Y.orbit() && !L.length ? this.sightPoint() : null; if (Y.builds.hold) { const A = this.aim(12), q = A.find(o => o.r?.K.k.foe && !(o.r.good > 0)) ?? A[0], a = h.root.rotation.y; h.play('Swing', { speed: 2.4, half: true }); return Y.builds.toss(q ? this.at(q) : point ?? V3(Y.pos.x + Math.sin(a) * 9, .6, Y.pos.z + Math.cos(a) * 9), q?.r); }
    if ((L[0] || (point && !D.all)) && !Y.ride) { const p = point ?? this.at(L[0]); this.face = Math.atan2(p.x - Y.pos.x, p.z - Y.pos.z); this.faceT = .35; } h.play('Spellcast_Shoot', { speed: 1.9 }); sfx.spell(Math.floor(rnd(4))); const from = V3(), tip = () => { const k = Y.sleeve.visible ? .17 : 1; Y.wandPoint(from); S.burst(from, Y.sleeve.visible ? 5 : 12, { color: c ?? D.c, speed: 2.2 * k, kind: id === 'frost' ? FLAKE : id === 'bubble' ? RING : STAR, size: .26 * k, life: .5, spin: 5 }); S.add(from.x,from.y,from.z,{kind:RING, color:(c ?? D.c)[0], size:.34*k, life:.36, grow:2*k}); return from.clone(); };
    if (id === 'wind') { Y.after(.12, () => { tip(); const a = point ? Math.atan2(point.x - Y.pos.x, point.z - Y.pos.z) : h.root.rotation.y; Y.magic.gale(V3(Y.pos.x + Math.sin(a), 0, Y.pos.z + Math.cos(a)), a, 12, p => { for (const q of this.around(p, 2.3)) this.whirl(q, p); }); }); return true; }
    if (id === 'dance') { Y.after(.12, () => this.party(V3(Y.pos.x, .4, Y.pos.z), 9)); return true; } if (id === 'stars') { Y.after(.12, () => { tip(); this.rain(Y.pos, 9); }); return true; }
    Y.after(.1, () => { const a = tip(); if (!L.length) { const r = h.root.rotation.y, to = point ?? V3(Y.pos.x + Math.sin(r) * 9, .5, Y.pos.z + Math.cos(r) * 9); Y.magic.bolt(id, a, () => to, { c, kind }).then(p => { Y.magic.boom(id, p, .8, c, kind); for (const q of this.around(p, id === 'fire' ? 3.6 : 1.4)) this.zap(id, q, p, true); }); return; }
      L.forEach((q, i) => Y.after(i * .07, () => Y.magic.bolt(id, a, () => this.at(q), { c, kind, bend: L.length > 1 ? (i % 2 ? 1.6 : -1.6) * Math.ceil(i / 2) * .8 : 0 }).then(p => { Y.magic.boom(id, p, 1, c, kind); this.zap(id, q, p); if (id === 'fire') { this.shock(p, 4, 7); for (const o of this.around(p, 3.8)) if ((o.r ?? o.th) !== (q.r ?? q.th)) this.zap('fire', o, p, true); } }))); }); return true;
  }
  // Заклинание id попало в цель q. p = откуда пришло, quiet = без лишнего шума (задело краем)
  zap(id, q, p, quiet) {
    const Y = this.Y, S = Y.sparks, M = Y.magic, me = p ?? Y.pos; if (q.r) return this.spellOn(id, q.r, me); if (q.th) return Y.things.fire(q.th); if (q.l !== undefined) return Y.blaze(q.l); if (q.tree) return Y.quake(q.tree); if (q.man) { Y.jolly = 1; sfx.boing(); if (!quiet) Y.onTalk?.('snowman'); return; } const o = q.q; if (!o) return; const b = o.o.position, dx = b.x - Y.pos.x, dz = b.z - Y.pos.z;
    if (id === 'lift' || id === 'bubble') { Y.toys.lift(o, Y.pos); if (id === 'bubble') M.wrap('bubble', () => ({ x: b.x, y: b.y - .75, z: b.z, s: Math.max(.7, o.s) }), 1.3, () => { sfx.pop(); S.burst(b, 16, { color: SPELLS.bubble.c, kind: 7, speed: 3, life: .8 }); }); } else if (id === 'frost') { M.wrap('ice', () => ({ x: b.x, y: b.y - .6 * o.s, z: b.z, s: .7 * o.s + .2 }), 2.6, () => { sfx.crack(); S.burst(b, 26, { color: SPELLS.frost.c, speed: 4, kind: STAR, spin: 5 }); }); this.push(o, dx, dz, 2, 0); }
    else if (id === 'size') { this.push(o, dx, dz, 1, 9); S.ring(b, 20, { color: '#8dff7a', speed: 4 }); } else if (id === 'change') { S.burst(b, 40, { color: ['#ff7ad8', '#ffd24a', '#6ae0ff', '#8dff7a'], kind: pick([4, 5, 6]), speed: 5, life: 1.6, spin: 5, grav: 3 }); this.push(o, rnd(-1, 1), rnd(-1, 1), 5, 6); } else this.push(o, dx, dz, id === 'fire' ? 0 : 7, id === 'fire' ? 0 : 3.6);
  }
  push(q, dx, dz, v, up) { const L = Math.hypot(dx, dz) || 1, b = q.b, u = b.linvel(); b.setLinvel({ x: u.x + dx / L * v, y: Math.min(11, u.y + up), z: u.z + dz / L * v }, true); if (v + up > 2) b.setAngvel({ x: rnd(-7, 7), y: rnd(-7, 7), z: rnd(-7, 7) }, true); }
  // Толчок по кругу: вещи отлетают, жители подпрыгивают
  shock(p, R, v) { for (const [q, d, x, z] of [...this.all(p, R)]) { const k = 1 - .6 * d / R, dx = gap(x - p.x), dz = gapZ(z - p.z); if (q.q) this.push(q.q, dx, dz, v * k, v * .55 * k); else if (q.r) { if (q.r.K.k.id === 'blot') this.pop(q.r); else if (q.r.K.k.foe && !(q.r.good > 0)) this.Y.foes.hit(q.r, 1, p); else this.hop(q.r, dx, dz, v * k * .5); } else if (q.tree) this.Y.quake(q.tree); } }
  hop(r, dx, dz, v) { const L = Math.hypot(dx, dz) || 1; if (r.K.k.mode === 'still') v = 0; r.wave = 1; this.Y.crowd.hex(r, .8, (r, dt, k) => { r.dy = Math.sin(k * Math.PI) * 1.1; r.tw = k * 6.283; const x = r.x + dx / L * v * dt, z = r.z + dz / L * v * dt; if (this.Y.free(x, z)) { r.x = x; r.z = z; } }, null, r.K.k.mode !== 'fly'); }
  // Житель под заклинанием
  spellOn(id, r, p) {
    const Y = this.Y, C = Y.crowd, M = Y.magic, S = Y.sparks, k = r.K.k, D = SPELLS[id], still = k.mode === 'still', f = Y.focus, at = () => r.hex ? { x: near(r.x, f.x), y: r.y + (r.dy ?? 0), z: nearZ(r.z, f.z), a: r.a, s: Math.max(.5, r.s * (r.k ?? 1)) } : null, here = (h = .7) => V3(near(r.x, f.x), r.y + (r.dy ?? 0) + h * r.s, nearZ(r.z, f.z)); if (k.id === 'blot') return this.pop(r, D.c); if (k.foe && !(r.good > 0)) return Y.foes.spell(id, r, p ?? Y.pos); if (r.hex) {
      if (id !== 'frost' || !r.hex.bubble) return;
      r.hex.bubble.t = 0; C.unhex(r); S.ring(here(),24,{ kind:FLAKE, speed:3.5, color:D.c, spin:4 }); sfx.chime(6);
    } if (!k.foe && !P.met.includes(k.id)) Y.greet(k, r); const fly = k.mode === 'fly';
    if (id === 'frost') { M.wrap('ice', at, 3.3); C.hex(r, 3.3, (r, dt) => { r.col = COLD; if (fly) r.dy = Math.max(-r.y, (r.dy ?? 0) - dt * 5); }, r => { sfx.crack(); S.burst(here(), 44, { color: D.c, speed: 5, kind: STAR, spin: 6, life: 1.1, grav: 6 }); r.wave = 1; }, true); }
    else if (id === 'bubble') { const shell = M.wrap('bubble', at, 3.5, () => { sfx.pop(); S.burst(here(), 34, { color: D.c, speed: 4, kind: 7, life: 1.2, size: .36 }); }); C.hex(r, 4.2, (r, dt, q) => { r.dy = q < .82 ? smooth(q / .82) * 3.8 : 3.8 * (1 - ((q - .82) / .18) ** 2); r.tw += dt * 1.5; r.tip = Math.sin(q * 16) * .25; }, () => { Y.puff(here(0), 10); sfx.boing(); }, true); r.hex.bubble = shell; }
    else if (id === 'lift') C.hex(r, 3.2, (r, dt, q) => { r.dy = 2.8 * Math.sin(q * Math.PI) ** .6; r.tw += dt * (4 + q * 6); r.tip = Math.sin(q * 22) * .35; if (Math.random() < dt * 30) { const p = here(rnd(1)); S.add(p.x + rnd(-.5, .5), p.y, p.z + rnd(-.5, .5), { color: pick(D.c), kind: STAR, size: .26, life: .7, vy: .8, spin: 4 }); } }, () => { Y.puff(here(0), 10); sfx.thud(); }, true);
    else if (id === 'size') { const to = (this.flip = !this.flip) ? (r.s > 1.6 ? 1.35 : 2) : .4; C.hex(r, 6, (r, dt, q) => { r.k = damp(r.k ?? 1, q > .9 ? 1 : to, 7, dt); }, () => { sfx.pop(); S.ring(here(), 18, { color: '#fff6a0', speed: 3 }); }); }
    else if (id === 'change') { M.wrap('mask', at, 5, () => { S.burst(here(), 26, { color: ['#ffd0f0', '#fff0c0'], solid: .7, kind: SMOKE, speed: 2.4, size: .8, a: .7, life: .8 }); sfx.pop(); }); C.hex(r, 5, r => { r.hide = true; }); }
    else if (id === 'fire') { const dx = gap(r.x - p.x) || rnd(-1, 1), dz = gapZ(r.z - p.z) || 1, L = Math.hypot(dx, dz); C.hex(r, 2.8, (r, dt, q) => { const e = Math.min(1, q / .36); r.col = SOOT; if (e < 1 && !still) { r.dy = 3 * 4 * e * (1 - e) * .8; r.tip = e * 6.283; const x = r.x + dx / L * dt * 4, z = r.z + dz / L * dt * 4; if (Y.free(x, z)) { r.x = x; r.z = z; } } else { r.dy = r.tip = 0; r.tw = Math.sin(q * 60) * .12; if (Math.random() < dt * 14) { const p = here(1.2); S.add(p.x, p.y, p.z, { color: '#5a504e', solid: .7, kind: SMOKE, size: .4, grow: 1.4, life: 1, vy: 1, a: .5 }); } } }, null, true); }
    else if (id === 'dance') this.jig(r, 6); else { r.hot = 0; if (P.met.includes(k.id) && !k.foe) Y.greet(k, r); const w = still ? .25 : .9; C.hex(r, .8, (r, dt, q) => { r.dy = Math.sin(q * Math.PI) * w; if (!still) r.tw = q * 6.283; }); }
  }
  jig(r, t) { const s = rnd() < .5 ? 1 : -1, still = r.K.k.mode === 'still', S = this.Y.sparks, f = this.Y.focus; this.Y.crowd.hex(r, t, (r, dt) => { const a = this.Y.t * 7.2 + r.q; r.dy = Math.abs(Math.sin(a)) * (still ? .12 : .42); r.tw += s * dt * (Math.sin(a * .25) > 0 ? 5 : -5) * (still ? .12 : 1); r.tip = Math.sin(a * .5) * .12; r.amp = 1; r.ph += dt * 10; r.wave = .8; if (Math.random() < dt * 2.4) S.add(near(r.x, f.x), r.y + 1.7 * r.s, nearZ(r.z, f.z), { color: pick(SPELLS.dance.c), kind: 5, size: .5, life: 1.3, vy: 1.1, vx: rnd(-.4, .4) }); }, null, r.K.k.mode !== 'fly'); }
  // Весёлый танец: музыка, огни и все вокруг
  party(p, R) { const Y = this.Y, C = SPELLS.dance.c, N = [0, 2, 4, 5, 4, 2, 0, 2, 4, 7, 5, 4]; sfx.merge(); for (let i = 0; i < 3; i++) Y.after(i * .14, () => Y.sparks.ring(p, 40, { color: C[i], speed: 7 + i * 2, kind: 5, size: .5, life: 1 })); for (const q of this.around(p, R)) { if (q.r) { if (q.r.K.k.id === 'blot') this.pop(q.r); else if (q.r.K.k.foe && !(q.r.good > 0)) Y.foes.spell('dance', q.r, p); else this.jig(q.r, 6); } } for (const h of [Y.hero, Y.pal]) if (!Y.ride) { h.play('Dance', { speed: 1.1 }); h.face('joy', 5); } N.forEach((n, i) => Y.after(.3 + i * .42, () => { sfx.note(n); Y.flare({ x: p.x + rnd(-5, 5), y: 1.5, z: p.z + rnd(-5, 5), r: 7, c: C[i % 3], k: 1.2, hold: .1, fade: .5 }); })); }
  // Звездопад. Две звезды остаются лежать находками
  rain(p, n) { const Y = this.Y, L = this.around(p, 8).filter(q => q.r).slice(0, 4), x0 = p.x, z0 = p.z; for (let i = 0; i < n; i++) Y.after(i * .17, () => { const q = L[i], a = rnd(6.28), r = rnd(2, 7), g = q ? this.at(q).setY(.2) : V3(x0 + Math.sin(a) * r, .2, z0 + Math.cos(a) * r); Y.magic.meteor(g).then(() => { if (q) this.zap('light', q); else if (i > n - 3 && Y.free(g.x, g.z)) Y.finds.put('star', g.x, g.z).life = 30; for (const o of this.around(g, 1.6)) if (o !== q) this.zap('light', o, g, true); }); }); }
  // Смерч подхватил
  whirl(q, c) { const Y = this.Y; if (q.r) { const r = q.r; if (r.K.k.id === 'blot') return this.pop(r); if (r.K.k.foe && !(r.good > 0)) return Y.foes.spell('wind', r, c); if (r.K.k.mode === 'still') { this.hop(r, 0, 0, 0); return; } let a = Math.atan2(gap(r.x - c.x), gapZ(r.z - c.z)), R = 1.2; Y.crowd.hex(r, 2.4, (r, dt, k) => { a += dt * 7; r.tw += dt * 11; r.dy = 2.8 * Math.sin(k * Math.PI); if (k < .7) { const x = c.x + Math.sin(a) * R, z = c.z + Math.cos(a) * R; if (Y.free(x, z)) { r.x = x; r.z = z; } } }, r => Y.puff(V3(near(r.x, Y.focus.x), 0, nearZ(r.z, Y.focus.z)), 8), true); } else if (q.q) { const b = q.q.o.position, dx = b.x - c.x, dz = b.z - c.z; if (Math.random() < .3) this.push(q.q, dz - dx * .3, -dx - dz * .3, 3, 2.4); } else this.zap('light', q, c, true); }
  // ——— Взмах посохом
  swing() {
    const Y = this.Y, h = Y.hero; if (Y.title || this.rest > 0) return; if (Y.ride) { if (Y.rides.act()) this.rest = this.restT = 1.6; return; } this.rest = this.restT = .55; h.play('Swing', { speed: 2.7, half: true }); Y.foes.parry(); Y.after(.12, () => Y.foes.parry()); sfx.whoosh(); this.spin = .42; const c = (WANDS[P.wand] ?? WANDS.wand0).c;
    ARC.uniforms.c.value.set(c[0]); this.arc.visible = true; Y.tween(.4, k => { ARC.uniforms.k.value = k; this.arc.position.set(Y.pos.x, .85 + Y.air, Y.pos.z); this.arc.scale.setScalar(2.1 + k * .9); this.arc.rotation.y = h.root.rotation.y + 2.6; }, line).then(() => { this.arc.visible = false; });
    Y.after(.13, () => { const p = V3(Y.pos.x, .3, Y.pos.z); Y.sparks.ring(p, 30, { color: c[0], speed: 7, size: .34, life: .45 }); Y.sparks.ring(p, 18, { color: '#e6ecff', solid: .8, kind: SMOKE, speed: 5, size: .6, life: .6, a: .45 }); Y.shake = Math.max(Y.shake ?? 0, .06); const L = this.around(Y.pos, 2.7); if (L.length) sfx.hit(); this.shock(Y.pos, 2.7, 8); for (const q of L) if (q.th || q.l !== undefined || q.man) this.zap('light', q, p, true); });
  }
  // ——— Прыжок; второе нажатие в воздухе = сальто, после него приземление с ударной волной
  jump() {
    const Y = this.Y, h = Y.hero; if (Y.title || deepJump(Y)) return;
    if (['s_quad', 'd_sup'].includes(Y.wonders?.aura?.id)) { Y.wonders.drop(); Y.vy = 4; sfx.hop(); return; }
    if (Y.ride) {
      const R = Y.ride, jumps = R.up > 0 ? R.jumps ?? 1 : 0;
      if (jumps >= 3) return;
      R.jumps = jumps + 1; R.vy = 7; R.up = R.up || .01; sfx.hop();
      if (jumps) sfx.chime(3 + jumps * 2);
      return;
    }
    if (!Y.air) { const up = reachUp(Y); Y.leap(Math.max(P.cube?.boots && inside(Y.pos.x) ? 2.5 : 1.3, up && up + 1)); sfx.hop(); return; }
    if (this.extraJumps >= 2) return;
    this.extraJumps = (this.extraJumps || 0) + 1;
    if (this.extraJumps === 2) {
      Y.vy = 7.6; sfx.whoosh(); sfx.chime(7);
      Y.sparks.ring(V3(Y.pos.x, Y.air + .3, Y.pos.z), 32, { color: '#ffdc73', speed: 5, kind: STAR, spin: 6, vy: -1.6 });
      return;
    }
    Y.vy = 7.2; sfx.whoosh(); sfx.chime(5); Y.tween(.55, k => { const a = smooth(k) * 6.283; h.body.rotation.x = a; h.body.position.set(0, .8 * (1 - Math.cos(a)), -.8 * Math.sin(a)); }).then(() => { h.body.rotation.x = 0; h.body.position.set(0, 0, 0); }); Y.sparks.ring(V3(Y.pos.x, Y.air + .4, Y.pos.z), 24, { color: '#8fd8ff', speed: 4.5, kind: STAR, spin: 4 });
  }
  landed() { if (!this.extraJumps) return; this.extraJumps = 0; const Y = this.Y, p = V3(Y.pos.x, .2, Y.pos.z); sfx.thud(); Y.shake = .1; Y.sparks.ring(p, 34, { color: '#cfe6ff', speed: 7, size: .4, life: .5 }); this.shock(Y.pos, 2.6, 5); }
  // ——— Кляксята
  pop(r, c) {
    if (r.gone > 0) return; const Y = this.Y, p = this.at({ r }), S = Y.sparks, ink = '#' + r.c.getHexString(), w = this.word(), mine = r.l && r.l === w?.[P.word.n]; r.gone = rnd(30, 55); r.seen = false; sfx.plop(1); sfx.giggle(); S.burst(p, 40, { color: [ink, ink, '#ffffff'], solid: .9, speed: 4.6, size: .4, life: 1, grav: 9, up: .7 }); S.burst(p, 20, { color: c ?? [ink, '#fff'], speed: 5, kind: STAR, spin: 5, life: 1 }); S.ring(V3(p.x, .1, p.z), 20, { color: ink, solid: .9, speed: 3.6, size: .5, life: .7 }); const g = this.tags.get(r); if (g) { this.tags.delete(r); Y.tween(.7, k => { g.position.y += .03; g.material.opacity = 1 - k; g.scale.multiplyScalar(mine ? 1.02 : .97); }).then(() => Y.scene.remove(g)); }
    Y.onCoin?.(mine ? 2 : 1, p); if (mine) { P.word.n++; sfx.chime(P.word.n + 1); if (P.word.n >= w.length) { const said = P.word.w; P.words = (P.words ?? 0) + 1; this.newWord(); Y.onWord?.(said, said.length, true); Y.onCoin?.(12, p); Y.joy('', V3(Y.pos.x, 0, Y.pos.z)); Y.after(3, () => Y.onWord?.(P.word.w, 0)); } else Y.onWord?.(P.word.w, P.word.n); save(); } r.l = null;
  }
  newWord() { const L = (RU() ? WORDS : HUNT_EN)[P.grade ? 1 : 0]; P.word = { w: L[bag('quest', L.length)], n: 0 }; }
  word() { if (!P.word?.w || /[а-яё]/i.test(P.word.w) !== RU()) this.newWord(); return P.word.w.toUpperCase(); }
  letters(dt, t) {
    const Y = this.Y, w = this.word(), need = w[P.word.n], f = Y.focus, L = this.blots.filter(r => r.seen && !(r.gone > 0)); for (const r of L) if (!r.l) r.l = !L.some(q => q.l === need) || Math.random() < .35 ? need : pick(Math.random() < .5 ? [...w] : RU() ? ABC : LETTERS_EN); if (L.length && !L.some(q => q.l === need)) { const r = L.at(-1); r.l = need; }
    for (const r of L) { let g = this.tags.get(r); if (g && g.l !== r.l) { Y.scene.remove(g); g = null; } if (!g) { g = words(r.l, { size: .72, color: '#ffffff', edge: '#2a1650' }); g.material.alphaTest = .04; g.material.depthWrite = true; g.l = r.l; Y.scene.add(g); this.tags.set(r, g); } g.position.set(near(r.x, f.x), r.y + (r.dy ?? 0) + 1.42 + Math.sin(t * 3 + r.q) * .05, nearZ(r.z, f.z)); const on = r.l === need; g.material.color.setRGB(...(on ? [1.15, 1, .5] : [.82, .86, 1])); } for (const [r, g] of this.tags) if (!L.includes(r)) { Y.scene.remove(g); this.tags.delete(r); }
  }
  // Кляксёнок дразнится и брызгает чернилами
  tease(r) { const Y = this.Y, p = this.at({ r }), ink = '#' + r.c.getHexString(); Y.sparks.burst(p, 18, { color: [ink, '#fff'], solid: .9, speed: 3, size: .3, life: .8, grav: 8, up: .8 }); r.up = 1; if (Math.hypot(gap(r.x - Y.pos.x), gapZ(r.z - Y.pos.z)) < 1.6 && !Y.ride) { this.inky = 1.6; this.inkC = r.c; sfx.ink(); Y.hero.face('wow', 1); } }
  // ——— Питомец: бежит рядом и сам приносит находки
  pet(dt, t) {
    const Y = this.Y, id = this.tryPet ?? P.pet, Z = zoo(id), D = Z ? null : PETS.find(q => q[0] === id)?.[3]; if (Z) this.tama.update(dt, t, id); else this.tama.hide(); if (this.petId !== id) { this.petId = id; if (this.p) { Y.scene.remove(this.p.o); this.p.free(); this.p = null; } if (D) { const b = this.p = new Being(D.k, D.c); b.o.scale.setScalar(D.s); b.o.position.copy(Y.pos); Y.scene.add(b.o); } } const b = this.p; if (!b) return; b.o.visible = !Y.title || Y.title === 3; const o = b.o.position, h = Y.hero.root, R = Y.ride;
    if (Y.title) { o.set(h.position.x + .75, D.fly ? 1.2 + Math.sin(t * 3) * .08 : 0, h.position.z + .55); b.o.rotation.y = -.2; b.amp = D.fly ? .8 : .2; b.f = D.f ?? 5; b.update(dt); return; } const a = h.rotation.y - 2.2; let tx = Y.pos.x + Math.sin(a) * 1.5, tz = Y.pos.z + Math.cos(a) * 1.5, q = null, bd = 6.5; if (!R) for (const f of Y.finds.list) { if (f.f.hop || f.f.fly || f.f.charm || f.y > 0 || f.t < 1) continue; const d = Math.hypot(gap(f.x - Y.pos.x), gapZ(f.z - Y.pos.z)); if (d < bd) { bd = d; q = f; } } if (q) { tx = near(q.x, o.x); tz = nearZ(q.z, o.z); }
    let dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz); if (d > 15) { o.set(tx, 0, tz); Y.puff(o, 10); d = 0; } const v = Math.min(d * 3.2, R ? 22 : 9.5) * (d > .25 ? 1 : 0); if (v > .1) { o.x += dx / d * v * dt; o.z += dz / d * v * dt; const w = Math.atan2(dx, dz) - b.o.rotation.y; b.o.rotation.y += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 9); } if (q && d < .7) { sfx.hop(); Y.finds.take(q); }
    const fly = D.fly || R; o.y = damp(o.y, fly ? (R ? Y.lift + .5 : 1.1) + Math.sin(t * 3) * .14 : 0, 5, dt); if (!fly && D.hop) o.y = Math.abs(Math.sin(t * 9)) * .3 * clamp(v / 2); b.amp = damp(b.amp, D.fly ? .8 : clamp(v / 3, .06, 1.1), 7, dt); b.f = D.f ?? 5 + v * 1.6; b.update(dt); if (D.spark && Math.random() < dt * (3 + v * 2)) Y.sparks.add(o.x + rnd(-.2, .2), o.y + .4, o.z + rnd(-.2, .2), { color: D.spark, kind: STAR, size: .22, life: .9, vy: .2, spin: 4 });
  }
  // ——— Каждый кадр
  update(dt, t, v) {
    const Y = this.Y, h = Y.hero; this.cool -= dt; this.rest -= dt; Y.magic.update(dt); if (this.spin > 0) { this.spin = Math.max(0, this.spin - dt); h.body.rotation.y = this.spin ? (1 - this.spin / .42) * 6.283 : 0; } if (this.faceT > 0) { this.faceT -= dt; if (v < 1) { const d = this.face - h.root.rotation.y; h.root.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 16); } }
    if ((this.beat -= dt) < 0) { this.beat = .12; this.best = SPELLS[this.spell].all ? null : this.aim()[0]; } const m = this.mark, q = this.best; if (q && !(q.r?.gone > 0)) { const p = this.at(q), big = q.r ? Math.max(.8, q.r.s * (q.r.k ?? 1)) : q.tree ? 1.3 : q.q ? .7 + q.q.s * .4 : .9, y = q.l !== undefined ? 2.2 : q.r && (q.r.y > 1 || q.r.dy > .3) ? p.y - .5 : .07; if (!m.visible) m.position.set(p.x, y, p.z); m.visible = true; m.position.x = damp(m.position.x, p.x, 18, dt); m.position.y = damp(m.position.y, y, 18, dt); m.position.z = damp(m.position.z, p.z, 18, dt); m.rotation.y += dt * 1.8; m.scale.setScalar(damp(m.scale.x, big * (1 + Math.sin(t * 6) * .06), 12, dt)); const c = SPELLS[this.spell].c[0]; if (this.mc !== c) { this.mc = c; for (const o of m.children) o.material.color.set(c); } } else m.visible = false;
    this.letters(dt, t); if (this.inky > 0) { this.inky -= dt; h.mat.color.set('#ffffff').lerp(this.inkC, clamp(this.inky) * .75); }
    this.dust(dt, v > 1 && !Y.ride, P.trail, Y.pos);
    if (h.robeFx && Math.random() < dt * 8) { const p = h.root.position; Y.sparks.add(p.x + rnd(-.35, .35), p.y + rnd(.1, 1.1), p.z + rnd(-.35, .35), { color: pick(h.robeFx.c), kind: h.robeFx.kind, size: rnd(.12, .26), life: 1.1, vy: h.robeFx.up ?? .3, spin: 3 }); }
  }
  // Волшебный след
  dust(dt, on, id, p) { const Y = this.Y, h = Y.hero, L = TRAILS.find(x => x[0] === id)?.[3]; if (L && on && Math.random() < dt * L.rate) { const a = h.root.rotation.y; for (let i = 0; i < (L.fan ?? 1); i++) Y.sparks.add(p.x - Math.sin(a) * .3 + rnd(-.25, .25) * (L.fan ? 0 : 1), L.fan ? .12 + i * .15 + Y.air : rnd(.05, .7) + Y.air, p.z - Math.cos(a) * .3 + rnd(-.25, .25) * (L.fan ? 0 : 1), { color: L.fan ? L.c[i] : pick(L.c), kind: L.kind, size: rnd(.2, .42), life: L.life ?? 1.4, vy: L.up ?? .5, vx: rnd(-.4, .4), vz: rnd(-.4, .4), spin: 3, grav: L.grav ?? 0, solid: L.solid ?? 0 }); } }
  // Дыхание дракона-жителя: у каждой породы своё
  breathe(r) { const Y = this.Y, k = r.K.k, kind = DRAKES[r.i % 5][0], big = k.s > 1.2, f = Y.focus; r.wave = 2; if (k.parts.length < 40) { const p = () => ({ p: V3(near(r.x, f.x) + Math.sin(r.a) * .4, r.y + .6 * r.s, nearZ(r.z, f.z) + Math.cos(r.a) * .4), a: r.a, down: .1 }); return Y.magic.breath(kind, p, .6, 2.4); } if (big) Y.shake = .08; const L = 2.5 * r.s; Y.magic.breath(kind, () => { const a = r.a + (k.mode === 'still' ? clamp(r.look, -1, 1) * .8 : 0); return { p: V3(near(r.x, f.x) + Math.sin(a) * L * .62, r.y + 2 * r.s, nearZ(r.z, f.z) + Math.cos(a) * L * .62), a, down: k.mode === 'still' ? .05 : .3 }; }, 1.7, 7); }
  leave() { this.chosen = null; this.mark.visible = false; this.Y.magic.clear(); for (const g of this.tags.values()) this.Y.scene.remove(g); this.tags.clear(); for (const r of this.Y.crowd.all) this.Y.crowd.unhex(r); }
  shift(x, z) { this.mark.position.x += x; this.mark.position.z += z; this.tama.shift(x, z); if (this.p) { this.p.o.position.x += x; this.p.o.position.z += z; } }
}
const COLD = new T.Color('#8fd0ff'), SOOT = new T.Color('#3a3234');
