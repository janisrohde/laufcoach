import sys
from PIL import Image
L=sys.argv[2:]; D='C:/Users/Admin/Desktop/Lauftraining/videos/remotion/check/'
I=[Image.open(D+i+'_sheet.jpg') for i in L]; o=Image.new('RGB',(max(i.width for i in I),420*len(I)))
for k,i in enumerate(I): o.paste(i,(0,420*k))
o.resize((o.width*3//4,o.height*3//4)).save(D+sys.argv[1],quality=85)
