// Личико для ожившей вещи: одна деталь, моргает целиком. e = размер, mouth = рисовать ли рот
import { T } from './engine.js';
import { clay, LOW } from './clay.js';
import { shinyMat } from './assets.js';
const G = {};
export function face(e, mouth = true) {
  const m = new T.Mesh(G[mouth] ??= clay([...[-1, 1].flatMap(s => [['ball', ['#e6ddf0', '#fff'], s * 1.08, 0, 0, [1, 1.12, .55]], ['ball', '#1a1030', s * 1.08, 0, .44, [.46, .5, .22]], ['ball', '#fff', s * 1.08 + .16, .2, .62, .14]]), ...(mouth ? [['half', ['#c02a48', '#5a0c24'], 0, -1.3, 0, [.72, .56, .24], [3.1416, 0, 0]]] : [])], LOW), shinyMat); m.userData.e = e; m.scale.setScalar(.001); return m;
}
// Вызывать каждый кадр: веки
export const blink = (m, t) => { const e = m.userData.e; if (m.scale.x > e * .9) m.scale.y = e * ((t + e * 40) % 3.1 < .13 ? .12 : 1); };
