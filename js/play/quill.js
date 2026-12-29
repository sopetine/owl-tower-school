// Письмо пером: слово звучит, ребёнок пишет его по буквам. Написанное верно оживает и улетает с совами.
import { T, V3, rnd, damp, back } from '../core/engine.js';
import { Lesson } from '../core/lesson.js';
import { clay } from '../core/clay.js';
import { clayMat, shinyMat } from '../core/assets.js';
import { glow, words, STAR } from '../core/fx.js';
import { sfx } from '../core/sound.js';
import { toast, icon } from '../core/ui.js';
import { S } from '../core/save.js';
const Y = 1.95, Z = .12, COLOR = ['#3a2208', '#c22a2a', '#1a7a3a'], same = (a, b) => a.replaceAll('ё', 'е') === b.replaceAll('ё', 'е');

export default class Quill extends Lesson {
  constructor() {
    super(38, { back: { top: '#0a0828', mid: '#2a2064', low: '#8a5a9a', aurora: .8 }, hemi: ['#ffe8d0', '#5a4080', 1.2], sun: ['#ffd8a0', 1.8] }); const s = this.scene; this.look.th = 1.05;
    const add = (list, mat = clayMat, to = s) => { const o = new T.Mesh(clay(list), mat); o.receiveShadow = true; to.add(o); return o; };
    add([['slab', ['#4a2a18', '#a0683a'], 0, -.15, 0, [7.5, .3, 3.2]], ...[-1, 1].map(k => ['slab', ['#2a1810', '#6a4024'], k * 3.2, -1.6, 0, [.4, 2.8, 2.4]])]);
    this.paper = add([['slab', ['#e8d0a0', '#fff6dc'], 0, Y, 0, [5.1, 1.75, .06]], ...[-1, 1].flatMap(k => [['tube', ['#c8a468', '#f6e4b8'], k * 2.6, Y, 0, [.17, 1.95, .17]], ['ball', '#e0a63c', k * 2.6, Y + 1.06, 0, .15], ['ball', '#e0a63c', k * 2.6, Y - 1.06, 0, .15]]), ['slab', '#d8bc88', 0, Y - .45, .035, [4.5, .025, .01]], ['tube', '#6a4024', -1.6, .5, -.1, [.07, 1.2, .07]], ['tube', '#6a4024', 1.6, .5, -.1, [.07, 1.2, .07]]]);
    add([['cup', ['#1a2a6a', '#5a7ae0'], 1.5, .2, .9, [.27, .4, .27]], ['disc', '#0a0a28', 1.5, .4, .9, [.23, .03, .23]], ['tube', ['#e8dcc0', '#fff8e8'], -1.5, .3, .95, [.12, .6, .12]], ['disc', '#c89a3a', -1.5, .02, .95, [.3, .05, .3]], ['slab', ['#7a2a3a', '#d85a6a'], -.4, .08, 1, [.9, .16, .6], [0, .2, 0]], ['slab', ['#2a5a4a', '#5ac0a0'], -.35, .22, 1, [.8, .13, .55], [0, -.1, 0]]], shinyMat);
    this.fire = glow('#ffb04a', 1.1, 1.4); this.fire.position.set(-1.5, .75, .95); s.add(this.fire);
    this.pen = new T.Group(); add([['ball', ['#7a4dff', '#f0e4ff'], 0, .72, 0, [.17, .62, .035]], ['tube', '#fff4d8', 0, .4, .01, [.022, 1, .022]], ['cone', ['#2a1a0a', '#c89a3a'], 0, -.08, 0, [.04, .2, .04], [3.1416, 0, 0]]], clayMat, this.pen); this.pen.rotation.set(.35, 0, -.55); s.add(this.pen); this.tip = V3(1.5, .75, .9); this.pen.position.copy(this.tip); this.ink = []; this.way = { x: 4.5, y: 3.4, z: -1, r: 2.8 };
  }
  view(wide) { this.cam.position.set(0, 2.2, this.far(5.9, 4)); this.cam.lookAt(0, 1.7, 0); }
  reset() { const p = this.hero.root; p.position.set(-2.55, 0, .75); p.rotation.set(0, .5, 0); this.owl.root.position.set(2.5, 0, .8); this.owl.root.rotation.set(0, -.5, 0); this.owl.root.scale.setScalar(.85); }
  wipe() { this.ink.forEach(o => o.removeFromParent()); this.ink = []; this.flash?.removeFromParent(); this.flash = null; }
  show(t) {
    this.token = {}; this.busy = false; this.wipe(); this.text = ''; this.bad = []; this.sel = -1; this.hud.task(t.q, 'text'); this.tip.set(1.5, .75, .9);
    this.kit(`<div class="opts"><button class="btn" data-a="peek">${icon('book')}<span>Показать</span></button></div><div class="abc ${t.keys.length > 14 ? 'all' : ''}" translate="no">${t.keys.map(c => `<button data-a="key" data-v="${c}">${c}</button>`).join('')}<button data-a="del" aria-label="Стереть">${icon('back')}</button><button data-a="ok" class="go" aria-label="Готово">${icon('check')}</button></div>`, { key: c => this.key(c), del: () => this.del(), ok: () => this.check(), peek: () => this.peek() });
    if (!S.voice || S.lang !== 'ru') this.after(.6, () => this.peek()); // голоса нет: слово показываем на две секунды
  }
  // Зрительный диктант: слово вспыхивает и гаснет
  async peek() { if (this.busy || this.flash) return; const T0 = this.token, o = this.flash = words(this.task.word, { size: 1, color: '#fff6c8', edge: '#7a3a08', depth: false }); const k = Math.min(1, 4.4 / o.scale.x); o.scale.multiplyScalar(k); o.position.set(0, Y + 1.5, .4); this.scene.add(o); sfx.chime(3); await this.wait(2); if (T0 !== this.token) return; await this.tween(.4, q => { o.material.opacity = 1 - q; }); if (T0 !== this.token) return; o.removeFromParent(); this.flash = null; }
  wide1() { return Math.min(.62, 4.5 / Math.max(1, this.text.length)); }
  at(i) { return V3((i - (this.text.length - 1) / 2) * this.wide1(), Y, Z); }
  draw() { this.ink.forEach(o => o.removeFromParent()); this.ink = [...this.text].map((c, i) => { const o = words(c, { size: Math.min(1.2, this.wide1() * 1.95), color: COLOR[this.bad.includes(i) ? 1 : this.won ? 2 : 0], edge: '', flat: true }); o.position.copy(this.at(i)); o.userData.s = o.scale.clone(); this.scene.add(o); return o; }); }
  key(c) {
    if (this.busy) return; const i = this.sel >= 0 ? this.sel : this.text.length; if (this.sel < 0 && this.text.length >= 12) return toast('Свиток закончился! Перо упёрлось в стенку!'); this.text = this.text.slice(0, i) + c + this.text.slice(i + 1); this.bad = this.bad.filter(x => x !== i); this.sel = this.bad[0] ?? -1; this.draw(); const p = this.at(i), o = this.ink[i]; this.tip.copy(p).add(V3(.05, -.2, .15)); sfx.tap();
    const s0 = o.userData.s; this.tween(.25, k => o.scale.copy(s0).multiplyScalar(Math.max(.01, k)), back); this.sparks.burst(p, 8, { color: ['#ffd24a', '#b48aff'], speed: 1.4, size: .18, life: .6 });
  }
  del() { if (this.busy || !this.text) return; const i = this.sel >= 0 ? this.sel : this.text.length - 1; this.text = this.text.slice(0, i) + this.text.slice(i + 1); this.bad = []; this.sel = -1; this.draw(); sfx.out(); }
  // Касание буквы на свитке: её можно заменить или стереть
  down(x, y) { if (this.lock || this.busy) return this.poke(x, y); let b = -1, d = 34; this.ink.forEach((o, i) => { const p = this.screen(o.position), q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; b = i; } }); if (b < 0) return this.poke(x, y); this.sel = this.sel === b ? -1 : b; sfx.tap(); }
  // Лишние, пропущенные и чужие буквы: какие отметить красным
  marks1() { const a = this.text, w = this.task.word, n = a.length, m = w.length, D = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => i && j ? 0 : i + j)); for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (same(a[i - 1], w[j - 1]) ? 0 : 1)); const L = []; let i = n, j = m; while (i) { if (j && D[i][j] === D[i - 1][j - 1] + (same(a[i - 1], w[j - 1]) ? 0 : 1)) { if (!same(a[i - 1], w[j - 1])) L.push(i - 1); i--; j--; } else if (j && D[i][j] === D[i][j - 1] + 1) j--; else { L.push(i - 1); i--; } } return L.sort((x, y) => x - y); }
  async check() {
    if (this.busy) return; if (!this.text) return toast('Сначала напиши слово! Перо соскучилось!'); const t = this.task, T0 = this.token;
    if (!same(this.text, t.word)) { this.bad = this.marks1(); this.draw(); this.shake = .06; await this.miss(t.why); if (T0 !== this.token) return; this.sel = this.text.length === t.word.length ? this.bad[0] ?? -1 : -1; if (this.text.length !== t.word.length) toast(this.text.length < t.word.length ? 'Буквы не хватает! Кто-то проспал!' : 'Есть лишняя буква! Она пролезла без билета!'); return; }
    this.busy = this.lock = true; this.text = t.word; this.won = true; this.sel = -1; this.draw(); this.won = false; const c = this.mid('[data-a=ok]'); this.right(c.x, c.y); this.hero.play('Cheer'); this.owl.jump();
    this.ink.forEach((o, i) => this.after(i * .09, () => { sfx.note(i % 8); const p = o.position.clone(); this.sparks.burst(p, 12, { color: ['#ffd24a', '#fff', '#9fe0ff'], speed: 2.4, kind: STAR, spin: 5 }); this.tween(.5, k => { o.position.y = p.y + Math.sin(k * 3.14) * .4; }); })); await this.wait(1.3); if (T0 !== this.token) return;
    sfx.whoosh(); const from = this.ink.map(o => o.position.clone()); await this.tween(1, k => this.ink.forEach((o, i) => { o.position.set(from[i].x * (1 + k * .6) + Math.sin(k * 6 + i) * .3 * k, from[i].y + k * k * 3.4, from[i].z + k); o.rotation.z = Math.sin(k * 5 + i) * k * .7; })); if (T0 !== this.token) return; await this.wow(); if (T0 === this.token) this.next();
  }
  frame(dt) { this.hero.update(dt); this.owl.update(dt); const p = this.pen.position; p.x = damp(p.x, this.tip.x, 12, dt); p.y = damp(p.y, this.tip.y + Math.sin(this.t * 2) * .04, 12, dt); p.z = damp(p.z, this.tip.z, 12, dt); this.fire.scale.setScalar(1.1 + Math.sin(this.t * 17) * .06 + Math.sin(this.t * 7) * .08); this.ink.forEach((o, i) => { if (!this.busy) o.position.y = Y + (i === this.sel ? Math.abs(Math.sin(this.t * 5)) * .14 : 0); }); if (Math.random() < dt * 3) this.sparks.add(rnd(-3, 3), .3, rnd(-1, 1), { color: '#ffe08a', vy: .5, life: 2.4, size: .13 }); }
  leave() { super.leave(); this.wipe(); }
  where(ok) { const w = this.task.word; this.bad = []; this.sel = -1; this.text = ok ? w : w.slice(0, -1) + (w.endsWith('щ') ? 'ч' : 'щ'); this.draw(); return this.mid('[data-a=ok]'); }
}
