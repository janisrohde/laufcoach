"""blender -b -P run.py -- <uebung> <ausgabe> [vorschau] [frames a-b oder a,b,c]"""
import sys, os, importlib
sys.path.insert(0, os.path.dirname(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'exercises'))
import base
args = sys.argv[sys.argv.index('--') + 1:]
ex = importlib.import_module(args[0])
out = args[1]
preview = len(args) > 2 and args[2] == 'vorschau'
frames = None
if len(args) > 3:
    s = args[3]
    if '-' in s:
        a, b = map(int, s.split('-'))
        frames = range(a, b + 1)
    else:
        frames = [int(x) for x in s.split(',')]
base.render(ex, out, ex.SECONDS, res=(540 if preview else 1080), frames=frames, preview=preview)
