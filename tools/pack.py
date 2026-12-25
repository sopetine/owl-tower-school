"""Собирает модели .gltf/.glb в один лёгкий сжатый файл .pack.gz для декораций.
Цвет берётся из текстуры, мягкие тени (AO) считаются заранее; всё хранится в вершинах, поэтому сцена рисуется одним материалом.

    python tools/pack.py assets/models/yard.pack папка/*.gltf      (нужны numpy и pillow)

Имя модели = имя файла. Подвижные детали (створки, лопасти, крышка) сохраняются отдельно: «arch_gate/arch_gate_left».
Формат: длина заголовка (uint32), JSON, затем для каждой детали: точки int16, нормали int8, цвет и тень uint8 x4, индексы uint16.
"""
import base64, gzip, io, json, os, struct, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image

COMP = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
SIZE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
RAYS = 48
SPLIT = ('gate', 'windmill', 'chest')            # у этих моделей детали двигаются
RECOLOR = {'tree_pine': ((.52, 1), '#0d3b3f', '#3fa27c')}  # оранжевые ели -> зелёные: (насыщенность, тёмный, светлый)

def load(path):
    if path.endswith('.glb'):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]
        return json.loads(b[20:20 + n]), [b[28 + n:]]
    g = json.load(open(path)); d = os.path.dirname(path)
    return g, [base64.b64decode(x['uri'].split(',')[1]) if x['uri'].startswith('data:') else open(os.path.join(d, x['uri']), 'rb').read() for x in g['buffers']]

def accessor(g, bufs, i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = COMP[a['componentType']]; k = SIZE[a['type']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 0); b = bufs[v['buffer']]
    if st and st != k * t().itemsize: return np.stack([np.frombuffer(b, t, k, o + r * st) for r in range(a['count'])])
    return np.frombuffer(b, t, a['count'] * k, o).reshape(-1, k)

def matrix(n):
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
    x, y, z, w = n.get('rotation', (0, 0, 0, 1)); s = n.get('scale', (1, 1, 1)); m = np.eye(4)
    m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * s
    m[:3, 3] = n.get('translation', (0, 0, 0)); return m

def texture(g, bufs, d):
    im = g['images'][0]
    if 'uri' in im: return np.asarray(Image.open(os.path.join(d, im['uri'])).convert('RGB'), float) / 255
    v = g['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0)
    return np.asarray(Image.open(io.BytesIO(bufs[0][o:o + v['byteLength']])).convert('RGB'), float) / 255

def occlusion(p, n, tri, reach):
    rng = np.random.default_rng(1); u = rng.random((RAYS, 2)); r = np.sqrt(u[:, 0]); a = u[:, 1] * 2 * np.pi
    loc = np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - u[:, 0])], 1)
    a0, e1, e2 = tri[:, 0], tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]; out = np.ones(len(p)); key = np.round(np.concatenate([p, n], 1), 4)
    uniq, inv = np.unique(key, axis=0, return_inverse=True); res = np.ones(len(uniq))
    for i, q in enumerate(uniq):
        c, nn = q[:3], q[3:] / (np.linalg.norm(q[3:]) + 1e-9); h = np.array([0, 1, 0]) if abs(nn[0]) > .9 else np.array([1, 0, 0])
        t = np.cross(h, nn); t /= np.linalg.norm(t); b = np.cross(nn, t); D = loc @ np.stack([t, b, nn]); o = c + nn * reach * .02
        P = np.cross(D[:, None], e2[None]); det = np.einsum('ijk,jk->ij', P, e1); ok = np.abs(det) > 1e-9; inv_d = np.where(ok, 1 / np.where(ok, det, 1), 0)
        s = o - a0; U = np.einsum('ijk,jk->ij', P, s) * inv_d; Q = np.cross(s, e1); V = (D @ Q.T) * inv_d; W = np.einsum('jk,jk->j', Q, e2)[None] * inv_d
        hit = ok & (U >= 0) & (V >= 0) & (U + V <= 1) & (W > 0) & (W < reach); near = np.where(hit, 1 - W / reach, 0).max(1)
        g = np.where(D[:, 1] < -1e-3, -o[1] / np.where(D[:, 1] < -1e-3, D[:, 1], -1), 9e9); near = np.maximum(near, np.clip(.8 * (1 - g / reach), 0, .8))
        res[i] = 1 - near.mean()
    return res[inv.reshape(-1)]

def model(path):
    name = os.path.basename(path).split('.')[0]; g, bufs = load(path); tex = texture(g, bufs, os.path.dirname(path)); H, W = tex.shape[:2]; parts = {}
    def walk(i, m, piv, part, top):
        nd = g['nodes'][i]; w = m @ matrix(nd)
        if not top and any(s in name for s in SPLIT) and 'mesh' in nd: part, piv = f"{name}/{nd['name']}", w[:3, 3].copy()
        if 'mesh' in nd:
            for pr in g['meshes'][nd['mesh']]['primitives']:
                at = pr['attributes']; p = accessor(g, bufs, at['POSITION']) @ w[:3, :3].T + w[:3, 3]; n = accessor(g, bufs, at['NORMAL']) @ np.linalg.inv(w[:3, :3]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
                uv = accessor(g, bufs, at['TEXCOORD_0']).astype(float); ix = accessor(g, bufs, pr['indices']).reshape(-1, 3).astype(int)
                mid = np.zeros_like(uv); cnt = np.zeros(len(uv)); [np.add.at(mid, ix[:, k], uv[ix].mean(1)) for k in range(3)]; [np.add.at(cnt, ix[:, k], 1) for k in range(3)]
                q = uv + (mid / np.maximum(cnt, 1)[:, None] - uv) * .06; c = tex[np.clip((q[:, 1] % 1 * H).astype(int), 0, H - 1), np.clip((q[:, 0] % 1 * W).astype(int), 0, W - 1)]
                parts.setdefault(part, dict(p=[], n=[], c=[], i=[], k=0, piv=piv)); P = parts[part]; P['p'].append(p); P['n'].append(n); P['c'].append(c); P['i'].append(ix + P['k']); P['k'] += len(p)
        for ch in nd.get('children', []): walk(ch, w, piv, part, False)
    for r in g['scenes'][g.get('scene', 0)]['nodes']: walk(r, np.eye(4), np.zeros(3), name, True)
    al = {k: {q: np.concatenate(v[q]) for q in 'pnci'} | {'piv': v['piv']} for k, v in parts.items()}; tri = np.concatenate([v['p'][v['i']] for v in al.values()]); size = np.ptp(tri.reshape(-1, 3), axis=0).max(); out = []
    for k, v in al.items():
        c = v['c'].copy()
        for key, ((lo, hi), dark, light) in RECOLOR.items():
            if key in name:
                mx, mn = c.max(1), c.min(1); sat = (mx - mn) / (mx + 1e-9); leaf = (sat > lo) & (c[:, 0] > c[:, 2] * 1.5) & (v['p'][:, 1] > size * .1); lum = c @ [.3, .59, .11]
                a, b = (np.array([int(h[j:j + 2], 16) for j in (1, 3, 5)]) / 255 for h in (dark, light)); f = np.clip((lum - .2) / .45, 0, 1)[:, None]; c = np.where(leaf[:, None], a + (b - a) * f, c)
        ao = .35 + .65 * occlusion(v['p'], v['n'], tri, size * .35) ** 1.2; c = np.concatenate([np.clip(c, 0, 1), ao[:, None]], 1)
        out.append((k, v['p'] - v['piv'], v['n'], c, v['i'], v['piv']))
    return out

if __name__ == '__main__':
    dst, files = sys.argv[1], sys.argv[2:]; head, blob = {}, b''
    with Pool() as pool: res = [x for m in pool.map(model, files, chunksize=1) for x in m]
    for k, p, n, c, i, piv in res:
        lo, sc = p.min(0), np.maximum(np.ptp(p, axis=0), 1e-6); blob += b'\0' * (-len(blob) % 4); head[k] = dict(o=len(blob), v=len(p), i=i.size, lo=lo.round(5).tolist(), sc=sc.round(5).tolist(), at=piv.round(5).tolist())
        for a in ((p - lo) / sc * 65535 - 32768).round().astype(np.int16), (n * 127).round().astype(np.int8), (c * 255).round().astype(np.uint8), i.astype(np.uint16): blob += a.tobytes() + b'\0' * (-a.nbytes % 4)
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(dst + '.gz', 'wb').write(gzip.compress(struct.pack('<I', len(h)) + h + blob, 9, mtime=0))
    print(dst + '.gz', len(res), 'деталей', os.path.getsize(dst + '.gz') // 1024, 'КБ')
