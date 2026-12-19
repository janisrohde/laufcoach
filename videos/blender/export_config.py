"""python3 export_config.py <exercise> <meta.json> <out_dir>  -> writes <out_dir>/data.json for the Remotion overlay"""
import bpy  # noqa: provides mathutils
import sys, os, json, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ex = importlib.import_module('exercises.' + sys.argv[1])
meta = json.load(open(sys.argv[2]))
data = dict(title=ex.TITLE, fps=ex.FPS, duration=ex.DURATION,
            phases=[dict(name=p[0], start=p[1], end=p[2], mode=p[3]) for p in ex.PHASES],
            captions=ex.CAPTIONS, frames=[meta[str(i)] for i in range(len(meta))])
os.makedirs(sys.argv[3], exist_ok=True)
json.dump(data, open(os.path.join(sys.argv[3], 'data.json'), 'w'))
print('frames', len(data['frames']))
