"""A7 Fuss nach innen gegen das Band (plan.json, Kraft A).
Start: Langsitz, Tischbein rechts neben dem rechten Fuss, Band-Schlaufe um die Fussmitte.
Schritte: Fussspitze leicht nach unten -> Fuss nach innen Richtung linker Fuss -> 3 s langsam zurueck.
Achten: Knie zeigt die ganze Zeit zur Decke. Fehler: Das ganze Bein dreht mit.
"""
import bpy, bmesh, math
from mathutils import Vector
import scene

SECONDS = 18.5

# Grundpose Langsitz (Grad). Vorzeichen siehe mannequin.py-Konvention.
SIT = {
    'hips': (-14, 0, 0), 'spine': (4, 0, 0), 'chest': (4, 0, 0), 'neck': (14, 0, 0), 'head': (8, 0, 0),
    'thigh.L': (-76, 0, 0), 'thigh.R': (-76, 0, 0),
    'foot.L': (8, 0, 0), 'foot.R': (8, 0, 0),
    'upperarm.L': (38, 0, -20), 'upperarm.R': (38, 0, 20),
    'forearm.L': (-6, 0, 0), 'forearm.R': (-6, 0, 0),
    'hand.L': (-70, 0, 0), 'hand.R': (-70, 0, 0),
}
ROOT = {'root': (0, 0.35, -0.795, 0, 0, 0)}


def P(**changes):
    d = dict(SIT)
    for k, v in changes.items():
        d[k.replace('_', '.')] = v
    return d


NEUTRAL = P()
SPITZE = P(foot_R=(26, 0, 0))                  # Fussspitze leicht nach unten
INNEN = P(foot_R=(30, 34, -36))                # nach innen kippen + Richtung linker Fuss
FEHLER = P(thigh_R=(-76, -34, 0), foot_R=(14, 4, -6))  # ganzes Bein dreht nach innen

KEYS = [
    (0.0, NEUTRAL, ROOT), (2.6, NEUTRAL, ROOT),
    (3.2, SPITZE, ROOT), (4.2, INNEN, ROOT), (4.8, INNEN, ROOT), (7.8, SPITZE, ROOT),
    (8.6, INNEN, ROOT), (9.0, INNEN, ROOT), (11.0, SPITZE, ROOT), (11.6, NEUTRAL, ROOT),
    (12.4, NEUTRAL, ROOT), (13.4, FEHLER, ROOT), (14.8, FEHLER, ROOT), (15.4, NEUTRAL, ROOT),
    (15.9, SPITZE, ROOT), (16.7, INNEN, ROOT), (17.2, INNEN, ROOT), (18.5, SPITZE, ROOT),
]

FOOT = Vector((-0.10, -0.52, 0.10))
CAMS = [
    (0.0, (0.95, -2.45, 1.55), (-0.12, -0.20, 0.30), 30),
    (2.2, (0.85, -2.20, 1.40), (-0.12, -0.25, 0.28), 32),
    (3.0, (0.28, -1.32, 0.92), (-0.12, -0.50, 0.12), 34),
    (11.4, (0.28, -1.32, 0.92), (-0.12, -0.50, 0.12), 34),
    (12.2, (0.55, -1.85, 1.30), (-0.10, -0.38, 0.20), 30),
    (15.0, (0.55, -1.85, 1.30), (-0.10, -0.38, 0.20), 30),
    (15.8, (0.28, -1.32, 0.92), (-0.12, -0.50, 0.12), 34),
    (18.5, (0.26, -1.25, 0.88), (-0.12, -0.50, 0.12), 35),
]

FEHLER_ZEIT = [(12.5, 14.9, ['thigh.R', 'shin.R', 'foot.R', 'toes.R'])]

ANKER = {
    'fuss': ('foot.R', (0, 0.07, 0.0)),
    'zehe': ('toes.R', (0, 0.05, 0)),
    'knie': ('thigh.R', (0, 0.41, -0.075)),
    'huefte': ('thigh.R', (0, 0.05, -0.08)),
    'fuss_l': ('foot.L', (0, 0.07, 0.0)),
}

TISCH_X = -0.58


def setup(rig, body):
    # Matte
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -0.1, 0.008))
    m = bpy.context.active_object
    m.scale = (0.75, 1.9, 0.016)
    bpy.ops.object.modifier_add(type='BEVEL')
    m.modifiers[-1].width = 0.01
    m.data.materials.append(scene.mat('Matte', scene.srgb('#123A66'), rough=0.7))
    # Tisch (Bein + Platte), hellere Blautoene
    tm = scene.mat('Tisch', scene.srgb('#2E7BC0'), rough=0.45)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(TISCH_X, -0.62, 0.37))
    leg = bpy.context.active_object
    leg.scale = (0.05, 0.05, 0.74)
    leg.data.materials.append(tm)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(TISCH_X - 0.32, -0.32, 0.76))
    top = bpy.context.active_object
    top.scale = (0.7, 0.66, 0.035)
    top.data.materials.append(tm)
    # Band: Schlaufe um die Fussmitte (an foot.R gehaengt) + Strang zum Tischbein
    bm_ = scene.mat('Band', scene.srgb('#FFC400'), rough=0.5, emit=0.25)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.062, minor_radius=0.009, major_segments=40, minor_segments=6)
    loop = bpy.context.active_object
    loop.scale = (1.0, 0.55, 1.0)
    loop.data.materials.append(bm_)
    loop.parent = rig
    loop.parent_type = 'BONE'
    loop.parent_bone = 'foot.R'
    # Bone-Parent sitzt am Knochen-Ende -> Position relativ zur Spitze
    pb = rig.pose.bones['foot.R']
    L = pb.bone.length
    loop.location = (0, -L + 0.07, 0)
    loop.rotation_euler = (0, 0, 0)
    cu = bpy.data.curves.new('strang', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = 0.008
    cu.bevel_resolution = 2
    sp = cu.splines.new('POLY')
    sp.points.add(2)
    strang = bpy.data.objects.new('strang', cu)
    bpy.context.collection.objects.link(strang)
    strang.data.materials.append(bm_)
    # Knoten am Tischbein
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.02, location=(TISCH_X + 0.03, -0.62, 0.12))
    bpy.context.active_object.data.materials.append(bm_)
    return {'strang': strang}


def per_frame(f, sec, rig, ctx):
    pb = rig.pose.bones['foot.R']
    mw = rig.matrix_world
    # Aussenseite der Schlaufe (Richtung Tisch = -X in Weltrichtung)
    mid = mw @ pb.matrix @ Vector((0, 0.07, 0))
    side = mw @ pb.matrix @ Vector((-0.05, 0.07, 0))
    anchor = Vector((TISCH_X + 0.03, -0.62, 0.12))
    pts = [anchor, anchor.lerp(side, 0.5), side]
    sp = ctx['strang'].data.splines[0]
    for i, p in enumerate(pts):
        sp.points[i].co = (p.x, p.y, p.z, 1)
