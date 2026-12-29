"""Записывает master/queue.json голосами из script.json. Готовое не трогает, можно прервать и продолжить.
  python record.py голос,голос|all [кругов]     длинные реплики читает Drama 3 с пометкой настроения, короткие куски и числа Qwen с ударениями
Каждую запись слушают две программы: слова (Parakeet) и ударения (meter2). Брак пишется заново, остаётся лучшая попытка."""
from base import *; alone(); import hashlib, tempfile, time; from concurrent.futures import ThreadPoolExecutor
import mlx.core as mx; from mlx_audio.tts.utils import load_model; from mlx_audio.stt.utils import load_model as load_stt
from items import num, speak, match
mx.set_cache_limit(int(1e9));  # предел памяти не ставить: сама Drama 3 занимает 24 ГБ, с пределом она вчетверо медленнее
C = json.load(open('script.json'))['cast']; Q = json.load(open(M + 'queue.json')); who = [v for v in C if C[v].get('ref_text')] if sys.argv[1] == 'all' else sys.argv[1].split(','); N = int(sys.argv[2]) if len(sys.argv) > 2 else 3
MF = M + 'marks.json'; MK = json.load(open(MF)) if os.path.exists(MF) else {}; DONE = M + 'done.jsonl'; best = {}; T0 = time.time(); TMP = tempfile.mkdtemp() + '/a.wav'
log = lambda *a: print(f'[{(time.time() - T0) / 60:.1f} мин]', *a, flush=True); ref = lambda v: next(p for p in (f'{M}ref/{v}.wav', f'cast/{v}.mp3') if os.path.exists(p))
def text(q):
    if 'num' in q: n = q['num']; return num(int(n.strip('f'))).capitalize() + ('.' if n[-1] == 'f' else ',')
    return speak(q['x']) if 'x' in q else q['t'].replace(' = ', ' это ')
ok = lambda r: not r['bad'] and r['m'] >= (.99 if r['n'] < 13 else .9)
cost = lambda r: (1 - r['m']) * 8 + len(r['bad']) * .8 + r['odd'] * 2
def add(r):
    r['tries'] = best.get(r['k'], {}).get('tries', 0) + 1
    if r['k'] not in best or cost(r) < cost(best[r['k']]): best[r['k']] = r
    else: best[r['k']]['tries'] = r['tries']
if os.path.exists(DONE):
    for l in open(DONE): add(json.loads(l))
ANCH = sf.read('anchor_ru.wav', dtype='float32')[0]; st = load_stt(MODEL['stt']); ENG = {}; pool = ThreadPoolExecutor(1); out = open(DONE, 'a')
def eng(e):
    if e not in ENG: ENG[e] = CF() if e == 'cf' else load_model(MODEL['dr'])
    return ENG[e]
def hear(q, a, sr, e, mk):
    t = q['say']; n = len(t); x = a
    if n < 26: x = np.concatenate([ANCH, np.zeros(6000, 'f4'), a if sr == 24000 else __import__('librosa').resample(a, orig_sr=sr, target_sr=24000), np.zeros(4000, 'f4')])
    sf.write(TMP, x, 24000 if n < 26 else sr); h = st.generate(TMP).text.strip()
    if n < 26: h = re.sub(r'^.*?слов[оау]\W*', '', h, count=1, flags=re.I | re.S)
    d = len(a) / sr; f = f"{M}{q['v']}/{hashlib.md5(q['k'].encode()).hexdigest()[:12]}_{best.get(q['k'], {}).get('tries', 0)}{e[:2]}.flac"; os.makedirs(os.path.dirname(f), exist_ok=True); sf.write(f, np.clip(a, -1, 1), sr)
    return dict(k=q['k'], v=q['v'], f=f, h=h, m=round(match(t, h), 3), n=n, d=round(d, 2), odd=int(not .035 * n < d < .5 + .2 * n), e=e)
def finish(r, a, sr, t, mk): r['bad'] = stress(a, sr, t, mk) if AC in mk else []; return r
def run(batch, e, R):
    v = batch[0]['v']; seed = 1000 * R + len(best) % 997; res = []
    for q in batch:
        if q['say'] not in MK: MK[q['say']] = mark(q['say'])
    if e == 'list':  # короткие куски: по одному модель их обрывает, поэтому читает списком по шесть, а мы режем; в повторах списки короче
        w = max(3, 6 - R); rows = [batch[i:i + w] for i in range(0, len(batch), w)]; A = []
        for r, a in zip(rows, eng('cf').say([' '.join(MK[q['say']] for q in r) for r in rows], ref(v), mark_ref(v), seed)): A += [(x, 24000) for x in split(a.astype('f4'), 24000, [q['say'] for q in r]) or [np.zeros(4800, 'f4')] * len(r)]
    elif e == 'cf': A = [(a, 24000) for a in eng('cf').say([MK[q['say']] for q in batch], ref(v), mark_ref(v), seed)]
    else:
        A = []; mx.random.seed(seed)
        for q in batch:
            o = []; 
            for r in eng('dr').generate((q.get('tag') + ' ' if q.get('tag') else '') + q['say'], ref_audio=ref(v), ref_text=C[v]['ref_text'].replace(AC, '')): o.append(np.array(r.audio)); sr = r.sample_rate
            A.append((np.concatenate(o) if o else np.zeros(2400, 'f4'), sr if o else 24000)); breathe()
        mx.clear_cache()
    for q, (a, sr) in zip(batch, A): a = trim(a.astype('f4'), sr); res.append(pool.submit(finish, hear(q, a, sr, e, MK[q['say']]), a, sr, q['say'], MK[q['say']]))
    return res
def mark_ref(v):
    t = C[v]['ref_text']; return t if AC in t else MK.setdefault(t, mark(t))
def flush(res):
    for x in res: r = x.result(); out.write(json.dumps(r, ensure_ascii=False) + '\n'); add(r)
    out.flush()
for q in Q: q['say'] = text(q)
sec = lambda: sum(r['d'] for r in best.values())
for R in range(N):
    for v in who:
        todo = [q for q in Q if q['v'] == v and (q['k'] not in best or not ok(best[q['k']]) and best[q['k']]['tries'] <= R)]
        short = lambda q: len(q['say']) < 26 and not q['line']; long = [q for q in todo if not short(q)]; plain = lambda q: 'x' in q and bool(re.search('метр', q['say']))  # задачи с мерами: сотни одинаковых, Qwen читает их чисто и быстрее
        for e, L in (('dr', [q for q in long if R != 2 and not plain(q)]), ('cf', [q for q in long if R == 2 or plain(q)]), ('list', [q for q in todo if short(q)])):
            L.sort(key=lambda q: (q['say'][-1], len(q['say']), q['k'])); size = dict(cf=12, dr=4, list=36)[e]; wait = []
            for i in range(0, len(L), size):
                wait.append(run(L[i:i + size], e, R)); 
                flush(wait.pop(0)); breathe()
            for w in wait: flush(w)
        if todo: json.dump(MK, open(MF, 'w'), ensure_ascii=False); mine = [best[q['k']] for q in Q if q['v'] == v and q['k'] in best]; log(f'круг {R + 1}', v, 'записано', len(todo), 'чисто', sum(map(ok, mine)), 'из', len(mine), 'всего', len(best), 'звука', round(sec() / 60), 'мин')
log('готово', len(best), 'не чисто', sum(not ok(r) for r in best.values()))
