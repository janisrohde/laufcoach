"""A6 Fußspitzen hoch an der Wand (plan.json, Kraft A).
Start: Rücken zur Wand, Fersen 2 Fußlängen (~50 cm) weg, Füße hüftbreit, nach hinten lehnen bis Po + Schultern an der Wand.
Handtuch unter den Fersen. Schritte: beide Fußspitzen hoch so weit es geht (Fersen bleiben unten), 2 s halten,
in 2 s absenken, nur kurz antippen und gleich wieder hoch. Achten: nach ~10 Wdh. brennt es vorn am Schienbein.
Fehler: Füße zu nah an der Wand -> man spürt fast nichts."""
import bpy
import base, stand, scene

SECONDS = 22.0
WALL_Y = 0.0
FAR, NEAR = 0.50, 0.16          # Abstand Ferse-Wand
# (sek, abstand 0..1 (0=nah,1=weit), fussspitze hoch 0..1)
PLAN = [
    (0.0, 1, 0), (3.0, 1, 0),
    (3.6, 1, 1), (5.6, 1, 1), (7.6, 1, 0), (7.9, 1, 0),
    (8.5, 1, 1), (10.5, 1, 1), (12.5, 1, 0),
    (13.0, 1, 0), (13.8, 0, 0), (14.4, 0, 0.55), (15.6, 0, 0.55), (16.2, 0, 0), (16.8, 0, 0.55), (17.4, 0, 0),
    (17.9, 0, 0), (18.6, 1, 0), (19.0, 1, 0), (19.6, 1, 1), (20.8, 1, 1), (22.0, 1, 0.2),
]
HEEL_BACK = 0.065   # Ferse liegt so weit hinter dem Knöchel


def pose_fn(sec, rig):
    a, b, t = base.sample([(p[0], p[1:]) for p in PLAN], sec)
    dist, up = (base.lerp(a[i], b[i], t) for i in range(2))
    d = NEAR + (FAR - NEAR) * dist
    lean = d - NEAR
    # Becken an der Wand: Hüftgelenk 0.13 vor der Wand, tiefer je weiter die Füße weg sind
    R = stand.rest(rig)['R']
    ry = WALL_Y - 0.105 - R['hip'].y
    ankle_y = WALL_Y - d - HEEL_BACK
    # Becken so tief, dass die Beine knapp gestreckt bis zum Boden reichen (Knie ganz leicht gebeugt)
    L = (R['lt'] + R['ls']) * 0.985
    dy = ankle_y - (R['hip'].y + ry)
    az = R['ank_z'] - 0.006
    hz = az + (max(L * L - dy * dy, 0.01)) ** 0.5
    root = (0.0, ry, hz - R['hip'].z)
    bones = {}
    for s in 'LR':
        bones.update(stand.leg(rig, s, root, ankle_y, ankle_dz=-0.006))
        fx = bones['foot.' + s][0] - 32 * up     # Fußspitze hoch (dorsal)
        bones['foot.' + s] = (fx, 0, 0)
    bones['hips'] = (0, 0, 0)
    bones['spine'] = (0, 0, 0)
    bones['chest'] = (-2, 0, 0)
    bones['neck'] = (2, 0, 0)
    bones['head'] = (2, 0, 0)
    bones['upperarm.L'] = (6, 0, -8)
    bones['upperarm.R'] = (6, 0, 8)
    bones['forearm.L'] = (-6, 0, 0)
    bones['forearm.R'] = (-6, 0, 0)
    return bones, root + (0, 0, 0)


KEYS = None
CAMS = [
    (0.0, (2.9, -2.5, 1.55), (0.0, -0.22, 0.62), 30),
    (2.6, (2.6, -2.2, 1.35), (0.0, -0.25, 0.55), 30),
    (2.9, (1.75, -1.25, 0.70), (0.0, -0.40, 0.25), 34),
    (3.3, (1.55, -1.05, 0.45), (0.0, -0.48, 0.12), 34),
    (12.6, (1.55, -1.05, 0.45), (0.0, -0.48, 0.12), 34),
    (13.0, (2.3, -0.8, 1.05), (0.0, -0.20, 0.50), 30),
    (17.6, (2.3, -0.8, 1.05), (0.0, -0.20, 0.50), 30),
    (18.3, (1.55, -1.05, 0.45), (0.0, -0.48, 0.12), 34),
    (22.0, (1.45, -1.00, 0.42), (0.0, -0.48, 0.12), 35),
]
FEHLER_ZEIT = [(14.0, 17.3, ['foot.R', 'foot.L', 'toes.R', 'toes.L'])]
ANKER = {
    'zehe': ('toes.R', (0, 0.05, 0)),
    'zehe_l': ('toes.L', (0, 0.05, 0)),
    'schienbein': ('shin.R', (-0.03, 0.18, -0.03)),
    'ferse': ('foot.R', (0, -0.05, -0.06)),
    'wand': (None, (-0.10, WALL_Y, 0.03)),
    'po': ('hips', (0, 0.02, 0.10)),
    'schulter_w': ('chest', (0, 0.15, 0.10)),
}


def setup(rig, body):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, WALL_Y + 0.15, 1.5))
    w = bpy.context.active_object
    w.scale = (3.0, 0.3, 3.0)
    w.data.materials.append(scene.mat('Wand', scene.srgb('#2A6FB5'), rough=0.6))
    for x in (-0.10, 0.10):
        pass
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, WALL_Y - 0.56, 0.012))
    t = bpy.context.active_object
    t.scale = (0.42, 0.16, 0.024)
    bpy.ops.object.modifier_add(type='BEVEL'); t.modifiers['Bevel'].width = 0.008; t.modifiers['Bevel'].segments = 3
    t.data.materials.append(scene.mat('Handtuch', scene.srgb('#E9EEF5'), rough=0.9))
    return {'tuch': t}


def per_frame(f, sec, rig, ctx):
    # Handtuch wandert mit den Fersen
    a, b, t = base.sample([(p[0], p[1:]) for p in PLAN], sec)
    d = NEAR + (FAR - NEAR) * base.lerp(a[0], b[0], t)
    ctx['tuch'].location.y = WALL_Y - d - 0.06
