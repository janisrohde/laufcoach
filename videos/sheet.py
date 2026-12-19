import sys,glob
from PIL import Image
D='C:/Users/Admin/Desktop/Lauftraining/videos/blender2/test/'
rows=[[Image.open(p).convert('RGB').resize((330,330)) for p in sorted(glob.glob(D+i+'/*.png'))] for i in sys.argv[1:]]
w=max(map(len,rows)); o=Image.new('RGB',(330*w,330*len(rows)))
for y,r in enumerate(rows):
    for x,im in enumerate(r): o.paste(im,(330*x,330*y))
o.save(D+'sheet.jpg',quality=88)
