"""Recorta las imágenes de tools/figuras.js y las guarda como WebP en img/figuras."""
import pathlib, sys
from PIL import Image

src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent / 'img' / 'figuras'
total = 0
for p in sorted(src.glob('*/*.png')):
    im = Image.open(p).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())
    k = min(1, 420 / im.width, 320 / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    out = dst / p.parent.name / (p.stem + '.webp'); out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, 'WEBP', quality=74, method=6, alpha_quality=85); total += out.stat().st_size
print(len(list(dst.glob('*/*.webp'))), 'imágenes,', total // 1024, 'KB')
