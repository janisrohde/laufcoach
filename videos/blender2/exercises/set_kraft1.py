"""Kraft A + B1/B3: Wandsitz, Buch, Seitschritte, Ruhig stehen, Einbeinstand, Waage"""
from fig import *
EX = {}

# ---------- A3 Wandsitz ----------
def ws(z): return S(P=(0, -.125, z), aLR=(.11, -.56, .085), up=(0, .02, 1), cLR=(.07, .10, -.50))
EX['a3w'] = dict(zoom=1.15, sec=17, title=('Wandsitz', 'halb gebeugt'), ph=(10.5, 13.8), look=[1.5, 5, 8, 12.5, 15.5],
    setup=lambda c: wall_y(0),
    keys=[(0, ws(.79)), (3, ws(.79)), (5, ws(.585)), (10.2, ws(.585)), (11.4, ws(.36)), (13, ws(.36)), (14, ws(.585)), (17, ws(.585))],
    cams=[(0, (2.9, -2.4, 1.3), (0, -.2, .78), 34), (3, (2.9, -1.2, 1.05), (0, -.25, .66), 34), (17, (2.8, -1.1, 1.0), (0, -.25, .66), 34)],
    err=[(11, 13.4, ['thigh.L', 'thigh.R', 'shin.L', 'shin.R'])],
    cap=[(.6, 2.8, 'Füße *2 Schuhlängen* vor die Wand', 'c'), (3, 5.2, 'An der Wand *runterrutschen*', 'g'), (5.2, 7.8, 'Knie *gerade noch über den Zehen*', 'g'), (7.8, 10.2, 'Still halten · *ruhig atmen*', 'c'),
         (10.5, 13.5, '*Zu tief* · belastet die Knie', 'r'), (13.8, 17, 'Wie auf einem *Barhocker*', 'g')],
    line=[(5.6, 7.8, ['hipL', 'kneeL', 'ankleL'], 'g', None, 0, 0)], arrow=[(3.2, 5, 'hipL', 'g', 160, -60, 0, 150, 0)], x=[(11.7, 13.4, 'kneeL', -60, -260)],
    kap=['Rücken an die Wand, Füße hüftbreit, etwa 2 Schuhlängen davor.', 'Runterrutschen, bis du die Knie gerade noch über den Zehen siehst. Still halten, ruhig atmen.',
         'Nicht zu tief gehen. Halb gebeugt reicht.', 'Wie auf einem Barhocker sitzen, der Rücken bleibt an der Wand.'])

# ---------- Runtertippen vom Buch ----------
def buch(h, hantel=False):
    bz = .085 + h
    def st(d, inn=0):
        k = (.75 * inn - .05, -1, 0)
        s = S(P=(-.075, .02 + .07 * d, .925 + h - .012 - (h + .035) * d * 1.0), up=(0, -.22 * d, 1), hup=(0, 0, 1), aR=(-.10, .015, bz), kR=k, fR=(-.04, -1, 0),
              aL=(.10, -.14 - .12 * d, .14 + h * .7 - (.055 + h * .7) * d), bL=-18, kL=(0, -1, 0), fL=(0, -1, 0), wL=(.50, -.10, 1.12 - .05 * d), eL=(.3, .6, -1), hL=(0, -.3, 1), pL=(1, 0, 0))
        return s
    o, u = st(0), st(1)
    return dict(sec=19, title=('Runtertippen', 'vom Buch'), ph=(12.2, 16), look=[1.5, 3.5, 6.2, 10, 14.2, 18],
        setup=lambda c: (box((-.11, -.02, h / 2), (.24, .34, h), '#E9EEF5'), wall_x(.60)),
        keys=[(0, o), (3.2, o), (6.2, u), (6.5, u), (7.6, o), (8, o), (10.6, u), (10.9, u), (11.8, o), (12.4, o), (14, st(.95, 1)), (15.2, st(.95, 1)), (15.8, o), (16.2, o), (18.2, u), (19, st(.6))],
        cams=[(0, (-1.5, -2.6, 1.35), (0, 0, .78), 34), (2.8, (-1.9, -2.1, 1.1), (-.02, -.05, .62), 36), (12, (-1.9, -2.1, 1.1), (-.02, -.05, .62), 36), (12.6, (-.5, -2.7, 1.0), (-.02, -.05, .58), 38), (15.6, (-.5, -2.7, 1.0), (-.02, -.05, .58), 38), (16.2, (-1.9, -2.1, 1.1), (-.02, -.05, .62), 36), (19, (-1.9, -2.1, 1.1), (-.02, -.05, .62), 36)],
        err=[(13, 15.4, ['thigh.R', 'shin.R'])],
        cap=[(.6, 2.8, 'Ein Fuß aufs *Buch* · Hand an die Wand', 'c'), (3, 6.1, 'Langsam *3 Sek. runter*', 'g'), (6.1, 8, 'Ferse *tippt kurz* auf', 'g'), (8, 11.9, 'Knie zeigt zum *2. Zeh*', 'c'),
             (12.2, 15.7, 'Knie fällt *nach innen*', 'r'), (16, 19, '3 Sek. runter · *antippen*', 'g')],
        ring=[(5.9, 7.2, 'heelL', 'g', 'NUR ANTIPPEN', -120, -150, 40)], line=[(8.6, 11.6, ['hipR', 'kneeR', 'ballR'], 'g', None, 0, 0)],
        arrow=[(13.2, 15, 'kneeR', 'r', -120, 0, 130, 0, -20)], x=[(13.8, 15.4, 'kneeR', 250, -150)],
        kap=['Seitlich neben die Wand. Ein Fuß steht ganz auf dem Buch, das andere Bein hängt vorn in der Luft.', 'Standbein in 3 Sek. beugen, mit der Ferse kurz vorn antippen, wieder hochdrücken.',
             'Das Knie vom Standbein darf nicht nach innen fallen.', 'Knie zeigt zum zweiten Zeh, Becken bleibt gerade. Alle Wdh., dann Bein wechseln.'])
EX['a3b'] = buch(.10)

# ---------- A5 Seitschritte ----------
def a5():
    W0, W1 = .13, .25
    def st(xr, xl, zr=0, zl=0, duck=0):
        return S(P=((xr + xl) / 2, .07, .845), up=(0, -.30, 1), hup=(0, 0, 1), aR=(xr, .015, .085 + zr), aL=(xl, .015, .085 + zl), fR=(-duck, -1, 0), fL=(duck, -1, 0), kR=(.75 * duck, -1, 0), kL=(-.75 * duck, -1, 0), cLR=(.10, .30, -.28), oLR=(.8, -.6, -.3))
    K = [(0, st(-W0 + .22, W0 + .22)), (3.2, st(-W0 + .22, W0 + .22))]; t = 3.2; c = .22
    def seq(n, sgn, duck=0, dt=.55):
        nonlocal t, c
        for _ in range(n):
            s = .22 * sgn
            lead, trail = (('r', 'l') if sgn < 0 else ('l', 'r'))
            xr, xl = c - W0, c + W0
            a = (xr + s * .5, xl) if lead == 'r' else (xr, xl + s * .5); K.append((t + dt / 2, st(*a, zr=.05 * (lead == 'r'), zl=.05 * (lead == 'l'), duck=duck)))
            a = (xr + s, xl) if lead == 'r' else (xr, xl + s); K.append((t + dt, st(*a, duck=duck)))
            xr, xl = a; a = (xr, xl + s * .5) if lead == 'r' else (xr + s * .5, xl); K.append((t + dt * 1.6, st(*a, zr=.04 * (lead != 'r'), zl=.04 * (lead != 'l'), duck=duck)))
            c += s; K.append((t + dt * 2.1, st(c - W0, c + W0, duck=duck))); t += dt * 2.2
    seq(3, -1); t += .2; seq(3, 1, dt=.5); t = 11.0; K.append((t, st(c - W0, c + W0))); K.append((11.8, st(c - W0, c + W0, duck=.75))); t = 12; seq(2, -1, .75, .6); K.append((t + .5, st(c - W0, c + W0))); t += .8; seq(2, 1, dt=.5); return K
def a5f(sec, st, J, c):
    P = [J['ankle' + q] + (J['knee' + q] - J['ankle' + q]).normalized() * .09 for q in 'RL']
    set_band(c['b'], loop2(P[0], .046, P[1], .046, (0, 0, 1)))
EX['a5'] = dict(zoom=1.15, sec=18, title=('Seitschritte', 'mit Band'), ph=(11, 15.1), look=[1.5, 3.8, 5, 8, 13.4, 17], setup=lambda c: c.update(b=band(27, .011)), frame=a5f, keys=a5(),
    cams=[(0, (.5, -3.1, 1.2), (0, 0, .78), 36), (3, (.35, -2.9, .85), (0, 0, .66), 36), (18, (.35, -2.9, .85), (0, 0, .66), 36)],
    err=[(11.6, 14.6, ['thigh.L', 'thigh.R', 'foot.L', 'foot.R', 'shin.L', 'shin.R'])],
    cap=[(.6, 2.8, 'Band *über die Knöchel*', 'c'), (3, 5.2, 'Schritt *zur Seite*', 'g'), (5.2, 7.4, 'Band bleibt *gespannt*', 'g'), (7.4, 10.7, 'Fußspitzen *nach vorn* wie Schienen', 'c'), (11, 14.8, 'Füße *wie eine Ente* · Knie fallen rein', 'r'), (15.1, 18, 'Füße gerade · *Band auf Zug*', 'g')],
    ring=[(1.2, 2.8, 'ankleL', 'g', 'BAND HIER', 130, -130, 46), (8.2, 10.4, 'seiteL', 'g', 'HIER BRENNT ES', 130, -120, 50)], x=[(12.6, 14.6, 'bauch', 260, -60)],
    kap=['Kleines Band knapp über die Knöchel. Füße hüftbreit, Knie leicht beugen, Po etwas nach hinten.', 'Schritt zur Seite, anderen Fuß nur so weit nachziehen, dass das Band gespannt bleibt. Erst rechts, dann zurück.',
         'Fußspitzen nicht nach außen drehen, Knie nicht nach innen fallen lassen.', 'Füße zeigen nach vorn, Knie über den Füßen. Es brennt außen an der Hüfte.'])

# ---------- A8 / B8 Ruhig stehen ----------
A = S(P=(0, 0, .918)); F = S(P=(0, .09, .905), up=(0, -.42, 1), cup=(0, .22, 1), hup=(0, 0, 1))
EX['a8'] = dict(zoom=1.28, sec=17, title=('Ruhig stehen', '2 Minuten'), ph=(11, 14.2), look=[1.5, 4, 7, 9.5, 12.8, 16],
    keys=[(0, A), (11, A), (12, F), (13.6, F), (14.5, A), (17, A)], mod=lambda s, st: S(st, P=(st['P'][0] + .004 * math.sin(s * 1.3), st['P'][1] + .003 * math.sin(s * 1.7), st['P'][2])),
    cams=[(0, (1.6, -2.9, 1.3), (0, 0, .82), 33), (3, (1.6, -2.9, 1.1), (0, 0, .80), 33), (10.6, (2.1, -2.5, 1.1), (0, 0, .8), 33), (11.4, (3.2, -.5, 1.05), (0, 0, .8), 33), (17, (3.2, -.5, 1.05), (0, 0, .8), 33)],
    err=[(11.6, 13.8, ['hips', 'spine'])],
    cap=[(.6, 2.8, 'Barfuß · Füße *hüftbreit*', 'c'), (3, 5.2, 'Auf *beide Füße*', 'g'), (5.2, 7.6, 'Knie *locker* · nicht durchdrücken', 'g'), (7.6, 10.7, 'Kopf lang · Schultern *hängen*', 'c'), (11, 13.9, 'Po raus · *Hohlkreuz*', 'r'), (14.2, 17, 'Wie an einem *Faden* nach oben', 'g')],
    ring=[(3.4, 5.1, 'midR', 'g', None, 0, 0, 50), (3.4, 5.1, 'midL', 'g', None, 0, 0, 50), (5.5, 7.4, 'kneeL', 'g', 'LOCKER', 180, -60, 50), (12, 13.8, 'kreuz', 'r', None, 0, 0, 60)],
    arrow=[(8, 10.5, 'head', 'g', 0, -70, 0, -90, 0), (14.6, 16.8, 'head', 'g', 0, -70, 0, -80, 0)], x=[(12.3, 13.8, 'chest', -240, -60)],
    kap=['Barfuß hinstellen, Füße hüftbreit.', 'Auf *beide Füße*', 'Nicht den Po rausschieben und ins Hohlkreuz gehen.', 'Kopf lang, wie an einem Faden nach oben gezogen. Der Bauch bleibt weich.'])

# ---------- B1 Auf einem Bein stehen (neu, Wand verdeckte die Figur) ----------
wl = dict(wL=(.50, -.06, 1.16), eL=(.4, .6, -1), hL=(0, -.3, 1), pL=(1, 0, 0))
b1a = S(P=(0, 0, .922), **wl); b1b = S(P=(-.075, 0, .918), aR=(-.095, .015, .085), aL=(.10, -.10, .36), fL=(0, -1, -.35), nL=(0, -.35, 1), **wl)
b1f = S(b1b, P=(-.165, 0, .90), up=(-.20, 0, 1), cup=(.10, 0, 1), hup=(0, 0, 1))
EX['b1'] = dict(zoom=1.15, sec=18, title=('Auf einem Bein', 'stehen'), ph=(11.9, 15.4), look=[1.5, 4.5, 7, 9.5, 13.5, 17], toes5=True,
    setup=lambda c: wall_x(.60), keys=[(0, b1a), (2.8, b1a), (3.8, b1b), (12, b1b), (13, b1f), (14.8, b1f), (15.6, b1b), (18, b1b)],
    mod=lambda s, st: S(st, P=(st['P'][0] + .004 * math.sin(s * 2.1), st['P'][1], st['P'][2]), B1R=-3 if 5.6 < s < 8.2 else 0),
    cams=[(0, (-.9, -3.1, 1.25), (.05, 0, .84), 34), (3, (-.9, -2.9, 1.1), (.0, 0, .78), 34), (5.2, (-.9, -2.9, 1.1), (.0, 0, .78), 34), (5.9, (.25, -.95, .55), (-.09, -.08, .10), 36), (7.9, (.25, -.95, .55), (-.09, -.08, .10), 36), (8.7, (-.5, -3.0, 1.1), (0, 0, .78), 34), (18, (-.5, -3.0, 1.1), (0, 0, .78), 34)],
    err=[(12.4, 15, ['hips', 'thigh.R'])],
    cap=[(.6, 2.8, 'Barfuß neben die *Wand*', 'c'), (3, 5.5, 'Anderes Knie *leicht* hoch', 'g'), (5.5, 8.2, 'Große Zehe *in den Boden*', 'g'), (8.2, 11.6, 'Still halten · *nichts kippt*', 'c'), (11.9, 15.1, 'Hüfte schiebt *zur Seite raus*', 'r'), (15.4, 18, 'Hüfte *über dem Fuß*', 'g')],
    ring=[(6.1, 7.8, 'zeh', 'g', 'ZEHEN BLEIBEN LANG', 0, -200, 70)], anchors={'zeh': lambda J: J['ballR'] + V((.03, -.03, 0))},
    line=[(8.9, 11.4, ['hipR', 'hipL'], 'g', 'BECKEN WIE EIN TABLETT', 0, -110), (12.9, 15, ['hipR', 'hipL'], 'r', None, 0, 0)], arrow=[(12.5, 14.8, 'seiteR', 'r', 30, 0, -140, 0, 0)], x=[(13.3, 15, 'chest', -230, 0)],
    kap=['Neben die Wand stellen, Finger an die Wand, anderes Knie leicht hoch.', 'Kurzer Fuß: Zehen bleiben lang, große Zehe drückt leicht in den Boden. Still halten.', 'Die Hüfte vom Standbein darf nicht zur Seite rausschieben.', 'Hüfte über dem Fuß, Becken gerade wie ein Tablett.'])

# ---------- B3 Waage ----------
def waage(h, auf=0, hantel=False):
    a = math.radians(78 * h); up = (0, -math.sin(a), math.cos(a)); fr = (-.85 * auf, -math.cos(a), -math.sin(a))
    P = (.07, .015 + .10 * h, .915 - .03 * h)
    s = S(P=P, up=up, fr=fr, cfr=(-.35 * auf, -math.cos(a), -math.sin(a)), hup=(0, -math.sin(a * .85), math.cos(a * .85)), hfr=(0, -math.cos(a * .85), -math.sin(a * .85)), aL=(.095, .015, .085), kL=(-.05, -1, 0), lR=(.0, -.03 * h, .83 - .03 * (1 - h)))
    if h < .05 and not auf: s = S(s, lR=(0, .04, .80))
    if hantel:
        s = hang(s, 'R', .525); s = hang(s, 'L', .525)
    else: s = S(hang(s, 'R', .525), wL=(.46, -.12 - .22 * h, 1.12 - .12 * h), eL=(.4, .6, -1), hL=(0, -.4, 1), pL=(1, 0, 0))
    for q in 'LR': s = S(s, **{'e' + q: (0, 1, 0)}) if q == 'R' or hantel else s
    return s
def b3(hantel, kg=''):
    o, u, f = waage(0, 0, hantel), waage(1, 0, hantel), waage(.95, 1, hantel)
    mid = waage(.5, 0, hantel)
    def seq(t, d, hold, r): return [(t, o), (t + d / 2, mid), (t + d, u), (t + d + hold, u), (t + d + hold + r / 2, mid), (t + d + hold + r, o)]
    ex = dict(zoom=1.2, sec=19, title=('Waage', 'mit Hantel') if hantel else ('Waage', 'auf einem Bein'), ph=(11.8, 15.6), look=[1.5, 4.4, 6, 10, 13.8, 18],
        keys=[(0, o)] + seq(3.2, 2, .6, 1.6) + seq(7.6, 1.8, .5, 1.5) + [(12, o), (12.6, mid), (13.4, f), (14.9, f), (15.6, mid), (16, mid), (17.2, u), (18, u), (19, mid)],
        cams=[(0, (-2.6, -2.2, 1.3), (0, 0, .82), 33), (2.9, (-3.1, -.5, 1.1), (0, .02, .76), 32), (12, (-3.1, -.5, 1.1), (0, .02, .76), 32), (13, (-2.6, 1.6, 1.25), (0, .05, .76), 32), (15.1, (-2.6, 1.6, 1.25), (0, .05, .76), 32), (16, (-3.1, -.5, 1.1), (0, .02, .76), 32), (19, (-3.1, -.5, 1.1), (0, .02, .76), 32)],
        err=[(13, 15.2, ['hips', 'thigh.R'])],
        cap=[(.6, 2.8, 'Hantel *gegenüber* vom Standbein' if hantel else 'Auf ein Bein · *Finger an die Wand*', 'c'), (3, 5.2, 'Oberkörper *vor* · Bein *zurück*', 'g'), (5.2, 7.4, 'Rücken gerade wie ein *Brett*', 'g'),
             (7.4, 9.6, 'Hantel hängt *gerade runter*' if hantel else 'Zehen zeigen *zum Boden*', 'c'), (9.6, 11.5, 'Hoch mit dem *Po*', 'g'), (11.8, 15.3, 'Hüfte dreht *nach oben auf*', 'r'), (15.6, 19, 'Eine Linie: *Kopf bis Ferse*', 'g')],
        line=[(5.2, 6.2, ['neck', 'P', 'kneeR', 'ankleR'], 'g', None, 0, 0), (17.1, 18.4, ['neck', 'P', 'kneeR', 'ankleR'], 'g', None, 0, 0)], arrow=[(13.3, 15, 'hipR', 'r', 110, 30, 0, -130, 40)], x=[(13.8, 15.2, 'chest', -10, -230)],
        kap=['Frei auf ein Bein stellen. Stehst du links, ist die Hantel rechts.' if hantel else 'Seitlich neben die Wand, auf ein Bein, Fingerspitzen an die Wand.',
             'Oberkörper langsam nach vorn kippen, freies Bein gerade nach hinten.' + (' Die Hantel hängt gerade runter.' if hantel else ' Dann mit dem Po wieder hoch.'),
             'Die Hüfte vom freien Bein darf nicht nach oben aufdrehen.', 'Rücken wie ein Brett, Zehen vom freien Bein zeigen zum Boden. Nur so weit, wie es ruhig geht.'])
    if hantel:
        ex['setup'] = lambda c: c.update(d=dumbbell()); ex['frame'] = lambda s, st, J, c: set_db(c['d'], J['handR'], (0, 1, 0))
    else: ex['setup'] = lambda c: wall_x(.56)
    return ex
EX['b3'] = b3(False); EX['b3h'] = b3(True)
