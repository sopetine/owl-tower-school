// Трасса в воздухе: замкнутая кривая, у каждой точки свои оси (s вдоль, x вправо, y вверх). Горы и озёра сами расступаются вокруг неё.
// Новая трасса = список точек [x, высота, z].
import { T, V3, clamp, lerp } from './engine.js';
import { dress, env } from './assets.js';
import { noise } from './land.js';
const UP = V3(0, 1, 0), M = new T.Matrix4(), X = V3(), soft = k => k * k * (3 - 2 * k), step = (a, b, x) => soft(clamp((x - a) / (b - a)));
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }, vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = soft(x - i), v = soft(z - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };

export class Track {
  constructor(pts, n = 2400) {
    const c = new T.CatmullRomCurve3(pts.map(p => V3(...p)), true, 'centripetal'); c.arcLengthDivisions = 3000; this.L = c.getLength(); this.n = n; const P = this.P = c.getSpacedPoints(n).slice(0, n), at = i => P[(i % n + n) % n];
    this.F = P.map((_, i) => at(i + 3).clone().sub(at(i - 3)).normalize()); this.R = this.F.map(f => V3().crossVectors(f, UP).normalize()); this.U = this.F.map((f, i) => V3().crossVectors(this.R[i], f));
    const w = 40; this.B = this.F.map((_, i) => clamp(this.F[(i + w) % n].dot(this.R[(i - w + n) % n]) * 1.1, -.75, .75)); // крен в повороте
    this.near = pts.map(p => { const v = V3(...p); let b = 0, d = 1e9; P.forEach((q, i) => { const e = q.distanceToSquared(v); if (e < d) { d = e; b = i; } }); return b / n * this.L; });
  }
  id(s) { return (Math.floor(s / this.L * this.n) % this.n + this.n) % this.n; }
  mix(A, s, v) { const u = s / this.L * this.n, i = Math.floor(u), n = this.n; return v.copy(A[(i % n + n) % n]).lerp(A[((i + 1) % n + n) % n], u - i); }
  at(s, x = 0, y = 0, v = V3()) { this.mix(this.P, s, v); if (x) v.addScaledVector(this.mix(this.R, s, X), x); if (y) v.addScaledVector(this.mix(this.U, s, X), y); return v; }
  bank(s) { const u = s / this.L * this.n, i = Math.floor(u), n = this.n; return lerp(this.B[(i % n + n) % n], this.B[((i + 1) % n + n) % n], u - i); }
  // Пещера от a до b: каменная труба с радиусом R, края сами находят, где кончается гора
  tube(a, b, R = 7.6, n = 46, k = 15) {
    const pos = [], ix = [], t = [], P = V3(), rim = (s, d, c, q, r) => { for (let e = 0; e < 36; e += .6) { this.at(s + e * d, c * r, q * r + .6, P); if (this.ground(P.x, P.z) > P.y + .3) return s + e * d; } return s + 36 * d; };
    for (let j = 0; j < k; j++) { const w = j / k * Math.PI * 2, c = Math.cos(w), q = Math.sin(w), s0 = rim(a, 1, c, q, R), s1 = rim(b, -1, c, q, R); for (let i = 0; i <= n; i++) { const e = i > 0 && i < n, r = R + (e ? Math.sin(i * 1.7 + j * 2.3) * .8 + Math.sin(j * 5.1 + i * .6) * .6 : .5); this.at(lerp(s0, s1, i / n), c * r, q * r + .6, P); pos.push(P.x, P.y, P.z); const d = .5 + .5 * Math.abs(Math.sin(i * 3.1 + j * 7.7)); t.push(105 * d, 92 * d, 140 * d, 255); if (i < n) { const A = j * (n + 1) + i, B = (j + 1) % k * (n + 1) + i; ix.push(A, B, A + 1, B, B + 1, A + 1); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('tint', new T.BufferAttribute(Uint8Array.from(t), 4, true)); g.setIndex(ix); const f = g.toNonIndexed(); f.computeVertexNormals(); return new T.Mesh(f, dress(new T.MeshLambertMaterial({ side: T.DoubleSide }), { rim: .3 }));
  }
  // Земля под точкой: горы, но не ближе low к трассе; pools = [x, z, радиус] озёра, fields = [x, z, полуширина, полуглубина, высота] поляны, cave = [от, до] там трасса идёт сквозь гору
  land({ low = 6, pools = [], fields = [], high = 50, cave = [0, 0] } = {}) {
    const S = [], C = this.C = []; for (let i = 0; i < this.n; i += 8) { const s = i / this.n * this.L; (s > cave[0] && s < cave[1] ? C : S).push(this.P[i]); }
    return this.ground = (x, z) => {
      let h = 0, a = 1, f = .0125; for (let i = 0; i < 4; i++) { h += (1 - Math.abs(vn(x * f + 9, z * f + 4) * 2 - 1)) * a; a *= .5; f *= 2.07; } h = (h / 1.875) ** 2.2 * high + step(165, 235, Math.hypot(x, z)) * 26 - 3; let cap = 1e9, d0 = 1e9, y0 = 0; for (const p of C) { const d = Math.hypot(x - p.x, z - p.z); if (d < d0) { d0 = d; y0 = p.y; } } if (d0 < 34) h = Math.max(h, lerp(h, y0 + 14 + vn(x * .06, z * .06) * 10, step(34, 12, d0))); for (const p of S) { const d = Math.hypot(x - p.x, z - p.z), c = p.y - low + Math.max(0, d - 8) * 1.05; if (c < cap) cap = c; } h = Math.min(h, cap + vn(x * .11, z * .11) * 2.4 - 1.2);
      for (const [px, pz, r] of pools) h = Math.min(h, -3 + Math.max(0, Math.hypot(x - px, z - pz) - r * (.85 + .3 * vn(x * .03, z * .03))) * .5); for (const [px, pz, rx, rz, y] of fields) h = lerp(y, h, step(1, 1.5, Math.hypot((x - px) / rx, (z - pz) / rz))); return h;
    };
  }
  // Сетка земли: трава, скалы, снег на вершинах. Где пещера выходит наружу, в земле дыра (прозрачность вершин меньше половины)
  mesh(size = 470, seg = 150) {
    const g = new T.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, this.ground(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const n = g.attributes.normal, t = new Uint8Array(p.count * 4), C = ['#c8b080', '#2f6e44', '#4f8f56', '#6e6880', '#8d86a0', '#eef2ff'].map(c => new T.Color(c).convertLinearToSRGB()), c = new T.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = p.getY(i), q = vn(x * .07, z * .07), u = n.getY(i); c.copy(C[1]).lerp(C[2], q).lerp(C[0], step(1.6, .2, h)).lerp(C[3], step(.86, .66, u)).lerp(C[4], step(16, 30, h + q * 8) * .8).lerp(C[5], step(27, 36, h + q * 10) * step(.55, .75, u)); let d = 1e9; for (const k of this.C) d = Math.min(d, Math.hypot(k.x - x, k.y + .6 - h, k.z - z)); t.set([c.r * 255, c.g * 255, c.b * 255, Math.min(225 + q * 30, Math.max(0, 128 + (d - 7) * 28))], i * 4); }
    g.setAttribute('tint', new T.BufferAttribute(t, 4, true)); g.deleteAttribute('uv'); const m = dress(new T.MeshLambertMaterial(), { rim: .05, grain: .5 }), f = m.onBeforeCompile, o = new T.Mesh(g, m); m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'if (vTint.a < .5) discard;'); }; m.customProgramCacheKey = () => 'land'; o.matrixAutoUpdate = false; return o;
  }
}
// Вода с отражением неба. u = краски для погоды (tint)
export function water(size = 470) {
  const u = { t: env.t, n: { value: noise() }, a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() }, k: { value: 0 } }, o = new T.Mesh(new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 p; uniform float t, k; uniform sampler2D n; uniform vec3 a, b, c;
      void main(){ vec3 V = normalize(cameraPosition - p); vec2 q = p.xz; vec2 w = texture2D(n, q * .021 + t * vec2(.008, .013)).rg + texture2D(n, q * .083 - t * vec2(.016, .009)).gr - 1.; vec3 N = normalize(vec3(w.x * .36, 1., w.y * .36)), R = reflect(-V, N); float f = pow(1. - clamp(dot(N, V), 0., 1.), 2.2), d = length(p - cameraPosition);
        vec3 s = mix(c, b, smoothstep(0., .55, R.y)), o = mix(a * 1.4 + vec3(.0, .05, .08), s, .28 + f * .72); o += pow(max(dot(R, normalize(vec3(-.42, .5, -.75))), 0.), 90.) * vec3(.9, .8, .6); o += step(.72, texture2D(n, q * .33 + w * .3).a) * pow(texture2D(n, q * .12 - t * .02).b, 5.) * vec3(1., 1.1, 1.3) * smoothstep(90., 10., d); gl_FragColor = vec4(mix(o, c, smoothstep(60., 170., d)), 1.); }` })); o.position.y = 0; o.renderOrder = -2; return [o, u];
}
