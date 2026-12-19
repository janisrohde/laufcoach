"""bogen.py id -> check/<id>_sheet.jpg: je Textzeile (caption) ein Bild, mittendrin"""
import json, sys, subprocess, io
from PIL import Image
id = sys.argv[1]; s = json.load(open(f'public/uebungen/{id}/script.json', encoding='utf-8'))
T = [round(e['from'] + (e['to'] - e['from']) * .62, 2) for e in s['elements'] if e['type'] == 'caption']
I = [Image.open(io.BytesIO(subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(t), '-i', f'out/{id}.mp4', '-frames:v', '1', '-vf', 'scale=420:420', '-f', 'image2pipe', '-c:v', 'png', '-'], capture_output=True).stdout)) for t in T]
o = Image.new('RGB', (420 * len(I), 420))
for i, im in enumerate(I): o.paste(im, (420 * i, 0))
o.save(f'check/{id}_sheet.jpg', quality=88)
