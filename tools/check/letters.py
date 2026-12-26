"""Сверяет слова заданий со словарём ударений tools/voice/stress.txt: python3 tools/check/letters.py
Трудная гласная в {скобках} не может быть ударной, проверочное слово обязано ставить её под ударение, ударный слог в «Битве» должен быть верным."""
import glob, os, re; os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/../..')
V = 'аоуыэяёюие'; ST = {}; bad = []; miss = set(); n = 0
for w in open('tools/voice/stress.txt', encoding='utf-8').read().split(): ST.setdefault(w.lower(), set()).update(i for i, c in enumerate(w) if c.isupper())
def stress(w):
    w = w.lower(); v = [i for i, c in enumerate(w) if c in V]
    if 'ё' in w: return {w.index('ё')}
    if len(v) > 1 and not ST.get(w): miss.add(w)
    return set(v) if len(v) == 1 else ST.get(w, set())
for f in sorted(glob.glob('js/data/*.js')):
    s = open(f, encoding='utf-8').read()
    for raw, chk in re.findall(r'(?<![а-яёА-ЯЁ{}|])([а-яёА-ЯЁ]*(?:\{[^{}\s]*\}[а-яёА-ЯЁ]*)+)(?::([а-яё]+))?', s):
        w = ''; marks = []
        for p in re.split(r'(\{[^{}]*\})', raw):
            if p.startswith('{'): marks.append((len(w), p[1:-1].split('|')[0])); w += marks[-1][1]
            else: w += p
        marks = [(i, a.lower()) for i, a in marks if len(a) == 1 and a.lower() in V]
        if not marks or not re.fullmatch('[а-яёА-ЯЁ]+', w): continue
        n += 1; st = stress(w); bad += [(f, raw, 'трудная буква под ударением') for i, a in marks if i in st]
        if chk and (q := stress(chk)) and not any(chk[i] == marks[0][1] or chk[i] == 'ё' and marks[0][1] == 'е' for i in q): bad.append((f, raw, 'проверка не ставит букву под ударение: ' + chk))
for seg in re.search(r"const STRESS = '([^']+)'", open('js/data/battle.js', encoding='utf-8').read())[1].split():
    n += 1; w = seg.replace('-', ''); i = next(i for i, c in enumerate(w) if c.isupper() and c.lower() in V)
    if (q := stress(w)) and i not in q: bad.append(('js/data/battle.js', seg, 'ударение'))
print('проверено слов:', n, 'ошибок:', len(bad), *bad, sep='\n  ' if bad else ' '); miss and print('нет в словаре:', *sorted(miss))
