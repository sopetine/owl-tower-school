"""Общее для записи голосов: пути, модели, ударения, проверка записи. Нужны пакеты mlx-audio, soundfile, librosa, torch, ruaccent."""
import glob, json, os, re, sys, warnings; warnings.filterwarnings('ignore')
for k, v in dict(MLX_MAX_OPS_PER_BUFFER='8', MLX_MAX_MB_PER_BUFFER='16', OMP_NUM_THREADS='2', VECLIB_MAXIMUM_THREADS='2', METER2_THREADS='2', TOKENIZERS_PARALLELISM='false').items(): os.environ.setdefault(k, v)
FAST = bool(os.environ.get('FAST')); os.nice(0 if FAST else 15); os.chdir(os.path.dirname(os.path.abspath(__file__)))
import numpy as np, soundfile as sf
M = 'master/'; sys.path[:0] = [M + 'meter2']; os.environ.setdefault('METER2_HEAD', os.path.abspath(M + 'meter2/head.pt'))
AC, V = '\u0301', 'аеёиоуыэюяАЕЁИОУЫЭЮЯ'
MODEL = dict(dr='mlx-community/fish-audio-drama-3-4bit', cf='3Xj90Ibl4U/qwen3-tts-12hz-1.7b-ru-stress-cf-mlx8', design='mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit', stt='mlx-community/parakeet-tdt-0.6b-v3')
for k in ('dr', 'cf', 'design'):  # уже скачанную модель брать прямо из папки: по имени без сети она может не найтись
    r = MODEL[k]; d = glob.glob(os.path.expanduser('~/.cache/huggingface/hub/models--' + r.replace('/', '--') + '/snapshots/*')); MODEL[k] = d[0] if d else r
_a = None
def mark(t):  # знак ударения после гласной; односложные слова и «ё» без знака
    global _a
    if _a is None:
        from ruaccent import RUAccent; _a = RUAccent(); _a.load(model='large')
    w = lambda m: m[0].replace('+', '') if sum(c in V for c in m[0]) < 2 else re.sub(r'\+(.)', lambda k: k[1] + (AC if k[1] not in 'ёЁ' else ''), m[0])
    return re.sub(r'[А-Яа-яЁё+]+', w, _a.process_all(t))
def want(marked):  # какая гласная ударная в каждом слове
    out = []
    for m in re.finditer(r'[А-Яа-яЁё' + AC + r']+(?:-[А-Яа-яЁё' + AC + r']+)*', marked):
        n, hit = -1, None
        for i, c in enumerate(m[0]):
            if c in V:
                n += 1
                if c in 'ёЁ' and hit is None or m[0][i + 1:i + 2] == AC: hit = n
        out.append((m[0], hit, n + 1))
    return out
import threading; EAR = threading.Lock()
def judge(*a):
    from meter2 import judge as j
    with EAR: return j(*a)
def stress(a, sr, text, marked):  # слова, где ударение услышано не там
    return [w for (w, h, n), r in zip(want(marked), judge(a, sr, text)) if n > 1 and h is not None and r['best'] is not None and r['best'] != h and r['margin'] > .3]
LOCK = open(M + 'lock', 'w')
def alone():  # двое сразу вешают экран: видеокарта одна на всех
    import fcntl
    try: fcntl.flock(LOCK, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError: sys.exit('Запись уже идёт, вторую запускать нельзя')
_t = [0, 0]
def breathe():  # пауза после каждого куска: за компьютером работают = пятая часть времени остаётся экрану и браузеру; никого нет 5 минут = почти без пауз
    import subprocess, time
    now = time.time(); work = now - _t[0] if _t[0] else 1
    if now - _t[1] > 10 or not hasattr(breathe, 'busy'):
        h = re.search(r'"HIDIdleTime" = (\d+)', subprocess.run(['ioreg', '-c', 'IOHIDSystem', '-r', '-d', '1'], capture_output=True, text=True).stdout); breathe.busy = not h or int(h[1]) < 300e9; _t[1] = now
        free = re.search(r'free percentage: (\d+)', subprocess.run(['memory_pressure', '-Q'], capture_output=True, text=True).stdout)
        if free and int(free[1]) < 12: print('памяти мало, выгружаюсь', flush=True); os._exit(75)  # night.sh подождёт и продолжит
    time.sleep(min(20, max(.1, work * (.02 if FAST else .2 if breathe.busy else .05))))
    while os.getloadavg()[0] > os.cpu_count() * 1.2: time.sleep(10)
    _t[0] = time.time()
def trim(a, sr=24000):  # без тишины по краям
    q = sr // 100; e = np.array([np.sqrt((a[k:k + q] ** 2).mean()) for k in range(0, max(q, len(a) - q), q)]); on = np.where(e > max(.004, e.max() * .03))[0]
    if len(on) < 5: return a
    a = a[max(0, on[0] * q - sr // 30):(on[-1] + 1) * q + sr // 18].copy(); n = min(sr // 60, len(a) // 4); a[-n:] *= np.linspace(1, 0, n); return a
def split(a, sr, texts):  # одна запись со списком коротких фраз -> отдельные куски: слова находит meter2, режем в самом тихом месте между ними
    W = judge(a, sr, ' '.join(texts)); n = [len(re.findall(r'[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*', t)) for t in texts]; ends = np.cumsum(n); q = sr // 100
    if len(W) != ends[-1]: return None
    at = lambda i, k: W[i].get(k); cut = [0]
    for e in ends[:-1]:
        x, y = at(e - 1, 'end'), at(e, 'start')
        if x is None or y is None: return None
        x, y = int(max(0, x - .06) * 100), int((y + .04) * 100); r = [np.sqrt((a[k * q:(k + 1) * q] ** 2).mean()) for k in range(x, max(y, x + 1))]; low = np.where(np.array(r) <= min(r) * 1.5 + 1e-4)[0]; cut.append((x + int(np.median(low))) * q)
    return [trim(a[i:j], sr) for i, j in zip(cut, cut[1:] + [len(a)])]
class CF:  # Qwen с ударениями, пачкой; держит запись не короче .4 кадра на букву, иначе обрывает
    def __init__(s):
        import types, mlx.core as mx; from mlx_audio.tts.utils import load_model
        s.m = load_model(MODEL['cf']); eos = s.m.config.talker_config.codec_eos_token_id; orig = s.m._sample_token_batch
        def samp(logits, **k):
            if not k.get('suppress_tokens'): return orig(logits, **k)
            hold = mx.array([[s.step < n] for n in s.need]); s.step += 1; L = logits[:, -1, :]; L[:, eos:eos + 1] = mx.where(hold, mx.array(-1e9, L.dtype), L[:, eos:eos + 1]); return orig(L[:, None, :], **k)
        s.m._sample_token_batch = samp
    def say(s, marked, ref, ref_text, seed=0):
        import mlx.core as mx; n = [len(t.replace(AC, '')) for t in marked]; s.step = 0; s.need = [int(x * .4) for x in n]; mx.random.seed(seed); A = [[] for _ in marked]
        for r in s.m.batch_generate(texts=marked, ref_audio=ref, ref_text=ref_text, lang_code='russian', temperature=.8, max_tokens=int(40 + max(n) * 1.7)): A[r.sequence_idx].append(np.array(r.audio))
        mx.clear_cache(); return [np.concatenate(a) if a else np.zeros(2400, 'f4') for a in A]
