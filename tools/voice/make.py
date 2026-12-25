"""Озвучивает фразы, которых ещё нет в voice/, проверяет их распознаванием и дописывает лучшие записи.
  node tools/check/lab.mjs start && node tools/voice/lines.mjs   собрать все фразы игры в lines.json
  python tools/voice/make.py [кругов]                            озвучить новые
Нужны Mac с Apple Silicon, ffmpeg и пакеты mlx-audio, soundfile. Голоса придуманы нейросетью: образцы лежат в ref_*.wav."""
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
import gc, json, re, subprocess, sys, tempfile, time, warnings; warnings.filterwarnings('ignore')
import mlx.core as mx, numpy as np, soundfile as sf
from f0 import f0
from items import items, match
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
    return dict(a=a, h=h, fine=fine, s=12 * fine + 6 * ok - 2.5 * off - 1.5 * abs(np.log2(max(.2, rate))) + 1.6 * (q - 1 if i['mid'] else 1 - q))

def mp3(i, a):  # одинаковая громкость, без тишины по краям
    e = level(a); k = np.where(e > max(.006, np.percentile(e, 95) * .06))[0]; a = a[max(0, k[0] * 240 - 360):min(len(a), (k[-1] + 1) * 240 + (720 if i['mid'] else 1400))].copy()
    a *= min(.14 / np.sqrt((e[e > np.percentile(e, 95) * .25] ** 2).mean()), .96 / np.abs(a).max()); n = min(120, len(a) // 4); a[:n] *= np.linspace(0, 1, n); n = min(360, len(a) // 4); a[-n:] *= np.linspace(1, 0, n); p = TMP + '/b'; sf.write(p + '.wav', a, 24000)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p + '.wav', '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '40k', '-write_id3v1', '0', '-id3v2_version', '0', p + '.mp3'], check=True); return open(p + '.mp3', 'rb').read()

if __name__ == '__main__':
    from mlx_audio.stt.utils import load_model as load_stt
    from mlx_audio.tts.utils import load_model
    idx = json.load(open(OUT + 'voice.json')) if os.path.exists(OUT + 'voice.json') else {}; new = [i for i in items() if i['k'] not in idx]; best = {}; log('новых фраз', len(new))
    for R in range(int(sys.argv[1]) if len(sys.argv) > 1 else 4):
        todo = [i for i in new if not best.get(i['k'], {}).get('fine')]
        if not todo: break
        m = load_model('mlx-community/Qwen3-TTS-12Hz-1.7B-Base-6bit'); got = []
        for v in REF:
            q = sorted([i for i in todo if i['v'] == v for _ in range(3 if len(i['t']) < 30 else 1)], key=lambda i: len(i['t']))
            for b in range(0, len(q), 24):
                ch = q[b:b + 24]; triple = R % 2 and len(ch[-1]['t']) < 13  # короткое слово легче сказать трижды через паузу
                for i, a in zip(ch, voice(m, [' '.join([i['t'].rstrip('.,').capitalize() + '...'] * 3) if triple else i['t'] for i in ch], v, 100000 * R + b + 17, .6 + .08 * (R > 1))): got += [(i, s) for s in cut(a, 9 if triple else 999)]
        del m; gc.collect(); mx.clear_cache(); st = load_stt('mlx-community/parakeet-tdt-0.6b-v3')
        for i, a in got: r = measure(st, i, a); best[i['k']] = max(best.get(i['k'], r), r, key=lambda r: r['s'])
        del st; gc.collect(); mx.clear_cache(); log('круг', R + 1, 'удачных', sum(r['fine'] for r in best.values()), 'из', len(new))
    os.makedirs(OUT, exist_ok=True)
    with open(OUT + 'voice.bin', 'ab') as f:
        for i in new:
            if i['k'] in best: b = mp3(i, best[i['k']]['a']); idx[i['k']] = [f.tell(), len(b)]; f.write(b)
    json.dump(idx, open(OUT + 'voice.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    for i in new:
        r = best.get(i['k']); r and r['fine'] or print('послушайте:', i['t'], '→', r['h'] if r else 'не получилось')
