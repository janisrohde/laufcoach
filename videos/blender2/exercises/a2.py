"""A2 Wadenheben an der Stufe mit Ball (plan.json, Kraft A).
Start: auf einer Treppenstufe, Gesicht zur Treppe nach oben, nur die Fußballen auf der Kante, Fersen hängen in der Luft,
Füße hüftbreit gerade, eine Hand am Geländer, Tennisball zwischen den Fersen.
Schritte: in 1 s hoch auf die Zehen, oben 1 s, in 3 s ab (21, 22, 23), Stopp auf Höhe der Stufe, gleich wieder hoch.
Achten: in der Wade spüren, Ball bleibt zwischen den Fersen. Fehler: Füße kippen nach außen, Ball fällt raus."""
import math
import bpy
from mathutils import Vector
import base, stand, scene

SECONDS = 22.5
STEP_H = 0.17
EDGE_Y = -0.105            # Hinterkante der Stufe (Ballen liegt knapp davor)
RAISE = 36
ADD = 3.2                  # Beine leicht zusammen, damit der Ball klemmt
# (sek, hoch 0..1, kippen 0..1)
PLAN = [
    (0.0, 0, 0), (3.2, 0, 0), (4.2, 1, 0), (5.2, 1, 0), (8.2, 0, 0),
    (8.6, 0, 0), (9.6, 1, 0), (10.6, 1, 0), (13.6, 0, 0),
    (14.0, 0, 0), (15.0, 0.85, 1), (16.4, 0.85, 1), (17.2, 0, 0),
    (17.8, 0, 0), (18.8, 1, 0), (19.8, 1, 0), (22.5, 0, 0),
]
DROP_T = 15.0
BALL_R = 0.034


def pose_fn(sec, rig):
    up, roll = stand.plan(PLAN, sec, 2)
    R = stand.rest(rig)['R']
    pr = math.radians(RAISE * up)
    vy, vz = -R['ball_dy'], R['ball_dz']
    rise = vy * math.sin(pr) + vz * (math.cos(pr) - 1)
    root = (0.0, 0.0, STEP_H + rise)
    bones = {}
    for s, sx in (('R', -1), ('L', 1)):
        y0 = stand.rest(rig)[s]['hip'].y
        bones.update(stand.leg(rig, s, root, y0 + 0.015, ball=RAISE * up, abd=ADD * sx))
        fx = bones['foot.' + s][0]
        bones['foot.' + s] = (fx, 22 * roll * (1 if s == 'R' else -1), -ADD * sx)
    stand.upper(bones, arms=2, spread=8)
    # rechte Hand am Geländer
    bones['upperarm.R'] = (-18, 0, 38)
    bones['forearm.R'] = (-38, 0, 0)
    bones['hand.R'] = (0, 0, -10)
    if up > 0.001 and HAND0:
        stand.pin_hand(rig, bones, root + (0, 0, 0), 'R', HAND0[0], iters=20)
        fx = bones['forearm.R'][0]
        if fx > -3:
            bones['forearm.R'] = (-3, 0, 0)
    return bones, root + (0, 0, 0)


HAND0 = []


KEYS = None
CAMS = [
    (0.0, (2.3, 2.1, 1.65), (0.0, -0.15, 0.75), 30),
    (2.7, (1.6, 1.7, 0.95), (0.0, -0.05, 0.40), 32),
    (3.3, (1.25, 1.45, 0.62), (0.0, -0.05, 0.32), 34),
    (13.7, (1.25, 1.45, 0.62), (0.0, -0.05, 0.32), 34),
    (14.0, (0.25, 1.75, 0.48), (0.0, 0.0, 0.26), 36),
    (17.4, (0.25, 1.75, 0.48), (0.0, 0.0, 0.26), 36),
    (17.8, (1.25, 1.45, 0.62), (0.0, -0.05, 0.32), 34),
    (22.5, (1.2, 1.4, 0.60), (0.0, -0.05, 0.32), 35),
]
FEHLER_ZEIT = [(14.4, 17.0, ['foot.R', 'foot.L', 'toes.R', 'toes.L'])]
ANKER = {
        'ferse': ('foot.R', (0, -0.05, -0.06)),
    'ball_pos': ('foot.L', (-0.05, -0.05, -0.05)),
    'wade': ('shin.R', (0, 0.13, 0.05)),
    'kante': ('toes.R', (0, 0.0, -0.02)),
    'knoechel_r': ('foot.R', (-0.03, 0, 0)),
    'knoechel_l': ('foot.L', (0.03, 0, 0)),
}


def _heel(rig, s):
    pb = rig.pose.bones['foot.' + s]
    x = 0.10 if s == 'L' else -0.10
    local = pb.bone.matrix_local.inverted() @ Vector((x, 0.065, 0.035))
    return rig.matrix_world @ pb.matrix @ local


def setup(rig, body):
    m_step = scene.mat('Stufe', scene.srgb('#2B5E96'), rough=0.5)
    for i in range(3):
        y0 = EDGE_Y - 0.30 * i
        h = STEP_H * (i + 1)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, y0 - 0.15 - (0.30 * (2 - i)) / 2 * 0, h / 2))
        st = bpy.context.active_object
        st.scale = (1.1, 0.30, h)
        st.location.y = y0 - 0.15
        st.data.materials.append(m_step)
    # Geländer an der rechten Hand
    b, r = pose_fn(0.0, rig)
    base.apply_pose(rig, b, r); bpy.context.view_layer.update()
    pb = rig.pose.bones['hand.R']
    HAND0.append((rig.matrix_world @ pb.head).copy())
    hand = rig.matrix_world @ pb.matrix @ Vector((0, 0.05, 0))
    bpy.ops.mesh.primitive_cylinder_add(radius=0.022, depth=2.2, location=(hand.x, hand.y - 0.35, hand.z), rotation=(math.radians(90), 0, 0))
    rail = bpy.context.active_object
    rail.data.materials.append(scene.mat('Gelaender', scene.srgb('#C9D3E0'), rough=0.3))
    for py in (hand.y + 0.55, hand.y - 1.2):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.018, depth=hand.z, location=(hand.x, py, hand.z / 2))
        bpy.context.active_object.data.materials.append(rail.data.materials[0])
    bpy.ops.mesh.primitive_uv_sphere_add(radius=BALL_R, location=(0, 0, 0.3))
    ball = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    ball.data.materials.append(scene.mat('Tennisball', scene.srgb('#D7F23A'), rough=0.8))
    return {'ball': ball}


def per_frame(f, sec, rig, ctx):
    hr, hl = _heel(rig, 'R'), _heel(rig, 'L')
    mid = (hr + hl) / 2
    mid.z += 0.012
    ball = ctx['ball']
    if DROP_T <= sec < 17.5:
        t = sec - DROP_T
        start = ctx.setdefault('drop_from', mid.copy())
        z = max(BALL_R, start.z - 4.9 * t * t)
        y = start.y + 0.35 * t
        if y > EDGE_Y and z < STEP_H + BALL_R and start.y > EDGE_Y:
            pass
        ball.location = (start.x - 0.08 * t, y, z)
    else:
        ctx.pop('drop_from', None)
        ball.location = mid
