// Сохранение на устройстве: общие настройки и отдельный прогресс каждого ребёнка.
const KEY = 'owl-tower-v2', today = () => new Date().toLocaleDateString('ru-RU');
const kid = (hero, grade) => ({ hero, grade, name: '', coins: 0, stars: 0, steps: {}, stats: {}, retry: {}, best: {}, potions: [], owned: ['none', 'robe0'], hat: 'none', robe: 'robe0', wand: 'wand0', spell: 'light', pet: 'pet0', trail: 'trail0', ride: '', word: null, day: '', zoo: {}, rest: {}, met: [], bags: {}, quest: {}, seen: {} });
// Новому игроку язык даёт браузер: русский, польский, остальным английский
const mine = () => { const l = (navigator.language || '').slice(0, 2); return /ru|uk|be|kk/.test(l) ? 'ru' : l === 'pl' ? 'pl' : 'en'; };
const fresh = () => ({ who: -1, lang: mine(), joy: 'left', sound: true, music: true, voice: true, slow: false, full: true, zoom: 1.3, farView: true, softFocus: true, grain: true, warmGlow: true, mist: true, fireflies: true, meteors: true, lightTrail: true, cameraZoom: [100, 100], kids: [kid('lada', 2), kid('tim', 0), kid('olivia', 2), kid('artur', 2)] });
let s = {}; try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* испорченное сохранение: начинаем заново */ }
export const S = { ...fresh(), ...(s.kids && { lang: 'ru' }), ...s, kids: fresh().kids.map((k, i) => ({ ...k, ...s.kids?.[i] })) };
export let P = S.kids[Math.max(0, S.who)];
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* приватный режим */ } };
export function setKid(i) { S.who = i; P = S.kids[i]; if (P.day !== today()) Object.assign(P, { day: today(), quest: {} }); save(); }
export const OWL = [[0, 'Загадочное яйцо'], [3, 'Совёнок Уголёк'], [15, 'Уголёк в шарфе'], [45, 'Мудрый Уголёк']];
export const owlStage = () => OWL.findLastIndex(x => P.stars >= x[0]);
if (S.who >= 0) setKid(S.who);
