"""A1 Pogo-Hüpfer (plan.json, Kraft A).
Start: gerade stehen, Füße hüftbreit, Knie fast gerade. Schritte: klein und schnell nur aus den Füßen (~3 cm),
Knie fast gerade wie ein Flummi, leise auf dem Vorfuß landen. Fehler: hoch springen und Knie tief beugen."""
import math
import base, stand

SECONDS = 18.0
HZ = 2.6


def phase(sec):
    """Hoehe 0..1, Knie 0..1 (Fehler), Ballen (Grad)."""
    if sec < 3.0:
        return 0.0, 0.0, 0.0, 0.0
    if 3.0 <= sec < 11.5 or sec >= 15.6:
        t = (sec - 3.0) * HZ
        p = t % 1.0
        # 55 % Flug, 45 % Bodenkontakt auf dem Ballen
        h = math.sin(math.pi * min(p / 0.55, 1.0)) if p < 0.55 else 0.0
        return 0.035 * h, 0.04 * (1 - h), 18 + 10 * h, 0.0
    # Fehler: 2 große Sprünge mit tiefer Kniebeuge
    t = (sec - 11.5) / 2.05
    p = t % 1.0
    if p < 0.45:
        k = math.sin(math.pi * p / 0.45) ** 1          # tief runter
        return 0.0, k, 0.0, 1.0
    q = (p - 0.45) / 0.55
    return 0.20 * math.sin(math.pi * q), 0.12 * math.sin(math.pi * q), 25 * math.sin(math.pi * q), 1.0


def pose_fn(sec, rig):
    h, knee, ball, err = phase(sec)
    R = stand.rest(rig)['R']
    rise = abs(R['ball_dy']) * math.sin(math.radians(ball))
    drop = 0.30 * knee if err else 0.012 + 0.02 * knee
    root = (0.0, 0.015 * knee * err, h + rise - drop)
    bones = {}
    for s in 'LR':
        bones.update(stand.leg(rig, s, root, R['hip'].y + (0.06 * knee * err), ankle_dz=h, ball=ball))
    stand.upper(bones, arms=-6 if not err else -6 - 30 * knee, spread=9, fore=-18 if not err else -18 - 20 * knee, spine=22 * knee * err)
    return bones, root + (0, 0, 0)


KEYS = None
CAMS = [
    (0.0, (2.3, -2.3, 1.45), (0.0, 0.0, 0.80), 32),
    (2.8, (2.0, -2.0, 1.05), (0.0, 0.0, 0.62), 36),
    (3.3, (1.85, -1.85, 0.80), (0.0, 0.0, 0.50), 38),
    (11.2, (1.85, -1.85, 0.80), (0.0, 0.0, 0.50), 38),
    (11.6, (2.0, -2.0, 1.05), (0.0, 0.0, 0.62), 33),
    (15.4, (2.0, -2.0, 1.05), (0.0, 0.0, 0.62), 33),
    (15.8, (1.85, -1.85, 0.80), (0.0, 0.0, 0.50), 38),
    (18.0, (1.80, -1.80, 0.78), (0.0, 0.0, 0.50), 39),
]
FEHLER_ZEIT = [(11.7, 15.4, ['shin.R', 'shin.L', 'thigh.R', 'thigh.L'])]
ANKER = {
    'knie': ('shin.R', (0, 0, 0)),
    'ferse': ('foot.R', (0, -0.05, -0.06)),
    'fuss': ('toes.R', (0, 0.02, 0)),
    'huefte': ('thigh.R', (0, 0, 0)),
    'kopf': ('head', (0, 0.12, 0)),
}


def setup(rig, body):
    return {}
