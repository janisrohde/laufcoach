"""Dehnen (Neujahr 2027): D3 Hüfte vorn, D5 Oberschenkel vorn, D6 Po, D7 Brust. Vorgaben: remake/neu/dehnen.json
Hier sind die Schlüssel nur Zahlen (Winkel, Wege). mod baut daraus je Bild die Haltung, so bleiben Hände, Knie und Füße exakt am Kontakt."""
from fig import *
EX = {}
L1 = (J0['knee.L'] - J0['hip.L']).length; L2 = (J0['ankle.L'] - J0['knee.L']).length
sn = lambda g: math.sin(math.radians(g))
cs = lambda g: math.cos(math.radians(g))


def glatt(): bpy.data.objects['Boden'].visible_shadow = False     # sonst dunkle Streifen auf der Rückwand


def dehn(id, titel, kap, cap, pose, keys, cams, f, n, sec, **k):
    voll = {}; K = []                      # jeder Schlüssel übernimmt die Werte vom vorigen
    for t, d in keys: voll = {**voll, **d}; K.append((t, dict(voll)))
    EX[id] = dict(sec=sec, title=titel, ph=(f, n), keys=K, cams=cams, cap=cap, kap=kap, mod=lambda s, p: pose(p, s), **k)


# ---------- D3 Hüfte vorn im Knien (linkes Knie unten) ----------
KN = V((.10, 0, .118))


def d3(p, s=0):
    """vor = Hüfte nach vorn (m), kipp = Becken nach hinten gekippt (Grad, minus = Hohlkreuz), lehn = Brust nach hinten (Grad)"""
    P = (0, -p['vor'], KN.z + math.sqrt(L1 ** 2 - p['vor'] ** 2)); hip = V((.095, P[1], P[2])); an = V((.10, math.sqrt(L2 ** 2 - (KN.z - .06) ** 2), .06))
    s = S(P=P, up=(0, sn(p['kipp']), cs(p['kipp'])), cup=(0, sn(p['lehn']), cs(p['lehn'])), hup=(0, sn(p['lehn'] * .6), 1), hfr=(0, -1, 0), cfr=(0, -1, 0), aL=tuple(an), kL=tuple(KN - (hip + an) / 2), nL=(0, 0, -1), fL=(0, 1, 0), aR=(-.10, -.415, .085), kR=(0, -1, .3))
    k = solve(s)[1]['kneeR']
    return S(s, wL=tuple(k + V((.055, .115, .098))), wR=tuple(k + V((-.045, .10, .098))), hL=(-.35, -1, -.28), hR=(.15, -1, -.28), pL=(-.1, -.2, -1), pR=(.1, -.2, -1), eL=(1, .5, -.5), eR=(-1, .5, -.5), sLR=(-.01, .03, 0))


a, b, c, x = dict(vor=0, kipp=0, lehn=0), dict(kipp=11), dict(vor=.10), dict(vor=.20, kipp=-30, lehn=27)
HV = lambda J: J['hipL'] + V((.03, -.085, -.03))
C3 = (2.75, -.35, .85), (0, -.10, .50), 37
dehn('D3', ('Hüfte vorn', 'dehnen im Knien'), ['Knie dich mit einem Knie auf ein Kissen. Der andere Fuß steht vorn. Die Hände liegen auf dem vorderen Knie.', 'Spann den Po an und kipp das Becken leicht nach hinten. Schieb dann die Hüfte ein kleines Stück nach vorn, bis es vorn zieht. Halten und ruhig atmen.', 'Fall nicht ins Hohlkreuz und schieb nicht zu weit nach vorn.', 'Der Oberkörper bleibt gerade, der Po fest. Dann das andere Bein.'],
     [(.6, 2.8, 'Ein Knie *aufs Kissen*', 'c'), (3, 5.2, 'Po fest · Becken *leicht kippen*', 'g'), (5.2, 7.8, 'Hüfte ein Stück *nach vorn*', 'g'), (7.8, 11.7, 'Halten · *ruhig atmen*', 'c'), (12, 15.3, '*Hohlkreuz* · zu weit vorn', 'r'), (15.6, 19.5, 'Oberkörper *gerade* · Po fest', 'g')], d3,
     [(0, a), (3.1, a), (4.9, b), (5.3, b), (7.2, c), (12.1, c), (13.3, x), (14.9, x), (15.8, a), (16, a), (16.9, b), (18.4, c), (19.5, c)],
     [(0, (2.3, -1.6, 1.15), (0, -.10, .50), 35), (2.9, *C3), (19.5, *C3)], 12, 15.6, 19.5, look=[1.5, 4.9, 7.4, 14, 19], zoom=1.15, setup=lambda c: (mat_(.02, 1.9, .8), box((.10, .02, .042), (.34, .36, .06), '#E9EEF5', .028)), err=[(12.9, 15.1, ['spine', 'hips'])],
     arrow=[(3.3, 5.1, 'hv', 'g', -45, 40, -5, -125, -30), (5.5, 7.6, 'hv', 'g', -50, 0, -150, 0, 0)], anchors={'hv': HV},
     ring=[(8, 11.5, 'hv', 'g', 'HIER ZIEHT ES', -210, -150, 58)], line=[(16.2, 19.3, ['neck', 'spine'], 'g', None, 0, 0)], x=[(13.7, 15.1, 'chest', 250, -60)])


# ---------- D5 Oberschenkel vorn im Stehen (rechtes Bein) ----------
def d5(p, s=0):
    """h Hüfte beugen, k Knie beugen, ab Knie zur Seite, pf Fuß strecken, g Hand am Fuß 0..1, ho Hohlkreuz 0..1, dr Brust dreht"""
    ho = p['ho']; s = S(P=(.015 * p['g'], -.03 * ho, .920), up=(0, -.52 * ho, 1), cup=(-.04 * p['g'], .02 + .30 * ho, 1), cfr=(-sn(p['dr']), -cs(p['dr']), 0), hup=(0, 0, 1), hfr=(0, -1, 0), wL=(.50, -.06, 1.16), eL=(.4, .6, -1), hL=(0, -.3, 1), pL=(1, 0, 0), sR=(0, -.03 * p['g'], -.03 * p['g']))
    H = solve(s)[1]['hipR']; A = Matrix.Rotation(math.radians(p['ab']), 3, 'Y'); al = p['k'] - p['h']; ph = al + p['pf']
    kn_ = H + A @ V((0, -sn(p['h']), -cs(p['h']))) * L1; an = kn_ + A @ V((0, sn(al), -cs(al))) * L2
    f, n = A @ V((0, -cs(ph), -sn(ph))), A @ V((0, -sn(ph), cs(ph)))
    s = S(s, aR=tuple(an), kR=tuple(kn_ - (H + an) / 2), fR=tuple(f), nR=tuple(n))
    J = solve(s)[1]; Rf = J['RfR']; w0 = J['shR'] + V((-.06, .0, -.52)); w1 = an + Rf @ V((-.055, -.115, .045)); g = p['g']
    w = w0.lerp(w1, g) + V((-.06, 0, 0)) * math.sin(math.pi * g)
    h0, h1 = V((0, 0, -1)), (Rf @ V((1, .25, -.1))); p0, p1 = V((1, 0, 0)), -(Rf @ V((0, 0, 1)))
    return S(s, wR=tuple(w), eR=(-.5, 1, .2), hR=tuple(h0.lerp(h1, g)), pR=tuple(p0.lerp(p1, g)))


a = dict(h=6.8, k=13.5, ab=0, pf=-6.7, g=0, ho=0, dr=0); m = dict(h=22, k=100, pf=40, g=.25, dr=8)
b, c = dict(h=16, k=150, pf=78, g=1, dr=14, ab=0, ho=0), dict(h=0, k=146); e = dict(k=151); x = dict(h=20, k=148, ab=25, ho=1)
C5 = (-2.9, -.35, 1.05), (.02, .06, .80), 37
CH = (-1.9, 2.3, 1.25), (0, .06, .80), 37
OV = lambda J: J['hipR'].lerp(J['kneeR'], .45) + V((-.03, -.07, 0))
dehn('D5', ('Oberschenkel', 'vorn dehnen im Stehen'), ['Stell dich neben eine Wand und halt dich mit einer Hand fest. Beug das äußere Bein und nimm den Fuß hinter dir in die Hand.', 'Spann den Po an und bleib gerade. Zieh die Ferse sanft Richtung Po. Beide Knie bleiben nebeneinander. Halten und ruhig atmen.', 'Mach kein Hohlkreuz. Das Knie darf nicht zur Seite wandern.', 'Es zieht vorn am Oberschenkel, nicht im Knie. Dann das andere Bein.'],
     [(.6, 2.8, 'Hand an die Wand · *Fuß greifen*', 'c'), (3, 5.4, 'Po fest · *Knie nebeneinander*', 'g'), (5.4, 7.8, 'Ferse *sanft zum Po*', 'g'), (7.8, 11.7, 'Halten · *ruhig atmen*', 'c'), (12, 15.3, '*Hohlkreuz* · Knie zur Seite', 'r'), (15.6, 19.5, 'Knie *zusammen* · Rücken gerade', 'g')], d5,
     [(0, a), (.7, a), (1.6, m), (2.6, b), (3.2, b), (5, c), (5.6, c), (7.2, e), (12.2, e), (13.3, x), (14.9, x), (15.9, b), (17.2, c), (18.4, e), (19.5, e)],
     [(0, (-2.6, -1.5, 1.2), (.02, .03, .80), 35), (2.9, *C5), (11.6, *C5), (12.7, *CH), (15.1, *CH), (16.2, *C5), (19.5, *C5)], 12, 15.6, 19.5, look=[.5, 1.6, 2.8, 5.2, 9, 14, 19], zoom=1.06, licht=(-2.2, 2.6, 2.4), watt=90, setup=lambda c: wall_x(.60), err=[(12.9, 15.1, ['spine', 'thigh.R'])], anchors={'ov': OV},
     arrow=[(3.3, 5.2, 'kneeR', 'g', 215, 10, -110, 0, 0), (5.7, 7.6, 'ankleR', 'g', -170, 150, 95, -110, 0)], ring=[(8, 11.5, 'ov', 'g', 'HIER ZIEHT ES', -190, 150, 58)], x=[(13.7, 15.1, 'chest', 270, -40)])


# ---------- D6 Po im Liegen (rechter Knöchel auf linkem Oberschenkel) ----------
def d6(p, s=0):
    """hf linke Hüfte beugen, kf linkes Knie beugen, v = Vier 0..1, g = Hände 0 Boden, 1 Bauch, 2 am Oberschenkel, ro Rücken rund 0..1"""
    if p.get('ruck'): e = .5 + .5 * math.sin(s * 2 * math.pi * 1.5); p = dict(p, hf=p['hf'] + 9 * e * p['ruck'])
    ro = p['ro']; s = S(P=(0, 0, .125), up=(0, 1, .05), fr=(0, -.05, 1), cup=(0, 1, .62 * ro), cfr=(0, -.62 * ro, 1), hup=(0, 1, .04 + 1.25 * ro), hfr=(0, -1.25 * ro - .04, 1), sLR=(-.01, .03, -.04))
    J = solve(s)[1]; HL, HR = J['hipL'], J['hipR']; u = V((0, -cs(p['hf']), sn(p['hf']))); al = p['hf'] - p['kf']; w = V((0, -cs(al), sn(al)))
    kl = HL + u * L1; al_ = kl + w * L2; vo = V((0, u.z, -u.y)); fz = min(1, max(0, (p['hf'] - 50) / 40))
    s = S(s, aL=tuple(al_), kL=tuple(kl - (HL + al_) / 2), fL=N(0, -1, .55 * fz), nL=N(0, .55 * fz, 1))
    v = p['v']; a0 = V((-.10, al0[1], .085)); a1 = HL + u * (L1 * .80) + vo * .112 + V((.045, 0, 0)); an = a0.lerp(a1, v) + V((-.05, 0, .16)) * math.sin(math.pi * v)
    kp = V((0, 0, 1)).lerp(V((-1, .1, .12)), v)
    s = S(s, aR=tuple(an), kR=tuple(kp)); kr = solve(s)[1]['kneeR']; nr = (kr - an).normalized()
    s = S(s, fR=tuple(V((0, -1, 0)).lerp((u + V((0, .15, 0))).normalized(), v)), nR=tuple(V((0, 0, 1)).lerp(nr, v)))
    # Hände
    m_ = HL + u * (L1 * .58); g = p['g']
    for q, sg in (('L', 1), ('R', -1)):
        A, B, C = V((.30 * sg, .02, .04)), V((.13 * sg, .20, .265)), m_ + V((sg * .088, 0, 0)) - vo * .035
        hA, hB, hC = V((.1 * sg, -1, 0)), V((-.7 * sg, -.7, 0)), V((-.80 * sg, 0, 0)) - vo * .62 + u * (.10 * sg)
        pA, pB, pC = V((0, 0, -1)), V((0, 0, -1)), V((-.62 * sg, 0, 0)) + vo * .80
        i = min(1, int(g)); t = g - i; X = (A, B, C); Y = (hA, hB, hC); Z = (pA, pB, pC)
        bo = math.sin(math.pi * t) if i == 1 and q == 'L' else 0        # linke Hand greift außen um das Bein herum
        s = S(s, **{'w' + q: tuple(X[i].lerp(X[i + 1], t) + V((.13, 0, 0)) * bo), 'h' + q: tuple(Y[i].lerp(Y[i + 1], t) + V((.9, -.8, 0)) * bo), 'p' + q: tuple(Z[i].lerp(Z[i + 1], t)), 'e' + q: (sg, .2, -.1)})
    return s


def fl(knie):    # Hüftwinkel, bei dem der Fuß flach am Boden steht
    lo, hi = 10., 80.
    for _ in range(40):
        h = (lo + hi) / 2; z = .125 + L1 * sn(h) + L2 * sn(h - knie)
        lo, hi = (h, hi) if z < .085 else (lo, h)
    return h


KF = 95; HF = fl(KF); al0 = (0, -L1 * cs(HF) - L2 * cs(HF - KF))
a = dict(hf=HF, kf=KF, v=0, g=0, ro=0, ruck=0); b = dict(v=1); bb = dict(g=1); c0 = dict(hf=100, kf=92, g=2); c = dict(hf=115, kf=95); x = dict(ro=1, hf=108, ruck=1)
C6 = (2.35, -1.45, 1.55), (0, .06, .30), 37
C6N = (2.25, -1.30, 1.45), (0, .12, .33), 42
C6S = (2.55, -.10, .95), (0, .13, .34), 39
CU = (1.15, -2.55, .85), (0, .04, .30), 37
PO = lambda J: J['hipR'] + V((-.02, -.07, .005))
dehn('D6', ('Po dehnen', 'im Liegen'), ['Leg dich auf den Rücken und stell beide Füße auf. Leg den rechten Knöchel auf den linken Oberschenkel, kurz über das Knie.', 'Greif mit beiden Händen hinter den linken Oberschenkel. Zieh das Bein sanft zu dir, bis es rechts im Po zieht. Halten und ruhig atmen.', 'Heb Kopf und Schultern nicht hoch und zieh nicht mit Schwung.', 'Kopf und Schultern bleiben auf der Matte. Dann das andere Bein.'],
     [(.6, 2.8, 'Knöchel *über das Knie* legen', 'c'), (3, 5.4, 'Beide Hände *hinters Bein*', 'g'), (5.4, 7.8, 'Bein *sanft zu dir* ziehen', 'g'), (7.8, 11.7, 'Halten · *ruhig atmen*', 'c'), (12, 15.3, '*Kopf hoch* · mit Schwung', 'r'), (15.6, 19.5, 'Kopf und Schultern *liegen*', 'g')], d6,
     [(0, a), (.8, a), (2.4, b), (3, b), (3.9, bb), (5.2, c0), (5.6, c0), (7.4, c), (12.1, c), (13, x), (14.9, x), (15.8, dict(ro=0, hf=100, ruck=0)), (16.2, dict(hf=100)), (17.9, c), (19.5, c)],
     [(0, *C6), (4, *C6), (5.4, *C6N), (7.4, *C6N), (8.3, *CU), (11.6, *CU), (12.6, *C6S), (15.2, *C6S), (16.2, *C6N), (19.5, *C6N)], 12, 15.6, 19.5, look=[.5, 1.6, 2.8, 3.9, 5.4, 7.5, 10, 14, 19], zoom=1.55, setup=lambda c: (glatt(), mat_(.05, 2.0, .85)), err=[(12.7, 15.1, ['neck', 'head'])], anchors={'pm': PO},
     arrow=[(5.7, 7.6, 'kneeL', 'g', 0, -80, 150, 0, -30)], ring=[(8.4, 11.4, 'pm', 'g', 'HIER ZIEHT ES', -230, 130, 58)], x=[(13.5, 15.1, 'head', 30, -230)])


# ---------- D7 Brust an der Wand (rechter Unterarm) ----------
WX = -.56; EL = V((WX + .052, -.055, 1.40)); UA = (J0['elbow.R'] - J0['shoulder.R']).length; FA = (J0['wrist.R'] - J0['elbow.R']).length


def d7(p, s=0):
    """sc Schritt 0..1, dr Brust weg von der Wand (Grad), sh Schulter hoch (m), ho Hohlkreuz 0..1"""
    sc, dr, ho = p['sc'], p['dr'], p['ho']; hb = sn(180 * min(1, max(0, p['sc']))) * .05
    s = S(P=(0, -.075 * sc, .922 - .014 * sc), up=(0, -.30 * ho, 1), fr=(sn(dr * .55), -cs(dr * .55), 0), cup=(.02 * ho, .24 * ho, 1), cfr=(sn(dr), -cs(dr), 0), hup=(0, 0, 1), hfr=(sn(dr * .9), -cs(dr * .9), 0),
          aR=(-.10, .015 - .30 * sc, .085 + hb), aL=(.11, .015 + .03 * sc, .085), fL=(.12, -1, 0), sR=(-.01, -.03 * min(1, dr / 30), p['sh'] - .015), cL=(.07, .03, -.52))
    # Becken seitlich so weit, dass der Ellbogen genau am Wandpunkt liegt
    lo, hi = -.3, .3
    for _ in range(26):
        x = (lo + hi) / 2; d = (solve(S(s, P=(x, s['P'][1], s['P'][2])))[1]['shR'] - EL).length
        lo, hi = (x, hi) if d < UA else (lo, x)
    s = S(s, P=(x, s['P'][1], s['P'][2]), aR=(s['aR'][0] + x * .8, s['aR'][1], s['aR'][2]), aL=(s['aL'][0] + x * .8, s['aL'][1], s['aL'][2]))
    w = EL + V((.006, 0, FA)); sh = solve(s)[1]['shR']
    return S(s, wR=tuple(w), eR=tuple(EL - (sh + w) / 2), hR=(-.06, 0, 1), pR=(-1, 0, 0), uR=p.get('u', 0))


a = dict(sc=0, dr=0, sh=0, ho=0, u=-60); b = dict(sc=1); c = dict(dr=33); x = dict(dr=56, sh=.075, ho=1)
C7 = (1.75, -2.5, 1.45), (-.12, -.04, .82), 35
CO = (.75, -1.35, 3.15), (-.16, -.03, 1.05), 37
CN = (1.35, -2.0, 1.55), (-.16, -.05, 1.18), 38
BR = lambda J: J['shR'].lerp(J['chest'], .60) + (J['brust'] - J['chest']) * .62 + V((0, 0, .02))
dehn('D7', ('Brust dehnen', 'an der Wand'), ['Stell dich seitlich neben eine Wand. Leg Hand und Unterarm an die Wand. Der Ellbogen ist rechtwinklig und auf Schulterhöhe.', 'Mach mit dem Bein an der Wand einen kleinen Schritt nach vorn. Dreh die Brust langsam von der Wand weg, bis es vorn in der Brust zieht. Halten und ruhig atmen.', 'Zieh die Schulter nicht hoch und dreh nicht zu weit.', 'Die Schulter bleibt unten, weg vom Ohr. Dann die andere Seite.'],
     [(.6, 2.8, 'Unterarm *an die Wand*', 'c'), (3, 4.8, 'Kleiner *Schritt nach vorn*', 'g'), (4.8, 7.6, 'Brust *weg von der Wand* drehen', 'g'), (7.6, 11.7, 'Halten · *ruhig atmen*', 'c'), (12, 15.3, 'Schulter *hoch* · zu weit gedreht', 'r'), (15.6, 19.5, 'Schulter bleibt *unten*', 'g')], d7,
     [(0, a), (3.1, a), (4.2, b), (5, b), (7, c), (12.1, c), (13.2, x), (14.9, x), (16, dict(dr=0, sh=0, ho=0)), (16.3, dict(dr=0)), (18, c), (19.5, c)],
     [(0, *C7), (4.3, *C7), (5.2, *CO), (7.4, *CO), (8.4, *CN), (15.1, *CN), (16, *C7), (19.5, *C7)], 12, 15.6, 19.5, look=[1.5, 3.7, 4.4, 5.4, 7.2, 10, 14, 19], zoom=1.05, setup=lambda c: (glatt(), wall_x(WX)), err=[(12.8, 15.1, ['clav.R', 'upperarm.R'])], anchors={'br': BR},
     arrow=[(3.2, 4.6, 'toeR', 'g', -80, -130, -75, 95, 0), (5.4, 7.4, 'brust', 'g', 0, 50, 190, -20, 60), (13.2, 14.9, 'shR', 'r', 25, -45, 0, -110, 0)], ring=[(8.5, 11.5, 'br', 'g', 'HIER ZIEHT ES', 230, 190, 58)], x=[(13.7, 15.1, 'chest', 270, -60)])
