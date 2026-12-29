// Физика Rapier: неподвижные преграды, предметы, которые можно толкать, и герой.
import RAPIER from '../../lib/rapier.mjs';
import { SX, EDGE, SZ, EZ, wrap, wrapZ } from './round.js';
let ok; export const physics = () => ok ??= RAPIER.init(); export { RAPIER };
const CELL = 5, D = RAPIER.ColliderDesc, key = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
export class Phys {
  // round = мир без края: преграды у края стоят и с другой стороны, а места считаются по кругу
  constructor(g = -20, round = false) { this.round = round; this.w = new RAPIER.World({ x: 0, y: g, z: 0 }); this.dyn = []; this.grid = new Map(); this.w.createCollider(D.cuboid(560, 1, 330).setTranslation(330, -1, -75).setFriction(.8)); }
  twins(x, z, m = 18) { if (!this.round) return [[x, z]]; const f = (v, E, L) => v < E + m ? [v, v + L] : v > E + L - m ? [v, v - L] : [v]; return f(x, EDGE, SX).flatMap(a => f(z, EZ, SZ).map(b => [a, b])); }
  // Преграды разложены по клеткам: в большом мире их сотни, а проверять нужно только соседние
  mark(o, r) { const m = r + 1.6; for (let x = Math.floor((o.x - m) / CELL); x <= (o.x + m) / CELL; x++) for (let z = Math.floor((o.z - m) / CELL); z <= (o.z + m) / CELL; z++) { const k = x * 4096 + z; this.grid.has(k) ? this.grid.get(k).push(o) : this.grid.set(k, [o]); } return o; }
  box(x, z, hx, hz, ry = 0, h = 2, y = h) { const [first] = this.twins(x, z, 18 + Math.max(hx, hz)).map(([a, b]) => this.wall(a, b, hx, hz, ry, h, y)); return first; }
  wall(x, z, hx, hz, ry, h, y) { const k = this.w.createCollider(D.cuboid(hx, h, hz).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) })); return this.mark({ x, z, hx, hz, c: Math.cos(ry), s: Math.sin(ry), k }, Math.hypot(hx, hz)); }
  // Убрать преграду с пути или вернуть её
  open(o, on = true) { o.off = on; o.k.setEnabled(!on); }
  post(x, z, r, h = 2) { for (const [a, b] of this.twins(x, z, 18 + r)) { const k = this.w.createCollider(D.cylinder(h, r).setTranslation(a, h, b)); this.mark({ x: a, z: b, r, k }, r); } }
  // Форма: r = шар, cyl = [высота, радиус], half = брусок. tumble = радиус круглого дна у неваляшки, она всегда встаёт, slip = скользит как лёд
  body(mesh, { r, half, cyl, tumble, slip, d = .35, rest = .35, fric = .7, lin = .3, ang = .6 } = {}) {
    const p = mesh.position, q = mesh.quaternion, b = this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(q).setLinearDamping(lin).setAngularDamping(ang)), set = s => { s.setDensity(d).setRestitution(rest).setFriction(slip ? .02 : fric); if (slip) s.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min); return s; };
    if (tumble) { const y = tumble - cyl[0] / 2; b.setAdditionalMassProperties(1.6 * d * 10 * cyl[1] ** 2 * cyl[0], { x: 0, y: .1 - cyl[0] / 2, z: 0 }, { x: .02, y: .02, z: .02 }, { x: 0, y: 0, z: 0, w: 1 }, true); this.w.createCollider(set(D.ball(tumble).setTranslation(0, y, 0)), b); const q = Math.min(tumble, cyl[1]) * .45, k = (cyl[0] / 2 - q - y) / 2; if (k > .05) this.w.createCollider(set(D.capsule(k, q).setTranslation(0, y + k, 0)), b); }
    else this.w.createCollider(set(r ? D.ball(r) : cyl ? D.roundCylinder(cyl[0] / 2 - .05, cyl[1] - .05, .05) : D.roundCuboid(half[0] - .04, half[1] - .04, half[2] - .04, .04)), b); this.dyn.push({ mesh, b }); return b;
  }
  hero(x, z, r = .42) { const b = this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, 1, z).lockRotations().setLinearDamping(0)); this.w.createCollider(D.capsule(.4, r).setDensity(3).setFriction(0), b); return this.me = b; }
  step(dt) { this.w.timestep = Math.min(.033, Math.max(.004, dt)); this.w.step(); for (const o of this.dyn) { if (o.b.isSleeping()) continue; const p = o.b.translation(), q = o.b.rotation(); o.mesh.position.set(p.x, p.y, p.z); o.mesh.quaternion.set(q.x, q.y, q.z, q.w); } }
  // Занято ли место (для поиска пути)
  busy(x, z, m = .5) { if (this.round) { x = wrap(x); z = wrapZ(z); } return !!this.grid.get(key(x, z))?.some(o => { if (o.off) return false; const dx = x - o.x, dz = z - o.z; if (o.r) return dx * dx + dz * dz < (o.r + m) ** 2; return Math.abs(dx * o.c - dz * o.s) < o.hx + m && Math.abs(dx * o.s + dz * o.c) < o.hz + m; }); }
}
