import sys,glob
from PIL import Image,ImageDraw
d,o,cols,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);F=sorted(glob.glob(d+'/f*.jpg'));h=w*16//9
S=Image.new('RGB',(cols*w,-(-len(F)//cols)*h))
for i,f in enumerate(F):
    m=Image.open(f).resize((w,h));ImageDraw.Draw(m).text((4,4),f"{int(f[-8:-4])/30:.1f}s",fill=(255,0,90));S.paste(m,(i%cols*w,i//cols*h))
S.save(o,quality=88)
