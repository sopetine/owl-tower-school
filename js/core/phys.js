// Физика Rapier: неподвижные преграды, предметы, которые можно толкать, и герой.
import RAPIER from '../../lib/rapier.mjs';
let ok; export const physics = () => ok ??= RAPIER.init(); export { RAPIER };
export class Phys {
  constructor(g = -20) { this.w = new RAPIER.World({ x: 0, y: g, z: 0 }); this.dyn = []; this.solid = []; this.w.createCollider(RAPIER.ColliderDesc.cuboid(200, 1, 200).setTranslation(0, -1, 0).setFriction(.8)); }
  box(x, z, hx, hz, ry = 0, h = 2, y = h) { this.w.createCollider(RAPIER.ColliderDesc.cuboid(hx, h, hz).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) })); this.solid.push({ x, z, hx, hz, c: Math.cos(ry), s: Math.sin(ry) }); }
  post(x, z, r, h = 2) { this.w.createCollider(RAPIER.ColliderDesc.cylinder(h, r).setTranslation(x, h, z)); this.solid.push({ x, z, r }); }
  body(mesh, { r, half, d = .35, rest = .35, fric = .7, lin = .3, ang = .6 } = {}) { const p = mesh.position, q = mesh.quaternion, b = this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(q).setLinearDamping(lin).setAngularDamping(ang)); this.w.createCollider((r ? RAPIER.ColliderDesc.ball(r) : RAPIER.ColliderDesc.roundCuboid(half[0] - .04, half[1] - .04, half[2] - .04, .04)).setDensity(d).setRestitution(rest).setFriction(fric), b); this.dyn.push({ mesh, b }); return b; }
  hero(x, z, r = .42) { const b = this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, 1, z).lockRotations().setLinearDamping(0)); this.w.createCollider(RAPIER.ColliderDesc.capsule(.4, r).setDensity(3).setFriction(0), b); return this.me = b; }
  step(dt) { this.w.timestep = Math.min(.033, Math.max(.004, dt)); this.w.step(); for (const o of this.dyn) { if (o.b.isSleeping()) continue; const p = o.b.translation(), q = o.b.rotation(); o.mesh.position.set(p.x, p.y, p.z); o.mesh.quaternion.set(q.x, q.y, q.z, q.w); } }
  // Занято ли место (для поиска пути)
  busy(x, z, m = .5) { return this.solid.some(o => { const dx = x - o.x, dz = z - o.z; if (o.r) return dx * dx + dz * dz < (o.r + m) ** 2; return Math.abs(dx * o.c - dz * o.s) < o.hx + m && Math.abs(dx * o.s + dz * o.c) < o.hz + m; }); }
}
