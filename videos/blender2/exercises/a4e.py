"""A4 Variante ab Woche 5: Brücke auf einem Bein (plan.json).
Start: Rückenlage, ein Fuß aufgestellt, anderes Bein gestreckt in der Luft, beide Knie auf gleicher Höhe.
Schritte: mit dem aufgestellten Fuß Becken hoch -> Linie Knie-Hüfte-Schultern -> 2 s halten -> langsam ablegen.
Achten: beide Hüften gleich hoch wie ein Brett. Fehler: Becken kippt zur Seite vom freien Bein."""
import bpy
import base
import a4

SECONDS = 21.0
# (sekunde, hoehe, kippen)
PLAN = [
    (0.0, 0, 0), (3.6, 0, 0), (4.8, 1, 0), (6.8, 1, 0), (8.8, 0, 0),
    (9.2, 0, 0), (10.2, 1, 0), (11.2, 1, 0), (12.4, 0, 0),
    (13.4, 0, 0), (14.4, 0.9, 0), (14.9, 0.9, 1), (16.0, 0.9, 1), (16.6, 0, 0),
    (17.2, 0, 0), (18.2, 1, 0), (19.4, 1, 0), (20.5, 0, 0), (21.0, 0, 0),
]
TILT_DEG = 17.0
a4.PLAN = [(p[0], p[1], 0) for p in PLAN]


def pose_fn(sec, rig=None):
    a, b, t = base.sample([(p[0], p[1:]) for p in PLAN], sec)
    tilt = base.lerp(a[1], b[1], t)
    bones, root = a4.pose_fn(sec, rig)
    th = bones['thigh.L'][0]
    # rechtes Bein (frei) gestreckt in der Luft, Knie auf gleicher Hoehe
    bones['thigh.R'] = (th, 0, 2)
    bones['shin.R'] = (0, 0, 0)
    bones['foot.R'] = (24, 0, 0)
    # Fehler: Becken kippt zur Seite vom freien Bein (Drehung um Koerperlaengsachse)
    bones['hips'] = (0, -TILT_DEG * tilt, 0)
    bones['spine'] = (0, TILT_DEG * 0.7 * tilt, 0)
    return bones, root


KEYS = None
CAMS = [
    (0.0, (2.35, -0.55, 1.20), (0.0, -0.05, 0.25), 32),
    (2.6, (2.10, -0.45, 1.05), (0.0, -0.05, 0.25), 34),
    (3.2, (2.15, 0.02, 1.05), (0.0, 0.05, 0.28), 30),
    (12.6, (2.15, 0.02, 1.05), (0.0, 0.05, 0.28), 30),
    (13.2, (0.45, -1.35, 1.95), (0.0, 0.10, 0.28), 32),
    (16.4, (0.45, -1.35, 1.95), (0.0, 0.10, 0.28), 32),
    (17.0, (2.15, 0.02, 1.05), (0.0, 0.05, 0.28), 30),
    (21.0, (2.1, 0.03, 1.03), (0.0, 0.05, 0.28), 31),
]
FEHLER_ZEIT = [(14.6, 16.2, ['hips'])]
ANKER = dict(a4.ANKER)
ANKER.update({
    'huefte_l': ('thigh.L', (0, 0, 0)),
    'huefte_r': ('thigh.R', (0, 0, 0)),
    'fuss_frei': ('foot.R', (0, 0.05, 0)),
    'knie_frei': ('shin.R', (0, 0, 0)),
})
setup = a4.setup
