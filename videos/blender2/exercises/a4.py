"""A4 Bruecke (plan.json, Kraft A, Stufe ab Woche 0: 2x12 beidbeinig).
Start: Rueckenlage, Knie gebeugt, Fuesse hueftbreit flach, Fersen eine Handlaenge vor dem Po, Arme neben dem Koerper.
Schritte: Po anspannen + Becken hoch -> Stopp bei gerader Linie Knie-Huefte-Schultern -> oben 2 s -> langsam ablegen.
Achten: im Po spueren, unterer Ruecken flach, kein Hohlkreuz. Fehler: Der Ruecken drueckt hoch statt der Po.
Posen werden pro Bild ausgerechnet (Fuesse und obere Schultern bleiben am Boden)."""
import math
import bpy
from mathutils import Vector
import scene, base

SECONDS = 21.0
L_THIGH, L_SHIN = 0.412, 0.432
BACK_PIVOT = Vector((0, 0.115, 1.36))   # Punkt am oberen Ruecken (Koerper-Ruhekoordinaten), liegt am Boden
PIVOT_WORLD = Vector((0, 0.42, 0.0))
HIP_BODY = Vector((0, 0, 0.93))
ALPHA_MAX = 31.0                         # Neigung Rumpf bei voller Bruecke (Grad)

# Zeitplan: (sekunde, hoehe 0..1, hohlkreuz 0..1)
PLAN = [
    (0.0, 0, 0), (3.6, 0, 0), (4.8, 1, 0), (6.8, 1, 0), (8.8, 0, 0),
    (9.2, 0, 0), (10.2, 1, 0), (11.2, 1, 0), (12.4, 0, 0),
    (13.4, 0, 0), (14.6, 0.75, 1), (16.0, 0.75, 1), (16.6, 0, 0),
    (17.2, 0, 0), (18.2, 1, 0), (19.4, 1, 0), (20.5, 0, 0), (21.0, 0, 0),
]


def rot_x(deg):
    from mathutils import Matrix
    return Matrix.Rotation(math.radians(deg), 3, 'X')


def frame_of(alpha):
    """Rig-Rotation so, dass Koerper-'unten' = (-cos a, sin a) in (y,z)."""
    a = math.radians(alpha)
    th = math.degrees(math.atan2(-math.cos(a), -math.sin(a)))
    R = rot_x(th)
    T = PIVOT_WORLD - R @ BACK_PIVOT
    return th, R, T


def body_angle(v, alpha):
    a = math.radians(alpha)
    down = Vector((0, -math.cos(a), math.sin(a)))
    front = Vector((0, math.sin(a), math.cos(a)))
    return -math.degrees(math.atan2(v.dot(front), v.dot(down)))


# Fuss-Ziel aus der Startpose (alpha=0, Oberschenkel -52, Schienbein +100)
def _ankle_start():
    th, R, T = frame_of(0)
    hip = R @ HIP_BODY + T
    a0 = math.radians(0)
    def world_dir(theta):
        # theta von Koerper-unten Richtung Koerper-vorne (negativ = vorne)
        down = Vector((0, -1, 0)); front = Vector((0, 0, 1))
        t = math.radians(theta)
        return down * math.cos(t) - front * math.sin(t)
    knee = hip + world_dir(-52) * L_THIGH
    ankle = knee + world_dir(-52 + 100) * L_SHIN
    return hip, ankle


_, ANKLE = _ankle_start()
ANKLE.z = max(ANKLE.z, 0.085)


def legs(alpha, T_fix=None):
    th, R, T = frame_of(alpha)
    if T_fix is not None:
        T = T_fix
    hip = R @ HIP_BODY + T
    d = ANKLE - hip
    D = min(d.length, L_THIGH + L_SHIN - 1e-3)
    # Knie nach oben (2-Glied-IK in der y/z-Ebene)
    cos_k = (L_THIGH ** 2 + D ** 2 - L_SHIN ** 2) / (2 * L_THIGH * D)
    k = math.acos(max(-1, min(1, cos_k)))
    base_ang = math.atan2(d.z, d.y)
    ang = base_ang - k if d.y < 0 else base_ang + k
    knee = hip + Vector((0, math.cos(ang), math.sin(ang))) * L_THIGH
    if knee.z < hip.z:  # andere Loesung nehmen (Knie zeigt hoch)
        ang = base_ang + k if d.y < 0 else base_ang - k
        knee = hip + Vector((0, math.cos(ang), math.sin(ang))) * L_THIGH
    t_abs = body_angle(knee - hip, alpha)
    s_abs = body_angle(ANKLE - knee, alpha)
    foot_abs = body_angle(Vector((0, -1, -0.02)), alpha)
    foot_rest = -66.5
    return t_abs, s_abs - t_abs, foot_abs - s_abs - foot_rest, th, T


def pose_fn(sec, rig=None):
    bones, root, alpha = _pose(sec)
    if rig is None:
        return bones, root
    # oberen Ruecken nachmessen und wieder auf den Boden setzen
    base.apply_pose(rig, bones, root)
    bpy.context.view_layer.update()
    pb = rig.pose.bones['chest']
    local = pb.bone.matrix_local.inverted() @ BACK_PIVOT
    w = rig.matrix_world @ pb.matrix @ local
    off = Vector((0, PIVOT_WORLD.y, PIVOT_WORLD.z + 0.012)) - Vector((0, w.y, w.z))
    T = Vector(root[:3]) + off
    thigh, shin, foot, th, _ = legs(alpha, T_fix=T)
    for s in 'LR':
        bones['thigh.' + s] = (thigh,) + tuple(bones['thigh.' + s][1:])
        bones['shin.' + s] = (shin, 0, 0)
        bones['foot.' + s] = (foot, 0, 0)
    return bones, (T.x, T.y, T.z) + tuple(root[3:])


def _pose(sec):
    a, b, t = base.sample([(p[0], p[1:]) for p in PLAN], sec)
    h = base.lerp(a[0], b[0], t)
    arch = base.lerp(a[1], b[1], t)
    alpha = h * ALPHA_MAX * (1 - 0.45 * arch)
    thigh, shin, foot, th, T = legs(alpha)
    bones = {}
    for s, sx in (('L', 1), ('R', -1)):
        bones['thigh.' + s] = (thigh, 0, -2 * sx)
        bones['shin.' + s] = (shin, 0, 0)
        bones['foot.' + s] = (foot, 0, 0)
        bones['upperarm.' + s] = (alpha * 0.92 + 3, 0, -11 * sx)
        bones['forearm.' + s] = (0, 0, 0)
        bones['hand.' + s] = (4, 0, 0)
    # Hohlkreuz: Lendenwirbel nach hinten durchbiegen, Becken kippt
    bones['hips'] = (0, 0, 0)
    bones['spine'] = (-26 * arch, 0, 0)   # negativ = nach hinten durchbiegen (Hohlkreuz)
    bones['chest'] = (-10 * arch, 0, 0)
    bones['neck'] = (alpha * 1.05 + 4 + 34 * arch, 0, 0)
    bones['head'] = (alpha * 0.3 + 4, 0, 0)
    root = (T.x, T.y, T.z + 0.012, th, 0, 0)
    return bones, root, alpha


KEYS = None  # Posen kommen aus pose_fn

CAMS = [
    (0.0, (2.35, -0.55, 1.20), (0.0, -0.05, 0.22), 32),
    (2.6, (2.10, -0.45, 1.05), (0.0, -0.05, 0.22), 34),
    (3.2, (2.15, 0.02, 1.0), (0.0, 0.08, 0.22), 30),
    (12.6, (2.15, 0.02, 1.0), (0.0, 0.08, 0.22), 30),
    (13.2, (1.75, 0.35, 0.95), (0.0, 0.05, 0.25), 31),
    (16.4, (1.75, 0.35, 0.95), (0.0, 0.05, 0.25), 31),
    (17.0, (2.15, 0.02, 1.0), (0.0, 0.08, 0.22), 30),
    (21.0, (2.1, 0.03, 0.98), (0.0, 0.08, 0.22), 31),
]

FEHLER_ZEIT = [(13.6, 16.1, ['spine', 'hips'])]

ANKER = {
    'knie': ('shin.L', (0, 0, 0)),
    'huefte': ('thigh.L', (0, 0, 0)),
    'schulter': ('upperarm.L', (0, 0, 0)),
    'po': ('thigh.L', (0, -0.01, 0.11)),
    'ruecken': ('spine', (0, 0.05, 0.11)),
    'bauch': ('spine', (0, 0.08, -0.12)),
    'fuss': ('foot.L', (0, 0.06, 0)),
}


def setup(rig, body):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.0, 0.006))
    m = bpy.context.active_object
    m.scale = (0.75, 1.95, 0.012)
    m.data.materials.append(scene.mat('Matte', scene.srgb('#123A66'), rough=0.7))
    return {}
