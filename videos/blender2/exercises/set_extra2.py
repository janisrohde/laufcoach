"""Extra-Übungen Hüfte, Knie, Schulter"""
from fig import *
EX = {}


def std(id, titel, kap, cap, keys, cams, f, n, sec, **k): EX[id] = dict(sec=sec, title=titel, ph=(f, n), keys=keys, cams=cams, cap=cap, kap=kap, **k)


VK = ((-2.6, -.25, 1.15), (0, .12, .22), 40)     # von vorn auf die Seitlage
Z = .145
# Seitlage links: Kopf -Y, Bauch zur Kamera (-X)
def seitlage(roll=0):
    P = (0, .0, Z + .01)
    s = S(P=P, up=(0, -1, .05), fr=(-1, 0, roll), hup=(0, -1, .12), hfr=(-1, 0, roll * .3), cfr=(-1, 0, roll * .7), wL=(-.02, -.98, .07), eL=(-1, -.2, .2), hL=(0, -1, 0), pL=(0, 0, -1))
    return s


def hand_huefte(s):
    J = solve(s)[1]; return S(s, wR=tuple(J['hipR'] + V((-.10, -.07, .055))), eR=(.2, -.3, 1), hR=(.4, 1, .3), pR=(.6, 0, -1))


# ---------- Muschel ----------
def mu(auf, roll=0):
    s = seitlage(roll); hR = solve(s)[1]['hipR']; ay = hR.y + .56
    z = .6 * auf
    s = S(s, aL=(.02, ay, .055), aR=(.02, ay, .145), kL=(-1, .2, 0), kR=(-1, .2, z), fL=(-.75, .6, 0), fR=(-.75, .6, .1), nL=(-.6, -.75, 0), nR=(-.6, -.75, .1))
    return hand_huefte(s)


m0, m1, mf = mu(0), mu(1), mu(1.9, 1.0)
std('xh1', ('Muschel', 'in Seitlage'), ['Auf die linke Seite legen, Kopf auf den Arm. Beide Knie beugen, Füße hinter dem Po. Hand auf die Hüfte.', 'Füße bleiben zusammen. Nur das obere Knie etwa eine Faust weit heben, 1 Sek. halten, in 2 Sek. schließen.', 'Das Becken darf nicht nach hinten kippen.', 'Die Hand auf der Hüfte spürt keine Bewegung. Es brennt hinten seitlich am Po. Dann andere Seite.'],
    [(.6, 2.8, 'Knie auf Knie · *Fuß auf Fuß*', 'c'), (3, 4.8, 'Nur das *obere Knie* hoch', 'g'), (4.8, 6, 'Oben *1 Sek.*', 'g'), (6, 8, 'In *2 Sek.* schließen', 'c'), (8, 11, 'Füße wie *zusammengeklebt*', 'g'), (11.3, 14.6, 'Becken *kippt nach hinten*', 'r'), (14.9, 18.5, 'Becken *bleibt still*', 'g')],
    [(0, m0), (3.2, m0), (4.4, m1), (5.4, m1), (7.4, m0), (7.8, m0), (8.8, m1), (9.6, m1), (11.2, m0), (11.9, m0), (12.9, mf), (14.2, mf), (15, m0), (16, m1), (16.8, m1), (18.5, m0)],
    [(0, (-2.3, -1.0, 1.5), (0, .05, .2), 38), (2.8, *VK), (18.5, *VK)], 11.3, 14.9, 18.5, look=[1.5, 4.8, 9, 13.5, 17], setup=lambda c: mat_(-.15, 2.1, .95, .1), err=[(12.3, 14.5, ['hips', 'spine'])],
    arrow=[(3.4, 5.4, 'kneeR', 'g', -40, -40, 0, -130, 0), (12.5, 14.4, 'hipR', 'r', -30, -60, 130, -60, -50)], ring=[(8.3, 10.8, 'ankleR', 'g', 'BLEIBT ZUSAMMEN', 60, -230, 55)], x=[(13, 14.5, 'chest', 0, -230)])


# ---------- Bein heben in Seitlage ----------
def bh(hoch, roll=0):
    s = seitlage(roll); s = S(s, aL=(.16, .52, .055), kL=(-1, .1, 0), fL=(-.6, .8, 0), nL=(-.8, -.6, 0), lR=(-.10 + .46 * hoch, -.10, .82 - .10 * hoch), qR=-5, yR=0)
    return hand_huefte(s)


b0, b1, bf_ = bh(0), bh(1), bh(1.2, .95)
std('xk2', ('Bein heben', 'in Seitlage'), ['Auf die linke Seite legen, Kopf auf den Arm. Unteres Bein beugen, oberes strecken, ein kleines bisschen nach hinten.', 'Oberes Bein leicht nach hinten und hoch heben, 1 Sek. halten, in 3 Sek. ablegen.', 'Das Becken darf nicht nach hinten kippen.', 'Die Fußspitze zeigt nach vorn, nicht zur Decke. Dann andere Seite.'],
    [(.6, 2.8, 'Unteres Bein *krumm* · oberes *lang*', 'c'), (3, 5.2, 'Oberes Bein *nach hinten hoch*', 'g'), (5.2, 8.6, '*3 Sek.* langsam ablegen', 'g'), (8.6, 11, 'Fußspitze zeigt *nach vorn*', 'c'), (11.3, 14.6, 'Becken *kippt nach hinten*', 'r'), (14.9, 18.5, 'Becken *still* · Fuß nach vorn', 'g')],
    [(0, b0), (3.2, b0), (4.5, b1), (5.4, b1), (8.4, b0), (9.4, b1), (10, b1), (11.2, b0), (11.9, b0), (12.9, bf_), (14.2, bf_), (15, b0), (16, b1), (16.6, b1), (18.5, b0)],
    [(0, (-2.3, -1.0, 1.5), (0, .2, .25), 36), (2.8, (-2.7, -.15, 1.15), (0, .12, .28), 36), (18.5, (-2.7, -.15, 1.15), (0, .12, .28), 36)], 11.3, 14.9, 18.5, look=[1.5, 5, 9.8, 13.5, 16.4], setup=lambda c: mat_(0, 2.3, .95, .1), err=[(12.3, 14.5, ['hips', 'spine'])],
    arrow=[(3.4, 5.2, 'ankleR', 'g', 40, -20, 0, -150, 0), (12.5, 14.4, 'hipR', 'r', -30, -60, 130, -60, -50)], ring=[(9.2, 10.9, 'toeR', 'g', None, 0, 0, 50)], x=[(13, 14.5, 'chest', 0, -230)])


# ---------- Seitstütz mit Knie auf dem Stuhl ----------
def ss(h):
    hz = .17 + .31 * h; P = V((0, .06, hz)); cz = .51; dy = -math.sqrt(.42 ** 2 - (cz - hz) ** 2); u = V((0, dy, cz - hz)).normalized()
    s = S(P=tuple(P), up=tuple(u), fr=(-1, 0, 0), hup=(0, -1, .25), aR=(.06, .86, .50), kR=(-1, 0, .1), fR=(-1, .1, 0), nR=(0, -1, .1), aL=(.22, .50 - .04 * h, .06), kL=(-1, .1, -.5), fL=(-.4, 1, 0), nL=(-1, -.4, 0))
    J = solve(s)[1]; e = J['shL']
    return S(s, wL=(-.17, e.y - .17, .045), eL=(.25, 0, -1), hL=(-1, -1, 0), pL=(0, 0, -1), wR=tuple(J['hipR'] + V((-.08, -.06, .09))), eR=(.5, 0, 1), hR=(-.2, 1, -.3))


s0, s1, sf = ss(0), ss(1), ss(.45)
std('xh2', ('Seitstütz', 'Knie auf dem Stuhl'), ['Seitlich neben einen Stuhl legen. Linker Ellbogen unter der Schulter, Innenseite vom rechten Knie auf der Sitzfläche. Linkes Bein liegt gebeugt am Boden.', 'Hüfte hochdrücken, bis Kopf, Hüfte und Knie eine Linie sind. Halten, bis der Timer piept.', 'Die Hüfte darf nicht durchhängen.', 'Gerade Linie halten, weiteratmen, langsam ablegen. Dann andere Seite.'],
    [(.6, 2.8, 'Oberes Knie *auf den Stuhl*', 'c'), (3, 5, 'Hüfte *hochdrücken*', 'g'), (5, 8, '*15 Sek.* halten · atmen', 'g'), (8, 10.7, 'Kopf, Hüfte, Knie: *eine Linie*', 'c'), (11, 14.3, 'Hüfte *hängt durch*', 'r'), (14.6, 18, 'Hüfte *oben halten*', 'g')],
    [(0, s0), (3, s0), (4.3, s1), (11.5, s1), (12.5, sf), (13.9, sf), (14.9, s1), (18, s1)],
    [(0, (-2.5, -1.2, 1.5), (0, .1, .38), 36), (2.9, (-2.8, -.2, 1.15), (0, .08, .38), 36), (18, (-2.8, -.2, 1.15), (0, .08, .38), 36)], 11, 14.6, 18, look=[1.5, 6, 13.2, 17], setup=lambda c: (mat_(-.2, 1.9, .95), stuhl(.06, .66)), err=[(12, 14.2, ['hips', 'spine'])],
    arrow=[(3.2, 4.9, 'P', 'g', -120, 60, 0, -150, 0), (12.2, 14, 'P', 'r', -120, -90, 0, 150, 0)], line=[(5.4, 10.5, ['neck', 'P', 'kneeR'], 'g', None, 0, 0), (12.6, 14.2, ['neck', 'P', 'kneeR'], 'r', None, 0, 0)], x=[(13, 14.3, 'chest', 0, -250)])


def stuhl(x, y): chair(x, y, 0)


# ---------- Brücke mit Marschieren / Bauchatmung ----------
def bruecke(h, knie=None, hohl=0):
    """Rückenlage: Kopf +Y, Füße -Y; h 0..1"""
    sh = V((0, .46, .105)); pz = .125 + .215 * h; dy = math.sqrt(.46 ** 2 - (pz - .105) ** 2); P = V((0, sh.y - dy, pz)); u = (sh - P).normalized(); f = V((0, -u.z, u.y))
    s = S(P=tuple(P), up=tuple(u), fr=tuple(f), cup=(0, 1, -.30 * h), cfr=(0, .30 * h, 1), hup=(0, 1, .04), hfr=(0, 0, 1), aLR=(.10, -.40, .085), kLR=(0, 0, 1), fLR=(.05, -1, 0), wLR=(.30, .02, .04), hLR=(.1, -1, 0), pLR=(0, 0, -1), eLR=(1, .2, .2))
    if hohl: s = S(s, up=(0, 1, -.95), fr=(0, .95, 1), cup=(0, 1, .05), cfr=(0, -.05, 1), P=(0, P.y, pz + .015))
    if knie: hp = solve(s)[1]['hip' + knie]; s = S(s, **{'a' + knie: (hp.x, hp.y - .36, hp.z + .30), 'k' + knie: (0, .4, 1), 'f' + knie: (0, -.7, .5), 'n' + knie: (0, .5, .7)})
    return s


u, o, L, R = bruecke(0), bruecke(1), bruecke(1, 'L'), bruecke(1, 'R'); hf = bruecke(1, 'R', 1)
kip = S(R, fr=(.45, R['fr'][1], 1))
std('xh3', ('Brücke', 'mit Marschieren'), ['Auf den Rücken legen, Füße aufstellen, Becken hochheben.', 'Ein Knie anheben, Becken bleibt gerade. Fuß absetzen, dann das andere Knie. Ruhig weiteratmen.', 'Kein Hohlkreuz machen.', 'Das Becken kippt nicht zur Seite. Es bleibt oben, wie ein Tisch.'],
    [(.6, 2.8, 'Füße aufstellen · *Becken hoch*', 'c'), (3, 5.2, 'Ein *Knie* anheben', 'g'), (5.2, 8.2, 'Absetzen · dann das *andere*', 'g'), (8.2, 11, 'Becken bleibt *oben und gerade*', 'c'), (11.3, 14.6, 'Rücken im *Hohlkreuz*', 'r'), (14.9, 18.5, 'Po fest · *nichts kippt*', 'g')],
    [(0, u), (1, u), (2.2, o), (3, o), (3.9, R), (4.8, R), (5.6, o), (6.4, L), (7.3, L), (8.1, o), (8.8, R), (9.5, R), (10.2, o), (12, o), (12.9, hf), (14.2, hf), (15, o), (15.8, L), (16.6, L), (17.3, o), (18, R), (18.5, R)],
    [(0, (2.2, -1.3, 1.3), (0, .05, .28), 36), (3, (2.6, -.45, 1.0), (0, .05, .30), 36), (18.5, (2.6, -.45, 1.0), (0, .05, .30), 36)], 11.3, 14.9, 18.5, zoom=1.12, look=[.5, 2.6, 4.4, 7, 13.5], setup=lambda c: mat_(.05, 2.0, .8), err=[(12.3, 14.5, ['spine', 'hips'])],
    line=[(8.6, 10.8, ['neck', 'P', 'kneeL'], 'g', None, 0, 0)], arrow=[(3.2, 4.8, 'kneeR', 'g', -90, 0, 0, -130, 0)], ring=[(12.6, 14.4, 'kreuz', 'r', None, 0, 0, 65)], x=[(13.1, 14.5, 'chest', 100, -210)])

bl = S(u, wL=(.07, .16, .255), wR=(-.07, .13, .255), eLR=(1, .4, -.2), hL=(-1, -.1, 0), hR=(1, -.1, 0), pLR=(0, 0, -1), hLR=None) if False else S(u, wL=(.15, .17, .27), wR=(-.15, .17, .27), eLR=(1, .3, -.15), hL=(-1, -.35, -.12), hR=(1, -.35, -.12), pLR=(0, 0, -1))


def atem(s, st):
    x = (s - 3.2) % 7.0 if s > 3.2 else 6.9; e = ease(x / 3) if x < 3 else 1 - ease((x - 3) / 3.8)
    return S(st, BELLY=e, wL=(.15, .17, .27 + .030 * e), wR=(-.15, .17, .27 + .030 * e))


EX['fp44'] = dict(zoom=1.15, sec=17.2, belly=True, title=('Bauchatmung', '2 Minuten'), look=[1.5, 6.2, 9.8, 13.2], setup=lambda c: mat_(.05, 2.0, .8), mod=atem, keys=[(0, bl), (17.2, bl)],
    cams=[(0, (2.3, -1.2, 1.2), (0, .05, .24), 36), (3, (2.4, -.1, .85), (0, .10, .22), 40), (17.2, (2.4, -.1, .85), (0, .10, .22), 40)],
    teile=[(0, 'Aufbau', 'Auf den Rücken legen, Knie angewinkelt, Hände auf den Bauch.'), (3.2, 'Ein', 'Durch die Nase einatmen: Bauch und Seiten werden weit. Die Hände gehen hoch.'), (6.3, 'Aus', 'Langsam durch den Mund ausatmen. Der Bauch sinkt. Insgesamt 2 Minuten.')],
    cap=[(.6, 2.8, 'Hände *auf den Bauch*', 'c'), (3.2, 6.1, 'Durch die *Nase ein* · Bauch wird weit', 'g'), (6.3, 10, 'Langsam durch den *Mund aus*', 'c'), (10.2, 13.1, '*Ein* · Hände gehen hoch', 'g'), (13.3, 17.2, '*Aus* · länger als ein', 'c')],
    arrow=[(3.4, 6, 'bauch', 'g', 0, -90, 0, -110, 0), (6.6, 9.8, 'bauch', 'g', 0, -210, 0, 110, 0), (10.3, 13, 'bauch', 'g', 0, -90, 0, -110, 0), (13.6, 17, 'bauch', 'g', 0, -210, 0, 110, 0)])

# ---------- Schulter: Band auseinander, Arm nach außen ----------
VO = ((.9, -2.7, 1.45), (0, 0, 1.12), 44)
B = S(P=(0, 0, .922))


def bz(w, y, z=1.34): return S(B, wLR=(w, y, z), eLR=(.6, .5, -1), hLR=(.2, -1, 0), pLR=(0, 0, -1))


p0 = bz(.14, -.50); p1 = S(bz(.64, -.22), hLR=(1, -.5, 0), sLR=(0, -.03, 0)); pf = S(p1, P=(0, -.03, .918), up=(0, -.38, 1), cup=(0, .32, 1), wLR=(.62, -.10, 1.42))


def bandhand(s, st, J, c):
    a, b = J['handL'], J['handR']; m = (a + b) / 2; set_band(c['b'], [a, m, b])


std('xs1', ('Band', 'auseinanderziehen'), ['Gerade hinstellen, Band vor der Brust, Arme gestreckt.', 'Band bis zur Brust auseinanderziehen, Schulterblätter zusammen. Langsam zurück.', 'Kein Hohlkreuz machen.', 'Schultern bleiben unten, Bauch fest, Arme lang.'],
    [(.6, 2.8, 'Band *vor der Brust* · Arme lang', 'c'), (3, 5.2, '*Auseinanderziehen* bis zur Brust', 'g'), (5.2, 7.6, 'Langsam *zurück*', 'c'), (7.6, 10.7, 'Schultern bleiben *unten*', 'g'), (11, 14.3, 'Rücken im *Hohlkreuz*', 'r'), (14.6, 18, 'Schulterblätter *zusammen*', 'g')],
    [(0, p0), (3, p0), (4.3, p1), (5.2, p1), (7.4, p0), (7.8, p0), (9, p1), (9.8, p1), (11.4, p0), (12.5, pf), (13.9, pf), (14.8, p0), (16, p1), (16.8, p1), (18, p0)],
    [(0, *VO), (10.8, *VO), (11.8, (2.7, -.9, 1.3), (0, 0, 1.0), 40), (14.3, (2.7, -.9, 1.3), (0, 0, 1.0), 40), (15.2, *VO), (18, *VO)], 11, 14.6, 18, look=[1.5, 4.8, 13.2, 16.4], setup=lambda c: c.update(b=band(3, .012)), frame=bandhand, err=[(12, 14.2, ['spine', 'hips'])],
    arrow=[(3.2, 4.8, 'handL', 'g', 40, -70, 130, 0, 0), (3.2, 4.8, 'handR', 'g', -40, -70, -130, 0, 0)], x=[(12.8, 14.2, 'chest', -260, 60)])

q0 = S(B, cLR=(.0, .24, -.28), oLR=(.15, -1, -1), hLR=(0, -1, 0), pLR=(0, 0, 1)); q1 = S(q0, cLR=(.19, .155, -.28), oLR=(.0, -1, -1), hLR=(.85, -.6, 0), sLR=(0, -.03, 0))
qf = S(q0, cfr=(.75, -1, 0), hfr=(.2, -1, 0), cLR=(.10, .21, -.28)); qf.pop('hL'); qf.pop('hR'); qf = S(qf, hL=(.9, -.5, 0), hR=(.2, -1, 0))
VN = ((.7, -2.0, 1.45), (0, 0, 1.18), 44)
std('xs2', ('Arme nach außen', 'drehen mit Band'), ['Band mit beiden Händen halten, Handflächen nach oben. Ellbogen am Bauch, rechtwinklig gebeugt.', 'Beide Unterarme nach außen drehen, wie ein Scheibenwischer. 1 Sek. halten, langsam zurück.', 'Der Oberkörper darf nicht mitdrehen.', 'Die Ellbogen bleiben die ganze Zeit am Körper.'],
    [(.6, 2.8, 'Ellbogen *am Bauch* · Hände nach oben', 'c'), (3, 4.8, 'Unterarme *nach außen*', 'g'), (4.8, 6, '*1 Sek.* halten', 'g'), (6, 7.8, 'Langsam *zurück*', 'c'), (7.8, 10.7, 'Ellbogen *bleiben am Körper*', 'g'), (11, 14.3, 'Oberkörper *dreht mit*', 'r'), (14.6, 18, 'Wie ein *Scheibenwischer*', 'g')],
    [(0, q0), (3, q0), (4.2, q1), (5.4, q1), (7.4, q0), (7.8, q0), (9, q1), (9.8, q1), (11.4, q0), (12.5, qf), (13.9, qf), (14.8, q0), (16, q1), (16.8, q1), (18, q0)],
    [(0, (.9, -2.7, 1.45), (0, 0, 1.0), 40), (2.8, *VN), (18, *VN)], 11, 14.6, 18, look=[1.5, 4.8, 13.2, 16.4], setup=lambda c: c.update(b=band(3, .012)), frame=bandhand, err=[(12, 14.2, ['spine', 'chest'])],
    ring=[(8, 10.5, 'elbowL', 'g', None, 0, 0, 55), (8, 10.5, 'elbowR', 'g', None, 0, 0, 55)], arrow=[(3.2, 4.8, 'handL', 'g', 30, 70, 120, 0, 0), (3.2, 4.8, 'handR', 'g', -30, 70, -120, 0, 0)], x=[(12.8, 14.2, 'chest', -280, 40)])


# ---------- Y-T in Bauchlage ----------
def yt(w, z, kopf=0):
    s = S(P=(0, .10, .12), up=(0, -1, .02), fr=(0, 0, -1), cup=(0, -1, .02 + .35 * kopf), cfr=(0, -.35 * kopf, -1), hup=(0, -1, .02 + 1.0 * kopf), hfr=(0, -1.0 * kopf - .02, -1), aLR=(.10, .94, .075), nLR=(0, -.15, -1), fLR=(0, 1, -.15), kLR=(0, 0, -1))
    if w == 'Y': return S(s, wLR=(.42, -.80, z), hLR=(.4, -1, .05), pLR=(-1, -.3, 0), eLR=(1, 0, .2))
    return S(s, wLR=(.70, -.40, z), hLR=(1, -.1, .05), pLR=(0, -1, 0), eLR=(0, .2, 1))


y0, y1, t0, t1, yf = yt('Y', .05), yt('Y', .20), yt('T', .05), yt('T', .20), yt('Y', .30, 1)
std('xs3', ('Y und T', 'in Bauchlage'), ['Auf den Bauch legen, Stirn auf ein Handtuch, Daumen nach oben.', 'Arme als Y leicht vom Boden heben, 2 Sek. halten, ablegen. Dann als T heben und langsam ablegen.', 'Den Kopf nicht hochreißen.', 'Der Nacken bleibt lang, du schaust zum Boden. Y und T zusammen sind 1 Wiederholung.'],
    [(.6, 2.8, 'Stirn aufs *Handtuch* · Daumen hoch', 'c'), (3, 6.2, 'Arme als *Y* hoch · *2 Sek.*', 'g'), (6.2, 8, '*Ablegen*', 'c'), (8, 11, 'Arme als *T* hoch', 'g'), (11.3, 14.6, '*Kopf* hochreißen', 'r'), (14.9, 18.5, 'Nacken *lang* · Blick zum Boden', 'g')],
    [(0, y0), (3, y0), (4, y1), (6, y1), (6.9, y0), (7.9, t0), (8.8, t1), (10.4, t1), (11.2, t0), (12, y0), (12.8, yf), (14.2, yf), (15, y0), (15.8, y1), (17, y1), (18.5, y0)],
    [(0, (-1.7, -2.4, 1.7), (0, -.10, .12), 38), (18.5, (-1.5, -2.4, 1.8), (0, -.10, .12), 38)], 11.3, 14.9, 18.5, zoom=1.05, look=[1.5, 5, 9.5, 13.5, 16.5], setup=lambda c: (mat_(.1, 2.1, .85), box((0, -.60, .02), (.26, .18, .025), '#E9EEF5', .01)), err=[(12.4, 14.5, ['neck', 'head'])],
    x=[(13.1, 14.5, 'head', 0, -200)], arrow=[(3.3, 5, 'handR', 'g', -30, -30, 0, -110, 0), (3.3, 5, 'handL', 'g', 30, -30, 0, -110, 0)])
