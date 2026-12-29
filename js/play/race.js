// Большая гонка: два круга по Большому кольцу прямо на карте для прогулок (js/ring.js). Своей сцены у игры нет, она берёт сцену двора.
// Палец ведёт, без пальца транспорт сам медленно едет по дороге. Ворота с ответами: въехать в них или коснуться. Соперники всегда рядом, проигрыша нет.
import { T, V3, rnd, pick, clamp, damp } from '../core/engine.js';
import { Game } from '../core/game.js';
import { clay, LOW } from '../core/clay.js';
import { clayMat, env } from '../core/assets.js';
import { words, STAR, GLOW } from '../core/fx.js';
import { noise } from '../core/land.js';
import { Being } from '../core/crowd.js';
import { gap, near, nearZ, lift } from '../core/round.js';
import { say, sfx } from '../core/sound.js';
import { coins, toast, h, icon } from '../core/ui.js';
import { P, save } from '../core/save.js';
import { Yard } from '../yard.js';
import { RIDES } from '../rides.js';
import { lit, lightMat } from '../world.js';
import { Tricks } from './race-tricks.js';
import { road, spotOn, SITES, LEN, HALF, zoneAt, ZONES } from '../ring.js';

const HUE = ['#4ab8ff', '#ff7ac8', '#ffc23a'], LAPS = 2, V = 13, PLACE = ['', 'Первое место! Кубок, иди сюда!', 'Второе место! Первый просто был ближе к финишу!', 'Третье место! Целый пьедестал под ногами!', 'Четвёртое место! Зато видел все спины!'], PRIZE = [0, 5, 4, 3, 2], LR = [-1, 1];
// Соперники: кто едет (hero = второй герой), рост, на сколько ниже седла сидит, насколько смелый
const RIVALS = [{ hero: 1, lat: -3.2, k: .5 }, { being: 'toad', s: 1.7, dip: .35, lat: 1.2, k: -1 }, { being: 'frost', s: .8, dip: .28, lat: 3.3, k: -2 }];
// На чём они летают: каждую гонку следующие трое по кругу, без повторов и без транспорта героя
const POOL = ['pot', 'carpet', 'cloud', 'sled', 'unicorn', 'car', 'broom', 'hippo', 'owl', 'ship'];
// Транспорт для гонки: эти доступны всем, остальные надо купить в лавке. На коньках в гонке получался бег пешком, поэтому их нет
export const FREE = ['broom', 'pot', 'carpet', 'cloud', 'unicorn'], canRace = id => id !== 'skates' && RIDES[id] && (FREE.includes(id) || P.owned.includes(id)), raceRide = () => [P.raceRide, P.ride !== 'broom' && P.ride, 'carpet'].find(id => id && canRace(id));
const swirl = c => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: env.t, n: { value: noise() }, c: { value: new T.Color(c) }, k: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D n; uniform vec3 c; uniform float t, k; void main(){ float r = length(v), a = atan(v.y, v.x) + r * 2.6 - t * 1.6, f = texture2D(n, vec2(a * .318, r * .5 - t * .2)).r; gl_FragColor = vec4(c * (.35 + smoothstep(.45, .8, f) * .7 + r * r * .8) * k, .3 + .45 * r * r); }' });
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default class Race extends Game {
  constructor() {
    super(45, 8); const Y = this.Y = Yard.me ?? new Yard(); Object.assign(this, { scene: Y.scene, cam: Y.cam, sparks: Y.sparks, look: Y.look, hudCls: 'rc', zoom: 1.45, bowAt: { side: .3, rise: 1.2, far: 1.1, aim: 1.06 }, multi: true });
    // Ворота: три цвета, стоят в ряд поперёк дороги
    const arch = new T.TorusGeometry(1, .075, 7, 26, Math.PI), disc = new T.CircleGeometry(1, 26, 0, Math.PI); this.gates = HUE.map(c => { const o = new T.Group(), a = new T.Mesh(lit([[arch, [c, '#ffffff'], 0, 0, 0, 1]]), lightMat), d = new T.Mesh(disc, swirl(c)); o.add(a, d); o.a = a; o.d = d; return o; });
    this.cars = RIVALS.map(q => { const b = q.being && new Being(q.being); if (b) { b.o.scale.setScalar(q.s); b.amp = .3; b.f = 4; } return { ...q, b }; }); this.fun = new Tricks(this);
  }
  size(w, hh) { this.Y.eng = this.eng; super.size(w, hh); this.zoom = w < hh ? 1.85 : 1.45; this.Y.size(w, hh); }
  // Герой, совёнок и карта уже есть во дворе. Перед стартом прячем всё, что отвлекает
  dress() {
    const Y = this.Y; Y.title = 0; Y.race = this; Y.foes.clear(); Y.builds.clear(); Y.wonders.clear(); this.hopY = 0; this.was = this.was ?? Y.pos.clone(); Y.enter(); Y.k = 1; Y.cam.fov = 45; Y.cam.clearViewOffset(); Y.walker.attach(); Y.walker.stop(); this.hero = Y.hero; this.pal = Y.pal; this.owl = Y.owl;
    for (const { o } of Y.crowd.kinds) o.visible = false; Y.deeds.tama.hide(); if (Y.deeds.p) Y.deeds.p.o.visible = false; for (const f of Y.finds.list) f.o.visible = false;
  }
  reset() {
    const Y = this.Y, p = road(-3, 0); Object.assign(this, { prog: -3, last: spotOn(p.x, p.z).s, off: 0, site: -1, clock: 0, boost: 0, hold: 0, going: false, end: false, passed: null, gateS: null, fast: 0, hist: 0, lap: 1, rank: 4, wrongT: 0, done: false });
    Y.carry(p.x, p.z); Y.hero.root.rotation.y = p.a; Y.pal.root.rotation.y = p.a; const own = raceRide(); Y.rides.start(own, null); this.speed = 0; this.pace = 1; this.sway = 0; const n0 = P.raceN = (P.raceN ?? 0) + 1, pool = POOL.filter(id => id !== own); save(); this.cars.forEach((c, i) => { c.ride = pool[(n0 * 3 + Math.floor(n0 / 3) + i) % pool.length]; c.m = Y.rides.mount(c.ride, 1); }); Y.ride.a = p.a; Y.ride.t = Infinity;
    this.cars.forEach((c, i) => { c.s = -3 - (i % 2) * 2; c.at = c.lat; c.v = 0; c.a = p.a; c.w = rnd(6); Y.scene.add(c.m.o); if (c.b) Y.scene.add(c.b.o); }); { const D = this.cars[0].m.D; Y.pal.pose = D.pose === undefined ? 'sit' : D.pose; } this.fun.start(); this.gates.forEach(o => { o.visible = false; Y.scene.add(o); });
    const n = this.info = h('<div class="meters race"></div>'); this.hud.el.append(n); this.show2(); this.count();
  }
  async count() { if (!P.seen.race) { P.seen.race = 1; save(); toast(this.run.free ? 'Веди пальцем, собирай чудеса и обгоняй! Ветер не догонит!' : 'Веди пальцем и лети в ворота с верным ответом! Неверные бодаются!', 3000); } for (const [i, t] of ['3', '2', '1', 'Вперёд! Усы по ветру!'].entries()) { await this.wait(i ? .8 : .7); if (!this.hud) return; this.big(t); i < 3 ? sfx.tick?.() ?? sfx.tap() : (sfx.win(), this.going = true); } }
  speak() { if (this.task) super.speak(); }
  big(t) { document.querySelector('.count')?.remove(); const e = h(`<div class="count">${t}</div>`); this.hud?.el.append(e); }
  leave() {
    super.leave(); const Y = this.Y; if (!Y || Y.race !== this) return; this.fun.stop(); this.gates.forEach(o => { this.unlabel(o); Y.scene.remove(o); }); this.cars.forEach(c => { if (c.m) Y.scene.remove(c.m.o); if (c.b) Y.scene.remove(c.b.o); }); Y.rides.drop(); Y.walker.detach(); Y.race = null; Y.seen = null; for (const f of Y.finds.list) f.o.visible = true;
    Y.hero.root.scale.setScalar(Y.hero.L.scale); if (this.was) { Y.carry(this.was.x, this.was.z); this.was = null; } Y.hero.root.position.copy(Y.pos);
  }

  // ——— Задания и ворота
  unlabel(o) { if (o.tag) { o.remove(o.tag); o.tag.material.dispose(); o.tag = null; } }
  next() { if (this.run.free) { this.gateS = Infinity; this.passed = null; this.task = null; this.lock = true; this.end = true; this.hud.task('Кто быстрее?'); return; } if (this.run.done) { this.gates.forEach(o => { o.visible = false; }); this.end = true; this.hud.task('К финишу! Финиш заждался!'); say('К финишу! Финиш заждался!'); return; } super.next(); this.lock = true; }
  // Новое задание: ворота встают на следующем месте дороги, вопрос виден сразу
  show(task) {
    this.site++; const n = SITES.length; this.gateS = Math.floor(this.site / n) * LEN + SITES[this.site % n]; while (this.gateS < this.prog + 24) { this.site++; this.gateS = Math.floor(this.site / n) * LEN + SITES[this.site % n]; }
    this.passed = null; const L = task.opts, w = HALF * 2 / L.length; this.hud.task(task.q, String(task.q).length > 16 ? 'text' : '');
    this.gates.forEach((o, i) => { this.unlabel(o); o.visible = i < L.length; if (!o.visible) return; const lat = (L.length === 1 ? 0 : (i + .5) * w - HALF) * -1, p = road(this.gateS, lat); o.position.set(p.x, 0, p.z); o.rotation.y = p.a + Math.PI; o.lat = lat; o.v = L[i]; o.shut = 0; o.k = 0; const r = w / 2 * .94; o.a.scale.set(r, 2.9, 1.3); o.d.scale.set(r * .95, 2.75, 1); o.d.material.uniforms.k.value = 1; const len = String(o.v).length; o.tag = words(String(o.v), { size: len < 4 ? 1.9 : len < 7 ? 1.25 : .95, edge: '#241046', px: 110, k: 1.15, depth: false }); o.tag.position.y = 1.9; o.tag.renderOrder = 9; o.add(o.tag); });
  }
  at(o, y = 1.6) { return this.Y.screen(V3(o.position.x, y, o.position.z)); }
  async choose(o) {
    if (this.lock || o.shut) return; this.lock = true; const q = this.at(o), p = o.position;
    if (o.v === this.task.a) { this.passed = o; this.right(clamp(q.x, 30, this.w - 30), clamp(q.y, 90, this.h - 60)); for (const g of this.gates) if (g !== o) { g.visible = false; this.sparks.burst(V3(g.position.x, 1.4, g.position.z), 14, { color: '#ffffff', speed: 2 }); } this.sparks.burst(V3(p.x, 1.8, p.z), 50, { color: ['#ffd24a', '#fff2b8', '#8dffb0'], speed: 5, kind: STAR, spin: 5, life: 1.3 }); return; }
    // Неверные ворота пружинят: гонка замирает для всех, пока читают правило
    this.hold = 1; o.shut = 1; o.d.material.uniforms.k.value = .25; o.tag.material.opacity = .35; sfx.boing(); this.Y.shake = .12; if (this.gateS - this.prog < 7) this.push(this.gateS - 9); await this.wrong(); if (!this.hud) return; this.hold = 0; this.lock = false;
  }
  // Мягко вернуть героя на дорогу в точку s
  push(s) { const back = Math.max(0, this.prog - s), was = this.cars.map(c => c.s); if (back) this.tween(.35, k => { this.cars.forEach((c, i) => { c.s = was[i] - back * k; }); }); const Y = this.Y, from = { x: Y.pos.x, z: Y.pos.z }, p = road(s, clamp(this.off, -3, 3)); this.tween(.35, k => { const x = from.x + gap(p.x - from.x) * k, z = from.z + (p.z - from.z) * k, b = Y.body.translation(); Y.body.setTranslation({ x: near(x, b.x), y: b.y, z: nearZ(z, b.z) }, true); if (Y.ride) Y.ride.vx = Y.ride.vz = 0; }); }
  down(x, y, e) {
    if (this.end && this.done || !this.hud) return; if (!this.lock) { const L = this.gates.filter(o => o.visible && !o.shut).map(o => { const q = this.at(o); return [Math.hypot(q.x - x, q.y - y), o]; }).sort((a, b) => a[0] - b[0])[0]; if (L && L[0] < 46) { this.choose(L[1]); return; } }
    this.Y.walker.down(x, y, e);
  }
  move(x, y, e) { this.Y.walker.move(x, y, e); }
  up(x, y, e) { const w = this.Y.walker; if (w.ptr) w.ptr.moved = true; w.up(x, y, e); }
  // Место ответа на экране (для проверок игры): если до ворот далеко, подъехать к ним
  where(ok) { if (this.gateS - this.prog > 20) { this.going = true; const p = road(this.gateS - 13), Y = this.Y; this.jump(p); } const o = this.gates.find(o => o.visible && !o.shut && (o.v === this.task.a) === ok); this.lock = false; return o && this.at(o); }
  jump(p) { const Y = this.Y, b = Y.body.translation(); Y.body.setTranslation({ x: p.x, y: b.y, z: p.z }, true); Y.pos.set(p.x, 0, p.z); Y.focus.set(p.x, 0, p.z); Y.gy = lift(p.x, p.z); Y.ride.a = p.a; Y.ride.vx = Y.ride.vz = 0; Y.trail = []; Y.seen = null; this.prog = this.gateS - 13; this.last = spotOn(p.x, p.z).s; Y.camera(.016); }

  // ——— Езда. Двор спрашивает, куда ехать: w = что хочет палец
  want(dt, w) {
    const Y = this.Y, R = Y.ride; if (!R || !this.going || this.hold || this.done) return { x: 0, z: 0, v: 0, dir: R?.a };
    const aim = this.passed && this.gateS > this.prog ? this.passed.lat : clamp(this.off * .92, 1.2 - HALF, HALF - 1.2), q = road(this.last + 7, aim), auto = Math.atan2(gap(q.x - Y.pos.x), q.z - Y.pos.z), away = this.gateS - this.prog, out = Math.abs(this.off) - HALF;
    const slow = this.passed || this.end || away > 24 || away < 0 ? 1 : .42, top = V * slow * (this.boost > 0 ? 1.5 : 1) * (out > 1 ? .6 : 1); let dir = auto, v = top * (w.v > .1 ? 1 : .8);
    if (w.v > .1) { const d = Math.atan2(Math.sin(w.dir - auto), Math.cos(w.dir - auto)), help = this.passed ? .75 : clamp((P.grade ? .22 : .42) + out * .22, 0, .85); dir = auto + d * (1 - help); if (Math.cos(d) < -.35) { v *= .5; if ((this.wrongT += dt) > 1.6) { this.wrongT = -4; toast('Разворот! Дорога в другую сторону. Она не потерялась, это мы!'); } } else this.wrongT = Math.min(0, this.wrongT + dt); }
    const X = this.fun; if (X.lane !== null || X.side) { const p = road(this.last + 7, clamp(X.lane ?? this.off + X.side * 1.6, .8 - HALF, HALF - .8)), a = Math.atan2(gap(p.x - Y.pos.x), p.z - Y.pos.z), k = X.lane !== null ? .85 : .5; if (away > 22 || away < 0) dir += Math.atan2(Math.sin(a - dir), Math.cos(a - dir)) * k; } this.speed = damp(this.speed ?? 0, Math.min(v * X.v, V * 2.2), 3.5, dt); this.pace = clamp(this.speed / V, 0, 1); return { dir, v: this.speed, x: Math.sin(dir) * this.speed, z: Math.cos(dir) * this.speed };
  }
  // На сколько секунд вперёд смотрит камера: и на медленном ходу видно дорогу впереди
  ahead() { const R = this.Y.ride; return Math.min(1.6, (this.w < this.h ? 5 : 6.5) / Math.max(1, Math.hypot(R.vx || 0, R.vz || 0))); }
  tune(D) { return this.tuned?.id === D.id ? this.tuned : this.tuned = { ...D, soft: Math.max(D.soft, 3), turn: Math.max(D.turn, 4.4) }; }
  // Холмы: сцена двора, значит и поднимать фигуры на высоту земли умеет двор
  hillUp() { this.Y.hillUp(); }
  hillDown() { this.Y.hillDown(); }
  update(dt) { this.Y.tick(dt); if (this.hud || this.bowK !== null) this.frame(dt); if (this.bowK !== null) this.orbit(dt); this.gala?.tick(dt); }
  frame(dt) {
    const Y = this.Y, S = this.sparks, q = spotOn(Y.pos.x, Y.pos.z, this.last), t = this.t; let d = q.s - this.last; d -= LEN * Math.round(d / LEN); this.prog += d; this.last = q.s; this.off = q.off; const run = this.going && !this.hold && !this.done; if (run) this.clock += dt; this.boost -= dt; this.fun.frame(dt, run);
    // Далеко съехал с дороги: совёнок возвращает
    if (run && q.d > HALF + 9) { toast('Уголёк вернул тебя на дорогу. За шкирку, но бережно!'); sfx.hoot(); this.push(this.prog); }
    for (const g of Y.pads) { g.t = Math.max(0, g.t - dt); g.o.scale.setScalar(1 + Math.sin(t * 5 + g.x) * .06 + g.t * .5); if (run && g.t <= 0 && Math.hypot(gap(g.x - Y.pos.x), g.z - Y.pos.z) < 1.7) { g.t = 1; this.rush(.9); } }
    // Ворота
    const away = this.gateS - this.prog; if (this.hud && !this.end) { this.gates.forEach((o, i) => { if (!o.visible) return; o.k = damp(o.k, away < 46 || this.passed ? 1 : .55, 4, dt); o.scale.setScalar(o.k * (1 + Math.sin(t * 3 + i * 2) * .02)); if (o.tag) o.tag.visible = away < 60; });
      if (this.passed) { if (away < .3) { const o = this.passed; this.passed = null; this.lock = true; o.visible = false; this.rush(1.7); S.ring(V3(o.position.x, 1.5, o.position.z), 40, { color: ['#ffd24a', '#8dffb0', '#8ad8ff'], speed: 7, size: .4, kind: STAR }); this.gateS = Infinity; this.after(.9, () => this.hud && !this.done && this.next()); } }
      else if (this.task && !this.hold) { if (this.lock && this.going && away < 26 && away > 0 && this.run.res.length < (this.run.len || 1e9)) this.lock = false; if (!this.lock && away < .5) { const L = this.gates.filter(o => o.visible && !o.shut), o = L.sort((a, b) => Math.abs(a.lat - this.off) - Math.abs(b.lat - this.off))[0]; if (o) this.choose(o); } } }
    if (this.boost > 0) for (let i = 0; i < 3; i++) S.add(Y.pos.x + rnd(-.5, .5), Y.lift + rnd(.2, 1.2), Y.pos.z + rnd(-.5, .5), { color: pick(['#ffd24a', '#ff9a5a', '#fff2b8']), kind: pick([STAR, GLOW]), size: .4, life: .7, spin: 4 });
    this.rivals(dt, run); if (!Y.ride) { Y.pal.update(dt, 0); }
    const lap = Math.max(1, Math.floor(this.prog / LEN) + 1), n = 1 + this.cars.filter(c => c.s > this.prog).length; if (!this.done && (lap !== this.lap || n !== this.rank || Math.floor(t * 2) !== this.beat)) { if (lap > this.lap && (!this.run.len && !this.run.free || lap <= LAPS)) { this.big(this.run.len || this.run.free ? 'Последний круг! Жми на все пёрышки!' : `Круг ${lap}`); sfx.chime(7); } this.beat = Math.floor(t * 2); this.lap = lap; this.rank = n; this.show2(); }
    if (!this.done && this.end && this.prog >= LAPS * LEN) this.goal();
  }
  show2() { this.info.innerHTML = `${icon('race')}<b>${this.rank}</b> место ${icon('star')}<b>${this.fun.n}</b> <span>круг ${this.run.len || this.run.free ? `${Math.min(LAPS, this.lap)} из ${LAPS}` : this.lap}</span>`; }
  rush(t) { this.boost = t; sfx.whoosh(); }
  // Честный ход: pace = насколько сейчас замедлен герой (ворота, карамель, удар, обочина), и ровно так же в тот же миг замедляются все. Ускорения героя соперникам не достаются
  rivals(dt, run) {
    const Y = this.Y, t = this.t; this.cars.forEach((c, i) => {
      if (!i && run) this.sway += dt * this.pace; const lead = c.k + Math.sin(this.sway * .23 + c.w) * 7 + Math.sin(this.sway * .61 + c.w * 2) * 2.5, d = this.prog + lead - c.s, top = V * (1 + clamp(d / 24, -.3, .3)); c.v = run ? Math.min(c.v + V * dt, top * this.pace) : damp(c.v, this.done ? V * .5 : 0, 2.6, dt); const zip = this.fun.car(c, i, dt); c.s += c.v * zip * dt; c.wh = c.turnT > 0 ? (c.wh ?? 0) + dt * 13 : damp((c.wh ?? 0) % 6.283, 0, 6, dt);
      let want = c.lat + Math.sin(t * .5 + c.w) * .9; if (Math.abs(c.s - this.prog) < 3.4 && Math.abs(want - this.off) < 1.9) want = this.off + (c.at > this.off ? 1 : -1) * 2; c.at = damp(c.at, clamp(want, 1 - HALF, HALF - 1), 1.6, dt); const p = road(c.s, c.at), o = c.m.o, x = near(p.x, Y.focus.x), turn = Math.atan2(Math.sin(p.a - c.a), Math.cos(p.a - c.a)); c.a += turn * Math.min(1, dt * 6);
      const f = road(c.s + 1), b = road(c.s - 1); o.position.set(x, (c.m.D.h > .9 ? 1.25 : .1) + (c.y ?? 0) + Math.sin(t * 2.3 + i * 2) * .14, p.z); o.rotation.set(c.v / V * .08 - Math.atan((lift(f.x, f.z) - lift(b.x, b.z)) / 2), c.a + c.wh, -clamp(turn * 3, -.4, .4)); o.updateMatrixWorld(true);
      if (c.b) { const e = c.m.D.seat, s = o.localToWorld(V3(e[0], Math.max(.1, e[1] - c.dip * (['carpet', 'cloud', 'broom'].includes(c.ride) ? 1 : .1)), e[2])); c.b.o.position.copy(s); if (c.b.o.isInstancedMesh) c.b.o.position.y += lift(s.x, s.z); c.b.o.rotation.copy(o.rotation); c.b.update(dt); } else if (Y.ride) { const s = o.localToWorld(V3(...c.m.D.seat)), r = this.pal.root; r.rotation.order = 'YXZ'; r.position.copy(s); r.rotation.copy(o.rotation); }
      c.m.update(dt, c.v, turn * 3, c.hero ? this.pal : null); if (c.v > 4 && Math.random() < dt * 18) { const s = o.localToWorld(V3(0, .3, -1)); this.sparks.add(s.x, s.y, s.z, { color: ['#8dff7a', '#ffd24a', '#c8e8ff'][i], kind: STAR, size: .26, life: .6, spin: 3 }); }
    });
  }
  // Финиш: салют, место, время и рекорд
  async goal() {
    this.done = true; const n = this.rank = 1 + this.cars.filter(c => c.s > this.prog).length, Y = this.Y, p = Y.pos, key = this.run.free ? 'ringfree' : 'ring', old = P.best[key], best = !old || this.clock < old; if (best) P.best[key] = Math.round(this.clock * 10) / 10; save(); this.show2(); this.hud.task(''); this.big(PLACE[n]); say(PLACE[n]); sfx.win(); this.sparks.fireworks(V3(p.x, 5, p.z - 2), 9, .26, this); coins(PRIZE[n] + Math.min(6, Math.floor(this.fun.n / 12)), this.w / 2, this.h / 2);
    toast(`Время ${mmss(this.clock)}.${best ? ' Это рекорд!' : ` Рекорд ${mmss(old)}.`}`, 4200); await this.wait(2.6); if (!this.hud) return; Y.rides.drop(); if (this.run.free) this.exit(null); else this.finish();
  }
  bow() { if (this.Y.ride) this.Y.rides.drop(); this.done = true; super.bow(); }
  // Камера облетает героя: он стоит на холме, поэтому весь расчёт поднят на высоту земли
  orbit(dt) { const c = this.cam, u = lift(this.Y.pos.x, this.Y.pos.z); c.position.y -= u; super.orbit(dt); c.position.y = Math.max(c.position.y + u, lift(c.position.x, c.position.z) + .5); }
}
