// Какая музыка звучит на прогулке: каждая точка карты принадлежит ближайшему месту из PLACES. Мелодии: js/data/music.js, переход: play в js/core/sound.js.
import { PLACES } from './world.js'; import { dist, wrap, EDGE, FAR } from './core/round.js'; import { landAt } from './far.js'; import { zoneAt, spotOn } from './ring.js'; import { play } from './core/sound.js';
const LAND = PLACES.map(p => landAt(p.at[0], p.at[1])), OLD = PLACES.filter((p, i) => !LAND[i] && !p.id.startsWith('ring'));
export function spotAt(p, was) {
  const land = landAt(p.x, p.z); if (!land && wrap(p.x) > FAR + 6) return was ?? 'yard'; if (!land && p.z < EDGE - 6) return 'ring' + zoneAt(spotOn(p.x, p.z).s);
  let best, min = 1e9; for (const q of land ? PLACES.filter((_, i) => LAND[i] === land) : OLD) { const d = Math.min(dist(q, p) - q.r, dist({ x: q.at[0], z: q.at[1] }, p) - 6) - (q.id === was ? 4 : 0); if (d < min) { min = d; best = q.id; } } return best; // своё место держит на 4 метра дольше: на границе музыка не прыгает
}
// Новое место должно продержаться полторы секунды: пролетая мимо на драконе, музыку не дёргаем. После прыжка по карте меняем сразу
let now, next, held = 0, tick = 0; const last = { x: 0, z: 0 };
export function ambient(Y, dt) {
  if ((tick -= dt) > 0) return; tick = .25; const p = Y.pos, jump = dist(p, last) > 25; last.x = p.x; last.z = p.z;
  const id = spotAt(p, now); if (id !== next) { next = id; held = 0; } else held += .25; if (jump || held >= 1.5) now = id; play(now ??= id);
}
