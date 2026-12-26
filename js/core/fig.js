// Фигурка из data/figs.js: одна модель ростом в единицу и моргающее личико. col = цвет для деталей с пометкой 'A'
import { T } from './engine.js';
import { clay, LOW } from './clay.js';
import { clayMat } from './assets.js';
import { face } from './face.js';
import { FIGS } from '../data/figs.js';
export const PAL = { red: ['#a8101a', '#ff5a4a'], blue: ['#1a4ab8', '#6ab4ff'], green: ['#1a7a34', '#7ae06a'], yellow: ['#d89a0a', '#ffec6a'], orange: ['#c8560a', '#ffa83a'], pink: ['#c83a7a', '#ffa0cc'], purple: ['#5a2ab0', '#b88aff'], black: ['#14141e', '#4a4a5e'], white: ['#c8ccd8', '#ffffff'], brown: ['#5a3418', '#b87a44'] };
const GEO = {};
export function geo(id, col = FIGS[id].c) {
  const key = id + (col ?? ''); if (GEO[key]) return GEO[key]; const g = GEO[key] = clay(FIGS[id].m.map(p => p[1] === 'A' ? [p[0], PAL[col], ...p.slice(2)] : p), LOW); g.computeBoundingBox();
  const b = g.boundingBox, k = g.userData.k = 1 / Math.max(b.max.y, (b.max.x - b.min.x) * .8), p = g.attributes.position; let top = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < .13 && p.getZ(i) < .02 && p.getZ(i) > -.26) top = Math.max(top, p.getY(i)); g.userData.seat = top * k; return g;
}
export function fig(id, col) { const o = new T.Group(), g = geo(id, col), m = new T.Mesh(g, clayMat), f = FIGS[id].f; m.castShadow = true; m.scale.setScalar(g.userData.k); o.add(m); if (f) { const q = o.f = face(f[2], !f[3]); q.position.set(0, f[0], f[1]); q.scale.setScalar(f[2]); m.add(q); } o.seat = g.userData.seat; o.m = m; o.id2 = id; return o; }
