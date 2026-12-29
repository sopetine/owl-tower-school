// Банк гоблинов: пример столбиком отпирает сейф. Монеты, слитки и сундучки двигаются так же, как цифры.
import { T, V3, rnd, back, line } from '../core/engine.js';
import { Lesson, digits } from '../core/lesson.js';
import { clay } from '../core/clay.js';
import { clayMat, shinyMat } from '../core/assets.js';
import { glow, STAR } from '../core/fx.js';
import { sfx, say } from '../core/sound.js';
import { toast } from '../core/ui.js';
import { D } from '../data/bank.js';
const NAME = ['единицы', 'десятки', 'сотни'], X = [1.75, 0, -1.75], MAX = 30;
const ITEM = [clay([['disc', ['#d8901e', '#ffe48a'], 0, .045, 0, [.2, .09, .2]], ['disc', '#fff0b0', 0, .095, 0, [.13, .012, .13]]]), clay([['slab', ['#c9801a', '#ffd860'], 0, .1, 0, [.5, .2, .24]], ['slab', '#fff0b0', 0, .205, 0, [.36, .02, .13]]]), clay([['box', ['#5a2a7a', '#9a5ac8'], 0, .16, 0, [.56, .32, .4]], ['tube', ['#7a3ca0', '#c08af0'], 0, .32, 0, [.2, .56, .2], [0, 0, 1.5708]], ['box', '#ffd24a', 0, .24, .2, [.13, .17, .06]]])];
// Место k-й вещи в кучке разряда i
const spot = (i, k) => i === 0 ? V3(X[0] + (k % 2 - .5) * .46 + (k / 20 | 0) * .1, .62 + (k / 4 | 0) * .1, .1 + (k % 4 > 1 ? .24 : -.24)) : i === 1 ? V3(X[1] + (k % 2 - .5) * .56, .62 + (k / 4 | 0) * .21, .1 + (k % 4 > 1 ? .16 : -.16)) : V3(X[2] + (k % 2 - .5) * .62, .62 + (k / 4 | 0) * .5, .1 + (k % 4 > 1 ? .24 : -.24));

export default class Bank extends Lesson {
  constructor() {
    super(40, { back: { top: '#0a0818', mid: '#1a1430', low: '#3a2a4a', aurora: 0 }, hemi: ['#ffe8c8', '#4a3a6a', 1.25], sun: ['#ffdca8', 1.9] }); const s = this.scene; this.look.ex = 1.08;
    const add = (list, mat = clayMat) => { const o = new T.Mesh(clay(list), mat); o.receiveShadow = true; s.add(o); return o; };
    add([['slab', ['#2a2438', '#5a5068'], 0, -.2, 0, [15, .4, 9]], ['slab', ['#3a3048', '#6a5c78'], 0, 3, -3, [15, 6.4, .5]], ...[-1, 1].flatMap(k => [['tube', ['#6a5a48', '#d8c49a'], k * 3.4, 2.6, -2.5, [.34, 5.4, .34]], ['slab', '#e0a63c', k * 3.4, .1, -2.5, [.9, .3, .9]], ['slab', '#e0a63c', k * 3.4, 5.1, -2.5, [.9, .3, .9]]]),
      ...X.flatMap((x, i) => [['tube', ['#4a3a5a', '#9a88b0'], x, .28, .1, [.62, .56, .5]], ['slab', ['#c89a4a', '#ffe0a0'], x, .57, .1, [1.45, .1, 1]]]), ['slab', '#8a7a68', 0, .02, 1.05, [6, .05, .08]], ['slab', '#8a7a68', 0, .02, 1.35, [6, .05, .08]]]);
    add([['disc', ['#1a1620', '#3a3440'], 0, 2.35, -2.72, [1.75, .1, 1.75], [1.5708, 0, 0]], ['ring', ['#a8742a', '#ffe08a'], 0, 2.35, -2.7, [1.7, 1.7, 1.2]]], shinyMat);
    this.shine = glow('#ffc84a', 6, .01); this.shine.position.set(0, 2.35, -2.5); s.add(this.shine);
    this.door = new T.Group(); this.door.position.set(-1.55, 2.35, -2.6); const leaf = new T.Mesh(clay([['tube', ['#5c6478', '#c4ccdc'], 1.55, 0, 0, [1.55, .3, 1.55], [1.5708, 0, 0]], ['ring', ['#a8742a', '#ffe08a'], 1.55, 0, .16, [1.25, 1.25, .8]]]), shinyMat); this.door.add(leaf); s.add(this.door);
    this.bolts = [0, 1, 2].map(i => { const o = new T.Mesh(clay([['ball', ['#7a2a3a', '#ff7a8a'], 0, 0, 0, .15]]), shinyMat); o.position.set(1.55 + (1 - i) * .55, .86, .2); this.door.add(o); return o; });
    this.wheel = new T.Mesh(clay([['ring', ['#c9801a', '#fff0b0'], 0, 0, 0, [.5, .5, 1]], ...[0, 1, 2].map(i => ['slab', '#e0a63c', 0, 0, 0, [1.05, .1, .1], [0, 0, i * 1.047]]), ['ball', '#fff0b0', 0, 0, .06, .15]]), shinyMat); this.wheel.position.set(1.55, -.1, .26); this.door.add(this.wheel);
    this.cart = add([['slab', ['#5a3420', '#a8703a'], 0, .3, 0, [.8, .3, .5]], ...[-1, 1].flatMap(a => [-1, 1].map(b => ['ball', '#2a2438', a * .27, .12, b * .22, .12]))]); this.cart.position.set(X[0], 0, 1.2); this.cart.castShadow = true;
    this.items = ITEM.map(g => Array.from({ length: MAX }, () => { const o = new T.Mesh(g, shinyMat); o.visible = false; s.add(o); return o; })); this.count = [0, 0, 0];
  }
  view(wide) { this.cam.position.set(0, 3.1, this.far(5.8, 4.9)); this.cam.lookAt(0, 2, 0); this.eye = this.cam.position.clone(); }
  reset() { this.hero.root.position.set(2.35, 0, -1.1); this.hero.root.rotation.set(0, -.35, 0); this.owl.root.position.set(2.05, 0, 1.9); this.owl.root.rotation.set(0, -.5, 0); this.owl.root.scale.setScalar(.8); this.gob = this.guest('goblin', 1.25); this.gob.o.position.set(-2.4, 0, -1.1); this.gob.o.rotation.y = .4; this.open = 0; }
  // Сколько вещей в кучке. Новые подпрыгивают
  pile(i, n) { const L = this.items[i]; n = Math.max(0, Math.min(MAX, n)); L.forEach((o, k) => { const on = k < n, was = o.visible; o.visible = on; if (!on) return; const p = spot(i, k); o.scale.setScalar(1); o.rotation.set(0, i ? 0 : k * .7, 0); if (was) o.position.copy(p); else { o.position.copy(p); this.tween(.3 + k * .012, q => { o.position.y = p.y + (1 - q) * 1.1; o.scale.setScalar(Math.max(.01, q)); }, back); } }); this.count[i] = n; }
  show(t) {
    this.token = {}; this.kid = !t.op || this.run.last.kid; this.find = !!t.bad; this.n = Math.max(...t.nums.map(n => String(n).length), String(this.find ? t.nums[0] : t.a).length); this.cols = t.nums.map(D); this.cur = [...this.cols[0]]; this.in = [0, 0, 0]; this.ans = this.find ? t.bad : D(t.a); this.len = this.find ? t.bad.length : String(t.a).length; this.at = this.find ? -1 : 0; this.done = []; this.lent = [false, false, false];
    this.hud.task(t.q, t.bad || !t.op ? 'text' : ''); [0, 1, 2].forEach(i => this.pile(i, 0)); [0, 1, 2].forEach(i => this.pile(i, t.op === '+' ? this.cols.reduce((s, c) => s + c[i], 0) : this.cur[i])); if (this.open) { sfx.shut(); this.tween(.4, k => { this.door.rotation.y = -(1 - k) * 1.9; }); this.open = 0; } this.bolts.forEach((b, i) => { b.visible = i < this.len; b.scale.setScalar(1); }); this.gob.amp = .4; this.draw();
  }
  draw() {
    const t = this.task, R = [...Array(this.n).keys()].reverse(), off = i => this.lent[i] || this.in[i], cell = (cls, x, more = '') => `<span class="${cls}" ${more}>${x}</span>`;
    const mark = R.map(i => cell('mk', this.find ? '' : t.op === '+' ? this.in[i] || '' : off(i) ? this.cur[i] : '')).join(''), rows = t.op ? this.cols.map((c, r) => cell('sg', r ? t.op : '') + R.map(i => { const v = i < String(t.nums[r]).length ? c[i] : ''; return t.op === '−' && !r && !this.find ? `<button data-a="lend" data-v="${i}" class="${off(i) ? 'cut' : ''}" aria-label="${NAME[i]}">${v}</button>` : cell('', v); }).join('')).join('') + '<i class="ln"></i>' : '';
    const res = R.map(i => this.find ? (i < this.len ? `<button data-a="col" data-v="${i}" class="rs">${this.ans[i]}</button>` : cell('', '')) : cell(`rs ${this.done[i] !== undefined ? 'ok' : i === this.at ? 'on' : ''}`, this.done[i] ?? '')).join('');
    this.kit(`<div class="sums" translate="no" style="grid-template-columns: auto repeat(${this.n}, auto)">${t.op ? cell('sg mk', '') + mark : ''}${rows}${cell('sg', '')}${res}</div>${this.find ? '' : digits()}`, { n: v => this.press(+v), lend: v => this.lend(+v), col: (v, b) => this.pick(+v, b) }).classList.add('row');
  }
  below(i) { return this.cols[1]?.[i] ?? 0; }
  // Нужно ли соседям справа, чтобы разряд i отдал слиток
  need(i) { if (i < 1) return false; const j = i - 1; return this.done[j] === undefined && (this.cur[j] < this.below(j) || this.cur[j] === 0 && this.need(j)); }
  // Занять у разряда i для i − 1
  async lend(i, quiet) {
    if (this.busy) return; if (!quiet) { if (i < 1) return toast('Занимаем у соседа слева! Вежливо, со стуком!'); if (!this.need(i)) return toast('Здесь пока хватает, занимать не нужно! Соседи спят!'); if (!this.cur[i]) return toast('Здесь пусто. Займи у следующего соседа! Тут только паутинка!'); }
    this.busy = true; const T0 = this.token, o = this.items[i][this.count[i] - 1], a = o.position.clone(), b = V3(X[i - 1], 1.5, .4); this.cur[i]--; this.cur[i - 1] += 10; this.lent[i] = true; this.in[i - 1] = 1; sfx.creak(); const c = this.cart.position;
    c.x = X[i]; await this.tween(quiet ? .3 : .75, k => { c.x = X[i] + (X[i - 1] - X[i]) * k; if (k < .75) o.position.lerpVectors(a, V3(c.x, .5, 1.2), Math.min(1, k * 4)); else o.position.lerpVectors(V3(c.x, .5, 1.2), b, (k - .75) * 4); }, line); if (T0 !== this.token) return;
    sfx.merge(); this.sparks.burst(b, 34, { color: ['#ffd24a', '#fff'], speed: 3.4, kind: STAR, spin: 5 }); this.pile(i, this.cur[i]); this.pile(i - 1, this.cur[i - 1]); this.busy = false; this.draw();
  }
  async press(d) {
    if (this.busy || this.lock || this.find) return; const t = this.task, i = this.at, e = this.ans[i], sub = t.op === '−', T0 = this.token;
    if (d !== e) { this.gob.amp = 1; return this.miss(this.reason(i, d)); }
    if (sub && this.cur[i] < this.below(i)) { let j = i + 1; while (!this.cur[j]) j++; for (; j > i; j--) { await this.lend(j, true); if (T0 !== this.token) return; } } // сосчитал в уме: заём покажем сами
    await this.take(i);
  }
  // Что именно не так: вычел наоборот, забыл про заём, забыл перенос
  reason(i, d) {
    const t = this.task, c = this.cur[i], b = this.below(i), n = NAME[i]; if (!t.op || this.kid) return t.why;
    if (t.op === '−') { if (c < b) return d === b - c ? `Нельзя вычесть наоборот. Из ${c} не вычесть ${b}, поэтому займи десять у соседа слева` : `Смотри на ${n}. Из ${c} не вычесть ${b}. Займи десять у соседа слева: получится ${c + 10}`; return this.lent[i] && d === this.ans[i] + 1 ? `Отсюда уже заняли. Было ${c + 1}, осталось ${c}. ${c} − ${b} = ${c - b}` : `Смотри на ${n}. ${c} − ${b} = ${c - b}`; }
    const L = this.cols.map(q => q[i]), s = L.reduce((x, y) => x + y, this.in[i]), w = `${L.join(' + ')}${this.in[i] ? ` + ${this.in[i]}` : ''} = ${s}`; return this.in[i] && d === (s - this.in[i]) % 10 ? `Не забудь то, что перенесли из соседнего столбика. ${w}` : s > 9 ? `${w}. Пишем ${s % 10}, а ${s / 10 | 0} переносим влево` : `Смотри на ${n}. ${w}`;
  }
  async take(i) {
    const t = this.task, T0 = this.token; this.busy = true; this.done[i] = this.ans[i]; sfx.clink(); this.tween(.3, k => this.bolts[i].scale.setScalar(Math.max(.01, 1 - k))); this.wheelTo = (this.wheelTo ?? 0) + 2;
    if (t.op === '−') { const n = this.below(i), L = this.items[i].slice(this.count[i] - n, this.count[i]); L.forEach((o, k) => { const a = o.position.clone(), b = V3(-2.2, 1, -.8); this.tween(.45 + k * .04, q => { o.position.lerpVectors(a, b, q); o.position.y += Math.sin(q * 3.14) * 1.2; }); }); if (n) await this.wait(.5 + n * .04); if (T0 !== this.token) return; this.pile(i, this.cur[i] - n); this.gob.amp = 1; }
    else if (t.op === '+') { const s = this.cols.reduce((x, c) => x + c[i], this.in[i]), up = s / 10 | 0; if (up) { const L = this.items[i].slice(s - up * 10, s), a = L.map(o => o.position.clone()), b = V3(X[i], 1.6, .5); sfx.merge(); await this.tween(.5, k => L.forEach((o, j) => o.position.lerpVectors(a[j], b, k))); if (T0 !== this.token) return; this.pile(i, s % 10); this.sparks.burst(b, 30, { color: ['#ffd24a', '#fff'], speed: 3, kind: STAR, spin: 5 }); this.in[i + 1] = up; this.pile(i + 1, this.cols.reduce((x, c) => x + c[i + 1], up)); } }
    this.busy = false; this.at = i + 1; this.draw(); if (this.at >= this.len) this.win();
  }
  async pick(i, b) { if (this.busy || this.lock) return; if (i !== this.task.a) { b.classList.add('pick'); this.gob.amp = 1; await this.miss(); b.classList.remove('pick'); return; } this.busy = true; this.ans = D(this.task.nums[1] === undefined ? this.task.a : this.task.nums.reduce((x, y) => this.task.op === '−' ? x - y : x + y)); this.draw(); this.win(); }
  async win() {
    const T0 = this.token, p = this.mid('.sums'); this.lock = this.busy = true; this.right(p.x, p.y); this.hero.play('Cheer'); this.owl.jump(); this.open = 1; sfx.gate(); this.tween(.9, k => { this.door.rotation.y = -k * 1.9; }, back); this.shake = .08;
    for (let i = 0; i < 5; i++) this.after(.35 + i * .16, () => { sfx.coin(i); this.sparks.burst(V3(rnd(-.8, .8), 2.2 + rnd(-.5, .5), -2.1), 26, { color: ['#ffd24a', '#fff2b0', '#ff9a3a'], speed: 5, up: .5, grav: 7, kind: i % 2 ? STAR : 0, spin: 5, size: .36 }); });
    await this.wait(1.9); if (T0 !== this.token) return; await this.wow(); this.busy = false; if (T0 === this.token) this.next();
  }
  leave() { super.leave(); this.busy = false; }
  frame(dt) { this.hero.update(dt); this.owl.update(dt); this.wheel.rotation.z += ((this.wheelTo ?? 0) - this.wheel.rotation.z) * Math.min(1, dt * 5); const g = this.open ? .9 + Math.sin(this.t * 7) * .12 : .01; this.shine.material.color.set('#ffc84a').multiplyScalar(g); if (this.gob) this.gob.amp += (.4 - this.gob.amp) * dt; if (this.bowK === null) this.cam.position.set(this.eye.x + Math.sin(this.t * .3) * .08, this.eye.y, this.eye.z); }
  // Для проверки: оставить один столбик и показать, куда нажать
  where(ok) { if (this.find) return this.mid(`[data-a=col][data-v="${ok ? this.task.a : (this.task.a + 1) % this.len}"]`); if (ok) { while (this.at < this.len - 1) this.done[this.at] = this.ans[this.at++]; this.draw(); } return this.mid(`[data-a=n][data-v="${ok ? this.ans[this.at] : (this.ans[this.at] + 3) % 10}"]`); }
}
