"""Kraft B: Rudern, Klimmzug, Drücken, Schritt mit Band"""
from fig import *
from fig import _ns
EX = {}

# ---------- B4 Rudern mit Band (kniend, Klimmzugstange) ----------
def tuer(y, z=2.05):
    for x in (-.5, .5): box((x + (.06 if x > 0 else -.06), y, 1.15), (.12, .14, 2.3), '#2E7BC0')
    rod((-.5, y, z), (.5, y, z), .017, '#E9EEF5')


def b4a():
    lang = S(kn, wLR=(.13, -.47, 1.14), eLR=(.6, .3, -1))
    zieh = S(kn, wLR=(.20, -.16, .86), eLR=(.25, 1, -.1), sLR=(0, -.03, -.01))
    hoch = S(kn, wLR=(.20, -.18, .93), eLR=(.6, 1, .1), sLR=(.0, .01, .07), hup=(0, -.15, 1))

    def fr(s, st, J, c):
        for q in 'LR':
            x = .10 * SG[q]
            set_band(c['b' + q], [V((x, -.70, 2.068)), J['hand' + q], J['hand' + q] + V((0, .02, -.16))])
    return dict(zoom=1.1, sec=18, title=('Rudern', 'mit Band'), ph=(11, 14.6), look=[1.5, 3.5, 5, 9.6, 12.8, 16.5],
        setup=lambda c: (tuer(-.72), mat_(.2, 1.3), c.update(bL=band(3, .011), bR=band(3, .011))), frame=fr,
        keys=[(0, lang), (3, lang), (4.2, zieh), (5.6, zieh), (7.8, lang), (8.2, lang), (9.2, zieh), (9.8, zieh), (11, lang), (11.6, lang), (12.6, hoch), (13.8, hoch), (14.8, lang), (15.8, zieh), (16.8, zieh), (18, lang)],
        cams=[(0, (2.5, -1.7, 1.5), (0, -.25, .78), 25), (3, (2.4, .5, 1.35), (0, -.2, .72), 25), (7.6, (2.4, .5, 1.35), (0, -.2, .72), 25), (8.4, (1.5, 2.1, 1.5), (0, -.1, .70), 27),
              (10.8, (1.5, 2.1, 1.5), (0, -.1, .70), 27), (11.6, (2.4, .5, 1.35), (0, -.2, .72), 25), (18, (2.4, .5, 1.35), (0, -.2, .72), 25)],
        err=[(12, 14.3, ['clav.L', 'clav.R', 'upperarm.L', 'upperarm.R'])],
        cap=[(.6, 2.8, 'Band *über die Stange* · hinknien', 'c'), (3, 5.6, 'Ellbogen *eng nach hinten*', 'g'), (5.6, 8, 'Langsam wieder *nach vorn*', 'c'), (8, 10.7, 'Schulterblätter *zusammen*', 'g'),
             (11, 14.3, 'Schultern ziehen *zu den Ohren*', 'r'), (14.6, 18, 'Schultern *unten* · Rücken arbeitet', 'g')],
        arrow=[(3.3, 5, 'elbowL', 'g', 0, 60, 150, 20, 0), (12.2, 14, 'shL', 'r', 60, 0, 0, -130, 0)],
        ring=[(9, 10.6, 'spb', 'g', 'HIER ZUSAMMEN', 160, -190, 60)], anchors={'spb': lambda J: J['chest'] + V((0, .10, .05))}, x=[(12.9, 14.3, 'chest', -260, 60)],
        kap=['Großes Band über die Klimmzugstange hängen, davor knien, beide Enden greifen.', 'Ellbogen eng am Körper nach hinten ziehen, Schulterblätter zusammen. Langsam zurück.',
             'Die Schultern dürfen nicht zu den Ohren hochziehen.', 'Schultern bleiben unten. Stell dir einen Stift zwischen den Schulterblättern vor.'])
EX['b4a'] = b4a()


# ---------- B4 Rudern mit Hantel ----------
def b4b():
    T = S(P=(0, .22, .865), up=(0, -1, .13), fr=(0, 0, -1), hup=(0, -1, .25), hfr=(0, -.2, -1), aR=(-.19, .34, .085), fR=(-.1, -1, 0),
          aL=(.12, .63, .50), kL=(0, -1, -1), nL=(0, 0, -1), fL=(0, 1, 0), wL=(.19, -.36, .52), eL=(.5, .5, 0), hL=(0, -1, 0), pL=(0, 0, -1), eR=(0, .6, 1))
    lo = hang(T, 'R', .525); hi = S(T, wR=(-.21, .02, .78), sR=(0, -.03, 0))
    dr = S(T, cfr=(-.75, 0, -1), hfr=(-.4, -.2, -1), wR=(-.24, -.02, .92))
    return dict(zoom=1.15, sec=18.5, title=('Rudern', 'mit einer Hantel'), ph=(11, 14.8), look=[1.5, 3.4, 4.6, 8, 13, 17],
        setup=lambda c: (box((.16, .0, .40), (.46, 1.5, .10), '#2E7BC0', .03), box((.16, 0, .18), (.38, 1.3, .34), '#123A66', .01), c.update(d=dumbbell(.05))),
        frame=lambda s, st, J, c: set_db(c['d'], J['handR'], (0, 1, 0)),
        keys=[(0, lo), (3, lo), (4.2, hi), (5.2, hi), (7.4, lo), (7.8, lo), (8.9, hi), (9.7, hi), (11, lo), (11.8, lo), (12.8, dr), (14, dr), (15, lo), (16.2, hi), (17, hi), (18.5, lo)],
        cams=[(0, (-2.2, -1.9, 1.6), (0, 0, .68), 32), (2.9, (-2.6, -.5, 1.25), (0, 0, .68), 33), (11, (-2.6, -.5, 1.25), (0, 0, .68), 33), (12, (-1.9, -1.9, 1.3), (0, 0, .7), 33),
              (14.4, (-1.9, -1.9, 1.3), (0, 0, .7), 33), (15.2, (-2.6, -.5, 1.25), (0, 0, .68), 33), (18.5, (-2.6, -.5, 1.25), (0, 0, .68), 33)],
        err=[(12.2, 14.4, ['chest', 'spine', 'clav.R'])],
        cap=[(.6, 2.8, 'Hand und Knie *aufs Sofa* oder Stuhl', 'c'), (3, 4.6, 'Hantel *zur Hüfte* ziehen', 'g'), (4.6, 5.9, 'Oben *1 Sek.* halten', 'g'), (5.9, 7.8, 'Langsam *runter*', 'c'),
             (7.8, 10.7, 'Rücken flach wie ein *Tisch*', 'g'), (11, 14.5, 'Oberkörper *dreht auf*', 'r'), (14.8, 18.5, 'Ellbogen *streift am Körper* vorbei', 'g')],
        arrow=[(3.2, 4.6, 'handR', 'g', -60, 20, 70, -170, 30), (12.4, 14.2, 'shR', 'r', 0, -50, -20, -130, 40)], line=[(8.2, 10.5, ['neck', 'chest', 'P'], 'g', None, 0, 0)], x=[(13, 14.4, 'P', 300, -190)],
        kap=['Eine Hand und ein Knie auf Stuhl oder Sofa. Der Rücken ist gerade wie ein Tisch.', 'Hantel zur Hüfte hochziehen, wie beim Rasenmäher. Oben 1 Sek. halten, langsam runter.',
             'Der Oberkörper darf beim Ziehen nicht aufdrehen.', 'Rücken bleibt flach, der Ellbogen streift am Körper vorbei. Alle Wdh., dann Seite wechseln.'])
EX['b4b'] = b4b()


# ---------- B4 Klimmzug langsam runter ----------
def b4c():
    Z = 2.12; hw = dict(wLR=(.23, .015, Z - .07), hLR=(0, -.2, 1), pLR=(0, -1, .1), eLR=(1, .25, -.5))
    stuhl = S(P=(0, .14, 1.26), aLR=(.10, .16, .505), **hw)
    oben = S(P=(0, .13, 1.70), up=(0, .03, 1), aLR=(.09, .45, 1.02), kLR=(0, -1, .1), nLR=(0, .9, .35), fLR=(0, -.3, -1), hup=(0, .08, 1), **hw)
    unten = S(oben, P=(0, .10, 1.205), aLR=(.09, .36, .53), eLR=(1, .25, -.8)); druck = S(P=(0, .13, 1.50), aLR=(.09, .22, .72), **hw)

    def setup(c):
        tuer(-.03, Z); box((0, .20, .40), (.50, .46, .04), '#2E7BC0')
        for x in (-.21, .21):
            for y in (.01, .39): box((x, y, .19), (.04, .04, .38), '#2E7BC0', .004)
    return dict(zoom=1.32, sec=19, title=('Klimmzug', 'langsam runter'), ph=(12.3, 15.4), look=[1.5, 3.8, 6, 8.6, 13.4, 17], setup=setup,
        keys=[(0, stuhl), (3, stuhl), (3.4, druck), (3.9, oben), (4.8, oben), (9.6, unten), (10.2, stuhl), (11, stuhl), (11.5, oben), (12.8, oben), (13.3, unten), (14.2, unten), (14.9, stuhl), (15.4, stuhl), (15.9, oben), (16.2, oben), (19, mix(oben, unten, .65))],
        cams=[(0, (-1.9, -3.2, 1.7), (0, 0, 1.42), 30), (3, (-1.9, -3.0, 1.7), (0, 0, 1.42), 31), (19, (-1.9, -3.0, 1.7), (0, 0, 1.42), 31)],
        err=[(13, 14.4, ['upperarm.L', 'upperarm.R', 'forearm.L', 'forearm.R', 'clav.L', 'clav.R'])],
        cap=[(.6, 2.8, '*Stuhl* unter die Stange', 'c'), (3, 4.8, 'Mit den *Beinen* hochdrücken', 'g'), (4.8, 9.6, '*3–5 Sek.* langsam runter', 'g'), (9.6, 12, 'Füße zurück *auf den Stuhl*', 'c'),
             (12.3, 15.1, 'Einfach *fallen lassen*', 'r'), (15.4, 19, 'Langsam · Schultern *unten*', 'g')],
        arrow=[(5, 9.2, 'P', 'g', 190, -80, 0, 190, 0), (13.1, 14.6, 'P', 'r', 190, -120, 0, 240, 0)], x=[(13.5, 15, 'P', -230, 0)],
        kap=['Stuhl unter die Klimmzugstange stellen, Stange mit beiden Händen greifen.', 'Mit den Beinen hochdrücken, bis das Kinn über der Stange ist. Füße weg, in 3–5 Sek. langsam runter. Füße wieder auf den Stuhl.',
             'Nicht unten einfach fallen lassen.', 'Zähl laut mit. Danach 2×12 Rudern mit der Hantel je Seite.'])
EX['b4c'] = b4c()

# ---------- Türanker: einarmig rudern / drücken ----------
AY, AZ = 1.45, 1.22


def tuerblatt(y, c=None, key='t'):
    s = -1 if y < 0 else 1
    o = [_ns(box((0, y + s * .05, 1.05), (.95, .08, 2.1), '#2E7BC0')), box((.40, y - s * .01, 1.0), (.10, .05, .03), '#E9EEF5'), box((0, y - s * .01, AZ), (.06, .04, .06), '#FFC400')]
    if c is not None: c[key] = o
    return o


def stand2(vorn='L', lean=0, y=0):
    h = 'R' if vorn == 'L' else 'L'
    a = {'a' + vorn: (.11 * SG[vorn], y - .24, .085), 'a' + h: (.12 * SG[h], y + .28, .085), 'b' + h: 22, 'f' + h: (.12 * SG[h], -1, 0)}
    return S(P=(0, y + .02, .872), up=(0, -lean, 1), hup=(0, 0, 1), **a)


def bf(y, seite=0):
    def fr(s, st, J, c):
        h = J['handR']
        set_band(c['b'], [V((0, y, AZ)), V((seite, (y + h.y) / 2, (AZ + h.z) / 2)) if seite else (V((0, y, AZ)) + h) / 2, h])
        set_rod(c['g'], h + V((0, 0, -.06)), h + V((0, 0, .06)))
    return fr


def griff(c): c.update(b=band(3, .011), g=rod((0, 0, 0), (0, 0, .12), .016, '#E9EEF5'))
def gsetup(y): return lambda c: (tuerblatt(y), griff(c))
HI = dict(hR=(0, -1, 0), pR=(1, 0, 0))


def rudern(eb):
    if eb: B = S(P=(.07, 0, .905), aL=(.095, .015, .085), aR=(-.11, -.06, .40), fR=(0, -1, -.4), nR=(0, -.4, 1), **lHip)
    else: B = S(stand2('L'), **lHip)
    lang = S(B, wR=(-.14, -.50, 1.24), eR=(-.4, .4, -1), **HI); zieh = S(B, wR=(-.23, -.07, 1.06), eR=(-.2, 1, -.1), sR=(0, -.04, 0), **HI)
    if eb: fe = S(zieh, up=(.22, 0, 1), cup=(-.10, 0, 1), P=(.11, 0, .90), fr=(-.2, -1, 0))
    else: fe = S(zieh, sR=(0, .0, .08), wR=(-.24, -.10, 1.18), eR=(-.7, 1, .25), hup=(-.1, 0, 1))
    side = (-2.8, .5, 1.35), (0, -.35, .92), 29
    cams = [(0, (-2.9, .9, 1.45), (0, -.35, .92), 28), (3, *side), (11, *side)]
    if eb: cams += [(12, (-1.3, 2.9, 1.3), (0, -.1, .9), 33), (14.2, (-1.3, 2.9, 1.3), (0, -.1, .9), 33), (15, *side)]
    return dict(zoom=1.15, sec=18, title=('Rudern', 'auf einem Bein' if eb else 'mit einem Arm'), ph=(11, 14.6), look=[1.5, 3.4, 5, 8, 12.8, 16.6], setup=gsetup(-AY), frame=bf(-AY),
        keys=[(0, lang), (3, lang), (4.2, zieh), (5.2, zieh), (7.4, lang), (7.8, lang), (9, zieh), (9.8, zieh), (11, lang), (11.6, lang), (12.6, fe), (13.8, fe), (14.8, lang), (16, zieh), (16.8, zieh), (18, lang)],
        cams=cams + [(18, *side)], err=[(12.1, 14.2, ['hips', 'thigh.L'] if eb else ['clav.R', 'upperarm.R'])],
        cap=[(.6, 2.8, 'Band am *Türanker* · Höhe Brust', 'c'), (3, 5.3, 'Band *zur Hüfte* ziehen', 'g'), (5.3, 7.8, 'Langsam *zurück*', 'c'),
             (7.8, 10.7, 'Bauch fest · *Gleichgewicht halten*' if eb else 'Bauch fest · *Hüfte nach vorn*', 'g'),
             (11, 14.3, 'Becken *kippt zur Seite*' if eb else 'Schulter zieht *hoch zum Ohr*', 'r'), (14.6, 18, 'Becken *gerade* · Schulter unten', 'g')],
        arrow=[(3.2, 4.8, 'elbowR', 'g', 30, 60, -170, 0, 0)] + ([] if eb else [(12.3, 14, 'shR', 'r', -40, 0, 0, -130, 0)]),
        line=([(12.5, 14.2, ['hipR', 'hipL'], 'r', None, 0, 0)] if eb else []), x=[(12.9, 14.3, 'chest', 250, 40)],
        kap=['Band im Türanker auf Brusthöhe, so weit weg, bis es leicht gespannt ist. ' + ('Erst ein Fuß vorn, einer hinten. Nach 2 Wochen auf einem Bein.' if eb else 'Ein Fuß vorn, einer hinten.'),
             'Band mit einem Arm zur Hüfte ziehen, Bauch fest. Langsam zurück.', 'Das Becken darf nicht zur Seite wegkippen.' if eb else 'Die Schulter darf nicht zum Ohr hochziehen.',
             'Schulter unten, Becken dreht nicht mit. Alle Wdh., dann Arm wechseln.'])
EX['b4d'] = rudern(False); EX['b4e'] = rudern(True)


def druecken():
    B = S(stand2('L', .06), **lHip); nah = S(B, wR=(-.23, -.10, 1.24), eR=(-.5, 1, -.35), **HI); weit = S(B, wR=(-.13, -.56, 1.30), eR=(-.6, .4, -1), sR=(0, .03, 0), **HI)
    f = S(weit, P=(0, -.05, .868), up=(0, -.38, 1), cup=(0, .30, 1), wR=(-.13, -.46, 1.40))
    side = (-2.9, -.5, 1.35), (0, .25, .92), 29
    return dict(zoom=1.15, sec=18, title=('Drücken', 'mit Band'), ph=(11, 14.6), look=[1.5, 3.4, 5, 8, 12.8, 16.6], setup=gsetup(AY), frame=bf(AY, -.27),
        keys=[(0, nah), (3, nah), (4.2, weit), (5, weit), (7.2, nah), (7.8, nah), (9, weit), (9.8, weit), (11, nah), (11.6, nah), (12.6, f), (13.8, f), (14.8, nah), (16, weit), (16.8, weit), (18, nah)],
        cams=[(0, (-2.8, -1.5, 1.45), (0, .25, .92), 28), (3, *side), (18, *side)], err=[(12.1, 14.2, ['spine', 'hips'])],
        cap=[(.6, 2.8, '*Rücken* zur Tür · Band auf Brusthöhe', 'c'), (3, 5.2, 'Band *nach vorn* drücken', 'g'), (5.2, 7.6, 'In *2 Sek.* zurück', 'c'), (7.6, 10.7, 'Bauch fest · *Becken dreht nicht*', 'g'),
             (11, 14.3, 'Rücken geht ins *Hohlkreuz*', 'r'), (14.6, 18, 'Rücken *gerade* · Schulter unten', 'g')],
        arrow=[(3.2, 4.8, 'handR', 'g', 40, -70, 170, 0, 0)], ring=[(12.5, 14.2, 'kreuz', 'r', None, 0, 0, 60)], x=[(12.9, 14.3, 'chest', -190, -180)],
        kap=['Rücken zum Türanker, Band in einer Hand auf Brusthöhe, leicht gespannt. Ein Fuß vorn, einer hinten.', 'Band nach vorn drücken, bis der Arm gerade ist. In 2 Sek. zurück.',
             'Beim Drücken nicht ins Hohlkreuz gehen.', 'Bauch fest, Becken dreht nicht mit. Alle Wdh., dann Arm wechseln.'])
EX['b5p'] = druecken()


# ---------- B5b Schritt mit Drücken und Ziehen / FP 63 im Ausfallschritt ----------
def schritt(fest):
    T2 = 10.0
    if not fest:
        st0 = S(P=(0, .10, .918), aLR=(.10, .115, .085), **lHip); d0 = S(st0, wR=(-.23, 0, 1.28), eR=(-.5, 1, -.35), **HI)
        d1 = S(P=(0, -.10, .80), aL=(.10, -.42, .085), aR=(-.11, .115, .085), bR=32, up=(0, -.06, 1), hup=(0, 0, 1), wR=(-.13, -.68, 1.22), eR=(-.6, .4, -1), sR=(0, .03, 0), **lHip, **HI)
        dm = S(mix(d0, d1, .5), aL=(.10, -.16, .16))
        z0 = S(P=(0, -.05, .918), aLR=(.10, -.035, .085), wR=(-.13, -.56, 1.24), eR=(-.5, .4, -1), **lHip, **HI)
        z1 = S(P=(0, .12, .80), aR=(-.10, -.035, .085), aL=(.11, .48, .085), bL=38, up=(0, -.04, 1), hup=(0, 0, 1), wR=(-.23, .04, .99), eR=(-.2, 1, -.1), sR=(0, -.04, 0), **lHip, **HI)
        zm = S(mix(z0, z1, .5), aL=(.10, .24, .16))

        def w(t, a, m, b): return [(t, a), (t + .5, m), (t + 1.0, b), (t + 1.8, b), (t + 2.3, m), (t + 2.8, a)]
        keys = [(0, d0)] + w(3.2, d0, dm, d1) + w(6.6, d0, dm, d1) + [(9.98, d0), (10.0, z0)] + w(10.6, z0, zm, z1) + w(14, z0, zm, z1) + [(17.6, z0)]
        teile = [(0, 'Aufbau', 'Band im Türanker auf Brusthöhe. Rücken zur Tür, Griff in der rechten Hand.'),
                 (3.2, 'Drücken', 'Links einen Schritt vor und rechts das Band nach vorn drücken. Dann zurück in den Stand.'),
                 (10.2, 'Ziehen', 'Umdrehen, Gesicht zur Tür. Links einen Schritt zurück, rechts das Band zur Hüfte ziehen. Langsam, der Oberkörper wackelt nicht. Dann Hand und Bein wechseln.')]
        cap = [(.6, 2.8, '*Rücken zur Tür* · Griff rechts', 'c'), (3.2, 6.4, 'Links *Schritt vor* · rechts *drücken*', 'g'), (6.4, 9.7, '*Über Kreuz*: Hand rechts, Bein links', 'c'),
               (10.2, 13.8, 'Links *zurück* · rechts *ziehen*', 'g'), (13.8, 17.6, 'Langsam · *Oberkörper ruhig*', 'c')]
        ar = [(3.4, 5.2, 'handR', 'g', 50, -70, 170, 0, 0), (10.9, 12.6, 'elbowR', 'g', -30, 70, -170, 0, 0)]; t = ('Schritt', 'drücken und ziehen'); sec = 17.6
    else:
        b1 = dict(P=(0, .0, .76), aL=(.10, -.34, .085), aR=(-.11, .40, .085), bR=40, up=(0, -.04, 1), hup=(0, 0, 1))
        b2 = dict(P=(0, .0, .76), aR=(-.10, -.34, .085), aL=(.11, .40, .085), bL=40, up=(0, -.02, 1), hup=(0, 0, 1))
        r0 = S(**b2, wR=(-.13, -.50, 1.10), eR=(-.5, .4, -1), **lHip, **HI); r1 = S(**b2, wR=(-.23, -.07, .95), eR=(-.2, 1, -.1), sR=(0, -.04, 0), **lHip, **HI)
        d0 = S(**b1, wR=(-.23, -.11, 1.12), eR=(-.5, 1, -.35), **lHip, **HI); d1 = S(**b1, wR=(-.13, -.56, 1.15), eR=(-.6, .4, -1), sR=(0, .03, 0), **lHip, **HI)

        def w(t, a, b): return [(t, a), (t + 1, b), (t + 1.7, b), (t + 3, a)]
        keys = [(0, r0)] + w(3.2, r0, r1) + w(6.5, r0, r1) + [(9.98, r0), (10, d0)] + w(10.5, d0, d1) + w(13.8, d0, d1) + [(17.2, d0)]
        teile = [(0, 'Aufbau', 'Ausfallschritt, Band auf Brusthöhe am Türanker, leicht gespannt.'), (3.2, 'Rudern', 'Gesicht zur Tür: Zieh mit dem Arm der Seite, deren Bein vorne steht. Langsam zurück.'),
                 (10.2, 'Drücken', 'Rücken zur Tür: Drück mit dem Arm der Seite, deren Bein hinten steht. Rumpf fest.')]
        cap = [(.6, 2.8, '*Ausfallschritt* · Band auf Brusthöhe', 'c'), (3.2, 6.4, 'Bein rechts *vorn* · rechts *ziehen*', 'g'), (6.4, 9.7, 'Langsam *zurück* · Rumpf fest', 'c'),
               (10.2, 13.6, 'Bein rechts *hinten* · rechts *drücken*', 'g'), (13.6, 17.2, 'Arm und Bein *wie beim Laufen*', 'c')]
        ar = [(3.4, 5, 'elbowR', 'g', 30, 60, -170, 0, 0), (10.7, 12.4, 'handR', 'g', 50, -70, 170, 0, 0)]; t = ('Im Schritt', 'rudern und drücken'); sec = 17.2
    erst_hinten = not fest
    D = AY + .1

    def setup(c): tuerblatt(D, c, 'h'); tuerblatt(-D, c, 'v'); griff(c)

    def fr(s, st, J, c):
        hinten = (s < T2 - .01) == erst_hinten; vis(c['h'], hinten); vis(c['v'], not hinten); (bf(D, -.27) if hinten else bf(-D))(s, st, J, c)
    return dict(zoom=1.12, sec=sec, title=t, teile=teile, look=[1.5, 4.4, 8, 10.3, 12, 16], setup=setup, frame=fr, keys=keys,
                cams=[(0, (-3.0, -.6, 1.4), (0, 0, .88), 28), (sec, (-3.0, -.6, 1.4), (0, 0, .88), 28)], cap=cap, arrow=ar)
EX['b5b'] = schritt(False); EX['fp63'] = schritt(True)
