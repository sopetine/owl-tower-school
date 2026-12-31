// Переводим только то, что видит игрок. Задания, ключи ответов и сохранения остаются исходными.
import { S } from './save.js';
import { translator } from './speech.js';

let labels, observer;
// Короткие слова внутри фразы
// Шаблоны фраз из phrases.js
const NUM = '[$]?\\d+(?:[:.]\\d+)*(?: (?:кг|дм|см|мм|мин|м|ч|руб\\.?|коп\\.?)(?![а-яё]))?', MARK = { '#': `(${NUM}(?: ${NUM})?)`, '%': '(\\d+:\\d\\d)', '@': '(\\d+ [а-яё]+)', '~': '([^.!?]+?)' };
let shapes = [];
const shaped = value => {
  const [, head, body, tail] = value.match(/^([\s.,:;!?]*)([^]*?)([\s.,:;!?]*)$/);
  for (const [re, text] of shapes) {
    const m = body.match(re);
    if (m) { const out = text.replace(/\$(\d)/g, (_, i) => tr(+i === 1 && m.index === 0 && body.startsWith(m[1]) ? m[1][0].toLowerCase() + m[1].slice(1) : m[i])).replace(/\bthe the\b/g, 'the').replace(/\bThere are 1 (?=[a-z])/, 'There is 1 ').replace(/\b1 are left/, '1 is left').replace(/\b([Aa]) (?=[aeiou])/g, '$1n '); return head + (/^[а-яё]/.test(body) ? out : out[0].toUpperCase() + out.slice(1)) + tail; }
  }
};
const PART = /(?<=[.!?…])\s+/;
const EN = { и: 'and', а: 'and', в: 'in', к: 'to' }, PL = { и: 'i', а: 'a', в: 'w', к: 'do' };
let SMALL = EN;
export const sign = s => typeof s === 'string' ? tr(s) : s;
const ru = /[а-яё]/i, UNIT = { мм: 'mm', см: 'cm', дм: 'dm', м: 'm', мин: 'min', ч: 'h' };
export function tr(value) {
  if (!labels || typeof value !== 'string' || !ru.test(value)) return value;
  const echo = value.match(/^Эхо: «([^»]+)»! Сколько слогов\?$/);
  if (echo) return tr('Эхо') + ' «' + echo[1] + '»! ' + tr('Сколько слогов') + '?';
  if (/^[авекмот]$/i.test(value)) return 'ABEKMOT'['авекмот'.indexOf(value.toLowerCase())]; // буква на чертеже
  value = value.replace(/\u00a0|&nbsp;/g, ' ').replace(/([!?])[.:]/g, '$1');
  const key = value.trim();
  if (labels.has(key)) return value.replace(key, () => labels.get(key));
  // Числа в ключе стоят как #: «Осталось # из #». В переводе #2 = второе число, если порядок другой
  const nums = key.match(/\d+(?:[:.]\d+)*/g);
  if (nums) {
    const text = labels.get(key.replace(/\d+(?:[:.]\d+)*/g, '#'));
    let i = 0;
    if (text) return value.replace(key, () => text.replace(/#(\d?)/g, (_, n) => nums[n ? n - 1 : i++]));
  }
  // Пояснение из нескольких предложений переводим по одному
  const list = value.split(/(?<=[.!?…])(\s+)/);
  if (list.length > 1) return list.map(tr).join('');
  const whole = shaped(value);
  if (whole) return whole;
  value = value.replace(/([\d□]+) руб\.?(?![а-яё])/g, (_, n) => '$' + n).replace(/(\d+) коп\.?(?![а-яё])/g, '$1 cents'); // цена: «33 руб., а торт» → «$33, …»
  // Единицы меры после числа. Отдельными словами их держать нельзя: одиночные буквы есть в уроках чтения
  value = value.replace(/([\d□])( ?)(мм|см|дм|м|мин|ч)(?![а-яё])/g, (_, n, s, u) => n + s + UNIT[u]);
  // У счётчиков, имён и подсказок меняются числа и разделители.
  return value.replace(/[а-яё]+(?:[ -][а-яё]+)*/gi, (part, at) => {
    // «3 гриба»: после числа своя форма, ключ «* гриба»
    const count = value.slice(0, at).match(/(\d+) $/), form = count && +count[1] !== 1 && labels.get('* ' + part.split(' ')[0]);
    if (form) { const rest = part.slice(part.split(' ')[0].length); return form + (rest && ' ' + tr(rest.slice(1))); }
    if (labels.has(part)) return labels.get(part);
    // Подставленный предмет делит подсказку на известные куски: «Он купил» + «барабан» + «за»
    const small = part[0].toLowerCase() + part.slice(1), low = labels.get(small);
    if (low && small !== part) return low[0].toUpperCase() + low.slice(1);
    if (/^[АВЕКМОТ]+$/.test(part)) return [...part].map(c => 'ABEKMOT'['АВЕКМОТ'.indexOf(c)]).join(''); // точки на чертеже: «отрезок АВ»
    const words = part.split(' '), out = [];
    while (words.length) {
      let n = words.length;
      while (n && !labels.has(words.slice(0, n).join(' '))) n--;
      if (!n && SMALL[words[0]]) { out.push(SMALL[words.shift()]); continue; }
      if (!n) return part;
      out.push(labels.get(words.splice(0, n).join(' ')));
    }
    return out.join(' ');
  }).replace(/(\d+) from (\d+)/g, '$1 of $2').replace(/\b(the|a|an) the\b/gi, '$1');
}
function localize(node) {
  if (node.nodeType === 3) {
    if (!ru.test(node.data) || node.parentElement?.closest('[translate=no], [data-ru]')) return;
    let text = tr(node.data);
    // «за 13 руб. Сколько…»: точка сокращения была и концом предложения
    if (/\s(руб|коп)\.$/.test(node.data) && /^\s*[А-ЯЁ]/.test((node.nextSibling ?? node.parentNode?.nextSibling)?.data)) text += '.';
    if (node.data !== text) node.data = text;
  } else if (node.nodeType === 1 && node.localName !== 'svg') {
    for (const attr of ['aria-label', 'placeholder', 'title']) {
      const value = node.getAttribute(attr);
      if (value && ru.test(value)) node.setAttribute(attr, tr(value));
    }
    for (const child of node.childNodes) localize(child);
  }
}
export async function language(lang) {
  const messages = lang === 'ru' ? null : (await import('../data/languages.js')).default;
  observer?.disconnect();
  S.lang = document.documentElement.lang = lang;
  SMALL = lang === 'pl' ? PL : EN;
  shapes = messages ? (await import('../data/phrases.js')).default.map(([a, b]) => [RegExp('^' + a.replace(/[.*+?()|[\]]/g, '\\$&').replace(/[#%@~]/g, c => MARK[c]) + '$'), b]) : [];
  labels = messages && new Map(); translator(messages && tr);
  if (messages) for (const [key, pair] of Object.entries(messages)) {
    const text = pair[lang === 'en' ? 0 : 1];
    if (/^[^а-яё]*[а-яё][^а-яё]*$/i.test(key)) continue; // одиночная буква = ответ в уроке, а не слово
    labels.set(key, text);
    // Каждое предложение отдельно: голос читает правило по частям
    const A = key.split(PART), B = text.split(PART);
    if (A.length > 1 && A.length === B.length) A.forEach((x, i) => { if (/[а-яё]{2}/i.test(x) && !messages[x] && !labels.has(x)) labels.set(x, B[i]); });
    const bare = key.replace(/^[.,:!? ]+|[.,:!? ]+$/g, '');
    if (bare && !labels.has(bare)) labels.set(bare, text.replace(/^[.,:!? ]+|[.,:!? ]+$/g, ''));
  }
  document.title = tr('Школа Совиной Башни');
  document.querySelector('#c').setAttribute('aria-label', tr('Игра'));
  if (!labels) return;
  const boot = document.querySelector('#boot p');
  if (boot) boot.textContent = tr('Башня просыпается…');
  // Меню, подписи карты и всплывающие подсказки обновляются независимо от игровой сцены.
  observer ??= new MutationObserver(changes => {
    for (const m of changes) {
      if (m.type === 'childList') { for (const child of m.addedNodes) localize(child); }
      else localize(m.target);
    }
    observer.takeRecords();
  });
  observer.observe(document.querySelector('#ui'), { subtree: true, childList: true, characterData: true, attributeFilter: ['aria-label', 'placeholder', 'title'] });
}
