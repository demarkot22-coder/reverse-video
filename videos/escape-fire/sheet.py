import sys,glob
from PIL import Image,ImageDraw
d,o,cols,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
f=sorted(glob.glob(d+"/f*.jpg"))
if len(sys.argv)>5: a,b=map(int,sys.argv[5].split("-")); f=[x for x in f if a<=int(x[-8:-4])<=b]
h=w*16//9; n=-(-len(f)//cols); s=Image.new("RGB",(cols*w,n*h))
for i,x in enumerate(f):
    im=Image.open(x).resize((w,h),Image.LANCZOS); ImageDraw.Draw(im).text((6,4),x[-8:-4]+f" {int(x[-8:-4])/30:.1f}s",fill="yellow",stroke_width=2,stroke_fill="black"); s.paste(im,(i%cols*w,i//cols*h))
s.save(o,quality=88)
