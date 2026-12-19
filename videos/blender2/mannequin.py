"""Mannequin-Figur fuer die Laufcoach-Erklaervideos (Remake 12-2026).

Glatter Koerper aus Skin-Modifier + Subdivision, echtes Skelett mit Auto-Gewichten.
Konvention: Figur steht in der Ruhepose, schaut nach -Y, Z ist oben, Einheit Meter.
Alle Knochen haben in der Ruhepose ihre lokale X-Achse = Welt-X (seitlich), damit gilt:
  rot X  = Beugen/Strecken (Sagittalebene)
  rot Z  = seitlich wegspreizen / heranziehen
  rot Y  = Drehen um die eigene Achse (Bein nach innen/aussen drehen, Fuss kanten)
"""
import bpy, bmesh
from mathutils import Vector, Matrix

FIG_COLOR = (0.69, 0.71, 0.76, 1)   # #D9DCE3 in linear etwa
JOINT_COLOR = (0.42, 0.45, 0.52, 1)

# ---------- Gelenkpunkte (Ruhepose) ----------
def joints():
    J = {}
    J['pelvis'] = (0, 0.0, 0.96)
    J['spine'] = (0, 0.0, 1.10)
    J['chest'] = (0, 0.0, 1.30)
    J['neck'] = (0, 0.0, 1.47)
    J['headbase'] = (0, -0.005, 1.55)
    J['headtop'] = (0, -0.005, 1.78)
    for s, x in (('L', 1), ('R', -1)):
        J['hip.' + s] = (0.095 * x, 0.0, 0.93)
        J['knee.' + s] = (0.10 * x, -0.01, 0.52)
        J['ankle.' + s] = (0.10 * x, 0.015, 0.09)
        J['heel.' + s] = (0.10 * x, 0.065, 0.035)
        J['mid.' + s] = (0.105 * x, -0.06, 0.045)
        J['ball.' + s] = (0.11 * x, -0.135, 0.025)
        J['toe.' + s] = (0.10 * x, -0.20, 0.02)          # kleine Zehen-Spitze (Mitte)
        J['bigtoe.' + s] = (0.085 * x, -0.215, 0.022)    # grosse Zehe
        J['smalltoe.' + s] = (0.135 * x, -0.17, 0.018)   # kleiner Zeh
        J['thighA.' + s] = (0.10 * x, -0.012, 0.80)
        J['thighB.' + s] = (0.10 * x, -0.018, 0.66)
        J['calfA.' + s] = (0.10 * x, 0.012, 0.42)
        J['calfB.' + s] = (0.10 * x, 0.02, 0.33)
        J['calfC.' + s] = (0.10 * x, 0.02, 0.20)
        J['bicep.' + s] = (0.205 * x, 0.012, 1.29)
        J['foreA.' + s] = (0.218 * x, 0.012, 1.04)
        J['clav.' + s] = (0.04 * x, 0.0, 1.43)
        J['shoulder.' + s] = (0.2 * x, 0.01, 1.42)
        J['elbow.' + s] = (0.215 * x, 0.02, 1.13)
        J['wrist.' + s] = (0.225 * x, 0.0, 0.88)
        J['palm.' + s] = (0.228 * x, -0.005, 0.81)
        for i, (dx, l) in enumerate(((-0.025, 0.085), (-0.008, 0.095), (0.008, 0.09), (0.023, 0.075))):
            J[f'f{i}.{s}'] = ((0.228 + dx * 0.0) * x, -0.005 + dx, 0.81 - l)
        J['thumb.' + s] = (0.215 * x, -0.045, 0.80)
    return {k: Vector(v) for k, v in J.items()}

# Kanten: (von, nach, radius_von(x,y), radius_nach)
def edges():
    E = []
    E += [('pelvis', 'spine'), ('spine', 'chest'), ('chest', 'neck'), ('neck', 'headbase')]
    for s in 'LR':
        E += [('pelvis', 'hip.' + s), ('hip.' + s, 'thighA.' + s), ('thighA.' + s, 'thighB.' + s),
              ('thighB.' + s, 'knee.' + s), ('knee.' + s, 'calfA.' + s), ('calfA.' + s, 'calfB.' + s),
              ('calfB.' + s, 'calfC.' + s), ('calfC.' + s, 'ankle.' + s),
              ('ankle.' + s, 'heel.' + s), ('ankle.' + s, 'mid.' + s), ('mid.' + s, 'ball.' + s),
              ('ball.' + s, 'toe.' + s), ('ball.' + s, 'bigtoe.' + s), ('ball.' + s, 'smalltoe.' + s),
              ('chest', 'clav.' + s), ('clav.' + s, 'shoulder.' + s), ('shoulder.' + s, 'bicep.' + s), ('bicep.' + s, 'elbow.' + s),
              ('elbow.' + s, 'foreA.' + s), ('foreA.' + s, 'wrist.' + s), ('wrist.' + s, 'palm.' + s), ('wrist.' + s, 'thumb.' + s)]
        E += [('palm.' + s, f'f{i}.' + s) for i in range(4)]
    return E

RADIUS = {
    'pelvis': (0.15, 0.105), 'spine': (0.14, 0.098), 'chest': (0.19, 0.118), 'neck': (0.04, 0.042),
    'headbase': (0.036, 0.036),
}
for s in 'LR':
    RADIUS.update({
        'hip.' + s: (0.092, 0.092), 'thighA.' + s: (0.085, 0.088), 'thighB.' + s: (0.07, 0.072),
        'knee.' + s: (0.052, 0.054), 'calfA.' + s: (0.055, 0.058), 'calfB.' + s: (0.056, 0.062),
        'calfC.' + s: (0.04, 0.042), 'ankle.' + s: (0.034, 0.036),
        'bicep.' + s: (0.046, 0.048), 'foreA.' + s: (0.04, 0.036),
        'heel.' + s: (0.032, 0.03), 'mid.' + s: (0.04, 0.024), 'ball.' + s: (0.045, 0.02),
        'toe.' + s: (0.012, 0.012), 'bigtoe.' + s: (0.014, 0.013), 'smalltoe.' + s: (0.01, 0.01),
        'clav.' + s: (0.045, 0.04), 'shoulder.' + s: (0.05, 0.048), 'elbow.' + s: (0.036, 0.036),
        'wrist.' + s: (0.026, 0.022), 'palm.' + s: (0.04, 0.016), 'thumb.' + s: (0.011, 0.011),
    })
    for i in range(4):
        RADIUS[f'f{i}.' + s] = (0.0085, 0.0085)

SCALE = 1.38

# ---------- Knochen ----------
# name: (head-Gelenk, tail-Gelenk, parent)
def bones():
    B = {
        'hips': ('pelvis', 'spine', None),
        'spine': ('spine', 'chest', 'hips'),
        'chest': ('chest', 'neck', 'spine'),
        'neck': ('neck', 'headbase', 'chest'),
        'head': ('headbase', 'headtop', 'neck'),
    }
    for s in 'LR':
        B.update({
            'thigh.' + s: ('hip.' + s, 'knee.' + s, 'hips'),
            'shin.' + s: ('knee.' + s, 'ankle.' + s, 'thigh.' + s),
            'foot.' + s: ('ankle.' + s, 'ball.' + s, 'shin.' + s),
            'toes.' + s: ('ball.' + s, 'toe.' + s, 'foot.' + s),
            'clav.' + s: ('clav.' + s, 'shoulder.' + s, 'chest'),
            'upperarm.' + s: ('shoulder.' + s, 'elbow.' + s, 'clav.' + s),
            'forearm.' + s: ('elbow.' + s, 'wrist.' + s, 'upperarm.' + s),
            'hand.' + s: ('wrist.' + s, 'palm.' + s, 'forearm.' + s),
        })
    return B


def _material(name, color, rough=0.38, coat=0.25):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = color
    p.inputs['Roughness'].default_value = rough
    if 'Coat Weight' in p.inputs:
        p.inputs['Coat Weight'].default_value = coat
        p.inputs['Coat Roughness'].default_value = 0.25
    return m


def build(name='Figur', toes5=False):
    J = joints()
    EDG = [e for e in edges() if not (toes5 and e[1].split('.')[0] in ('toe', 'bigtoe', 'smalltoe'))]
    used = {n for e in EDG for n in e}
    names = [n for n in J if n in used]
    idx = {n: i for i, n in enumerate(names)}
    me = bpy.data.meshes.new(name + '_skel')
    me.from_pydata([J[n] for n in names], [(idx[a], idx[b]) for a, b in EDG], [])
    ob = bpy.data.objects.new(name + '_skel', me)
    bpy.context.collection.objects.link(ob)
    skin = ob.modifiers.new('skin', 'SKIN')
    skin.use_smooth_shade = True
    skin.branch_smoothing = 1.0
    for n, i in idx.items():
        sv = me.skin_vertices[0].data[i]
        r = RADIUS.get(n, (0.03, 0.03))
        if toes5 and n.startswith('ball.'): r = (0.062, 0.021)
        if toes5 and n.startswith('mid.'): r = (0.046, 0.026)
        sv.radius = (r[0] * SCALE, r[1] * SCALE)
        sv.use_root = (n == 'pelvis')
    sub = ob.modifiers.new('sub', 'SUBSURF')
    sub.levels = 3
    sub.render_levels = 3
    dg = bpy.context.evaluated_depsgraph_get()
    body_me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob)
    body = bpy.data.objects.new(name, body_me)
    bpy.context.collection.objects.link(body)

    # Kopf: glattes Ei, leicht nach vorn geneigt, kein Gesicht
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=1)
    for v in bm.verts:
        v.co.x *= 0.088
        v.co.y *= 0.105
        v.co.z *= 0.118
        v.co += Vector((0, -0.012, 1.655))
    head_me = bpy.data.meshes.new('head')
    bm.to_mesh(head_me)
    bm.free()
    head = bpy.data.objects.new('head', head_me)
    bpy.context.collection.objects.link(head)
    for p in head_me.polygons:
        p.use_smooth = True
    for p in body_me.polygons:
        p.use_smooth = True

    mat = _seam_material()
    for o in (body, head):
        o.data.materials.append(mat)

    # Kopf in den Koerper einfuegen
    bpy.ops.object.select_all(action='DESELECT')
    head.select_set(True)
    body.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    paint_seams(body, J)

    # Skelett
    arm_data = bpy.data.armatures.new(name + '_rig')
    rig = bpy.data.objects.new(name + '_rig', arm_data)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for bn, (h, t, par) in bones().items():
        b = arm_data.edit_bones.new(bn)
        b.head = J[h]
        b.tail = J[t]
        b.align_roll(Vector((0, 0, 1)) if abs((J[t] - J[h]).normalized().z) < 0.7 else Vector((0, -1, 0)))
        eb[bn] = b
    for bn, (h, t, par) in bones().items():
        if par:
            eb[bn].parent = eb[par]
            eb[bn].use_connect = False
    # Roll so setzen, dass lokales X = Welt-X (fuer alle Knochen)
    for bn, b in eb.items():
        y = (b.tail - b.head).normalized()
        want_x = Vector((1, 0, 0))
        if abs(y.x) > 0.8:          # seitliche Knochen (Schluesselbein): X entlang Welt-Y
            want_x = Vector((0, 1, 0))
        z = want_x.cross(y)
        if z.length < 1e-4:
            continue
        b.align_roll(z.normalized())
    bpy.ops.object.mode_set(mode='OBJECT')

    # Binden mit Auto-Gewichten
    bpy.ops.object.select_all(action='DESELECT')
    body.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    body.name = name
    return rig, body, []


SEAMS = [  # (Gelenk, Richtung-zu, Radius) -> feine dunkle Naht wie beim Holz-Mannequin
    ('knee', 'calfA', 0.075), ('elbow', 'foreA', 0.055), ('ankle', 'mid', 0.05),
    ('wrist', 'palm', 0.04),
]


def paint_seams(body, J):
    me = body.data
    attr = me.color_attributes.new('naht', 'FLOAT_COLOR', 'POINT')
    for v in me.vertices:
        w = 0.0
        for s in 'LR':
            for a, b, rad in SEAMS:
                c = J[a + '.' + s]
                d = (J[b + '.' + s] - c).normalized()
                rel = v.co - c
                ax = rel.dot(d)
                radial = (rel - d * ax).length
                if radial < rad * SCALE:
                    w = max(w, max(0.0, 1 - abs(ax) / 0.011))
        # Hals-Naht
        rel = v.co - J['neck']
        if abs(rel.z + 0.01) < 0.007 and (rel.x * rel.x + rel.y * rel.y) ** 0.5 < 0.1:
            w = max(w, 1 - abs(rel.z + 0.01) / 0.007)
        attr.data[v.index].color = (w, w, w, 1)


def _seam_material():
    m = bpy.data.materials.new('Mannequin')
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = 0.42
    if 'Coat Weight' in p.inputs:
        p.inputs['Coat Weight'].default_value = 0.2
    ca = nt.nodes.new('ShaderNodeVertexColor')
    ca.layer_name = 'naht'
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = FIG_COLOR
    ramp.color_ramp.elements[1].position = 0.55
    ramp.color_ramp.elements[1].color = JOINT_COLOR
    nt.links.new(ca.outputs['Color'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    return m


# ---------- Fuenf einzelne Zehen fuer Nahaufnahmen (wie eine Glieder-Puppe) ----------
# (seitlich ab Ballen nach innen negativ, vorn, Laenge, Radius)
TOES = [(-0.030, 0.012, 0.050, 0.0165), (-0.004, 0.018, 0.043, 0.0115), (0.017, 0.014, 0.038, 0.0105), (0.036, 0.006, 0.033, 0.010), (0.053, -0.006, 0.028, 0.0095)]


def toe_objects(body):
    out = {}
    for s in 'LR':
        for i, (dx, fy, ln, r) in enumerate(TOES):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=24, ring_count=16)
            o = bpy.context.active_object
            for v in o.data.vertices:       # Kapsel entlang -Y, Gelenk im Ursprung
                y = v.co.y
                v.co = Vector((v.co.x * r, (-ln if y < 0 else 0) + y * r, v.co.z * r * 0.85))
            for p in o.data.polygons: p.use_smooth = True
            m = _material('Zeh' + s, FIG_COLOR); o.data.materials.append(m)
            o.rotation_mode = 'QUATERNION'; out[(s, i)] = o
    return out


def place_toes(objs, st, J, amt={}):
    import math
    for q in 'LR':
      p = bpy.data.materials['Zeh' + q].node_tree.nodes['Principled BSDF']; a = amt.get(q, 0) * .9
      p.inputs['Base Color'].default_value = [x + (y - x) * a for x, y in zip(FIG_COLOR, (1, .043, .043, 1))]; p.inputs['Emission Color'].default_value = (1, .043, .043, 1); p.inputs['Emission Strength'].default_value = a
    for (s, i), o in objs.items():
        g = 1 if s == 'L' else -1
        dx, fy, ln, r = TOES[i]
        Rt = J['Rt' + s]
        base = J['ball' + s] + Rt @ Vector((dx * g, -fy + 0.022, -0.004 + (0.004 if i == 0 else 0)))
        up = st.get(f'B{i + 1}{s}', 0.0)
        R = Rt @ Matrix.Rotation(math.radians(-up), 3, 'X') @ Matrix.Rotation(math.radians(-g * (i - 1) * 4), 3, 'Z')
        o.location = base; o.rotation_quaternion = R.to_quaternion()


def arch_keys(body):
    """Formschluessel: Fussgewoelbe hoch, Ballen etwas zur Ferse (kurzer Fuss)."""
    import math
    body.shape_key_add(name='Basis'); out = {}
    for s in 'LR':
        g = 1 if s == 'L' else -1; k = body.shape_key_add(name='arch' + s); k.value = 0; k.slider_max = 1; k.slider_min = -1
        for v in body.data.vertices:
            x, y, z = v.co.x * g, v.co.y, v.co.z
            if 0 < x < .2 and z < .10 and -.2 < y < .06:
                w = math.exp(-((y + .045) / .045) ** 2) * max(0, 1 - max(0, z - .02) / .08) * max(0.15, min(1, (.135 - x) / .05))
                k.data[v.index].co = Vector((v.co.x, y, z + .020 * w))
        out[s] = k
    return out


def belly_key(body):
    import math
    if not body.data.shape_keys: body.shape_key_add(name='Basis')
    k = body.shape_key_add(name='bauch'); k.value = 0
    for v in body.data.vertices:
        x, y, z = v.co
        if abs(x) < .17 and .92 < z < 1.32 and y < .06:
            w = math.exp(-((z - 1.10) / .09) ** 2) * math.exp(-(x / .11) ** 2)
            k.data[v.index].co = Vector((x * (1 + .10 * w), y - .045 * w * (1 if y < 0 else .3), z))
    return k
