"""Montag: Lockern (Rolle, Ball), Dehnen und neue Übungen"""
from fig import *
from set_kraft3 import ustuetz, vf
EX = {}


def teil(id, titel, teile, cap, keys, cams, sec, **k): EX[id] = dict(sec=sec, title=titel, teile=teile, cap=cap, keys=keys, cams=cams, **k)


# ---------- Wade rollen ----------
R = .065


def wr(dy, ro):
    P = V((0, .40 + dy, .125))
    return S(P=tuple(P), up=(0, .38, 1), hup=(0, -.05, 1), aR=(-.10, P.y - .815, .175), kR=(0, -.2, 1), nR=(0, 1, .05), fR=(0, -.10, 1), aL=(.14, P.y - .50, .085), kL=(.15, 0, 1),
             wLR=(.24, .40 + .34, .05), hLR=(.3, .8, 0), pLR=(0, 0, -1), eLR=(.5, 1, .3), ro=ro)


def unter(J, t, q='R'): return J['knee' + q].lerp(J['ankle' + q], t)


def wadef(s, st, J, c): p = unter(J, st['ro']); c['r'].location = (p.x - .03, p.y, R)


def fkreis(a, b):
    def m(s, st):
        if a < s < b:
            e = ease((s - a) / .5) * ease((b - s) / .5); w = (s - a) * 2 * math.pi * .55
            return S(st, fR=(.45 * math.sin(w) * e, -.10 - .40 * math.cos(w) * e, 1), nR=(0, 1, .05 + .40 * math.cos(w) * e))
    return m


def rolle(c, l=.36, r=R): o = rod((-l / 2, 0, 0), (l / 2, 0, 0), r, '#F28C28'); c['r'] = o
F, H = wr(.12, .80), wr(-.06, .25); M = wr(.03, .45)
teil('wade', ('Wade', 'mit der Rolle'), [(0, 'Aufbau', 'Auf den Boden setzen, Rolle unter eine Wade, Hände hinter dir aufstützen.'), (3.2, 'Rollen', 'Langsam von der Ferse bis kurz unter das Knie rollen.'), (10, 'Bleiben', 'An einer festen Stelle 20–30 Sek. bleiben und den Fuß langsam kreisen. Dann das andere Bein, je 2 min.')],
    [(.6, 2.8, 'Rolle *unter die Wade*', 'c'), (3.2, 6.5, 'Langsam *von der Ferse …*', 'g'), (6.5, 9.7, '*… bis unters Knie* und zurück', 'g'), (10.1, 13.6, 'Feste Stelle · *20–30 Sek.* bleiben', 'c'), (13.6, 17.5, 'Dabei den *Fuß kreisen*', 'g')],
    [(0, F), (3.2, F), (5.8, H), (6.2, H), (8.8, F), (10, M), (17.5, M)], [(0, (-2.3, -1.4, 1.3), (0, .05, .32), 36), (3, (-2.4, -.9, 1.0), (0, -.02, .28), 38), (9.8, (-2.4, -.9, 1.0), (0, -.02, .28), 38), (10.8, (-1.5, -1.5, .75), (-.06, -.25, .18), 40), (17.5, (-1.5, -1.5, .75), (-.06, -.25, .18), 40)], 17.5,
    look=[1.5, 5.9, 8.5, 11.5, 14.5], setup=lambda c: (mat_(0, 2.1, .9), rolle(c)), frame=wadef, mod=fkreis(11, 17.4), ring=[(10.6, 13.4, 'calfR', 'g', 'FESTE STELLE', -60, -210, 60)], zoom=1.05)


# ---------- Innenwade ----------
def iw(dy, ro): return S(wr(dy, ro), aR=(-.14, .40 + dy - .815, .125), kR=(.7, -.2, .8), fR=(.85, -.1, .6), nR=(0, 1, .05), aL=(.24, .40 + dy - .46, .085), kL=(.45, 0, 1))


def iwf(s, st, J, c): p = unter(J, st['ro']); c['b'].location = (p.x + .01, p.y, .033)


a, b, m = iw(.06, .72), iw(-.05, .30), iw(0, .5)
teil('innenwade', ('Innenwade', 'mit dem Ball'), [(0, 'Aufbau', 'Hinsetzen, ein Bein lang. Knie und Fuß nach innen drehen, dann liegt die Innenseite der Wade auf dem Ball.'), (3.2, 'Rollen', 'Langsam auf und ab rollen, je Bein 1 min.'), (10, 'Achtung', 'Nie direkt hinter dem Innenknöchel und nie an der Schienbeinkante. Nicht bei Schienbeinschmerz.')],
    [(.6, 2.8, 'Fuß *nach innen* drehen', 'c'), (3.2, 6.5, 'Langsam *auf und ab*', 'g'), (6.5, 9.7, 'Je Bein *1 Minute*', 'c'), (10.1, 13.4, 'Nicht am *Knöchel* oder Knochen', 'r'), (13.4, 16.5, 'Nur in der *weichen Wade*', 'g')],
    [(0, a), (3.2, a), (5.4, b), (7.6, a), (9.6, m), (12, m), (13.2, m), (14.8, a), (16.5, b)], [(0, (-1.9, -1.9, 1.5), (-.05, .05, .32), 36), (2.8, (-1.35, -1.25, .62), (-.12, -.08, .13), 40), (16.5, (-1.35, -1.25, .62), (-.12, -.08, .13), 40)], 16.5,
    look=[1.5, 5.4, 8, 12, 15], setup=lambda c: (mat_(0, 2.1, .9), c.update(b=ball())), frame=iwf, ring=[(10.4, 13.2, 'ankleR', 'r', 'HIER NICHT', 120, -190, 55), (13.6, 16.2, 'ballpos', 'g', None, 0, 0, 60)], anchors={'ballpos': lambda J: unter(J, .5) + V((0, 0, -.05))})

# ---------- Fußsohle ----------
wl = dict(wL=(.50, -.06, 1.16), eL=(.4, .6, -1), hL=(0, -.3, 1), pL=(1, 0, 0))


def fs(v, k):
    """v: Fußverschiebung (vorn -), Ball-Lage unter dem Fuß k (0 Ferse .. 1 Ballen)"""
    by = -.10 + v * .5; off = .035 + (-.135 - .035) * k; ay = by - off; p = 6 - 14 * k
    return S(P=(.04, 0, .918), up=(-.02, 0, 1), aR=(-.10, ay, .085 + .060), nR=(0, math.sin(math.radians(p)), 1), kR=(0, -1, 0), by=by, **wl)


def fsf(s, st, J, c): c['b'].location = (-.10, st['by'], .033)


f0, f1 = fs(-.05, .28), fs(.06, .95)
FN = ((-.85, -.85, .42), (-.09, -.10, .09), 42)
teil('fusssohle', ('Fußsohle', 'mit dem Ball'), [(0, 'Aufbau', 'Im Stehen den Ball unter die Fußsohle legen, an der Wand festhalten.'), (3.2, 'Rollen', 'Mit etwas Gewicht langsam von der Ferse bis zu den Zehen rollen.'), (10, 'Zurück', 'Ruhig weiterrollen, je Fuß 1 min. Dann der andere Fuß.')],
    [(.6, 2.8, 'Hand an die *Wand* · Ball unter den Fuß', 'c'), (3.2, 6.4, 'Von der *Ferse* zu den *Zehen*', 'g'), (6.4, 9.7, 'Nur *etwas Gewicht* drauf', 'c'), (10.1, 13, 'Langsam *vor und zurück*', 'g'), (13, 16, 'Je Fuß *1 Minute*', 'c')],
    [(0, f0), (3.2, f0), (6, f1), (6.5, f1), (9.3, f0), (9.8, f0), (12.4, f1), (12.8, f1), (15.6, f0), (16, f0)], [(0, (-1.2, -3.0, 1.2), (0, 0, .82), 38), (2.3, (-1.2, -2.8, 1.1), (0, 0, .75), 38), (3.2, *FN), (16, *FN)], 16,
    toes5=True, look=[1.5, 3.6, 6.2, 8, 12.6], setup=lambda c: (wall_x(.60), c.update(b=ball())), frame=fsf, arrow=[(3.5, 6, 'ankleR', 'g', -150, -60, -150, 60, 0)])


# ---------- Po seitlich ----------
def po(dx, dy):
    """auf der rechten Seite, Kopf +Y, Bauch zur Kamera -X"""
    hz = .19; P = V((dx * .0, dy, hz)); cz = .50; y = math.sqrt(.42 ** 2 - (cz - hz) ** 2); u = V((0, y, cz - hz)).normalized()
    s = S(P=tuple(P), up=tuple(u), fr=(-1, 0, .12), hup=(0, 1, .5), aR=(.03, dy - .80, .065), kR=(-1, 0, 0), fR=(-1, -.2, 0), nR=(0, 1, 0), aL=(-.25, -.36, .085), kL=(-.1, 0, 1), fL=(-.5, -1, 0))
    J = solve(s)[1]; e = J['shR']
    return S(s, wR=(-.17, e.y + .17, .045), eR=(.25, 0, -1), hR=(-1, 1, 0), pR=(0, 0, -1), wL=tuple(J['hipL'] + V((-.08, .09, .08))), hL=(-.2, -1, -.2), eL=(.2, .5, 1))


p0, p1, p2 = po(0, 0), po(0, .03), po(0, -.03)


def pof(s, st, J, c): c['b'].location = (J['hipR'].x + .01, J['hipR'].y * .5 - .035, .033)


teil('po', ('Po seitlich', 'mit dem Tennisball'), [(0, 'Aufbau', 'Auf die rechte Seite legen, auf den rechten Unterarm stützen. Linker Fuß steht vor dem rechten Knie.'), (3.2, 'Stelle', 'Ball unter die Seite vom Po: eine Handbreit unter dem harten Hüftknochen, da wo seitlich die Hosentasche ist.'), (8.2, 'Rollen', 'Auf den Ball sinken lassen, nur 2–3 cm vor und zurück. Nach 2 min andere Seite.')],
    [(.6, 2.8, 'Auf die Seite · *Unterarm* stützt', 'c'), (3.2, 7.9, 'Ball an die *seitliche Hosentasche*', 'g'), (8.3, 12.2, 'Nur *2–3 cm* vor und zurück', 'g'), (12.2, 16, '*2 Minuten* · dann andere Seite', 'c')],
    [(0, p0), (8.3, p0)] + [(8.9 + i * 1.1, p1 if i % 2 == 0 else p2) for i in range(7)], [(0, (-2.6, -.6, 1.2), (0, -.02, .28), 38), (3, (-2.6, -.4, 1.1), (0, -.02, .28), 38), (4, (-1.45, -.35, .55), (0, -.05, .16), 38), (16, (-1.45, -.35, .55), (0, -.05, .16), 38)], 16,
    look=[1.5, 6, 9, 14], setup=lambda c: (mat_(0, 2.2, 1.0), c.update(b=ball())), frame=pof, ring=[(4.6, 7.8, 'bp', 'g', 'BALL HIER', 0, -250, 62)], anchors={'bp': lambda J: V((-.02, J['hipR'].y - .035, .05))})


# ---------- Hüfte vorne außen ----------
def hu(d, z=0): return S(P=(0, .05 + d, .155), up=(0, -1, .16), fr=(-.28, 0, -1), cup=(0, -1, .34), cfr=(-.1, -.34, -1), hup=(0, -1, .5), hfr=(0, -.5, -1), aR=(-.11, .88 + d, .075), aL=(.15, .86 + d, .075), nLR=(0, -.15, -1), fLR=(0, 1, -.15), kLR=(0, 0, -1),
                         wLR=(.16, -.72, .045), hLR=(-.5, -1, 0), pLR=(0, 0, -1), eLR=(1, .3, -.6))


teil('huefte', ('Hüfte vorne', 'mit dem Tennisball'), [(0, 'Aufbau', 'Auf den Bauch legen, leicht zur Seite gedreht.'), (3.2, 'Stelle', 'Ball eine Handbreit unter und neben den vorderen Hüftknochen, da wo vorn die Hosentasche ist.'), (8.2, 'Bleiben', 'Ruhig liegen und atmen, ab und zu ein wenig bewegen. Je Seite 1 min.')],
    [(.6, 2.8, 'Bauchlage · *leicht gedreht*', 'c'), (3.2, 7.9, 'Ball an die *vordere Hosentasche*', 'g'), (8.3, 12, 'Ruhig liegen · *atmen*', 'g'), (12, 15.5, 'Je Seite *1 Minute*', 'c')],
    [(0, hu(0)), (9, hu(0)), (10.4, hu(.025)), (12, hu(-.02)), (13.6, hu(.025)), (15.5, hu(0))], [(0, (2.5, -1.1, 1.2), (0, .05, .22), 38), (3, (2.5, -.6, 1.0), (0, .05, .22), 38), (4, (1.35, -.55, .42), (.05, .08, .14), 38), (15.5, (1.35, -.55, .42), (.05, .08, .14), 38)], 15.5,
    look=[1.5, 6, 11], setup=lambda c: (mat_(.1, 2.2, 1.0), c.update(b=ball())), frame=lambda s, st, J, c: setattr(c['b'], 'location', (J['hipL'].x + .045, .10, .033)), ring=[(4.6, 7.8, 'bp', 'g', 'BALL HIER', 0, -260, 62)], anchors={'bp': lambda J: V((J['hipL'].x + .05, .10, .04))})


# ---------- Oberschenkel hinten ----------
def bhi(str_): k = .085 + .40 * str_; return S(sitz, up=(0, -.08, 1), hup=(0, 0, 1), P=(0, .02, .572), aR=(-.10, -.42 - .36 * str_, .10 + .42 * str_), kR=(0, -.4, 1), nR=(0, str_, 1 - .7 * str_), fR=(0, -1, .9 * str_), cLR=(.06, .08, -.50))


def bhf(s, st, J, c): p = J['hipR'].lerp(J['kneeR'], .46); c['b'].location = (p.x, p.y, .483)


teil('beinhinten', ('Oberschenkel hinten', 'mit dem Ball'), [(0, 'Aufbau', 'Auf einen Stuhl setzen, Ball unter den hinteren Oberschenkel.'), (3.2, 'Strecken', 'Das Bein langsam strecken und beugen.'), (9.8, 'Weiter', 'Den Ball etwas verschieben und wiederholen. Je Bein 1 min.')],
    [(.6, 2.8, 'Ball unter den *Oberschenkel*', 'c'), (3.2, 6.3, 'Bein langsam *strecken*', 'g'), (6.3, 9.5, 'Und wieder *beugen*', 'g'), (9.9, 15.5, 'Ball *verschieben* · wiederholen', 'c')],
    [(0, bhi(0)), (3.2, bhi(0)), (5.6, bhi(1)), (6.4, bhi(1)), (8.8, bhi(0)), (9.9, bhi(0)), (12, bhi(1)), (12.8, bhi(1)), (15.2, bhi(0)), (15.5, bhi(0))], [(0, (-2.3, -1.6, 1.25), (0, -.15, .62), 38), (3, (-2.2, -.9, .95), (0, -.2, .55), 40), (15.5, (-2.2, -.9, .95), (0, -.2, .55), 40)], 15.5,
    look=[1.5, 6, 9, 12.4], setup=lambda c: (chair(0, .06), c.update(b=ball())), frame=bhf, ring=[(3.4, 6, 'bp', 'g', None, 0, 0, 50)], anchors={'bp': lambda J: J['hipR'].lerp(J['kneeR'], .46) + V((0, 0, -.07))})

# ---------- Wade dehnen ----------
WY = -.70
hw = dict(wLR=(.18, WY + .06, 1.28), hLR=(0, 0, 1), pLR=(0, -1, 0), eLR=(.5, .3, -1))
d0 = S(P=(0, -.04, .835), up=(0, -.18, 1), hup=(0, -.05, 1), aL=(.10, -.28, .085), aR=(-.10, .36, .085), **hw)
d1 = S(d0, P=(0, -.10, .815), up=(0, -.16, 1)); d2 = S(d0, P=(0, -.02, .77), up=(0, -.18, 1), aR=(-.10, .30, .085))
std_ = S(P=(0, -.20, .90), up=(0, -.08, 1), hup=(0, 0, 1), aLR=(.10, -.20, .085), **hw)
WC = (-2.9, .55, 1.0), (0, -.12, .58), 36
teil('wadedehnen', ('Wade dehnen', 'an der Wand'), [(0, 'Aufbau', 'Hände an die Wand, ein Bein weit nach hinten. Die Ferse bleibt am Boden.'), (3.6, 'Gestreckt', 'Hinteres Knie gestreckt: 30 Sek. halten.'), (9.4, 'Gebeugt', 'Hinteres Knie leicht beugen, Ferse bleibt unten: 30 Sek. halten. Nur angenehm ziehen, nicht wippen. Dann das andere Bein.')],
    [(.6, 3.2, 'Ein Bein *weit nach hinten*', 'c'), (3.7, 6.4, 'Hinteres Knie *gestreckt*', 'g'), (6.4, 9.1, '*30 Sek.* · Ferse bleibt unten', 'g'), (9.6, 12.8, 'Hinteres Knie *leicht beugen*', 'g'), (12.8, 16.5, '*30 Sek.* · nicht wippen', 'c')],
    [(0, std_), (1, std_), (1.5, S(std_, aR=(-.10, .12, .16))), (2.2, d0), (3.4, d0), (4.6, d1), (9.4, d1), (10.0, S(d1, aR=(-.10, .38, .10), P=(0, -.06, .82))), (10.8, d2), (16.5, d2)], [(0, *WC), (16.5, *WC)], 16.5,
    look=[.5, 2.8, 6, 12], setup=lambda c: wall_y_vorn(WY), ring=[(6.6, 9, 'heelR', 'g', 'BLEIBT AM BODEN', 60, -150, 48), (12.9, 16.2, 'heelR', 'g', 'BLEIBT AM BODEN', 60, -150, 48)], line=[(4.4, 6.3, ['hipR', 'kneeR', 'ankleR'], 'g', None, 0, 0), (10.8, 12.6, ['hipR', 'kneeR', 'ankleR'], 'g', None, 0, 0)])

# ---------- Unterarmstütz ----------
u0 = ustuetz(); lg = S(u0, P=(0, u0['P'][1], .13), up=(0, -1, .28), cup=(0, -1, .45), cfr=(0, -.45, -1)); uh = ustuetz(hoch=1.0); us = ustuetz(sag=.10)
PC = (-2.7, -.35, .95), (0, 0, .27), 33
EX['fp39'] = dict(zoom=1.25, sec=17, title=('Unterarmstütz', 'Plank'), ph=(9.8, 13.8), look=[1.5, 6, 10.9, 12.7, 16], setup=lambda c: mat_(0, 2.1, .95),
    keys=[(0, lg), (2.8, lg), (4, u0), (10, u0), (10.7, uh), (11.6, uh), (12.4, us), (13.2, us), (14.2, u0), (17, u0)], cams=[(0, (-2.4, -1.1, 1.25), (0, 0, .27), 32), (3, *PC), (17, *PC)], err=[(10.4, 13.3, ['spine', 'hips'])],
    cap=[(.6, 2.8, 'Ellbogen *unter die Schultern*', 'c'), (3, 5.6, 'Gerade wie ein *Brett*', 'g'), (5.6, 9.5, 'Bauch fest · *ruhig atmen*', 'c'), (9.8, 11.7, 'Po *zu hoch*', 'r'), (11.7, 13.5, 'Po *hängt durch*', 'r'), (13.8, 17, '*20–30 Sek.* halten', 'g')],
    line=[(4.2, 9.2, ['neck', 'P', 'ankleR'], 'g', None, 0, 0), (14.4, 16.8, ['neck', 'P', 'ankleR'], 'g', None, 0, 0)], x=[(10.9, 13.4, 'P', 220, -190)],
    kap=['Unterarme auf den Boden, Ellbogen unter den Schultern.', 'Körper gerade wie ein Brett. Bauch fest, ruhig weiteratmen.', 'Der Po darf nicht zu hoch sein und nicht durchhängen.', '20–30 Sek. halten, 2 Runden.'])

# ---------- Vierfüßler, Knie 2 cm hoch ----------
q0 = S(vf, aLR=(.10, .53, .17), nLR=(0, -.95, -.3), fLR=(0, -.25, -1), tLR=72); q1 = S(q0, P=(0, .16, .525), up=(0, -1, .02)); qf = S(q1, P=(0, .20, .60), up=(0, -1, -.35), cup=(0, -1, -.30))
EX['fp42'] = dict(zoom=1.2, sec=17, title=('Vierfüßler', 'Knie 2 cm hoch'), ph=(10, 13.6), look=[1.5, 6, 12, 16], setup=lambda c: mat_(.1, 2.0, .8), keys=[(0, q0), (3, q0), (3.8, q1), (10.4, q1), (11.4, qf), (12.9, qf), (13.8, q1), (17, q1)],
    cams=[(0, (-2.4, -1.5, 1.35), (0, .0, .42), 32), (3, (-2.6, -.4, .85), (0, .10, .36), 33), (17, (-2.6, -.4, .85), (0, .10, .36), 33)], err=[(11, 13.2, ['spine', 'hips'])],
    cap=[(.6, 2.8, 'Knie *unter der Hüfte*', 'c'), (3, 5.8, 'Knie *2 cm* anheben', 'g'), (5.8, 9.7, 'Rücken *gerade* · atmen', 'c'), (10, 13.3, 'Po *zu hoch* · Rücken rund', 'r'), (13.6, 17, 'Nur *knapp* über dem Boden', 'g')],
    ring=[(3.8, 6.5, 'kneeR', 'g', 'NUR 2 CM', 170, 90, 50), (14, 16.8, 'kneeR', 'g', None, 0, 0, 50)], line=[(6.6, 9.4, ['neck', 'chest', 'P'], 'g', None, 0, 0)], x=[(11.8, 13.2, 'chest', 40, -220)],
    kap=['Hände unter den Schultern, Knie unter der Hüfte, Zehen aufgestellt.', 'Knie 2 cm vom Boden anheben. Rücken gerade, ruhig atmen.', 'Der Po darf nicht hochgehen, sonst wird der Rücken rund.', '20–30 Sek. halten, 2 Runden.'])

# ---------- Schulterblätter an der Wand ----------
Wd = dict(P=(0, -.125, .90), aLR=(.10, -.24, .085)); w0 = S(**Wd, cLR=(.10, .17, -.21), oLR=(.5, -1, -.7)); w1 = S(**Wd, cLR=(.12, .12, -.25), oLR=(.4, -1, -.7), sLR=(-.01, -.035, -.025)); wf = S(w0, sLR=(0, 0, .07), hup=(0, -.1, 1))
WN = ((-1.2, -2.1, 1.45), (0, -.1, 1.15), 42)
EX['fp47'] = dict(sec=17.5, title=('Schulterblätter', 'an der Wand'), ph=(10.8, 14.4), look=[1.5, 5, 12.8, 16], setup=lambda c: wall_y(0), keys=[(0, w0), (3, w0), (4, w1), (6, w1), (7, w0), (7.6, w0), (8.5, w1), (10, w1), (11, w0), (11.4, w0), (12.2, wf), (13.8, wf), (14.6, w0), (15.5, w1), (17.5, w1)],
    cams=[(0, (-1.5, -2.8, 1.4), (0, -.1, .95), 40), (2.8, *WN), (17.5, *WN)], err=[(11.8, 14, ['clav.L', 'clav.R', 'upperarm.L', 'upperarm.R'])],
    cap=[(.6, 2.8, 'Rücken an die *Wand* · Ellbogen krumm', 'c'), (3, 5, 'Schulterblätter *zusammen*', 'g'), (5, 7.2, '*2 Sek.* halten', 'g'), (7.2, 10.5, 'Ellbogen *drücken* an die Wand', 'c'), (10.8, 14.1, 'Schultern ziehen *zu den Ohren*', 'r'), (14.4, 17.5, 'Schultern *weg von den Ohren*', 'g')],
    arrow=[(3.2, 4.9, 'shL', 'g', 90, -60, -20, 130, 0), (3.2, 4.9, 'shR', 'g', -90, -60, 20, 130, 0), (12, 13.8, 'shL', 'r', 90, 40, 0, -130, 0), (12, 13.8, 'shR', 'r', -90, 40, 0, -130, 0)], x=[(12.7, 14, 'chest', -330, 110)],
    kap=['Mit dem Rücken an die Wand stellen, Ellbogen angewinkelt.', 'Ellbogen an die Wand drücken, Schulterblätter nach hinten unten zusammenziehen. 2 Sek. halten, lösen.', 'Die Schultern dürfen nicht zu den Ohren hochziehen.', '2× 10 Wiederholungen, ruhig weiteratmen.'])

# ---------- Beinrückseite dehnen ----------
hh = dict(cLR=(.09, .12, -.34), oLR=(.9, -.6, -.2))
e0 = S(P=(0, .06, .872), aL=(.10, .10, .085), aR=(-.10, -.34, .10), bR=-24, **hh)  # vorderes Bein bleibt gestreckt, hinten leicht gebeugt
def vor(a, rund=0):
    r = math.radians(a); u = (0, -math.sin(r), math.cos(r)); f = (0, -math.cos(r), -math.sin(r)); r2 = math.radians(a + 45 * rund)
    return S(e0, P=(0, .06 + .0024 * a, .872 - .0016 * a), up=u, fr=f, cup=(0, -math.sin(r2), math.cos(r2)), cfr=(0, -math.cos(r2), -math.sin(r2)), hup=(0, -math.sin(r2 + rund * .5), math.cos(r2 + rund * .5)), hfr=(0, -math.cos(r2 + rund * .5), -math.sin(r2 + rund * .5)))


e1, ef = vor(48), vor(30, 1)
EC = (-2.8, -.3, 1.1), (0, -.08, .78), 40
EX['fp49'] = dict(sec=17.5, title=('Beinrückseite', 'dehnen'), ph=(10.8, 14.4), look=[1.5, 6, 13, 16.5], setup=lambda c: None, keys=[(0, e0), (3, e0), (5, e1), (11, e1), (12.1, ef), (13.8, ef), (14.6, e0), (16.4, e1), (17.5, e1)],
    cams=[(0, (-2.3, -1.7, 1.25), (0, -.08, .82), 38), (2.8, *EC), (17.5, *EC)], err=[(11.7, 14, ['spine', 'chest', 'neck'])],
    cap=[(.6, 2.8, 'Ein Bein *gestreckt* auf die Ferse', 'c'), (3, 5.4, 'Aus der *Hüfte* nach vorn', 'g'), (5.4, 8, 'Rücken bleibt *gerade*', 'g'), (8, 10.5, 'Ruhig *atmen* · dann das andere Bein', 'c'), (10.8, 14.1, 'Rücken *rund* · wippen', 'r'), (14.4, 17.5, 'Nur *angenehm* ziehen', 'g')],
    line=[(5.2, 8, ['neck', 'P'], 'g', None, 0, 0)], ring=[(8.2, 10.4, 'hamR', 'g', 'HIER ZIEHT ES', -40, 210, 60)], x=[(12.6, 14, 'chest', 60, -230)],
    kap=['Ein Bein gestreckt vor dich auf die Ferse stellen.', 'Mit geradem Rücken aus der Hüfte nach vorn beugen. Ruhig atmen, je Bein 1 min.', 'Nicht wippen und den Rücken nicht rund machen.', 'Nur angenehm ziehen lassen. Dann das andere Bein.'])
