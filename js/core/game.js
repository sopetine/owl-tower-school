// Основа мини-игры. Наследник строит сцену один раз в constructor(), а show(задание) выставляет новое задание.
import { Mode, T, V3, lerp, smooth, pick, rnd, line } from './engine.js';
import { Hud, coins, toast } from './ui.js';
import { say, sfx, hush, hasLine } from './sound.js';
import { parts } from './speech.js';
import { env } from './assets.js';
import { Hero } from './hero.js';
import { Owl } from './owl.js';
import { S, P, owlStage } from './save.js';
import { Sparks, STAR, FLAKE } from './fx.js';
import { Being } from './crowd.js';
import { AIR, tint } from './land.js';
import { bag } from './learn.js';
import { show } from './wonder.js';
const PRAISE = ['Ух ты! Верно! Башня подпрыгнула!', 'Вот это да! У меня очки запотели!', 'Здорово! Дай пять! Ой, у меня крылья!', 'Так держать! Двумя руками держать!', 'Ура! Получилось! Бросаем шапки!', 'Ничего себе! Это точно без волшебства?', 'Угу! Всё правильно! Сова подтверждает!', 'Ого! Настоящее волшебство! Даже без палочки!']; // говорит Уголёк
// Кто заглядывает в игры: вид, сколько, во сколько раз крупнее, секунд, голос, путь (loop = кружат вокруг, cross = летят мимо, hop = скачут мимо). Новый гость = новая строка
const PASSERS = [['bat', 7, 1.7, 5, 'flap', 'cross'], ['pixie', 6, 1.7, 7, 'giggle', 'loop'], ['post', 4, 1.3, 6, 'hoot', 'cross'], ['key', 6, 1.7, 7, 'chime', 'loop'], ['toad', 3, 1, 6, 'croak', 'hop'], ['tome', 5, 1.2, 7, 'flap', 'loop'], ['flyer', 3, .9, 5, 'whoosh', 'cross'], ['phoenix', 1, .8, 7, 'fire', 'loop'], ['cap', 4, .7, 6, 'boing', 'hop'], ['dragonet', 2, .7, 6, 'croak', 'cross']], FLASH = new T.Color('#dfe8ff');
export class Game extends Mode {
  constructor(fov, sparks = 700) { super(fov); this.bowK = null; this.bowAt = { side: .3, rise: 1.2, far: 1, aim: 1.06 }; this.sparks = new Sparks(this.scene, sparks); this.heroes = {}; this.guests = []; this.soon = 7; }
  // Начать уровень: run = ход учёбы, exit(итог) = вернуться в меню
  begin(run, exit) { this.leave(); this.bowK = null; this.run = run; this.celebrations = 0; this.exit = exit; this.lock = false; this.hud = new Hud({ back: () => { this.lock = true; exit(null); }, repeat: () => this.speak(), cls: this.hudCls || '' }); this.dress(); this.reset?.(); this.next(); }
  size(w, h) { super.size(w, h); this.gala = show(this); }
  leave() { super.leave(); for (const b of [...this.guests]) b.gone(); this.gala?.reset(); this.hud?.remove(); this.hud = null; hush(); }
  // Герой ребёнка в его наряде и совёнок
  dress() { for (const h of Object.values(this.heroes)) h.root.visible = false; const h = this.hero = this.heroes[P.hero] ??= new Hero(P.hero); h.root.visible = true; if (!h.root.parent) this.scene.add(h.root); h.look = null; h.lamp.set(0); h.outfit(P); h.pose = null; if (this.duo) this.mate(); const st = Math.max(1, owlStage()); if (!this.owl) { this.owl = new Owl(st, { low: this.lowOwl }); this.scene.add(this.owl.root); } this.owl.set(st); }
  // Второй герой рядом, в наряде, который выбрал другой ребёнок
  mate() { const id = P.hero === 'lada' ? 'tim' : 'lada', h = this.pal = this.heroes[id] ??= new Hero(id), k = S.kids.find(q => q.hero === id); h.root.visible = true; if (!h.root.parent) this.scene.add(h.root); h.look = null; h.lamp.set(0); h.pose = null; h.outfit(k); }
  // Гость в сцене игры: житель ростом h (или в k раз крупнее обычного). Живёт до gone() или до конца уровня
  guest(id, h, k = 1) { const b = new Being(id), g = b.o.geometry; if (h) g.computeBoundingBox(); b.o.scale.setScalar(h ? h / g.boundingBox.max.y : (b.k.s ?? 1) * k); b.amp = .7; this.scene.add(b.o); this.guests.push(b); b.gone = () => { this.scene.remove(b.o); this.guests = this.guests.filter(q => q !== b); b.free(); }; return b; }
  // Прохожие: this.way = { x: полуширина, y, z, r: радиус круга, at: вокруг кого } включает их. Каждого можно коснуться
  visit([id, n, k, d, cry, path] = PASSERS[bag('pass', PASSERS.length)]) {
    const { x: X, y: Y, z: Z, r: R, at } = this.way, side = pick([-1, 1]), c0 = at?.() ?? V3(), c = c0.clone(), L = Array.from({ length: n }, () => Object.assign(this.guest(id, 0, k), { amp: 1, spin: 0, cry })); L.forEach(b => { b.o.castShadow = false; b.o.position.y = -99; }); sfx[cry]();
    this.tween(d, q => { if (at) c.lerp(at(), .04); L.forEach((b, i) => { const p = b.o.position, was = p.clone(), a = q * 12.6 + i / n * 6.283, e = R + (1 - Math.sin(Math.min(1, q * 1.12) * 3.1416)) * X; if (path === 'loop') p.set(c.x + Math.cos(a) * e, c.y + Y * .7 + Math.sin(a * 1.5 + i) * .4, c.z + Math.sin(a) * e * .8); else p.set(c.x + side * (X + 1 + i * .8 - q * (X * 2 + 2 + n * .8)), path === 'hop' ? c.y + Math.abs(Math.sin(q * 26 + i)) * .9 - .1 : c.y + Y + Math.sin(q * 15 + i * 1.3) * .5, c.z + Z - (i % 3) * .8); if (was.y > -9) b.o.rotation.set(0, Math.atan2(p.x - was.x, p.z - was.z), b.spin); if (Math.random() < .14) this.sparks.add(p.x, p.y, p.z, { color: pick(['#ffd98a', '#fff', '#b8d8ff']), kind: STAR, size: .22, life: .9, vy: -.3, spin: 4 }); }); }, line).then(() => L.forEach(b => b.gone()));
  }
  poke(x, y) { const b = this.guests.find(b => { if (!b.cry) return false; const q = this.screen(b.o.position); return Math.hypot(q.x - x, q.y - y) < 44; }); if (!b) return false; sfx[b.cry](); sfx.chime(4); b.cry = null; this.tween(.7, k => { b.spin = k * 6.283; }); this.sparks.burst(b.o.position, 26, { color: ['#ffd24a', '#ff9ad0', '#8fe0ff', '#fff'], speed: 3.4, kind: STAR, spin: 5 }); coins(1, x, y); return true; }
  // Сменить погоду: this.skies = что красить (см. tint). now = сразу, иначе плавно
  weather(now) { this.air = AIR[bag('air', AIR.length)]; if (now) tint(this.air, 1, this.skies); }
  // Что сыплется вокруг точки p, v = скорость навстречу; в дождь вспыхивает молния
  fall(dt, p, v = 0) { const f = this.air?.fall; if (!f) return; const n = { rain: 130, snow: 45, leaf: 8 }[f], z = v ? [-26, 4] : [-9, 5]; for (let i = dt * n; i > 0; i--) if (Math.random() < i) this.sparks.add(p.x + rnd(-9, 9), rnd(3, v ? 11 : 6), p.z + rnd(...z), f === 'rain' ? { color: '#a8bccc', solid: .5, size: .15, vy: -19, vz: v * .5, life: v ? .8 : .3, a: .7 } : f === 'snow' ? { color: '#ffffff', solid: .7, kind: FLAKE, size: rnd(.14, .34), vy: v ? -2.6 : -1.5, vx: rnd(-1, 1), vz: v * .8, life: v ? 2.4 : 3.4, spin: 2 } : { color: pick(['#d8802e', '#b8502a', '#d8b23a']), solid: 1, size: rnd(.16, .3), vy: -1.2, vx: rnd(-1, 1), vz: v * .8, life: v ? 2.6 : 4, spin: 3 }); if (f === 'rain' && Math.random() < dt * .14) { this.zap = this.t + .13; this.after(.5, () => sfx.thud()); } if (this.zap > this.t) { this.skies.hemi.intensity = 4.5; this.skies.fog?.color.lerp(FLASH, .3); } }
  // Чудо за три верных ответа подряд (дошкольнику за два). Игра зовёт его после своей радости
  async wow() { const n = this.run.streak; if (!n || n % (P.grade ? 3 : 2) || this.run.done || !this.hud) return;
    // Между большими праздниками короткое поздравление без паузы в задании.
    if (this.celebrations++ % 2 && this.hero?.root.visible) {
      this.sparks.ring(this.hero.root.position, 20, { kind: STAR, color: ['#ffcf58','#fff4b9'], speed: 3, vy: 2, spin: 4 });
      this.hero.face('joy', 1.2); return;
    }
    await this.gala.play({ answer: this.task.show ?? (String(this.task.a).length < 6 ? this.task.a : '') }); }
  next() { if (this.run.done) return this.finish(); this.goldLost = false; this.task = this.run.next(); this.gold = this.run.res.length > 1 && !this.wasGold && Math.random() < .2; this.wasGold = this.gold; this.tick0 = this.t; this.lock = false; this.marks(); this.show(this.task); if (this.gold) { this.hud?.golden(); sfx.king(); } this.speak(); }
  finish() { this.lock = true; this.exit(this.run.finish()); }
  marks() { this.hud?.dots(this.run.res, this.run.len, this.run.streak, Math.max(P.best[this.run.g] || 0, this.run.streak)); }
  async speak() { const t = this.task; await this.praise; if (t && t === this.task && this.hud) say(t.say ?? parts(t.q)); }
  // Верно: монеты летят из точки (x, y)
  right(x, y) { const r = this.run.answer(true); this.marks(); this.hud?.bump(true); sfx.good(); if (r.coins) coins(r.coins + (this.gold && !this.goldLost ? 5 : 0), x, y); this.hero?.face('joy', 2); const s = pick(PRAISE); if (r.streak % 3 === 0 && !this.run.done && hasLine(s)) this.praise = say(s); if (this.run.up) { toast(`Новая ступень: ${this.run.up.name}`); this.run.up = null; } if (this.run.star) { this.run.star = false; toast('Десять верных ответов: звезда! Лови, она горячая!'); } return r; }
  // Ошибка: показать правило, пока ребёнок не нажмёт «Понятно» (auto: карточка уйдёт сама)
  async wrong({ quiet = false, auto = false } = {}) { this.goldLost = true; this.run.answer(false); this.marks(); this.hud?.bump(false); sfx.bad(); this.hero?.face('sad', 2); if (!quiet) await this.hud?.why(this.task.why, this.task.whySay ?? parts(this.task.why), auto); }
  // Награда: камера облетает героя и показывает его лицо (bowAt: сбоку, высота, даль, куда смотрим). Окно с итогом закрывает низ экрана, на широком экране правую половину
  bow() { this.gala?.play(); this.bowK = this.rest = 0; this.hero.root.visible = true; this.hero.face('joy', 9); }
  orbit(dt) {
    const h = this.hero, c = this.cam, { side, rise, far, aim } = this.bowAt, H = h.root.getWorldPosition(V3()), u = h.root.getWorldScale(V3()).y, n = h.root.getWorldDirection(V3()), a = this.w / this.h, wide = a > 1.05, k = smooth(this.bowK = Math.min(1, this.bowK + dt / 1.6)), from = c.position.clone().sub(H), was = c.quaternion.clone();
    const high = u * far * (wide ? 2.7 : Math.max(3.4, 1.65 / a)), A = Math.atan2(from.x, from.z), B = Math.atan2(n.x, n.z) + side - A, az = A + Math.atan2(Math.sin(B), Math.cos(B)) * k, R = lerp(Math.hypot(from.x, from.z), high / 2 / Math.tan(c.fov * Math.PI / 360), k);
    c.position.set(H.x + Math.sin(az) * R, H.y + lerp(from.y, rise * u, k), H.z + Math.cos(az) * R); c.lookAt(H.x, H.y + aim * u, H.z); if (wide) c.translateX(high * a * .23 * k); c.quaternion.slerpQuaternions(was, c.quaternion.clone(), Math.min(1, k * 2.5));
    h.look = c.position; h.lamp.setRGB(.5 * k, .44 * k, .4 * k); h.root.rotation.x *= 1 - k; if (!h.pose && !h.shot && (this.rest -= dt) < 0) { h.play('Cheer'); this.rest = 3; }
  }
  update(dt) { env.t.value = this.t; if (this.skies) tint(this.air, 1 - Math.exp(-dt * .9), this.skies); if (this.way && this.hud && !this.gala.busy && (this.soon -= dt) < 0) { this.soon = rnd(8, 14); this.visit(); } for (const b of this.guests) b.update(dt); this.frame(dt); if (this.bowK !== null) this.orbit(dt); this.sparks.update(dt, this.h * this.eng.dpr); this.gala.tick(dt); }
}
