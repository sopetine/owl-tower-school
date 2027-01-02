// Игровые герои и их спутники. Фигура, лицо, волосы и одежда лежат в assets/models/{id}.glb, движения общие в moves.glb.
import { T, V3, rnd, damp, clamp } from './engine.js';
import { loadGLB, clayMat, env } from './assets.js';
import { bead, petal } from './forms.js';
import { clay } from './clay.js';
import { glow } from './fx.js';
import { clone } from '../../lib/utils/SkeletonUtils.js';

export const LOOK = {
  lada: { name: 'Майя', mate: 'tim', girl: true, scale: 1, robe: 262 },
  tim: { name: 'Даня', mate: 'lada', scale: .86, robe: 222 },
  olivia: { name: 'Оливия', mate: 'artur', girl: true, scale: 1.1, robe: 336 },
  artur: { name: 'Артур', mate: 'olivia', scale: .88, robe: 184 }
};
const cap = (a, tilt) => new T.SphereGeometry(1, 30, 18, 0, 6.2832, 0, a).rotateX(tilt);
// Шапки описаны для головы радиуса .5 с центром (0, .47, 0) и подгоняются под каждого героя.
const HATS = {
  none: [], star: [['star', ['#ff9d1e', '#ffe07a'], .43, .82, .27, .2, [.1, .6, .2]]],
  witch: [['disc', ['#2c2263', '#4a3aa0'], 0, .8, -.04, [.86, .05, .86], [-.12, 0, 0]], [cap(1.2, 0), '#3a2d84', 0, .64, -.05, [.53, .5, .53]], ['bent', ['#3a2d84', '#7d68ea'], 0, 1.34, -.08, [.47, 1.06, .47], [-.14, 0, 0]], ['tube', '#ffb63a', 0, .92, -.05, [.485, .11, .485], [-.12, 0, 0]], ['star', ['#ff9d1e', '#ffe07a'], 0, .95, .44, .12, [-.1, 0, 0]]],
  beanie: [[cap(1.75, -.3), ['#ff6b45', '#ffa552'], 0, .56, -.03, [.56, .56, .57]], ['ring', ['#fff1d6', '#fff'], 0, .66, 0, [.51, .53, .5], [1.32, 0, 0]], ['low', '#fff6e6', 0, 1.2, -.12, .17]],
  muffs: [['thin', '#ffb63a', 0, .5, -.02, [.56, .56, .9]], ['ball', ['#ff5d8f', '#ffa3bf'], .55, .42, 0, [.13, .2, .2]], ['ball', ['#ff5d8f', '#ffa3bf'], -.55, .42, 0, [.13, .2, .2]]],
  crown: [['tube', ['#ff9d1e', '#ffd24a'], 0, 1.06, -.03, [.34, .13, .34]], ...Array.from({ length: 7 }, (_, i) => ['pyr', ['#ffb52e', '#ffe88a'], Math.sin(i * .8976) * .33, 1.22, Math.cos(i * .8976) * .33 - .03, [.085, .26, .085]]), ['gem', '#4de3ff', 0, 1.08, .33, .08]],
  cat: [['thin', '#3a3440', 0, .56, .04, [.54, .54, .6]], ...[-1, 1].flatMap(s => [['pyr', ['#3a3440', '#6a6274'], s * .3, 1.08, .04, [.17, .34, .1], [0, 0, -s * .28]], ['pyr', '#ff9ab8', s * .29, 1.05, .1, [.1, .22, .06], [0, 0, -s * .28]]])],
  bunny: [['thin', '#f4f0f6', 0, .56, .04, [.54, .54, .6]], ...[-1, 1].flatMap(s => [['pill', ['#e6dcea', '#fff'], s * .2, 1.42, .02, [.2, .44, .12], [-.1, 0, -s * .16]], ['pill', '#ffb0c8', s * .2, 1.42, .07, [.11, .34, .08], [-.1, 0, -s * .16]]])],
  antlers: [['thin', '#6a3a20', 0, .56, .04, [.54, .54, .6]], ...[-1, 1].flatMap(s => [['tube', ['#6a4426', '#c08a52'], s * .38, 1.24, 0, [.045, .62, .045], [0, 0, -s * .42]], ['tube', '#b07a46', s * .36, 1.36, 0, [.035, .3, .035], [0, 0, s * .5]], ['tube', '#c08a52', s * .62, 1.5, 0, [.035, .3, .035], [0, 0, -s * 1]], ['ball', '#e8364a', s * .5, .82, .2, .07]])],
  flower: [[new T.TorusGeometry(1, .055, 5, 24), '#32734a', 0, .88, -.03, [.47, .47, 1], [1.57, 0, 0]],
    ...Array.from({ length: 9 }, (_, i) => {
      const a = i * 2 * Math.PI / 9, x = Math.sin(a), z = Math.cos(a), c = ['#ff78a4', '#ffcb35', '#9690ff'][i % 3];
      return [[petal, ['#186238', '#9cda68'], x * .45, .87, z * .45 - .03, [.052, .148, .06], [0, a + .31, -1.1, 'YXZ']],
        ...Array.from({ length: 5 }, (_, j) => {
          const t = j * 2 * Math.PI / 5 + i, k = .074 * Math.sin(t);
          return [petal, [c, '#fff1d8'], x * .48 + z * k, .91 + .074 * Math.cos(t), z * .48 - x * k - .03, [.056, .084, .075], [0, a, -t, 'YXZ']];
        }), [bead, ['#e98722', '#fff9a5'], x * .51, .91, z * .51 - .03, .041]];
    }).flat()],
  pumpkin: [...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283; return ['ball', ['#c8541a', '#ff9a3a'], Math.sin(a) * .3, .98, Math.cos(a) * .3 - .04, [.24, .34, .24]]; }), ['tube', ['#3f6a2a', '#7aa84a'], .03, 1.4, -.04, [.06, .26, .06], [.2, 0, -.2]], ['ball', '#5a8a3a', .2, 1.3, .06, [.18, .03, .1], [0, .6, -.2]]],
  top: [['disc', '#1c1a26', 0, .8, -.03, [.76, .04, .76], [-.08, 0, 0]], ['tube', ['#1c1a26', '#3a3448'], 0, 1.2, -.05, [.47, .82, .47], [-.05, 0, 0]], ['tube', '#c8324a', 0, .92, -.04, [.485, .14, .485], [-.05, 0, 0]], ['ball', '#fff', 0, 1.66, -.05, [.2, .2, .18]], ...[-1, 1].flatMap(s => [['pill', ['#f0e6ee', '#fff'], s * .09, 1.98, -.08, [.09, .3, .06], [-.1, 0, -s * .14]], ['ball', '#1b1230', s * .08, 1.71, .11, .03]]), ['ball', '#ff8aa8', 0, 1.64, .13, .03]],
  ice: [['thin', '#c8f0ff', 0, .84, -.02, [.47, .47, .6], [1.42, 0, 0]], ...Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * .36, h = .3 - Math.abs(i - 3) * .05; return ['gem', ['#5ab8f0', '#f0fcff'], Math.sin(a) * .47, .96 + h * .5, Math.cos(a) * .47 - .03, [.07, h, .06]]; })],
  cake: [['tube', ['#f8d8e4', '#fff4f8'], 0, 1, -.04, [.42, .3, .42]], ['tube', '#ff8ab4', 0, 1.15, -.04, [.435, .08, .435]], ['tube', ['#ffe6b0', '#fff4d8'], 0, 1.3, -.04, [.28, .24, .28]], ...Array.from({ length: 8 }, (_, i) => ['ball', '#e8364a', Math.sin(i * .785) * .36, 1.21, Math.cos(i * .785) * .36 - .04, .055]), ...[-.12, 0, .12].flatMap((x, i) => [['tube', ['#5ac8ff', '#ffd24a', '#8dff7a'][i], x, 1.52, -.04, [.025, .22, .025]], ['drop', ['#ff9a1e', '#fff0a0'], x, 1.68, -.04, [.035, .06, .035]]])],
  dragon: [[cap(1.8, -.32), ['#2f7a4a', '#6ac87a'], 0, .56, -.03, [.57, .57, .58]], ...[-1, 1].flatMap(s => [['cone', ['#d8b45a', '#fff4d0'], s * .3, 1.16, -.06, [.09, .42, .09], [-.3, 0, -s * .35]], ['ball', '#fff6c8', s * .2, .98, .36, [.12, .13, .07], [-.5, s * .3, 0]], ['ball', '#170d26', s * .2, 1, .41, [.045, .09, .04], [-.5, s * .3, 0]], ['ball', '#1f5a34', s * .09, .8, .56, .03]]), ...[0, 1, 2, 3].map(i => ['pyr', ['#d8602a', '#ffb04a'], 0, 1.18 - i * .12, -.12 - i * .16, [.05, .24, .12], [-.5 - i * .35, 0, 0]])],
  moon: [['tube', ['#8f9ad8', '#e6ecff'], 0, .92, -.03, [.44, .07, .44]], [new T.TorusGeometry(1, .16, 10, 26, 3.7).rotateZ(-.28), ['#ffe9a8', '#fffbe6'], 0, 1.3, .3, [.26, .26, .3], [0, 0, 1.57]], ...[-1, 1].map(s => ['star', ['#ffd24a', '#fff6c8'], s * .34, 1.12, .24, .1, [0, s * .7, 0]])],
  owl: [[cap(1.8, -.32), ['#4a3a94', '#7a63e0'], 0, .56, -.03, [.57, .57, .58]], ...[-1, 1].flatMap(s => [['cone', ['#7a63e0', '#ff9a3c'], s * .34, 1.08, .02, [.12, .32, .1], [0, 0, -s * .5]], ['ball', '#fff3dc', s * .17, .92, .34, [.14, .14, .06], [-.6, s * .3, 0]], ['ball', '#1b1230', s * .17, .94, .39, [.07, .08, .04], [-.6, s * .3, 0]]]), ['cone', '#ffb03a', 0, .82, .53, [.055, .13, .06], [2.4, 0, 0]]],
};
export const HAT_IDS = Object.keys(HATS), hatModel = id => clay(HATS[id]);
const COVER = { witch: [.62, -.12, .5], beanie: [.05, .3, .49], owl: [.05, .3, .49], dragon: [.05, .3, .49], pumpkin: [.62, -.12, .5], top: [.62, -.12, .5], cake: [.7, -.1, .5] }; // край шапки: высота, наклон, радиус. Выше края волосы прижаты

// Настроение = веса гримас: blink, smile, open, sad, brow
const MOOD = { calm: { smile: .15 }, joy: { smile: 1, open: .26 }, wow: { open: .85, brow: 1 }, sad: { sad: 1 }, talk: { smile: .3 }, think: { brow: .45 } };
// Палочки: модель, цвета лучей, форма искр, сколько лучей летит сразу
const shaft = (a, b, L = .42) => [['tube', [a, b], 0, L / 2 - .05, 0, [.0105, L, .0105]], ['tube', a, 0, -.02, 0, [.016, .13, .016]]];
export const WANDS = {
  wand0: { c: ['#ffe28a', '#ffffff', '#ffb84a'], kind: 1 },
  wand1: { c: ['#8fe0ff', '#ffffff', '#5ab8f0'], kind: 3, parts: [...shaft('#2a5a8a', '#a8e6ff'), ['gem', ['#5ac8ff', '#ffffff'], 0, .4, 0, [.034, .085, .034]], ...[0, 1, 2].map(i => ['gem', '#c8f2ff', Math.sin(i * 2.1) * .02, .3, Math.cos(i * 2.1) * .02, [.012, .05, .012]])] },
  wand2: { c: ['#ff7a2a', '#ffe07a', '#ff4a2a'], kind: 0, parts: [...shaft('#2a1216', '#a8322a'), ['drop', ['#ff4a1e', '#ffe07a'], 0, .42, 0, [.036, .06, .036]], ['ring', '#ffb02e', 0, .345, 0, [.02, .02, .03], [1.57, 0, 0]]] },
  wand3: { c: ['#ff8ad0', '#fff0a0', '#8dff9a'], kind: 6, parts: [...shaft('#3a5a2a', '#7ac85a'), ...[0, 1, 2, 3, 4].map(i => ['ball', '#ff8ac8', Math.sin(i * 1.257) * .034, .385, Math.cos(i * 1.257) * .034, [.026, .012, .026]]), ['ball', '#ffe07a', 0, .392, 0, .02], ['ball', '#8dd86a', .026, .2, 0, [.026, .008, .014], [0, 0, .5]]] },
  wand4: { c: ['#ff5a9a', '#ffc8dc', '#ffffff'], kind: 4, parts: [...shaft('#8a2a5a', '#ffb0d0'), ...[-1, 1].map(s => ['ball', ['#e8286a', '#ff8ab4'], s * .02, .4, 0, [.03, .04, .022], [0, 0, s * .6]]), ['cone', '#e8286a', 0, .372, 0, [.034, .05, .02], [3.14, 0, 0]]] },
  wand5: { c: ['#ffd24a', '#fff6c8', '#ff9a3c'], kind: 1, n: 3, parts: [...shaft('#8a5a14', '#ffe08a'), ['star', ['#ff9d1e', '#fff0a8'], 0, .42, 0, .055], ['ring', '#ffd24a', 0, .34, 0, [.022, .022, .03], [1.57, 0, 0]]] },
  wand6: { c: ['#a88aff', '#7ae0ff', '#ffffff'], kind: 7, n: 3, parts: [['tube', ['#3a2418', '#9a6a40'], 0, .1, 0, [.017, 1.5, .017]], ['ring', ['#c9963a', '#ffe08a'], 0, .92, 0, [.075, .075, .07]], ['ball', ['#5a7aff', '#e0f0ff'], 0, .92, 0, .056], ['ring', '#c9963a', 0, .8, 0, [.022, .022, .04], [1.57, 0, 0]]], tip: .92 },
  wand7: { c: ['#ff5a5a', '#ffd24a', '#5ae06a', '#4ac8ff', '#c86aff'], kind: 1, n: 5, parts: [...['#ff4a4a', '#ff9a2e', '#ffe04a', '#5ae06a', '#4ac8ff', '#8a6aff'].map((c, i) => ['tube', c, 0, .02 + i * .062, 0, [.012, .062, .012]]), ['tube', '#f4f0ff', 0, -.05, 0, [.016, .1, .016]], ['ico', ['#ff8ad0', '#8af0ff'], 0, .4, 0, .034]] },
};
const wandG = {};
const WAND = clay([['tube', ['#3a2114', '#7a4a28'], 0, .16, 0, [.0105, .42, .0105]], ['tube', ['#2a160d', '#5a3420'], 0, -.02, 0, [.016, .13, .016]], ['ring', '#e2b04a', 0, .05, 0, [.0155, .0155, .02], [1.57, 0, 0]], ['ball', '#e2b04a', 0, -.09, 0, .018]]), UP = V3(0, 1, 0);

const BROOM = [['tube', ['#5a3a20', '#a8713e'], 0, 0, .1, [.035, 1.9, .035], [Math.PI / 2, 0, 0]], ['cone', ['#8a6a34', '#d8b060'], 0, 0, -1, [.19, .64, .19], [Math.PI / 2, 0, 0]], ['ring', '#c23a3a', 0, 0, -.72, [.09, .09, .5]]]; let broomG;
export const broom = () => { const o = new T.Mesh(broomG ??= clay(BROOM), clayMat); o.castShadow = true; o.position.y = .42; return o; };

// Мантии: оттенок или { h, s, l, e, spin, fx = искры вокруг героя }; robe0 = своя
export const ROBE = { robe1: 345, robe2: 188, robe3: 24, robe4: 142, robe5: { h: 212, s: .3, l: .82, fx: { c: ['#ffffff', '#bfe8ff'], kind: 3, up: -.2 } }, robe6: { h: 40, s: .95, l: .5, e: .1, fx: { c: ['#ffe07a', '#fff6c8'], kind: 1 } }, robe7: { h: 238, s: .75, l: .22, e: .05, fx: { c: ['#ffffff', '#ffe07a', '#8fb8ff'], kind: 1, up: .1 } }, robe8: { h: 10, s: .95, l: .42, e: .14, fx: { c: ['#ff7a2a', '#ffd24a'], kind: 0, up: 1 } }, robe9: { h: 328, s: .62, l: .64, fx: { c: ['#ffb0d8', '#fff0f6'], kind: 6, up: -.1 } }, robe10: { h: 0, s: .8, l: .5, spin: 1, fx: { c: ['#ff5a5a', '#ffd24a', '#5ae06a', '#4ac8ff', '#c86aff'], kind: 1 } } };
const lib = {}, POSE = { sit: 'Sit_Chair_Idle', cast: 'Spellcasting', drive: 'Drive', fly: 'Fly', dance: 'Dance', shield: 'Shield', floor: 'Floor' }, TOP = /^(spine|chest|neck|head|shoulder|upperarm|lowerarm|hand)/; // POSE = позы, в которых герой может оставаться; TOP = кости выше пояса
export async function loadHero() {
  const ids = Object.keys(LOOK), [m, ...f] = await Promise.all(['moves', ...ids].map(n => loadGLB(`assets/models/${n}.glb`)));
  ids.forEach((id, i) => { // движения хранят сдвиг бёдер, а рост у героев разный
    const s = f[i].scene, at = s.getObjectByName('hips').position.toArray(), skull = s.getObjectByName('head').getWorldPosition(V3()), k = s.getObjectByName('head').userData.skull; skull.add(V3(k[0], k[1], k[2]));
    lib[id] = { scene: s, skull, r: k[3], half: {}, clips: Object.fromEntries(m.animations.map(a => { const c = a.clone(); for (const t of c.tracks) if (t.name === 'hips.position') t.values = t.values.map((v, j) => v + at[j % 3]); return [c.name, c]; })) };
  });
}
// Кожа мягко рассеивает свет, волосы блестят вдоль прядей, у всех край подсвечен небом
const soft = T.ShaderChunk.lights_physical_pars_fragment.replace(/reflectedLight\.directDiffuse \+= irradiance/, 'reflectedLight.directDiffuse += mix(irradiance, clamp((dot(geometryNormal, directLight.direction) + vec3(.5, .22, .14)) / vec3(1.5, 1.22, 1.14), 0., 1.) * directLight.color, .8)');
function tune(m, kind, u) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { uRim: env.rim });
    if (kind === 'hair') s.vertexShader = 'uniform vec3 uHat, uSkull; attribute vec3 _dir; varying vec3 vDir;\n' + s.vertexShader.replace('#include <begin_vertex>', `vDir = normalMatrix * (skinMatrix * vec4(_dir, 0.)).xyz;\n#include <begin_vertex>
      vec3 hd = transformed - uSkull; transformed = uSkull + hd * min(1., mix(9., uHat.z, smoothstep(0., .03, hd.y + hd.z * uHat.y - uHat.x)) / length(hd));`);
    s.fragmentShader = 'uniform vec3 uLamp, uTint, uRim; varying vec3 vDir;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= uTint;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 vd = normalize(vViewPosition); totalEmissiveRadiance += diffuseColor.rgb * uLamp + uRim * pow(1. - clamp(dot(normal, vd), 0., 1.), 3.) * ${{ skin: '.16', eye: '0.' }[kind] ?? '.3'};`);
    if (kind === 'skin') s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', soft);
    if (kind === 'hair') s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      vec3 tg = normalize(vDir), hv = normalize(vd + normalize((viewMatrix * vec4(.3, 1., .5, 0.)).xyz)); float th = 1. - pow(dot(tg, hv), 2.);
      reflectedLight.directSpecular += (reflectedLight.directDiffuse * 1.5 + reflectedLight.indirectDiffuse * .7) * (pow(th, 60.) + .35 * pow(th, 10.));`);
  };
  m.customProgramCacheKey = () => 'hero' + kind; return m;
}
const KIND = { skin: 'skin', hair: 'hair', eye: 'eye', lash: 'eye' }, q = new T.Quaternion(), q1 = new T.Quaternion(), qr = new T.Quaternion(), NO = new T.Quaternion(), v = V3(), v1 = V3(), E = new T.Euler();
const spring = (s, to, dt, k = 70, c = 9) => { s.v += ((to - s.x) * k - s.v * c) * dt; s.x += s.v * dt; return s.x; }, sp = () => ({ x: 0, v: 0 });

export class Hero {
  constructor(id = 'lada', { wand = true } = {}) {
    const L = this.L = LOOK[id], A = this.lib = lib[id]; this.id = id; this.root = new T.Group(); this.body = clone(A.scene); this.root.add(this.body); this.root.scale.setScalar(L.scale); this.t = rnd(9); this.speed = 0; this.gust = 0; this.look = null; this.hx = this.hy = 0; // look = точка, на которую смотрит герой
    this.lamp = new T.Color(0); this.mat = { color: new T.Color('#fff') }; this.uHat = V3(9, 0, 1); const u = { uLamp: { value: this.lamp }, uTint: { value: this.mat.color }, uHat: { value: this.uHat }, uSkull: { value: A.skull } }, B = this.bone = {}, made = {}; this.morph = [];
    this.body.traverse(m => { if (m.isBone) B[m.name] = m; if (!m.isMesh) return; m.material = made[m.material.name] ??= tune(m.material.clone(), KIND[m.material.name], u); m.castShadow = !/eye|lash|hair|hand/.test(m.name); m.receiveShadow = true; m.frustumCulled = false; if (m.morphTargetDictionary) this.morph.push(m); }); this.cape = made.cape; this.hands = this.morph.filter(m => /hand/.test(m.name)); this.masks = this.morph.filter(m => !/hand/.test(m.name));
    this.head = B.head; this.chest = B.chest; this.eyes = ['eye_l', 'eye_r'].map(n => this.body.getObjectByName(n)); this.face0 = { blink: 0, smile: 0, open: 0, sad: 0, brow: 0 }; this.mood = 'calm'; this.moodT = 0; this.gx = this.gy = this.lx = this.ly = this.lookT = 0; this.sway = { a: sp(), b: sp(), z: sp(), h: sp(), l: sp(), r: sp() }; this.yaw0 = 0;
    this.mix = new T.AnimationMixer(this.body); this.clip = A.clips; this.base = {}; for (const n of ['Idle', 'Walking_A', 'Running_A', ...Object.values(POSE)]) { const a = this.base[n] = this.mix.clipAction(this.clip[n]); a.play(); a.setEffectiveWeight(n === 'Idle' ? 1 : 0); } this.pose = null; this.po = {}; this.shotK = 0;
    const g = B.handR.userData, w = this.wand = new T.Mesh(WAND, clayMat); w.castShadow = true; w.position.set(...g.at); w.quaternion.setFromUnitVectors(UP, V3(...g.thumb).multiplyScalar(.6).add(V3(...g.finger).multiplyScalar(.8)).normalize()); w.visible = wand; B.handR.add(w); this.tip = glow('#ffdc8a', .3, 1.8); this.tip.position.y = .38; w.add(this.tip); this.dye(); this.wear('none');
  }
  wear(hat) {
    if (this.hatId === hat) return; this.hatId = hat; this.hat?.removeFromParent(); this.hat?.geometry.dispose(); this.hat = null; const l = HATS[hat], c = COVER[hat], k = (this.lib.r + .05) / .555; this.uHat.set(c ? c[0] * k * .5 : 9, c?.[1] ?? 0, c ? c[2] * k : 1); if (!l?.length) return;
    this.hat = new T.Mesh(clay(l), clayMat); this.hat.castShadow = true; this.hat.scale.setScalar(k); const [x, y, z] = this.head.userData.skull; this.hat.position.set(x, y - .47 * k - .015, z); this.head.add(this.hat);
  }
  // Оттенок или { h, s, l, e = своё свечение, spin = переливается }. Без оттенка: своя мантия героя
  dye(v) { const o = v?.h !== undefined ? v : { h: v ?? this.L.robe }, h = o.h / 360; this.robeSpin = o.spin; this.cape.color.setHSL(h, o.s ?? .72, o.l ?? .44); this.cape.emissive.setHSL(h, .7, o.e ?? .05); }
  // Взять палочку
  arm(id) { if (this.wandId === id) return; this.wandId = id; const W = WANDS[id] ?? WANDS.wand0; this.wand.geometry = W.parts ? wandG[id] ??= clay(W.parts) : WAND; this.tip.position.y = W.tip ?? .38; this.tip.material.color.set(W.c[0]).multiplyScalar(1.6); }
  // Наряд из сохранения ребёнка
  outfit(k) { this.wear(k.hat); this.arm(k.wand); if (this.robe !== k.robe) { this.robe = k.robe; const r = ROBE[k.robe]; this.dye(r); this.robeFx = r?.fx; } }
  face(m, s = 1.6) { this.mood = m; this.moodT = s; }
  // half = движутся только руки и голова, а ноги идут дальше
  play(name, { speed = 1, fade = .12, half = this.speed > 1 } = {}) { let c = this.clip[name]; if (!c) return 0; this.half = half; if (half) c = this.lib.half[name] ??= new T.AnimationClip(name + '-half', c.duration, c.tracks.filter(t => TOP.test(t.name))); const a = this.mix.clipAction(c); this.shot?.fadeOut(fade); a.reset().setLoop(T.LoopOnce).setEffectiveTimeScale(speed).setEffectiveWeight(half ? 30 : 1).fadeIn(fade).play(); this.shot = a; this.shotEnd = c.duration / speed - .18; return c.duration / speed; }
  // Повернуться и идти: v = скорость, dir = направление (радианы)
  update(dt, v0 = 0, dir) {
    this.t += dt; const t = this.t; this.speed = damp(this.speed, v0, 12, dt); if (dir !== undefined) { const d = Math.atan2(Math.sin(dir - this.root.rotation.y), Math.cos(dir - this.root.rotation.y)); this.root.rotation.y += d * (1 - Math.exp(-11 * dt)); }
    if (this.shot && (this.shotEnd -= dt) < 0) { this.shot.fadeOut(.2); this.shot = null; } this.shotK = damp(this.shotK, this.shot && !this.half ? 1 : 0, 14, dt); if (this.robeSpin) this.cape.color.setHSL(t * .09 % 1, .78, .5);
    const s = this.speed / this.L.scale, run = clamp((s - 2.6) / 2.2), moving = clamp(s / 1.2), walk = moving - run, B = this.base, w = 1 - this.shotK, p = this.pose; let o = 1; for (const n in POSE) { const k = this.po[n] = p === n ? Math.min(1, (this.po[n] ?? 0) + dt * 7) : Math.max(0, (this.po[n] ?? 0) - dt * 7); B[POSE[n]].setEffectiveWeight(k * w); o -= k; } o = Math.max(0, o); B.Idle.setEffectiveWeight((1 - moving) * w * o);
    B.Walking_A.setEffectiveWeight(walk * w * o);
    B.Running_A.setEffectiveWeight(run * w * o);
    // В обоих клипах на нулевом кадре опускается одна и та же нога.
    const step = this.clip.Walking_A.duration, stride = this.clip.Running_A.duration;
    const cycles = (1 - run) * clamp(s / 1.5, .7, 1.42) / step + run * clamp(s / 4.4, 1, 1.6) / stride;
    B.Walking_A.setEffectiveTimeScale(cycles * step);
    B.Running_A.setEffectiveTimeScale(cycles * stride);
    this.mix.update(dt);
    // lift = 1: обе руки подняты над головой
    this.up = damp(this.up ?? 0, this.lift ?? 0, 12, dt); if (this.up > .01) { this.root.updateWorldMatrix(true, false); this.root.getWorldQuaternion(qr); for (const s of ['L', 'R']) for (const [n, m] of [['upperarm', 'lowerarm'], ['lowerarm', 'hand']]) { const b = this.bone[n + s]; b.updateWorldMatrix(true, false); b.getWorldQuaternion(q); v.copy(this.bone[m + s].position).applyQuaternion(q).normalize(); q1.setFromUnitVectors(v, v1.set((s === 'L' ? 1 : -1) * (n[0] === 'u' ? .3 : .02), 1, .08).normalize().applyQuaternion(qr)); q1.slerp(NO, 1 - this.up).multiply(q); b.parent.getWorldQuaternion(q).invert(); b.quaternion.copy(q.multiply(q1)); } }
    // лицо: гримаса, моргание, речь, взгляд
    if ((this.moodT -= dt) < 0) this.mood = 'calm'; const M = MOOD[this.mood] ?? MOOD.calm, F = this.face0; for (const k in F) F[k] = damp(F[k], M[k] ?? 0, 13, dt); const open = this.mood === 'talk' ? .3 + .3 * Math.sin(t * 17) * Math.sin(t * 6.1 + 1) : F.open, bl = t % 3.7, blink = Math.max(F.blink, bl < .16 ? Math.sin(bl / .16 * Math.PI) : 0);
    for (const m of this.masks) { const d = m.morphTargetDictionary, i = m.morphTargetInfluences; i[d.blink] = blink; i[d.smile] = F.smile; i[d.open] = open; i[d.sad] = F.sad; i[d.brow] = F.brow; } this.hands.forEach(m => { m.morphTargetInfluences[0] = p === 'sit' || this.wand.visible && m.name === 'hand_R' ? 1 : .12; });
    if ((this.lookT -= dt) < 0) { this.lookT = rnd(.9, 3.2); this.lx = rnd(-.22, .22); this.ly = rnd(-.08, .1); } const th = this.mood === 'think', drift = this.look ? .22 : 1;
    // Шея и голова уже повернулись на 85% угла. Глаза доводят взгляд до цели.
    this.gx = damp(this.gx, th ? .3 : this.hx * .15 + this.lx * drift, 18, dt); this.gy = damp(this.gy, th ? .24 : this.hy * .15 + this.ly * drift, 18, dt); for (const e of this.eyes) e.rotation.set(-this.gy, this.gx, 0);
    { // голова и глаза поворачиваются к точке look
      let x = 0, y = 0; if (this.look) { const b = this.bone; b.head.getWorldPosition(v); v.sub(this.look).negate().applyQuaternion(q.copy(this.root.quaternion).invert()); x = clamp(Math.atan2(v.x, v.z), -.9, .9); y = clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)), -.5, .75); }
      this.hx = damp(this.hx, x, 7, dt); this.hy = damp(this.hy, y, 7, dt); if (Math.abs(this.hx) + Math.abs(this.hy) > .001) for (const [n, k] of [['neck', .35], ['head', .5]]) this.bone[n].quaternion.premultiply(q.setFromEuler(E.set(-this.hy * k, this.hx * k, 0, 'YXZ')));
    }
    // плащ и волосы: висят вниз, отлетают от ветра и поворотов
    if (dt > 0) {
      const b = this.bone, W = this.sway, h = Math.min(dt, .033), turn = clamp((this.root.rotation.y - this.yaw0) / dt, -9, 9), wind = .05 + this.speed * .085 + this.gust + Math.sin(t * 7.3) * (.012 + this.speed * .014 + this.gust * .08); this.yaw0 = this.root.rotation.y; q.copy(b.hips.quaternion).multiply(b.spine.quaternion).multiply(b.chest.quaternion); v.copy(UP).applyQuaternion(q); const lean = Math.atan2(v.z, v.y), side = Math.atan2(v.x, v.y); q.multiply(b.neck.quaternion).multiply(b.head.quaternion); v.copy(UP).applyQuaternion(q); const nod = Math.atan2(v.z, v.y);
      b.cape1.rotation.set(clamp(spring(W.a, clamp(wind - lean, -.04, 1.4), h), -.05, 1.6), 0, spring(W.z, clamp(side - turn * .045, -.4, .4), h)); b.cape2.rotation.set(clamp(spring(W.b, wind * .55 + Math.sin(t * 5.1) * .02, h, 40, 6), -.08, .9), 0, W.z.x * .5);
      if (b.hairB) { b.hairB.rotation.set(clamp(spring(W.h, wind * .8 - nod, h), -.06, .8), 0, clamp(-turn * .03, -.2, .2)); const x = clamp(-nod * .9 + wind * .3, -.45, .1); b.hairL.rotation.set(spring(W.l, x, h), 0, clamp(-turn * .035, -.04, .22)); b.hairR.rotation.set(spring(W.r, x, h, 62, 8), 0, clamp(-turn * .035, -.22, .04)); }
    }
    this.tip.material.opacity = .75 + Math.sin(t * 7) * .25;
  }
}
