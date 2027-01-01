// Управление ходьбой: на прогулке джойстик живёт на своей половине экрана (S.joy, обычно слева): встаёт под палец в любом её месте и тянется за ним, в углу виден круг-подсказка; коснись места, и герой дойдёт сам; или стрелки.
import { V3, clamp } from './engine.js';
import { S } from './save.js';
const joy = document.createElement('div'); joy.id = 'joy'; joy.innerHTML = '<i></i>';
const KEY = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
export class Walker {
  // free(x, z) = можно ли встать; bounds = [x0, z0, x1, z1] или одно число: столько метров вокруг героя
  constructor(mode, { speed = 5.6, free, bounds, onTap } = {}) { Object.assign(this, { mode, speed, free, bounds, onTap, path: [], keys: new Set(), dir: V3(), on: true }); mode.multi = true; this.kd = e => { if (KEY[e.code]) { this.keys.add(e.code); this.path = []; e.preventDefault(); } }; this.ku = e => { this.keys.delete(e.code); }; }
  attach() { addEventListener('keydown', this.kd); addEventListener('keyup', this.ku); document.body.append(joy); this.idle(); }
  idle() { joy.classList.remove('on'); joy.classList.toggle('rest', !!this.mode.stick); joy.firstChild.style.transform = ''; }
  detach() { removeEventListener('keydown', this.kd); removeEventListener('keyup', this.ku); joy.remove(); this.stop(); }
  stop() { this.ptr = null; this.path = []; this.keys.clear(); this.idle(); }
  // Чужая половина отдана прыжку и стрельбе: там палец не начинает бег, но короткое касание работает
  away(x, e) { const m = this.mode; return !!m.stick && !m.race && e.pointerType === 'touch' && x > m.w / 2 === (S.joy !== 'right'); }
  down(x, y, e) { const off = this.away(x, e); if (!this.on || this.ptr && (off || !this.ptr.off)) return; this.ptr = { off, id: e.pointerId, x, y, x0: x, y0: y, t: performance.now(), moved: false, mouse: e.pointerType === 'mouse' }; }
  move(x, y, e) { const p = this.ptr; if (!p || p.id !== e.pointerId) return; p.x = x; p.y = y; if (p.off) { if (Math.hypot(x - p.x0, y - p.y0) > 12) p.far = true; return; } if (!p.moved && Math.hypot(x - p.x0, y - p.y0) > 12) { p.moved = true; this.path = []; if (!p.mouse) { joy.style.transform = `translate(${p.x0}px,${p.y0}px)`; joy.classList.remove('rest'); joy.classList.add('on'); } } if (p.moved && !p.mouse) { const L = Math.hypot(x - p.x0, y - p.y0), m = 64; if (L > m) { p.x0 += (x - p.x0) * (1 - m / L); p.y0 += (y - p.y0) * (1 - m / L); joy.style.transform = `translate(${p.x0}px,${p.y0}px)`; } } }
  tap(x, y) {
    if (this.mode.pointTap?.(x, y) || this.ptr?.moved) return;
    const g = this.mode.ground(x, y);
    if (g && !this.onTap?.(x, y, g)) this.go(g.x, g.z);
  }
  up(x, y, e) { const p = this.ptr; if (!p || p.id !== e.pointerId) return; if (e.type !== 'pointercancel' && !p.moved && !p.far && performance.now() - p.t < 420) this.tap(p.x, p.y); this.ptr = null; this.idle(); }
  // Поиск пути по клеткам (A*), затем спрямление
  go(tx, tz) {
    const B = this.bounds, o = this.mode.pos, [x0, z0, x1, z1] = B.length ? B : [o.x - B, o.z - B, o.x + B, o.z + B], C = .7, W = Math.ceil((x1 - x0) / C), H = Math.ceil((z1 - z0) / C), me = this.mode.pos, cell = (x, z) => [clamp(Math.floor((x - x0) / C), 0, W - 1), clamp(Math.floor((z - z0) / C), 0, H - 1)], at = (i, j) => [x0 + (i + .5) * C, z0 + (j + .5) * C], memo = new Map(), ok = (i, j) => { const k = j * W + i; if (!memo.has(k)) memo.set(k, this.free(...at(i, j))); return memo.get(k); };
    let [gi, gj] = cell(tx, tz); const [si, sj] = cell(me.x, me.z); if (!ok(gi, gj)) { let b = 1e9, bi, bj; for (let r = 1; r < 9 && b > 1e8; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = gi + i, c = gj + j; if (a < 0 || c < 0 || a >= W || c >= H || !ok(a, c)) continue; const d = i * i + j * j; if (d < b) { b = d; bi = a; bj = c; } } if (bi === undefined) return; gi = bi; gj = bj; [tx, tz] = at(gi, gj); }
    const open = [[0, si, sj]], G = new Map([[sj * W + si, 0]]), from = new Map(); let n = 0, best = null, bh = 1e9; while (open.length && n++ < 5000) { let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i; const [, i, j] = open.splice(m, 1)[0], k = j * W + i, h = Math.hypot(i - gi, j - gj); if (h < bh) { bh = h; best = k; } if (i === gi && j === gj) break; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { if (!p && !q) continue; const a = i + p, b = j + q; if (a < 0 || b < 0 || a >= W || b >= H || !ok(a, b) || p && q && !(ok(a, j) && ok(i, b))) continue; const o = b * W + a, g = G.get(k) + (p && q ? 1.414 : 1); if (g < (G.get(o) ?? 1e9)) { G.set(o, g); from.set(o, k); open.push([g + Math.hypot(a - gi, b - gj), a, b]); } } }
    const P = []; for (let k = best; k !== undefined; k = from.get(k)) P.unshift(at(k % W, Math.floor(k / W))); if (bh < 1) P.push([tx, tz]); const see = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(L / .35); for (let i = 1; i < m; i++) if (!this.free(a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m)) return false; return true; };
    const out = []; let cur = [me.x, me.z]; for (let i = 0; i < P.length;) { let j = Math.min(P.length - 1, i + 14); while (j > i && !see(cur, P[j])) j--; out.push(cur = P[j]); i = j + 1; } this.path = out; this.stuck = 0; return out.at(-1);
  }
  // Мир без края: герой перешёл на другую сторону, путь переходит вместе с ним
  shift(x, z) { for (const p of this.path) { p[0] += x; p[1] += z; } }
  // Желаемая скорость: { x, z, v }
  want(dt) {
    let x = 0, z = 0, k = 1; const p = this.ptr, me = this.mode.pos; if (!this.on) return { x: 0, z: 0, v: 0 };
    if (this.keys.size) for (const c of this.keys) { x += KEY[c][0]; z += KEY[c][1]; }
    else if (p && p.mouse && performance.now() - p.t > 220) {
      // Пока мышь не сдвинулась, поворот камеры не меняет заданный курс.
      if (this.mode.yaw != null && p.mx === p.x && p.my === p.y) { x = p.dx; z = p.dz; }
      else {
        const g = this.mode.ground(p.x, p.y);
        if (g) { x = g.x - me.x; z = g.z - me.z; }
        p.mx = p.x; p.my = p.y; p.dx = x; p.dz = z;
      }
      if (Math.hypot(x, z) < .4) x = z = 0;
      this.path = [];
    }
    else if (p?.moved && !p.mouse) { x = p.x - p.x0; z = p.y - p.y0; const L = Math.hypot(x, z), m = Math.min(L, 46); k = clamp((L - 6) / 40); joy.firstChild.style.transform = `translate(${x / (L || 1) * m}px,${z / (L || 1) * m}px)`; if (L < 8) x = z = 0; }
    else if (this.path.length) { const [a, b] = this.path[0]; x = a - me.x; z = b - me.z; const d = Math.hypot(x, z); if (d < (this.path.length > 1 ? .45 : .18)) { this.path.shift(); return this.want(dt); } if (this.path.length === 1) k = clamp(d / .8, .35, 1); this.stuck = (this.last ?? 1e9) - d < .004 ? (this.stuck || 0) + dt : 0; this.last = d; if (this.stuck > (this.patience ?? .5)) { this.path = []; this.stuck = 0; } }
    // Джойстик и стрелки следуют за экраном, а путь к точке остаётся в координатах мира.
    let steer;
    if (this.mode.yaw != null && (this.keys.size || (p?.moved && !p.mouse))) {
      const angle = this.mode.yaw, sn = Math.sin(angle), cs = Math.cos(angle);
      steer = x / (Math.hypot(x, z) || 1) * k;
      [x, z] = [x * cs + z * sn, z * cs - x * sn];
    }
    const L = Math.hypot(x, z); return L < 1e-4 ? { x: 0, z: 0, v: 0 } : { x: x / L * this.speed * k, z: z / L * this.speed * k, v: this.speed * k, steer, dir: Math.atan2(x, z) };
  }
}
