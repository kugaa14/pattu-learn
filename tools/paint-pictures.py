# Turns the painted pictures (PNG from ChatGPT) into small WebP files for the app.
#   python tools/paint-pictures.py        (npm run pictures runs this, then tools/make-pictures.js)
# Put the PNGs in pictures-png/ (next to www/, not inside it; not saved in git), named like the
# picture names in www/data/content.js: squirrel.png, mother.png, pot_full.png ...
# Each one becomes www/images/paint/<name>.webp, 512 x 512, about 20-60 KB, keeping the transparent background.
# Files starting with _ (the style picture) are skipped. Needs Pillow (pip install pillow).
import os
import sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'pictures-png')
OUT = os.path.join(ROOT, 'www', 'images', 'paint')
SIZE = 512
MARGIN = 0.04   # empty edge on each side
HAZE = 40       # alpha (0-255) at or below this is background

if not os.path.isdir(SRC):
    print('No pictures-png folder yet: nothing to convert.')
    sys.exit(0)
os.makedirs(OUT, exist_ok=True)
done = 0
for f in sorted(os.listdir(SRC)):
    name, ext = os.path.splitext(f)
    if ext.lower() not in ('.png', '.jpg', '.jpeg', '.webp') or name.startswith('_'):
        continue
    name = name.lower().replace(' ', '_').replace('-', '_')
    out = os.path.join(OUT, name + '.webp')
    src = os.path.join(SRC, f)
    if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src):
        continue   # already converted
    im = Image.open(src).convert('RGBA')   # keep the transparency
    # faint haze around the subject (nearly invisible pixels) -> fully transparent
    im.putalpha(im.getchannel('A').point(lambda a: 0 if a <= HAZE else round((a - HAZE) * 255 / (255 - HAZE))))
    # same size for every picture: cut to the subject, then centre it in a square with a small margin
    im = im.crop(im.getchannel('A').getbbox())
    s = round(max(im.size) / (1 - 2 * MARGIN))
    sq = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    sq.paste(im, ((s - im.width) // 2, (s - im.height) // 2))
    im = sq.resize((SIZE, SIZE), Image.LANCZOS)
    im.save(out, 'WEBP', quality=82, method=6, exact=False)
    done += 1
    print('  ' + name + '.webp  ' + str(os.path.getsize(out) // 1024) + ' KB')
print(str(done) + ' picture(s) converted into www/images/paint/')
