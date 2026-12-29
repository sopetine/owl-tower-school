// Экран ухода за питомцем: шкалы, забота, разговор, фокусы, история, выбор питомца. Сам питомец живёт в tama.js
import { screen, round, purse, icon, h, toast, refresh } from './core/ui.js';
import { P, save } from './core/save.js';
import { sfx } from './core/sound.js';
import { AGES, zoo } from './data/zoo.js';
import { NEEDS, GROW, WARM, PRICE, mine, taskText } from './tama.js';
import { face } from './shop.js';
import { BEASTS } from './data/folk.js';
const pic = (id, g) => `<img src="${face(BEASTS.find(k => k.id === id + g))}" alt="">`;
const ACTS = [['food', 'food', 'Кормить', '#e8772e'], ['treat', 'treat', 'Лакомство', '#d8487a'], ['water', 'water', 'Поить', '#2e8ad8'], ['wash', 'soap', 'Мыть', '#2aa898'], ['play', 'ball', 'Играть', '#c84ab0'], ['sleep', 'sleep', 'Спать', '#6a5ad8'], ['talk', 'talk', 'Говорить', '#3a9a5a'], ['trick', 'stars', 'Фокус', '#c8901e'], ['story', 'story', 'История', '#8a4ad8'], ['med', 'med', 'Лечить', '#d83a4a']];
let Y, back, toShop;
export function petcare(yard, from, shop) {
  Y = yard; back = from; toShop = shop; if (Y.ride) return toast('Сначала приземлись! В воздухе суп проливается!'); if (!mine().length) return pets(); if (!Y.deeds.tama.on) { P.pet = mine()[0].id; save(); }
  const M = Y.deeds.tama; Y.walker.detach(); Y.care = true; M.onSay = say; M.onChange = draw; M.act = null; room();
}
export function close() { const M = Y?.deeds.tama; if (!M) return; Y.care = false; M.onSay = null; M.onChange = null; }
const leave = () => { close(); back(); };
function say(t) { const e = document.querySelector('.pc-say'); if (e) { e.textContent = t; e.animate([{ transform: 'scale(.96)' }, { transform: 'none' }], 160); } }
function room() {
  const M = Y.deeds.tama, z = M.on; screen(`<div class="bar">${round('back', 'back', 'Назад')}<h2></h2>${purse()}</div><div class="grow"></div><div class="petbox"><div class="pc-head"><div><b>${z.name}</b><small></small></div>${round('pets', 'swap', 'Другой питомец', 'small')}</div><div class="pc-grow"><i></i></div><p class="pc-say"></p><div class="pc-needs">${Object.entries(NEEDS).map(([k, [n, ic, c]]) => `<div data-n="${k}" style="--c:${c}" aria-label="${n}">${icon(ic)}<u><i></i></u></div>`).join('')}</div><div class="pc-acts"></div></div>`, { back: leave, pets, act: (k, b) => act(k, b) }, 'care'); say(Y.deeds.tama.data().g ? 'Привет! Как хорошо, что ты здесь. Я уже три раза соскучился!' : 'Согрей яйцо, и из него кто-то вылупится! Главное, не сделай омлет!'); draw();
}
function draw() {
  const e = document.querySelector('.care'), M = Y.deeds.tama; if (!e || !M.on) return; const d = M.data(), c = M.task, need = GROW[d.g + 1], was = GROW[d.g] ?? 0; e.querySelector('.pc-head small').textContent = d.g ? `${AGES[d.g]}. ${M.mood}` : 'Скоро вылупится'; e.querySelector('.pc-grow i').style.width = (d.g > 2 ? 100 : d.g ? Math.min(100, (d.love - was) / (need - was) * 100) : d.warm / WARM * 100) + '%'; e.querySelector('.pc-needs').hidden = !d.g;
  for (const q of e.querySelectorAll('[data-n]')) { const v = d.n[q.dataset.n]; q.querySelector('i').style.width = v + '%'; q.classList.toggle('low', v < 25); }
  const key = [d.g > 0, d.sick, c && !d.q, d.ch].join(), box = e.querySelector('.pc-acts'); if (box.dataset.key !== key) { box.dataset.key = key; box.innerHTML = (d.g ? ACTS.filter(([k]) => k !== 'med' ? !(d.sick && k === 'treat') : d.sick) : [['warm', 'fire', 'Согреть', '#e8772e']]).map(([k, ic, n, col]) => `<button data-go="act" data-v="${k}" style="--c:${col}" class="${k === 'med' || k === 'warm' || k === 'story' && c && !d.q ? 'hot' : ''}"><span>${icon(ic)}</span><b>${n}</b>${PRICE[k] ? `<small>${icon('coin')}${PRICE[k]}</small>` : ''}</button>`).join(''); } refresh();
}
function act(k) { const M = Y.deeds.tama; if (k === 'story') return story(); if (k === 'treat' && P.coins < PRICE.treat) say('Лакомство стоит 5 монет. Их дают за игры! Фантики повар не берёт.'); if (M.care(k) && k === 'trick') say(M.z.tricks[M.g > 2 ? 1 : 0][0] + '!'); draw(); }
// Глава истории: реплики по одной, потом поручение
function story() {
  const M = Y.deeds.tama, d = M.data(), c = M.task, z = M.z; document.querySelector('.pc-story')?.remove(); if (M.act) return; if (!c) return M.say(d.ch > 2 ? 'Наша история сложилась. Но дружба не кончается! И печенье тоже!' : 'Следующая глава будет, когда я подрасту. Жую изо всех сил!');
  const L = c[1].split('|'), left = () => c[2][0] === 'go' ? '' : `. Готово: ${Math.floor(d.n0 ?? 0)}`; let i = d.q ? L.length : 0; const e = h(`<div class="pc-story"><small>Глава ${d.ch + 1} из ${z.story.length}</small><b>${c[0]}</b><p></p><button class="btn gold"><span></span></button></div>`), p = e.querySelector('p'), b = e.querySelector('button span'), step = () => { if (i < L.length) { p.textContent = L[i]; b.textContent = 'Дальше'; M.say(L[i]); } else { p.textContent = taskText(c[2]) + (d.q ? left() : ''); b.textContent = d.q ? 'Помню!' : 'Помогу!'; } };
  e.querySelector('button').onclick = () => { sfx.tap(); if (i++ < L.length) return step(); if (!d.q) { M.accept(); sfx.good(); } e.remove(); draw(); }; document.querySelector('.care').append(e); step();
}
// Все питомцы ребёнка
function pets() {
  close(); const L = mine(); screen(`<div class="bar">${round('back', 'back', 'Назад')}<h2>Мои питомцы</h2>${purse()}</div><div class="list"><p class="note">${L.length ? 'Кто пойдёт с тобой? Остальные отдыхают в домике, им хорошо.' : 'Здесь будут жить твои питомцы. Выбери первого в лавке: из яйца вылупится друг.'}</p><div class="wares">${L.map(z => { const g = P.zoo[z.id]?.g ?? 0; return `<button class="ware ${P.pet === z.id ? 'on' : ''}" data-go="pick" data-v="${z.id}">${pic(z.id, g)}<span>${z.name}</span><small>${AGES[g]}</small></button>`; }).join('')}<button class="ware" data-go="shop"><span class="sw sp">${icon('shop')}</span><span>В лавку</span></button></div></div>`, { back: leave, pick: id => { P.pet = id; save(); setTimeout(() => petcare(Y, back, toShop), 60); }, shop: () => { close(); toShop(); } }, 'page');
}
