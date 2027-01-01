// Эффекты: частицы, снег, следы, рунные круги, надписи.
import { sign } from './lang.js';
import { T, MAX_ANISOTROPY, rnd, pick } from './engine.js';
import { env } from './assets.js';
import { near, nearZ } from './round.js';
export function paint(w, h, f, repeat) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = MAX_ANISOTROPY; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
const radial = (g, x, y, r, stops) => { const a = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([k, c]) => a.addColorStop(k, c)); g.fillStyle = a; g.fillRect(x - r, y - r, r * 2, r * 2); };
export const GLOW = 0, STAR = 1, SMOKE = 2, FLAKE = 3, HEART = 4, NOTE = 5, LEAF = 6, RING = 7;
const atlas = paint(1024, 128, g => {
  radial(g, 64, 64, 62, [[0, '#fff'], [.18, 'rgba(255,255,255,.75)'], [.45, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']]);
  g.save(); g.translate(192, 64); radial(g, 0, 0, 40, [[0, '#fff'], [.3, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 8 : 60; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore();
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 24 : 0; radial(g, 320 + Math.cos(a) * r, 64 + Math.sin(a) * r, 36, [[0, 'rgba(255,255,255,.34)'], [.6, 'rgba(255,255,255,.14)'], [1, 'rgba(255,255,255,0)']]); }
  g.translate(448, 64); g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 52); g.stroke(); g.lineWidth = 5; for (const y of [22, 36]) { g.beginPath(); g.moveTo(-13, y + 12); g.lineTo(0, y); g.lineTo(13, y + 12); g.stroke(); } }
  g.resetTransform(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(576, 114); g.bezierCurveTo(486, 58, 534, 4, 576, 42); g.bezierCurveTo(618, 4, 666, 58, 576, 114); g.fill(); // сердечко
  g.lineWidth = 9; for (const [x, y] of [[684, 96], [734, 86]]) { g.beginPath(); g.ellipse(x, y, 17, 13, -.4, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 13, y - 4); g.lineTo(x + 13, y - 66); g.stroke(); } g.lineWidth = 15; g.beginPath(); g.moveTo(694, 32); g.lineTo(750, 21); g.stroke(); // нота
  g.save(); g.translate(832, 64); g.rotate(.7); g.beginPath(); g.moveTo(0, -56); g.bezierCurveTo(44, -26, 34, 34, 0, 56); g.bezierCurveTo(-34, 34, -44, -26, 0, -56); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -44); g.lineTo(0, 50); g.stroke(); g.restore(); // лепесток
  g.lineWidth = 7; g.beginPath(); g.arc(960, 64, 50, 0, 7); g.stroke(); g.beginPath(); g.ellipse(941, 44, 13, 7, -.8, 0, 7); g.fill(); // пузырёк
});
const glowMap = paint(128, 128, g => radial(g, 64, 64, 64, [[0, '#fff'], [.12, 'rgba(255,255,255,.72)'], [.4, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,0)']]));
export function glow(color, size = 1, k = 1) { const s = new T.Sprite(new T.SpriteMaterial({ map: glowMap, color: new T.Color(color).multiplyScalar(k), blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(size); return s; }

export class Sparks {
  constructor(scene, n = 640) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ life: 0, c: new T.Color() })); const g = this.g = new T.BufferGeometry();
    this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.q = new Float32Array(n * 4); g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('col', new T.BufferAttribute(this.c, 4)); g.setAttribute('q', new T.BufferAttribute(this.q, 4));
    this.m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { map: { value: atlas }, h: { value: 1 }, uBend: env.bend, tH: env.hill, uH: env.hs },
      vertexShader: 'attribute vec4 col, q; varying vec4 c, d; uniform float h, uH; uniform sampler2D tH; uniform vec2 uBend; void main(){ c = col; d = q; vec3 P = position; if (uH > 0.) P.y += textureLod(tH, (P.xz - vec2(-75., -275.) + .5) / vec2(810., 400.), 0.).a; vec4 m = modelViewMatrix * vec4(P, 1.); float bz = max(0., -m.z - 9.); m.xy += uBend * bz * bz; gl_PointSize = min(q.x * h * projectionMatrix[1][1] / -m.z, 500.); gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform sampler2D map; varying vec4 c, d; void main(){ vec2 p = gl_PointCoord - .5; float s = sin(d.w), o = cos(d.w); p = mat2(o, -s, s, o) * p + .5; if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) discard; float a = texture2D(map, vec2((p.x + d.y) / 8., 1. - p.y)).a * c.a; gl_FragColor = vec4(c.rgb * a, a * d.z); }' });
    const o = new T.Points(g, this.m); o.frustumCulled = false; o.renderOrder = 8; scene.add(o);
  }
  // solid 0 = светится, 1 = плотная (дым, снег). eye = герой в мире без края: искра рождается в ближайшей к нему копии места
  add(x, y, z, { vx = 0, vy = 0, vz = 0, color = '#fff', k = 1.6, size = .3, life = 1, grav = 0, kind = GLOW, solid = 0, drag = 0, grow = 0, spin = 0, a = 1 } = {}) { this.i = (this.i + 1) % this.n; const d = this.d[this.i]; if (this.eye) { x = near(x, this.eye.x); z = nearZ(z, this.eye.z); } Object.assign(d, { vx, vy, vz, size, life, max: life, grav, kind, solid, drag, grow, spin, a, r: spin ? rnd(6.28) : 0 }); d.c.set(color).multiplyScalar(solid ? 1 : k); this.p.set([x, y, z], this.i * 3); }
  burst(p, n, o = {}) { const { speed = 3, up = .6, color = '#ffd98a', spread = .1, size = .3, life = .9, grav = 4 } = o; for (let i = 0; i < n; i++) { const a = rnd(6.2832), v = speed * rnd(.35, 1), u = rnd(-.25, 1); this.add(p.x + rnd(-spread, spread), p.y + rnd(-spread, spread), p.z + rnd(-spread, spread), { drag: 1.2, ...o, color: Array.isArray(color) ? pick(color) : color, vx: Math.cos(a) * v * (1 - Math.abs(u) * .5), vz: Math.sin(a) * v * (1 - Math.abs(u) * .5), vy: v * (u * (1 - up) + up), size: size * rnd(.5, 1.3), life: life * rnd(.6, 1.2), grav }); } }
  ring(p, n, o = {}) { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, v = o.speed ?? 4; this.add(p.x, p.y, p.z, { drag: 2, life: .7, ...o, ...(Array.isArray(o.color) ? { color: pick(o.color) } : {}), vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: o.vy ?? .2 }); } }
  fireworks(at, n = 5, wait = .24, mode) { const C = [['#ffd24a', '#fff2b8'], ['#ff6bd0', '#ffc1ec'], ['#5ae0ff', '#d6f7ff'], ['#8dff6a', '#e6ffd6'], ['#b48bff', '#e9dcff']]; for (let i = 0; i < n; i++) mode.after(i * wait, () => { const p = { x: at.x + rnd(-2.6, 2.6), y: at.y + rnd(-.6, 1.6), z: at.z + rnd(-1, 1) }; this.burst(p, 40, { color: C[i % 5], speed: 5, up: .12, size: .34, life: 1.2, grav: 2.2, drag: 2, kind: i % 2 ? STAR : GLOW, spin: 3 }); }); }
  shift(x, z) { for (let i = 0; i < this.n; i++) { this.p[i * 3] += x; this.p[i * 3 + 2] += z; } }
  update(dt, h) {
    this.m.uniforms.h.value = h * .5;
    for (let i = 0; i < this.n; i++) { const d = this.d[i], q = i * 4, j = i * 3; if (d.life <= 0) { this.q[q] = 0; continue; } d.life -= dt; const f = Math.exp(-d.drag * dt); d.vx *= f; d.vy = d.vy * f - d.grav * dt; d.vz *= f; this.p[j] += d.vx * dt; this.p[j + 1] += d.vy * dt; this.p[j + 2] += d.vz * dt; d.r += d.spin * dt;
      const k = Math.max(0, d.life / d.max); this.q[q] = d.size * (d.grow ? 1 + d.grow * (1 - k) : .35 + k * .65); this.q[q + 1] = d.kind; this.q[q + 2] = d.solid; this.q[q + 3] = d.r; this.c[q] = d.c.r; this.c[q + 1] = d.c.g; this.c[q + 2] = d.c.b; this.c[q + 3] = d.a * Math.min(1, k * 2) * (d.solid ? Math.min(1, (1 - k) * 6 + .15) : 1); }
    for (const a of ['position', 'col', 'q']) this.g.attributes[a].needsUpdate = true;
  }
}
// Мыльная плёнка для пузырей
export const film = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: env.t, uBend: env.bend }, vertexShader: `uniform vec2 uBend; varying vec3 n, v; void main(){
#ifdef USE_INSTANCING
 mat4 im = instanceMatrix;
#else
 mat4 im = mat4(1.);
#endif
 vec4 m = modelViewMatrix * im * vec4(position, 1.); float bz = max(0., -m.z - 9.); m.xy += uBend * bz * bz; n = normalize(mat3(modelViewMatrix) * mat3(im) * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`, fragmentShader: 'varying vec3 n, v; uniform float t; void main(){ float f = pow(max(0., 1. - abs(dot(n, v))), 2.2), h = n.x * 2. + n.y * 3. + t; vec3 c = .55 + .45 * cos(h + vec3(0., 2.1, 4.2)); float w = smoothstep(.93, .98, dot(n, normalize(vec3(-.5, .7, .6)))); gl_FragColor = vec4(c * (f * 1.5 + .12) + w, clamp(f * .9 + .1 + w, 0., 1.)); }' });
// Снегопад вокруг точки: одна команда рисования, всё движение в шейдере.
export class Snow {
  constructor(scene, { n = 700, box = [34, 16, 34], size = .11, fall = 1.5 } = {}) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => rnd(box[i % 3])), 3)); g.setAttribute('r', new T.Float32BufferAttribute(Array.from({ length: n }, () => rnd()), 1));
    this.m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: env.t, box: { value: new T.Vector3(...box) }, at: { value: new T.Vector3() }, h: { value: 1 }, s: { value: size }, f: { value: fall }, map: { value: atlas } },
      vertexShader: 'attribute float r; uniform float t, h, s, f; uniform vec3 box, at; varying float a, k; void main(){ vec3 p = position; p.y -= t * f * (.6 + r * .8); p.x += sin(t * .7 + r * 40.) * .6 + t * .35; p.z += cos(t * .5 + r * 30.) * .5; p = mod(p - at + box * .5, box) - box * .5 + at; vec4 m = viewMatrix * vec4(p, 1.); a = smoothstep(.5, .32, abs((p.y - at.y) / box.y)); k = step(.95, r) * 3.; gl_PointSize = s * (.6 + r * .9) * (1. + k * .3) * h * projectionMatrix[1][1] / -m.z; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform sampler2D map; varying float a, k; void main(){ float q = texture2D(map, vec2((gl_PointCoord.x + k) / 8., gl_PointCoord.y)).a; gl_FragColor = vec4(vec3(.86, .92, 1.), q * a * .85); }' });
    const o = new T.Points(g, this.m); o.frustumCulled = false; o.renderOrder = 7; scene.add(o); this.o = o;
  }
  update(p, h) { this.m.uniforms.at.value.copy(p); this.m.uniforms.h.value = h * .5; }
}
// Следы на снегу: плоские отпечатки, которые постепенно заметает.
export class Prints {
  constructor(scene, n = 150) {
    const g = new T.PlaneGeometry(.26, .42).rotateX(-Math.PI / 2); g.setAttribute('stamp', this.b = new T.InstancedBufferAttribute(new Float32Array(n * 2).fill(-99), 2));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { t: env.t, tH: env.hill, uH: env.hs },
      vertexShader: `attribute vec2 stamp; varying vec2 v; varying float a, sand; uniform float t, uH; uniform sampler2D tH;
      void main(){
        v = vec2(uv.x - .5, .5 - uv.y);
        sand = max(stamp.y, 0.);
        a = 1. - smoothstep(mix(6., 1.5, sand), mix(26., 8., sand), t - stamp.x);
        if (a <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
        vec4 p = instanceMatrix * vec4(position, 1.);
        if (uH > 0.) p.y += textureLod(tH, (p.xz + vec2(75.5, 275.5)) / vec2(810., 400.), 0.).a;
        gl_Position = projectionMatrix * modelViewMatrix * p;
      }`,
      fragmentShader: `varying vec2 v; varying float a, sand;
      void main(){
        vec2 p = v * vec2(2.3, 2.1);
        float toe = length((p - vec2(0., .37)) * vec2(1.04, .96)) - .5;
        float heel = length((p + vec2(0., .54)) * vec2(1., 1.2)) - .39;
        float d = min(toe, heel), w = clamp(fwidth(d) * .55, .055, .32);
        float sole = 1. - smoothstep(-w, w, d);
        float rim = (1. - smoothstep(.05, .24 + w, d)) * (1. - sole);
        float tread = smoothstep(.32, .95, cos((p.y - .38 * abs(p.x)) * 22.)) * (1. - smoothstep(.08, .29, w));
        vec3 shade = mix(vec3(.085,.12,.29), vec3(.28,.13,.048), sand);
        vec3 edge = mix(vec3(.74,.86,1.), vec3(1.,.81,.49), sand);
        gl_FragColor = vec4(mix(edge, shade, sole), a * (sole * (.54 - .18 * tread) + rim * .31));
      }` });
    this.o = new T.InstancedMesh(g, m, n); this.o.frustumCulled = false; this.o.renderOrder = 1; scene.add(this.o); this.n = n; this.i = 0; this.m4 = new T.Matrix4(); this.last = null; this.side = 1; this.scale = new T.Vector3();
  }
  shift(x, z) { const a = this.o.instanceMatrix.array; for (let i = 0; i < this.n; i++) { a[i * 16 + 12] += x; a[i * 16 + 14] += z; } this.o.instanceMatrix.needsUpdate = true; if (this.last) { this.last.x += x; this.last.z += z; } }
  advance(p, s) {
    if (this.last && Math.hypot(p.x - this.last.x, p.z - this.last.z) < .55 * s) return false;
    if (this.last) this.last.copy(p); else this.last = p.clone();
    this.side *= -1; return true;
  }
  step(p, dir, s = 1, y = .015) { return this.advance(p, s) && this.stamp(p, dir, s, y, this.side); }
  stamp(p, dir, s, y, side, sand = false) {
    this.i = (this.i + 1) % this.n;
    this.m4.makeRotationY(dir).scale(this.scale.set(s, 1, s));
    this.m4.setPosition(p.x + Math.cos(dir) * .15 * s * side, y, p.z - Math.sin(dir) * .15 * s * side);
    this.o.setMatrixAt(this.i, this.m4); this.o.instanceMatrix.needsUpdate = true;
    this.b.setXY(this.i, env.t.value, +sand); this.b.needsUpdate = true; return true;
  }
}
// Рунный круг: рисунок из выдуманных знаков, медленно вращается и светится.
const runes = paint(512, 512, g => { g.translate(256, 256); g.strokeStyle = '#fff'; g.lineCap = 'round'; const arc = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }; arc(246, 6); arc(192, 3); arc(120, 2.5); let s = 7; const q = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 18; i++) { g.save(); g.rotate(i / 18 * 6.2832); g.translate(0, -219); g.lineWidth = 5; g.beginPath(); let x = 0, y = -14; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x = (Math.floor(q() * 3) - 1) * 10; y += 9; g.lineTo(x, y); } g.stroke(); g.restore(); }
  g.lineWidth = 4; for (const o of [0, Math.PI / 4]) { g.beginPath(); for (let i = 0; i < 5; i++) { const a = o + i * Math.PI / 2; g.lineTo(Math.cos(a) * 188, Math.sin(a) * 188); } g.stroke(); } });
export function rune(color, r = 2, k = 1.4) { const m = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: runes, color: new T.Color(color).multiplyScalar(k), transparent: true, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.scale.setScalar(r); m.position.y = .03; m.renderOrder = 2; return m; }
// Надпись в мире: чёткий текст на холсте. Последние картинки хранятся, старые освобождают память видеокарты.
const MAPS = new Map();
export function words(str, { size = 1, color = '#fff', edge = '#241046', px = 120, k = 1, flat = false, depth = true, font = '900 {}px Text, system-ui, sans-serif' } = {}) {
  str = sign(str); const f = font.replace('{}', px), c = document.createElement('canvas').getContext('2d'); c.font = f; const L = String(str).split('\n'), w = Math.ceil(Math.max(...L.map(s => c.measureText(s).width)) + px * .5), h = Math.ceil(px * (.26 + L.length * 1.1)); size *= h / px / 1.36;
  const key = [str, color, edge, px, font].join('|'), map = MAPS.get(key) ?? paint(w, h, g => { g.font = f; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; L.forEach((s, i) => { const y = px * (1.02 + i * 1.1); if (edge) { g.lineWidth = px * .2; g.strokeStyle = edge; g.strokeText(s, w / 2, y); } g.fillStyle = color; g.fillText(s, w / 2, y); }); }); MAPS.delete(key); MAPS.set(key, map); if (MAPS.size > 90) { const [a, b] = MAPS.entries().next().value; MAPS.delete(a); b.dispose(); }
  const o = { map, transparent: true, depthTest: depth, depthWrite: false, color: new T.Color(k, k, k), fog: false };
  const m = flat ? new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial(o)) : new T.Sprite(new T.SpriteMaterial(o)); m.scale.set(size * w / h, size, 1); m.renderOrder = 6; return m;
}
// Много неподвижных огоньков одной командой: гирлянды, фонари, окна. on(i, k) включает огонёк.
export class Glows {
  constructor(scene, list) { const n = list.length, g = new T.BufferGeometry(), c = new T.Color(); this.k = new Float32Array(n * 4); const col = [];
    list.forEach((o, i) => { col.push(...c.set(o.c).multiplyScalar(o.k ?? 1.5).toArray()); this.k.set([o.s ?? .5, rnd(6.28), o.w ?? 1.5, o.on === false ? 0 : +(o.on ?? 1)], i * 4); }); g.setAttribute('position', new T.Float32BufferAttribute(list.flatMap(o => [o.x, o.y, o.z]), 3)); g.setAttribute('col', this.col = new T.Float32BufferAttribute(col, 3)); this.list = list; g.setAttribute('q', this.a = new T.BufferAttribute(this.k, 4));
    this.m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { map: { value: glowMap }, t: env.t, h: { value: 1 }, uBend: env.bend, eye: { value: new T.Vector4() }, reach: { value: 1000 } }, vertexShader: 'attribute vec3 col; attribute vec4 q; varying vec3 c; uniform float t, h, reach; uniform vec2 uBend; uniform vec4 eye; void main(){ c = col * q.w * (.72 + .28 * sin(t * q.z + q.y)); vec3 p = position; if (eye.z > 0.) p.xz -= eye.zw * floor((p.xz - eye.xy) / eye.zw + .5); vec4 m = modelViewMatrix * vec4(p, 1.); float bz = max(0., -m.z - 9.); m.xy += uBend * bz * bz; m.z += .4; c *= 1. - smoothstep(reach * .48, reach, -m.z); gl_PointSize = min(q.x * h * projectionMatrix[1][1] / -m.z, 420.) * step(.01, q.w); gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform sampler2D map; varying vec3 c; void main(){ gl_FragColor = vec4(c * texture2D(map, gl_PointCoord).a, 1.); }' });
    const o = this.o = new T.Points(g, this.m); o.frustumCulled = false; o.renderOrder = 7; scene.add(o); }
  on(i, k = 1) { this.k[i * 4 + 3] = k; this.a.needsUpdate = true; }
  tint(i, c) { this.col.setXYZ(i, ...new T.Color(c).multiplyScalar(this.list[i].k ?? 1.5).toArray()); this.col.needsUpdate = true; }
  size(h) { this.m.uniforms.h.value = h * .5; }
  // Мир без края: огоньки встают в ближайшую к точке копию, size = длина круга
  fold(x, z, size, long = size) { this.m.uniforms.eye.value.set(x, z, size, long); }
}
