# Draws the app icons into www/icons/ (run once; needs Python with Pillow: pip install pillow).
#   python tools/make-icons.py
# icon-192.png, icon-512.png   normal icons: rounded yellow square, coral அ
# maskable-512.png             full yellow square; the letter stays inside the middle 80 % (Android crops it)
# apple-touch-icon.png         180 px for iPhone "Add to Home Screen"
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
WWW = os.path.join(HERE, '..', 'www')
OUT = os.path.join(WWW, 'icons')
FONT = os.path.join(WWW, 'fonts', 'NotoSansTamil-Bold.ttf')
YELLOW, CORAL, SHADOW = (255, 226, 122), (242, 105, 75), (226, 186, 60)
LETTER = 'அ'   # அ


def icon(size, maskable):
    S = size * 4                          # draw big, then shrink (smooth edges)
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable:
        d.rectangle([0, 0, S, S], fill=YELLOW)
        box = S * 0.56                    # safe zone: a circle of 80 % of the icon
    else:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=S * 0.22, fill=YELLOW)
        box = S * 0.70
    font = ImageFont.truetype(FONT, int(box))
    x0, y0, x1, y1 = d.textbbox((0, 0), LETTER, font=font)
    scale = box / max(x1 - x0, y1 - y0)   # the letter fits a box * box square
    font = ImageFont.truetype(FONT, int(box * scale))
    x0, y0, x1, y1 = d.textbbox((0, 0), LETTER, font=font)
    x, y = (S - (x1 - x0)) / 2 - x0, (S - (y1 - y0)) / 2 - y0
    off = S * 0.018
    d.text((x + off, y + off), LETTER, font=font, fill=SHADOW)   # soft shadow
    d.text((x, y), LETTER, font=font, fill=CORAL)
    return img.resize((size, size), Image.LANCZOS)


os.makedirs(OUT, exist_ok=True)
icon(192, False).save(os.path.join(OUT, 'icon-192.png'), optimize=True)
icon(512, False).save(os.path.join(OUT, 'icon-512.png'), optimize=True)
icon(512, True).save(os.path.join(OUT, 'maskable-512.png'), optimize=True)
icon(180, True).convert('RGB').save(os.path.join(OUT, 'apple-touch-icon.png'), optimize=True)
print('icons written to www/icons/')
