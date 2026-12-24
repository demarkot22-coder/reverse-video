import numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
import json
WARP=np.array(json.load(open('web/warp.json')));SR=48000;N=len(WARP)*SR//30
inv=lambda f:np.interp(f,WARP,np.arange(len(WARP)))  # story frame -> output frame
out=np.zeros((N,2),np.float32);R=np.random.default_rng(7)
T=lambda d:np.arange(int(d*SR))/SR
def flt(x,lo=None,hi=None,o=2):
    if lo and hi:s=butter(o,[lo,hi],'band',fs=SR,output='sos')
    elif lo:s=butter(o,lo,'high',fs=SR,output='sos')
    else:s=butter(o,hi,'low',fs=SR,output='sos')
    return sosfilt(s,x)
nz=lambda d:R.standard_normal(int(d*SR))
env=lambda t,a,d:np.minimum(1,t/a)*np.exp(-t/d)
def put(x,f,g=1,pan=0,off=0):
    i=int(inv(f)/30*SR+off*SR);x=np.asarray(x,np.float32)*g
    if i<0:x=x[-i:];i=0
    x=x[:max(0,N-i)];a=(pan+1)*np.pi/4;out[i:i+len(x),0]+=x*np.cos(a)*1.2;out[i:i+len(x),1]+=x*np.sin(a)*1.2
fade=lambda x,a=.05,b=.05:x*np.minimum(1,np.minimum(np.arange(len(x))/(a*SR+1),(len(x)-np.arange(len(x)))/(b*SR+1)))
def swp(x,f0,f1,q=1.0):# time varying bandpass by block crossfade
    n=12;L=len(x);o=np.zeros(L);w=np.linspace(0,n-1,L)
    for k in range(n):
        f=f0*(f1/f0)**(k/(n-1));o+=flt(x,f/(1+q*.5),min(f*(1+q*.5),SR*.45))*np.clip(1-np.abs(w-k),0,1)
    return o
def whoosh(d=.5,f0=300,f1=1800):t=T(d);return swp(nz(d)[:len(t)],f0,f1)*np.sin(np.pi*t/d)**2*1.4
def thunk(f=90,d=.09):t=T(.35);return np.sin(2*np.pi*(f*t+f*.6*.03*(1-np.exp(-t/.03))))*env(t,.002,d)+flt(nz(.35),None,900)[:len(t)]*env(t,.001,.02)*.8
def clank(f=1900):t=T(.5);return sum(np.sin(2*np.pi*f*r*t+i)*a*np.exp(-t/d) for i,(r,a,d) in enumerate([(1,.5,.12),(1.51,.35,.08),(2.32,.3,.05),(3.1,.2,.03)]))*np.minimum(1,t/.001)+flt(nz(.5),1500,6000)[:len(t)]*env(t,.001,.03)*.9+thunk(120,.05)[:1].sum()*0
def drip(f=900):t=T(.18);return np.sin(2*np.pi*(f*t+f*3.2*t*t))*env(t,.003,.035)
def splash(d=.8,g=1):t=T(d);x=flt(nz(d),700,6500)[:len(t)]*env(t,.006,d*.22)+flt(nz(d),150,700)[:len(t)]*env(t,.004,d*.12)*1.2;
def splash(d=.8):
    t=T(d);x=flt(nz(d),700,6500)*env(t,.006,d*.22)+flt(nz(d),150,700)*env(t,.004,d*.12)*1.3
    for k in range(9):
        p=drip(600+R.random()*900)*.35;i=int((.05+R.random()*d*.6)*SR);p=p[:len(x)-i];x[i:i+len(p)]+=p
    return x
def pop(f=420):t=T(.12);return np.sin(2*np.pi*(f*t+f*4*t*t))*env(t,.002,.03)
def ting(f=2100):t=T(.9);return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.76*t)*np.exp(-t/.1))*env(t,.002,.22)
def boing(f=170):t=T(.5);return np.sin(2*np.pi*f*t+7*np.sin(2*np.pi*17*t)*np.exp(-t/.16))*env(t,.004,.16)
def rumble(d,hi=130):t=T(d);x=flt(nz(d),30,hi);x/=np.abs(x).max();return fade(x*(1+.35*np.sin(2*np.pi*7*t)),.15,.25)
def roar(d):x=flt(nz(d),120,2600,1);x=x/np.std(x)*.3;lo=flt(nz(d),40,170);x+=lo/np.std(lo)*.3;t=T(d);return fade(x*(1+.25*np.sin(2*np.pi*3.1*t)),.12,.3)
def scream(d=.7,f=430,v=0):
    t=T(d);p=f*(1+.25*np.exp(-t/.08)-.35*t/d)*(1+.025*np.sin(2*np.pi*7*t));ph=2*np.pi*np.cumsum(p)/SR;s=(ph/(2*np.pi)%1)*2-1
    return fade(sum(flt(s,a,b)*g for a,b,g in[(700,950,1),(1150,1450,.7),(2500,3000,.35)]),.03,.2)*1.4
def heart():t=T(.5);b=lambda o,a:np.where(t>o,np.sin(2*np.pi*(58*(t-o)+14*(1-np.exp(-np.maximum(0,t-o)/.03))*.05))*np.exp(-np.maximum(0,t-o)/.07)*np.minimum(1,np.maximum(0,t-o)/.004),0)*a;return b(0,1)+b(.17,.7)
def creak(d=.35):t=T(d);f=np.cumsum(90+70*np.sin(np.pi*t/d)+20*R.standard_normal(len(t)).cumsum()/200)/SR;s=np.sign(np.sin(2*np.pi*f));return flt(s,500,2600)*np.sin(np.pi*t/d)*.7
def murmur(d,base=170,n=9):
    t=T(d);x=np.zeros(len(t))
    for k in range(n):
        f=base*(.7+R.random()*1.3);w=.5+.5*np.sin(2*np.pi*(2.5+R.random()*3)*t+R.random()*6);w*=np.clip(np.sin(2*np.pi*(.3+R.random()*.5)*t+R.random()*6)+.3,0,1);s=((f*t*(1+.02*np.sin(t*5+k)))%1)*2-1;c=500+R.random()*700;x+=flt(s,c*.8,c*1.3)*w
    return fade(x/ (np.std(x)+1e-9)*.2,.2,.25)
def birds(d):
    x=np.zeros(int(d*SR))
    for k in range(int(d*2.2)):
        n=R.integers(2,5);i=int(R.random()*(d-.5)*SR);f=2800+R.random()*1800
        for j in range(n):
            t=T(.07);c=np.sin(2*np.pi*(f*t+f*(R.random()-.3)*3*t*t))*np.sin(np.pi*t/.07);a=i+int(j*.095*SR)
            if a+len(c)<len(x):x[a:a+len(c)]+=c*.3
    return x
def crickets(d):t=T(d);return fade(np.sin(2*np.pi*4300*t)*(np.clip(np.sin(2*np.pi*26*t),0,1))*(np.sin(2*np.pi*1.4*t)>.1)*.3,.2,.2)
def wind(d):x=flt(nz(d),200,700);t=T(d);return fade(x/np.std(x)*.15*(1+.5*np.sin(2*np.pi*.4*t)),.3,.3)
def fire(d):
    x=flt(nz(d),300,1200)*.08
    for k in range(int(d*16)):
        i=int(R.random()*(d-.05)*SR);c=flt(nz(.02),1500,7000)*np.exp(-T(.02)/.004);x[i:i+len(c)]+=c*R.random()
    return fade(x)
S=lambda a,b:(inv(b)-inv(a))/30
# ambience beds (all quiet, no music)
put(birds(S(0,268)),0,.16);put(wind(S(70,268)),70,.5);put(murmur(S(84,262),110,12),84,.38)
put(fire(S(205,266)),205,.5);put(murmur(S(266,522),190,14),266,.8)
for k in range(266,522,16):put(flt(nz(.05),900,3500)*np.exp(-T(.05)/.012),k,.28,R.random()-.5)# claps
for a,b in[(561,833),(1101,1491)]:put(crickets(S(a,b)),a,.10)
for a,b in[(927,983),(1491,1650)]:put(rumble(S(a,b),200),a,.10)
put(birds(S(1700,1802)),1700,.12);put(birds(S(1950,2019)),1950,.16)
# shot 1-3
put(whoosh(.35,250,900),3,.4,-.2);put(thunk(105,.08),13,1,-.2);put(splash(.6),14,.45,-.2);put(ting(1500),30,.16)
put(whoosh(1.1,200,2400),64,.9);put(rumble(1.2,110),92,.35)
put(creak(),158,.5);put(creak(.3),176,.45);put(murmur(.8,130,3),168,.5);put(thunk(150,.04),190,.4)
put(whoosh(.35),203,.45)
# party / king
put(whoosh(.5,1800,350),320,.55);put(drip(800),362,.4,.2);put(drip(1000),384,.35,.2)
put(thunk(80,.05),400,.4,-.3);put(thunk(80,.05),407,.45,-.2);put(whoosh(.3,600,2600),444,.5,-.2);put(boing(260),450,.22)
put(pop(500),510,.4)
x=T(.45);put(np.sin(2*np.pi*np.cumsum(700*np.exp(-x*3.2)+90)/SR)*env(x,.004,.2)*.5+flt(nz(.45),1500,5000)*env(x,.002,.1)*.4,522,.8) # record-stop zip
put(creak(.4),536,.35);put(drip(700),552,.35)
# night, rings
put(whoosh(.6,900,250),559,.5)
for f in(649,655,661):put(clank(2600)*.4,f,.12);
for f in range(649,752,20):put(drip(520+f%3*60),f,.5);put(heart(),f,.7+.3*(f>715))
put(thunk(120,.05),772,.55);put(whoosh(.3,300,900),757,.35)
for f in(780,794):put(clank(1300)*np.exp(-T(.5)/.1),f,.13);put(thunk(70,.1),f,.4)
put(ting(1250)+.8*ting(1330),808,.45);put(pop(300),809,.5)
# went under
put(wind(S(833,900)),833,.8);put(whoosh(.8,1600,160),890,1);put(rumble(.9,120),896,.6)
def pick(f,g=1,p=0):put(clank(1500+R.random()*700),f,.42*g,p);put(thunk(95,.07),f,.6*g,p);put(flt(nz(.25),400,2500)*env(T(.25),.004,.06),f+3,.35*g,p)
for i in range(3):
    for k in range(40):
        f=i*8+24*k+18.2
        if 905<=f<927:pick(f,.55,(i-1)*.4)
        f=i*9+26*k+19.6
        if 927<=f<983 or 1491<=f<1540:pick(f,.75,(i-1)*.4)
for k in range(4):
    f=992+25*k;pick(f,1.1 if k<2 else .55);put(rumble(.7,140),f,.55);put(np.sin(2*np.pi*(220*T(.6)-90*T(.6)**2))*env(T(.6),.01,.18),f+1,.28)
put(whoosh(.8,250,1500),1028,.5);put(drip(600),1064,.6);put(drip(720),1088,.5)
# bowls
for i,f in enumerate(range(1102,1137,5)):put(thunk(140,.03),f,.4,.4-i*.12)
put(drip(560),1150,.4);t=S(1174,1203);put(clank(2400)[:1],1174,0)
for f in range(1175,1203,3):put(clank(2300+f%5*90)*np.exp(-T(.5)/.03),f,.22,.1)
for a,g,d in[(1205,.35,9),(1215,.45,9),(1225,.65,11),(1237,1,18),(1256,.5,9)]:
    put(boing(150+g*90),a,.45*g);put(thunk(110,.07),a+d,1*g);put(splash(.5),a+d,.6*g);put(clank(1700)*np.exp(-T(.5)/.05),a+d,.3*g)
# king
put(ting(2600)+whoosh(.9,2500,6000)[:len(T(.9))]*.5,1270,.55);put(murmur(1.1,150,9),1268,1.1)
for i,f in enumerate((1284,1289,1295)):put(clank(2900+i*200),f,.2,i*.4-.4)
put(whoosh(.35,300,1500),1308,.6);put(thunk(160,.05),1322,.8,.3);put(clank(900),1322,.2,.3);put(pop(380),1332,.4,-.4);put(pop(430),1339,.4,.4)
# dig
for i in range(5):
    for k in range(80):
        f=i*5+20*k+1
        if 1355<=f<1443:put(flt(nz(.22),500,3800)*env(T(.22),.02,.06),f,.42,(i-2)*.3);put(flt(nz(.3),200,1400)*env(T(.3),.01,.07),f+13,.35,(i-2)*.3)
put(rumble(2.2,110),1372,.3)
for i in range(4):put(pop(420+i*70),1450+i*5,.42,(i-1.5)*.4)
# tunnel morning
put(whoosh(.5),1489,.4)
for f in(1542,1550,1560):put(flt(nz(.16),1800,6000)*np.sin(np.pi*T(.16)/.16)**2,f,.4,(f-1550)*.03)
put(pop(600),1564,.55);put(ting(1900),1567,.3)
for i,f in enumerate((1611,1616,1622)):put(pop(420+i*130),f,.7);put(thunk(130+i*20,.04),f,.5)
put(whoosh(.28,300,2200),1641,.8)
put(clank(1200),1649,.9);put(thunk(60,.16),1649,1.4);put(flt(nz(1.2),150,3500)*env(T(1.2),.003,.22),1649,1.1);put(rumble(1.1,150),1650,.8)
for k in range(9):put(thunk(150+R.random()*90,.03),1656+k*3.1,.35,R.random()-.5)
# reveal
for a in(1692,1704,1716,1734,1752,1770,1784):put(drip(650+a%7*60),a+9,.75)
put(ting(880),1717,.2);put(whoosh(1.2,250,1100),1728,.6);put(rumble(2.2,90),1735,.3);put(creak(.5),1786,.4)
# flood
put(thunk(55,.25),1804,.8);put(roar(S(1806,1888))*np.minimum(1,.3+T(S(1806,1888))/2.2),1806,.65);put(splash(1),1808,.5)
put(scream(.8,480),1812,.35,-.2);put(scream(.7,390),1820,.3,.3)
for i,f in enumerate((1849,1855,1862)):put(scream(.9,[360,470,560][i]),f,.4,(i-1)*.5)
for i,f in enumerate(range(1848,1883,4)):put(thunk(130,.03),f,.4,(-1)**i*.3)
put(thunk(60,.2),1889,1.3);put(roar(S(1888,1978)),1888,.55);put(splash(1.1),1890,.9)
for i,f in enumerate((1896,1905,1914,1923,1932)):put(whoosh(.7,2200,400),f,.55,(i-2)*.3);put(scream(.7,[420,520,380,590,450][i]),f+2,.3,(i-2)*.35)
put(scream(.35,300),1901,.35,-.3);put(clank(2600)*.5,1902,.3)
for i,f in enumerate((1957,1966,1974,1981)):put(thunk(85,.08),f,.7 if i<3 else .4);put(splash(.5),f,.4 if i<3 else .15);put(flt(nz(.25),200,1400)*env(T(.25),.004,.06),f,.7);put(scream(.4,[520,430,600,470][i]),f-9,.25 if i<3 else .1,.4)
put(thunk(48,.3),1986,.7);put(flt(nz(1.1),100,700)*env(T(1.1),.12,.25),1987,.45);put(splash(1),1997,.8);put(clank(700),1998,.3)
put(pop(330),1994,.6);put(flt(nz(.12),500,3000)*env(T(.12),.002,.025),2003,1.3);put(thunk(170,.04),2003,.9);put(boing(210),2004,.25)
ir=nz(.5)*np.exp(-T(.5)/.11);ir=flt(ir,200,5000);ir/=np.sqrt((ir**2).sum())
wet=np.stack([fftconvolve(out[:,c],ir)[:N] for c in(0,1)],1);sfx=out+.14*wet
# ---- mix: sfx locked to -6 dB (gated rms) against the voice ----
v,sr=sf.read('work/voice.wav',dtype='float32')  # 48 kHz mono, untouched
assert sr==SR;v=np.pad(v,(0,max(0,N-len(v))))[:N]
def gr(x):
    m=x.mean(1) if x.ndim>1 else x;w=int(.1*SR);r=np.sqrt((m[:len(m)//w*w].reshape(-1,w)**2).mean(1));k=r>r.max()*10**(-35/20);return np.sqrt((r[k]**2).mean())
gv=gr(v);pk=min(.7*np.abs(v).max(),4.5*gv);s=sfx*(gv*.5/gr(sfx))
for _ in range(6): # soft cap on hits, then re-check the level
    s=np.tanh(s/pk)*pk;s*=min(1.25,gv*.5/gr(s))
s=np.clip(s,-pk,pk)
mix=v[:,None]+s
print('sfx vs voice dB',round(20*np.log10(gr(s)/gv),2),'peak ratio',round(np.abs(s).max()/np.abs(v).max(),2))
fr=int(.25*SR);mix[-fr:]*=np.linspace(1,0,fr)[:,None]
sf.write('work/mix.wav',mix/np.abs(mix).max()*.95,SR,subtype='FLOAT');sf.write('work/sfx.wav',s,SR)
