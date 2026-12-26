"""Слышит, на каком слоге ударение: нейросетевой голос часто говорит «мАшина» или «остАлось».
Маленькая модель звуков учится на наших же записях, правильные ударения лежат в stress.txt (два больших гласных = можно и так, и так).
  python tools/voice/stress.py    показать фразы с неверным ударением и слова, которых ещё нет в словаре. make.py перезапишет такие фразы сам."""
import os, re, subprocess, sys, numpy as np, librosa
from concurrent.futures import ProcessPoolExecutor
V = 'аоуыиэяюеё'; DEV = dict(zip('бвгджз', 'пфктшс')); LONG = set('AOUYIEauyxi'); HERE = os.path.dirname(os.path.abspath(__file__)); words = lambda t: re.findall('[а-яё]+', t.lower()); syl = lambda w: sum(c in V for c in w)
def load():
    D, C = {}, {}
    for t in open(HERE + '/stress.txt', encoding='utf-8').read().split():
        ws = t.split('_')
        for j, w in enumerate(ws):
            ok = {n for n, c in enumerate(c for c in w if c.lower() in V) if c.isupper()}
            if len(ws) < 2: D[w.lower()] = ok
            elif ok: C.setdefault(w.lower(), []).append((j, t.lower().split('_'), ok))
    return D, C
D, C = load()
def right(t, i, w):  # какие ударения верны. Иногда это зависит от фразы: «из_лЕса», но «влажные_лесА»
    for j, near, ok in C.get(w, ()):
        if words(t)[max(0, i - j):][:len(near)] == near: return ok
    if w == 'стоит': return {0} if re.search(r'^(?!Где|Здесь|Какое|Чего|Рядом)[А-ЯЁ][а-яё]+ стоит,|Сколько стоит|не больше|дешевле|дороже', t) else {1}
    if w == 'числа': return {1} if re.search(r'(?i)(два|три|четыре|от|до|этого|какого|первого|второго|среднего) числа', t) else {0} if re.search(r'(?i)(лови|чётные|все|эти|сложи|соседние|разные) числа', t) else {0, 1}
    if w == 'муки': return {1}
    return D.get(w) or ({syl(w[:w.index('ё')])} if 'ё' in w else None)  # ё ударная, но не в слове «четырёхугольник»
# ——— Буквы в звуки: ударная гласная = заглавная, безударные «о» и «а» совпадают, согласные оглушаются
def phones(w, k):
    out, vow, n = [], [], -1
    for i, c in enumerate(w):
        if c in V:
            n += 1; hard = i > 0 and w[i - 1] in 'жшц'
            if c in 'яюеё' and (i == 0 or w[i - 1] in V + 'ьъ'): out.append('j')
            p = {'а': 'A', 'я': 'A', 'о': 'O', 'ё': 'O', 'у': 'U', 'ю': 'U', 'ы': 'Y', 'и': 'Y' if hard else 'I'}.get(c, 'E') if n == k else 'u' if c in 'ую' else 'y' if c == 'ы' or hard and c in 'ие' else ('a' if n == k - 1 or i == 0 else 'x') if c in 'оа' else 'x' if c == 'я' and i == len(w) - 1 else 'i'
            vow.append(len(out)); out.append(p)
        elif c not in 'ьъ':
            r = re.sub('[ьъ]', '', w[i + 1:]); soft = w[i + 1:i + 2] and w[i + 1] in 'яюеёиь' and c not in 'жшцчщй'; c = DEV[c] if c in DEV and (not r or r[0] in 'пфктшсхцчщ') else c; c = 'j' if c == 'й' else c + "'" * bool(soft)
            if out and out[-1][0] == c[0] and c != 'j': out[-1] = c
            else: out.append(c)
    return out, vow
size = lambda p: 3 if p in LONG else 2
def net(ws, st):  # фраза = слова через необязательную паузу: состояния, что можно пропустить, где гласные и слова
    Q, opt, vows, seg = [('_', 0)], [False], [], []
    for n, w in enumerate(ws):
        if n: Q.append(('sp', 0)); opt.append(True)
        ph, vow = phones(w, st[n]); a = len(Q); pos = []
        for j, p in enumerate(ph):
            if j in vow: pos.append((len(Q), len(Q) + size(p)))
            Q += [(p, s) for s in range(size(p))]; opt += [False] * size(p)
        vows.append(pos); seg.append((a, len(Q)))
    return Q + [('_', 1)], np.array(opt + [False]), vows, seg
def path(B, opt):  # самый вероятный путь по состояниям
    T, N = B.shape; d = np.full(N, -1e9); d[:2] = B[0, :2]; back = np.zeros((T, N), 'i1'); skip = np.zeros(N, bool); skip[2:] = opt[1:-1]
    for t in range(1, T):
        u = np.full(N, -1e9); u[1:] = d[:-1]; z = np.full(N, -1e9); z[2:] = np.where(skip[2:], d[:-2], -1e9); m = np.stack([d, u, z]); b = m.argmax(0); back[t] = b; d = m[b, np.arange(N)] + B[t]
    n = N - 1 if d[-1] > d[-2] else N - 2; s = d[n]; P = np.empty(T, int)
    for t in range(T - 1, -1, -1): P[t] = n; n -= int(back[t, n])
    return s, P
def feats(a):  # звук: окраска, громкость и высота каждые 10 мс
    a = np.asarray(a, 'f4'); x = a / (np.sqrt((a ** 2).mean()) + 1e-6) * .1; m = librosa.feature.mfcc(y=x, sr=24000, n_mfcc=13, n_fft=600, hop_length=240, n_mels=40, fmin=60, fmax=8000)
    return np.vstack([m, librosa.feature.delta(m, width=5) * 3]).T.astype('f4'), 20 * np.log10(librosa.feature.rms(y=a, frame_length=600, hop_length=240)[0] + 1e-5), np.log2(librosa.yin(a, fmin=110, fmax=520, sr=24000, frame_length=1200, hop_length=240))
def decode(q): b = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'mp3', '-i', '-', '-f', 's16le', '-ac', '1', '-ar', '24000', '-'], input=q[1], capture_output=True).stdout; return q[0], feats(np.frombuffer(b, dtype='<i2').astype('f4') / 32768)
class Ear:
    def __init__(s, clips, log=lambda *a: 0):  # clips [(текст, mp3)]
        with ProcessPoolExecutor(6) as ex: s.data = list(ex.map(decode, clips, chunksize=16))
        X = np.concatenate([f[0] for _, f in s.data]); v = X.var(0); s.far = (X.mean(0), 1 / v, -.5 * np.log(v).sum()); s.m = {}
        for r in range(8):
            A = {}
            for t, (x, *_) in s.data:
                ws = words(t); Q, opt, *_ = net(ws, [min(right(t, i, w) or {0}) for i, w in enumerate(ws)])
                if len(x) < len(Q) * .8: continue
                P = path(s.lik(x, Q), opt)[1] if r else np.minimum(np.arange(len(x)) * len(Q) // len(x), len(Q) - 1)
                for j in np.unique(P): q = x[P == j]; a = A.setdefault(Q[j], [0, 0, 0]); a[0] += len(q); a[1] = a[1] + q.sum(0); a[2] = a[2] + (q.astype('f8') ** 2).sum(0)
            s.m = {q: (a / c, 1 / z, -.5 * np.log(z).sum()) for q, (c, a, b) in A.items() if c > 15 for z in [np.maximum(b / c - (a / c) ** 2, v * .05)]}; s.m.setdefault(('sp', 0), s.m[('_', 1)])
        s.rows = [r for t, f in s.data for r in s.vowels(t, f)]; s.w = {q: s.fit([r for r in s.rows if (r['n'] > 1) == q]) for q in (True, False)}; log('слух обучен на', len(s.data), 'записях')
    def lik(s, x, Q): mu, iv, c = (np.array(z) for z in zip(*[s.m.get(q) or s.m.get((q[0][0], q[1])) or s.far for q in Q])); return c - .5 * ((x[:, None] - mu) ** 2 * iv).sum(-1)
    def vowels(s, t, f):  # для каждого слова: длительность, громкость, высота гласных и насколько звук похож на ударный
        x, e, F = f; ws = words(t); Q, opt, vows, seg = net(ws, [min(right(t, i, w) or {0}) for i, w in enumerate(ws)]); out = []
        if len(x) < len(Q) * .8: return out
        P = path(s.lik(x, Q), opt)[1]
        for i, w in enumerate(ws):
            fr = np.where((P >= seg[i][0]) & (P < seg[i][1]))[0]; K = syl(w)
            if K < 2 or len(fr) < 4: continue
            o = []
            for lo, hi in vows[i]: q = np.where((P >= lo) & (P < hi))[0]; q = q if len(q) else fr[:1]; c = q[len(q) // 5:max(len(q) // 5 + 1, len(q) - len(q) // 5)]; o.append([np.log(len(q) + .5), e[q].max(), np.median(F[c]), F[c].max(), e[q].mean()])
            o = np.array(o); o -= [0, o[:, 1].max(), np.median(o[:, 2]), o[:, 3].max(), o[:, 4].max()]; y = x[max(0, fr[0] - 1):fr[-1] + 2]; sc = []
            for k in range(K): R = net([w], [k]); sc.append(path(s.lik(y, R[0]), R[1])[0] if len(y) > 3 else 0)
            sc = np.array(sc); last = i == len(ws) - 1; v = [c for c in w if c in V]
            out.append(dict(i=i, w=w, n=len(ws), ok=right(t, i, w), o=o, s=np.maximum((sc - sc.max()) / 60, -4), c=[({'я': 'а', 'ю': 'у', 'ё': 'о', 'э': 'е'}.get(v[j], v[j]), 'open' if j == K - 1 and w[-1] in V else 'last' if j == K - 1 else 'first' if j == 0 else 'mid', last) for j in range(K)]))
        return out
    def fit(s, R):  # какие признаки выдают ударную гласную; явные ошибки голоса из учёбы выпадают
        R = [r for r in R if r['ok'] and len(r['ok']) == 1]; A = {}
        for r in R:
            for c, o in zip(r['c'], r['o']): A.setdefault(c, []).append(o)
        g = np.concatenate([np.array(a) for a in A.values()]).mean(0); mu = {c: (np.sum(a, 0) + 8 * g) / (len(a) + 8) for c, a in A.items()}; w = None
        for _ in range(4):
            B = {}
            for r in R:
                if w is None or s.prob(r, (w, mu, g))[min(r['ok'])] > .08: B.setdefault(len(r['c']), []).append((s.row(r, mu, g), min(r['ok'])))
            B = [(np.stack([x for x, _ in b]), np.array([k for _, k in b])) for b in B.values()]; N = sum(len(y) for _, y in B); w = np.zeros(8); v = w * 0
            for _ in range(300):
                d = 2e-4 * N * w
                for x, y in B: z = x @ w; p = np.exp(z - z.max(1, keepdims=True)); p /= p.sum(1, keepdims=True); d = d + np.einsum('nk,nkf->f', p, x) - x[np.arange(len(y)), y].sum(0)
                v = .9 * v - .5 * d / N; w = w + v
        return w, mu, g
    def row(s, r, mu, g): o = np.array([x - mu.get(c, g) for c, x in zip(r['c'], r['o'])]); o[:, 0] -= o[:, 0].mean(); K = len(o); return np.column_stack([o, r['s'], [[k == K - 1, k == 0] for k in range(K)]])
    def prob(s, r, M): x = s.row(r, *M[1:]) @ M[0]; p = np.exp(x - x.max()); return p / p.sum()
    def judge(s, r): p = s.prob(r, s.w[r['n'] > 1]); k = int(p.argmax()); return float(sum(p[j] for j in r['ok'])) if r['ok'] else None, k
    def check(s, t, a): return [(r['i'], r['w'], *s.judge(r)) for r in s.vowels(t, feats(a))]  # [(номер, слово, вероятность верного ударения, где слышно)]
def show(w, k): n = -1; return ''.join(c.upper() if c in V and (n := n + 1) == k else c for c in w)
def hint(t, bad, way):  # подсказать голосу ударение в словах с номерами bad: 1 «горА», 2 «горá», 3 «асИна». Знак ударения и двойную гласную не ставим: они портят звук
    n = -1
    def one(m):
        nonlocal n; n += 1; w = m[0]; ok = right(t, n, w.lower()); j = -1; o = p = ''
        if n not in bad or not ok or syl(w.lower()) < 2: return w
        for i, c in enumerate(w):
            if c.lower() in V:
                j += 1
                if j == min(ok): c = dict(zip('аеоуиАЕОУИ', 'áéóýѝÁÉÓÝЍ')).get(c, c.upper()) if way == 2 or c.isupper() else c.upper()
                elif way == 3 and c in 'Оо': c = 'А' if i == 0 and c == 'О' else 'а'
                elif way == 3 and c in 'ея' and p and p not in V + 'ьъ' and (c == 'е' or i < len(w) - 1): c = 'ы' if p in 'жшц' else 'и'
            o += c; p = w[i].lower()
        return o
    return re.sub('[А-Яа-яЁё]+', one, t) if way else t
def recorded(idx, items): files = [open(f'{HERE}/../../voice/{f}', 'rb').read() if os.path.exists(f'{HERE}/../../voice/{f}') else b'' for f in ('voice.bin', 'more.bin', 'world.bin')]; return [(i, files[(idx[i['k']] + [0])[2]][idx[i['k']][0]:sum(idx[i['k']][:2])]) for i in items if i['v'] == 'ru' and i['k'] in idx and words(i['t'])]
def audit(idx, items, log=print):  # слух и записанные фразы с неверным ударением {ключ: номера слов}
    L = recorded(idx, items); ear = Ear([(i['t'], b) for i, b in L], log); bad = {}
    for (i, _), (t, f) in zip(L, ear.data):
        w = {r['i'] for r in ear.vowels(t, f) if (ear.judge(r)[0] or 1) < .25}
        if w: bad[i['k']] = w
    return ear, bad
if __name__ == '__main__':
    import json; os.chdir(HERE)
    from items import items
    I = items(); ear, bad = audit(json.load(open('../../voice/voice.json')), I); G = {}
    for t, f in ear.data:
        for r in ear.vowels(t, f):
            p, k = ear.judge(r)
            if p is None: G.setdefault(r['w'], []).append(k)
            elif p < .25: print(f"{show(r['w'], k)}  «{t}»")
    print('неверных фраз', len(bad), 'из', len(ear.data)); print('нет в словаре, так слышно (проверьте и допишите в stress.txt):', ' '.join(show(w, max(set(k), key=k.count)) for w, k in sorted(G.items())))
