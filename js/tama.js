// Тамагочи: питомец растёт из яйца, хочет есть, пить, мыться, играть и спать, болеет понарошку, показывает фокусы и ведёт свою историю.
// Никто не погибает и не уходит: забытый питомец просто грустит и ждёт. Данные каждого лежат в P.zoo[id].
import { T, V3, rnd, pick, clamp, damp } from './core/engine.js';
import { clay } from './core/clay.js';
import { clayMat } from './core/assets.js';
import { Being } from './core/crowd.js';
import { STAR, GLOW, RING, HEART, NOTE, SMOKE, glow } from './core/fx.js';
import { zoo, ZOO } from './data/zoo.js';
import { PLACES } from './world.js';
import { P, save } from './core/save.js';
import { near, nearZ } from './core/round.js';
import { sfx, say } from './core/sound.js';
export const NEEDS = { food: ['Сытость', 'food', '#ff9a4a', 13], water: ['Вода', 'water', '#5ac8ff', 11], clean: ['Чистота', 'soap', '#8fe8d0', 18], joy: ['Радость', 'ball', '#ff8ac8', 14], rest: ['Силы', 'sleep', '#b89aff', 20] }; // последнее число: за сколько минут прогулки шкала пустеет
export const GROW = [0, 0, 70, 220], WARM = 6, PRICE = { treat: 5, med: 5 }; // дружба, нужная для возраста; сколько раз согреть яйцо; цены
const SIZE = [.8, .55, .75, 1], ASK = { food: 'Хочу кушать! Живот уже поёт басом!', water: 'Можно мне попить? Язык как коврик!', clean: 'Ой, сколько пыли! Помоешь меня? На мне уже рисовать можно!', joy: 'Скучно… Давай поиграем! Я уже пересчитал все стены. Четыре.', rest: 'Глазки закрываются. Хочу спать. Левый уже спит.' };
const DO = { food: ['food', 40, 'Ням-ням! Спасибо! А добавка? А добавка к добавке?'], treat: ['food', 25, 'Моё любимое! Ура! Вот это угадали!'], water: ['water', 55, 'Буль-буль! Свежая водичка! Ик! Ой.'], wash: ['clean', 70, 'Чисто! Блестю, как звёздочка! Даже за ушами!'], play: ['joy', 40, 'Ещё, ещё! Лови! Ой, это был мой тапок!'], sleep: ['rest', 85, 'Сладких снов… Хр-р-р… пирожок…'], stroke: ['joy', 10, 'Мур… то есть спасибо! Ещё за ушком!'] };
const TASK = { walk: n => `Погуляйте вместе: ${n} м`, go: id => `Сходите сюда: ${PLACES.find(p => p.id === id).name}`, food: n => `Накорми: ${n} раза`, treat: n => `Дай лакомство: ${n} раза`, play: n => `Поиграйте: ${n} раза`, wash: n => `Помой: ${n} раза`, talk: n => `Поговорите: ${n} раза`, trick: n => `Покажите фокус: ${n} раза`, finds: n => `Найдите вместе: ${n}` };
export const taskText = q => TASK[q[0]](q[1]);

export class Tama {
  constructor(Y) {
    this.Y = Y; this.act = null; this.beings = {}; this.idle = 6; this.ask = 12; this.pos = V3(); const s = Y.scene, mesh = p => { const m = new T.Mesh(clay(p), clayMat); m.visible = false; m.castShadow = true; s.add(m); return m; };
    this.prop = { food: mesh([['cup', ['#3a6ad8', '#8fb8ff'], 0, .06, 0, [.17, .12, .17]], ['ball', ['#e8a04a', '#ffe0a0'], 0, .12, 0, [.14, .06, .14]]]), treat: mesh([['ball', ['#ff5a8a', '#ffd0e0'], 0, .1, 0, .1], ['star', '#ffd24a', 0, .12, .09, .05]]), water: mesh([['cup', ['#8a5ad8', '#d0b0ff'], 0, .06, 0, [.17, .12, .17]], ['disc', '#8fe0ff', 0, .12, 0, [.14, .02, .14]]]), ball: mesh([['ball', ['#ff4a6a', '#ff9a8a'], 0, 0, 0, .14], ['ring', '#ffffff', 0, 0, 0, [.125, .125, .25]], ['ring', '#ffd24a', 0, 0, 0, [.125, .125, .25], [0, 1.57, 0]]]) };
    this.halo = glow('#ffffff', 1, .5); this.halo.visible = false; s.add(this.halo);
  }
  get on() { return zoo(P.pet); }
  // Записи питомца. Пока его не было, шкалы таяли медленно и не до конца
  data(id = P.pet) { const now = Date.now(), d = P.zoo[id] ??= { g: 0, warm: 0, love: 0, n: { food: 70, water: 70, clean: 90, joy: 70, rest: 90 }, sick: 0, ch: 0, q: 0, t: now }; return d; }
  wake(id) { const d = this.data(id), away = clamp((Date.now() - d.t) / 6e4, 0, 1440); if (away > 3 && d.g) for (const k in NEEDS) d.n[k] = Math.max(Math.min(d.n[k], 25), d.n[k] - away * .12); d.t = Date.now(); }
  show(id, g) {
    const key = id + g; if (this.key === key) return; if (this.b) this.Y.scene.remove(this.b.o); this.key = key; const p = this.b?.o.position.clone() ?? this.Y.pos.clone(); this.b = this.beings[key] ??= new Being(key); this.b.o.position.copy(p); this.Y.scene.add(this.b.o); this.z = zoo(id); this.g = g; this.halo.material.color.set(this.z.glow).multiplyScalar(.5);
    if (this.id !== id) { this.id = id; this.act = null; if (P.owned.includes(id)) this.wake(id); }
  }
  hide() { if (!this.b) return; this.Y.scene.remove(this.b.o); this.b = this.key = this.id = null; this.halo.visible = false; for (const m of Object.values(this.prop)) m.visible = false; }
  say(text, quiet) {
    const z = this.z; if (!z) return;
    if (this.Y.care) { this.onSay?.(text); if (!quiet) say(text, { voice: z }); }
    else if (!this.Y.onNote?.(text, 0, quiet ? false : z)) return;
    sfx[z.cry]?.();
  }
  get mood() { const d = this.data(); if (d.sick) return 'Болеет'; const [k, v] = Object.entries(d.n).sort((a, b) => a[1] - b[1])[0]; return v < 25 ? { food: 'Хочет есть', water: 'Хочет пить', clean: 'Нужно помыть', joy: 'Скучает', rest: 'Хочет спать' }[k] : v > 60 ? 'Сияет от счастья' : 'Всё хорошо'; }
  get task() { const d = this.data(), c = this.z?.story[d.ch]; return d.g > d.ch && c ? c : null; }
  // Дружба растёт от настоящей заботы: сытого кормить бесполезно
  love(n) { const d = this.data(); d.love += n; if (d.g && d.g < 3 && d.love >= GROW[d.g + 1]) this.Y.after(1.6, () => this.grow()); }
  grow() { const Y = this.Y, d = this.data(); if (!this.b || d.g > 2 || d.g && d.love < GROW[d.g + 1]) return; d.g++; save(); const p = this.pos.clone().setY(this.pos.y + .5); sfx.win(); Y.sparks.burst(p, 90, { color: [...this.z.aura.c, '#ffffff'], speed: 6, kind: STAR, spin: 5, life: 1.6 }); for (let i = 0; i < 4; i++) Y.after(i * .2, () => Y.sparks.ring(p, 30, { color: this.z.glow, speed: 4 + i, size: .4 })); Y.flare({ x: p.x, y: 1.5, z: p.z, r: 10, c: this.z.glow, k: 2.4, hold: .8, fade: 1.4 }); this.act = { k: 'born', t: 0, d: 1.2 }; Y.after(.9, () => this.say(['', `Привет! Я ${this.z.name}. А ты мой друг? Скажи да, скажи да!`, 'Смотри, я расту! Скоро научусь новому. Уже достаю до печенья!', 'Вот и всё, я большой друг! Спасибо за заботу. Смотри мой новый фокус! Барабанная дробь!'][d.g])); this.onChange?.(); }
  // Действие с экрана ухода. Возвращает false, если сейчас нельзя
  care(k) {
    const Y = this.Y, d = this.data(); if (this.act?.auto) this.act = null; if (!this.b || this.act) return false;
    if (!d.g) { d.warm++; save(); sfx.chime(d.warm); this.act = { k: 'warm', t: 0, d: .5 }; Y.sparks.burst(this.pos.clone().setY(this.pos.y + .3), 16, { color: [this.z.glow, '#fff'], speed: 2, kind: HEART, size: .25 }); if (d.warm >= WARM) Y.after(.5, () => this.grow()); else this.onSay?.(['Тук-тук… Внутри кто-то есть! И он стучит в ответ!', 'Яйцо стало теплее. Кто-то внутри сказал «ох, хорошо».', 'Слышно, как стучит сердечко. Тук-тук, тук-тук.', 'Появилась трещинка! Там чей-то нос!', 'Ещё чуть-чуть! Он уже шнурует ботинки!'][d.warm - 1]); return true; }
    if (k === 'med') { if (!d.sick) return false; P.coins -= Math.min(P.coins, PRICE.med); d.sick = 0; d.low = 0; for (const q in d.n) d.n[q] = Math.max(d.n[q], 30); this.love(8); this.act = { k, t: 0, d: 1.8 }; sfx.spell(1); this.say('Мне уже лучше! Ты настоящий целитель. Даже хвост здоров!'); save(); return true; }
    if (d.sick && k !== 'stroke' && k !== 'talk' && k !== 'water') { this.say('Кхе-кхе… Сначала полечи меня. Потом побегаем!'); return false; }
    if (k === 'trick') { if (d.n.rest < 12) { this.say(ASK.rest); return false; } d.n.rest -= 4; this.love(1); this.trick(); this.did(k); save(); return true; }
    if (k === 'talk') { const L = d.g > 1 ? [...this.z.lines, ...this.z.facts] : this.z.lines; let i; do i = Math.floor(rnd(L.length)); while (i === this.said); this.said = i; this.say(L[i]); d.n.joy = Math.min(100, d.n.joy + 6); this.love(1); this.act = { k, t: 0, d: 1 }; this.did(k); save(); return true; }
    const [need, add, text] = DO[k], was = d.n[need]; if (was > 92 && k !== 'stroke' && k !== 'treat' && k !== 'play') { this.say({ food: 'Уф, больше не помещается! Разве что конфетка.', water: 'Больше не хочется, спасибо. Я уже булькаю.', wash: 'И так всё блестит! Зайчики от меня скачут!', sleep: 'Спать совсем не хочется! Ни в одном глазу! И во втором!' }[k]); return false; }
    if (k === 'play' && d.n.rest < 12) { this.say(ASK.rest); return false; } if (k === 'treat') { if (P.coins < PRICE.treat) { sfx.bad(); return false; } P.coins -= PRICE.treat; d.n.joy = Math.min(100, d.n.joy + 30); }
    d.n[need] = Math.min(100, was + add); if (k === 'play') { d.n.rest -= 7; d.n.clean = Math.max(5, d.n.clean - 6); d.n.water = Math.max(5, d.n.water - 4); } this.love(k === 'treat' ? 6 : Math.min(6, Math.ceil((d.n[need] - was) / 12)));
    this.act = { k, t: 0, d: { sleep: 6, play: 2.6, wash: 2.4, stroke: .9 }[k] ?? 2 }; ({ food: sfx.gulp, treat: sfx.gulp, water: sfx.bubble, wash: sfx.splash, play: sfx.boing, sleep: sfx.chime, stroke: sfx.merge })[k](); if (k === 'stroke') sfx[this.z.cry]?.(); else this.say(k === 'food' ? `${text} Обожаю ${this.z.eat}.` : text); this.did(k); save(); return true;
  }
  // Поручение главы: did('finds'), did('walk', метры)
  accept() { const d = this.data(); d.q = 1; d.n0 = 0; save(); }
  did(k, n = 1) { const d = this.on && P.zoo[P.pet], c = d && this.b && this.task; if (!c || !d.q || c[2][0] !== k) return; d.n0 = (d.n0 ?? 0) + n; if (k !== 'go' && d.n0 < c[2][1]) return; d.ch++; d.q = 0; save(); this.Y.after(k === 'go' ? 1.5 : 2.2, () => { if (!this.b) return; this.love(20); this.Y.onCoin?.(10, this.pos); this.Y.sparks.fireworks(V3(this.pos.x, this.pos.y + 3, this.pos.z), 5, .2, this.Y); sfx.win(); this.say(c[3]); this.onChange?.(); this.onStory?.(c); }); }
  // ——— Фокусы: каждый приём рисует искрами. c = цвета, kind = форма искры
  trick(small) {
    const Y = this.Y, z = this.z, t = z.tricks[!small && this.g > 2 ? 1 : 0], p = this.pos, soft = o => Y.care ? { ...o, size: (o.size ?? .3) * .55, k: .8, a: .55 } : o, S = { add: (x, y, z, o) => Y.sparks.add(x, y, z, soft(o)), ring: (q, n, o) => Y.sparks.ring(q, n, soft(o)) }, k = SIZE[this.g], a = () => this.b.o.rotation.y, mouth = () => V3(p.x + Math.sin(a()) * .45 * k, p.y + .68 * k, p.z + Math.cos(a()) * .45 * k), many = (n, d, f) => { for (let i = 0; i < n; i++) Y.after(i / n * d, () => this.b && f(i / n)); };
    const FX = {
      spit: (c, kind) => many(small ? 9 : 26, .7, () => { const m = mouth(), r = a() + rnd(-.3, .3); S.add(m.x, m.y, m.z, { color: pick(c), kind, size: rnd(.14, .32), life: .8, vx: Math.sin(r) * rnd(2, 4), vz: Math.cos(r) * rnd(2, 4), vy: rnd(.4, 1.8), grav: 4, spin: 5 }); }),
      stream: (c, kind) => { sfx.fire(); Y.shake = .06; many(120, 1.7, () => { const m = mouth(), r = a() + rnd(-.16, .16), v = rnd(4, 7); S.add(m.x, m.y, m.z, { color: pick(c), kind, size: rnd(.3, .7), grow: 1.2, life: rnd(.5, .9), vx: Math.sin(r) * v, vz: Math.cos(r) * v, vy: rnd(.2, 1.3), spin: 3 }); }); },
      fountain: (c, kind) => many(60, 1.5, () => S.add(p.x + rnd(-.1, .1), p.y + .9 * k, p.z + rnd(-.1, .1), { color: pick(c), kind, size: rnd(.18, .42), life: rnd(1, 1.7), vx: rnd(-1.7, 1.7), vz: rnd(-1.7, 1.7), vy: rnd(3, 5.5), grav: 5, spin: 3 })),
      nova: (c, kind) => many(4, .7, q => S.ring(V3(p.x, p.y + .4, p.z), 28, { color: c, kind, speed: 3 + q * 4, size: .34, life: .9, spin: 3 })),
      orbit: (c, kind) => many(90, 1.8, q => { const r = q * 25, R = .5 + q * .5; S.add(p.x + Math.sin(r) * R, p.y + q * 1.9, p.z + Math.cos(r) * R, { color: pick(c), kind, size: .32, life: 1, vy: .4, spin: 3 }); }),
      rain: (c, kind) => many(80, 2, () => S.add(p.x + rnd(-3, 3), p.y + rnd(2.6, 3.8), p.z + rnd(-2, 2), { color: pick(c), kind, size: rnd(.2, .42), life: 1.9, vy: -rnd(1, 2), vx: rnd(-.4, .4), spin: 3 })),
      arc: c => many(60, 1.2, q => c.forEach((x, i) => { const A = q * Math.PI, R = 1.9 + i * .16; S.add(p.x - Math.cos(A) * R, p.y + Math.sin(A) * R, p.z - .5, { color: x, kind: GLOW, size: .42, life: 1.7 }); })),
      leap: () => { this.act = { k: 'leap', t: 0, d: 1.1 }; sfx.hop(); Y.after(1, () => { sfx.thud(); Y.shake = .08; if (!Y.care) Y.deeds.shock(p, 3, 5); }); }, swell: () => { this.act = { k: 'swell', t: 0, d: 1.2 }; Y.after(.95, () => sfx.pop()); },
      dash: (c, kind) => { this.act = { k: 'dash', t: 0, d: 1.8 }; sfx.whoosh(); many(90, 1.8, () => S.add(p.x, p.y + rnd(.1, .6), p.z, { color: pick(c), kind, size: rnd(.2, .4), life: 1.2, vy: .4, spin: 4 })); },
    };
    if (!small) this.act = { k: 'show', t: 0, d: 2 }; for (const [f, c, kind] of t.slice(1)) FX[f](c, kind); if (small) return; sfx.spell(2); sfx[z.cry]?.(); if (this.g > 2) Y.flare({ x: p.x, y: 1.4, z: p.z, r: 11, c: z.glow, k: Y.care ? .4 : 2, hold: 1.2, fade: 1 }); Y.hero.face('joy', 2); if (!Y.care) this.onTrick?.(t[0]);
  }
  // Сияние вокруг: rise вверх, fall сверху, orbit по кругу, trail следом
  aura(A, dt, t, v) { const k = SIZE[this.g], p = this.pos; if (Math.random() > dt * A.rate * (A.mode === 'trail' ? .25 + v * .3 : 1)) return; const r = A.mode === 'orbit' ? t * 2.6 + pick([0, 3.14]) : rnd(6.28), R = (A.mode === 'orbit' ? .62 : rnd(.1, .5)) * k; this.Y.sparks.add(p.x + Math.sin(r) * R, p.y + (A.mode === 'fall' ? 1.3 : A.mode === 'orbit' ? .5 + Math.sin(t * 1.7) * .3 : rnd(.05, .5)) * k, p.z + Math.cos(r) * R, { color: pick(A.c), kind: A.kind, size: rnd(.12, .26) * (.6 + k * .5), life: rnd(.8, 1.5), vy: { rise: .7, fall: -.5, orbit: .1, trail: .25 }[A.mode], spin: 2 }); }
  // Каждый кадр. id = кого показать (в лавке это примерка)
  update(dt, t, id) {
    const Y = this.Y, own = P.owned.includes(id), title = Y.title, d = own ? this.data(id) : null; this.show(id, title === 3 ? 3 : d ? d.g : 3); const b = this.b, o = b.o.position, z = this.z, g = this.g, h = Y.hero.root, R = Y.ride, k = SIZE[g]; b.o.visible = this.halo.visible = !title || title === 3; let v = 0;
    if (title) { const q = z.fly || !g; o.set(h.position.x + .8, 0, h.position.z + .55); b.o.rotation.set(0, -.2, 0); b.o.scale.setScalar(k * .8); b.amp = .15; b.f = z.f; b.update(dt); this.pos.copy(o); if (title === 3) { this.aura(z.aura, dt, t, 0); this.aura(z.grown, dt, t, 0); } this.halo.position.set(o.x, .4, o.z - .2); this.halo.scale.setScalar(1.5); return; }
    // Шкалы: тают только на прогулке
    if (d.g) { for (const q in NEEDS) d.n[q] = Math.max(0, d.n[q] - dt * 100 / 60 / NEEDS[q][3]); const L = Object.values(d.n); d.low = L.some(x => x < 4) ? (d.low ?? 0) + dt : 0; if (!d.sick && d.low > 45) { d.sick = 1; this.say('Апчхи! Что-то мне нездоровится… Нос стал как кран.'); } if ((this.sv = (this.sv ?? 0) + dt) > 5) { this.sv = 0; d.t = Date.now(); save(); this.onChange?.(); this.onWant?.(!!d.sick || L.some(x => x < 25) || !!this.task && !d.q); } if ((this.ask -= dt) < 0 && !Y.care && !this.act) { this.ask = rnd(35, 55); const q = Object.entries(d.n).sort((a, b) => a[1] - b[1])[0]; if (d.sick) this.say('Кхе-кхе… Полечишь меня? Можно вареньем.'); else if (q[1] < 28) this.say(ASK[q[0]]); else if (this.task && !d.q) this.say('У меня для тебя история! Садись, а то упадёшь!'); else if (Math.random() < .5) this.say(pick(z.lines)); } }
    if (d.q && d.g) { const c = this.task; if (c?.[2][0] === 'walk') { const m = Math.hypot(Y.pos.x - (this.wx ?? Y.pos.x), Y.pos.z - (this.wz ?? Y.pos.z)); if (m < 3) this.did('walk', m); } else if (c?.[2][0] === 'go' && Y.place?.id === c[2][1]) this.did('go'); } this.wx = Y.pos.x; this.wz = Y.pos.z;
    // Куда бежать: рядом с героем, а во время ухода перед ним
    const A = this.act, a = h.rotation.y - 2.2; let tx = Y.pos.x + Math.sin(a) * 1.5, tz = Y.pos.z + Math.cos(a) * 1.5, face; if (Y.care) { tx = Y.pos.x + 1; tz = Y.pos.z + 1.1; face = 0; } if (A?.k === 'dash') { const r = A.t / A.d * 12.57; tx = Y.pos.x + (Y.care ? 1 : 0) + Math.sin(r) * 1.3; tz = Y.pos.z + (Y.care ? 1.1 : 0) + Math.cos(r) * 1.3; } if (A?.k === 'sleep' && !Y.care) this.act = null; const still = A && A.k !== 'dash' && !Y.care && !R && 'show leap swell talk born'.includes(A.k);
    let dx = near(tx, o.x) - o.x, dz = nearZ(tz, o.z) - o.z, D = Math.hypot(dx, dz); if (D > 15) { o.x = tx; o.z = tz; Y.puff(o, 10); D = 0; } v = still || D < .12 ? 0 : Math.min(D * 3.4, R ? 22 : 10) * (d.sick ? .8 : 1); if (v) { o.x += dx / D * Math.min(D, v * dt); o.z += dz / D * Math.min(D, v * dt); } const to = v > .6 ? Math.atan2(dx, dz) : face ?? (still ? 0 : h.rotation.y), w = to - b.o.rotation.y; b.o.rotation.y += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 9);
    const fly = R || z.fly && g >= z.fly && A?.k !== 'sleep' && !Y.care; this.base = damp(this.base ?? 0, fly ? (R ? Y.lift + .4 : .9) + Math.sin(t * 3) * .12 : g ? 0 : .25 + Math.sin(t * 2.4) * .08, 5, dt); let y = this.base + (z.hop && !fly && g ? Math.abs(Math.sin(t * 9)) * .28 * clamp(v / 2) : 0), sx = 1, sy = 1 + Math.sin(t * 2.6) * .015, pitch = 0, roll = 0;
    // Анимации заботы
    for (const m of Object.values(this.prop)) m.visible = false; const S = Y.sparks, f = V3(o.x + Math.sin(b.o.rotation.y) * (.45 * k + .22), 0, o.z + Math.cos(b.o.rotation.y) * (.45 * k + .22));
    if (A) { const q = clamp((A.t += dt) / A.d), e = Math.sin(q * Math.PI), W = A.k, each = n => Math.random() < dt * n, put = (m, yy = 0, s = 1) => { m.visible = true; m.position.set(f.x, this.base + yy, f.z); m.scale.setScalar(s); };
      if (W === 'food' || W === 'treat' || W === 'water') { put(this.prop[W], 0, .4 + (1 - q) * .7); pitch = Math.abs(Math.sin(A.t * 9)) * .32 * e; if (each(16)) S.add(f.x, this.base + .2, f.z, { color: W === 'water' ? '#8fe0ff' : W === 'treat' ? pick(['#ff8ac8', '#ffd24a']) : '#ffd8a0', solid: W === 'food' ? 1 : 0, size: .14, life: .6, vx: rnd(-1, 1), vz: rnd(-1, 1), vy: rnd(1, 2), grav: 6 }); if (W === 'treat' && each(6)) S.add(o.x, o.y + k, o.z, { color: '#ff8ab0', kind: HEART, size: .3, life: 1, vy: 1 }); }
      else if (W === 'wash') { roll = Math.sin(A.t * 22) * .16 * e; if (each(50)) S.add(o.x + rnd(-.5, .5) * k, this.base + rnd(.1, 1) * k, o.z + rnd(-.4, .4) * k, { color: pick(['#ffffff', '#c8f4ff', '#ffd8f4']), kind: RING, size: rnd(.14, .36), life: 1.1, vy: rnd(.3, 1) }); }
      else if (W === 'play') { const u = q * 3 % 1; put(this.prop.ball, .5 * k + Math.sin(u * Math.PI) * 1.2, 1); this.prop.ball.position.x += Math.sin(q * 9) * .5; this.prop.ball.rotation.set(t * 5, t * 3, 0); y += Math.abs(Math.sin(q * 3 * Math.PI)) * .5; if (each(8)) S.add(o.x, y + k, o.z, { color: pick(['#ffd24a', '#ff8ac8']), kind: STAR, size: .3, life: .8, vy: 1, spin: 4 }); }
      else if (W === 'sleep') { const u = clamp(A.t) * clamp(A.d - A.t); sy *= 1 - .28 * u + Math.sin(t * 1.8) * .02; sx = 1 + .12 * u; if (each(2)) S.add(o.x + .2, o.y + .7 * k, o.z, { color: '#c8b8ff', kind: pick([NOTE, STAR]), size: .3, life: 2, vy: .5, vx: .25 }); }
      else if (W === 'med') { if (each(30)) S.add(o.x + rnd(-.4, .4), this.base + rnd(.1, .8), o.z + rnd(-.4, .4), { color: pick(['#8dffa0', '#ffffff']), kind: STAR, size: .3, life: 1, vy: .8, spin: 3 }); }
      else if (W === 'stroke') { roll = Math.sin(A.t * 10) * .08; if (each(14)) S.add(o.x + rnd(-.3, .3), o.y + .8 * k, o.z, { color: pick(['#ff8ab0', '#ffc0d4']), kind: HEART, size: .3, life: 1, vy: 1 }); }
      else if (W === 'leap') { y += e * 1.5; b.o.rotation.y += dt * 9 * e; } else if (W === 'swell') { sx = sy = 1 + .5 * Math.sin(clamp(q * 1.25) * Math.PI) + Math.sin(A.t * 40) * .02 * e; } else if (W === 'warm') roll = Math.sin(A.t * 30) * .22 * e; else if (W === 'born') { sx = 1 - .3 * Math.sin(q * 12) * (1 - q); sy = 1 + .3 * Math.sin(q * 12) * (1 - q); } else if (W === 'talk' || W === 'show') y += Math.abs(Math.sin(A.t * 8)) * .12 * e;
      if (q >= 1 && this.act === A) this.act = null;
    } else if (!g && Math.random() < dt * .4) this.act = { k: 'warm', t: 0, d: .5, auto: 1 };
    o.y = y; this.pos.copy(o); b.o.rotation.set(pitch, b.o.rotation.y, roll, 'YXZ'); b.o.scale.set(k * sx, k * sy, k * sx); b.amp = damp(b.amp, g ? fly ? .8 : clamp(v / 3, .06, 1) : 0, 7, dt); b.f = fly ? z.f + 3 : v > .5 ? 5 + v * 1.6 : 4; b.update(dt);
    if (d.sick) { if (Math.random() < dt * 4) S.add(o.x + rnd(-.3, .3), o.y + .7 * k, o.z, { color: '#a8d86a', solid: .7, kind: SMOKE, size: .4, life: 1.3, vy: .4, a: .5 }); } else { this.aura(z.aura, dt, t, v); if (g > 2) this.aura(z.grown, dt, t, v); if (d.n.clean < 25 && Math.random() < dt * 4) S.add(o.x + rnd(-.3, .3), o.y + .2, o.z, { color: '#8a7050', solid: 1, size: .12, life: .8, vy: .5, grav: 2 }); }
    this.halo.position.set(o.x, o.y + .4 * k, o.z - .15); this.halo.scale.setScalar((g > 2 ? 2.6 : 1.5) * k * (1 + Math.sin(t * 2) * .08)); if (g && !d.sick && !Y.care && !this.act && (this.idle -= dt) < 0) { this.idle = rnd(9, 16); if (v < 1) this.trick(true); }
  }
  shift(x, z) { if (this.b) { this.b.o.position.x += x; this.b.o.position.z += z; this.pos.x += x; this.pos.z += z; } if (this.wx !== undefined) { this.wx += x; this.wz += z; } }
}
export const mine = () => ZOO.filter(z => P.owned.includes(z.id));
