// Мост из мер: доски настоящей длины, поэтому ошибку видно. Короткий мост рушится, длинный упирается в остров.
import { T, V3, rnd, back, line } from '../core/engine.js';
import { Lesson, digits } from '../core/lesson.js';
import { clay } from '../core/clay.js';
import { clayMat, shinyMat } from '../core/assets.js';
import { words, STAR, FLAKE } from '../core/fx.js';
import { sfx } from '../core/sound.js';
import { toast, icon } from '../core/ui.js';
import { tr } from '../core/lang.js';
import { len } from '../data/bridge.js';
const L0 = -2.5, L1 = 2.5, GAP = L1 - L0, MAX = 26, TOP = .3, WOOD = [['#7a4422', '#d8975a'], ['#5a3a6a', '#b48ad0'], ['#2a6a5a', '#7ad0b0']];
const say1 = n => { const m = n / 1000 | 0, d = (n % 1000) / 100 | 0, c = (n % 100) / 10; return [m && `${m} м`, d && `${d} дм`, c && `${c} см`].filter(Boolean).join(' ') || '0 см'; };

export default class Bridge extends Lesson {
  constructor() {
    super(38, { back: { top: '#0a1440', mid: '#2a4a90', low: '#f0a88a', aurora: .7 }, hemi: ['#d8ecff', '#6a7ab0', 1.35], sun: ['#ffe0b8', 2] }); const s = this.scene;
    const add = (list, mat = clayMat) => { const o = new T.Mesh(clay(list), mat); o.receiveShadow = true; s.add(o); return o; }, tree = (x, z, k) => [['tube', '#5a3a28', x, .5 * k, z, [.1 * k, .6 * k, .1 * k]], ...[0, 1, 2].map(i => ['cone', ['#2a6a5a', '#e8f6ff'], x, (.9 + i * .5) * k, z, [(.62 - i * .15) * k, .8 * k, (.62 - i * .15) * k]])];
    add([['slab', ['#1c4a90', '#3f8ad0'], 0, -.8, -4, [40, .2, 18]]], shinyMat); this.water = add([['slab', ['#2a6ac0', '#6ac0f0'], 0, -.62, 0, [GAP + .6, .1, 3.4]]], shinyMat);
    add([['box', ['#8a9ac0', '#ffffff'], L0 - 3, -.5, -.2, [6, 1.5, 3.6]], ['box', ['#8a9ac0', '#ffffff'], L1 + 3, -.5, -.2, [6, 1.5, 3.6]], ...[-1, 1].flatMap(k => [['ball', '#ffffff', k * 3.5, .2, -1.3, [.9, .4, .6]], ['tube', ['#6a4424', '#b8793e'], k * 2.62, .5, .62, [.07, .6, .07]], ['tube', ['#6a4424', '#b8793e'], k * 2.62, .5, -.72, [.07, .6, .07]]]), ...tree(-4.3, -1.5, 1.2), ...tree(4.2, -1.6, 1.35), ...tree(3.3, -1.9, .9), ...[-9, -5, 0, 5, 9].map((x, i) => ['cone', ['#4a5a9a', '#f4f8ff'], x, 1, -11 - i % 2 * 2, [4, 5 + i % 3, 3]])]);
    this.flag = add([['tube', '#e8d8b0', 3.1, .9, .3, [.04, 1.2, .04]], ['cone', ['#c8324a', '#ff7a8a'], 3.34, 1.35, .3, [.17, .5, .05], [0, 0, -1.5708]]]);
    this.geo = WOOD.map(c => clay([['box', c, .5, 0, 0, 1]])); this.planks = Array.from({ length: MAX }, () => { const o = new T.Mesh(this.geo[0], clayMat); o.castShadow = true; o.visible = false; s.add(o); return o; }); this.tags = []; this.laid = [];
    this.saw = add([['disc', ['#7a88a0', '#e8f0ff'], 0, 0, 0, [.42, .05, .42], [1.5708, 0, 0]], ...Array.from({ length: 12 }, (_, i) => ['pyr', '#e8f0ff', Math.sin(i * .5236) * .43, Math.cos(i * .5236) * .43, 0, [.09, .16, .04], [0, 0, -i * .5236]]), ['ball', '#ffd24a', 0, 0, .05, .11]], shinyMat); this.saw.visible = false; this.way = { x: 5, y: 2.4, z: -2, r: 2.4 };
  }
  view(wide) { this.cam.position.set(0, 2.5, this.far(7.6, 4.2)); this.cam.lookAt(0, .75, 0); }
  reset() { this.home(); this.owl.root.scale.setScalar(.75); }
  home() { const H = this.hero.root; H.position.set(-3.25, .25, .1); H.rotation.set(0, .9, 0); this.hero.speed = 0; this.owl.root.position.set(3.75, .25, .35); this.owl.root.rotation.set(0, -.6, 0); }
  clear() { this.planks.forEach(o => { o.visible = false; o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); }); this.tags.forEach(o => o.removeFromParent()); this.tags = []; this.laid = []; this.saw.visible = false; }
  tag(text, x, y, size = .6) { const o = words(tr(text), { size, depth: false }); o.position.set(x, y, .7); this.scene.add(o); this.tags.push(o); return o; }
  // Положить k-ю доску: от x, длиной w
  plank(k, x, y, w, color = 0, z = 0, d = .9) { const o = this.planks[k]; o.geometry = this.geo[color]; o.visible = true; o.rotation.set(0, 0, 0); o.position.set(x, y, z); o.scale.set(Math.max(.02, w - .012), .16, d); return o; }
  show(t) {
    this.token = {}; this.clear(); this.home(); this.busy = false; this.kid = this.run.last.kid; this.hud.task(t.q, 'text'); const K = t.kind; this.water.visible = true;
    if (K === 'build') { this.kit(`<div class="said"></div><div class="opts">${t.planks.map((p, i) => `<button class="btn" data-a="add" data-v="${i}"><b>+</b><span>${p}</span></button>`).join('')}</div><div class="opts"><button class="btn" data-a="undo">${icon('undo')}<span>Убрать</span></button><button class="btn gold" data-a="ok">${icon('check')}<span>Готово</span></button></div>`, { add: v => this.add(+v), undo: () => this.undo(), ok: () => this.walkOver() }); this.count(); this.tag(t.text, 0, 1.75, .62); return; }
    if (K === 'num') { this.typed = ''; this.kit(`<div class="said"></div>${digits(`<button data-a="del" aria-label="Стереть">${icon('back')}</button><button data-a="ok" class="go" aria-label="Готово">${icon('check')}</button>`).replace('nump', 'nump six')}`, { n: v => { if (this.typed.length < 4) this.typed = String(+(this.typed + v)); this.typing(); }, del: () => { this.typed = this.typed.slice(0, -1); this.typing(); }, ok: () => this.number() }).classList.add('row'); this.typing(); const all = t.parts.reduce((s, p) => s + len(p), 0); this.unit = 4.6 / all; let x = -2.3; t.parts.forEach((p, i) => { const w = len(p) * this.unit; this.plank(i, x, 1.05, w, i); this.tag(p, x + w / 2, 1.55 + (w < 1 ? .35 : 0), .5); x += w; }); return; }
    if (K === 'cmp') { t.parts.forEach((p, i) => { this.plank(i, -1.6, 1.7 - i * .95, 3.2, i); this.tag(p, 0, 2.08 - i * .95, .5); }); this.kit(`<div class="opts">${[...t.parts, 'Одинаковые'].map((p, i) => `<button class="btn" data-a="pick" data-v="${i}"><span>${p}</span></button>`).join('')}</div>`, { pick: v => this.pick(+v) }); return; }
    t.list.forEach((n, i) => { const o = this.plank(i, -2.4, 2.1 - i * .75, n * .4, i, 0, .8); this.tween(.4, k => { o.scale.x = Math.max(.02, n * .4 * k); }, back); });
  }
  // ——— Построй мост
  sum() { return this.laid.reduce((s, p) => s + p, 0); }
  count() { const c = this.task.planks.map((p, i) => [p, this.laid.filter(x => x === this.mmOf(i)).length]).filter(x => x[1]); this.box.querySelector('.said').textContent = c.length ? c.map(([p, n]) => n > 1 ? `${p} × ${n}` : p).join(' + ') : '…'; }
  mmOf(i) { return this.task.steps ? 1000 : len(this.task.planks[i]); }
  add(i) {
    if (this.busy) return; const n = this.mmOf(i), was = this.sum(), u = GAP / this.task.a; if (this.laid.length >= MAX) return toast('Досок больше нет. Возьми подлиннее!'); if (was >= this.task.a * 1.25) return toast('Мост и так длинный. Убери лишнее! Уже торчит в море!');
    const o = this.plank(this.laid.length, L0 + was * u, TOP, n * u, i); this.laid.push(n); this.count(); sfx.plop(n > 500 ? 100 : n > 50 ? 10 : 1); this.tween(.3, k => { o.position.y = TOP + (1 - k) * 1.6; o.rotation.z = (1 - k) * .3; }, back).then(() => { if (o.visible) this.sparks.ring(o.position.clone().setY(TOP), 7, { color: '#fff', speed: 1, size: .16, life: .4, solid: .6 }); });
  }
  undo() { if (this.busy || !this.laid.length) return; this.laid.pop(); this.planks[this.laid.length].visible = false; sfx.out(); this.count(); }
  async walkOver() {
    if (this.busy) return; const T0 = this.token, t = this.task, S = this.sum(), H = this.hero, p = H.root.position; if (!S) return toast('Сначала положи доски! По воздуху ходят только птицы!'); this.busy = this.lock = true; const ok = S === t.a, end = ok ? 3.1 : S < t.a ? L0 + GAP * S / t.a - .05 : L1 - .35, go = async (a, b, y0, y1) => { H.root.rotation.y = 1.5708; H.speed = 1.6; const d = Math.abs(b - a) / 2.4; let k0 = 0; await this.tween(d, k => { p.set(a + (b - a) * k, y0 + (y1 - y0) * k, .1); if (k - k0 > .12) { k0 = k; sfx.step(); } }, line); H.speed = 0; };
    await go(-3.25, Math.max(-2.9, end), .25, .38); if (T0 !== this.token) return;
    if (ok) { const c = this.mid('[data-a=ok]'); this.right(c.x, c.y); H.root.rotation.y = .3; H.play('Cheer'); this.owl.jump(); this.sparks.fireworks(V3(0, 2.6, -1), 4, .2, this); this.planks.slice(0, this.laid.length).forEach((o, i) => this.after(i * .05, () => { sfx.note(i % 8); this.tween(.4, k => { o.position.y = TOP + Math.sin(k * 3.14) * .22; }); })); await this.wait(1.9); if (T0 !== this.token) return; await this.wow(); if (T0 === this.token) this.next(); return; }
    const need = t.steps ? `Положено досок: ${this.laid.length}, а нужно ${t.a / 1000}` : `Сложено ${say1(S)}, а нужно ${say1(t.a)}`;
    if (S < t.a) { sfx.crack(); this.planks.forEach((o, i) => { if (!o.visible) return; const a = o.position.y, r = rnd(-1.2, 1.2); this.tween(.7 + i * .02, k => { o.position.y = a - k * k * 1.3; o.rotation.z = r * k; }, line); }); H.play('Hit_A'); H.face('sad', 2); const x = p.x; await this.tween(.6, k => { p.set(x + k * .3, .38 + Math.sin(k * 3.14) * .7 - k * 1.05, .1); H.root.rotation.x = k * .6; }, line); sfx.splash(); this.sparks.burst(p, 50, { color: ['#dff2ff', '#fff'], speed: 4.4, solid: .7, kind: FLAKE, spin: 4 }); this.shake = .1; await this.wait(.6); }
    else { sfx.thud(); this.shake = .12; H.face('sad', 2); const o = this.planks[this.laid.length - 1]; await this.tween(.5, k => { o.rotation.z = Math.sin(k * 9) * .25 * (1 - k); }); }
    if (T0 !== this.token) return; await this.miss(`${t.why}. ${need}`); if (T0 !== this.token) return; H.root.rotation.x = 0; this.home(); this.planks.forEach(o => { o.visible = false; }); this.laid = []; this.busy = false; this.count();
  }
  // ——— Запиши число
  typing() { this.box.querySelector('.said').innerHTML = `${this.typed || '□'} <small>${this.task.u}</small>`; }
  async number() {
    if (this.busy) return; const t = this.task, T0 = this.token; if (!this.typed) return toast('Набери число'); if (+this.typed !== t.a) return this.miss(); this.busy = this.lock = true; const c = this.mid('.said'), all = t.parts.reduce((s, p) => s + len(p), 0), n = Math.min(24, Math.max(2, Math.round(all / { м: 1000, дм: 100, см: 10, мм: 1 }[t.u]))), w = 4.6 / n, S = this.saw; this.right(c.x, c.y); S.visible = true; sfx.creak();
    this.tags.forEach(o => { o.visible = false; }); await this.tween(.9, k => { S.position.set(-2.3 + 4.6 * k, 1.05 + Math.sin(k * 40) * .06, .5); S.rotation.z = -k * 22; if (Math.random() < .7) this.sparks.add(S.position.x, 1.1, .5, { color: '#ffe0a0', vx: rnd(-2, 0), vy: rnd(1, 3), grav: 7, life: .5, size: .16 }); }, line); if (T0 !== this.token) return;
    S.visible = false; sfx.crack(); const keep = t.cut ? Math.round(n * (1 - len(t.cut) / all)) : n; for (let i = 0; i < n; i++) { const o = this.plank(i, -2.3 + i * w, 1.05, w * .92, t.cut ? (i < keep ? 0 : 1) : i % 2 * 2); this.after(i * .03, () => { this.tween(.5, k => { o.position.y = 1.05 + Math.sin(k * 3.14) * .5; }).then(() => { if (i >= keep) this.tween(.6, k => { o.position.y = 1.05 - k * k * 2; }); }); if (i < 12) sfx.note(i % 8); }); } this.tag(`${t.a} ${t.u}`, 0, 2, .8); this.cheer1(T0);
  }
  async cheer1(T0) { this.hero.play('Cheer'); this.owl.jump(); this.sparks.burst(V3(0, 1.7, .4), 50, { color: ['#ffd24a', '#9fe0ff', '#fff'], speed: 4, kind: STAR, spin: 5 }); await this.wait(2); if (T0 !== this.token) return; await this.wow(); if (T0 === this.token) this.next(); }
  // ——— Сравни: доски вытягиваются до настоящей длины
  async pick(i) {
    if (this.busy) return; const t = this.task, T0 = this.token, L = t.parts.map(len), u = 4.7 / Math.max(...L); this.busy = this.lock = true; const c = this.mid(`[data-v="${i}"]`); sfx.whoosh(); await this.tween(.8, k => t.parts.forEach((_, j) => { const o = this.planks[j]; o.position.x = -1.6 + (-2.35 + 1.6) * k; o.scale.x = 3.2 + (L[j] * u - 3.2) * k; }), back); if (T0 !== this.token) return;
    if (i === t.a) { this.right(c.x, c.y); return this.cheer1(T0); } this.shake = .08; await this.miss(); if (T0 === this.token) this.busy = false;
  }
  async touch(i) { const t = this.task, T0 = this.token, o = this.planks[i]; if (this.busy) return; this.busy = true; sfx.stone(); await this.tween(.3, k => { o.position.z = Math.sin(k * 3.14) * .4; }); if (T0 !== this.token) return; if (i === t.a) { this.lock = true; const c = this.screen(o.position); this.right(c.x + 40, c.y); return this.cheer1(T0); } await this.miss(); if (T0 === this.token) this.busy = false; }
  down(x, y) { if (this.lock || this.task?.kind !== 'long') return this.poke(x, y); let best = -1, bd = 46; this.task.list.forEach((n, i) => { const p = this.planks[i].position, a = this.screen(V3(p.x, p.y, 0)), b = this.screen(V3(p.x + n * .4, p.y, 0)), d = Math.hypot(Math.max(0, a.x - x, x - b.x), a.y - y); if (d < bd) { bd = d; best = i; } }); if (best < 0) return this.poke(x, y); this.touch(best); }
  frame(dt) { this.hero.update(dt); this.owl.update(dt); this.flag.rotation.z = Math.sin(this.t * 2) * .02; this.water.position.y = Math.sin(this.t * 1.3) * .03; if (Math.random() < dt * 9) this.sparks.add(rnd(-5, 5), 5, rnd(-4, 1), { color: '#fff', solid: .7, kind: FLAKE, size: rnd(.08, .2), vy: -.9, vx: rnd(-.3, .3), life: 5, spin: 1 }); }
  where(ok) {
    const t = this.task; if (t.kind === 'build') { this.planks.forEach(o => { o.visible = false; }); this.laid = []; let S = ok ? t.a : t.a - this.mmOf(t.planks.length - 1); t.planks.forEach((_, i) => { while (S >= this.mmOf(i)) { S -= this.mmOf(i); this.laid.push(this.mmOf(i)); } }); if (!this.laid.length) this.laid = [this.mmOf(0), this.mmOf(0)]; return this.mid('[data-a=ok]'); }
    if (t.kind === 'num') { this.typed = String(ok ? t.a : t.a + 1); this.typing(); return this.mid('[data-a=ok]'); } if (t.kind === 'cmp') return this.mid(`[data-v="${ok ? t.a : (t.a + 1) % 3}"]`); const i = ok ? t.a : (t.a + 1) % t.list.length, p = this.planks[i].position; return this.screen(V3(p.x + t.list[i] * .2, p.y, 0));
  }
}
