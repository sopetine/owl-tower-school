"""Перевод строк игры дешёвой моделью. ПАПКА = любая временная.
  python3 tools/lang/translate.py en split ПАПКА   нарезать всё, чего нет в out-en.json, на in-01.txt, in-02.txt…
  (модель читает rules-en.md и in-NN.txt и пишет out-NN.txt)
  python3 tools/lang/translate.py en join ПАПКА    проверить и собрать в out-en.json; потом снова split для пропусков
  python3 tools/lang/translate.py en apply         вписать в js/data/languages.js
out-ЯЗЫК.json: русский -> перевод, правки руками вносить туда, после apply файл можно удалить. Для pl рядом с русским идёт готовый английский."""
import glob, json, os, re, subprocess, sys
os.chdir(os.path.dirname(os.path.abspath(__file__))); L = sys.argv[1]; ARG = sys.argv[2] if len(sys.argv) > 2 else ''; OUT = f'out-{L}.json'; SRC = os.path.abspath('../../js/data/languages.js')
T = json.loads(subprocess.run(['node', '--input-type=module', '-e', f'console.log(JSON.stringify((await import({json.dumps("file://" + SRC.replace("%", "%25"))})).default))'], capture_output=True, text=True, check=True).stdout)
done = json.load(open(OUT)) if os.path.exists(OUT) else {k: v[0] for k, v in T.items() if v[0]} if L == 'en' else {}
S = json.load(open('../voice/script.json')); who = {re.sub(r'^\[[^\]]+\] ?', '', t): S['cast'][v]['name'] for v, l in S['lines'].items() for t in l if '${' not in t}
if ARG == 'apply':
    head = open(SRC).readline(); js = lambda x: json.dumps(x, ensure_ascii=False)
    for k, v in done.items(): T.setdefault(k, ['', ''])[0 if L == 'en' else 1] = v
    for v in T.values(): v[1] = v[1] or v[0]  # чего нет по-польски, пока показываем по-английски
    open(SRC, 'w').write(head + 'export default {\n' + ''.join(f'  {js(k)}: {js(v)},\n' for k, v in T.items()) + '};\n'); print('вписано', len(done)); sys.exit()
code = [re.sub(r'\s+', ' ', open(f).read()) for f in sorted(glob.glob('../../js/**/*.js', recursive=True)) if 'languages' not in f]; pos = {}
def order(k):  # строки из одного места кода идут рядом: так понятнее, о чём речь
    if k not in pos: pos[k] = next(((n, i) for n, t in enumerate(code) if (i := t.find(k)) >= 0), (999, 0))
    return pos[k]
def row(i, k):
    s = f'{i}|{k}'; n, at = order(k)
    if L == 'pl': s += '|en: ' + T.get(k, ['', ''])[0]
    if k in who: return s + '|by: ' + who[k]
    a = code[n][max(0, at - 30):at + len(k) + 30].replace('|', '/') if n < 999 else ''
    return s + '|code: ' + a if '${' in a and len(k) < 60 else s
ALL = [*T, *[k for k in who if k not in T]]; TODO = sorted((k for k in ALL if k not in done), key=order); D = sys.argv[3]; N = 530
if ARG == 'split':  # куски без уже готового; строки с переносом сюда не попадают
    os.makedirs(D, exist_ok=True); [os.remove(f) for f in glob.glob(D + '/*.txt')]; TODO = [k for k in TODO if '\n' not in k]; json.dump(TODO, open(D + '/keys.json', 'w'), ensure_ascii=False)
    for c in range(0, len(TODO), N): open(f'{D}/in-{c // N + 1:02}.txt', 'w').write('\n'.join(row(c + i, k) for i, k in enumerate(TODO[c:c + N])) + '\n')
    print('строк', len(TODO), 'кусков', -(-len(TODO) // N))
if ARG == 'join':  # берём только строки без кириллицы и с теми же числами
    K = json.load(open(D + '/keys.json')); bad = []
    for f in sorted(glob.glob(D + '/out-*.txt')):
        for l in open(f):
            m = re.match(r'(\d+)\|(.+)', l.rstrip('\n'))
            if not m or int(m[1]) >= len(K): continue
            k, v = K[int(m[1])], re.split(r'\|(?:by|code): ', m[2])[0].strip()
            if not re.search('[а-яё]', v, re.I) and sorted(re.findall(r'\d+', v)) == sorted(re.findall(r'\d+', k)): done[k] = v
            else: bad.append([k, v])
    json.dump(done, open(OUT, 'w'), ensure_ascii=False, indent=0); print('готово', len(done), 'из', len(ALL), 'брак', len(bad), bad[:12])
