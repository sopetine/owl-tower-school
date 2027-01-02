// Оболочка: заставка, прогулка по двору, меню игр, итоги, башня с нарядами, настройки.
import { language } from './core/lang.js';
import { album, seekLetter } from './hunt.js';
import { invitation, journal, chapter, receipt, deliver } from './letter.js';
import { fresh } from './fresh.js';
import { Engine, T, int, pick } from './core/engine.js';
import { loadPack } from './core/assets.js';
import { loadHero, LOOK } from './core/hero.js';
import { physics } from './core/phys.js';
import { S, P, save, setKid, owlStage } from './core/save.js';
import { dist } from './core/round.js';
import { screen, btn, round, purse, icon, h, esc, toast, coins, refresh } from './core/ui.js';
import { sfx, unlock, play, say, announce, hasLine, quiet, hush, host, setMusic, voices, voiced } from './core/sound.js';
import { GAMES, gameOf } from './data/games.js';
import { HATS } from './data/shop.js';
import { open, onWalk, shop, tower, leaveShop, face, hatPic, ridePic } from './shop.js';
import { RIDES, resting, skip } from './rides.js';
import { SPELLS } from './core/spells.js';
import { petcare, close as closePet } from './petcare.js';
import { Run, info, mine, advise, TOP } from './core/learn.js';
import { FOLK } from './data/folk.js';
import { PLACES } from './world.js'; import { lastPlace } from './stay.js';
import { chart, spot } from './map.js';
import { photo } from './core/photo.js';
import { Batch, inMat } from './core/assets.js';

const boot = document.getElementById('boot'), step = k => { boot.querySelector('i').style.width = k + '%'; };
let eng, yard, walking = false, back = null; const loaded = {}, nameOf = k => esc(k.name || LOOK[k.hero].name), AGE = ['Скоро в школу', '', '2 класс'], TUNE = { bank: 'magic', bridge: 'calm', clock: 'magic', quill: 'calm', chess: 'calm', radio: 'yard', cards: 'calm', brook: 'calm', potion: 'calm', duel: 'magic', maze: 'maze', flight: 'fly', steps: 'calm', draughts: 'calm', runner: 'run', scales: 'calm', glass: 'magic', fair: 'yard', globe: 'fly', room: 'yard', snitch: 'run', battle: 'run', race: 'run' };
const go = f => { back = f; }, page = (title, body, cls = '') => `<div class="bar">${round('back', 'back', 'Назад')}<h2>${title}</h2>${purse()}</div>${body}`, pic = id => `background-image:url(assets/pics/${id}.jpg)`;

// ——— Заставка и главное меню
const languages = () => `<button class="lang-flag" data-go="flags" aria-haspopup="dialog" aria-label="Язык">${icon('flag_' + S.lang)}${S.lang.toUpperCase()}</button>
  <dialog class="languages" aria-labelledby="lang-title" data-go="dismiss">
    <div class="bar"><h2 id="lang-title">Язык</h2>${round('dismiss', 'cross', 'Назад')}</div>
    ${[['ru','Русский'], ['en','English'], ['pl','Polski']].map(([id, name]) => `<button class="lang-choice" lang="${id}" translate="no" data-go="language" data-v="${id}" aria-pressed="${S.lang === id}">${icon('flag_' + id)}${name}${S.lang === id ? icon('check') : ''}</button>`).join('')}
  </dialog>`;
const languageActions = {
  flags: (_, b) => b.nextElementSibling.showModal(),
  dismiss: (_, b) => b.closest('dialog').close(),
  language: async (v, b) => {
    if (v === S.lang) return b.closest('dialog').close();
    hush(); await language(v); voices(); save(); yard.localizeSigns();
    if (yard.title === 1) who(); else home();
  }
};
function who() { hush(); walking = false; yard.title = 1; yard.enter(); eng.set(yard); play('yard'); go(null); screen(`${languages()}<h1 class="logo">Школа<br>Совиной Башни</h1><div class="grow"></div><div class="stack"><p class="ask">Кто сегодня играет?</p><div class="line">${S.kids.map((k, i) => `<button class="pickcard" data-go="kid" data-v="${i}">${k.name ? `<span translate="no">${nameOf(k)}</span>` : nameOf(k)}<small>${AGE[k.grade]}</small></button>`).join('')}</div></div>`, { ...languageActions, kid: v => { setKid(+v); yard.enter(); yard.hero.play('Cheer'); yard.hero.face('joy', 2); say(`Привет, ${LOOK[P.hero].name}! Башня уже заждалась!`); home(true); yard.hello = yard.t; } }, 'home'); }
function home(quiet) { walking = false; yard.title = 2; yard.enter(); eng.set(yard); play('yard'); go(null); if (!quiet) hush(); screen(`${languages()}<h1 class="logo">Школа<br>Совиной Башни</h1><div class="grow"></div><div class="stack">${btn('walk', 'walk', 'Гулять по миру', 'gold')}${invitation()}${btn('menu', 'grid', 'Все игры')}<div class="line">${round('pet', 'paw', 'Мой питомец')}${round('who', 'swap', 'Сменить игрока')}${round('shop', 'shop', 'Лавка чудес')}${round('tower', 'cup', 'Успехи и альбом')}${round('set', 'gear', 'Настройки')}${round('adult', 'family', 'Для родителей')}</div></div>`, { ...languageActions, walk, story: adventures, pet: () => { walk(); pet(); }, menu: () => menu(home), who, shop: () => { go(() => leaveShop(home)); shop(home); }, tower: () => { go(() => leaveShop(home)); tower(home); }, set: () => settings(home), adult: () => adult(home) }, 'home'); }

// Журнал доступен из дома и из фотоальбома. Выход из поиска оставляет главу открытой.
function adventures() {
  yard.search = yard.snapshot = null;
  yard.walker.detach();
  const back = walking ? walk : home;
  go(back); journal(back, playChapter);
}
function playChapter() {
  const stage = chapter();
  if (stage.id === 'flight') {
    const g = gameOf('flight');
    return start(g, advise(g.id, g.topics), adventures);
  }
  if (!walking) { yard.kid = P; yard.walkOn(); walking = true; }
  yard.enter();
  seekLetter(yard, stage, adventures, go, () => receipt(yard, stage, adventures, playChapter));
}

// ——— Прогулка
function walk() { closePet(); eng.set(yard); yard.enter(); if (!walking && yard.kid !== P) { yard.kid = P; yard.carry(...lastPlace(yard)); } if (!walking) yard.walkOn(); else yard.walker.attach(); walking = true; yard.wonders.city.on = yard.wonders.circ.on = false; go(home); const el = screen(`<div class="bar">${round('home', 'home', 'Главное меню')}${purse()}<div id="news"><div id="near"></div></div>${round('hunt','camera','Фотоохота и секреты','hunt-btn')}${round('menu', 'grid', 'Все игры')}<button class="round act pet" data-act="pet" aria-label="Питомец">${icon('paw')}</button><button class="round view-switch" data-go="cameraView" aria-label="Сменить камеру, сейчас ${yard.lens+1}">${icon('swap')}<b>${yard.lens+1}</b></button></div><button class="mini" data-go="map" aria-label="Карта"><canvas width="208" height="208"></canvas></button><div id="word"></div><i class="sight" hidden></i>${pad()}`, { home, cameraView, hunt: () => album(yard, walk, go, adventures), map: () => { yard.walker.detach(); map(); }, menu: () => { yard.walker.detach(); menu(walk); }, enter: v => enter(v) }, 'stroll'); if (!P.seen.walk) { P.seen.walk = 1; save(); toast('Веди пальцем, и герой пойдёт. Два пальца меняют масштаб.', 5200, 3); say('веди пальцем и герой пойдёт'); } yard.sight = el.querySelector('.sight'); yard.mini = el.querySelector('canvas'); near(yard.near?.g); arm(el); word(yard.deeds.word().toLowerCase(), P.word.n); }
function cameraView(_, button) {
  const views = Object.keys(yard.lenses).map(Number);
  S.lens = yard.lens = views[(views.indexOf(yard.lens) + 1) % views.length]; save();
  if (yard.orbit()) toast(yard.lenses[yard.lens].tip, 3600);
  button.querySelector('b').textContent = yard.lens + 1;
  button.setAttribute('aria-label', 'Сменить камеру, сейчас ' + (yard.lens + 1));
}
// Слева заклинания и транспорт, справа движение и прыжок.
// Срабатывают сразу по касанию, пока другой палец ведёт героя
const pad = () => `<div class="pad"><div class="extra"><button class="act hit" data-act="hit" aria-label="Взмах посохом">${icon('hit')}${icon('boom')}</button><button class="act book" data-act="book" aria-label="Выбрать заклинание">${icon('book')}</button></div><button class="act more" data-act="more" aria-label="Ещё">${icon('more')}</button><button class="act ride0" data-act="ride" aria-label="Транспорт">${icon('ride')}${icon('down')}</button><button class="act jump" data-act="jump" aria-label="Прыжок">${icon('jump')}</button><button class="act cast" data-act="cast" aria-label="Заклинание" style="--c:${SPELLS[yard.deeds.spell].c[0]}">${icon(yard.deeds.spell)}<i></i></button></div>`;
const doing = { jump: () => yard.deeds.jump(), hit: () => yard.deeds.swing(), cast: () => { if (yard.deeds.cast()) { const b = document.querySelector('.cast'); b?.style.setProperty('--t', yard.deeds.wait + 's'); b?.classList.remove('rest'); void b?.offsetWidth; b?.classList.add('rest'); } }, book: () => choose('spell'), more: () => document.querySelector('.pad')?.classList.toggle('open'), pet: () => pet(), ride: () => yard.ride ? yard.rides.off() : choose('ride'), next: () => { const L = mySpells(), i = L.indexOf(yard.deeds.spell); setSpell(L[(i + 1) % L.length]); } };
const mySpells = () => Object.keys(SPELLS).filter(id => !SPELLS[id].cost || P.owned.includes(id)), setSpell = id => { P.spell = id; save(); const b = document.querySelector('.cast'); if (b) { b.style.setProperty('--c', SPELLS[id].c[0]); b.innerHTML = icon(id) + '<i></i>'; } say(SPELLS[id].name); };
function arm(el) { el.querySelectorAll('[data-act]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); unlock(); b.animate([{ transform: 'scale(.86)' }, { transform: 'scale(1)' }], 170); doing[b.dataset.act](); })); rideButtons(el, yard.ride); }
function rideButtons(el, R) {
  el.classList.toggle('riding', !!R);
  el.querySelector('.ride0').setAttribute('aria-label', R ? 'Сойти' : 'Транспорт');
  el.querySelector('.hit').setAttribute('aria-label', R ? R.D.say : 'Взмах посохом');
}
// Лента выбора над кнопками: заклинания или транспорт
function choose(kind) {
  const old = document.querySelector('.choose'); old?.remove(); if (old?.dataset.kind === kind) return; sfx.tap(); const mine = kind === 'spell' ? mySpells() : Object.keys(RIDES).filter(id => P.owned.includes(id)), it = kind === 'spell' ? mine.map(id => `<button data-v="${id}" class="${id === yard.deeds.spell ? 'on' : ''}" style="--c:${SPELLS[id].c[0]}"><span class="sp">${icon(id)}</span><b>${SPELLS[id].name}</b></button>`) : mine.map(id => { const n = resting(id); return `<button data-v="${id}" class="${n ? 'tired' : ''}"><img src="${ridePic(id)}" alt=""><b>${RIDES[id].name}</b>${n ? `<small>Отдых ${n} с<br>${icon('coin')}${skip(id)} сразу</small>` : ''}</button>`; });
  const e = h(`<div class="choose ${kind}" data-kind="${kind}">${it.join('')}${kind === 'ride' && !mine.length ? '<p>Прокатиться можно на светящихся кругах по всей карте. А свой транспорт ждёт в лавке и уже фырчит от нетерпения.</p>' : ''}<button data-v="+"><span class="sp">${icon('shop')}</span><b>В лавку</b></button></div>`); document.getElementById('ui').append(e); e.addEventListener('click', x => { const b = x.target.closest('button'); if (!b) return; e.remove(); if (b.dataset.v === '+') { yard.walker.detach(); go(() => leaveShop(walk)); return shop(walk, kind); } if (kind === 'spell') { sfx.tap(); setSpell(b.dataset.v); } else fly(b.dataset.v); });
}
// Уход за питомцем
function pet() { document.querySelector('.choose')?.remove(); if (!yard.ride) go(() => { closePet(); walk(); }); petcare(yard, walk, () => { go(() => leaveShop(walk)); shop(walk, 'pet'); }); }
// Свой транспорт: 25 секунд поездки, столько же отдыха. Не хочешь ждать: заплати
function fly(id) { if (resting(id)) { const c = skip(id); if (P.coins < c) { sfx.bad(); toast(`Пусть отдохнёт ещё ${resting(id)} с. Он пыхтит!`); return; } P.coins -= c; P.rest[id] = 0; save(); refresh(); sfx.coin(); } yard.rides.start(id, undefined, true); }
// Слово, буквы которого унесли кляксята
function word(w, n, done) { const e = document.getElementById('word'); if (!e) return; const L = [...w.toUpperCase()]; e.innerHTML = L.map((c, i) => `<i class="${i < n ? 'ok' : i === n ? 'now' : ''}">${i < n || i === n ? c : ''}</i>`).join(''); e.classList.toggle('done', !!done); if (done) say(w);
  if (!P.seen.word && n === 0 && !done) yard.after(9, () => {
    if (P.seen.word || !e.isConnected || P.word.n || document.querySelector('#news .toast')) return;
    if (note('Кляксята унесли буквы! Попади лучом в ту, что светится! Она машет тебе хвостиком!', 2)) { P.seen.word = 1; save(); }
  });
}
addEventListener('keydown', e => { const k = { Space: 'jump', KeyE: 'cast', Enter: 'cast', KeyR: 'hit', KeyF: 'hit', KeyQ: 'next', KeyT: 'ride', KeyP: 'pet' }[e.code]; if (!k || !document.querySelector('.pad') || e.repeat && k !== 'cast' || /INPUT/.test(e.target.tagName)) return; e.preventDefault(); doing[k](); });
function near(g) {
  const e = document.getElementById('near'); if (!e) return;
  e.innerHTML = g ? `<button class="cardlow" data-go="enter" data-v="${g.id}" aria-label="Открыть: ${g.name}" style="--sign:${g.color}">${icon(g.id)}<b>${g.name}</b>${icon('play')}</button>` : '';
}
// Фоновые реплики не накапливаем. Награда за встречу не зависит от того, есть ли место для её портрета.
function note(text, priority = 1, voice = true, at) {
  if (!text || !yard.mini?.isConnected || (!priority && (yard.near || yard.still < .8 || !quiet(text)))) return;
  const e = toast(text, text.includes('?') ? 8500 : Math.min(6000, 1800 + text.length * 65), priority);
  if (e && voice) {
    readNote(e, { voice: voice === true ? undefined : voice, priority, far: at && (() => dist(at, yard.pos)) });
  }
  return e;
}
const enter = id => { yard.walker.detach(); id === 'tower' ? (go(() => leaveShop(walk)), tower(walk)) : id === 'shop' ? (go(() => leaveShop(walk)), shop(walk)) : card(gameOf(id), walk); };
// Реплику читаем сразу, и на бегу тоже. Занято другой репликой: ждём, пока эта ещё видна
function readNote(e, o) { if (e.isConnected && yard.mini?.isConnected && !announce(e.textContent, o)) setTimeout(readNote, 250, e, o); }
// После остановки называем то, что рядом
function readNearby() {
  const news = document.getElementById('news'); if (news && !news.querySelector('.toast') && yard.near) announce(yard.near.g.name);
}
function hookYard() {
  yard.onStop = readNearby;
  yard.onNear = near; yard.onEnter = g => { sfx.tap(); enter(g.id); }; yard.onCoin = (n, p) => { const q = yard.screen(p); coins(n, q.x, q.y); };
  yard.onLamp = (n, p) => { const q = yard.screen(p); coins(n - 2, q.x, q.y); if (n === 5) yard.joy('Пять фонарей горят сразу! Ночь ушла домой!', p); }; yard.onNote = note; yard.onJoy = t => note(t, 3); yard.onWord = word; yard.onCharm = t => note(t);
  yard.onPlace = p => note(p.name);
  yard.onMeet = k => {
    if (!yard.mini?.isConnected) return;
    coins(2);
    const e = note(k.name);
    if (e) { const img = new Image(); img.alt = ''; img.src = face(k); e.prepend(img); }
  };
  yard.onRide = R => { const b = document.querySelector('.ride0'); if (!b) return; b.style.setProperty('--k', R?.all ? Math.max(0, R.t / R.all) : 0); if (b.closest('.screen').classList.contains('riding') !== !!R) rideButtons(b.closest('.screen'), R); if (R && !R.said) { R.said = 1; note(R.D.name); } };
  const M = yard.deeds.tama; M.onTrick = t => note(t, 1, hasLine(t)); M.onWant = w => document.querySelector('.act.pet')?.classList.toggle('want', w); M.onStory = c => note(`Глава «${c[0]}» закончена! Закладку не жуём!`, 2);
  yard.onTalk = w => { const T = { pal: ['Я с тобой! Я вообще всегда сзади!', 'Как здесь красиво! Аж лапы подкосились!', 'Смотри, сколько находок! Чур, половина моя! И вторая!', yard.wonders.gulf.here ? 'Побежали к морю! Кто последний, тот медуза!' : 'Давай покатаем снежок! До размера слона!'], snowman: ['Хи-хи, щекотно! Морковка сейчас отвалится!', 'Какой чудесный мороз! Не то что ваша батарея!'] }[w], t = T[Math.floor(Math.random() * T.length)]; if (w === 'pal') note(t, 0); else note(t, 2); };
}
// Карта мира: коснись места, и совёнок отнесёт туда
function map() { go(walk); const e = screen(page('Карта', `<div class="list wide"><div class="chart"><div class="sheet"></div>${PLACES.map(p => { const [x, y] = spot(p.x, p.z); return `<button class="pin" data-go="fly" data-v="${p.id}" style="left:${x}%;top:${y}%"><i style="background:${p.c}"></i><b>${p.name.replace(' Совиной Башни', '')}</b></button>`; }).join('')}<span class="you" style="left:${spot(yard.pos.x, 0)[0]}%;top:${spot(0, yard.pos.z)[1]}%"></span></div><p class="note">Коснись места, и ${owlStage() ? 'Уголёк' : 'ветер'} отнесёт туда.</p></div>`), { back: walk, fly: v => { const p = PLACES.find(q => q.id === v); sfx.whoosh(); eng.go(() => { yard.carry(...p.at); walk(); yard.onPlace(p); }); } }, 'page'); e.querySelector('.sheet').append(chart(yard)); e.querySelector('.you').scrollIntoView({ block: 'center', inline: 'center' }); }

// ——— Меню игр и страница игры
const got = g => g.topics.reduce((a, t) => a + Object.values(info(g.id, t.id).s).reduce((x, y) => x + y, 0), 0);
function menu(from) { go(from); screen(page('Все игры', `<div class="list games">${GAMES.map(g => `<button class="game" data-go="card" data-v="${g.id}"><span class="pic" style="${pic(g.id)}"></span><span class="cap"><b>${g.name}</b><small>${g.subj}</small></span><span class="got">${icon('star')}${got(g)}</span></button>`).join('')}</div>`), { back: from, card: v => card(gameOf(v), () => menu(from)) }, 'page'); }
// Перед гонкой: на чём лететь и гонка без заданий
let race; const flyRow = () => { const all = Object.keys(RIDES).filter(id => id !== 'skates'), on = race.raceRide(); return `<p class="note">На чём полетишь?</p><div class="steeds">${all.filter(race.canRace).concat(all.filter(id => !race.canRace(id))).map(id => `<button data-go="fly" data-v="${id}" class="${id === on ? 'on' : ''} ${race.canRace(id) ? '' : 'shut'}"><img src="${ridePic(id)}" alt=""><b>${RIDES[id].name}</b>${race.canRace(id) ? '' : `<small>${icon('coin')}${RIDES[id].cost}</small>`}</button>`).join('')}</div>`; };
const flyPick = id => { if (!race.canRace(id)) { sfx.boing(); toast(`${RIDES[id].name}: купи в лавке за ${RIDES[id].cost} монет`); return; } P.raceRide = id; save(); sfx.spell(0); document.querySelectorAll('.steeds button').forEach(b => b.classList.toggle('on', b.dataset.v === id)); };
function card(g, from) {
  if (g.id === 'race' && !race) { import('./play/race.js').then(m => { race = m; card(g, from); }); return; }
  go(from); const T0 = mine(g.topics), rest = g.topics.filter(t => !T0.includes(t)), best = advise(g.id, g.topics), row = t => { const r = info(g.id, t.id), n = Math.min(r.n - 1, TOP); return `<button class="topic ${t === best ? 'best' : ''}" data-go="play" data-v="${t.id}"><span class="t"><b>${t.name}</b><small>${t.sub}${r.n > 1 ? `, ступень ${r.n}` : ''}</small><span class="steps">${Array.from({ length: TOP }, (_, i) => `<i class="${i < n ? (r.s[i + 1] === 3 ? 'gold' : 'on') : ''}"></i>`).join('')}</span></span><span class="go">${icon('play')}</span></button>`; };
  screen(page(g.name, `<div class="list"><div class="head" style="${pic(g.id)}"><div><h2>${g.subj}</h2><p>${g.about}</p></div></div>${g.id === 'race' ? flyRow() : ''}<div class="line" style="margin-top:12px">${btn('play', 'play', 'Играть', 'gold', best.id)}${btn('inf', 'inf', 'Без конца')}</div>${g.id === 'race' ? `<div class="line" style="margin-top:12px">${btn('free', 'race', 'Просто гонка без заданий')}</div>` : ''}${T0.map(row).join('')}${rest.length ? `<p class="note">${P.grade ? 'Полегче' : 'Потруднее, как во втором классе'}</p>${rest.map(row).join('')}` : ''}</div>`), { back: from, play: v => start(g, g.topics.find(t => t.id === v), from), inf: () => start(g, null, from), fly: flyPick, free: () => start(g, null, from, true) }, 'page');
}
async function start(g, topic, from, free) {
  const run = Object.assign(new Run(g.id, g.topics, topic, g.len), { free }), again = from === adventures ? adventures : () => card(g, from); hush(); host(g.id); sfx.whoosh(); let mode;
  await eng.go(async () => { screen(''); document.querySelector('.toast')?.remove(); try { mode = loaded[g.id] ??= new (await import(`./play/${g.id}.js`)).default(); eng.set(mode); mode.begin(run, r => over(g, topic, run, r, from)); play(TUNE[g.id]); } catch (e) { console.error(e); delete loaded[g.id]; toast('Эта игра пока не открылась. Наверное, шнурки завязывает.'); out(again); } }); if (mode) go(() => over(g, topic, run, null, from));
}
const out = f => { yard.title = walking ? 0 : 2; yard.enter(); eng.set(yard); play('yard'); f(); };
// Сундук за хороший уровень: монеты, иногда шапка или новый житель для альбома
let chests; const chestPic = i => (chests ??= [0, -1.9].map(rx => { const b = new Batch(inMat, 1e6).add('chest_gold', 500, 0, 500, 0, 1).add('chest_gold/chest_gold_lid', 500, .62, 499.6, 0, 1, { rx }); b.build(new T.Scene()); return photo(eng, b.meshes[0].geometry, inMat, 200); }))[i];
function prize() { const r = Math.random(), H = HATS.filter(x => x[2] && x[2] <= 100 && !P.owned.includes(x[0])), K = FOLK.filter(k => !P.met.includes(k.id)); if (r < .15 && H.length) { const [id, name] = pick(H); P.owned.push(id); return { img: hatPic(id), name, say: 'Новая шапка!' }; } if (r < .45 && K.length) { const k = pick(K); P.met.push(k.id); return { img: face(k), name: k.name, say: 'Новое знакомство' }; } return { n: int(5, 20) }; }
function openChest(e) { const box = e.closest('.chests'); if (box.dataset.open) return; box.dataset.open = 1; const q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, z = prize(); save(); e.classList.add('open'); sfx.knock(); setTimeout(() => { e.classList.add('up'); sfx.win(); sfx.merge(); if (z.n) coins(z.n, x, y); else say(z.say).then(() => say(z.name)); box.querySelector('p').textContent = z.n ? `Монет: ${z.n}` : z.name; if (z.img) e.append(h(`<img class="gift" src="${z.img}" alt="">`)); }, 650); }
// Итог уровня: res = null, если ребёнок вышел сам
function over(g, topic, run, res, from) {
  const mission = from === adventures;
  const bonus = mission && res && run.done && chapter()?.id === 'flight' ? deliver(chapter()) : 0;
  const leave = () => eng.go(() => { screen(''); out(mission ? adventures : () => card(g, from)); }), mode = loaded[g.id]; mode.hud?.remove(); hush(); host(''); if (!res && !run.got && !run.note) return leave(); go(leave); mode.bow(); const good = res?.stars > 1;
  if (res) { good ? sfx.win() : sfx.good(); mode.cheer?.(res.stars); setTimeout(() => coins(res.coins), 900); const s = res.stars === 3 ? 'великолепно ни одной ошибки я аж перья выронил' : good ? 'отлично получилось уголёк хлопает ушами' : 'хорошее начало попробуй ещё раз я в тебя верю всеми перьями'; say(s).then(() => good && document.querySelector('.chests:not([data-open])') && say('Выбери сундук! Один уже хихикает!')); }
  screen(`${purse()}<div class="grow"></div><div class="box">${res ? `<div class="stars3">${[1, 2, 3].map(i => `<i class="${i <= res.stars ? 'on' : ''}">${icon('star')}</i>`).join('')}</div><h2>${res.stars === 3 ? 'Великолепно!' : good ? 'Отлично!' : 'Хорошее начало!'}</h2><p>${topic.name}, ступень ${res.step}${good ? '. Открыта следующая!' : '. Для следующей ступени нужно две звезды.'}</p>${good ? `<div class="chests"><p>Выбери сундук!</p>${[1, 2, 3].map(i => `<button data-go="chest" data-v="${i}" aria-label="Сундук ${i}"><img src="${chestPic(0)}" alt=""><img src="${chestPic(1)}" alt=""></button>`).join('')}</div>` : ''}` : `<h2>${topic ? 'Уже уходишь?' : 'Славная игра!'}</h2><p>Верных ответов: ${run.got}${topic ? '' : `. Рекорд подряд: ${P.best[g.id] || 0}`}</p>`}${run.note ? `<p>${run.note}</p>` : ''}${bonus ? `<p>+${bonus} ${icon('coin')} <b>Путь открыт!</b></p>` : ''}<div class="stack">${mission ? btn('out', 'story', 'Приключения', 'gold') : btn('more', good || !res ? 'play' : 'again', res ? (good ? 'Дальше' : 'Ещё раз') : 'Играть ещё', 'gold')}${mission ? '' : btn('out', from === walk ? 'walk' : 'grid', from === walk ? 'Во двор' : 'К темам')}</div></div>`, { chest: (v, e) => openChest(e), more: () => start(g, topic, from), out: from === walk ? () => eng.go(() => { screen(''); out(walk); }) : leave }, 'res');
}

// ——— Настройки и страница для взрослых
// Джойстик слева или справа, кнопки прыжка и стрельбы всегда напротив (зеркалит css, класс joy-right)
const joySide = () => document.body.classList.toggle('joy-right', S.joy === 'right'); joySide();
const joySettings = () => `<h2>Джойстик</h2><div class="camera-list sides" role="group" aria-label="Джойстик">${[['left', 'Слева', 'Прыжок и стрельба справа'], ['right', 'Справа', 'Прыжок и стрельба слева']].map(([v, t, tip]) => `<button data-go="joy" data-v="${v}" aria-pressed="${S.joy === v}"><span>${t}</span><small>${tip}</small></button>`).join('')}</div>`;
function selectJoy(v, button) { S.joy = v; save(); joySide(); for (const b of button.parentElement.children) b.setAttribute('aria-pressed', b === button); }
const cameraSettings = () => `<h2>Камера на прогулке</h2><div class="camera-list" role="group" aria-label="Камера">${Object.entries(yard.lenses).map(([id, l]) => `<button data-go="lens" data-v="${id}" aria-pressed="${yard.lens === +id}"><b>${+id + 1}</b>${l.name}<small>${l.tip}</small></button>`).join('')}</div>
  <p class="note">Масштаб можно менять двумя пальцами на прогулке или нажатием на проценты.</p><div class="camera-scales">${S.cameraZoom.map((z, i) => `<span>${yard.lenses[i].name}</span><button data-go="scale" data-v="${i}">${z}%</button>`).join('')}</div>`;
function selectLens(v, button) {
  S.lens = yard.lens = +v; save();
  for (const b of button.parentElement.children) b.setAttribute('aria-pressed', b === button);
}
function scaleLens(v, button) {
  const z = [80, 90, 100, 110, 125, 150].find(k => k > S.cameraZoom[v]) ?? 80;
  S.cameraZoom[v] = z; save(); button.textContent = z + '%';
}
function settings(from) { go(from); const o = (k, ic, t) => `<button class="opt ${S[k] ? 'on' : ''}" data-go="flip" data-v="${k}">${icon(ic)}<span>${t}</span><u></u></button>`; screen(page('Настройки', `<div class="list">${joySettings()}${cameraSettings()}<h2 class="effects">Вид на прогулке</h2>${o('farView', 'globe', 'Видеть дальше')}${o('softFocus', 'camera', 'Мягкий дальний план')}${o('mist', 'wind', 'Лёгкая дымка')}${o('fireflies', 'stars', 'Огоньки у фонарей')}${o('meteors', 'stars', 'Звездопад')}${o('lightTrail', 'wind', 'Световой след в полёте')}${o('grain', 'camera', 'Зерно киноплёнки')}${o('warmGlow', 'stars', 'Тёплое сияние')}<h2 class="effects">Игра</h2>${o('sound', 'sound', 'Звуки')}${o('music', 'music', 'Музыка')}${voiced() ? o('voice', 'voice', 'Голос читает задания') + o('slow', 'slow', 'Читать медленнее') : ''}${document.fullscreenEnabled ? o('full', 'full', 'Во весь экран') : ''}<p class="note">${S.lang === 'ru' ? 'Прочитать задание ещё раз можно кнопкой с облачком рядом с ним.' : 'Голос доступен только на русском. Подсказки появятся на экране.'}</p></div>`), { back: from, lens: selectLens, scale: scaleLens, joy: selectJoy, flip: (v, button) => { S[v] = !S[v]; button.classList.toggle('on', S[v]); if (v === 'music') setMusic(S.music); if (v === 'voice' && !S.voice) hush(); if (v === 'full' && !S.full && document.fullscreenElement) document.exitFullscreen(); save(); if (v === 'voice' || v === 'slow') say('теперь я читаю так'); } }, 'page'); }
function adult(from) {
  go(from); const rows = GAMES.flatMap(g => g.topics.map(t => ({ g, t, r: info(g.id, t.id) })).filter(x => x.r.all > 0)).sort((a, b) => a.r.ok / a.r.all - b.r.ok / b.r.all);
  screen(page('Для родителей', `<div class="list"><label class="note">Имя в игре<input maxlength="14" value="${esc(P.name)}" placeholder="${LOOK[P.hero].name}"></label>${rows.length ? `<table><tr><th>Тема</th><th>Ступень</th><th>Верно</th></tr>${rows.map(({ g, t, r }) => `<tr><td>${t.name}<br><small class="note" style="margin:0">${g.name}</small></td><td>${r.n}</td><td>${Math.round(r.ok / r.all * 100)}%</td></tr>`).join('')}</table><p class="note">Сверху темы, где ошибок больше. Проценты считаются по последним ответам с первой попытки. Задания с ошибкой игра сама возвращает позже.</p>` : '<p class="note">Здесь появятся темы, как только ребёнок начнёт играть: ступень и доля верных ответов.</p>'}<p class="note">Имя, монеты и успехи хранятся только на этом устройстве и никуда не отправляются.</p><p class="note">${eng.report()}</p></div>`), { back: from }, 'page').querySelector('input').addEventListener('change', e => { P.name = e.target.value.trim(); save(); });
}

// ——— Запуск
// На телефоне игра занимает весь экран: без полосок браузера и системы. Разрешается только по касанию
function whole(e) { if (S.full && e.pointerType === 'touch' && document.fullscreenEnabled && !document.fullscreenElement && !matchMedia('(display-mode: fullscreen)').matches && e.target.tagName !== 'INPUT') document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); }
addEventListener('popstate', () => { if (back) { const f = back; history.pushState({}, ''); f(); } }); addEventListener('keydown', e => { if (e.key === 'Escape' && back) back(); }); addEventListener('pointerdown', () => unlock(), { capture: true }); addEventListener('pointerup', whole, { capture: true }); document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
try {
  await language(S.lang);
  let n = 0; const jobs = [loadHero(), loadPack('assets/models/yard.pack'), physics(), ...['400 40px Text', '700 40px Text', '40px Title'].map(f => document.fonts.load(f, 'Аа1'))]; jobs.forEach(j => j.then(() => step(20 + ++n * 10))); await Promise.all(jobs); step(82); await new Promise(r => setTimeout(r, 30));
  const { Yard } = await import('./yard.js'); eng = new Engine(document.getElementById('c')); yard = new Yard(); open(eng, yard); onWalk(walk); hookYard(); history.pushState({}, ''); S.who < 0 ? who() : home(); step(100); setTimeout(() => boot.classList.add('off'), 250); setTimeout(() => boot.remove(), 900); window.game = { eng, yard, loaded, start, gameOf, walk, menu, card, tower, shop, home, P, S };
  // Код всех игр берётся в память сразу: обновление, которое скачается посреди игры, не смешает старые и новые файлы
  for (const g of GAMES) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: `js/play/${g.id}.js` }));
  fresh(() => eng.mode === yard && yard.title && !document.querySelector('input:focus'), () => toast('Вышла новая версия игры. Загружаю! Она почти не упирается.', 2000));
} catch (e) { console.error(e); boot.querySelector('p').textContent = 'Не получилось открыть игру. Обновите страницу или браузер.'; }
