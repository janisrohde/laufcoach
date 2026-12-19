"""Gemeinsame Bausteine fuer alle Uebungsvideos.

Eine Uebung definiert:
  KEYS   = [(sekunde, {knochen: (rx, ry, rz) in Grad}, {'root': (x,y,z,rx,ry,rz)})]  Schluesselposen
  CAMS   = [(sekunde, ort, ziel, brennweite)]
  FEHLER = [(von_s, bis_s, ['knochen', ...])]   Koerperteile rot faerben
  ANKER  = {'name': ('knochen', (dx,dy,dz))}      Punkte fuer Overlays (Pfeile, Labels) -> meta.json
  setup(rig) -> zusaetzliche Objekte (Band, Matte, Tisch)
  per_frame(f, rig, ctx) -> z. B. Band nachziehen
Rendern: Bild fuer Bild (Eevee, GPU), dazu meta.json mit 2D-Positionen der Anker.
"""
import bpy, math, json, os, sys
from mathutils import Vector, Euler, Quaternion
from bpy_extras.object_utils import world_to_camera_view
sys.path.insert(0, os.path.dirname(__file__))
import scene, mannequin

FPS = 30


def ease(t):  # weich rein und raus
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def sample(keys, sec):
    """keys: Liste (sekunde, wert-tuple/dict). Gibt interpoliertes Ergebnis."""
    if sec <= keys[0][0]:
        return keys[0][1], keys[0][1], 0.0
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if t0 <= sec <= t1:
            return a, b, ease((sec - t0) / max(1e-6, t1 - t0))
    return keys[-1][1], keys[-1][1], 0.0


def pose_at(KEYS, sec):
    a, b, t = sample([(k[0], (k[1], k[2])) for k in KEYS], sec)
    pa, ra = a
    pb, rb = b
    bones = {}
    for n in set(pa) | set(pb):
        va = pa.get(n, (0, 0, 0))
        vb = pb.get(n, (0, 0, 0))
        bones[n] = tuple(lerp(x, y, t) for x, y in zip(va, vb))
    root = tuple(lerp(x, y, t) for x, y in zip(ra.get('root', (0,) * 6), rb.get('root', (0,) * 6)))
    return bones, root


def apply_pose(rig, bones, root):
    rig.location = root[:3]
    rig.rotation_mode = 'XYZ'
    rig.rotation_euler = [math.radians(a) for a in root[3:]]
    for pb in rig.pose.bones:
        pb.rotation_mode = 'YXZ'   # intrinsisch: erst Z (spreizen), dann X (beugen), dann Y (um eigene Achse drehen)
        r = bones.get(pb.name, (0, 0, 0))
        pb.rotation_euler = [math.radians(a) for a in r]


def cam_at(cam, CAMS, sec):
    a, b, t = sample([(c[0], c[1:]) for c in CAMS], sec)
    loc = Vector(a[0]).lerp(Vector(b[0]), t)
    tgt = Vector(a[1]).lerp(Vector(b[1]), t)
    lens = lerp(a[2], b[2], t)
    scene.look_at(cam, loc, tgt, lens)


def error_material(body, rig):
    """Zweites Farbattribut 'fehler' (je Knochen-Gruppe) + Wert-Knoten 'rot' im Material."""
    m = body.data.materials[0]
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    link = p.inputs['Base Color'].links[0]
    src = link.from_socket
    attr = nt.nodes.new('ShaderNodeVertexColor')
    attr.layer_name = 'fehler'
    val = nt.nodes.new('ShaderNodeValue')
    val.name = 'rot'
    val.outputs[0].default_value = 0.0
    mul = nt.nodes.new('ShaderNodeMath')
    mul.operation = 'MULTIPLY'
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    nt.links.new(attr.outputs['Color'], mul.inputs[0])
    nt.links.new(val.outputs[0], mul.inputs[1])
    nt.links.new(mul.outputs[0], mix.inputs['Factor'])
    # Eingaenge A/B fuer RGBA finden
    rgba = [s for s in mix.inputs if s.type == 'RGBA']
    nt.links.new(src, rgba[0])
    rgba[1].default_value = scene.RED
    out_rgba = [s for s in mix.outputs if s.type == 'RGBA'][0]
    nt.links.new(out_rgba, p.inputs['Base Color'])
    # Leuchten fuer den roten Teil
    nt.links.new(mul.outputs[0], p.inputs['Emission Strength'])
    p.inputs['Emission Color'].default_value = scene.RED
    body.data.color_attributes.new('fehler', 'FLOAT_COLOR', 'POINT')
    return val


def set_error_parts(body, parts):
    me = body.data
    attr = me.color_attributes['fehler']
    groups = {body.vertex_groups[n].index for n in parts if n in body.vertex_groups}
    for v in me.vertices:
        w = 0.0
        for g in v.groups:
            if g.group in groups:
                w += g.weight
        w = max(0.0, min(1.0, (w - 0.45) / 0.35))
        attr.data[v.index].color = (w, w, w, 1)
    me.update()


def render(ex, out_dir, seconds, res=1080, frames=None, preview=False):
    """ex: Modul der Uebung."""
    os.makedirs(out_dir, exist_ok=True)
    scene.reset()
    cam = scene.studio(res=res)
    sc = bpy.context.scene
    if preview:
        sc.eevee.taa_render_samples = 8
    rig, body, _ = mannequin.build()
    ctx = ex.setup(rig, body) or {}
    rot = error_material(body, rig)
    last_parts = None
    meta = {'fps': FPS, 'res': res, 'frames': []}
    total = int(seconds * FPS)
    rng = frames or range(total)
    for f in rng:
        sec = f / FPS
        bones, root = ex.pose_fn(sec, rig) if hasattr(ex, 'pose_fn') else pose_at(ex.KEYS, sec)
        apply_pose(rig, bones, root)
        cam_at(cam, ex.CAMS, sec)
        # Fehler-Einfaerbung
        amount, parts = 0.0, None
        for (a, b, ps) in getattr(ex, 'FEHLER_ZEIT', []):
            if a - 0.4 <= sec <= b + 0.4:
                parts = ps
                amount = min(ease((sec - (a - 0.4)) / 0.4), ease(((b + 0.4) - sec) / 0.4))
        if parts and parts != last_parts:
            set_error_parts(body, parts)
            last_parts = parts
        rot.outputs[0].default_value = amount * 0.9
        bpy.context.view_layer.update()
        if hasattr(ex, 'per_frame'):
            ex.per_frame(f, sec, rig, ctx)
            bpy.context.view_layer.update()
        # Anker projizieren
        pts = {}
        for name, (bone, off) in ex.ANKER.items():
            if bone is None:
                w = Vector(off)          # fester Weltpunkt (z. B. Wand)
            else:
                pb = rig.pose.bones[bone]
                w = rig.matrix_world @ pb.matrix @ Vector(off)
            c = world_to_camera_view(sc, cam, w)
            pts[name] = [round(c.x, 4), round(1 - c.y, 4)]
        meta['frames'].append(pts)
        if not os.environ.get('NUR_META'):
            sc.render.filepath = os.path.join(out_dir, f'{f:04d}.png')
            bpy.ops.render.render(write_still=True)
    with open(os.path.join(out_dir, 'meta.json'), 'w') as fh:
        json.dump(meta, fh)
    print('FERTIG', out_dir, len(meta['frames']))
