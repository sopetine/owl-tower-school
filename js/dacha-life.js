// Жизнь дачи: приключения FUN, поездки, приветствия HOWDY, силы WOOD_AURA. Правила и помощники те же, что у Анталии (js/antalya-life.js).
import { V3, rnd, pick, clamp, smooth } from './core/engine.js';
import { STAR, SMOKE, GLOW } from './core/fx.js';
import { gap, gapZ, lift } from './core/round.js';
import { play, sfx } from './core/sound.js';
import { P, save } from './core/save.js';
import { DACHA, STRIP, snowy } from './dacha.js';
import { GEAR, trip, tread, win, track, pad } from './antalya-life.js';
const Q = Math.PI / 2, PI = Math.PI, LR = [-1, 1], WHITE = ['#c8ccd0', '#ffffff'], IRON = ['#2a3038', '#6a7480'], WOOD = ['#8a5a34', '#d8a870'], RED = ['#c83a3a', '#ff8a6a'], RAIN = ['#ff5a6a', '#ffa03a', '#ffe04a', '#4ad08a', '#3ab0ff', '#8a7aff', '#ff7ad0'];
const D2 = (a, b) => Math.hypot(gap(a.x - b.x), gapZ(a.z - b.z)), up = (L, y, z = 0) => L.map(p => [p[0], p[1], p[2], p[3] + y, p[4] + z, p[5], p[6]]);
Object.assign(GEAR, {
  // Биплан: два крыла, красный нос, полоски на хвосте
  plane: [['pill', ['#e0a020', '#ffe88a'], 0, .5, -.3, [1, 3.4, 1], [Q, 0, 0]], ['ball', RED, 0, .5, 1.5, [.52, .52, .4]], ['cone', WHITE, 0, .5, 2, [.14, .34, .14], [Q, 0, 0]], ['slab', IRON, 0, .5, 2.05, [1.9, .16, .06]], ['slab', RED, 0, .25, .5, [6.4, .12, 1.1]], ['slab', RED, 0, 2.4, .6, [6.8, .12, 1.1]], ...LR.flatMap(s => [1.1, 2.6].map(x => ['tube', WOOD, s * x, 1.3, .55, [.05, 2.1, .05]])), ['slab', RED, 0, .8, -2.2, [2.2, .08, .7]], ['slab', ['#c83a3a', '#ffffff'], 0, 1.2, -2.3, [.08, 1, .7]], ...LR.map(s => ['tube', IRON, s * .6, -.35, .7, [.28, .16, .28], [0, 0, Q]])]
});
// ——— Аэродромы: единственная дорога на дачу и обратно
export const OLD_AIR = [78, 118];
const FIELD = [[66, 118, Q], [392, STRIP[2], -Q]];
const flight = (q, W, Y) => {
  const out = q.x < 200, A = out ? [q.x, q.z] : [q.x, q.z], B = out ? [396, STRIP[2] - 3.4] : [72, 114], ya = lift(...A) + .4, yb = lift(...B) + .05, dir = out ? 1 : -1;
  const C = track([[A[0], A[1], ya], [A[0] + dir * 16, A[1], ya + .6], [A[0] + dir * 46, A[1], 24], [A[0] + dir * 110, A[1] - 6, 34], [B[0] - dir * 110, B[1] + 5, 36], [B[0] - dir * 46, B[1], 22], [B[0] - dir * 14, B[1], yb + .8], [B[0], B[1], yb]]); let told = 0;
  if (!trip(W, 'plane', 19, k => C(smooth(k) * .55 + k * .45), { fx: k => { const r = Y.hero.root; r.rotation.z = Math.sin(k * 9) * .12; r.rotation.x = k > .46 && k < .6 ? -smooth((k - .46) / .14) * PI * 2 : 0; W.trail(['#ffffff', '#e8f0ff'], SMOKE, .8, 1); if (!told && k > .16) { told = 1; Y.onJoy?.(out ? 'Под нами пропасть, море и облака!' : 'До свидания, дача! Летим домой!'); } if (told === 1 && k > .46) { told = 2; sfx.whoosh(); Y.onJoy?.('Мёртвая петля! У-у-ух!'); } if (told === 2 && k > .8) { told = 3; Y.onJoy?.(out ? 'Вижу сосны и озеро! Садимся!' : 'Вижу нашу поляну! Садимся!'); } }, end: () => { if (out && !P.dacha) { P.dacha = 1; save(); } win(Y.pos, W, out ? 'Добро пожаловать на дачу! Пахнет соснами!' : 'Приземлились! Самолёт ждёт тебя снова'); } })) return;
  sfx.horn(); Y.onJoy?.('От винта! Держись крепче!');
};
export const FUN = [
  { id: 'd_polet', name: 'Самолёт', tip: 'Садись! Самолёт знает секретное место', at: FIELD, r: 1.6, cool: 6, far: 60, p: [...pad(1.7, ['#e0a020', '#fff0a0']), ...up(GEAR.plane, .75, -2.6)], sub: [[[['slab', ['#c8a070', '#f0d8a8'], 0, .02, 0, [.4, .04, 1.2]]], [0, 0, 6]]], live(q, W, dt, t, d) { if (d < 26 && Math.random() < dt * 6) W.Y.sparks.add(q.x + rnd(-2, 2), rnd(.4, 2), q.z + rnd(-2, 2), { color: '#fff0a0', kind: GLOW, size: .3, life: 1 }); }, go: flight },
  { id: 'd_konus', name: 'Полосатый конус', tip: 'Подпрыгни рядом: конус покажет ветер!', at: [[84, 114.6, 0], [414, 95, 0]], p: [['tube', WHITE, 0, 2.2, 0, [.07, 4.4, .07]], ['disc', IRON, 0, .1, 0, [.4, .2, .4]]], sub: [[[0, 1, 2, 3].map(i => ['cup', i % 2 ? '#ffffff' : '#ff6a3a', .4 + i * .62, 0, 0, [.42 - i * .07, .64, .42 - i * .07], [0, 0, Q]]), [0, 4.2, 0]]], live(q, W, dt, t, d) { const o = q.s[0], Y = W.Y; q.w = (q.w ?? 0) + (((q.to ?? 0) - (q.w ?? 0)) * Math.min(1, dt * 3)); o.position.y = 4.2; o.rotation.set(0, q.w + Math.sin(t * 2) * .2, Math.sin(t * 5) * .1 - .1); if (d < 3 && Y.air > .5 && !(q.cool > 0)) { q.cool = 1.2; q.to = (q.to ?? 0) + rnd(1, 2.4); q.n = (q.n ?? 0) + 1; W.met(q.K); sfx.whoosh(); for (let i = 0; i < 20; i++) Y.sparks.add(q.x + rnd(-1, 1), rnd(3, 5), q.z + rnd(-1, 1), { color: '#ffffff', kind: SMOKE, solid: .5, size: .4, life: 1.2, vx: Math.cos(q.to) * 5, vz: -Math.sin(q.to) * 5 }); if (q.n >= 4) { q.n = 0; win(q, W, 'Ветер тебя слушается! Можно взлетать!'); } } if (d > 9) q.n = 0; } }
];
export const WOOD_BITS = [], WOOD_AURA = {}, HOWDY = {};
export function dachaMake(W) { W.woods = { here: false }; }
export function dachaStep(W, dt, t, here) {
  const D = W.woods, Y = W.Y; if (here !== D.here) { if (here) play('woods'); else if (D.here && !Y.title) play('yard'); D.here = here; } DACHA.now = here && snowy(Y.pos.z) > .5 ? DACHA.frost : null;
}
void V3; void pick; void clamp; void tread; void D2; void STAR; void RAIN;
