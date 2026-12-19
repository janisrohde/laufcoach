"""Extra-Übungen Fuß und Knöchel"""
from fig import *
EX = {}
wl = dict(wL=(.50, -.06, 1.16), eL=(.4, .6, -1), hL=(0, -.3, 1), pL=(1, 0, 0))
NAH = ((.42, -1.00, .24), (-.10, -.48, .05), 44)      # Innenseite rechter Fuß im Sitzen
NAHV = ((.02, -1.15, .42), (-.10, -.50, .04), 48)
siw = S(sitz, aL=(.34, -.28, .085), kL=(.5, -1, .6))     # von vorn oben
KR = {f'B{i}R': -38 for i in range(1, 6)}


def std(id, titel, kap, cap, keys, cams, f, n, sec, **k): EX[id] = dict(sec=sec, title=titel, ph=(f, n), keys=keys, cams=cams, cap=cap, kap=kap, **k)


# ---------- Kurzer Fuß im Sitzen ----------
o = siw; h = S(o, ARR=1.4, bR=.6); kr = S(o, bR=13, **KR)
std('xi2', ('Kurzer Fuß', 'im Sitzen'), ['Auf den Stuhl setzen, rechter Fuß barfuß flach am Boden.', 'Ballen der großen Zehe Richtung Ferse ziehen. Der Bogen innen wird höher. 5 Sek. halten, locker lassen.', 'Die Zehen dürfen nicht krallen.', 'Die Zehen bleiben lang und flach. Erst alle Wdh. rechts, dann links.'],
    [(.6, 2.8, 'Fuß barfuß *flach* auf den Boden', 'c'), (3, 5.4, 'Ballen *Richtung Ferse* ziehen', 'g'), (5.4, 8.4, 'Bogen wird höher · *5 Sek.*', 'g'), (8.4, 10.7, '*Locker* lassen', 'c'), (11, 14.3, 'Zehen *krallen* sich ein', 'r'), (14.6, 18, 'Zehen bleiben *lang*', 'g')],
    [(0, o), (3.4, o), (4.6, h), (8.2, h), (9, o), (9.6, o), (10.4, h), (11.6, o), (12.4, kr), (13.9, kr), (14.6, o), (15.4, o), (16.4, h), (18, h)],
    [(0, (-1.5, -2.2, 1.2), (0, -.15, .55), 36), (2.2, (-1.2, -2.0, 1.0), (0, -.2, .5), 36), (3.1, *NAH), (11, *NAH), (11.9, *NAHV), (14.3, *NAHV), (15.2, *NAH), (18, *NAH)], 11, 14.6, 18, toes5=True, look=[1.5, 3.3, 6, 13, 17], setup=lambda c: chair(0, .06), err=[(12, 14.2, ['foot.R', 'toes.R'])],
    ring=[(5.2, 8.2, 'bogen', 'g', 'HIER WIRD ES HÖHER', 40, -260, 60)], arrow=[(3.6, 5.2, 'ballR', 'g', -30, -70, 190, -10, -40)], anchors={'bogen': lambda J: J['archR'] + V((.03, -.035, .012))}, x=[(12.8, 14.2, 'ankleR', -230, 0)])

# ---------- Einbeinstand mit kurzem Fuß ----------
b = S(P=(-.075, 0, .918), aR=(-.095, .015, .085), aL=(.10, .20, .40), kL=(0, -1, -.3), fL=(0, -.5, -1), nL=(0, -1, .5), ARR=1.3, **wl)
kn_ = S(b, nR=(.30, 0, 1), aR=(-.085, .015, .082), ARR=-.9, kR=(.35, -1, 0)); a = S(P=(0, 0, .922), **wl)
NS = ((.42, -.62, .24), (-.09, -.04, .06), 44)
std('xi1', ('Einbeinstand', 'mit kurzem Fuß'), ['Barfuß neben die Wand auf das rechte Bein stellen.', 'Kurzer Fuß: Ballen Richtung Ferse, der Bogen innen wird höher, Zehen lang. Halten und ruhig atmen.', 'Der Fuß darf nicht nach innen knicken.', 'Der Bogen bleibt hoch. Dann Seite wechseln.'],
    [(.6, 2.8, 'Auf *ein Bein* · Hand an die Wand', 'c'), (3, 5.2, 'Erst *kurzer Fuß* machen', 'g'), (5.2, 8, 'Bogen *hoch* · Zehen *lang*', 'g'), (8, 10.7, 'Halten · *ruhig atmen*', 'c'), (11, 14.3, 'Fuß knickt *nach innen*', 'r'), (14.6, 18, 'Bogen bleibt *hoch*', 'g')],
    [(0, a), (1.2, a), (2.4, b), (11.4, b), (12.4, kn_), (13.9, kn_), (14.7, b), (18, b)],
    [(0, (-1.1, -3.0, 1.2), (0, 0, .82), 38), (2.9, (-1.1, -3.0, 1.2), (0, 0, .82), 38), (3.9, *NS), (7.8, *NS), (8.6, (-1.0, -3.0, 1.15), (0, 0, .82), 38), (10.8, (-1.0, -3.0, 1.15), (0, 0, .82), 38), (11.6, *NS), (18, *NS)], 11, 14.6, 18, toes5=True, look=[2.6, 6, 9.5, 13, 17], setup=lambda c: wall_x(.60),
    err=[(12.1, 14.2, ['foot.R', 'toes.R'])], mod=lambda s, st: S(st, P=(st['P'][0] + .004 * math.sin(s * 2.1), st['P'][1], st['P'][2])),
    ring=[(5.4, 7.6, 'bogen', 'g', 'BOGEN HOCH', 60, -240, 60), (12.4, 14.2, 'bogen', 'r', None, 0, 0, 60)], anchors={'bogen': lambda J: J['archR'] + V((.03, -.035, .012))}, x=[(12.9, 14.2, 'ankleR', -260, 0)])


# ---------- Gehen: Fersengang, Zehengang ----------
def gang(stil, fehler=0, t0=3.2, t1=10.6, dt=.62, stp=.15, y0=.55):
    """Schlüsselposen: abwechselnde kleine Schritte nach -Y"""
    if stil == 'ferse': zb, pz, ax, extra = -24, .915, .09, {}
    else: zb, pz, ax, extra = 32, .985, .055, dict(fL=(.30, -1, 0), fR=(-.30, -1, 0))
    yo = .0 if stil == 'ferse' else -.07

    def st(yl, yr, zl=0, zr=0, fe=0):
        y = (yl + yr) / 2 + yo
        s = S(P=((.02 if zr else -.02 if zl else 0), y + (.10 * fe if stil == 'ferse' else 0), pz - .05 * fe * (stil == 'ferse')), up=(0, -(.04 if stil == 'ferse' else 0) - .55 * fe * (stil == 'ferse'), 1), hup=(0, 0, 1),
              aL=(ax, yl, .085 + zl), aR=(-ax, yr, .085 + zr), bLR=zb, cLR=(.16, .06, -.48), **extra)
        if fe and stil == 'zehe': s = S(s, nL=(.38 * fe, 0, 1), nR=(-.38 * fe, 0, 1))
        return s
    return st


def lauf(st, t, t1, yl, yr, dt, stp, fe, K):
    s = 0
    while t + dt <= t1 + .01:
        if s % 2 == 0: K.append((t + dt / 2, st(yl, yr - stp, 0, .035, fe))); yr = yl - stp
        else: K.append((t + dt / 2, st(yl - stp, yr, .035, 0, fe))); yl = yr - stp
        t += dt; K.append((t, st(yl, yr, 0, 0, fe))); s += 1
    return t, yl, yr


def gehen(id, stil, titel, kap, cap, fp, r):
    st = gang(stil); K = [(0, S(P=(0, .50, .922), aLR=(.09 if stil == 'ferse' else .055, .515, .085), **({} if stil == 'ferse' else dict(fL=(.3, -1, 0), fR=(-.3, -1, 0))))), (1.6, None)]
    K[1] = (1.4, K[0][1]); K.append((2.3, st(.515, .515))); K.append((3.2, st(.515, .515)))
    t, yl, yr = lauf(st, 3.2, 10.4, .515, .515, .62, .10, 0, K)
    K.append((11.18, st(yl, yr))); K.append((11.2, st(.35, .35))); K.append((12, st(.35, .35, 0, 0, 1)))
    t, a_, b_ = lauf(st, 12, 14.2, .35, .35, .62, .10, 1, K); K.append((14.58, st(a_, b_, 0, 0, 1))); K.append((14.6, st(.35, .35)))
    t, a_, b_ = lauf(st, 14.8, 18, .35, .35, .62, .10, 0, K); K.append((18.2, st(a_, b_)))
    n = (-1.25, -1.15, .42), (0, -.12, .13), 46; w = (-2.3, -2.2, 1.15), (0, -.05, .80), 42
    cams = [(0, *w), (5.4, *w), (6.2, *n), (9.6, *n), (10.4, *w), (18.2, *w)] if stil == 'ferse' else [(0, *w), (3.2, *w), (4.0, *n), (18.2, *n)]
    std(id, titel, kap, cap, K, cams, 11.2, 14.8, 18.2, zoom=1.08, folge=(11.19, 14.59), setup=lambda c: (mat_(-.6, 3.4, .9), [box((0, .9 - i * .3, .0125), (.9, .02, .002), '#3E8FD6', 0) for i in range(11)]), toes5=True, look=[1.5, 5, 8, 13.2, 17], err=[(12, 14.3, fp)], x=[(12.8, 14.3, r, -250, -60)])


gehen('xs1f', 'ferse', ('Fersengang', 'kleine Schritte'), ['Barfuß auf Teppich oder Matte gerade hinstellen.', 'Fußspitzen hochziehen und kleine Schritte nur auf den Fersen gehen.', 'Der Po darf nicht nach hinten rausschieben.', 'Aufrecht bleiben, kleine Schritte. Dann kurz Pause.'],
      [(.6, 2.8, '*Fußspitzen hoch*', 'c'), (3, 6, 'Kleine Schritte auf den *Fersen*', 'g'), (6, 8.5, 'Spitzen bleiben *oben*', 'g'), (8.5, 10.8, 'Ganz *aufrecht*', 'c'), (11.2, 14.5, 'Po schiebt *nach hinten raus*', 'r'), (14.8, 18.2, 'Aufrecht · *kleine Schritte*', 'g')], ['hips', 'spine'], 'P')
gehen('xi3', 'zehe', ('Zehengang', 'Fersen zusammen'), ['Barfuß auf die Zehen stellen. Die Fersen berühren sich fast.', 'Auf den Zehen gehen. Fersen hoch und zur Mitte halten.', 'Die Füße dürfen nicht nach außen rollen.', 'Das Gewicht liegt auf dem Ballen der großen Zehe. Dann kurz Pause.'],
      [(.6, 2.8, 'Auf die *Zehen* · Fersen zusammen', 'c'), (3, 5.6, 'Kleine Schritte auf den *Zehen*', 'g'), (5.6, 8.3, 'Fersen *hoch* und *zur Mitte*', 'g'), (8.3, 10.8, 'Gewicht auf der *großen Zehe*', 'c'), (11.2, 14.5, 'Füße rollen *nach außen*', 'r'), (14.8, 18.2, 'Druck auf der *großen Zehe*', 'g')], ['foot.L', 'foot.R', 'toes.L', 'toes.R'], 'ankleR')

# ---------- Fuß nach außen gegen das Band ----------
HY = .42
ls = S(P=(0, HY, .115), up=(0, .22, 1), hup=(0, -.05, 1), aR=(-.10, HY - .83, .085), kR=(0, -.1, 1), nR=(0, 1, .12), fR=(0, -.12, 1), aL=(.42, HY - .42, .085), kL=(.5, 0, 1), fL=(.5, -1, 0), wLR=(.27, HY + .25, .06), hLR=(.3, .6, 0), pLR=(0, 0, -1), eLR=(.4, 1, .2))
n0 = ls; sp = S(ls, fR=(.10, -.55, 1), nR=(0, 1, .5)); au = S(ls, fR=(-.62, -.62, .85), nR=(-.25, 1, .55)); fe = S(ls, fR=(-.85, -.35, .6), nR=(-.2, 1, .35), kR=(-1.4, -.1, .8))
TX, TY = .16, HY - .86


def xa1f(s, st, J, c):
    R = J['RfR']; m = J['ankleR'] + R @ V((0, -.075, -.03)); set_band(c['b'], [m + R @ V((math.cos(t) * .05, 0, math.sin(t) * .036)) for t in [i * math.pi / 12 for i in range(25)]]); set_band(c['s'], [V((TX - .03, TY, .10)), m + R @ V((.05, 0, 0))])


XN = ((-.30, -1.45, .62), (-.04, HY - .86, .10), 46)
std('xa1', ('Fuß nach außen', 'gegen das Band'), ['Auf den Boden setzen, rechtes Bein lang. Das Tischbein steht links neben dem rechten Fuß. Schlaufe um die Fußmitte, Band leicht gespannt.', 'Fußspitze leicht runter, dann den Fuß nach außen drehen, weg vom Tischbein. 3 Sek. langsam zurück.',
     'Nicht das ganze Bein mitdrehen.', 'Das Knie bleibt ruhig, nur der Fuß bewegt sich. Danach umsetzen für links.'],
    [(.6, 2.8, 'Tischbein *links* neben dem Fuß', 'c'), (3, 4, 'Spitze *leicht runter*', 'g'), (4, 5.6, 'Fuß *nach außen*', 'g'), (5.6, 8.4, '*3 Sek.* langsam zurück', 'c'), (8.4, 11, 'Knie bleibt *ruhig*', 'g'), (11.3, 14.6, 'Das *ganze Bein* dreht mit', 'r'), (14.9, 18.5, 'Nur der *Fuß* bewegt sich', 'g')],
    [(0, n0), (3, n0), (3.6, sp), (4.8, au), (5.4, au), (8.2, sp), (9, au), (9.4, au), (11, n0), (11.8, n0), (12.8, fe), (14.2, fe), (15, sp), (15.9, au), (16.4, au), (18.5, sp)],
    [(0, (-1.3, -2.2, 1.35), (.05, -.02, .34), 38), (2.2, (-1.1, -2.1, 1.25), (.05, -.05, .32), 38), (3.0, *XN), (11.2, *XN), (12, (-.55, -1.9, 1.1), (-.05, -.15, .2), 38), (14.4, (-.55, -1.9, 1.1), (-.05, -.15, .2), 38), (15.2, *XN), (18.5, *XN)], 11.3, 14.9, 18.5, toes5=True, look=[1.5, 3.4, 5, 13.3, 16.2],
    setup=lambda c: (mat_(.15, 1.5, .9), box((TX, TY, .37), (.05, .05, .74), '#2E7BC0'), box((TX + .38, TY - .02, .76), (.85, .6, .035), '#2E7BC0'), c.update(b=band(25, .008), s=band(2, .009))), frame=xa1f,
    err=[(12.1, 14.5, ['thigh.R', 'shin.R', 'foot.R', 'toes.R'])], arrow=[(4, 5.6, 'toeR', 'g', -30, -40, -170, 20, -30)], x=[(13, 14.5, 'kneeR', -230, 0)])

# ---------- Stern-Tippen ----------
sb = S(P=(-.07, .03, .885), up=(0, -.06, 1), hup=(0, 0, 1), aR=(-.095, .015, .085), **dict(cLR=(.09, .12, -.34), oLR=(.9, -.6, -.2)))
mi = S(sb, aL=(.04, -.02, .16)); vo = S(sb, P=(-.075, .06, .80), up=(0, -.16, 1), aL=(.03, -.46, .10), bL=-8); se = S(sb, P=(-.095, .05, .845), aL=(.48, .0, .09), fL=(.25, -1, 0)); hi = S(sb, P=(-.08, .0, .81), up=(0, -.25, 1), aL=(.33, .44, .10), bL=22, fL=(.2, -1, 0))
fe = S(vo, P=(.0, -.10, .80), up=(0, -.28, 1), aL=(.05, -.46, .085), kR=(.5, -1, 0))
PTS = [(.03, -.50), (.50, -.11), (.37, .33)]
std('xa3', ('Stern-Tippen', 'auf einem Bein'), ['Neben die Wand auf das rechte Bein stellen, Hände an die Hüfte, Standknie leicht beugen.', 'Mit dem freien Fuß nach vorn tippen, zur Seite, dann schräg nach hinten. Jedes Mal zurück zur Mitte. Das ist 1 Runde.', 'Nicht mit dem Tippfuß abstützen.', 'Nur ganz leicht antippen. Standknie über dem 2. Zeh, Ferse bleibt am Boden.'],
    [(.6, 2.8, 'Auf *ein Bein* · Hände an die Hüfte', 'c'), (3, 5, '*Vorn* antippen', 'g'), (5, 7, 'Zur *Seite*', 'g'), (7, 9.2, 'Schräg nach *hinten*', 'g'), (9.2, 11.5, 'Immer zurück *zur Mitte*', 'c'), (11.8, 15.1, 'Gewicht auf dem *Tippfuß*', 'r'), (15.4, 19, 'Nur *ganz leicht* tippen', 'g')],
    [(0, S(P=(0, 0, .922), cLR=(.09, .12, -.34), oLR=(.9, -.6, -.2))), (1.2, S(P=(0, 0, .922), cLR=(.09, .12, -.34), oLR=(.9, -.6, -.2))), (2.3, mi), (3, mi), (3.9, vo), (4.2, vo), (5, mi), (5.9, se), (6.2, se), (7, mi), (7.9, hi), (8.2, hi), (9.2, mi), (12.2, mi), (13, fe), (14.7, fe), (15.6, mi), (16.4, vo), (16.6, vo), (17.2, mi), (17.9, se), (18.1, se), (19, mi)],
    [(0, (1.5, -2.9, 1.5), (.05, 0, .76), 36), (19, (1.4, -2.8, 1.5), (.05, 0, .76), 36)], 11.8, 15.4, 19, look=[2.6, 4.1, 6.1, 8.1, 14, 18], err=[(12.6, 14.9, ['thigh.L', 'shin.L', 'foot.L'])], x=[(13.4, 14.9, 'chest', 240, 60)],
    setup=lambda c: [box((x, y, .004), (.10, .10, .008), '#FFC400', .02) for x, y in PTS], arrow=[(12.8, 14.6, 'kneeL', 'r', 150, -90, 0, 150, 0)])

# ---------- Große Zehe in den Boden ----------
s0 = S(P=(0, 0, .922), **wl); lo = S(s0, **{f'B{i}R': 7 for i in range(2, 6)}); dr = S(lo, B1R=-3, ARR=.9); kr = S(s0, bR=12, **KR)
NZ = ((.06, -.80, .38), (-.10, -.09, .05), 50)
std('xz1', ('Große Zehe', 'in den Boden drücken'), ['Barfuß hinstellen, Füße hüftbreit, eine Hand an der Wand.', 'Die große Zehe fest in den Boden drücken. 5 Sek. halten, locker lassen.', 'Die Zehen dürfen nicht krallen.', 'Nur die große Zehe drückt, die anderen bleiben locker. Dann der andere Fuß.'],
    [(.6, 2.8, 'Barfuß · Hand an die *Wand*', 'c'), (3, 5.2, 'Große Zehe *fest drücken*', 'g'), (5.2, 8.2, '*5 Sek.* halten', 'g'), (8.2, 10.7, 'Andere Zehen *locker*', 'c'), (11, 14.3, 'Zehen *krallen* sich ein', 'r'), (14.6, 17.5, 'Nur die *große Zehe* drückt', 'g')],
    [(0, s0), (3.4, lo), (4.2, dr), (7.9, dr), (8.6, lo), (9.4, dr), (10.6, dr), (11.6, s0), (12.4, kr), (13.9, kr), (14.6, lo), (15.4, dr), (17.5, dr)],
    [(0, (-1.1, -3.0, 1.2), (0, 0, .82), 38), (2.3, (-1.0, -2.8, 1.1), (0, 0, .75), 38), (3.2, *NZ), (17.5, *NZ)], 11, 14.6, 17.5, toes5=True, look=[1.5, 5.5, 13, 17], setup=lambda c: wall_x(.60), err=[(12, 14.2, ['foot.R', 'toes.R'])],
    anchors={'gz': lambda J: J['ballR'] + V((.03, -.045, .01))}, arrow=[(3.6, 8, 'gz', 'g', 0, -230, 0, 130, 0), (15, 17.3, 'gz', 'g', 0, -230, 0, 130, 0)], x=[(12.8, 14.2, 'ankleR', -230, -60)])

# ---------- Zehen-Yoga ----------
g1 = S(sitz, B1R=34, B1L=34); k1 = S(sitz, **{f'B{i}{q}': 32 for i in range(2, 6) for q in 'LR'}); ro = S(sitz, nR=(-.40, 0, 1), aR=(-.115, -.42, .09), B1R=34)
YN = ((.0, -1.22, .46), (0, -.50, .06), 54)
std('xz2', ('Zehen-Yoga', 'im Sitzen'), ['Auf den Stuhl setzen, beide Füße barfuß flach auf den Boden.', 'Nur die große Zehe hoch, die anderen bleiben unten. Dann nur die kleinen hoch. Immer abwechseln.', 'Der ganze Fuß darf nicht mitrollen.', 'Langsam, der Fuß bleibt flach. Klappt es nicht: Halt die kleinen Zehen mit der Hand fest.'],
    [(.6, 2.8, 'Beide Füße *flach* am Boden', 'c'), (3, 5, 'Nur die *große Zehe* hoch', 'g'), (5, 7.2, 'Dann nur die *kleinen*', 'g'), (7.2, 10.7, 'Immer *abwechseln* · langsam', 'c'), (11, 14.3, 'Der *ganze Fuß* rollt mit', 'r'), (14.6, 18, 'Fuß bleibt *flach*', 'g')],
    [(0, sitz), (3, sitz), (3.6, g1), (4.6, g1), (5.1, sitz), (5.7, k1), (6.7, k1), (7.2, sitz), (7.8, g1), (8.5, g1), (9, sitz), (9.5, k1), (10.3, k1), (11, sitz), (11.8, sitz), (12.6, ro), (13.9, ro), (14.6, sitz), (15.2, g1), (16, g1), (16.5, sitz), (17, k1), (18, k1)],
    [(0, (-1.3, -2.4, 1.2), (0, -.15, .55), 36), (2.2, (-1.0, -2.2, 1.0), (0, -.2, .5), 36), (3.1, *YN), (18, *YN)], 11, 14.6, 18, toes5=True, look=[1.5, 4.1, 6.2, 13.2], setup=lambda c: chair(0, .06), err=[(12.1, 14.2, ['foot.R', 'toes.R'])], x=[(12.8, 14.2, 'ankleR', -120, -190)])

# ---------- Große Zehe dehnen ----------
WY = -.62
z0 = S(P=(0, -.02, .90), aL=(.10, -.24, .085), aR=(-.10, .20, .085), wLR=(.17, WY + .06, 1.25), hLR=(0, 0, 1), pLR=(0, -1, 0), eLR=(.4, .3, -1), up=(0, -.10, 1), hup=(0, 0, 1))
z1 = S(z0, P=(0, -.10, .80), bR=58, up=(0, -.05, 1)); ra = S(z0, P=(0, -.17, .74), bR=72, up=(0, -.15, 1))
ZN = ((-1.25, .0, .42), (-.10, .02, .17), 36)


def ruck(s, st):
    if 12.4 < s < 14.4: e = .5 + .5 * math.sin((s - 12.4) * 2 * math.pi * 1.6); return mix(z1, ra, e)
    return st


std('xz3', ('Große Zehe', 'dehnen an der Wand'), ['Vor die Wand, beide Hände an der Wand. Kleiner Schritt: rechter Fuß hinten.', 'Rechte Ferse hoch, die Zehen bleiben am Boden. Knie langsam nach vorn unten schieben, bis es unter der Fußsohle angenehm zieht. Halten.', 'Nicht ruckartig drücken.', 'Es zieht unter der großen Zehe, höchstens 3 von 10. Dann links.'],
    [(.6, 2.8, 'Hände an die Wand · *rechter Fuß hinten*', 'c'), (3, 5, 'Rechte *Ferse hoch*', 'g'), (5, 7.4, 'Knie langsam *nach vorn unten*', 'g'), (7.4, 10.9, '*20 Sek.* halten · zieht angenehm', 'c'), (11.2, 14.5, '*Ruckartig* drücken', 'r'), (14.8, 18, 'Langsam und *ruhig*', 'g')],
    [(0, z0), (3.2, z0), (6.2, z1), (14.6, z1), (15.2, S(z0, bR=20)), (17, z1), (18, z1)],
    [(0, (-2.9, .5, 1.25), (0, -.15, .84), 40), (2.6, (-2.8, .3, 1.1), (0, -.15, .8), 40), (3.6, *ZN), (18, *ZN)], 11.2, 14.8, 18, toes5=True, look=[1.5, 6.6, 12.9, 17.5], setup=lambda c: wall_y_vorn(WY), mod=ruck, err=[(12.4, 14.4, ['foot.R', 'toes.R'])],
    ring=[(7.6, 10.6, 'ballR', 'g', 'HIER ZIEHT ES', 200, -220, 56)], arrow=[(5.1, 7.2, 'kneeR', 'g', 40, -60, 130, 80, 20)], x=[(13, 14.4, 'ankleR', -220, -120)])


# ---------- Fersen-Senken auf einem Bein ----------
def treppe():
    box((0, -.27, .09), (1.1, .34, .18), '#1E5A96', .01); box((0, -.57, .18), (1.1, .30, .36), '#1E5A96', .01); box((0, -.86, .27), (1.1, .30, .54), '#1E5A96', .01)
    rod((.46, .15, 1.06), (.46, -.95, 1.61), .02, '#E9EEF5'); rod((.46, .05, 0), (.46, .05, 1.11), .014, '#E9EEF5'); rod((.46, -.80, .5), (.46, -.80, 1.53), .014, '#E9EEF5')


H = .18; ky = .02
tb = dict(BP=1, wL=(.43, -.14, 1.23), eL=(.5, .8, -.4), hL=(0, -1, .5), pL=(0, 0, -1))


def stufe(l, r, frei=0):
    """Ballen auf der Kante, l/r = Ferse hoch in Grad"""
    z = math.sin(math.radians(max(r, l) if not frei else r)) * .15
    s = S(P=(-.07 * frei, ky - .05 - (.03 if r > 0 else 0), .92 + H + z - .004), aL=(.08, ky, .085 + H), aR=(-.08, ky, .085 + H), bL=l, bR=r, **tb)
    if frei: s = S(s, aL=(.09, ky + .32, .085 + H + .26), bL=0, fL=(0, -.4, -1), nL=(0, -1, .4), kL=(0, -1, -.3))
    return s


def senken(tempo):
    o, ho, e1, e0 = stufe(0, 0), stufe(34, 34), stufe(0, 34, 1), stufe(0, -9, 1)
    ST = ((-1.25, 1.75, .75), (0, -.05, .42), 34)
    std('xw3', ('Fersen-Senken', 'auf einem Bein'), ['Ballen auf die Stufenkante, Gesicht zur Treppe, Hand am Geländer.', 'Mit beiden Beinen hoch. Anderen Fuß hinten anheben. Ferse vom Standbein in 4 Sek. senken. Fuß wieder dazu, von vorn.', 'Nicht runterplumpsen lassen.', 'Zähl „21, 22, 23, 24“. Die Ferse geht nur knapp unter die Stufe.'],
        [(.6, 2.8, 'Nur die *Ballen* auf der Kante', 'c'), (3, 4.4, 'Mit *beiden* Beinen hoch', 'g'), (4.4, 5.6, 'Anderen Fuß *anheben*', 'g'), (5.6, 10, 'Ferse *4 Sek.* senken · 21, 22, 23, 24', 'g'), (10, 12, 'Fuß dazu · *wieder hoch*', 'c'), (12.3, 15.3, '*Runterplumpsen*', 'r'), (15.6, 20, 'Langsam bis *knapp unter die Stufe*', 'g')],
        [(0, o), (3, o), (4.1, ho), (4.4, ho), (5.3, e1), (5.6, e1), (9.6, e0), (10.1, e0), (10.8, o), (11.6, ho), (12.3, e1), (13, e1), (13.3, e0), (14.4, e0), (15, o), (15.4, ho), (15.9, e1), (16.1, e1), (20, e0)],
        [(0, (-1.9, 2.5, 1.3), (0, -.05, .85), 34), (2.9, (-1.7, 2.2, 1.1), (0, -.05, .70), 34), (3.8, *ST), (20, *ST)], 12.3, 15.6, 20, look=[1.5, 4.2, 5.5, 9.8, 13.8, 18], licht=(-2.2, 2.6, 2.4), setup=lambda c: treppe(), err=[(12.9, 14.6, ['shin.R', 'foot.R'])],
        arrow=[(5.8, 9.4, 'heelR', 'g', 130, -90, 0, 130, 0), (13, 14.5, 'heelR', 'r', 130, -140, 0, 190, 0)], x=[(13.4, 15, 'kneeR', -220, -60)])


senken(4)
