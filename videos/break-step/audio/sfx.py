"""Synthesised sound effects (no samples, no music) + mix. usage: sfx.py voice.wav out.wav total_seconds"""
import sys,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly
SR=48000;D=float(sys.argv[3]);N=int(D*SR);L=np.zeros((N,2));rng=np.random.default_rng(7)
def bp(x,lo,hi,o=2):return sosfilt(butter(o,[lo/(SR/2),min(hi/(SR/2),.98)],'band',output='sos'),x)
def lp(x,f,o=2):return sosfilt(butter(o,f/(SR/2),output='sos'),x)
t_=lambda d:np.arange(int(d*SR))/SR
nz=lambda d:rng.standard_normal(int(d*SR))
def add(t,x,g=1,pan=0):
    i=int(t*SR);j=0
    if i<0:j=-i;i=0
    x=x[j:j+N-i];a=(pan+1)*np.pi/4;L[i:i+len(x),0]+=x*g*np.cos(a)*1.2;L[i:i+len(x),1]+=x*g*np.sin(a)*1.2
def sweep(f0,f1,d,k=1):t=t_(d);u=(t/d)**k;return np.sin(2*np.pi*np.cumsum(f0+(f1-f0)*u)/SR)
def stomp(wood=0):
    d=.22;t=t_(d);x=np.sin(2*np.pi*np.cumsum(150*np.exp(-t*30)+(70 if wood else 58))/SR)*np.exp(-t*24)+bp(nz(d),300,2600)*np.exp(-t*60)*.5
    return x+(bp(nz(d),180,520)*np.exp(-t*30)*.9 if wood else 0)
def whoosh(d=.5,lo=300,hi=3200):t=t_(d);e=np.sin(np.pi*(t/d)**.7)**2;a=bp(nz(d),lo,hi*.4);b=bp(nz(d),hi*.4,hi);m=np.sin(np.pi*t/d);return (a*(1-m)+b*m)*e
def splash(d=1.1,s=1):t=t_(d);return (bp(nz(d),400,6500)*np.exp(-t*5)*(1-np.exp(-t*90))+bp(nz(d),90,420)*np.exp(-t*9)*1.4+sum(sweep(500+rng.random()*500,1100+rng.random()*600,d)*np.exp(-((t-.25-.08*i)*22)**2)*.12 for i in range(6)))*s
def creak(d=.6,f=95):t=t_(d);p=np.cumsum(f*(1+.35*np.sin(2*np.pi*1.4*t+rng.random()*6))+rng.standard_normal(len(t))*20)/SR;s=(p%1<.1).astype(float);return bp(s,500,2600)*np.sin(np.pi*t/d)**.6*3
def metal(d=1.4,f=210,g=3):t=t_(d);return sum(np.sin(2*np.pi*f*r*t+i)*np.exp(-t*g*(1+i*.55))/(1+i*.4) for i,r in enumerate([1,1.51,2.37,2.93,4.1,5.43]))*.5
def groan(d=1.5):t=t_(d);f=70+38*np.sin(2*np.pi*.9*t)+25*(t/d);p=2*np.pi*np.cumsum(f)/SR;return lp(np.sign(np.sin(p))*.5+np.sin(p*2.01)*.4+np.sin(p*5.3)*.2,900)*np.sin(np.pi*t/d)
def bang():d=1.3;t=t_(d);return np.tanh((nz(d)*np.exp(-t*34)*2.6+lp(nz(d),700)*np.exp(-t*7)*3+np.sin(2*np.pi*np.cumsum(120*np.exp(-t*14)+38)/SR)*np.exp(-t*6)*1.6)*1.2)
def rumble(d=2):t=t_(d);return lp(nz(d),170,3)*np.sin(np.pi*(t/d)**.5)*5+bp(nz(d),200,1400)*np.exp(-t*2.4)*.5
def boing(f=150,d=.4):t=t_(d);return np.sin(2*np.pi*np.cumsum(f*(1+.6*t/d+.25*np.exp(-t*5)*np.sin(2*np.pi*17*t)))/SR)*np.exp(-t*7)
def ding(f=1320,d=.7):t=t_(d);return (np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*8))*np.exp(-t*6)*.5
def pop(f=420):d=.1;t=t_(d);return sweep(f,f*2.1,d)*np.exp(-t*30)
def chirp(f=3400):return np.concatenate([sweep(f,f*1.25,.05)*np.hanning(2400),np.zeros(1700),sweep(f*1.2,f*.9,.07)*np.hanning(3360)])*.3
def quack():d=.16;t=t_(d);p=np.cumsum(330-500*t)/SR;return bp((p%1)*2-1,700,2300)*np.sin(np.pi*t/d)*1.6
def whistle(notes,step):
    out=[]
    for f,b in notes:
        d=step*b;t=t_(d);e=np.minimum(1,np.minimum(t/.02,(d-t)/.03));out.append((np.sin(2*np.pi*np.cumsum(f*(1+.006*np.sin(2*np.pi*6*t)))/SR)+bp(nz(d),f*.9,f*1.1)*.5)*e)
    return np.concatenate(out)*.4
def yelp(f0,f1,d,v=1):t=t_(d);f=np.interp(t/d,[0,.25,1],[f0,f0*1.25,f1]);p=2*np.pi*np.cumsum(f*(1+.02*np.sin(2*np.pi*8*t)))/SR;s=sum(np.sin(p*k)/k for k in range(1,9));return bp(s,500,1900)*np.sin(np.pi*(t/d)**.6)*v
# ambience: birds + river, very low
for i in range(26):
    a=rng.random()*D
    if not 43.8<a<54:add(a,chirp(2900+rng.random()*1500),.05,rng.random()*1.6-.8)
t=t_(D);riv=bp(nz(D),350,2200);env=np.interp(t,[0,9.8,10.4,28.3,28.8,39,39.5,46.6,47,52,53,54.9,56,D],[0,0,.03,.03,0,0,.035,.03,.02,.05,.09,.08,.03,.03]);L+=(riv*env*(1+.3*np.sin(t*2)))[:,None]
# 1-2 marching: everybody, then the hero half a beat late
for k in range(5):
    b=.476*k+.14;[add(b+rng.random()*.018,stomp(),.42,p) for p in(-.5,0,.5)];add(b+.24,stomp(),.3,.05)
for s in[2.86,3.5,3.82,4.14,4.7,5.2,5.7,6.2]:
    [add(s+rng.random()*.014,stomp(),.5,p) for p in(-.6,-.2,.3,.6)]
    add(s+.2,stomp(),.36);add(s+.2,pop(300),.2)
add(5.75,boing(120,.35),.3)
# 3 sergeant
add(6.5,whoosh(.4),.3)
for k in np.arange(7.7,9.6,.17):add(k,bp(nz(.09),900,5000)*np.hanning(int(.09*SR)),.08,-.2)
add(7.68,whoosh(.35,200,2000),.4);add(9.35,pop(240),.35)
# 4-5 reveal, chains
add(9.72,whoosh(.7,200,4200),.6)
for k in np.arange(10.4,16.4,.34):[add(k+rng.random()*.03,stomp(),.09,p) for p in(-.5,.5)]
add(14.2,whoosh(.7),.4);[add(a,metal(1.0,f,5),.13,p) for a,f,p in((14.8,420,.4),(15.44,330,-.2),(15.75,270,.2))]
# 6-10 on the bridge: a step every half second
for k in np.arange(16.5,28.4,.5):
    g=np.interp(k,[16.5,18.6,21,24,25,28.4],[.2,.45,.38,.5,.6,.55]);[add(k+rng.random()*.02,stomp(1),g*.6,p) for p in(-.5,0,.5)]
    if k>18.4:add(k+.04,creak(.34,80+rng.random()*40),np.interp(k,[18.4,28],[.12,.34]),rng.random()-.5)
    if k>25:add(k+.03,boing(75,.42),.3)
add(17.45,creak(.8,70),.4)
add(22.98,whistle([(1568,1),(1319,1),(1047,1),(1319,1),(1568,2),(1760,1),(1568,1),(1319,1),(1175,1),(1319,2)],.115),.42,.2);add(23.0,whistle([(1175,1),(1047,1),(784,1),(1047,1),(1175,2),(1319,1),(1175,1),(1047,1),(988,1),(1047,2)],.115),.2,-.5)
for a in(24.32,24.82):add(a,stomp(1),.8)
add(26.1,groan(.9),.3);add(27.15,whoosh(.35),.35);add(27.9,yelp(520,760,.2),.18)
# 11 swing
add(28.35,whoosh(.6,250,2600),.4)
for k in np.arange(29,38.4,1.0):add(k,creak(.45,130),.1,-.3)
for k in(31.45,32.05,32.62):add(k,pop(260),.35)
add(32.75,boing(190,.3),.25)
for i in range(5):add(34.2+i,pop(380+i*70),.55);add(34.2+i,ding(880*2**(i*2/12),.6),.3);add(34.45+i,whoosh(.5,200,1500+i*500),.16+i*.07)
add(38.5,whoosh(.8,300,5000),.7);add(38.62,yelp(620,1150,.6),.3);add(38.56,boing(210,.5),.4)
# 12 boots
for k in np.arange(39.5,43.6,.5):
    g=np.interp(k,[39.5,43.5],[.55,.85]);[add(k+rng.random()*.016,stomp(1),g*.6,p) for p in(-.6,-.2,.2,.6)];add(k+.05,creak(.36,85),.35);add(k+.02,boing(66,.44),.36)
add(42.4,groan(1.3),.4)
# 13 bang
add(43.87,bang(),1.25);add(44.02,bang()*.4,.35,.5);add(44.2,lp(bang(),900),.25,-.5)
for a in(44.6,45.2,45.8):add(a,whoosh(.18,500,2500),.16)
# 14 bolt
add(46.75,groan(.75),.5);add(46.95,creak(.5,160),.4);add(47.45,metal(1.5,520,3.2),1.0);add(47.45,bang(),.5);add(47.62,metal(.8,830,6),.4,.5);add(47.6,whoosh(.5,300,5000),.5)
# 15 collapse
add(48.3,groan(1.6),.7);add(48.8,creak(.9,60),.5);add(49.35,whoosh(.5,150,1500),.6);add(49.83,metal(1.8,120,2.2),.95);add(49.83,rumble(1.8),.55);add(49.85,bang(),.6)
for i in range(9):add(49.95+i*.07+rng.random()*.05,stomp(1),.6,rng.random()-.5)
add(50.62,splash(1.4),.9);add(50.62,rumble(1.4),.5)
for i in range(18):add(51.15+i*.075+rng.random()*.08,splash(.8),.3+.12*rng.random(),rng.random()*1.6-.8)
for i,(f,a) in enumerate([(560,50.75),(700,50.95),(480,51.2),(820,51.45)]):add(a,yelp(f,f*.55,.5),.13,(i-1.5)*.4)
# 16 shallow
add(53.72,splash(.5),.25);add(54.2,quack(),.5,.4);add(54.4,quack(),.42,.4)
for a in(54.0,54.35,54.7):add(a,pop(700),.16,rng.random()-.5)
# 17-18 rule
add(54.85,whoosh(.4),.3);add(56.12,whoosh(.28,300,3000),.5);add(56.38,stomp(1),1.3);add(56.38,rumble(.4),.35);add(58.02,ding(990),.25);add(58.3,ding(1320),.25)
for k in range(46):a=57+rng.random()*3.6;add(a,stomp(1),.1+.12*rng.random(),rng.random()*1.6-.8)
for a in(59.1,59.5,59.9,60.3):add(a,boing(110+rng.random()*160,.3),.16,rng.random()-.5)
# 19 teacher
for k in range(30):a=60.6+rng.random()*4.4;add(a,stomp(1),.09+.08*rng.random(),rng.random()*1.6-.8)
for a in(60.9,61.36,61.81,62.27,62.72):add(a,pop(520),.22,-.1)
add(62.55,creak(.4,140),.3,.3);add(63.05,boing(170,.4),.5,.3);add(63.1,yelp(560,1000,.45),.32,.4);add(63.3,whoosh(.7,300,3500),.4,.5);add(64.06,splash(1.2),1.25,.35);add(64.06,rumble(.5),.3,.3);add(64.85,pop(330),.4,.1)
# ---- mix: SFX sit 6 dB under the voice (gated RMS), peaks capped, then one linear gain + limiter
v,r=sf.read(sys.argv[1]);v=resample_poly(v,SR//r,1);V=np.zeros(N);V[:min(N,len(v))]=v[:N]
def grms(x,f=int(.05*SR)):
    m=x if x.ndim==1 else x.mean(1);e=np.sqrt((m[:len(m)//f*f].reshape(-1,f)**2).mean(1));return np.sqrt((e[e>e.max()*.1]**2).mean())
def gmed(x,f=int(.05*SR)):
    m=x.mean(1);e=np.sqrt((m[:len(m)//f*f].reshape(-1,f)**2).mean(1));e=np.sort(e)[len(e)//3:];return np.sqrt((np.minimum(e,np.percentile(e,97))**2).mean())
L*=grms(V)*.5/gmed(L);cap=.95*np.abs(V).max();k=.6*cap
A=np.abs(L);L=np.where(A>k,np.sign(L)*(k+(cap-k)*np.tanh((A-k)/(cap-k))),L)
print('sfx vs voice dB',round(20*np.log10(gmed(L)/grms(V)),1),'peaks',round(np.abs(L).max()/np.abs(V).max(),2))
M=V[:,None]+L;M[-int(.12*SR):]*=np.linspace(1,0,int(.12*SR))[:,None];sf.write(sys.argv[2],M/np.abs(M).max()*.9,SR);sf.write(sys.argv[2].replace('.wav','_sfx.wav'),L,SR)
