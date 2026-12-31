// Уроки чтения и письма для игры на английском (и пока на польском). Включаются сами, когда язык не русский: русские списки лежат рядом с играми.
// Порядок = сложность. {ai|ay} = верные буквы и неверные. Неверный вариант не должен давать другое настоящее слово.
import { S } from '../core/save.js';
import { int, pick, shuffle } from '../core/engine.js';
import { bag, deal } from '../core/learn.js';
export const RU = () => S.lang === 'ru';
// Подмена полей у готовых записей: ключ = id или номер в списке
export const both = (list, en) => { list.forEach((t, i) => { const e = en[t.id ?? i]; for (const k in e ?? {}) { const ru = t[k]; Object.defineProperty(t, k, { enumerable: true, get: () => RU() ? ru : e[k] }); } }); return list; };
const GAP = '<span class="gap"></span>', L = s => s.trim().split(/\s+/), rows = s => s.trim().split('\n').map(r => r.split('|').map(x => x.trim()));
const open = (list, s, first = 8, add = 5) => deal(list, Math.min(list.length, first + (s - 1) * add), 9);
const cut = x => { const m = x.match(/^(.*)\{(.*?)\}(.*)$/), [a, ...bad] = m[2].split('|'); return { pre: m[1], a, bad, post: m[3], word: m[1] + a + m[3] }; };
const task = ({ pre, a, bad, post, word }, why, more = {}) => ({ q: pre + GAP + post, a, opts: shuffle([a, ...bad]), word, say: [word], why, ...more });
const quiz = (B, first = 8, add = 3) => s => { const r = open(B, s, first, add); return { q: r[0], text: 1, a: r[1], opts: shuffle(r.slice(1, 4)), why: `${r[4]}.` }; };
const spelled = (B, why, first, add) => s => { const c = cut(open(B, s, first, add)); return task(c, why(c)); };

// ——— Дуэль
const DIGRAPH = L(`{sh|ch}ark {ch|sh}icken {th|ch}ree fi{sh|ch} {ch|sh}eese {th|sh}umb {sh|th}eep tee{th|sh} {ch|th}air {sh|ch}ower lun{ch|sh} bru{sh|ch} {th|ch}under {sh|th}ell mou{th|ch} pea{ch|sh} {sh|ch}adow {ch|sh}ocolate too{th|ch} {ch|th}erry spla{sh|th} {th|sh}irteen {ch|th}imney ear{th|ch} sandwi{ch|sh} mon{th|ch} {sh|ch}oulder {th|sh}ousand bran{ch|sh} {sh|ch}iver bir{th|sh}day {ch|sh}ampion mu{sh|ch}room nor{th|sh} {th|ch}irsty fini{sh|ch} heal{th|sh}y`);
const CK = L(`du{ck|k} mil{k|ck} so{ck|k} boo{k|ck} clo{ck|k} des{k|ck} tru{ck|k} par{k|ck} bla{ck|k} shar{k|ck} ro{ck|k}et coo{k|ck} chi{ck|k}en for{k|ck} ki{ck|k} mas{k|ck} sna{ck|k} hoo{k|ck} ne{ck|k} mon{k|ck}ey lu{ck|k}y wee{k|ck} sti{ck|k} tur{k|ck}ey po{ck|k}et blan{k|ck}et tri{ck|k} cloa{k|ck} ja{ck|k}et spea{k|ck} qui{ck|k} pea{k|ck} pi{ck|k}le oa{k|ck} ti{ck|k}et bri{ck|k}`);
const TEAM = L(`r{ai|ay}n tr{ee|ea} b{oa|ow}t m{oo|ou}n pl{ay|ai} c{ow|ou} gr{ee|ea}n sn{ow|oa} t{oy|oi} h{ou|ow}se tr{ai|ay}n l{ea|ee}f s{oa|ow}p cl{ou|ow}d sl{ee|ea}p c{oi|oy}n sp{oo|ou}n t{ea|ee}cher sn{ai|ay}l qu{ee|ea}n r{oa|ow}d dr{ea|ee}m yell{ow|oa} p{ai|ay}nt m{ou|ow}se str{ee|ea}t cl{ow|ou}n c{oa|ow}t p{oi|oy}nt cr{ea|ee}m wind{ow|oa} birthd{ay|ai} ch{ee|ea}se t{oa|ow}st cr{ow|oa}n scr{ea|ee}m n{oi|oy}se fl{ow|ou}er cr{ay|ai}on rainb{ow|oa} p{ea|ee}nut holid{ay|ai}`);
const SILENT = L(`{kn|n}ife la{mb|m} {wr|r}ong thu{mb|m} {gh|g}ost {kn|n}ock wa{lk|k} cli{mb|m} {wr|r}ist ta{lk|k} co{mb|m} ca{st|s}le {kn|n}ee ha{lf|f} li{st|s}en {sc|s}issors {wr|r}iting i{sl|l}and whi{st|s}le cru{mb|m} {sw|s}ord an{sw|s}er {gn|n}ome {kn|n}uckle autu{mn|m} {wr|r}inkle {sc|s}ience plu{mb|m}er fa{st|s}en {wr|r}estle {kn|n}apsack`);
const NO = 'no E', MAGIC = rows(`cap{e}|A superhero wears it on the back
cap{}|A hat with a peak
kit{e}|It flies on a string
cub{}|A baby bear
cak{e}|Candles stand on it once a year
map{}|It shows where the treasure is
cub{e}|It has six square sides
bed{}|You sleep in it
hop{e}|You feel it when you wait for something good
hop{}|To jump on one leg
snak{e}|It hisses and has no feet
hat{}|A snowman wears it
tub{e}|Toothpaste lives in it
tub{}|You take a bath in it
nos{e}|It sits in the middle of your face
dog{}|It wags its tail
pin{e}|A tree with cones and needles
pin{}|Tiny, sharp, made of metal
bik{e}|Two wheels and a bell
drum{}|You hit it, and it says boom
plan{e}|It flies and carries people
plan{}|An idea of what to do first and what to do next
hom{e}|The place where you live
tap{e}|It is sticky and mends paper
tap{}|Water runs out of it
fiv{e}|The number after four
can{}|A metal tin with beans inside
smil{e}|It appears on a happy face
cut{e}|Like a fluffy kitten
cut{}|What scissors do
ston{e}|Hard and grey, it lies on the ground
rob{e}|A wizard wears it
slid{e}|You whoosh down it at the playground
not{e}|A very short letter
mic{e}|More than one mouse
lak{e}|Water with land all around it`);
const magic = s => { const [w, hint] = open(MAGIC, s, 8, 4), c = w.replace(/\{.*/, ''), a = w.includes('{e}') ? 'e' : NO, word = c + (a === 'e' ? 'e' : ''); return { q: c + GAP, a, opts: ['e', NO], word, say: [word], hint, why: a === 'e' ? `Magic E is silent, but the vowel says its own name: <b>${word}</b>.` : `The vowel is short, so there is no magic E: <b>${word}</b>.` }; };
const TWIN = L(`ra{bb|b}it a{pp|p}le le{m|mm}on pu{pp|p}y ti{g|gg}er ki{tt|t}en ro{b|bb}ot ba{ll|l}oon pa{p|pp}er ha{pp|p}y ye{ll|l}ow wa{t|tt}er su{mm|m}er spi{d|dd}er ca{rr|r}ot mu{s|ss}ic bu{tt|t}er pi{l|ll}ot hi{pp|p}o ba{n|nn}ana pi{ll|l}ow ca{m|mm}el che{rr|r}y ho{t|tt}el pi{zz|z}a vi{s|ss}it bu{bb|b}le pa{rr|r}ot a{n|nn}imal pu{zz|z}le le{tt|t}er di{n|nn}osaur co{ff|f}ee gi{r|rr}affe mi{rr|r}or tu{nn|n}el wa{ff|f}le hospi{t|tt}al gi{gg|g}le te{nn|n}is mu{ff|f}in me{ss|s}age`);
const TRICKY = L(`s{ai|e}d w{a|o}s th{ey|ay} wat{er|ar} fr{ie|ei}nd g{ir|er}l wh{a|o}t sch{oo|u}l b{ir|er}d m{o|u}ther p{eo|e}ple bec{au|o}se l{i|e}ttle {a|o}gain sh{ir|er}t m{o|u}nkey n{ur|er}se p{ur|er}ple bu{sy|zy} h{o|u}ney doct{or|er} s{u|a}gar fam{i|e}ly {or|ar}ange t{ur|er}tle an{i|e}mal ele{ph|f}ant c{ir|ur}cle g{ui|i}tar b{ui|i}ld br{ea|e}kfast f{ea|e}ther {ear|er}ly c{ou|u}sin mirr{or|er} l{augh|af} bis{cui|ki}t sw{ea|e}ter tr{ea|e}sure calend{ar|er} sep{a|e}rate Feb{ru|u}ary`);
export const STRESS_EN = `AP-ple gui-TAR TI-ger bal-LOON PEN-cil gi-RAFFE RAB-bit ma-CHINE MON-key ho-TEL WIN-dow rac-COON PUP-py sham-POO DRAG-on sur-PRISE GAR-den po-LICE CAS-tle be-GIN ba-NA-na EL-e-phant to-MA-to BUT-ter-fly po-TA-to DI-no-saur kan-ga-ROO com-PU-ter HOS-pi-tal um-BREL-la OC-to-pus pa-JA-mas AN-i-mal ex-PLO-rer CROC-o-dile oc-TO-ber HOL-i-day to-MOR-row LA-dy-bug vol-CA-no WON-der-ful mu-SE-um BI-cy-cle fan-TAS-tic e-LEV-en SAND-cas-tle re-MEM-ber DAF-fo-dil mos-QUI-to STRAW-ber-ry ad-VEN-ture TEL-e-phone im-POR-tant PINE-ap-ple spa-GHET-ti BAS-ket-ball de-CEM-ber XY-lo-phone to-GETH-er POP-u-lar un-der-STAND a-MAZ-ing GRAND-moth-er al-li-GA-tor HEL-i-cop-ter a-QUAR-i-um TEL-e-vi-sion in-VIS-i-ble CAT-er-pil-lar wa-ter-MEL-on ther-MOM-e-ter pho-TOG-ra-pher ge-OG-ra-phy ES-ca-la-tor har-MON-i-ca cel-e-BRA-tion im-ag-i-NA-tion re-FRIG-er-a-tor hip-po-POT-a-mus CAL-cu-la-tor ex-PER-i-ment in-for-MA-tion ed-u-CA-tion mul-ti-pli-CA-tion ac-ci-DEN-tal com-MU-ni-ty SAL-a-man-der in-de-PEN-dent rhi-NOC-er-os dis-COV-er-y`.split(' ');
const ONE = L('cat dog sun fish tree moon frog train sheep cloud bread school night star ship'), SPLIT = rows(`sun-set|su-nset|suns-et|It is made of two words, split between them
rab-bit|ra-bbit|rabb-it|Twin letters stand on different lines
pen-cil|pe-ncil|penc-il|Two consonants in the middle go different ways
rain-bow|rai-nbow|rainb-ow|It is made of two words, split between them
kit-ten|ki-tten|kitt-en|Twin letters stand on different lines
win-dow|wi-ndow|wind-ow|Two consonants in the middle go different ways
foot-ball|foo-tball|footb-all|It is made of two words, split between them
play-ing|pla-ying|playi-ng|Split before the ending
gar-den|ga-rden|gard-en|Two consonants in the middle go different ways
yel-low|ye-llow|yell-ow|Twin letters stand on different lines
snow-man|sno-wman|snowm-an|It is made of two words, split between them
un-lock|u-nlock|unl-ock|Split after the prefix
bas-ket|ba-sket|bask-et|Two consonants in the middle go different ways
cup-cake|cu-pcake|cupc-ake|It is made of two words, split between them
help-ful|hel-pful|helpf-ul|Split before the suffix
sum-mer|su-mmer|summ-er|Twin letters stand on different lines
re-play|r-eplay|rep-lay|Split after the prefix
mag-net|ma-gnet|magn-et|Two consonants in the middle go different ways`);
const syl = s => { if (s > 3 && Math.random() < .55) { const r = open(SPLIT, s - 3, 6, 3), w = r[0].replace('-', ''); return { q: `How do we split the word ${w}?`, text: 1, a: r[0], opts: shuffle(r.slice(0, 3)), why: `${r[3]}: <b>${r[0]}</b>.`, say: ['How do we split the word', w + '?'] }; } const h = Math.random() < .25 ? pick(ONE) : pick(STRESS_EN.slice(0, s < 3 ? 20 : s < 6 ? 60 : 90)).toLowerCase(), n = h.split('-').length, w = h.replaceAll('-', ''); return { q: `${w}<small>how many syllables?</small>`, a: n, opts: n === 1 ? [1, 2, 3] : [n - 1, n, n + 1], say: [w, 'how many syllables?'], why: `Clap the word: <b>${h}</b>. Every clap is a syllable.` }; };
const ROOT = rows(`What is the root of the word farmer?|farm|er|farme|Farm, farmer, farming are one family
What is the root of the word playing?|play|ing|laying|Play, player, playing are one family
What is the prefix in the word unhappy?|un|happy|py|UN stands at the front and means not
What is the suffix in the word helpful?|ful|help|he|FUL stands after the root and means full of
Which word is in the family of the word sun?|sunny|sand|song|Sun, sunny, sunshine are one family
What is the root of the word teacher?|teach|er|tea|Teach, teacher, teaching are one family
What does the prefix RE mean in the word replay?|again|not|before|To replay is to play again
What is the suffix in the word careless?|less|care|car|LESS means without
Which two words hide in the word rainbow?|rain and bow|ra and inbow|rainb and ow|It is a compound word. Two friends holding hands
What does the prefix UN mean in the word unlock?|the opposite|again|a lot|To unlock is the opposite of to lock
Which word is in the family of the word friend?|friendly|fried|Friday|Friend, friendly, friendship are one family
Which two words hide in the word toothbrush?|tooth and brush|too and thbrush|toothb and rush|A brush for a tooth
What is the root of the word jumped?|jump|ed|umped|Jump, jumped, jumping are one family
What does the word fearless mean?|without fear|full of fear|a little fear|LESS means without
Which word has a prefix?|rewrite|writer|writing|RE stands before the root and means again
Which word is in the family of the word sign?|signal|sing|single|Sign, signal, signature are one family
What does the word singer mean?|someone who sings|to sing again|a small song|ER can name a person who does something
Which word has a suffix?|kindness|unkind|kind|NESS stands after the root
What does the prefix MIS mean in the word misspell?|wrongly|again|before|To misspell is to spell wrongly
Which word is a compound word?|butterfly|beautiful|banana|Butter and fly are two words in one`);
const SENSE = rows(`What is the opposite of hot?|cold|warm|red|Hot and cold are opposites. Like soup and ice cream
What is the opposite of big?|small|huge|heavy|Big and small are opposites. An elephant and an ant
Which word means almost the same as happy?|glad|sad|angry|Happy and glad are close friends
What is the opposite of fast?|slow|quick|loud|Fast and slow are opposites. A cheetah and a snail
Which word means almost the same as big?|large|tiny|thin|Big and large mean the same
What is the opposite of day?|night|morning|sun|Day and night take turns
Which word means almost the same as begin?|start|stop|finish|To begin is to start
What is the opposite of empty?|full|open|clean|A cup is empty or full
Which word means almost the same as quick?|fast|slow|late|Quick and fast mean the same
What is the opposite of brave?|scared|strong|kind|A brave knight is not scared. Almost
Which word means almost the same as shout?|yell|whisper|listen|To yell is to shout. The neighbors know both
What is the opposite of noisy?|quiet|loud|busy|Noisy and quiet are opposites. A parrot and a fish
Which word means almost the same as scared?|afraid|brave|sleepy|Scared and afraid mean the same
What is the opposite of remember?|forget|think|know|What we do not remember, we forget. Like the umbrella
Which word means almost the same as clever?|smart|silly|lazy|Clever and smart mean the same
What is the opposite of the first?|the last|the second|the best|The first and the last stand at two ends of a line
Which word means almost the same as present?|gift|box|party|A gift is a present
What is the opposite of the word above?|below|over|near|The sky is above, the ground is below
Which word means almost the same as tired?|sleepy|hungry|angry|A tired owl is a sleepy owl
What is the opposite of arrive?|leave|come|wait|A train arrives, and then it leaves
Which word means a big, big storm with wind that spins?|tornado|puddle|rainbow|A tornado spins like a giant top
What is the opposite of deep?|shallow|wide|wet|In shallow water even a duck can stand
Which word means almost the same as enormous?|gigantic|little|narrow|Enormous and gigantic mean very, very big
Bat can fly, and a bat can hit a ball. What is it?|one word with two meanings|two opposites|a mistake|One word can have two meanings`);
const SENT = rows(`Which sentence is written correctly?|The cat is asleep.|the cat is asleep.|The cat is asleep|A sentence starts with a capital letter and ends with a mark
Find the action word: The owl flies at night.|flies|owl|night|What does the owl do? It flies
Who or what is this sentence about: The dragon ate soup.|the dragon|ate|soup|The sentence tells us about the dragon
Which word needs a capital letter?|london|city|river|London is a name, so it needs a capital letter
Find the naming word: The mouse runs fast.|mouse|runs|fast|Mouse is a noun. It names an animal
Which sentence is a question?|Where is my hat?|I lost my hat.|What a hat!|A question asks and ends with a question mark
Find the describing word: A tiny ant sings.|tiny|ant|sings|What is the ant like? Tiny
Which word needs a capital letter?|monday|day|week|Days of the week start with a capital letter
Which sentence is written correctly?|My dog and I like bones.|My dog and i like bones.|my dog and I like bones.|The word I is always a capital letter. Very proud
Find the action word: The wizard lost his hat.|lost|wizard|hat|What did the wizard do? He lost his hat
What is the short form of do not?|don't|dont|do'nt|The apostrophe stands where the letter O is missing
Which one is not a sentence?|the green old|Birds sing.|I am here.|A sentence must tell a whole idea
Which sentence is written correctly?|I like apples, pears and plums.|I like, apples pears and plums.|I like apples pears, and, plums.|A comma goes between the things in a list
What is the short form of it is?|it's|its|its'|The apostrophe stands where the letter I is missing
Whose ball is it: This is Tom's ball.|Tom's|the ball's|nobody's|An apostrophe and S show who owns it
Find the describing word: The giant has a red sock.|red|giant|sock|What is the sock like? Red
Which word joins two parts: I was tired, but I danced.|but|was|danced|BUT is a joining word
What is the short form of I am?|I'm|Im|Iam|The apostrophe stands where the letter A is missing`);
const MARK = rows(`Where is my sock|?
The cat sleeps on the sofa|.
Hooray, we won|!
What time is it|?
I have two sisters|.
Watch out, a dragon|!
Who ate my cake|?
Snow falls in winter|.
How old are you|?
What a huge pumpkin|!
The bus is yellow|.
Why do owls sleep in the day|?`);
const sent = s => { if (s < 3 || Math.random() < .3) { const r = deal(MARK); return { q: `${r[0]} ${GAP}`, text: 1, a: r[1], opts: ['.', '?', '!'], say: ['Which mark goes at the end?', r[0] + r[1]], why: { '?': 'It asks, so we need a question mark. It looks like a curious ear.', '!': 'Strong feelings need an exclamation mark. It shouts standing up.', '.': 'It calmly tells us something, so we need a period, also called a full stop. It loves silence.' }[r[1]] }; } return quiz(SENT, 6, 3)(s); };
const TALES = rows(`Who wanted to blow down the houses of the three little pigs?|a wolf|a fox|a bear|The wolf huffed and puffed. The brick house did not care
Who left a glass slipper at the ball?|Cinderella|Snow White|Rapunzel|Cinderella ran away at midnight
What grew when Pinocchio told a lie?|his nose|his ears|his feet|His nose grew longer and longer
An apple a day keeps…|the doctor away|the worm away|the teacher away|An apple a day keeps the doctor away
How many dwarfs did Snow White meet?|seven|three|ten|Seven dwarfs and seven little beds
Who slept in the smallest bed of the three bears?|Goldilocks|Cinderella|Gretel|Goldilocks also ate the porridge
Better late…|than never|than early|than lazy|Better late than never
What did Jack climb to reach the giant?|a beanstalk|a ladder|a rope|It grew from magic beans
Who won the race, the hare or the tortoise?|the tortoise|the hare|nobody|The hare fell asleep. Slow and steady wins the race
The early bird…|catches the worm|drinks the tea|misses the bus|The early bird catches the worm
Who wrote The Snow Queen?|Hans Christian Andersen|Lewis Carroll|the Brothers Grimm|Hans Christian Andersen lived in Denmark
Who wrote about Alice in Wonderland?|Lewis Carroll|Hans Christian Andersen|Aesop|Alice fell down a rabbit hole
The snow was like a blanket: what is it?|a simile|a rhyme|a riddle|A simile compares things with the word LIKE or AS
Which word rhymes with cat?|hat|dog|cup|Cat and hat end with the same sound
What do we call a short story with a lesson, often about animals?|a fable|a poem|a recipe|Aesop told many fables
Two heads are better…|than one|than none|than hats|Two heads are better than one
Which word rhymes with moon?|spoon|star|man|Moon and spoon end with the same sound
Who became a beautiful swan?|the ugly duckling|the little mermaid|the frog prince|He was never a duck
What do we call the person who writes books?|an author|a baker|a pilot|An author writes, an illustrator draws
The wind sings and cries: what is it?|personification|a simile|a rhyme|The wind acts like a person
Practice makes…|perfect|pancakes|noise|Practice makes perfect
Who tried to trick Hansel and Gretel with a sweet house?|a witch|a giant|a wolf|The house was made of bread, cake and sugar
A book with true facts is called…|nonfiction|a fairy tale|a fable|Fiction is made up, nonfiction is true
Look before…|you leap|you eat|you sleep|Look before you leap
Which word rhymes with light?|night|lamp|late|Light and night end with the same sound
Who wrote down the tale of Rapunzel?|the Brothers Grimm|Lewis Carroll|Aesop|The brothers were called Jacob and Wilhelm`);
const GRAM = rows(`There ___ a book on the desk.|is|are|am|One thing: there is
There ___ three pens.|are|is|am|Many things: there are
I ate ___ apple.|an|a|two|AN stands before a vowel sound
She has ___ dog.|a|an|many|A stands before a consonant sound
One cat, two…|cats|cat|cates|We add S for more than one
I ___ running.|am|is|are|We say: I am
One fox, two…|foxes|foxs|fox|After X we add ES
Yesterday I ___ football.|played|play|plays|ED shows that it already happened
One mouse, two…|mice|mouses|mousees|Mouse is a rebel: one mouse, two mice
They ___ playing.|are|is|am|We say: they are
A horse is ___ than a dog.|bigger|big|biggest|When we compare two, we add ER
One child, two…|children|childs|childrens|Child is special: one child, two children
Yesterday we ___ to the zoo.|went|goed|go|Go is special: today I go, yesterday I went
This is Ann. ___ is my friend.|She|He|It|We say SHE about a girl
One tooth, two…|teeth|tooths|teeths|Tooth is special: one tooth, two teeth
Everest is the ___ mountain on Earth.|highest|higher|high|EST means the most
He ___ a big fish yesterday.|caught|catched|catch|Catch is special: today I catch, yesterday I caught
One baby, two…|babies|babys|babyes|Y turns into IES
Is it ___ umbrella?|your|you're|you|YOUR shows who owns it
The birds are in ___ nest.|their|there|they're|THEIR shows who owns it
One leaf, two…|leaves|leafs|leafes|F turns into VES
My brother ___ milk every day.|drinks|drink|drinking|He, she or it needs S
We ___ happy yesterday.|were|was|are|We say: we were
I have two hands ___ ten fingers.|and|but|or|AND joins things together`);
const FIRST = L('sun cat dog fish moon bed pig hat lion rabbit monkey tiger nose apple egg octopus umbrella igloo wolf garden house robot lemon pumpkin drum net'), first = s => { const w = open(FIRST, s, 8, 3), a = w[0], o = shuffle([...'bcdfghlmnprstwaeiou'].filter(x => !w.includes(x))).slice(0, s < 5 ? 1 : 2); return { q: GAP + w.slice(1), a, opts: shuffle([a, ...o]), word: w, say: ['What letter does this word start with?', w + '.'], why: `<b>${a.toUpperCase()}</b>, ${w}.` }; };
const WORLD = rows(`What is alive?|a mushroom|a stone|snow|Living things grow, eat and breathe. A stone just lies there
What did people make?|a pencil|a rainbow|a stream|Nature made the rainbow and the stream. No instructions needed
Who has six legs?|insects|birds|fish|All insects have six legs. Three pairs of slippers
Who is covered with feathers?|birds|fish|insects|Only birds have feathers. And pillows, but those are borrowed
Which animal is wild?|a moose|a cow|a dog|A moose lives in the forest by itself. It needs no sofa
Which tree has needles?|a fir|a birch|a maple|A fir has needles instead of flat leaves. Hugging it tickles
What measures temperature?|a thermometer|a ruler|a compass|A thermometer shows degrees. It tickles under your arm
What helps us find north?|a compass|a thermometer|a clock|A compass needle points north. Very stubborn
Where does the sun rise?|in the east|in the west|in the north|The sun rises in the east and sets in the west
What is opposite to north?|south|west|east|North and south look different ways. But they do not argue
Which star is closest to the Earth?|the Sun|the North Star|the Moon|The Sun is a star, and the Moon is not. The Moon is not offended
What does the Earth travel around?|the Sun|the Moon|Mars|A full circle takes a year. And nobody gets dizzy
What travels around the Earth?|the Moon|the Sun|Mars|The Moon follows the Earth like a tail
What is a globe?|a model of the Earth|a model of the Sun|a city map|A globe is a small Earth. You may spin it
Which is the coldest continent?|Antarctica|Africa|Australia|Antarctica is covered with ice. Penguins approve
Where do kangaroos live?|in Australia|in Africa|in Antarctica|Kangaroos live in Australia and on islands nearby
Where do polar bears live?|in the Arctic|in Antarctica|in Africa|Polar bears live in the north, penguins in the south. Too far to visit
Which is the largest ocean?|the Pacific|the Atlantic|the Indian|The Pacific Ocean is the largest and the deepest
What is paper made of?|wood|sand|clay|Save paper and you save trees
What is glass made of?|sand|wood|wool|Sand melts in a very hot oven
What is made from milk?|cheese|bread|sugar|Also butter, yogurt and cream. Thank you, cow
What pumps blood around the body?|the heart|the lungs|the stomach|The heart works day and night. No holidays
What helps us breathe?|the lungs|the stomach|the heart|The lungs fill with air like two balloons
What do we call the start of a river?|the source|the mouth|the bank|A river begins at its source. Tiny, but already running
What do we call the place where a river meets the sea?|the mouth|the source|the bank|At its mouth the river says hello to the sea
Where is the water salty?|in the sea|in a river|in a stream|Sea water is salty, river water is fresh
What do plants need to grow?|light and water|music and cake|snow and ice|Plants make their food from light, water and air
What is a baby frog called?|a tadpole|a puppy|a chick|A tadpole has a tail and no legs yet
How many legs does a spider have?|8|6|10|Spiders have eight legs, so they are not insects
Which planet is known for its rings?|Saturn|Mars|Venus|The rings are made of ice and rock
What does a caterpillar turn into?|a butterfly|a spider|a bird|First it hides in a chrysalis. Then, surprise
Which sense do we use with our ears?|hearing|smell|taste|Ears hear, the nose smells, the tongue tastes
Money that we keep for the future is called…|savings|change|price|Savings are kept for something important. The piggy bank gets fat
How many hours are there in a day?|24|12|60|Day and night together
What happens to water at zero degrees Celsius?|it freezes|it boils|it disappears|Water turns into ice at zero degrees Celsius`);
const CAP = rows(`France|Paris
Italy|Rome
Japan|Tokyo
the United Kingdom|London
Spain|Madrid
China|Beijing
Germany|Berlin
Greece|Athens
Egypt|Cairo
the USA|Washington, D.C.
Canada|Ottawa
Ireland|Dublin
Poland|Warsaw
Russia|Moscow
India|New Delhi
Turkey|Ankara
Mexico|Mexico City
Norway|Oslo
Sweden|Stockholm
Finland|Helsinki
Austria|Vienna
Portugal|Lisbon
Argentina|Buenos Aires
Australia|Canberra
Brazil|Brasilia
New Zealand|Wellington
Kenya|Nairobi
Hungary|Budapest
Cuba|Havana
Vietnam|Hanoi`), PLACE = rows(`Where is the Eiffel Tower?|in Paris|in London|in Rome|Paris is the capital of France. It smells of croissants
Where are the pyramids of the pharaohs?|in Egypt|in Italy|in Spain|Egypt is in Africa. A camel confirmed it
Where was the Great Wall built?|in China|in Japan|in India|It is thousands of kilometers long. Bring good shoes
Where is Big Ben?|in London|in Berlin|in Madrid|London is the capital of the United Kingdom. Bong, time for tea
Where is the Colosseum?|in Rome|in Athens|in Paris|Rome is the capital of Italy
Where is the Statue of Liberty?|in New York|in Toronto|in Sydney|She holds a torch and never gets tired
Where is the Taj Mahal?|in India|in China|in Egypt|It is a palace of white marble
Which country is the largest?|Russia|China|Canada|Russia lies in Europe and in Asia
Where is the Sahara Desert?|in Africa|in Europe|in Australia|It is the largest hot desert in the world
Which country looks like a boot on the map?|Italy|Norway|Brazil|The second boot has not been found`);
const geo = s => { if (Math.random() < .3) return quiz(PLACE, 10)(s); const P = shuffle(CAP.slice(0, Math.min(CAP.length, 6 + s * 3))).slice(0, 3), [c, t] = P[0], up = x => x[0].toUpperCase() + x.slice(1), why = `${t} is the capital of ${c}.`; return Math.random() < .6 ? { q: `What is the capital of ${c}?`, text: 1, a: t, opts: shuffle(P.map(x => x[1])), why } : { q: `${t} is the capital of which country?`, text: 1, a: up(c), opts: shuffle(P.map(x => up(x[0]))), why }; };
const up = s => s.toUpperCase(), many = c => c.a.length > 1;
export const DUEL_EN = {
  zhi: { name: 'SH, CH and TH', sub: 'two letters, one sound', gen: spelled(DIGRAPH, c => `Two letters make one sound: <b>${c.word}</b>. We write ${up(c.a)}.`) },
  chk: { name: 'K or CK', sub: 'duck and milk', gen: spelled(CK, c => many(c) ? `The vowel is short and stands right before, so we write CK: <b>${c.word}</b>.` : `After a consonant or two vowels one K is enough: <b>${c.word}</b>.`) },
  vowel: { name: 'Vowel teams', sub: 'rain, tree, boat', gen: spelled(TEAM, c => `Remember the vowel team: <b>${c.word}</b>. We write ${up(c.a)}.`) },
  pair: { name: 'Silent letters', sub: 'knife, lamb, ghost', gen: spelled(SILENT, c => `Shh! A silent letter is hiding here: <b>${c.word}</b>. We write ${up(c.a)}.`) },
  soft: { name: 'Magic E', sub: 'cap or cape', gen: magic },
  dbl: { name: 'Double letters', sub: 'one or two', gen: spelled(TWIN, c => many(c) ? `Remember: <b>${c.word}</b> has a double ${up(c.a[0])}. One would be bored.` : `Remember: <b>${c.word}</b> has only one ${up(c.a)}.`, 9, 4) },
  voc: { name: 'Tricky words', sub: 'learn them by heart', gen: spelled(TRICKY, c => `A tricky word, learn it by heart: <b>${c.word}</b>. Keep it in the pocket of your head.`) },
  syl: { name: 'Syllables', sub: 'count and split', gen: syl }, root: { name: 'Word parts', sub: 'root, prefix, suffix', gen: quiz(ROOT, 7) }, sense: { name: 'Synonyms and opposites', sub: 'what words mean', gen: quiz(SENSE) }, sent: { name: 'Sentences', sub: 'capital letters and marks', gen: sent },
  world: { name: 'The world around us', sub: 'nature, people, space', gen: quiz(WORLD, 10, 4) }, geo: { name: 'Countries and capitals', sub: 'all around the world', gen: geo }, books: { name: 'Tales and proverbs', sub: 'stories, rhymes, sayings', gen: quiz(TALES) }, eng: { name: 'Grammar', sub: 'is, are, a, an and more', gen: quiz(GRAM) }, first: { name: 'First letter', sub: 'listen to the word', gen: first },
};

// ——— Лабиринт: пропуск в последнем слове предложения
const TEAMS = { bp: ['ee', 'ea'], dt: ['ai', 'ay'], zs: ['oa', 'ow'], gk: ['c', 'k'], vf: ['f', 'ph'], zhsh: ['sh', 'ch'] };
const RULE = { ee: w => `Remember: <b>${w}</b> has a double E`, ea: w => `Remember: <b>${w}</b> has EA`, ai: w => `AI hides in the middle of a word: <b>${w}</b>`, ay: w => `AY stands at the end of a word: <b>${w}</b>`, oa: w => `OA hides in the middle of a word: <b>${w}</b>`, ow: w => `OW stands at the end of a word: <b>${w}</b>`, c: w => `Before A, O, U and consonants we write C: <b>${w}</b>`, k: w => `Before E and I we write K: <b>${w}</b>`, f: w => `Most words have a simple F: <b>${w}</b>`, ph: w => `Some words write F as PH: <b>${w}</b>`, sh: w => `Quiet as a hush, we write SH: <b>${w}</b>`, ch: w => `It sneezes like a choo-choo train, we write CH: <b>${w}</b>` };
const LINES = Object.fromEntries(Object.entries({
  bp: `A giant sat down to rest under a tiny tr{ee}
The wizard's hat turned gr{ee}n
The mouse built a castle out of ch{ee}se
Three penguins danced down the str{ee}t
The dragon snores in his sl{ee}p
The crown was too big for the qu{ee}n
A ladybug fell off her own kn{ee}
The robot can count only to thr{ee}
The snail won because of his sp{ee}d
Honey was stolen by a b{ee}
The caterpillar ordered soup from a l{ea}f
The ghost was scared by its own dr{ea}m
A penguin put mustard on ice cr{ea}m
The parrot corrected the t{ea}cher
The goat drank my t{ea}
The dentist was afraid of the crocodile's t{ee}th
A crab lost his flip-flops on the b{ea}ch
The hippo never gets lost at s{ea}
Grandma's soup makes even spoons scr{ea}m
The elephant forgot his p{ea}nut`,
  dt: `The frog sang loudest in the r{ai}n
The cow missed the morning tr{ai}n
A race was won by a sn{ai}l
The peacock cannot find his t{ai}l
The cat got covered in p{ai}nt
The mermaid spent an hour on her br{ai}d
The knight fixed his armor with a n{ai}l
The pirate forgot to raise the s{ai}l
The spider was stuck in the dr{ai}n
The postman was chased by his own m{ai}l
The horse left a hat in the h{ay}
Even the robot wants to pl{ay}
A duck asked me the w{ay}
Our snowman went on holid{ay}
The dragon blew out candles on his birthd{ay}
My sock ran aw{ay}
The clouds went home and left the sky all gr{ay}
The donkey carried breakfast on a tr{ay}
The kitten slept through the whole d{ay}
Nobody told the parrot what to s{ay}`,
  zs: `Seven frogs fit into one b{oa}t
The bear slipped on the s{oa}p
The bookworm met a c{oa}t
The knight rode to the castle on a g{oa}t
A hedgehog was crossing the r{oa}d
The wizard burned the t{oa}st
The prince turned back into a t{oa}d
The team was scolded by the c{oa}ch
Too much porridge is a heavy l{oa}d
The lion had a sore thr{oa}t
The polar bear got lost in the sn{ow}
The firefly turned on his gl{ow}
The turtle says he is not sl{ow}
A sheep looked out of the wind{ow}
The ghost was afraid of his own shad{ow}
The hen dreamed on a feather pill{ow}
A pot of jam waits at the end of the rainb{ow}
The banana was proud to be yell{ow}
The scarecrow made friends with a cr{ow}
The garden asked for time to gr{ow}`,
  gk: `The mouse is not afraid of the {c}at
The princess baked a blue {c}ake
The wind stole my {c}ap
The camel put on a warm {c}oat
The tea ran away from the {c}up
Grass is the favorite dish of every {c}ow
The rabbit traded his hat for a {c}arrot
The sheep was mistaken for a {c}loud
The bee cannot get into her winter {c}lothes
The pirate drew a mustache on the {c}lock
The crown was sat on by the {k}ing
The dog tangled the string of the {k}ite
The yarn was won by the {k}itten
The wizard cooks boots in the {k}itchen
The treasure chest has lost its {k}ey
The frog blushed after a {k}iss
The door was opened by one {k}ick
Even a dragon can be {k}ind
The soup was so good that he drank the {k}ettle
A baby rides in the pocket of the {k}angaroo`,
  vf: `The cat signed a peace treaty with the {f}ish
The henhouse is guarded by a {f}ox
The prince was once a {f}rog
The snowman is afraid of {f}ire
The giant tickled his own {f}oot
The bee drinks tea in a {f}lower
The spider made friends with a {f}ly
The pig is now a {f}armer
A penguin waved a tiny {f}lag
The owl lost her best {f}eather
The hippo learned to swim like a dol{ph}in
The smallest car was bought by an ele{ph}ant
The monkey called the banana on the {ph}one
The ghost never shows up in a {ph}oto
The parrot knows the whole al{ph}abet
The skeleton plays the xylo{ph}one
The mouse won a golden tro{ph}y
The knight blushed in the {ph}otograph
The wolf sang into the micro{ph}one
The lost sock was cried over by its ne{ph}ew`,
  zhsh: `The cat ordered a boiled fi{sh}
The captain could not find his {sh}ip
The snail lives in a rented {sh}ell
The giant took a very long {sh}ower
The wolf was counting {sh}eep
The hedgehog borrowed my bru{sh}
The dentist is feared by the {sh}ark
The frog jumped with a loud spla{sh}
The rain fell from a tiny mu{sh}room
The octopus has eight left {sh}oes
The spaghetti ran away from lun{ch}
The mouse wrote a poem about {ch}eese
The owl fell asleep on a bran{ch}
The bear climbed out of the {ch}imney
The dragon sneezed on the sandwi{ch}
The king was too big for his {ch}air
The worm rented a room in a pea{ch}
The egg was kept warm by a {ch}icken
The broom was parked by a wit{ch}
The moon looks like a slice of {ch}eddar`,
}).map(([k, t]) => [k, t.split('\n').map(r => { const [, pre, a, post] = r.match(/^(.*)\{(\w+)\}(.*)$/), i = pre.lastIndexOf(' ') + 1; return { lead: pre.slice(0, i), w0: pre.slice(i), a, post, word: pre.slice(i) + a + post, full: pre + a + post }; })]));
const last = [], arch = (k, s) => { const P = TEAMS[k], two = last.length > 1 && last.at(-1) === last.at(-2), i = two ? 1 - last.at(-1) : int(0, 1), a = P[i]; last.push(i); if (last.length > 4) last.shift(); const A = LINES[k].filter(x => x.a === a), x = A[bag('en' + k + a, Math.min(A.length, 5 + s))] ?? A[0], why = RULE[a](x.word) + '.'; return { q: `${x.lead}<b>${x.w0}${GAP}${x.post}</b>`, a, opts: shuffle([...P]), word: x.word, full: x.full, check: null, say: [x.full + '.'], why, whySay: [why.replace(/<\/?b>/g, '')] }; };
const SOUND = { bp: ['banana balloon butterfly book', 'penguin pizza pumpkin puppy'], dt: ['dragon dinosaur doctor donkey', 'tiger turtle tomato table'], vf: ['fish fox frog flower', 'volcano violin vampire village'], gk: ['garden guitar ghost goose', 'kangaroo kite king kitten'], zs: ['snake spider sock sandwich', 'zebra zoo zipper zero'], mn: ['monkey mouse milk mushroom', 'nest nose ninja number'] };
const SOUNDS = Object.values(SOUND).flatMap(p => p.flatMap(t => t.split(' ').map(w => ({ w, o: p.map(x => x[0]) }))));
const sound = () => { const { w, o } = SOUNDS[bag('kid en', SOUNDS.length)]; return { q: GAP + w.slice(1), a: w[0], opts: shuffle([...o]), word: w, full: w, say: ['What letter does this word start with?', w + '.'], why: `<b>${up(w[0])}</b>, ${w}.` }; };
const gate = k => s => arch(k, s);
export const MAZE_EN = { bp: { name: 'EE or EA', sub: 'tree and leaf', gen: gate('bp') }, dt: { name: 'AI or AY', sub: 'rain and play', gen: gate('dt') }, zs: { name: 'OA or OW', sub: 'boat and snow', gen: gate('zs') }, gk: { name: 'C or K', sub: 'cat and king', gen: gate('gk') }, vf: { name: 'F or PH', sub: 'fox and phone', gen: gate('vf') }, zhsh: { name: 'SH or CH', sub: 'ship and cheese', gen: gate('zhsh') }, mix: { name: 'All together', sub: 'every pair of letters', gen: s => arch(pick(Object.keys(TEAMS)), s) }, abc: { name: 'First sound', sub: 'listen and choose', gen: sound } };

// ——— Письмо пером
const ABC = 'abcdefghijklmnopqrstuvwxyz', LIKE = { a: 'eu', e: 'ai', i: 'ey', o: 'ua', u: 'oa', b: 'dp', d: 'bt', p: 'bq', t: 'd', c: 'ks', k: 'c', g: 'j', j: 'g', f: 'v', v: 'fw', w: 'v', m: 'n', n: 'm', s: 'cz', z: 's', x: 'k', y: 'i', l: 'r', r: 'l', h: 'n', q: 'k' };
const keys = (w, n) => { const K = new Set(w); for (const c of shuffle([...w])) for (const x of LIKE[c]) if (K.size < n) K.add(x); for (const x of shuffle([...'aeiotnsrlmdch'])) if (K.size < n) K.add(x); return [...ABC].filter(c => K.has(c)); }, code = w => [...w].map(c => c.charCodeAt(0)).join('');
const write = id => { const T = DUEL_EN[id]; return { name: T.name, sub: 'listen and write', gen: s => { let t; do t = T.gen(s); while (/[^a-z]/.test(t.word) || t.word.length > 11); const w = t.word; return { q: `${t.hint || 'Listen and write the word'}<small data-n="${code(w)}">${t.hint ? 'listen and write' : ''}</small>`, say: t.hint ? [w, t.hint] : [w], word: w, a: w, keys: s < 5 ? keys(w, 12) : [...ABC], why: t.why }; } }; };
const easy = B => s => { const w = deal(B, Math.min(B.length, 7 + s * 2)); return { q: `Write the word<small data-n="${code(w)}"></small>`, say: [w], word: w, a: w, keys: keys(w, s < 4 ? new Set(w).size + 1 : 7), why: `Say every sound slowly: <b>${[...w].join('-')}</b>` }; };
export const QUILL_EN = { ...Object.fromEntries(['voc', 'vowel', 'pair', 'zhi', 'chk', 'soft', 'dbl'].map(id => [id, write(id)])), k3: { name: 'Words with three letters', sub: 'write what you hear', gen: easy(L('cat dog sun hat bed pig fox cup bus map net jam log pen ten bug')) }, k4: { name: 'Words with four letters', sub: 'a little longer', gen: easy(L('frog milk nest hand lamp drum flag plum crab sand tent belt wind gift swim jump')) } };

// ——— Бег и гонка
const has = s => () => pick([...s]), kid = (c, no) => ({ q: `Collect the letter ${c}!`, say: `Collect the letter ${c}!`, ok: () => c, no: has(no) });
export const RUSH_EN = { 0: { q: 'Collect the vowels!', ok: has('AEIOU'), no: has('BCDFGHKLMNPRST') }, 1: { q: 'Collect the consonants!', ok: has('BCDFGHKLMNPRST'), no: has('AEIOU') }, 2: { q: 'Collect the letters before H!', ok: has('ABCDEFG'), no: has('MNPQRSTUVW') }, 3: { q: 'Collect the letters after R!', ok: has('STUVWXYZ'), no: has('ABCDEFGHKL') }, 8: kid('A', 'OMSLDN'), 9: kid('M', 'ATPSLK'), 10: kid('O', 'ALKSTE') };

// ——— Озеро факелов
export const ABC_EN = [...up(ABC)], WORDS_EN = L('ant bear cat dog egg fish goat hat ice jam king lion moon nest owl pig queen rain sun tree under van wolf yard zebra apple bread cloud duck elbow flag green house ink juice kite lemon mouse nose orange paper quiet robot snake tiger uncle violin water yellow zero brush candle dragon fruit ghost honey island jungle ladder magic night onion pencil rabbit silver train window');
export const SAY_EN = rows(`An apple|a day|keeps|the doctor|away
The early|bird|catches|the worm
Better|late|than|never
Two heads|are|better|than one
Don't|judge|a book|by its|cover
Look|before|you|leap
Actions|speak|louder|than words
Don't put|all your eggs|in|one basket
A friend|in need|is|a friend indeed
Rome|wasn't|built|in a day
Many hands|make|light|work
Where there's|a will,|there's|a way`), PHR_EN = rows(`The clever|fox|hid|behind|the tree
A tiny|mouse|ate|the whole|cheese
My sister|is reading|a funny|book
The old|wizard|lost|his|hat
Penguins|cannot|fly,|but they|swim well
We|built|a huge|snowman
A green|frog|jumped|into|the pond
Bees|make|honey|from|flowers
The brave|knight|fed|the hungry|dragon
Seven|ducks|crossed|the busy|street`);

// ——— Битва: буква после черты = правило
export const CUT_EN = rows(`sun-set|c
rain-bow|c
foot-ball|c
cow-boy|c
snow-man|c
cup-cake|c
star-fish|c
pop-corn|c
bed-room|c
tooth-brush|c
rab-bit|d
kit-ten|d
but-ter|d
hap-py|d
yel-low|d
sum-mer|d
bal-loon|d
par-rot|d
let-ter|d
cher-ry|d
pen-cil|v
win-dow|v
bas-ket|v
nap-kin|v
mon-ster|v
gar-den|v
pic-nic|v
mag-net|v
doc-tor|v
ham-ster|v
play-ing|e
jump-ing|e
teach-er|e
farm-er|e
help-ful|e
un-lock|e
re-play|e
slow-ly|e
kind-ness|e
un-pack|e
but-ter-fly|m
grass-hop-per|m
fan-tas-tic|m
re-mem-ber|m
hos-pi-tal|m
bas-ket-ball|m
won-der-ful|m
oc-to-pus|m
car-pen-ter|m
po-ta-to|m
cat|1
sheep|1
frog|1
train|1
school|1
bread|1
cloud|1
night|1
about|o
again|o
open|o
over|o`), LAW_EN = { c: 'Two words live in one. Split between them', d: 'Twin letters stand on different lines', v: 'Two consonants in the middle go different ways', e: 'Split the word where the prefix or the suffix is glued on', m: 'Every syllable has its own vowel sound. Split between syllables', o: 'One letter never stays on a line alone, it gets sad. This word is not split', 1: 'The word has one syllable. It stays whole, like a watermelon' };
export const PART_EN = rows(`[farm]er|farm, farmer, farming
[teach]er|teach, teacher, teaching
[help]ful|help, helper, helpful
[rain]y|rain, rainy, rainbow
[sing]er|sing, singer, singing
[slow]ly|slow, slower, slowly
[wind]y|wind, windy, windmill
[friend]ly|friend, friendly, friendship
[paint]er|paint, painter, painting
[care]ful|care, careful, careless
[kind]ness|kind, kindly, kindness
[care]less|care, careful, careless
[friend]ship|friend, friendly, friendship
[fear]less|fear, fearful, fearless
[jump]_ing|jump, jumper, jumping|jump, jumps, jumped, jumping
[play]_ed|play, player, played|play, plays, played, playing
[cat]_s|cat, cats, catlike|cat, cats
[box]_es|box, boxes, boxer|box, boxes
[tall]_er|tall, taller, tallest|tall, taller, tallest
[dog]_s|dog, dogs, doghouse|dog, dogs
[walk]_ed|walk, walker, walked|walk, walks, walked, walking
[fast]_est|fast, faster, fastest|fast, faster, fastest
[look]_ing|look, looking, outlook|look, looks, looked, looking
[fox]_es|fox, foxes, foxy|fox, foxes
[cold]_er|cold, colder, coldly|cold, colder, coldest
[long]_est|long, longer, longest|long, longer, longest
[quick]_er|quick, quicker, quickly|quick, quicker, quickest
[paint]er_s|paint, painter, painting|painter, painters
[teach]er_s|teach, teacher, teaching|teacher, teachers
[sing]er_s|sing, singer, singing|singer, singers
[help]er_s|help, helper, helpful|helper, helpers
[build]ing_s|build, builder, building|building, buildings
[farm]er_s|farm, farmer, farming|farmer, farmers
[friend]ship_s|friend, friendly, friendship|friendship, friendships
un>[lock]|lock, locker, unlock
re>[play]|play, player, replay
un>[kind]|kind, kindness, unkind
re>[fill]|fill, filling, refill
dis>[like]|like, liked, dislike
re>[write]|write, writer, rewrite
un>[happy]|happy, unhappy, happily
un>[help]ful|help, helpful, unhelpful
mis>[spell]|spell, spelling, misspell
un>[friend]ly|friend, friendly, unfriendly
dis>[appear]|appear, disappear, reappear
un>[pack]_ed|pack, unpack, package|unpack, unpacks, unpacked
re>[play]_ed|play, player, replay|replay, replays, replayed
dis>[agree]ment|agree, disagree, agreement`), ASK_EN = { к: ['root', 'The whole family shares one root. Like Grandma\'s nose!', 1], о: ['ending', 'The ending changes. What a wiggly tail!', 2], п: ['prefix', 'A prefix stands before the root. It jumps the queue!'], с: ['suffix', 'A suffix stands right after the root. Like a sausage in a bun!'] };
export const NEAR_EN = { A: 'VH', O: 'QC', M: 'NW', S: 'ZG', T: 'IL', E: 'FB', B: 'RP', N: 'MH', I: 'LT', R: 'PB', L: 'IJ', D: 'OP', P: 'RB', C: 'GO', U: 'VJ', K: 'XH', H: 'NK', G: 'CQ', F: 'EP', J: 'IL', W: 'MV', V: 'UY', Y: 'VX', Z: 'SN', X: 'KY', Q: 'OG' };

// ——— Погоня: трудные буквы в скобках
export const SPELL_EN = rows(`r{ai}n|It falls from clouds and loves umbrellas
b{oa}t|It floats but never learned to swim
m{oo}n|A night lamp in the sky
tr{ee}|Birds live in it for free
fi{sh}|It swims and says nothing
{sh}ip|Big, made of iron, and still it floats
du{ck}|It quacks and walks like a grandpa
ca{k}e|Candles stand on it once a year
sn{ow}|White, cold, perfect for a snowball
st{a}r|It twinkles at night
b{ir}d|It has wings and wakes you up early
fr{o}g|Green, hops and catches flies
l{ea}f|It falls from a tree in autumn
cl{ou}d|A fluffy sheep in the sky
c{ow}|It gives milk and says moo
k{i}te|It flies on a string
n{o}se|It sits in the middle of your face
ti{g}er|A big striped cat
b{ea}r|Big, furry, sleeps all winter
app{le}|It grows on a tree and crunches
wat{er}|Fish live in it, kids splash in it
t{ea}cher|Sees everything, even from behind
mon{k}ey|It eats bananas and makes faces
p{e}ncil|It draws and is afraid of sharpeners
ra{bb}it|Long ears, loves carrots
ca{rr}ot|Orange, the nose of a snowman
fl{ow}er|Bees drink tea in it
wind{ow}|A glass hole in the wall
h{ou}se|It has walls, a roof and a cat
sch{oo}l|Lessons live here
ki{tt}en|A baby cat with a loud purr
pu{pp}y|A baby dog that chews slippers
g{ar}den|Roses and cabbages live here
wint{er}|The season of snowmen
spr{i}ng|The season when everything wakes up
aut{u}mn|The season of falling leaves
su{mm}er|The hottest season of the year
rob{o}t|Made of iron, never asks for lunch
doct{or}|Looks down your throat and says aah
b{a}nana|Yellow and bent, monkeys adore it
or{a}nge|A round fruit that wears its own color
cas{t}le|A king lives here with his dragon
br{ea}kfast|The first meal of the day
clo{ck}|It ticks and never takes a rest
ele{ph}ant|It has a trunk but no suitcase
bu{tt}erfly|It used to be a caterpillar
umbre{ll}a|It opens in the rain
bi{c}ycle|Two wheels and a bell
t{o}mato|Red, round, lives in ketchup
p{o}tato|It dreams of becoming fries
sandwi{ch}|Bread on top, bread below, lunch in between
dinos{au}r|Huge, ancient and long gone
comput{er}|It has a mouse that never squeaks
hosp{i}tal|Doctors and nurses work here
bir{th}day|The day you get one year older
choc{o}late|Sweet, brown, melts in your pocket
mount{ai}n|Very tall, wears a cap of snow
b{ea}ch|Sand, sea and lost flip-flops
fr{ie}nd|Always shares half a cookie
peng{u}in|A bird in a black tailcoat
squi{rr}el|Hides nuts and forgets where
gira{ff}e|It has the longest neck in the world
kangar{oo}|It carries a baby in its pocket
oct{o}pus|Eight arms and no gloves
pir{a}te|Sails the sea and looks for treasure
drag{o}n|It breathes fire and never needs matches
lib{r}ary|A house where books live
hol{i}day|School is closed, hooray
l{e}mon|Yellow and so sour that your face folds up
pum{p}kin|Orange, round, dresses up for Halloween`), SWAP_EN = { a: 'e', e: 'a', i: 'e', o: 'u', u: 'o', k: 'c', c: 'k', s: 'c', t: 'd', g: 'j', n: 'm', r: 'l', l: 'r', h: 'n', p: 'b', b: 'd', w: 'v', m: 'n', f: 'v' };
export const LETTERS_EN = [...'AOMSTEBNIRLDPCUKH'], SHORT_EN = L('cat dog sun hat bed pig cup bus map net fish frog star moon duck ship tree milk nest cake');

// ——— Прогулка: слово из букв и эхо
export const HUNT_EN = [L('cat dog sun owl moon fox snow ball star cake fish tree soup nose ship sled'), L('robin puppy horse frost city pencil notebook student teacher milk jacket rooster rabbit tiger bear parrot spider garden train apple berry weather carrot pumpkin shovel orange lemon wind dress boots skates picture road family table tomato school friend rainbow castle knight hero owlet dragon')];
export const ECHO_EN = [['SEA', 1], ['MOUN-TAIN', 2], ['O-CEAN', 2], ['BEACH', 1], ['WHALE', 1], ['CRAB', 1], ['TUR-TLE', 2], ['SEA-SHELL', 2], ['PALM', 1], ['AN-TAL-YA', 3], ['BOAT', 1], ['IS-LAND', 2], ['WA-TER-FALL', 3], ['BUT-TER-FLY', 3]];

// Комната и радио учат английским словам. Кто играет по-английски, тому перевод рядом со словом не нужен
const CYR = /[а-яё]/i, plain = s => s.replace(/<small>.*?<\/small>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/ ([.?!,])/g, '$1').trim();
export const native = list => { for (const t of list) { const gen = t.gen; t.gen = s => { const q = gen(s); if (S.lang !== 'en') return q;
  const text = plain(q.q), ru = CYR.test(text), o = { ...q, q: q.q.replace(/<small>(.*?)<\/small>/g, (m, x) => !ru || /^[а-яё]/.test(x) ? '' : m) };
  if (/ — [а-яё]/.test(q.why)) return { ...o, why: q.why.replace(/ — [а-яё -]+/gi, '') };
  if (/стрелка|Получится/.test(q.why) || / \S*<b>|^\S( \S)*: /.test(q.why) && ru && t.id === 'word') o.why = q.why.replace(/(<\/b>)[:,] [а-яё -]+/gi, '$1');
  else if (!ru) o.why = `Listen again: <b>${text.replace(/[.?!]$/, '')}</b>`; else return o;
  if (!ru && Array.isArray(q.say)) o.say = q.say.filter(x => !CYR.test(x)); o.whySay = t.id === 'word' ? [q.whySay[0]] : ru ? undefined : o.say; return o; }; } return list; };
