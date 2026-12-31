"""export2.py [id …|alle]  Fertige Remotion-Videos (neue Pipeline, blender2/run2.py) in die App legen. Kapitel stehen in script.json -> kapitel."""
import json, subprocess, sys, os, glob
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace('\\', '/'); V = ROOT + '/videos'; OUT = ROOT + '/public/videos'
# id -> (Dateiname, [Schlüssel in der App])
N = {
 'a0': ('A0', ['A0']), 'b0': ('B0', ['B0']), 'b0r': ('B0-Ruecken', ['B0:Start mit Rücken und Schultern (6 min)']),
 'a3w': ('A3-Wandsitz', ['A3:Wandsitz']), 'a3b': ('A3-Buch', ['A3:Runtertippen vom Buch', 'X-knie-1']), 'a5': ('A5', ['A5']), 'a8': ('A8', ['A8', 'B8', '36']),
 'b1': ('B1', ['B1', '51']), 'b3': ('B3', ['B3']), 'b3h': ('B3-Hantel', ['B3:Waage mit Hantel (2 kg)', 'B3:Waage mit Hantel (3 kg)']),
 'b4a': ('B4-Band', ['B4:Rudern mit Band', 'B4']), 'b4b': ('B4-Hantel', ['B4:Rudern mit einer Hantel']), 'b4c': ('B4-Klimmzug', ['B4:Langsam vom Klimmzug runter + Rudern']),
 'b4d': ('B4-ein-Arm', ['B4:Rudern mit einem Arm am Band', '57']), 'b4e': ('B4-Gleichgewicht', ['B4:Rudern mit einem Arm, Gleichgewicht']),
 'b5': ('B5', ['B5']), 'b5p': ('B5-Druecken', ['B5:Drücken mit Band', 'B5:Drücken mit einem Arm, Becken ruhig', '58']), 'b5b': ('B5b', ['B5b']), 'fp63': ('FP63', ['63']),
 'b6a': ('B6-leicht', ['B6:Stütz-Runde leicht (Knie unten)']), 'b6b': ('B6', ['B6', 'B6:Stütz-Runde mit Bein heben', 'B6:Stütz-Runde schwer']), 'b6c': ('B6-schwer', ['B6:Stütz-Runde schwer (Beine gestreckt)']),
 'b6q': ('B6q', ['B6q']), 'b7': ('B7', ['B7']),
 'xk2': ('X-knie-2', ['X-knie-2']), 'xs1f': ('X-schien-1', ['X-schien-1']), 'xi1': ('X-innen-1', ['X-innen-1']), 'xi2': ('X-innen-2', ['X-innen-2']), 'xi3': ('X-innen-3', ['X-innen-3']),
 'xa1': ('X-aussen-1', ['X-aussen-1']), 'xa3': ('X-aussen-3', ['X-aussen-3']), 'xz1': ('X-zeh-1', ['X-zeh-1']), 'xz2': ('X-zeh-2', ['X-zeh-2']), 'xz3': ('X-zeh-3', ['X-zeh-3']),
 'xw3': ('X-wade-3', ['X-wade-3', 'X-ferse-2']), 'xh1': ('X-huefte-1', ['X-huefte-1']), 'xh2': ('X-huefte-2', ['X-huefte-2']), 'xh3': ('X-huefte-3', ['X-huefte-3']),
 'xs1': ('X-schulter-1', ['X-schulter-1']), 'xs2': ('X-schulter-2', ['X-schulter-2']), 'xs3': ('X-schulter-3', ['X-schulter-3']),
 **{k: (k.capitalize(), [k]) for k in ('wade', 'innenwade', 'fusssohle', 'po', 'wadedehnen', 'huefte', 'beinhinten')},
 **{f'n{i}': (f'N{i}', [f'N{i}']) for i in range(1, 9)}, **{k: (k, [k]) for k in ('D3', 'D5', 'D6', 'D7')},
 'fp39': ('FP39', ['39']), 'fp42': ('FP42', ['42']), 'fp44': ('FP44', ['44']), 'fp47': ('FP47', ['47']), 'fp49': ('FP49', ['49', 'PCS']),
}
P = OUT + '/index.json'; idx = json.load(open(P, encoding='utf-8'))


def eins(id):
    name, keys = N[id]; src = f'{V}/remotion/out/{id}.mp4'; s = json.load(open(f'{V}/remotion/public/uebungen/{id}/script.json', encoding='utf-8')); ch = s['kapitel']
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', src, '-vf', 'scale=720:720', '-c:v', 'libx264', '-crf', '25', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', f'{OUT}/{name}.mp4'], check=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', str(ch[1]['t'] + 1.5), '-i', src, '-frames:v', '1', '-vf', 'scale=720:720', '-q:v', '4', f'{OUT}/{name}.jpg'], check=True)
    return {k: {'src': f'videos/{name}.mp4', 'poster': f'videos/{name}.jpg', 'chapters': ch} for k in keys}


ids = list(N) if sys.argv[1:] == ['alle'] else sys.argv[1:]
with ThreadPoolExecutor(3) as ex:
    for r in ex.map(eins, ids): idx.update(r)
json.dump(idx, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(len(ids), 'Videos,', len(idx), 'Schlüssel')
