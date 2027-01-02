// Звук. Эффекты и музыка рождаются прямо в браузере, речь = готовые записи из voice/, запасной вариант = голос устройства.
import { S } from './save.js'; import { tr } from './lang.js'; import { parts as split } from './speech.js'; import { Tune } from './music.js'; import { MUSIC } from '../data/music.js';
let ctx, dry, wet, mus, talk, speaking = false, nextCall = 0;
export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)(); const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }, lim = ctx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.connect(ctx.destination);
  dry = G(1, lim); const n = ctx.sampleRate * 2.2, b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } const cv = ctx.createConvolver(); cv.buffer = b; cv.connect(G(.5, lim)); wet = G(1, cv); mus = G(S.music ? 1 : 0, lim); mus.connect(G(.7, cv)); talk = G(1.5, lim); if (tune) play(tune); const sw = navigator.serviceWorker; if (!sw || sw.controller || /^(localhost|127\.)/.test(location.hostname)) load(); else sw.addEventListener('controllerchange', load, { once: true });
}
const env = (o, v, at, d, a = .008) => { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(.0001, at + d); o.connect(g); return g; };
function tone(f, t = 0, d = .25, type = 'sine', v = .15, to = f, echo = .25) { if (!ctx || !S.sound) return; const o = ctx.createOscillator(), at = ctx.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + d); const g = env(o, v, at, d); g.connect(dry); if (echo) { const e = ctx.createGain(); e.gain.value = echo; g.connect(e).connect(wet); } o.start(at); o.stop(at + d + .02); }
let nb; function noise(d, f0, v, { t = 0, to = f0, q = 1, type = 'bandpass', echo = .15, a = .008 } = {}) { if (!ctx || !S.sound) return; if (!nb) { nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const s = ctx.createBufferSource(), w = ctx.createBiquadFilter(), at = ctx.currentTime + t; s.buffer = nb; w.type = type; w.Q.value = q; w.frequency.setValueAtTime(f0, at); w.frequency.exponentialRampToValueAtTime(to, at + d); const g = env(s.connect(w), v, at, d, a); g.connect(dry); if (echo) { const e = ctx.createGain(); e.gain.value = echo; g.connect(e).connect(wet); } s.start(at, Math.random()); s.stop(at + d + .02); }
const bell = (f, t = 0, v = .12, d = .9) => { tone(f, t, d, 'sine', v, f, .5); tone(f * 2.76, t, d * .45, 'sine', v * .3, f * 2.76, .4); tone(f * 5.4, t, d * .18, 'sine', v * .12, f * 5.4, .3); };
const buzz = p => navigator.vibrate && S.sound && navigator.userActivation?.hasBeenActive !== false && navigator.vibrate(p), r = (a, b) => a + Math.random() * (b - a), PEN = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
export const sfx = {
  // Короткие природные шумы. Не звучат поверх объяснений и не остаются в очереди.
  country(place) {
    if (!ctx || !S.sound || speaking || document.hidden) return;
    if (place === 'rain') { noise(1.2,2450,.063,{a:.28,q:.48,to:1700}); noise(.1,r(3300,5400),.04,{t:.22}); }
    else if (place === 'waves') noise(1.35,560,.078,{a:.33,to:1440,q:.7});
    else if (place === 'wind') noise(1.4,680,.06,{a:.48,to:350,q:.56});
    else if (place === 'night') for (let i=0;i<5;i++) noise(.062,4100,.045,{q:16,t:i*.095});
    else { const f=r(1650,2670); tone(f,0,.16,'sine',.021,f*1.48); tone(f*1.4,.2,.22,'sine',.018,f*.83); }
  },
  // Цирк: аплодисменты, дробь, клаксон и пять инструментов оркестра
  clap(k = 1) { for (let i = 0; i < 16 + k * 26; i++) noise(.035, r(1100, 2600), .04 + k * .05, { t: r(0, .5 + k * 1.3), q: 1.4, echo: .25, a: .002 }); if (k > .6) [523, 659, 784].forEach((f, i) => tone(f * .5, .1 + i * .05, .7, 'triangle', .03, f * .75, .5)); }, roll(d = 1.2) { for (let i = 0; i < d * 22; i++) noise(.05, 240 + i * 3, .05 + i / d / 22 * .12, { t: i / 22, q: .8, echo: .1 }); noise(.8, 5200, .16, { t: d, q: .5, to: 3800, echo: .5 }); }, honk() { [0, .17].forEach((t, i) => { tone(i ? 294 : 392, t, .15, 'sawtooth', .07, i ? 262 : 370, .1); tone(i ? 588 : 784, t, .13, 'square', .02); }); buzz([20, 30, 20]); },
  tom(i = 0) { tone(i ? 170 : 105, 0, .16, 'sine', .3, 60); noise(.05, i ? 2600 : 700, .1); }, brass(i = 0) { const f = [262, 294, 330, 349, 392, 440, 494, 523][i % 8]; tone(f, 0, .3, 'sawtooth', .05, f, .3); tone(f * 1.5, 0, .28, 'sawtooth', .025); }, keys(i = 0) { const f = [262, 294, 330, 349, 392, 440, 494, 523][i % 8] * 2; tone(f, 0, .3, 'triangle', .1, f); tone(f * 1.25, 0, .24, 'triangle', .05); }, bow(i = 0) { const f = [262, 294, 330, 349, 392, 440, 494, 523][i % 8]; tone(f, 0, .8, 'sawtooth', .022, f * 1.005, .5); tone(f * 2, .02, .7, 'triangle', .04); }, wood(i = 0) { const f = [523, 587, 659, 698, 784, 880, 988, 1047][i % 8]; tone(f, 0, .12, 'sine', .11, f, .3); },
  tap() { tone(620, 0, .07, 'triangle', .09, 760); buzz(8); }, step() { noise(.09, r(1500, 2300), .055, { q: .8, echo: 0 }); noise(.05, r(400, 600), .05, { echo: 0 }); }, whoosh() { noise(.42, 500, .16, { to: 2600, q: 1.6, a: .12, echo: .4 }); }, chime(i = 0) { bell(PEN[i % 10], 0, .13, 1.4); bell(PEN[(i + 2) % 10], .09, .1, 1.4); buzz(15); }, boing() { tone(180, 0, .35, 'sine', .2, 520); tone(520, .16, .3, 'sine', .12, 220); buzz(14); },
  plop(u = 1) { tone(u === 1 ? 720 : u === 10 ? 470 : 320, 0, .17, 'sine', .22, u === 1 ? 250 : 140); noise(.1, 1300, .06); buzz(12); }, out() { tone(260, 0, .17, 'sine', .17, 760); buzz(10); }, crack() { noise(.28, 2800, .4, { to: 900 }); [1400, 1900, 2300, 2900].forEach((f, i) => bell(f, i * .035, .06, .4)); buzz([15, 20, 25]); }, merge() { [0, 2, 3, 5, 7].forEach((n, i) => bell(PEN[n], i * .06, .11)); buzz([10, 30, 40]); }, sneeze() { tone(300, 0, .22, 'sine', .16, 640); noise(.35, 1200, .4, { t: .2, to: 400 }); buzz(60); }, bubble() { tone(r(160, 320), 0, .1, 'sine', .04, 520); },
  coin(i = 0) { bell(1319, i * .07, .06, .25); bell(1760, i * .07 + .06, .07, .5); }, good() { [0, 2, 3, 5].forEach((n, i) => bell(PEN[n], i * .075, .12)); buzz([18, 40, 18]); }, bad() { tone(330, 0, .22, 'triangle', .11, 262); tone(262, .16, .34, 'triangle', .11, 208); buzz(35); }, win() { [0, 2, 3, 5, 3, 5, 7, 8].forEach((n, i) => bell(PEN[n], i * .11, .14, 1.3)); [262, 330, 392].forEach(f => tone(f, .88, 1.6, 'triangle', .07)); buzz([30, 50, 30, 50, 80]); },
  spell(k = 0) { noise(.5, [700, 2400, 1500, 900][k % 4], .22, { to: [3200, 700, 4200, 2400][k % 4], q: 2, a: .05, echo: .5 }); [0, 1, 2, 3, 4].forEach(i => bell(PEN[(k + i * 2) % 10] * 1.5, i * .045, .05, .4)); buzz([10, 15, 25]); }, hit() { noise(.35, 900, .5, { to: 160, q: .7, echo: .5 }); tone(150, 0, .35, 'sine', .32, 48); buzz(45); }, ink() { noise(.3, 500, .4, { to: 180, q: 1.4 }); tone(220, 0, .3, 'sine', .2, 90); buzz(50); }, pop() { tone(420, 0, .09, 'sine', .22, 1100); noise(.12, 2200, .16); buzz(20); },
  gate() { noise(.7, 260, .3, { to: 520, q: 1.2, a: .1, echo: .6 }); [2, 4, 6].forEach((n, i) => bell(PEN[n], .1 + i * .09, .1, 1.2)); buzz([20, 30, 20]); }, shut() { noise(.25, 300, .4, { to: 140 }); tone(140, 0, .22, 'sine', .25, 80); buzz(40); }, hop() { tone(300, 0, .16, 'sine', .13, 640); }, splash() { noise(.55, 1500, .4, { to: 500, q: .6, echo: .4 }); tone(300, .02, .3, 'sine', .16, 90); buzz(40); }, stone() { noise(.08, 700, .3, { echo: .3 }); tone(190, 0, .12, 'sine', .18, 110); buzz(12); }, flap() { noise(.16, 420, .09, { q: .8, echo: 0, a: .04 }); }, fire() { noise(.5, 500, .28, { to: 1500, q: .7, a: .06, echo: .3 }); buzz(15); }, ink2() { tone(500, 0, .2, 'sine', .1, 200); }, king() { [3, 5, 7, 8].forEach((n, i) => bell(PEN[n], i * .08, .13, 1.2)); },
  // Голоса двора: колокол, поющие грибы, звери, поезд
  dong(i = 0) { const f = [196, 220, 262, 294][i % 4]; [1, 2, 2.4, 3, 4.5].forEach((k, j) => tone(f * k, 0, 2.6 / (j + 1) + .3, 'sine', .15 / (j + 1), f * k, .6)); buzz(25); }, note(i = 0) { const f = [262, 294, 330, 349, 392, 440, 494, 523][i % 8]; tone(f, 0, .7, 'triangle', .2, f, .5); tone(f * 2, 0, .4, 'sine', .07); tone(f / 2, 0, .5, 'sine', .1); buzz(10); }, knock() { [0, .16, .32].forEach(t => { noise(.05, 420, .35, { t, echo: .3 }); tone(170, t, .07, 'sine', .2, 110); }); buzz([12, 100, 12]); }, thud() { noise(.3, 120, .5, { q: .7 }); tone(62, 0, .35, 'sine', .4, 34); buzz(30); },
  meow() { tone(520, 0, .16, 'sawtooth', .035, 880); tone(880, .15, .32, 'sawtooth', .035, 420); }, hoot() { tone(420, 0, .22, 'sine', .12, 390); tone(400, .3, .5, 'sine', .12, 350); }, neigh() { for (let i = 0; i < 7; i++) tone(920 - i * 70, i * .07, .09, 'sawtooth', .028, 720 - i * 60); noise(.5, 1600, .05, { to: 700 }); }, roar() { noise(1.3, 240, .5, { to: 110, q: .9, a: .18, echo: .6 }); tone(95, 0, 1.2, 'sawtooth', .16, 48, .5); buzz([40, 30, 90]); }, scream() { tone(900, 0, .5, 'sawtooth', .035, 1500); tone(1400, .1, .4, 'square', .012, 900); }, croak() { [0, .16].forEach(t => { tone(150, t, .12, 'square', .045, 90); noise(.1, 500, .06, { t }); }); },
  horn() { [0, .26].forEach(t => [349, 440, 523].forEach(f => tone(f, t, .2, 'sawtooth', .035, f, .3))); buzz([30, 40, 30]); }, jingle() { for (let i = 0; i < 8; i++) [3100, 4200, 5300].forEach(f => tone(f + i % 2 * 160, i * .11, .16, 'sine', .022, f, .4)); }, jump() { tone(280, 0, .2, 'sine', .14, 720); noise(.16, 900, .08, { to: 2600 }); },
  laugh() { [0, .2, .4, .62, .8].forEach((t, i) => { tone(168 - i * 9, t, .17, 'sawtooth', .07, 104, .4); noise(.14, 320, .14, { t, echo: .3 }); }); buzz([30, 60, 30, 60, 60]); }, gulp() { tone(260, 0, .16, 'sine', .2, 90); tone(120, .15, .2, 'sine', .22, 300); buzz(20); }, creak() { [0, .11, .2, .27].forEach((t, i) => tone(230 + i * 34, t, .09, 'sawtooth', .02, 190 + i * 30, .3)); }, clink() { [2100, 3300, 4700].forEach((f, i) => tone(f, i * .012, .22, 'sine', .035, f, .4)); noise(.05, 3000, .1); buzz(10); },
  bark() { [0, .17].forEach(t => { tone(420, t, .1, 'sawtooth', .06, 210); noise(.07, 900, .08, { t }); }); }, whistle() { [622, 740, 932].forEach(f => { tone(f, 0, .5, 'triangle', .05, f * 1.01, .7); tone(f, .62, 1.3, 'triangle', .05, f * .985, .7); }); noise(1.6, 2400, .05, { a: .1 }); }, giggle() { [0, 1, 2, 3].forEach(i => tone(880 + i % 2 * 180, i * .08, .07, 'triangle', .07, 1100)); }, boo() { tone(300, 0, .9, 'sine', .12, 620, .8); tone(306, .05, .9, 'sine', .08, 600, .8); }, chuff() { noise(.22, 900, .12, { q: .5, to: 500 }); }, fuse() { noise(.9, 5200, .06, { q: .6, to: 7600, a: .1 }); },
};
// Говор существ: слоги без слов. Пила или треугольник идёт через два «резонатора рта», у каждого своя высота f, размер рта form и темп rate
const VOW = [[750, 1250], [420, 2000], [300, 2300], [480, 900], [340, 700], [600, 1700]], MOOD = { hi: [4, 1, 1.12], hit: [2, 1.45, .7], ha: [5, 1.2, 1.1], mad: [5, 1.1, .85], bye: [6, 1.15, 1.25] };
export function mutter({ f = 200, form = 1, rate = .12, type = 'sawtooth' }, mood = 'hi') {
  if (!ctx || !S.sound || speaking) return; const [n, hi, end] = MOOD[mood] ?? MOOD.hi, t0 = ctx.currentTime + .02; for (let i = 0; i < n; i++) { const at = t0 + i * rate * 1.12, d = rate * r(.8, 1.25), [a, b] = VOW[Math.floor(r(0, 6))], o = ctx.createOscillator(), g = ctx.createGain(), k = f * hi * (1 + (end - 1) * i / n) * r(.88, 1.16) * (mood === 'ha' ? 1 + (i % 2) * .28 : 1); o.type = type; o.frequency.setValueAtTime(k, at); o.frequency.exponentialRampToValueAtTime(k * (mood === 'hit' ? .6 : r(.86, 1.2)), at + d); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.5, at + d * .2); g.gain.exponentialRampToValueAtTime(.0001, at + d);
    for (const [q, v, w] of [[a, .5, 5], [b, .3, 7]]) { const m = ctx.createBiquadFilter(), e = ctx.createGain(); m.type = 'bandpass'; m.Q.value = w; m.frequency.setValueAtTime(q * form, at); m.frequency.linearRampToValueAtTime(q * form * r(.8, 1.2), at + d); e.gain.value = v; o.connect(m).connect(e).connect(g); } const low = ctx.createGain(); low.gain.value = .1; o.connect(low).connect(g); g.connect(dry); const w = ctx.createGain(); w.gain.value = .3; g.connect(w).connect(wet); o.start(at); o.stop(at + d + .02); }
}
// ——— Музыка. Прогулка и меню: своя мелодия у каждого места (js/data/music.js). Мини-игры: тихая шкатулка TUNES, каждый раз немного другая
const TUNES = { magic: { bpm: 84, ch: [[45, 52, 57, 60, 64], [41, 48, 53, 57, 64], [43, 50, 55, 59, 62], [40, 47, 52, 56, 59]], mel: .65 }, calm: { bpm: 58, ch: [[53, 60, 65, 69, 74], [50, 57, 62, 65, 69], [46, 53, 58, 62, 65], [48, 55, 60, 65, 67]], mel: .4 }, fly: { bpm: 96, ch: [[48, 55, 60, 64, 71], [45, 52, 57, 60, 67], [41, 48, 53, 57, 64], [43, 50, 55, 59, 62]], mel: .7 }, run: { bpm: 116, ch: [[45, 52, 57, 60, 64], [48, 55, 60, 64, 67], [43, 50, 55, 59, 62], [41, 48, 53, 57, 60]], mel: .6 }, maze: { bpm: 62, ch: [[52, 59, 64, 67, 71], [48, 55, 60, 64, 71], [45, 52, 57, 60, 67], [47, 54, 59, 63, 66]], mel: .45 } };
let tune, loop, now, going = []; const rounds = {}, hz = m => 440 * 2 ** ((m - 69) / 12);
class Box { // шкатулка с теми же ручками, что у Tune
  constructor(T) { this.T = T; this.q = 60 / T.bpm / 2; this.beat = 0; this.next = 0; this.ramp = [0, 0, 0, 0]; this.g = ctx.createGain(); this.g.gain.value = 0; this.g.connect(mus); }
  end() { this.g.disconnect(); }
  note(f, at, d, v, type) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; env(o, v, at, d, type === 'triangle' ? .5 : .006).connect(this.g); o.start(at); o.stop(at + d + .05); }
  run(to, calm) { const { T, q } = this; while (this.next < to) { const { beat, next } = this, c = T.ch[Math.floor(beat / 16) % 4], s = beat % 16; if (s === 0) { this.note(hz(c[0]), next, q * 16, .05, 'triangle'); this.note(hz(c[2]), next, q * 16, .028, 'triangle'); this.note(hz(c[3]), next, q * 16, .022, 'triangle'); } if (s % 2 === 0 || Math.random() < .3) { const f = hz(c[1 + (s * 3 + (beat >> 4)) % 4] + 12); this.note(f, next, 1.4, .026, 'sine'); this.note(f * 3, next, .35, .005, 'sine'); } if (!calm && s % 4 === 2 && Math.random() < T.mel) { const f = hz(c[Math.floor(Math.random() * 3) + 2] + 24); this.note(f, next + .01, 2, .024, 'sine'); this.note(f * 2.76, next + .01, .4, .005, 'sine'); } this.next += q; this.beat++; } }
}
Box.prototype.fade = Tune.prototype.fade; Box.prototype.level = Tune.prototype.level;
// Переход: у старой мелодии умолкают голос и удары, фон тает 3,5 секунды. Новая вступает фоном на её сильной доле, мелодия приходит через два такта
export function play(name) {
  tune = name; if (!ctx || now?.name === name) return; const t = ctx.currentTime, old = now; let at = t + .1;
  if (old) { at = Math.max(at, old.next); going.push(old); old.fade(0, at, 3.5); old.till = at + 3.6; if (old.round !== undefined) rounds[old.name] = old.round + 1; }
  now = going.find(q => q.name === name); if (now) going.splice(going.indexOf(now), 1); else { now = MUSIC[name] || !TUNES[name] ? new Tune(ctx, mus, MUSIC[name] ?? MUSIC.yard, rounds[name]) : new Box(TUNES[name]); now.ctx = ctx; now.name = name; now.next = at; }
  now.till = 0; now.fade(1, at, old ? 3 : 1.2); loop ??= setInterval(beat, 120); beat();
}
function beat() {
  const t = ctx.currentTime; going = going.filter(q => q.till > t || q.end()); const mute = !S.music || ctx.state !== 'running' || document.hidden;
  for (const q of [now, ...going]) if (mute) q.next = Math.max(q.next, t + .1); else { if (q.next < t) q.next = t + .05; q.run(Math.min(t + .5, q.till || 1e9), q !== now); }
}
export const setMusic = on => { S.music = on; if (mus) mus.gain.setTargetAtTime(on ? (speaking ? .35 : 1) : 0, ctx.currentTime, .3); };
// ——— Голос: voice.json хранит, где лежит каждая фраза: место, длина и файл из FILES. «голос|фраза» = та же фраза голосом ведущего игры. При первом запуске большой файл ещё качается для игры без интернета, поэтому нужные кусочки берутся по одному
let FILES = [], idx = {}, bins = [], srcs = [], cache = new Map(), turn = 0, sys, who = ''; const key = s => String(s).toLowerCase().replace(/[«»"!?.,:;…()—]/g, '').replace(/\s+/g, ' ').trim(), low = p => typeof p === 'number' ? nums(p) : /^\d+\.$/.test(p) ? [...nums(parseInt(p)).slice(0, -1), nums(parseInt(p)).at(-1) + 'f'] : [p]; // «f» = число с опущенным тоном, в конце фразы
// Свои записи у каждого языка. Нет записей на этом языке = игра молчит
const SETS = { ru: ['voice.json', 'heroes.bin', 'lesson.bin', 'english.bin'], en: ['en.json', 'en-heroes.bin', 'en-lesson.bin'] }; let ready, has = false;
export function voices() {
  const lang = S.lang, [list, ...files] = (SETS[lang] ?? []).map(f => 'voice/' + f); idx = {}; bins = []; cache.clear(); FILES = files; has = lang === 'ru'; pickSys();
  ready = list ? fetch(list).then(r => r.ok ? r.json() : {}).then(j => { if (lang === S.lang) { idx = j; has ||= !!j['#']; } }).catch(() => {}) : Promise.resolve(); if (full) load(); return ready;
}
export const talks = () => S.voice && has, voiced = () => has;
let full = false; const load = () => { const L = FILES; full = true; L.forEach((f, i) => fetch(f).then(r => r.ok ? r.blob() : null).then(b => { if (L === FILES) bins[i] = b; }).catch(() => {})); };
async function piece(k) {
  if (cache.has(k)) return cache.get(k); const [o, n, f = 0] = idx[k]; let b = await bins[f]?.slice(o, o + n).arrayBuffer();
  if (!b) { const r = await fetch(FILES[f], { cache: 'no-store', headers: { Range: `bytes=${o}-${o + n - 1}` } }); if (!r.ok) throw r.status; b = await r.arrayBuffer(); if (r.status !== 206) b = b.slice(o, o + n); }
  const a = await ctx.decodeAudioData(b); cache.set(k, a); if (cache.size > 90) cache.delete(cache.keys().next().value); return a;
}
const pickSys = () => { const v = window.speechSynthesis?.getVoices().filter(x => x.lang.toLowerCase().startsWith(S.lang)) ?? []; sys = v.find(x => x.localService && /premium|enhanced|улучшенн|премиум/i.test(x.name)) || v.find(x => x.localService) || v[0]; }; if (window.speechSynthesis) { pickSys(); speechSynthesis.addEventListener?.('voiceschanged', pickSys); }
voices();
export const nums = n => n <= 100 ? [n] : n === 1000 ? [tr('тысяча')] : [Math.floor(n / 100) * 100, ...(n % 100 ? [n % 100] : [])];
// Ведущий: в каждой игре задания читает свой герой, вне игр у каждой фразы один голос
export const host = game => { who = idx['#']?.[game] ?? ''; };
const own = (p, i, l) => { let k = key(p); // «3 кг»: форма слова по числу перед ним
  if (/^кг/.test(k)) { const n = parseInt(l[i - 1]) % 100, f = n > 10 && n < 15 ? 0 : n % 10 === 1 ? 1 : n % 10 > 1 && n % 10 < 5 ? 2 : 0; if (f && idx[k + '#' + f]) k += '#' + f; }
  const w = who + '|' + k; return idx[w] ? w : k; };
export const hasLine = s => !!idx[key(s)];
export function greet(name) {
  const line = `Привет, ${name}! Башня уже заждалась!`;
  return say(sys || hasLine(tr(line)) ? line : 'Башня уже заждалась!');
}
// Речь на прогулке. Важность: 0 болтовня, 1 имена, места и реплики, 2 подсказки, 3 праздник. say() по нажатию и в заданиях важнее всего.
// Перебивает только подсказка или праздник, и только менее важное. Остальные ждут, пока надпись видна. После реплики пауза, чем болтливее, тем длиннее; одно и то же не повторяем
const recent = new Map(), GAP = [4000, 1200, 400, 0], AGAIN = [120000, 45000, 20000, 0]; let level = 9;
const mute = () => !talks();
export function quiet(text, p = 0) { const now = performance.now(), old = recent.get(text); return mute() || !document.hidden && !(old && now < old + AGAIN[p]) && (speaking ? p > 1 && p > level : now >= nextCall + GAP[p]); }
// Вернёт false, если сейчас занято и можно спросить ещё раз. far() = метры до того, кто говорит
export function announce(text, { voice, priority = 1, far } = {}) {
  const now = performance.now(), old = recent.get(text); if (mute() || old && now < old + AGAIN[priority]) return true;
  if (!quiet(text, priority)) return false;
  for (const [k, t] of recent) if (now > t + AGAIN[0]) recent.delete(k);
  recent.set(text, now);
  const line = tr(text.replace(/^(?:Тролль|Хитрый вопрос|Верно)[:!] /, ''));
  say(hasLine(line) ? line : split(line), { voice, far, level: priority }); return true;
}
function speakingNow(on) {
  speaking = on;
  if (!on) nextCall = performance.now();
  if (mus && S.music) mus.gain.setTargetAtTime(on ? .35 : 1, ctx.currentTime, on ? .08 : .35);
}
// Прерванная речь не обрывается щелчком, а быстро стихает
let out; const fade = (v, s) => out.gain.setTargetAtTime(v, ctx.currentTime, s);
export function hush() { turn++; if (speaking) speakingNow(false); if (srcs.length) fade(0, .04); srcs.forEach(q => { q.onended = null; q.stop(ctx.currentTime + .2); q.done(); }); srcs = []; window.speechSynthesis?.cancel(); }
// Голос персонажа: до 8 м в полную силу, дальше тише, за 26 м замолкает
const loud = m => Math.max(0, Math.min(1, (26 - m) / 18)) ** 1.5;
// parts: строка или список строк и чисел. Возвращает обещание, которое выполняется, когда фраза дослушана.
export async function say(parts, { force = false, gap = .02, voice, far, level: l = 9 } = {}) {
  if (!has && S.lang !== 'ru' && (await ready, !has) || !S.voice && !force) return;
  unlock(); hush(); const me = turn;
  level = l; speakingNow(true); out = ctx.createGain(); out.connect(talk); if (far) out.gain.value = loud(far());
  const step = far && setInterval(() => { if (me !== turn) return; const k = loud(far()); if (k) fade(k, .12); else hush(); }, 120);
  try { await read(parts, me, gap, voice); }
  finally { clearInterval(step); if (me === turn) speakingNow(false); }
}
async function read(parts, me, gap, voice) {
  await ready; if (me !== turn) return;
  // Другой язык: сначала перевод, а фраза с числом, которой нет целиком, делится на части
  if (S.lang !== 'ru') parts = [parts].flat().flatMap(p => { if (typeof p !== 'string' || /^\d+\.$/.test(p)) return [p]; const t = tr(p); return /\d/.test(t) && !hasLine(t) ? split(t) : [t]; });
  const list = [parts].flat().flatMap((p, i, a) => low(typeof p === 'number' && i === a.length - 1 ? p + '.' : p)).filter(p => p !== ''), rate = (S.slow ? .84 : 1);
  const L = list.every((p, i) => idx[own(p, i, list)]) && await Promise.all(list.map((p, i) => piece(own(p, i, list)))).catch(() => null); if (me !== turn) return;
  if (L) { let t = ctx.currentTime + .03; await Promise.all(L.map(b => new Promise(done => { const q = ctx.createBufferSource(); q.buffer = b; q.playbackRate.value = rate; q.connect(out); q.onended = q.done = done; q.start(t, .05); t += (b.duration - .05) / rate + gap; srcs.push(q); }))); if (me === turn) srcs = []; return; }
  if (level < 9 || !window.speechSynthesis || !sys) return; // на прогулке голос телефона не включаем: он режет слух, а надпись видна
  await new Promise(done => { const u = new SpeechSynthesisUtterance(list.join(' ').replace(/(\d)f/g, '$1.')); u.lang = S.lang === 'ru' ? 'ru-RU' : 'en-US'; u.voice = sys; u.rate = (S.slow ? .78 : 1) * (voice?.rate ?? .95); u.pitch = voice?.pitch ?? 1; u.onend = u.onerror = done; speechSynthesis.speak(u); setTimeout(done, 9000); });
}
