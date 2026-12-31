import { native } from './english.js';
import { shuffle } from '../core/engine.js';
import { WORD } from './room.js';

const pets = 'cat dog duck frog mouse fish monkey hen cow lion tiger bear zebra giraf penguin panda parrot';
const toys = 'globus auto robot dolly kite loco plane ship star tome2 topper sock boot';
const snack = 'apple banana orange pear lemon tomato carrot egg milk cheese bread burger gelato cakelet';
function message(pool, count, listen = false, kid = false) {
  const opts = shuffle(pool.split(' ')).slice(0,kid ? 3 : 5), a = shuffle(opts).slice(0,count);
  const say = a.map(id => WORD[id][0]), q = (listen ? say : a.map(id => WORD[id][1])).join(' · ');
  return { q, a, opts, listen, say: listen ? say : a.map(id => WORD[id][1]), why: a.map(id => WORD[id].slice(0,2).join(' — ')).join(', '), whySay: say };
}
export const RADIO = native([
  { id: 'woods', name: 'Голоса зверей', sub: 'найди английское слово', gen: s => message(pets,s < 4 ? 1 : 2) },
  { id: 'toys', name: 'Бюро находок', sub: 'услышь слово и найди игрушку', gen: s => message(toys,s < 3 ? 1 : 2,true) },
  { id: 'picnic', name: 'Заказ на пикник', sub: 'передай два или три слова по порядку', gen: s => message(snack,s < 5 ? 2 : 3,true) },
  { id: 'pets', kid: 1, name: 'Кто в эфире', sub: 'услышь слово и найди зверя', gen: () => message(pets,1,true,true) },
  { id: 'food', kid: 1, name: 'Что на столе', sub: 'найди еду по картинке и слову', gen: () => message(snack,1,false,true) },
]);
