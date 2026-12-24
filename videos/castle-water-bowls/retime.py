# Build new word timings and an old-frame <-> new-frame warp from a new voiceover of the same script.
# usage: retime.py heard.json voice.wav words_old.json old_total
import json,sys,re,numpy as np,soundfile as sf
from scipy.optimize import lsq_linear
heard=json.load(open(sys.argv[1]));old=json.load(open(sys.argv[3]));No=int(sys.argv[4])
assert len(heard)==len(old),(len(heard),len(old))
x,sr=sf.read(sys.argv[2],dtype='float32');w=int(.01*sr);r=20*np.log10(np.sqrt((x[:len(x)//w*w].reshape(-1,w)**2).mean(1))+1e-6);loud=r>-42
new=[];snap=0
for i,((t,_,_),(h,s,e,p)) in enumerate(zip(old,heard)):
    k=int(s/.01)
    if k<len(loud) and not loud[k:k+3].any():      # start sits in silence: move to where sound begins
        j=k
        while j<len(loud) and not loud[j:j+3].all() and j<k+70:j+=1
        if j*.01<e:s=j*.01;snap+=1
    new.append([t,round(max(s,new[-1][1]+.03 if new else 0),3),round(e,3)])
o=np.array([w[1]*30 for w in old]);n=np.array([w[1]*30 for w in new])

# Smooth warp: least squares on playback speed. Heavy weight on key beats, light on the rest, speed bounded.
KEY='dance. shiver. pale. under. moves. trembles. jumping floor! screams shovel. breakfast. three, smash ceiling! make. comes roaring blasting tent. fishing? whispers: thousand party, knees, pit, Tiny weeks, But'.split()
W=np.array([6. if t in KEY else 2.5 if i==0 or re.search(r'[.!?]$',old[i-1][0]) else .35 for i,(t,_,_) in enumerate(old)]);W[-1]=20
TAIL=52;Nn=int(round(n[-1]+TAIL));K=4;m=Nn//K+2
def row(q):
    r=np.zeros(m+1);r[0]=1;k=q/K;j=int(k);r[1:1+j]=K;r[1+j]=(k-j)*K;return r
R=[row(q)*w for q,w in zip(n,W)];b=list(o*W);med=(o[-1]-o[0])/(n[-1]-n[0])
D=np.zeros((m-1,m+1))
for j in range(m-1):D[j,1+j]=-1;D[j,2+j]=1
LAM=85;E=np.zeros((m,m+1))
for j in range(m):E[j,1+j]=1
M=np.vstack([R,D*LAM,E*3]);y=np.r_[b,np.zeros(m-1),np.full(m,med*3)]
sol=lsq_linear(M,y,bounds=(np.r_[-1e-9,np.full(m,.42)],np.r_[3,np.full(m,1.35)])).x
knots=sol[0]+np.r_[0,np.cumsum(sol[1:]*K)];g=np.interp(np.arange(Nn),np.arange(m+1)*K,knots);d=np.interp(n,np.arange(Nn),g)-o;v=np.diff(g)
print('snapped',snap,'| frames',Nn,round(Nn/30,2),'s | speed',v.min().round(2),np.median(v).round(2),v.max().round(2),'| max speed step',np.abs(np.diff(v)).max().round(2),'| last story frame',g[-1].round(1))
off=-d/np.interp(n,np.arange(Nn-1),v);print('key beats, output frames late(+)/early(-):',[(old[i][0],round(float(-off[i]*-1),1)) for i in range(len(old)) if W[i]>=6]);print('all words: median',np.median(np.abs(off)).round(1),'p95',np.percentile(np.abs(off),95).round(1),'max',np.abs(off).max().round(1))
json.dump(new,open('web/words.json','w'));json.dump([round(float(z),4) for z in g],open('web/warp.json','w'));json.dump(new,open('work/words.json','w'))
