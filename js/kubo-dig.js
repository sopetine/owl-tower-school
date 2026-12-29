// Руки в Кубогорье: кирка, рюкзак с блоками, мастерская и сохранение построек. Правки мира лежат в P.cube.set парами [место, блок].
import { T, V3, rnd, pick } from './core/engine.js';
import { STAR, SMOKE, GLOW, LEAF } from './core/fx.js';
import { near, nearZ, gap, gapZ } from './core/round.js';
import { sfx } from './core/sound.js';
import { P, save } from './core/save.js';
import { h, icon } from './core/ui.js';
import { BLOCKS, ID, SITE, VILLAGE, TEMPLE, block, cellOf, height, inside, placeOf, setBlock, topAt } from './kubo.js';
export const bag = () => P.cube ??= { inv: { plank: 12, lamp: 2 }, set: [], tool: 0, boots: 0, orders: 0 };
export const TOOLS = [['Деревянная кирка', '#c89058'], ['Медная кирка', '#ff9a4a'], ['Звёздная кирка', '#8affea']];
// Рецепты: что нужно, что выйдет
export const RECIPES = [
  { id: 'plank', need: { log: 1 }, n: 4 }, { id: 'brick', need: { loam: 2, coal: 1 }, n: 3 }, { id: 'glass', need: { sand: 2, coal: 1 }, n: 3 }, { id: 'lamp', need: { glass: 1, coal: 1 }, n: 2 },
  { id: 'tool1', name: TOOLS[1][0], c: TOOLS[1][1], need: { log: 2, copper: 3 }, on: B => B.tool < 1, go: B => { B.tool = 1; }, about: 'Бьёт вдвое сильнее' },
  { id: 'tool2', name: TOOLS[2][0], c: TOOLS[2][1], need: { copper: 3, star: 4 }, on: B => B.tool === 1, go: B => { B.tool = 2; }, about: 'Ломает сразу всё вокруг' },
  { id: 'boots', name: 'Пружинные сапоги', c: '#ff9ac0', need: { wool: 3, copper: 2 }, on: B => !B.boots, go: B => { B.boots = 1; }, about: 'Прыжок на два блока' }
];
let slot = 0, bar, Y0, owner; const hurt = new Map(), undo = new Map();
const tile = b => `<i class="cube" style="--a:${BLOCKS[b].top};--b:${BLOCKS[b].side}"></i>`, held = () => Object.keys(bag().inv).filter(k => bag().inv[k] > 0);
export const give = (id, n = 1) => { const I = bag().inv; I[id] = Math.min(999, (I[id] ?? 0) + n); draw(); };
export const take = (id, n) => { const I = bag().inv; if ((I[id] ?? 0) < n) return false; I[id] -= n; draw(); return true; };
// У каждого ребёнка свой мир: чужие правки снимаются, свои ставятся
export function settle() { if (owner === P) return; for (const [o, b] of undo) setBlock(...placeOf(o), b); undo.clear(); owner = P; for (const [o, b] of bag().set) { const was = setBlock(...placeOf(o), b); if (!undo.has(o)) undo.set(o, was); } }
function change(x, y, z, b) { const o = cellOf(x, y, z), was = setBlock(x, y, z, b), L = bag().set, i = L.findIndex(q => q[0] === o); if (!undo.has(o)) undo.set(o, was); if (i >= 0) L.splice(i, 1); if (undo.get(o) !== b) L.push([o, b]); if (L.length > 1500) { const [p, ] = L.shift(); setBlock(...placeOf(p), undo.get(p)); } return was; }
const stand = f => { const Y = Y0, p = Y.pos, a = height(p.x, p.z); f(); const b = height(p.x, p.z); if (a !== b) { Y.air = Math.max(0, Y.air + a - b); if (Y.air && !Y.vy) Y.vy = -.01; } };
const chips = (x, y, z, b, n = 16) => { const q = BLOCKS[b]; Y0.sparks.burst(V3(x, y - topAt(x, z), z), n, { color: [q.top, q.side, '#ffffff'], kind: b === ID.leaf || b === ID.coral ? LEAF : SMOKE, solid: .9, speed: 3.4, size: .34, life: .8, grav: 9, up: .7, spin: 4 }); };
const guarded = (x, z) => Math.hypot(x - VILLAGE[0], z - VILLAGE[1]) < VILLAGE[2] && Math.hypot(x - SITE[0], z - SITE[1]) > SITE[2] || Math.hypot(x - TEMPLE[0], z - TEMPLE[1]) < 10;
// Удар киркой. Спиленное дерево падает целиком
export function dig(x, y, z, k = [1, 2, 5][bag().tool]) {
  const b = block(x, y, z); if (!b || b === ID.water || y < -4) return false; if (guarded(x, z)) { sfx.tap(); Y0.onJoy?.('Это бережём! Копай за околицей'); return true; }
  const o = cellOf(x, y, z), hp = (hurt.get(o) ?? BLOCKS[b].hp) - k; chips(x, y, z, b, hp > 0 ? 7 : 18); if (hp > 0) { hurt.set(o, hp); sfx.stone(); return true; } hurt.delete(o);
  stand(() => { if (b === ID.log) fell(x, y, z); else { change(x, y, z, 0); give(BLOCKS[b].id); } });
  b === ID.log ? sfx.wood(1) : BLOCKS[b].gem ? sfx.chime(b) : sfx.crack(); if (b === ID.star) Y0.wonders.prize({ x, z }, Y0.wonders.G.length - 1, 2); save(); return true;
}
function fell(x, y, z) { const L = [[x, y, z]], seen = new Set([cellOf(x, y, z)]); let logs = 0; while (L.length && seen.size < 220) { const [a, b, c] = L.pop(), q = block(a, b, c); if (q === ID.log) logs++; change(a, b, c, 0); if (seen.size % 5 === 0) chips(a, b, c, q, 4); for (const [i, j, k] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]]) { const n = [a + i, b + j, c + k], o = cellOf(...n), w = block(...n); if (!seen.has(o) && inside(n[0]) && [ID.log, ID.leaf, ID.coral].includes(w)) { seen.add(o); L.push(n); } } } give('log', logs); give('leaf', 3); Y0.shake = .06; sfx.thud(); }
export function put(x, y, z, id) { if (!inside(x) || block(x, y, z) && block(x, y, z) !== ID.water || y > 27) return false; if (guarded(x, z)) { Y0.onJoy?.('Для стройки есть площадка за речкой'); return true; } if (!take(id, 1)) return false; stand(() => change(x, y, z, ID[id])); chips(x, y + .4, z, ID[id], 8); sfx.wood(ID[id] % 5); Y0.wonders.kubo?.built?.(x, y, z, ID[id]); save(); return true; }
// Какой блок под пальцем: луч из камеры идёт по сетке мелкими шагами
const ray = new T.Raycaster(), ndc = new T.Vector2();
export function aimAt(Y, x, y) { ndc.set(x / Y.w * 2 - 1, 1 - y / Y.h * 2); ray.setFromCamera(ndc, Y.cam); const { origin: o, direction: d } = ray.ray, p = Y.pos; let last; for (let s = 1; s < 70; s += .06) { const a = o.x + d.x * s, b = o.y + d.y * s, c = o.z + d.z * s; if (Math.hypot(gap(a - p.x), gapZ(c - p.z)) > 6.5) { last = null; continue; } if (block(a, b, c)) return { hit: [a, b, c], free: last }; last = [a, b, c]; } return null; }
export function cubeTap(Y, x, y) {
  if (!inside(Y.pos.x) || Y.ride || Y.wonders.trip || slot < 0) return false; const q = aimAt(Y, x, y); if (!q) return false; const [a, b, c] = q.hit.map(v => Math.floor(v) + .5), id = slot && held()[slot - 1];
  Y.hero.root.rotation.y = Math.atan2(gap(a - Y.pos.x), gapZ(c - Y.pos.z)); Y.hero.play('Swing', { speed: 2.6, half: true });
  if (id) return q.free ? put(...q.free.map(v => Math.floor(v) + .5), id) : false; const R = bag().tool === 2 ? 1 : 0; let ok = false; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (!i || !j) ok = dig(a + i, b, c + j) || ok; return ok;
}
// ——— Полоска внизу: рука, кирка, блоки, мастерская
function draw() { if (!bar) return; const L = held(); if (slot > L.length) slot = 0; bar.innerHTML = `<button data-s="-1" class="${slot < 0 ? 'on' : ''}" aria-label="Рука: просто гулять">${icon('walk')}</button><button data-s="0" class="${slot ? '' : 'on'}" style="--c:${TOOLS[bag().tool][1]}" aria-label="${TOOLS[bag().tool][0]}">${icon('hit')}</button><div class="row">${L.map((k, i) => `<button data-s="${i + 1}" class="${slot === i + 1 ? 'on' : ''}" aria-label="${BLOCKS[ID[k]].name}">${tile(ID[k])}<b>${bag().inv[k]}</b></button>`).join('')}</div><button data-s="make" aria-label="Мастерская">${icon('gear')}</button>`; }
const label = k => k.name ?? `${BLOCKS[ID[k.id]].name} × ${k.n}`, able = k => Object.entries(k.need).every(([i, n]) => (bag().inv[i] ?? 0) >= n);
function bench() {
  const old = document.querySelector('.bench'); if (old) return old.remove(); const L = RECIPES.filter(k => !k.on || k.on(bag())), e = h(`<div class="bench"><h3>Мастерская</h3>${L.map(k => `<button data-r="${k.id}" class="${able(k) ? '' : 'no'}">${k.c ? `<i class="cube" style="--a:${k.c};--b:${k.c}"></i>` : tile(ID[k.id])}<span><b>${label(k)}</b><small>${Object.entries(k.need).map(([i, n]) => `${BLOCKS[ID[i]].name}: нужно ${n}, есть ${bag().inv[i] ?? 0}`).join(', ')}</small></span></button>`).join('')}</div>`);
  document.getElementById('ui').append(e); e.addEventListener('click', x => { const k = RECIPES.find(q => q.id === x.target.closest('button')?.dataset.r); if (!k) return; if (!able(k)) { sfx.bad(); return; } for (const [i, n] of Object.entries(k.need)) take(i, n); k.go ? k.go(bag()) : give(k.id, k.n); sfx.merge(); Y0.wonders.puff(Y0.pos, 1.4, ['#ffe08a', '#8affea'], STAR, 24); Y0.onJoy?.(k.go ? k.name + '! ' + k.about : 'Готово: ' + label(k)); save(); draw(); e.remove(); bench(); });
}
export function hands(Y, on) {
  Y0 = Y; if (on) settle(); const ui = document.querySelector('.stroll'); if (!on || !ui) { if (bar) { bar.remove(); bar = null; document.querySelector('.bench')?.remove(); } return; } if (bar?.isConnected) return;
  bar = h('<div class="cubes"></div>'); ui.append(bar); draw(); bar.addEventListener('pointerdown', e => e.stopPropagation()); bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; sfx.tap(); if (b.dataset.s === 'make') return bench(); slot = +b.dataset.s; draw(); });
}
