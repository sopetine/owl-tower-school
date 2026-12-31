"""Записывает master/queue.json голосами из script.json. Готовое не трогает, можно прервать и продолжить.
  python record.py голос,голос|all [кругов]     всё читает Drama 3 с пометкой настроения
  EN=1 python record.py ...     английская очередь queue-en.json: свои образцы cast-en, свои папка master/en и список done-en.jsonl
Каждую запись слушают две программы: слова (Parakeet) и ударения (meter2). Брак пишется заново, остаётся лучшая попытка."""
from base import *; alone(); import hashlib, tempfile, time; from concurrent.futures import ThreadPoolExecutor
import mlx.core as mx; from mlx_audio.tts.utils import load_model; from mlx_audio.stt.utils import load_model as load_stt
from items import num, speak, match, match_en
mx.set_cache_limit(int(1e9));  # предел памяти не ставить: сама Drama 3 занимает 24 ГБ, с пределом она вчетверо медленнее
EN = bool(os.environ.get('EN')); C = json.load(open('script.json'))['cast']; Q = json.load(open(M + ('queue-en.json' if EN else 'queue.json'))); OUT = M + ('en/' if EN else '')
if EN:  # у кого нет английского образца, говорит по-английски своим русским голосом
    for v, t in json.load(open('cast-en/text.json')).items(): C[v] = dict(ref_text=t, en=1)
if EN and not os.path.exists('anchor_en.wav'): sys.exit('нет anchor_en.wav')
who = [v for v in C if C[v].get('ref_text')] if sys.argv[1] == 'all' else sys.argv[1].split(','); N = int(sys.argv[2]) if len(sys.argv) > 2 else 3
MF = M + 'marks.json'; MK = json.load(open(MF)) if os.path.exists(MF) else {}; DONE = M + ('done-en.jsonl' if EN else 'done.jsonl'); best = {}; T0 = time.time(); TMP = tempfile.mkdtemp() + '/a.wav'
log = lambda *a: print(f'[{(time.time() - T0) / 60:.1f} мин]', *a, flush=True); ref = lambda v: f'cast-en/{v}.mp3' if EN and C[v].get('en') else next(p for p in (f'{M}ref/{v}.wav', f'cast/{v}.mp3') if os.path.exists(p))
def text(q):
    if EN: return q['t']
    if 'num' in q: n = q['num']; return num(int(n.strip('f'))).capitalize() + ('.' if n[-1] == 'f' else ',')
    return speak(q['x']) if 'x' in q else q['t'].replace(' = ', ' это ')
ok = lambda r: not r['bad'] and r['m'] >= (.99 if r['n'] < 13 else .9)
cost = lambda r: (1 - r['m']) * 8 + len(r['bad']) * .8 + r['odd'] * 2
def add(r):
    r['tries'] = best.get(r['k'], {}).get('tries', 0) + 1
    if r['k'] not in best or cost(r) < cost(best[r['k']]): best[r['k']] = r
    else: best[r['k']]['tries'] = r['tries']
if os.path.exists(DONE):
    for l in open(DONE):
        r = json.loads(l)
        if r['e'] == 'dr': add(r)  # старые записи Qwen не берём
ANCH = sf.read('anchor_en.wav' if EN else 'anchor_ru.wav', dtype='float32')[0]; st = load_stt(MODEL['stt']); ENG = {}; pool = ThreadPoolExecutor(1); out = open(DONE, 'a')
def eng(e):
    if e not in ENG: ENG[e] = load_model(MODEL['dr'])
    return ENG[e]
def hear(q, a, sr, e, mk):
    t = q['say']; n = len(t); x = a
    if n < 26: x = np.concatenate([ANCH, np.zeros(6000, 'f4'), a if sr == 24000 else __import__('librosa').resample(a, orig_sr=sr, target_sr=24000), np.zeros(4000, 'f4')])
    sf.write(TMP, x, 24000 if n < 26 else sr); h = st.generate(TMP).text.strip()
    if n < 26: h = re.sub(r'^.*?word\W*' if EN else r'^.*?слов[оау]\W*', '', h, count=1, flags=re.I | re.S)
    d = len(a) / sr; f = f"{OUT}{q['v']}/{hashlib.md5(q['k'].encode()).hexdigest()[:12]}_{time.time_ns() // 1000}{e}.flac"; os.makedirs(os.path.dirname(f), exist_ok=True); sf.write(f, np.clip(a, -1, 1), sr)
    return dict(k=q['k'], v=q['v'], f=f, h=h, m=round((match_en if EN else match)(t, h), 3), n=n, d=round(d, 2), odd=int(not .035 * n < d < .5 + .2 * n), e=e)
def finish(r, a, sr, t, mk): r['bad'] = stress(a, sr, t, mk) if AC in mk else []; return r
def run(batch, e, R):
    v = batch[0]['v']; seed = 1000 * R + len(best) % 997; res = []
    for q in batch:
        if q['say'] not in MK: MK[q['say']] = q['say'] if EN else mark(q['say'])
    mx.random.seed(seed); A = []
    def read(t, tag=''):
        o = []; sr = 24000
        for r in eng('dr').generate((tag + ' ' if tag else '') + t, ref_audio=ref(v), ref_text=C[v]['ref_text'].replace(AC, '')): o.append(np.array(r.audio)); sr = r.sample_rate
        breathe(); return (np.concatenate(o) if o else np.zeros(2400, 'f4')).astype('f4'), sr
    for q in batch: A.append(read(q['say'], q.get('tag')))
    mx.clear_cache()
    for q, (a, sr) in zip(batch, A): a = trim(a.astype('f4'), sr); res.append(pool.submit(finish, hear(q, a, sr, e, MK[q['say']]), a, sr, q['say'], MK[q['say']]))
    return res
def flush(res):
    for x in res: r = x.result(); out.write(json.dumps(r, ensure_ascii=False) + '\n'); add(r)
    out.flush()
for q in Q: q['say'] = text(q)
sec = lambda: sum(r['d'] for r in best.values())
for R in range(N):
    for v in who:
        todo = [q for q in Q if q['v'] == v and (q['k'] not in best or not ok(best[q['k']]) and best[q['k']]['tries'] <= R)]
        for e, L in (('dr', todo),):
            L.sort(key=lambda q: (q['say'][-1], len(q['say']), q['k'])); size = 4; wait = []
            for i in range(0, len(L), size):
                wait.append(run(L[i:i + size], e, R)); 
                flush(wait.pop(0)); breathe()
            for w in wait: flush(w)
        if todo: EN or json.dump(MK, open(MF, 'w'), ensure_ascii=False); mine = [best[q['k']] for q in Q if q['v'] == v and q['k'] in best]; log(f'круг {R + 1}', v, 'записано', len(todo), 'чисто', sum(map(ok, mine)), 'из', len(mine), 'всего', len(best), 'звука', round(sec() / 60), 'мин')
log('готово', len(best), 'не чисто', sum(not ok(r) for r in best.values()))
