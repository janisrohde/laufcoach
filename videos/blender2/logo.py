"""App-Logo: das 3D-Männchen im Sprint, freigestellt. blender -b -P logo.py -- <ordner>"""
import sys, os, bpy, math
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D, D + '/exercises']
import scene, mannequin, fig
from mathutils import Vector as V
out = sys.argv[sys.argv.index('--') + 1]
scene.reset(); cam = scene.studio(1024)
sc = bpy.context.scene; sc.render.film_transparent = True
bpy.data.objects['Boden'].hide_render = True
r = mannequin.build(); rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
lean = (0, -.30, 1)
st = fig.S(P=(0, 0, 1.0), up=(0, -.22, 1), fr=(0, -1, -.2), cup=lean, cfr=(0, -1, -.3), hup=(0, -.12, 1), hfr=(0, -1, -.05),
           lL=(.0, .50, .30), lR=(.0, -.50, .40), qL=20, qR=50, tR=-5,
           cL=(.05, -.30, -.16), cR=(.02, .30, -.08), oL=(.25, -1, .1), oR=(.2, -.6, -1))
M = fig.solve(st)[0]; fig.apply(rig, M)
for n, e, c in (('Key', 520, (1, 1, 1)), ('Rim', 900, (.3, .9, 1))): bpy.data.lights[n].energy = e; bpy.data.lights[n].color = c
bpy.data.objects['Key'].location = (-2.6, -2.4, 3.2); bpy.data.objects['Key'].rotation_euler = (V((0, 0, 1)) - V((-2.6, -2.4, 3.2))).to_track_quat('-Z', 'Y').to_euler()
bpy.data.objects['Rim'].location = (1.5, 2.6, 2.4); bpy.data.objects['Rim'].rotation_euler = (V((0, 0, 1)) - V((1.5, 2.6, 2.4))).to_track_quat('-Z', 'Y').to_euler()
scene.look_at(cam, (-6.2, -1.0, 1.15), (0, 0, .95), 90)
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
sc.render.filepath = out + '/figur.png'; bpy.ops.render.render(write_still=True)
