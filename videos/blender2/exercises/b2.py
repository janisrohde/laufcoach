"""B2 Wadenheben mit krummen Knien (plan.json, Kraft B).
Start: Po + Rücken an der Wand, Füße hüftbreit eine Fußlänge vor der Wand, Knie leicht gebeugt wie beim Skifahren.
Schritte: hoch auf die Zehen, Knie bleiben gebeugt, oben 1 s, Fersen in 3 s ab.
Achten: Knie die ganze Zeit gebeugt, tief unten in der Wade spüren. Fehler: Beine strecken sich beim Hochgehen."""
import bpy
import base, stand, scene

SECONDS = 21.0
WALL_Y = 0.0
HEEL_WALL = 0.27
# (sek, hoch 0..1, knie_gestreckt 0..1)
PLAN = [
    (0.0, 0, 0), (3.0, 0, 0),
    (4.0, 1, 0), (5.0, 1, 0), (8.0, 0, 0),
    (8.4, 0, 0), (9.4, 1, 0), (10.4, 1, 0), (12.6, 0, 0),
    (13.2, 0, 0), (14.2, 1, 1), (15.2, 1, 1), (16.4, 0, 0),
    (17.0, 0, 0), (18.0, 1, 0), (19.0, 1, 0), (21.0, 0, 0),
]
BEND_DROP = 0.13
RAISE = 34


def pose_fn(sec, rig):
    up, straight = stand.plan(PLAN, sec, 2)
    R = stand.rest(rig)['R']
    ankle_y = WALL_Y - HEEL_WALL - 0.065
    ry = WALL_Y - 0.105 - R['hip'].y
    rise = abs(R['ball_dy']) * __import__('math').sin(__import__('math').radians(RAISE * up))
    drop = BEND_DROP * (1 - straight)
    # gestreckt: so hoch wie die Beine reichen
    L = (R['lt'] + R['ls']) * 0.995
    dy = ankle_y - (R['hip'].y + ry)
    az = R['ank_z'] - 0.006 + rise
    hz_max = az + (max(L * L - dy * dy, 0.01)) ** 0.5
    root = (0.0, ry, hz_max - R['hip'].z - drop)
    bones = {}
    for s in 'LR':
        bones.update(stand.leg(rig, s, root, ankle_y, ankle_dz=-0.006, ball=RAISE * up))
    stand.upper(bones, arms=6, spread=9)
    return bones, root + (0, 0, 0)


KEYS = None
CAMS = [
    (0.0, (2.6, -2.1, 1.45), (0.0, -0.18, 0.75), 34),
    (2.7, (2.5, -0.9, 1.05), (0.0, -0.20, 0.62), 40),
    (3.3, (2.55, -0.30, 0.85), (0.0, -0.22, 0.58), 42),
    (21.0, (2.50, -0.28, 0.84), (0.0, -0.22, 0.58), 43),
]
FEHLER_ZEIT = [(13.6, 16.0, ['shin.R', 'shin.L', 'thigh.R', 'thigh.L'])]
ANKER = {
    'knie': ('shin.L', (0, 0, 0)),
    'ferse': ('foot.L', (0, -0.05, -0.06)),
    'wade': ('shin.L', (0, 0.13, 0.06)),
    'zehe': ('toes.R', (0, 0.03, 0)),
    'wand': (None, (0.10, WALL_Y, 0.03)),
    'huefte': ('thigh.R', (0, 0, 0)),
    'fuss': ('foot.R', (0, 0, 0)),
}


def setup(rig, body):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, WALL_Y + 0.15, 1.5))
    w = bpy.context.active_object
    w.scale = (3.0, 0.3, 3.0)
    w.data.materials.append(scene.mat('Wand', scene.srgb('#2A6FB5'), rough=0.6))
    return {}
