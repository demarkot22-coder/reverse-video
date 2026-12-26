# python3 render/flashcheck.py film.mp4
# Photosensitivity: no more than three full-area flashes in any second (WCAG 2.3.1). A flash is a pair of opposing swings of
# 10% or more in relative luminance. Measured on the mean of the frame's nine tiles, so moving edges average out and real
# flashing doesn't. Controls: a 3-a-second strobe reads 3 (passes), a 5-a-second strobe reads 5 (fails).
import subprocess,numpy as np,sys
src=sys.argv[1:]; cmd=['ffmpeg','-v','error']+(src if src[0].startswith('-') else ['-i',src[0]])+['-vf','scale=36:63:flags=area,format=rgb24','-f','rawvideo','-']
a=np.frombuffer(subprocess.run(cmd,capture_output=True).stdout,np.uint8).reshape(-1,63,36,3)/255.
lin=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); L=(lin@np.array([.2126,.7152,.0722])).reshape(-1,3,21,3,12).mean((2,4)).reshape(-1,9); n=len(L)
TH=.10; sw=np.zeros((n,9),int)
for k in range(9):
    s=L[:,k]; lo=hi=s[0]; d=0
    for i in range(1,n):
        v=s[i]; lo=min(lo,v); hi=max(hi,v)
        if d<=0 and v-lo>=TH and lo<.8: sw[i,k]=1; d=1; hi=lo=v
        elif d>=0 and hi-v>=TH and v<.8: sw[i,k]=-1; d=-1; lo=hi=v
def ev(sig):
    c=np.stack([np.convolve((sw[:,k]==sig).astype(float),np.ones(3),'same')>0 for k in range(9)],1).sum(1); e=[]
    for i in range(n):
        if c[i]>=3 and (not e or i-e[-1]>2): e.append(i)
    return e
T=sorted([(i,1) for i in ev(1)]+[(i,-1) for i in ev(-1)]); seq=[]
for i,s in T:
    if not seq or seq[-1][1]!=s: seq.append((i,s))
fl=[seq[k+1][0]/30 for k in range(0,len(seq)-1,2)]; cnt=[sum(1 for q in fl if t<=q<t+.97) for t in fl]
print('flashes',len(fl),'| most in one second:',max(cnt or [0]),'|','PASS' if max(cnt or [0])<=3 else 'FAIL','|',[round(t,2) for t in fl])
