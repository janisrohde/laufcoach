"""Testbilder der Figur: vorne, seitlich, Fuss-Nah, Hand-Nah. Aufruf:
blender -b -P test_figur.py -- OUTDIR"""
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import scene, mannequin

out = sys.argv[sys.argv.index('--') + 1]
os.makedirs(out, exist_ok=True)
scene.reset()
cam = scene.studio(res=800)
rig, body, rings = mannequin.build()
# leichte Testpose: rechtes Knie gebeugt, linker Arm vor
pb = rig.pose.bones
for b in pb:
    b.rotation_mode = 'XYZ'
pb['thigh.R'].rotation_euler = (math.radians(-35), 0, 0)
pb['shin.R'].rotation_euler = (math.radians(60), 0, 0)
pb['upperarm.L'].rotation_euler = (math.radians(-50), 0, 0)
pb['forearm.L'].rotation_euler = (math.radians(-40), 0, 0)
pb['foot.L'].rotation_euler = (0, math.radians(25), 0)

shots = {
    'vorne': ((0.9, -3.4, 1.5), (0, 0, 0.95), 45),
    'seite': ((3.4, -0.6, 1.3), (0, 0, 0.9), 45),
    'fuss': ((0.55, -0.75, 0.35), (0.1, -0.05, 0.06), 60),
    'hand': ((0.55, -0.7, 1.05), (0.22, -0.1, 0.95), 60),
}
for n, (loc, tgt, lens) in shots.items():
    scene.look_at(cam, loc, tgt, lens)
    bpy.context.scene.render.filepath = os.path.join(out, n + '.png')
    bpy.ops.render.render(write_still=True)
print('FERTIG')
