// Одно письмо на ребёнка. Альбом и ежедневный поиск букв живут отдельно.
import { P } from './core/save.js';
import { screen, icon, btn, round, coins } from './core/ui.js';
import { FOLK } from './data/folk.js';
import { face } from './shop.js';

const route = [
  { id: 'cat', icon: 'paw', name: 'Кот-почтальон', place: 'Двор Совиной Башни', action: 'Взять письмо',
    clue: 'Кот нашёл приглашение на праздник огней. Снег засыпал адрес. Поможешь доставить письмо?', goal: 'Подойди к коту и забери письмо.' },
  { id: 'snow', icon: 'frost', name: 'Снежная печать', place: 'Двор Совиной Башни',
    clue: 'На конверте отпечаток морковки. Снеговик точно что-то знает!', goal: 'Найди снеговика и открой его тайник.' },
  { id: 'unicorn', icon: 'camera', name: 'Цветная грива', place: 'Шепчущий лес', action: 'Сфотографировать',
    clue: 'Снеговик прочитал слово «Радуга». Такие же цвета есть в гриве единорога.', goal: 'Сфотографируй единорога в лесу.' },
  { id: 'pearl', icon: 'water', name: 'Подо льдом', place: 'Ледяное озеро',
    clue: 'На снимке блестит жемчужина. Единорог видел её в проруби.', goal: 'Открой тайник в тёмной воде.' },
  { id: 'gold', icon: 'stars', name: 'Золотая чешуйка', place: 'Гора дракона',
    clue: 'В жемчужине отражается гора. Там дракон хранит вторую половину адреса.', goal: 'Отыщи золото у горы дракона.' },
  { id: 'flight', icon: 'flight', name: 'Через облака', place: 'Полёт на Угольке',
    clue: 'Адрес прочитан! Письмо для дракончика из Долины драконов. Уголёк покажет дорогу.', goal: 'Заверши один полёт. Лети в кольца с верными ответами.' },
  { id: 'dragonet', icon: 'paw', name: 'Особая доставка', place: 'Долина драконов', action: 'Отдать письмо',
    clue: 'Дракончик ещё не знает, что его ждут на празднике. Успеем до салюта!', goal: 'Подойди к дракончику и отдай письмо.' },
  { id: 'lamps', icon: 'light', name: 'Праздник огней', place: 'Двор Совиной Башни', action: 'Зажечь',
    clue: '«Спасибо! А как я найду башню в темноте?» Зажги огни, чтобы дракончик увидел дорогу.', goal: 'Зажги три фонаря во дворе.' }
];
const count = () => P.letter ?? 0;
const bounty = a => a.id === 'lamps' ? 25 : 5;
export const chapter = () => route[count()];
export const invitation = () => `<button class="btn invitation" data-go="story">${icon('story')}<span>Приключения</span><b>${count()}/${route.length}</b></button>`;

export function journal(back, play) {
  const next = chapter(), n = count(), k = FOLK.find(f => f.id === (n < 2 ? 'cat' : n < 4 ? 'unicorn' : n === 4 ? 'dragon' : 'dragonet'));
  const steps = route.map((a, i) => `<li class="${i < n ? 'sent' : i === n ? 'now' : ''}"><i>${icon(i < n ? 'check' : i === n ? a.icon : 'lock')}</i><span>${a.name}</span><small>${a.place}</small><b>+${bounty(a)} ${icon('coin')}</b></li>`).join('');
  const goal = next ? `<b>${next.name}</b><p>${next.clue}</p><strong>${next.goal}</strong>${next.id === 'lamps' ? ' ' + (P.letterLights?.length ?? 0) + '/3' : ''}` : '<b>Письмо доставлено!</b><p>Дракончик добрался до башни по огонькам. Теперь он зажигает звёзды на каждом празднике.</p><strong>В лавке доступен след «Звёздная пыль».</strong>';
  screen(`<div class="bar">${round('back','back','Назад')}<h2>Приключения</h2><b>${n} / ${route.length}</b></div>
    <div class="list"><div class="postbook">
      <h2>Письмо без адреса</h2>
      <article><img src="${face(k)}" alt="">${goal}</article>
      ${next ? btn('play', next.icon, n ? 'Продолжить' : 'Начать', 'gold') : btn('back','check','Готово','gold')}
      <ol>${steps}</ol>
    </div></div>`, { back, play }, 'page');
}

// Отметка и монеты попадают в одно сохранение. Повторный вызов старой главы ничего не выдаёт.
export function deliver(stage) {
  if (chapter() !== stage) return;
  P.letter = count() + 1;
  if (!chapter() && !P.owned.includes('tstar')) P.owned.push('tstar');
  const reward = bounty(stage);
  coins(reward);
  return reward;
}

export function receipt(Y, stage, back, play) {
  const reward = deliver(stage);
  if (!reward) return;
  const next = chapter();
  if (!next) Y.joy('', Y.pos);
  screen(`<div class="grow"></div><div class="box receipt">
    <b>${icon(next ? 'check' : 'cup')} ${count()} / ${route.length} · +${reward} ${icon('coin')}</b>
    <h2>${next ? stage.name : 'Письмо доставлено!'}</h2>
    ${next ? `<p>${next.clue}</p>${btn('play', next.icon, next.name, 'gold')}` : '<p>В лавке доступен след «Звёздная пыль».</p>'}
    ${btn('back','story','Приключения')}
  </div>`, { back, play }, 'found');
}
