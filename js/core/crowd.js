// Толпа: все жители одного вида рисуются одной командой, суставы качает шейдер. Каждый живёт сам: ходит, летает, прыгает, отдыхает и замечает героя.
import { T, V3, rnd, pick, clamp, damp } from './engine.js';
import { dress } from './assets.js';
import { clay, LOW, SHAPE } from './clay.js';
import { FOLK, BEASTS } from '../data/folk.js';
import { near, gap, gapZ, nearZ, lift } from './round.js';

export const solid = dress(new T.MeshLambertMaterial(), { rim: .4, limb: true, grain: .7 });
const ghost = dress(new T.MeshLambertMaterial({ transparent: true, opacity: .4, depthWrite: false, emissive: '#5a86d8', emissiveIntensity: .5 }), { rim: 3.4, limb: true, grain: 0 });
// Модель жителя: восьмое поле детали = сустав [тип, x, y, z, красится ли]
// fine = у босса крупные детали гладкие, мелкие простые
export function creature(parts, fine) {
  if (fine) parts = parts.map(p => typeof p[0] === 'string' && Math.max(...[].concat(p[5] ?? 1)) > .3 ? [SHAPE[p[0]], ...p.slice(1)] : p); const g = clay(parts, LOW), a = new Float32Array(g.attributes.position.count * 4); let o = 0;
  // Высота шеи нужна для кивка. Для поворота головы вокруг вертикали она не влияла на позу.
  let neck = Infinity;
  for (const p of parts) if (p[7]?.[0] === 8) neck = Math.min(neck, p[3] ?? 0);
  for (const p of parts) { const n = (typeof p[0] === 'string' ? LOW[p[0]] : p[0]).attributes.position.count, [k = 0, x = 0, y = 0, z = 0, dye = 0] = p[7] ?? []; for (let i = 0; i < n; i++, o += 4) a.set([x, k === 8 && !y ? neck : y, z, k + dye * .5], o); }
  g.setAttribute('limb', new T.BufferAttribute(a, 4)); return g;
}
// Один житель для игр и представлений: та же модель и суставы. amp = размах шага, f = частота, look = поворот головы, wave = взмах рукой
const MODELS = {};
export class Being {
  constructor(id, tint) { const k = this.k = FOLK.find(q => q.id === id) ?? BEASTS.find(q => q.id === id), m = MODELS[id] ??= creature(k.parts), g = new T.BufferGeometry(), gh = k.mat === 'ghost'; for (const n in m.attributes) g.setAttribute(n, m.attributes[n]); g.setIndex(m.index); g.setAttribute('anim', this.a = new T.InstancedBufferAttribute(new Float32Array(4), 4)); const o = this.o = new T.InstancedMesh(g, gh ? ghost : solid, 1); o.setMatrixAt(0, new T.Matrix4()); if (k.tint) o.setColorAt(0, new T.Color(tint ?? pick(k.tint))); o.castShadow = !gh; o.receiveShadow = !gh; o.frustumCulled = false; if (gh) o.renderOrder = 5; o.scale.setScalar(k.s ?? 1); this.ph = rnd(6); this.amp = k.amp ?? (k.mode === 'fly' ? .7 : 0); this.look = this.wave = 0; this.f = k.f || 10; }
  update(dt) { this.ph += dt * this.f; this.a.setXYZW(0, this.ph, this.amp, this.look, this.wave); this.a.needsUpdate = true; }
  // Ушёл насовсем: общая модель остаётся, освобождается только своё
  free() { const g = this.o.geometry; for (const n in MODELS[this.k.id].attributes) g.deleteAttribute(n); g.setIndex(null); g.dispose(); this.o.dispose(); }
}
const AIR = { fly: 1, run: 1, skate: 1 }, turn = (r, to, k) => { r.a += Math.atan2(Math.sin(to - r.a), Math.cos(to - r.a)) * Math.min(1, k); }, m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), p3 = V3(), s3 = V3(), col = new T.Color();

export class Crowd {
  // free(x, z) = можно ли встать; on(вид, житель) = заметил героя
  constructor(scene, kinds, { free, on, sparks }) {
    Object.assign(this, { free, on, sparks, n: 0 }); this.all = [];
    this.kinds = kinds.map(k => {
      const g = creature(k.parts, k.fine), o = new T.InstancedMesh(g, k.mat === 'ghost' ? ghost : solid, k.n); g.setAttribute('anim', this.anim = new T.InstancedBufferAttribute(new Float32Array(k.n * 4), 4)); o.castShadow = k.mat !== 'ghost' && (k.shade || k.mode !== 'fly'); o.receiveShadow = k.mat !== 'ghost'; o.frustumCulled = false; o.count = 0; o.visible = false; if (k.mat === 'ghost') o.renderOrder = 5; if (k.tint) o.setColorAt(0, col.set('#fff')); scene.add(o);
      const leg = !k.foe && (!k.mode || k.mode === 'march') && k.parts.find(p => p[7]?.[0] === 1)?.[7][2];
      const K = { k, o, a: g.attributes.anim, list: [], leg, arm: k.parts.some(p => p[7]?.[0] === 3), head: k.parts.some(p => p[7]?.[0] === 8) }; for (let i = 0; i < k.n; i++) { const [cx, cz, R] = k.at[i % k.at.length], r = { K, i, cx, cz, R, x: cx, z: cz, y: 0, a: k.face ?? rnd(6.28), v: 0, ph: rnd(9), w: rnd(1, 4), look: 0, wave: 0, up: 0, hot: 0, s: (k.s ?? 1) * (k.mode === 'still' && k.n === 1 ? 1 : rnd(.93, 1.07)), c: new T.Color(k.tint ? k.tint[i % k.tint.length] : '#fff'), p: rnd(6.28), q: rnd(6.28), f: rnd(.8, 1.2) }; this.place(r); K.list.push(r); this.all.push(r); } return K; });
  }
  place(r) { const { k } = r.K; if (k.mode === 'still') { if (r.R) { const a = r.i / k.n * 6.28; r.x = r.cx + Math.sin(a) * r.R * (.5 + r.i % 2 * .4); r.z = r.cz + Math.cos(a) * r.R * (.5 + r.i % 2 * .4); } else if (k.face === undefined) r.a = r.x < r.cx + 1 && r.x < 0 ? Math.PI / 2 : -Math.PI / 2; return; } this.goal(r); r.x = r.tx; r.z = r.tz; this.goal(r); }
  goal(r, x, z) { for (let i = 0; i < 9; i++) { const a = rnd(6.28), d = Math.sqrt(Math.random()) * r.R; r.tx = x ?? r.cx + Math.sin(a) * d; r.tz = z ?? r.cz + Math.cos(a) * d; if (this.free(r.tx, r.tz)) return; x = z = undefined; } }
  // Заклинание на жителе: t секунд каждый кадр работает step(r, dt, k), k идёт от 0 до 1; hold = сам он пока не живёт.
  // step меняет r.dy = подъём, r.k = рост, r.tw = поворот, r.tip = наклон, r.hide = не виден, r.col = цвет
  hex(r, t, step, end, hold) { this.unhex(r); r.hex = { t, T: t, step, hold, end }; }
  unhex(r) { const H = r.hex; if (!H) return; r.hex = null; r.dy = r.tw = r.tip = 0; r.k = 1; r.hide = false; r.col = null; H.end?.(r); }
  // Один шаг жизни. d = расстояние до героя
  live(r, dt, hx, hz, t, flyHero) {
    const { k } = r.K, dx = gap(hx - r.x), dz = gapZ(hz - r.z), d = Math.hypot(dx, dz), see = (k.see ?? 3.2) * Math.max(1, (k.s ?? 1) * .75), mode = k.mode; r.hot -= dt; r.wave = Math.max(0, r.wave - dt); r.up = Math.max(0, r.up - dt * 1.4); if (k.foe) return this.brain?.(r, dt, d, dx, dz, t, flyHero); let amp = k.amp ?? 0, f = k.f ?? 0;
    if (mode === 'fly' || mode === 'skate' || mode === 'run') { // плавные петли вокруг своего места
      r.p += dt * k.v * r.f / r.R * (1 + r.wave * .6); const px = r.x, pz = r.z, n = mode === 'fly'; r.x = r.cx + Math.sin(r.p) * r.R * (.72 + .28 * Math.sin(r.p * .31 + r.q)); r.z = r.cz + Math.cos(r.p * (n ? .83 : 1) + r.q * (n ? 1 : .1)) * r.R * (.72 + .28 * Math.cos(r.p * .23 + r.q)); const vx = r.x - px, vz = r.z - pz; if (Math.abs(vx) + Math.abs(vz) > 1e-5) { const a = Math.atan2(vx, vz), o = r.a; turn(r, a, dt * 7); r.bank = damp(r.bank ?? 0, clamp(Math.atan2(Math.sin(a - o), Math.cos(a - o)) * 6, -.7, .7), 4, dt); }
      r.y = n ? k.h * (1 + .22 * Math.sin(r.p * 1.7 + r.q)) + Math.sin(r.up * 6) * r.up : mode === 'run' ? Math.abs(Math.sin(r.ph)) * .22 : 0; amp = n ? (k.f > 20 ? .6 : .45 + .55 * Math.max(0, Math.sin(t * .7 + r.q))) : mode === 'run' ? 1.1 : .45; f = f || (mode === 'run' ? 9 : 3.4); r.pitch = mode === 'skate' ? .12 : 0; if (d < see * 1.4 && r.hot < 0) { r.hot = 8; r.wave = 1.4; r.up = n ? 1 : 0; this.on(k, r); }
    } else {
      if (d < see && r.hot < 0) { r.hot = rnd(6, 10); this.on(k, r); const D = k.do; if (D === 'flee') { this.goal(r, r.x - dx / (d || 1) * 6, r.z - dz / (d || 1) * 6); r.w = 0; r.run = 2.2; } else if (D === 'hop' || D === 'croak' || D === 'scream') r.up = 1; else { r.wave = D === 'roar' ? 4 : D === 'rage' ? 3 : 1.7; r.w = Math.max(r.w, r.wave); if (D === 'rear') r.up = 1; } }
      const facing = Math.atan2(dx, dz) - r.a;
      const glance = Math.sin(t * .58 * r.f + r.q);
      const to = d < see * 1.7 ? clamp(Math.atan2(Math.sin(facing), Math.cos(facing)), -1.15, 1.15)
        : clamp(glance * 2.3, -1, 1) * (r.w > 0 || mode === 'still' ? .43 : .17);
      r.look = damp(r.look, to, 5, dt); r.run = Math.max(0, (r.run || 0) - dt);
      if (mode !== 'still') {
        if (r.w > 0) { r.w -= dt; r.v = damp(r.v, 0, 7, dt); if (r.wave > 0 && k.do !== 'flee') turn(r, Math.atan2(dx, dz), dt * 5); }
        else { const gx = r.tx - r.x, gz = r.tz - r.z, g = Math.hypot(gx, gz), step = k.v * r.f * (r.run ? 3.2 : 1); if (g < .5) { r.w = k.mode === 'march' ? 0 : rnd(.6, 5); this.goal(r); } else { turn(r, Math.atan2(gx, gz), dt * 4); r.v = damp(r.v, step, 5, dt); const x = r.x + Math.sin(r.a) * r.v * dt, z = r.z + Math.cos(r.a) * r.v * dt; if (mode === 'drift' || this.free(x, z)) { r.x = x; r.z = z; } else { this.goal(r); r.a += dt * 6 * (r.i % 2 ? 1 : -1); r.v *= .5; if ((r.bad = (r.bad || 0) + 1) > 40) { r.bad = 0; this.goal(r); r.x = r.tx; r.z = r.tz; } } } }
        if (d < .85 && mode !== 'drift' && !flyHero) { r.x -= dx / (d || 1) * (.85 - d); r.z -= dz / (d || 1) * (.85 - d); } // уступить дорогу
      }
      if (mode === 'dig') { const under = r.w > 0 ? 0 : 1; r.deep = damp(r.deep ?? 0, under, 6, dt); if (r.v > .3 && Math.random() < dt * 20) this.sparks.add(r.x + rnd(-.4, .4), .15, r.z + rnd(-.4, .4), { color: k.zone ? '#8a7ac0' : '#ffffff', solid: .9, kind: 2, size: .5, life: .6, vy: 1.4, grav: 4 }); }
      const s = r.v / (k.s ?? 1); amp = Math.max(amp, clamp(s / 1.4, 0, 1.1)); f = f || clamp(s * 6, 0, 14); if (mode === 'hop') r.y = Math.abs(Math.sin(r.ph * .5)) * clamp(s / 1.5, 0, 1) * .42; else if (mode === 'dig') r.y = -r.deep * 1.25 * r.s; else if (mode === 'roll') r.y = k.h * r.s; else r.y = mode === 'drift' ? k.h + Math.sin(t * 1.3 + r.q) * .18 : 0; r.y += Math.abs(Math.sin(r.up * 9.4)) * r.up * .55 * (k.do === 'rear' ? .3 : 1); r.pitch = k.do === 'rear' ? -Math.sin(Math.min(1, r.up) * 3.14) * .5 : mode === 'roll' ? (r.turn = (r.turn ?? 0) + r.v * dt / (k.h * r.s)) : 0;
    }
    // Длина шага зависит от роста. Частота не получает повторно разброс скорости r.f.
    if (r.K.leg && !k.f) {
      const reach = Math.max(.18, r.K.leg) * r.s * Math.sin(.75 * Math.max(.35, amp));
      r.ph += dt * clamp(Math.PI * r.v / (2 * reach), 0, 15);
    } else r.ph += dt * f * r.f;
    r.amp = damp(r.amp ?? 0, k.do === 'rage' && r.wave ? 1.6 : k.do === 'roar' && r.wave ? 1 : amp, 8, dt);
  }
  // rect = [x0, z0, x1, z1], что видно; дальние живут реже
  update(dt, t, hx, hz, rect, flyHero) {
    const [x0, z0, x1, z1] = rect, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; this.n++;
    for (const { k, o, a, list } of this.kinds) {
      let n = 0; for (const r of list) {
        const far = Math.abs(gap(r.x - hx)) > 34 || Math.abs(gapZ(r.z - hz)) > 34; if (r.gone > 0) { if ((r.gone -= dt) <= 0) { if (far) this.place(r); else r.gone = 1; } continue; } if (far) { if (r.hex) this.unhex(r); if ((this.n + r.i) % 10) continue; this.live(r, Math.min(.25, dt * 10), hx, hz, t, true); continue; } const H = r.hex; if (H) { H.t -= dt; if (H.t > 0) H.step(r, dt, 1 - H.t / H.T); else this.unhex(r); } if (!r.hex?.hold) this.live(r, dt, hx, hz, t, flyHero); const x = near(r.x, cx), z = nearZ(r.z, cz), Y = r.y + (r.dy ?? 0); r.seen = false; if (r.hide || x < x0 || x > x1 || z < z0 || z > z1 + Y * .95) continue; r.seen = true;
        if (k.spark && Math.random() < dt * 9) this.sparks.add(r.x + rnd(-.3, .3), Y + rnd(.1, .8) * r.s, r.z + rnd(-.3, .3), { color: k.spark === 1 ? '#' + r.c.getHexString() : k.spark, kind: 1, size: .22, life: 1.1, vy: -.2, spin: 3 });
        const u = (r.k ?? 1) * (k.do === 'boo' ? 1 + Math.sin(Math.min(1, r.wave) * 3.14) * .35 : 1);
        const amp = r.amp ?? 0, breath = Math.sin(t * 2.1 * r.f + r.q);
        const weight = r.K.leg && !r.hex ? Math.cos(r.ph) * amp : 0;
        const rest = k.foe || r.hex || AIR[k.mode] ? 0 : 1 - Math.min(1, amp);
        const hello = Math.min(1, r.wave * 3, Math.max(0, (1.7 - r.wave) * 4));
        const nod = k.do === 'nod' || (!r.K.arm && (k.do === 'wave' || k.do === 'cast')) ? hello * (.11 - .11 * Math.cos(r.wave * 8)) : 0;
        // Положительное значение поднимает руку, отрицательное наклоняет голову.
        const gesture = r.K.arm && k.do === 'wave' ? hello * (.84 + .15 * Math.sin(r.wave * 12))
          : r.K.arm && k.do === 'cast' ? hello * .76 : -nod - rest * (.026 + .026 * breath);
        const lean = (r.pitch || 0) + (r.tip || 0) + (r.K.head ? 0 : nod * .6);
        const roll = -(r.bank || 0) + .037 * weight + .016 * rest * Math.sin(t * 1.3 + r.q);
        const height = 1 + breath * .012 + .031 * weight * weight;
        m4.compose(p3.set(x, Y + lift(x, z), z), q4.setFromEuler(e3.set(lean, r.a + (r.tw || 0), roll, 'YXZ')), s3.set(r.s * u, r.s * u * height, r.s * u));
        o.setMatrixAt(n, m4); if (k.tint) o.setColorAt(n, r.col ?? r.c);
        a.setXYZW(n++, r.ph, amp, r.look, gesture);
      }
      o.count = n; o.visible = n > 0; if (n) { o.instanceMatrix.needsUpdate = a.needsUpdate = true; if (k.tint) o.instanceColor.needsUpdate = true; }
    }
  }
}
