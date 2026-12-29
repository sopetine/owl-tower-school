"""Придумывает новые голоса по описанию из script.json (design + ref_text): по 5 проб, лучшая ложится в master/ref/имя.wav.
  python design.py имя,имя [проб]
Лучшая: чистые слова и ударения, живая интонация и непохожесть на уже готовые голоса."""
from base import *; alone(); import librosa, time, mlx.core as mx; from mlx_audio.tts.utils import load_model; from mlx_audio.stt.utils import load_model as load_stt
from items import match
C = json.load(open('script.json'))['cast']; ids = sys.argv[1].split(','); K = int(sys.argv[2]) if len(sys.argv) > 2 else 5; T0 = time.time(); os.makedirs(M + 'try', exist_ok=True)
def look(a):  # отпечаток тембра: высота и средний спектр
    x = librosa.resample(a, orig_sr=24000, target_sr=16000); f, v, _ = librosa.pyin(x, fmin=50, fmax=700, sr=16000, frame_length=1024, hop_length=640); f = f[v & ~np.isnan(f)]; f = f if len(f) > 5 else np.array([150.])
    return np.r_[np.log2(np.median(f)) * 6, librosa.feature.mfcc(y=x, sr=16000, n_mfcc=14)[1:].mean(1) / 9], float(np.median(f)), float(np.std(12 * np.log2(f / np.median(f))))
have = {p: look(sf.read(p, dtype='float32')[0])[0] for p in glob.glob(M + 'ref/*.wav') if os.path.basename(p)[:-4] not in ids}
m = load_model(MODEL['design']); jobs = [(v, k) for v in ids for k in range(K)]; A = {}
for b in range(0, len(jobs), 4):
    ch = jobs[b:b + 4]; mx.random.seed(700 + b); o = [[] for _ in ch]
    for r in m.batch_generate(texts=[C[v]['ref_text'] for v, _ in ch], instructs=[C[v]['design'] + ' Native Russian speaker.' for v, _ in ch], lang_code='russian', temperature=.9, max_tokens=230): o[r.sequence_idx].append(np.array(r.audio))
    for j, x in zip(ch, o): A[j] = trim(np.concatenate(x)) if x else None
    mx.clear_cache(); breathe(); print(b + len(ch), 'из', len(jobs), round(time.time() - T0), 'с', flush=True)
del m; mx.clear_cache(); st = load_stt(MODEL['stt'])
for v in ids:
    t = C[v]['ref_text']; mk = mark(t); R = []; breathe()
    for k in range(K):
        a = A[v, k]
        if a is None or not 4 < len(a) / 24000 < 16: continue
        a = a * (.8 / np.abs(a).max()); f = f'{M}try/{v}_{k}.wav'; sf.write(f, a, 24000); w = match(t, st.generate(f).text); bad = stress(a, 24000, t, mk); l, f0, sp = look(a); near = min(np.linalg.norm(l - q) for q in have.values())
        R.append(((1 - w) * 12 + len(bad) * .7 - min(near, 4) * .5 - min(sp, 5) * .12, f, l, round(w, 2), bad, round(f0), round(near, 1), round(len(a) / 24000, 1)))
    b = min(R, key=lambda r: r[0]); sf.write(f'{M}ref/{v}.wav', sf.read(b[1])[0], 24000); have[v] = b[2]; print(v, *b[3:], flush=True)
