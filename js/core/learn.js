// Учёба: ступени каждой темы, бесконечная игра, повторение ошибок, звёзды и монеты.
// Тема: { id, name, sub, kid (для дошкольника), gen(ступень) → { q, a, opts?, hint?, why?, say? } }. Задание = простые данные, без функций.
import { P, S, save } from './save.js';
import { shuffle, pick } from './engine.js';
export const TOP = 10;
const rec = k => P.steps[k] ??= { n: 1, x: 0, s: {} }, st = k => P.stats[k] ??= [0, 0];
export const info = (g, t) => ({ ...rec(`${g}.${t}`), ok: st(`${g}.${t}`)[0], all: st(`${g}.${t}`)[1] });
export const mine = topics => topics.filter(t => !!t.kid === (P.grade === 0)); // темы по возрасту ребёнка
// Что предложить: сначала начатое и не до конца понятое
export function advise(g, topics) { const L = mine(topics); return L.map((t, i) => { const r = info(g, t.id); return [t, r.n * 1.1 + i * .35 - (r.all > 4 ? (1 - r.ok / r.all) * 5 : 0)]; }).sort((a, b) => a[1] - b[1])[0][0]; }
// Мешок: задание не вернётся, пока не выйдут все остальные. Хранится вместе с успехами ребёнка
export function bag(key, n) { let L = (P.bags[key] ?? []).filter(i => i < n); if (!L.length) L = shuffle(Array.from({ length: n }, (_, i) => i)); const i = L.pop(); P.bags[key] = L; return i; }
// То же для списка, который открывается постепенно: n = сколько строк открыто, fresh = сколько последних выпадает чаще
export function deal(list, n = list.length, fresh = 0) { const key = String(list[0]).slice(0, 18), all = Array.from({ length: n }, (_, i) => i); let used = (P.bags[key] ?? []).filter(i => i < n), L = all.filter(i => !used.includes(i)); if (!L.length) { used = used.slice(-Math.min(4, n - 1)); L = all.filter(i => !used.includes(i)); } const F = L.filter(i => i >= n - fresh), i = pick(F.length && Math.random() < .55 ? F : L); P.bags[key] = [...used, i]; return list[i]; }
export class Run {
  // topic не задан: бесконечная игра по всем темам
  constructor(g, topics, topic, len = 6) { Object.assign(this, { g, topics: topics.filter(t => !t.once), topic, len: topic ? topic.len ?? len : 0, res: [], streak: 0, seen: [], ups: [], got: 0 }); this.step = topic ? rec(`${g}.${topic.id}`).n : 0; this.best = P.best[g] || 0; }
  next() {
    const pool = this.topic ? [this.topic] : mine(this.topics), old = P.retry[S.lang === 'ru' ? this.g : this.g + '.en'] ??= [], due = this.res.length > 1 && Math.random() < .4 && old.findIndex(o => pool.some(t => t.id === o.t) && !this.seen.includes(JSON.stringify(o.task.q)) && (this.g !== 'maze' || o.task.full)); let t, task;
    if (typeof due === 'number' && due >= 0) { t = pool.find(x => x.id === old[due].t); task = old[due].task; }
    else { const w = pool.map(x => { const r = info(this.g, x.id); return (x === this.last && pool.length > 2 ? .25 : 1) * (1 + 2.5 * (1 - (r.ok + 2) / (r.all + 3))); }); let r = Math.random() * w.reduce((a, b) => a + b); t = pool.find((_, i) => (r -= w[i]) <= 0) ?? pool[0]; const s = this.topic ? this.step : Math.max(1, rec(`${this.g}.${t.id}`).n + Math.floor(this.streak / 7) - (this.res.at(-1) === false ? 1 : 0)); for (let i = 0; i < 14; i++) { task = t.gen(s); if (!this.seen.includes(JSON.stringify(task.q))) break; } }
    this.seen.push(JSON.stringify(task.q)); if (this.seen.length > 14) this.seen.shift(); this.last = t; this.cur = { t, task }; this.miss = false; return task;
  }
  // Засчитывается первый ответ на задание; исправленный ответ двигает игру дальше
  answer(ok) {
    const { t, task } = this.cur, k = `${this.g}.${t.id}`, s = st(k), old = P.retry[S.lang === 'ru' ? this.g : this.g + '.en'] ??= [], id = JSON.stringify(task.q), i = old.findIndex(o => JSON.stringify(o.task.q) === id);
    if (!this.miss) { s[1]++; this.res.push(ok); if (ok) { s[0]++; this.streak++; this.got++; if (i >= 0) old.splice(i, 1); if (!this.topic) this.climb(k, t); } else { this.streak = 0; if (i < 0) old.push({ t: t.id, task }); if (old.length > 24) old.shift(); } }
    if (!ok) this.miss = true; if (this.streak > (P.best[this.g] || 0)) P.best[this.g] = this.streak; if (s[1] > 60) { s[0] *= .8; s[1] *= .8; } save(); return { coins: ok ? 1 + (this.streak && this.streak % 5 === 0 ? 3 : 0) : 0, streak: this.streak };
  }
  climb(k, t) { const r = rec(k); if (++r.x >= 6) { r.x = 0; r.n++; this.ups.push(t.name); this.up = t; } if (this.got % 10 === 0) { P.stars++; this.star = true; } }
  get done() { return this.len && this.res.length >= this.len; }
  finish() { const bad = this.res.filter(x => !x).length, stars = bad === 0 ? 3 : bad < this.len && bad <= Math.ceil(this.len / 3) ? 2 : 1, r = rec(`${this.g}.${this.topic.id}`), was = r.s[this.step] || 0; if (stars > was) { P.stars += stars - was; r.s[this.step] = stars; } if (stars > 1 && r.n === this.step) r.n++; save(); return { stars, coins: stars * 2, step: this.step, up: stars > 1 }; }
}
