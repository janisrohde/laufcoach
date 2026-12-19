"""A3 ab Woche 5: Ausfallschritt (halb tief), plan.json.
Start: großer Schritt nach vorn (~2 Fußlängen), Füße hüftbreit wie auf zwei Schienen, hinten auf dem Ballen.
Schritte: hinteres Knie langsam Richtung Boden, nur halb so tief, mit dem vorderen Bein hochdrücken.
Achten: vorderes Knie bleibt über dem Fuß, Oberkörper aufrecht. Fehler: vorderes Knie fällt nach innen."""
import bpy
import base, stand

SECONDS = 21.0
FRONT_Y, BACK_Y = -0.36, 0.33
# (sek, schritt 0..1, tiefe 0..1, knie_innen 0..1)
PLAN = [
    (0.0, 0, 0, 0), (0.5, 0, 0, 0), (1.7, 1, 0, 0),
    (3.0, 1, 0, 0), (5.0, 1, 1, 0), (5.4, 1, 1, 0), (6.6, 1, 0, 0),
    (7.0, 1, 0, 0), (9.0, 1, 1, 0), (9.4, 1, 1, 0), (10.6, 1, 0, 0),
    (12.6, 1, 0, 0), (14.4, 1, 0.9, 1), (15.6, 1, 0.9, 1), (16.4, 1, 0, 0),
    (17.0, 1, 0, 0), (18.8, 1, 1, 0), (19.2, 1, 1, 0), (20.4, 1, 0, 0), (21.0, 1, 0, 0),
]
DROP_TOP, DROP_BOTTOM = 0.075, 0.255


def pose_fn(sec, rig):
    a, b, t = base.sample([(p[0], p[1:]) for p in PLAN], sec)
    step, depth, inn = (base.lerp(a[i], b[i], t) for i in range(3))
    fy = FRONT_Y * step
    by = BACK_Y * step
    root = (0.0, 0.03 * step + 0.02 * depth, -(DROP_TOP * step + (DROP_BOTTOM - DROP_TOP) * depth))
    bones = {}
    bones.update(stand.leg(rig, 'R', root, fy, abd=-16 * inn))
    bones.update(stand.leg(rig, 'L', root, by, ankle_dz=-0.03 * step, ball=38 * step))
    bones['hips'] = (0, 0, 0)
    bones['spine'] = (2 * depth, 0, 0)
    bones['chest'] = (0, 0, 0)
    bones['neck'] = (-2, 0, 0)
    bones['head'] = (4, 0, 0)
    bones['upperarm.L'] = (-4, 0, -6)
    bones['upperarm.R'] = (-4, 0, 6)
    bones['forearm.L'] = (-12, 0, 0)
    bones['forearm.R'] = (-12, 0, 0)
    if inn > 0.001:
        # Knie faellt nach innen, Fuss bleibt stehen: Schienbein-Seitwinkel nachregeln
        rx0 = stand.rest(rig)['R']['hip'].x
        z = 0.0
        for _ in range(4):
            bones['shin.R'] = (bones['shin.R'][0], 0, z)
            base.apply_pose(rig, bones, root + (0, 0, 0)); bpy.context.view_layer.update()
            ax = (rig.matrix_world @ rig.pose.bones['foot.R'].head).x
            z += (ax - rx0) / 0.0075   # ca. 0.0075 m pro Grad
        bones['foot.R'] = (bones['foot.R'][0], 0, -z * 0.5)
    return bones, root + (0, 0, 0)


KEYS = None
CAMS = [
    (0.0, (-2.35, -1.55, 1.35), (0.0, 0.0, 0.62), 32),
    (2.6, (-2.15, -1.35, 1.20), (0.0, 0.0, 0.55), 32),
    (3.2, (-2.30, -0.35, 1.00), (0.0, 0.0, 0.52), 30),
    (12.0, (-2.30, -0.35, 1.00), (0.0, 0.0, 0.52), 30),
    (12.6, (0.35, -2.55, 1.05), (-0.05, 0.0, 0.48), 34),
    (16.3, (0.35, -2.55, 1.05), (-0.05, 0.0, 0.48), 34),
    (16.9, (-2.30, -0.35, 1.00), (0.0, 0.0, 0.52), 30),
    (21.0, (-2.25, -0.45, 1.02), (0.0, 0.0, 0.52), 31),
]
FEHLER_ZEIT = [(13.6, 15.9, ['thigh.R', 'shin.R'])]
ANKER = {
    'knie_v': ('shin.R', (0, 0, 0)),
    'fuss_v': ('toes.R', (0, 0.02, 0)),
    'knie_h': ('shin.L', (0, 0, 0)),
    'huefte': ('thigh.R', (0, 0, 0)),
    'schulter': ('upperarm.R', (0, 0, 0)),
    'kopf': ('head', (0, 0.12, 0)),
}


def setup(rig, body):
    return {}
