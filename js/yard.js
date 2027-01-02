// Двор Совиной Башни и мир вокруг: здесь гуляют. Станции игр, фонари, жители, вещи, находки, герой-спутник.
import { foliage, firSkirt } from './core/flora.js';
import { tr } from './core/lang.js';
import { discover, petAnimal } from './hunt.js';
import { Mode, T, V3, rnd, damp, clamp, pick, smooth } from './core/engine.js';
import { env, Batch, Field, windowGlass, geo, masonry, propMat, inMat, leafMat, clayMat, shinyMat } from './core/assets.js';
import { clay, LOW } from './core/clay.js';
import { profile, bead, pearl } from './core/forms.js';
import { Land, sky, hillMap } from './core/land.js';
import { glow, Sparks, Snow, Prints, Glows, rune, words, STAR, SMOKE, FLAKE, RING, LEAF } from './core/fx.js';
import { Phys } from './core/phys.js';
import { Walker } from './core/walk.js';
import { Crowd } from './core/crowd.js';
import { Toys } from './core/toys.js';
import { Hero, WANDS } from './core/hero.js';
import { Owl } from './core/owl.js';
import { S, P, save, owlStage } from './core/save.js';
import { GAMES } from './data/games.js';
import { FOLK } from './data/folk.js';
import { FOES } from './data/foes.js';
import { NORTH } from './data/north.js';
import { CITIZENS } from './data/tbilisi.js';
import { ARTISTS } from './data/circus.js';
import { SEASIDE } from './data/antalya.js';
import { vista } from './dacha-day.js';
import { COUNTRY } from './data/dacha.js';
import { CUBERS } from './data/kubo.js';
import { circusPose } from './circus-life.js';
import { coast, lane, SEA_Y, ripple } from './antalya.js';
import { lakeAt, snowy } from './dacha.js';
import { gearOff, swimPose, wade } from './antalya-life.js';
import { Wonders } from './wonders.js';
import { cottageTap } from './dacha-yard.js';
import { cubeWalk, showCubes } from './kubo.js';
import { perchWalk, unperch } from './perch.js';
import { cubeTap } from './kubo-dig.js';
import { Foes, place } from './foes.js';
import { Builds } from './builds.js';
import { ambient } from './ambient.js'; import { stay } from './stay.js';
import { build, lightMat, PLACES, ROADS, SQUARES, LAKES, LIGHTS, RAIL, TOWN, PEAKS } from './world.js';
import { farShape, cliffs, plantFar, farStep, landAt } from './far.js';
import { PERCH, WET, SX, SZ, EDGE, FAR, EZ, deep, deck, HILL, HUE3, wrap, near, gap, dist, gapZ, wrapZ, nearZ, lift } from './core/round.js';
import { shape, race, mood, seat } from './ring.js';
import { Things, Train, TOYS, toyKinds } from './things.js';
import { Finds, CHARMS } from './finds.js';
import { mini } from './map.js';
import { Rides, RIDES } from './rides.js';
import { Deeds } from './deeds.js';
import { show } from './core/wonder.js';
import { SPELLS } from './core/spells.js';
import { hasLine, mutter, sfx } from './core/sound.js';

const LAMPS = [[-2.7, 17], [2.7, 17], [-2.7, 11.4], [2.7, 11.4], [-6.4, 4], [7.6, 3.4], [-7, -4.4], [7, -4.4], [-2.8, -9.6], [2.8, -9.6], [-7.6, 11.6], [7.6, 11.8], [-7.4, -11.6], [7.4, -11.6], [-17.4, 2.4], [18.6, 3], [-17, -11.4], [17, -11.4], [-18.4, 14.4], [18.4, 14.6]];
// Домики: [модель, x, z, поворот, масштаб, радиус преграды]
// Станции без игр: башня и лавка
const signShapes = { ...LOW, ring: new T.TorusGeometry(1, .22, 6, 24), disc: new T.CylinderGeometry(1, 1.04, 1, 20) };
const HOMES = [{ id: 'tower', name: 'Башня Уголька', about: 'Наряды, книга зелий и успехи', color: '#ffc85a', at: [0, -13.6] },
  { id: 'shop', name: 'Лавка чудес', about: 'Мантии, палочки, питомцы и транспорт', color: '#ff9a4a', at: [3.2, 40.8], sign: [['bent', ['#5a2ab0', '#b88aff'], -.1, .2, 0, [.4, .95, .4], [0, 0, .12]],
    [bead, '#ffe69a', .035, .69, -.11, .078], ['gem', '#a2ffef', -.27, -.14, .31, [.09, .14, .08]], ['disc', ['#4a2296', '#9a6af0'], -.04, -.26, 0, [.66, .07, .66], [.18, 0, .1]], ['tube', ['#c8801a', '#ffe08a'], -.05, -.16, 0, [.385, .13, .385], [.1, 0, .12]], ['star', ['#ff9a1e', '#fff0b0'], -.1, .16, .34, .15], ['disc', ['#d8901e', '#ffe89a'], .5, -.2, .3, [.27, .08, .27], [1.35, 0, -.3]], ['star', '#fff6d0', .5, -.19, .37, .15]] }];
const HOUSES = [['building_tavern_blue', -14, -5.2, .25, 4.4, 2.9], ['building_home_A_green', -21, -8.5, .9, 4, 2], ['building_home_B_red', 21, -7.5, -.8, 3.8, 2.2], ['building_church_blue', 22.5, 4, -1.1, 4.2, 2.6], ['building_blacksmith_red', -22, 5.5, 1.3, 3.8, 2.6], ['building_tower_B_blue', 15, -18.4, -.3, 4.2, 2.6], ['building_well_blue', 9.4, 8.6, .4, 2.6, 1.1], ['building_market_blue', -7.4, 8, .35, 2.9, 2.1]];
const layer = (n, r0, r1, h) => { const g = new T.CylinderGeometry(r1, r0, h, n * 2, 1, false), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)); if (p.getY(i) < 0 && Math.round(a / Math.PI * n + 40) % 2) { p.setX(i, p.getX(i) * .8); p.setZ(i, p.getZ(i) * .8); p.setY(i, p.getY(i) + h * .16); } } const q = g.toNonIndexed(); q.computeVertexNormals(); return q; };
const FIR = Array.from({ length: 7 }, (_, i) => { const r = 2.7 - i * .36; return [firSkirt, ['#0b3a36', i > 4 ? '#3fae7c' : '#24805f'], 0, 1.9 + i * .98, 0, [r, 1.75, r], [0, i * .7, 0]]; });
// Чем отзывается житель: по повадке или своим голосом
const CRY = { wave: 'giggle', cast: 'spell', nod: 'tap', hop: 'boing', thud: 'thud', rear: 'neigh', flap: 'flap', fire: 'fire', loop: 'flap', croak: 'croak', rage: 'crack', glow: 'chime', boo: 'boo', splash: 'splash', scream: 'scream', post: 'hoot', cat: 'meow', gnome: 'giggle', key: 'coin', pixie: 'chime', armor: 'stone', pawn: 'stone', horse: 'stone', spider: 'plop' };
const snowball = profile([[-1, 0], [-.89, .51], [-.63, .82], [-.25, .97], [.13, 1], [.48, .87], [.83, .56], [1, 0]], 16);
const SNOWMAN = [
  [snowball, ['#a3bef1', '#fff'], 0, .62, 0, .68], [snowball, ['#b9caf5', '#fff'], 0, 1.52, 0, .5], [snowball, ['#cdd9fa', '#fff'], 0, 2.2, 0, .37],
  ['cone', ['#ff621e', '#ffc45a'], 0, 2.2, .49, [.075, .4, .07], [1.48, .09, 0]],
  ...[-1, 1].flatMap(s => [[bead, '#1b1230', s * .13, 2.32, .32, .05], [bead, '#ff9b9a', s * .216, 2.173, .28, [.065, .044, .034]],
    ['tube', '#5a3320', s * .72, 1.68, 0, [.035, .75, .035], [0, 0, -s * 1.05]], ['tube', '#734129', s * .917, 1.882, 0, [.024, .228, .024], [0, 0, -s * .21]]]),
  ...[-2, -1, 0, 1, 2].map(i => [bead, '#321f34', i * .066, 2.066 + .014 * i * i, .333 - .004 * i * i, .022]),
  ...[1.36, 1.56, 1.76].map(y => [bead, '#1b1230', 0, y, .49 - Math.abs(y - 1.52) * .3, .05]),
  ['ring', ['#c42351', '#ff7983'], 0, 1.914, 0, [.328, .328, .48], [1.57, 0, 0]],
  ['pill', '#e53154', .19, 1.728, .397, [.163, .254, .094], [-.38, 0, .23]], ['slab', '#ffce69', .227, 1.589, .493, [.148, .047, .032], [-.38, 0, .23]],
  ['disc', '#33285e', 0, 2.52, 0, [.4, .05, .4]], ['cup', ['#221c44', '#514084'], .026, 2.744, 0, [.302, .44, .302], [0, 0, -.12]],
  ['disc', '#ffb63a', .011, 2.617, 0, [.252, .091, .252], [0, 0, -.12]]];

// Сама Башня похожа на сову: каменная кладка, глаза-окна, клюв-балкон, уши-крыши.
const STAGE = (x, z) => { const a = x - 5.2, c = z - 6.9, f = -a * .1875 - c * .982; return f > -7 && f < 2 && Math.abs(a * .982 - c * .1875) < 2.3; }; // место заставки: здесь никто не загораживает героев
function tower(b, x, z) {
  const S = ['#6f688f', '#7f78a2', '#5f587e', '#8a82ac'], brick = masonry, ring = (r, y, n, h, k = 1) => { for (let i = 0; i < n; i++) { const a = (i + (Math.round(y / h) % 2) * .5) / n * 6.2832, bx = Math.sin(a) * r; if (Math.cos(a) > 0 && (y < 3 && Math.abs(bx) < 1.35 || Math.hypot(Math.abs(bx) - 1.62, y - 10.6) < 1.1)) continue; b.add(brick, x + Math.sin(a) * r * k, y, z + Math.cos(a) * r, a, 6.2832 * r / n * .97, { sy: h * .96, tint: pick(S) }); } };
  const core = (r0, r1, y, h, c, n = 26) => b.add(clay([[new T.CylinderGeometry(r1, r0, h, n), c]]), x, y + h / 2, z); core(3.35, 3.35, 0, 8.6, '#4a4468'); core(4.05, 4.05, 8.2, 4.4, '#4a4468');
  for (let i = 0; i < 14; i++) ring(3.1, .3 + i * .6, 18, .6); for (let i = 0; i < 7; i++) ring(3.85, 8.5 + i * .6, 22, .6); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; b.add(brick, x + Math.sin(a) * 4.25, 12.95, z + Math.cos(a) * 4.25, a, .85, { tint: '#8a82ac' }); b.add(brick, x + Math.sin(a) * 3.75, 8, z + Math.cos(a) * 3.75, a, .6, { sy: .9, tint: '#9b93bd' }); }
  const brass = ['#ad5824', '#ffe088'];
  const roof = (px, y, pz, r, h, lean = 0, R = []) => { for (let i = 0; i < 6; i++) { const k = 1 - i / 6.4; R.push([layer(11, r * k, r * k * .7, h / 5.2), i % 2 ? ['#3b2b86', '#6a55d8'] : ['#33246f', '#5c48c4'], lean * (i / 6) ** 2, i * h / 6.6 + h / 12, 0, 1, [0, i * .5, 0]]); } R.push([pearl, ['#cd7522', '#ffe784'], lean * .95, h * 1.02, 0, r * .1],
    [layer(11, r, r * .99, .105), ['#bb6620', '#ffdc79'], 0, -.042, 0],
    [layer(8, r * .2, r * .09, h * .13), ['#c47528', '#ffe082'], lean * .82, h * .925, 0]); b.add(clay(R, LOW), px, y, pz); };
  roof(x, 12.9, z, 3.3, 5); roof(x - 2.9, 12.7, z + 1.4, 1.45, 4.4, -.5); roof(x + 2.9, 12.7, z + 1.4, 1.45, 4.4, .5);
  for (const s of [-1, 1]) { b.add(clay([['tube', '#4a4468', 0, 2.9, 0, [1.35, 5.8, 1.35]]]), x + s * 4, 0, z + .3); for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const a = (j + i % 2 * .5) / 9 * 6.2832; b.add(brick, x + s * 4 + Math.sin(a) * 1.25, .35 + i * .62, z + .3 + Math.cos(a) * 1.25, a, .9, { sy: .6, tint: pick(S) }); } roof(x + s * 4, 5.9, z + .3, 1.8, 3.4, 0, [
    ['slab', brass, 0, -2.29, 1.58, [.95, 1.86, .18]], ['slab', '#372c5f', 0, -2.28, 1.68, [.76, 1.68, .08]],
    ['gem', ['#ff803c', '#fff2a0'], 0, -2.2, 1.72, [.34, .74, .08]], ['slab', '#ae9cc6', 0, -3.26, 1.55, [1.22, .2, .5]]
  ]); }
  const f = z + 4.16, deco = [];
  for (const s of [-1, 1]) {
    deco.push([pearl, '#ffe498', s * 1.53, 10.88, f - .12, [.25, .31, .14]], [bead, '#fff6d0', s * 1.96, 10.38, f - .21, .12],
      ['slab', '#50334e', s * 1.7, 2.3, z + 3.47, [.15, .16, .5]],
      ['gem', ['#f89a38', '#fff0a0'], s * 1.7, 1.91, z + 3.61, [.26, .49, .26]],
      [LOW.cone, brass, s * 1.7, 2.25, z + 3.61, [.33, .35, .33]]);
  }
  for (const s of [-1, 1]) deco.push(['ring', ['#e08a1e', '#ffd86a'], s * 1.62, 10.6, f + .06 - .28, [1.26, 1.26, 1.3], [0, s * .36, 0]], ['ball', '#241a4a', s * 1.62, 10.6, f - .42, [1.2, 1.2, .3], [0, s * .36, 0]]); deco.push(['cone', ['#ffd45a', '#ff8a2a'], 0, 9.5, f + .35, [.48, 1.5, .55], [2.5, 0, 0]], ['slab', ['#5a3220', '#9a5c36'], 0, 1.2, z + 3.42, [2, 2.4, .3]], ['tube', ['#7a4a30', '#a9693e'], 0, 2.4, z + 3.42, [1, .3, 1], [1.57, 0, 0]], ['ring', ['#e08a1e', '#ffd86a'], 0, 2.4, z + 3.6, [1.12, 1.12, .9]], ['slab', '#8a82ac', -1.2, 1.2, z + 3.6, [.36, 2.4, .5]], ['slab', '#8a82ac', 1.2, 1.2, z + 3.6, [.36, 2.4, .5]], ...[-.62, -.2, .2, .62].map(q => ['slab', '#3a2016', q, 1.3, z + 3.58, [.05, 2.5, .04]]), ['ring', '#ffcf5a', .55, 1.25, z + 3.66, .13], ['slab', '#8a82ac', 0, .12, z + 4.3, [3.2, .26, 1.5]], ['slab', '#9b93bd', 0, .3, z + 4, [2.8, .22, .9]]); b.add(clay(deco), x, 0, 0); return f;
}

const moonOffset = V3(-16, 34, 17), shadowX = V3(17, 0, 16).normalize(), shadowY = V3().crossVectors(moonOffset, shadowX).normalize();
export class Yard extends Mode {
  lenses = {
    0: { name: 'Глаза', tip: 'Вид от первого лица с палочкой', tilt: .24, range: .36, turn: 9, eyes: true },
    1: { name: 'Сзади', tip: 'За спиной, взгляд вдаль', tilt: .16, range: .36, turn: 5.5 },
    2: { name: 'Сверху', tip: 'Классический вид 2D без поворотов', tilt: .84, range: 1, turn: 5.5, top: true },
    3: { name: 'Обзор', tip: 'Веди пальцем, чтобы смотреть. Коснись злюки, чтобы целиться.', tilt: .52, range: .43, turn: 5.5, orbit: true },
    4: { name: 'Рывок', tip: 'Ровный ракурс с плавным наклоном в поворотах', tilt: .34, range: .57, turn: 3.8, rush: true }
  };
  lens = this.lenses[S.lens] ? S.lens : 4;
  bank = 0;
  lean = 0;
  sway = 0;
  bob = 0;
  pace = 0;
  eyeMix = 0;
  yaw = 0;
  turning = 0;
  framing = 0;
  range = 1;
  orbitTilt = .52;
  orbit() { return !!this.lenses[this.lens].orbit && this.closeView(); }
  track(dt, w, speed) {
    const orbit = this.orbit();
    if (this.sight && this.sight.hidden === orbit) this.sight.hidden = !orbit;
    if (!orbit) this.deeds.chosen = null;
    if (this.title || this.race) { this.facing = null; this.lean = this.bank = this.sway = this.bob = this.pace = this.eyeMix = this.yaw = this.framing = this.turning = 0; this.range = 1; return; }
    const L = this.lenses[this.lens], free = this.closeView();
    // Выбор цели не управляет камерой. Направление задают ходьба, транспорт и сам выстрел.
    this.facing ??= this.hero.root.rotation.y;
    const firing = !this.ride && this.deeds.faceT > 0;
    const manual = free && !orbit && w.steer != null && !firing;
    const heading = w.v > .1 ? this.ride?.a ?? w.dir : null;
    if (firing) this.facing = this.deeds.face;
    // В пятом режиме мелкое дрожание пальца не меняет курс камеры (около 3°).
    else if (!manual && heading != null && (!L.rush || Math.cos(heading - this.facing) < .9986)) this.facing = heading;
    this.pace = damp(this.pace, free ? clamp(speed / 6) : 0, 4, dt);
    const eyes = free && L.eyes ? 1 : 0;
    this.eyeMix = Math.abs(eyes - this.eyeMix) < .001 ? eyes : damp(this.eyeMix, eyes, 7, dt);
    const rate = manual ? 2.2 : L.turn;
    if (orbit) {
      this.turning = 0;
      this.facing = this.yaw - Math.PI;
    } else if (manual) {
      // Поворачиваем камеру только отклонением вбок. Ход назад не разворачивает экран.
      const side = Math.abs(w.steer) < .06 ? 0 : w.steer;
      this.turning = damp(clamp(this.turning, -rate, rate), -side * rate, 12, dt);
    } else {
      const delta = (free ? this.facing + Math.PI : 0) - this.yaw;
      this.turning = clamp(Math.atan2(Math.sin(delta), Math.cos(delta)) * rate, -rate, rate);
    }
    this.yaw += this.turning * dt;
    if (manual) this.facing = this.yaw - Math.PI;
    // Руль начинает крен, а камера удерживает его, пока догоняет поворот.
    const ride = this.ride, mounted = ride || this.wonders.aura?.K.gear, flying = ride?.D.h > .9;
    const limit = flying ? .46 : mounted ? .33 : .135;
    const follow = this.turning / rate, steer = ride && !manual ? .45 * ride.turn + .55 * follow : follow;
    const moving = free && !orbit && w.v > .5 && !(this.deeds.faceT > 0);
    const bend = Math.sign(steer) * Math.tanh(2.3 * Math.max(0, Math.abs(steer) - .045));
    this.lean = damp(this.lean, moving ? limit * this.pace * bend : 0, 12, dt);
    this.bank = damp(this.bank, this.lean, 9, dt);
    // На прямой сдвигаем камеру в такт шагам или парению, не меняя угол и масштаб.
    const run = this.hero.base.Running_A, phase = run.time * 2 * Math.PI / run.getClip().duration;
    this.stride = Math.sin(phase);
    const motion = moving && (mounted || !this.air) ? this.pace * (1 - .55 * this.eyeMix) : 0;
    const side = flying ? .16 * Math.sin(this.t * 1.45) : mounted ? .075 * Math.sin(this.t * 3.6) : .048 * this.stride;
    const rise = flying ? .075 * Math.sin(this.t * 2.3) : mounted ? .045 * Math.sin(this.t * 7.2) : -.036 * Math.cos(2 * phase);
    this.sway = damp(this.sway, motion * side, 13, dt);
    this.bob = damp(this.bob, motion * rise, 16, dt);
    this.framing = damp(this.framing, free ? 1 : 0, 2.5, dt);
    const range = L.range * (this.lens === 1 ? 130 / (S.zoom * S.cameraZoom[1]) : 1);
    this.range = damp(this.range, 1 + (range - 1) * this.framing, 4, dt);
  }
  constructor() {
    super(45); Yard.me = this; shape(); farShape(); this.gy = 0; this.clayM = clayMat; this.wide2 = 1; const s = this.scene; s.fog = new T.Fog('#161b38', 40, 105); s.add(this.sky = sky({ top: '#04050f', mid: '#0f1538', low: '#30335f', aurora: .8 })); this.look = { bloom: .8, th: .9, ex: 1.12, vg: .75, sat: .96 }; this.flares = []; this.trail = []; this.alive = []; this.tall = [[0, -20.5, 5.4, 17]]; this.air = this.vy = this.burn = this.idle = 0; this.pos = V3(0, 0, 10); this.focus = V3(0, 0, 10); this.title = 1; this.near = null;
    s.add(this.hemi = new T.HemisphereLight('#6a7cc0', '#2a2638', .46)); const m = this.moon = new T.DirectionalLight('#a4baf0', .82); m.castShadow = true; m.shadow.mapSize.set(2048, 2048); m.shadow.bias = -.0012; m.shadow.normalBias = .03; m.shadow.radius = 3; Object.assign(m.shadow.camera, { left: -17, right: 17, top: 22, bottom: -22, near: 5, far: 90 }); s.add(m, m.target);
    this.wand = new T.PointLight('#ffc27e', 26, 15, 1.35); s.add(this.wand); this.phys = new Phys(-20, true); const F = this.phys, blobs = [], b = this.batch = new Batch(propMat, 18), G = this.glows = [], field = this.field = new Field(s); this.leaf = new Field(s, leafMat); this.lite = new Field(s, windowGlass(lightMat)); this.b = b; this.F = F; this.blobs = blobs; this.houses = HOUSES; this.trees = []; this.smokes = [[-12.7, 5.7, -5.4]]; this.spots = [...LAMPS, ...LIGHTS].map(([x, z]) => ({ x, z })); this.free = (x, z) => !F.busy(x, z, .45) && Math.abs(gapZ(z - RAIL)) > 2 && (gap(x) < FAR - 1 && gap(x) > EDGE || deck(x, z) !== null || deep(x, z) > -1) && !(this.title && STAGE(x, z)); this.things = new Things(this);
    this.sparks = new Sparks(s, 1300); this.sparks.eye = this.focus; this.snow = new Snow(s, { n: 850, box: [40, 18, 50] }); this.prints = new Prints(s);
    // Дома, ели, ограда
    for (const [n, x, z, r, k, q] of HOUSES) { b.add(n, x, 0, z, r, k); F.post(x, z, q); blobs.push([x, z, q * 1.7, .75]); }
    const fy = tower(b, 0, -20.5); F.post(0, -20.5, 4.4); F.post(-4, -20.2, 1.5); F.post(4, -20.2, 1.5); blobs.push([0, -20, 8, .8]); this.tz = fy;
    let sd = 5; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, tree = (x, z, k) => { const n = ['tree_pine_orange_large', 'tree_pine_orange_medium', 'tree_pine_orange_small', 'tree_pine_orange_medium'][Math.floor(R() * 4)]; this.trees.push(field.add(n, x, -.05, z, R() * 6.28, k * (.75 + R() * .4), { tint: pick(['#fff', '#d4e6dc', '#c4d6d0']) })); blobs.push([x, z, 1.9 * k, .6]); };
    for (const [x, z] of [[-19.5, -16.5], [-8, -17.5], [20.5, -15.5], [21, 10.5], [-20.5, 11], [-6.5, 18.5], [6.8, 18.6], [-18, 20], [18.5, 20], [-9.4, -7], [9.6, -7.4], [-21, 17]]) { tree(x, z, .82); F.post(x, z, .5); }
    const rail = (x, z, r) => { b.add('fence', x, 0, z, r); F.box(x, z, 2, .15, r, .6); }, gate = (x, z, r, w) => { for (const q of [-1, 1]) { const px = x + Math.cos(r) * q * w, pz = z - Math.sin(r) * q * w; b.add('pillar', px, 0, pz, r, .8); F.post(px, pz, .45); b.add('lantern_standing', px, 3.5, pz, r, .9); G.push({ x: px, y: 4, z: pz, c: '#ffc46a', s: 2.2, k: 1.3, w: 3 }); this.lampAt({ x: px, y: 2.4, z: pz, r: 6, c: '#ffb45a', k: 1.1 }); } }; // ограда с четырьмя воротами
    for (let i = -6; i <= 5; i++) { const x = i * 4 + 2, z = i * 4 + 1; if (Math.abs(x) > 3) rail(x, 23.6, 0); if (Math.abs(x) > 5 && x !== 10) rail(x, -25.6, 0); if (z !== 1 && z !== -3) for (const q of [-1, 1]) rail(q * 24.4, z, Math.PI / 2); } gate(0, 23.6, 0, 4); gate(10, -25.6, 0, 2.2); gate(-24.4, -1, Math.PI / 2, 4); gate(24.4, -1, Math.PI / 2, 4);
    for (const [x, z, r] of [[-3.6, 4.2, .5], [-4.8, -5, 2.5], [4.8, -5, -2.5]]) { b.add('bench', x, 0, z, r, 1); F.box(x, z, 1, .4, r, .3); }
    [['rock_single_C', 17.6, 6, 1, 5], ['rock_single_A', 9.4, 8.7, 2, 4], ['rock_single_D', 18.8, 11.8, 0, 5], ['tree_dead_medium', 19.8, 7.6, 1, .8], ['tree_dead_large', -22.4, -12.6, 2, .8], ['tent', 20.5, 16.6, -.7, 4.6], ['crate_A_big', -10.6, -3.4, .3, 4], ['sack', -10.2, -2.3, 1, 4.4], ['barrel', -19.4, -4.6, 0, 4.4], ['wheelbarrow', 10.6, 5.4, .8, 3.6]].forEach(([n, x, z, r, k]) => b.add(n, x, 0, z, r, k));
    // Главная ёлка
    b.add(clay([['tube', ['#4a2a1c', '#7a4a2c'], 0, .6, 0, [.42, 1.3, .42]], ...FIR]), 0, 0, -1, 0, .95); F.post(0, -1, 1.5); blobs.push([0, -1, 4.6, .8]);
    for (let i = 0; i < 90; i++) { const k = i / 90, a = i * .62, r = (1 - k) * 2.45 + .18; G.push({ x: Math.sin(a) * r, y: 1.55 + k * 7, z: -1 + Math.cos(a) * r, c: ['#ffd24a', '#ff5a7a', '#5ad8ff', '#8dff7a', '#ff9a3c'][i % 5], s: .62, k: 2, w: 1 + i % 4 }); } G.push({ x: 0, y: 9.55, z: -1, c: '#ffd86a', s: 4.4, k: 1.7, w: 1.2 }); const star = new T.Mesh(clay([['star', ['#ff9d1e', '#fff0a8'], 0, 0, 0, .62]]), new T.MeshBasicMaterial({ color: '#ffd86a' })); star.position.set(0, 9.55, -1); star.material.color.multiplyScalar(1.8); s.add(star); this.star = star;
    // Станции
    this.stations = [...GAMES, ...HOMES].map(g => { const [x, z] = g.at, c = new T.Color(g.color), r = rune(g.color, 1.9, 1.5), sign = g.sign && new T.Mesh(clay(g.sign, signShapes), clayMat); r.position.set(x, .04, z); s.add(r); if (sign) { sign.position.set(x, 3.4, z); sign.scale.setScalar(1.25); sign.castShadow = true; s.add(sign); G.push({ x, y: 3.4, z, c: g.color, s: 3.6, k: .55, w: 1.1 }); } const t = words(tr(g.name), { size: .54, edge: '#1a1040' }); t.material.alphaTest = .04; t.material.depthWrite = true; t.position.set(x, sign ? 4.65 : 3.3, z); s.add(t); return { g, x, z, r, sign, t, c }; });
    // Арена, лабиринт, кольца, озеро, доска
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + .39, x = 13.5 + Math.sin(a) * 4.5, z = -1 + Math.cos(a) * 4.3; if (Math.sin(a) < -.85) continue; b.add('pillar', x, 0, z, a, .72); F.post(x, z, .42); G.push({ x, y: 3.75, z, c: '#b57bff', s: 1.7, k: .9, w: 1 }); blobs.push([x, z, 1.2, .6]); b.add(clay([['gem', ['#7a3cff', '#e3c8ff'], 0, 0, 0, [.26, .42, .26]]]), x, 3.7, z); }
    const hedge = clay([[foliage, ['#0f4a2c', '#2f8f4a'], 0, .75, 0, [.72, .85, .72]], [foliage, ['#14532f', '#3aa355'], .3, 1, .2, .5], [foliage, ['#0f4a2c', '#2f8f4a'], -.3, .9, -.2, .52]]); const H = ['#########', '#...#...#', '#.#.#.#.#', '#.#...#.#', '#.#####.#', '#...#...#', '####.####']; H.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') b.add(hedge, -13 + (i - 4) * 1.15, 0, -21.6 + j * 1.02, i * 1.7 + j, 1); })); F.box(-13, -18.6, 5.3, 3.4); b.add('arch_gate', -13, 0, -15, 0, .85); G.push({ x: -13, y: 1.6, z: -15.4, c: '#8dff5a', s: 3.4, k: .7 }); blobs.push([-13, -18, 7, .45]);
    this.hoops = [[11, 4.6, -16.4, 1.1, .5], [8.6, 6.6, -18.6, 1.3, .9], [17.8, 7.4, -15.6, 1, -.5]].map(([x, y, z, r, q]) => { const o = new T.Mesh(clay([['thin', ['#ff9d1e', '#ffe58a'], 0, 0, 0, [1, 1, 1.4]]]), shinyMat); o.position.set(x, y, z); o.rotation.y = q; o.scale.setScalar(r); o.castShadow = true; s.add(o); G.push({ x, y, z, c: '#5ac8ff', s: r * 2.6, k: .5 }); return o; });
    const slab = clay([[new T.CylinderGeometry(1, .82, .5, 9), ['#4c4668', '#8f88b4'], 0, 0, 0, 1]]); [[10.6, 12.4], [12.1, 11.2], [13.9, 10.6], [15.7, 11], [16.9, 9.4], [15.2, 8.3]].forEach(([x, z], i) => b.add(slab, x, .06, z, i, .62)); for (const [x, z] of [[9.6, 10.8], [18.3, 9.2], [13.6, 7.2], [17, 13.2]]) { b.add('torch_lit', x, .9, z, 0, 1.3); b.add(clay([['tube', ['#3a2418', '#7a4a2c'], 0, .55, 0, [.09, 1.2, .09]]]), x, 0, z); G.push({ x, y: 2.1, z, c: '#ff8a2a', s: 2.4, k: 1.7, w: 9 }); this.lampAt({ x, y: 2.1, z, r: 5.5, c: '#ff8a2a', k: 1.5 }); } F.post(14, 10, 3.6);
    const c = this.clean = new Batch(inMat, 60), q = clay([['slab', ['#b2aac7', '#fff'], 0, 0, 0, [.98, .166, .98]], ['slab', '#fff', 0, .082, 0, [.919, .036, .919]]], LOW); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) c.add(q, -13.5 + (i - 3.5) * .82, .02, 9.2 + (j - 3.5) * .82, 0, .82, { tint: (i + j) % 2 ? '#54469a' : '#e6dcff' }); const man = (a, c) => clay([['disc', [a, c], 0, .22, 0, [.36, .2, .36]], ['disc', [a, c], 0, .38, 0, [.28, .14, .28]], ['ring', '#ffd45a', 0, .45, 0, [.2, .2, .3], [1.57, 0, 0]]]), W = man('#cfc4ff', '#ffffff'), B = man('#2f1f78', '#6a50d8'); [[0, 1, B], [2, 1, B], [4, 1, B], [5, 2, B], [1, 2, B], [3, 6, W], [5, 6, W], [2, 5, W], [6, 5, W], [1, 6, W]].forEach(([i, j, g]) => c.add(g, -13.5 + (i - 3.5) * .82, .1, 9.2 + (j - 3.5) * .82, 0, .95)); F.box(-13.5, 9.2, 3.3, 3.3, 0, .5); for (const [x, z] of [[-17.4, 5.4], [-9.6, 5.4]]) { b.add('lantern_standing', x, 0, z, 0, 1.2); G.push({ x, y: .6, z, c: '#ffd07a', s: 2, k: 1.5 }); this.lampAt({ x, y: .8, z, r: 5, c: '#ffc46a', k: 1.4 }); }
    // Котёл у зельеварни, глаза башни, окна
    b.add(clay([[new T.LatheGeometry([[.3, 0], [.8, .12], [1.05, .55], [.95, .95], [1.06, 1.05], [.92, 1.02], [.88, .7]].map(p => new T.Vector2(...p)), 26), ['#2c2450', '#6a5ca8']], ['ring', ['#e08a1e', '#ffd86a'], 0, 1.03, 0, [.98, .98, .35], [1.57, 0, 0]]]), -16.6, 0, .4, 0, 1); const brew = new T.Mesh(new T.CircleGeometry(.92, 26).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color('#2dffa0').multiplyScalar(1.5) })); brew.position.set(-16.6, .92, .4); s.add(brew); F.post(-16.6, .4, 1.05); G.push({ x: -16.6, y: 1.2, z: .4, c: '#3dffa8', s: 3.4, k: .9, w: 3 });
    this.eyes = [-1, 1].map(k => { const e = new T.Group(), d = new T.Mesh(new T.CircleGeometry(1.08, 30), new T.MeshBasicMaterial({ color: new T.Color('#ffae3a').multiplyScalar(1.55) })), p = new T.Mesh(new T.CircleGeometry(.44, 24), new T.MeshBasicMaterial({ color: '#1c0f2e' })), h = new T.Mesh(new T.CircleGeometry(.12, 12), new T.MeshBasicMaterial({ color: '#fff' })); p.position.z = .05; h.position.set(.15, .17, .03); p.add(h); e.add(d, p); e.position.set(k * 1.62, 10.6, fy + .02); e.rotation.y = k * .36; s.add(e); e.p = p; e.d = d; G.push({ x: k * 1.62, y: 10.6, z: fy + .5, c: '#ff9a2e', s: 5.4, k: .6, w: .8 }); return e; });
    for (const [x, y, z, k] of [[0, 1.8, -16.6, 2.6], [-14.2, 1.6, -1.9, 2], [-20, 1.5, -7, 1.6], [19.8, 1.6, -6.4, 1.6], [20.7, 1.7, 5, 1.8], [-20.3, 1.4, 6.2, 1.8], [7, 1.7, 9.4, 2], [14, 1.6, -15.6, 2]]) G.push({ x, y, z, c: '#ffb04a', s: k, k: 1.1, w: 2 });
    this.lampAt({ x: 0, y: 3, z: -1, r: 9, c: '#ffc070', k: 1.5 }); this.lampAt({ x: 0, y: 2, z: -15.4, r: 7, c: '#ffae52', k: 1.8 }); this.lampAt({ x: 0, y: 11, z: -13, r: 13, c: '#ff9a3c', k: 1 }); this.lampAt({ x: 7, y: 2, z: 10, r: 5, c: '#ffb45a', k: 1.4 }); for (const [x, z] of [[-14, -1.6], [-19.8, -6.6], [19.6, -5.8], [20, 5.4], [-19.8, 6.6], [14, -15]]) this.lampAt({ x, y: 1.8, z, r: 5.5, c: '#ffb04a', k: 1.3 });
    for (const t of this.stations) this.lampAt({ x: t.x, y: 1.6, z: t.z, r: 5.5, c: t.g.color, k: .85 }); this.lampAt({ x: -16.6, y: 1.4, z: .4, r: 4.5, c: '#3dffa8', k: 1.5 });
    // Фонари: ребёнок зажигает их сам
    this.g0 = G.length; this.lamps = [...LAMPS, ...LIGHTS].map(([x, z]) => { const r = x > 0 ? -Math.PI / 2 : Math.PI / 2; b.add('post_lantern', x, 0, z, r, .78); F.post(x, z, .22); blobs.push([x, z, 1, .5]); const lx = x + Math.sin(r) * .86; G.push({ x: lx, y: 2.62, z, c: '#ffb04a', s: 2.5, k: 1.25, w: 5, on: false }); return { x, z, lx }; });
    for (const [n, x, z, , k, q] of [...HOUSES, ...TOWN, ...PEAKS]) { const g = geo(n); g.boundingBox || g.computeBoundingBox(); this.tall.push([x, z, q, g.boundingBox.max.y * k]); } // высокое: за ним камера смотрит круче
    build(this); plantFar(this); cliffs(F); this.land = new Land(s, { size: SX, long: SZ, hill: { map: hillMap(HILL, HUE3, SX, SZ), air: hillMap(HILL.map((h, i) => { const x = i % SX + EDGE; return x < FAR - 2 ? h : lift(x, Math.floor(i / SX) + EZ); }), HUE3, SX, SZ) }, race: race(), res: 2240, lights: 896, round: true, snow: ['#8c9bc0', '#dfe6f2'], stone: ['#25262e', '#77747c'], blobs, paths: [...ROADS, [0, 24, 0, -14, 3.2], [-13.5, -.4, 13.5, -1, 2.5], [0, -7, -13, -12.6, 2.2], [0, -7, 13, -12.6, 2.2], [0, 7, -13.5, 15, 2.2], [0, 7, 13, 15, 2.2]], plazas: [[0, -1, 5.6], [-13.5, .4, 2.9], [13.5, -1, 5], [-13, -12.6, 2.6], [13, -12.6, 2.6], [13, 15, 2.6], [-13.5, 15, 2.6], [0, -14, 3.6], ...SQUARES], ice: [[14, 10, 5], ...LAKES] });
    env.foot.value = this.land.u.foot.value;
    b.build(s); this.clean.build(s); this.town.build(s); this.townS.build(s); for (const g of G) g.y += lift(g.x, g.z); this.glows = new Glows(s, G); for (const L of this.early) this.shine(L); this.early = null;
    // Вещи, которые можно катать, жители, находки, поезд, мельница
    this.toys = new Toys(s, F, toyKinds()); for (const [k, x, z, q] of TOYS) this.toys.add(k, x, z, q); for (let i = 0; i < 11; i++) { const a = i * .75 + 1, r = rnd(2.5, 3.4); this.toys.add('gift' + i % 3, Math.sin(a) * r, -1 + Math.cos(a) * r, rnd(.75, 1.15)); }
    this.wonders = new Wonders(this); place(this); for (const k of NORTH) k.at = seat(k.zone, k.n, 3.4); this.crowd = new Crowd(s, [...FOLK, ...NORTH, ...CITIZENS, ...ARTISTS, ...SEASIDE, ...COUNTRY, ...CUBERS, ...FOES], { free: this.free, sparks: this.sparks, on: (k, r) => this.greet(k, r) }); this.tracked = this.crowd.all.filter(r => ['cat','unicorn','hippo'].includes(r.K.k.id)); this.finds = new Finds(this); this.train = new Train(this); this.rides = new Rides(this); this.deeds = new Deeds(this); this.foes = new Foes(this); this.builds = new Builds(this); { const [x, z, r, k] = this.fan, n = 'building_windmill_yellow/building_windmill_top_fan_yellow', o = this.vane = new T.Mesh(geo(n), propMat), a = V3(0, .96, .33).multiplyScalar(k).applyAxisAngle(V3(0, 1, 0), r); o.position.set(x + a.x, a.y, z + a.z); o.rotation.set(0, r, 0, 'YXZ'); o.scale.setScalar(k); o.castShadow = true; s.add(o); }
    this.man = new T.Mesh(clay(SNOWMAN, LOW), clayMat); this.man.position.set(-3.9, 0, 9.2); this.man.rotation.y = .5; this.man.castShadow = true; s.add(this.man); F.post(-3.9, 9.2, .7);
    this.ladle = new T.Mesh(clay([['tube', ['#7a4a28', '#c98a4e'], 0, .75, 0, [.05, 1.7, .05]], ['ball', '#e2b04a', 0, 1.62, 0, .09]]), clayMat); this.ladle.castShadow = true; s.add(this.ladle); // черпак сам мешает зелье
    // Рука в пространстве камеры. Палочка берёт модель и цвет из наряда героя.
    const glove = ['#472336', '#b96235'], trim = ['#bc621e', '#ffe290'];
    this.sleeve = new T.Group(); this.sleeve.matrixAutoUpdate = this.sleeve.visible = false; s.add(this.sleeve);
    this.grip = new T.Mesh(clay([
      ['tube', ['#2b1859', '#8852b1'], .06, -.42, -.092, [.071, .8, .071], [.28, 0, .15]],
      ['tube', trim, .005, -.063, .012, [.074, .019, .074], [.28, 0, .15]],
      ['ball', glove, .014, -.012, .013, [.05, .066, .046]],
      ...[0, 1, 2, 3].map(i => ['ball', glove, -.01, .03 - .02 * i, -.014, [.033, .013, .027]]),
      ['ball', glove, -.022, .015, .028, [.02, .034, .019], [0, 0, -.52]]
    ]), clayMat); this.sleeve.add(this.grip);
    this.heroes = S.kids.map(k => { const h = new Hero(k.hero); s.add(h.root); return h; }); this.rod = new T.Mesh(this.heroes[0].wand.geometry, clayMat); this.grip.add(this.rod);
    this.lightTip = glow('#ffe28a', .145, 1.55); this.rod.add(this.lightTip);
    this.body = F.hero(0, 10); this.stick = 1; this.walker = new Walker(this, { bounds: 25, free: (x, z) => !F.busy(x, z, .5), onTap: (x, y, g) => this.tap(x, y, g) });
  }
  lampAt(L) { L = { ...L, c: new T.Color(L.c) }; this.land ? this.shine(L) : (this.early ??= []).push(L); }
  shine(L) { this.land.light(L); }
  // Вспышка света: загорается, держится и сама гаснет. on(k) = сообщить силу
  flare(L) { this.flares.push(Object.assign(L, { c: new T.Color(L.c), t: 0, now: 0 })); }
  // Герой и совёнок берутся из профиля ребёнка
  enter() {
    this.hello = null; this.calm(); this.foes.enter(); this.fingers = new Map(); this.lookFinger = this.pinch = null; this.zoom(S.zoom);
    this.hero = this.heroes[Math.max(0, S.who)];
    this.pal = this.heroes.find(h => h.id === this.hero.L.mate);
    this.heroes.forEach((h, i) => {
      h.root.visible = this.title === 1 || h === this.hero || h === this.pal;
      if (h.root.visible) h.outfit(S.kids[i]);
    });
    this.pal.root.position.set(this.pos.x - 1.6, 0, this.pos.z + .6); this.trail = [];
    const st = S.who < 0 ? 2 : owlStage(); if (!this.owl) { this.owl = new Owl(st); this.scene.add(this.owl.root); } this.owl.set(st); this.owl.root.scale.setScalar(st ? .8 : 1); this.land.share(true); this.seen = null; this.hero.root.position.copy(this.pos); this.near = null; if (this.title) for (const r of this.crowd.all) if (STAGE(r.x, r.z)) this.crowd.place(r);
  }
  // Закончить полёт и действие зелья
  calm() { this.rides.drop(); if (this.charm) this.hero.root.scale.setScalar(this.hero.L.scale); this.charm = null; this.lift = this.air = this.vy = 0; }
  leave() { super.leave(); env.mist.value.w = 0; this.calm(); this.care = false; this.foes.clear(); this.builds.clear(); this.wonders.clear(); this.deeds.leave(); this.walker.detach(); this.still = 0; this.land.share(false); env.see.value.w = 0; for (const L of this.flares) this.land.light({ ...L, k: -L.now }); this.flares.forEach(L => { L.on?.(0); L.end?.(); }); this.flares = []; this.burn = 0; this.lamps.forEach(l => { l.busy = false; }); }
  // Облачко с репликой над персонажем
  bubble(text, at) { this.onNote?.(text, 1, hasLine(text), at); }
  localizeSigns() {
    for (const { g, t } of this.stations) {
      const sign = words(tr(g.name), { size: .54, edge: '#1a1040' });
      t.material.map = sign.material.map; t.scale.copy(sign.scale); sign.material.dispose();
    }
  }
  walkOn() { this.title = 0; this.zoom(S.zoom); this.walker.attach(); this.wheel ??= addEventListener('wheel', e => { if (!this.title && this.eng.mode === this && e.target.id === 'c') { this.changeZoom(1 + clamp(e.deltaY, -60, 60) * .002); save(); } }, { passive: true }) ?? 1; }
  frameUp(w, h) { const a = w / h, t = Math.tan((this.title ? this.cam.fov : 45) * Math.PI / 360); this.dist = Math.max(a < 1 ? 16.5 : 13.5, (a < 1 ? 3.7 : 8) / (t * a)) * S.zoom; this.wide = a > 1; const d = this.dist; this.span = [d * .66 * a + 1, d * .89 + 2, d * .41 + 5]; }
  closeView() { return !this.lenses[this.lens].top && !this.title && !this.race && !this.care && !this.search && !this.wonders.trip; }
  reach() { return 43 + Math.min(16, (this.lift || 0) * 3) + (S.farView ? 15 : 0); }
  // Видимая часть мира: только в ней рисуются ели, жители и вещи
  view(m = 0) { if (this.title) return this.wide ? [-26, -33, 32, 10] : [-14, -28, 19, 10]; if (this.closeView()) {
      // Загружаем и боковые улицы до разворота, независимо от масштаба.
      const { x, z } = this.pos, r = this.reach() + 2 + m;
      return [x - r, z - r, x + r, z + r];
    }
    const f = this.focus, [a, b, c] = this.span, k = (1 + .125 * (this.lift || 0)) * this.wide2; const x = Math.sin(this.yaw), z = Math.cos(this.yaw), front = b * k + 13 * this.framing;
    const along = v => Math.max(v * front, -v * c), w = Math.abs(z) * a * k + m, h = Math.abs(x) * a * k + m;
    return [f.x - w - along(x) - 4, f.z - h - along(z), f.x + w + along(-x) + 1, f.z + h + along(-z)]; }
  // Два пальца на экране = щипок: камера ближе или дальше. Один палец ведёт героя; кто уже бежит, того второй палец не останавливает
  down(x, y, e) {
    if (this.title) return;
    if (this.care) { this.deeds.tama.care('stroke'); return; }
    const F = this.fingers, touch = e.pointerType === 'touch';
    if (touch) {
      F.set(e.pointerId, [x, y]);
      if (F.size === 2 && !this.walker.ptr?.moved && !this.lookFinger?.turned) {
        this.walker.stop(); this.lookFinger = null;
        this.pinch = { d: this.spread(), z: this.lens < 2 ? 100 / S.cameraZoom[this.lens] : S.zoom }; return;
      }
    }
    if (this.pinch) return;
    // Джойстик живёт в нижнем углу. Свободным пальцем можно смотреть даже на бегу.
    if (this.orbit() && (!touch || this.walker.away(x, e) || y < this.h * .6 || this.walker.ptr)) {
      this.lookFinger ??= { id: e.pointerId, x, y, t: performance.now() }; return;
    }
    this.walker.down(x, y, e);
  }
  move(x, y, e) {
    const F = this.fingers; if (F.has(e.pointerId)) F.set(e.pointerId, [x, y]);
    if (this.pinch) { if (F.size > 1) this.changeZoom(this.pinch.d / this.spread(), this.pinch.z); return; }
    const p = this.lookFinger;
    if (p?.id !== e.pointerId) return this.walker.move(x, y, e);
    const dx = x - p.x, dy = y - p.y;
    if (!this.orbit() || (!p.turned && Math.hypot(dx, dy) < 9)) return;
    p.turned = true; p.x = x; p.y = y;
    this.deeds.chosen = null;
    this.yaw -= dx * Math.PI / Math.min(this.w, 620);
    this.orbitTilt = clamp(this.orbitTilt + dy * 1.8 / Math.min(this.h, 640), .12, 1.36);
  }
  up(x, y, e) {
    if (this.title || this.care) return this.fingers?.clear();
    this.fingers.delete(e.pointerId);
    if (this.pinch) { if (!this.fingers.size) { this.pinch = null; save(); } return; }
    const p = this.lookFinger;
    if (p?.id !== e.pointerId) return this.walker.up(x, y, e);
    this.lookFinger = null;
    if (e.type !== 'pointercancel' && this.orbit() && !p.turned && performance.now() - p.t < 420) this.walker.tap(x, y);
  }
  spread() { const [a, b] = [...this.fingers.values()]; return Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])); }
  changeZoom(factor, start) {
    if (this.lens > 1 || this.race) return this.zoom((start ?? S.zoom) * factor);
    S.cameraZoom[this.lens] = clamp(Math.round((start ? 100 / start : S.cameraZoom[this.lens]) / factor), 80, 150);
  }
  zoom(z) { S.zoom = clamp(z, .8, 1.9); this.size(this.w, this.h); this.seen = null; this.shadowSize(); }
  // Привязка к сетке карты теней в плоскости света, чтобы тени не дрожали при ходьбе.
  placeMoon() {
    const m = this.moon, p = m.target.position, c = m.shadow.camera, size = m.shadow.mapSize;
    const ahead = this.closeView() ? 5 : 0;
    p.set(this.focus.x - ahead * Math.sin(this.yaw), this.gy, this.focus.z - (ahead ? ahead * Math.cos(this.yaw) : 5));
    const dx = 2 * c.right / size.x, dy = 2 * c.top / size.y, x = p.dot(shadowX), y = p.dot(shadowY);
    p.addScaledVector(shadowX, Math.round(x / dx) * dx - x).addScaledVector(shadowY, Math.round(y / dy) * dy - y);
    m.position.copy(p).add(moonOffset);
  }
  shadowSize() {
    const c = this.moon.shadow.camera, k = this.title ? 10 : 15 * Math.max(1, S.zoom * .85) + (this.race ? 0 : 2 + Math.min(6, Math.round(this.lift || 0)));
    if (c.right === k) return;
    c.left = -k; c.right = k; c.top = k * 1.3; c.bottom = -k * 1.3; c.updateProjectionMatrix(); }
  pointTap(x, y) {
    if (this.search || this.race) return false;
    if (cubeTap(this, x, y)) return true;
    return this.orbit() && this.deeds.select(x, y);
  }
  tap(x, y, g) {
    if (this.search) return false;
    if (!this.race && (cottageTap(this,x,y) || discover(this,x,y) || petAnimal(this,x,y))) return true;
    for (const t of this.stations) if (dist(g, t) < 2.2) { this.sparks.ring(V3(t.x,1.2,t.z),16,{ kind:STAR, speed:2, color:'#ffe08a', size:.22 }); if (this.near === t) this.onEnter?.(t.g); else this.walker.go(near(t.x, g.x), nearZ(t.z, g.z) + .4); return true; } if (Math.hypot(g.x + 3.9, g.z - 9) < 1.3) { this.jolly = 1; sfx.boing(); this.onTalk?.('snowman'); return true; }
    if (Math.hypot(g.x - this.pos.x, g.z - this.pos.z) > 13) return false; const lamp = this.lamps.findIndex(l => { if (dist(l, this.pos) > 13) return false; const q = this.screen(V3(l.lx, 2.6, l.z)); return Math.hypot(q.x - x, q.y - y) < 34; }); if (lamp >= 0) { this.kindle(lamp); return true; }
    if (this.things.tap(g.x, g.z) || this.wonders.tap(g.x, g.z)) { this.hero.play('Spellcast_Shoot', { speed: 1.6 }); return true; } const q = this.builds.hold && Math.hypot(g.x - this.builds.hold.o.position.x, g.z - this.builds.hold.o.position.z) < 1.5 ? this.builds.hold : this.toys.at(g.x, g.z); if (q) { if (this.builds.tap(q)) { this.hero.play('Spellcast_Shoot', { speed: 1.4 }); return true; } this.hero.play('Spellcast_Shoot', { speed: 1.4 }); this.hero.root.rotation.y = Math.atan2(g.x - this.pos.x, g.z - this.pos.z); sfx.spell(2); this.toys.lift(q, this.pos); return true; }
    const tree = this.trees.find(q => dist(q, g) < 1.1); if (tree) { this.quake(tree); return true; }
    const ice = LAKES.some(([x,z,r]) => Math.hypot(gap(g.x-x),gapZ(g.z-z)) < r);
    this.sparks.add(g.x,.16,g.z,{ kind:RING, size:.65, grow:1.5, life:.48, color:ice?'#8aebff':'#ffe5a6' });
    if (ice) { this.sparks.ring(g,16,{ color:'#adffff', speed:2, size:.16 }); sfx.splash(); }
    return false;
  }
  update(dt) {
    env.t.value = this.t; const t = this.t, h = this.hero, H = this.h * this.eng.dpr; if (!h) return; this.look.bloom = this.title ? .48 : .68; this.look.th = this.title ? 1.12 : .96;
    if (this.litMenu !== !!this.title) { this.litMenu = !!this.title; for (const e of this.eyes) e.d.material.color.set('#ffae3a').multiplyScalar(this.title ? .8 : 1.55); }
    this.moon.shadow.autoUpdate = !this.title; if (this.title) this.moon.shadow.needsUpdate = !this.seen || !this.beat;
    const ice = this.title ? 0 : LAKES.some(([x, z, r]) => Math.hypot(gap(this.pos.x - x), gapZ(this.pos.z - z)) < r), R = this.ride, A = R?.D.h > .9 ? R : null, C = this.charm; const wet = this.wonders ? wade(this.wonders) : 1; this.walker.speed = R ? R.D.v : 5.6 * wet * (C?.id === 'fast' ? 1.75 : C?.id === 'tiny' ? 1.2 : ice ? 1.25 : 1); const w = this.title ? { x: 0, z: 0, v: 0 } : this.race ? this.race.want(dt, this.walker.want(dt)) : this.wonders.move(this.foes.sway(this.walker.want(dt), dt), dt), b = this.body, v = b.linvel(), p = b.translation(), soft = ice ? 1.5 : Math.max(2.2, 14 - (1 - Math.min(1, wet)) * 34), go = R && this.rides.drive(dt, w, p); if (this.slick !== wet < 1) { this.slick = wet < 1; b.collider(0).setFrictionCombineRule(this.slick ? 1 : 0); } // в воде пол физики не тормозит (1 = берём меньшее трение)
    if (A && this.ride) { b.setLinvel({ x: 0, y: 0, z: 0 }, false); this.phys.step(dt); } else { b.setLinvel(R ? { x: R.vx, y: Math.min(v.y, 1), z: R.vz } : { x: damp(v.x, w.x, soft, dt), y: Math.min(v.y, 1), z: damp(v.z, w.z, soft, dt) }, true); this.phys.step(dt); Object.assign(p, b.translation()); if (R) { const q = b.linvel(); R.vx = q.x; R.vz = q.z; } }
    if (!this.title && cubeWalk(this, p)) b.setTranslation(p, true); if (perchWalk(this, p, dt)) b.setTranslation(p, true); if (PERCH.on) { PERCH.x = wrap(p.x); PERCH.z = wrapZ(p.z); } const sp = R ? go : Math.hypot(v.x, v.z), cx = wrap(p.x), cz = wrapZ(p.z); if (cx !== p.x || cz !== p.z) { this.cross(cx - p.x, cz - p.z); p.x = cx; p.z = cz; b.setTranslation(p, true); } if (A && this.ride) b.setTranslation({ x: p.x, y: 40, z: p.z }, false); this.pos.set(p.x, 0, p.z);
    const still = this.still || 0;
    this.still = !this.title && sp < .6 && !w.v && !this.wonders.trip ? still + dt : 0;
    let impact = 0;
    if (this.air > 0 || this.vy > 0) { this.vy -= 15 * this.builds.grav * dt; this.air = Math.max(0, this.air + this.vy * dt); if (!this.air) { impact = -this.vy; this.vy = 0; this.deeds.landed(); } } const up = this.lift = damp(this.lift ?? 0, this.rides.height(t), this.race?.hopY > .05 ? 18 : this.ride ? 2.4 : 3.4, dt); if (R?.all && this.ride === R) this.onRide?.(R);
    if (!this.title) { h.root.position.set(p.x, this.air + up, p.z); if (this.ride) { const g = R.D.id === 'ball' ? sp : R.D.glide ? Math.min(sp, 2.2) : 0; h.update(dt, g); this.pal.update(dt, g); this.rides.place(dt, up, sp); } else h.update(dt, ice && sp < 6.5 ? Math.min(w.v, 2.2) : Math.min(sp, w.v || sp), w.dir); }
    const step = !R && !this.air && sp > 1 && !ice && this.prints.advance(this.pos, h.L.scale);
    if ((step || impact) && !R && !this.title && !this.wonders.trip && up < .1) {
      const ground = ice ? 'ice' : this.surface(this.pos);
      if (ground === 'snow' || ground === 'sand') {
        const dir = h.root.rotation.y, scale = h.L.scale;
        this.prints.stamp(this.pos, dir, scale, .018, this.prints.side, ground === 'sand');
        if (impact) this.prints.stamp(this.pos, dir, scale, .018, -this.prints.side, ground === 'sand');
      }
      if (ground !== 'water' && ground !== 'submerged') {
        if (step && C?.id === 'grow') { sfx.thud(); this.shake = .05; } else sfx.step();
      }
      this.scatter(this.pos, ground, impact ? clamp(impact / 7, .75, 1.55) : clamp(sp / 10, .25, .7));
    }
    if (step && C?.id === 'hop') this.leap(1.1);
    if (ice && !R && !this.air && sp > 2 && Math.random() < dt * 22) this.sparks.add(p.x, .06, p.z, { color: '#e6f6ff', size: .16, life: .5, vy: rnd(.6, 1.6), vx: rnd(-1, 1), vz: rnd(-1, 1), grav: 5 });
    const [lr, lg, lb] = this.land.at(p.x, p.z), tip = V3(), glowK = C?.id === 'light' ? 2.4 : 1; h.lamp.setRGB(lr * .3, lg * .3, lb * .3); this.wandPoint(tip); const back = R ? 2.2 : .5 - 1.35 * this.eyeMix;
    this.wand.position.set(p.x + Math.sin(h.root.rotation.y) * .7 + Math.sin(this.yaw) * back, up + (R ? 4.8 : 3), p.z + Math.cos(h.root.rotation.y) * .5 + Math.cos(this.yaw) * back);
    this.wand.intensity = (17 + Math.sin(t * 5) * 1.1 + Math.sin(t * 11.3) * .6) * glowK; if (Math.random() < dt * 9) this.sparks.add(tip.x, tip.y, tip.z, { color: '#ffe6a8', size: this.sleeve.visible ? .032 : .16, life: .8, vy: .3, vx: rnd(-.3, .3), vz: rnd(-.3, .3), kind: STAR, spin: 4 });
    if (C) this.brew(dt, sp);
    // Совёнок летит рядом
    const o = this.owl, st = o.stage; if (this.title) { /* место задаёт заставка в camera() */ } else if (st === 0) { o.root.position.set(2.3, .1, 2.6); o.root.rotation.y = .2; } else { const a = h.root.rotation.y + 2.4, k = R ? 2.7 : 1.35, tx = p.x + Math.sin(a) * k, tz = p.z + Math.cos(a) * k, q = o.root.position; o.root.visible = R?.id !== 'owl'; q.x = damp(q.x, tx, 3.4, dt); q.z = damp(q.z, tz, 3.4, dt); q.y = damp(q.y, 1.75 + up + (R ? 1 : 0) + Math.sin(t * 2.4) * .16, 4, dt); o.flap = damp(o.flap, 1, 5, dt); const d = Math.atan2(p.x - q.x + Math.sin(h.root.rotation.y) * 3, p.z - q.z + Math.cos(h.root.rotation.y) * 3) - o.root.rotation.y; o.root.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 5); } o.update(dt);
    // Станции
    // Циферблат и другие односторонние знаки поворачиваются к камере.
    const view = this.cam.matrixWorld.elements, signYaw = Math.atan2(view[8], view[10]);
    let here = null; for (const s of this.stations) { const d = Math.hypot(gap(s.x - p.x), gapZ(s.z - p.z)), far = this.title ? Math.hypot(s.x-5.2,s.z-6.9)>26 : d > 34 || !!this.race || !!this.search; s.r.visible = s.t.visible = !far; if (s.sign) s.sign.visible = !far; if (far) continue; s.r.rotation.y += dt * .35; if (d < 2.1 && !R) here = s; const k = clamp(1.4 - d / 9, .0, 1); s.k = damp(s.k ?? 0, here === s ? 1.15 : k, 6, dt); s.t.material.opacity = clamp(s.k * 1.6); s.r.scale.setScalar(1.9 + (here === s ? .35 : 0) + Math.sin(t * 2 + s.x) * .05); if (s.sign) { s.sign.rotation.y = signYaw + Math.sin(t * .8 + s.z) * .36; s.sign.position.y = 3.3 + Math.sin(t * 1.6 + s.x) * .14; s.sign.scale.setScalar(1.25 + (here === s ? .35 : 0)); } if (Math.random() < dt * 5) { const a = rnd(6.28), r = rnd(1.2, 1.9); this.sparks.add(s.x + Math.sin(a) * r, .1, s.z + Math.cos(a) * r, { color: s.g.color, size: .2, life: 1.8, vy: rnd(.6, 1.4), kind: STAR, spin: 2 }); } }
    if (!this.title && here !== this.near) { this.near = here; this.onNear?.(here?.g ?? null); if (here && this.still >= .8) this.onStop?.(); }
    if (still < .8 && this.still >= .8) this.onStop?.();
    // Видимое вокруг: ели, жители, вещи, находки
    const rect = this.view(), close = this.closeView(), f = close ? this.pos : this.focus; if (!this.seen || close !== this.seen.close || Math.hypot(f.x - this.seen.x, f.z - this.seen.z) > 1.5 || !close && Math.abs(this.yaw - this.seen.yaw) > .15 || this.seen.m !== this.title + Math.round(up * 2)) { this.seen = { close, x: f.x, z: f.z, yaw: this.yaw, m: this.title + Math.round(up * 2) }; for (const q of [this.field, this.leaf, this.lite]) q.near(...this.view(q === this.field ? 5 : 12), 420, true); }
    if (!this.race) { this.toys.fold(p.x, p.z); this.toys.update(dt, rect, (q, what, k) => this.toy(q, what, k)); this.crowd.update(dt, t, p.x, p.z, rect, A || this.title);
      if (!this.title && !ice && this.snow.o.visible && !A) {
        for (const r of this.tracked) if (r.seen && !r.hex && r.v > .5 && dist(p,r) < 9 && (r.stepAt ?? 0) < t) {
          r.stepAt = t + .45 / r.v; r.side = -(r.side || 1);
          if (this.surface(r) === 'snow') this.prints.stamp(r,r.a,r.s*.55,.018,r.side);
        }
      }
      this.train.update(dt, p.x, p.z); } this.vane.rotateZ(dt * .8); if (this.race) for (const a of this.alive) { if (Math.abs(gap(a.x - p.x)) < 36 && Math.abs(gapZ(a.z - p.z)) < 36) a.f(dt, t); } else if (!this.title) { this.things.update(dt, t, p.x, p.z, !!A); this.finds.update(dt, t, this.pos, this.pal.root.position, { v: sp, a: h.root.rotation.y }); if (!this.ride) this.follow(dt); this.foes.update(dt, t); this.builds.update(dt, t); this.wonders.update(dt, t); this.deeds.update(dt, t, sp); this.deeds.pet(dt, t); for (const a of this.alive) if (Math.abs(gap(a.x - p.x)) < 36 && Math.abs(gapZ(a.z - p.z)) < 36) a.f(dt, t); }
    if (!this.title && !A && !this.race) { this.lamps.forEach((l, i) => { const d = Math.hypot(gap(l.x - p.x), gapZ(l.z - p.z));
      if (S.fireflies && d > 2 && d < 14 && Math.random() < dt * (l.busy ? 5 : 1.6)) {
        const a = t * 1.2 + i * 2.4;
        this.sparks.add(l.lx + Math.cos(a) * .58, rnd(.7, 2.2), l.z + Math.sin(a) * .58, { color: '#ffdc75', size: .17, k: 2.4, life: 2.3, vx: -.38 * Math.sin(a), vz: .38 * Math.cos(a), vy: .34, drag: .45 });
      }
      if (d < 3) { if (!l.in) { l.in = true; this.kindle(i); } } else if (d > 4) l.in = false; }); if (sp > 1) for (const q of this.trees) if (Math.abs(gap(q.x - p.x)) < 1.2 && Math.abs(gapZ(q.z - p.z)) < 1.2 && !q.busy) this.quake(q); }
    if (this.title) { this.deeds.pet(dt, t); this.deeds.dust(dt, true, this.deeds.tryTrail, h.root.position); } // Вспышки света и места
    this.beat = !this.beat; for (const L of [...this.flares]) { L.t += dt; const end = L.t >= L.hold + L.fade, k = end ? 0 : clamp(L.t / .12) * clamp((L.hold + L.fade - L.t) / L.fade); L.on?.(k); if (this.beat || end) { this.land.light({ ...L, k: L.k * k - L.now }); L.now = L.k * k; } if (end) { this.flares.splice(this.flares.indexOf(L), 1); L.end?.(); } }
    mood(this, dt, !!this.title); if (!this.title && !this.race) { ambient(this, dt); stay(this, dt); const at = PLACES.find(q => dist(q, this.pos) < q.r); if (at && at !== this.place) { if (this.place) this.onPlace?.(at); this.place = at; } if (this.mini?.isConnected && (this.mt = (this.mt ?? 0) - dt) < 0) { this.mt = .09; this.mini.style.rotate = this.yaw + 'rad'; mini(this.mini, this); } }
    // Жизнь двора
    this.ladle.position.set(-16.6 + Math.sin(t * 2.2) * .42, .55, .4 + Math.cos(t * 2.2) * .42); this.ladle.rotation.set(Math.cos(t * 2.2) * .3, 0, -Math.sin(t * 2.2) * .3); this.star.rotation.y = t * .8; this.star.visible = this.title || p.z > -4; this.hoops.forEach((q, i) => { q.position.y += Math.sin(t * 1.1 + i * 2) * dt * .16; q.rotation.y += dt * .25; }); this.jolly = Math.max(0, (this.jolly || 0) - dt * 1.3); this.man.scale.set(1 + Math.sin(this.jolly * 20) * .1 * this.jolly, 1 - Math.sin(this.jolly * 20) * .14 * this.jolly, 1); this.pal.root.visible = this.hero.root.visible = true; this.man.rotation.z = Math.sin(t * 1.4) * .03;
    const by = (x, z) => this.title || Math.abs(x - p.x) < 24 && Math.abs(z - p.z) < 24; if (by(-16.6, .4) && Math.random() < dt * 7) this.sparks.add(-16.6 + rnd(-.6, .6), 1, .4 + rnd(-.6, .6), { color: '#5affb4', size: rnd(.18, .4), life: 1.5, vy: rnd(.6, 1.3) }); for (const [x, y, z] of this.smokes) if (by(x, z) && Math.random() < dt * 3.2) this.sparks.add(x, y, z, { color: '#a8b0b8', solid: .8, kind: SMOKE, size: .9, grow: 1.6, life: 3, vy: 1.1, vx: rnd(.1, .5), a: .4 }); if (by(14, 10) && Math.random() < dt * 14) { const [x, z] = pick([[9.6, 10.8], [18.3, 9.2], [13.6, 7.2], [17, 13.2]]); this.sparks.add(x + rnd(-.1, .1), 2.1, z, { color: '#ff8a2a', size: .34, life: .6, vy: 1.5 }); }
    const bl = t % 5.3 < .16; for (const e of this.eyes) { const l = this.title ? V3(this.cam.position.x, 0, this.cam.position.z) : this.pos, d = l.clone().sub(e.position), a = Math.atan2(d.x, d.z) - e.rotation.y; e.p.position.x = damp(e.p.position.x, clamp(Math.sin(a), -1, 1) * .52, 3, dt); e.p.position.y = damp(e.p.position.y, clamp(d.y / 28, -.45, .3), 3, dt); e.scale.y = damp(e.scale.y, bl ? .06 : 1, 24, dt); }
    this.shadowSize(); this.warm(); farStep(this); circusPose(this.wonders, dt); swimPose(this.wonders, dt); this.track(dt, w, sp); this.camera(dt); this.showHand(); this.fold(); this.search?.update(dt); { const e = this.search?.focus ?? V3(p.x, 1.1 + up + lift(p.x,p.z), p.z), q = this.screen(e), d = this.eng.dpr; env.me.value.set(e.x, e.z, this.title ? 0 : 1); const z = -e.applyMatrix4(this.cam.matrixWorldInverse).z; this.look.focusDistance = damp(this.look.focusDistance ?? 0, this.title ? 0 : Math.max(0, z), 5, dt); env.see.value.set(q.x * d, (this.h - q.y) * d, z, this.title || this.eyeMix > .75 || z < .1 ? 0 : H * .5 * this.cam.projectionMatrix.elements[5] / z * 2.3); } this.placeMoon(); this.snow.update(this.title ? V3(this.cam.position.x, 6, this.cam.position.z - 8) : V3(this.focus.x, 7 + this.gy, this.focus.z), H); this.glows.m.uniforms.reach.value = this.scene.fog.far; this.glows.size(H); this.sparks.update(dt, H);
  }
  // Прогрев: ближайший ещё не показанный кусок мира рисуется один кадр за краем экрана, чтобы потом появиться без заминки
  warm() {
    for (const o of this.hot ?? []) o.frustumCulled = true; this.hot = null; if (this.title) return; const L = this.cold ??= this.scene.children.filter(o => o.isMesh && !o.isInstancedMesh && o.frustumCulled && !o.matrixAutoUpdate && o.visible); if (!L.length || (this.tw = (this.tw ?? 0) + 1) % 2) return;
    let b = -1, bd = 95; const f = this.focus; for (let i = 0; i < L.length; i++) { const g = L[i].geometry, c = (g.boundingSphere ?? (g.computeBoundingSphere(), g.boundingSphere)).center, e = L[i].matrix.elements, d = Math.hypot(gap(c.x + e[12] - f.x), gapZ(c.z + e[14] - f.z)); if (d < bd) { bd = d; b = i; } } if (b < 0) return; const o = L.splice(b, 1)[0]; o.frustumCulled = false; this.hot = [o];
  }
  // Мир без края. Герой перешёл край: он сам и всё, что при нём, переезжает на другую сторону, и этого не видно
  cross(x, z) {
    for (const v of [this.pos, this.focus, this.cam.position, this.cl, this.pal.root.position, this.owl.root.position]) if (v) { v.x += x; v.z += z; } for (const q of this.trail) { q[0] += x; q[1] += z; }
    this.walker.shift(x, z); this.sparks.shift(x, z); this.prints.shift(x, z); this.rides.shift(x, z); this.deeds.shift(x, z); this.foes.shift(x, z); this.seen = null;
  }
  // Каждая вещь стоит в той копии мира, которая ближе к герою
  fold() { const { x, z } = this.focus; for (const o of this.scene.children) if (o.matrixAutoUpdate && !o.isInstancedMesh && !o.isPoints && !o.isLight) { const p = o.position; if (Math.abs(p.x - x) > SX / 2) p.x = near(p.x, x); if (Math.abs(p.z - z) > SZ / 2) p.z = nearZ(p.z, z); } this.batch.fold(x, z); this.clean.fold(x, z); this.town.fold(x, z); this.townS.fold(x, z); this.glows.fold(x, z, SX, SZ); this.land.under(x, z); this.sky.position.copy(this.cam.position);
    const tint = this.scene.fog.color;
    this.sky.material.uniforms.horizon.value.set(tint.r, tint.g, tint.b, this.title ? 0 : 1); }
  // Холмы. Вся жизнь на карте идёт по плоской земле, а перед самым рисованием каждая фигура поднимается на высоту холма под ней и сразу после опускается
  hillUp() {
    showCubes(this, !this.title && this.focus.x > 420);
    // Внутри транспорта не видны его корпус и седоки. После кадра возвращаем модели в мир.
    const hidden = this.hiddenRiders ??= [];
    if (this.eyeMix > (this.ride ? .55 : .78)) {
      if (this.hero.root.visible) hidden.push(this.hero.root);
      if (this.ride) {
        const mount = this.rides.cars[0].o;
        if (mount.visible) hidden.push(mount);
        if (this.ride.D.two && this.pal.root.visible) hidden.push(this.pal.root);
      }
      for (const o of hidden) o.visible = false;
    }
    const U = this.risen ??= []; U.length = 0; for (const o of this.scene.children) { if (!o.matrixAutoUpdate || o.isInstancedMesh || o.isPoints || o === this.sky || o === this.moon || o === this.moon.target || o === this.land.mesh) continue; const h = lift(o.position.x, o.position.z); if (h) { o.position.y += h; U.push(o, h); } } }
  hillDown() {
    for (const o of this.hiddenRiders) o.visible = true;
    this.hiddenRiders.length = 0;
    const U = this.risen; for (let i = 0; i < U.length; i += 2) U[i].position.y -= U[i + 1]; U.length = 0; }
  // Точка земли под пальцем: на холме луч встречает её раньше
  ground(x, y, h = 0) { let k = this.gy, g; for (let i = 0; i < 7; i++) { g = super.ground(x, y, h + k); if (!g || this.title) return g; const n = lift(g.x, g.z); if (Math.abs(n - k) < .06) break; k += (n - k) * .7; } return g.setY(h); }
  // Показ товара в лавке: питомец, транспорт, след или заклинание рядом с героем
  demo(kind, id) {
    const D = this.deeds; if (this.sample) { this.scene.remove(this.sample.o); this.sample.o.scale.setScalar(1); this.sample = null; } D.tryPet = kind === 'pet' ? id : undefined; D.tryTrail = kind === 'trail' ? id : undefined; const h = this.hero, p = h.root.position; h.pose = null; h.root.scale.setScalar(h.L.scale); h.root.rotation.x = h.root.rotation.z = 0; if (!kind) return; if (kind === 'robe') this.twirl = 1;
    if (kind === 'ride' && id) { const m = this.sample = this.rides.mount(id, 0), R = RIDES[id], q = m.o; q.position.set(0, 0, 0); q.rotation.set(0, 0, 0); q.updateMatrixWorld(true); this.scene.add(q); const b = new T.Box3().setFromObject(q), z = b.getSize(V3()); this.fit = Math.min(1, 2.2 / (Math.max(b.max.y, R.seat[1] + 1.55) - Math.min(0, b.min.y)), 2.6 / (z.x * .55 + z.z * .8)); h.pose = R.pose === undefined ? 'sit' : R.pose; return; }
    if (kind === 'wand') { h.play('Spellcast_Shoot', { speed: 1.5 }); const W = WANDS[id]; this.after(.14, () => { const a = V3(); h.tip.getWorldPosition(a); for (let i = 0; i < (W.n ?? 1); i++) this.after(i * .12, () => this.magic.bolt('light', a, () => V3(p.x + .7, 1.5 + (i % 3) * .35, p.z + .2), W).then(q => this.magic.boom('light', q, .4, W.c, W.kind))); }); }
    if (kind !== 'spell') return; h.play('Spellcast_Shoot', { speed: 1.5 }); this.after(.14, () => { const a = V3(), c = SPELLS[id], to = V3(p.x + .75, 1.9, p.z + .1); h.tip.getWorldPosition(a); if (id === 'dance') { h.play('Dance'); sfx.merge(); this.sparks.ring(to, 24, { color: c.c[0], kind: 5, speed: 2, size: .3 }); } else if (id === 'stars') for (let i = 0; i < 3; i++) this.after(i * .25, () => this.magic.meteor(V3(p.x + rnd(-1, 1), .2, p.z - rnd(.3, 1)))); else if (id === 'wind') this.magic.gale(V3(p.x - 1, 0, p.z - 1.4), 1.57, 2, () => {}, 1.8); else this.magic.bolt(id, a, () => to).then(q => this.magic.boom(id, q, .35)); });
  }
  // Чудо из лавки прямо на прогулке
  async wonder(name) { const p = this.pos; if (name === 'salute') { sfx.win(); this.sparks.fireworks(V3(p.x, 5, p.z - 2), 14, .34, this); for (let i = 0; i < 6; i++) this.after(i * .6, () => this.flare({ x: p.x + rnd(-4, 4), y: 2, z: p.z + rnd(-4, 4), r: 12, c: pick(['#ffd24a', '#ff6bd0', '#5ae0ff', '#8dff6a']), k: 2, hold: .1, fade: .7 })); return; } this.gala = show(this); await this.gala.play({ sky: .2 }, name); this.gala = null; }
  screen(p) { return super.screen(V3(near(p.x, this.focus.x), p.y + lift(p.x, p.z), nearZ(p.z, this.focus.z))); }
  // Под каким углом смотреть, чтобы дом или гора не закрывали героя
  over() { let a = 0; const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), { x: X, z: Z } = this.pos, h0 = lift(X, Z) + (this.lift || 0); if (Z < EDGE || X > FAR) for (let d = 2; d < 20; d += 2) { const r = lift(X + sn * d, Z + cs * d) - h0; if (r > 0) a = Math.max(a, Math.min(1.25, Math.atan((r + 1.6) / d))); } if (this.lift > 1.5) return a; for (const [x, z, r, h] of this.tall) { const u = gap(x - X), v = gapZ(z - Z), dz = u * sn + v * cs, dx = Math.abs(u * cs - v * sn); if (dz < 0 || dz > r + 9 || dx > r + 1.4) continue; const k = clamp((r + 1.4 - dx) / 1.6); a = Math.max(a, k * Math.min(1.34, Math.atan((h * .85 - 1) / Math.max(.4, dz - r * .55)))); } return a; }
  surface(p) {
    const x = wrap(p.x), z = wrapZ(p.z);
    if ((p === this.pos && PERCH.on) || deck(x, z) !== null) return 'hard';
    const h = deep(x, z), sea = x >= 230 && x <= 342, lake = x >= 355 && x <= 471;
    if ((sea || lake) && h < SEA_Y) return h < -.95 || WET.y < -2 ? 'submerged' : 'water';
    if (this.land.paved(x, z)) return 'hard';
    if (sea && h < 2.2) {
      const d = coast(z) - x, road = d + lane(z);
      if (road > 16.6 && road < 28.6) return 'hard';
      if (d < 16.6) return z > 65 || z < -237 || d > 9 ? 'sand' : 'hard';
    }
    if (lake && z > -77 && lakeAt(x, z) < 1.29) return 'sand';
    // Цвет уже запечён в сетке рельефа вместе с травой и снежными вершинами.
    const i = ((Math.floor(z) - EZ) * SX + Math.floor(x) - EDGE) * 3;
    const r = HUE3[i], g = HUE3[i + 1], b = HUE3[i + 2];
    if ((x < FAR && Math.min(r, g, b) > .88) || (lake && snowy(z) > .5 && h > .2)) return 'snow';
    return g > Math.max(r, b) * 1.22 ? 'grass' : 'hard';
  }
  scatter(p, ground, k) {
    if (ground === 'submerged') return; // За гребки и ныряние отвечает swimPose.
    if (ground === 'water') {
      if (p !== this.pos || this.wonders.aura?.K.gear || (k < .75 && this.t < this.nextWave)) return;
      this.nextWave = this.t + .28;
      ripple(p, .38 + k * .54);
      this.sparks.burst(V3(p.x, SEA_Y - lift(p.x, p.z) + .07, p.z), Math.ceil(7 * k), { color: '#cbf7ff', speed: 1.4 + k, size: .18, solid: .82, life: .55, grav: 7 });
    } else if (ground === 'grass') {
      if (k < .4 || (k < .75 && Math.random() < .55)) return;
      this.sparks.burst(V3(p.x, .14, p.z), k < .75 ? 2 : Math.ceil(6 * k), { color: ['#94c443', '#e6c25d', '#61aa51'], kind: LEAF, solid: 1, spin: 6, speed: 1.25 + k * 1.6, size: .32, life: .84, grav: 4 });
    } else if (ground === 'ice') {
      this.sparks.ring(p, 12, { color: '#b6edff', speed: 3 * k, size: .16, vy: 1, grav: 3 });
    } else if (ground !== 'hard' || k >= .75) {
      const color = ground === 'snow' ? '#dfe8ff' : ground === 'sand' ? '#eac085' : '#baa99a';
      this.puff(p, Math.ceil((k >= .75 ? 10 : 6) * k), k, color);
    }
  }
  puff(p, n = 6, k = 1, color = '#dfe8ff') { for (let i = 0; i < n; i++) this.sparks.add(p.x + rnd(-.2, .2), .08, p.z + rnd(-.2, .2), { color, solid: .85, kind: SMOKE, size: .22 * (.5 + k), life: .5, vy: rnd(.4, 1.1), vx: rnd(-1, 1) * k, vz: rnd(-1, 1) * k, grav: 2, a: .6 }); }
  // Подпрыгнуть на высоту y
  leap(y) { this.vy = Math.sqrt(30 * y); this.air = .01; this.deeds.extraJumps = 0; this.hero.play('Jump_Full_Short', { speed: 1.1, half: false }); this.hero.face('joy', 1.4); if (!this.ride && !this.wonders.trip) this.scatter(this.pos, this.surface(this.pos), .8); }
  // Фонарь: герой зажигает его издалека, он горит несколько секунд и гаснет, можно зажечь снова
  kindle(i) {
    const l = this.lamps[i], from = V3(), lx = near(l.lx, this.pos.x), lz = nearZ(l.z, this.pos.z); if (l.busy) return; l.busy = true; this.hero.tip.getWorldPosition(from); this.hero.play('Spellcast_Shoot', { speed: 1.7 }); sfx.whoosh();
    this.tween(.35, k => { this.sparks.add(from.x + (lx - from.x) * k, from.y + (2.6 - from.y) * k + Math.sin(k * 3.14) * .8, from.z + (lz - from.z) * k, { color: '#ffc46a', size: .55, life: .4 }); }).then(() => this.blaze(i, true));
  }
  // Фонарь вспыхнул. own = герой уже бросил в него искру
  blaze(i, own) { const l = this.lamps[i]; if (l.busy && !own) return; l.busy = true; { const n = ++this.burn; sfx.chime(n - 1); this.sparks.burst(V3(l.lx, 2.6, l.z), 34, { color: ['#ffd24a', '#ff9a3c', '#fff'], speed: 3.2, kind: STAR, spin: 4, life: 1.3 }); this.flare({ x: l.lx, y: 2.6, z: l.z, r: 9, c: '#ffa94a', k: 2.4, hold: 2.8, fade: .9, on: k => this.glows.on(this.g0 + i, k), end: () => { l.busy = false; this.burn = Math.max(0, this.burn - 1); } }); if (n > 3 && own) this.onLamp?.(n, V3(l.lx, 2.6, l.z)); }
  }
  // Ель качается и роняет снег, а иногда и находку
  quake(q) { q.busy = true; const a = Math.atan2(gap(q.x - this.pos.x), gapZ(q.z - this.pos.z)); sfx.flap(); for (let i = 0; i < 34; i++) { const r = rnd(1.5), e = rnd(6.28); this.sparks.add(q.x + Math.sin(e) * r, rnd(1.6, 4.4), q.z + Math.cos(e) * r, { color: '#eef4ff', solid: .9, kind: i % 3 ? SMOKE : FLAKE, size: rnd(.2, .5), life: rnd(.8, 1.7), vy: rnd(-.6, .4), grav: 3.4, spin: 2, a: .75 }); } if (Math.random() < .3) this.after(.35, () => this.finds.put(pick(['coin', 'candy', 'star', 'feather']), q.x + Math.sin(a + 3.14) * 1.5, q.z + Math.cos(a + 3.14) * 1.5, true, 2.6)); this.tween(1.5, k => this.field.tilt(q, Math.sin(k * 21) * .13 * (1 - k), a), x => x).then(() => { q.busy = false; }); }
  // Вещь ударилась, поднялась или улетела
  toy(q, what, k) {
    const p = q.o.position; if (what === 'lift') { this.sparks.add(p.x + rnd(-.6, .6), p.y + rnd(-.6, .6), p.z + rnd(-.6, .6), { color: pick(['#c8a8ff', '#fff', '#8fd8ff']), kind: STAR, size: .3, life: .7, spin: 5, vy: .6 }); return; } if (what === 'throw') { sfx.whoosh(); this.sparks.ring(p, 18, { color: '#c8a8ff', speed: 4, size: .28 }); return; }
    if (what === 'burst') { sfx.crack(); this.sparks.burst(p, 60, { color: ['#fff', '#dfe8ff'], solid: .9, kind: SMOKE, speed: 5, size: .6, life: 1.2, a: .8 }); if (dist(p, this.pos) < 14) this.finds.put(pick(['gift', 'gem', 'coin']), p.x, p.z); return; }
    if (dist(p, this.pos) > 16) return; this.builds.bump(q, k); this.sparks.burst(V3(p.x, p.y, p.z), 4 + k * 10, { color: [q.k.dust, '#fff'], speed: 1.6 + k * 2, size: .22, life: .6 }); if (this.t - (this.knock ?? 0) < .12) return; this.knock = this.t; const n = q.k.snd; n === 'thud2' ? sfx.stone() : n === 'chime2' ? sfx.chime(Math.floor(rnd(10))) : n === 'dong2' ? sfx.dong(3) : n === 'hit2' ? sfx.boing() : n === 'crack2' ? sfx.stone() : sfx[n]();
  }
  // Житель заметил героя: звук, искры и своя повадка
  greet(k, r, touched = false) {
    const p = V3(r.x, r.y + (k.s ?? 1) * 1.25, r.z), S = this.sparks, audible = this.t - (this.heard ?? -9) > (touched ? .35 : this.still >= .8 ? .8 : 2); if (audible) { this.heard = this.t; sfx[CRY[k.id] ?? CRY[k.do]]?.(Math.floor(rnd(4))); } const D = k.do;
    if (k.act && !this.title) this.wonders.greet(r); if (k.talk && audible && !this.title && this.still > .7) { const t = pick(k.say); if (this.onNote?.(t, 0, hasLine(t), r) && !hasLine(t)) mutter(k.talk, 'bye'); }
    if (D === 'breath') this.deeds.breathe(r); else if (D === 'fire' && k.tint) this.deeds.breathe(r); else if (D === 'tease') this.deeds.tease(r); else if (D === 'cast') { S.burst(p, 26, { color: [pick(['#8fd8ff', '#ffb0e0', '#c8ff9a']), '#fff'], speed: 3, kind: STAR, spin: 4 }); this.flare({ x: r.x, y: 2, z: r.z, r: 6, c: '#8fc8ff', k: 1.2, hold: .4, fade: .8 }); } else if (D === 'thud') { this.shake = .12; S.ring(V3(r.x, .2, r.z), 24, { color: '#dfe4ee', solid: .8, kind: SMOKE, speed: 5, size: .7, a: .5 }); }
    else if (D === 'roar') {
      this.shake = .065;
      this.flare({ x:r.x, y:4, z:r.z+4, r:10, c:'#ff943a', k:1.3, hold:1.5, fade:.8 });
      this.after(.32, () => this.magic.breath('fire', () => {
        const a = r.a+r.look, d = r.s*(r.k??1), x = near(r.x,this.focus.x), z = nearZ(r.z,this.focus.z);
        return { p: V3(x+d*(.4*Math.sin(r.a)+1.39*Math.sin(a)),r.y+(r.dy??0)+1.46*d,z+d*(.4*Math.cos(r.a)+1.39*Math.cos(a))), a, down:-.12 };
      },1.5,6));
    }
    else if (D === 'fire') { for (let i = 0; i < 24; i++) this.after(i * .022, () => S.add(r.x + Math.sin(r.a) * .5, .55, r.z + Math.cos(r.a) * .5, { color: pick(['#ff7a1e', '#ffd05a']), size: .42, life: .5, vx: Math.sin(r.a) * 4, vz: Math.cos(r.a) * 4, vy: rnd(.3, 1.2) })); this.flare({ x: r.x, y: 1, z: r.z, r: 5, c: '#ff8a3a', k: 1.6, hold: .4, fade: .5 }); } else if (D === 'rage') { for (let i = 0; i < 40; i++) S.add(r.x + rnd(-2.4, 2.4), rnd(3, 5), r.z + rnd(-1.4, 1.4), { color: '#eef4ff', solid: .9, kind: SMOKE, size: .4, life: 1.4, grav: 4, a: .8 }); this.shake = .08; }
    else if (D === 'splash') { for (let i = 0; i < 50; i++) { const a = rnd(6.28); S.add(r.x + Math.sin(a) * 1.4, .2, r.z + Math.cos(a) * 1.4, { color: '#bfe6ff', size: .3, life: 1.1, vy: rnd(4, 8), vx: Math.sin(a) * 1.4, vz: Math.cos(a) * 1.4, grav: 12 }); } } else if (D === 'glow') { this.flare({ x: r.x, y: 1.6, z: r.z, r: 10, c: '#bcd8ff', k: 2, hold: .8, fade: 1.4 }); S.ring(p, 26, { color: '#dfeaff', speed: 5, kind: STAR }); } else if (D === 'scream') { for (let i = 0; i < 3; i++) this.after(i * .16, () => S.ring(p, 16, { color: '#ffd08a', speed: 4 + i, size: .24 })); } else S.burst(p, 9, { color: ['#fff', '#ffe6a8'], speed: 1.8, size: .22, kind: STAR, spin: 4 });
    if (!this.title && !P.met.includes(k.id)) { P.met.push(k.id); save(); this.onMeet?.(k); }
  }
  // Зелье действует несколько секунд
  drink(id) { this.charm = { id, t: 13 }; sfx.spell(1); this.sparks.burst(this.pos.clone().setY(1.2), 60, { color: [CHARMS[id][1], '#fff'], speed: 4.5, kind: STAR, spin: 5, life: 1.5 }); this.onCharm?.(CHARMS[id][0]); }
  brew(dt, sp) {
    const C = this.charm, h = this.hero, p = this.pos, c = CHARMS[C.id][1], to = C.t > .6 ? { grow: 1.75, tiny: .5 }[C.id] ?? 1 : 1; C.k = damp(C.k ?? 1, to, 6, dt); h.root.scale.setScalar(h.L.scale * C.k); if (Math.random() < dt * 16) this.sparks.add(p.x + rnd(-.5, .5), rnd(.2, 1.7) + this.air, p.z + rnd(-.5, .5), { color: c, kind: STAR, size: .24, life: .9, vy: .7, spin: 4 });
    if (C.id === 'rainbow' && sp > .5) for (let i = 0; i < 7; i++) this.sparks.add(p.x, .25 + i * .2 + this.air, p.z, { color: ['#ff4a4a', '#ff9a2e', '#ffe04a', '#5ae06a', '#4ac8ff', '#5a6aff', '#c86aff'][i], size: .42, life: 1.9 }); if ((C.t -= dt) < 0) { h.root.scale.setScalar(h.L.scale); this.charm = null; this.puff(p, 14); sfx.pop(); }
  }
  // Второй герой бежит по следам первого, а на остановках веселится
  follow(dt) {
    const q = this.pal, L = this.trail, p = this.pos, a = q.root.position, end = L.at(-1); if (!end || Math.hypot(end[0] - p.x, end[1] - p.z) > .35) L.push([p.x, p.z]); let v = 0, dir;
    if (Math.hypot(a.x - p.x, a.z - p.z) > 16) { const b = this.hero.root.rotation.y + 2.6; a.set(p.x + Math.sin(b) * 2.1, 0, p.z + Math.cos(b) * 2.1); this.puff(a, 14); L.length = 0; dir = this.hero.root.rotation.y; }
    else if (L.length > 6) { v = Math.min((L.length - 5) * 1.5, this.walker.speed * 1.25); let go = v * dt; while (go > 0 && L.length > 5) { const [x, z] = L[0], d = Math.hypot(x - a.x, z - a.z); if (d <= go) { a.x = x; a.z = z; L.shift(); go -= d || .01; } else { a.x += (x - a.x) / d * go; a.z += (z - a.z) / d * go; dir = Math.atan2(x - a.x, z - a.z); go = 0; } } this.idle = 0; }
    else { dir = Math.atan2(p.x - a.x, p.z - a.z); if ((this.idle += dt) > 3.4) { this.idle = rnd(-3.5, 0); const w = pick(['Cheer', 'Jump_Full_Short', 'Spellcast_Shoot', 'Cheer']); q.play(w, { speed: 1.1 }); q.face('joy', 2); if (w === 'Spellcast_Shoot') { const e = V3(); q.tip.getWorldPosition(e); this.after(.3, () => this.sparks.burst(e.setY(2.4), 40, { color: [pick(['#8fd8ff', '#ffb0e0', '#c8ff9a', '#ffd24a']), '#fff'], speed: 3.4, kind: STAR, spin: 4, life: 1.4 })); } else if (Math.random() < .4) this.onTalk?.('pal', a); } }
    a.y = damp(a.y, 0, 6, dt); q.update(dt, v, dir); const [r, g, b] = this.land.at(a.x, a.z); q.lamp.setRGB(r * .3, g * .3, b * .3); if (v > 1 && (this.pf = (this.pf ?? 0) + v * dt) > .6) { this.pf = 0; this.scatter(a, this.surface(a), .33); }
  }
  // Радость обоих героев
  joy(text, p) { for (const h of [this.hero, this.pal]) { h.play('Cheer', { speed: 1.1 }); h.face('joy', 2.4); } sfx.win(); this.sparks.fireworks(V3(p.x, 5, p.z - 2), 5, .25, this); this.onJoy?.(text); }
  // Совёнок переносит героев в другое место
  carry(x, z) {
    if (this.wonders?.trip && this.wonders.gulf.gear && this.wonders.gulf.id === 'fluff') {
      this.wonders.trip = null; this.air = this.vy = 0; gearOff(this.wonders);
    }
    if (dist(this.pos, { x, z }) > 10) { this.still = 0; document.querySelector('#news .toast')?.remove(); }
    unperch(this); x = wrap(x); z = wrapZ(z); this.pos.set(x, 0, z); this.focus.set(x, 0, z); this.body.setTranslation({ x, y: 1, z }, true); this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.pal.root.position.set(x - 1.4, 0, z + .8); this.owl.root.position.set(x + 1, 3, z); this.trail = []; this.rides.drop(); this.seen = null; this.walker.stop(); this.gy = lift(x, z); }
  wandPoint(p) {
    if (!this.sleeve.visible) return this.hero.tip.getWorldPosition(p);
    this.lightTip.getWorldPosition(p); p.y -= lift(p.x, p.z); return p;
  }
  showHand() {
    this.sleeve.visible = this.eyeMix > .94 && !this.ride && !this.builds.hold;
    if (!this.sleeve.visible) return;
    const h = this.hero, c = this.cam, D = this.deeds, t = this.t, step = this.pace * this.stride;
    const pulse = Math.sin(Math.PI * clamp((D.wait - D.cool) / .36 || 0));
    c.updateMatrixWorld(); this.sleeve.matrix.copy(c.matrixWorld); this.sleeve.matrixWorldNeedsUpdate = true;
    const y = .48 / c.projectionMatrix.elements[5], x = y * c.aspect;
    this.grip.position.set(x * ((this.wide ? .32 : .7) + .035 * step - .11 * pulse), y * ((this.wide ? -.54 : -.41) + .016 * Math.sin(t * 2) + .03 * step + .12 * pulse), -.48 - .08 * pulse);
    this.grip.scale.setScalar(y * (this.wide ? 2.1 : 1.52));
    this.grip.rotation.set(-.72 - pulse * .22, 0, .18 + .03 * step + clamp(this.turning, -4, 4) * .024);
    this.rod.geometry = h.wand.geometry; this.rod.scale.setScalar(.38 / h.tip.position.y);
    this.lightTip.position.y = h.tip.position.y; this.lightTip.material.color.copy(h.tip.material.color);
    this.lightTip.scale.setScalar((.115 + .08 * pulse) / this.rod.scale.x);
  }
  camera(dt) {
    const graphics = !this.title && !this.race;
    this.sky.material.uniforms.meteors.value = graphics && S.meteors;
    this.look.lensLight = graphics;
    this.look.softFocus = graphics && !!S.softFocus;
    this.look.grain = graphics && S.grain;
    this.look.warmGlow = graphics && S.warmGlow;
    const tint = this.moon.color, foggy = graphics && S.mist && !this.wonders.circ.on;
    env.mist.value.set(tint.r, tint.g, tint.b, foggy ? this.t : 0);
    const feet = this.hero.root;
    this.land.u.foot.value.set(feet.position.x, feet.position.z, feet.scale.x, graphics && feet.visible && !this.ride ? clamp(1 - this.air / 1.6) : 0);
    const c = this.cam; if (!this.title) this.hero.look = null; if (this.title) { this.ck = this.gy = env.up.value = 0; c.near = .1; // заставка: герои на фоне башни и сияния
      const t = this.t, w = this.wide, dx = -.1875, dz = -.982, B = V3(5.2, 0, 6.9), at = (r, f, y = 0) => V3(B.x - dz * r + dx * f, y, B.z + dx * r + dz * f), one = this.title >= 2, own = this.title === 3; // F = свободная от кнопок часть экрана, span = сколько метров по высоте в неё помещается
      const hello = this.hello != null && this.title === 2 ? Math.sin(Math.PI * clamp((t-this.hello)/1.8)) ** 2 : 0;
      const F = w ? [.25, .53, .9] : own ? [.5, .3, .42] : [.5, .42, .57], span = (own ? 2.75 : w ? 3.5 : one ? 4 : 3.6) * (1 - .39 * hello); c.fov = w ? 40 : 58; const height = span / F[2], width = this.w / this.h * (w ? .5 : 1);
      const d = (one ? height : Math.max(height, 4.4 / width)) / 2 / Math.tan(c.fov * Math.PI / 360); this.off = [(.5 - F[0]) * this.w, (.5 - F[1]) * this.h]; c.setViewOffset(this.w, this.h, ...this.off, this.w, this.h); this.k = 0; c.position.copy(at(Math.sin(t * .17) * .3, -d, 1.3 + Math.sin(t * .23) * .06)); this.cl = at((own ? -.12 : one && !w ? .2 : one ? .3 : 0) - .55 * hello, 0, own ? 1.1 : 1.45 + .15 * hello); c.lookAt(this.cl); this.wand.position.copy(at(-1.4, -3, 2.6)); this.wand.intensity = 14; this.focus.copy(B);
      this.heroes.forEach((h, i) => {
        if (!h.root.visible) return;
        h.look = c.position;
        const me = h === this.hero, s = i < 2 ? -1 : 1;
        const r = own ? -.12 : one ? (me ? -.35 : 1) : (i - 1.5) * .92 + s * .1, f = one && !me ? .9 : 0;
        h.root.position.lerp(at(r, f), Math.min(1, dt * 5)); if (this.t < .1) h.root.position.copy(at(r, f)); h.update(dt, 0, .19 - (one ? (me ? -1 : 1) : s) * .12);
      });
      const o = this.owl.root, st = this.owl.stage; o.position.copy(st ? at(own ? .92 : one ? .55 : 0, .5, (own ? 1.5 : one ? 2.1 : 2.4) + Math.sin(t * 2.2) * .08) : own ? at(.85, 0, 0) : at(one ? .32 : 0, -.4, 0)); if (own) { this.pal.root.visible = false; const h = this.hero, m = this.sample; if (this.twirl > 0) { this.twirl = Math.max(0, this.twirl - dt / 3.4); h.root.rotation.y = .31 + smooth(1 - this.twirl) * 6.283; } // мантию видно со спины
        if (m) { const R = RIDES[m.id], q = m.o, v = V3(...R.seat); q.scale.setScalar(this.fit); q.position.copy(at(-.05, 0, R.h > .9 ? .3 + Math.sin(t * 1.6) * .06 : 0)); q.rotation.set(0, 1.05 + Math.sin(t * .6) * .55, 0); q.updateMatrixWorld(true); q.localToWorld(v); h.root.position.copy(v); h.root.rotation.set(0, q.rotation.y, 0); h.root.scale.setScalar(h.L.scale * this.fit); h.root.updateMatrixWorld(true); m.update(dt, R.v * .5, 0, h); } }
      o.rotation.y = .19 - .15; this.owl.flap = st ? 1 : 0; return; }
    const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), L = this.lenses[this.lens];
    const close = this.closeView(), orbit = close && L.orbit, steady = close && L.rush, fog = this.scene.fog;
    if (close) {
      const reach = Math.min(fog.far, this.reach() + (1 - this.eyeMix) * this.dist * this.range);
      fog.near = Math.min(fog.near, reach * .44); fog.far = reach;
    }
    const degrees = (this.wide ? 65 : 79) * Math.PI / 360;
    const eyeFov = 360 / Math.PI * Math.atan(Math.tan(degrees) * 100 / S.cameraZoom[0]);
    const normal = steady ? 59 : close ? this.wide ? 50 : 58 : 45;
    const fov = normal + (eyeFov - normal) * this.eyeMix;
    if (c.fov !== fov) { c.fov = this.eyeMix > .001 || Math.abs(c.fov - fov) < .2 ? fov : damp(c.fov, fov, 3, dt); c.updateProjectionMatrix(); } const f = this.focus, sail = this.wonders?.gulf?.gear, fast = this.quick = damp(this.quick ?? 5, sail ? 14 : 5, 3, dt), far = !steady && f.z > -27 && Math.abs(f.x) < 25 ? clamp((-f.z - 4) / 5) * clamp((Math.abs(f.x) - 5) / 4) : 0, up = ((this.lift || 0) + (this.race ? 0 : this.high = damp(this.high ?? 0, Math.max(0, this.air - 2.4), fast, dt))) * (this.full = damp(this.full ?? .72, sail ? 1 : .72, 3, dt)), lead = this.ride ? (this.race ? this.race.ahead() : .28) : 0, d = this.dist * this.range * (this.wide2 = damp(this.wide2, this.race ? this.race.zoom : this.foes.boss && !close ? 1.3 : 1, 2, dt)) * (1 - .1 * far) * (steady ? 1 : (1 + .055 * (this.lift || 0)) * (1 + .5 * Math.max(0, (this.tilt ?? .84) - 1.11))), a = this.tilt = damp(this.tilt ?? .84, orbit ? this.orbitTilt : Math.max(this.race ? .7 : .84 + .27 * far + (L.tilt - .84) * this.framing, steady ? 0 : this.over()), orbit ? 14 : 2.6, dt); // у дальних станций смотрим круче, чтобы крыши не закрывали героя
    const B = this.race || close ? null : this.foes.boss, bk = B ? .42 : 0, bx = B ? clamp(gap(B.x - this.pos.x) * bk, -4, 4) : 0, bz = B ? clamp(gapZ(B.z - this.pos.z) * bk, -5, 4) : 0; f.x = damp(f.x, this.pos.x + bx + (lead && this.ride.vx * lead), fast, dt); const rail = clamp((this.pos.z - 50) / 6) * clamp((66 - this.pos.z) / 4) * clamp((22 - Math.abs(this.pos.x + 47)) / 6); f.z = damp(f.z, this.pos.z + bz + (lead && this.ride.vz * lead) - (this.wide ? .4 : 1) + (close ? 0 : rail * (this.wide ? 4.4 : 2.6)), fast, dt); // на перроне видно поезд
    this.gy = damp(this.gy, PERCH.on ? PERCH.y : lift(f.x, f.z), fast, dt); env.up.value = this.gy; const ahead = this.wide ? .4 : 1, look = ahead + this.framing * (d * (orbit ? .26 : this.wide ? .09 : this.h < 700 ? .02 : .075) - ahead);
    const x = f.x - sn * look, z = f.z + ahead - cs * look, radius = Math.cos(a) * d;
    const raise = close ? this.framing : 0;
    const to = V3(x + sn * radius, this.gy + up + Math.sin(a) * d + raise, z + cs * radius), at = V3(x, this.gy + up + .8 + .53 * raise, z), ck = this.ck = damp(this.ck ?? 0, this.care ? 1 : 0, 5, dt); const nr = ck > .9 ? (this.wide ? 2.3 : 3.6) : .1; if (this.cam.near !== nr) { this.cam.near = nr; this.cam.updateProjectionMatrix(); } if (ck > .004) { const X = this.pos.x + 1, Z = this.pos.z + 1.1; to.lerp(V3(X + (this.wide ? -1 : 0), this.gy + 1.7, Z + (this.wide ? 3.9 : 5)), ck); at.lerp(V3(X + (this.wide ? -1 : 0), this.gy + (this.wide ? .5 : -.35), Z), ck); }
    if (!close) vista(this, to, at, dt);
    const clearance = Math.max(0, lift(to.x, to.z) + 2 - to.y);
    to.y += clearance; if (steady) at.y += clearance;
    if (this.eyeMix > .001) {
      const eye = V3();
      if (this.ride) {
        const { seat, eye: [height, forward] } = this.ride.D;
        const p = this.rides.cars[0].o.position;
        eye.set(p.x - sn * forward - cs * seat[0], p.y + height + lift(p.x, p.z), p.z - cs * forward + sn * seat[0]);
      } else {
        const root = this.hero.root.position;
        this.hero.eyes[0].getWorldPosition(eye);
        this.eyeHeight = damp(this.eyeHeight ?? eye.y - root.y, eye.y - root.y, 6, dt);
        eye.set(root.x - sn * .18, root.y + this.eyeHeight + lift(root.x, root.z), root.z - cs * .18);
      }
      to.lerp(eye, this.eyeMix);
      at.lerp(eye.add(V3(-sn * 5, -.85, -cs * 5)), this.eyeMix);
    }
    this.k = Math.min(1, (this.k ?? 1) + dt / 1.6); if (this.k < 1) { const e = 1 - Math.pow(1 - this.k, 3); c.position.lerp(to, e * .2 + (this.k > .9 ? .3 : 0)); this.cl.lerp(at, e * .22 + (this.k > .9 ? .3 : 0)); c.lookAt(this.cl); c.setViewOffset(this.w, this.h, this.off[0] * (1 - e), this.off[1] * (1 - e), this.w, this.h); } else { if (c.view?.enabled) c.clearViewOffset(); c.position.copy(to); c.lookAt(at);
      if (Math.abs(this.bank) > .0001) c.rotateZ(this.bank);
      if (close) { c.translateX(this.sway); c.translateY(this.bob); }
    }
  }
}

