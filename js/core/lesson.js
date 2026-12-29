// Основа уроков с кнопками: сцена сверху (или слева), кнопки снизу (или справа). Наследники: bank, bridge, clock, quill.
import { T } from './engine.js';
import { Game } from './game.js';
import { h } from './ui.js';
import { sky } from './land.js';
export class Lesson extends Game {
  constructor(fov, { back = {}, hemi = ['#c8d0ff', '#6a4a80', 1.3], sun = ['#ffe2b8', 2] } = {}) {
    super(fov, 600); this.hudCls = 'kt'; const s = this.scene; s.add(this.sky = sky(back), this.hemi = new T.HemisphereLight(...hemi));
    const m = this.sun = new T.DirectionalLight(...sun); m.position.set(4, 9, 7); m.castShadow = true; m.shadow.mapSize.set(1024, 1024); m.shadow.bias = -.001; m.shadow.normalBias = .03; Object.assign(m.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); s.add(m);
  }
  begin(run, exit) { this.bowed = false; this.token = null; this.frameUp(this.w, this.h); this.cam.updateProjectionMatrix(); super.begin(run, exit); }
  leave() { super.leave(); this.token = null; this.box = null; }
  bow() { this.bowed = true; this.cam.clearViewOffset(); super.bow(); }
  // Сцена сдвигается туда, где нет кнопок. view(широкий ли экран, ширина / высота) ставит камеру в игре
  frameUp(w, hh) { this.wide = w > hh; if (this.bowed) this.cam.clearViewOffset(); else this.cam.setViewOffset(w, hh, this.wide ? w * .24 : 0, this.wide ? -hh * .06 : hh * .17, w, hh); this.view(this.wide, w / hh); }
  // Расстояние, с которого видно width метров в ширину и height в высоту (на свободной части экрана)
  far(width, height) { const t = Math.tan(this.cam.fov * Math.PI / 360), a = this.w / this.h; return Math.max(width / 2 / (t * a * (this.wide ? .5 : .96)), height / 2 / (t * (this.wide ? .8 : .42))); }
  // Кнопки урока: разметка и действия по data-a
  kit(html, act) { this.box?.remove(); const e = this.box = h(`<div class="kit">${html}</div>`); e.addEventListener('click', x => { const b = x.target.closest('[data-a]'); if (b && !this.lock) act[b.dataset.a]?.(b.dataset.v, b); }); this.hud.el.append(e); return e; }
  // Ошибка: своя причина вместо общего правила. Пока карточка открыта, кнопки молчат
  async miss(why) { const t = this.task, own = t.why, T0 = this.token; this.lock = true; if (why) t.why = why; await this.wrong(); t.why = own; if (T0 === this.token) this.lock = false; }
  // Середина кнопки на экране: для проверки и для монет
  mid(sel) { const r = this.box?.querySelector(sel)?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: this.w / 2, y: this.h / 2 }; }
}
export const digits = (extra = '') => `<div class="nump">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button data-a="n" data-v="${n}">${n}</button>`).join('')}${extra}</div>`;
