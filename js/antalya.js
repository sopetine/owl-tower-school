// Анталия: солнечный берег на всю восточную полосу мира (400 метров, замкнут в кольцо). Здесь рельеф, море, дороги и постройки.
// Сценарий и карта районов: tools/guide/plan-antalya.md. coast(z) = где кончается берег, TRAIL = ровные места и тропы [x1, z1, высота, x2, z2, высота, полуширина].
import { T, rnd, pick, clamp } from './core/engine.js';
import { env } from './core/assets.js';
import { GLOW, LEAF } from './core/fx.js';
import { near, nearZ, wrapZ, SZ, EZ } from './core/round.js';
const PI = Math.PI, soft = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
// Величина по районам: точки [z, значение] по кругу, между ними плавно
const ring = L => z => { z = wrapZ(z); let i = L.findIndex(p => p[0] > z); if (i < 0) i = L.length; const a = L[(i || L.length) - 1], b = L[i % L.length], za = i ? a[0] : a[0] - SZ, zb = i < L.length ? b[0] : b[0] + SZ; return a[1] + (b[1] - a[1]) * soft(za, zb, z); };
export const coast = ring([[-262, 281], [-236, 277], [-205, 284], [-178, 291], [-130, 294], [-92, 290], [-68, 283], [-52, 274], [-16, 274], [-4, 284], [8, 287], [50, 287], [60, 289], [84, 293], [108, 290]]);
const back = ring([[-262, 13], [-232, 15], [-200, 11], [-160, 10], [-120, 13], [-80, 9], [-60, 8], [-10, 8], [4, 8], [20, 11], [48, 11], [58, 5], [90, 5], [115, 9]]), wave = (x, z) => Math.sin(x * .29 + z * .19) * .5 + Math.sin(z * .37 - x * .13) * .5;
const seg = (x, z, a, b, c, d) => { const L = (c - a) ** 2 + (d - b) ** 2, t = L ? clamp(((x - a) * (c - a) + (z - b) * (d - b)) / L) : 0; return [Math.hypot(x - a - t * (c - a), z - b - t * (d - b)), t]; };
export const PEAK_A = [249, -234, 26], ISLE = [311, -226, 8], TOWN = 8, PLATE = 11;
export const TRAIL = [
  [268, -196, 1, 246, -204, 8, 2.2], [246, -204, 8, 264, -216, 14, 2.2], [264, -216, 14, 244, -223, 20, 2.2], [244, -223, 20, 249, -234, 26, 2.2], [249, -234, 26, 249, -234, 26, 7.5], [264, -216, 14, 264, -216, 14, 3.4], [246, -204, 8, 246, -204, 8, 3.4], // тропа на Тюнектепе
  [268, -16, 1, 256, -20, TOWN, 2.2], [268, -56, 1, 256, -52, TOWN, 2.2], [248, -36, TOWN, 248, -36, TOWN, 9], [248, -24, TOWN, 248, -48, TOWN, 6], // лестницы старого города
  [228, 0, 0, 262, 0, 1, 4.4], [262, 0, 1, 274, 0, 1, 4.4], // въезд с моста
  [252, 5, 1, 249, 19, PLATE, 2.4], [249, 19, PLATE, 264, 32, PLATE, 4]]; // подъём на плато
export const SEA_Y = -.35;
export const ANTALYA = {
  id: 'antalya', name: 'Анталия', box: [229, -300, 326, 150],
  h(x, z) {
    const c = coast(z), d = c - x, W = wave(x, z); let h;
    if (d < 0) { h = -.5 - 1.4 * soft(0, 6, -d) - 6 * soft(7, 24, -d) + W * .7 * soft(8, 18, -d); const q = Math.hypot(x - ISLE[0], z - ISLE[1]); h = Math.max(h, -7 + 12.5 * (1 - soft(2.5, 13, q)) + W * .3); }
    else { h = -.5 + 1.5 * soft(0, 11, d); const m = back(z); h += (m - 1) * soft(264, 246, x + W * 3) + W * .8 * soft(258, 246, x); }
    // Плато Дюдена и старый город стоят на скалах
    const pl = soft(9, 14, z) * soft(56, 51, z), tw = soft(-7, -11, z) * soft(-63, -59, z); if (d > 0) { if (pl) h += (PLATE + W * .2 - h) * pl * soft(0, 2.2, d) * soft(232, 238, x); if (tw) h += (TOWN - h) * tw * soft(264.5, 262, x); }
    { const r = Math.hypot(x - PEAK_A[0], (z - PEAK_A[1]) * .9); if (d > 0) h = Math.max(h, 1 + 25 * (1 - soft(6, 31, r)) * soft(9, 17, d) + W * soft(8, 14, r) * soft(9, 17, d)); }
    let a = 0, b = 0, w = 0; for (const [x0, z0, h0, x1, z1, h1, r] of TRAIL) { const [e, t] = seg(x, z, x0, z0, x1, z1), k = 1 - soft(r, r + 2.6, e); if (k > 0) { const q = k * k / (e + .6); a += (h0 + (h1 - h0) * t) * q; b += q; w = Math.max(w, k); } } if (b) h += (a / b - h) * w;
    if (d > 0) h *= soft(4, 9, Math.abs(z - 62.4)) * .999 + .001; return h; // ущелье поезда
  },
  hue(x, z, c) {
    const d = coast(z) - x, h = this.h(x, z), W = wave(x * 2.3, z * 2.1), sand = soft(58, 74, z), set = (n, k) => c.lerp(C[n], clamp(k));
    if (d < 0) { c.copy(C.seabed); set('deep', soft(10, 26, -d)); set('weed', soft(.2, .7, W) * soft(5, 12, -d) * .8); if (h > -1) set('sand', 1); if (h > .8) set('pine', soft(.8, 2, h)); }
    else { c.copy(C.pebble); set('sand', sand + soft(-228, -250, z) * .6); set('wet', soft(3, .5, d)); set('grass', soft(262, 256, x) + soft(2, 5, h) * .9); set('pine', soft(4, 9, h + W * 2) * .85); set('rock', soft(13, 21, h + W * 2)); if (z > 9 && z < 56) set('grass', soft(8, 11, h)); if (z < -8 && z > -62) set('stone', soft(6, 8, h)); }
    c.multiplyScalar(.93 + W * .07);
  },
  air: { fog: '#a8d8f0', far: 150, up: '#d8f0ff', low: '#c8b890', k: 1.08, mk: 1.75, moon: '#fff0cc', sky: ['#2a7ad8', '#6ab8f0', '#d8f0fa', 0] },
  motes(S, at, n) { if (n(4)) S.add(...at(.4, 4), { color: '#fff8d8', kind: GLOW, size: rnd(.1, .2), life: 3, vx: rnd(.2, .8), vy: rnd(-.1, .3) }); if (n(1)) S.add(...at(2, 6), { color: pick(['#ff7ab8', '#ffb0d8', '#ffffff']), solid: 1, kind: LEAF, size: .2, life: 4, vy: -.6, vx: rnd(.4, 1.2), spin: 2 }); },
  decks: [[277, -47, 296, -47, 3, 0], [277, -21, 292, -21, 3, 0], [289.5, 8, 289.5, 54, 3.4, .001], [287, -120, 303, -120, 3, 0], [287, 92, 300, 92, 3, 0]],
  roads: [], squares: [],
  places: [['ahar', 'Старая гавань', 248, -36, 18, [262, 0], '#e87a4a'], ['adud', 'Водопад Дюден', 270, 30, 18, [264, 32], '#3ac0e0'], ['alar', 'Песчаный берег', 278, 96, 20, [272, 92], '#f0c050'], ['akon', 'Залив Коньяалты', 278, -126, 24, [272, -120], '#3a9af0'], ['atun', 'Гора Тюнектепе', 249, -234, 20, [268, -196], '#6ab04a']].map(([id, name, x, z, r, at, c]) => ({ id, name, x, z, r, at, c })),
  // Море и берег на большой карте
  chart({ g, X, U }) { g.fillStyle = '#3aa8e0'; g.beginPath(); for (let z = -268; z <= 118; z += 4) g.lineTo(X(coast(z)), X(z)); g.lineTo(X(325), X(118)); g.lineTo(X(325), X(-268)); g.closePath(); g.fill(); g.fillStyle = '#8ab85a'; g.beginPath(); g.arc(X(ISLE[0]), X(ISLE[1]), 7 * U, 0, 7); g.fill(); }
};
const C = Object.fromEntries(Object.entries({ pebble: '#d8d0c0', sand: '#f8dc9c', wet: '#a89878', grass: '#9ac85a', pine: '#5a9048', rock: '#c8b8a4', stone: '#e8d8b8', seabed: '#e8dcb0', deep: '#6a9aa8', weed: '#4a8a6a' }).map(([k, v]) => [k, new T.Color(v)]));

// ——— Море: одна плоскость вокруг героя. Глубину берёт из рельефа: мелко = бирюза и пена, глубоко = синева
const seaMat = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { t: env.t, n: env.nz, tH: env.hill, uBend: env.bend, fogC: { value: new T.Color('#a8d8f0') } },
  vertexShader: `varying vec3 w; uniform float t; uniform vec2 uBend; void main(){ vec4 p = modelMatrix * vec4(position, 1.); p.y += sin(p.x * .35 + t * 1.1) * .07 + sin(p.z * .27 - t * .9 + p.x * .1) * .08; w = p.xyz; vec4 m = viewMatrix * p; float bz = max(0., -m.z - 9.); m.xy += uBend * bz * bz; gl_Position = projectionMatrix * m; }`,
  fragmentShader: `varying vec3 w; uniform float t; uniform sampler2D n, tH; uniform vec3 fogC;
  void main(){ vec2 q = mod(w.xz + vec2(75., 275.), 400.); if (q.x < 300.) discard; float d = w.y - texture2D(tH, (q + .5) / 400.).a; if (d < -.05) discard; vec4 a = texture2D(n, w.xz * .06 + t * .012), b = texture2D(n, w.xz * .17 - t * .02 + a.rg * .1);
    vec3 V = normalize(cameraPosition - w), N = normalize(vec3((a.r - .5) * .7 + (b.r - .5) * .5, 1., (a.g - .5) * .7 + (b.g - .5) * .5)); float fr = pow(1. - max(dot(N, V), 0.), 3.), k = smoothstep(.1, 5., d);
    vec3 c = mix(vec3(.16, .78, .74), vec3(.01, .2, .5), k); c += (b.b - .45) * .14; c = mix(c, vec3(.6, .85, 1.), fr * .55); vec3 L = normalize(vec3(-.4, .6, -.6)); c += vec3(1.3, 1.2, .9) * pow(max(dot(reflect(-L, N), V), 0.), 90.);
    float ed = d + (b.g - .5) * .5, s = sin(d * 5. - t * 1.5 + a.b * 5.), f = smoothstep(.38, .08, ed) + smoothstep(.72, .95, s) * smoothstep(1.7, .3, d) * .7 + smoothstep(.71, .78, b.a * .5 + a.b * .5) * .3; c = mix(c, vec3(1.), clamp(f, 0., .95));
    c = mix(c, fogC, smoothstep(55., 150., distance(cameraPosition, w))); gl_FragColor = vec4(c, clamp(.5 + k * .42 + f * .5 + fr * .2, 0., .97)); }` });
export function shoreMap() { const a = new Float32Array(SZ); for (let i = 0; i < SZ; i++) a[i] = coast(EZ + i + .5) - 285; const t = new T.DataTexture(T.DataUtils ? Uint16Array.from(a, v => T.DataUtils.toHalfFloat(v)) : a, SZ, 1, T.RedFormat, T.HalfFloatType); t.wrapS = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; }
export function plantAntalya(Y) {
  const g = new T.PlaneGeometry(220, 220, 72, 72).rotateX(-PI / 2), o = Y.gulf = new T.Mesh(g, seaMat); o.frustumCulled = false; o.matrixAutoUpdate = false; o.visible = false; o.renderOrder = 2; Y.scene.add(o);
}
export function gulfStep(Y) { const f = Y.focus, o = Y.gulf; Y.land.u.tK.value ??= shoreMap(); o.visible = !Y.title && Math.abs(near(300, f.x) - f.x) < 125; if (o.visible) { o.position.set(Math.round(f.x / 3) * 3, SEA_Y, Math.round(f.z / 3) * 3); o.updateMatrix(); o.matrixWorldNeedsUpdate = true; } }
