// Находки и жители дачи. Поля находок как в treats.js, z = 9: этот мир. Поля жителей как в folk.js, act = приветствие из HOWDY в js/dacha-life.js.
import { V3 } from '../core/engine.js';
import { STAR, HEART, RING, LEAF, GLOW } from '../core/fx.js';
import { sfx } from '../core/sound.js';
const Q = Math.PI / 2, LR = [-1, 1], round = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / n * Math.PI * 2)).flat(), up = (p, c, kind, Y, n = 30) => Y.sparks.burst(V3(p.x, 1.1, p.z), n, { color: c, kind, speed: 4, size: .36, life: 1.4, spin: 4 });
export const GOODIES = {
  d_mal: { z: 9, w: 22, n: 1, c: '#ff5a8a', parts: [...round(7, (i, a) => [['ball', ['#c81a4a', '#ff6a8a'], Math.sin(a) * .1, .02, Math.cos(a) * .1, .09]]), ['ball', ['#c81a4a', '#ff8aa0'], 0, .12, 0, .1], ['ball', ['#c81a4a', '#ff6a8a'], 0, -.1, 0, .12], ['cone', '#5a9a3a', 0, .24, 0, [.14, .08, .14]]], act: (Y, p) => up(p, ['#ff4a7a', '#ffc0d0'], HEART, Y) },
  d_shish: { z: 9, w: 16, n: 1, c: '#c88a4a', parts: [0, 1, 2, 3].map(i => ['cone', ['#6a3a1c', '#c88a4e'], 0, .18 - i * .11, 0, [.1 + i * .045, .16, .1 + i * .045]]), act: (Y, p) => { sfx.tap(); up(p, ['#c88a4a', '#8ac85a'], LEAF, Y); } },
  d_grib: { z: 9, w: 14, n: 1, c: '#d8743a', parts: [['cup', ['#d8c8a8', '#fff8e8'], 0, -.1, 0, [.12, .32, .12]], ['half', ['#8a4420', '#d88a4a'], 0, .04, 0, [.27, .22, .27]]], act: Y => Y.leap(1.8) },
  d_ogur: { z: 9, w: 12, n: 1, c: '#6ac84a', parts: [['pill', ['#2a7a2a', '#8ada5a'], 0, 0, 0, [.2, .3, .2], [0, 0, .8]], ['ball', '#ffe04a', -.22, .22, 0, .06]], act: (Y, p) => { sfx.plop(1); up(p, ['#8ada5a', '#ffffff'], STAR, Y); } },
  d_varen: { z: 9, w: 9, n: 2, c: '#ff3a5a', parts: [['tube', ['#a8142a', '#ff5a5a'], 0, -.04, 0, [.19, .32, .19]], ['disc', ['#e8e8e8', '#ffffff'], 0, .17, 0, [.22, .07, .22]], ['slab', '#fff4d0', 0, -.04, .19, [.2, .16, .02]]], act: (Y, p) => { sfx.chime(3); up(p, ['#ff5a5a', '#ffe0a0'], HEART, Y, 44); } },
  d_mata: { z: 9, w: 10, n: 1, c: '#5ac8ff', parts: [...LR.flatMap(s => [['ball', ['#3a8aff', '#a8e8ff'], s * .16, .08, 0, [.15, .19, .03]], ['ball', ['#ff8a3a', '#ffd04a'], s * .12, -.12, 0, [.1, .12, .03]]]), ['pill', '#2a2030', 0, 0, 0, [.05, .16, .05]]], act: (Y, p) => up(p, ['#5ac8ff', '#ffd04a', '#ff8ac0'], GLOW, Y, 50) },
  d_kart: { z: 9, w: 9, n: 1, c: '#ffb04a', parts: [['ball', ['#8a5a30', '#e0b070'], 0, 0, 0, [.24, .17, .18]], ['ball', '#fff0a8', .1, .07, .1, .08]], act: (Y, p) => up(p, ['#ffb04a', '#ff6a2a'], GLOW, Y) },
  d_ryba: { z: 9, w: 8, n: 2, c: '#8ad0e0', parts: [['ball', ['#5a8a9a', '#d8f4f8'], 0, 0, 0, [.28, .15, .08]], ['pyr', '#ff7a4a', -.32, 0, 0, [.12, .22, .04], [0, 0, -Q]], ['ball', '#1a1420', .18, .04, .07, .03]], act: (Y, p) => { sfx.splash?.(); up(p, ['#8ad0e0', '#ffffff'], RING, Y); } }
};
export const MOTHS = [['pill', '#2a2030', 0, 0, 0, [.035, .16, .035], [Q, 0, 0]], ...LR.flatMap(s => [['ball', ['#d8d8d8', '#ffffff'], s * .16, .03, .05, [.17, .02, .14], [0, s * .3, s * .3]], ['ball', '#ffffff', s * .12, .02, -.11, [.11, .02, .1], [0, 0, s * .3]]])];
