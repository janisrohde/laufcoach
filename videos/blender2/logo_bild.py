"""Setzt die Logo-Figur auf den Hintergrund: python logo_bild.py <figur.png> <ausgabe-ordner>"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
fig = Image.open(sys.argv[1]).convert('RGBA'); out = sys.argv[2]; fig = fig.crop(fig.getbbox())
S = 1024
def bild(hoehe, ring=True):
    y, x = np.mgrid[0:S, 0:S] / S; d = np.clip(np.hypot(x - .5, y - .42) / .75, 0, 1)[..., None]
    a, b = np.array([30, 120, 214]), np.array([6, 20, 48])
    im = Image.fromarray((a * (1 - d) + b * d).astype('uint8')).convert('RGBA')
    f = fig.resize((int(fig.width * hoehe / fig.height), int(hoehe)), Image.LANCZOS); p = ((S - f.width) // 2, (S - f.height) // 2)
    # Tempo-Streifen hinter der Figur
    l = Image.new('RGBA', (S, S)); dr = ImageDraw.Draw(l)
    for yy, x0, x1, al in ((.30, .09, .33, 255), (.43, .04, .25, 200), (.56, .10, .22, 140)): dr.rounded_rectangle((x0 * S, yy * S - 17, x1 * S, yy * S + 21), 21, fill=(73, 242, 255, al))
    im.alpha_composite(l.filter(ImageFilter.GaussianBlur(22))); im.alpha_composite(l)
    sh = Image.new('RGBA', (S, S)); m = Image.new('RGBA', f.size, (2, 10, 30, 150)); m.putalpha(f.getchannel('A').point(lambda v: v * .55)); sh.alpha_composite(m, (p[0] + 10, p[1] + 22))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(20))); im.alpha_composite(f, p); return im.convert('RGB')
g = bild(860); g.resize((512, 512), Image.LANCZOS).save(out + '/icon-512.png'); g.resize((192, 192), Image.LANCZOS).save(out + '/icon-192.png'); g.resize((180, 180), Image.LANCZOS).save(out + '/apple-touch-icon.png')
bild(660).resize((512, 512), Image.LANCZOS).save(out + '/icon-maskable.png')
