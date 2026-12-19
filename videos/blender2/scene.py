"""Studio im Beast-Games-Erklaer-Look: einfarbig Cyan-Blau, glaenzender Boden, Figur hellgrau.
Siehe remake/STIL-BIBEL.md Abschnitt 0."""
import bpy, math
from mathutils import Vector


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1,)


BLUE_DARK = srgb('#0B2A4F')
BLUE_MID = srgb('#1C5E9C')
BLUE_LIGHT = srgb('#7FD3F5')
GREEN = srgb('#22E06B')
RED = srgb('#FF3B3B')


def mat(name, color, rough=0.5, emit=0.0, metal=0.0, coat=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = color
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if coat and 'Coat Weight' in p.inputs:
        p.inputs['Coat Weight'].default_value = coat
    if emit:
        p.inputs['Emission Color'].default_value = color
        p.inputs['Emission Strength'].default_value = emit
    return m


def cyclorama(w=80, depth=40, back=7, height=30, r=4.0):
    import bmesh
    prof = [(-depth, 0)]
    for i in range(17):
        a = math.radians(i * 90 / 16)
        prof.append((back - r + math.sin(a) * r, r - math.cos(a) * r))
    prof.append((back, height))
    bm = bmesh.new()
    rows = []
    for x in (-w / 2, w / 2):
        rows.append([bm.verts.new((x, y, z)) for (y, z) in prof])
    for i in range(len(prof) - 1):
        bm.faces.new((rows[0][i], rows[0][i + 1], rows[1][i + 1], rows[1][i]))
    me = bpy.data.meshes.new('Kehle')
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new('Boden', me)
    bpy.context.collection.objects.link(o)
    return o


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def studio(res=1080, fps=30):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x = res
    sc.render.resolution_y = res
    sc.render.fps = fps
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    ee = sc.eevee
    for attr, val in (('taa_render_samples', 48), ('use_shadows', True), ('use_raytracing', True),
                      ('fast_gi_method', 'GLOBAL_ILLUMINATION')):
        if hasattr(ee, attr):
            try:
                setattr(ee, attr, val)
            except Exception:
                pass
    # Welt: blau
    w = bpy.data.worlds.new('Welt')
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = BLUE_MID
    bg.inputs['Strength'].default_value = 0.35

    # Hohlkehle (Boden + Rueckwand in einem Stueck)
    floor = cyclorama()
    floor.data.materials.append(mat('Boden', BLUE_MID, rough=0.3, coat=0.4, emit=0.12))
    # Licht: Key (weiss-kuehl), Fill (blau), Rim (cyan) – Figur hebt sich vom Blau ab
    def area(name, loc, rot, energy, color, size):
        L = bpy.data.lights.new(name, 'AREA')
        L.energy = energy
        L.color = color[:3]
        L.size = size
        if name == 'Top':
            L.specular_factor = 0.0
        o = bpy.data.objects.new(name, L)
        o.location = loc
        o.rotation_euler = [math.radians(a) for a in rot]
        bpy.context.collection.objects.link(o)
        return o
    area('Key', (2.2, -2.6, 3.4), (48, 0, 38), 320, (1, 0.98, 0.95), 2.5)
    area('Fill', (-3, -1.5, 2.0), (70, 0, -60), 90, (0.6, 0.8, 1.0), 4)
    area('Rim', (-0.5, 3.0, 2.6), (-55, 0, 180), 450, (0.5, 0.9, 1.0), 2)
    area('Top', (0, 0, 5), (0, 0, 0), 120, (0.8, 0.9, 1.0), 6)

    cam_data = bpy.data.cameras.new('Kamera')
    cam = bpy.data.objects.new('Kamera', cam_data)
    bpy.context.collection.objects.link(cam)
    sc.camera = cam
    cam_data.lens = 40
    return cam


def look_at(cam, loc, target, lens=None):
    cam.location = Vector(loc)
    d = Vector(target) - Vector(loc)
    cam.rotation_mode = 'QUATERNION'
    cam.rotation_quaternion = d.to_track_quat('-Z', 'Y')
    if lens and cam.type == 'CAMERA':
        cam.data.lens = lens


def key_cam(cam, frame, loc, target, lens):
    look_at(cam, loc, target, lens)
    cam.keyframe_insert('location', frame=frame)
    cam.keyframe_insert('rotation_quaternion', frame=frame)
    cam.data.keyframe_insert('lens', frame=frame)


def use_gpu():
    try:
        p = bpy.context.preferences.addons['cycles'].preferences
        p.compute_device_type = 'OPTIX'
        p.get_devices()
        for d in p.devices:
            d.use = d.type == 'OPTIX'
    except Exception as e:
        print('GPU', e)
