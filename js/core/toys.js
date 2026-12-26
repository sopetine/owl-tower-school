// Вещи, которые можно катать, ронять и поднимать заклинанием. Один вид = одна команда рисования.
import { T, V3, rnd, clamp, damp } from './engine.js';
import { clayMat } from './assets.js';
import { near, gap, gapZ, nearZ, lift, EDGE, FAR } from './round.js';
const m4 = new T.Matrix4(), s3 = V3(), p3 = V3(), col = new T.Color();
export class Toys {
  // kinds: имя → { geo, size (размеры модели), body (форма для phys), mat, tint, snd, dust }. Начало координат модели = её середина
  constructor(scene, phys, kinds) { Object.assign(this, { phys, all: [], kinds: {} }); for (const [k, v] of Object.entries(kinds)) this.kinds[k] = { ...v, id: k, list: [], scene }; }
  add(kind, x, z, s = 1, { y, ry = rnd(6), tint } = {}) {
    const k = this.kinds[kind], o = new T.Object3D(), b = k.body, h = b.r ?? (b.cyl ? b.cyl[0] / 2 : b.half[1]); o.position.set(x, y ?? h * s + .02, z); o.rotation.y = ry;
    const B = this.phys.body(o, { ...b, r: b.r && b.r * s, cyl: b.cyl?.map(q => q * s), half: b.half?.map(q => q * s), tumble: b.tumble && b.tumble * s }); if (k.grav !== undefined) B.setGravityScale(k.grav, true); const q = { k, o, b: B, s, home: [x, z], v: V3(), c: new T.Color(tint ?? k.tint?.[k.list.length % k.tint.length] ?? '#fff'), up: 0, old: V3().copy(o.position) }; k.list.push(q); this.all.push(q); return q;
  }
  // Заклинание подъёма: вещь всплывает, висит и летит от героя
  lift(q, from) { q.up = 1.5; q.from = from; q.b.wakeUp(); }
  // Вещь под точкой касания
  at(x, z, r = 1.1) { let best, bd = 1e9; for (const q of this.all) { if (q.fixed) continue; const d = Math.hypot(gap(q.o.position.x - x), gapZ(q.o.position.z - z)); if (d < r + q.s * .4 && d < bd) { bd = d; best = q; } } return best; }
  // Перенести вещи в ближайшую к герою копию мира, чтобы их можно было толкать и через край
  fold(x, z) { for (const q of this.all) { const p = q.o.position, a = near(p.x, x), b = nearZ(p.z, z); if (a !== p.x || b !== p.z) { q.b.setTranslation({ x: a, y: p.y, z: b }, false); p.x = a; p.z = b; } } }
  // rect = видимая часть мира; on(вещь, 'hit' | 'lift' | 'throw', сила)
  update(dt, [x0, z0, x1, z1], on) {
    for (const k of Object.values(this.kinds)) {
      if (!k.mesh) { if (!k.list.length) continue; const m = k.mesh = new T.InstancedMesh(k.geo, k.mat ?? clayMat, k.list.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.setColorAt(0, col.set('#fff')); k.scene.add(m); }
      let n = 0; for (const q of k.list) {
        const p = q.o.position, awake = !q.b.isSleeping();
        if (awake) {
          const v = q.b.linvel(), a = q.b.angvel(), jolt = Math.hypot(v.x - q.v.x, v.y - q.v.y, v.z - q.v.z); q.v.set(v.x, v.y, v.z); if (q.up > 0) { q.up -= dt; const f = q.up > .35; q.b.setLinvel({ x: f ? damp(v.x, 0, 6, dt) : v.x, y: f ? clamp((2.3 - p.y) * 5, -4, 6) : v.y, z: f ? damp(v.z, 0, 6, dt) : v.z }, true); if (f) q.b.setAngvel({ x: a.x, y: 5, z: a.z }, true); if (Math.random() < dt * 40) on(q, 'lift', 0); if (!f && !q.thrown) { q.thrown = true; const dx = p.x - q.from.x, dz = p.z - q.from.z, L = Math.hypot(dx, dz) || 1; q.b.setLinvel({ x: dx / L * 7.5, y: 4.5, z: dz / L * 7.5 }, true); on(q, 'throw', 1); } } else { q.thrown = false; if (jolt > 1.7) on(q, 'hit', Math.min(1, jolt / 6)); }
          if (p.y < -2) { q.b.setTranslation({ x: q.home[0], y: 3, z: q.home[1] }, true); q.b.setLinvel({ x: 0, y: 0, z: 0 }, true); }
          if (k.roll && (p.z < EDGE || p.x > FAR) && p.y < (k.body.r ?? k.body.cyl?.[1] ?? 1) * q.s + .25) { const g = 9 * k.roll * dt, w = q.b.linvel(), x = lift(p.x + .7, p.z) - lift(p.x - .7, p.z), z = lift(p.x, p.z + .7) - lift(p.x, p.z - .7); if (Math.abs(x) + Math.abs(z) > .12) q.b.setLinvel({ x: clamp(w.x - x * g, -11, 11), y: w.y, z: clamp(w.z - z * g, -11, 11) }, true); } k.live?.(q, dt, on, this);
        }
        if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) continue; const u = q.sq ?? 1; k.mesh.setMatrixAt(n, m4.compose(p3.set(p.x, p.y + lift(p.x, p.z), p.z), q.o.quaternion, s3.set(q.s * (2 - u), q.s * u, q.s * (2 - u)))); k.mesh.setColorAt(n++, q.c);
      }
      k.mesh.count = n; k.mesh.visible = n > 0; if (n) { k.mesh.instanceMatrix.needsUpdate = k.mesh.instanceColor.needsUpdate = true; }
    }
  }
}
