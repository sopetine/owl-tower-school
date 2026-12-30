// Как звучит музыка: голоса, удары и проигрыватель одной мелодии (Tune). Сами мелодии лежат в js/data/music.js, переходы между ними в play из sound.js.
export const MODE = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], mix: [0, 2, 4, 5, 7, 9, 10], lyd: [0, 2, 4, 6, 7, 9, 11], phr: [0, 1, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], hij: [0, 1, 4, 5, 7, 8, 10] };
// Голос: h = сила обертонов, d = щипок гаснет за столько секунд (нет d = звук тянется), a = как быстро вступает, v = громкость, vib = дрожание, o = сдвиг в октавах, two = звон с призвуком, rep = тянущаяся нота повторяется щипками
export const VOICE = {
  box: { h: [1, 0, .22, 0, .06], d: 1.5, v: .9, o: 1 }, glock: { h: [1, .04], d: 1.8, v: .8, o: 1, two: 1 }, bell: { h: [1, .3, .15, .1], d: 3.2, v: .8, two: 1 }, glass: { h: [1, .08], d: 2.6, a: .05, v: 1, o: 1, vib: 6 },
  harp: { h: [1, .45, .2, .1, .05], d: 1.5, v: .9 }, pluck: { h: [1, .6, .35, .22, .12, .08], d: 1.1, v: .85 }, bala: { h: [1, .5, .6, .3, .25, .15, .1], d: .5, v: .8, rep: 1 }, oud: { h: [1, .8, .5, .35, .2, .12], d: .8, v: .8 }, cemb: { h: [1, .7, .6, .5, .4, .3, .2, .15], d: .9, v: .6 }, pizz: { h: [1, .4, .12], d: .35, v: 1 }, piano: { h: [1, .4, .18, .1, .04], d: 2, v: .95 }, marimba: { h: [1, 0, 0, .25], d: .5, v: 1.1 }, kalimba: { h: [1, .1, 0, 0, .18], d: 1, v: 1, o: 0 },
  flute: { h: [1, .18, .05], a: .07, v: .95, vib: 9 }, rec: { h: [1, .06, .16, .02, .04], a: .035, v: .85, vib: 5 }, ocar: { h: [1, .03], a: .06, v: 1, vib: 10 }, clar: { h: [1, .04, .5, .03, .25, .02, .1], a: .04, v: .75, vib: 3 }, fagot: { h: [.6, 1, .7, .35, .2, .1], a: .04, v: .85, o: -1 }, reed: { h: [1, .6, .5, .3, .2, .14], a: .05, v: .6, vib: 12 }, accord: { h: [1, .5, .55, .3, .25, .15, .1], a: .04, v: .55, vib: 5 }, duduk: { h: [1, .5, .7, .25, .2, .08], a: .11, v: .65, vib: 14 },
  brass: { h: [1, .8, .6, .35, .2, .1], a: .05, v: .55, vib: 3, o: -1 }, strings: { h: [1, .5, .33, .22, .14, .08], a: .16, v: .62, vib: 7 }, choir: { h: [1, .5, .22, .06, .02], a: .22, v: .8, vib: 9 }, organ: { h: [1, .5, 0, .28, 0, 0, 0, .1], a: .03, v: .6 }, soft: { h: [1, .12, .05], a: .3, v: .9 }, saw: { h: [1, .1, .03], a: .14, v: .85, vib: 22 }, syn: { h: [1, .35, .25, .12, .08], a: .015, d: .9, v: .8 }, chip: { h: [1, 0, .33, 0, .2, 0, .12], a: .012, v: .5 }, bass: { h: [1, .7, .35, .12], a: .02, v: 1 },
};
// Удары: [частота, куда падает, длина, громкость]. Тон = барабан, шум = щётка, бубен, шарканье
const HIT = { k: { tone: [120, 52, .16, .13] }, d: { tone: [150, 82, .28, .12] }, t: { tone: [880, 760, .06, .035] }, h: { hiss: [7000, .05, .02] }, s: { hiss: [4200, .09, .03] }, c: { hiss: [1700, .11, .05] }, j: { hiss: [9200, .2, .022] } };
const SOFT = .5; // общая громкость: музыка остаётся фоном под речь
const hz = m => 440 * 2 ** ((m - 69) / 12), STEPS = '123456789', LOW = { v: -1, u: -2, t: -3 }, into = (m, a) => a + ((m - a) % 12 + 12) % 12, waves = new WeakMap();
function wave(ctx, id) { let W = waves.get(ctx); if (!W) waves.set(ctx, W = {}); if (W[id]) return W[id]; const h = VOICE[id].h, k = Math.hypot(...h), im = new Float32Array(h.length + 1); h.forEach((x, i) => { im[i + 1] = x / k; }); return W[id] = ctx.createPeriodicWave(new Float32Array(im.length), im, { disableNormalization: true }); }
let hush; const noise = ctx => { if (hush?.sampleRate === ctx.sampleRate) return hush; hush = new AudioBuffer({ length: ctx.sampleRate, sampleRate: ctx.sampleRate }); const x = hush.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; return hush; };

// Одна мелодия со своей ручкой громкости g. Круг: мелодия, второй голос, передышка с редкими звуками, снова мелодия
export class Tune {
  constructor(ctx, out, T, round = 0) {
    this.ctx = ctx; this.T = T; this.round = round; this.i = -2 * T.n; this.next = 0; this.q = 30 / T.b; this.S = MODE[T.m]; this.t = T.t.replaceAll(' ', ''); this.ramp = [0, 0, 0, 0];
    this.g = ctx.createGain(); this.g.gain.value = 0; this.g.connect(out); this.lfo = ctx.createOscillator(); this.lfo.frequency.value = 5.1; this.lfo.start(); this.vib = {};
  }
  // Громкость плавно идёт к to за d секунд, начиная с at. Можно передумать на полпути
  fade(to, at, d) { const p = this.g.gain, t = this.ctx.currentTime, v = this.level(t); p.cancelScheduledValues(0); p.setValueAtTime(v, t); if (at > t) p.setValueAtTime(v, at); p.linearRampToValueAtTime(to, at + d); this.ramp = [v, to, at, at + d]; }
  level(t) { const [a, b, x, y] = this.ramp; return t <= x ? a : t >= y ? b : a + (b - a) * (t - x) / (y - x); }
  end() { this.lfo.stop(); this.g.disconnect(); }
  midi(d) { return this.T.k + this.S[(d % 7 + 7) % 7] + 12 * Math.floor(d / 7); }
  play(id, m, at, len, v) {
    const { ctx } = this, K = VOICE[id], o = ctx.createOscillator(), g = ctx.createGain(), a = K.a ?? .005, w = v * K.v, f = hz(m + 12 * (K.o ?? 0)); let end;
    o.setPeriodicWave(wave(ctx, id)); o.frequency.value = f; g.gain.setValueAtTime(.0001, at);
    if (K.d) { end = at + a + K.d; g.gain.linearRampToValueAtTime(w, at + a); g.gain.exponentialRampToValueAtTime(.0001, end); } else { const off = Math.max(at + a, at + len - .04); end = off + Math.max(.12, a); g.gain.linearRampToValueAtTime(w, at + a); g.gain.setValueAtTime(w, off); g.gain.linearRampToValueAtTime(.0001, end); }
    const vib = K.vib && len > .4 && (this.vib[K.vib] ??= (() => { const e = ctx.createGain(); e.gain.value = K.vib; this.lfo.connect(e); return e; })()); if (vib) vib.connect(o.detune);
    o.connect(g).connect(this.g); o.onended = () => { if (vib) vib.disconnect(o.detune); g.disconnect(); }; o.start(at); o.stop(end + .02);
    if (K.two) { const p = ctx.createOscillator(), e = ctx.createGain(); p.frequency.value = f * 2.76; e.gain.setValueAtTime(w * .3, at); e.gain.exponentialRampToValueAtTime(.0001, at + .35); p.connect(e).connect(this.g); p.onended = () => e.disconnect(); p.start(at); p.stop(at + .37); }
  }
  hit(c, at) {
    const { ctx } = this, H = HIT[c], g = ctx.createGain(); let s; const [d, v] = H.tone ? H.tone.slice(2) : H.hiss.slice(1); g.gain.setValueAtTime(v * SOFT, at); g.gain.exponentialRampToValueAtTime(.0001, at + d); g.connect(this.g); s = H.tone ? ctx.createOscillator() : ctx.createBufferSource();
    if (H.tone) { s.frequency.setValueAtTime(H.tone[0], at); s.frequency.exponentialRampToValueAtTime(H.tone[1], at + d); s.connect(g); s.start(at); } else { const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .8; f.frequency.value = H.hiss[0]; s.buffer = noise(ctx); s.connect(f).connect(g); s.start(at, Math.random() * .7); }
    s.onended = () => g.disconnect(); s.stop(at + d + .02);
  }
  // Расставить ноты до времени to. calm = мелодия уходит: остаются только фон, бас и перебор
  run(to, calm) {
    while (this.next < to) {
      const { T, i } = this, n = T.n, s = (i + 2 * n) % n, bar = (Math.floor(i / n) + 8) % 8, r = this.round % 4, c = T.c[bar] - 1, q = this.q, at = this.next + (s % 2 && T.sw ? T.sw * q : 0) + Math.random() * .008, V = .05 * SOFT, up = 12 * (T.up ?? 0), chord = T.sev ? [0, 2, 4, 6] : [0, 2, 4];
      const root = into(this.midi(c), 55), tone = k => { const m = this.midi(c + chord[k % chord.length]) - this.midi(c); return root + m + 12 * Math.floor(k / chord.length); };
      if (s === 0) chord.forEach(d => this.play(T.p, into(this.midi(c + d), 53), at, q * n, V * .34));
      const b = T.ba[s]; if (b === 'r' || b === 'f') { let e = s + 1; while (T.ba[e] === '-') e++; this.play('bass', into(this.midi(c + (b === 'f' ? 4 : 0)), 40), at, q * (e - s) * .92, V * .8); }
      const a = T.ar[s]; if (a === 'x') chord.slice(0, 3).forEach((_, k) => this.play(T.h, tone(k), at, q * .8, V * .4)); else if (a !== '.') this.play(T.h, tone(+a), at, q * 1.6, V * .6);
      if (T.dr && !calm && i >= -n && T.dr[s] !== '.') this.hit(T.dr[s], at);
      if (i >= 0 && !calm) {
        if (r === 2) { if (s % 2 === 0 && Math.random() < .22) this.play(T.a, tone(3 + Math.floor(Math.random() * 3)) + up, at, q * 3, V * .6); }
        else { const x = this.t[i], d = STEPS.includes(x) ? +x - 1 : LOW[x]; if (d !== undefined) { let e = i + 1; while (this.t[e] === '-') e++; const id = r === 1 ? T.a : T.l; if (VOICE[id].rep) for (let k = i; k < e; k++) this.play(id, this.midi(d) + up, at + (k - i) * q, q, V * (k > i ? .6 : 1)); else this.play(id, this.midi(d) + up, at, q * (e - i) * .95, V); } }
      }
      this.next += q; if (++this.i === 8 * n) { this.i = 0; this.round++; }
    }
  }
}
