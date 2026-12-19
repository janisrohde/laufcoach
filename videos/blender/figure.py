"""Mannequin figure (smooth, faceless, light grey) built from tapered capsules + ellipsoids.
Reusable: Mannequin(...) creates all parts; .update(pose) places them every frame.

pose = dict of world-space joint points (see exercises/*.py -> pose(t)). Keys used:
  pelvis, chest, neck, head, shoulder_L/R, elbow_L/R, wrist_L/R, handend_L/R,
  hip_L/R, knee_L/R, ankle_L/R, heel_L/R, toe_L/R, legdir_L/R (unit vector leg direction), side_L/R (foot width dir)
"""
import bpy, bmesh, math
from mathutils import Vector, Matrix

def mat(name, color, rough=0.75, spec=0.25):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    try: b.inputs["Specular IOR Level"].default_value = spec
    except KeyError: pass
    return m

def capsule(name, length, r0, r1, sx=1.0, sy=1.0, material=None, seg=40, rings=28):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1.0)
    for v in bm.verts:
        x, y, z = v.co
        r = r1 if z > 1e-6 else r0
        v.co = Vector((x * r * sx, y * r * sy, z * r + (length if z > 1e-6 else 0.0)))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if material: ob.data.materials.append(material)
    ob.rotation_mode = 'QUATERNION'
    ob["length"] = length
    return ob

def ellipsoid(name, sx, sy, sz, material=None, seg=40, rings=28):
    o = capsule(name, 0.0, 1.0, 1.0, material=material, seg=seg, rings=rings)
    o["ell"] = (sx, sy, sz)
    return o

def place(ob, p0, p1, side=None):
    """Put capsule so its local +Z runs p0 -> p1 (local X along `side` if given)."""
    p0, p1 = Vector(p0), Vector(p1)
    z = (p1 - p0).normalized()
    if side is None:
        q = z.to_track_quat('Z', 'Y')
    else:
        x = (Vector(side) - Vector(side).dot(z) * z).normalized()
        y = z.cross(x)
        q = Matrix(((x.x, y.x, z.x), (x.y, y.y, z.y), (x.z, y.z, z.z))).to_quaternion()
    ob.location = p0
    ob.rotation_quaternion = q
    L = (p1 - p0).length
    base = ob["length"]
    ob.scale = (1, 1, (L / base) if base > 1e-6 else 1)

def place_ell(ob, center, rot=None):
    ob.location = center
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = (1, 0, 0, 0) if rot is None else rot
    ob.scale = ob["ell"]

class Mannequin:
    def __init__(self, skin=(0.62, 0.62, 0.635)):
        self.skin = mat("skin", skin, rough=0.82)
        self.leg_mat = mat("legmat", skin, rough=0.82)   # recolourable (red = error)
        self.skin_color = skin
        s, lm = self.skin, self.leg_mat
        self.parts = {}
        P = self.parts
        P['pelvis'] = ellipsoid('pelvis', 0.15, 0.175, 0.115, s)
        P['abdomen'] = capsule('abdomen', 0.40, 0.115, 0.135, sy=1.25, material=s)
        P['chest'] = ellipsoid('chest', 0.21, 0.19, 0.125, s)
        P['neck'] = capsule('neck', 0.10, 0.052, 0.048, material=s)
        P['head'] = ellipsoid('head', 0.118, 0.078, 0.098, s)
        for k in 'LR':
            P['shoulder_' + k] = ellipsoid('shoulder_' + k, 0.058, 0.058, 0.058, s)
            P['uarm_' + k] = capsule('uarm_' + k, 0.29, 0.048, 0.037, material=s)
            P['elbow_' + k] = ellipsoid('elbow_' + k, 0.040, 0.040, 0.040, s)
            P['farm_' + k] = capsule('farm_' + k, 0.27, 0.037, 0.028, material=s)
            P['hand_' + k] = capsule('hand_' + k, 0.09, 0.03, 0.026, sx=0.8, sy=1.25, material=s)
            P['hip_' + k] = ellipsoid('hip_' + k, 0.076, 0.076, 0.076, lm if k == 'L' else s)
            P['thigh_' + k] = capsule('thigh_' + k, 0.42, 0.076, 0.052, material=lm if k == 'L' else s)
            P['knee_' + k] = ellipsoid('knee_' + k, 0.058, 0.058, 0.058, lm if k == 'L' else s)
            P['shin_' + k] = capsule('shin_' + k, 0.40, 0.056, 0.037, material=lm if k == 'L' else s)
            P['ankle_' + k] = ellipsoid('ankle_' + k, 0.036, 0.036, 0.036, lm if k == 'L' else s)
            P['foot_' + k] = capsule('foot_' + k, 0.21, 0.048, 0.030, sx=1.4, sy=0.95, material=lm if k == 'L' else s)

    def set_error(self, amount):
        """amount 0..1 -> blend skin to red on the working leg (L)."""
        red = (0.86, 0.06, 0.06)
        c = [self.skin_color[i] * (1 - amount) + red[i] * amount for i in range(3)]
        b = self.leg_mat.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*c, 1)
        # a little emission so the red stays vivid in shadow
        try:
            b.inputs["Emission Color"].default_value = (*red, 1)
            b.inputs["Emission Strength"].default_value = 0.12 * amount
        except KeyError: pass

    def update(self, J):
        P = self.parts
        place_ell(P['pelvis'], J['pelvis'])
        place(P['abdomen'], J['pelvis'], J['chest'])
        place_ell(P['chest'], J['chest'])
        place(P['neck'], J['neck0'], J['neck1'])
        place_ell(P['head'], J['head'])
        for k in 'LR':
            place_ell(P['shoulder_' + k], J['shoulder_' + k])
            place(P['uarm_' + k], J['shoulder_' + k], J['elbow_' + k])
            place_ell(P['elbow_' + k], J['elbow_' + k])
            place(P['farm_' + k], J['elbow_' + k], J['wrist_' + k])
            place(P['hand_' + k], J['wrist_' + k], J['handend_' + k], side=(0, 0, 1))
            place_ell(P['hip_' + k], J['hip_' + k])
            place(P['thigh_' + k], J['hip_' + k], J['knee_' + k])
            place_ell(P['knee_' + k], J['knee_' + k])
            place(P['shin_' + k], J['knee_' + k], J['ankle_' + k])
            place_ell(P['ankle_' + k], J['ankle_' + k])
            place(P['foot_' + k], J['heel_' + k], J['toe_' + k], side=J['side_' + k])
