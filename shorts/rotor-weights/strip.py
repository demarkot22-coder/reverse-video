import sys
from PIL import Image,ImageDraw
o,cols=sys.argv[1],int(sys.argv[2]);F=[int(x) for x in sys.argv[3].split(',')];w=170;h=302
S=Image.new('RGB',(cols*w,-(-len(F)//cols)*h))
for i,f in enumerate(F):
    m=Image.open(f'work/frames/f{f:04d}.jpg').resize((w,h));ImageDraw.Draw(m).text((3,3),str(f),fill=(255,0,90));S.paste(m,(i%cols*w,i//cols*h))
S.save(o,quality=88)
