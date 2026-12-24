import numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly
import json
A=json.load(open('warp_anchors.json'));M=lambda t:float(np.interp(t,A['old'],A['new']))  # shot timeline -> finished video
SR=48000;D=A['end'];N=int(D*SR);r=np.random.default_rng(3)
sfx=np.zeros((N,2));mus=np.zeros((N,2))
T=lambda d:np.arange(int(d*SR))/SR
def bp(x,lo,hi,o=2):
    if lo and hi: s=butter(o,[lo,hi],'band',fs=SR,output='sos')
    elif lo: s=butter(o,lo,'high',fs=SR,output='sos')
    else: s=butter(o,hi,'low',fs=SR,output='sos')
    return sosfilt(s,x)
def put(b,x,t,g=1,pan=0):
    i=int(t*SR);x=x[:max(0,N-i)];b[i:i+len(x),0]+=x*g*min(1,1-pan);b[i:i+len(x),1]+=x*g*min(1,1+pan)
nz=lambda d:r.standard_normal(int(d*SR))
def env(d,a,rel):
    t=T(d);return np.minimum(1,t/a)*np.minimum(1,np.maximum(0,(d-t))/rel)
def sweep(d,f0,f1,k=1): t=T(d);f=f0+(f1-f0)*(t/d)**k;return np.sin(2*np.pi*np.cumsum(f)/SR)
def whoosh(d=.5,lo=300,hi=2500,pk=.5):
    t=T(d);x=nz(d);out=np.zeros_like(x);n=8
    for i in range(n):
        c=lo*(hi/lo)**(i/(n-1));w=np.exp(-((t/d-pk*(.5+i/(n-1)))/.22)**2);out+=bp(x,c*.7,c*1.4)*w
    return out*.8
def thud(f=70,d=.35,n=.3): t=T(d);return np.sin(2*np.pi*(f*t+f*.6*(1-np.exp(-t*30))/30))*np.exp(-t*13)+n*bp(nz(d),200,1500)*np.exp(-t*50)
def ding(f,d=1.2,p=((1,1),(2.76,.5),(5.4,.25),(8.9,.1)),k=5): t=T(d);return sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*k*(.6+m*.35)) for m,a in p)
def pop(f=500,d=.09): t=T(d);return np.sin(2*np.pi*np.cumsum(f*(1+2.2*t/d))/SR)*np.exp(-t*28)
def clank(f=320,d=.5): return ding(f,d,((1,.7),(1.52,.6),(2.33,.6),(3.67,.4),(5.1,.3)),9)+.4*bp(nz(d),1500,6000)*np.exp(-T(d)*60)
def thunder(d=2.6):
    t=T(d);x=bp(nz(d),0,220,3)*3*(np.exp(-t*1.5)*(1+.7*np.interp(t,np.linspace(0,d,26),r.random(26)*2-1)));return x+bp(nz(d),400,3500)*np.exp(-t*14)*1.2
def amb(a,b,lo,hi,g,mod=.3,fr=.25,fa=.4):
    a,b=M(a),M(b)
    d=b-a;t=T(d);x=np.stack([bp(nz(d),lo,hi) for _ in 'ab'],1);m=1+mod*np.sin(2*np.pi*fr*t+r.random()*6);e=np.minimum(1,t/fa)*np.minimum(1,(d-t)/fa);i=int(a*SR);x=(x*(m*e)[:,None])[:N-i];sfx[i:i+len(x)]+=x*g
P=lambda x,t,*a,**k:put(sfx,x,M(t),*a,**k)
# ambience
amb(0,27.7,150,700,.018);amb(7.3,12.7,200,1800,.11,.6,.35);amb(27.6,31.45,150,1500,.17,.5,.5);amb(28.2,34.05,2500,9000,.055,.1);amb(31.4,34.05,150,1200,.15,.5,.45)
amb(34.05,38.65,150,900,.05,.3,.4);amb(38.6,42.35,300,2500,.03,.4,.2);amb(48.6,51.5,150,900,.05);amb(51.5,58.8,200,1600,.15,.5,.5);amb(51.5,58.8,2500,9000,.055,.1);amb(58.8,64.1,150,900,.045)
# hook pour
for i in range(26):P(pop(170+r.random()*230,.07),.02+i*.082+r.random()*.03,.34*(1 if i<22 else .5),r.random()*.4-.4)
P(bp(nz(2.2),700,3500)*env(2.2,.05,.4),0,.07)
P(sweep(1.1,70,150)*env(1.1,.3,.3)+.5*sweep(1.1,143,301)*env(1.1,.3,.3),2.5,.22);P(ding(880,1.6,k=3),3.35,.13);P(ding(1318,1.4,k=3),3.5,.09)
P(whoosh(.5),4.0,.3)
t=T(1.75);P(bp(nz(1.75),250,1800)*(.5+.5*np.sign(np.sin(2*np.pi*13*t)))*env(1.75,.15,.2),5.7,.2);P(sweep(1.6,640,560)*(1+.5*np.sin(2*np.pi*9*T(1.6)))*env(1.6,.2,.3),5.75,.035)
P(whoosh(1.1,200,1600),7.3,.4);P(sweep(.8,90,60)*env(.8,.3,.4)+.3*whoosh(.8,500,3000),8.15,.38);P(whoosh(1.2,250,2500,.6),9.4,.35)
for a in(10.6,11.0,11.9):P(np.sin(2*np.pi*np.cumsum(1350+500*np.sin(np.pi*T(.28)/.28)+60*np.sign(np.sin(2*np.pi*38*T(.28))))/SR)*env(.28,.05,.12),a,.05,.4)
P(whoosh(.45),13.45,.35)
for i,a in enumerate(np.linspace(13.75,15.2,7)):P(thud(95+8*(i%2),.2,.5),a,.35)
P(whoosh(.5),15.3,.3)
for i in range(4):P(ding(1500+i*330,.8,k=6),16.0+i*.17,.05)
P(whoosh(.3),17.45,.25);P(sweep(1.0,700,2300,1.6)*env(1.0,.3,.1)*(1+.3*np.sin(2*np.pi*24*T(1.0))),17.6,.05);P(bp(nz(1.9),2500,9000)*env(1.9,.2,.5),18.1,.05);P(thud(60,.4),18.57,.6)
for a in(20.7,21.1,21.5,21.9,22.25):P(clank(900,.12),a,.09,-.3)
for i,a in enumerate((22.55,22.95,23.2)):
    P(pop(260+i*60,.12),a,.5,-.1);P(clank(300+i*50),a,.24);P(clank(210,.4),a+.42,.2,.2);d=.5;P(bp(nz(d),120,700)*(.6+.4*np.sin(2*np.pi*11*T(d)))*env(d,.03,.3),a+.45,.22,.3)
for i in range(3):P(thud(120,.12,.6),23.72+i*.09,.3)
P(whoosh(.6,300,3500,.4),24.0,.45);P(sweep(.55,900,260)*env(.55,.03,.1),24.15,.05);P(thud(55,.5,.8),24.72,.7);P(clank(180,.4),24.75,.12)
P(ding(1046,1.4,k=3.5),26.45,.12);P(whoosh(1.0,120,900,.7),27.55,.4)
P(thunder(),28.58,.55);P(thunder(),30.55,.5);P(thunder(2),35.22,.3)
P(clank(1100,.1),32.62,.14);P(clank(900,.1),33.75,.12)
P(pop(520,.12),37.62,.55);P(ding(1568,1.2,k=4),37.66,.13)
P(whoosh(.5),38.5,.35)
for a in(39.15,39.5,40.1):
    P(np.sin(2*np.pi*np.cumsum(420+180*np.sin(np.pi*T(.22)/.22)+30*np.sin(2*np.pi*60*T(.22)))/SR)*env(.22,.04,.08),a,.07,.2)
for i in range(6):P(pop(200+r.random()*200,.08),40.1+i*.14,.2)
P(bp(nz(.9),500,6000)*np.exp(-T(.9)*5),41.02,.42);P(sweep(.7,180,620,.6)*np.exp(-T(.7)*3)*(1+.6*np.sin(2*np.pi*22*T(.7))),41.02,.22);P(thud(210,.18,.3),42.0,.55);P(pop(300,.1),42.0,.3)
for i in range(13):P(ding(700*2**(i/12),.35,k=9),42.87+i*.068,.1,.3)
P(ding(1318,1),44.0,.14);P(whoosh(.35),44.4,.28)
for i in range(4):P(sweep(.4,60,130)*env(.4,.05,.25),44.95+i*.42,.35)
P(thud(65,.4),46.0,.35);P(whoosh(.7,200,2000),46.3,.3);P(clank(260,.6),47.55,.3)
P(ding(2093,.8,k=6),49.55,.16);P(thud(150,.12),49.55,.25)
d=1.95;P((sweep(d,50,210,1.7)+.4*sweep(d,100,420,1.7))*env(d,.4,.06),49.6,.22);P(whoosh(d,200,3500,.9)*env(d,.5,.05),49.6,.4)
for i in range(9):a=49.7+1.7*(i/9)**.6;P(whoosh(.16,500,2500),a,.2)
for a in(51.56,51.83,52.11):P(thud(50,.6,.2),a,.65);P(whoosh(.35,400,5000,.35),a-.06,.6);P(ding(660,.9,k=4),a,.12)
P(whoosh(.5,300,2500),53.3,.35);P(whoosh(.5,300,2500),53.95,.35);P(thud(45,.8,.5),54.62,.8);P(clank(130,.9),54.62,.18)
for i in range(9):P(clank(420+30*(i%3),.1),55.5+i*.07,.12)
P(whoosh(.8,150,1500),55.7,.35)
def horn(d):t=T(d);x=sum(np.sign(np.sin(2*np.pi*f*t))*.3+np.sin(2*np.pi*f*t) for f in(116.5,146.8,174.6));return bp(x,0,900)*env(d,.08,.25)*.3
P(horn(1.5),56.35,.42);t=T(1.7);P(bp(nz(1.7),90,500)*(.5+.5*np.abs(np.sin(2*np.pi*6.3*t)))*env(1.7,.3,.5),56.9,.4);P(sweep(1.0,210,170)*(1+np.sin(2*np.pi*31*T(1.0)))*env(1.0,.2,.4),57.3,.05)
P(whoosh(.4),58.7,.25);P(sweep(.35,190,150)*(1+np.sin(2*np.pi*28*T(.35)))*env(.35,.05,.15),60.1,.08);P(thud(160,.12),60.1,.2)
P(whoosh(.35,400,4000,.3),62.05,.6);P(sweep(.5,300,1100)*env(.5,.02,.15),62.08,.07);d=2.0;P(bp(nz(d),200,1500)*(.5+.5*np.sin(2*np.pi*4.5*T(d)))*env(d,.1,.05),62.1,.22)
P(thud(180,.12,.6),63.15,.25)
# ---- music: quiet marimba + pizz bass + soft pad
def mar(f,d=.5):t=T(d);return (np.sin(2*np.pi*f*t)+.35*np.sin(2*np.pi*3.93*f*t)*np.exp(-t*25)+.1*np.sin(2*np.pi*9.8*f*t)*np.exp(-t*50))*np.exp(-t*8)*np.minimum(1,t/.002)
def piz(f,d=.45):t=T(d);return sum(np.sin(2*np.pi*f*k*t)/k*np.exp(-t*(6+3*k)) for k in range(1,7))*np.minimum(1,t/.003)
def pad(f,d):t=T(d);return sum(np.sin(2*np.pi*f*k*(1+.0008*k)*t+k)/k**1.4 for k in range(1,6))*env(d,min(.5,d/3),min(.6,d/3))
m=lambda n:440*2**((n-69)/12);B=60/112/2
Dm,Gm,A7,Bb,F,C=(50,53,57),(55,58,62),(57,61,64),(58,62,65),(53,57,60),(48,52,55)
def groove(a,b,ch,g=1,dens=1,oct=12):
    a,b=M(a),M(b);i=0;t=a
    while t<b-.05:
        c=ch[(i//8)%len(ch)];s=i%8
        if s in(0,4):put(mus,piz(m(c[0]-12 if s==0 else c[2]-24+12)),t,.5*g,-.1)
        pat=[None,0,1,2,None,2,1,0] if (i//8)%2==0 else [2,None,1,0,1,None,0,2]
        if pat[s] is not None and dens:put(mus,mar(m(c[pat[s]]+oct)),t,.3*g*(.8+.3*r.random()),.25 if s%2 else -.25)
        i+=1;t+=B
groove(0,12.6,[Dm,Dm,Gm,A7]);groove(12.7,24.7,[Dm,Bb,Gm,A7],1.05)
for a,b,c in((27.6,31.4,(38,45,50)),(31.4,34.0,(37,44,49)),(51.5,54.6,(41,48,57)),(54.6,58.8,(38,45,53))):
    for n in c:put(mus,pad(m(n),M(b)-M(a)+.3),M(a),.2)
for i in range(int((M(58.6)-M(52.7))/B)):put(mus,piz(m(38 if i%8<6 else 37),.25),M(52.7)+i*B,.5)
for i in range(int((M(34)-M(28.5))/(B*2))):put(mus,piz(m(38),.3),M(28.5)+i*2*B,.45)
groove(34.1,38.5,[Dm,A7],.9);groove(38.7,42.3,[F,C],1.1,oct=24);groove(42.4,48.5,[F,Bb,C,F],1)
for i in range(26):put(mus,mar(m([50,53,57,62,65,69][i%6]+(i//6)*2+12),.4),M(48.7+i*.108),.12+.012*i,(-1)**i*.3)
for a,c in((51.56,(53,57,60,65)),(51.83,(55,58,62,67)),(52.11,(57,61,64,69))):
    for n in c:put(mus,mar(m(n+12),.9),M(a),.35);put(mus,piz(m(n-12),.8),M(a),.25)
groove(58.9,62.0,[Dm,A7],.95);groove(62.1,63.75,[Dm],1.1,oct=24)
for n in(38,50,62,74):put(mus,piz(m(n),.35),M(63.8),.45)
v,_=sf.read('vo/narr.wav');v=v if v.ndim==1 else v[:,0];v=np.pad(v,(0,max(0,N-len(v))))[:N]
rm=lambda x:np.sqrt((x[np.abs(x)>1e-3]**2).mean())
vr=rm(v);mus*=vr*10**(-19/20)/rm(mus);
e=np.abs(v);k=int(.12*SR);e=np.convolve(e,np.ones(k)/k,'same');duck=1-.4*np.clip(e/vr*1.2,0,1)
sfx*=.62*vr/.12*.55
print('vr',vr,'sfx rms rel dB',20*np.log10(rm(sfx)/vr))
mix=v[:,None]+(mus+sfx)*duck[:,None];mix=np.tanh(mix*1.0/max(1,np.abs(mix).max()/1.2))
f=int(.12*SR);mix[-f:]*=np.linspace(1,0,f)[:,None]
sf.write('mix_raw.wav',mix*.8,SR,subtype='PCM_24')
