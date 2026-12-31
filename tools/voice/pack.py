"""Сжимает лучшие записи из master/ и собирает voice/heroes.bin (реплики), voice/lesson.bin (задания и числа), voice/english.bin и voice/voice.json.
  python pack.py [кбит/с]     обычно 16; 24 чуть чище и в полтора раза тяжелее"""
import json, os, re, subprocess, sys; EN = bool(os.environ.get('EN'));  # EN=1: английские записи -> voice/en.json, en-heroes.bin, en-lesson.bin
from concurrent.futures import ThreadPoolExecutor
os.chdir(os.path.dirname(os.path.abspath(__file__))); import numpy as np, soundfile as sf
BR = int(sys.argv[1]) if len(sys.argv) > 1 else 16; HZ = 16000 if BR < 24 else 24000; M, OUT = 'master/', '../../voice/'; Q = json.load(open(M + ('queue-en.json' if EN else 'queue.json'))); H = json.load(open('script.json'))['hosts']; best = {}
cost = lambda r: (1 - r['m']) * 8 + len(r['bad']) * .8 + r['odd'] * 2
for l in open(M + ('done-en.jsonl' if EN else 'done.jsonl')):
    r = json.loads(l)
    if r['e'] == 'dr' and (r['k'] not in best or cost(r) < cost(best[r['k']])): best[r['k']] = r
def mp3(r):  # одна громкость у всех, мягкие края
    a, sr = sf.read(r['f'], dtype='float32'); q = sr // 100; e = np.array([np.sqrt((a[k:k + q] ** 2).mean()) for k in range(0, max(q, len(a) - q), q)]); a = a * min(.14 / np.sqrt((e[e > np.percentile(e, 95) * .25] ** 2).mean()), .95 / np.abs(a).max())
    n = min(sr // 200, len(a) // 4); a[:n] *= np.linspace(0, 1, n); n = min(sr // 66, len(a) // 4); a[-n:] *= np.linspace(1, 0, n)
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-ar', str(HZ), '-c:a', 'libmp3lame', '-b:a', f'{BR}k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], input=a.astype('<f4').tobytes(), capture_output=True, check=True).stdout
old = {'#': 1} if EN else json.load(open(OUT + 'voice.json')); names = ['en-heroes.bin', 'en-lesson.bin'] if EN else ['heroes.bin', 'lesson.bin', 'english.bin']; src = ['voice.bin', 'more.bin', 'world.bin'] if '#' not in old else names; en = {k: v for k, v in old.items() if re.search('[a-z]', k) and '|' not in k and not re.fullmatch(r'\d+f', k)}
E = {k: open(OUT + src[(v + [0])[2]], 'rb').read()[v[0]:v[0] + v[1]] for k, v in en.items()} if len(en) < 40 else (lambda B: {k: B[(v + [0])[2]][v[0]:v[0] + v[1]] for k, v in en.items()})([open(OUT + f, 'rb').read() if os.path.exists(OUT + f) else b'' for f in src])
# Программа распознавания записала их русскими буквами или созвучным словом (cents = sense, 80 = AT), сама запись верная
OK = {'ding shell knock louder', '×', 'plus secret number equals', 'minus secret number equals', 'cents', 'buy', 'write', 'australia takes up a whole continent', 'centimeters in a decimeter and', 'decimeters in a meter and', 'millimeters in a centimeter', 'master planer', 'marshmallow the ballerina', 'c', 'j', 'y', 'knee', 'dragon|80', 'owl|80', 'owl|80f', 'boss|80', 'boss|80f', 'goblin|80'} if EN else set()
use = [q for q in Q if q['k'] in best and (best[q['k']]['m'] >= .5 or q['k'] in OK)]; idx, B = {'#': H}, [bytearray() for _ in names]
with ThreadPoolExecutor(8) as p:
    for q, b in zip(use, p.map(lambda q: mp3(best[q['k']]), use)): f = 0 if q['line'] and ('t' in q) else 1; idx[q['k']] = [len(B[f]), len(b), f]; B[f] += b
for k, b in E.items(): idx[k] = [len(B[2]), len(b), 2]; B[2] += b
for f, b in zip(names, B): open(OUT + f, 'wb').write(b)
json.dump(idx, open(OUT + ('en.json' if EN else 'voice.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('записей', len(idx) - 1, 'из очереди', len(use), '/', len(Q), 'английских', len(E), '|', ', '.join(f'{f} {len(b) / 1e6:.1f} МБ' for f, b in zip(names, B)), '| звука', round(sum(best[q['k']]['d'] for q in use) / 60), 'мин')
