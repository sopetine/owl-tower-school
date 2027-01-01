// Профиль снизу вверх: высота, полуширина, глубина, сдвиг вперёд.
// Кольца делят вершины. На полюсах одна вершина, шва на спине нет.
import { T } from './engine.js';

export function profile(rows, sides = 10, bend) {
  const p = [], ix = []; let prev;
  rows.forEach(([y, w, d = w, z = 0], j) => {
    const row = [], first = p.length / 3;
    for (let i = 0; i < sides; i++) {
      const a = 2 * Math.PI * i / sides;
      if (w || !i) {
        const q = [w * Math.sin(a), y, z + d * Math.cos(a)];
        if (bend) bend(q, i, j, a);
        p.push(...q);
      }
      row.push(first + (w ? i : 0));
    }
    if (prev) for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides;
      if (prev[i] !== prev[k]) ix.push(prev[i], prev[k], row[i]);
      if (row[i] !== row[k]) ix.push(prev[k], row[k], row[i]);
    }
    prev = row;
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}

// Мелкие детали: вместо плотной сферы достаточно двух поясов.
// Валун с широкой подошвой, сколотым ребром и наклонной верхней гранью.
export const outcrop = profile([[-.85, 0], [-.63, .83], [.14, .92], [.66, .67], [.85065, 0]], 5, (p, i, j) => {
  if (j === 0 || j === 4) return;
  // Сохраняем радиус опоры прежнего икосаэдра.
  p[0] = j === 2 ? p[0] * .8506508 / (.92 * Math.sin(2 * Math.PI / 5)) : p[0] * .89 + (j - 2) * .095;
  p[1] += .14 * p[0] - .06 * p[2];
  p[2] *= [.92, .83, 1.09, .95, 1.12][i];
}).toNonIndexed();
outcrop.computeVertexNormals();

export const bead = new T.SphereGeometry(1, 7, 3);
export const petal = profile([[-1, 0], [-.4, .57, .19], [.38, 1, .25, .1], [.83, .67, .16, .23], [1, 0, 0, .3]], 6);

// Скулы, подбородок и затылок различимы и в профиль.
export const head = profile([[-1, 0, 0, .32], [-.84, .53, .64, .26], [-.45, .86, .88, .09], [.05, 1, 1], [.49, .94, .93, -.05], [.85, .62, .65, -.09], [1, 0]], 12);

// Пухлая грудка и сужение к шее. Для зверей на четырёх лапах ось идёт вдоль спины.
export const chest = profile([[-1, 0], [-.85, .625], [-.45, .953], [-.11, 1], [.41, .876, .85, .05], [.84, .541, .52, .093], [1, 0, 0, .14]], 10);
export const flank = profile([[-1, 0], [-.84, .702, .723], [-.38, 1, 1], [.13, .916, .89], [.56, .948, .918, -.063], [.88, .628, .69, -.116], [1, 0, 0, -.17]], 10).rotateX(Math.PI / 2);
export const shell = profile([[0, 0], [0, .98], [.123, 1], [.47, .884], [.74, .661], [.921, .38], [1, 0]], 12,
  (p, i) => { if (i % 2) { p[0] *= .96; p[2] *= .96; } });
// Маховое перо лежит вдоль спины, выемка у основания, кончик загнут вверх.
export const plume = profile([[-1, 0, 0, -.23], [-.59, .62, .57, -.08], [.18, 1, 1], [.68, .78, .73], [1, 0]], 8).rotateX(Math.PI / 2);
export const pearl = new T.SphereGeometry(1, 8, 5);
