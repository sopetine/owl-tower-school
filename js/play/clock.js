// Башня времени: крутишь стрелки, и вместе с ними меняется небо.
import { T, V3, clamp, lerp } from '../core/engine.js';
import { Lesson } from '../core/lesson.js';
import { clay } from '../core/clay.js';
import { clayMat, shinyMat } from '../core/assets.js';
import { glow, paint, STAR } from '../core/fx.js';
import { sfx } from '../core/sound.js';
import { icon } from '../core/ui.js';
import { clouds } from '../core/land.js';
import { T12 } from '../data/clock.js';
const R = 1.85, C = V3(0, 2.9, 0), TAU = Math.PI * 2, H = '#2a6ad8', M = '#d8324a';
// Небо: [высота солнца, верх, середина, низ, свет]
const AIR = [[-1, '#070620', '#1c1a5c', '#4a3f8e', .75], [-.15, '#1a1c5a', '#5a4a9a', '#ff9a6a', .95], [.25, '#2a6ac8', '#6ab0f0', '#ffd8a0', 1.3], [1, '#2a78e0', '#6ac0ff', '#d8f0ff', 1.6]].map(([k, a, b, c, l]) => ({ k, a: new T.Color(a), b: new T.Color(b), c: new T.Color(c), l }));

export default class Clock extends Lesson {
  constructor() {
    super(38, { hemi: ['#e0e8ff', '#7a5a8a', 1.3], sun: ['#ffeccc', 1.8] }); const s = this.scene; this.sea = clouds({ y: -6, dark: '#5a5aa8', light: '#ffffff', low: '#c8b0e8' }); s.add(this.sea);
    const add = (list, mat = clayMat, to = s) => { const o = new T.Mesh(clay(list), mat); o.receiveShadow = true; to.add(o); return o; };
    add([['box', ['#5a4a6a', '#b09ac0'], 0, 1.7, -1.1, [4.9, 6.4, 1.7]], ['slab', ['#c89a4a', '#ffe0a0'], 0, 5, -1.1, [5.3, .25, 2]], ['pyr', ['#7a2a4a', '#e86a8a'], 0, 6.2, -1.1, [3.7, 2.4, 2]], ...[-1, 1].flatMap(k => [['tube', ['#6a5a7a', '#c8b4d4'], k * 2.45, 1.7, -.4, [.3, 6.5, .3]], ['cone', ['#7a2a4a', '#e86a8a'], k * 2.45, 5.5, -.4, [.46, 1.1, .46]]]), ['slab', ['#6a5a7a', '#c8b4d4'], 0, .12, .6, [5.8, .26, 2.6]], ...Array.from({ length: 9 }, (_, i) => ['tube', '#e0a63c', -2.7 + i * .675, .5, 1.8, [.035, .5, .035]]), ['slab', '#e0a63c', 0, .77, 1.8, [5.6, .06, .09]]]);
    add([['ring', ['#a8742a', '#ffe08a'], 0, 0, 0, [R * 1.04, R * 1.04, .8]]], shinyMat).position.copy(C).setZ(-.18);
    const map = paint(768, 768, x => { const c = 384; x.fillStyle = '#fff8e6'; x.beginPath(); x.arc(c, c, 380, 0, 7); x.fill(); x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 60; i++) { const a = i * TAU / 60, b = i % 5 === 0; x.strokeStyle = b ? '#2b1a52' : '#a894c8'; x.lineWidth = b ? 9 : 4; x.beginPath(); x.moveTo(c + Math.sin(a) * 366, c - Math.cos(a) * 366); x.lineTo(c + Math.sin(a) * (b ? 334 : 348), c - Math.cos(a) * (b ? 334 : 348)); x.stroke(); } for (let i = 1; i < 13; i++) { const a = i * TAU / 12; x.font = '900 72px Text, sans-serif'; x.fillStyle = '#2b1a52'; x.fillText(i, c + Math.sin(a) * 280, c - Math.cos(a) * 280 + 4); } });
    const face = new T.Mesh(new T.CircleGeometry(R, 64), new T.MeshBasicMaterial({ map })); face.position.copy(C).setZ(-.17); s.add(face); this.face0 = face.material;
    const hand = (c, l, w, z) => { const g = new T.Group(); g.position.copy(C).setZ(z); add([['slab', c, 0, l / 2 - .12, 0, [w, l, .05]], ['pyr', c, 0, l - .04, 0, [w * 1.05, .32, .05]]], clayMat, g); s.add(g); return g; }; this.hh = hand(H, .95, .19, -.06); this.mh = hand(M, 1.42, .11, .03); add([['ball', ['#c9801a', '#fff0b0'], 0, 0, 0, .15]], shinyMat).position.copy(C).setZ(.06);
    this.halo = glow('#ffd98a', 7, .01); this.halo.position.copy(C).setZ(-.3); s.add(this.halo); this.time = this.shown = 540; this.way = { x: 5, y: 3, z: 1, r: 3 };
  }
  view(wide) { this.cam.position.set(0, 2.9, this.far(5.3, 4.9)); this.cam.lookAt(0, wide ? 2.75 : 2.95, 0); }
  reset() { const p = this.hero.root; p.position.set(-1.75, .25, 1.1); p.rotation.set(0, .45, 0); this.owl.root.position.set(1.8, .25, 1.2); this.owl.root.rotation.set(0, -.5, 0); this.owl.root.scale.setScalar(.8); }
  // День идёт по времени от начала: до шести утра в заданиях не бывает
  show(t) {
    this.token = {}; this.busy = false; this.grab = null; const now = t.abs ?? (t.from < 360 ? t.from + 720 : t.from); this.time = now; this.hud.task(t.q, 'text'); sfx.tap();
    if (t.kind === 'set') this.kit(`<div class="opts">${t.whole ? '' : `<button class="btn" data-a="h" data-v="-1"><span>− час</span></button>`}<button class="btn" data-a="h" data-v="1"><span>+ час</span></button>${t.whole ? '' : `<button class="btn" data-a="m" data-v="-5"><span>− 5 мин</span></button><button class="btn" data-a="m" data-v="5"><span>+ 5 мин</span></button>`}</div><div class="opts"><button class="btn gold" data-a="ok">${icon('check')}<span>Готово</span></button></div>`, { h: v => this.turn(v * 60), m: v => this.turn(+v), ok: () => this.done() });
    else this.kit(`<div class="opts">${t.opts.map((o, i) => `<button class="btn" data-a="pick" data-v="${i}"><span>${o}</span></button>`).join('')}</div>`, { pick: v => this.pick(+v) });
  }
  turn(d) { if (this.busy) return; this.time = Math.round((this.time + d) / 5) * 5; sfx.stone(); }
  // Угол пальца на циферблате: 0 вверху, по часовой стрелке
  angle(x, y) { const c = this.screen(C); return [(Math.atan2(x - c.x, c.y - y) + TAU) % TAU, Math.hypot(x - c.x, y - c.y) / Math.max(1, this.screen(C.clone().add(V3(R, 0, 0))).x - c.x)]; }
  down(x, y) { const [a, r] = this.angle(x, y); if (this.lock || this.busy || this.task.kind !== 'set' || r > 1.25) return this.poke(x, y); const near = b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), h = this.time / 720 * TAU, m = this.time / 60 * TAU; this.grab = this.task.whole || r < .68 && near(h) < near(m) ? 'h' : 'm'; this.last = a; this.acc = 0; if (this.grab === 'h' && near(h) > .6 || this.grab === 'm' && near(m) > .5) this.move(x, y); }
  move(x, y) {
    if (!this.grab || this.lock) return; const [a] = this.angle(x, y), was = this.time; const full = this.grab === 'h' ? 720 : 60, snap = this.grab === 'h' ? 60 : 5, base = this.grab === 'h' ? Math.floor(this.time / 60) * 60 : this.time, now = (base % full + full) % full; let want = Math.round(a / TAU * full / snap) * snap; if (this.grab === 'h') want = Math.round((a / TAU * 720 - this.time % 60) / 60) * 60; let d = ((want - now) % full + full) % full; if (d > full / 2) d -= full; this.time += d; if (this.time !== was) sfx.stone();
  }
  up() { this.grab = null; }
  async done() { if (this.busy) return; this.grab = null; const t = this.task, ok = (this.time % 720 + 720) % 720 === t.a; if (!ok) { this.shake = .08; return this.miss(`${t.why}. У тебя ${T12(this.time)}`); } this.win(this.mid('[data-a=ok]')); }
  async pick(i) { if (this.busy) return; const t = this.task, c = this.mid(`[data-v="${i}"]`); if (t.opts[i] !== t.a) { this.shake = .08; return this.miss(); } if (t.to) this.time += t.to - t.from; this.win(c); }
  async win(c) {
    const T0 = this.token; this.busy = this.lock = true; this.right(c.x, c.y); this.hero.play('Cheer'); this.owl.jump(); this.flash = 1; const h = Math.min(4, Math.round(this.time / 60) % 12 || 12); for (let i = 0; i < h; i++) this.after(.1 + i * .38, () => { sfx.dong(1); this.sparks.ring(C.clone().setZ(.3), 24, { color: ['#ffd24a', '#fff'], speed: 4, vy: 0, kind: STAR, size: .3, spin: 4 }); });
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; this.sparks.add(C.x + Math.sin(a) * R, C.y + Math.cos(a) * R, .2, { color: '#ffe08a', vx: Math.sin(a) * 2, vy: Math.cos(a) * 2, kind: STAR, size: .34, life: 1.2, spin: 4 }); } await this.wait(1.9); if (T0 !== this.token) return; await this.wow(); if (T0 === this.token) this.next();
  }
  frame(dt) {
    this.shown = lerp(this.shown, this.time, 1 - Math.exp(-dt * 11)); const m = this.shown; this.mh.rotation.z = -m / 60 * TAU; this.hh.rotation.z = -m / 720 * TAU; this.flash = Math.max(0, (this.flash || 0) - dt * .6); this.halo.material.color.set('#ffd98a').multiplyScalar(.01 + this.flash);
    const sun = -Math.cos(m / 1440 * TAU), i = Math.max(0, AIR.findLastIndex(q => q.k <= sun)), A = AIR[i], B = AIR[Math.min(AIR.length - 1, i + 1)], k = A === B ? 0 : clamp((sun - A.k) / (B.k - A.k)), u = this.sky.material.uniforms; for (const n of ['a', 'b', 'c']) u[n].value.copy(A[n]).lerp(B[n], k); const day = clamp((sun + .15) * 2.2); u.k.value = 1 - day; u.summerSky.value.set(day, clamp(1 - Math.abs(sun) * 4), 0, 0); const l = lerp(A.l, B.l, k); this.hemi.intensity = l; this.sun.intensity = l * 1.2; this.face0.color.setScalar(.72 + .28 * day);
    this.sea.material.uniforms.off.value.set(this.t * 1.5, 0); this.hero.update(dt); this.owl.update(dt);
  }
  where(ok) { const t = this.task; if (t.kind === 'set') { this.time = ok ? t.a + 720 : t.a + 780; return this.mid('[data-a=ok]'); } return this.mid(`[data-v="${t.opts.findIndex(o => (o === t.a) === ok)}"]`); }
}
