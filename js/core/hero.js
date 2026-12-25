// Герои: Майя (lada) и Даня (tim). Фигура, лицо, волосы и одежда лежат в assets/models/{id}.glb, движения общие в moves.glb.
import { T, V3, rnd, damp, clamp } from './engine.js';
import { loadGLB, clayMat, env } from './assets.js';
import { clay } from './clay.js';
import { glow } from './fx.js';
import { clone } from '../../lib/utils/SkeletonUtils.js';

export const LOOK = { lada: { name: 'Майя', scale: 1, robe: 262 }, tim: { name: 'Даня', scale: .86, robe: 222 } };
const cap = (a, tilt) => new T.SphereGeometry(1, 30, 18, 0, 6.2832, 0, a).rotateX(tilt);
// Шапки описаны для головы радиуса .5 с центром (0, .47, 0) и подгоняются под каждого героя.
const HATS = {
  none: [], star: [['star', ['#ff9d1e', '#ffe07a'], .43, .82, .27, .2, [.1, .6, .2]]],
  witch: [['disc', ['#2c2263', '#4a3aa0'], 0, .8, -.04, [.86, .05, .86], [-.12, 0, 0]], [cap(1.2, 0), '#3a2d84', 0, .64, -.05, [.53, .5, .53]], ['bent', ['#3a2d84', '#7d68ea'], 0, 1.34, -.08, [.47, 1.06, .47], [-.14, 0, 0]], ['tube', '#ffb63a', 0, .92, -.05, [.485, .11, .485], [-.12, 0, 0]], ['star', ['#ff9d1e', '#ffe07a'], 0, .95, .44, .12, [-.1, 0, 0]]],
  beanie: [[cap(1.75, -.3), ['#ff6b45', '#ffa552'], 0, .56, -.03, [.56, .56, .57]], ['ring', ['#fff1d6', '#fff'], 0, .66, 0, [.51, .53, .5], [1.32, 0, 0]], ['low', '#fff6e6', 0, 1.2, -.12, .17]],
  muffs: [['thin', '#ffb63a', 0, .5, -.02, [.56, .56, .9]], ['ball', ['#ff5d8f', '#ffa3bf'], .55, .42, 0, [.13, .2, .2]], ['ball', ['#ff5d8f', '#ffa3bf'], -.55, .42, 0, [.13, .2, .2]]],
  crown: [['tube', ['#ff9d1e', '#ffd24a'], 0, 1.06, -.03, [.34, .13, .34]], ...Array.from({ length: 7 }, (_, i) => ['pyr', ['#ffb52e', '#ffe88a'], Math.sin(i * .8976) * .33, 1.22, Math.cos(i * .8976) * .33 - .03, [.085, .26, .085]]), ['gem', '#4de3ff', 0, 1.08, .33, .08]],
  owl: [[cap(1.8, -.32), ['#4a3a94', '#7a63e0'], 0, .56, -.03, [.57, .57, .58]], ...[-1, 1].flatMap(s => [['cone', ['#7a63e0', '#ff9a3c'], s * .34, 1.08, .02, [.12, .32, .1], [0, 0, -s * .5]], ['ball', '#fff3dc', s * .17, .92, .34, [.14, .14, .06], [-.6, s * .3, 0]], ['ball', '#1b1230', s * .17, .94, .39, [.07, .08, .04], [-.6, s * .3, 0]]]), ['cone', '#ffb03a', 0, .82, .53, [.055, .13, .06], [2.4, 0, 0]]],
};
export const HAT_IDS = Object.keys(HATS), hatModel = id => clay(HATS[id]);
const COVER = { witch: [.62, -.12, .5], beanie: [.05, .3, .49], owl: [.05, .3, .49] }; // край шапки: высота, наклон, радиус. Выше края волосы прижаты

// Настроение = веса гримас: blink, smile, open, sad, brow
const MOOD = { calm: { smile: .15 }, joy: { smile: 1, open: .4 }, wow: { open: .85, brow: 1 }, sad: { sad: 1 }, talk: { smile: .3 }, think: { brow: .45 } };
const WAND = clay([['tube', ['#3a2114', '#7a4a28'], 0, .16, 0, [.0105, .42, .0105]], ['tube', ['#2a160d', '#5a3420'], 0, -.02, 0, [.016, .13, .016]], ['ring', '#e2b04a', 0, .05, 0, [.0155, .0155, .02], [1.57, 0, 0]], ['ball', '#e2b04a', 0, -.09, 0, .018]]), UP = V3(0, 1, 0);

const BROOM = [['tube', ['#5a3a20', '#a8713e'], 0, 0, .1, [.035, 1.9, .035], [Math.PI / 2, 0, 0]], ['cone', ['#8a6a34', '#d8b060'], 0, 0, -1, [.19, .64, .19], [Math.PI / 2, 0, 0]], ['ring', '#c23a3a', 0, 0, -.72, [.09, .09, .5]]]; let broomG;
export const broom = () => { const o = new T.Mesh(broomG ??= clay(BROOM), clayMat); o.castShadow = true; o.position.y = .42; return o; };

const lib = {};
export async function loadHero() {
  const ids = Object.keys(LOOK), [m, ...f] = await Promise.all(['moves', ...ids].map(n => loadGLB(`assets/models/${n}.glb`)));
  ids.forEach((id, i) => { // движения хранят сдвиг бёдер, а рост у героев разный
    const s = f[i].scene, at = s.getObjectByName('hips').position.toArray(), skull = s.getObjectByName('head').getWorldPosition(V3()), k = s.getObjectByName('head').userData.skull; skull.add(V3(k[0], k[1], k[2]));
    lib[id] = { scene: s, skull, r: k[3], clips: Object.fromEntries(m.animations.map(a => { const c = a.clone(); for (const t of c.tracks) if (t.name === 'hips.position') t.values = t.values.map((v, j) => v + at[j % 3]); return [c.name, c]; })) };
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
const KIND = { skin: 'skin', hair: 'hair', eye: 'eye', lash: 'eye' }, q = new T.Quaternion(), v = V3(), E = new T.Euler();
const spring = (s, to, dt, k = 70, c = 9) => { s.v += ((to - s.x) * k - s.v * c) * dt; s.x += s.v * dt; return s.x; }, sp = () => ({ x: 0, v: 0 });

export class Hero {
  constructor(id = 'lada', { wand = true } = {}) {
    const L = this.L = LOOK[id], A = this.lib = lib[id]; this.id = id; this.root = new T.Group(); this.body = clone(A.scene); this.root.add(this.body); this.root.scale.setScalar(L.scale); this.t = rnd(9); this.speed = 0; this.gust = 0; this.look = null; this.hx = this.hy = 0; // look = точка, на которую смотрит герой
    this.lamp = new T.Color(0); this.mat = { color: new T.Color('#fff') }; this.uHat = V3(9, 0, 1); const u = { uLamp: { value: this.lamp }, uTint: { value: this.mat.color }, uHat: { value: this.uHat }, uSkull: { value: A.skull } }, B = this.bone = {}, made = {}; this.morph = [];
    this.body.traverse(m => { if (m.isBone) B[m.name] = m; if (!m.isMesh) return; m.material = made[m.material.name] ??= tune(m.material.clone(), KIND[m.material.name], u); m.castShadow = !/eye|lash|hair|hand/.test(m.name); m.receiveShadow = true; m.frustumCulled = false; if (m.morphTargetDictionary) this.morph.push(m); }); this.cape = made.cape; this.hands = this.morph.filter(m => /hand/.test(m.name)); this.masks = this.morph.filter(m => !/hand/.test(m.name));
    this.head = B.head; this.chest = B.chest; this.eyes = ['eye_l', 'eye_r'].map(n => this.body.getObjectByName(n)); this.face0 = { blink: 0, smile: 0, open: 0, sad: 0, brow: 0 }; this.mood = 'calm'; this.moodT = 0; this.gx = this.gy = this.lx = this.ly = this.lookT = 0; this.sway = { a: sp(), b: sp(), z: sp(), h: sp(), l: sp(), r: sp() }; this.yaw0 = 0;
    this.mix = new T.AnimationMixer(this.body); this.clip = A.clips; this.base = {}; for (const n of ['Idle', 'Walking_A', 'Running_A', 'Sit_Chair_Idle', 'Spellcasting']) { const a = this.base[n] = this.mix.clipAction(this.clip[n]); a.play(); a.setEffectiveWeight(n === 'Idle' ? 1 : 0); } this.pose = null; this.shotK = 0;
    const g = B.handR.userData, w = this.wand = new T.Mesh(WAND, clayMat); w.castShadow = true; w.position.set(...g.at); w.quaternion.setFromUnitVectors(UP, V3(...g.thumb).multiplyScalar(.6).add(V3(...g.finger).multiplyScalar(.8)).normalize()); w.visible = wand; B.handR.add(w); this.tip = glow('#ffdc8a', .3, 1.8); this.tip.position.y = .38; w.add(this.tip); this.dye(); this.wear('none');
  }
  wear(hat) {
    if (this.hatId === hat) return; this.hatId = hat; this.hat?.removeFromParent(); this.hat?.geometry.dispose(); this.hat = null; const l = HATS[hat], c = COVER[hat], k = (this.lib.r + .05) / .555; this.uHat.set(c ? c[0] * k * .5 : 9, c?.[1] ?? 0, c ? c[2] * k : 1); if (!l?.length) return;
    this.hat = new T.Mesh(clay(l), clayMat); this.hat.castShadow = true; this.hat.scale.setScalar(k); const [x, y, z] = this.head.userData.skull; this.hat.position.set(x, y - .47 * k - .015, z); this.head.add(this.hat);
  }
  dye(hue) { const h = (hue ?? this.L.robe) / 360; // без оттенка: своя мантия героя
    this.cape.color.setHSL(h, .72, .44); this.cape.emissive.setHSL(h, .7, .05); }
  face(m, s = 1.6) { this.mood = m; this.moodT = s; }
  play(name, { speed = 1, fade = .12 } = {}) { const c = this.clip[name]; if (!c) return 0; const a = this.mix.clipAction(c); this.shot?.fadeOut(fade); a.reset().setLoop(T.LoopOnce).setEffectiveTimeScale(speed).setEffectiveWeight(1).fadeIn(fade).play(); this.shot = a; this.shotEnd = c.duration / speed - .18; return c.duration / speed; }
  // Повернуться и идти: v = скорость, dir = направление (радианы)
  update(dt, v0 = 0, dir) {
    this.t += dt; const t = this.t; this.speed = damp(this.speed, v0, 12, dt); if (dir !== undefined) { const d = Math.atan2(Math.sin(dir - this.root.rotation.y), Math.cos(dir - this.root.rotation.y)); this.root.rotation.y += d * (1 - Math.exp(-11 * dt)); }
    if (this.shot && (this.shotEnd -= dt) < 0) { this.shot.fadeOut(.2); this.shot = null; } this.shotK = damp(this.shotK, this.shot ? 1 : 0, 14, dt);
    const s = this.speed / this.L.scale, run = clamp((s - 2.6) / 2.2), walk = clamp(s / 1.2) * (1 - run), B = this.base, w = 1 - this.shotK, p = this.pose; for (const [n, k] of [['Idle', p ? 0 : 1 - Math.max(run, walk)], ['Walking_A', p ? 0 : walk], ['Running_A', p ? 0 : run], ['Sit_Chair_Idle', p === 'sit' ? 1 : 0], ['Spellcasting', p === 'cast' ? 1 : 0]]) B[n].setEffectiveWeight(k * w); B.Walking_A.setEffectiveTimeScale(clamp(s / 1.5, .7, 2)); B.Running_A.setEffectiveTimeScale(clamp(s / 4.4, .7, 1.6)); this.mix.update(dt);
    // лицо: гримаса, моргание, речь, взгляд
    if ((this.moodT -= dt) < 0) this.mood = 'calm'; const M = MOOD[this.mood] ?? MOOD.calm, F = this.face0; for (const k in F) F[k] = damp(F[k], M[k] ?? 0, 13, dt); const open = this.mood === 'talk' ? .3 + .3 * Math.sin(t * 17) * Math.sin(t * 6.1 + 1) : F.open, bl = t % 3.7, blink = Math.max(F.blink, bl < .16 ? Math.sin(bl / .16 * Math.PI) : 0);
    for (const m of this.masks) { const d = m.morphTargetDictionary, i = m.morphTargetInfluences; i[d.blink] = blink; i[d.smile] = F.smile; i[d.open] = open; i[d.sad] = F.sad; i[d.brow] = F.brow; } this.hands.forEach(m => { m.morphTargetInfluences[0] = p === 'sit' || this.wand.visible && m.name === 'hand_R' ? 1 : .12; });
    if ((this.lookT -= dt) < 0) { this.lookT = rnd(.9, 3.2); this.lx = rnd(-.22, .22); this.ly = rnd(-.08, .1); } const th = this.mood === 'think'; this.gx = damp(this.gx, th ? .3 : this.lx, 18, dt); this.gy = damp(this.gy, th ? .24 : this.ly, 18, dt); for (const e of this.eyes) e.rotation.set(-this.gy, this.gx, 0);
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
