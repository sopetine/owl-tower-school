// Запрыгивание: герой встаёт на деревья, дома, камни и ограды. Высота вещи берётся из её модели (TOPS), опора героя лежит в PERCH.
import { PERCH, soil, gap, gapZ, wrap, wrapZ } from './core/round.js';
import { TOPS } from './core/assets.js';
import { inside, ledge } from './kubo.js';
const MAX = 15, cells = (Y, x, z) => Y.phys.grid.get(Math.floor(wrap(x) / 5) * 4096 + Math.floor(wrapZ(z) / 5)) ?? [];
const raised = new Set(); let cur = null, aim = null;
// Верх вещи, на которой стоит преграда. 0 = сюда не залезть: край земли, башня, подвижная вещь
export function topOf(Y, o) {
  if (o.top !== undefined) return o.top; o.top = 0; if (!o.r && Math.max(o.hx, o.hz) > 6) return 0;
  const x = wrap(o.x), z = wrapZ(o.z), r = Math.max(.8, o.r ? o.r * .6 : Math.min(o.hx, o.hz)), i = Math.floor(x / 6), j = Math.floor(z / 6); let y = -99, big = null; // big = вещь пошире, внутри которой стоит эта преграда
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of TOPS.get((i + a) * 4096 + j + b) ?? []) { const d = Math.hypot(t[0] - x, t[1] - z); if (d < r) y = Math.max(y, t[2]); else if (d < t[3] && !(big?.[3] < t[3])) big = t; }
  if (y < -90 && big) y = big[2]; const h = y - soil(x, z); if (h < .35 || h > MAX || Y.scene.children.some(m => m.isMesh && m.matrixAutoUpdate && !m.isInstancedMesh && m !== Y.land.mesh && Math.hypot(gap(m.position.x - x), gapZ(m.position.z - z)) < .8 && m.geometry?.attributes.tint)) return 0;
  return o.top = y;
}
const local = (o, x, z) => { const dx = gap(x - o.x), dz = gapZ(z - o.z); return o.r ? [dx, dz] : [dx * o.c - dz * o.s, dx * o.s + dz * o.c]; };
// Насколько точка снаружи преграды: меньше нуля = над ней
const out = (o, x, z) => { const [a, b] = local(o, x, z); return o.r ? Math.hypot(a, b) - Math.max(o.r, .5) : Math.max(Math.abs(a) - o.hx, Math.abs(b) - o.hz); };
// Крыши и валуны покатые: дальше от середины ниже
const roof = (o, x, z) => o.top - (o.r > 1.2 ? .6 * Math.max(0, Math.hypot(...local(o, x, z)) - .8) : 0);
export function unperch(Y) { for (const o of raised) o.k.setEnabled(!o.off); raised.clear(); cur = aim = null; PERCH.on = 0; }
export const ground = Y => PERCH.on ? PERCH.y : soil(Y.pos.x, Y.pos.z);
export const perched = Y => PERCH.on && PERCH.y - soil(Y.pos.x, Y.pos.z) > 1.5; // на дереве или крыше: злюки с земли не достают
export const aiming = () => !!aim; // прыгает к верху дерева: общий потолок в 9 метров не мешает
// Прыжок рядом с деревом или стеной сразу такой, чтобы хватило до верха
export function reachUp(Y) {
  aim = null; if (Y.race || Y.search) return 0; const { x, z } = Y.pos, a = Y.hero.root.rotation.y, sn = Math.sin(a), cs = Math.cos(a), g = ground(Y);
  if (inside(x)) { for (let d = .6; d < 2.3; d += .3) { const X = x + sn * d, Z = z + cs * d, y = inside(X) ? ledge(X, Z, g, 10) : 0; if (y) { aim = { x: Math.floor(X) + .5, z: Math.floor(Z) + .5, y }; return y - g; } } return 0; }
  let best = 1.8; for (const o of new Set([...cells(Y, x, z), ...cells(Y, x + sn * 1.6, z + cs * 1.6)])) {
    if (o.off || o === cur || !topOf(Y, o)) continue; const d = out(o, x, z), [u, v] = local(o, x + sn * 1.2, z + cs * 1.2), [u0, v0] = local(o, x, z), closer = o.r ? Math.hypot(u, v) < Math.hypot(u0, v0) - .5 : out(o, x + sn * .8, z + cs * .8) < d - .3; if (d > best || !closer || o.top - g < .3 || o.top - g > MAX) continue;
    let X = o.x, Z = o.z; if (!o.r) { const c = (q, h) => Math.max(-h + Math.min(h, .3), Math.min(h - Math.min(h, .3), q)), p = c(u0, o.hx), q = c(v0, o.hz); X = o.x + p * o.c + q * o.s; Z = o.z - p * o.s + q * o.c; }
    best = d; aim = { x: X, z: Z, y: o.top };
  }
  return aim ? aim.y - g : 0;
}
// Дотянуть героя до середины верха, когда он уже выше края
function glide(Y, p, dt) { if (!aim) return false; if (!Y.air && Y.vy <= 0) { aim = null; return false; } const dx = gap(aim.x - p.x), dz = gapZ(aim.z - p.z), d = Math.hypot(dx, dz); if (d > 5) { aim = null; return false; } if (d < .12 || ground(Y) + Y.air < aim.y) return false; const k = Math.min(1, 6 * dt / d); p.x += dx * k; p.z += dz * k; return true; }
export function perchWalk(Y, p, dt) {
  if (Y.title || Y.ride || Y.race || Y.search || Y.care || Y.wonders.trip) { if (PERCH.on || raised.size || aim) unperch(Y); return false; }
  const cube = inside(Y.pos.x); if (cube) { if (raised.size || cur) { const on = PERCH.on; unperch(Y); PERCH.on = on; } return glide(Y, p, dt); }
  if (PERCH.on && (!cur || Math.hypot(gap(PERCH.x - p.x), gapZ(PERCH.z - p.z)) > 3)) unperch(Y); if (!cur && Y.air < .2 && !raised.size) return false;
  const moved = glide(Y, p, dt), feet = ground(Y) + Y.air, L = cells(Y, p.x, p.z); let best = null, y = -99;
  for (const o of L) { if (o.off || !o.k || !topOf(Y, o)) continue; const h = roof(o, p.x, p.z); if (feet + .2 < h) { if (raised.delete(o)) o.k.setEnabled(true); continue; } if (!raised.has(o)) { raised.add(o); o.k.setEnabled(false); } if (out(o, p.x, p.z) < .3 && h > y) { best = o; y = h; } }
  for (const o of raised) if (!L.includes(o)) { o.k.setEnabled(!o.off); raised.delete(o); }
  if (best) { if (best !== cur || Y.air) Y.air = Math.max(Y.air ? .001 : 0, feet - y); cur = best; Object.assign(PERCH, { on: 1, x: p.x, z: p.z, y }); }
  else if (cur) { cur = null; PERCH.on = 0; Y.air = Math.max(.001, feet - soil(p.x, p.z)); if (!Y.vy) Y.vy = -.01; }
  return moved;
}
