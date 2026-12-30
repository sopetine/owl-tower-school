// Последнее место ребёнка на карте: P.at = [x, z]. Пишем только твёрдую свободную землю, не полёт, не море и не пропасть.
// После обновления карта могла измениться, поэтому старому месту не верим на слово: занято или сломано, значит ищем рядом, потом ближайшее место из PLACES.
import { P, save } from './core/save.js'; import { PLACES } from './world.js'; import { dist, wrap, wrapZ, deck, deep, CUBE } from './core/round.js';
const firm = (Y, x, z) => !Y.phys.busy(x, z, .5) && (wrap(x) >= CUBE.a && wrap(x) < CUBE.b || deck(wrap(x), wrapZ(z)) !== null || deep(x, z) > -1);
let wait = 0, saved = ''; const keep = () => { const s = String(P.at); if (P.at && s !== saved) { saved = s; save(); } };
export function stay(Y, dt) {
  if ((wait -= dt) > 0) return; wait = 1; const p = Y.pos; if (Y.ride || Y.air > .3 || Y.wonders.trip || Y.search || !firm(Y, p.x, p.z)) return;
  if (!P.at || dist({ x: P.at[0], z: P.at[1] }, p) > 1) P.at = [+p.x.toFixed(1), +p.z.toFixed(1)]; if ((Y.kept = (Y.kept ?? 0) + 1) % 5 === 0) keep();
}
addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
export function lastPlace(Y) {
  const at = P.at; if (!Array.isArray(at) || !at.slice(0, 2).every(Number.isFinite) || at.length < 2) return [0, 10]; const x = wrap(at[0]), z = wrapZ(at[1]);
  for (let r = 0; r <= 8; r++) for (let i = 0; i < (r ? 12 : 1); i++) { const a = i / 12 * Math.PI * 2, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (firm(Y, X, Z)) return [X, Z]; }
  return PLACES.reduce((a, b) => dist(b, { x, z }) < dist(a, { x, z }) ? b : a).at;
}
