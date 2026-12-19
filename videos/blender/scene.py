"""Studio scene: light floor, mat, soft lights, camera, resistance band."""
import bpy, math
from rig import V
import figure

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def setup(res=720, samples=24, engine='CYCLES'):
    sc = bpy.context.scene
    sc.render.engine = engine
    sc.render.resolution_x = sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.view_settings.exposure = 0.0
    if engine == 'CYCLES':
        c = sc.cycles
        c.device = 'CPU'; c.samples = samples; c.use_denoising = True
        try: c.denoiser = 'OPENIMAGEDENOISE'
        except Exception: pass
        c.max_bounces = 4; c.diffuse_bounces = 3; c.glossy_bounces = 2
        c.use_adaptive_sampling = True; c.adaptive_threshold = 0.03
        c.sample_clamp_indirect = 4.0
    sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True
    nt = sc.world.node_tree; bg = nt.nodes["Background"]; out = nt.nodes["World Output"]
    bg.inputs[0].default_value = (0.93, 0.945, 0.96, 1); bg.inputs[1].default_value = 0.4
    bg2 = nt.nodes.new('ShaderNodeBackground'); bg2.inputs[0].default_value = (0.90, 0.91, 0.935, 1); bg2.inputs[1].default_value = 1.0
    lp = nt.nodes.new('ShaderNodeLightPath'); mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); nt.links.new(bg.outputs[0], mx.inputs[1])
    nt.links.new(bg2.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs['Surface'])
    # floor
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.001))
    fl = bpy.context.object; fl.name = 'floor'
    fm = figure.mat('floor', (0.90, 0.91, 0.935), rough=0.95, spec=0.05)
    b = fm.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (0.88, 0.9, 0.94, 1); b.inputs['Emission Strength'].default_value = 0.6
    fl.data.materials.append(fm)
    # yoga mat (rounded slab, calm blue-grey so the grey figure pops)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.05, 0, 0.0))
    m = bpy.context.object; m.name = 'mat'; m.scale = (2.5, 0.95, 0.03); m.location.z = -0.0
    bev = m.modifiers.new('b', 'BEVEL'); bev.width = 0.12; bev.segments = 6; bev.limit_method = 'NONE'
    bpy.ops.object.shade_smooth()
    m.data.materials.append(figure.mat('matmat', (0.36, 0.52, 0.64), rough=0.7, spec=0.3))
    m.location.z = -0.012; m.scale = (2.5, 0.95, 0.05)
    # lights
    def area(name, loc, strength, size, color=(1, 1, 1)):
        d = bpy.data.lights.new(name, 'AREA'); d.energy = strength; d.size = size; d.color = color
        o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.location = loc
        t = o.constraints.new('TRACK_TO'); t.target = target; t.track_axis = 'TRACK_NEGATIVE_Z'; t.up_axis = 'UP_Y'
        return o
    global target
    target = bpy.data.objects.new('tgt', None); sc.collection.objects.link(target); target.location = (0, 0, 0.4)
    area('key', (-2.4, -2.6, 4.4), 170, 3.2, (1.0, 0.97, 0.93))
    area('fill', (3.2, -2.5, 2.0), 30, 3.5, (0.92, 0.96, 1.0))
    area('rim', (1.5, 3.5, 3.0), 45, 2.5)
    # camera
    cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam)
    sc.camera = cam; cd.sensor_width = 36; cd.clip_start = 0.1; cd.clip_end = 100
    # band
    bandmat = figure.mat('band', (0.96, 0.74, 0.08), rough=0.55, spec=0.35)
    band = {}
    band['sL'] = figure.capsule('bandL', 1.0, 0.015, 0.015, sx=1.0, sy=0.45, material=bandmat, seg=16, rings=8)
    band['sR'] = figure.capsule('bandR', 1.0, 0.015, 0.015, sx=1.0, sy=0.45, material=bandmat, seg=16, rings=8)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.052, minor_radius=0.0085, major_segments=40, minor_segments=10)
    ring = bpy.context.object; ring.name = 'bandloop'; ring.data.materials.append(bandmat)
    bpy.ops.object.shade_smooth()
    band['loop'] = ring
    return cam, band

def set_camera(cam, p):
    az, el = math.radians(p['az']), math.radians(p['el'])
    t = V(p['target']); d = p['dist']
    cam.location = t + V((d * math.sin(az) * math.cos(el), -d * math.cos(az) * math.cos(el), d * math.sin(el)))
    direction = t - cam.location
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = p['focal']

def update_band(band, J, hand_off=0.03):
    meta = J['_meta']; w = meta['wrap']
    for k, key in (('L', 'sL'), ('R', 'sR')):
        # strand attaches at the middle of the hand
        h0 = J['wrist_' + k] + (J['handend_' + k] - J['wrist_' + k]) * 0.5
        figure.place(band[key], h0, w, side=(0, 1, 0))
    r = band['loop']; ax = meta['foot_axis'].normalized()
    r.location = w
    r.rotation_mode = 'QUATERNION'; r.rotation_quaternion = ax.to_track_quat('Z', 'Y')
