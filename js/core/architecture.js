import { T } from './engine.js';

// Ряды черепицы с выступающим краем. Масштабируется до ширины, высоты и глубины крыши.
function tiles(ridge) {
  const p = [];
  const ring = (k, y) => {
    const x = .5 - (.5 - ridge) * k, z = .5 * (1 - k);
    return [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]];
  };
  const base = ring(0, 0);
  p.push(...base[0], ...base[2], ...base[1], ...base[0], ...base[3], ...base[2]);
  let last = base;
  for (let j = 0; j < 6; j++) {
    for (const next of [ring(j / 6, j / 6 + .04), ring((j + 1) / 6, (j + 1) / 6)]) {
      for (let i = 0; i < 4; i++) {
        const b = (i + 1) % 4;
        p.push(...last[i], ...last[b], ...next[b]);
        if (next[i][2] !== next[b][2] || i % 2 === 0) p.push(...last[i], ...next[b], ...next[i]);
      }
      last = next;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}
export const hipTiles = tiles(.23), gableTiles = tiles(.5);
