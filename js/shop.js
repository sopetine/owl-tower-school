// Лавка чудес и Башня Уголька: примерка, покупка, альбом жителей, успехи.
import { T, V3 } from './core/engine.js';
import { clay, LOW } from './core/clay.js';
import { photo } from './core/photo.js';
import { LOOK, ROBE, WANDS as SHAFTS, hatModel } from './core/hero.js';
import { SPELLS } from './core/spells.js';
import { P, save, OWL, owlStage } from './core/save.js';
import { screen, round, purse, icon, toast, refresh } from './core/ui.js';
import { sfx, say } from './core/sound.js';
import { info } from './core/learn.js';

import { FOLK, BEASTS } from './data/folk.js';
import { FOES, RAINBOW_BOSSES } from './data/foes.js';
import { MAKE } from './builds.js';
import { NORTH } from './data/north.js';
import { CITIZENS } from './data/tbilisi.js';
import { ARTISTS } from './data/circus.js';
import { SEASIDE } from './data/antalya.js';
import { COUNTRY } from './data/dacha.js';
import { CUBERS } from './data/kubo.js';
import { MARVEL } from './wonders.js';
const ALL = [...FOLK, ...NORTH, ...CITIZENS, ...ARTISTS, ...SEASIDE, ...COUNTRY, ...CUBERS];
import { GAMES } from './data/games.js';
import { HATS, ROBES, WANDS, PETS, TRAILS, SHOWS } from './data/shop.js';
import { RIDES, portrait } from './rides.js';
import { zoo } from './data/zoo.js';
let eng, yard; export const open = (e, y) => { eng = e; yard = y; };
// Картинки снимаются один раз настоящим движком
const seen = {}, shot = (k, f, turn) => seen[k] ??= photo(eng, f(), undefined, 180, turn), dye = (c, t) => Array.isArray(c) ? c.map(x => dye(x, t)) : '#' + new T.Color(c).multiply(new T.Color(t)).getHexString();
export const face = (k, tint) => shot('folk' + k.id + (tint ?? ''), () => clay(k.parts.map(([s, c, ...p]) => [s, p[5]?.[4] && (tint ?? k.tint) ? dye(c, tint ?? k.tint.find(t => t !== '#ffffff') ?? '#fff') : c, ...p.slice(0, 5)]), LOW)), hatPic = id => id === 'none' ? '' : shot('hat' + id, () => hatModel(id)), ridePic = id => shot('ride' + id, () => id === 'broom' ? clay(portrait(id), LOW).rotateX(-.7) : clay(portrait(id), LOW), RIDES[id].parts ? .75 : 0);
const empty = '<span class="sw blank"></span>', dot = c => `<span class="sw" style="background:${c}"></span>`, img = s => `<img src="${s}" alt="">`, mix = c => `linear-gradient(135deg, ${c.length > 1 ? c.join(', ') : c[0] + ', ' + c[0]})`;
const robeC = id => { const r = ROBE[id], o = r?.h !== undefined ? r : { h: r ?? LOOK[P.hero].robe }; return o.spin ? mix(o.fx.c) : `radial-gradient(circle at 34% 28%, hsl(${o.h} ${(o.s ?? .55) * 92}% ${Math.min(92, (o.l ?? .5) * 100 + 14)}%), hsl(${o.h} ${(o.s ?? .55) * 80}% ${(o.l ?? .5) * 72}%))`; };
// Разделы лавки: поле в сохранении, список, картинка, пояснение
const DEPT = {
  hat: ['Шапки', 'hat', HATS, id => id === 'none' ? empty : img(hatPic(id))], robe: ['Мантии', 'robe', ROBES, id => dot(robeC(id))], wand: ['Палочки', 'duel', WANDS, id => img(shot('wand' + id, () => clay((SHAFTS[id].parts ?? [['tube', ['#3a2114', '#7a4a28'], 0, .16, 0, [.0105, .42, .0105]], ['ring', '#e2b04a', 0, .05, 0, [.0155, .0155, .02], [1.57, 0, 0]], ['ball', '#ffe28a', 0, .38, 0, .022]]).map(p => [p[0], p[1], p[2] * 2, p[3], p[4] * 2, (q => [q[0] * 2, q[1], q[2] * 2])([].concat(p[5], p[5], p[5]).slice(0, 3)), p[6]])))), (id) => SHAFTS[id].n ? `Лучей сразу: ${SHAFTS[id].n}` : 'Меняет цвет и искры луча света'],
  spell: ['Магия', 'star', Object.entries(SPELLS).map(([id, s]) => [id, s.name, s.cost]), id => `<span class="sw sp" style="background:${mix(SPELLS[id].c.slice(0, 2).reverse())}">${icon(id)}</span>`, id => SPELLS[id].about], pet: ['Друзья', 'paw', PETS, id => { const D = PETS.find(q => q[0] === id)[3]; return D ? img(face([...FOLK, ...BEASTS].find(k => k.id === D.k), D.c)) : empty; }, id => PETS.find(q => q[0] === id)[3]?.about ?? 'Бежит рядом и приносит находки'],
  ride: ['Транспорт', 'ride', [['', 'Пешком', 0], ...Object.entries(RIDES).map(([id, r]) => [id, r.name, r.cost])], id => id ? img(ridePic(id)) : empty, id => id ? `${RIDES[id].h > .9 ? 'Летает' : 'Мчится по земле'}. ${RIDES[id].say}` : ''], trail: ['Следы', 'walk', TRAILS, id => { const D = TRAILS.find(q => q[0] === id)[3]; return D ? dot(mix(D.c)) : empty; }, () => 'Остаётся за героем на бегу'], show: ['Чудеса', 'stars', SHOWS, (id, i) => `<span class="sw sp" style="background:${mix([['#ffd24a', '#ff5a7a'], ['#b8a0ff', '#4a3aa0'], ['#c8f0ff', '#ff9ad8'], ['#ffd24a', '#e8401e'], ['#d8f0ff', '#5a8ad8'], ['#ff9a5a', '#6a3aa0'], ['#e6f2ff', '#5a7ac8'], ['#7ad06a', '#e8501e']][i])}">${icon(['flame', 'tower', 'bubble', 'flight', 'star', 'hat', 'change', 'fire'][i])}</span>`, () => 'Покупай, когда захочется праздника'],
};
const has = (id, cost) => !cost || P.owned.includes(id);
const look = (k, id) => yard.hero.outfit({ ...P, [k]: id });
export function shop(from, tab = 'hat', id) {
  if (yard.title !== 3) { yard.title = 3; yard.enter(); eng.set(yard); } const [, , list, art, about] = DEPT[tab], cur = list.find(x => x[0] === id), scroll = document.querySelector('.shop .list')?.scrollTop, tabX = document.querySelector('.shop .tabs')?.scrollLeft, same = document.querySelector('.shop')?.dataset.tab === tab; if (!cur) yard.demo(null);
  const card = ([k, name, cost], i) => { const own = tab !== 'show' && has(k, cost), on = own && (P[tab] ?? '') === k; return `<button class="ware ${on ? 'on' : ''} ${k === id && !on ? 'eye' : ''}" data-go="pick" data-v="${k}">${art(k, i)}<span>${name}</span><span class="cost">${own ? (on ? icon('check') : 'Есть') : `${icon('coin')}${cost}`}</span></button>`; };
  const need = cur && (tab === 'show' || !has(cur[0], cur[2])), buy = need ? `<div class="buy"><span class="t"><b>${cur[1]}</b><small>${about?.(cur[0]) ?? ''}</small></span>${P.coins >= cur[2] ? `<button class="btn gold" data-go="buy">${icon('coin')}<span>${cur[2]}</span></button>` : `<span class="lack">Ещё ${icon('coin')}${cur[2] - P.coins}</span>`}</div>` : '';
  const go = { back: () => leave(from), tab: v => shop(from, v), pick: v => choose(from, tab, v), buy: () => pay(from, tab, cur) }, e = screen(`<div class="bar">${round('back', 'back', 'Назад')}<h2></h2>${purse()}</div><div class="grow"></div><div class="wardrobe"><div class="tabs">${Object.entries(DEPT).map(([k, [n, ic]]) => `<button class="${k === tab ? 'on' : ''}" data-go="tab" data-v="${k}">${icon(ic)}<span>${n}</span></button>`).join('')}</div><div class="list"><div class="wares">${list.map(card).join('')}</div></div>${buy}</div>`, go, 'tw shop'); e.dataset.tab = tab;
  const T = e.querySelector('.tabs'); T.scrollLeft = tabX ?? 0; const b = T.querySelector('.on').getBoundingClientRect(), c = T.getBoundingClientRect(); if (b.left < c.left || b.right > c.right) T.scrollLeft += (b.left + b.right - c.left - c.right) / 2; if (same) e.querySelector('.list').scrollTop = scroll; return e;
}
function choose(from, tab, id) {
  const x = DEPT[tab][2].find(q => q[0] === id); say(x[1]); if (tab !== 'show' && has(id, x[2])) { P[tab] = id; save(); } if ('hat robe wand'.includes(tab)) look(tab, id); yard.demo(tab, id); yard.hero.face('joy', 1.6); shop(from, tab, id);
}
function pay(from, tab, [id, name, cost, act]) {
  if (P.coins < cost) return sfx.bad(); P.coins -= cost; sfx.win(); if (tab === 'show') { save(); refresh(); eng.go(() => { leave(from, true); }).then(() => yard.wonder(act)); return; }
  P.owned.push(id); P[tab] = id; save(); yard.hero.outfit(P); yard.demo(tab, id); yard.hero.play('Cheer', { speed: 1.2 }); yard.hero.face('joy', 2.4); const p = yard.hero.root.position; yard.sparks.fireworks(V3(p.x, 2.1, p.z - .6), 3, .2, yard); say('Покупка удалась! Чек съел кот!').then(() => say(name)); shop(from, tab, id); if (zoo(id)) toast('Это яйцо! Согрей его: кнопка с лапкой слева на прогулке', 4200); if (tab === 'ride') toast('Прокатись на прогулке: кнопка с ракетой слева', 3600);
}
let walk; export const onWalk = f => { walk = f; };
function leave(from, stroll) { yard.demo(null); yard.hero.outfit(P); if (from === walk || stroll) { yard.title = 0; yard.cam.fov = 45; } (stroll ? walk : from)(); }
export const leaveShop = from => leave(from);
// ——— Башня Уголька: успехи и альбом жителей
const got = g => g.topics.reduce((a, t) => a + Object.values(info(g.id, t.id).s).reduce((x, y) => x + y, 0), 0);
export function tower(from, tab = 'owl') {
  if (yard.title !== 3) { yard.title = 3; yard.enter(); eng.set(yard); } const st = owlStage(), nx = OWL[st + 1], tabs = `<div class="tabs">${[['owl', 'cup', 'Успехи'], ['folk', 'family', 'Жители'], ['foes', 'boom', 'Злюки']].map(([k, ic, n]) => `<button class="wide ${k === tab ? 'on' : ''}" data-go="tab" data-v="${k}">${icon(ic)}<span>${n}</span></button>`).join('')}<button class="wide" data-go="shop">${icon('shop')}<span>Лавка</span></button></div>`;
  const row = (ic, n, v, st = '') => `<div class="opt" style="pointer-events:none">${icon(ic)}<span>${n}</span>${st ? icon(st) : ''}<b>${v}</b></div>`, body = tab === 'foes' ? `<p class="note">Осколки радуги: ${(P.gems ?? []).length} из ${RAINBOW_BOSSES.length}. Сборки: ${(P.made ?? []).length} из ${MAKE.length}. Чудеса севера: ${(P.wonders ?? []).length} из ${MARVEL.length}. Злюки есть на всей карте. Попади в них заклинанием, и они станут друзьями. Осколки дают старшие боссы Большого кольца.</p><div class="wares">${FOES.map(k => P.foes?.[k.id] !== undefined ? `<div class="ware">${img(face(k))}<span>${k.name}<br><small>${P.foes[k.id] ? `подобрел: ${P.foes[k.id]}` : 'ещё злится'}</small></span></div>` : `<div class="ware dark"><span class="sw">?</span><span>${k.boss ? 'Босс' : 'Злюка'}</span></div>`).join('')}</div>` : tab === 'folk' ? `<p class="note">Встречено: ${P.met.length} из ${ALL.length}. Подойди к жителю на прогулке, и он появится здесь.</p><div class="wares">${ALL.map(k => P.met.includes(k.id) ? `<div class="ware">${img(face(k))}<span>${k.name}</span></div>` : `<div class="ware dark"><span class="sw">?</span><span>Ещё не встречен</span></div>`).join('')}</div>` : `<div class="opt" style="pointer-events:none"><span>${OWL[st][1]}<br><small class="note" style="margin:0">${nx ? `До следующего превращения звёзд: ${nx[0] - P.stars}` : 'Уголёк вырос совсем большим! Дверь придётся расширить!'}</small></span>${icon('star')}<b>${P.stars}</b></div>${GAMES.map(g => row(g.id, g.name, got(g), 'star')).join('')}${row('potion', 'Зелий сварено', P.brews || 0)}${row('book', 'Слов собрано у кляксят', P.words || 0)}`;
  screen(`<div class="bar">${round('back', 'back', 'Назад')}<h2></h2>${purse()}</div><div class="grow"></div><div class="wardrobe">${tabs}<div class="list">${body}</div></div>`, { back: () => leave(from), tab: v => tower(from, v), shop: () => shop(from) }, 'tw');
}
