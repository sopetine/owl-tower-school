// Общие силуэты растений. Геометрия строится один раз и входит в обычные группы карты.
import { T } from './engine.js';
import { profile } from './forms.js';

export const twig = new T.CylinderGeometry(.69, 1, 1, 5);
export const bark = profile([[-.5, 0], [-.5, 1.27], [-.38, .93], [.12, .77, .76, .14], [.5, .45], [.5, 0]], 7);
export const foliage = profile([[-1, 0], [-.58, .82], [.025, 1], [.62, .76], [1, 0]], 9,
  (p, i, j, a) => {
    if (!j || j === 4) return;
    const k = .926 + .119 * Math.cos(a * 4 + j * .7);
    p[0] *= k; p[2] *= k; p[1] += .128 * Math.sin(a * 3 + j);
  });
export const firSkirt = profile([[-.26, 0], [-.45, 1], [-.08, .63], [.5, 0]], 12,
  (p, i, j) => {
    if (j !== 1 && j !== 2) return;
    if (i % 2) { p[0] *= .655; p[2] *= .655; p[1] += j === 1 ? .193 : .073; }
    else p[1] -= .05 * Math.cos(i * 2);
  });
export const spike = profile([[-1, 0], [-.88, .69], [-.52, 1], [.11, .79], [.66, .415], [1, 0, 0, .15]], 9,
  (p, i, j) => { if (i % 2 && j > 0 && j < 5) { p[1] -= .084; p[0] *= .87; p[2] *= .87; } });
export const bloom = profile([[-.62, 0], [0, 1], [.32, 0]], 14,
  (p, i, j) => { if (j === 1 && i % 2) { p[0] *= .46; p[2] *= .46; p[1] = -.35; } else if (j === 1) p[1] = .88; });
export const mushroom = profile([[0, 0], [-.055, .89], [.04, 1], [.55, .83], [.914, .454], [1, 0]], 10);
export const kelp = profile([[-1, 0], [-.71, .74, .39, .49], [-.25, 1, .38, -.85], [.37, .83, .31, .94], [.78, .43, .2, .17], [1, 0, 0, -.95]], 4);

// Черешок у начала координат. По краям чередуются вырезы и заострённые листочки.
const fan = profile(Array.from({ length: 15 }, (_, j) => {
  const t = j / 14, w = j && j !== 14 ? Math.sin(Math.PI * t) ** .55 : 0;
  return [t, w * (j % 2 ? 1 : .38), .047 * w, t * t * 2.26 - t * 1.76];
}), 4, (p, i, j) => {
  if (i % 2 && j > 0 && j < 14) { p[1] += .083; p[2] += .06; }
}).rotateX(Math.PI / 2);

export function fronds(y, n, length, color, dip) {
  return Array.from({ length: n }, (_, i) => {
    const a = i * Math.PI * 2 / n, k = 1 - .103 * (i % 3);
    return [fan, color, 0, y, 0, [.176 * length, dip, length * k], [.124 * (i % 3 - 1), a, 0, 'YXZ']];
  });
}
