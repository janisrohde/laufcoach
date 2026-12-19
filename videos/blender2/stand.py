"""Stehende Posen: Beine per 2-Glied-IK in der Seitenebene (y/z), Füße flach oder auf dem Ballen."""
import math
import bpy
from mathutils import Vector

_R = {}


def rest(rig):
    if _R:
        return _R
    b = rig.data.bones
    M = rig.matrix_world
    for s in 'LR':
        hip = M @ b['thigh.' + s].head_local
        knee = M @ b['shin.' + s].head_local
        ank = M @ b['foot.' + s].head_local
        ball = M @ b['toes.' + s].head_local
        _R[s] = dict(hip=Vector(hip), lt=(knee - hip).length, ls=(ank - knee).length,
                     ank_z=ank.z, ball_dy=ball.y - ank.y, ball_dz=ank.z - ball.z)
    return _R


def leg(rig, side, root, ankle_y, ankle_dz=0.0, ball=0.0, abd=0.0, twist=0.0):
    """root: (x,y,z) Verschiebung der Figur. ankle_y: Weltlage des Knöchels (vorne = negativ).
    ball: Ferse hoch in Grad (Stand auf dem Ballen). Rückgabe: Bone-Rotationen."""
    R = rest(rig)[side]
    hip = R['hip'] + Vector(root)
    p = math.radians(ball)
    # Ballen bleibt liegen, Knöchel dreht sich um den Ballen nach oben
    vy, vz = -R['ball_dy'], R['ball_dz']            # Vektor Ballen -> Knöchel in Ruhe (y nach hinten, z hoch)
    ball_y = ankle_y - vy
    ay = ball_y + vy * math.cos(p) - vz * math.sin(p)
    az = (R['ank_z'] - vz) + vy * math.sin(p) + vz * math.cos(p) + ankle_dz
    dy, dz = ay - hip.y, az - hip.z
    D = min(math.hypot(dy, dz), R['lt'] + R['ls'] - 1e-4)
    th_d = math.atan2(-dy, -dz)                      # Winkel ab senkrecht runter, vorwärts positiv
    cb = (R['lt'] ** 2 + D ** 2 - R['ls'] ** 2) / (2 * R['lt'] * D)
    beta = math.acos(max(-1, min(1, cb)))
    gamma = math.asin(max(-1, min(1, math.sin(beta) * R['lt'] / R['ls'])))
    th_t, th_s = th_d + beta, th_d - gamma
    tx = -math.degrees(th_t)
    sx = math.degrees(th_t - th_s)
    fx = ball - (tx + sx)
    return {
        'thigh.' + side: (tx, twist, abd),
        'shin.' + side: (sx, 0, 0),
        'foot.' + side: (fx, 0, 0),
        'toes.' + side: (-ball, 0, 0),
    }


def upper(bones, arms=6, spread=8, fore=-8, spine=0, neck=0, head=2):
    """Oberkörper aufrecht, Arme hängen locker."""
    bones.setdefault('hips', (0, 0, 0))
    bones['spine'] = (spine, 0, 0)
    bones['chest'] = (0, 0, 0)
    bones['neck'] = (neck, 0, 0)
    bones['head'] = (head, 0, 0)
    bones['upperarm.L'] = (arms, 0, -spread)
    bones['upperarm.R'] = (arms, 0, spread)
    bones['forearm.L'] = (fore, 0, 0)
    bones['forearm.R'] = (fore, 0, 0)
    return bones


def plan(PLAN, sec, n):
    import base
    a, b, t = base.sample([(p[0], p[1:]) for p in PLAN], sec)
    return [base.lerp(a[i], b[i], t) for i in range(n)]


def pin_hand(rig, bones, root, side, target, params=None, iters=6):
    """Armwinkel so nachregeln, dass die Hand (Handgelenk) am Zielpunkt bleibt (kleines Newton-Verfahren)."""
    import base
    params = params or [('upperarm.' + side, 0), ('upperarm.' + side, 2), ('forearm.' + side, 0)]

    def hand_pos():
        base.apply_pose(rig, bones, root)
        bpy.context.view_layer.update()
        return rig.matrix_world @ rig.pose.bones['hand.' + side].head

    for _ in range(iters):
        h = hand_pos()
        err = target - h
        if err.length < 0.004:
            break
        J = []
        for bn, ax in params:
            v = list(bones[bn]); v[ax] += 2.0; bones[bn] = tuple(v)
            J.append((hand_pos() - h) / 2.0)
            v[ax] -= 2.0; bones[bn] = tuple(v)
        # Normalgleichungen 3x3 (gedämpft)
        import mathutils
        A = mathutils.Matrix([[J[i].dot(J[j]) + (1e-7 if i == j else 0) for j in range(3)] for i in range(3)])
        b = mathutils.Vector([J[i].dot(err) for i in range(3)])
        try:
            d = A.inverted() @ b
        except ValueError:
            break
        for k, (bn, ax) in enumerate(params):
            v = list(bones[bn]); v[ax] += max(-25, min(25, d[k])); bones[bn] = tuple(v)
    return bones
