// Рендер: кадр в HDR → свечение → цвет и виньетка. Чёткость сама подстраивается под устройство.
import * as T from 'three';
export { T };
// При загрузке текстуры Three.js ограничивает запрос возможностями видеокарты.
export const MAX_ANISOTROPY = Infinity;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, damp = (a, b, s, dt) => lerp(a, b, 1 - Math.exp(-s * dt));
export const smooth = k => k * k * (3 - 2 * k), back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, line = k => k;
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), int = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.floor(Math.random() * i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

const LEVELS = [[1, 4], [.9, 4], [.8, 4], [.7, 4], [.6, 4], [.5, 2]]; // [доля полной чёткости, сглаживание]
const pass = (frag, u = {}) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: Object.fromEntries(Object.entries({ a: null, h: new T.Vector2(), ...u }).map(([k, value]) => [k, { value }])),
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D a; uniform vec2 h; vec3 g(float x, float y){ return texture2D(a, v + vec2(x, y) * h).rgb; }\n' + frag });

export class Engine {
  constructor(canvas) {
    const gl = this.gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.info.autoReset = false;
    this.q = 0; this.rest = 3; this.seen = { n: 0, t: 0, late: 0 }; this.iris = 1; this.to = 1; this.center = new T.Vector2(.5, .5);
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.ortho = new T.Camera();
    this.down = pass(`uniform float th, lens;
      float peak(vec3 c){ return max(c.r, max(c.g, c.b)); }
      vec3 tap(float x, float y){
        vec3 c = g(x,y);
        // Один некорректный пиксель не должен разрастаться на всех уровнях свечения.
        if (th > 0. && (any(isnan(c)) || any(isinf(c)))) return vec3(0.);
        // Сжимаем только очень яркие искры до смешивания с соседними пикселями.
        if (lens > 0. && th > 0.) c /= 1. + .18 * max(0., peak(c) - 2.);
        return c;
      }
      void main(){
        vec3 c = (tap(0.,0.) * 4. + tap(-1.,-1.) + tap(1.,1.) + tap(1.,-1.) + tap(-1.,1.)) / 8.;
        if (th > 0.) {
          float m = peak(c);
          if (lens > 0.) {
            float light = mix(m, dot(c, vec3(.213,.715,.072)), .35);
            c *= smoothstep(th * .74, th * 1.92, light);
          } else c = min(c * smoothstep(th, th * 2., m), 6.);
        }
        gl_FragColor = vec4(c, 1.);
      }`, { th: 0, lens: 0 });
    this.up = pass('uniform float k; void main(){ vec3 c = g(-2.,0.) + g(2.,0.) + g(0.,2.) + g(0.,-2.) + (g(-1.,1.) + g(1.,1.) + g(1.,-1.) + g(-1.,-1.)) * 2.; gl_FragColor = vec4(c / 12. * k, 1.); }', { k: 1 }); this.up.blending = T.AdditiveBlending; this.up.transparent = true;
    this.fin = pass(`uniform sampler2D b, depthMap; uniform vec3 focus; uniform float grain, warmth;
      uniform float k, ex, vg, iris, asp, sat; uniform vec2 ic; uniform vec3 shade;
      // Диск нерезкости растёт с обратной глубиной. Вблизи героя оставляем резкой и дорогу.
      float coc(vec2 uv){
        float depth = texture2D(depthMap, uv).r;
        return max(0., 1. - (focus.z + 14.) * mix(1. / focus.x, 1. / focus.y, depth));
      }
      vec4 gatherFar(vec2 p, float blur){
        vec2 uv = v + p * h * 2.;
        // Ближний край не должен растекаться по дальнему фону.
        float weight = smoothstep(.0, .86 * blur, coc(v + sign(p) * ceil(abs(p)) * h * 2.));
        return vec4(texture2D(a, uv).rgb, 1.) * weight;
      }
      vec4 disk(vec2 p, float blur){
        vec2 q = vec2(-p.y, p.x);
        return gatherFar(p, blur) + gatherFar(q, blur) + gatherFar(-p, blur) + gatherFar(-q, blur);
      }
      void main(){ vec3 base = texture2D(a, v).rgb, glow = texture2D(b, v).rgb * k;
        if (focus.x > 0.) {
          float blur = coc(v);
          if (blur > .002) {
            float r = min(3.4, .0021 / max(h.x, h.y)) * blur;
            vec4 sum = vec4(base, 1.) + disk(vec2(.29, .06) * r, blur)
              + disk(vec2(-.21, .49) * r, blur) * .88 + disk(vec2(.56, .42) * r, blur) * .68
              + disk(vec2(.88, -.25) * r, blur) * .37;
            base = mix(base, sum.rgb / sum.a, smoothstep(.0, .24, blur));
          }
        }
        glow *= vec3(1. + .22 * warmth, 1. + .08 * warmth, 1.);
        base *= vec3(1. + .06 * warmth, 1., 1. - .055 * warmth);
        vec3 c = (base + glow / (1. + .6 * max(base.r, max(base.g, base.b)))) * ex; c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.);
        float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, sat); c += shade * (1. - l) * (1. - l); vec2 q = v - .5; c *= 1. - vg * smoothstep(.12, .62, dot(q, q));
        if (iris < 1.) { vec2 d = (v - ic) * vec2(asp, 1.); float r = length(d) * (1. + .1 * cos(atan(d.y, d.x) * 5. - 1.57)), e = iris * iris * 1.9; c = mix(vec3(.02, .01, .06), c, smoothstep(e, e - .012, r)); c += vec3(1., .62, .2) * exp(-abs(r - e) * 45.) * min(1., iris * 6.); }
        c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); gl_FragColor = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + grain) * 43758.5453) - .5) * (grain > 0. ? .032 : 1. / 255.), 1.); }`,
      { b: null, depthMap: null, focus: V3(), grain: 0, warmth: 0, k: .8, ex: 1, vg: .5, sat: 1.14, iris: 1, asp: 1, ic: this.center, shade: new T.Color(.012, .004, .03) });
    this.resize();
    const fit = () => this.resize();
    addEventListener('resize', fit);
    window.visualViewport?.addEventListener('resize', fit);
    addEventListener('pageshow', fit);
    new ResizeObserver(fit).observe(canvas);
    // Новый палец завершает жест прежнего, и предмет не зависает. Где нужны оба (multi), игра различает их сама
    for (const [e, f] of [['pointerdown', 'down'], ['pointermove', 'move'], ['pointerup', 'up'], ['pointercancel', 'up']]) canvas.addEventListener(e, x => {
      x.preventDefault(); const m = this.mode, p = this.finger, other = !m?.multi && p && p.id !== x.pointerId;
      if (f === 'down') { canvas.setPointerCapture?.(x.pointerId); if (m?.gala?.touch(x.clientX, x.clientY)) return; if (other) m?.up?.(p.x, p.y, x); } else if (other) return;
      this.finger = f === 'up' || f === 'move' && !p ? null : { id: x.pointerId, x: x.clientX, y: x.clientY }; m?.[f]?.(x.clientX, x.clientY, x);
    });
    this.last = performance.now(); gl.setAnimationLoop(t => this.frame(t));
  }
  resize() {
    // На iPhone размер холста меняется и при сворачивании панели Safari.
    const { clientWidth: w, clientHeight: h } = this.gl.domElement;
    if (!w || !h) return;
    const full = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (w * h)));
    if (this.w === w && this.h === h && this.full === full) return;
    this.w = w; this.h = h; this.full = full;
    this.resetTiming(); this.gl.setPixelRatio(this.full); this.gl.setSize(w, h, false); this.sharp(); this.mode?.size(w, h);
  }
  // Холст всегда полного размера, меняется только размер кадра внутри: поэтому смена чёткости не мигает
  sharp() {
    const { w, h } = this, [k, aa] = LEVELS[this.q], dpr = this.dpr = this.full * k; [this.rt, ...this.chain ?? []].forEach(r => r?.dispose());
    const W = Math.round(w * dpr), H = Math.round(h * dpr), o = { type: T.HalfFloatType, depthBuffer: false }; const depthTexture = this.mode?.look?.softFocus ? new T.DepthTexture(W, H) : null;
    this.rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: aa, depthTexture, resolveDepthBuffer: !!depthTexture });
    this.chain = [1, 2, 3, 4, 5].map(i => new T.WebGLRenderTarget(Math.max(2, W >> i), Math.max(2, H >> i), o)); this.fin.uniforms.asp.value = w / h;
  }
  resetTiming() { this.frames = this.elapsed = this.calm = 0; this.warm = 3; }
  step(d) { this.q += d; this.resetTiming(); this.sharp(); this.mode?.res?.(); }
  // Глубина и точки сглаживания после кадра не нужны: телефон не тратит время на их запись в память
  drop() { const c = this.gl.getContext(), f = this.gl.properties.get(this.rt).__webglMultisampledFramebuffer; if (!f) return; c.bindFramebuffer(c.READ_FRAMEBUFFER, f); c.invalidateFramebuffer(c.READ_FRAMEBUFFER, [c.COLOR_ATTACHMENT0, c.DEPTH_ATTACHMENT]); c.bindFramebuffer(c.READ_FRAMEBUFFER, null); }
  draw(mat, src, dst, k) { mat.uniforms.a.value = src.texture; mat.uniforms.h.value.set(.5 / src.width * (k || 1), .5 / src.height * (k || 1)); this.quad.material = mat; this.gl.setRenderTarget(dst); this.gl.render(this.quad, this.ortho); }
  set(mode) { if (this.mode !== mode) { this.mode?.leave?.(); this.resetTiming(); } this.mode = mode; mode.eng = this; mode.size(this.w, this.h); this.gl.shadowMap.needsUpdate = true; }
  // Переход между сценами: звёздная диафрагма закрывается, работа выполняется в темноте, затем открывается.
  async go(work, x = .5, y = .5) { this.center.set(x, 1 - y); this.to = 0; await new Promise(r => { this.shut = r; }); await work(); await new Promise(r => setTimeout(r, 60)); this.center.set(.5, .5); this.to = 1; }
  frame(now) {
    const raw = (now - this.last) / 1000; this.last = now; if (!this.mode) return; const dt = Math.min(raw, .05), m = this.mode, g = this.gl, u = this.fin.uniforms; this.info = { ...g.info.render }; g.info.reset();
    m.tick(dt); this.iris = clamp(this.iris + Math.sign(this.to - this.iris) * dt * 2.6); if (this.iris === 0 && this.shut) { const f = this.shut; this.shut = null; f(); }
    if (m.paper?.isConnected && this.iris === 1) return; // весь экран закрыт игровым полем
    // Сохраняем текстуру глубины только для размытия дальнего плана.
    if (!!this.rt.depthTexture !== !!m.look.softFocus) this.sharp();
    const c = this.chain;
    m.hillUp?.(); g.setRenderTarget(this.rt); g.render(m.scene, m.cam); m.hillDown?.(); if (m.gala?.on) { g.autoClear = false; g.clearDepth(); g.render(m.gala.scene, m.gala.cam); g.autoClear = true; } this.drop(); const L = m.look;
    this.down.uniforms.lens.value = L.lensLight ? 1 : 0; this.down.uniforms.th.value = L.th; this.draw(this.down, this.rt, c[0]); this.down.uniforms.th.value = 0; for (let i = 1; i < c.length; i++) this.draw(this.down, c[i - 1], c[i]);
    g.autoClear = false; for (let i = c.length - 1; i > 0; i--) { this.up.uniforms.k.value = L.lensLight && i > 2 ? .71 : .85; this.draw(this.up, c[i], c[i - 1]); } g.autoClear = true;
    u.depthMap.value = this.rt.depthTexture;
    u.focus.value.set(L.softFocus && !m.gala?.on ? m.cam.near : 0, m.cam.far, L.focusDistance ?? 0);
    u.grain.value = L.grain ? 1 + Math.floor(now / 50) % 127 : 0; u.warmth.value = L.warmGlow ? 1 : 0;
    u.b.value = c[0].texture; u.k.value = L.bloom; u.ex.value = L.ex; u.vg.value = L.vg; u.sat.value = L.sat ?? 1.14; u.iris.value = this.iris; this.draw(this.fin, this.rt, null); m.snapshot?.(g.domElement); this.adapt(raw);
  }
  // Ровные 30 кадров/с на телефоне — норма. Оцениваем несколько секунд после прогрева сцены.
  adapt(dt) {
    if (document.hidden || dt > .5 || this.iris < 1) { this.resetTiming(); return; }
    if (this.warm > 0) { this.warm -= dt; return; }
    const s = this.seen; s.n++; s.t += dt; if (dt > .038) s.late++;
    this.frames++; this.elapsed += Math.min(dt, .12); if (this.elapsed < 3) return;
    const fps = this.frames / this.elapsed; this.frames = this.elapsed = 0;
    this.calm = fps >= 29 ? this.calm + 1 : 0;
    // Ниже 80% опускаемся только при серьёзном торможении.
    if (fps < (this.q < 2 ? 26 : 21) && this.q < LEVELS.length - 1) {
      if (this.raised) this.rest = Math.min(20, this.rest * 2);
      this.raised = false; this.step(1);
    } else if (this.q && this.calm >= this.rest) { this.raised = true; this.step(-1); }
  }
  // Для страницы взрослых: плавность с запуска игры
  report() { const { n, t, late } = this.seen; return n ? `Плавность с запуска игры: ${Math.round(n / t)} кадров в секунду, с задержкой ${Math.round(late / n * 100)}% кадров, чёткость ${Math.round(LEVELS[this.q][0] * 100)}%.` : ''; }
}

// Основа любой сцены: камера, отложенные действия и плавные движения, которые сами отменяются при выходе.
export class Mode {
  constructor(fov = 40) { this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(fov, 1, .1, 260); this.look = { bloom: .75, th: .85, ex: 1.05, vg: .55 }; this.jobs = []; this.t = 0; this.shake = 0; this.ray = new T.Raycaster(); }
  leave() { this.jobs = []; }
  size(w, h) { this.w = w; this.h = h; this.cam.aspect = w / h; this.frameUp?.(w, h); this.cam.updateProjectionMatrix(); }
  tick(dt) { this.t += dt; for (const j of [...this.jobs]) if ((j.t += dt) >= j.d) { this.jobs.splice(this.jobs.indexOf(j), 1); j.f?.(1); j.r?.(); } else j.f?.(j.e(j.t / j.d)); this.shake *= Math.exp(-dt * 6); this.update(dt); if (this.shake > .002) { this.cam.position.x += Math.sin(this.t * 61) * this.shake; this.cam.position.y += Math.sin(this.t * 53) * this.shake; } }
  tween(d, f, e = smooth) { return new Promise(r => this.jobs.push({ t: 0, d, f, e, r })); }
  wait(d) { return new Promise(r => this.jobs.push({ t: 0, d, e: line, r })); }
  after(d, r) { this.jobs.push({ t: 0, d, e: line, r }); }
  screen(p) { this.cam.updateMatrixWorld(); const q = p.clone().project(this.cam); return { x: (q.x + 1) / 2 * this.w, y: (1 - q.y) / 2 * this.h, z: q.z }; }
  aim(x, y) { this.ray.setFromCamera(new T.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.cam); return this.ray; }
  ground(x, y, h = 0) { return this.aim(x, y).ray.intersectPlane(new T.Plane(V3(0, 1, 0), -h), V3()); }
  hit(x, y, list) { return this.aim(x, y).intersectObjects(list, true)[0]; }
}
