"""Записывает в sw.js список файлов для игры без интернета, отпечаток каждого файла и номер версии.
Запускать перед каждой публикацией: python3 tools/offline.py"""
import hashlib, json, pathlib, re, subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
SKIP = re.compile(r'^(tools/|\.|sw\.js$|README|AGENTS|CLAUDE|.*/LICENSE|assets/(share|icon-(512|mask|apple)))')
# Только то, что попадёт в репозиторий: файла, которого нет на сайте, хватит, чтобы офлайн-копия не установилась
files = sorted(f for f in subprocess.check_output(['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], cwd=ROOT, text=True).split('\0') if f and (ROOT / f).is_file())
files = {f: hashlib.sha1((ROOT / f).read_bytes()).hexdigest()[:8] for f in files if not SKIP.match(f) and '/.' not in f}
version = hashlib.sha1(json.dumps(files).encode()).hexdigest()[:8]; sw = ROOT / 'sw.js'; s = sw.read_text()
sw.write_text(re.sub(r'^const V = .*$', lambda _: f"const V = 'owl-tower-{version}', FILES = {json.dumps(files)};", s, count=1, flags=re.M))
print(len(files), 'файлов,', round(sum((ROOT / f).stat().st_size for f in files) / 1e6, 1), 'МБ, версия', version)
