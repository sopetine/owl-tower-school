"""Озвучивает фразы, которых ещё нет в voice/, проверяет их распознаванием, слушает ударения (stress.py) и дописывает лучшие записи в voice/world.bin.
Неразборчивые записи и записи с неверным ударением пробует улучшить и заменяет, только если вышло лучше.
Старые voice.bin и more.bin не меняются: тем, кто уже играет, не придётся качать их заново.
  node tools/check/lab.mjs start && node tools/voice/lines.mjs   собрать все фразы игры в lines.json
  python tools/voice/make.py [кругов]                            озвучить новые
Нужны Mac с Apple Silicon, ffmpeg и пакеты mlx-audio, soundfile. Голоса придуманы нейросетью: образцы лежат в ref_*.wav."""
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
import gc, json, re, subprocess, sys, tempfile, time, warnings; warnings.filterwarnings('ignore')
import mlx.core as mx, numpy as np, soundfile as sf
from f0 import f0
from items import items, match
from stress import audit, hint, words
mx.set_cache_limit(int(1.5e9)); mx.set_memory_limit(int(14e9)); T0 = time.time(); TMP = tempfile.mkdtemp(); OUT = '../../voice/'
log = lambda *a: print(f'[{(time.time() - T0) / 60:.1f} мин]', *a, flush=True)
# голос: образец, его текст, язык, обычная высота тона
REF = {'ru': ('ref_fairy2.wav', 'Привет, дружок! Наша башня проснулась. Сегодня нас ждут зелья, загадки и немного снежного волшебства. Ты готова? Тогда бери палочку, и пойдём!', 'russian', 220),
       'owl': ('ref_owl3.wav', 'Ух ты, вот это заклинание! Я Уголёк, самый пушистый совёнок в башне. Давай ещё разок, у тебя здорово получается!', 'russian', None),
       'en': ('ref_en1.wav', 'Hello, my friend! The tower is awake. Today we have potions, riddles and a little snowy magic. Are you ready? Then take your wand, and let us go!', 'english', 255)}
# короткое слово распознаётся верно, только если перед ним звучит целая фраза
ANCH = {'ru': ('anchor_ru.wav', r'^.*?слов[оау]\W*'), 'en': ('anchor_en.wav', r'^.*?word\W*')}; ANCH['owl'] = ANCH['ru']
level = lambda a, n=240: np.array([np.sqrt((a[k:k + n] ** 2).mean()) for k in range(0, max(n, len(a) - n), n)])

def cut(a, gap):  # куски речи, между которыми тише, чем gap сотых секунды
    e = level(a); out = []; k = 0
    if len(e) < 5 or e.max() < .01: return out
    on = e > max(.006, np.percentile(e, 95) * .07)
    while k < len(on):
        j = k
        while j < len(on) and on[j:j + gap].any(): j += 1
        if j - k >= 14: out.append(a[max(0, k * 240 - 480):min(len(a), j * 240 + 960)])
        k = j + 1
    return out

def voice(m, texts, v, seed, temp):
    ref, rt, lang, _ = REF[v]; mx.random.seed(seed); out = [[] for _ in texts]
    for r in m.batch_generate(texts=texts, ref_audio=ref, ref_text=rt, lang_code=lang, temperature=temp, max_tokens=int(26 + max(map(len, texts)) * 1.6)): out[r.sequence_idx].append(np.array(r.audio))
    mx.clear_cache(); return [np.concatenate(o) if o else np.zeros(1) for o in out]

def measure(st, i, a):
    b, _ = sf.read(ANCH[i['v']][0], dtype='float32'); z = np.zeros(6000, dtype='float32'); long = len(i['t']) >= 26; p = TMP + '/a.wav'; sf.write(p, a if long else np.concatenate([b, z, a, z[:4000]]), 24000)
    h = st.generate(p).text.strip(); h = h if long else re.sub(ANCH[i['v']][1], '', h, count=1, flags=re.I | re.S); _, F = f0(a); n = len(F); tone = REF[i['v']][3]
    ok = match(i['t'], h); f = float(np.median(F)) if n > 4 else 1.; tail = float(np.median(F[-max(4, n // 4):]) / f) if n > 8 else 1.; rate = len(a) / 24000 / (.28 + len(i['t']) * .066); off = abs(np.log2(f / tone)) if tone else 0
    fine = ok >= (1 if len(i['t']) < 13 else .93) and off < (.26 if len(i['t']) < 30 else .42) and .75 < rate < 2; q = float(np.clip(tail, .6, 1.4))
    w = [(n, p) for n, _, p, _ in EAR.check(i['t'], a) if p is not None] if i['v'] == 'ru' else []; p = min([p for _, p in w], default=1.); fine = fine and p > .5  # ударение
    return dict(a=a, h=h, fine=fine, ok=ok, p=p, bad={n for n, p in w if p < .5}, s=12 * fine + 10 * ok + 8 * min(p, .6) - 2.5 * off - 1.5 * abs(np.log2(max(.2, rate))) + 1.6 * (q - 1 if i['mid'] else 1 - q))

def mp3(i, a):  # одинаковая громкость, без тишины по краям
    e = level(a); k = np.where(e > max(.006, np.percentile(e, 95) * .06))[0]; a = a[max(0, k[0] * 240 - 360):min(len(a), (k[-1] + 1) * 240 + (720 if i['mid'] else 1400))].copy()
    a *= min(.14 / np.sqrt((e[e > np.percentile(e, 95) * .25] ** 2).mean()), .96 / np.abs(a).max()); n = min(120, len(a) // 4); a[:n] *= np.linspace(0, 1, n); n = min(360, len(a) // 4); a[-n:] *= np.linspace(1, 0, n); p = TMP + '/b'; sf.write(p + '.wav', a, 24000)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p + '.wav', '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '32k', '-write_id3v1', '0', '-id3v2_version', '0', p + '.mp3'], check=True); return open(p + '.mp3', 'rb').read()

def pcm(idx, k): o, n, *f = idx[k]; b = open(OUT + ('voice.bin', 'more.bin', 'world.bin')[f[0] if f else 0], 'rb'); b.seek(o); return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'mp3', '-i', '-', '-f', 's16le', '-ac', '1', '-ar', '24000', '-'], input=b.read(n), capture_output=True).stdout, '<i2').astype('f4') / 32768

if __name__ == '__main__':
    from mlx_audio.stt.utils import load_model as load_stt
    from mlx_audio.tts.utils import load_model
    STT, TTS = 'mlx-community/parakeet-tdt-0.6b-v3', 'mlx-community/Qwen3-TTS-12Hz-1.7B-Base-6bit'; free = lambda: (gc.collect(), mx.clear_cache()); save = lambda: json.dump(idx, open(OUT + 'voice.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    N = int(sys.argv[1]) if len(sys.argv) > 1 else 4; I = items(); idx = json.load(open(OUT + 'voice.json')) if os.path.exists(OUT + 'voice.json') else {}; EAR, wrong = audit(idx, I, log); best = {}; st = load_stt(STT)
    for i in I:  # записанное раньше: что звучит нечисто или с неверным ударением
        if i['k'] in idx and (i['k'] in wrong or idx[i['k']][2:] == [2]): best[i['k']] = {**measure(st, i, pcm(idx, i['k'])), 'old': True}
    del st; free(); rest = [i for i in I if i['k'] not in idx or i['k'] in best and (best[i['k']]['ok'] < .9 or best[i['k']]['p'] < .25)]; log('новых фраз', sum(i['k'] not in idx for i in rest), 'улучшить', sum(i['k'] in idx for i in rest))
    hard = {i['k']: {0} if len(words(i['t'])) == 1 else set() for i in rest}  # слова, где голос ошибался: дальше подсказываем в них ударение
    for k in hard: hard[k] |= wrong.get(k, set()) | best.get(k, {}).get('bad', set())
    for c in range(0, len(rest), 640):  # по частям: если прервать, готовое не пропадёт
        new = rest[c:c + 640]
        for R in range(N):
            todo = [i for i in new if not best.get(i['k'], {}).get('fine')]; got = []
            if not todo: break
            m = load_model(TTS)
            for v in REF:
                q = sorted([(i, n) for i in todo if i['v'] == v for n in range((2 if R else 1) * (2 if len(i['t']) < 30 else 1))], key=lambda x: len(x[0]['t']))  # каждая попытка со своей подсказкой, одна без неё
                for b in range(0, len(q), 24):
                    ch = q[b:b + 24]
                    for (i, n), a in zip(ch, voice(m, [hint(i['t'], hard[i['k']], (R + n) % 4) for i, n in ch], v, 100000 * R + b + 17, .6 + .08 * R)): got += [(i, s) for s in cut(a, 999)]
            del m; free(); st = load_stt(STT)
            for i, a in got: r = measure(st, i, a); hard[i['k']] |= r['bad']; best[i['k']] = max(best.get(i['k'], r), r, key=lambda r: r['s'])
            del st; free(); log('часть', c // 640 + 1, 'круг', R + 1, 'удачных', sum(best.get(i['k'], {}).get('fine', False) for i in new), 'из', len(new))
        with open(OUT + 'world.bin', 'ab') as f:
            for i in new:
                r = best.get(i['k']); r and r['fine'] or print('послушайте:', i['t'], '→', f"{r['h']} (ударение {r['p']:.2f})" if r else 'не получилось')
                if r and not r.get('old'): b = mp3(i, r['a']); idx[i['k']] = [f.tell(), len(b), 2]; f.write(b)
        save()
    old = open(OUT + 'world.bin', 'rb').read(); out = b''  # записи, которые больше не нужны, не храним
    for v in idx.values():
        if len(v) > 2 and v[2] == 2: v[0], out = len(out), out + old[v[0]:v[0] + v[1]]
    open(OUT + 'world.bin', 'wb').write(out); save(); log('world.bin', round(len(out) / 1e6, 1), 'МБ')
