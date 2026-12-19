"""Flaches Zeichen aus der Silhouette: python logo_svg.py <figur.png> -> Pfad im 100er-Raster"""
import sys, cv2
im = cv2.imread(sys.argv[1], cv2.IMREAD_UNCHANGED)[..., 3]; im = cv2.GaussianBlur(im, (0, 0), 3); m = (im > 90).astype('uint8') * 255
m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
cs, _ = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); cs = [c for c in cs if cv2.contourArea(c) > 300]
x, y, w, h = cv2.boundingRect(max(cs, key=cv2.contourArea)); k = 76 / h; ox = 56 - w * k / 2
d = ''
for c in cs:
    p = [((a[0][0] - x) * k + ox, (a[0][1] - y) * k + 12) for a in cv2.approxPolyDP(c, 1.6, True)]
    mid = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); s = mid(p[-1], p[0]); d += f'M{s[0]:.1f} {s[1]:.1f}'
    for i, q in enumerate(p): e = mid(q, p[(i + 1) % len(p)]); d += f'Q{q[0]:.1f} {q[1]:.1f} {e[0]:.1f} {e[1]:.1f}'
    d += 'Z'
print(d)
