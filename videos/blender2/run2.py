"""blender -b -P run2.py -- <id>[,id2] <modus: voll|vorschau|meta> [sekunden a,b,c]   Uebungen: exercises/set_*.py (EX-Registry)"""
import sys, os, glob, importlib, json, time
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D, os.path.join(D, 'exercises')]
import fig, skript
EX = {}
for p in sorted(glob.glob(D + '/exercises/set_*.py')): EX.update(importlib.import_module(os.path.basename(p)[:-3]).EX)
a = sys.argv[sys.argv.index('--') + 1:]
ids = list(EX) if a[0] == 'alle' else a[0].split(',')
ROOT = os.path.dirname(D)
for id in ids:
    ex = EX[id]; fig._rest.clear(); t = time.time()
    sdir = f'{ROOT}/remotion/public/uebungen/{id}'; os.makedirs(sdir, exist_ok=True)
    json.dump(skript.build(id, ex), open(sdir + '/script.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if a[1] == 'vorschau':
        secs = [float(x) for x in a[2].split(',')] if len(a) > 2 else ex.get('look', [1.5, 3.5, 5, 7, 9, 12])
        fig.render(ex, f'{D}/test/{id}', res=400, frames=[int(s * 30) for s in secs], preview=True)
    elif a[1] == 'meta': fig.render(ex, f'{sdir}/frames', meta_only=True)
    else: fig.render(ex, f'{sdir}/frames')
    print('ZEIT', id, round(time.time() - t))
