// Анталия: солнечный берег на всю восточную полосу мира (400 метров, замкнут в кольцо). Здесь рельеф, море, дороги и постройки.
// Сценарий и карта районов: tools/guide/plan-antalya.md. coast(z) = где кончается берег, TRAIL = ровные места и тропы [x1, z1, высота, x2, z2, высота, полуширина].
import { hipTiles } from './core/architecture.js';
import { outcrop, bead, petal } from './core/forms.js';
import { bark, twig, foliage, spike, fronds, kelp, bloom } from './core/flora.js';
import { T, rnd, pick, clamp } from './core/engine.js';
import { mistMaterial, env, Batch, wallMat } from './core/assets.js';
import { clay, LOW } from './core/clay.js';
import { GLOW, LEAF } from './core/fx.js';
import { noise, near, nearZ, wrapZ, lift, deep, WET, SZ, EZ } from './core/round.js';
const PI = Math.PI, soft = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
// Величина по районам: точки [z, значение] по кругу, между ними плавно
const ring = L => z => { z = wrapZ(z); let i = L.findIndex(p => p[0] > z); if (i < 0) i = L.length; const a = L[(i || L.length) - 1], b = L[i % L.length], za = i ? a[0] : a[0] - SZ, zb = i < L.length ? b[0] : b[0] + SZ; return a[1] + (b[1] - a[1]) * soft(za, zb, z); };
export const coast = ring([[-262, 289], [-236, 288], [-205, 290], [-178, 291], [-130, 294], [-92, 290], [-68, 285], [-52, 282], [-16, 282], [-4, 285], [8, 287], [50, 287], [60, 289], [84, 293], [108, 290]]);
const back = ring([[-262, 13], [-232, 15], [-200, 11], [-160, 10], [-120, 13], [-80, 9], [-60, 8], [-10, 8], [4, 8], [20, 11], [48, 11], [58, 5], [90, 5], [115, 9]]), wave = (x, z) => Math.sin(x * .29 + z * .19) * .5 + Math.sin(z * .37 - x * .13) * .5;
const seg = (x, z, a, b, c, d) => { const L = (c - a) ** 2 + (d - b) ** 2, t = L ? clamp(((x - a) * (c - a) + (z - b) * (d - b)) / L) : 0; return [Math.hypot(x - a - t * (c - a), z - b - t * (d - b)), t]; };
// Дорожки набережной идут вдоль воды. lane(z) = на сколько метров они прижаты к морю: под скалой города и у серпантина, а у водопада выходят на настил
export const lane = ring([[-268, 0], [-108, 0], [-90, 13.5], [-10, 13.5], [6, 27], [64, 27], [84, 0], [118, 0]]);
export const RIVER = [[231, 34], [244, 33], [256, 28], [268, 24], [277, 24.6], [281.6, 28], [282.5, 31]], TERR = [232, 82, 256, 112];
const ledge = (h, s) => { if (h < 2) return h; const i = Math.floor(h / s); return (i + soft(.45, .92, h / s - i)) * s; }; // склон ступенями: полка и стенка
export const PEAK_A = [249, -234, 26], ISLE = [311, -226, 8], TOWN = 8, PLATE = 11;
// Серпантин: дорога змейкой со скалы к пляжу Коньяалты [x, z, высота]
export const SERP = [[247, -67, 9], [262, -70, 7.2], [264, -74, 6.2], [249, -78, 4.8], [247, -82, 4], [262, -86, 2.6], [263.4, -90, 1.8], [252, -94, 1.2], [262, -97.6, 1]];
export const TRAIL = [
  ...SERP.slice(1).map((b, i) => [...SERP[i], ...b, 2.4]), [244, -64, 9, 247, -64, 9, 3.4], [246, -58, TOWN, 245, -64, 9, 2], // смотровая над серпантином
  [268, -196, 1, 246, -204, 8, 2.2], [246, -204, 8, 257, -216, 14, 2.2], [257, -216, 14, 244, -223, 20, 2.2], [244, -223, 20, 249, -234, 26, 2.2], [249, -234, 26, 249, -234, 26, 7.5], [257, -216, 14, 257, -216, 14, 3], [246, -204, 8, 246, -204, 8, 3.4], // тропа на Тюнектепе
  ...[[-104, 36], [-122, 36], [-146, 36], [-170, 36], [-180, 36], [-190, 36]].map(([z, d]) => [coast(z) - d, z, 1, coast(z) - d, z, 1, 6.6]), // спортплощадки
  [268, -16, 1, 256, -20, TOWN, 2.2], [268, -56, 1, 256, -52, TOWN, 2.2], [248, -36, TOWN, 248, -36, TOWN, 9], [248, -24, TOWN, 248, -48, TOWN, 6], // лестницы старого города
  [238, -98, 10, 238, -186, 10, 4.6], [250, -94, 1.6, 245.4, -103, 7, 1.9], [245.4, -103, 7, 245, -112, 10, 1.9], [245, -112, 10, 245, -184, 10, 1.9], [245, -184, 10, 246, -204, 8, 1.9], // дома на террасе и горная тропа над заливом
  [228, 0, 0, 262, 0, 1, 4.4], [262, 0, 1, 274, 0, 1, 4.4], // въезд с моста
  [252, 5, 1, 249, 19, PLATE, 2.4], [249, 19, PLATE, 264, 32, PLATE, 4]]; // подъём на плато
export const SEA_Y = -.35;
export const ANTALYA = {
  id: 'antalya', name: 'Анталия', box: [229, -300, 342, 150],
  h(x, z) {
    const c = coast(z), d = c - x, W = wave(x, z); let h;
    if (d < 0) { h = SEA_Y + d * .16 - 5.6 * soft(8, 26, -d) + W * .7 * soft(9, 18, -d); const q = Math.hypot(x - ISLE[0], z - ISLE[1]); h = Math.max(h, -7 + 12.5 * (1 - soft(2.5, 13, q)) + W * .3); }
    else {
      h = SEA_Y + 1.35 * (1 - (1 - clamp(d / 12)) ** 2); const m = soft(258, 244, x), wild = soft(12, 20, z) + soft(-6, -14, z); // пологий пляж, за набережной хребет с уступами
      if (m) { const r = 1 - Math.abs(noise(x + 40, z, 15) * 2 - 1), g = 1 - Math.abs(noise(x, z + 90, 6) * 2 - 1); h += (back(z) - 1) * soft(264, 246, x + W * 3) + m * wild * (r * r * 10 + g * 3); h += (ledge(h, 3.4) - h) * m; }
    }
    // Плато Дюдена и старый город стоят на скалах. По плато течёт река, у водопада скала расступается бухтой
    const pl = soft(9, 14, z) * soft(56, 51, z), tw = soft(-7, -11, z) * soft(-63, -59, z); if (d > 0) { if (pl) { h += (PLATE + W * .2 - h) * pl * soft(0, 2.2, d) * soft(232, 238, x); const e = Math.min(...RIVER.slice(1).map((b, i) => seg(x, z, ...RIVER[i], ...b)[0])); h -= 1.5 * soft(4, 2.2, e) * pl; } if (tw) h += (TOWN - h) * tw * soft(264.5, 262, x); }
    { const v = soft(272.4, 274, x) * soft(30.4, 31.8, z) * soft(61, 57, z); if (v && d > -2) h += (.8 - 3.2 * soft(277, 285, x) - h) * v; }
    { const r = Math.hypot(x - PEAK_A[0], (z - PEAK_A[1]) * .9); if (d > 0 && r < 34) { const u = 1 + 25 * (1 - soft(6, 31, r)) * soft(28.5, 35, d) + W * 1.6 * soft(8, 14, r) * soft(28.5, 35, d); h = Math.max(h, u + (ledge(u, 4.2) - u) * soft(7, 11, r)); } }
    // Белые террасы: ступени с тёплой водой
    { const [a, b, e, f] = TERR, k = soft(a, a + 3, x) * soft(b, b + 3, z) * soft(f, f - 3, z) * soft(268, 264, x); if (k) { const L = Math.max(0, (e - x) / 3.6 + Math.sin(z * .42) * .22), i = Math.floor(L); h += (1 + 1.25 * (i + soft(.72, 1, L - i)) - h) * k; } }
    let a = 0, b = 0, w = 0; for (const [x0, z0, h0, x1, z1, h1, r] of TRAIL) { const [e, t] = seg(x, z, x0, z0, x1, z1), k = 1 - soft(r, r + 2.6, e); if (k > 0) { const q = k * k / (e + .6); a += (h0 + (h1 - h0) * t) * q; b += q; w = Math.max(w, k); } } if (b) h += (a / b - h) * w;
    if (d > 0) h *= soft(4, 9, Math.abs(z - 62.4)) * .999 + .001; return h; // ущелье поезда
  },
  hue(x, z, c) {
    const d = coast(z) - x, h = this.h(x, z), W = wave(x * 2.3, z * 2.1), sand = soft(58, 74, z), set = (n, k) => c.lerp(C[n], clamp(k));
    if (d < 0) { c.copy(C.seabed); set('deep', soft(10, 26, -d)); set('weed', soft(.2, .7, W) * soft(5, 12, -d) * .8); if (h > -1) set('sand', 1); if (h > .8) set('pine', soft(.8, 2, h)); }
    else if (x > TERR[0] + 1 && x < TERR[2] && z > TERR[1] + 1.5 && z < TERR[3] - 1.5) { c.setRGB(1, 1, 1); return; }
    else { c.copy(C.pebble); set('sand', sand + soft(-228, -250, z) * .6); set('wet', soft(3, .5, d)); set('grass', soft(262, 256, x) + soft(2, 5, h) * .9); set('pine', soft(4, 9, h + W * 2) * .85); set('rock', soft(13, 21, h + W * 2)); if (z > 9 && z < 56) set('grass', soft(8, 11, h)); if (z < -8 && z > -62) set('stone', soft(6, 8, h)); }
    c.multiplyScalar(.93 + W * .07);
  },
  air: { fog: '#a8d8f0', far: 150, up: '#d8f0ff', low: '#c8b890', k: .98, mk: 1.5, moon: '#fff0cc', sky: ['#2a7ad8', '#6ab8f0', '#d8f0fa', 0] },
  motes(S, at, n) { if (n(4)) S.add(...at(.4, 4), { color: '#fff8d8', kind: GLOW, size: rnd(.1, .2), life: 3, vx: rnd(.2, .8), vy: rnd(-.1, .3) }); if (n(1)) S.add(...at(2, 6), { color: pick(['#ff7ab8', '#ffb0d8', '#ffffff']), solid: 1, kind: LEAF, size: .2, life: 4, vy: -.6, vx: rnd(.4, 1.2), spin: 2 }); },
  decks: [[280, -47, 296, -47, 3, .001], [279, -21, 292, -21, 3, .001], [282.4, 1, 296, 1, 7, .001], [293, 4.5, 293, 67, 6, .001], [287.6, 70, 296, 70, 6, .001], [279, 47, 290, 47, 3, .001], [287, -120, 303, -120, 3, .001], [287, 92, 300, 92, 3, .001]],
  roads: SERP.slice(1).map((b, i) => [SERP[i][0], SERP[i][1], b[0], b[1], 3.2]), squares: [],
  places: [['ahar', 'Старая гавань', 248, -36, 18, [262, 0], '#e87a4a'], ['adud', 'Водопад Дюден', 270, 30, 18, [264, 32], '#3ac0e0'], ['alar', 'Песчаный берег', 278, 96, 20, [272, 92], '#f0c050'], ['akon', 'Залив Коньяалты', 278, -126, 24, [272, -120], '#3a9af0'], ['abich', 'Бич-парк', 281, -104, 15, [276, -100], '#ffa03a'], ['aserp', 'Серпантин', 255, -80, 13, [247, -64], '#8a94a8'], ['atun', 'Гора Тюнектепе', 249, -234, 20, [268, -196], '#6ab04a']].map(([id, name, x, z, r, at, c]) => ({ id, name, x, z, r, at, c })),
  // Море и берег на большой карте
  chart({ g, X, U }) { g.fillStyle = '#3aa8e0'; g.beginPath(); for (let z = -268; z <= 118; z += 4) g.lineTo(X(coast(z)), X(z)); g.lineTo(X(341), X(118)); g.lineTo(X(341), X(-268)); g.closePath(); g.fill(); g.fillStyle = '#8ab85a'; g.beginPath(); g.arc(X(ISLE[0]), X(ISLE[1]), 7 * U, 0, 7); g.fill(); }
};
const C = Object.fromEntries(Object.entries({ pebble: '#d8d0c0', sand: '#f8dc9c', wet: '#a89878', grass: '#8cb452', pine: '#5a8a46', rock: '#d0c4b0', stone: '#e8d8b8', seabed: '#e8dcb0', deep: '#6a9aa8', weed: '#4a8a6a' }).map(([k, v]) => [k, new T.Color(v)]));

// ——— Море: одна плоскость вокруг героя. Глубину берёт из рельефа: мелко = бирюза и пена, глубоко = синева
// Две последние волны на самой поверхности воды. Старшая затихает, пока растёт новая.
const wakeA = new T.Vector4(0, 0, -10, 0), wakeB = wakeA.clone();
export function ripple(p, strength) {
  wakeB.copy(wakeA);
  wakeA.set(p.x, p.z, env.t.value, strength);
}
const seaMat = mistMaterial({ transparent: true, side: T.DoubleSide, uniforms: { wakeA: { value: wakeA }, wakeB: { value: wakeB }, t: env.t, n: env.nz, tH: { value: null }, uBend: env.bend, fogC: { value: new T.Color('#a8d8f0') }, lakeLight: { value: new T.Color('#e0f0ff') }, dusk: {value:0} },
  vertexShader: `varying vec3 w; uniform float t; uniform vec2 uBend; void main(){ vec4 p = modelMatrix * vec4(position, 1.); p.y += sin(p.x * .35 + t * 1.1) * .07 + sin(p.z * (17. * 6.2831853 / 400.) - t * .9 + p.x * .1) * .08; w = p.xyz; vec4 m = viewMatrix * p; float bz = max(0., -m.z - 9.); m.xy += uBend * bz * bz; gl_Position = projectionMatrix * m; }`,
  fragmentShader: `varying vec3 w; uniform float t, dusk; uniform sampler2D n, tH; uniform vec3 fogC, lakeLight, skyLow, skyMid;
  uniform vec4 wakeA, wakeB;
  float wake(vec2 p, vec4 hit) {
    float age = t - hit.z;
    if (age < 0. || age > 1.25) return 0.;
    vec2 r = abs(p - hit.xy);
    r.y = min(r.y, 400. - r.y);
    float d2 = dot(r, r);
    if (d2 > 16.) return 0.;
    float d = sqrt(d2) - .24 - age * (1.35 + hit.w);
    float front = 1. - smoothstep(.022, .12, abs(d));
    float back = 1. - smoothstep(.02, .105, abs(d + .32));
    return (front + back * .55) * hit.w * (1. - smoothstep(.08, 1.25, age));
  }
  void main(){
    vec2 q = mod(w.xz + vec2(75., 275.), vec2(810., 400.));
    float x = q.x - 75.;
    if (x < 230. || x > 471. || (x > 342. && x < 355.)) discard;
    float d = w.y - texture2D(tH, (q + .5) / vec2(810., 400.)).a;
    if (d < -.02) discard;
    float lake = step(350., x);
    vec4 a = texture2D(n, w.xz * .045 + t * vec2(.009, .012));
    vec4 b = texture2D(n, w.xz * .15 - t * vec2(.022, .016) + a.rg * .08);
    vec4 e = texture2D(n, w.xz * .42 + t * vec2(-.03, .04));
    vec3 V = normalize(cameraPosition - w);
    vec2 slope = ((a.rg + b.rg - 1.) * .53 + (e.rg - .5) * .23) * (1. - .48 * lake);
    vec3 N = normalize(vec3(slope.x, 1., slope.y));
    float fr = pow(1. - clamp(dot(N, V), 0., 1.), 4.);
    // На мели видно дно, у свала цвет воды быстро меняется.
    vec3 shallows = mix(vec3(.12,.76,.68), vec3(.18,.52,.43), lake);
    vec3 deep = mix(vec3(.012,.115,.355), vec3(.025,.135,.205), lake);
    vec3 c = mix(shallows, vec3(.025,.435,.615), smoothstep(.1, 1.8, d) * (1. - .72 * lake));
    c = mix(c, deep, smoothstep(.95, 6.2 - 2. * lake, d + .32 * (a.g - .5)));
    c *= .85 + b.b * .31;
    vec3 sky = mix(skyMid, skyLow, smoothstep(.06, .86, 1. - V.y + slope.y));
    c = mix(c, sky, .08 + .58 * fr);
    float sp = max(dot(reflect(normalize(vec3(.4, -.6, .6)), N), V), 0.);
    c += vec3(1.2,1.1,.85) * (pow(sp, 180.) * .32 + smoothstep(.75,.9,e.b) * pow(sp, 24.) * .56);
    // На пляже прибой движется к берегу. В озере остаётся узкая рябь.
    float phase = d * 4.6 + t * 1.35 + a.b * 4.4;
    float lace = smoothstep(.36,.67, b.g * .65 + e.b * .35);
    float edge = 1. - smoothstep(.015, .17, d + .09 * (b.b - .5));
    float wave = smoothstep(.53, .985, sin(phase)) * (1. - smoothstep(.16, 1.54, d));
    float foam = (edge * (.45 + .48 * lace) + wave * (.1 + .64 * lace)) * (1. - .8 * lake);
    vec2 pos = q - vec2(75., 275.);
    foam += .72 * (wake(pos, wakeA) + wake(pos, wakeB)) * smoothstep(0., .12, d);
    c = mix(c, vec3(.91,1.,.99), min(foam, .95));
    if (lake > .5) {
      float path = 1. - smoothstep(.04,.42,abs(V.x + .13 + N.x*.42));
      c *= .47 + .63 * lakeLight;
      c += vec3(1.,.51,.16)*dusk*path*path*(.15+.9*smoothstep(.5,.74,b.b));
      c += vec3(.83,.97,1.)*smoothstep(.79,.93,e.g)*smoothstep(.58,.8,b.g)*.76;
    }
    c = mix(c, mix(fogC,lakeLight,lake), smoothstep(55., 150., distance(cameraPosition, w)));
    gl_FragColor = vec4(c, min(.97, .22 + .73 * smoothstep(0., 2.45, d) + foam * .79 + fr * .42));
  }` });
export function shoreMap() { const a = new Uint16Array(SZ * 2), F = T.DataUtils.toHalfFloat; for (let i = 0; i < SZ; i++) { a[i * 2] = F(coast(EZ + i + .5) - 285); a[i * 2 + 1] = F(lane(EZ + i + .5)); } const t = new T.DataTexture(a, SZ, 1, T.RGFormat, T.HalfFloatType); t.wrapS = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; }
// ——— Постройки. Образцы: фото набережной Коньяалты (белые беседки, ряды пальм, деревянные бары, велосипеды у перил)
const Q = PI / 2, LR = [-1, 1], WHITE = ['#c8c8c4', '#ffffff'], WOOD = ['#8a5a34', '#d8a870'], IRON = ['#2a3038', '#6a7480'], ROCK = ['#a08468', '#e8d4b4'], TILE = ['#a83a22', '#f0805a'], GREEN = ['#2a6a34', '#8ac85a'], GLASS = ['#4a90b8', '#c8f0ff'], RAIN = ['#ff5a6a', '#ffa03a', '#ffe04a', '#4ad08a', '#3ab0ff', '#8a7aff', '#ff7ad0'];
const round = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / n * PI * 2)).flat(), line = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / (n - 1))).flat();
const palm = h => [...line(5, (i, k) => [['tube', i % 2 ? ['#7a5a3a', '#b89468'] : ['#8a6844', '#c8a478'], k * k * .5, (k * .8 + .1) * h, 0, [.2 - k * .06, h * .24, .2 - k * .06], [0, 0, -k * .16]]]), ...fronds(h - .045, 9, 2.047, ['#236039', '#91c851'], .941).map(p => (p[2] = .5, p)),
  ...round(3, (i, a) => [[bead, ['#804422', '#e2a653'], .5 + .205 * Math.cos(a), h - .176, .205 * Math.sin(a), [.155, .208, .167]]])];
const slats = (w, d, y) => [...LR.flatMap(s => LR.map(e => ['slab', WHITE, s * w / 2, y / 2, e * d / 2, [.2, y, .2]])), ...LR.map(s => ['slab', WHITE, s * w / 2, y, 0, [.24, .26, d + .24]]), ...LR.map(s => ['slab', WHITE, 0, y, s * d / 2, [w, .26, .24]]), ...line(6, (i, k) => [['slab', ['#6a7078', '#b8bcc0'], 0, y + .04, (k - .5) * (d - .5), [w, .06, .16]]])], bench = (x, z) => [['slab', WOOD, x, .42, z, [1.7, .12, .55]], ...LR.map(s => ['slab', WHITE, x + s * .6, .2, z, [.16, .4, .46]])];
const pergola = [...slats(3, 2.6, 2.7).map(p => [p[0], p[1], p[2] - 3, p[3], p[4], p[5]]), ...slats(3, 2.6, 2.35), ...slats(3, 2.6, 2.7).map(p => [p[0], p[1], p[2] + 3, p[3], p[4], p[5]]), ...bench(-3, 0), ...bench(3, 0)];
const lantern = [['disc', IRON, 0, .1, 0, [.24, .2, .24]], ...LR.map(s => ['slab', IRON, s * .1, 1.6, 0, [.05, 3.2, .05]]), ['slab', '#fff4d0', 0, 2.75, 0, [.14, .8, .1]]], rail = [...line(3, (i, k) => [['tube', WHITE, (k - .5) * 3, .5, 0, [.05, 1, .05]]]), ...[.45, .95].map(y => ['tube', WHITE, 0, y, 0, [.035, 3.1, .035], [0, 0, Q]])];
const bike = c => [...LR.map(s => ['thin', IRON, s * .5, .36, 0, [.33, .33, .8]]), ['tube', c, .08, .56, 0, [.035, .7, .035], [0, 0, 1.2]], ['tube', c, -.2, .55, 0, [.035, .5, .035], [0, 0, -.5]], ['tube', c, .42, .62, 0, [.035, .66, .035], [0, 0, .25]], ['slab', IRON, -.28, .84, 0, [.26, .06, .13]], ['tube', IRON, .34, .96, 0, [.025, .44, .025], [Q, 0, 0]]];
const lounger = c => [['slab', WHITE, 0, .28, .1, [.62, .08, 1.3]], ['slab', c, 0, .35, .1, [.54, .07, 1.24]], ['slab', c, 0, .56, -.72, [.54, .07, .66], [.7, 0, 0]], ...LR.flatMap(s => [-.4, .6].map(z => ['slab', WHITE, s * .24, .14, z, [.06, .28, .06]]))], brolly = c => [['tube', WOOD, 0, 1.1, 0, [.05, 2.2, .05]], ['pyr', c, 0, 2.3, 0, [1.35, .55, 1.35]], ['ball', '#ffffff', 0, 2.62, 0, .07]];
const bar = c => [['slab', WOOD, 0, .14, 0, [6.4, .28, 4.4]], ...LR.flatMap(s => LR.map(e => ['tube', WOOD, s * 2.9, 1.6, e * 1.9, [.1, 3, .1]])), ['pyr', ['#a87a3a', '#ecc880'], 0, 3.6, 0, [4.6, 1.6, 3.6]], ['slab', c, 0, .85, -.9, [4, 1.2, .8]], ['slab', WHITE, 0, 1.5, -.9, [4.3, .1, 1]], ...line(5, (i, k) => [['ball', [RAIN[i], '#ffffff'], (k - .5) * 3.2, 1.68, -.9, [.11, .18, .11]]]), ...line(4, (i, k) => [['disc', WOOD, (k - .5) * 3.4, .72, .3, [.24, .08, .24]], ['tube', IRON, (k - .5) * 3.4, .5, .3, [.04, .5, .04]]]), ...line(9, (i, k) => [['ball', RAIN[i % 7], (k - .5) * 5.8, 2.75 - Math.sin(k * PI) * .3, 1.95, .1]])];
const block = v => {
  const n = 4 + v % 3, w = 6 + v % 2 * 2, H = n * 1.7, accent = [['#398ba9', '#96deec'], ['#d67c37', '#ffce77'], ['#439881', '#96dbb1']][v % 3];
  const p = [['slab', WHITE, 0, H / 2 - 1.4, 0, [w, H + 2.8, 4.6]], ['slab', ['#d8c8b0', '#fff4e4'], 0, H + .1, 0, [w + .4, .24, 5]],
    ['tube', WHITE, w * .25, H + .6, -.8, [.5, .8, .5]], ['slab', IRON, -.9, H + .54, 0, [2.4, .12, 1.6], [.36, 0, 0]]];
  for (let i = 0; i < n; i++) {
    const y = i * 1.7;
    p.push(['slab', WHITE, 0, y + .5, 2.6, [w - .3, .12, 1]], ['slab', accent, 0, y + .8, 3.06, [w - .3, .5, .06]],
      ['slab', IRON, 0, y + 1.06, 3.06, [w - .3, .06, .08]]);
    for (let j = 0; j < 4; j++) p.push(['slab', GLASS, ((j + .5) / 4 - .5) * (w - .4), y + 1.1, 2.33, [w * .17, 1.1, .08]]);
    for (const s of LR) p.push(['slab', GLASS, s * w / 2, y + 1.18, -.35, [.12, .91, 1.88]], ['slab', WHITE, s * (w / 2 + .06), y + 1.18, -.35, [.1, .95, .12]]);
  }
  for (const s of LR) p.push(['slab', WHITE, s * (w / 2 - .25), H / 2, 2.98, [.2, H, .22]]);
  for (let j = 0; j < 11; j++) p.push(['slab', j % 2 ? WHITE : accent, (j - 5) * w / 11, H + .03, 2.66, [w / 11, .12, .88], [.32, 0, 0]]);
  return p;
};
const cube = v => {
  const w = 4.4 + v % 3 * .7, h = 3 + v % 2 * 1.5, blue = ['#1f5a8a', '#5ab0e0'];
  // Сохраняем радиус приземления прежней шестигранной крыши.
  const eaves = 2 * Math.max(3.3, w * .78 * Math.sin(PI / 3));
  const p = [['slab', ROCK, 0, -.6, 0, [w + .2, 2.4, 4.2]], ['slab', [['#d8ccb8', '#ffffff'], ['#e0b880', '#fff0d0'], ['#d8b8a8', '#ffece4']][v % 3], 0, h / 2 + .3, 0, [w, h, 4]],
    ['slab', WOOD, 0, h + .25, 0, [eaves - .25, .16, 5.1]], [hipTiles, TILE, 0, h + .3, 0, [eaves, 1.5, 5.4]],
    ['slab', WOOD, -.8, .97, 2.02, [1.16, 1.94, .1]], ['slab', blue, -.8, .9, 2.09, [.91, 1.8, .08]], [bead, '#ffce67', -.5, .95, 2.16, .07],
    ['slab', ROCK, -.8, .08, 2.26, [1.4, .16, .6]], ['slab', WOOD, .9, h - 1.08, 2.3, [1.7, .12, .7]]];
  for (const s of LR) {
    const x = s * w * .26;
    for (const e of LR) p.push(['slab', WOOD, s * (w / 2 + .36), h, e * 1.6, [1.05, .15, .16], [0, 0, s * .58]]);
    p.push(['slab', GLASS, x, h - .5, 2.02, [.78, .9, .08]], ['slab', WHITE, x, h - .5, 2.08, [.07, .94, .05]],
      ['slab', WOOD, x, h - 1, 2.08, [1.54, .1, .24]], ['slab', blue, s * w / 2, h - .55, .36, [.1, 1.2, 1.08]],
      ['slab', GLASS, s * (w / 2 + .06), h - .55, .36, [.06, 1, .9]]);
    for (const e of LR) p.push(['slab', blue, x + e * .57, h - .5, 2.1, [.29, .97, .08], [0, e * .3, 0]]);
  }
  for (let i = 0; i < 6; i++) {
    const x = w * .45 - Math.max(0, i - 3) * .35, y = .54 + i * (h - .52) / 5;
    p.push([bead, GREEN, x, y, 2.17, [.33, h * .15, .26]], [bead, i % 2 ? '#e83a9a' : '#ff7ac8', x - .1, y, 2.36, .2]);
  }
  return p;
};
const pine = [[bark, WOOD, 0, 1.54, 0, [.178, 3.28, .178]],
  ...round(4, (i, a) => [[twig, WOOD, Math.sin(a) * .48, 2.96, Math.cos(a) * .48, [.098, 1.52, .098], [.73, a, 0, 'YXZ']],
    [foliage, ['#235536', '#78b450'], Math.sin(a) * .77, 3.503 + i % 2 * .34, Math.cos(a) * .77, [.955, .634, .946]]]),
  [foliage, ['#347037', '#9dcd5c'], .086, 4.096, 0, [1.184, .704, 1.11]]];
const crag = [[outcrop, ['#705447', '#e8be8c'], 0, .6, 0, [1.7, 1.8, 1.4]], ['ico', ROCK, 1.2, .3, .5, [1, 1.1, .9]], ['ico', ['#8a7460', '#d8c4a8'], -1, .2, .5, .9],
  ['ico', ['#836649', '#ead2ab'], -.055, 1.54, .077, [1.234, .58, 1.035], [.1, .06, -.148]]];
const bush = [[foliage, GREEN, 0, .4, 0, [.9, .6, .8]], ...round(6, (i, a) => [[bloom, i % 2 ? '#ff5ab0' : '#ffb0dc', Math.sin(a) * .65, .6 + i % 3 * .12, Math.cos(a) * .6, [.18, .081, .18], [.51, a, 0, 'YXZ']]])];
const cypress = [[twig, WOOD, 0, .39, 0, [.144, .84, .144]], [spike, ['#13482f', '#4c944c'], 0, 2.81, 0, [.673, 2.74, .678]],
  ...round(4, (i, a) => [[spike, ['#12422d', '#469052'], .376 * Math.sin(a), 1.735 + .21 * i, .376 * Math.cos(a), [.308, 1.446, .294], [-.125, a, 0, 'YXZ']]])];
const olive = [[bark, ['#645343', '#b6a481'], -.046, .85, 0, [.207, 1.831, .207], [0, 0, .142]],
  ...round(5, (i, a) => [[twig, ['#746349', '#a88a72'], Math.sin(a) * .387 - .114, 1.665, Math.cos(a) * .387, [.093, 1.378, .093], [.757, a, 0, 'YXZ']],
    [foliage, i % 2 ? ['#466752', '#afc798'] : ['#526c44', '#c3d498'], Math.sin(a) * .8 - .1, 2 + i % 2 * .5, Math.cos(a) * .8, [.864, .6, .864]]])];
// Скальный зуб: пласты известняка друг на друге
const spire = line(6, (i, k) => [[i > 1 && i < 5 ? outcrop : 'ico', i % 2 ? ['#8a7a68', '#e0d0b8'] : ['#a08c74', '#f4e8d4'], Math.sin(i * 2.3) * .3, .4 + i * .95, Math.cos(i * 1.7) * .3, [1.7 - k * 1.2, .8, 1.5 - k], [i * .5, i * 1.3, 0]]]);
export const FREE = []; // [x, z, радиус]: места новых занятий, где ничего не растёт
const sail = c => [['pill', ['#7a4a2a', '#d89a5a'], 0, .3, 0, [2, 4.4, 1.1], [Q, 0, 0]], ['slab', WOOD, 0, .75, 0, [1.5, .1, 4.6]], ['tube', WOOD, 0, 3.4, .3, [.08, 5.6, .08]], ['tube', WOOD, 0, 1.4, -1, [.05, 3, .05], [Q, 0, 0]], ['pyr', c, 0, 3.4, -.8, [.06, 4, 1.4]], ['pyr', WHITE, 0, 3, 1.4, [.06, 3, 1]], ['slab', ['#e8404a', '#ff8a8a'], .2, 6.1, .3, [.5, .3, .03]]];
const pier = (L, w) => [...Array.from({ length: Math.round(L / .5) }, (_, i) => ['slab', i % 2 ? WOOD : ['#7a4e2c', '#c89864'], (i + .5) * .5 - L / 2, -.06, 0, [.46, .12, w]]), ...Array.from({ length: Math.ceil(L / 4) + 1 }, (_, i) => LR.map(s => ['tube', WOOD, Math.min(i * 4, L) - L / 2, -2, s * (w / 2 - .1), [.13, 4.6, .13]])).flat()];
const wave4 = 'vec4 m = modelViewMatrix * vec4(position, 1.); float bz = max(0., -m.z - 9.); m.xy += uBend * bz * bz; gl_Position = projectionMatrix * m;';
const fall = mistMaterial({ clearView: true, transparent: true, side: T.DoubleSide, depthWrite: false, uniforms: { t: env.t, n: env.nz, uBend: env.bend }, vertexShader: 'varying vec2 u; uniform vec2 uBend; void main(){ u = uv; ' + wave4 + ' }', fragmentShader: 'varying vec2 u; uniform float t; uniform sampler2D n; void main(){ float v = 1. - u.y, s = sqrt(max(v, 0.)); float a = texture2D(n, vec2(u.x * 1.6, s * .7 - t * .42)).b, b = texture2D(n, vec2(u.x * 5., s * .9 - t * .75)).r, e = texture2D(n, vec2(u.x * 12., s * 1.2 - t * 1.1)).g; float w = a * .5 + b * .35 + e * .3; vec3 c = mix(vec3(.12, .5, .68), vec3(.62, .9, .96), smoothstep(.3, .55, w)); c = mix(c, vec3(1.), smoothstep(.58, .82, w + v * .14 + smoothstep(.77, 1., v) * .19)); float ed = min(u.x, 1. - u.x) + (a - .5) * .16; gl_FragColor = vec4(c, smoothstep(.0, .09, ed) * (.62 + w * .5) * mix(1., smoothstep(.3, .5, w), v * .55)); }' });
const pool = mistMaterial({ clearView: true, transparent: true, depthWrite: false, uniforms: { t: env.t, n: env.nz, uBend: env.bend }, vertexShader: fall.vertexShader,
  fragmentShader: `varying vec2 u; uniform float t; uniform sampler2D n;
  void main(){
    vec2 p = u - .5;
    float r = length(p) * 2.;
    vec4 spray = texture2D(n, p * 1.6 / (r + .4) - t * .05);
    float ripple = smoothstep(.66, 1., sin(r * 24. - t * 5. + spray.b * 4.));
    float bubbles = smoothstep(.35,.71,spray.a * .45 + spray.b * .55);
    float mask = 1. - smoothstep(.19, 1., r + (spray.b - .5) * .48);
    gl_FragColor = vec4(mix(vec3(.51,.9,.95), vec3(1.), bubbles), mask * (.32 + ripple * .37 + bubbles * .31));
  }` });
const rainbow = mistMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: env.t, uBend: env.bend }, vertexShader: 'varying vec3 p; uniform vec2 uBend; void main(){ p = position; ' + wave4 + ' }', fragmentShader: 'varying vec3 p; uniform float t; void main(){ float k = (length(p.xy) - 5.2) / 1.6; vec3 c = clamp(abs(fract(k * .78 + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.); gl_FragColor = vec4(c * smoothstep(0., .2, k) * smoothstep(1., .8, k) * smoothstep(0., 2.5, p.y) * (.34 + .08 * sin(t * .8)), 1.); }' });
const brook = mistMaterial({ clearView: true, transparent: true, uniforms: { t: env.t, n: env.nz, uBend: env.bend }, vertexShader: fall.vertexShader, fragmentShader: 'varying vec2 u; uniform float t; uniform sampler2D n; void main(){ float a = texture2D(n, vec2(u.x * 3. - t * .12, u.y * .8)).b, b = texture2D(n, vec2(u.x * 9. - t * .3, u.y * 2. + a * .3)).r; vec3 c = mix(vec3(.05, .5, .58), vec3(.35, .85, .85), a); c = mix(c, vec3(1.), smoothstep(.62, .75, a * .5 + b * .5)); gl_FragColor = vec4(c, .9 * smoothstep(0., .06, u.y) * smoothstep(1., .94, u.y)); }' });
export const FALL = [282.5, 31.4], at = (z, d) => [coast(z) - d, z], BARS = [[-136, 13.4], [-178, 13], [76, 13]];
export function plantAntalya(Y, { lit }) {
  seaMat.uniforms.skyLow = Y.sky.material.uniforms.c;
  seaMat.uniforms.skyMid = Y.sky.material.uniforms.b;
  const sheet = new T.PlaneGeometry(220, 220, 72, 72).rotateX(-Q), o = Y.gulf = new T.Mesh(sheet, seaMat); o.frustumCulled = false; o.matrixAutoUpdate = false; o.visible = false; o.renderOrder = 2; Y.scene.add(o);
  const { F, scene: s, blobs } = Y, N = new Batch(wallMat, 20), M = new Batch(wallMat, 20), made = new Map(), g = (id, p) => { if (!made.has(id)) made.set(id, clay(p, LOW)); return made.get(id); }; let sd = 77; const R = (a = 0, b = 1) => a + (b - a) * ((sd = sd * 16807 % 2147483647) / 2147483647);
  const put = (B, geo, x, z, ry = 0, k = 1, dy = 0) => B.add(geo, x, lift(x, z) + dy, z, ry, k), post = (x, z, r) => { F.post(x, z, r); blobs.push([x, z, r * 1.8 + .4, .45]); }, box = (x, z, a, b, ry = 0) => { F.box(x, z, a, b, ry, 2); blobs.push([x, z, Math.max(a, b) * 1.5, .5]); };
  const town = z => z > -66 && z < 4, cliff = z => z > 4 && z < 60, hill = z => z < -192 && z > -262;
  // Набережная: пальмы в два ряда, фонари, беседки, перила, велосипеды, клумбы
  for (let i = 0; i < 66; i++) { const z = wrapZ(120 - i * 6); if (cliff(z) || hill(z) || z < 16 && z > -10) continue; const near = z > -108 && z < -9; if (!near && lane(z) > .5) continue; for (const d of near ? [16.4 - lane(z)] : [17.4, 23]) { const [x, q] = at(z + (d > 20 ? 3 : 0), d); Y.leaf.add(g('pl' + i % 3, palm(4.2 + i % 3 * .7)), x, lift(x, q), q, i * 2.4, 1, { sway: true }); post(x, q, .24); } const [lx, lz] = at(z + 1.6, 19.6 - lane(z)); if (town(z) || near && z > -98) { if (i % 2) { put(N, g('lan', lantern), lx, lz); F.post(lx, lz, .2); } continue; } if (i % 2) { put(N, g('lan', lantern), lx, lz); F.post(lx, lz, .2); } const full = z > -130 && z < -64 || z > -178 && z < -138; if (i % 5 === 2 && !full) { const [x, q] = at(z + 1.4, 30.6); put(N, g('per', pergola), x, q, Q); for (const e of [-3, 3]) F.box(x, q + e, .4, .9, 0, 1); } if (i % 5 === 4 && !full) for (let j = 0; j < 4; j++) { const [x, q] = at(z + j * .7, 29.6); put(N, g('bk' + j, bike([RAIN[j * 2 % 7], '#ffffff'])), x, q, .2); } if (i % 3 === 0 && !full) { const [x, q] = at(z + 3, 32); Y.leaf.add(g('bush', bush), x, lift(x, q), q, i, R(.9, 1.4), { sway: 'grass' }); } }
  // Пляж: шезлонги с зонтами и деревянные бары, дорожки из досок
  for (const [z0, n] of [[-146, 3], [-184, 3], [112, 4], [70, 2]]) for (let i = 0; i < n; i++) for (const d of [6.5, 9.6]) { const [x, z] = at(z0 - i * 3.4, d), c = [RAIN[(i + (d > 7 ? 3 : 0)) % 7], '#ffffff']; put(N, g('lo' + c[0], lounger(c)), x, z - .6, Q); put(N, g('lo' + c[0], lounger(c)), x, z + .6, Q); if (z0 !== -150) put(M, g('um' + c[0], brolly(c)), x - .5, z); F.box(x, z, .8, 1, 0, 1); }
  BARS.forEach(([z, d], i) => { const [x] = at(z, d); put(M, g('bar' + i, bar([RAIN[i * 2], '#ffffff'])), x, z, Q); F.box(x - .9, z, .5, 2, 0, 2); for (let k = 0; k < 14; k++) put(N, g('plank', [['slab', WOOD, 0, .03, 0, [.6, .08, 1.5]]]), coast(z + 4) - 1.4 - k * 1.05, z + 4); });
  // Белые дома за парком, сосны и камни на склонах
  for (const [i, [x, z]] of SERP.entries()) if (i) { const [a, b] = SERP[i - 1], L = Math.hypot(x - a, z - b), r = Math.atan2(x - a, z - b); for (let u = 1; u < L - .6; u += 1.5) for (const e of LR) { const X = a + (x - a) * u / L + Math.cos(r) * e * 1.9, Z = b + (z - b) * u / L - Math.sin(r) * e * 1.9; put(N, g('kerb' + (u % 3 > 1.4), [['slab', u % 3 > 1.4 ? ['#962435', '#ff5d4e'] : ['#abadc8', '#fffef4'], 0, .145, 0, [.24, .37, 1.4]], ['slab', '#ffe1a4', 0, .342, 0, [.202, .036, .161]]]), X, Z, r); } }
  put(M, g('per', pergola), 241.6, -64.4, Q); for (const z of [-62.6, -65.8]) { put(N, g('rail', rail), 249.6, z + 1.4, Q); }
  for (let i = 0; i < 12; i++) { const z = -100 - i * 7.6, x = 236 + i % 2 * 3.4; if (Math.abs(z + 150) < 3) continue; put(N, g('bl' + i % 6, block(i % 6)), x, z, Q); box(x, z, 2.8, 4.2); }
  for (let i = 0; i < 520; i++) { const z = R(-274, 124), x = R(231, coast(z) - 33), h = lift(x, z); if (x > TERR[0] - 1 && x < TERR[2] + 3 && z > TERR[1] - 1 && z < TERR[3] + 1 || FREE.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || z > 9 && z < 56 && RIVER.slice(1).some((b, i) => seg(x, z, ...RIVER[i], ...b)[0] < 4.4) || Math.abs(z - 62.4) < 9 || z < 13 && z > -7 || z > -62 && z < -10 || TRAIL.some(([a, b, , c, d, , r]) => seg(x, z, a, b, c, d)[0] < r + 1.4) || x < 243 && z < -70 && z > -188 || x > 252 && z < -98 && z > -112 || h < .4) continue; const steep = Math.abs(lift(x + 1, z) - lift(x - 1, z)) + Math.abs(lift(x, z + 1) - lift(x, z - 1)); if (steep > 2.4) { put(N, i % 3 ? g('crag', crag) : g('spire', spire), x, z, i, R(.7, 1.5), -.5); post(x, z, .9); } else { const v = i % 5; Y.leaf.add(v < 2 ? g('pine', pine) : v < 4 ? g('cyp', cypress) : g('oliv', olive), x, h, z, i, R(.8, 1.35), { sway: true }); post(x, z, .3); } }
  // Река по плато и водопад: падает лицом к зрителю в бухту, три струи, брызги и радуга
  { const L = new T.CatmullRomCurve3(RIVER.map(([x, z]) => new T.Vector3(x, 0, z))), n = 60, P = [], U = [], I = [], v = new T.Vector3(), e = new T.Vector3(); for (let i = 0; i <= n; i++) { L.getPoint(i / n, v); L.getTangent(i / n, e); const w = 3.5 - i / n * .3; for (const s of [-1, 1]) { P.push(v.x - e.z * w * s, PLATE - .35, v.z + e.x * w * s); U.push(i / n * 1.8, s * .5 + .5); } if (i < n) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3); } } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I);
    const m = (geo, mat, x, y, z) => { const q = new T.Mesh(geo, mat); q.position.set(x, y, z); q.matrixAutoUpdate = false; q.updateMatrix(); q.renderOrder = 3; s.add(q); return q; }, [fx, fz] = FALL, H = PLATE - .3 - SEA_Y; m(G, brook, 0, 0, 0);
    const sheet = (w, out, x0, seed) => { const g = new T.PlaneGeometry(1, 1, 14, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), k = .5 - p.getY(i); p.setXYZ(i, x0 + u * w * (1 + k * .25) + Math.sin(k * 5 + seed) * .12, -k * H, out * Math.sqrt(k) * 1.7 + Math.cos(u * PI) * .5 + Math.sin(u * 9 + seed) * .12); } return g; };
    m(sheet(6.4, 1, 0, 0), fall, fx, PLATE - .3, fz); m(sheet(2.6, 1.5, -1.6, 2), fall, fx, PLATE - .25, fz + .15); m(sheet(2, 1.4, 1.7, 4), fall, fx, PLATE - .25, fz + .15); m(sheet(1.1, .7, -4.6, 1), fall, fx, PLATE - .5, fz - .1);
    const bow = m(new T.RingGeometry(5.2, 6.8, 48, 1, 0, PI), rainbow, fx, SEA_Y, fz + 4.6); bow.renderOrder = 4; m(new T.CircleGeometry(4.6, 32).rotateX(-Q), pool, fx, SEA_Y + .12, fz + 2.6);
    for (let i = 0; i < 26; i++) { L.getPoint(i / 25 * .9, v); L.getTangent(i / 25 * .9, e); const s = i % 2 ? 1 : -1; put(N, g(i % 3 ? 'crag' : 'oliv', i % 3 ? crag : olive), v.x - e.z * 4.4 * s, v.z + e.x * 4.4 * s, i * 2, i % 3 ? R(.3, .55) : R(.5, .7)); }
    for (const [x, y, z, k] of [[-4, 10.2, .1, .9], [4.2, 10.2, .1, 1], [-3.4, 5, .5, .8], [3.8, 6, .4, .9], [3.9, 2, .8, 1.2], [-4.4, 1, .8, 1.3], [-2, -.3, 2.6, .7], [2.6, -.3, 3, .8], [-7, 0, 1.2, 1.2], [6.6, 0, 1, 1.1]]) N.add(g('crag', crag), fx + x, y, fz + z, x * 3, k);
    for (let i = 0; i < 5; i++) { const z = 12 + i * 4; N.add(g('crag', crag), coast(z) + .5, R(-1, 1), z, i, R(1.2, 2)); N.add(g('spire', spire), coast(z) - .6, R(3, 5), z, i * 3, R(.8, 1.3)); } }
  // Старый город: белые дома с красными крышами, стена, башня, ворота, парусники
  [[236, -14], [242, -13], [236, -22], [236, -30], [235, -42], [236, -50], [243, -57], [236, -58], [250, -58], [255, -42], [255, -29], [250, -13]].forEach(([x, z], i) => { const a = i > 8 && i < 11 ? -Q : i > 5 && i < 9 ? PI : i > 1 && i < 6 ? Q : 0; put(N, g('cu' + i % 6, cube(i % 6)), x, z, a); box(x, z, 2.5, 2.5); });
  for (let i = 0; i < 9; i++) { const z = -12 - i * 5.4; if (Math.abs(z + 36) < 3 || Math.abs(z + 18) < 4 || z < -52) continue; put(N, g('wall', [['slab', ROCK, 0, 0, 0, [5.5, 2, .9]], ...line(5, (j, k) => [['slab', ROCK, (k - .5) * 4.6, 1.3, 0, [.6, .7, .8]]])]), 261.6, z, Q); F.box(261.6, z, .5, 2.7, 0, 2); }
  put(M, g('tow', [['slab', ROCK, 0, 1, 0, [5, 4, 5]], ['tube', ['#a88860', '#f0dcb4'], 0, 4.6, 0, [2.1, 4.4, 2.1]], ['ring', ROCK, 0, 6.6, 0, [2.1, 2.1, .8], [Q, 0, 0]]]), 257, -54.6 + 40); box(257, -14.6, 2.5, 2.5);
  { const c = ['#c8c4bc', '#ffffff']; put(M, g('gate', [...[-3, -1, 1, 3].flatMap(x => [['slab', c, x, 1.7, 0, [.8, 3.4, 1.2]], ['tube', ['#b8b0a8', '#f8f4ec'], x, 1.9, .95, [.2, 3.6, .2]]]), ['slab', c, 0, 4.3, 0, [7.4, .9, 1.5]], ['slab', c, 0, 4.9, 0, [7.8, .3, 1.9]], ...[-2, 0, 2].map(x => ['ring', c, x, 3.3, 0, [.78, .78, 2.4]])]), 248, -26); for (const x of [-3, -1, 1, 3]) post(248 + x, -26, .45); }
  for (const [x, z, a, c] of [[285, -30, .3, 0], [290, -40, -.4, 4], [295, -28, 1, 2], [287, -54, .9, 5]]) { M.add(g('sail' + c, sail([RAIN[c], '#ffffff'])), x, SEA_Y - .1, z, a); F.box(x, z, 1, 2.2, a, 2); }
  // Причалы и мостки
  for (const [a, b, c, d, w] of ANTALYA.decks) { const L = Math.hypot(c - a, d - b); N.add(g('pr' + L + w, pier(L, w)), (a + c) / 2, 0, (b + d) / 2, a === c ? Q : 0); }
  // Канатка: опоры, трос и станции. Вершина: навес и труба
  { const [a, b] = CABIN, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), y0 = 5.4, y1 = PEAK_A[2] + 5.4; for (const [x, z] of CABIN) { put(M, g('mast', [['slab', WHITE, 0, 3, -1.2, [.4, 6.4, .4]], ['slab', ['#c83a3a', '#ff8a7a'], 0, 6, -.5, [2.6, .4, 2]], ['disc', IRON, 0, 5.7, 0, [.9, .16, .9]]]), x, z, Math.atan2(-dx, -dz)); F.post(x, z, .5); } N.add(g('rope', [['tube', IRON, 0, 0, 0, [.05, 1, .05], [Q, 0, 0]]]), (a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2, Math.atan2(dx, dz), 1, { rx: -Math.atan((y1 - y0) / L) }); const geo = clay([['tube', IRON, 0, 0, 0, [.05, Math.hypot(L, y1 - y0), .05], [Q, 0, 0]]], LOW); M.add(geo, (a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2, Math.atan2(dx, dz), 1, { rx: -Math.atan((y1 - y0) / L) }); }
  put(M, g('per', pergola), 245.4, -237, .6);
  // Стеклянный мостик над обрывом: сквозь щели между плитками видно море
  M.add(g('steklo', [...Array.from({ length: 11 }, (_, i) => ['slab', ['#8ae8ff', '#e8fcff'], i, 0, 0, [.72, .08, 1.7]]), ...[-1, 1].flatMap(s => [['tube', IRON, 5, -.08, s * .8, [.06, 11.6, .06], [0, 0, Q]], ['tube', '#ffffff', 5, 1.05, s * .9, [.04, 11.4, .04], [0, 0, Q]], ...[0, 2, 4, 6, 8, 10].map(i => ['tube', '#ffffff', i, .5, s * .9, [.04, 1.1, .04]])]), ['ring', ['#ffe07a', '#ffffff'], 10.6, .06, 0, [1.3, 1.3, .8], [Q, 0, 0]], ['disc', ['#8ae8ff', '#e8fcff'], 10.6, .02, 0, [1.25, .06, 1.25]]]), 255.6, lift(253, -236) + .1, -236);
  // Портал поезда и трос над гаванью
  for (const x of [235, 247]) M.add(g('port', [...round(13, (i, a) => a > PI * .62 && a < PI * 1.38 ? [] : [['ico', ROCK, 0, Math.cos(a) * 4.6 + 1.6, Math.sin(a) * 4.6, [1.7, 1.5, 1.5], [a, i, 0]]]), ['slab', ['#8a94a8', '#ffffff'], .9, 7.6, 0, [.3, .9, 3.4]]]), x, 0, 62.4);
  { const a = [282, 16], b = [271, -46], y0 = lift(...a) + 3.4, y1 = lift(...b) + 2.6, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); M.add(clay([['tube', IRON, 0, 0, 0, [.04, Math.hypot(L, y1 - y0), .04], [Q, 0, 0]]], LOW), (a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2, Math.atan2(dx, dz), 1, { rx: -Math.atan((y1 - y0) / L) }); put(M, g('stolb', [['tube', WOOD, 0, 1.4, 0, [.14, 2.8, .14]]]), b[0] - 1, b[1] - 1); }
  // Дно: кораллы, камни, водоросли, старый корабль
  for (let i = 0; i < 150; i++) { const z = R(-262, 118), x = coast(z) + R(9, 32); if (x > 323) continue; const y = deep(x, z), c = RAIN[i % 7]; if (y > -4) continue; N.add(g('co' + i % 14, i % 2 ? [...round(5, (j, a) => [[petal, [c, '#ffffff'], Math.sin(a) * .3, .55, Math.cos(a) * .3, [.151, .753, .448], [Math.cos(a) * .4, 0, -Math.sin(a) * .4]]]), ['ico', ROCK, 0, .1, 0, [.7, .4, .6]]] : [...round(6, (j, a) => [[kelp, ['#1f7a5a', '#8af09a'], Math.sin(a) * .3, 1 + j % 3 * .3, Math.cos(a) * .3, [.1, 1.1 + j % 3 * .3, .05], [.1, a, .12]]])]), x, y - .1, z, i, R(.8, 1.7)); }
  { const [x, z] = WRECK, y = deep(x, z); M.add(g('wreck', [['pill', ['#4a3424', '#9a7450'], 0, 1.2, 0, [4.4, 9, 3], [Q, 0, 0]], ['slab', ['#6a4a30', '#a8845a'], 0, 2.7, .4, [3.4, .2, 8.4]], ['slab', ['#5a4030', '#b08a60'], 0, 3.7, -3, [2.8, 2, 2.6]], ['tube', WOOD, .4, 5, 1.6, [.14, 5, .14], [0, 0, -.2]], ['slab', WOOD, .9, 6, 1.6, [2.6, .12, .12], [0, 0, -.2]], ...LR.flatMap(e => line(5, (i, k) => [['ring', ['#a8803a', '#f0d08a'], e * 2.2, 1.6, (k - .5) * 6, [.32, .32, .7], [0, Q, 0]]]))]), x, y - .5, z, .5, 1, { rz: .16 }); F.box(x, z, 2.2, 5, .5, 2); }
  N.build(s, { cast: false }); M.build(s); void lit;
}
export const CABIN = [[263, -187], [251.4, -228.6]], WRECK = [313, -92];
export function gulfStep(Y) {
  const f = Y.focus, o = Y.gulf;
  if (!Y.land.u.tK.value) {
    Y.land.u.tK.value = shoreMap();
    // Берём настоящее дно, а не высоту, на которой держится пловец.
    o.material.uniforms.tH = Y.land.u.tH;
  }
  o.visible = !Y.title && WET.y > -2 && (Math.abs(near(300, f.x) - f.x) < 125 || Math.abs(near(408, f.x) - f.x) < 90); if (o.visible) { o.position.set(Math.round(f.x / 3) * 3, SEA_Y, Math.round(f.z / 3) * 3); o.updateMatrix(); o.matrixWorldNeedsUpdate = true; } }
