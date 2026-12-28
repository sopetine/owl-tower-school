// Рисуем прямо в пикселях экрана. Жесты получает обычный холст игры под рисунком.
import { tr } from './lang.js';
import { T } from './engine.js';
import { Game } from './game.js';
import { sky } from './land.js';

export class Board extends Game {
  constructor() {
    super(44);
    this.paper = document.createElement('canvas');
    this.paper.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
    this.c = this.paper.getContext('2d');
    this.scene.add(sky(), new T.HemisphereLight('#fff7df', '#9573ac', 2));
  }
  reset() {
    document.getElementById('c').after(this.paper);
    this.hero.root.position.set(0, 0, 0); this.owl.root.position.set(-1, 0, 0);
    this.hud.el.style.paddingRight = 'max(var(--pad), env(safe-area-inset-right))';
    this.hud.el.style.paddingBottom = 'env(safe-area-inset-bottom)';
  }
  size(w, h) {
    super.size(w, h); this.cam.position.set(0, 1.3, 5); this.cam.lookAt(0, 1, 0);
    if (this.paper.isConnected) this.layout();
  }
  question(q) { this.hud.task(q, 'text'); this.layout(); }
  layout() {
    if (!this.hud?.el.isConnected) return; // выход и поворот телефона могут совпасть
    const { w, h, c, paper } = this, d = Math.min(devicePixelRatio, 2, 1800 / Math.max(w, h));
    if (paper.width !== Math.round(w*d) || paper.height !== Math.round(h*d)) {
      paper.width = Math.round(w*d); paper.height = Math.round(h*d);
    }
    c.setTransform(d, 0, 0, d, 0, 0); c.lineCap = c.lineJoin = 'round';
    const el = this.hud.taskEl, css = getComputedStyle(this.hud.el);
    this.top = el.offsetTop + el.offsetHeight + 6;
    this.bottom = h - Math.max(10, parseFloat(css.paddingBottom));
    this.pad = Math.max(parseFloat(css.paddingLeft),parseFloat(css.paddingRight)); this.H = this.bottom - this.top; this.W = w - 2*this.pad;
    this.arrange(); this.redraw = 0;
  }
  frame(dt) {
    if (!this.paper.isConnected) { this.hero.update(dt); this.owl.update(dt); return; }
    if (this.opacity !== this.eng.iris) this.paper.style.opacity = this.opacity = this.eng.iris;
    if (this.t >= this.redraw) { this.draw(); this.redraw = this.t + 1/40; }
  }
  bow() { this.jobs = []; this.paper.remove(); super.bow(); }
  leave() { super.leave(); this.paper.remove(); this.paper.width = this.paper.height = 1; }
  gradient(y, h, ...colors) {
    const g = this.c.createLinearGradient(0, y, 0, y+h);
    colors.forEach((v,i) => g.addColorStop(i/(colors.length-1),v)); return g;
  }
  box(x,y,w,h,r,color) {
    const c = this.c; c.fillStyle = color; c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
  }
  oval(x,y,r,s,color,a = 0) {
    const c = this.c; c.fillStyle = color; c.beginPath(); c.ellipse(x,y,r,s,a,0,Math.PI*2); c.fill();
  }
  label(str,x,y,size,color = '#fff',width = this.w,font = 'Text') {
    const c = this.c; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color;
    c.font = '700 '+size+'px '+font+', sans-serif'; c.fillText(tr(str),x,y,width);
  }
  stroke(points,width,color) {
    const c = this.c; c.beginPath(); for (const [x,y] of points) c.lineTo(x,y);
    c.strokeStyle = color; c.lineWidth = width; c.stroke();
  }
  button(x,y,w,title) {
    this.box(x-w/2,y-20,w,44,22,'#7e391c');
    this.box(x-w/2,y-23,w,44,22,this.gradient(y-23,44,'#fff5ac','#ffad27'));
    this.label(title,x,y,19,'#53291c',w-16);
  }
  async complete(x,y) {
    this.lock = true; this.right(x,y); await this.wait(1.4); if (this.hud) this.next();
  }
}
