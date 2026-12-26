"""Делает из очертаний стран (Natural Earth 1:110m, общественное достояние, формат world-atlas) лёгкую карту номеров стран.

    python tools/earth.py countries-110m.json      (нужны numpy и pillow)

Карта 1440 x 720 клеток, 0 = вода. Запись: пары «номер страны, длина» подряд, всё сжато gzip. Список стран печатается: он нужен в js/core/earth.js.
"""
import gzip, json, re, sys
import numpy as np
from PIL import Image, ImageDraw

W, H = 1440, 720
AFRICA = 'Tanzania,W. Sahara,Dem. Rep. Congo,Somalia,Kenya,Sudan,Chad,South Africa,Lesotho,Zimbabwe,Botswana,Namibia,Senegal,Mali,Mauritania,Benin,Niger,Nigeria,Cameroon,Togo,Ghana,Côte d\'Ivoire,Guinea,Guinea-Bissau,Liberia,Sierra Leone,Burkina Faso,Central African Rep.,Congo,Gabon,Eq. Guinea,Zambia,Malawi,Mozambique,eSwatini,Angola,Burundi,Madagascar,Gambia,Tunisia,Algeria,Eritrea,Morocco,Egypt,Libya,Ethiopia,Djibouti,Somaliland,Uganda,Rwanda,S. Sudan'.split(',')
NORTH = 'Canada,United States of America,Haiti,Dominican Rep.,Bahamas,Greenland,Mexico,Panama,Costa Rica,Nicaragua,Honduras,El Salvador,Guatemala,Belize,Puerto Rico,Jamaica,Cuba,Trinidad and Tobago'.split(',')
SOUTH = 'Argentina,Chile,Falkland Is.,Uruguay,Brazil,Bolivia,Peru,Colombia,Venezuela,Guyana,Suriname,Ecuador,Paraguay,Fr. Guiana'.split(',')
OCEANIA = 'Fiji,Papua New Guinea,Vanuatu,New Caledonia,Solomon Is.,New Zealand'.split(',')

src = open(sys.argv[1], encoding='utf-8').read(); m = re.search(r"JSON\.parse\('(.*?)'\)", src, re.S); topo = json.loads(m.group(1).replace("\\'", "'") if m else src)
sx, sy = topo['transform']['scale']; tx, ty = topo['transform']['translate']; arcs = []
for a in topo['arcs']:
    x = y = 0; out = []
    for dx, dy in a: x += dx; y += dy; out.append((x * sx + tx, y * sy + ty))
    arcs.append(out)
def ring(r):
    p = []
    for i in r: a = arcs[i] if i >= 0 else arcs[~i][::-1]; p += a[1:] if p else a
    return p
shapes = []
for g in topo['objects']['countries']['geometries']:
    for poly in ([g['arcs']] if g['type'] == 'Polygon' else g['arcs']):
        p = ring(poly[0]); name = g['properties']['name']
        if name == 'France' and max(x for x, _ in p) < -30: name = 'Fr. Guiana'
        area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:]))); shapes.append((area, name, p))
names = sorted({n for _, n, _ in shapes}); im = Image.new('L', (W, H)); d = ImageDraw.Draw(im)
# Контур, который переходит через 180-й меридиан, разворачиваем в сплошной и рисуем трижды со сдвигом на круг; вокруг полюса замыкаем по краю карты
def flat(p):
    q = [p[0]]
    for x, y in p[1:]:
        while x - q[-1][0] > 180: x -= 360
        while x - q[-1][0] < -180: x += 360
        q.append((x, y))
    return q + [(q[-1][0], -90), (q[0][0], -90)] if abs(q[-1][0] - q[0][0]) > 300 else q
for _, n, p in sorted(shapes, reverse=True):
    q = flat(p)
    for s in (-360, 0, 360): d.polygon([((x + s + 180) / 360 * W, (90 - y) / 180 * H) for x, y in q], fill=names.index(n) + 1)
A = np.asarray(im).reshape(-1); cut = np.flatnonzero(np.diff(A)) + 1; st = np.concatenate([[0], cut]); ln = np.diff(np.concatenate([st, [A.size]])); out = bytearray()
for v, n in zip(A[st], ln):
    while n > 0: k = min(int(n), 65535); out += bytes([v, k & 255, k >> 8]); n -= k
gzip.GzipFile('assets/earth.bin.gz', 'wb', mtime=0).write(bytes(out))
land = lambda n: 'Африка' if n in AFRICA else 'Северная Америка' if n in NORTH else 'Южная Америка' if n in SOUTH else 'Океания' if n in OCEANIA else 'Австралия' if n == 'Australia' else 'Антарктида' if n == 'Antarctica' else 'Евразия'
groups = {}
for i, n in enumerate(names): groups.setdefault(land(n), []).append(i + 1)
print(len(names), 'стран,', len(gzip.compress(bytes(out))), 'байт'); print(json.dumps(groups, ensure_ascii=False)); print({n: i + 1 for i, n in enumerate(names)})
for l in (AFRICA, NORTH, SOUTH, OCEANIA): print([n for n in l if n not in names])
