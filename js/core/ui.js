// Интерфейс поверх сцены: экраны, верхняя полоска игры, задание, подсказки, монеты.
import { tr } from './lang.js';
import { icon } from './icons.js';
import { sfx, unlock, say, hush } from './sound.js';
import { S, P, save } from './save.js';
export { icon };
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const ui = document.getElementById('ui');
// Экран: разметка и действия по data-go. Любая кнопка щёлкает и отзывается вибрацией.
let cur; export function screen(html, go = {}, cls = '') { if (cur?.querySelector('#news')) hush(); cur?.remove(); cur = null; document.querySelectorAll('.choose, .toast').forEach(e => e.remove()); if (!html) return; const e = cur = h(`<section class="screen ${cls}">${html}</section>`); e.addEventListener('click', x => { const b = x.target.closest('[data-go]'); if (!b || b.disabled) return; unlock(); sfx.tap(); go[b.dataset.go]?.(b.dataset.v, b); }); ui.append(e); return e; }
export const btn = (go, ic, text = '', cls = '', v = '') => `<button class="btn ${cls}" data-go="${go}" ${v !== '' ? `data-v="${v}"` : ''}>${ic ? icon(ic) : ''}${text ? `<span>${text}</span>` : ''}</button>`;
export const round = (go, ic, label, cls = '') => `<button class="round ${cls}" data-go="${go}" aria-label="${label}">${icon(ic)}</button>`;
export const purse = () => `<div class="purse"><span>${icon('star')}<b data-stars>${P.stars}</b></span><span>${icon('coin')}<b data-coins>${P.coins}</b></span></div>`;
export function refresh() { document.querySelectorAll('[data-coins]').forEach(e => { e.textContent = P.coins; }); document.querySelectorAll('[data-stars]').forEach(e => { e.textContent = P.stars; }); }
// Монеты летят от точки (x, y) к кошельку
export function coins(n, x = innerWidth / 2, y = innerHeight / 2) {
  P.coins += n; save(); const to = document.querySelector('.purse [data-coins]')?.getBoundingClientRect(); if (!to) return refresh(); const k = Math.min(n, 8);
  for (let i = 0; i < k; i++) { const e = h(`<i class="fly">${icon('coin')}</i>`), a = i * 2.4; ui.append(e); sfx.coin(i); e.animate([{ transform: `translate(${x}px,${y}px) scale(.3)`, opacity: 0 }, { transform: `translate(${x + Math.cos(a) * 46}px,${y + Math.sin(a) * 46}px) scale(1.15)`, opacity: 1, offset: .35, easing: 'ease-in' }, { transform: `translate(${to.left}px,${to.top}px) scale(.6)`, opacity: 1 }], { duration: 760, delay: i * 55, fill: 'both', easing: 'ease-out' }).onfinish = () => { e.remove(); refresh(); document.querySelector('.purse')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], 180); }; }
}
// Один текст за раз. Случайные встречи уступают подсказкам и результатам действий.
export function toast(text, ms = 2600, priority = 2) {
  text = tr(text);
  const old = ui.querySelector('.toast'), news = ui.querySelector('#news');
  if (ui.querySelector('.why') || old && (old.textContent === text || old.priority > priority || priority < 2 && old.priority === priority)) return;
  old?.remove();
  const e = h('<div class="toast" role="status"></div>');
  e.textContent = text; e.priority = priority;
  (news || ui.querySelector('.hud .task:not([hidden])') || ui.querySelector('.hud') || ui).append(e);
  e.animate([{opacity:0},{opacity:1,offset:.07},{opacity:1,offset:.9},{opacity:0}], ms).onfinish = () => e.remove();
  return e;
}
// Полоска игры: назад, ход уровня, кошелёк; под ней задание.
const tie = s => s.replace(/(\d(?:<\/\w+>)?) (?=(?:мм|см|дм|м|кг|ч|мин|руб|коп)(?![а-яё]))/g, '$1\u00a0'); // «5 см» не рвётся на конце строки
export class Hud {
  constructor({ back, repeat, cls = '' }) {
    this.el = h(`<div class="hud ${cls}"><header>${round('back', 'back', 'Выйти')}<div class="dots"></div>${purse()}</header><div class="task" hidden><div class="q"></div>${S.lang === 'ru' ? round('say', 'voice', 'Прочитать вслух', 'small') : ''}</div></div>`); this.el.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; unlock(); sfx.tap(); b.dataset.go === 'back' ? back() : repeat?.(); }); ui.append(this.el); this.dotsEl = this.el.querySelector('.dots'); this.taskEl = this.el.querySelector('.task'); this.qEl = this.el.querySelector('.q');
  }
  // res: массив ответов true/false; n = длина уровня или 0 для бесконечной игры
  dots(res, n, streak = 0, best = 0) { this.dotsEl.innerHTML = n ? Array.from({ length: n }, (_, i) => `<i class="${res[i] === undefined ? (i === res.length ? 'now' : '') : res[i] ? 'ok' : 'no'}">${res[i] ? icon('star') : ''}</i>`).join('') : `<span class="chain ${streak > 2 ? 'hot' : ''}">${icon('flame')}<b>${streak}</b><small>рекорд ${best}</small></span>`; }
  task(html, cls = '') { this.taskEl.hidden = !html; this.taskEl.className = 'task ' + cls; this.qEl.innerHTML = tie(html || ''); if (html) this.taskEl.animate([{ transform: 'translateY(-14px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,1.4,.4,1)' }); }
  golden() { this.taskEl.classList.add('golden'); }
  bump(ok) { this.taskEl.animate(ok ? [{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }] : [{ transform: 'none' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], 320); }
  // Объяснение после ошибки: ребёнок закрывает его сам
  // auto = на бегу: карточка сверху, без кнопки, уходит, когда правило дочитано (или по касанию)
  why(html, voice, auto) { ui.querySelector('.toast')?.remove(); return new Promise(r => { const e = h(`<div class="why ${auto ? 'top' : ''}"><div class="owl">${icon('tower')}</div><div class="t">${tie(html)}</div>${auto ? '' : `<button class="btn gold">${icon('check')}<span>Понятно</span></button>`}</div>`), end = () => { if (!e.isConnected || e.classList.contains('out')) return; hush(); e.classList.add('out'); setTimeout(() => e.remove(), 220); r(); }; (auto ? this.el : ui).append(e); const said = voice && say(voice); if (auto) { e.onclick = end; Promise.all([said, new Promise(f => setTimeout(f, 2200 + html.replace(/<[^>]+>/g, '').length * 55))]).then(end); } else e.querySelector('button').onclick = () => { sfx.tap(); end(); }; }); }
  remove() { this.el.remove(); document.querySelectorAll('.why').forEach(e => e.remove()); }
}
