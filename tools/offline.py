"""Regenera la lista de archivos de sw.js y sube su versión.

Ejecútalo después de cambiar cualquier archivo de la app, antes de subirla:
    python3 tools/offline.py
Así el iPhone descarga la versión nueva la próxima vez que abra Forja con conexión.
"""
import hashlib, json, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
keep = ('.html', '.js', '.css', '.woff2', '.png', '.webmanifest', '.webp', '.jpg', '.bin')
files = sorted(
    str(p.relative_to(root)) for p in root.rglob('*')
    if p.is_file() and p.suffix in keep
    and p.parts[len(root.parts)] not in ('.git', 'tools')
    and p.name not in ('sw.js', 'debug.html')
)
digest = hashlib.sha256()
for f in files:
    digest.update(f.encode()); digest.update((root / f).read_bytes())
version = digest.hexdigest()[:10]

sw = root / 'sw.js'
src = sw.read_text()
src = re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{version}';", src)
src = re.sub(r"const FILES = \[[^\]]*\];", 'const FILES = ' + json.dumps(['./'] + files, indent=2) + ';', src, flags=re.S)
sw.write_text(src)
print(f'sw.js: versión {version}, {len(files)} archivos')
