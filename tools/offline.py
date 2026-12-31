"""Regenera la lista de archivos de sw.js y sube su versión.

Ejecútalo después de cambiar cualquier archivo de la app, antes de subirla:
    python3 tools/offline.py
Así el iPhone descarga la versión nueva la próxima vez que abra Kovat con conexión.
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
digest, lista = hashlib.sha256(), {}
for f in files:
    data = (root / f).read_bytes()
    digest.update(f.encode()); digest.update(data)
    lista[f] = hashlib.sha256(data).hexdigest()[:10] + f' {len(data)}'  # huella (solo se baja lo que cambia) y bytes (para la barra de descarga)
lista = {'./': lista['index.html'], **lista}
version = digest.hexdigest()[:10]

sw = root / 'sw.js'
src = sw.read_text()
src = re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{version}';", src)
src = re.sub(r"const FILES = \{[^}]*\};", 'const FILES = ' + json.dumps(lista, indent=2) + ';', src, flags=re.S)
sw.write_text(src)
print(f'sw.js: versión {version}, {len(files)} archivos')
