"""B1 Auf einem Bein stehen (plan.json, Kraft B).
Start: barfuß neben einer Wand, auf dem rechten Bein, linkes Knie leicht angehoben.
Schritte: kurzer Fuß (Ballen Richtung Ferse, Zehen lang), große Zehe leicht in den Boden, still halten.
Achten: Becken gerade wie ein Tablett. Fehler: Hüfte vom Standbein schiebt zur Seite raus."""
import math
import bpy
import base, stand, scene

SECONDS = 18.0
# (sek, bein_hoch 0..1, rausschieben 0..1)
PLAN = [
    (0.0, 0, 0), (2.2, 0, 0), (3.2, 1, 0), (11.0, 1, 0),
    (12.0, 1, 1), (14.8, 1, 1), (15.6, 1, 0), (18.0, 1, 0),
]
SHIFT = 0.075
from mathutils import Vector
WALL_X = 0.56
WALL_HAND = Vector((WALL_X - 0.07, -0.02, 1.02))


def pose_fn(sec, rig):
    lift, out = stand.plan(PLAN, sec, 2)
    R = stand.rest(rig)
    # Gewicht über das rechte Bein: Becken etwas nach rechts (-x)
    dx = -0.06 * lift - SHIFT * out
    sway = 0.004 * math.sin(sec * 2.1) * (1 - out)
    root = (dx + sway, 0.0, -0.012 - 0.022 * out)
    bones = {}
    bones.update(stand.leg(rig, 'R', root, R['R']['hip'].y, ankle_dz=-0.022 * out))
    # rechtes Bein schräg, damit der Fuß unter dem Ruhepunkt bleibt
    leg_len = R['R']['lt'] + R['R']['ls']
    ab = math.degrees(math.asin(max(-0.5, min(0.5, -(dx + sway) / leg_len))))
    tx, ty, tz = bones['thigh.R']
    bones['thigh.R'] = (tx, ty, -ab)
    bones['foot.R'] = (bones['foot.R'][0], 0, ab)
    # linkes Knie leicht angehoben
    bones['thigh.L'] = (-38 * lift, 0, -2)
    bones['shin.L'] = (62 * lift, 0, 0)
    bones['foot.L'] = (18 * lift, 0, 0)
    tilt = 9 * out
    bones['hips'] = (0, 0, -tilt)
    tx2, ty2, tz2 = bones['thigh.R']
    bones['thigh.R'] = (tx2, ty2, tz2 - tilt)
    stand.upper(bones, arms=4, spread=10)
    bones['spine'] = (0, 0, tilt * 0.9)
    bones['upperarm.L'] = (-10, 0, -40)
    bones['forearm.L'] = (-20, 0, 0)
    bones['hand.L'] = (0, 0, 20)
    stand.pin_hand(rig, bones, root + (0, 0, 0), 'L', WALL_HAND, iters=20)
    bones['upperarm.R'] = (4, 0, 7)
    bones['forearm.R'] = (-10, 0, 0)
    return bones, root + (0, 0, 0)


KEYS = None
CAMS = [
    (0.0, (1.9, -2.6, 1.45), (0.05, 0.0, 0.80), 30),
    (2.6, (1.35, -2.4, 1.15), (0.0, 0.0, 0.66), 32),
    (3.4, (1.15, -2.35, 1.02), (-0.04, 0.0, 0.60), 34),
    (18.0, (1.10, -2.30, 1.00), (-0.04, 0.0, 0.60), 35),
]
FEHLER_ZEIT = [(12.2, 15.0, ['hips', 'thigh.R'])]
ANKER = {
    'huefte_r': ('thigh.R', (0, 0, 0)),
    'huefte_l': ('thigh.L', (0, 0, 0)),
    'fuss': ('toes.R', (0, 0.0, 0)),
    'zeh': ('toes.R', (-0.03, 0.05, 0)),
    'knie_l': ('shin.L', (0, 0, 0)),
    'becken': ('hips', (0, 0.0, 0.0)),
}


def setup(rig, body):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(WALL_X + 0.15, 0.3, 1.5))
    w = bpy.context.active_object
    w.scale = (0.3, 3.0, 3.0)
    w.data.materials.append(scene.mat('Wand', scene.srgb('#2A6FB5'), rough=0.6))
    return {}
