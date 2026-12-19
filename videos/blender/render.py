"""Render frames: python3 render.py <exercise_module> --out DIR [--res 720] [--samples 24] [--frames a-b|a,b,c] [--engine CYCLES]
Writes PNG frames + meta.json (screen-space anchors for the Remotion overlays)."""
import sys, os, json, math, argparse, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, importlib
from bpy_extras.object_utils import world_to_camera_view
from rig import V
import scene as S, figure

ap = argparse.ArgumentParser()
ap.add_argument('exercise'); ap.add_argument('--out', default='frames'); ap.add_argument('--res', type=int, default=720)
ap.add_argument('--samples', type=int, default=24); ap.add_argument('--frames', default=None)
ap.add_argument('--engine', default='CYCLES'); ap.add_argument('--meta-only', action='store_true')
a = ap.parse_args()
ex = importlib.import_module('exercises.' + a.exercise)

S.clear()
cam, band = S.setup(a.res, a.samples, a.engine)
man = figure.Mannequin()
N = int(round(ex.DURATION * ex.FPS))
if a.frames:
    if '-' in a.frames: lo, hi = map(int, a.frames.split('-')); idx = range(lo, hi + 1)
    else: idx = [int(x) for x in a.frames.split(',')]
else: idx = range(N)
os.makedirs(a.out, exist_ok=True)
sc = bpy.context.scene
meta = {}

def proj(p):
    c = world_to_camera_view(sc, cam, V(p)); return [c.x, 1 - c.y]

for f in idx:
    t = f / ex.FPS
    J = ex.pose(t); m = J['_meta']
    S.set_camera(cam, ex.cam_at(t)); bpy.context.view_layer.update()
    man.update(J); S.update_band(band, J); man.set_error(m['err'])
    # anchors (normalised 0..1, y down)
    rest = ex.pose(ex.PHASES[1][1])    # a pose at the start of an ankle phase (leg upright, foot at rest tilt 0)
    A0 = V(J['hip_L']) + V(0, 0, 0.82)
    ringc = A0 + V(-0.06, 0, 0.10)
    R = 0.24
    meta[f] = dict(t=t, name=m['name'], mode=m['mode'], amp=m['amp'], err=m['err'], phi=m['phi'],
                   ring=dict(c=proj(ringc), x=[proj(ringc + V(R, 0, 0))[i] - proj(ringc)[i] for i in (0, 1)],
                             y=[proj(ringc + V(0, R, 0))[i] - proj(ringc)[i] for i in (0, 1)]),
                   knee=proj(J['knee_L']), ankle=proj(J['ankle_L']), toe=proj(J['toe_L']),
                   mid=proj((V(J['knee_L']) + V(J['ankle_L'])) / 2),
                   hip=proj(J['hip_L']), up=proj(V(J['hip_L']) + V(0, 0, 0.82)))
    if not a.meta_only:
        sc.render.filepath = os.path.join(a.out, 'f_%04d.png' % f)
        t0 = time.time(); bpy.ops.render.render(write_still=True)
        print('frame', f, '%.1fs' % (time.time() - t0), flush=True)
json.dump(meta, open(os.path.join(a.out, 'meta.json') if not a.frames else os.path.join(a.out, 'meta_part.json'), 'w'))
