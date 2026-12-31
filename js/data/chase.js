// Погоня за золотым летуном. Задание = этапы st: { q: карточка, say, items: кто прилетит, seq: кого ловить по порядку (any: 1 = в любом), why }.
// Чистая погоня: kind = нрав летуна, строка в KINDS. Новое слово = строка в SPELL, трудная буква в {скобках}.
import { int, pick, shuffle } from '../core/engine.js';
import { bag, deal } from '../core/learn.js';
import { parts } from '../core/speech.js';
import { RU, SPELL_EN, SWAP_EN, LETTERS_EN, SHORT_EN } from './english.js';
import { ladder, plus, minus, pairPlus, pairMinus } from './math.js';
const mark = (...a) => `<i data-n="${a.join(' ')}"></i>`, small = t => `<small>${t}</small>`, T = (q, st, o) => ({ q, text: 1, a: '', st, ...o });

// ——— Нрав летуна: кого догоняем, что о нём сказать, цвета, hold = сколько держать в кольце, amp и f = размах и частота рывков, n = сколько их, trick = особый приём
export const KINDS = {
  gold: { who: 'золотого летуна', tip: 'Держи его в кольце! Он щекотки боится!', c: ['#ffb01e', '#fff2a8'], hold: 1.1, amp: .75, f: .8 },
  ruby: { who: 'рубинового летуна', tip: 'Он скачет зигзагом! Как заяц с икотой!', c: ['#e8283a', '#ff9a8a'], hold: 1.1, amp: 1, f: 1.1, trick: 'zig' },
  tiny: { who: 'летуна-крошку', tip: 'Он маленький и очень быстрый! Комар ему дядя!', c: ['#ff8ac8', '#ffe0f0'], hold: .6, amp: 1, f: 1.7, s: .62 },
  ice: { who: 'ледяного летуна', tip: 'Он замирает, а потом срывается с места! Как я от каши!', c: ['#3a9aff', '#d0f4ff'], hold: 1.2, amp: 1, f: .8, trick: 'dash' },
  twins: { who: 'летунов-близнецов', tip: 'Их двое, поймай обоих! Второй прикидывается первым!', c: ['#7a5aff', '#d8c8ff'], hold: .7, amp: .9, f: .9, n: 2 },
  bubble: { who: 'летуна в пузырях', tip: 'Лопни три пузыря! Чпок, чпок, чпок!', c: ['#1ac8b0', '#c8fff0'], hold: .55, amp: .9, f: 1, n: 1, trick: 'bubble' },
  ghost: { who: 'призрачного летуна', tip: 'Он то виден, то нет! А я точно тут?', c: ['#8a9ac8', '#ffffff'], hold: 1, amp: .85, f: .85, trick: 'ghost' },
  sly: { who: 'хитрого летуна', tip: 'Настоящий светится, остальные обманки! Врут и не краснеют!', c: ['#ffb01e', '#fff2a8'], hold: .8, amp: .95, f: .9, trick: 'sly' },
  storm: { who: 'грозового летуна', tip: 'Берегись молний! Причёска встанет!', c: ['#5a6aff', '#fff07a'], hold: 1.1, amp: .95, f: 1, trick: 'storm' },
  king: { who: 'королевского летуна', tip: 'Стреляй по ворчунам, они его стерегут! Корона тяжёлая, помоги!', c: ['#ffd24a', '#ff5a6a'], hold: 1.2, amp: .9, f: .95, s: 1.35, trick: 'guard' },
};
const NAMES = Object.keys(KINDS), chase = s => { const k = NAMES[bag('нрав летуна' + Math.min(10, 2 + s), Math.min(NAMES.length, 2 + s))], K = KINDS[k]; return T(`Догони ${K.who}${small(K.tip)}${mark(s)}`, null, { kind: k, say: [`Догони ${K.who}!`, K.tip + '.'], show: '' }); };

// ——— Цепочка примеров: ответ первого начинает второй
const times = (a, b) => ({ q: `${a} · ${b}`, a: a * b, why: `${a} · ${b} = ${a * b}` }), by = (x, k) => ({ q: `${x} : ${k}`, a: x / k, why: `${x} : ${k} = ${x / k}, потому что ${x / k} · ${k} = ${x}` });
const near = (a, n) => { const s = String(a), W = shuffle([a + 1, a - 1, a + 2, a - 2, a + 10, a - 10, s.length === 2 && s[0] !== s[1] && s[1] !== '0' ? +(s[1] + s[0]) : a + 3]).filter((x, i, L) => x > 0 && x !== a && L.indexOf(x) === i); return shuffle([a, ...W.slice(0, n - 1)]); };
const off = (x, lo, hi) => minus(x, int(lo, Math.min(hi, x - 1))), up = (x, lo, hi) => plus(x, int(lo, hi)), chain = (n, ...F) => { let x; const L = F.map(f => { const t = f(x); x = t.a; return t; }); return T(`${L[0].q}${mark(...L.slice(1).map(t => t.q))}`, L.map(t => ({ q: `${t.q} = ?`, say: parts(t.q), items: near(t.a, n), seq: [t.a], why: t.why })), { say: parts(L[0].q), show: x }); };
const teen = () => { const a = int(4, 9); return plus(a, int(11 - a, 9)); }, tens = () => { const a = int(2, 6); return plus(a * 10, int(1, 9 - a) * 10); }, minTens = x => minus(x, int(1, x / 10 - 1) * 10);
const smooth1 = x => { const d = x % 10; return d < 8 && (d < 3 || Math.random() < .5) ? plus(x, int(1, 9 - d)) : minus(x, int(1, d - 1)); }, rough = x => { const d = x % 10, m = x > 60 || d === 0 && x > 20; return m ? minus(x, int(d + 1, 9)) : plus(x, d ? int(10 - d, 9) : int(3, 9)); };
const far = x => { for (let i = 0; i < 60; i++) { const b = int(12, 48); if (b % 10 === 0) continue; if (x > 55 && x - b > 5) return minus(x, b); if (x <= 55 && x + b < 100) return plus(x, b); } return minus(x, 10); };
const flash = ladder([() => chain(3, teen, x => off(x, 2, 9)), () => chain(3, teen, x => off(x, 4, 9), x => up(x, 2, 9)), () => chain(3, tens, minTens, x => up(x, 3, 9)), () => chain(4, () => plus(int(2, 8) * 10 + int(1, 4), int(2, 5)), smooth1, smooth1), () => chain(4, () => rough(int(2, 7) * 10 + int(4, 8)), rough), () => chain(4, () => times(int(2, 5), int(2, 9)), x => up(x, 3, 9)), () => chain(4, () => plus(...pairPlus(false)), rough, smooth1), () => chain(4, () => plus(...pairPlus(true)), far), () => chain(4, () => times(int(6, 9), int(3, 9)), far), () => pick([() => { const k = int(2, 9), m = int(2, 9); return chain(5, () => times(k, m), x => by(x, k === 2 ? m : 2 + (x % 2 ? (x % 3 ? (x % 5 ? 5 : 3) : 1) : 0)), x => far(x)); }, () => chain(5, () => plus(...pairPlus(true)), far, rough), () => chain(5, () => minus(...pairMinus(true)), rough, far)])()]);

// ——— Две половинки: два числа вместе дают сумму
const halves = (sum, n, pair, rest) => { const [a, b] = pair(), L = [a, b]; for (let i = 0; i < 400 && L.length < n; i++) { const x = rest(); if (x > 0 && x < sum && !L.includes(x) && !L.some(y => x + y === sum) && 2 * x !== sum) L.push(x); } return T(`Поймай два числа: вместе <b>${sum}</b>${mark(a, b)}`, [{ items: shuffle(L), seq: [a, b], any: 1, sum, why: `${a} + ${b} = ${sum}` }], { say: ['Поймай два числа. Вместе должно быть', sum], show: sum }); };
const split = (sum, lo, k = 1) => () => { for (;;) { const a = int(Math.ceil(lo / k), Math.floor((sum - lo) / k)) * k; if (a * 2 !== sum) return [a, sum - a]; } }, among = (lo, hi, k = 1) => () => int(Math.ceil(lo / k), Math.floor(hi / k)) * k, half = (sum, n, lo, k) => halves(sum, n, split(sum, lo, k), among(lo, sum - lo, k));
const factors = () => { const [p, a, b, ...bad] = deal([['12 = 3 · 4', 12, 3, 4, 5, 7, 8], ['18 = 3 · 6', 18, 3, 6, 4, 5, 8], ['24 = 4 · 6', 24, 4, 6, 5, 7, 9], ['24 = 3 · 8', 24, 3, 8, 5, 7, 9], ['28 = 4 · 7', 28, 4, 7, 5, 6, 9], ['32 = 4 · 8', 32, 4, 8, 6, 7, 9], ['35 = 5 · 7', 35, 5, 7, 6, 8, 4], ['42 = 6 · 7', 42, 6, 7, 5, 8, 9], ['45 = 5 · 9', 45, 5, 9, 4, 6, 7], ['54 = 6 · 9', 54, 6, 9, 5, 7, 8], ['56 = 7 · 8', 56, 7, 8, 5, 6, 9], ['63 = 7 · 9', 63, 7, 9, 6, 8, 5], ['72 = 8 · 9', 72, 8, 9, 6, 7, 5]]).slice(1); return T(`Поймай два множителя: ? · ? = <b>${p}</b>${mark(a, b)}`, [{ items: shuffle([a, b, ...bad]), seq: [a, b], any: 1, mul: p, why: `${a} · ${b} = ${p}` }], { say: ['Поймай два числа. Если их умножить, получится', p], show: p }); };
const half0 = ladder([() => half(10, 4, 1), () => half(10, 6, 1), () => half(pick([12, 13, 14, 15]), 5, 3), () => half(20, 5, 3), () => half(100, 5, 10, 10), () => half(50, 6, 5, 5), () => half(pick([30, 40, 60]), 5, 11), () => half(100, 6, 15, 5), () => half(100, 6, 21), () => pick([factors, () => half(100, 7, 21)])()]);

// ——— По порядку: числа, длины, примеры
const order = (L, down, what = 'числа') => { const S = [...L].sort((a, b) => (down ? -1 : 1) * (a[1] - b[1])).map(x => x[0]), [from, to] = what === 'числа' ? (down ? ['большего', 'меньшему'] : ['меньшего', 'большему']) : down ? ['самой большой', 'самой маленькой'] : ['самой маленькой', 'самой большой']; return T(`${what === 'примеры' ? 'Лови примеры: от <b>меньшего</b> ответа к <b>большему</b>' : `Лови ${what === 'числа' ? '' : what + ' '}от <b>${from}</b> к <b>${to}</b>`}${mark(...S)}`, [{ items: shuffle(L.map(x => x[0])), seq: S, why: what === 'примеры' ? S.map((q, i) => `${q} = ${[...L].sort((a, b) => (down ? -1 : 1) * (a[1] - b[1]))[i][1]}`).join(', ') : `По порядку: ${S.join(', ')}` }], { say: [what === 'примеры' ? 'Лови примеры от меньшего ответа к большему.' : `Лови ${what} от ${from} к ${to}.`], show: '' }); };
const nums = (n, make) => { const L = []; while (L.length < n) { const x = make(); if (!L.includes(x)) L.push(x); } return L.map(x => [x, x]); }, mirror = () => { const a = int(1, 9), b = int(1, 9); return a === b ? mirror() : shuffle([a * 10 + b, b * 10 + a, a * 11, b * 11]).map(x => [x, x]); };
const LEN = [['5 мм', 5], ['1 см', 10], ['3 см', 30], ['8 см', 80], ['1 дм', 100], ['12 см', 120], ['15 см', 150], ['2 дм', 200], ['25 см', 250], ['5 дм', 500], ['60 см', 600], ['1 м', 1000], ['11 дм', 1100], ['120 см', 1200], ['2 м', 2000]], lens = (n, m, d) => order(shuffle(LEN.slice(0, m)).slice(0, n), d, 'длины');
const three = () => { const [a, b, c] = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3); return [a * 100 + b * 10 + c, a * 100 + c * 10 + b, b * 100 + a * 10 + c, c * 100 + b * 10 + a].map(x => [x, x]); }, sums = (n, f) => { const L = []; for (let i = 0; i < 200 && L.length < n; i++) { const t = f(); if (!L.some(x => Math.abs(x[1] - t.a) < 2)) L.push([t.q, t.a]); } return L; };
const line = ladder([() => order(nums(3, () => int(2, 20))), () => order(nums(4, () => int(3, 30))), () => order(nums(4, () => int(5, 60)), 1), () => order(mirror()), () => order(mirror(), 1), () => lens(3, 9), () => order(nums(5, () => int(11, 99)), int(0, 1)), () => order(three(), int(0, 1)), () => lens(4, 15, int(0, 1)), () => order(sums(3, () => pick([() => times(int(2, 9), int(2, 6)), () => plus(int(11, 39), int(5, 20))])()), 0, 'примеры')]);

// ——— Лови все: чётные, из таблицы, с десятками
const all = (id, text, say, f, lo, hi, n, k, why) => { const G = [], B = []; for (let i = 0; i < 600 && (G.length < k || B.length < n - k); i++) { const x = int(lo, hi), L = f(x) ? G : B; if (!G.includes(x) && !B.includes(x) && L.length < (L === G ? k : n - k)) L.push(x); } return T(`Лови все ${text}${mark(id, ...G)}`, [{ items: shuffle([...G, ...B]), seq: G, any: 1, all: 1, why }], { say: [`Лови все ${say}.`], show: '' }); };
const E1 = 'Чётные числа кончаются на 0, 2, 4, 6, 8', O1 = 'Нечётные числа кончаются на 1, 3, 5, 7, 9', ev = (hi, n, k, o) => all(o ? 'нечёт' : 'чёт', `<b>${o ? 'нечётные' : 'чётные'}</b> числа`, `${o ? 'нечётные' : 'чётные'} числа`, x => x % 2 === (o ? 1 : 0), 1, hi, n, k, o ? O1 : E1), OF = { 2: 'два', 3: 'три', 4: 'четыре', 5: 'пять', 6: 'шесть' }, tab = (m, n, k) => all('т' + m, `числа из таблицы на <b>${m}</b>`, `числа из таблицы умножения на ${OF[m]}`, x => x % m === 0, m, m * 10, n, k, `Таблица на ${m}: ${Array.from({ length: 10 }, (_, i) => m * (i + 1)).join(', ')}`);
const TENW = { 2: 'два десятка', 3: 'три десятка', 4: 'четыре десятка', 5: 'пять десятков', 6: 'шесть десятков', 7: 'семь десятков' }, UNW = { 2: 'две единицы', 3: 'три единицы', 4: 'четыре единицы', 5: 'пять единиц', 6: 'шесть единиц', 7: 'семь единиц' }, place = d => { const u = Math.random() < .5, G = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => x !== d)).slice(0, 3).map(x => u ? x * 10 + d : d * 10 + x), W = [d * 10 + int(1, 9), int(1, 9) * 10 + d, d * 11 + 1, d * 11 + 10, int(11, 99), int(11, 99), int(11, 99)].filter(x => x < 100 && (u ? x % 10 !== d : Math.floor(x / 10) !== d)).filter((x, i, L) => L.indexOf(x) === i).slice(0, 3); return T(`Лови все числа, где <b>${d} ${(u ? UNW : TENW)[d].split(' ')[1]}</b>${mark(...G)}`, [{ items: shuffle([...G, ...W]), seq: G, any: 1, all: 1, why: u ? `Единицы стоят справа: ${G[0]}` : `Десятки стоят слева: ${G[0]}` }], { say: [`Лови все числа, где ${(u ? UNW : TENW)[d]}.`], show: '' }); };
const even = ladder([() => ev(10, 5, 2), () => ev(10, 5, 2, 1), () => ev(20, 6, 3), () => ev(20, 6, 3, 1), () => ev(99, 6, 3, int(0, 1)), () => tab(pick([2, 5]), 6, 3), () => place(int(2, 7)), () => tab(3, 6, 3), () => tab(4, 7, 3), () => pick([() => tab(6, 7, 3), () => ev(99, 7, 4, int(0, 1)), () => place(int(2, 7))])()]);

// ——— Слово на лету: словарные слова, буквы ловим по порядку
const SPELL = `в{о}рона|Чёрная, каркает и ворует блестяшки
м{о}роз|Щиплет нос и не извиняется
гор{о}д|Много домов, улиц и пробок
з{а}вод|Там рождаются машины
{о}бед|Его съедают днём, а потом хочется спать
{о}тец|То же, что папа, только серьёзнее
{я}зык|Им пробуют мороженое и дразнятся
п{е}тух|Будильник с гребешком
к{и}но|Его смотрят в темноте и хрустят
п{и}рог|Из печи, с яблоками, сразу исчезает
т{о}пор|Из него в сказке варили кашу
м{е}тро|Поезда, которые боятся солнца
вет{е}р|Он крадёт шляпы и качает деревья
за{я}ц|Длинные уши, короткий хвост, быстрые пятки
ин{е}й|Белые кудри на ветках
п{е}нал|Домик, где спят ручки
сах{а}р|Белый, сладкий, тает в чае
г{о}рох|Круглый, живёт в стручке с братьями
к{о}стёр|Трещит в лесу и печёт картошку
б{е}рёза|Дерево в белом платье с пятнышками
к{о}рова|Мычит и угощает молоком
с{о}бака|Лает, лижется и сторожит тапки
с{о}рока|Белобокая сплетница, стрекочет
д{о}рога|Лежит, а всех уводит вдаль
л{и}сица|Рыжая плутовка, знает всех кур
л{о}пата|Она копает, а ты пыхтишь
м{а}шина|Рычит, фырчит и пьёт бензин
м{о}л{о}ко|Белое, от него усы у котёнка
к{о}ньки|На них катаются по льду и падают
п{а}льто|Тёплое, на пуговицах, для осени
п{о}суда|Тарелки, чашки и вечная мойка
пл{а}ток|Бабушка носит его на голове
ст{а}кан|Из него пьют сок и булькают
с{а}поги|Без них лужа забирается в носки
ул{и}ца|Дома стоят вдоль неё и смотрят
яг{о}да|Малина, клубника и синий язык
ябл{о}ко|Круглое, хрустит, иногда с червячком
п{о}года|То солнце, то дождик, не угадаешь
б{о}лото|Лягушкам там курорт
р{е}бята|Мальчики и девочки, шумят вместе
ф{о}нарь|Ночью светит, днём спит
н{о}ябрь|Последний месяц осени, хмурый
уч{е}ник|Ходит в школу и ждёт звонка
х{о}р{о}шо|Не плохо, а как?
в{о}кзал|Там живут чемоданы и гудки
{о}гурец|Зелёный, в пупырышках, хрустит
п{о}мидор|Красный и пузатый овощ с грядки
в{о}р{о}бей|Маленький, чирикает и дерётся за крошки
д{е}ревня|Там петух, печка и бабушка
к{а}пуста|Сто одёжек, и все без застёжек
к{а}ртина|Висит на стене и ничего не делает
кр{о}вать|Утром она никого не отпускает
м{е}дведь|Зимой спит в берлоге и сосёт лапу
м{о}рковь|Оранжевая, нос для снеговика
{о}дежда|Штаны, шапка и носок без пары
р{и}сунок|Дом, солнце и кот карандашом
т{а}релка|В неё наливают суп
т{е}традь|Она помнит все твои ошибки
ур{о}жай|Осенью его несут, тащат и катят
учит{е}ль|Учит детей и видит даже спиной
сн{е}гирь|Зимняя птица с красной грудкой
с{о}ловей|Лучше всех поёт весной
р{о}машка|Белые ресницы, жёлтый глаз
л{я}гушка|Зелёная, квакает и ловит мух
т{о}варищ|То же, что друг
{а}втобус|Возит всех сразу, и ноги тоже
к{а}р{а}ндаш|Рисует, пишет и боится точилки
{о}ктябрь|Второй месяц осени
с{е}нтябрь|Первый месяц осени, с букетом
к{а}никулы|Школа есть, а в неё не надо`.split('\n').map(r => r.split('|')), SWAP_RU = { о: 'а', а: 'о', е: 'и', и: 'е', я: 'е', ё: 'о' };
// n = сколько слов открыто, miss = сколько букв ловить, extra = сколько лишних
const spell = (from, to, miss, extra) => { const SWAP = RU() ? SWAP_RU : SWAP_EN, L = (RU() ? SPELL : SPELL_EN).slice(from, to), [w, clue] = deal(L.map(r => [r[0], r]))[1], hard = [], word = []; let on = 0; for (const c of w) { if (c === '{') on = 1; else if (c === '}') on = 0; else { if (on) hard.push(word.length); word.push(c); } } const need = new Set(hard); for (const i of shuffle(word.map((_, i) => i))) if (need.size < Math.min(miss, word.length)) need.add(i); const U = c => c.toUpperCase(), seq = [...need].sort((a, b) => a - b).map(i => U(word[i])), wrong = [...new Set([...hard.map(i => SWAP[word[i]]), ...shuffle([...RU() ? 'мснрлткпдбг' : 'mnrltkpdbg'])])].map(U).filter(c => !seq.includes(c)).slice(0, extra);
  return T(`${clue}${mark(w)}`, [{ word: word.map((c, i) => need.has(i) ? 0 : U(c)), items: shuffle([...seq, ...wrong]), seq, why: `Запомни: <b>${word.map((c, i) => hard.includes(i) ? U(c) : c).join('')}</b>`, whySay: ['Запомни, как пишется слово', word.join('') + '.'] }], { say: ['Собери слово:', word.join('') + '.'], tell: [word.join('') + '!'], show: '' }); };
const words = ladder([() => spell(0, 19, 2, 1), () => spell(0, 19, 3, 1), () => spell(0, 19, 4, 2), () => spell(19, 44, 3, 1), () => spell(19, 44, 4, 2), () => spell(19, 44, 6, 1), () => spell(44, 66, 4, 2), () => spell(44, 66, 5, 2), () => spell(44, 70, 6, 2), () => spell(0, 70, 7, 2)]);

// ——— Для младших: цвета, цифры, буквы
export const COLORS = { красного: ['#d8202a', '#ff8a7a'], синего: ['#1a4ae0', '#7ab4ff'], жёлтого: ['#f0a800', '#fff07a'], зелёного: ['#128a3a', '#8af07a'], розового: ['#f05aa8', '#ffc8e4'], белого: ['#c8d0e0', '#ffffff'], оранжевого: ['#f06a10', '#ffb86a'], фиолетового: ['#6a2ac8', '#c89aff'] }, HUES = Object.keys(COLORS);
const color = (n, m) => { const w = deal(HUES, m), L = shuffle([w, ...shuffle(HUES.slice(0, m).filter(c => c !== w)).slice(0, n - 1)]); return T(`Поймай <b>${w}</b> летуна`, [{ items: L, seq: [w], hue: 1, why: `Вот он, ${w.replace(/ого$/, 'ый').replace('синего', 'синий')}!` }], { say: [`Поймай ${w} летуна!`], show: '' }); };
const colors = (n, m, k) => { const L = shuffle(HUES.slice(0, m)).slice(0, n), S = L.slice(0, k); return T(`Поймай ${S.map(c => `<b>${c}</b>`).join(', потом ')}`, [{ items: shuffle(L), seq: S, hue: 1, why: `Сначала поймай ${S[0]}, потом ${S[1]}`, whySay: [`Сначала ${S[0]},`, `потом ${S[1]}!`] }], { say: [`Поймай ${S[0]},`, `потом ${S[1]}!`], show: '' }); };
const count = (a, n, down, extra = 0) => { const S = Array.from({ length: n }, (_, i) => a + i); if (down) S.reverse(); const X = shuffle(Array.from({ length: 10 }, (_, i) => i).filter(x => !S.includes(x) && x > 0)).slice(0, extra); return T(`Лови цифры: ${S.length > 4 ? `${S[0]}, ${S[1]} … ${S.at(-1)}` : S.join(', ')}${mark(X)}`, [{ items: shuffle([...S, ...X]), seq: S, aloud: 1, why: `По порядку: ${S.join(', ')}` }], { say: ['Лови цифры по порядку:', ...S.slice(0, 5)], show: '' }); };
const LETTERS = [...'АОМСУПКНТЛИВРДБЕЗ'], letter = (n, k, m) => { const ABC = RU() ? LETTERS : LETTERS_EN, c = deal(ABC, m), W = shuffle(ABC.filter(x => x !== c)).slice(0, n - k); return T(`Лови букву <b>${c}</b>${mark(k, ...W)}`, [{ items: shuffle([...Array(k).fill(c), ...W]), seq: Array(k).fill(c), any: 1, all: 1, why: `Вот буква <b>${c}</b>` }], { say: ['Лови букву', c + '!'], show: c }); };
const SHORT = 'мак кот дом сон лес нос сом рот кит суп лук мир сад зуб лиса сова рука рыба луна мама'.split(' '), copy = (from, to, x) => { const ABC = RU() ? LETTERS : LETTERS_EN, w = deal((RU() ? SHORT : SHORT_EN).slice(from, to)).toUpperCase(), L = [...w], X = shuffle(ABC.filter(c => !L.includes(c))).slice(0, x); return T(`Собери слово <b>${w}</b>`, [{ word: L.map(() => 0), items: shuffle([...L, ...X]), seq: L, why: `Лови по порядку: <b>${L.join(' ')}</b>`, whySay: ['Лови по порядку:', ...L] }], { say: ['Собери слово', w.toLowerCase() + '.'], tell: [w.toLowerCase() + '!'], show: w }); };

export const CHASE = [
  { id: 'chase', name: 'Чистая погоня', sub: 'десять разных летунов', len: 5, gen: chase }, { id: 'flash', name: 'Цепочка примеров', sub: 'ответ начинает новый пример', gen: flash }, { id: 'half', name: 'Две половинки', sub: 'вместе 10, 20, 100', gen: half0 }, { id: 'line', name: 'Лови по порядку', sub: 'числа, длины, примеры', gen: line }, { id: 'even', name: 'Лови все', sub: 'чётные, из таблицы, десятки', gen: even }, { id: 'spell', name: 'Слово на лету', sub: 'словарные слова по буквам', len: 5, gen: words },
  { id: 'hues', kid: 1, name: 'Разноцветные летуны', sub: 'поймай нужный цвет', gen: ladder([() => color(2, 4), () => color(3, 4), () => color(3, 6), () => color(4, 6), () => color(4, 8), () => colors(4, 6, 2), () => color(5, 8), () => colors(5, 8, 2), () => color(6, 8), () => colors(6, 8, 2)]) },
  { id: 'digits', kid: 1, name: 'Цифры по порядку', sub: 'считаем вслух', gen: ladder([() => count(1, 2), () => count(1, 3), () => count(int(1, 3), 3), () => count(1, 4), () => count(1, 5), () => count(int(2, 5), 4), () => count(1, 3, 1), () => count(int(1, 4), 4, 1), () => count(int(1, 5), 4, 0, 1), () => count(int(1, 3), 6)]) },
  { id: 'abc', kid: 1, name: 'Лови буквы', sub: 'одна буква, короткое слово', gen: ladder([() => letter(3, 1, 6), () => letter(4, 2, 9), () => letter(5, 2, 13), () => letter(5, 2, 17), () => copy(0, 8, 0), () => copy(0, 14, 0), () => letter(6, 3, 17), () => copy(0, 14, 1), () => copy(8, 20, 1), () => copy(8, 20, 2)]) },
];
