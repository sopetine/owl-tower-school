// Руки в Кубогорье: кирка, рюкзак с блоками, мастерская и сохранение построек. Правки мира лежат в P.cube.set парами [место, блок].
import { T, V3, rnd, pick } from './core/engine.js';
import { STAR, SMOKE, GLOW, LEAF } from './core/fx.js';
import { PERCH, near, nearZ, gap, gapZ } from './core/round.js';
import { sfx } from './core/sound.js';
import { P, save } from './core/save.js';
import { h, icon } from './core/ui.js';
import { BLOCKS, ID, SITE, VILLAGE, TEMPLE, block, cellOf, height, inside, placeOf, setBlock, stand, topAt } from './kubo.js';
export const bag = () => P.cube ??= { inv: { plank: 12, lamp: 2 }, set: [], tool: 0, boots: 0, orders: 0 };
export const TOOLS = [['Деревянная кирка', '#c89058'], ['Медная кирка', '#ff9a4a'], ['Звёздная кирка', '#8affea']];
// Рецепты: что нужно, что выйдет
export const RECIPES = [
  { id: 'plank', need: { log: 1 }, n: 4 }, { id: 'brick', need: { loam: 2, coal: 1 }, n: 3 }, { id: 'glass', need: { sand: 2, coal: 1 }, n: 3 }, { id: 'lamp', need: { glass: 1, coal: 1 }, n: 2 },
  { id: 'tool1', name: TOOLS[1][0], c: TOOLS[1][1], need: { log: 2, copper: 3 }, on: B => B.tool < 1, go: B => { B.tool = 1; }, about: 'Бьёт вдвое сильнее. Камни уже боятся' },
  { id: 'tool2', name: TOOLS[2][0], c: TOOLS[2][1], need: { copper: 3, star: 4 }, on: B => B.tool === 1, go: B => { B.tool = 2; }, about: 'Ломает сразу всё вокруг. Чихать осторожно' },
  { id: 'boots', name: 'Пружинные сапоги', c: '#ff9ac0', need: { wool: 3, copper: 2 }, on: B => !B.boots, go: B => { B.boots = 1; }, about: 'Прыжок на два блока. Буп!' }
];
// slot: -1 рука, 0 кирка, 1 стройка. brick = какой кубик ставим
let slot = -1, brick = 'plank', bar, Y0, owner; const hurt = new Map(), undo = new Map();
const tile = b => `<i class="cube" style="--a:${BLOCKS[b].top};--b:${BLOCKS[b].side}"></i>`, KINDS = ['plank', 'brick', 'rock', 'log', 'glass', 'lamp', 'wool', 'moss', 'leaf', 'coral', 'loam', 'sand', 'sugar', 'path', 'star', 'copper', 'coal'];
export const give = (id, n = 1) => { const I = bag().inv; I[id] = Math.min(999, (I[id] ?? 0) + n); draw(); };
export const take = (id, n) => { const I = bag().inv; if ((I[id] ?? 0) < n) return false; I[id] -= n; draw(); return true; };
// У каждого ребёнка свой мир: чужие правки снимаются, свои ставятся
export function settle() { if (owner === P) return; for (const [o, b] of undo) setBlock(...placeOf(o), b); undo.clear(); owner = P; for (const [o, b] of bag().set) { const was = setBlock(...placeOf(o), b); if (!undo.has(o)) undo.set(o, was); } }
function change(x, y, z, b) { const o = cellOf(x, y, z), was = setBlock(x, y, z, b), L = bag().set, i = L.findIndex(q => q[0] === o); if (!undo.has(o)) undo.set(o, was); if (i >= 0) L.splice(i, 1); if (undo.get(o) !== b) L.push([o, b]); if (L.length > 1500) { const [p, ] = L.shift(); setBlock(...placeOf(p), undo.get(p)); } return was; }
const steady = f => { const Y = Y0, a = PERCH.on ? PERCH.y : height(Y.pos.x, Y.pos.z); f(); stand(Y, Y.pos, a); };
// Блок, который ребёнок поставил сам: его можно убрать где угодно, но в рюкзак он не идёт, ведь кубики для стройки бесплатные
const mine = (x, y, z) => { const o = cellOf(x, y, z); return undo.has(o) && undo.get(o) !== block(x, y, z); };
const chips = (x, y, z, b, n = 16) => { const q = BLOCKS[b]; Y0.sparks.burst(V3(x, y - topAt(x, z), z), n, { color: [q.top, q.side, '#ffffff'], kind: b === ID.leaf || b === ID.coral ? LEAF : SMOKE, solid: .9, speed: 3.4, size: .34, life: .8, grav: 9, up: .7, spin: 4 }); };
const guarded = (x, z) => Math.hypot(x - VILLAGE[0], z - VILLAGE[1]) < VILLAGE[2] && Math.hypot(x - SITE[0], z - SITE[1]) > SITE[2] || Math.hypot(x - TEMPLE[0], z - TEMPLE[1]) < 10;
// Удар киркой. Спиленное дерево падает целиком
export function dig(x, y, z, k = [1, 2, 5][bag().tool]) {
  const b = block(x, y, z); if (!b || b === ID.water || y < -4) return false; const own = mine(x, y, z); if (guarded(x, z) && !own) { sfx.tap(); Y0.onJoy?.('Это бережём! Копай за околицей! Тут чья-то спальня!'); return true; }
  const o = cellOf(x, y, z), hp = (hurt.get(o) ?? BLOCKS[b].hp) - k; chips(x, y, z, b, hp > 0 ? 7 : 18); if (hp > 0) { hurt.set(o, hp); sfx.stone(); return true; } hurt.delete(o);
  steady(() => { if (b === ID.log && !own) fell(x, y, z); else { change(x, y, z, 0); if (!own) give(BLOCKS[b].id); } });
  b === ID.log ? sfx.wood(1) : BLOCKS[b].gem ? sfx.chime(b) : sfx.crack(); if (b === ID.star && !own) Y0.wonders.prize({ x, z }, Y0.wonders.G.length - 1, 2); save(); return true;
}
function fell(x, y, z) { const L = [[x, y, z]], seen = new Set([cellOf(x, y, z)]); let logs = 0; while (L.length && seen.size < 220) { const [a, b, c] = L.pop(), q = block(a, b, c); if (q === ID.log) logs++; change(a, b, c, 0); if (seen.size % 5 === 0) chips(a, b, c, q, 4); for (const [i, j, k] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]]) { const n = [a + i, b + j, c + k], o = cellOf(...n), w = block(...n); if (!seen.has(o) && inside(n[0]) && [ID.log, ID.leaf, ID.coral].includes(w)) { seen.add(o); L.push(n); } } } give('log', logs); give('leaf', 3); Y0.shake = .06; sfx.thud(); }
export function put(x, y, z, id) { if (!inside(x) || block(x, y, z) && block(x, y, z) !== ID.water || y > 27) return false; steady(() => change(x, y, z, ID[id])); chips(x, y + .4, z, ID[id], 8); sfx.wood(ID[id] % 5); save(); return true; }
// Какой блок под пальцем: луч из камеры идёт по сетке мелкими шагами
const ray = new T.Raycaster(), ndc = new T.Vector2();
export function aimAt(Y, x, y) { ndc.set(x / Y.w * 2 - 1, 1 - y / Y.h * 2); ray.setFromCamera(ndc, Y.cam); const { origin: o, direction: d } = ray.ray, p = Y.pos; let last; for (let s = 1; s < 70; s += .06) { const a = o.x + d.x * s, b = o.y + d.y * s, c = o.z + d.z * s; if (Math.hypot(gap(a - p.x), gapZ(c - p.z)) > 9) { last = null; continue; } if (block(a, b, c)) return { hit: [a, b, c], free: last }; last = [a, b, c]; } return null; }
export function cubeTap(Y, x, y) {
  if (!bar?.isConnected || !inside(Y.pos.x) || Y.ride || Y.wonders.trip || slot < 0) return false;
  // В режиме инструмента промах не отправляет героя идти сквозь постройку.
  const q = aimAt(Y, x, y);
  if (!q) { Y.onJoy?.('Подойди поближе к блоку'); return true; } const [a, b, c] = q.hit.map(v => Math.floor(v) + .5), id = slot ? brick : 0;
  Y.hero.root.rotation.y = Math.atan2(gap(a - Y.pos.x), gapZ(c - Y.pos.z)); Y.hero.play('Swing', { speed: 2.6, half: true });
  if (id) {
    if (!q.free || !put(...q.free.map(v => Math.floor(v) + .5), id)) Y.onJoy?.('Выбери свободную грань блока');
  } else {
    const R = bag().tool === 2 ? 1 : 0;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (!i || !j) dig(a + i, b, c + j);
  }
  return true;
}
// ——— Полоска внизу: рука, кирка, блоки, мастерская
function draw() { if (!bar) return; const b = (s, on, name, pic, c = '') => `<button data-s="${s}" class="${on ? 'on' : ''}"${c && ` style="--c:${c}"`} aria-label="${name}">${pic}</button>`; bar.innerHTML = b(-1, slot < 0, 'Рука: просто гулять', icon('walk')) + b(0, !slot, TOOLS[bag().tool][0], icon('hit'), TOOLS[bag().tool][1]) + `<button data-s="1" aria-label="Строить" class="build${slot > 0 ? ' on' : ''}">${tile(ID[brick])}<span>Строить</span></button>` + b('make', 0, 'Мастерская', icon('gear')); }
// Кубики для стройки: выбрал и касайся места, где он нужен
function palette() { document.querySelector('.bench')?.remove(); const old = document.querySelector('.kinds'); if (old) return old.remove(); const e = h(`<div class="kinds">${KINDS.map(k => `<button data-k="${k}" class="${k === brick ? 'on' : ''}" aria-label="${BLOCKS[ID[k]].name}">${tile(ID[k])}</button>`).join('')}<button data-make aria-label="Мастерская">${icon('gear')}</button></div>`); document.getElementById('ui').append(e); for (const n of ['pointerdown', 'click']) e.addEventListener(n, x => x.stopPropagation()); e.addEventListener('click', x => { const b = x.target.closest('button'); if (!b) return; if (b.hasAttribute('data-make')) return bench(); brick = b.dataset.k; slot = 1; sfx.wood(ID[brick] % 5); e.remove(); draw(); Y0.onJoy?.(BLOCKS[ID[brick]].name + ': коснись места, куда поставить'); }); }
const label = k => k.name ?? `${BLOCKS[ID[k.id]].name} × ${k.n}`, able = k => Object.entries(k.need).every(([i, n]) => (bag().inv[i] ?? 0) >= n);
function bench() {
  document.querySelector('.kinds')?.remove(); const old = document.querySelector('.bench'); if (old) return old.remove(); const L = RECIPES.filter(k => !k.on || k.on(bag())), e = h(`<div class="bench"><h3>Мастерская<button class="dismiss" aria-label="Закрыть">${icon('cross')}</button></h3>${L.map(k => `<button data-r="${k.id}" class="${able(k) ? '' : 'no'}">${k.c ? `<i class="cube" style="--a:${k.c};--b:${k.c}"></i>` : tile(ID[k.id])}<span><b>${label(k)}</b><small>${Object.entries(k.need).map(([i, n]) => `${BLOCKS[ID[i]].name}: нужно ${n}, есть ${bag().inv[i] ?? 0}`).join(', ')}</small></span></button>`).join('')}</div>`);
  document.getElementById('ui').append(e); e.addEventListener('click', x => { if (x.target.closest('.dismiss')) return e.remove(); const k = RECIPES.find(q => q.id === x.target.closest('button')?.dataset.r); if (!k) return; if (!able(k)) { sfx.bad(); return; } for (const [i, n] of Object.entries(k.need)) take(i, n); k.go ? k.go(bag()) : give(k.id, k.n); sfx.merge(); Y0.wonders.puff(Y0.pos, 1.4, ['#ffe08a', '#8affea'], STAR, 24); Y0.onJoy?.(k.go ? k.name + '! ' + k.about : 'Готово: ' + label(k)); save(); draw(); e.remove(); bench(); });
}
export function hands(Y, on) {
  Y0 = Y; if (on) settle(); const ui = document.querySelector('.stroll'); if (!on || !ui) { if (bar) { bar.remove(); bar = null; document.querySelector('.bench')?.remove(); document.querySelector('.kinds')?.remove(); } return; } if (bar?.isConnected) return;
  bar = h('<div class="cubes"></div>'); ui.append(bar); draw(); bar.addEventListener('pointerdown', e => e.stopPropagation()); bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; sfx.tap(); if (b.dataset.s === 'make') return bench(); if (b.dataset.s === '1') return palette(); document.querySelector('.bench')?.remove(); document.querySelector('.kinds')?.remove(); slot = +b.dataset.s; if (slot >= 0) Y.walker.path = []; draw(); if (slot > 0) palette(); else document.querySelector('.kinds')?.remove(); });
}
