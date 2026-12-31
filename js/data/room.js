// Комната-загадка: английский язык. Новое слово = строка в WORD (фигурка с тем же именем лежит в figs.js),
// новое место = строка в PLACE (точка в доме задана в play/room.js), новое занятие = строка в ACT.
import { native } from './english.js';
import { int, pick, shuffle } from '../core/engine.js';
import { deal } from '../core/learn.js';
import { plural } from '../core/speech.js';
import { ladder } from './math.js';
const rows = s => Object.fromEntries(s.trim().split('\n').map(l => { const [id, ...r] = l.split('|'); return [id, r]; }));
// фигурка | по-английски | по-русски | кого, что | род (мо = живой) | группа | цвета
export const WORD = rows(`cat|cat|кот|кота|мо|pet|orange black white
dog|dog|собака|собаку|ж|pet
duck|duck|утка|утку|ж|pet|yellow white blue
frog|frog|лягушка|лягушку|ж|pet
mouse|mouse|мышка|мышку|ж|pet
fish|fish|рыбка|рыбку|ж|pet|orange blue red
monkey|monkey|обезьянка|обезьянку|ж|pet
hen|chicken|курица|курицу|ж|pet
cow|cow|корова|корову|ж|pet
lion|lion|лев|льва|мо|zoo
tiger|tiger|тигр|тигра|мо|zoo
bear|bear|медведь|медведя|мо|zoo
zebra|zebra|зебра|зебру|ж|zoo
giraf|giraffe|жираф|жирафа|мо|zoo
eleph|elephant|слон|слона|мо|zoo
penguin|penguin|пингвин|пингвина|мо|zoo
panda|panda|панда|панду|ж|zoo
parrot|parrot|попугай|попугая|мо|zoo
globus|ball|мяч|мяч|м|toy|red blue green yellow
auto|car|машина|машину|ж|toy|red blue green yellow
robot|robot|робот|робота|мо|toy|blue red green
dolly|doll|кукла|куклу|ж|toy
kite|kite|воздушный змей|воздушного змея|мо|toy|red blue yellow
loco|train|поезд|поезд|м|toy|green red blue
plane|plane|самолёт|самолёт|м|toy
ship|boat|кораблик|кораблик|м|toy
star|star|звезда|звезду|ж|toy
tome2|book|книга|книгу|ж|toy|green red blue
topper|hat|шляпа|шляпу|ж|wear|purple red black green
sock|sock|носок|носок|м|wear|red blue green yellow
boot|boot|ботинок|ботинок|м|wear|brown black red
apple|apple|яблоко|яблоко|с|food|red green yellow
banana|banana|банан|банан|м|food
orange|orange|апельсин|апельсин|м|food
pear|pear|груша|грушу|ж|food
lemon|lemon|лимон|лимон|м|food
tomato|tomato|помидор|помидор|м|food
carrot|carrot|морковь|морковь|ж|food
egg|egg|яйцо|яйцо|с|food
milk|milk|молоко|молоко|с|food
cheese|cheese|сыр|сыр|м|food
bread|bread|хлеб|хлеб|м|food
burger|burger|бургер|бургер|м|food
gelato|ice cream|мороженое|мороженое|с|food
cakelet|cake|торт|торт|м|food`);
const STEM = { red: 'красн', blue: 'син', green: 'зелён', yellow: 'жёлт', orange: 'оранжев', purple: 'фиолетов', black: 'чёрн', white: 'бел', brown: 'коричнев' }, END = { м: ['ый', 'ый'], мо: ['ый', 'ого'], ж: ['ая', 'ую'], с: ['ое', 'ое'] }, SOFT = { м: ['ий', 'ий'], мо: ['ий', 'его'], ж: ['яя', 'юю'], с: ['ее', 'ее'] };
const adj = (c, g, acc = 0) => STEM[c] + (c === 'blue' ? SOFT : END)[g][acc], cap = s => s[0].toUpperCase() + s.slice(1), hint = (en, ru) => `<b data-ru="${ru}">${en}</b>`;
// Предмет задания { id, c: цвет, k: размер, n: пара }: по-английски, с подсказками, по-русски
export const en = x => (x.c ? x.c + ' ' : '') + WORD[x.id][0];
const col = x => (WORD[x.id][5] ?? '').split(' ').filter(Boolean), nm = x => (x.c ? hint(x.c, adj(x.c, WORD[x.id][3])) + ' ' : '') + hint(WORD[x.id][0], WORD[x.id][1]), ru = x => (x.c ? adj(x.c, WORD[x.id][3]) + ' ' : '') + WORD[x.id][1], whom = x => (x.c ? adj(x.c, WORD[x.id][3], 1) + ' ' : '') + WORD[x.id][2];
// место | по-английски | куда | где | настоящая точка, если у неё есть и другое имя
export const PLACE = rows(`tabOn|on the table|на стол|на столе
tabUn|under the table|под стол|под столом
chair|on the chair|на стул|на стуле
sofaOn|on the sofa|на диван|на диване
sofaBe|behind the sofa|за диван|за диваном
mid|between the sofa and the table|между диваном и столом|между диваном и столом
bedOn|on the bed|на кровать|на кровати
bedUn|under the bed|под кровать|под кроватью
boxIn|in the box|в коробку|в коробке
boxNe|next to the box|рядом с коробкой|рядом с коробкой
boxBe|behind the box|за коробку|за коробкой
boxFr|in front of the box|перед коробкой|перед коробкой
shelf|on the shelf|на полку|на полке
sofaNe|next to the sofa|рядом с диваном|рядом с диваном|mid
tabNe|next to the table|рядом со столом|рядом со столом|mid
bedMid|between the bed and the box|между кроватью и коробкой|между кроватью и коробкой|boxNe`);
export const spot = p => PLACE[p]?.[3] ?? p;
const REL = { on: 'на', in: 'в', under: 'под', behind: 'за', 'next to': 'рядом с', 'in front of': 'перед', between: 'между' }, HOME = { table: 'стол', chair: 'стул', sofa: 'диван', bed: 'кровать', box: 'коробка', shelf: 'полка' };
export const rel = p => PLACE[p][0].match(/^(in front of|next to|between|behind|under|on|in) /)[1];
const where = p => { const r = rel(p); return hint(r, REL[r]) + PLACE[p][0].slice(r.length).replace(/\b(table|chair|sofa|bed|box|shelf)\b/g, w => hint(w, HOME[w])); };
const T = (mode, q, o) => ({ q, text: 1, a: '', mode, ...o }), small = s => `<small>${s}</small>`, IDS = Object.keys(WORD), of = (...g) => IDS.filter(k => g.includes(WORD[k][4])), one = (L, key) => deal(L.map(k => [`${key} ${k}`, k]))[1];
// Кого нельзя ставить рядом: загадка подошла бы обоим
const CLASH = { cat: ['dog', 'lion', 'tiger'], dog: ['cat'], kite: ['plane', 'parrot'], plane: ['kite'], sock: ['boot'], boot: ['sock'], ship: ['duck', 'fish'], duck: ['hen', 'penguin', 'parrot', 'fish', 'frog'], hen: ['duck', 'parrot', 'penguin'], frog: ['duck', 'fish'], fish: ['duck', 'frog', 'ship'], apple: ['tomato', 'pear'], tomato: ['apple'], lemon: ['orange'], orange: ['lemon', 'carrot'], egg: ['milk'], milk: ['egg'], cheese: ['lemon'], cakelet: ['gelato'], gelato: ['cakelet'], robot: ['dolly'], dolly: ['robot'], loco: ['auto'], auto: ['loco'], zebra: ['panda'], mouse: [], monkey: [] };
const others = (x, L, n) => shuffle(L.filter(k => k !== x.id && !CLASH[x.id]?.includes(k))).slice(0, n).map(id => ({ id }));

// ——— Найди: слова, цвета, размер, загадки
const NAMES = [...of('pet'), ...of('toy'), ...of('wear'), ...of('food')], found = (x, items, q, o) => T('find', q, { items: shuffle([{ ...x, ok: 1 }, ...items]), show: WORD[x.id][0], tell: [cap(en(x)) + '!'], why: `<b>${en(x)}</b>: ${ru(x)}`, whySay: [en(x) + '.', ru(x) + '.'], ...o });
const find = (n, m, o = {}) => { const L = NAMES.slice(0, m), x = { id: one(L, `найди ${m}`) }; return found(x, others(x, L, n - 1), `Find the ${nm(x)}${o.ru ? small(`Найди ${whom(x)}`) : ''}`, { say: [`Find the ${en(x)}.`] }); };
const hue = (n, m) => { const L = NAMES.filter(k => col({ id: k }).length > 2), id = one(L, `цвет ${n}`), C = shuffle(col({ id })), x = { id, c: C[0] }, two = m && pick(L.filter(k => k !== id && col({ id: k }).includes(C[0]))), D = two ? shuffle([C[0], ...col({ id: two }).filter(c => c !== C[0])].slice(0, m)).map(c => ({ id: two, c })) : []; return found(x, [...C.slice(1, n).map(c => ({ id, c })), ...D], `Find the ${nm(x)}`, { say: [`Find the ${en(x)}.`], why: `<b>${en(x)}</b>: ${ru(x)}` }); };
const size = () => { const id = one(['globus', 'auto', 'robot', 'tome2', 'topper', 'apple', 'fish', 'duck'], 'размер'), [c, d] = shuffle(col({ id })), big = Math.random() < .5, x = { id, c, k: big ? 1.3 : .66 }, w = big ? 'big' : 'small', g = WORD[id][3]; return found(x, [{ id, c, k: big ? .66 : 1.3 }, { id, c: d, k: 1.3 }, { id, c: d, k: .66 }], `Find the ${hint(w, big ? 'большой' : 'маленький')} ${nm(x)}`, { say: ['Find the', `${w} ${en(x)}.`], tell: [`${cap(w)} ${en(x)}!`], why: `<b>${w}</b>: ${big ? 'большой' : 'маленький'}. <b>${c}</b>: ${adj(c, 'м')}`, whySay: [w + '.', (big ? 'большой' : 'маленький') + '.', c + '.', adj(c, 'м') + '.'] }); };
const RIDDLE = rows(`cat|It is a pet. It likes milk and fish.|Это питомец. Он любит молоко и рыбу
dog|It is a pet. It can run and play with a ball.|Это питомец. Он умеет бегать и играть с мячом
duck|It is a bird. It can swim.|Это птица. Она умеет плавать
frog|It is green. It can jump.|Она зелёная. Она умеет прыгать
mouse|It is very small. It likes cheese.|Она очень маленькая. Она любит сыр
fish|It can swim. It can't walk.|Она умеет плавать. Она не умеет ходить
monkey|It can climb trees. It likes bananas.|Она лазает по деревьям. Она любит бананы
hen|It is a bird. It gives us eggs.|Это птица. Она даёт нам яйца
cow|It is big. It gives us milk.|Она большая. Она даёт нам молоко
globus|It is a toy. You can kick it.|Это игрушка. Её можно пинать
auto|It has got four wheels.|У неё четыре колеса
robot|It is a toy. It can walk and talk.|Это игрушка. Она умеет ходить и говорить
dolly|It is a toy. It has got a pink dress.|Это игрушка. У неё розовое платье
kite|It is a toy. It can fly.|Это игрушка. Она умеет летать
loco|It is very long. People travel in it.|Он очень длинный. В нём путешествуют люди
ship|It goes on water.|Он плывёт по воде
star|You can see it in the sky at night.|Её видно ночью в небе
tome2|You can read it.|Её можно читать
topper|You wear it on your head.|Её носят на голове
sock|You wear it on your foot.|Его надевают на ногу
boot|You wear it on your foot in the snow.|Его надевают на ногу, когда лежит снег
apple|It is a fruit. It is red.|Это фрукт. Он красный
banana|It is a fruit. It is long and yellow.|Это фрукт. Он длинный и жёлтый
orange|It is a fruit. Its name is a colour.|Это фрукт. Его имя и цвет звучат одинаково
carrot|It is orange. Rabbits like it.|Она оранжевая. Её любят кролики
egg|It is white. It comes from a chicken.|Оно белое. Его несёт курица
milk|It is white. You can drink it.|Оно белое. Его можно пить
gelato|It is sweet and very cold.|Оно сладкое и очень холодное
cakelet|You eat it on your birthday.|Его едят в день рождения`), RID = Object.keys(RIDDLE);
const riddle = (n, m) => { const id = one(RID.slice(0, m), `загадка ${m}`), x = { id }, [q, r] = RIDDLE[id]; return found(x, others(x, RID, n - 1), `<span data-ru="${r}">${q}</span>`, { say: [q], why: `${q} ${r}. Это <b>${WORD[id][0]}</b>`, whySay: [...r.split('. ').map(s => s + '.'), 'это', WORD[id][0] + '.'] }); };
const GROUP = { pet: ['animals', 'животных', 'животные'], food: ['food', 'еду', 'еда'], toy: ['toys', 'игрушки', 'игрушки'], wear: ['clothes', 'одежду', 'одежда'] };
const group = (k, n) => { const g = one(Object.keys(GROUP), `группа ${k}`), A = shuffle(of(g)).slice(0, k), [w, r, ru] = GROUP[g], B = shuffle(NAMES.filter(q => WORD[q][4] !== g)).slice(0, n); return T('find', `Find ${hint('all', { pet: 'всех', toy: 'все' }[g] ?? 'всю')} the ${hint(w, r)}`, { items: shuffle([...A.map(id => ({ id, ok: 1 })), ...B.map(id => ({ id }))]), show: w, say: [`Find all the ${w}.`], why: `<b>${w}</b>: ${ru}. Здесь это ${A.map(id => WORD[id][0]).join(', ')}`, whySay: [w + '.', ru + '.', ...A.map(id => WORD[id][0] + (id === A.at(-1) ? '.' : ','))] }); };
const findL = ladder([() => find(3, 9, { ru: 1 }), () => find(4, 19), () => hue(3), () => find(5, 35), () => hue(2, 3), () => riddle(4, 14), () => size(), () => group(2, 3), () => riddle(6, 29), () => pick([() => hue(3, 3), () => riddle(8, 29), () => group(3, 4)])()]);

// ——— Где что лежит: перетащи на место или найди по месту
const TOYS = [...of('pet'), ...of('toy'), 'topper', 'sock', 'apple', 'banana', 'cakelet', 'egg'], EASY = ['tabOn', 'boxIn', 'tabUn', 'chair', 'bedOn', 'sofaOn', 'bedUn'], HARD = ['boxBe', 'boxFr', 'boxNe', 'sofaBe', 'tabNe', 'sofaNe'], ALL = [...EASY, ...HARD, 'shelf', 'mid', 'bedMid'];
const about = p => { const r = rel(p), t = REL[r]; return { why: `<b>${r}</b> значит <b>${t}</b>. ${cap(PLACE[p][0])}: ${PLACE[p][2]}`, whySay: [r, `значит ${t}.`, cap(PLACE[p][0]) + ',', PLACE[p][2] + '.'] }; }, sit = x => ['pet', 'zoo'].includes(WORD[x.id][4]) || ['robot', 'dolly'].includes(x.id) ? 'Посади' : 'Положи';
const put = (n, P, o = {}) => { const p = one(P, `место ${P.length}${P[0]}`), two = o.two ? pick(P.filter(q => spot(q) !== spot(p))) : null, L = shuffle(TOYS.filter(k => !o.c || col({ id: k }).length > 2)), make = id => o.c ? { id, c: pick(col({ id })) } : { id }, A = make(L[0]), B = two && make(L[1]), more = o.c ? shuffle(col(A).filter(c => c !== A.c)).slice(0, n - 1).map(c => ({ id: A.id, c })) : L.slice(2, 2 + n - (two ? 2 : 1)).map(make), items = shuffle([A, ...(B ? [B] : []), ...more]);
  return T('put', `Put the ${nm(A)} ${where(p)}${B ? ` and the ${nm(B)} ${where(two)}` : ''}${o.ru ? small(`${sit(A)} ${whom(A)} ${PLACE[p][1]}`) : ''}`, { items, to: [[items.indexOf(A), p], ...(B ? [[items.indexOf(B), two]] : [])], open: o.open, names: o.names, show: rel(p), say: [`Put the ${en(A)}`, PLACE[p][0] + (B ? ',' : '.'), ...(B ? [`and the ${en(B)}`, PLACE[two][0] + '.'] : [])], tell: [`The ${WORD[A.id][0]} is`, PLACE[p][0] + '.'], ...about(p) }); };
const look = (n, P, o = {}) => { const p = one(P, `где ${P.length}${P[0]}`), id = one(TOYS.slice(0, 18), 'кто где'), S = shuffle(ALL.filter(q => q === spot(q) && q !== spot(p))).slice(0, n - 1), x = { id, at: spot(p), ok: 1 }; return T('find', o.what ? `What is ${where(p)}?` : `Find the ${nm(x)} ${where(p)}`, { items: shuffle([x, ...S.map((at, i) => ({ id: o.what ? pick(TOYS.filter(k => k !== id)) : id, at }))]), names: o.names, show: rel(p), say: o.what ? ['What is', PLACE[p][0] + '?'] : [`Find the ${en(x)}`, PLACE[p][0] + '.'], tell: [`The ${en(x)} is`, PLACE[p][0] + '.'], ...about(p) }); };
const putL = ladder([() => put(1, EASY.slice(0, 3), { open: EASY.slice(0, 3), names: 1, ru: 1 }), () => put(2, EASY, { names: 1 }), () => put(3, EASY), () => look(3, EASY), () => put(2, HARD, { names: 1 }), () => put(3, [...HARD, 'boxIn', 'tabUn']), () => look(4, ALL), () => put(3, EASY, { c: 1 }), () => look(6, ALL, { what: 1 }), () => put(4, ALL.slice(0, 13), { two: 1 })]);

// ——— Сколько: положи в коробку столько, сколько сказано
export const NUM = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
const MANY = rows(`apple|apples|яблоко|яблока|яблок
duck|ducks|утка|утки|уток
star|stars|звезда|звезды|звёзд
cakelet|cakes|торт|торта|тортов
globus|balls|мяч|мяча|мячей
carrot|carrots|морковка|морковки|морковок
frog|frogs|лягушка|лягушки|лягушек
egg|eggs|яйцо|яйца|яиц
tome2|books|книга|книги|книг
sock|socks|носок|носка|носков
lemon|lemons|лимон|лимона|лимонов
auto|cars|машина|машины|машин
mouse|mice|мышка|мышки|мышек
fish|fish|рыбка|рыбки|рыбок`), cnt = (id, n) => `${n} ${plural(n, MANY[id].slice(1))}`, times = (n, id) => `${hint(NUM[n], n)} ${hint(MANY[id][0], MANY[id][3])}`;
const heap = (id, n) => Array.from({ length: n }, () => ({ id })), full = (id, n) => ({ why: `<b>${NUM[n]}</b>: это ${n}. В коробку: ${cnt(id, n)}`, whySay: [NUM[n] + ',', 'это', n + '.', 'в коробку', n, plural(n, MANY[id].slice(1)) + '.'] });
const many = (a, b, o = {}) => { const K = Object.keys(MANY), id = o.id ?? one(K.slice(0, 12), 'много'), n = int(a, b), m = o.two ? int(1, 3) : 0, id2 = o.two || o.mix ? pick(K.filter(k => k !== id)) : null; return T('many', `Put ${times(n, id)}${m ? ` and ${m === 1 ? `${hint('one', 1)} ${hint(WORD[id2][0], WORD[id2][1])}` : times(m, id2)}` : ''} ${hint('in', 'в')} the ${hint('box', 'коробка')}${o.ru ? small(`В коробку: ${cnt(id, n)}`) : ''}`, { items: shuffle([...heap(id, Math.min(12, n + int(1, 3))), ...(id2 ? heap(id2, m ? m + 1 : int(2, 3)) : [])]).slice(0, 14), need: { [id]: n, ...(m ? { [id2]: m } : {}) }, count: o.ru, show: NUM[n], say: [`Put ${NUM[n]}`, MANY[id][0] + (m ? ',' : ' in the box.'), ...(m ? ['and', NUM[m], (m === 1 ? WORD[id2][0] : MANY[id2][0]) + ' in the box.'] : [])], tell: ['There are', NUM[n], MANY[id][0] + ' in the box.'], ...full(id, n) }); };
const more = () => { const K = Object.keys(MANY).slice(0, 12), id = one(K, 'ещё'), n = int(5, 10), was = int(2, n - 2); return T('many', `There are ${times(was, id)} ${hint('in', 'в')} the box. We ${hint('want', 'хотим')} ${hint(NUM[n], n)}`, { items: heap(id, Math.min(12, n + 1)), was, need: { [id]: n }, show: `${was} + ${n - was} = ${n}`, say: ['There are', NUM[was], MANY[id][0] + ' in the box.', 'We want', NUM[n] + '.'], tell: ['Now there are', NUM[n], MANY[id][0] + ' in the box.'], why: `В коробке уже ${was}, а нужно ${n}. Добавь ${n} − ${was} = ${n - was}` }); };
const hues = () => { const id = one(['apple', 'globus', 'sock', 'auto'], 'цвета'), [c, d] = shuffle(col({ id })), n = int(2, 5), m = int(2, 3), say = (k, q) => `${NUM[k]} ${q} ${MANY[id][0]}`; return T('many', `Put ${hint(NUM[n], n)} ${hint(c, adj(c, 'м'))} and ${hint(NUM[m], m)} ${hint(d, adj(d, 'м'))} ${hint(MANY[id][0], MANY[id][3])} in the box`, { items: shuffle([...heap(id, n + 1).map(x => ({ ...x, c })), ...heap(id, m + 2).map(x => ({ ...x, c: d }))]), need: { [`${id} ${c}`]: n, [`${id} ${d}`]: m }, show: `${n} + ${m} = ${n + m}`, say: ['Put', NUM[n], c, 'and', NUM[m], d, MANY[id][0] + ' in the box.'], tell: [cap(say(n, c)) + ',', say(m, d) + '.'], why: `<b>${NUM[n]} ${c}</b>: ${adj(c, 'м')}, ${n}. <b>${NUM[m]} ${d}</b>: ${adj(d, 'м')}, ${m}`, whySay: [c + ',', adj(c, 'м') + ',', n + '.', d + ',', adj(d, 'м') + ',', m + '.'] }); };
const manyL = ladder([() => many(2, 4, { ru: 1 }), () => many(3, 6, { mix: 1 }), () => many(5, 8, { mix: 1 }), () => many(2, 5, { two: 1 }), () => many(3, 7, { id: pick(['mouse', 'fish']), mix: 1 }), () => many(7, 10), () => hues(), () => more(), () => many(8, 11), () => pick([more, hues, () => many(4, 7, { two: 1 })])()]);

// ——— Кто что делает
export const ACT = rows(`sleep|sleeping|спит
eat|eating|ест
jump|jumping|прыгает
read|reading|читает
fly|flying|летает
sing|singing|поёт
dance|dancing|танцует
run|running|бегает
swim|swimming|плавает
drive|driving|едет на машине
drink|drinking|пьёт
play|playing|играет в мяч`);
const DOERS = [...of('pet'), ...of('zoo')].filter(k => !['fish', 'giraf', 'eleph'].includes(k)), acts = (n, m, a) => shuffle(Object.keys(ACT).slice(0, m).filter(k => k !== a)).slice(0, n), info = a => ({ show: ACT[a][0], why: `<b>${ACT[a][0]}</b>: ${ACT[a][1]}`, whySay: [ACT[a][0] + '.', ACT[a][1] + '.'] });
const who = (n, m, o = {}) => { const a = one(Object.keys(ACT).slice(0, m), `дело ${m}`), W = shuffle(DOERS).slice(0, n), x = { id: W[0], act: a, ok: 1 }; return T('who', `Who is ${hint(ACT[a][0], ACT[a][1])}?${o.ru ? small(`Кто ${ACT[a][1]}?`) : ''}`, { items: shuffle([x, ...acts(n - 1, m, a).map((act, i) => ({ id: W[i + 1], act }))]), say: [`Who is ${ACT[a][0]}?`], tell: [`The ${en(x)} is`, ACT[a][0] + '.'], ...info(a) }); };
const both = (n, m) => { const a = one(Object.keys(ACT).slice(0, m), `оба ${m}`), [A, B, C] = shuffle(DOERS), [b, c] = acts(2, m, a), x = { id: A, act: a, ok: 1 }; return T('who', `The ${hint(WORD[A][0], WORD[A][1])} is ${hint(ACT[a][0], ACT[a][1])}. Find it`, { items: shuffle([x, { id: A, act: b }, { id: B, act: a }, { id: C, act: c }].slice(0, n)), say: [`The ${en(x)} is`, ACT[a][0] + '.', 'Find it.'], tell: [`The ${en(x)} is`, ACT[a][0] + '.'], ...info(a), why: `<b>${ACT[a][0]}</b>: ${ACT[a][1]}. <b>${WORD[A][0]}</b>: ${WORD[A][1]}` }); };
const not = m => { const [a, b, c] = acts(3, m), A = one(DOERS, 'не делает'), B = pick(DOERS.filter(k => k !== A)); return T('who', `The ${hint(WORD[A][0], WORD[A][1])} is ${hint('not', 'не')} ${hint(ACT[a][0], ACT[a][1])}. Find it`, { items: shuffle([{ id: A, act: b, ok: 1 }, { id: A, act: a }, { id: B, act: c }]), show: 'not', say: [`The ${WORD[A][0]} is not`, ACT[a][0] + '.', 'Find it.'], tell: [`The ${WORD[A][0]} is`, ACT[b][0] + '.'], why: `<b>not</b> значит <b>не</b>. <b>${ACT[a][0]}</b>: ${ACT[a][1]}`, whySay: ['not', 'значит не.', ACT[a][0] + '.', ACT[a][1] + '.'] }); };
const whoL = ladder([() => who(2, 4, { ru: 1 }), () => who(3, 6), () => who(3, 8), () => who(4, 10), () => both(3, 8), () => not(8), () => who(5, 12), () => both(4, 12), () => not(12), () => pick([() => who(6, 12), () => both(4, 12), () => not(12)])()]);

// ——— Дай ей, ему, мне: девочка слева, мальчик справа, «я» говорит совёнок
const FOR = { her: ['her', 'ей', 'девочке'], him: ['him', 'ему', 'мальчику'], me: ['me', 'мне', 'совёнку'] }, MY = { her: ['her', 'её', 'девочки'], him: ['his', 'его', 'мальчика'], me: ['my', 'мой', 'совёнка'] }, GIFT = ['apple', 'globus', 'cakelet', 'tome2', 'auto', 'topper', 'banana', 'kite', 'robot', 'milk', 'dolly', 'loco', 'gelato', 'sock', 'boot', 'star'];
const give = (n, F, o = {}) => { const f = one(F, `кому ${F.length}${n}`), L = shuffle(GIFT.filter(k => !o.c || col({ id: k }).length > 2)), make = id => o.c ? { id, c: pick(col({ id })) } : { id }, A = make(L[0]), rest = o.c ? shuffle(col(A).filter(c => c !== A.c)).slice(0, n - 1).map(c => ({ id: A.id, c })) : L.slice(1, n).map(make), items = shuffle([A, ...rest]), [w, r, whose] = (o.my ? MY : FOR)[f]; return T('put', o.my ? `This is ${hint(w, r)} ${nm(A)}` : `Give ${hint(w, r)} the ${nm(A)}${o.ru ? small(`Дай ${r} ${whom(A)}`) : ''}`, { items, to: [[items.indexOf(A), f]], open: ['her', 'him', 'me'], show: w, say: o.my ? [`This is ${w}`, en(A) + '.'] : [`Give ${w}`, `the ${en(A)}.`], tell: [pick(['Thank you!', 'Oh, thank you!'])], why: o.my ? `<b>${w}</b> значит <b>${r}</b>: это вещь ${whose}` : `<b>${w}</b> значит <b>${r}</b>: ${whose}`, whySay: [w, `значит ${r},`, (o.my ? 'это вещь ' : '') + whose + '.'] }); };
const pair = () => { const f = one(['her', 'him', 'me'], 'пара'), id = pick(['sock', 'boot']), c = pick(col({ id })), more = Math.random() < .55, x = { id, c, ...(more ? { n: 2 } : {}) }, y = { id, c, ...(more ? {} : { n: 2 }) }, z = { id: id === 'sock' ? 'boot' : 'sock', n: 2 }, items = shuffle([x, y, z]), [w, r] = MY[f]; return T('put', `${more ? hint('These are', 'это, их много') : hint('This is', 'это, он один')} ${hint(w, r)} ${hint(WORD[id][0] + (more ? 's' : ''), more ? id === 'sock' ? 'носки' : 'ботинки' : WORD[id][1])}`, { items, to: [[items.indexOf(x), f]], open: ['her', 'him', 'me'], show: more ? 'these' : 'this', say: [more ? `These are ${w}` : `This is ${w}`, WORD[id][0] + (more ? 's.' : '.')], tell: ['Thank you!'], why: `<b>This is</b>: один предмет. <b>These are</b>: два или больше. <b>${cap(w)}</b> значит <b>${r}</b>`, whySay: ['This is,', 'один предмет.', 'These are,', 'два или больше.', w, `значит ${r}.`] }); };
const giveL = ladder([() => give(1, ['her', 'him'], { ru: 1 }), () => give(2, ['her', 'him', 'me']), () => give(3, ['her', 'him', 'me']), () => give(2, ['her', 'him', 'me'], { my: 1 }), () => give(3, ['her', 'him', 'me'], { c: 1 }), () => give(3, ['her', 'him', 'me'], { my: 1 }), () => pair(), () => give(4, ['her', 'him', 'me'], { c: 1 }), () => pair(), () => pick([() => give(4, ['her', 'him', 'me'], { my: 1, c: 1 }), pair])()]);

// ——— Слова из кубиков. Буквы, которые читаются вместе, живут на одном кубике
const SPELL = rows(`cat|c a t|1
dog|d o g|1
cow|c ow|1
topper|h a t|1
auto|c ar|1
egg|e gg|1
globus|b a ll|1
frog|f r o g|1
duck|d u ck|2
sock|s o ck|2
fish|f i sh|2
tome2|b oo k|2
boot|b oo t|2
milk|m i l k|2
kite|k i t e|2
star|s t ar|2
cakelet|c a k e|2
lion|l i o n|2
ship|b oa t|2
bear|b ea r|2
hen|ch i ck e n|3
cheese|ch ee s e|3
mouse|m ou s e|3
apple|a pp l e|3
lemon|l e m o n|3
robot|r o b o t|3
loco|t r ai n|3
plane|p l a n e|3
bread|b r ea d|3
tiger|t i g er|3
zebra|z e b r a|3
panda|p a n d a|3
monkey|m o n k ey|4
banana|b a n a n a|4
orange|o r a n g e|4
tomato|t o m a t o|4
carrot|c a rr o t|4
burger|b ur g er|4
parrot|p a rr o t|4
penguin|p e n g u i n|4
giraf|g i r a ff e|4`), LIKE = { ck: ['ch', 'k'], ch: ['ck', 'sh'], sh: ['ch', 's'], oo: ['u', 'o'], ee: ['i', 'ea'], ea: ['ee', 'a'], ow: ['o', 'oo'], ar: ['a', 'or'], ll: ['l', 'r'], gg: ['g', 'k'], pp: ['p', 'b'], rr: ['r', 'l'], ou: ['u', 'ow'], oa: ['o', 'oo'], ai: ['a', 'ee'], er: ['ar', 'e'], ur: ['or', 'u'], ey: ['i', 'ay'], ff: ['f', 'v'], a: ['e', 'o'], e: ['i', 'a'], i: ['e', 'y'], o: ['u', 'a'], u: ['a', 'o'], c: ['k', 's'], k: ['c', 'g'], t: ['d', 'p'], d: ['b', 't'], b: ['d', 'p'], p: ['b', 'q'], s: ['z', 'c'], z: ['s', 'x'], m: ['n', 'w'], n: ['m', 'h'], g: ['j', 'k'], f: ['v', 'th'], l: ['r', 'i'], r: ['l', 'n'] };
const spell = (lv, extra, o = {}) => { const L = Object.keys(SPELL).filter(k => lv.includes(+SPELL[k][1])), id = one(L, `слово ${lv.join('')}`), W = SPELL[id][0].split(' '), en1 = WORD[id][0], bad = []; for (const c of shuffle(W)) for (const q of shuffle(LIKE[c] ?? [])) if (bad.length < extra && !W.includes(q) && !bad.includes(q)) { bad.push(q); break; }
  return T('word', o.see ? `Собери слово <b>${en1}</b>${small(WORD[id][1])}` : o.ru ? `Собери по-английски слово <b>${WORD[id][1]}</b>` : `Послушай и собери слово${small(o.dots ? `В нём ${W.length} ${plural(W.length, ['кубик', 'кубика', 'кубиков'])}` : 'Коснись значка голоса, чтобы услышать ещё раз')}<i data-w="${id}"></i>`, { id, word: W, items: shuffle([...W, ...bad]).map(ch => ({ ch })), pic: !o.ru && !o.ear, show: en1, say: o.see ? ['Собери слово', en1 + '.'] : o.ru ? [`Собери по-английски слово`, WORD[id][1] + '.'] : ['Послушай и собери слово.', en1 + '.'], tell: [cap(en1) + '!'], why: `${W.map(c => c.length > 1 ? `<b>${c}</b>` : c).join(' ')}: <b>${en1}</b>, ${WORD[id][1]}`, whySay: [en1 + '.', WORD[id][1] + '.'] }); };
const wordL = ladder([() => spell([1], 0, { see: 1 }), () => spell([1], 1), () => spell([2], 1, { see: 1 }), () => spell([2], 2), () => spell([1, 2], 2, { ru: 1 }), () => spell([3], 1), () => spell([3], 2, { ear: 1, dots: 1 }), () => spell([2, 3], 2, { ru: 1 }), () => spell([4], 1), () => pick([() => spell([3, 4], 2, { ear: 1, dots: 1 }), () => spell([3, 4], 1, { ru: 1 })])()]);

// ——— Который час: поверни стрелки
const HOUR = ['', 'час', ...'два три четыре'.split(' ').map(s => s + ' часа'), ...'пять шесть семь восемь девять десять одиннадцать двенадцать'.split(' ').map(s => s + ' часов')], ORD = ' первого второго третьего четвёртого пятого шестого седьмого восьмого девятого десятого одиннадцатого двенадцатого'.split(' '), clock = h => { const a = Math.floor(h) || 12, half = h % 1; return half ? [`half past ${NUM[a]}`, `половина ${ORD[a % 12 + 1]}`] : [`${NUM[a]} o'clock`, HOUR[a]]; };
const hands = h => { const a = Math.floor(h) || 12; return h % 1 ? `Короткая стрелка между ${a} и ${a % 12 + 1}, длинная на 6` : `Короткая стрелка на ${a}, длинная на 12`; }, rand = h0 => { let h; do h = int(0, 11); while (h === h0); return h; };
const time = (L, o = {}) => { const h = one(L, `час ${L.length}${L[0]}`), [e, r] = clock(h); return T('time', `It is ${hint(e, r)}${o.ru ? small(cap(r)) : ''}`, { h, from: rand(Math.floor(h)), show: `${Math.floor(h) || 12}:${h % 1 ? '30' : '00'}`, say: [`It is ${e}.`], tell: [`It is ${e}.`], why: `<b>${e}</b>: ${r}. ${hands(h)}`, whySay: [e + '.', r + '.'] }); };
const DAY = [['I get up', 'Я встаю', [6, 7, 7.5]], ['I have breakfast', 'Я завтракаю', [7, 7.5, 8]], ['I go to school', 'Я иду в школу', [8, 8.5]], ['I have lunch', 'Я обедаю', [0, .5, 1]], ['I go home', 'Я иду домой', [1.5, 2, 3]], ['I play with my friends', 'Я играю с друзьями', [3, 4, 4.5]], ['I do my homework', 'Я делаю уроки', [3.5, 5]], ['I have dinner', 'Я ужинаю', [6, 6.5, 7]], ['I read a book', 'Я читаю книгу', [8, 8.5]], ['I go to bed', 'Я ложусь спать', [9, 9.5]]];
const daily = half => { const [s, r, H] = deal(DAY.map(d => [`день ${half}${d[0]}`, d]))[1], h = pick(H.filter(x => half || x % 1 === 0).length ? H.filter(x => half || x % 1 === 0) : [Math.floor(H[0]) + 1]), [e, t] = clock(h); return T('time', `<span data-ru="${r}">${s}</span> at ${hint(e, t)}`, { h, from: rand(Math.floor(h)), show: `${Math.floor(h) || 12}:${h % 1 ? '30' : '00'}`, say: [s, `at ${e}.`], tell: [s, `at ${e}.`], why: `<b>${e}</b>: ${t}. ${hands(h)}`, whySay: [r + '.', t + '.'] }); };
const later = () => { const a = int(1, 10), n = int(1, 5), h = (a + n) % 12, [e] = clock(a); return T('time', `It is ${hint(e, clock(a)[1])}. What time ${hint('will it be', 'будет')} in ${hint(NUM[n], n)} ${hint(n > 1 ? 'hours' : 'hour', 'через ' + n + ' ч')}?`, { h, from: a, show: `${a} + ${n}`, say: [`It is ${e}.`, 'What time will it be', `in ${NUM[n]} ${n > 1 ? 'hours' : 'hour'}?`], tell: [`It is ${clock(h)[0]}.`], why: `Сейчас ${a}, прибавь ${n}. Получится <b>${clock(h)[0]}</b>: ${clock(h)[1]}`, whySay: ['сейчас', a, 'прибавь', n + '.', 'получится', clock(h)[1] + '.'] }); };
const FULL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0], HALF = FULL.map(h => h + .5), timeL = ladder([() => time(FULL.slice(0, 6), { ru: 1 }), () => time(FULL), () => daily(0), () => time(HALF, { ru: 1 }), () => daily(1), () => time(HALF), () => later(), () => time([...HALF, ...FULL]), () => daily(1), () => pick([later, () => time(HALF), () => daily(1)])()]);

// ——— Малышам
const pic = x => `<i data-pic="${x.id}" data-c="${x.c ?? ''}"></i>`, first = (n, m, o = {}) => { const L = [...of('pet'), 'globus', 'auto', 'apple', 'banana', 'topper', 'star', 'cakelet', 'robot', 'loco', 'plane', 'kite', 'egg'].slice(0, m), x = { id: one(L, `малыш ${m}`) }; return found(x, others(x, L, n - 1), `${o.pic ? pic(x) : ''}<span>Find the ${nm(x)}${o.ru ? small(ru(x)) : ''}</span>`, { say: o.ru ? [cap(en(x)) + '.', `Это ${ru(x)}.`, `Find the ${en(x)}.`] : [`Find the ${en(x)}.`] }); };
const petsL = ladder([() => first(2, 5, { pic: 1, ru: 1 }), () => first(3, 7, { pic: 1, ru: 1 }), () => first(3, 9, { pic: 1 }), () => first(3, 12, { ru: 1 }), () => first(4, 12, { pic: 1 }), () => first(3, 9), () => first(4, 14, { ru: 1 }), () => first(4, 14), () => first(5, 18, { ru: 1 }), () => first(6, 21)]);
const shade = (n, o = {}) => { const id = one(['globus', 'auto', 'sock', 'topper', 'apple', 'robot', 'tome2', 'loco', 'kite', 'duck'], `краски ${n}`), C = shuffle(col({ id })).slice(0, n), x = { id, c: C[0] }, w = cap(adj(C[0], 'м')); return found(x, [...C.slice(1).map(c => ({ id, c })), ...(o.more ? others(x, ['cat', 'dog', 'frog', 'cow'], 2) : [])], `${o.pic ? pic(x) : ''}<span>Find the ${nm(x)}${o.ru ? small(ru(x)) : ''}</span>`, { say: o.ru ? [cap(C[0]) + '.', w + '.', `Find the ${en(x)}.`] : [`Find the ${en(x)}.`], why: `<b>${C[0]}</b>: ${adj(C[0], 'м')}`, whySay: [C[0] + '.', adj(C[0], 'м') + '.'] }); };
const colsL = ladder([() => shade(2, { pic: 1, ru: 1 }), () => shade(3, { pic: 1, ru: 1 }), () => shade(2, { ru: 1 }), () => shade(3, { ru: 1 }), () => shade(3, { pic: 1 }), () => shade(2), () => shade(3), () => shade(3, { ru: 1, more: 1 }), () => shade(4), () => shade(4, { more: 1 })]);
const tidy = (n, m, o = {}) => { const P = [...EASY, 'boxNe', 'sofaBe', 'boxBe', 'boxFr'].slice(0, m), p = one(P, `уборка ${m}`), L = shuffle(TOYS), A = { id: L[0] }, items = shuffle([A, ...L.slice(1, n).map(id => ({ id }))]); return T('put', `${sit(A)} <b>${whom(A)}</b> ${PLACE[p][1]}`, { items, to: [[items.indexOf(A), p]], open: o.open ? shuffle([p, ...shuffle(P.filter(q => q !== p)).slice(0, o.open - 1)]) : undefined, show: '', say: [`${sit(A)} ${whom(A)}`, PLACE[p][1] + '.'], tell: [cap(ru(A)), `${PLACE[p][2]}!`], why: `Нужно так: ${ru(A)} <b>${PLACE[p][2]}</b>`, whySay: ['нужно так,', ru(A), PLACE[p][2] + '.'] }); };
const tidyL = ladder([() => tidy(1, 3, { open: 2 }), () => tidy(1, 5, { open: 3 }), () => tidy(2, 5, { open: 3 }), () => tidy(2, 7, { open: 4 }), () => tidy(2, 7), () => tidy(3, 7), () => tidy(3, 9), () => tidy(3, 9), () => tidy(4, 11), () => tidy(4, 11)]);
export const ROOM = native([
  { id: 'find', name: 'Найди в комнате', sub: 'слова, цвета, загадки', gen: findL }, { id: 'put', name: 'Где что лежит', sub: 'on, in, under, behind', gen: putL }, { id: 'many', name: 'Сколько в коробке', sub: 'числа и there are', gen: manyL }, { id: 'who', name: 'Кто что делает', sub: 'is jumping, is sleeping', gen: whoL }, { id: 'give', name: 'Дай ей, дай ему', sub: 'her, his, my, these', gen: giveL }, { id: 'word', name: 'Слова из кубиков', sub: 'ck, ch, sh, oo', gen: wordL }, { id: 'time', name: 'Который час', sub: "o'clock и half past", gen: timeL },
  { id: 'pets', name: 'Первые слова', sub: 'cat, dog, ball', kid: 1, gen: petsL }, { id: 'cols', name: 'Цвета', sub: 'red, blue, green', kid: 1, gen: colsL }, { id: 'tidy', name: 'Уберись в комнате', sub: 'на, под, в, за', kid: 1, gen: tidyL },
]);
