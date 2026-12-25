// Маленькая картинка модели для меню: снимаем её настоящим движком.
import { T, V3 } from './engine.js';
import { clayMat } from './assets.js';
export function photo(eng, geometry, mat, size = 192) {
  const s = new T.Scene(), m = new T.Mesh(geometry, mat ?? clayMat); s.add(m, new T.HemisphereLight('#cfd6ff', '#6a4a9a', 2.2)); const l = new T.DirectionalLight('#fff0d8', 3); l.position.set(-2, 3, 4); s.add(l); geometry.computeBoundingSphere(); const b = geometry.boundingSphere, c = new T.PerspectiveCamera(28, 1, .1, 50); c.position.copy(b.center).add(V3(.35, .32, 1).normalize().multiplyScalar(b.radius * 4.3)); c.lookAt(b.center);
  const rt = new T.WebGLRenderTarget(size, size, { samples: 4 }), g = eng.gl, px = new Uint8Array(size * size * 4), old = g.getClearAlpha(); g.setClearColor(0, 0); g.setRenderTarget(rt); g.clear(); g.render(s, c); g.readRenderTargetPixels(rt, 0, 0, size, size, px); g.setRenderTarget(null); g.setClearColor(0, old); rt.dispose();
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d'), im = x.createImageData(size, size), f = v => 255 * (v / 255) ** (1 / 2.2); for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const a = ((size - 1 - j) * size + i) * 4, o = (j * size + i) * 4; im.data[o] = f(px[a]); im.data[o + 1] = f(px[a + 1]); im.data[o + 2] = f(px[a + 2]); im.data[o + 3] = px[a + 3]; } x.putImageData(im, 0, 0); return cv.toDataURL();
}
