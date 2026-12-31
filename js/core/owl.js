// Совёнок Уголёк: яйцо, птенец, помощник и большая сова, на которой можно летать.
import { T } from './engine.js';
import { clayMat, shinyMat } from './assets.js';
import { bead, petal, head } from './forms.js';
import { clay, LOW } from './clay.js';

const plumage = { ...LOW, ball: new T.SphereGeometry(1, 16, 11) };
const Q = Math.PI / 2, D = '#33235e', P = '#6b53d0', E = '#ff8a34';
const scallop = (rows, y0, z, r) => Array.from({ length: rows }, (_, j) => Array.from({ length: 4 - (j % 2) }, (_, i, a) => { const x = (i - (3 - j % 2) / 2) * .13; return [petal, ['#ffb978', '#ffe8c6'], x, y0 - j * .1, z - x * x * 1.1 - Math.abs(j - 1) * .02, [r, r * 1.18, .083], [.25, x * 1.4, 0]]; })).flat();
const BODY = [['ball', [D, P], 0, .44, -.02, [.42, .46, .38]], ['ball', ['#ff9c50', '#ffdcae'], 0, .38, .12, [.32, .36, .28]], ...scallop(4, .56, .4, .078), [head, [P, '#7d66e6'], 0, .92, 0, [.45, .38, .39]], ...[-1, 1].flatMap(s => [['ball', ['#e6d8ff', '#fff'], s * .19, .94, .25, [.22, .22, .13]], ['cone', [P, E], s * .33, 1.3, -.02, [.12, .36, .09], [-.1, 0, -s * .5]], ['cone', ['#7d66e6', '#ffc061'], s * .22, 1.27, .06, [.07, .22, .06], [0, 0, -s * .3]], [bead, '#ffb03a', s * .16, .03, .17, [.1, .05, .15]], [bead, '#ffb03a', s * .23, .03, .27, [.035, .035, .06]], [bead, '#ffb03a', s * .1, .03, .27, [.035, .035, .06]]]), ['cone', ['#ffcf5a', '#ff8a2a'], 0, .84, .42, [.075, .2, .085], [2.35, 0, 0]], ['cone', [E, D], 0, .22, -.44, [.2, .46, .07], [2.1, 0, 0]]];
const WING = s => [['ball', [E, P], s * .1, -.16, 0, [.1, .34, .24], [0, 0, s * .1]], ...[0, 1, 2].map(i => [petal, ['#ffb45c', E], s * .13, -.4 + i * .03, -.12 + i * .11, [.084, .18, .11], [0, Q, s * .1]])];
const BIG = s => [['ball', [P, D], s * .42, 0, 0, [.5, .07, .26]], ...[0, 1, 2, 3, 4].map(i => [petal, i % 2 ? [E, '#ffb45c'] : ['#7d66e6', P], s * (.42 + i * .17), -.01 - i * .004, -.2 + i * .02, [.15, .39 - i * .02, .125], [Q, -s * (.12 + i * .17), 0, 'YXZ']])];
// Летящая сова: лапы поджаты, хвост веером
const FLY = [...BODY.filter(l => l[1] !== '#ffb03a'), ...[-2, -1, 1, 2, 0].map(i => [petal, i % 2 ? ['#7d66e6', P] : [E, '#ffb45c'], i * .11, -.16 + Math.abs(i) * .03, -.14, [.124, .38, .13], [.1, 0, -i * .24]])];
const EGG = [['ball', ['#ffb98a', '#fff1dc'], 0, .42, 0, [.36, .46, .36]], ...[[.2, .6, .24, .07], [-.18, .42, .3, .08], [.05, .22, .3, .06], [-.1, .74, .18, .05], [.28, .34, .18, .05], [-.28, .62, .05, .06], [.1, .8, -.1, .05]].map(([x, y, z, r]) => ['ball', '#ff8a4a', x, y, z, [r, r, r * .6], [0, Math.atan2(x, z), 0]])];

export class Owl {
  constructor(stage = 1, { fly = false, low = false } = {}) {
    this.root = new T.Group(); this.in = new T.Group(); this.root.add(this.in); this.t = 0; this.hop = 0; this.flap = fly ? 1 : 0; this.wide = fly; const mk = (l, m = clayMat, p = this.in) => { const o = new T.Mesh(clay(l, low ? LOW : l === EGG ? undefined : plumage), m); o.castShadow = !low; p.add(o); return o; };
    this.egg = mk(EGG); this.bird = new T.Group(); this.in.add(this.bird); mk(fly ? FLY : BODY, clayMat, this.bird); this.wings = [-1, 1].map(s => { const w = mk(fly ? BIG(s) : WING(s), clayMat, this.bird); w.position.set(s * .36, fly ? .62 : .66, -.02); return w; });
    this.eyes = [-1, 1].map(s => { const e = new T.Group(); mk([['ball', ['#ff8a1e', '#ffd34a'], 0, 0, 0, [.125, .135, .06]], ['ball', '#170d26', 0, 0, .035, [.075, .085, .04]]], shinyMat, e); const h = new T.Mesh(new T.SphereGeometry(.028, 8, 8), new T.MeshBasicMaterial({ color: new T.Color(2, 2, 2) })); h.position.set(.035, .045, .07); e.add(h); e.position.set(s * .19, .95, .355); e.rotation.y = s * .22; this.bird.add(e); return e; });
    this.scarf = mk([['ring', ['#17b3a6', '#5ff0dc'], 0, .7, .02, [.33, .3, .42], [1.5, 0, 0]], ['slab', '#17b3a6', .2, .52, .34, [.14, .3, .05], [-.2, .3, .15]]], clayMat, this.bird); this.crown = mk([['tube', ['#ff9d1e', '#ffd24a'], 0, 1.3, 0, [.17, .09, .17]], ...Array.from({ length: 5 }, (_, i) => ['pyr', '#ffd86a', Math.sin(i * 1.2566) * .16, 1.4, Math.cos(i * 1.2566) * .16, [.05, .16, .05]])], shinyMat, this.bird); this.set(stage);
  }
  set(st) { this.stage = st; this.egg.visible = st === 0; this.bird.visible = st > 0; this.scarf.visible = st > 1; this.crown.visible = st > 2; this.in.scale.setScalar([.9, .7, .85, 1][st]); }
  jump() { this.hop = 1; }
  update(dt) {
    this.t += dt; const t = this.t; this.hop = Math.max(0, this.hop - dt * 1.3); const j = Math.abs(Math.sin(this.hop * 9.42)) * this.hop; this.in.position.y = j * .55;
    if (this.stage === 0) { this.in.rotation.z = Math.sin(t * 11) * .08 * (Math.sin(t * .9) > .55 ? 1 : .08) + j * .3; return; }
    this.in.rotation.z = Math.sin(t * 1.3) * .035; const bl = t % 3.7 < .12 || t % 7.9 < .1 ? .1 : 1; this.eyes.forEach(e => { e.scale.y = bl; }); const f = this.flap;
    this.wings.forEach((w, i) => { const s = i ? 1 : -1; if (this.wide) { w.rotation.set(0, 0, s * (Math.sin(t * 7) * .55 * f + .1)); } else w.rotation.z = s * (.06 + j * 1.7 + f * (1.15 + Math.sin(t * 24) * .6)); });
  }
}
