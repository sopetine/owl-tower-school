// Модели и материалы. Всё неподвижное склеивается в несколько кусков, свет фонарей и снег добавляет материал.
import { T } from './engine.js';
import { GLTFLoader } from '../../lib/loaders/GLTFLoader.js';
// Модели лежат сжатыми (.gz), распаковывает их сам браузер
const unzip = async u => { const r = await fetch(u + '.gz'); if (!r.ok) throw new Error(`${u}: ${r.status}`); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
export const loadGLB = async u => new GLTFLoader().parseAsync(await unzip(u), '');
export const env = { t: { value: 0 }, snow: { value: 1 }, rim: { value: new T.Color('#9fb4ff') } };

export const parts = {}; // имя детали → { p, n, c, i, at }
export async function loadPack(url) {
  const b = await unzip(url), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  for (const [k, h] of Object.entries(head)) {
    let o = 4 + n + h.o; const take = (A, len) => { const a = new A(b, o, len); o += Math.ceil(a.byteLength / 4) * 4; return a; }, q = take(Int16Array, h.v * 3), p = new Float32Array(h.v * 3);
    for (let i = 0; i < p.length; i++) p[i] = h.lo[i % 3] + (q[i] + 32768) / 65535 * h.sc[i % 3];
    parts[k] = { p, n: Float32Array.from(take(Int8Array, h.v * 3), x => x / 127), c: take(Uint8Array, h.v * 4), i: take(Uint16Array, h.i), at: h.at };
  }
}
export function geo(name) { const s = parts[name]; if (!s) throw new Error('Нет модели ' + name); if (s.g) return s.g; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(s.p, 3)); g.setAttribute('normal', new T.BufferAttribute(s.n, 3)); g.setAttribute('tint', new T.BufferAttribute(s.c, 4, true)); g.setIndex(new T.BufferAttribute(s.i, 1)); return s.g = g; }

// tint = цвет и тень вершины; lit = запечённый свет фонарей; снег ложится на всё, что смотрит вверх.
export function dress(m, { snow = 0, rim = .5, lit = false } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSnow: env.snow, uRim: env.rim });
    s.vertexShader = 'attribute vec4 tint; varying vec4 vTint; varying vec3 vWN, vWP;' + (lit ? 'attribute vec4 lit; varying vec3 vLit;' : '') + '\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vTint = vec4(pow(tint.rgb, vec3(2.2)), tint.a); mat4 wm = modelMatrix;
      #ifdef USE_INSTANCING
        wm = modelMatrix * instanceMatrix;
      #endif
      vWN = mat3(wm) * normal; vWP = (wm * vec4(transformed, 1.)).xyz; ${lit ? 'vLit = lit.rgb * lit.rgb * 5.;' : ''}`);
    s.fragmentShader = 'varying vec4 vTint; varying vec3 vWN, vWP; uniform float uSnow; uniform vec3 uRim;' + (lit ? 'varying vec3 vLit;' : '') + '\n' + s.fragmentShader
      .replace('#include <color_fragment>', `diffuseColor.rgb *= vTint.rgb; ${snow ? `float sn = smoothstep(.5, .72, normalize(vWN).y + sin(vWP.x * 7.3) * sin(vWP.z * 6.1 + vWP.y * 5.) * .1) * uSnow * ${snow.toFixed(2)}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .86, 1.), sn);` : ''} diffuseColor.rgb *= vTint.a;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rm = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.); totalEmissiveRadiance += uRim * rm * ${rim.toFixed(2)} * (.35 + .65 * vTint.a) * (.4 + .6 * clamp(normalize(vWN).y + .5, 0., 1.)); ${lit ? 'totalEmissiveRadiance += diffuseColor.rgb * vLit;' : ''}`);
  };
  m.customProgramCacheKey = () => `dress${snow}${rim}${lit}`; return m;
}
export const propMat = dress(new T.MeshLambertMaterial(), { snow: 1, rim: .22, lit: true });
export const inMat = dress(new T.MeshLambertMaterial(), { rim: .16, lit: true });   // то же без снега, для помещений
export const clayMat = dress(new T.MeshStandardMaterial({ roughness: .62 }), { rim: .55 });
export const shinyMat = dress(new T.MeshStandardMaterial({ roughness: .22, metalness: .1 }), { rim: .8 });

const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), N = new T.Matrix3(), A = new T.Vector3();
export class Batch {
  constructor(mat = propMat, cell = 16) { this.mat = mat; this.cell = cell; this.list = new Map(); this.meshes = []; }
  add(what, x, y, z, ry = 0, s = 1, { rx = 0, rz = 0, sy, tint } = {}) {
    const g = typeof what === 'string' ? geo(what) : what, k = Math.floor(x / this.cell) + ',' + Math.floor(z / this.cell);
    if (!this.list.has(k)) this.list.set(k, []); this.list.get(k).push({ g, m: new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(s, sy ?? s, s)), tint: tint && new T.Color(tint).convertLinearToSRGB() }); return this;
  }
  build(scene, { cast = true, receive = true } = {}) {
    for (const items of this.list.values()) {
      let nv = 0, ni = 0; for (const { g } of items) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Uint8Array(nv * 4), ix = new Uint32Array(ni); let v = 0, w = 0;
      for (const { g, m, tint } of items) {
        const a = g.attributes, cnt = a.position.count; N.getNormalMatrix(m);
        for (let i = 0; i < cnt; i++) {
          A.fromBufferAttribute(a.position, i).applyMatrix4(m).toArray(p, (v + i) * 3); A.fromBufferAttribute(a.normal, i).applyMatrix3(N).normalize().toArray(n, (v + i) * 3); const t = a.tint.array, j = i * 4, o = (v + i) * 4;
          c[o] = t[j] * (tint?.r ?? 1); c[o + 1] = t[j + 1] * (tint?.g ?? 1); c[o + 2] = t[j + 2] * (tint?.b ?? 1); c[o + 3] = t[j + 3];
        }
        if (g.index) for (let i = 0; i < g.index.count; i++) ix[w++] = g.index.array[i] + v; else for (let i = 0; i < cnt; i++) ix[w++] = v + i; v += cnt;
      }
      const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(p, 3)); G.setAttribute('normal', new T.BufferAttribute(n, 3)); G.setAttribute('tint', new T.BufferAttribute(c, 4, true)); G.setAttribute('lit', new T.BufferAttribute(new Uint8Array(nv * 4), 4, true)); G.setIndex(new T.BufferAttribute(ix, 1)); G.computeBoundingSphere();
      const o = new T.Mesh(G, this.mat); o.castShadow = cast; o.receiveShadow = receive; o.matrixAutoUpdate = false; scene.add(o); this.meshes.push(o);
    }
    this.list.clear(); return this;
  }
  // Добавить свет одной лампы к вершинам вокруг неё: { x, y, z, r, c: Color, k }
  light(L) {
    for (const o of this.meshes) { const b = o.geometry.boundingSphere; if (b.center.distanceTo(P.set(L.x, L.y, L.z)) > b.radius + L.r) continue;
      const p = o.geometry.attributes.position.array, n = o.geometry.attributes.normal.array, l = o.geometry.attributes.lit.array;
      for (let i = 0, j = 0; i < p.length; i += 3, j += 4) { const x = L.x - p[i], y = L.y - p[i + 1], z = L.z - p[i + 2], d = Math.hypot(x, y, z); if (d > L.r) continue; const f = (1 - d / L.r) ** 2 * (.3 + .7 * Math.max(0, (x * n[i] + y * n[i + 1] + z * n[i + 2]) / (d + .001))) * L.k; for (let q = 0; q < 3; q++) { const e = (l[j + q] / 255) ** 2 * 5 + L.c.toArray()[q] * f; l[j + q] = Math.min(255, Math.sqrt(e / 5) * 255); } }
      o.geometry.attributes.lit.needsUpdate = true; }
  }
}
