"""Neue Kraft-Übungen ab Januar 2027 (remake/neu/uebungen.json): n1 bis n8.
Posen werden je Bild ausgerechnet (mod), damit Füße, Hände und Rücken genau am Boden bleiben und die Gelenkwinkel stimmen."""
from fig import *
from fig import _m, _ns
EX = {}
TH, SH = .4105, .4304          # Oberschenkel, Unterschenkel
sn = lambda a: math.sin(math.radians(a))
cs = lambda a: math.cos(math.radians(a))


def bis(knie):                 # Abstand Hüfte-Knöchel bei diesem Kniewinkel (Beugung in Grad)
    return math.sqrt(TH ** 2 + SH ** 2 + 2 * TH * SH * cs(knie))


def wdh(t, a, b, runter, halt, hoch):
    """a -> b -> a"""
    return [(t, a), (t + runter, b)] + ([(t + runter + halt, b)] if halt else []) + [(t + runter + halt + hoch, a)]


def socken(farbe='#FFC400'):
    """Kopie der Füße, etwas dicker und farbig, läuft mit dem Skelett mit"""
    import bmesh
    k = bpy.data.objects['Figur']; o = k.copy(); o.data = k.data.copy(); o.name = 'Socken'; bpy.context.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > .165], context='VERTS'); bm.normal_update()
    for v in bm.verts: v.co += v.normal * .004
    bm.to_mesh(o.data); bm.free(); o.data.materials.clear(); o.data.materials.append(_m(farbe, .8)); return o


# ---------- N2 Fersen wegrutschen in der Brücke ----------
def n2(st):
    """pz = Höhe Hüfte, ay = Knöchel (Füße Richtung -Y), Schultern bleiben auf der Matte"""
    pz, ay = st['pz'], st['ay']; sh = V((0, .46, .112)); P = V((0, sh.y - math.sqrt(.49 ** 2 - (pz - sh.z) ** 2), pz)); u = (sh - P).normalized(); f = V((0, -u.z, u.y)); h = (pz - .13) / .18
    g = max(0, min(1, (-.54 - ay) / .34)); b = 20 + 38 * g; az = .069 - .013 * g * g      # Zehen bleiben hochgezogen, auch wenn das Bein lang wird
    fy, fz = ay - .05 + .05 * cs(b) - .085 * sn(b), az + .085 - .05 * sn(b) - .085 * cs(b)
    return S(P=tuple(P), up=tuple(u), fr=tuple(f), cup=(0, 1, -.26 * h), cfr=(0, .26 * h, 1), hup=(0, 1, .04), hfr=(0, 0, 1), aLR=(.11, fy, fz), bLR=-b, kLR=(0, 0, 1), fLR=(.05, -1, 0),
             wLR=(.31, .00, .045), hLR=(.1, -1, 0), pLR=(0, 0, -1), eLR=(1, .2, .2))


def n2k(pz, ay): return dict(pz=pz, ay=ay)
def boden_hell(c): box((0, -.10, 0), (1.5, 2.5, .008), '#B9D3EC', .002); box((0, .44, .008), (.8, 1.1, .012), '#123A66', .004); socken()


u2, o2, l2, a2 = n2k(.13, -.52), n2k(.308, -.52), n2k(.195, -.845), n2k(.13, -.86)
f1, f2 = n2k(.13, -.65), n2k(.13, -.86)
EX['n2'] = dict(zoom=1.38, sec=24.6, title=('Fersen wegrutschen', 'in der Brücke'), ph=(16.4, 19.6), look=[.8, 3.2, 5.2, 7.3, 8.6, 9.8, 17.3, 18.6], setup=boden_hell, mod=lambda s, st: n2(st),
    keys=[(0, u2), (2.9, u2), (3.9, o2), (4.3, o2), (8.3, l2), (9.2, a2), (9.5, a2), (11, u2), (11.2, u2), (12.2, o2), (12.4, o2), (16.38, l2), (16.4, o2), (17.2, o2), (17.5, f1), (18.1, f2), (19.58, f2), (19.6, o2), (20, o2), (24, l2), (24.6, l2)],
    cams=[(0, (3.0, -.9, 1.05), (0, -.14, .19), 36), (2.6, (3.2, -.14, .72), (0, -.14, .19), 36), (24.6, (3.2, -.14, .72), (0, -.14, .19), 36)], err=[(17.3, 19.4, ['hips', 'spine'])], ring=[(17.7, 19.2, 'P', 'r', None, 0, 0, 95)],
    cap=[(.4, 2.8, '*Socken* an · glatter Boden', 'c'), (2.9, 4.3, 'Becken *hoch*', 'g'), (4.3, 8.3, 'Fersen in *4 Sek.* wegrutschen', 'g'), (8.3, 9.5, 'Becken *ablegen*', 'c'), (9.5, 11.2, 'Füße wieder *ranziehen*', 'c'),
         (11.4, 16.1, 'Becken bleibt *lange oben*', 'g'), (16.4, 19.3, 'Becken *fällt sofort* runter', 'r'), (19.6, 24.6, 'Becken oben · *langsam* rutschen', 'g')],
    line=[(3.9, 5.4, ['neck', 'P', 'kneeL'], 'g', None, 0, 0), (12.3, 13.8, ['neck', 'P', 'kneeL'], 'g', None, 0, 0)],
    arrow=[(3.0, 4.2, 'P', 'g', 0, -110, 0, -130, 0), (4.7, 8.2, 'ankleL', 'g', -20, -120, -190, 0, 0), (12.8, 16, 'ankleL', 'g', -20, -120, -190, 0, 0), (13.9, 16, 'P', 'g', 0, -90, 0, -130, 0), (17.3, 19.2, 'P', 'r', 0, -260, 0, 140, 0), (20.4, 24, 'ankleL', 'g', -20, -120, -190, 0, 0)],
    x=[(17.8, 19.3, 'chest', 40, -260)],
    kapitel=[(0, 'Start', 'Socken an, auf den Rücken legen. Fersen auf den glatten Boden, Zehen hochziehen.'), (2.8, 'Hoch', 'Becken hochdrücken, bis Knie, Hüfte und Schultern eine Linie sind.'),
             (4.2, 'Rutschen', 'Beide Fersen langsam in 4 Sek. wegrutschen lassen. Das Becken bleibt so lange oben, wie es geht.'), (8.2, 'Zurück', 'Becken ablegen, wenn die Beine fast gestreckt sind. Füße wieder ranziehen.'),
             (16, 'Fehler', 'Das Becken fällt sofort runter und die Füße rutschen zu schnell weg.'), (19.3, 'Nochmal', 'Becken oben, Fersen ganz langsam weg. Der Bauch ist fest.')])


# ---------- N5 Hüfte senken und heben an der Stufe ----------
H = .18
def treppe_x(c):
    """Stufen steigen nach rechts (-X) an, die Figur steht seitlich darauf, Geländer vorn"""
    for i in range(3): box((-.175 - .30 * i, 0, H * (i + 1) / 2), (.30, .96, H * (i + 1)), '#1E5A96', .008)
    a, b = V((-.12, -.40, 1.10)), V((-.95, -.40, 1.598)); rod(a, b, .02, '#E9EEF5')
    rod((-.16, -.40, H), (-.16, -.40, 1.12), .014, '#E9EEF5'); rod((-.80, -.40, 3 * H), (-.80, -.40, 1.50), .014, '#E9EEF5')
    c['w'] = [_ns(rod((-.36, .20, 1.155), (.27, .20, 1.155), .005, '#FFFFFF'))]     # Wasserwaage: so steht das Becken gerade


def n5(st):
    """ab = freie Seite tiefer (Grad), kn = Kniebeugung Standbein"""
    a, k = st['ab'], st['kn']; aR = V((-.12, .015, .085 + H)); hx = -.045 - .012 * max(0, a) / 14; D = bis(k); hy = .0 + .001 * k
    e = max(0, (k - 5) / 35); hR = V((aR.x + hx, aR.y - hy, 0)); hR.z = aR.z + math.sqrt(D * D - (hR - V((aR.x, aR.y, 0))).length_squared)
    R = V((cs(a), 0, -sn(a))); P = hR + R * .095; hL = hR + R * .19
    return S(P=tuple(P), up=(sn(a), 0, cs(a)), cup=(sn(a) * .06, 0, 1), hup=(0, 0, 1), aR=tuple(aR), kR=(0, -1, 0), fR=(-.05, -1, 0), aL=(hL.x + .02 + .06 * e, hL.y - .02 + .17 * e, hL.z - .833 + .03 * e), fL=(.05, -1, -.45), nL=(0, -.45, 1), kL=(0, -1, 0),
             wR=(-.27, -.36, 1.205), eR=(-.7, .5, -.6), hR=(-.5, -.75, .25), pR=(0, 0, -1), cL=(.08, .02, -.52))


def n5k(ab, kn=5): return dict(ab=ab, kn=kn)
g5, t5, h5, f5 = n5k(0), n5k(14), n5k(-6), n5k(0, 40)
HK = ((-.03, 3.1, 1.12), (-.05, 0, .76), 41)
def n5wdh(t, a=g5): return [(t, a), (t + 3, t5), (t + 3.15, t5), (t + 4.2, h5), (t + 5.2, h5)]
EX['n5'] = dict(sec=24, title=('Hüfte senken', 'an der Stufe'), ph=(14.6, 18), look=[1.2, 4, 6.2, 7.6, 16.4, 21.4], setup=treppe_x, mod=lambda s, st: n5(st), frame=lambda s, st, J, c: vis(c['w'], 3 < s < 14.4 or s > 17.9), licht=(-1.6, 3.0, 2.3), watt=150,
    keys=[(0, g5), (3.1, g5)] + n5wdh(3.2)[1:] + n5wdh(8.4, h5) + [(14.3, g5), (15.2, g5), (16.1, f5), (17.4, f5), (18.1, g5)] + n5wdh(18.4)[1:] + [(24, h5)],
    cams=[(0, (1.5, 2.9, 1.35), (-.08, 0, .92), 40), (2.9, *HK), (14.5, *HK), (14.52, (1.95, -2.45, 1.15), (-.08, 0, .78), 40), (17.86, (1.95, -2.45, 1.15), (-.08, 0, .78), 40), (17.88, *HK), (24, *HK)], err=[(15.7, 17.6, ['thigh.R', 'shin.R'])],
    cap=[(.4, 2.8, 'Seitlich auf die *Stufe* stellen', 'c'), (3.1, 6.3, 'Freie Hüfte *3 Sek.* senken', 'g'), (6.3, 8.4, 'Hochziehen · *1 Sek.* halten', 'g'), (8.4, 11.5, 'Standbein bleibt *lang*', 'c'), (11.5, 14.2, 'Du spürst es *seitlich am Po*', 'g'),
         (14.6, 17.7, 'Das *Knie* beugt sich', 'r'), (18, 21.4, 'Nur das *Becken* geht runter', 'g'), (21.4, 24, 'Und wieder *hoch*', 'g')],
    line=[(3.1, 14.1, ['bl', 'br'], 'g', None, 0, 0), (18.2, 24, ['bl', 'br'], 'g', None, 0, 0)],
    anchors={'bl': lambda J: J['P'] + (J['hipL'] - J['P']).normalized() * .24 + V((0, 0, .06)), 'br': lambda J: J['P'] + (J['hipR'] - J['P']).normalized() * .24 + V((0, 0, .06)), 'gm': lambda J: J['hipR'] + V((-.05, .06, .05))},
    arrow=[(3.4, 6.1, 'hipL', 'g', -135, -40, 0, 150, 0), (6.4, 8.1, 'hipL', 'g', -135, 110, 0, -150, 0), (18.5, 21.2, 'hipL', 'g', -135, -40, 0, 150, 0), (21.5, 23.6, 'hipL', 'g', -135, 110, 0, -150, 0), (15.6, 17.4, 'kneeR', 'r', 190, -90, 0, 150, 0)],
    ring=[(11.7, 14.1, 'gm', 'g', 'HIER', -190, -170, 58)], x=[(16.2, 17.6, 'chest', 250, 0)],
    kapitel=[(0, 'Start', 'Seitlich auf die unterste Stufe stellen. Ein Bein hängt neben der Stufe. Am Geländer festhalten.'), (3, 'Runter', 'Das Standbein bleibt fast gestreckt. Die Hüfte vom freien Bein in 3 Sek. sinken lassen.'),
             (6.2, 'Hoch', 'Mit dem Po vom Standbein wieder hochziehen, bis die freie Seite etwas höher ist. 1 Sek. halten.'), (14.2, 'Fehler', 'Nicht das Knie vom Standbein beugen. Nur das Becken bewegt sich.'),
             (17.7, 'Nochmal', 'Bein bleibt lang, Becken geht runter und hoch. Alle Wdh., dann Bein wechseln.')])


# ---------- N1 Bulgarischer Ausfallschritt ----------
def treppe_y(c):
    for i in range(3): box((-.02, .47 + .30 * i, H * (i + 1) / 2), (1.05, .30, H * (i + 1)), '#1E5A96', .008)
    wall_x(.60)


def n1(st):
    """kn = Beugung vorderes Knie, inn = Knie nach innen, bR = Ferse hoch. Rechts vorn, linker Fußrücken auf der Stufe."""
    k = st['kn']; d = (k - 10) / 74; aR = V((-.10, -.30, .085)); lean = 10 + 13 * d; P = V((-.02, -.09 + .06 * d, 0)); hR = P + V((-.095, 0, 0))
    b = st.get('fh', 0); A = aR + V((0, -.15 + .15 * cs(b) - .065 * sn(b), -.065 + .15 * sn(b) + .065 * cs(b))) if b else aR
    P.z = A.z + math.sqrt(bis(k) ** 2 - (hR.x - A.x) ** 2 - (hR.y - A.y) ** 2)
    s = S(P=tuple(P), up=(0, -sn(lean), cs(lean)), hup=(0, -sn(lean * .5), cs(lean * .5)), aR=tuple(aR), bR=b, kR=(.06 + .62 * st.get('inn', 0), -1, 0), fR=(-.03, -1, 0),
          aL=(.09, .385, H + .052), kL=(0, -.5, -1), nL=(0, -.5, -1), fL=(0, 1, -.5), wL=(.50, P.y - .14, P.z + .20 + .04 * d), eL=(.3, .6, -1), hL=(0, -.3, 1), pL=(1, 0, 0))
    return S(hang(s, 'R', .525), eR=(-.3, 1, 0))


def n1k(kn, inn=0, fh=0): return dict(kn=kn, inn=inn, fh=fh)
s1, m1, t1, e1 = n1k(10), n1k(50), n1k(83), n1k(72, 1, 9)
SK1 = ((-3.1, -1.05, 1.05), (0, .10, .63), 38)
EX['n1'] = dict(sec=20.6, title=('Bulgarischer', 'Ausfallschritt'), ph=(12.2, 15.7), look=[1, 5.9, 10.4, 14, 14.4, 19.2], setup=treppe_y, mod=lambda s, st: n1(st),
    keys=[(0, s1), (3.1, s1), (6.1, m1), (7.2, s1), (7.6, s1), (10.6, t1), (11.7, s1), (12.7, s1), (13.7, e1), (15, e1), (15.75, s1), (16.1, s1), (19.1, t1), (20.2, s1), (20.6, s1)],
    cams=[(0, (-2.5, -2.3, 1.35), (0, .10, .80), 38), (2.9, *SK1), (12.1, *SK1), (12.12, (-.75, -3.1, .95), (0, 0, .60), 38), (20.6, (-.75, -3.1, .95), (0, 0, .60), 38)], err=[(13.2, 15.2, ['thigh.R', 'shin.R'])],
    cap=[(.4, 2.8, 'Fußrücken *hinten auf die Stufe*', 'c'), (3, 6.1, 'In *3 Sek.* halb runter', 'g'), (6.1, 7.6, 'Mit der *ganzen Sohle* hoch', 'g'), (7.6, 9.9, 'Später auch *tiefer*', 'c'), (9.9, 11.9, 'Gewicht auf dem *vorderen Fuß*', 'c'),
         (12.2, 15.4, 'Knie *fällt nach innen* · Ferse hebt ab', 'r'), (15.7, 20.6, 'Knie zeigt zum *2. Zeh*', 'g')],
    line=[(5.0, 6.4, ['hipR', 'kneeR', 'ankleR'], 'g', None, 0, 0), (17.4, 19.4, ['hipR', 'kneeR', 'ballR'], 'g', None, 0, 0)],
    arrow=[(3.4, 5.9, 'P', 'g', -190, -60, 0, 170, 0), (6.2, 7.3, 'P', 'g', -190, 70, 0, -170, 0), (7.9, 10.4, 'P', 'g', -190, -60, 0, 230, 0), (13.2, 15, 'kneeR', 'r', -170, 40, 140, 0, -20), (16.4, 18.9, 'P', 'g', -260, -60, 0, 200, 0)],
    ring=[(9.95, 11.7, 'midR', 'g', None, 0, 0, 62), (13.7, 15.2, 'heelR', 'r', None, 0, 0, 48)], x=[(13.9, 15.3, 'chest', 280, 40)],
    kapitel=[(0, 'Start', 'Mit dem Rücken zur Stufe, etwa 2 Fußlängen davor. Ein Fußrücken liegt hinten auf der Stufe, eine Hand an der Wand.'), (2.8, 'Runter', 'Oberkörper ein kleines Stück nach vorn, vorderes Knie beugen. In 3 Sek. halb runter.'),
             (6, 'Hoch', 'Mit der ganzen vorderen Fußsohle wieder hochdrücken.'), (7.5, 'Tiefer', 'Später: bis der vordere Oberschenkel fast waagerecht ist. Das Gewicht ist auf dem vorderen Fuß.'),
             (11.8, 'Fehler', 'Das vordere Knie fällt nach innen oder die Ferse hebt ab.'), (15.4, 'Nochmal', 'Vorderer Fuß drückt, Knie über dem Zeh. Alle Wdh., dann Bein wechseln.')])


# ---------- N6 Käfer in Rückenlage ----------
def n6(st):
    """a<S> = Arm nach hinten (0 senkrecht, 80 über Kopf), l<S> = Bein gestreckt 0..1, hk = Hohlkreuz 0..1"""
    hk = st['hk']; P = V((0, -.07 + .01 * hk, .122)); u = V((0, 1, .52 * hk - .03 * (1 - hk))); cu = V((0, 1, -.62 * hk - .01))
    s = S(P=tuple(P), up=tuple(u), fr=(0, -u.z, 1), cup=tuple(cu), cfr=(0, -cu.z, 1), hup=(0, 1, -.09 + .34 * hk), hfr=(0, .10 - .34 * hk, 1))
    J = solve(s)[1]
    for q in 'LR':
        e = st['b' + q + 'x']; th = 90 - (85 + 4 * hk) * e; kn = 90 - 85 * e; h = J['hip' + q]; sd = V((0, -cs(th - kn), sn(th - kn))); g = SG[q]
        a = h + V((0, -cs(th), sn(th))) * TH + sd * SH; pl = 20 * e + 5; up_ = V((0, sd.z, -sd.y))
        f = up_ * cs(pl) + sd * sn(pl); nn = -sd * cs(pl) + up_ * sn(pl)
        al = st['a' + q + 'x']; w = J['sh' + q] + V((0, sn(al), cs(al))) * .525
        s = S(s, **{'a' + q: tuple(a), 'k' + q: (0, .5, 1), 'f' + q: tuple(f), 'n' + q: tuple(nn), 'w' + q: tuple(w), 'e' + q: (g, -.3, 0), 'h' + q: (0, sn(al), cs(al)), 'p' + q: (-g, 0, 0)})
    return s


def n6k(aR=0, bL=0, aL=0, bR=0, hk=0): return dict(aRx=aR, bLx=bL, aLx=aL, bRx=bR, hk=hk)
o6, r6, q6, f6 = n6k(), n6k(80, 1), n6k(0, 0, 80, 1), n6k(80, 1, hk=1)
SK6 = ((3.3, -.04, .66), (0, -.02, .27), 45)
EX['n6'] = dict(sec=21.4, title=('Käfer', 'in Rückenlage'), ph=(12.8, 16.6), look=[1, 4.6, 6.1, 10.8, 14.9, 19.8], setup=lambda c: mat_(0, 2.25, .8), mod=lambda s, st: n6(st),
    keys=[(0, o6), (3.1, o6), (6.1, r6), (6.3, r6), (7.8, o6), (8, o6), (11, q6), (11.2, q6), (12.6, o6), (13.3, o6), (14.6, f6), (16, f6), (16.58, o6), (16.8, o6), (19.8, r6), (20, r6), (21.4, o6)],
    cams=[(0, (2.9, -1.3, 1.15), (0, -.05, .29), 44), (2.9, *SK6), (21.4, *SK6)], err=[(13.8, 16.2, ['spine', 'hips', 'chest'])],
    cap=[(.4, 2.8, 'Beine wie *auf einem Stuhl*', 'c'), (3, 6.2, '*Rechter* Arm · *linkes* Bein', 'g'), (6.2, 7.9, 'Langsam *zurück*', 'c'), (7.9, 11.1, '*Linker* Arm · *rechtes* Bein', 'g'), (11.1, 12.6, 'Langsam *zurück*', 'c'),
         (12.8, 16.3, 'Rücken *hebt ab* · Hohlkreuz', 'r'), (16.6, 21.4, 'Rücken *klebt* an der Matte', 'g')],
    anchors={'m1': lambda J: V((.20, .36, .02)), 'm2': lambda J: V((.20, -.12, .02)), 'lw': lambda J: J['kreuz'] + V((.14, .02, 0))},
    line=[(1, 2.8, ['m1', 'm2'], 'g', None, 0, 0), (3.2, 12.4, ['m1', 'm2'], 'g', None, 0, 0), (16.9, 21.4, ['m1', 'm2'], 'g', None, 0, 0)],
    arrow=[(3.4, 5.9, 'handR', 'g', 60, -30, 190, 110, -50), (3.4, 5.9, 'kneeL', 'g', -60, -70, -200, 60, 40), (8.3, 10.8, 'handL', 'g', 60, -30, 190, 110, -50), (8.3, 10.8, 'kneeR', 'g', -60, -70, -200, 60, 40), (14, 16, 'bauch', 'r', 0, -30, 0, -130, 0)],
    ring=[(14.4, 16.1, 'lw', 'r', 'LÜCKE', 40, 150, 58)], x=[(14.7, 16.2, 'bauch', 330, -210)],
    kapitel=[(0, 'Start', 'Auf den Rücken legen, Arme zur Decke. Hüfte und Knie rechtwinklig. Den unteren Rücken sanft in die Matte drücken.'), (2.8, 'Seite 1', 'In 3 Sek. rechten Arm nach hinten und linkes Bein nach vorn, knapp über den Boden. Dabei ausatmen.'),
             (7.7, 'Seite 2', 'Zurück, dann linker Arm und rechtes Bein.'), (12.4, 'Fehler', 'Der Rücken hebt ab und macht ein Hohlkreuz.'), (16.3, 'Nochmal', 'Unter den Rücken passt keine Hand. Er klebt die ganze Zeit an der Matte.')])


# ---------- N3 Wandsitz mit Fersen heben ----------
def n3(st):
    """kn = Kniebeugung, fh = Fersen hoch (Grad), ks = Füße kippen nach außen"""
    k, b = st['kn'], st['fh']; F = V((0, -.485, .085)); A = F + V((0, -.15 + .15 * cs(b) - .065 * sn(b), -.065 + .15 * sn(b) + .065 * cs(b))); y = -.128
    P = (0, y, A.z + math.sqrt(bis(k) ** 2 - (A.y - y) ** 2)); ki = st['ks']
    s = S(P=P, up=(0, .02, 1), aL=(.11 + .03 * ki, F.y, F.z + .012 * ki), aR=(-.11 - .03 * ki, F.y, F.z + .012 * ki), bLR=b, nL=(.42 * ki, 0, 1), nR=(-.42 * ki, 0, 1), fLR=(.03, -1, 0), kLR=(.10 * ki, -1, 0))
    J = solve(s)[1]
    for q in 'LR':
        t = (J['knee' + q] - J['hip' + q]).normalized(); up_ = V((0, -t.z, t.y)); up_ = up_ if up_.z > 0 else -up_
        s = S(s, **{'w' + q: tuple(J['hip' + q].lerp(J['knee' + q], .30) + up_ * .125 + V((.015 * SG[q], 0, 0))), 'e' + q: (SG[q], .1, -.2), 'h' + q: tuple(t * 1.0 - up_ * .12), 'p' + q: tuple(-up_)})
    return s


def n3k(kn=60, fh=0, ks=0): return dict(kn=kn, fh=fh, ks=ks)
h3, a3, b3_, e3, k3 = n3k(30), n3k(), n3k(61.5, 27), n3k(25, 27), n3k(61.5, 25, 1)
def n3w(t): return [(t, a3), (t + 1, b3_), (t + 2, b3_), (t + 4, a3)]
SK3 = ((3.1, -1.05, 1.0), (0, -.27, .61), 44); FN = ((1.0, -1.9, .48), (0, -.58, .10), 50)
hoehe = {'w1': lambda J: V((0, -.02, 1.60)), 'w2': lambda J: V((0, -.42, 1.60))}
EX['n3'] = dict(sec=21.8, toes5=True, title=('Wandsitz', 'mit Fersen heben'), ph=(11.9, 17.4), look=[.8, 2.9, 4.8, 9.2, 13.6, 16.2, 19.4], setup=lambda c: wall_y(0), mod=lambda s, st: n3(st), anchors=hoehe,
    keys=[(0, h3), (.8, h3), (2.3, a3)] + n3w(3.1) + n3w(7.7) + [(12.2, a3), (13.2, e3), (14.45, e3), (14.47, a3), (15.4, k3), (16.8, k3), (17.38, a3)] + n3w(17.7) + [(21.8, a3)],
    cams=[(0, (2.6, -2.3, 1.25), (0, -.25, .84), 40), (2.9, *SK3), (6.9, *SK3), (7.7, *FN), (11.78, *FN), (11.8, *SK3), (14.44, *SK3), (14.46, *FN), (17.28, *FN), (17.3, *SK3), (21.8, *SK3)],
    err=[(12.6, 14.1, ['thigh.L', 'thigh.R', 'shin.L', 'shin.R']), (14.9, 17, ['foot.L', 'foot.R', 'toes.L', 'toes.R'])],
    cap=[(.4, 2.8, 'Rücken an die Wand · *halb runter*', 'c'), (3, 5.1, 'Fersen *hoch* · 1 Sek. halten', 'g'), (5.1, 7.4, 'In *2 Sek.* runter', 'g'), (7.4, 9.7, 'Druck auf *Ballen* und großem Zeh', 'c'), (9.7, 11.6, 'Langsam *ablegen*', 'c'),
         (11.9, 14.4, 'Du *rutschst hoch*', 'r'), (14.6, 17.1, 'Füße *kippen nach außen*', 'r'), (17.4, 21.8, 'Höhe bleibt · *nur die Fersen*', 'g')],
    line=[(3.1, 6.8, ['w1', 'w2'], 'g', 'HÖHE BLEIBT', 368, -4), (12, 14.3, ['w1', 'w2'], 'r', None, 0, 0), (17.6, 21.8, ['w1', 'w2'], 'g', None, 0, 0)],
    arrow=[(3.2, 4.9, 'heelL', 'g', 100, 0, 0, -140, 0), (7.8, 9.6, 'heelL', 'g', 130, -20, 0, -150, 0), (12.4, 14.2, 'P', 'r', 150, 60, 0, -190, 0), (15.2, 16.9, 'ankleL', 'r', 40, -60, 140, 40, -30), (17.9, 19.5, 'heelL', 'g', 100, 0, 0, -140, 0)],
    x=[(13.1, 14.3, 'chest', -270, 0), (15.6, 17, 'ankleR', -230, -150)],
    kapitel=[(0, 'Start', 'Rücken an die Wand, Füße hüftbreit, etwa 2 Fußlängen davor. Runterrutschen wie auf einen hohen Barhocker.'), (2.8, 'Hoch', 'Beide Fersen so hoch heben, wie es geht. Oben 1 Sek. halten. Der Rücken bleibt an der Wand.'), (5, 'Runter', 'Fersen in 2 Sek. wieder absenken.'),
             (7.2, 'Füße', 'Der Druck ist auf dem großen Zeh und dem Ballen.'), (11.5, 'Fehler', 'Du rutschst an der Wand hoch oder die Füße kippen nach außen.'), (17.1, 'Nochmal', 'Die Höhe bleibt gleich, nur die Fersen gehen hoch.')])


# ---------- N7 Schulter-Liegestütz ----------
WY7, MZ = -1.20, .012
def ank7(b): return V((0, -.15 + .15 * cs(b) - .065 * sn(b), MZ + .02 + .15 * sn(b) + .065 * cs(b)))


def n7k(P, beta, b, el=0, auf=0): return dict(Py=P[0], Pz=P[1], be=beta, fb=b, el=el, auf=auf)


def n7(st):
    """umgedrehtes V: Kopf Richtung -Y; be = Rumpf unter der Waagerechten (Grad)"""
    be = st['be']; u = (0, -cs(be), -sn(be)); f = (0, sn(be), -cs(be)); h = be - 26 * st['auf']
    return S(P=(0, st['Py'], st['Pz']), up=u, fr=f, hup=(0, -cs(h), -sn(h)), hfr=(0, sn(h), -cs(h)), aLR=(.10, 0, .085 + MZ), bLR=st['fb'], fLR=(0, -1, 0), kLR=(0, -1, .1),
             wLR=(.235, WY7, .045 + MZ), hLR=(.03, -1, 0), pLR=(0, 0, -1), eLR=(.75 + .5 * st['el'], .75 * (1 - st['el']), .25))


o7, u7 = n7k((-.540, .831), 46, 22), n7k((-.735, .728), 41, 46)
e7 = n7k((-.770, .535), 22, 24, 1, 1)
SK7 = ((-3.2, -.75, .95), (0, -.70, .36), 47); OB7 = ((-1.75, -2.75, 1.75), (0, -.88, .34), 42)
EX['n7'] = dict(sec=20.6, title=('Schulter-', 'Liegestütz'), ph=(12.5, 16), look=[1, 5.9, 8, 11, 14.6, 19.2], mod=lambda s, st: n7(st), setup=lambda c: (mat_(-.70, 2.2, .9), box((0, -1.385, MZ + .04), (.30, .27, .08), '#E9EEF5', .038)),
    keys=[(0, o7), (3.1, o7), (6.1, u7), (6.2, u7), (7.2, o7), (8.1, o7), (11.1, u7), (11.3, u7), (12.3, o7), (12.8, o7), (13.9, e7), (15.3, e7), (16, o7), (16.2, o7), (19.2, u7), (19.3, u7), (20.3, o7), (20.6, o7)],
    cams=[(0, (-2.7, -2.1, 1.4), (0, -.70, .40), 42), (2.9, *SK7), (7.1, *SK7), (8, *OB7), (12.38, *OB7), (12.4, *SK7), (20.6, *SK7)], err=[(13.3, 15.6, ['hips', 'spine', 'upperarm.L', 'upperarm.R', 'forearm.L', 'forearm.R'])],
    cap=[(.4, 2.8, 'Wie ein *umgedrehtes V*', 'c'), (3, 6.1, 'Kopf in *3 Sek.* zum Kissen', 'g'), (6.1, 7.9, '*Hochdrücken* · Po bleibt oben', 'g'), (7.9, 11.2, 'Ellbogen *schräg nach hinten*', 'c'), (11.2, 12.2, '*Hoch*', 'g'),
         (12.5, 15.7, 'Der *Po sinkt ab*', 'r'), (16, 20.6, 'Po oben · *Kopf zum Kissen*', 'g')],
    line=[(1.0, 2.8, ['handR', 'P', 'ankleR'], 'g', None, 0, 0), (14, 15.5, ['shR', 'P', 'ankleR'], 'r', None, 0, 0), (16.2, 20.6, ['shR', 'P', 'ankleR'], 'g', None, 0, 0)],
    arrow=[(3.3, 5.9, 'head', 'g', 150, -110, 0, 170, 0), (6.2, 7.2, 'P', 'g', 0, -70, 0, -110, 0), (13.1, 15.4, 'P', 'r', 0, -190, 0, 170, 0)], ring=[(9.6, 11.2, 'elbowR', 'g', None, 0, 0, 62), (9.6, 11.2, 'elbowL', 'g', None, 0, 0, 62)], x=[(14.1, 15.6, 'P', 250, -190)],
    kapitel=[(0, 'Start', 'Liegestütz, dann mit den Füßen zu den Händen laufen, bis der Po der höchste Punkt ist. Das Kissen liegt etwas vor den Händen.'), (2.8, 'Runter', 'Zu den Füßen schauen. Ellbogen beugen und den Kopf in 3 Sek. Richtung Kissen senken. Kurz davor stoppen.'),
             (6, 'Hoch', 'Hochdrücken, bis die Arme gestreckt sind. Der Po bleibt oben.'), (7.7, 'Ellbogen', 'Die Ellbogen zeigen schräg nach hinten, nicht gerade zur Seite.'), (12.1, 'Fehler', 'Der Po sinkt ab. Dann ist es nur ein normaler Liegestütz.'),
             (15.7, 'Nochmal', 'Po oben, Kopf langsam zum Kissen. Der Nacken bleibt lang.')])


# ---------- N4 Ausfallschritt zur Seite ----------
def n4(st):
    """px, py = Hüfte; rx, rz = rechter Fuß; das linke Bein bleibt immer gestreckt"""
    aL = V((.10, .015, .085)); f = st['fe']; P = V((st['px'], st['py'], 0)); hL = P + V((.095, 0, 0)); P.z = aL.z + math.sqrt(bis(3) ** 2 - (hL.x - aL.x) ** 2 - (hL.y - aL.y) ** 2)
    ln = st['ln']; l2 = ln + 30 * f
    s = S(P=tuple(P), up=(0, -sn(ln), cs(ln)), cup=(0, -sn(l2), cs(l2)), hup=(0, -sn(ln * .55 + 38 * f), cs(ln * .55 + 38 * f)), aL=(aL.x, aL.y, aL.z + .02 * f), nL=(-.38 * f, 0, 1), fL=(.03, -1, 0), kL=(0, -1, 0),
          aR=(st['rx'], .015, .085 + st['rz']), fR=(-.12, -1, 0), kR=(-.10 + .75 * f, -1, 0), cLR=(-.155, .25, -.20), oLR=(.9, -.3, -.6), hLR=(0, -.25, 1), pLR=(-1, 0, 0))
    return s


def n4k(px, py, ln, rx, rz=0, fe=0): return dict(px=px, py=py, ln=ln, rx=rx, rz=rz, fe=fe)
o4, z4, w4, t4 = n4k(0, .0, 0, -.10), n4k(-.10, .01, 3, -.42, .06), n4k(-.33, .02, 8, -.76), n4k(-.565, .25, 35, -.76)
f4 = n4k(-.53, .22, 30, -.76, 0, 1); r4 = n4k(-.12, .02, 5, -.40, .06)
def n4w(t): return [(t, o4), (t + .5, z4), (t + 1, w4), (t + 4, t4), (t + 4.2, t4), (t + 5.0, w4), (t + 5.4, r4), (t + 5.8, o4)]
V4 = ((-.34, -3.5, 1.0), (-.34, 0, .66), 46); SK4 = ((-3.6, -.55, 1.05), (-.36, .05, .57), 44)
EX['n4'] = dict(sec=23.4, title=('Ausfallschritt', 'zur Seite'), ph=(15, 18.6), look=[1, 4.1, 7, 8.6, 13.2, 17, 22.6], mod=lambda s, st: n4(st),
    keys=[(0, o4)] + n4w(3.1) + n4w(9.1) + [(15.2, w4), (15.4, w4), (16.6, f4), (18, f4), (18.55, w4), (18.57, o4)] + [(18.7, o4)] + n4w(18.8)[1:5] + [(23.4, t4)],
    cams=[(0, (-.9, -3.5, 1.25), (-.22, 0, .76), 42), (2.9, *V4), (8.9, *V4), (9.7, *SK4), (14.88, *SK4), (14.9, (-1.75, -3.1, 1.0), (-.36, 0, .66), 45), (18.4, (-1.75, -3.1, 1.0), (-.36, 0, .66), 45), (18.42, *V4), (23.4, *V4)], err=[(16, 18.2, ['thigh.R', 'shin.R', 'spine', 'chest'])],
    cap=[(.4, 2.8, 'Füße *zusammen* · Hände vor die Brust', 'c'), (3, 4.4, 'Großer Schritt *zur Seite*', 'g'), (4.4, 7.4, 'In *3 Sek.* runter · ein Bein bleibt lang', 'g'), (7.4, 9.1, '*Zurückdrücken*', 'g'), (9.1, 14.7, 'Po *nach hinten* · Rücken gerade', 'c'),
         (15, 18.3, 'Knie *fällt nach innen* · Rücken rund', 'r'), (18.6, 23.4, 'Beide Füße *ganz am Boden*', 'g')],
    line=[(5.4, 7.2, ['hipL', 'kneeL', 'ankleL'], 'g', 'BLEIBT LANG', 190, -70), (11.6, 13.2, ['neck', 'chest', 'P'], 'g', None, 0, 0)],
    arrow=[(3.1, 4.3, 'ankleR', 'g', -90, -130, -190, 0, 0), (10.6, 13, 'P', 'g', -120, -30, -170, 30, 0), (16, 18, 'kneeR', 'r', -190, 0, 140, 0, 0)], ring=[(20.4, 23.2, 'midR', 'g', None, 0, 0, 60), (20.4, 23.2, 'midL', 'g', None, 0, 0, 60)], x=[(16.8, 18.2, 'chest', 270, -60)],
    kapitel=[(0, 'Start', 'Aufrecht hinstellen, Füße nebeneinander, Zehen nach vorn. Hände vor der Brust.'), (2.8, 'Runter', 'Großer Schritt zur Seite. Po nach hinten und nur dieses Knie beugen, in 3 Sek. runter. Das andere Bein bleibt gestreckt.'), (7.2, 'Zurück', 'Mit dem Fuß zurückdrücken in den Stand.'),
             (8.9, 'Von der Seite', 'Der Po geht nach hinten, der Rücken bleibt gerade.'), (14.6, 'Fehler', 'Der Rücken wird rund oder das gebeugte Knie fällt nach innen.'), (18.3, 'Nochmal', 'Beide Füße bleiben ganz am Boden. Alle Wdh., dann Bein wechseln.')])


# ---------- N8 Knie hoch gegen das Band ----------
def n8(st):
    """hb = Oberschenkel hoch (Grad), sx = Gewicht auf links 0..1, fe = Fehler"""
    f, th = st['fe'], st['hb']; aL = V((.10, .015, .085)); P = V((.055 * st['sx'], -.035 * f, 0)); hL = P + V((.095, 0, 0))
    P.z = aL.z + math.sqrt(bis(3 + 24 * f) ** 2 - (hL.x - aL.x) ** 2 - (hL.y - aL.y) ** 2)
    s = S(P=tuple(P), up=(0, .20 * f, 1), cup=(0, .50 * f, 1), hup=(0, .22 * f, 1), aL=tuple(aL), kL=(0, -1, 0), wL=(.50, -.06 + .06 * f, 1.16), eL=(.4, .6, -1), hL=(0, -.3, 1), pL=(1, 0, 0))
    hR = P - V((.095, 0, 0)); w = min(1, th / 20); l = TH + SH
    a = hR + V((-.005, -sn(th) * TH, -cs(th) * TH - SH * .999)); b = V((-.10, .015, .085)); a = b.lerp(a, w); g = .20 * min(1, th / 60)
    s = S(s, aR=tuple(a), kR=(0, -1, 0), fR=(-.03, -1, g), nR=(0, g, 1))
    return S(hang(s, 'R', .525), eR=(-.3, 1, 0))


def n8k(hb=0, sx=0, fe=0): return dict(hb=hb, sx=sx, fe=fe)
def band8(s, st, J, c):
    """Schlaufe um beide Fußmitten: äußere Hülle der zwei Fuß-Querschnitte"""
    pts = []
    for q in 'LR':
        R = J['Rf' + q]; m = J['ankle' + q] + R @ V((0, -.075, -.046))
        pts += [m + R @ V((.063 * math.cos(i * math.pi / 12), 0, .046 * math.sin(i * math.pi / 12) + (.006 if math.sin(i * math.pi / 12) > 0 else 0))) for i in range(24)]
    mL, mR = [sum((p for p in pts[k:k + 24]), V((0, 0, 0))) / 24 for k in (0, 24)]
    d = (mR - mL).normalized(); n = V((0, 1, 0)) - d * d.y; n.normalize(); e = n.cross(d)
    Q = sorted([(p.dot(d), p.dot(e), i) for i, p in enumerate(pts)])
    def halb(A):
        o = []
        for p in A:
            while len(o) > 1 and (o[-1][0] - o[-2][0]) * (p[1] - o[-2][1]) - (o[-1][1] - o[-2][1]) * (p[0] - o[-2][0]) <= 0: o.pop()
            o.append(p)
        return o[:-1]
    hu = [pts[i] for _, _, i in halb(Q) + halb(Q[::-1])]; set_band(c['b'], hu + [hu[0]])


o8, v8, h8, f8 = n8k(), n8k(4, .8), n8k(90, 1), n8k(98, 1, 1)
def n8w(t): return [(t, o8), (t + .35, v8), (t + 1.3, h8), (t + 2.3, h8), (t + 5, v8), (t + 5.4, o8)]
SK8 = ((-3.1, -1.0, 1.05), (0, -.10, .76), 38); VO8 = ((.14, -3.35, 1.05), (.03, 0, .73), 39)
EX['n8'] = dict(sec=23, title=('Knie hoch', 'gegen das Band'), ph=(14.4, 17.6), look=[1, 5, 7, 11, 16, 20], setup=lambda c: (_ns(box((.70, -.8, 1.4), (.2, 6, 2.8), '#2A6FB5', 0)), c.update(b=band(50, .010))), frame=band8, mod=lambda s, st: n8(st),
    keys=[(0, o8)] + n8w(3.1) + n8w(8.8) + [(14.7, o8), (15, v8), (15.8, f8), (17.1, f8), (17.58, o8)] + n8w(17.6)[:-1] + [(23, o8)],
    cams=[(0, (-2.1, -2.7, 1.3), (0, 0, .90), 38), (2.9, *SK8), (8.4, *SK8), (9.1, *VO8), (14.28, *VO8), (14.3, *SK8), (23, *SK8)], err=[(15.3, 17.3, ['spine', 'chest', 'hips'])],
    cap=[(.4, 2.8, 'Band um *beide Füße*', 'c'), (3, 5.4, 'Knie *auf Hüfthöhe* · 1 Sek. halten', 'g'), (5.4, 8.6, 'In *3 Sek.* runter', 'g'), (8.6, 11.3, 'Becken bleibt *gerade*', 'c'), (11.3, 14.1, 'Standbein bleibt *fest*', 'c'),
         (14.4, 17.3, 'Du *lehnst dich zurück*', 'r'), (17.6, 23, '*Groß bleiben* · Fußspitze hoch', 'g')],
    ring=[(1, 2.8, 'midR', 'g', 'BAND HIER', -60, -190, 50), (4.2, 5.3, 'toeR', 'g', None, 0, 0, 50)], line=[(9.6, 11.2, ['hipR', 'hipL'], 'g', None, 0, 0), (18.6, 20, ['neck', 'P', 'ankleL'], 'g', None, 0, 0), (15.9, 17.2, ['neck', 'P', 'ankleL'], 'r', None, 0, 0)],
    arrow=[(3.3, 5.2, 'kneeR', 'g', 60, -60, 100, -190, -40), (15.4, 17.2, 'neck', 'r', -60, -60, -170, 30, -40), (17.8, 19.6, 'kneeR', 'g', 60, -60, 100, -190, -40)], x=[(16, 17.3, 'chest', -270, 100)],
    kapitel=[(0, 'Start', 'Kleines Band um beide Fußmitten, am besten mit Schuhen. Hüftbreit neben die Wand stellen, eine Hand liegt leicht daran.'), (2.8, 'Hoch', 'Ein Knie langsam bis auf Hüfthöhe heben, Fußspitze hochziehen. Oben 1 Sek. halten.'), (5.2, 'Runter', 'Das Bein in 3 Sek. wieder absenken.'),
             (8.5, 'Von vorn', 'Das Becken bleibt gerade, das Standbein ist fest.'), (14, 'Fehler', 'Nicht nach hinten lehnen, damit das Knie höher kommt.'), (17.3, 'Nochmal', 'Groß bleiben, Knie hoch, Fußspitze hoch. Alle Wdh., dann Bein wechseln.')])
