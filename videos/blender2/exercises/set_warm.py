"""Aufwärmen: A0 (Beine und Füße), B0 (Hüfte, Schultern, Fuß), B0 Rücken und Schultern"""
from fig import *
EX = {}
WX = .60
wl = dict(wL=(.50, -.06, 1.16), eL=(.4, .6, -1), hL=(0, -.3, 1), pL=(1, 0, 0))
st0 = S(P=(0, 0, .922), **wl)
zeh = S(st0, bLR=34, P=(0, -.085, .985)); spitz = S(st0, bLR=-24, P=(0, .02, .915), up=(0, -.06, 1), hup=(0, 0, 1))
hock = S(st0, P=(0, .17, .70), up=(0, -.55, 1), hup=(0, -.1, 1), kLR=(.12, -1, 0), wL=(.50, -.10, 1.02))
links = S(st0, P=(.07, 0, .922))
SIDE = ((-2.0, -2.5, 1.15), (0, 0, .66), 33)
TIEF = ((-1.45, -1.75, .60), (0, -.02, .22), 36)     # Füße gross, für Zehen und Spitzen
FUSS = ((.10, -.95, .50), (-.02, -.10, .05), 36)


def schwung(sec, st, a0, a1, b0, b1):
    """rechtes Bein vor/zurück in [a0,a1], zur Seite in [b0,b1]"""
    if a0 - .1 < sec < b1 + .1:
        v = math.radians(bein_schwung(sec, a0, a1, .75, (26, 38))); s = math.radians(-bein_schwung(sec, b0, b1, .75, (22, 30)))
        L = .81
        return S(st, lR=(math.sin(s) * L, math.sin(v) * L + (.03 if abs(s) > .01 else 0), math.cos(v) * math.cos(s) * L), qR=10)
    return st


def paar(t, a, b, n, d):
    """n-mal a->b->a ab t, je Wiederholung d Sekunden"""
    K = []
    for i in range(n): K += [(t + i * d, a), (t + i * d + d * .5, b)]
    return K + [(t + n * d, a)]


def a0mod(s, st):
    st = schwung(s, st, 16.4, 20.2, 20.5, 23.6)
    if 24.4 < s:
        x = (s - 24.4) % 2.4; g = ease(min(x / .35, max(0, (1.2 - x) / .25))) if x < 1.2 else 0; y = x - 1.2; k = ease(min(y / .35, max(0, (1.2 - y) / .25))) if x >= 1.2 else 0
        st = S(st, **{f'B1{q}': 32 * g for q in 'LR'}, **{f'B{i}{q}': 30 * k for i in (2, 3, 4, 5) for q in 'LR'})
    return st


EX['a0'] = dict(zoom=1.2, sec=31.6, toes5=True, title=('Aufwärmen', 'Beine und Füße'), look=[1.5, 5, 8.8, 12.4, 17.6, 21.8, 24.9, 26.1], setup=lambda c: wall_x(WX), mod=a0mod,
    keys=[(0, st0)] + paar(3.2, st0, zeh, 2, 1.9) + paar(7.4, st0, spitz, 2, 1.8) + paar(11.4, st0, hock, 2, 2.2) + [(16.2, links), (23.8, links), (24.2, st0), (31.6, st0)],
    cams=[(0, *SIDE), (2.8, *SIDE), (3.6, *TIEF), (10.8, *TIEF), (11.6, *SIDE), (23.7, *SIDE), (24.4, *FUSS), (31.6, *FUSS)],
    teile=[(0, 'Start', 'Barfuß neben die Wand, eine Hand an der Wand, Füße hüftbreit.'), (3.1, 'Zehen', '10× langsam auf die Zehen hoch und wieder runter.'), (7.3, 'Spitzen', '10× beide Fußspitzen hoch. Die Fersen bleiben am Boden.'),
           (11.3, 'Knie', '10 halbe Kniebeugen: Po nach hinten, als ob du dich auf einen hohen Hocker setzt. Nicht zu schnell, nicht zu tief.'), (16.2, 'Schwung', 'Jedes Bein 10× locker vor und zurück, dann 10× zur Seite.'),
           (24.2, 'Zeh', 'Nur die große Zehe hoch, dann nur die 4 kleinen. Je 10× pro Fuß.')],
    cap=[(.6, 2.8, 'Barfuß · Hand an die *Wand*', 'c'), (3.1, 7, '10× hoch auf die *Zehen*', 'g'), (7.3, 11, '10× *Fußspitzen hoch*', 'g'), (11.3, 15.9, '10 *halbe* Kniebeugen', 'g'), (16.2, 20.2, 'Bein 10× *vor und zurück*', 'g'),
         (20.4, 23.8, 'Dann 10× *zur Seite*', 'g'), (24.4, 31.6, 'Große Zehe hoch · dann die *kleinen*', 'g')])

hm = S(st0, P=(0, 0, .922))
huf = dict(cLR=(.10, .10, -.36), oLR=(.9, -.6, -.2))


def kreise(s, st, arm, huefte):
    if arm[0] < s < arm[1]:
        e = ease((s - arm[0]) / .5) * ease((arm[1] - s) / .5); a = (s - arm[0]) * 2 * math.pi * .55
        c = (.06 + .10 * e, .50 * math.sin(a) * e + .04 * (1 - e), -.52 * (1 - e) - .50 * math.cos(a) * e)
        d = V(c); d = d * (.515 / d.length)
        st = S(st, cL=tuple(d), cR=tuple(d), oLR=(.5, -.8, 0))
    if huefte[0] < s < huefte[1]:
        e = ease((s - huefte[0]) / .5) * ease((huefte[1] - s) / .5); a = (s - huefte[0]) * 2 * math.pi * .5; x, y = .085 * math.sin(a) * e, .085 * math.cos(a) * e
        st = S(st, P=(x, y, .905), up=(-x * 1.6, -y * 1.6, 1), cup=(-x * .9, -y * .9, 1), hup=(0, 0, 1))
    return st


SY = .55   # Stuhl steht hinter der Figur
sz = S(sitz, P=(0, SY + .02, .55), aLR=(.10, SY - .42, .085), cLR=(.03, .30, -.30), aL=(.34, SY - .28, .085), kL=(.5, -1, .6))
FS = ((.45, SY - .98, .26), (-.10, SY - .47, .05), 44)


def kf(s, st, a, b):
    if a < s < b: x = (s - a) % 2.6; v = ease(min(x / .5, max(0, (2.3 - x) / .4))); st = S(st, ARR=1.3 * v, aR=(st['aR'][0], st['aR'][1] - .0 * v, .085 + .004 * v))
    return st


FREI = S(P=(0, 0, .922))
hock2 = S(FREI, P=(0, .17, .70), up=(0, -.55, 1), hup=(0, -.1, 1), kLR=(.12, -1, 0), cLR=(.0, .45, -.18))
hh = S(FREI, P=(0, 0, .905), **huf)
VORN = ((-1.5, -2.8, 1.2), (0, 0, .72), 33)


def nur_stuhl(c):
    vor = set(bpy.data.objects); wall_x(WX); c['w'] = [o for o in bpy.data.objects if o not in vor]; vor = set(bpy.data.objects); chair(0, SY + .06); c['s'] = [o for o in bpy.data.objects if o not in vor]


def b0mod(s, st):
    st = schwung(s, st, 3.3, 6.6, 6.8, 9.4); st = kreise(s, st, (10, 14), (18.8, 22.6)); return kf(s, st, 24.2, 32)


EX['b0'] = dict(zoom=1.2, sec=31.6, toes5=True, title=('Start', 'Hüfte, Schultern, Fuß'), look=[1.5, 4.6, 8.2, 11.5, 15.6, 20, 23.6, 25.6], setup=nur_stuhl, mod=b0mod, frame=lambda s, st, J, c: (vis(c['w'], s < 9.8), vis(c['s'], s > 22.9)),
    keys=[(0, st0), (2.9, st0), (3.3, links), (9.5, links), (9.78, st0), (9.8, FREI)] + paar(14.3, FREI, hock2, 2, 2) + [(18.7, hh), (22.88, hh), (22.9, sz), (31.6, sz)],
    cams=[(0, *SIDE), (9.6, *SIDE), (10, *VORN), (22.88, *VORN), (22.9, (-1.4, -1.9, 1.2), (0, SY - .2, .6), 34), (23.4, (-1.4, -1.9, 1.2), (0, SY - .2, .6), 34), (24.2, *FS), (31.6, *FS)],
    teile=[(0, 'Start', 'Neben die Wand stellen, eine Hand an der Wand. Ein Stuhl steht bereit.'), (3.2, 'Schwung', 'Ein Bein 10× vor und zurück, dann 10× zur Seite. Dann das andere Bein.'), (9.8, 'Arme', '10 große Armkreise.'), (14.2, 'Knie', '10 halbe Kniebeugen, Po nach hinten.'),
           (18.5, 'Hüfte', '10 Hüftkreise, Hände an der Hüfte.'), (22.9, 'Fuß', 'Kurzer Fuß, 5× 5 Sek. je Fuß: Ballen der großen Zehe Richtung Ferse schieben. Der Bogen innen wird höher, die Zehen bleiben lang und krallen nicht.')],
    cap=[(.6, 2.8, 'Hand an die *Wand*', 'c'), (3.2, 6.6, 'Bein 10× *vor und zurück*', 'g'), (6.8, 9.6, 'Dann 10× *zur Seite*', 'g'), (9.9, 14, '10 *Armkreise*', 'g'), (14.3, 18.3, '10 *halbe* Kniebeugen', 'g'), (18.6, 22.7, '10 *Hüftkreise*', 'g'),
         (24.2, 27.8, 'Ballen *Richtung Ferse*', 'g'), (27.8, 31.6, 'Zehen *lang* · nicht krallen', 'c')],
    ring=[(24.6, 27.6, 'bogen', 'g', 'BOGEN WIRD HÖHER', 60, -240, 56)], anchors={'bogen': lambda J: J['archR'] + V((.03, -.035, .012))})

# ---------- B0 ab Woche 6 ----------
stab = S(FREI, cLR=(.33, -.06, .05), oLR=(.4, .1, -1))
WY = .32
wst = dict(P=(0, WY - .125, .90), aLR=(.10, WY - .24, .085))
w0 = S(**wst, cLR=(.28, .0, .13), oLR=(.4, -.1, -1)); w1 = S(**wst, cLR=(.22, -.02, .06), oLR=(.3, -.2, -1), sLR=(-.01, -.03, -.03))


def b0rsetup(c):
    nur_stuhl(c); c['wy'] = [wall_y(WY)]; c['stab'] = rod((-.75, 0, 0), (.75, 0, 0), .014, '#E8B04A')


def b0rf(s, st, J, c):
    vis(c['w'], s < 6.9); vis(c['s'], 14 < s < 19.0); vis(c['wy'], s > 24.0); vis([c['stab']], 19.0 <= s < 24.0)
    d = (J['handL'] - J['handR']).normalized(); m = (J['handL'] + J['handR']) / 2; set_rod(c['stab'], m - d * .75, m + d * .75)


def b0rmod(s, st):
    st = schwung(s, st, 3.3, 5, 5.1, 6.7); st = kreise(s, st, (7.1, 9.5), (11.7, 14)); st = kf(s, st, 15.2, 18.9)
    if 19.4 < s < 23.9:
        a = math.sin((s - 19.4) * 2 * math.pi / 2.9) * math.radians(42) * ease((23.9 - s) / .4); st = S(st, cfr=(math.sin(a), -math.cos(a), 0), hfr=(math.sin(a * .3), -math.cos(a * .3), 0), fr=(0, -1, 0))
    return st


EX['b0r'] = dict(zoom=1.15, sec=31, toes5=True, title=('Start', 'Rücken und Schultern'), look=[1.5, 4, 8, 10.4, 12.6, 16.5, 20.1, 21.6, 25, 26.6], setup=b0rsetup, frame=b0rf, mod=b0rmod,
    keys=[(0, st0), (2.9, st0), (3.3, links), (6.7, links), (6.88, st0), (6.9, FREI)] + paar(9.6, FREI, hock2, 1, 2) + [(11.8, hh), (13.98, hh), (14.0, sz), (18.98, sz), (19, stab), (23.98, stab), (24, w0)] + paar(25, w0, w1, 1, .1)[:1] +
         [(25.8, w1), (27.6, w1), (28.2, w0), (29, w1), (31, w1)],
    cams=[(0, *SIDE), (6.8, *SIDE), (7.1, *VORN), (13.98, *VORN), (14.0, (-1.4, -1.9, 1.2), (0, SY - .2, .6), 34), (14.4, (-1.4, -1.9, 1.2), (0, SY - .2, .6), 34), (15.1, *FS), (18.98, *FS), (19, (-1.1, -2.7, 1.75), (0, 0, .98), 36), (23.98, (-1.1, -2.7, 1.75), (0, 0, .98), 36), (24, (-1.2, -2.3, 1.5), (0, .1, 1.05), 38), (31, (-1.1, -2.2, 1.5), (0, .1, 1.05), 38)],
    teile=[(0, 'Start', 'Neben die Wand. Stuhl und Besenstiel liegen bereit.'), (3.2, 'Beine', 'Jedes Bein 10× vor und zurück schwingen.'), (6.9, 'Kreise', '10 Armkreise, 10 halbe Kniebeugen, 10 Hüftkreise.'), (14, 'Fuß', 'Auf dem Stuhl: kurzer Fuß, 5× 5 Sek. je Fuß. Zehen nicht krallen.'),
           (19, 'Drehen', 'Besenstiel hinten quer auf die Schultern. 1 min langsam links und rechts drehen. Der Bauchnabel zeigt nach vorn, nur die Brust dreht.'), (24, 'Wand', 'Rücken an die Wand, Arme als W. Schulterblätter nach hinten unten ziehen, 3 Sek. halten, 1 min lang.')],
    cap=[(.6, 2.8, 'Stuhl und *Besenstiel* bereit', 'c'), (3.2, 6.7, 'Bein 10× *schwingen*', 'g'), (7, 9.5, '10 *Armkreise*', 'g'), (9.6, 11.6, '10 *halbe* Kniebeugen', 'g'), (11.7, 13.8, '10 *Hüftkreise*', 'g'), (15, 18.8, 'Kurzer Fuß · *Bogen hoch*', 'g'),
         (19.1, 23.8, 'Nur die *Brust dreht* · Becken bleibt', 'g'), (24.2, 27.6, 'Arme als *W* an die Wand', 'g'), (27.8, 31, 'Schultern *weg von den Ohren*', 'c')])
