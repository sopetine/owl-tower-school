// Модели и материалы. Всё неподвижное склеивается в несколько кусков, свет фонарей и снег добавляет материал.
import { T } from './engine.js';
import { clay, LOW } from './clay.js';
import { profile } from './forms.js';
import { twig } from './flora.js';
import { GLTFLoader } from '../../lib/loaders/GLTFLoader.js';
import { near, nearZ } from './round.js';
// Модели лежат сжатыми (.gz), распаковывает их сам браузер
export const unzip = async u => { const r = await fetch(u + '.gz'); if (!r.ok) throw new Error(`${u}: ${r.status}`); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
export const loadGLB = async u => new GLTFLoader().parseAsync(await unzip(u), '');
// see = где на экране герой: ели перед ним становятся прозрачными; nz = шум для фактуры, lm = карта света двора (её видят все предметы), ls = 1 / размер карты по x и z, 0 = карты нет; hill = высоты холмов (hs = 1, когда они есть), up = высота земли под героем
// Вода, лучи и световые вывески исчезают вместе с поверхностью под ними.
export function mistMaterial({ clearView = false, ...options }) {
  const uniforms = { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...options.uniforms };
  if (clearView) uniforms.uSee = env.see;
  const fragmentShader = `uniform float fogNear, fogFar;
    ${clearView ? 'uniform vec4 uSee;' : ''}
    #define main paintSurface
    ${options.fragmentShader}
    #undef main
    void main() {
      float haze = smoothstep(fogNear, fogFar, 1. / gl_FragCoord.w);
      if (haze >= 1.) discard;
      paintSurface();
      gl_FragColor.a *= 1. - haze;
      ${clearView ? `if (uSee.w > 0. && 1. / gl_FragCoord.w < uSee.z - 1.) {
        float r = length(gl_FragCoord.xy - uSee.xy) / uSee.w;
        gl_FragColor.a *= mix(.05, 1., smoothstep(.48, 1.22, r));
      }` : ''}
    }`;
  return new T.ShaderMaterial({ ...options, uniforms, fragmentShader, fog: true });
}
export const env = { mist: { value: new T.Vector4() }, t: { value: 0 }, snow: { value: 1 }, rim: { value: new T.Color('#9fb4ff') }, nz: { value: null }, lm: { value: null }, ls: { value: new T.Vector2() }, hill: { value: null }, hs: { value: 0 }, up: { value: 0 }, see: { value: new T.Vector4() }, me: { value: new T.Vector3() }, foot: { value: null }, bend: { value: new T.Vector2() } };
// Изгиб мира (игра-бег): чем дальше вещь, тем сильнее её уводит по bend. В остальных сценах bend = 0
export const BEND = '#include <project_vertex>\n float bz = max(0., -mvPosition.z - 9.); mvPosition.xy += uBend * bz * bz; gl_Position = projectionMatrix * mvPosition;', bend = m => { m.onBeforeCompile = s => { s.uniforms.uBend = env.bend; s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', BEND); }; return m; };

export const parts = {}; // имя детали → { p, n, c, i, at }
export async function loadPack(url) {
  const b = await unzip(url), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  for (const [k, h] of Object.entries(head)) {
    let o = 4 + n + h.o; const take = (A, len) => { const a = new A(b, o, len); o += Math.ceil(a.byteLength / 4) * 4; return a; }, q = take(Int16Array, h.v * 3), p = new Float32Array(h.v * 3);
    for (let i = 0; i < p.length; i++) p[i] = h.lo[i % 3] + (q[i] + 32768) / 65535 * h.sc[i % 3];
    parts[k] = { p, n: Float32Array.from(take(Int8Array, h.v * 3), x => x / 127), c: take(Uint8Array, h.v * 4), i: take(Uint16Array, h.i), at: h.at };
  }
}
// Поникающие лапы, короткие верхние ветви и тёмная сердцевина.
// Оставляем прежний габарит дерева для прыжков и просвета камеры.
function pine(g, layers) {
  g.computeBoundingBox();
  const box = g.boundingBox, h = box.max.y, r = Math.max(box.max.x, -box.min.x);
  const tips = layers === 3 ? 14 : 12, trunk = h * .4;
  const list = [[twig, ['#442622', '#af6942'], 0, (trunk + box.min.y) / 2, 0, [r * .105, trunk - box.min.y, r * .105]]];
  for (let j = 0; j < layers; j++) {
    const f = j / (layers - 1), w = r * (1 - .59 * f), y = h * (.15 + f * .52);
    const bough = profile([[.09, 0], [0, 1], [.36, .65], [1, 0]], tips, (q, i, k, a) => {
      if (k !== 1 && k !== 2) return;
      const l = (i % 2 ? .69 : 1) * (.94 + .06 * Math.sin(3 * a + j));
      const twist = .072 * Math.sin(a * 5 + j);
      q[0] *= l + twist; q[2] *= l - twist; q[1] += (i % 2 ? .18 : .025 * Math.cos(2 * a + j)) * (k === 1 ? 1 : .42);
    });
    list.push([bough, [j ? '#0d433e' : '#0c3436', j === layers - 1 ? '#8ebb75' : j % 2 ? '#499770' : '#377f63'], 0, y, 0, [w, h * (.39 - .06 * f), w], [0, j * 2.4, 0]]);
  }
  const tree = clay(list, LOW); tree.boundingBox = box.clone(); return tree;
}
// У фонаря оставляем прежнюю точку свечения, у камней — верхнюю грань для прыжков.
function lantern() {
  const iron = ['#392a40', '#68576c'], gold = ['#ae6424', '#ffcf72'];
  return clay([[profile([[0, 0], [0, .19], [.22, .187], [.38, .094], [2.65, .07], [3.12, .104], [3.3, 0]], 8), iron],
    ['slab', iron, 0, 3.011, .633, [.142, .132, 1.432]],
    ['slab', gold, 0, 2.713, .32, [.067, .872, .064], [.785, 0, 0]],
    ...[.28, 2.95].map(y => ['tube', gold, 0, y, 0, [.14, .081, .14]]),
    ['pyr', gold, 0, 2.843, 1.079, [.306, .279, .295]],
    ['cup', ['#ff982b', '#fff3b9'], 0, 2.466, 1.079, [.221, .487, .221]],
    ...[-1, 1].flatMap(s => [-1, 1].map(t => ['slab', iron, s * .136, 2.466, 1.079 + t * .136, [.029, .511, .029], [t * .09, 0, -s * .09]])),
    ['disc', iron, 0, 2.204, 1.079, [.209, .062, .204]], ['gem', gold, 0, 2.097, 1.079, [.073, .12, .073]]], LOW);
}
function outcrop(g) {
  g.computeBoundingBox();
  const { position: p, tint } = g.attributes, { min, max } = g.boundingBox;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (y - min.y) / (max.y - min.y);
    const ledge = Math.sin(x * 29 + z * 17 + k * 6);
    p.setY(i, y + (max.y - min.y) * .236 * k * (1 - k) * ledge);
    const taper = 1 - .096 * k;
    p.setX(i, x * taper); p.setZ(i, z * taper);
    const shade = .74 + k * .26, moss = k > .61 && ledge > .18;
    tint.setXYZ(i, tint.getX(i) * shade * (moss ? .63 : 1), tint.getY(i) * shade, tint.getZ(i) * shade * (moss ? .54 : .94));
  }
  g.computeVertexNormals();
}
// Каменная кладка с узкими скошенными кромками.
const block = profile([[-.5, 0], [-.5, .449], [-.427, .5], [.432, .5], [.5, .453], [.5, 0]], 8,
  (p, i, j, a) => {
    const w = Math.hypot(p[0], p[2]), t = a + Math.PI / 8;
    p[0] = Math.sign(Math.sin(t)) * w * (i % 4 === 0 || i % 4 === 3 ? .846 : 1);
    p[2] = Math.sign(Math.cos(t)) * w * (i % 4 === 1 || i % 4 === 2 ? .846 : 1);
  });
export const masonry = clay([[block, ['#bdb5ca', '#fff']]]);
export function geo(name) { const s = parts[name]; if (!s) throw new Error('Нет модели ' + name); if (s.g) return s.g; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(s.p, 3)); g.setAttribute('normal', new T.BufferAttribute(s.n, 3)); g.setAttribute('tint', new T.BufferAttribute(s.c, 4, true)); g.setIndex(new T.BufferAttribute(s.i, 1)); if (name.startsWith('rock_single_')) outcrop(g);
  if (name === 'post_lantern') {
    g.computeBoundingBox();
    const lamp = lantern(); lamp.boundingBox = g.boundingBox.clone(); return s.g = lamp;
  }
  if (name.startsWith('tree_pine_orange_')) return s.g = pine(g, name.endsWith('small') ? 3 : name.endsWith('medium') ? 4 : 5);
  return s.g = g;
}

// tint = цвет и тень вершины; lit = запечённый свет фонарей; снег ложится на всё, что смотрит вверх; grain = сила фактуры.
// limb = суставы: ноги, руки, крылья, хвост и голову качает сам шейдер (см. crowd.js)
const JOINT = `attribute vec4 limb, anim; vec3 jAt; mat3 jR; float jLift;
  void joint(){
    float k = floor(limb.w + .02);
    jAt = limb.xyz; jR = mat3(1.); jLift = 0.;
    if (k < .5) return;
    float a;
    if (k < 4.5) {
      float side = (k < 1.5 || k > 3.5) ? 1. : -1.;
      float swing = side * sin(anim.x) * anim.y;
      if (k < 2.5) {
        a = .75 * swing;
        // Опорная стопа остаётся у земли, свободная приподнимается при переносе вперёд.
        float forward = max(0., -side * cos(anim.x));
        float below = clamp((jAt.y - position.y) / max(.1, jAt.y), 0., 1.);
        jLift = below * min(.95, jAt.y) * (forward * forward * .2 * anim.y - .4 * a * a);
      } else a = swing * .59 - (k < 3.5 ? max(anim.w, 0.) * 2.5 : 0.);
      float c = cos(a), s = sin(a);
      jR = mat3(1., 0., 0., 0., c, s, 0., -s, c);
    } else if (k < 6.5) {
      // Быстрый взмах вниз и более плавное возвращение.
      a = (k < 5.5 ? 1. : -1.) * (sin(anim.x) * (.76 + .16 * cos(anim.x)) * anim.y + .15);
      float c = cos(a), s = sin(a);
      jR = mat3(c, s, 0., -s, c, 0., 0., 0., 1.);
    } else {
      a = k < 7.5 ? sin(anim.x * .5 + uGust * 1.7) * (.29 + .15 * anim.y) : anim.z;
      float c = cos(a), s = sin(a);
      jR = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
      if (k > 7.5 && anim.w < 0.) {
        c = cos(anim.w); s = -sin(anim.w);
        jR *= mat3(1., 0., 0., 0., c, s, 0., -s, c);
      }
    }
  }\n`;
// Дымка у земли: один рисунок на дорожках и предметах, плавно движется вместе с ветром.
export function groundMist(position, noise) {
  return `
    #if defined(USE_FOG) && !defined(FOG_EXP2)
      if (uMist.w > 0. && vFogDepth > 6.) {
        vec3 world = ${position};
        vec2 uv = world.xz / 80. + uMist.w * vec2(.006, -.002);
        float drift = texture2D(${noise}, uv).g;
        float layer = 1. - smoothstep(.3, 2.4 + drift * 3., world.y - uUp);
        float density = smoothstep(6., 24., vFogDepth) * layer * (.035 + .17 * smoothstep(.28, .72, drift));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor + uMist.rgb * .16, density);
      }
    #endif
    #include <fog_fragment>`;
}
const hideVertex = 'vec2 right = vec2(viewMatrix[0].x, viewMatrix[2].x), delta = wm[3].xz - uMe.xy; vec2 io = vec2(dot(delta, right), dot(delta, vec2(-right.y, right.x))); vHide = uMe.z * (1. - smoothstep(5.5, 7., io.y)) * smoothstep(-.1, .7, io.y) * (1. - smoothstep(2.4, 3.6, abs(io.x))) * .8;';
export const hideFragment = 'if (uSee.w > 0. && vViewPosition.z < uSee.z - 1.5) { float e = min(smoothstep(uSee.w * .5, uSee.w, length(gl_FragCoord.xy - uSee.xy)), 1. - vHide); vec2 b = floor(mod(gl_FragCoord.xy, 4.)); if (fract(b.x * .5 + b.y * .25 + floor(b.x * .5) * .125 + floor(b.y * .5) * .0625 + .03) > (.14 + e) * smoothstep(.34, .56, vViewPosition.z / uSee.z)) discard; }';

// Светящиеся окна исчезают вместе с фасадом между камерой и героем.
export function windowGlass(light) {
  const m = light.clone();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSee: env.see, uMe: env.me, uBend: env.bend });
    s.vertexShader = 'uniform vec3 uMe; uniform vec2 uBend; varying float vHide, vDepth;\n' + s.vertexShader.replace('#include <project_vertex>', `
      ${BEND}
      vDepth = -mvPosition.z;
      mat4 wm = modelMatrix;
      #ifdef USE_INSTANCING
        wm = modelMatrix * instanceMatrix;
      #endif
      ${hideVertex}`);
    s.fragmentShader = 'uniform vec4 uSee; varying float vHide, vDepth;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + hideFragment.replaceAll('vViewPosition.z', 'vDepth'));
  };
  return m;
}
export function dress(m, { snow = 0, rim = .5, lit = false, grain = 1, limb = false, see = false, wind = false } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uMist: env.mist, uGust: env.t, uFoot: env.foot, uSnow: env.snow, uRim: env.rim, uNz: env.nz, uLM: env.lm, uLS: env.ls, uUp: env.up, uSee: env.see, uMe: env.me, uBend: env.bend }); if (limb) s.vertexShader = JOINT + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n joint(); objectNormal = jR * objectNormal;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = jR * (transformed - jAt) + jAt; transformed.y += jLift;\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb = mix(vec3(1.), vColor.rgb, step(.3, fract(limb.w + .02)));\n#endif');
    s.vertexShader = (wind || limb ? 'uniform float uGust; ' : '') + (wind === 'grass' ? 'uniform vec4 uFoot; ' : '') + (see ? 'uniform vec3 uMe; varying float vHide; ' : '') + 'uniform vec2 uBend; attribute vec4 tint; varying vec4 vTint; varying vec3 vWN, vWP, vOP, vON;' + (lit ? 'attribute vec4 lit; varying vec3 vLit;' : '') + '\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vOP = position; vON = normal;
      vTint = vec4(pow(tint.rgb, vec3(2.2)), tint.a); mat4 wm = modelMatrix;
      #ifdef USE_INSTANCING
        wm = modelMatrix * instanceMatrix;
      #endif
      ${wind ? `
        float h = max(position.y, 0.);
        vec2 root = wm[3].xz;
        float gust = sin(uGust * 1.32 - dot(root, vec2(.41, .22)));
        float flutter = sin(uGust * 2.7 - dot(root, vec2(.83, .51)) + h * .68);
        vec2 drift = vec2(.022 * gust + .009 * flutter, .014 * gust - .008 * flutter);
        ${wind === 'grass' ? `
          vec2 away = (root - uFoot.xy) / max(.45, uFoot.z);
          float touch = uFoot.w * (1. - smoothstep(.04, 1.82, dot(away, away)));
          drift = drift * 2.7 + away * touch * .74;
          transformed.y -= h * touch * .22;
        ` : 'drift *= smoothstep(.05, 1.8, h);'}
        // Один ветер для всех растений, независимо от разворота модели.
        transformed.xz += h * vec2(dot(wm[0].xz, drift), dot(wm[2].xz, drift)) * inversesqrt(max(.01, dot(wm[0].xz, wm[0].xz)));
      ` : ''}
      ${see ? hideVertex : ''} vWN = mat3(wm) * objectNormal; vWP = (wm * vec4(transformed, 1.)).xyz; ${lit ? 'vLit = lit.rgb * lit.rgb * 5.;' : ''}`).replace('#include <project_vertex>', BEND);
    s.fragmentShader = (see ? 'varying float vHide; ' : '') + 'varying vec4 vTint; varying vec3 vWN, vWP, vOP, vON; uniform float uSnow, uUp; uniform vec2 uLS; uniform vec4 uSee, uMist; uniform vec3 uRim; uniform sampler2D uNz, uLM;' + (lit ? 'varying vec3 vLit;' : '') + '\n' + s.fragmentShader
      .replace('#include <fog_fragment>', groundMist('vWP', 'uNz'))
      .replace('#include <color_fragment>', `${see ? hideFragment : ''} vec3 an = abs(vON); vec2 gu = an.y > an.x && an.y > an.z ? vOP.xz : an.x > an.z ? vOP.zy : vOP.xy; float gd = length(vViewPosition); vec4 gz = textureLod(uNz, gu * .33, max(0., log2(gd * .047))), gf = textureLod(uNz, gu * 1.7 + .3, max(0., log2(gd * .24)));
        diffuseColor.rgb *= vTint.rgb * (1. + ((gz.b - .5) * .5 + (gf.a - .5) * .45) * ${grain.toFixed(2)});
        #ifdef USE_COLOR
          diffuseColor.rgb *= vColor.rgb;
        #endif
        ${snow ? `float sn = smoothstep(.5, .72, normalize(vWN).y + sin(vWP.x * 7.288495) * sin(vWP.z * 6.09469 + vWP.y * 5.) * .1) * uSnow * ${snow.toFixed(2)}; diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.6, .7, .9), vec3(.92, .95, 1.), clamp(gz.b * .8 + gf.b * .5, 0., 1.)), sn);` : ''} diffuseColor.rgb *= vTint.a;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + (viewMatrix * vec4((gf.rgb - .5) * ${(grain * .5).toFixed(2)}, 0.)).xyz);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uLS.x > 0.) { vec3 lq = texture2D(uLM, (vWP.xz + normalize(vWN).xz * 1.1) * uLS + .5).rgb; totalEmissiveRadiance += diffuseColor.rgb * lq * lq * 2.4 * exp(-max(0., vWP.y - uUp - 2.2) * .3); }
        float rm = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.); totalEmissiveRadiance += uRim * rm * ${rim.toFixed(2)} * (.35 + .65 * vTint.a) * (.4 + .6 * clamp(normalize(vWN).y + .5, 0., 1.)); ${lit ? 'totalEmissiveRadiance += diffuseColor.rgb * vLit;' : ''}`);
  };
  m.customProgramCacheKey = () => `dress${[snow, rim, lit, grain, limb, see, wind]}`; return m;
}
export const propMat = dress(new T.MeshLambertMaterial(), { snow: 1, rim: .22, lit: true });
// Неподвижные опоры, деревья и мягкие растения остаются в своих группах экземпляров.
const fieldMat = (snow, wind = false) => dress(new T.MeshLambertMaterial(), { snow, rim: snow ? .22 : .3, see: true, wind });
export const leafMat = fieldMat(0);
const branches = fieldMat(0, true), needles = fieldMat(1, true), grass = fieldMat(0, 'grass'), winterGrass = fieldMat(1, 'grass');
export const inMat = dress(new T.MeshLambertMaterial(), { rim: .16, lit: true });   // то же без снега, для помещений
export const woodMat = fieldMat(1);
export const clayMat = dress(new T.MeshStandardMaterial({ roughness: .62 }), { rim: .55 });
export const wallMat = dress(new T.MeshStandardMaterial({ roughness: .62 }), { rim: .55, see: true }); // дома в тесных улицах: крыша перед героем просвечивает
export const shinyMat = dress(new T.MeshStandardMaterial({ roughness: .22, metalness: .1 }), { rim: .8 });

// Верх каждой поставленной вещи: [x, z, высота, полуширина], по клеткам в 6 метров. По ним герой запрыгивает (js/perch.js)
export const TOPS = new Map();
function crown(what, g, x, y, z, s, sy, rx, rz) { if (rx || rz) return; g.boundingBox || g.computeBoundingBox(); const h = g.boundingBox.max.y * (sy ?? s); if (h < .35) return; const k = Math.floor(x / 6) * 4096 + Math.floor(z / 6); TOPS.has(k) || TOPS.set(k, []); const { min: a, max: b } = g.boundingBox; TOPS.get(k).push([x, z, y + h * (/tree/.test(what) ? .84 : 1), Math.max(b.x, b.z, -a.x, -a.z) * s]); }
// Поле одинаковых вещей (ели, грибы, заборы): рисуются только те, что попадают в прямоугольник вокруг героя
export class Field {
  constructor(scene, mat = woodMat) { Object.assign(this, { scene, mat, kinds: new Map() }); }
  add(what, x, y, z, ry = 0, s = 1, { rx = 0, rz = 0, sy, tint = '#fff', sway = typeof what === 'string' && what.startsWith('tree_') } = {}) {
    const g = typeof what === 'string' ? geo(what) : what; crown(what, g, x, y, z, s, sy, rx, rz); if (!this.kinds.has(g)) {
      const snow = this.mat === woodMat;
      const mat = !sway ? this.mat : sway === 'grass' ? (snow ? winterGrass : grass) : (snow ? needles : branches);
      this.kinds.set(g, { list: [], mat });
    }
    const it = { x, z, m: new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(s, sy ?? s, s)), c: new T.Color(tint) }; this.kinds.get(g).list.push(it); return it;
  }
  // round = мир без края: берётся ближайшая копия каждой вещи
  near(x0, z0, x1, z1, max = 260, round = false) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const [g, k] of this.kinds) {
      if (!k.o) { k.o = new T.InstancedMesh(g, k.mat, Math.min(k.list.length, max)); k.o.setColorAt(0, k.list[0].c); k.o.castShadow = k.o.receiveShadow = true; k.o.frustumCulled = false; this.scene.add(k.o); }
      let n = 0; for (const i of k.list) { const x = i.ax = round ? near(i.x, cx) : i.x, z = i.az = round ? nearZ(i.z, cz) : i.z; if (x < x0 || x > x1 || z < z0 || z > z1 || n >= k.o.instanceMatrix.count) { i.slot = -1; continue; } k.o.setMatrixAt(i.slot = n, i.m); const a = k.o.instanceMatrix.array; a[n * 16 + 12] += x - i.x; a[n * 16 + 14] += z - i.z; k.o.setColorAt(n++, i.c); } k.o.count = n; k.o.visible = n > 0; k.o.instanceMatrix.needsUpdate = k.o.instanceColor.needsUpdate = true;
    }
  }
  // Качнуть одну вещь: наклон a вокруг оси поперёк направления dir
  tilt(it, a, dir) { if (!(it.slot >= 0)) return; for (const k of this.kinds.values()) if (k.list.includes(it)) { M.makeTranslation(-it.x, 0, -it.z).premultiply(new T.Matrix4().makeRotationAxis(A.set(Math.cos(dir), 0, -Math.sin(dir)), a)).premultiply(new T.Matrix4().makeTranslation(it.ax, 0, it.az)); k.o.setMatrixAt(it.slot, M.multiply(it.m)); k.o.instanceMatrix.needsUpdate = true; return; } }
}

const M = new T.Matrix4(), P = new T.Vector3(), N = new T.Matrix3(), A = new T.Vector3();
export class Batch {
  constructor(mat = propMat, cell = 16) { this.mat = mat; this.cell = cell; this.list = new Map(); this.meshes = []; }
  add(what, x, y, z, ry = 0, s = 1, { rx = 0, rz = 0, sy, tint } = {}) {
    const g = typeof what === 'string' ? geo(what) : what, k = Math.floor(x / this.cell) + ',' + Math.floor(z / this.cell); crown(what, g, x, y, z, s, sy, rx, rz);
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
  // Мир без края: каждый кусок встаёт в ближайшую к точке копию
  fold(x, z) { for (const o of this.meshes) { const c = o.geometry.boundingSphere.center, e = o.matrix.elements, a = near(c.x, x) - c.x, b = nearZ(c.z, z) - c.z; if (e[12] !== a || e[14] !== b) { e[12] = a; e[14] = b; o.matrixWorldNeedsUpdate = true; } } }
  // Добавить свет одной лампы к вершинам вокруг неё: { x, y, z, r, c: Color, k }
  light(L) {
    for (const o of this.meshes) { const b = o.geometry.boundingSphere; if (b.center.distanceTo(P.set(L.x, L.y, L.z)) > b.radius + L.r) continue;
      const p = o.geometry.attributes.position.array, n = o.geometry.attributes.normal.array, l = o.geometry.attributes.lit.array;
      const C = L.c.toArray(); for (let i = 0, j = 0; i < p.length; i += 3, j += 4) { const x = L.x - p[i], y = L.y - p[i + 1], z = L.z - p[i + 2], e2 = x * x + y * y + z * z; if (e2 > L.r * L.r) continue; const d = Math.sqrt(e2), f = (1 - d / L.r) ** 2 * (.3 + .7 * Math.max(0, (x * n[i] + y * n[i + 1] + z * n[i + 2]) / (d + .001))) * L.k; for (let q = 0; q < 3; q++) { const e = (l[j + q] / 255) ** 2 * 5 + C[q] * f; l[j + q] = Math.min(255, Math.sqrt(e / 5) * 255); } }
      o.geometry.attributes.lit.needsUpdate = true; }
  }
}
