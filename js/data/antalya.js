// Находки залива (поля как в js/finds.js, z: 8 = Анталия). Жители появятся здесь же.
import { V3, pick } from '../core/engine.js';
import { STAR, HEART, RING, LEAF } from '../core/fx.js';
import { sfx } from '../core/sound.js';
const Q = Math.PI / 2, round = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / n * Math.PI * 2)).flat(), up = (p, c, kind, Y, n = 30) => Y.sparks.burst(V3(p.x, 1.1, p.z), n, { color: c, kind, speed: 4, size: .36, life: 1.4, spin: 4 });
export const SHELLS = {
  a_rak: { z: 8, w: 22, n: 1, c: '#ffc0b0', parts: [...round(5, i => [['ball', i % 2 ? '#ffe8dc' : ['#e88a7a', '#ffd0c0'], (i - 2) * .1, .06 - Math.abs(i - 2) * .05, 0, [.08, .26, .07], [0, 0, (2 - i) * .3]]]), ['ball', '#ffb09a', 0, -.2, 0, [.12, .07, .08]]], act: (Y, p) => { sfx.note(Math.floor(Math.random() * 6)); up(p, ['#ffd8c8', '#ffffff'], RING, Y, 14); } },
  a_zvez: { z: 8, w: 14, n: 1, c: '#ff8a4a', parts: [['star', ['#e8501a', '#ffb06a'], 0, 0, 0, [.38, .38, .8]], ...round(5, (i, a) => [['ball', '#ffe0b0', Math.sin(a) * .15, Math.cos(a) * .15, .08, .035]])], act: (Y, p) => up(p, ['#ff9a5a', '#ffe0a0'], STAR, Y) },
  a_gran: { z: 8, w: 11, n: 2, c: '#ff4a5a', parts: [['ball', ['#a8142a', '#ff6a5a'], 0, 0, 0, .26], ...round(5, (i, a) => [['cone', '#e8603a', Math.sin(a) * .06, .29, Math.cos(a) * .06, [.04, .12, .04], [Math.cos(a) * .4, 0, -Math.sin(a) * .4]]])], act: (Y, p) => up(p, ['#ff2a4a', '#ff8a9a'], HEART, Y) },
  a_apel: { z: 8, w: 13, n: 1, c: '#ffa03a', parts: [['ball', ['#e8701a', '#ffc05a'], 0, 0, 0, .25], ['ball', ['#3a8a3a', '#8ad86a'], .1, .26, 0, [.13, .03, .07], [0, 0, .4]]], act: Y => Y.leap(1.8) },
  a_steklo: { z: 8, w: 12, n: 2, shiny: 1, c: '#7af0d8', parts: [['gem', ['#2ab8a0', '#c8fff0'], 0, 0, 0, [.24, .2, .14], [0, 0, .5]], ['gem', ['#3a8ae0', '#c8e8ff'], .2, -.14, .04, .1]] },
  a_kamen: { z: 8, w: 12, n: 1, c: '#d8d0c0', parts: [['ball', ['#8a8478', '#e8e0d0'], 0, 0, 0, [.28, .14, .22]], ['ring', '#ffffff', 0, 0, 0, [.2, .24, .4], [0, Q, .2]]], act: (Y, p) => { sfx.tap(); Y.leap(1); } },
  a_glaz: { z: 8, w: 8, n: 3, shiny: 1, c: '#3a8aff', parts: [['disc', ['#0a2a9a', '#2a6af0'], 0, 0, 0, [.28, .07, .28], [Q, 0, 0]], ['disc', '#ffffff', 0, 0, .04, [.18, .06, .18], [Q, 0, 0]], ['disc', '#5ac0ff', 0, 0, .07, [.12, .05, .12], [Q, 0, 0]], ['disc', '#0a1230', 0, 0, .1, [.06, .04, .06], [Q, 0, 0]]], act: (Y, p) => up(p, ['#3a8aff', '#ffffff'], STAR, Y, 44) },
  a_cvet: { z: 8, w: 10, n: 1, c: '#ff5ab0', parts: [...round(5, (i, a) => [['ball', ['#e0248a', '#ffa0d8'], Math.sin(a) * .16, Math.cos(a) * .16, 0, [.13, .13, .05]]]), ['ball', '#fff0a0', 0, 0, .05, .07]], act: (Y, p) => up(p, ['#ff5ab0', '#ffb0e0'], LEAF, Y) }
};
// Чайка для стаи
export const GULL = [['ball', '#ffffff', 0, 0, 0, [.12, .11, .3]], ['ball', '#ffffff', 0, .07, .26, .1], ['cone', '#ffb03a', 0, .06, .39, [.035, .12, .035], [Q, 0, 0]], ...[-1, 1].flatMap(s => [['ball', ['#c8d0dc', '#ffffff'], s * .3, .04, 0, [.3, .025, .11], [0, 0, s * .2]], ['ball', '#4a4a58', s * .56, .1, -.03, [.08, .02, .07]]])];
