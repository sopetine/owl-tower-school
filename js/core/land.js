// Земля и небо: снег с блёстками, брусчатка, лёд, пятна света от фонарей, северное сияние.
import { T, MAX_ANISOTROPY, clamp, lerp, rnd } from './engine.js';
import { env, BEND, groundMist, hideFragment } from './assets.js';
let seed = 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const data = (a, n, rep = true, m = n) => { const t = new T.DataTexture(a, n, m); t.magFilter = T.LinearFilter; t.minFilter = rep ? T.LinearMipmapLinearFilter : T.LinearFilter; t.generateMipmaps = rep; t.anisotropy = MAX_ANISOTROPY; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t; };
function noiseTex(n = 256) { // бесшовный шум: r, g крупный, b средний, a мелкий
  const a = new Uint8Array(n * n * 4), layer = (oct, f0) => { const gr = []; for (let o = 0; o < oct; o++) gr.push(Array.from({ length: (f0 << o) ** 2 }, R)); return (x, y) => { let s = 0, w = 0; for (let o = 0; o < oct; o++) { const f = f0 << o, X = x / n * f, Y = y / n * f, i = X | 0, j = Y | 0, u = (X - i) ** 2 * (3 - 2 * (X - i)), v = (Y - j) ** 2 * (3 - 2 * (Y - j)), g = (p, q) => gr[o][(q % f) * f + p % f], k = .5 ** o; s += k * lerp(lerp(g(i, j), g(i + 1, j), u), lerp(g(i, j + 1), g(i + 1, j + 1), u), v); w += k; } return s / w; }; };
  const L = [layer(5, 4), layer(5, 5), layer(4, 16), layer(2, 64)]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let k = 0; k < 4; k++) a[(y * n + x) * 4 + k] = clamp((L[k](x, y) - .5) * 1.7 + .5) * 255; return data(a, n);
}
function cobbleTex(n = 512, c = 9) { // камни: rg наклон, b высота, a оттенок
  const P = Array.from({ length: c * c }, () => [R() * .72 + .14, R() * .72 + .14, R()]), h = new Float32Array(n * n), tone = new Float32Array(n * n), a = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * c, Y = y / n * c, i = X | 0, j = Y | 0; let d1 = 9, d2 = 9, id = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const I = (i + p + c) % c, J = (j + q + c) % c, s = P[J * c + I], d = Math.hypot(i + p + s[0] - X, j + q + s[1] - Y); if (d < d1) { d2 = d1; d1 = d; id = s[2]; } else if (d < d2) d2 = d; } const e = clamp((d2 - d1 - .05) / .3); h[y * n + x] = e * (2 - e); tone[y * n + x] = id; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = y * n + x, g = (p, q) => h[((y + q + n) % n) * n + (x + p + n) % n]; a.set([128 + (g(-2, 0) - g(2, 0)) * 120, 128 + (g(0, -2) - g(0, 2)) * 120, h[o] * 255, tone[o] * 255], o * 4); } return data(a, n);
}
// Пол цирка: ромбы в фойе, паркет в залах, ковёр арены со звездой, маты у акробатов. Размеры те же, что в js/circus.js
const FLOOR = `uniform vec4 ar; uniform float ad; uniform vec4 spA[6]; uniform vec3 spC[6]; float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
 float ln(float d, float w, float a){ return smoothstep(w + a, w - a, abs(d)); }
 vec3 circus(vec2 w, float px, vec4 n1, vec4 n2, out vec3 se){ float a = px * .6, X = w.x - 183., Z = w.y, D = length(vec2(X, Z + 150.)); vec3 c, gold = vec3(.95, .62, .2), red = vec3(.52, .05, .09), cream = vec3(.84, .7, .52);
  float id = floor(Z * 2.6), o = hs(vec2(id, 3.)), k = floor((w.x + o * 5.) / 2.6), tn = hs(vec2(id, k)); vec3 wood = mix(vec3(.26, .11, .06), vec3(.5, .25, .12), tn * .8 + n2.a * .3); wood *= 1. - .5 * max(ln(fract(Z * 2.6) - .5, .5, 0.) * 0. + smoothstep(.47, .5, abs(fract(Z * 2.6) - .5)), smoothstep(.492, .5, abs(fract((w.x + o * 5.) / 2.6) - .5))) * smoothstep(.12, .03, px); c = wood;
  if (Z > -122.) { vec2 d = vec2(X + Z, X - Z) / 2.6; float ch = mod(floor(d.x) + floor(d.y), 2.); vec2 f = abs(fract(d) - .5); c = mix(cream * .8, vec3(.4, .06, .1), ch) * (.88 + n2.b * .24); c = mix(c, gold, smoothstep(.47 - a * .2, .485, max(f.x, f.y)) * .5); c = mix(c, gold, smoothstep(.12 + a, .12, length(.5 - f) )); }
  if (Z < -222.) { vec2 d = w / 3.; float ch = mod(floor(d.x) + floor(d.y), 2.); vec2 f = abs(fract(d) - .5); c = mix(vec3(.07, .3, .42), vec3(.12, .42, .5), ch) * (.9 + n2.g * .2); c = mix(c, vec3(.7, .9, .9), smoothstep(.482, .495, max(f.x, f.y)) * .6); float t2 = abs(Z + 232.); c = mix(c, vec3(.78, .2, .22), step(t2, 1.7)); c = mix(c, vec3(1.), ln(t2 - 1.7, .09, a)); }
  float cx = min(abs(X), D < 26. || Z < -122. && Z > -180. ? abs(Z + 150.) : 99.); if (D > 14.6 && Z > -222.) { float on = smoothstep(2.2 + a, 2.2 - a, cx); vec3 cp = red * (.85 + n2.a * .35); cp = mix(cp, gold, ln(cx - 1.85, .09, a)); cp = mix(cp, gold * .8, ln(cx - 1.55, .03, a)); c = mix(c, cp, on); }
  if (D < 24.5 && D > 14. && cx > 2.2) c = mix(vec3(.2, .05, .13), gold * .7, smoothstep(.1, .0, abs(fract((D - 15.) / 1.9) - .5) - .42) * 0.);
  if (D < 14.6) { float an = atan(X, Z + 150.), ry = step(.5, fract(an * 2.546)), st = abs(fract(an * .7958) - .5) * 2.; c = mix(vec3(.62, .07, .1), vec3(.86, .44, .13), ry) * (.86 + n2.a * .3); c = mix(c, vec3(.18, .06, .3), step(D, 5.2)); c = mix(c, gold * .68, smoothstep(a, -a, D - mix(4.6, 1.9, 1. - abs(1. - st)) )); c = mix(c, cream, max(ln(D - 5.4, .13, a), max(ln(D - 9.2, .08, a), ln(D - 12.7, .16, a)))); c = mix(c, vec3(.2, .05, .1), smoothstep(12.9, 13., D)); }
  vec3 gl = vec3(0.); if (D < 12.9 && ar.x + ar.y + ar.z > 0.) { float an = atan(X, Z + 150.); vec3 kk = smoothstep(vec3(0.), vec3(1.5), ar.xyz * 15. - D);
   if (kk.x > 0.) { vec2 q = w * .8 + vec2(sin(w.y * 1.1 + t), cos(w.x * 1.2 + t * .8)) * .4; float ca = pow(1. - abs(sin(q.x * 1.6 + sin(q.y * 1.4 + t * .5))), 5.) + pow(1. - abs(sin(q.y * 1.7 + sin(q.x * 1.3 - t * .4))), 5.), rp = .5 + .5 * sin(D * 2.2 - t * 3.); c = mix(c, mix(vec3(.02, .14, .4), vec3(.05, .46, .66), rp * .5 + ca * .4), kk.x); gl += vec3(.08, .4, .5) * ca * .5 * kk.x; }
   if (kk.y > 0.) { float a6 = abs(mod(an + .5236, 1.0472) - .5236), u = D * cos(a6), v = D * sin(a6); vec3 ic = mix(vec3(.14, .36, .62), vec3(.3, .56, .8), n2.r); ic = mix(ic, vec3(.85, .95, 1.), max(ln(v, .1, a), ln(mod(u - v * .6, 2.1) - 1.05, .07, a) * step(v, u * .3)) * .8 * step(D, 11.6)); c = mix(c, ic, kk.y); gl += vec3(.1, .2, .3) * n1.b * .3 * kk.y; }
   if (kk.z > 0.) { float sx = mod((an - ad) / 1.0472, 6.), f = abs(fract(sx) - .5), i = floor(sx); vec3 q = i < 1. ? vec3(.68, .03, .05) : i < 2. ? vec3(.95, .3, .02) : i < 3. ? vec3(.95, .78, .08) : i < 4. ? vec3(.06, .48, .1) : i < 5. ? vec3(.04, .16, .72) : vec3(.3, .05, .56); q = mix(q, vec3(1., .95, .85), max(smoothstep(.06 + a, .06, (.5 - f) * D), max(step(D, 2.), ln(D - 12.2, .14, a)))); c = mix(c, q * .72, kk.z); gl += q * .06 * kk.z; } }
  if (ar.w > 0.) { vec2 f = abs(fract(w / 3.) - .5); vec3 hu = .5 + .5 * cos((w.x + w.y) * .16 + t * .9 + vec3(0., 2.1, 4.2)); float li = max(smoothstep(.485 - a * .33, .492, max(f.x, f.y)), smoothstep(.1, .05, length(.5 - f))); if (D < 13.) li = max(ln(fract(D * .5 - t * .3) - .5, .05, a), ln(D - 12.6, .1, a)); c *= 1. - .86 * ar.w; gl += hu * (li * .9 + .035) * ar.w; }
  se = gl; for (int i = 0; i < 6; i++) { vec4 s = spA[i]; float d = length(w - s.xy); se += (c * .8 + .06) * spC[i] * s.w * (smoothstep(s.z, s.z - .35, d) + .35 * smoothstep(s.z * 1.7, s.z * .8, d)); }
  return c; }`;
// Берег Анталии: tK = линия берега по z. От воды: галька или песок, набережная, велодорожка с разметкой, беговая дорожка, трава
const SHORE = `uniform sampler2D tK; float vor(vec2 p, out float id){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; id = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++){ vec2 g = vec2(float(x), float(y)); float h = hs(i + g), d = length(g + vec2(h, fract(h * 57.3)) * .8 + .1 - f); if (d < a) { b = a; a = d; id = h; } else if (d < b) b = d; } return b - a; }
 vec3 shore(vec2 w, float y, float px, vec4 n1, vec4 n2, vec3 base, float steep, out float hard){ vec2 K = texture2D(tK, vec2(fract((w.y + 275.) / 400.), .5)).rg; float d = K.r + 285. - w.x, a = px * .6, id; hard = 0.; float sandy = max(smoothstep(58., 72., w.y), smoothstep(-228., -246., w.y)), low = smoothstep(2.6, 1.8, y) * (1. - steep); vec3 c = base;
  float rp = sin(w.y * 5. + w.x * 2. + n1.r * 14.) * .5 + .5; vec3 sand = mix(vec3(.72, .5, .26), vec3(.95, .76, .47), n2.g * .55 + rp * .3 * smoothstep(.2, .04, px) + .15);
  float v = vor(w * 3.6, id); vec3 st = mix(vec3(.3, .29, .28), vec3(.78, .74, .68), id); st = mix(st, vec3(.62, .42, .34), step(.86, id)); st *= .45 + .65 * smoothstep(0., .22, v); st = mix(st, vec3(.52, .48, .43), smoothstep(.08, .3, px)); vec3 be = mix(st, sand, max(sandy, smoothstep(8., 12.5, d + n2.r * 3.) * .85)); // Тёмная полоса мокрой гальки следует высоте прибоя.
  float tide = y + .35 + (n2.b - .5) * .17 + .072 * sin(t * 1.35 + n1.g * 6.);
  float wet = 1. - smoothstep(.06, .47, tide);
  be *= mix(vec3(1.), vec3(.55,.66,.71), wet);
  be += vec3(.07,.105,.12) * wet * smoothstep(.43, .81, n2.r);
  if (y < -.36) { float ca = pow(1. - abs(sin(w.x * 1.1 + sin(w.y * .9 + t * .7) * 1.4)), 5.) + pow(1. - abs(sin(w.y * 1.2 + sin(w.x * .8 - t * .6) * 1.4)), 5.); be = mix(sand * .85, vec3(.2, .34, .3), smoothstep(.55, .75, n1.r) * smoothstep(-6., -14., d)) + ca * vec3(.16, .2, .15) * smoothstep(-.36, -.9, y); low = 1. - steep; }
  float beach = d + (n1.g - .5) * 2.2 + (n2.b - .5) * .83;
  c = mix(c, be, low * (1. - smoothstep(15.8, 19., beach))); d += K.g; low *= smoothstep(-.1, .15, y);
  float pr = low * smoothstep(16.6 - a, 16.8, d) * smoothstep(23.6 + a, 23.6, d), bk = low * smoothstep(23.6, 23.7, d) * smoothstep(26.8, 26.7, d), rn = low * smoothstep(26.8, 26.9, d) * smoothstep(28.6, 28.5, d);
  if (pr > 0.) { vec2 q = w / 1.2; q.x += step(1., mod(floor(q.y), 2.)) * .5; vec2 f = abs(fract(q) - .5); vec3 p = mix(vec3(.6, .5, .38), vec3(.84, .74, .58), hs(floor(q)) * .6 + n2.b * .4); p *= 1. - .35 * smoothstep(.45, .49, max(f.x, f.y)) * smoothstep(.16, .04, px); float wv = abs(d - 20.2 - sin(w.y * .42) * 1.5); p = mix(p, vec3(.12, .4, .56), smoothstep(.34 + a, .34, wv)); p = mix(p, vec3(.9, .86, .76), smoothstep(.1 + a, .1, abs(wv - .5))); c = mix(c, p, pr); }
  if (bk > 0.) { vec3 p = vec3(.1, .3, .52) * (.86 + n2.g * .28); p = mix(p, vec3(.95), max(smoothstep(.07 + a, .07, abs(d - 25.2)) * step(.45, fract(w.y * .3)), smoothstep(.06 + a, .06, min(abs(d - 23.8), abs(d - 26.6))))); c = mix(c, p, bk); }
  if (rn > 0.) { vec3 p = vec3(.62, .16, .1) * (.86 + n2.r * .28); p = mix(p, vec3(.95), smoothstep(.05 + a, .05, abs(d - 27.7))); c = mix(c, p, rn); }
  hard = max(pr, max(bk, rn)); return c; }`;
let NOISE, COB; export const noise = () => env.nz.value = NOISE ??= noiseTex();

// Лист земли для холмов: рядом с героем клетка в метр, дальше крупнее. Углы всегда попадают в целые метры, поэтому холмы не дрожат
function sheet() {
  // Дальние кольца закрывают просвет под силуэтами вплоть до края камеры.
  const L = [-288, -192, -144, -116]; for (let i = -100; i <= 100; i += Math.abs(i + .5) < 40 ? 1 : Math.abs(i + .5) < 64 ? 2 : 4) L.push(i); L.push(116, 144, 192, 288); const n = L.length, p = [], ix = []; for (const z of L) for (const x of L) p.push(x, 0, z);
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix); return g;
}
// Картинка рельефа для видеокарты: цвет земли и высота. Клетки без холмов белые и ровные
export function hillMap(h, c, w, d) { const a = new Uint16Array(w * d * 4), F = T.DataUtils.toHalfFloat, one = F(1); for (let i = 0; i < w * d; i++) { const on = i < h.length; for (let q = 0; q < 3; q++) a[i * 4 + q] = on ? F(c[i * 3 + q]) : one; a[i * 4 + 3] = on ? F(h[i]) : 0; } const t = new T.DataTexture(a, w, d, T.RGBAFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t; }

export class Land {
  // round = рисунок повторяется, и земля не кончается; paths: [x1, z1, x2, z2, ширина], plazas и ice: [x, z, радиус], blobs: [x, z, радиус, сила] (мягкие тени у предметов)
  // long = длина по z, если она другая; hill = { x, z, h, c }: рельеф и цвет земли по клеткам в метр, начиная с угла x, z; race: [x, z, полуширина] = светлая гоночная дорога
  constructor(scene, { size = 90, long = size, hill, race = [], paths = [], plazas = [], ice = [], blobs = [], round = false, res = 512, snow = ['#6d84da', '#c9d6fb'], stone = ['#221f36', '#6a6486'], lights = 256 } = {}) {
    this.size = size; this.long = long; this.res = res; this.round = round; const n = res, k = size / n, nz = Math.round(long / k), sd = new Float32Array(n * nz).fill(9), si = new Float32Array(n * nz).fill(9), sr = new Float32Array(n * nz).fill(9), ao = new Float32Array(n * nz), W = i => (i + .5) * k - size / 2, WZ = i => (i + .5) * k - long / 2, I = this.cell(n), IZ = this.cell(nz, long), M = i => (i % n + n) % n, MZ = i => (i % nz + nz) % nz;
    const area = (x0, z0, x1, z1, f) => { for (let j = IZ(z0), e = IZ(z1); j <= e; j++) for (let i = I(x0), e = I(x1); i <= e; i++) f(MZ(j) * n + M(i), W(i), WZ(j)); };
    for (const [x0, z0, r] of race) area(x0 - r - 2, z0 - r - 2, x0 + r + 2, z0 + r + 2, (o, x, z) => { const q = Math.hypot(x - x0, z - z0) - r; if (q < sr[o]) sr[o] = q; });
    for (const [a, b, c, d, w] of paths) { const L = (c - a) ** 2 + (d - b) ** 2 || 1, m = w + 2; area(Math.min(a, c) - m, Math.min(b, d) - m, Math.max(a, c) + m, Math.max(b, d) + m, (o, x, z) => { const t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / L), q = Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) - w / 2; if (q < sd[o]) sd[o] = q; }); }
    for (const [x0, z0, r] of plazas) area(x0 - r - 2, z0 - r - 2, x0 + r + 2, z0 + r + 2, (o, x, z) => { sd[o] = Math.min(sd[o], Math.hypot(x - x0, z - z0) - r); });
    for (const [x0, z0, r] of ice) area(x0 - r - 2, z0 - r - 2, x0 + r + 2, z0 + r + 2, (o, x, z) => { const a = Math.atan2(z - z0, x - x0); si[o] = Math.min(si[o], Math.hypot(x - x0, z - z0) - r * (1 + Math.sin(a * 3 + 1) * .06 + Math.sin(a * 5) * .04)); });
    for (const [x0, z0, r, s = .6] of blobs) area(x0 - r, z0 - r, x0 + r, z0 + r, (o, x, z) => { const q = clamp(1 - Math.hypot(x - x0, z - z0) / r); ao[o] = Math.max(ao[o], q * q * (3 - 2 * q) * s); });
    const m = new Uint8Array(n * nz * 4); for (let o = 0, q = 0; o < n * nz; o++) { m[q++] = clamp(.5 - Math.min(sd[o], sr[o]) / 3) * 255; m[q++] = clamp(.5 - si[o] / 3) * 255; m[q++] = ao[o] * 255; m[q++] = clamp(.5 - sr[o] / 3) * 255; }
    this.ln = lights; this.lz = Math.round(lights * long / size); this.acc = new Float32Array(this.ln * this.lz * 3); this.ld = new Uint8Array(this.ln * this.lz * 4); this.lt = data(this.ld, this.ln, false, this.lz); const mask = data(m, n, false, nz); if (round) for (const t of [this.lt, mask]) t.wrapS = t.wrapT = T.RepeatWrapping; COB ??= cobbleTex();
    const mat = this.mat = new T.MeshLambertMaterial(), U = { foot: { value: new T.Vector4() }, uUp: env.up, uMist: env.mist, wetGarden: { value: 0 }, tM: { value: mask }, tL: { value: this.lt }, tC: { value: COB }, tN: { value: noise() }, uS: { value: new T.Vector2(size, long) }, t: env.t, s0: { value: new T.Color(snow[0]) }, s1: { value: new T.Color(snow[1]) }, c0: { value: new T.Color(stone[0]) }, c1: { value: new T.Color(stone[1]) }, aur: { value: .5 }, gr: { value: 0 }, ar: { value: new T.Vector4() }, ad: { value: 0 }, tK: { value: null }, spA: { value: Array.from({ length: 6 }, () => new T.Vector4()) }, spC: { value: Array.from({ length: 6 }, () => new T.Color()) } }; this.u = U; if (hill) { mat.defines = { HILL: 1 }; U.tH = { value: hill.map }; U.uSee = env.see; } // gr = трава вместо снега
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); s.vertexShader = `varying vec3 vW;
#ifdef HILL
 uniform sampler2D tH; varying vec3 vHN, vHC; vec4 HH(vec2 p){ vec2 i = mod(floor(p + .5) - vec2(-75., -275.), vec2(810., 400.)); return texelFetch(tH, ivec2(i), 0); }
#endif
` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
 vW = (modelMatrix * vec4(transformed, 1.)).xyz;
#ifdef HILL
 vec4 hq = HH(vW.xz); vHC = hq.rgb; vHN = vec3(HH(vW.xz - vec2(1., 0.)).a - HH(vW.xz + vec2(1., 0.)).a, 2., HH(vW.xz - vec2(0., 1.)).a - HH(vW.xz + vec2(0., 1.)).a); transformed.y += hq.a; vW.y += hq.a;
#endif`);
      s.fragmentShader = 'varying vec3 vW; uniform sampler2D tM, tL, tC, tN; uniform vec2 uS; uniform float t, aur, gr, wetGarden, uUp; uniform vec4 foot, uMist; uniform vec3 s0, s1, c0, c1; vec3 gN; vec3 gE;\n#ifdef HILL\nvarying vec3 vHN, vHC; uniform vec4 uSee;\n' + FLOOR + SHORE + '\n#endif\n' + s.fragmentShader
        .replace('#include <fog_fragment>', groundMist('vW', 'tN'))
        .replace('#include <color_fragment>', `vec2 q = vW.xz, mu = q / uS + .5; vec4 m = texture2D(tM, mu), n1 = texture2D(tN, q * .045), n2 = texture2D(tN, q * .21), cb = texture2D(tC, q * .235);
          float px = fwidth(q.x) + fwidth(q.y), path = smoothstep(.46, .54, m.r + (n2.b - .5) * .1 + (cb.b - .62) * .11), ice = smoothstep(.485, .515, m.g + (n2.r - .5) * .05);
          vec3 snow = mix(s0, s1, clamp(n1.g * .7 + n2.g * .5, 0., 1.)), st = mix(c0, c1, cb.b * (.55 + .45 * cb.a)); vec4 n3 = vec4(.5), n4 = n3; if (gr > 0.) { n3 = texture2D(tN, q * vec2(1.7, 1.1)); n4 = texture2D(tN, q * vec2(4.9, 2.7) + n3.rg * .1); snow *= .34 + n4.a * .62 + n3.b * .62; snow = mix(snow, snow * vec3(1.35, 1.12, .66), smoothstep(.5, .78, n2.r) * .6); }
          st = mix(st, s1, smoothstep(.62, .8, n2.r + n1.b * .3 - cb.b * .12) * .55);
          vec3 edge = vec3(0.);
          #ifdef HILL
            // Уступ прямо перед камерой пропускает взгляд к герою, как стены домов.
            if (vW.y > uUp + 1.5) {
              float vHide = 0.;
              ${hideFragment.replaceAll('vViewPosition.z', '(1. / gl_FragCoord.w)')}
            }
            vec3 hn = normalize(vHN);
            float white = smoothstep(.93, .99, min(vHC.r, min(vHC.g, vHC.b)));
            float steep = 1. - smoothstep(.62, .85, hn.y + (n2.b - .5) * .22);
            snow *= vHC * mix(1.25, 1., white);
            if (steep > .001) {
              // Слои идут по высоте склона, вдали мелкие трещины исчезают.
              float layer = fract(vW.y * .66 + n1.r * 1.33 + n2.r * .19 + dot(q,vec2(.036,-.019)));
              float detail = 1. - smoothstep(.07, .38, px);
              float seam = 1. - smoothstep(.01, .115, abs(layer - .14));
              vec3 stone = mix(vec3(.19,.18,.24), vec3(.52,.48,.56), n2.g * .6 + n1.b * .4);
              stone *= 1. + detail * (.17 * (layer - .5) - .29 * seam);
              float moss = smoothstep(.52, .76, hn.y) * smoothstep(.52,.73,n1.g) * (1. - white);
              stone = mix(stone, vec3(.2,.32,.13), moss * .63);
              snow = mix(snow, stone * mix(vec3(1.), vHC * 1.5, .55), steep * (1. - path));
            }
            float rd = (.5 - m.a) * 3., on = smoothstep(.12, -.12, rd + (n2.b - .5) * .3); vec3 hue = .55 + .45 * cos(vec3(0., 2.1, 4.2) + (q.x - q.y) * .028);
            st = mix(st, mix(vec3(.16, .15, .21), vec3(.46, .43, .52), cb.b * (.5 + .5 * cb.a)) * mix(vec3(1.), vHC, .3), on); edge = hue * hue * (smoothstep(.17, .06, abs(rd + .55)) * 1.1 + smoothstep(1.5, 0., rd) * smoothstep(-1.4, .2, rd) * .1);
            // Светлая кромка мощения и тёмный шов с внутренней стороны.
            float kerb = (m.r - .5) * 3. + (cb.a - .5) * .09;
            st *= 1. + (1. - on) * (1. - smoothstep(.15, .72, px)) * (.28 - .47 * smoothstep(.22, .29, kerb)) * (1. - smoothstep(.32, .44, kerb));
          #endif
          float cr = (1. - smoothstep(0., .035, abs(n2.r - .5))) * .5 + (1. - smoothstep(0., .02, abs(n1.g - .52))) * .5; vec3 ic = mix(vec3(.05, .13, .34), vec3(.25, .52, .85), n1.r) + cr * vec3(.35, .5, .6);
          if (ice > .01) {
            float frost = 1. - smoothstep(.49, .78, m.g + (n2.b - .5) * .28);
            ic = mix(ic, vec3(.68,.87,.99), frost * (.4 + n1.g * .43));
            ic += vec3(.09,.17,.21) * smoothstep(.94,1.,sin(q.x*1.4+q.y*.64+t*1.2+n1.r*4.)) * n2.g;
          }
          vec3 al = mix(mix(snow, st, path), ic, ice); float ci = 0.; vec3 se = vec3(0.);
          #ifdef HILL
            vec2 cw = vec2(mod(q.x + 75., 810.) - 75., mod(q.y + 275., 400.) - 275.); if (cw.x > 496. && cw.x < 608.) discard; ci = smoothstep(143., 144., cw.x) * smoothstep(223., 222., cw.x) * smoothstep(-266., -265., cw.y) * smoothstep(-87.5, -88.5, cw.y);
            if (ci > 0.) { al = mix(al, circus(cw, px, n1, n2, se), ci); path = 0.; ice = 0.; edge *= 1. - ci; vec4 h5 = vec4(.5); n1 = mix(n1, h5, ci); n2 = mix(n2, h5, ci); n3 = mix(n3, h5, ci); n4 = mix(n4, h5, ci); }
          #endif
          #ifdef HILL
            { float ga = smoothstep(230., 233., cw.x) * smoothstep(344., 341., cw.x); if (ga > 0.) { float hd, sp0 = 1. - smoothstep(.67, .88, hn.y + .13 * (n2.g - .5)); vec3 gg = mix(al, al * vec3(1.05, 1.08, .8), .7); if (sp0 > .01) { float ri, rr = vor(vec2(mix(cw.x, cw.y, .43) * 1.53, vW.y * 1.19) + n1.rg * 1.4, ri); vec3 cl = mix(vec3(.5, .43, .35), vec3(.98, .88, .72), ri * .6 + n2.g * .4); cl *= 1. - .38 * (1. - smoothstep(.0, .22, rr)) * (1. - smoothstep(.08, .41, px));
              cl *= mix(vec3(.48,.57,.59), vec3(1.), smoothstep(-.4, .92, vW.y + n1.g * .6)); cl *= .88 + .14 * sin(vW.y * 1.9 + n1.r * 6.); cl = mix(cl, vec3(.74, .45, .28), smoothstep(.58, .78, n1.b) * .45); cl = mix(cl, vec3(.3, .44, .2), smoothstep(.6, .72, n2.r) * .5); cl = mix(cl, vec3(.9, .95, 1.) * (.82 + .18 * sin(vW.y * 9. + n1.r * 9.)), step(.97, min(vHC.r, vHC.b))); gg = mix(gg, cl, sp0); } al = mix(al, shore(cw, vW.y, px, n1, n2, gg, sp0, hd), ga); al = mix(al, vec3(.2, .22, .25) * (.8 + n2.g * .5), ga * path); path = max(path * (1. - ga), hd * ga); ci = max(ci, ga * .85); se *= 1. - ga; } }
          #endif
          #ifdef HILL
            { float dc = smoothstep(344., 346., cw.x) * smoothstep(484., 482., cw.x); if (dc > 0.) { vec3 way = mix(mix(vec3(.5, .36, .2), vec3(.82, .64, .4), n2.g * .7 + n1.b * .3), snow * .92, smoothstep(-168., -178., cw.y)); al = mix(al, way, path * dc * .9);
              float bank = (1. - smoothstep(-.36, .41, vW.y + .31 * (n2.b - .5))) * dc;
              al *= mix(vec3(1.), vec3(.61,.72,.74), bank);
              al += vec3(.08,.19,.17) * bank * smoothstep(.52, .76, n1.g * .7 + n2.r * .3);
              if (cw.y > -174.) {
                float k = dc * smoothstep(-174.,-165.,cw.y);
                float shade = texture2D(tN, cw*.026 + vec2(t*.004, t*.001)).g;
                float flecks = smoothstep(.48,.69,shade*.51+n2.b*.29+n1.r*.2);
                al *= mix(vec3(1.), mix(vec3(.79,.86,.94), vec3(1.19,1.14,1.),flecks), k);
                float pool = wetGarden*k*smoothstep(.51,.66,n1.g*.57+n2.b*.43)*smoothstep(.88,.99,hn.y);
                al = mix(al*(1.-wetGarden*k*.19), vec3(.34,.52,.58) + .18*n2.r, pool*.6);
              }
              path *= 1. - dc; } }
          #endif
           al *= 1. - m.b * vec3(.86, .82, .7);
          #ifdef HILL
            vec2 offset = (q - foot.xy) / max(.1, foot.z);
            float rr = dot(offset, offset);
            al *= 1. - foot.w * (.30 * (1. - smoothstep(0., .16, rr)) + .17 * (1. - smoothstep(.02, .69, rr)));
          #endif
          diffuseColor.rgb = al;
          vec2 sl = mix((n2.rg - .5) * .5 + (n1.rg - .5) * .5, (cb.rg - .5) * vec2(1.5), path) * (1. - ice * .8) + (n4.rg + n3.rg - 1.) * .55 * gr * (1. - path); gN = normalize(vec3(sl.x, 1., sl.y));
          #ifdef HILL
            // Вдали мелкий рельеф брусчатки не должен мерцать.
            gN = normalize(hn + vec3(sl.x, 0., sl.y) * (1. - .85 * smoothstep(.035, .24, px)));
          #endif
          
          vec2 g = mod(floor(q * 17.), 3400.); vec3 h3 = fract(vec3(g.xyx) * vec3(.1031, .1030, .0973)); h3 += dot(h3, h3.yxz + 33.33); h3 = fract((h3.xxy + h3.yzz) * h3.zyx); float h = h3.x, tw = pow(.5 + .5 * sin(h3.y * 900. + t * 2.2 + dot(cameraPosition.xz, vec2(2.0735, 1.2881))), 14.); vec2 f = fract(q * 17.) - .5 - (h3.yz - .5) * .7;
          float sp = step(.965, h) * tw * smoothstep(.22, .03, length(f)) * (1. - path) * smoothstep(.07, .025, px) * 1.4 * (1. - ci); vec3 lm = texture2D(tL, mu).rgb; lm = lm * lm * 2.6;
          vec4 a1 = texture2D(tN, q * .01 + vec2(t * .006, t * .003)); float ar = smoothstep(.45, .75, a1.r) * aur; vec3 ac = mix(vec3(.05, .7, .55), vec3(.45, .2, .95), smoothstep(.4, .65, a1.g));
          gE = edge + se * ci + al * lm + sp * (1. - gr * .75) * (vec3(.9, 1.1, 1.5) + lm * 2.) + al * ac * ar * (.35 + ice * .8);`)
        .replace('#include <normal_fragment_maps>', '\n#ifdef HILL\n normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);\n#else\n if (abs(normalize(cross(dFdx(vW), dFdy(vW))).y) > .97) normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);\n#endif\n')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gE;');
    };
    this.hill = hill; const g = hill ? sheet() : new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2);
    this.mesh = new T.Mesh(g, mat); if (hill) this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; scene.add(this.mesh);
  }
  // Номер клетки карты: у круглого мира он не ограничен, у обычного упирается в край
  // Та же маска дорожек, площадей и льда, что у материала земли.
  paved(x, z) {
    const { data, width, height } = this.u.tM.value.image;
    const i = Math.floor((x / this.size + .5) * width), j = Math.floor((z / this.long + .5) * height);
    const q = (((j % height + height) % height) * width + (i % width + width) % width) * 4;
    return data[q] >= 128 || data[q + 1] >= 128;
  }
  cell(n, size = this.size) { const k = n / size; return w => { const i = Math.floor((w + size / 2) * k); return this.round ? i : clamp(i, 0, n - 1); }; }
  // Земля всегда под ногами
  under(x, z) { const k = this.hill ? 4 : 0; this.mesh.position.set(k ? Math.round(x / k) * k : x, 0, k ? Math.round(z / k) * k : z); }
  light(L) { const n = this.ln, nz = this.lz, k = this.size / n, W = i => (i + .5) * k - this.size / 2, WZ = i => (i + .5) * k - this.long / 2, I = this.cell(n), IZ = this.cell(nz, this.long), M = i => (i % n + n) % n, MZ = i => (i % nz + nz) % nz, c = L.c.toArray(); for (let j = IZ(L.z - L.r); j <= IZ(L.z + L.r); j++) for (let i = I(L.x - L.r); i <= I(L.x + L.r); i++) { const d = Math.hypot(W(i) - L.x, WZ(j) - L.z, L.y * .5); if (d > L.r) continue; const f = (1 - d / L.r) ** 2 * L.k, o = MZ(j) * n + M(i); for (let q = 0; q < 3; q++) this.acc[o * 3 + q] = Math.max(0, this.acc[o * 3 + q] + c[q] * f); const e = this.soft(o * 3); for (let q = 0; q < 3; q++) this.ld[o * 4 + q] = Math.min(255, Math.sqrt(this.acc[o * 3 + q] * e / 5) * 255); } this.lt.needsUpdate = true; }
  // Много вспышек рядом не выжигают картинку добела: яркость растёт всё медленнее
  soft(o) { const m = Math.max(this.acc[o], this.acc[o + 1], this.acc[o + 2]); return m > 1.3 ? (1.3 + (m - 1.3) / (1 + (m - 1.3) * .6)) / m : 1; }
  // Этой картой светятся и предметы
  share(on) { env.lm.value = this.lt; env.ls.value.set(on ? 1 / this.size : 0, on ? 1 / this.long : 0); env.hs.value = on && this.hill ? 1 : 0; env.hill.value = this.hill?.air ?? null; }
  // Освещённость точки: ею подсвечиваем героев
  at(x, z) { const n = this.ln, nz = this.lz, I = this.cell(n), M = i => (i % n + n) % n, o = (((this.cell(nz, this.long)(z)) % nz + nz) % nz * n + M(I(x))) * 3, e = this.soft(o); return [this.acc[o] * e, this.acc[o + 1] * e, this.acc[o + 2] * e]; }
}

export function sky({ top = '#070620', mid = '#1c1a5c', low = '#5a3f9e', aurora = 1 } = {}) {
  const m = new T.Mesh(new T.SphereGeometry(180, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { t: env.t, tN: { value: noise() }, a: { value: new T.Color(top) }, b: { value: new T.Color(mid) }, c: { value: new T.Color(low) }, k: { value: aurora }, meteors: { value: false }, summerSky: { value: new T.Vector4() }, horizon: { value: new T.Vector4() } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform sampler2D tN; uniform vec3 a, b, c; uniform float t, k; uniform bool meteors; uniform vec4 summerSky, horizon;
      void main(){ vec3 q = normalize(d); float y = max(q.y, 0.), u = atan(q.x, -q.z); vec3 o = mix(c, b, smoothstep(0., .22, y)); o = mix(o, a, smoothstep(.15, .8, y));
        if(summerSky.x>0. && q.y>0.) {
          float dusk=summerSky.y, wet=summerSky.z, day=summerSky.x;
          vec2 cloud=q.xz/(.19+y)*vec2(.17,.32)+vec2(.007*t,0.);
          float mist=texture2D(tN,cloud).r*.65+texture2D(tN,cloud*2.7).b*.35;
          vec3 sun=normalize(vec3(.13,mix(.48,.092,dusk),-1.));
          float dist=distance(q,sun);
          o=mix(o,mix(vec3(1.,.94,.82),vec3(1.,.5,.36),dusk),smoothstep(.48,.68,mist)*smoothstep(.01,.15,y)*day*.58);
          o+=vec3(1.,.73,.31)*(1.-wet)*day*(.58*exp(-dist*8.)+1.6*(1.-smoothstep(.05,.057,dist)));
          float arc=(length(vec2(u*.74,y+.08))-.36)*23.;
          o=mix(o,.59+.4*cos(vec3(0.,2.,4.)+arc*3.),(1.-smoothstep(.43,1.,abs(arc)))*summerSky.w*.61);
        }
        vec2 g = vec2(u * 60., q.y * 70.), gi = floor(g); float h = fract(sin(dot(gi, vec2(12.99, 78.23))) * 43758.5); vec2 sp = fract(g) - .5 - (vec2(fract(h * 91.7), fract(h * 47.3)) - .5) * .6;
        float night = 1. - summerSky.x;
        if (meteors && night > .05 && y > .055 && y < .55) {
          float age = mod(t, 5.7);
          if (age < 1.25) {
            float seed = fract(floor(t / 5.7) * .618);
            float dx = mod(u - seed * 6.283 - age * .75 + 1.55, 2.0944) - 1.0472;
            float dy = y - .31 - .13 * seed + age * .21;
            float tail = clamp(-dx, 0., .32);
            float r = length(vec2(dx + tail, dy - tail * .28));
            float fade = smoothstep(0., .14, age) * (1. - smoothstep(.75, 1.25, age));
            o += night * fade * (1. - smoothstep(0., .32, tail)) * mix(vec3(2.5,2.1,1.4), vec3(.18,.55,1.5), smoothstep(0., .18, tail))
               * (1. - smoothstep(0., .0035, r) + .23 * (1. - smoothstep(0., .016, r)));
          }
        }
        if (h > .93 && y > .02) {
          float pulse = .5 + .5 * sin(t * (1. + h * 3.) + h * 90.);
          float star = 1. - smoothstep(.015, .13, length(sp));
          vec2 ray = abs(sp);
          star += step(.985, h) * pulse * (1. - smoothstep(0., .035, min(ray.x, ray.y))) * (1. - smoothstep(.04, .2, max(ray.x, ray.y)));
          o += night * star * (.35 + 1.65 * pulse) * mix(vec3(.64,.85,1.4), vec3(1.4,1.,.62), fract(h * 263.)) * smoothstep(.02, .2, y);
        }
        for (int i = 0; i < 3; i++) { float f = float(i); vec4 w = texture2D(tN, vec2(u * .16 + t * .004 * (f + 1.) + f * .37, f * .29 + t * .002)); float v = q.y - (.13 + f * .13 + (w.r - .5) * .42), r = texture2D(tN, vec2(u * 1.7 + w.g * 1.4 + f * .5, t * .012 + f * .2)).b; float e = smoothstep(-.015, .03, v) * exp(-max(v, 0.) * (5. + f)) * (.25 + r * r * 1.9);
          float edge = 1. - smoothstep(.0, .028, abs(v - .024));
          o += (mix(vec3(.06, .92, .73), vec3(.56, .18, 1.), clamp(v * 4.2, 0., 1.)) + vec3(.14,.34,.26) * edge) * e * k * (.75 - f * .16);
        }
        vec3 mo = normalize(vec3(-.42, .5, -.75)); float md = distance(q, mo);
        o += night * ((1. - smoothstep(.056, .062, md)) * vec3(1.9, 1.75, 1.5) * (.82 + .18 * texture2D(tN, q.xy * 2.).b)
          + exp(-md * 8.) * vec3(.34, .46, .78) + (1. - smoothstep(.0, .025, abs(md - .16))) * vec3(.045, .033, .07));
        o = mix(o, horizon.rgb, horizon.a * (1. - smoothstep(.0, .115, y)));
        gl_FragColor = vec4(o, 1.); }` })); m.renderOrder = -10; m.frustumCulled = false; return m;
}
// Море облаков: одна плоскость, рельеф рисует шейдер. off двигает облака навстречу.
export function clouds({ y = -5, dark = '#2b1d7a', light = '#c3a8ff', low = '#6a3fa8', far = 120 } = {}) {
  const m = new T.Mesh(new T.CircleGeometry(170, 48).rotateX(-Math.PI / 2), new T.ShaderMaterial({ fog: false, uniforms: { t: env.t, n: { value: noise() }, a: { value: new T.Color(dark) }, b: { value: new T.Color(light) }, c: { value: new T.Color(low) }, off: { value: new T.Vector2() }, far: { value: far } }, vertexShader: 'varying vec3 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 p; uniform sampler2D n; uniform vec3 a, b, c; uniform vec2 off; uniform float t, far; float H(vec2 q){ return texture2D(n, q + t * .0009).r * .62 + texture2D(n, q * 2.3 - t * .0014).g * .3 + texture2D(n, q * 5.1 + t * .002).b * .08; }
      void main(){ vec2 q = (p.xz + off) * .0085; vec3 V = normalize(p - cameraPosition); vec2 dq = V.xz / max(.16, -V.y) * .034; vec2 s = q; float h = .5; for (int i = 0; i < 4; i++) { h = H(s); s = q - dq * (h - .35) * .55; } float l = (h - H(s + vec2(-.014, -.022))) * 3.2; vec3 k = mix(a, b, smoothstep(.05, 1.05, smoothstep(.18, .82, h) * .85 + l + .06)); k += b * pow(max(0., h - .52), 2.) * 2.2; float d = length(p.xz - cameraPosition.xz); gl_FragColor = vec4(mix(k, c, smoothstep(far * .25, far, d)), 1.); }` })); m.position.y = y; return m;
}
// Пушистые облака из мягких клубов, цвет берут у неба o. list = [x, y, z, размер]: дальние первыми
export function puffs(list, o, n = 9) {
  const q = new T.PlaneGeometry(2, 2), g = new T.InstancedBufferGeometry(), A = [], B = []; g.index = q.index; g.setAttribute('position', q.attributes.position); for (const [x, y, z, k] of list) for (let i = 0; i < n; i++) { const a = rnd(6.28), r = i ? rnd(.35, 1.25) : 0, u = i ? rnd(-.22, .4) * (1.4 - r) : .2; A.push(x + Math.cos(a) * r * k * 1.3, y + u * k, z + Math.sin(a) * r * k, k * rnd(.6, 1) * (1.15 - r * .4)); B.push(rnd(9), .5 + u); }
  g.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('u', new T.InstancedBufferAttribute(new Float32Array(B), 2)); const { a, b, c } = o.material.uniforms;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { n: { value: noise() }, t: env.t, a, b, c }, vertexShader: 'attribute vec4 at; attribute vec2 u; varying vec2 v, w; varying float d; void main(){ v = position.xy; w = u; vec4 m = viewMatrix * vec4(at.xyz, 1.); d = -m.z; m.xy += v * at.w; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'varying vec2 v, w; varying float d; uniform sampler2D n; uniform float t; uniform vec3 a, b, c; void main(){ vec4 q = texture2D(n, v * .16 + w.x + t * .004); float r = length(v) + (q.b - .5) * .55 + (q.g - .5) * .3, k = smoothstep(1., .35, r) * smoothstep(2.5, 11., d); if (k < .01) discard; vec3 s = mix(mix(a, b, .75), c * .7 + vec3(.34, .33, .36), smoothstep(.1, .95, w.y * .75 + v.y * .32 + (q.b - .5) * .5 + .12)); gl_FragColor = vec4(mix(s, c, smoothstep(55., 175., d)), k * .94); }' })); m.frustumCulled = false; m.renderOrder = 3; return m;
}
// Погода и время суток для всех игр. Новая погода = новая строка: небо (верх, середина, низ), облака (тень, свет), свет (небо, земля, солнце), сияние, сила света, что падает
export const AIR = [
  { sky: ['#101440', '#56558f', '#e09a80'], sea: ['#544c7c', '#f2d4c6'], sun: ['#c8c8ea', '#8a6474', '#ffd2a0'], aur: .2, k: 1 },
  { sky: ['#24568f', '#7ba6cf', '#d6e2ea'], sea: ['#8ea6c2', '#ffffff'], sun: ['#dbe8ff', '#8a94a4', '#fff2d8'], aur: 0, k: 1.05 },
  { sky: ['#03050f', '#131b42', '#36467a'], sea: ['#121a3a', '#8c9ac8'], sun: ['#8c98cc', '#2c2c4c', '#c8d6ff'], aur: 1.2, k: .72 },
  { sky: ['#0e1219', '#2a323d', '#57626e'], sea: ['#232a33', '#8b96a2'], sun: ['#98a4b4', '#34383e', '#cfdae6'], aur: 0, k: .75, fall: 'rain' },
  { sky: ['#30415f', '#8393b0', '#ced6e0'], sea: ['#8290a8', '#ffffff'], sun: ['#ccd8ec', '#7c8498', '#f0ecff'], aur: 0, k: .95, fall: 'snow' },
  { sky: ['#182a4c', '#7c7ea6', '#f0c4a0'], sea: ['#75708e', '#ffeada'], sun: ['#d4d4ec', '#927a72', '#ffe2b4'], aur: 0, k: 1.05, fall: 'leaf' }];
// Подвести сцену к погоде A на долю q (1 = сразу). h и s = сила света неба и солнца, dim = во сколько раз темнее, haze = какой из трёх цветов неба у тумана
const HUES = {}, X = new T.Color(), hue = (c, k = 1) => X.copy(HUES[c] ??= new T.Color(c)).multiplyScalar(k);
export function tint(A, q, { sky, sea, water, fog, hemi, sun, h = 1.2, s = 2, dim = 1, haze = 2 }) {
  const u = sky.material.uniforms; ['a', 'b', 'c'].forEach((n, i) => u[n].value.lerp(hue(A.sky[i], dim), q)); u.k.value += (A.aur - u.k.value) * q; fog?.color.lerp(hue(A.sky[haze], dim), q);
  if (sea) { const v = sea.material.uniforms; v.a.value.lerp(hue(A.sea[0], dim), q); v.b.value.lerp(hue(A.sea[1], dim), q); v.c.value.lerp(hue(A.sky[2], dim), q); }
  if (water) { water.a.value.lerp(hue(A.sky[1], dim * .3), q); water.b.value.lerp(hue(A.sky[1], dim), q); water.c.value.lerp(hue(A.sky[2], dim), q); water.k.value += (A.aur - water.k.value) * q; }
  hemi.color.lerp(hue(A.sun[0]), q); hemi.groundColor.lerp(hue(A.sun[1]), q); sun.color.lerp(hue(A.sun[2]), q); hemi.intensity += (h * A.k - hemi.intensity) * q; sun.intensity += (s * A.k - sun.intensity) * q;
}

// Дорога для бега: плоскость стоит, рисунок едет. off = пройденный путь, kind: 0 булыжник, 1 рельсы, 2 плиты с ковром, 3 лесная тропа, 4 мост (вокруг пусто); gap = провалы моста [начало, конец], s0 s1 = обочина, c0 c1 = дорога
export function road() {
  COB ??= cobbleTex(); const C = c => ({ value: new T.Color(c) }), u = { tC: { value: COB }, tN: { value: noise() }, uBend: env.bend, off: { value: 0 }, kind: { value: 0 }, s0: C('#fff'), s1: C('#fff'), c0: C('#fff'), c1: C('#fff'), lamp: C('#ffb45a'), gap: { value: [0, 1, 2].map(() => new T.Vector2(-9, -9)) } }, m = new T.MeshLambertMaterial();
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = 'uniform vec2 uBend; varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix * vec4(transformed, 1.)).xyz;').replace('#include <project_vertex>', BEND);
    s.fragmentShader = 'varying vec3 vW; uniform sampler2D tC, tN; uniform float off, kind; uniform vec3 s0, s1, c0, c1, lamp; uniform vec2 gap[3]; vec3 gN, gE; float hs(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 4375.5); }\n' + s.fragmentShader.replace('#include <color_fragment>', `float S = off - vW.z, ax = abs(vW.x); vec2 q = vec2(vW.x, -S); if (kind > 3.5) { if (ax > 4.3) discard; for (int i = 0; i < 3; i++) if (S > gap[i].x && S < gap[i].y) discard; }
      vec4 n1 = texture2D(tN, q * .045), n2 = texture2D(tN, q * .21), n3 = texture2D(tN, q * 1.3), cb = texture2D(tC, q * .235); float px = fwidth(q.x) + fwidth(q.y), near = smoothstep(.12, .03, px), path = kind > 1.5 && kind < 2.5 || kind > 3.5 ? 1. : smoothstep(4.1, 3.5, ax + (n2.b - .5) * 1.4); vec3 side = mix(s0, s1, clamp(n1.g * .7 + n2.g * .5, 0., 1.)), st = mix(c0, c1, clamp(n2.b * .6 + n3.a * .5, 0., 1.)); vec2 sl = (n2.rg - .5) * .5 + (n3.rg - .5) * .5 * near;
      if (kind < .5) { st = mix(c0, c1, cb.b * (.55 + .45 * cb.a)); st = mix(st, s1, smoothstep(.62, .8, n2.r + n1.b * .3 - cb.b * .12) * .5); sl = mix(sl, (cb.rg - .5) * 1.5, path); }
      else if (kind < 1.5) { float lx = mod(vW.x + 3.3, 2.2) - 1.1, e = .02 + px * .5, wood = step(ax, 3.3) * smoothstep(.98, .94, abs(lx)) * smoothstep(.17 + e, .17 - e, abs(mod(S, .84) - .42)), iron = step(ax, 3.3) * smoothstep(.055 + e, .055 - e * .5, abs(abs(lx) - .62)); st = mix(st, vec3(.075, .043, .026) * (.6 + n3.a), wood * .92); st = mix(st, vec3(.34, .36, .42), iron); }
      else if (kind < 2.5 || kind > 3.5) { vec2 g = q / (kind > 3.5 ? 1.43 : 1.1), f = abs(fract(g) - .5); float seam = smoothstep(.5 - px * 1.2 - .02, .5, max(f.x, f.y)); st *= .72 + hs(floor(g)) * .5; st *= 1. - seam * .7; if (kind < 2.5) { float cx = step(ax, 3.3), ed = smoothstep(.09 + px, .05, abs(ax - 3.08)) + smoothstep(.05 + px, .02, abs(ax - 2.9)) * .7; vec2 d = abs(fract(q / 2.2 + vec2(.5, 0.)) - .5); float rh = smoothstep(.03 + px, .0, abs(d.x + d.y - .36)); vec3 rug = mix(vec3(.13, .012, .022), vec3(.22, .025, .035), n3.a) + rh * vec3(.09, .045, .012); st = mix(st, mix(rug, vec3(.5, .27, .06), clamp(ed, 0., 1.)), cx * (.9 + .1 * n3.b)); sl *= .5; } }
      vec3 al = mix(side, st, path); diffuseColor.rgb = al; gN = normalize(vec3(sl.x, 1., sl.y)); vec2 lp = vec2(ax - 4.2, mod(S, 12.) - 6.); gE = al * lamp * exp(-dot(lp, lp) * .13) * (.25 + .75 * smoothstep(-46., -10., vW.z)) * 2.1;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gE;'); };
  const o = new T.Mesh(new T.PlaneGeometry(90, 210, 1, 84).rotateX(-Math.PI / 2), m); o.position.z = -42; o.receiveShadow = true; o.frustumCulled = false; o.u = u; return o;
}
