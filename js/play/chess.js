// Живые шахматы: доска, герои, пузыри и лягушки от «Живых шашек», правила и соперник в core/chess.js.
import { T, V3, rnd, back } from '../core/engine.js';
import { Game } from '../core/game.js';
import Draughts from './draughts.js';
import { clayMat, shinyMat } from '../core/assets.js';
import { clay, LOW } from '../core/clay.js';
import { rune, STAR } from '../core/fx.js';
import { ask, start, pos, moves, pseudo, apply, check, king, over, hits, canEat } from '../core/chess.js';
import { sfx, say } from '../core/sound.js';
import { h, icon, toast } from '../core/ui.js';
import { plural } from '../core/speech.js';
const NAME = ['', 'Пешка', 'Конь', 'Слон', 'Ладья', 'Ферзь', 'Король'], HOW = ['', 'Пешка идёт вперёд на одно поле, а бьёт наискосок', 'Конь прыгает буквой Г: два поля прямо и одно вбок', 'Слон ходит наискосок на любое число полей', 'Ладья ходит прямо: вперёд, назад и вбок', 'Ферзь ходит и прямо, и наискосок', 'Король ходит на одно поле в любую сторону'];
const LV = { pawns: [[1, .5], [2, .3], [3, .12], [4, .05], [6, 0]], small: [[1, .6], [1, .35], [2, .2], [2, .08], [3, .03], [4, 0]], big: [[1, .6], [1, .4], [1, .2], [2, .15], [2, .05], [3, .03], [3, 0], [4, 0]], kid: [[1, .8], [1, .6], [1, .35], [2, .25], [3, .1]] };
// Силуэт каждой фигуры точёный, как у настоящих шахмат: [радиус, высота] снизу вверх
const turn = pts => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 20), BODY = { 1: [[0, 0], [.27, 0], [.28, .07], [.17, .13], [.1, .32], [.17, .36], [.1, .4]], 3: [[0, 0], [.3, 0], [.31, .08], [.19, .15], [.1, .48], [.19, .52], [.1, .56]], 4: [[0, 0], [.32, 0], [.33, .09], [.23, .15], [.18, .5], [.27, .55], [.27, .74], [.17, .74], [.17, .66], [0, .66]], 5: [[0, 0], [.32, 0], [.33, .09], [.2, .16], [.11, .6], [.21, .65], [.12, .69], [.24, .9], [0, .84]], 6: [[0, 0], [.33, 0], [.34, .09], [.21, .16], [.13, .62], [.23, .67], [.13, .71], [.22, .92], [0, .96]] };
const eyes = (y, z, s) => [-1, 1].flatMap(k => [['ball', '#fff', k * s, y, z, [.066, .072, .04]], ['ball', '#1a1030', k * s, y - .003, z + .03, [.033, .038, .02]]]);
const PIECE = [['#c9b48a', '#fffaf0', '#e0a63c'], ['#2f1560', '#8a55e0', '#c08bff']].map(([a, b, g]) => { const c = [a, b], body = p => [turn(BODY[p]), c]; return { 1: clay([body(1), ['ball', c, 0, .5, 0, .16], ...eyes(.52, .13, .065)], LOW), 2: clay([[turn([[0, 0], [.3, 0], [.31, .08], [.2, .14], [.19, .22], [0, .24]]), c], ['tube', c, 0, .38, -.04, [.15, .42, .17], [.25, 0, 0]], ['ball', c, 0, .62, .04, [.15, .17, .19]], ['ball', c, 0, .54, .22, [.11, .11, .17], [.45, 0, 0]], ...[-1, 1].map(k => ['cone', c, k * .08, .83, -.03, [.05, .17, .05]]), ...[0, 1, 2, 3].map(i => ['ball', g, 0, .76 - i * .13, -.13 - i * .035, [.05, .09, .08]]), ...eyes(.66, .19, .1)], LOW), 3: clay([body(3), ['drop', c, 0, .74, 0, [.19, .2, .19]], ['ball', g, 0, .99, 0, .05], ['slab', g, .07, .82, .1, [.03, .17, .1], [0, 0, -.6]], ...eyes(.7, .14, .07)], LOW), 4: clay([body(4), ...[0, 1, 2, 3, 4, 5].map(i => ['slab', c, Math.sin(i * 1.047) * .22, .78, Math.cos(i * 1.047) * .22, [.12, .11, .1], [0, i * 1.047, 0]]), ...eyes(.4, .19, .08)], LOW), 5: clay([body(5), ...Array.from({ length: 7 }, (_, i) => ['ball', g, Math.sin(i * .8976) * .22, .95, Math.cos(i * .8976) * .22, .05]), ['ball', g, 0, .95, 0, .08], ...eyes(.8, .17, .07)], LOW), 6: clay([body(6), ['slab', g, 0, 1.1, 0, [.07, .28, .07]], ['slab', g, 0, 1.13, 0, [.2, .07, .07]], ...eyes(.81, .17, .07)], LOW) }; });
const GEM = clay([['star', ['#ff9d1e', '#fff0a0'], 0, 0, 0, .3]]), SQ = (i, n) => 'abcdefgh'[i % n] + ((i / n | 0) + 1);

export default class Chess extends Draughts {
  constructor() { super(); const d = this.dots[0]; while (this.dots.length < 30) { const o = d.clone(); o.visible = false; this.scene.add(o); this.dots.push(o); } this.gems = Array.from({ length: 4 }, () => { const o = new T.Mesh(GEM, shinyMat); o.castShadow = true; o.visible = false; this.scene.add(o); return o; }); this.alarm = rune('#ff4a4a', .56, 2.2); this.alarm.visible = false; this.scene.add(this.alarm); }
  tile(x, y) { const g = this.ground(x, y, .1), n = this.n; if (!g) return -1; const c = Math.floor(g.x + n / 2), r = Math.floor(n / 2 - g.z); return c < 0 || r < 0 || c >= n || r >= n ? -1 : r * n + c; }
  add(v, i) { const w = v > 0 ? 0 : 1, g = new T.Group(), b = new T.Mesh(PIECE[w][Math.abs(v)], w ? shinyMat : clayMat); b.castShadow = true; b.rotation.x = -.42; b.scale.setScalar(1); g.add(b); g.position.copy(this.sq(i)); g.scale.setScalar(.01); this.scene.add(g); const p = { g, b, i, side: Math.sign(v), v, ph: rnd(6), yaw: 0, hop: 0 }; this.pieces.push(p); this.after(rnd(.05, .4), () => this.tween(.35, k => g.scale.setScalar(Math.max(.01, k)), back)); return p; }
  setup() { this.b = this.st.b; super.setup(); }
  marks() { if (!this.play || !this.st) return Game.prototype.marks.call(this); const f = s => this.st.b.filter(p => p * s > 0).length; this.hud.dotsEl.innerHTML = `<span class="chain score"><i class="w"></i><b>${f(1)}</b>:<b>${f(-1)}</b><i class="b"></i></span>`; }
  leave() { super.leave(); this.bar = null; }
  async show(t) {
    const T0 = this.token = {}, L = this.run.last, kid = !!L.kid, step = this.run.step || 3; Object.assign(this, { play: !!L.once, kind: L.kind, kid, step, busy: true, hot: null, tries: 0, L: [] }); this.pickOff(); this.alarm.visible = false; this.gems.forEach(o => { o.visible = false; }); this.bar?.remove(); this.bar = null; this.must.forEach(o => { o.visible = false; });
    if (this.play) {
      const B = L.board; this.st = start(B === 'pawns' ? [step < 3 ? 6 : 8, step > 3] : B === 'kid' ? [6, 0] : B); const V = LV[B]; this.lv = V[Math.min(step, V.length) - 1]; this.back3 = this.help3 = 3; this.quiet = 0; this.stack = []; t.q = B === 'pawns' || B === 'kid' ? 'Доведи пешку до края. Начинай!' : 'Твой ход. Начинай!';
      this.panel([['undo', 'undo', 'Вернуть', 3], ['help', 'bulb', 'Подсказка', 3]]);
    } else if (this.kind === 'field') { const n = step < 3 ? 5 : 8; this.st = pos(Array(n * n).fill(0), n); this.goal = Math.floor(Math.random() * n * n); const s = SQ(this.goal, n); t.q = `Найди поле <b translate="no">${s}</b>`; t.why = `Сначала буква: столбик <b>${s[0]}</b>. Потом цифра: ряд <b>${s[1]}</b>. Где они встретятся, там и поле`; }
    else {
      this.hud.task('Расставляю фигуры'); const z = this.pz = await ask('puzzle', this.kind, step, kid); if (T0 !== this.token) return; this.st = pos(z.b, z.n, this.kind === 'stale' ? -1 : 1); const p = NAME[z.b[z.at]] ?? '';
      if (this.kind === 'star') { this.left = z.par + (step < 3 || kid ? 1 : 0); t.q = `${p}: собери звёзды за ${this.left} ${plural(this.left, ['ход', 'хода', 'ходов'])}`; t.why = `${HOW[z.b[z.at]]}. Здесь хватит ${z.par} ${plural(z.par, ['хода', 'ходов', 'ходов'])}`; } else if (this.kind === 'take') { t.q = `${p}: побей всех клякс. Каждый ход со взятием`; t.why = `${HOW[z.b[z.at]]}. Подумай, кого побить первым, чтобы дойти до последней кляксы`; }
      else if (this.kind === 'safe') { t.q = `${p}: куда пойти, чтобы не побили?`; t.why = 'Посмотри на каждую кляксу: какие поля она бьёт. Верный ход только один'; } else if (this.kind === 'check') { t.q = 'Шах! Спаси короля'; t.why = 'От шаха есть три спасения: уйти королём, закрыться фигурой или побить того, кто напал'; } else if (this.kind === 'mate') { t.q = 'Поставь мат одним ходом'; t.why = 'Мат: король под ударом, и спасения нет. Проверь, куда он может уйти и кто может его закрыть'; }
      else { t.q = 'Ход клякс. Что на доске?'; t.why = z.is === 'mate' ? 'Король под ударом, и спастись нельзя. Это мат' : z.is === 'pat' ? 'Короля никто не бьёт, но ходить некуда. Это пат, ничья' : `У короля ещё есть ход на ${SQ(z.left, z.n)}. ${z.c ? 'Это только шах' : 'Игра продолжается'}`; this.panel([['mate', '', 'Мат'], ['pat', '', 'Пат'], ['none', '', 'Есть ход']]); }
      say(t.q);
    }
    this.n = this.st.n; this.board(this.n); this.place(); this.setup(); this.marks(); this.hud.task(t.q, 'text'); if (this.kind === 'star') this.pz.stars.forEach((s, i) => { const o = this.gems[i]; o.visible = true; o.position.copy(this.sq(s)).setY(.35); }); if (this.kind === 'field') say(['Найди поле', t.q.replace(/<[^>]+>/g, '').slice(-2)]); await this.wait(.6); if (T0 === this.token) this.turn();
  }
  panel(L) { this.bar = h(`<div class="drbar">${L.map(([a, ic, n, k]) => `<button class="btn" data-a="${a}">${ic ? icon(ic) : ''}${k ? `<b>${k}</b>` : ''}<span>${n}</span></button>`).join('')}</div>`); this.bar.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (this.kind === 'stale') this.verdict(a); else this[a](); }; this.hud.el.append(this.bar); }
  turn() {
    const s = this.st, K = this.kind; if (this.play) { this.L = moves(s).filter(m => !m.promo || m.promo === 5); const w = over(s, this.L); if (w !== null) return this.end(w); } else if (K === 'star') this.L = pseudo(s); else if (K === 'take') this.L = pseudo(s).filter(m => m.cap !== undefined); else if (K === 'mate') this.L = moves(s).filter(m => !m.promo || m.promo === 5); else if (K === 'stale' || K === 'field') this.L = []; else this.L = pseudo(s, K === 'safe' ? this.pz.at : -1).filter(m => !m.promo || m.promo === 5);
    this.busy = false; this.warn(); if (this.play && this.stack.length) this.hud.task(check(s) ? 'Шах! Спасай короля' : 'Твой ход', 'text');
  }
  // Красный круг под королём, которому объявили шах
  warn() { const s = this.st, side = [1, -1].find(q => check(s, q)); this.alarm.visible = side !== undefined && this.kind !== 'stale'; if (this.alarm.visible) this.alarm.position.copy(this.sq(king(s, side))).setY(.03); }
  choose(i) { this.pickOff(); this.from = i; this.sel.visible = true; this.sel.position.copy(this.sq(i)).setY(.02); this.piece(i).hop = 1; sfx.tap(); const L = this.L.filter(m => m.from === i); this.dots.forEach((o, k) => { o.visible = k < L.length; if (o.visible) o.position.copy(this.sq(L[k].to)).setY(.02); }); }
  down(x, y) {
    if (this.busy || this.lock) return this.poke(x, y); const i = this.tile(x, y); if (i < 0) { this.pickOff(); return this.poke(x, y); } if (this.kind === 'field') return this.field(i); if (this.from !== null && this.go(i)) return;
    if (this.b[i] > 0) { if (this.L.some(m => m.from === i)) { this.choose(i); this.drag = { i, x, y, on: false }; } else { this.piece(i).hop = .6; sfx.bad(); this.pickOff(); toast(this.play && check(this.st) ? 'Шах! Эта фигура не поможет' : this.kind === 'take' ? 'Отсюда бить некого' : 'Этой фигуре некуда идти'); } } else this.pickOff();
  }
  go(i, dragged) { const m = this.L.find(m => m.from === this.from && m.to === i); if (!m) return false; this.pickOff(); this.busy = true; this.play ? this.mine(m, dragged) : this.solve(m, dragged); return true; }
  // Показать ход на доске и сделать его
  async run1(m, dragged) {
    const p = this.piece(m.from), v = m.cap !== undefined && this.piece(m.cap), a = dragged ? p.g.position.clone() : this.sq(m.from), b = this.sq(m.to), D = a.distanceTo(b), hop = Math.abs(p.v) === 2 ? 1.1 : .3, r = m.rook && this.piece(m.rook[0]); let hit = !v; sfx.hop(); if (r) { const c = this.sq(m.rook[0]), d = this.sq(m.rook[1]); this.tween(.5, k => r.g.position.lerpVectors(c, d, k)); r.i = m.rook[1]; }
    await this.tween(.26 + D * .05, q => { p.g.position.lerpVectors(a, b, q).setY(Math.sin(q * 3.1416) * hop + a.y * (1 - q)); if (!hit && q > .6) { hit = true; this.out(v, 1); } }); if (!hit) this.out(v, 1); p.i = m.to; p.hop = .6; sfx.plop(1); this.sparks.ring(b.setY(.1), 10, { color: p.side > 0 ? '#ffe08a' : '#a67bff', speed: 1.8, size: .22, life: .4 });
    this.st = apply(this.st, m); this.b = this.st.b; this.marks(); this.shown = m; if (m.promo) { sfx.king(); p.v = m.promo * p.side; p.b.geometry = PIECE[p.side > 0 ? 0 : 1][m.promo]; this.sparks.burst(b.setY(.8), 50, { color: ['#ffd24a', '#fff', '#ff9ad0'], speed: 4.4, kind: STAR, spin: 5 }); await this.tween(.7, k => { p.g.rotation.y = k * 12.566; }); p.g.rotation.y = 0; } this.warn();
  }
  // ——— Задачи
  async won(at) { const T0 = this.token, c = this.screen(this.sq(at)); this.busy = true; this.right(c.x, c.y); this.joy(2); this.sparks.fireworks(V3(0, 2.6, -1), 4, .2, this); await this.wait(2); if (T0 !== this.token) return; await this.wow(); if (T0 === this.token) this.next(); }
  // Ошибка: показать, кто мешает, объяснить и вернуть фигуры на места
  async lost(m, why) { const T0 = this.token, t = this.task, own = t.why; this.busy = true; this.shake = .08; this.blot.laugh = 1; if (why) t.why = why; await this.wrong(); t.why = own; if (T0 !== this.token) return; this.tries++; const z = this.pz; if (z && this.kind !== 'stale') { this.st = pos(z.b, z.n); if (this.kind === 'star') { this.left = z.par + (this.step < 3 || this.kid ? 1 : 0); this.pz.stars.forEach((_, i) => { this.gems[i].visible = true; }); } this.setup(); if (this.tries > 1) this.hot = z.move?.from ?? null; } this.turn(); }
  field(i) { this.sel.visible = true; this.sel.position.copy(this.sq(i)).setY(.02); sfx.stone(); if (i === this.goal) return this.won(i); this.lost(null, `Это поле ${SQ(i, this.n)}. ${this.task.why}`).then(() => { this.sel.visible = false; }); }
  verdict(a) { if (this.busy || this.lock) return; const k = king(this.st, -1); if (a === this.pz.is) return this.won(k); this.lost(); }
  async solve(m, dragged) {
    const T0 = this.token, z = this.pz, K = this.kind, s0 = this.st; await this.run1(m, dragged); if (T0 !== this.token) return; const s = this.st;
    if (K === 'star') { const i = z.stars.indexOf(m.to); if (i >= 0 && this.gems[i].visible) { this.gems[i].visible = false; sfx.chime(i * 2); this.sparks.burst(this.sq(m.to).setY(.4), 30, { color: ['#ffd24a', '#fff'], speed: 3.4, kind: STAR, spin: 5 }); } this.left--; if (z.stars.every((_, j) => !this.gems[j].visible)) return this.won(m.to); if (!this.left) return this.lost(m); this.st = { ...s, side: 1 }; this.hud.task(`Осталось ходов: ${this.left}`, 'text'); return this.turn(); }
    if (K === 'take') { if (!s.b.some(p => p < 0)) return this.won(m.to); if (!canEat(s.b, s.n, m.to)) { await this.wait(.4); return T0 === this.token && this.lost(m); } this.st = { ...s, side: 1 }; return this.turn(); }
    if (K === 'safe') { if (!hits(s, m.to, -1)) return this.won(m.to); const e = pseudo(s).find(x => x.to === m.to); await this.wait(.3); if (T0 !== this.token) return; if (e) await this.run1(e); return T0 === this.token && this.lost(m, `Сюда бьёт: ${NAME[Math.abs(s.b[e?.from])] ?? 'Клякса'}. Найди поле, куда никто не достаёт`); }
    if (K === 'check') { if (!check(s, 1)) return this.won(m.to); return this.lost(m, 'Король всё ещё под ударом. Уйди королём, закройся фигурой или побей того, кто напал'); }
    const L = moves(s); if (check(s) && !L.length) { this.blot.hurt(); return this.won(m.to); } this.hot = null; this.lost(m, check(s) ? `Это шах, но король спасается: ${SQ(L[0].from, s.n)}–${SQ(L[0].to, s.n)}` : 'Король не под ударом. Для мата нужен шах, от которого нет спасения');
  }
  // ——— Партия
  async mine(m, dragged) {
    const T0 = this.token; this.hot = null; this.stack.push([this.st, this.quiet]); const pawn = Math.abs(this.b[m.from]) === 1; await this.run1(m, dragged); if (T0 !== this.token) return; this.quiet = m.cap !== undefined || pawn ? 0 : this.quiet + 1; if (m.cap !== undefined) this.joy(1);
    let L = moves(this.st), w = over(this.st, L); if (w !== null) return this.end(w); this.hud.task(check(this.st) ? 'Шах! Клякса думает' : 'Клякса думает', 'text'); const [depth, slip] = this.lv, [r] = await Promise.all([ask('think', this.st, { depth, slip, ms: 900 }), this.wait(.7)]); if (T0 !== this.token) return;
    const low = Math.abs(this.b[r.from]) === 1; await this.run1(r); if (T0 !== this.token) return; this.quiet = r.cap !== undefined || low ? 0 : this.quiet + 1; if (this.quiet > 60) return this.end(0); this.turn();
  }
  undo() { if (this.busy || !this.back3 || !this.stack.length) return; this.back3--; [this.st, this.quiet] = this.stack.pop(); this.pickOff(); this.setup(); this.marks(); this.bar.querySelector('[data-a=undo] b').textContent = this.back3; sfx.whoosh(); this.turn(); }
  async help() { if (this.busy || !this.help3) return; const T0 = this.token; this.help3--; this.bar.querySelector('[data-a=help] b').textContent = this.help3; const m = await ask('think', this.st, { depth: 3, ms: 700 }); if (T0 !== this.token || this.busy || !m) return; this.choose(m.from); this.dots.forEach((o, i) => { o.visible = !i; }); this.dots[0].position.copy(this.sq(m.to)).setY(.02); this.piece(m.from).hop = 1; }
  end(r) { this.pickOff(); this.run.note = r > 0 ? '' : r ? 'Верни ход или возьми подсказку, если трудно' : ''; return super.end(r); }
  frame(dt) { super.frame(dt); this.gems.forEach((o, i) => { if (o.visible) { o.rotation.y = this.t * 1.6 + i; o.position.y = .38 + Math.sin(this.t * 2.4 + i) * .07; } }); if (this.alarm.visible) { this.alarm.rotation.y = this.t * 2; this.alarm.scale.setScalar(.54 + Math.sin(this.t * 8) * .05); } }
}
