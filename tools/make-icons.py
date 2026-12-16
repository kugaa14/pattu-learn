# Draws the app icons into www/icons/ (run once; needs Python with Pillow: pip install pillow).
#   python tools/make-icons.py
# icon-192.png, icon-512.png   normal icons: rounded yellow square, Pattu the silkworm's face
# maskable-512.png             full yellow square; the face stays inside the middle 80 % (Android crops it)
# apple-touch-icon.png         180 px for iPhone "Add to Home Screen"
# The face is the same drawing as www/js/pattu.js (same shapes and colours), so the icon and the app match.
import math
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
WWW = os.path.join(HERE, '..', 'www')
OUT = os.path.join(WWW, 'icons')
YELLOW = (255, 226, 122)
LINE, BODY, SHINE = (90, 46, 22), (251, 239, 211), (255, 250, 238)
CHEEK, MOUTH, EYE, KNOB, KNOB_SHINE = (246, 169, 154), (232, 115, 108), (74, 30, 14), (107, 53, 24), (233, 185, 166)

# the face in pattu.js units (x 38..150, y 9..137); FACE_W / FACE_H = its size
FACE_X0, FACE_Y0, FACE_W, FACE_H = 38, 9, 112, 128


def quad(p0, p1, p2, n=24):
    """points along a quadratic curve (like SVG 'Q')"""
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / n for i in range(n + 1))]


def face(d, ox, oy, k):
    """draw Pattu's face; (ox, oy) = where unit (FACE_X0, FACE_Y0) lands, k = pixels per unit"""
    P = lambda x, y: (ox + (x - FACE_X0) * k, oy + (y - FACE_Y0) * k)
    W = lambda w: max(1, round(w * k))

    def ell(cx, cy, rx, ry, fill, line=None, lw=3.2):
        (x0, y0), (x1, y1) = P(cx - rx, cy - ry), P(cx + rx, cy + ry)
        d.ellipse([x0, y0, x1, y1], fill=fill, outline=line, width=W(lw) if line else 0)

    # antennae: a brown tube with a cream middle, then the round knob
    for base, ctrl, tip, knob in (((76, 52), (70, 22), (50, 18), (47, 18)), ((110, 52), (118, 22), (138, 18), (141, 18))):
        pts = [P(*p) for p in quad(base, ctrl, tip)]
        d.line(pts, fill=LINE, width=W(9), joint='curve')
        d.line(pts, fill=BODY, width=W(4), joint='curve')
        ell(knob[0], knob[1], 9, 9, KNOB, LINE)
        ell(knob[0] - 3, knob[1] - 3, 2.6, 2.6, KNOB_SHINE)
    # head
    ell(93, 90, 52, 47, BODY, LINE)
    ell(72, 60, 14, 7, SHINE)
    # eyes with a white sparkle
    for cx in (74, 112):
        ell(cx, 92, 12, 15, EYE)
        ell(cx + 3, 86, 4, 4, (255, 255, 255))
    # cheeks
    for cx in (58, 128):
        ell(cx, 110, 9, 6, CHEEK)
    # smile ("w") and the open mouth, a little bigger than in the app so it shows on a small home-screen icon
    M = lambda x, y: P(93 + (x - 93) * 1.6, 108 + (y - 108) * 1.6)
    d.line([M(*p) for p in quad((85, 109), (89, 113), (93, 109), 10) + quad((93, 109), (97, 113), (101, 109), 10)],
           fill=LINE, width=W(3), joint='curve')
    d.polygon([M(*p) for p in quad((88, 111), (93, 124), (98, 111), 16)], fill=MOUTH, outline=LINE, width=W(2.4))


def icon(size, maskable):
    S = size * 4                          # draw big, then shrink (smooth edges)
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable:
        d.rectangle([0, 0, S, S], fill=YELLOW)
        box = S * 0.62                    # safe zone: a circle of 80 % of the icon
    else:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=S * 0.22, fill=YELLOW)
        box = S * 0.78
    k = box / max(FACE_W, FACE_H)
    ox, oy = (S - FACE_W * k) / 2, (S - FACE_H * k) / 2 + S * 0.02
    face(d, ox, oy, k)
    return img.resize((size, size), Image.LANCZOS)


os.makedirs(OUT, exist_ok=True)
icon(192, False).save(os.path.join(OUT, 'icon-192.png'), optimize=True)
icon(512, False).save(os.path.join(OUT, 'icon-512.png'), optimize=True)
icon(512, True).save(os.path.join(OUT, 'maskable-512.png'), optimize=True)
icon(180, True).convert('RGB').save(os.path.join(OUT, 'apple-touch-icon.png'), optimize=True)
print('icons written to www/icons/')
