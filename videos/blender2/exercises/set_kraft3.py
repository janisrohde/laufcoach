"""Kraft B: Liegestütz, Stütz-Runde, Vierfüßler, große Zehe"""
from fig import *
EX = {}


# ---------- B5 Liegestütz erhöht ----------
def b5(h):
    A0 = (.95, .18)
    top = math.degrees(math.asin((h + .04 + .50 - .18) / 1.29)); Y = .95 - 1.29 * math.cos(math.radians(top)) - .03; bot = top - 14.5

    def st(ang, sag=0):
        b, sh = brett(A0, ang, sag=sag); return S(b, wLR=(.22, Y, h + .04), hLR=(0, -1, 0), pLR=(0, 0, -1), eLR=(.75, 1, .1))
    o, u, f = st(top), st(bot), st(top - 6, .13)
    return dict(zoom=1.2, sec=18.5, title=('Liegestütz', 'an der Stufe'), ph=(11.3, 15), look=[1.5, 3.4, 5.4, 9, 13, 17], setup=lambda c: (box((0, Y - .12, h / 2), (1.1, .46, h), '#2E7BC0', .02), mat_(.75, 1.2)),
        keys=[(0, o), (3, o), (5, u), (6, u), (7, o), (7.4, o), (9.2, u), (10, u), (10.9, o), (11.8, o), (12.8, f), (14.2, f), (15.1, o), (16.8, u), (17.5, u), (18.5, o)],
        cams=[(0, (-2.3, -1.7, 1.45), (0, .25, .48), 32), (2.9, (-2.8, -.15, 1.1), (0, .25, .48), 32), (18.5, (-2.8, -.15, 1.1), (0, .25, .48), 32)], err=[(12.2, 14.6, ['spine', 'hips'])],
        cap=[(.6, 2.8, 'Hände auf *Stufe oder Sofa*', 'c'), (3, 5, 'Brust in *2 Sek. zur Kante*', 'g'), (5, 6, 'Unten *1 Sek.*', 'g'), (6, 7.8, '*Wegdrücken*', 'g'), (7.8, 11, 'Gerade wie ein *Brett*', 'c'),
             (11.3, 14.7, 'Po *hängt durch*', 'r'), (15, 18.5, 'Kopf, Po, Fersen: *eine Linie*', 'g')],
        arrow=[(3.2, 4.8, 'chest', 'g', -10, -190, 0, 110, 0), (12.6, 14.4, 'P', 'r', 0, -190, 0, 120, 0)], line=[(8, 10.8, ['neck', 'P', 'ankleR'], 'g', None, 0, 0), (12.9, 14.5, ['neck', 'P', 'ankleR'], 'r', None, 0, 0)],
        x=[(13.2, 14.6, 'P', -230, -250)],
        kap=['Hände schulterbreit auf Stufe oder Sofa, Füße nach hinten. Ab Woche 9 auf dem Boden.', 'Brust in 2 Sek. zur Kante senken, 1 Sek. unten, wieder wegdrücken.',
             'Der Po darf nicht durchhängen und nicht hochstehen.', 'Kopf, Po und Fersen in einer Linie. Ellbogen zeigen schräg nach hinten.'])
EX['b5'] = b5(.36)


# ---------- B6 Stütz-Runde ----------
def ustuetz(knie=False, sag=0, bein=None, hoch=0):
    if knie:
        ky = .62; P = V((0, ky - .40, .155)); sh = V((0, P.y - .455, .325)); u = (sh - P).normalized(); dn = (0, -u.z, u.y)
        s = S(P=tuple(P), up=tuple(u), fr=dn, hup=tuple(u), hfr=dn, aLR=(.10, ky + .34, .20), kLR=(0, -.2, -1), nLR=(0, .4, -1), fLR=(0, 1, .5))
    else:
        b, sh = brett((.80, .18), 7, sag=sag); s = S(b)
        if hoch: s = S(s, P=(0, s['P'][1], s['P'][2] + .16 * hoch), up=(0, -1, -.1 * hoch), cup=(0, -1, -.35 * hoch))
    sh = solve(s)[1]['shL']
    s = S(s, wLR=(.12, sh.y - .25, .045), eLR=(.35, .2, -1), hLR=(0, -1, 0), pLR=(-1, 0, -.3))
    if bein: s = S(s, **{'l' + bein: (.0, -.14, .82), 'q' + bein: 5})
    return s


def seit(q, oben, knie=False):
    """Seitstütz auf Seite q; q='L': Kopf -Y, q='R': Kopf +Y (Bauch immer zur Kamera -X)"""
    o = 'R' if q == 'L' else 'L'; d = -1 if q == 'L' else 1
    if knie: hz = .16 + .16 * oben; hy = -d * .10
    else: hz = .155 + .255 * oben; hy = -d * .05
    P = V((0, hy, hz)); chz = .51; dy = math.sqrt(max(.1, .42 ** 2 - (chz - hz) ** 2)); u = V((0, d * dy, chz - hz)).normalized()
    s = dict(STAND); s.update(P=tuple(P), up=tuple(u), fr=(-1, 0, 0), hup=(0, d, .25))
    if knie:
        k = P - u * .41
        s.update({'a' + q: (.42, k.y, .06), 'a' + o: (.42, k.y, .16), 'k' + q: (-1, -d * .3, -.3), 'k' + o: (-1, -d * .3, 0)})
        s['fL'] = s['fR'] = (.5, -d, 0); s['nL'] = s['nR'] = (-1, -d * .5, 0)
    else:
        s.update({'a' + q: (.03, -d * .86, .062), 'a' + o: (-.10, -d * .84, .085 + .03 * oben)})
        s['fL'] = s['fR'] = s['kL'] = s['kR'] = (-1, 0, 0); s['nL'] = s['nR'] = tuple(u)
    J = solve(s)[1]; e = J['sh' + q]
    return S(s, **{'w' + q: (-.17, e.y + d * .17, .045), 'e' + q: (.25, 0, -1), 'h' + q: (-1, d, 0), 'p' + q: (0, 0, -1),
                   'w' + o: tuple(J['hip' + o] + V((-.08, d * .06, .09))), 'e' + o: (.5, 0, 1), 'h' + o: (-.2, -d, -.3)})


def b6(art):
    knie = art == 'leicht'; bein = art == 'bein'
    u0 = ustuetz(knie); lieg = S(u0, P=(0, u0['P'][1], .13), up=(0, -1, .40 if knie else .28), cup=(0, -1, .45), cfr=(0, -.45, -1))
    L0, L1, R0, R1 = seit('L', 0, knie), seit('L', 1, knie), seit('R', 0, knie), seit('R', 1, knie)
    K = [(0, lieg), (2.6, lieg), (3.6, u0)]
    if bein:
        bl, br = ustuetz(bein='L'), ustuetz(bein='R'); K += [(4.4, u0), (5.1, bl), (6.2, bl), (6.9, u0), (7.6, br), (8.6, br)]; ff = S(ustuetz(bein='L', sag=.06), lL=(0, -.40, .74))
    elif knie: ff = S(u0, P=(0, u0['P'][1] - .02, .36), up=(0, -1, -.1), cup=(0, -1, -.25))
    else: ff = ustuetz(False, 0, None, 1.0)
    K += [(9.2, u0), (10, ff), (11.78, ff), (11.8, L0), (12.6, L0), (13.6, L1), (16.28, L1), (16.3, R0), (16.9, R0), (17.9, R1), (20.5, R1)]
    T2, C1 = {'leicht': ('Knie am Boden', 'Körper hoch · *Knie unten*'), 'bein': ('mit Bein heben', 'Abwechselnd *ein Bein* heben'), 'schwer': ('Beine gestreckt', 'Gerade wie ein *Brett*')}[art]
    s1, s2 = {'leicht': ('30 Sek.', '20 Sek.'), 'bein': ('40 Sek.', '40 Sek.'), 'schwer': ('45 Sek.', '40 Sek.')}[art]
    txt = {'leicht': 'Die Knie dürfen am Boden bleiben. Kopf bis Knie ist eine Linie.', 'bein': 'Dabei abwechselnd ein Bein 2 Sek. anheben. Das Becken bleibt still.', 'schwer': 'Körper gerade wie ein Brett, Bauch und Po fest, weiteratmen.'}[art]
    e = 'knee' if knie else 'ankle'
    return dict(zoom=1.25, sec=20.5, title=('Stütz-Runde', T2), look=[1.5, 5, 8.2, 10.8, 15, 19.5], setup=lambda c: mat_(0, 2.1, .95), keys=K,
        cams=[(0, (-2.4, -1.1, 1.25), (0, 0, .27), 32), (3, (-2.7, -.35, .95), (0, 0, .27), 33), (20.5, (-2.7, -.2, .95), (0, 0, .27), 33)], err=[(9.6, 11.3, ['spine', 'hips'])],
        badge=[(3.0, 8.7, 'RICHTIG'), (9, 11.5, 'FALSCH'), (11.9, 20.5, 'RICHTIG')],
        teile=[(0, 'Aufbau', 'Auf den Bauch legen, Unterarme auf die Matte, Ellbogen unter den Schultern.'), (3, 'Stütz', f'{s1} halten. {txt}'),
               (9.1, 'Fehler', 'Bein nicht zu hoch heben, sonst gehst du ins Hohlkreuz.' if bein else 'Der Po darf nicht zu hoch gehen. Nicht die Luft anhalten.'),
               (11.95, 'Links', f'Linker Ellbogen unter der Schulter, Hüfte hoch, {s2} halten. ' + ('Knie gebeugt, Füße hinter dir.' if knie else 'Rechter Fuß vor dem linken.')),
               (16.45, 'Rechts', f'Das Gleiche rechts, {s2}. Das ist 1 Runde.')],
        cap=[(.6, 2.8, 'Ellbogen *unter die Schultern*', 'c'), (3, 6, C1, 'g'), (6, 8.7, 'Bauch und Po *fest* · atmen', 'c'), (9, 11.5, 'Bein zu hoch · *Hohlkreuz*' if bein else 'Po *zu hoch*', 'r'),
             (11.9, 14, 'Links: *Hüfte hoch*', 'g'), (14, 16.1, 'Ellbogen *unter der Schulter*', 'c'), (16.5, 20.5, 'Rechts *genauso* · dann nächste Runde', 'g')],
        line=[(3.7, 4.5 if bein else 6, ['neck', 'P', e + 'R'], 'g', None, 0, 0), (13.8, 15.8, ['neck', 'P', e + 'R'], 'g', None, 0, 0), (18.1, 20.2, ['neck', 'P', e + 'L'], 'g', None, 0, 0)],
        ring=[(14.2, 16, 'elbowL', 'g', None, 0, 0, 55)], x=[(10.2, 11.4, 'P', 220, -190)])
EX['b6a'], EX['b6b'], EX['b6c'] = b6('leicht'), b6('bein'), b6('schwer')

# ---------- B6q Vierfüßler über Kreuz ----------
vf = S(P=(0, .16, .475), up=(0, -1, .08), fr=(0, 0, -1), hup=(0, -1, .1), hfr=(0, 0, -1), aLR=(.10, .58, .05), kLR=(0, -1, -.5), wLR=(.19, -.30, .05), hLR=(0, -1, 0), pLR=(0, 0, -1), eLR=(.5, .8, 0), **KNIE)


def kreuz(a, b, f=0):
    s = S(vf, **{'l' + b: (0, -.02 - .30 * f, .83 - .06 * f), 'w' + a: (.19 * SG[a], -.80, .56), 'h' + a: (0, -1, .05), 'p' + a: (-SG[a], 0, 0), 'e' + a: (SG[a], 0, -.6)})
    if f: s = S(s, P=(0, .16, .43), up=(0, -1, -.28), cup=(0, -1, .30), fr=(.5, 0, -1), hup=(0, -1, .6))
    return s


rl, lr = kreuz('R', 'L'), kreuz('L', 'R')
EX['b6q'] = dict(zoom=1.2, sec=18.5, title=('Vierfüßler', 'über Kreuz'), ph=(11.6, 15.2), look=[1.5, 5, 7.5, 9.8, 13.4, 17], setup=lambda c: mat_(.1, 2.0, .8),
    keys=[(0, vf), (3, vf), (4.2, rl), (6.2, rl), (7.3, vf), (7.7, vf), (8.8, lr), (10.6, lr), (11.6, vf), (12.1, vf), (13, kreuz('R', 'L', 1)), (14.5, kreuz('R', 'L', 1)), (15.3, vf), (16.4, rl), (18.5, rl)],
    cams=[(0, (-2.4, -1.5, 1.35), (0, .0, .42), 32), (3, (-2.8, -.5, 1.05), (0, .05, .42), 31), (18.5, (-2.8, -.5, 1.05), (0, .05, .42), 31)], err=[(12.6, 14.8, ['spine', 'hips'])],
    cap=[(.6, 2.8, 'Knie *unter der Hüfte*', 'c'), (3, 5, '*Rechter* Arm · *linkes* Bein', 'g'), (5, 7.5, '*2 Sek.* halten', 'g'), (7.5, 11.3, 'Dann *linker* Arm · *rechtes* Bein', 'c'),
         (11.6, 14.9, '*Hohlkreuz* · Becken dreht auf', 'r'), (15.2, 18.5, 'Glas Wasser auf dem Rücken: *nichts kippt*', 'g')],
    line=[(4.6, 6.4, ['handR', 'neck', 'P', 'ankleL'], 'g', None, 0, 0), (16.6, 18.4, ['handR', 'neck', 'P', 'ankleL'], 'g', None, 0, 0)], x=[(13.2, 14.8, 'P', 60, -250)],
    kap=['Auf alle viere. Hände unter den Schultern, Knie unter der Hüfte.', 'Rechten Arm nach vorn, linkes Bein nach hinten. 2 Sek. halten, zurück, dann die andere Seite.',
         'Kein Hohlkreuz, das Becken darf nicht aufdrehen.', 'Stell dir ein Glas Wasser auf dem Rücken vor. Es darf nicht umkippen.'])


# ---------- B7 Große Zehe gegen das Band ----------
def b7():
    o = S(sitz, up=(0, -.30, 1), B1R=32, wR=(-.12, -.44, .60), eR=(-1, .6, 0), hR=(0, -.5, -1), pR=(1, 0, 0)); d = S(o, B1R=0); f = S(o, bR=16, B1R=-22, B2R=-30, B3R=-30, B4R=-30, B5R=-30)

    def fr(s, st, J, c):
        R = J['RtR']; g = J['ballR'] + R @ (Matrix.Rotation(math.radians(-st.get('B1R', 0)), 3, 'X') @ V((0, -.034, 0))) + R @ V((.030, .010, 0)); ha = J['handR']; u = V((.012, 0, 0))
        set_band(c['b'], ring_pts(g, (0, 1, .2), .021)); set_band(c['s'], [g + V((.018, 0, .012)), ha + u, ha - u, g + V((-.018, 0, .012))])
    return dict(sec=18, toes5=True, title=('Große Zehe', 'gegen das Band'), ph=(11, 14.6), look=[1.5, 3.4, 5.5, 8.3, 12.8, 16.8], setup=lambda c: (chair(0, .06), c.update(b=band(25, .0045), s=band(4, .0045))), frame=fr,
        keys=[(0, o), (3.2, o), (4, d), (7, d), (8, o), (8.4, o), (9.1, d), (10.2, d), (11, o), (11.8, o), (12.5, f), (13.9, f), (14.6, o), (15.2, o), (15.9, d), (18, d)],
        cams=[(0, (-1.5, -2.2, 1.2), (-.02, -.15, .52), 34), (2.4, (-1.2, -1.9, 1.0), (-.03, -.2, .45), 34), (3.2, (.30, -1.15, .42), (-.07, -.50, .10), 37), (18, (.28, -1.13, .40), (-.07, -.50, .10), 37)],
        err=[(12.1, 14.2, ['foot.R', 'toes.R'])],
        cap=[(.6, 2.8, 'Band um die *große Zehe* · Hand hält', 'c'), (3, 5, 'Nur die große Zehe *runterdrücken*', 'g'), (5, 7.2, '*3 Sek.* halten', 'g'), (7.2, 10.7, 'Langsam *locker* lassen', 'c'),
             (11, 14.3, 'Der *ganze Fuß* drückt mit', 'r'), (14.6, 18, 'Ferse und andere Zehen *ruhig*', 'g')],
        arrow=[(3.4, 5, 'ballR', 'g', 90, -130, 0, 110, 0)], x=[(12.8, 14.2, 'ankleR', -250, -20)],
        kap=['Auf einen Stuhl setzen, Fuß flach. Band-Schlaufe um die große Zehe, das andere Ende hältst du in der Hand.', 'Nur die große Zehe nach unten gegen das Band drücken. 3 Sek. halten, langsam locker lassen.',
             'Nicht mit dem ganzen Fuß drücken.', 'Hand, Ferse und die anderen Zehen bleiben ruhig. Satz fertig, dann der andere Fuß.'])
EX['b7'] = b7()
