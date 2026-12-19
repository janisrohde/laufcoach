"""A2 ab Woche 5: Wadenheben auf einem Bein (ohne Ball), plan.json.
Start: Ballen eines Fußes auf die Stufenkante, anderen Fuß hinten an die Wade vom Standbein haken, Hand am Geländer.
Schritte: hoch auf die Zehen, oben 1 s, Ferse in 3 s ab, knapp unter die Stufe; alle Wdh., dann Bein wechseln.
Achten: Gewicht auf dem Ballen unter der großen Zehe, Ferse zeigt gerade nach hinten. Fehler: Fuß rollt auf die Außenkante."""
import math
import bpy
import base, stand, scene
import a2

SECONDS = 21.0
STEP_H = a2.STEP_H
RAISE, LOW = 36, -12
# (sek, hoch 0..1 (0 = Ferse knapp unter der Stufe), rollen 0..1)
PLAN = [
    (0.0, 0.25, 0), (2.4, 0.25, 0), (3.2, 0, 0), (4.2, 1, 0), (5.2, 1, 0), (8.2, 0, 0),
    (8.6, 0, 0), (9.6, 1, 0), (10.6, 1, 0), (12.8, 0.25, 0),
    (13.4, 0.25, 0), (14.4, 0.9, 1), (15.8, 0.9, 1), (16.6, 0.25, 0),
    (17.2, 0.25, 0), (18.2, 1, 0), (19.2, 1, 0), (21.0, 0.2, 0),
]
SHIFT = -0.075


def pose_fn(sec, rig):
    up, roll = stand.plan(PLAN, sec, 2)
    ang = LOW + (RAISE - LOW) * up
    R = stand.rest(rig)['R']
    pr = math.radians(ang)
    vy, vz = -R['ball_dy'], R['ball_dz']
    rise = vy * math.sin(pr) + vz * (math.cos(pr) - 1)
    root = (SHIFT, 0.0, STEP_H + rise - 0.004)
    bones = {}
    bones.update(stand.leg(rig, 'R', root, R['hip'].y + 0.015, ball=ang, ankle_dz=-0.003))
    leg_len = R['lt'] + R['ls']
    ab = math.degrees(math.asin(-SHIFT / leg_len))
    tx, ty, tz = bones['thigh.R']
    bones['thigh.R'] = (tx, ty, -ab)
    bones['foot.R'] = (bones['foot.R'][0], 20 * roll, ab)
    # linker Fuß hinten an der rechten Wade eingehakt
    bones['thigh.L'] = (-22, 0, 12)
    bones['shin.L'] = (58, 0, 0)
    bones['foot.L'] = (28, 0, 0)
    stand.upper(bones, arms=2, spread=9)
    bones['upperarm.R'] = (-18, 0, 38)
    bones['forearm.R'] = (-38, 0, 0)
    bones['hand.R'] = (0, 0, -10)
    if a2.HAND0:
        stand.pin_hand(rig, bones, root + (0, 0, 0), 'R', a2.HAND0[0], iters=20)
        if bones['forearm.R'][0] > -3:
            bones['forearm.R'] = (-3, 0, 0)
    return bones, root + (0, 0, 0)


KEYS = None
CAMS = [
    (0.0, (2.3, 2.1, 1.65), (0.0, -0.15, 0.75), 30),
    (2.7, (1.7, 1.8, 1.05), (-0.05, -0.05, 0.45), 32),
    (3.3, (1.35, 1.55, 0.70), (-0.06, -0.05, 0.36), 34),
    (13.0, (1.35, 1.55, 0.70), (-0.06, -0.05, 0.36), 34),
    (13.4, (0.05, 1.75, 0.50), (-0.07, 0.0, 0.28), 38),
    (16.8, (0.05, 1.75, 0.50), (-0.07, 0.0, 0.28), 38),
    (17.2, (1.35, 1.55, 0.70), (-0.06, -0.05, 0.36), 34),
    (21.0, (1.3, 1.5, 0.68), (-0.06, -0.05, 0.36), 35),
]
FEHLER_ZEIT = [(13.8, 16.4, ['foot.R', 'toes.R'])]
ANKER = {
    'ferse': ('foot.R', (0, -0.05, -0.06)),
    'wade': ('shin.R', (0, 0.13, 0.05)),
    'kante': ('toes.R', (0, 0.0, -0.02)),
    'grosszeh': ('toes.R', (0.03, 0.0, -0.02)),
    'knoechel_r': ('foot.R', (-0.03, 0, 0)),
    'fuss_l': ('foot.L', (0, 0, 0)),
}


def setup(rig, body):
    # Treppe + Geländer aus A2 (Hand-Position wird dort mit A2-Pose gemessen), Ball verstecken
    a2.HAND0.clear()
    ctx = a2.setup(rig, body)
    ctx['ball'].hide_render = True
    ctx['ball'].hide_viewport = True
    return ctx
