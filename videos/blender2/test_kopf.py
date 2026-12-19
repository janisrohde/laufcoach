import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import bpy, scene, mannequin
out = sys.argv[sys.argv.index('--') + 1]
scene.reset(); cam = scene.studio(res=600)
rig, body, _ = mannequin.build()
me = body.data
print('ATTR', [a.name for a in me.color_attributes], 'maxw', max(d.color[0] for d in me.color_attributes['naht'].data))
for n,(loc,t,l) in {'kopf':((0.5,-0.9,1.75),(0,0,1.62),70),'knie':((0.45,-0.7,0.6),(0.1,0,0.5),70)}.items():
    scene.look_at(cam, loc, t, l); bpy.context.scene.render.filepath=os.path.join(out,n+'.png'); bpy.ops.render.render(write_still=True)
