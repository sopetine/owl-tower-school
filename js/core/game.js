// Основа мини-игры. Наследник строит сцену один раз в constructor(), а show(задание) выставляет новое задание.
import { Mode, T, V3, lerp, smooth, pick } from './engine.js';
import { Hud, coins, toast } from './ui.js';
import { say, sfx, hush, hasLine } from './sound.js';
import { parts } from './speech.js';
import { env } from './assets.js';
import { Hero } from './hero.js';
import { Owl } from './owl.js';
import { S, P, owlStage } from './save.js';
import { Sparks } from './fx.js';
export const ROBE = { robe1: 345, robe2: 188, robe3: 24, robe4: 142 }; // оттенки мантий, robe0 = своя
const PRAISE = ['Ух ты! Верно!', 'Вот это да!', 'Здорово!', 'Так держать!', 'Ура! Получилось!', 'Ничего себе!', 'Угу! Всё правильно!', 'Ого! Настоящее волшебство!']; // говорит Уголёк
export class Game extends Mode {
  constructor(fov, sparks = 700) { super(fov); this.bowK = null; this.bowAt = { side: .3, rise: 1.2, far: 1, aim: 1.06 }; this.sparks = new Sparks(this.scene, sparks); this.heroes = {}; }
  // Начать уровень: run = ход учёбы, exit(итог) = вернуться в меню
  begin(run, exit) { this.leave(); this.bowK = null; this.run = run; this.exit = exit; this.lock = false; this.hud = new Hud({ back: () => { this.lock = true; exit(null); }, repeat: () => this.speak(), cls: this.hudCls || '' }); this.dress(); this.reset?.(); this.next(); }
  leave() { super.leave(); this.hud?.remove(); this.hud = null; hush(); }
  // Герой ребёнка в его наряде и совёнок
  dress() { for (const h of Object.values(this.heroes)) h.root.visible = false; const h = this.hero = this.heroes[P.hero] ??= new Hero(P.hero); h.root.visible = true; if (!h.root.parent) this.scene.add(h.root); h.look = null; h.lamp.set(0); h.wear(P.hat); if (h.robe !== P.robe) { h.robe = P.robe; h.dye(ROBE[P.robe]); } h.pose = null; const st = Math.max(1, owlStage()); if (!this.owl) { this.owl = new Owl(st); this.scene.add(this.owl.root); } this.owl.set(st); }
  next() { if (this.run.done) return this.finish(); this.task = this.run.next(); this.tick0 = this.t; this.lock = false; this.marks(); this.show(this.task); this.speak(); }
  finish() { this.lock = true; this.exit(this.run.finish()); }
  marks() { this.hud?.dots(this.run.res, this.run.len, this.run.streak, Math.max(P.best[this.run.g] || 0, this.run.streak)); }
  async speak() { const t = this.task; await this.praise; if (t && t === this.task && this.hud) say(t.say ?? parts(t.q)); }
  // Верно: монеты летят из точки (x, y)
  right(x, y) { const r = this.run.answer(true); this.marks(); this.hud?.bump(true); sfx.good(); if (r.coins) coins(r.coins, x, y); this.hero?.face('joy', 2); const s = pick(PRAISE); if (r.streak % 3 === 0 && !this.run.done && hasLine(s)) this.praise = say(s); if (this.run.up) { toast(`Новая ступень: ${this.run.up.name}`); this.run.up = null; } if (this.run.star) { this.run.star = false; toast('Десять верных ответов: звезда!'); } return r; }
  // Ошибка: показать правило, пока ребёнок не нажмёт «Понятно»
  async wrong({ quiet = false } = {}) { this.run.answer(false); this.marks(); this.hud?.bump(false); sfx.bad(); this.hero?.face('sad', 2); if (!quiet) await this.hud?.why(this.task.why, parts(this.task.why)); }
  // Награда: камера облетает героя и показывает его лицо (bowAt: сбоку, высота, даль, куда смотрим). Окно с итогом закрывает низ экрана, на широком экране правую половину
  bow() { this.bowK = this.rest = 0; this.hero.root.visible = true; this.hero.face('joy', 9); }
  orbit(dt) {
    const h = this.hero, c = this.cam, { side, rise, far, aim } = this.bowAt, H = h.root.getWorldPosition(V3()), u = h.root.getWorldScale(V3()).y, n = h.root.getWorldDirection(V3()), a = this.w / this.h, wide = a > 1.05, k = smooth(this.bowK = Math.min(1, this.bowK + dt / 1.6)), from = c.position.clone().sub(H), was = c.quaternion.clone();
    const high = u * far * (wide ? 2.7 : Math.max(3.4, 1.65 / a)), A = Math.atan2(from.x, from.z), B = Math.atan2(n.x, n.z) + side - A, az = A + Math.atan2(Math.sin(B), Math.cos(B)) * k, R = lerp(Math.hypot(from.x, from.z), high / 2 / Math.tan(c.fov * Math.PI / 360), k);
    c.position.set(H.x + Math.sin(az) * R, H.y + lerp(from.y, rise * u, k), H.z + Math.cos(az) * R); c.lookAt(H.x, H.y + aim * u, H.z); if (wide) c.translateX(high * a * .23 * k); c.quaternion.slerpQuaternions(was, c.quaternion.clone(), Math.min(1, k * 2.5));
    h.look = c.position; h.lamp.setRGB(.5 * k, .44 * k, .4 * k); h.root.rotation.x *= 1 - k; if (!h.pose && !h.shot && (this.rest -= dt) < 0) { h.play('Cheer'); this.rest = 3; }
  }
  update(dt) { env.t.value = this.t; this.frame(dt); if (this.bowK !== null) this.orbit(dt); this.sparks.update(dt, this.h * this.eng.dpr); }
}
