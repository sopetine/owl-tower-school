// Оболочка: заставка, прогулка по двору, меню игр, итоги, башня с нарядами, настройки.
import { Engine, T, V3 } from './core/engine.js';
import { loadPack } from './core/assets.js';
import { loadHero, LOOK, hatModel } from './core/hero.js';
import { physics } from './core/phys.js';
import { S, P, save, setKid, OWL, owlStage } from './core/save.js';
import { screen, btn, round, purse, icon, h, esc, toast, coins, refresh } from './core/ui.js';
import { sfx, unlock, play, say, hush, setMusic } from './core/sound.js';
import { GAMES, gameOf } from './data/games.js';
import { HATS, ROBES } from './data/shop.js';
import { Run, info, mine, advise, TOP } from './core/learn.js';
import { ROBE } from './core/game.js';
import { photo } from './core/photo.js';

const boot = document.getElementById('boot'), step = k => { boot.querySelector('i').style.width = k + '%'; };
let eng, yard, walking = false, back = null; const loaded = {}, nameOf = k => esc(k.name || LOOK[k.hero].name), AGE = ['Скоро в школу', '', '2 класс'], TUNE = { potion: 'calm', duel: 'magic', maze: 'maze', flight: 'fly', steps: 'calm', draughts: 'calm' };
const go = f => { back = f; }, page = (title, body, cls = '') => `<div class="bar">${round('back', 'back', 'Назад')}<h2>${title}</h2>${purse()}</div>${body}`, pic = id => `background-image:url(assets/pics/${id}.jpg)`;

// ——— Заставка и главное меню
function who() { hush(); walking = false; yard.title = 1; yard.enter(); eng.set(yard); play('yard'); go(null); screen(`<h1 class="logo">Школа<br>Совиной Башни</h1><div class="grow"></div><div class="stack"><p class="ask">Кто сегодня играет?</p><div class="line">${S.kids.map((k, i) => `<button class="pickcard" data-go="kid" data-v="${i}">${nameOf(k)}<small>${AGE[k.grade]}</small></button>`).join('')}</div></div>`, { kid: v => { setKid(+v); yard.enter(); yard.hero.play('Cheer'); yard.hero.face('joy', 2); say(`Привет, ${LOOK[P.hero].name}!`); home(true); } }, 'home'); }
function home(quiet) { walking = false; yard.title = 2; yard.enter(); eng.set(yard); play('yard'); go(null); if (!quiet) hush(); screen(`<h1 class="logo">Школа<br>Совиной Башни</h1><div class="grow"></div><div class="stack">${btn('walk', 'walk', 'Гулять по двору', 'gold')}${btn('menu', 'grid', 'Все игры')}<div class="line">${round('who', 'swap', 'Сменить игрока')}${round('tower', 'hat', 'Наряды и успехи')}${round('set', 'gear', 'Настройки')}${round('adult', 'family', 'Для родителей')}</div></div>`, { walk, menu: () => menu(home), who, tower: () => tower(home), set: () => settings(home), adult: () => adult(home) }, 'home'); }

// ——— Прогулка
function walk() { eng.set(yard); yard.enter(); if (!walking) yard.walkOn(); else yard.walker.attach(); walking = true; play('yard'); go(home); screen(`<div class="bar">${round('home', 'home', 'Главное меню')}${purse()}<span class="grow"></span>${round('menu', 'grid', 'Все игры')}</div><div id="near"></div>`, { home, menu: () => { yard.walker.detach(); menu(walk); }, enter: v => enter(v) }); if (!P.seen.walk) { P.seen.walk = 1; save(); toast('Веди пальцем, и герой пойдёт. Или просто коснись места.', 5200); say('веди пальцем и герой пойдёт'); } near(yard.near?.g); }
function near(g) { const e = document.getElementById('near'); if (!e) return; e.innerHTML = g ? `<div class="cardlow"><div class="sign" style="background:${g.color}">${icon(g.id)}</div><div class="t"><b>${g.name}</b><small>${g.about}</small></div>${btn('enter', 'play', '', 'gold', g.id)}</div>` : ''; if (g) say(g.name); }
const enter = id => { yard.walker.detach(); id === 'tower' ? tower(walk) : card(gameOf(id), walk); };
function hookYard() {
  yard.onNear = near; yard.onEnter = g => { sfx.tap(); enter(g.id); }; yard.onCoin = (n, p) => { const q = yard.screen(p); coins(n, q.x, q.y); if (P.picks.length === yard.picks.length) prize('Все звёздочки двора найдены!', 10, p); save(); };
  yard.onLamp = (n, all, p) => { if (n === all) { prize('Все фонари горят! Двор сияет!', 20, p); } else if (n === 1 || n % 5 === 0) toast(`Фонарей зажжено: ${n} из ${all}`); };
  yard.onTalk = (w, p) => { const T = { pal: ['Привет! Зажжём все фонари?', 'Во дворе спрятаны звёздочки!', 'Толкни подарок, он катится!'], snowman: ['Хи-хи, щекотно!', 'Какой чудесный мороз!'] }[w], t = T[Math.floor(Math.random() * T.length)]; yard.bubble(t, w === 'pal' ? yard.pal.root.position : V3(-3.9, 0, 9.2), w === 'pal' ? 2.7 : 3.2); say(t); };
}
function prize(text, n, p) { toast(text, 3600); sfx.win(); yard.sparks.fireworks(V3(p.x, 6, p.z - 2), 6, .22, yard); setTimeout(() => coins(n), 700); }

// ——— Меню игр и страница игры
const got = g => g.topics.reduce((a, t) => a + Object.values(info(g.id, t.id).s).reduce((x, y) => x + y, 0), 0);
function menu(from) { go(from); screen(page('Все игры', `<div class="list games">${GAMES.map(g => `<button class="game" data-go="card" data-v="${g.id}"><span class="pic" style="${pic(g.id)}"></span><span class="cap"><b>${g.name}</b><small>${g.subj}</small></span><span class="got">${icon('star')}${got(g)}</span></button>`).join('')}</div>`), { back: from, card: v => card(gameOf(v), () => menu(from)) }, 'page'); }
function card(g, from) {
  go(from); const T0 = mine(g.topics), rest = g.topics.filter(t => !T0.includes(t)), best = advise(g.id, g.topics), row = t => { const r = info(g.id, t.id), n = Math.min(r.n - 1, TOP); return `<button class="topic ${t === best ? 'best' : ''}" data-go="play" data-v="${t.id}"><span class="t"><b>${t.name}</b><small>${t.sub}${r.n > 1 ? `, ступень ${r.n}` : ''}</small><span class="steps">${Array.from({ length: TOP }, (_, i) => `<i class="${i < n ? (r.s[i + 1] === 3 ? 'gold' : 'on') : ''}"></i>`).join('')}</span></span><span class="go">${icon('play')}</span></button>`; };
  screen(page(g.name, `<div class="list"><div class="head" style="${pic(g.id)}"><div><h2>${g.subj}</h2><p>${g.about}</p></div></div><div class="line" style="margin-top:12px">${btn('play', 'play', 'Играть', 'gold', best.id)}${btn('inf', 'inf', 'Без конца')}</div>${T0.map(row).join('')}${rest.length ? `<p class="note">${P.grade ? 'Полегче' : 'Потруднее, как во втором классе'}</p>${rest.map(row).join('')}` : ''}</div>`), { back: from, play: v => start(g, g.topics.find(t => t.id === v), from), inf: () => start(g, null, from) }, 'page');
}
async function start(g, topic, from) {
  const run = new Run(g.id, g.topics, topic, g.len), again = () => card(g, from); hush(); sfx.whoosh(); let mode;
  await eng.go(async () => { screen(''); try { mode = loaded[g.id] ??= new (await import(`./play/${g.id}.js`)).default(); eng.set(mode); mode.begin(run, r => over(g, topic, run, r, from)); play(TUNE[g.id]); } catch (e) { console.error(e); delete loaded[g.id]; toast('Эта игра пока не открылась'); out(again); } }); if (mode) go(() => over(g, topic, run, null, from));
}
const out = f => { yard.title = walking ? 0 : 2; yard.enter(); eng.set(yard); play('yard'); f(); };
// Итог уровня: res = null, если ребёнок вышел сам
function over(g, topic, run, res, from) {
  const leave = () => eng.go(() => { screen(''); out(() => card(g, from)); }), mode = loaded[g.id]; mode.hud?.remove(); hush(); if (!res && !run.got) return leave(); go(leave); mode.bow(); const good = res?.stars > 1;
  if (res) { good ? sfx.win() : sfx.good(); mode.cheer?.(res.stars); setTimeout(() => coins(res.coins), 900); say(res.stars === 3 ? 'великолепно ни одной ошибки' : good ? 'отлично получилось' : 'хорошее начало попробуй ещё раз'); }
  screen(`${purse()}<div class="grow"></div><div class="box">${res ? `<div class="stars3">${[1, 2, 3].map(i => `<i class="${i <= res.stars ? 'on' : ''}">${icon('star')}</i>`).join('')}</div><h2>${res.stars === 3 ? 'Великолепно!' : good ? 'Отлично!' : 'Хорошее начало!'}</h2><p>${topic.name}, ступень ${res.step}${good ? '. Открыта следующая!' : '. Для следующей ступени нужно две звезды.'}</p>` : `<h2>${topic ? 'Уже уходишь?' : 'Славная игра!'}</h2><p>Верных ответов: ${run.got}${topic ? '' : `. Рекорд подряд: ${P.best[g.id] || 0}`}</p>`}<div class="stack">${btn('more', good || !res ? 'play' : 'again', res ? (good ? 'Дальше' : 'Ещё раз') : 'Играть ещё', 'gold')}${btn('out', from === walk ? 'walk' : 'grid', from === walk ? 'Во двор' : 'К темам')}</div></div>`, { more: () => start(g, topic, from), out: from === walk ? () => eng.go(() => { screen(''); out(walk); }) : leave }, 'res');
}

// ——— Башня: наряды и успехи. Герой на экране сразу примеряет обновки.
let hatPics; function tower(from, tab = 'hats') {
  if (yard.title !== 3) { yard.title = 3; yard.enter(); eng.set(yard); } go(() => leaveTower(from)); hatPics ??= Object.fromEntries(HATS.map(([id]) => [id, id === 'none' ? '' : photo(eng, hatModel(id))]));
  const ware = (kind, look) => ([id, name, cost]) => { const own = P.owned.includes(id) || !cost, on = P[kind] === id; return `<button class="ware ${on ? 'on' : ''}" data-go="${kind}" data-v="${id}">${look(id)}<span>${name}</span><span class="cost">${own ? (on ? 'Надето' : 'Надеть') : `${icon('coin')}${cost}`}</span></button>`; }, st = owlStage(), nx = OWL[st + 1], tabs = `<div class="tabs">${[['hats', 'Шапки'], ['robes', 'Мантии'], ['owl', 'Успехи']].map(([k, n]) => `<button class="${k === tab ? 'on' : ''}" data-go="tab" data-v="${k}">${n}</button>`).join('')}</div>`;
  const body = tab === 'hats' ? `<div class="wares">${HATS.map(ware('hat', id => id === 'none' ? `<span class="sw" style="background:rgba(255,255,255,.1)"></span>` : `<img src="${hatPics[id]}" alt="">`)).join('')}</div>` : tab === 'robes' ? `<div class="wares">${ROBES.map(ware('robe', id => `<span class="sw" style="background:hsl(${ROBE[id] ?? LOOK[P.hero].robe} 48% 50%)"></span>`)).join('')}</div>` : `<div class="opt" style="pointer-events:none"><span>${OWL[st][1]}<br><small class="note" style="margin:0">${nx ? `До следующего превращения звёзд: ${nx[0] - P.stars}` : 'Уголёк вырос совсем большим!'}</small></span>${icon('star')}<b>${P.stars}</b></div>${GAMES.map(g => `<div class="opt" style="pointer-events:none">${icon(g.id)}<span>${g.name}</span>${icon('star')}<b>${got(g)}</b></div>`).join('')}<p class="note">Зелий сварено: ${P.brews || 0}</p>`;
  screen(`<div class="bar">${round('back', 'back', 'Назад')}<h2></h2>${purse()}</div><div class="grow"></div><div class="wardrobe">${tabs}<div class="list">${body}</div></div>`, { back: () => leaveTower(from), tab: v => tower(from, v), hat: v => wear('hat', v, HATS, from, tab), robe: v => wear('robe', v, ROBES, from, tab) }, 'tw');
}
const leaveTower = from => { if (from === walk) { yard.title = 0; yard.cam.fov = 45; } from(); };
function wear(kind, id, list, from, tab) { const [, name, cost] = list.find(x => x[0] === id); if (cost && !P.owned.includes(id)) { if (P.coins < cost) { sfx.bad(); return toast(`Нужно ещё монет: ${cost - P.coins}`); } P.coins -= cost; P.owned.push(id); sfx.win(); toast(`Обновка: ${name}`); } P[kind] = id; save(); yard.enter(); yard.hero.play('Cheer', { speed: 1.2 }); yard.hero.face('joy', 2); yard.sparks.burst(yard.hero.root.position.clone().add(V3(0, 1.8, 0)), 30, { color: ['#ffd24a', '#fff', '#8ff0ff'], kind: 1, spin: 4 }); const y = document.querySelector('.list')?.scrollTop; tower(from, tab); document.querySelector('.list').scrollTop = y; }

// ——— Настройки и страница для взрослых
function settings(from) { go(from); const o = (k, ic, t) => `<button class="opt ${S[k] ? 'on' : ''}" data-go="flip" data-v="${k}">${icon(ic)}<span>${t}</span><u></u></button>`; screen(page('Настройки', `<div class="list">${o('sound', 'sound', 'Звуки')}${o('music', 'music', 'Музыка')}${o('voice', 'voice', 'Голос читает задания')}${o('slow', 'slow', 'Читать медленнее')}<p class="note">Прочитать задание ещё раз можно кнопкой с облачком рядом с ним.</p></div>`), { back: from, flip: v => { S[v] = !S[v]; if (v === 'music') setMusic(S.music); if (v === 'voice' && !S.voice) hush(); save(); settings(from); if (v === 'voice' || v === 'slow') say('теперь я читаю так'); } }, 'page'); }
function adult(from) {
  go(from); const rows = GAMES.flatMap(g => g.topics.map(t => ({ g, t, r: info(g.id, t.id) })).filter(x => x.r.all > 0)).sort((a, b) => a.r.ok / a.r.all - b.r.ok / b.r.all);
  screen(page('Для родителей', `<div class="list"><label class="note">Имя в игре<input maxlength="14" value="${esc(P.name)}" placeholder="${LOOK[P.hero].name}"></label>${rows.length ? `<table><tr><th>Тема</th><th>Ступень</th><th>Верно</th></tr>${rows.map(({ g, t, r }) => `<tr><td>${t.name}<br><small class="note" style="margin:0">${g.name}</small></td><td>${r.n}</td><td>${Math.round(r.ok / r.all * 100)}%</td></tr>`).join('')}</table><p class="note">Сверху темы, где ошибок больше. Проценты считаются по последним ответам с первой попытки. Задания с ошибкой игра сама возвращает позже.</p>` : '<p class="note">Здесь появятся темы, как только ребёнок начнёт играть: ступень и доля верных ответов.</p>'}<p class="note">Имя, монеты и успехи хранятся только на этом устройстве и никуда не отправляются.</p></div>`), { back: from }, 'page').querySelector('input').addEventListener('change', e => { P.name = e.target.value.trim(); save(); });
}

// ——— Запуск
addEventListener('popstate', () => { if (back) { const f = back; history.pushState({}, ''); f(); } }); addEventListener('keydown', e => { if (e.key === 'Escape' && back) back(); }); addEventListener('pointerdown', () => unlock(), { capture: true }); document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
try {
  let n = 0; const jobs = [loadHero(), loadPack('assets/models/yard.pack'), physics(), document.fonts.load('900 40px Nunito', 'Аа1'), document.fonts.load('40px Title', 'Аа')]; jobs.forEach(j => j.then(() => step(20 + ++n * 11))); await Promise.all(jobs); step(82); await new Promise(r => setTimeout(r, 30));
  const { Yard } = await import('./yard.js'); eng = new Engine(document.getElementById('c')); yard = new Yard(); hookYard(); history.pushState({}, ''); S.who < 0 ? who() : home(); step(100); setTimeout(() => boot.classList.add('off'), 250); setTimeout(() => boot.remove(), 900); window.game = { eng, yard, loaded, start, gameOf, walk, menu, card, tower, home, P, S };
  // Код всех игр берётся в память сразу: обновление, которое скачается посреди игры, не смешает старые и новые файлы
  for (const g of GAMES) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: `js/play/${g.id}.js` }));
  if ('serviceWorker' in navigator && !/^(localhost|127\.)/.test(location.hostname)) navigator.serviceWorker.register('sw.js');
} catch (e) { console.error(e); boot.querySelector('p').textContent = 'Не получилось открыть игру. Обновите страницу или браузер.'; }
