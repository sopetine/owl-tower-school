// Образец мини-игры «Пузыри»: лопни пузырь с верным ответом. Скопировать в js/play/ИМЯ.js и менять по частям.
// Порядок жизни: constructor() один раз → reset() в начале уровня → show(task) на каждое задание → frame(dt) каждый кадр → leave() при выходе.
import { T, V3, rnd, shuffle, back } from '../core/engine.js';
import { Game } from '../core/game.js';
import { clay } from '../core/clay.js';
import { clayMat } from '../core/assets.js';
import { film, glow, words, STAR } from '../core/fx.js';
import { sky } from '../core/land.js';
import { sfx } from '../core/sound.js';

const COLORS = ['#ff8ad0', '#5ac8ff', '#ffd24a'];

export default class Bubbles extends Game {
  // Всё, что видно в игре, создаётся здесь один раз. Дальше только показываем и прячем
  constructor() {
    super(46); // угол камеры
    const s = this.scene;
    s.add(sky());
    s.add(new T.HemisphereLight('#c8d0ff', '#6a4a80', 1.3));
    const sun = new T.DirectionalLight('#ffe2b8', 2); sun.position.set(4, 8, 6); s.add(sun);
    // Полянка из простых деталей: [форма, цвет [низ, верх], x, y, z, размер]
    s.add(new T.Mesh(clay([
      ['disc', ['#2a4a5a', '#5f9a7a'], 0, -.15, 0, [5, .3, 4]],
      ...[-1, 1].flatMap(k => [['tube', ['#8a7a68', '#e6d8c0'], k * 3, .4, -1, [.14, .8, .14]], ['half', ['#a82a4a', '#ff8a9a'], k * 3, .75, -1, [.6, .45, .6]]]),
    ]), clayMat));
    // Три пузыря
    this.balls = COLORS.map((c, i) => {
      const g = new T.Group();
      g.add(new T.Mesh(new T.SphereGeometry(.8, 32, 24), film), glow(c, 2.4, .5));
      g.visible = false; s.add(g);
      return { g, c, i, tag: null, value: null };
    });
    this.way = { x: 4, y: 3, z: -4, r: 2 }; // мимо пролетают гости. Не нужны: удалить строку
  }
  // Камера и места под размер экрана: вызывается сама при повороте телефона
  frameUp(w, h) {
    const wide = w > h;
    this.places = wide ? [[-3, 2.3], [0, 3.2], [3, 2.3]] : [[-1, 2.1], [1, 2.1], [0, 3.7]];
    this.cam.position.set(0, 2.6, wide ? 8 : 9.5);
    this.cam.lookAt(0, wide ? 2.2 : 2.5, 0);
  }
  // Начало уровня: герой уже одет и стоит в сцене
  reset() {
    this.hero.root.position.set(0, 0, .6); this.hero.root.rotation.set(0, 0, 0);
    this.owl.root.position.set(-1.1, 0, .8);
    for (const b of this.balls) b.g.visible = false;
  }
  // Новое задание
  show(task) {
    this.hud.task(task.q, task.text ? 'text' : '');
    const list = shuffle(task.opts);
    this.balls.forEach((b, i) => {
      b.g.visible = i < list.length; if (!b.g.visible) return;
      if (b.tag) { b.g.remove(b.tag); b.tag.material.map.dispose(); b.tag.material.dispose(); }
      b.value = list[i]; const n = String(b.value).length;
      b.tag = words(b.value, { size: n > 6 ? .4 : n > 3 ? .6 : .9, depth: false }); b.g.add(b.tag);
      this.tween(.5, k => b.g.scale.setScalar(Math.max(.01, k)), back);
    });
  }
  // Палец коснулся экрана
  down(x, y) {
    if (this.lock) return this.poke(x, y);
    const b = this.balls.find(b => { if (!b.g.visible) return false; const p = this.spot(b); return Math.hypot(p.x - x, p.y - y) < p.r; });
    if (b) this.answer(b); else this.poke(x, y); // poke = коснуться гостя
  }
  // Где пузырь на экране и какой он величины (не меньше 46 пикселей)
  spot(b) { const p = this.screen(b.g.position), e = this.screen(b.g.position.clone().add(V3(.8, 0, 0))); return { x: p.x, y: p.y, r: Math.max(46, e.x - p.x) }; }
  async answer(b) {
    this.lock = true; // пока идёт эффект, касания не считаются
    const { x, y } = this.spot(b); b.g.visible = false; sfx.pop();
    if (b.value === this.task.a) {
      this.right(x, y); this.hero.play('Cheer');
      this.sparks.burst(b.g.position, 70, { color: [b.c, '#fff', '#ffd24a'], speed: 5, kind: STAR, spin: 5 });
      await this.wait(1.2);
      await this.wow();  // праздник после серии верных ответов
      this.next();       // следующее задание или конец уровня
    } else {
      this.shake = .15;
      this.sparks.burst(b.g.position, 24, { color: '#8f86c8', speed: 2 });
      await this.wrong(); // карточка с правилом, ждёт «Понятно»
      this.lock = false;  // можно попробовать ещё раз
    }
  }
  // Каждый кадр. dt = секунды с прошлого кадра, this.t = время
  frame(dt) {
    this.balls.forEach((b, i) => { const [x, y] = this.places[i]; b.g.position.set(x + Math.sin(this.t * .9 + i * 2) * .08, y + Math.sin(this.t * 1.4 + i) * .12, 0); });
    this.hero.update(dt); this.owl.update(dt);
    if (Math.random() < dt * 3) this.sparks.add(rnd(-4, 4), 0, rnd(-2, 1), { color: '#ffe08a', vy: .6, life: 2.5, size: .15 });
  }
  // Для проверки tools/check/new.mjs: точка экрана с верным (ok) или неверным ответом
  where(ok) { const b = this.balls.find(b => b.g.visible && (b.value === this.task.a) === ok); return b && this.spot(b); }
}
