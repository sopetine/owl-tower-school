// Переводим только то, что видит игрок. Задания, ключи ответов и сохранения остаются исходными.
import { S } from './save.js';

let labels, observer;
const ru = /[а-яё]/i, UNIT = { мм: 'mm', см: 'cm', дм: 'dm', м: 'm', мин: 'min', ч: 'h' };
export function tr(value) {
  if (!labels || typeof value !== 'string' || !ru.test(value)) return value;
  const echo = value.match(/^Эхо: «([^»]+)»! Сколько слогов\?$/);
  if (echo) return tr('Эхо') + ' «' + echo[1] + '»! ' + tr('Сколько слогов') + '?';
  const key = value.trim();
  if (labels.has(key)) return value.replace(key, () => labels.get(key));
  // Единицы меры после числа. Отдельными словами их держать нельзя: одиночные буквы есть в уроках чтения
  value = value.replace(/([\d□])( ?)(мм|см|дм|м|мин|ч)(?![а-яё])/g, (_, n, s, u) => n + s + UNIT[u]);
  // У счётчиков, имён и подсказок меняются числа и разделители.
  return value.replace(/[а-яё]+(?:[ -][а-яё]+)*/gi, part => {
    if (labels.has(part)) return labels.get(part);
    // Подставленное в подсказку название предмета может стоять в начале или конце.
    for (let i = part.indexOf(' '); i > 0; i = part.indexOf(' ', i + 1)) {
      const left = labels.get(part.slice(0, i)), right = labels.get(part.slice(i + 1));
      if (left && right) return left + ' ' + right;
    }
    return part;
  });
}
function localize(node) {
  if (node.nodeType === 3) {
    if (!ru.test(node.data) || node.parentElement?.closest('[translate=no], .mz .q, .q b, .why .t b, #word, [data-ru]')) return;
    const text = tr(node.data);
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
  labels = messages && new Map();
  if (messages) for (const [key, pair] of Object.entries(messages)) {
    const text = pair[lang === 'en' ? 0 : 1];
    labels.set(key, text);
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
