import numpy as np, soundfile as sf
SR=48000; D=69.58; N=int(D*SR); rng=np.random.default_rng(4); out=np.zeros((N+SR*3,2))
def bp(x,lo,hi,o=2):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=1/np.sqrt(1+(lo/np.maximum(f,1e-3))**(2*o))/np.sqrt(1+(f/hi)**(2*o)); return np.fft.irfft(X,len(x))
nz=lambda d:rng.standard_normal(int(d*SR)); tt=lambda d:np.arange(int(d*SR))/SR
def nrm(x): return x/(np.abs(x).max()+1e-9)
def env(d,a,r,p=1): t=tt(d); return np.clip(t/a,0,1)*np.clip((d-t)/r,0,1)**p
def put(at,x,g=1,pan=0,pan2=None):
    i=int(at*SR); x=x[:len(out)-i]; p=np.linspace(pan,pan if pan2 is None else pan2,len(x)); out[i:i+len(x),0]+=x*g*np.sqrt((1-p)/2)*1.2; out[i:i+len(x),1]+=x*g*np.sqrt((1+p)/2)*1.2
def sweep(d,f0,f1,p=1): t=tt(d)/d; return np.sin(2*np.pi*np.cumsum(f0*(f1/f0)**(t**p))/SR)
def whoosh(d=.45,lo=300,hi=2600,peak=.55):
    n=nz(d); t=tt(d)/d; a=np.where(t<peak,(t/peak)**2,((1-t)/(1-peak))**1.6); return nrm(bp(n,lo,hi)*a+.5*bp(n,lo*.4,lo*1.5)*a**2)
def strike(): d=.3;t=tt(d); return nrm(bp(nz(d),2500,9000)*(np.clip(t/.02,0,1)*np.exp(-t*11))*(1+.8*np.sin(t*2*np.pi*70)))
def flare(d=.7,k=1): t=tt(d); return nrm(bp(nz(d),500,6000)*np.clip(t/.03,0,1)*np.exp(-t*6)+.9*k*bp(nz(d),60,350)*np.clip(t/.05,0,1)*np.exp(-t*5)*2)
def foomp(d=1.0): t=tt(d); return nrm(1.2*np.sin(2*np.pi*np.cumsum(140*np.exp(-t*5)+42)/SR)*np.exp(-t*5)+1.6*bp(nz(d),80,900)*np.clip(t/.04,0,1)*np.exp(-t*4))
def thud(f=70,d=.4): t=tt(d); return nrm(np.sin(2*np.pi*np.cumsum(f*(1+1.2*np.exp(-t*30)))/SR)*np.exp(-t*11)+.35*bp(nz(d),200,1800)*np.exp(-t*35))
def clat(): x=np.zeros(int(.6*SR));
def clatter(n=5,f=700):
    x=np.zeros(int(.7*SR))
    for i in range(n):
        d=.12;t=tt(d);k=int((.02+i*.075*(1-.06*i))*SR);ff=f*(.8+.5*rng.random()); h=(np.sin(2*np.pi*ff*t)+.6*np.sin(2*np.pi*ff*2.37*t))*np.exp(-t*50)+.4*bp(nz(d),800,5000)*np.exp(-t*70); x[k:k+len(h)]+=h*(.85**i)
    return nrm(x)
def bell(f,d=1.2,k=3.5): t=tt(d); return nrm(sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*k*q) for r,a,q in[(1,1,1),(2.01,.5,1.6),(2.76,.35,2.2),(5.4,.2,4)]))
def boing(f=180,d=.42): t=tt(d); return nrm(np.sin(2*np.pi*np.cumsum(f*(1+.9*t/d)*(1+.12*np.sin(2*np.pi*17*t)*np.exp(-t*5)))/SR)*np.exp(-t*7)*np.clip(t/.008,0,1))
def pop(f=420): d=.12;t=tt(d); return nrm(np.sin(2*np.pi*np.cumsum(f*(1+1.4*t/d))/SR)*np.exp(-t*32)*np.clip(t/.003,0,1))
def puff(): d=.4;t=tt(d); return nrm(bp(nz(d),300,2200)*np.clip(t/.05,0,1)*np.exp(-t*12))
def crunch(d=.16): t=tt(d); return nrm(bp(nz(d),700,5200)*(rng.random(len(t))>.86)*np.exp(-t*14)+.4*bp(nz(d),900,4000)*np.exp(-t*30))
def step(): d=.13;t=tt(d); return nrm(bp(nz(d),150,2400)*np.exp(-t*38)*np.clip(t/.004,0,1)+.6*np.sin(2*np.pi*85*t)*np.exp(-t*30))
def tick(): d=.05;t=tt(d); return nrm(np.sin(2*np.pi*1900*t)*np.exp(-t*130)+.4*np.sin(2*np.pi*900*t)*np.exp(-t*100))
def splash(d=.9): 
    t=tt(d);x=bp(nz(d),500,6500)*np.clip(t/.02,0,1)*np.exp(-t*6)
    for i in range(22):
        k=int((.05+rng.random()*(d-.15))*SR); dd=.06;q=tt(dd);b=np.sin(2*np.pi*np.cumsum((500+rng.random()*1300)*(1+1.2*q/dd))/SR)*np.exp(-q*50); x[k:k+len(b)]+=b[:len(x)-k]*.5*rng.random()
    return nrm(x)
def crumble(d=.7): t=tt(d); return nrm(bp(nz(d)*(rng.random(len(t))<.02+.05*np.exp(-t*4))*5,600,7000)*np.exp(-t*3.2)+.15*bp(nz(d),400,3000)*np.exp(-t*4))
# ---- beds
n=nz(D+1)[:N]; roar=nrm(bp(n,45,420)*(1+.5*bp(nz(D+1)[:N],.2,3)*40)); hiss=nrm(bp(nz(D+1)[:N],900,5000))
cr=np.zeros(N); 
for at in np.cumsum(rng.exponential(.045,int(D/.045*1.0))):
    k=int(at*SR); d=.012+rng.random()*.02; q=tt(d); 
    if k+len(q)<N: cr[k:k+len(q)]+=(rng.standard_normal(len(q))*np.exp(-q*300))*rng.random()**3*3
cr=nrm(bp(cr,500,9000))
kf=np.array([[0,.35],[1.6,.5],[3.7,.6],[5.0,.75],[5.8,.95],[7.7,.95],[8.1,.4],[10.2,.3],[10.35,.02],[11.55,.02],[11.8,.3],[13.4,.45],[18,.42],[20.8,.38],[23,.3],[26,.25],[28.5,.28],[30,.4],[31,.6],[33,.8],[34.4,.8],[36,.4],[37.6,.4],[39.4,.6],[41.8,.65],[42.05,.22],[43.4,.22],[43.7,.45],[44.7,.6],[44.85,.0],[48.4,.03],[52.4,.08],[52.8,.3],[54.1,.55],[56,.75],[57.5,1.0],[59.1,1.15],[61,1.2],[62.2,.9],[63.4,.35],[64.2,.05],[66,.0],[70,0]])
T=np.arange(N)/SR; f=np.interp(T,kf[:,0],kf[:,1]); lfo=1+.25*np.sin(2*np.pi*.37*T)+.15*np.sin(2*np.pi*.9*T)
bed=.30*f*lfo; out[:N,0]+=bed*(roar+.10*hiss)+.40*f*cr; out[:N,1]+=bed*(np.roll(roar,700)+.10*np.roll(hiss,400))+.40*f*np.roll(cr,220)
wind=nrm(bp(nz(D+1)[:N],180,900)*(1+.6*np.sin(2*np.pi*.23*T)))
wk=np.array([[0,.05],[10.2,.06],[10.4,.2],[11.5,.2],[11.8,.06],[24.9,.06],[25.5,.38],[26.1,.3],[27,.12],[30,.2],[31.5,.36],[33.2,.1],[44.7,.05],[45,.12],[52,.12],[54,.03],[63,.04],[64.3,.2],[69.6,.14]])
w=np.interp(T,wk[:,0],wk[:,1]); out[:N,0]+=w*wind; out[:N,1]+=w*np.roll(wind,900)
# ---- cues
put(.12,flare(.4),.3,-.4); put(.42,foomp(.9),.75,-.3); put(1.75,whoosh(.8,200,1500),.4,-.2,.3)
put(4.9,boing(120,.4),.55,.2); put(5.12,thud(55,.6),.95,.2); put(5.14,clatter(5,320),.35,.2)
for i in range(13): put(5.82+i*.155+(.03 if i%2 else 0),thud(95 if i%2 else 75,.2),.5,.15-.02*i)
d=.75;t=tt(d);moo=nrm(bp(np.sign(np.sin(2*np.pi*np.cumsum(165-35*t/d+22*np.sin(np.pi*t/d))/SR)),150,900)*env(d,.08,.3)); put(6.9,moo,.32,.1)
put(7.8,whoosh(1.1,150,1100,.6),.45); put(10.9,whoosh(.3,500,3500),.4,-.5,.5)
put(12.3,boing(200),.4); put(12.68,crunch(.2),.3); put(12.88,boing(240),.5); put(13.36,crunch(.2),.3)
put(13.88,whoosh(.4),.32,-.3); put(14.26,whoosh(.4),.32,.3); put(14.60,whoosh(.55,150,1200,.8),.45); put(14.75,clatter(5,620),.5,-.5)
pc=nrm(sum(bell(f0,1.6,2.2)[:int(1.6*SR)] for f0 in[110,116.5,164.8,233,277,392])); put(15.19,thud(48,.8),1.0); put(15.19,pc,.75); put(15.20,clatter(6,420),.35)
put(15.22,bell(330,1.0),.3,.5); put(15.92,thud(80,.3),.5,.3); put(16.24,clatter(4,560),.35,-.4)
for a in(17.0,17.45,17.86): put(a-.05,strike(),.42,.05)
put(17.13,clatter(5,600),.4,.35); put(16.3,whoosh(.5,300,1500),.2,-.6,.6)
for i in range(4): put(18.26+i*.16,thud(72,.2),.5,.5-.1*i)
put(18.95,whoosh(.2,600,3000),.4); d=.35;t=tt(d); put(19.0,nrm(sweep(d,190,420)*env(d,.02,.15)*(1+.5*np.sin(2*np.pi*31*t))),.28,-.2); put(19.02,thud(85,.25),.5)
put(21.6,nrm(bp(nz(1.1),2500,9000)*env(1.1,.08,.7)),.22,.4)
put(24.72,nrm(sweep(.22,300,900)*env(.22,.03,.08)*.6+.3*bp(nz(.22),800,3000)*env(.22,.03,.08)),.25,.1); put(25.18,pop(520),.42,.15); put(25.42,bell(1568,.8,5),.16,.2); put(25.35,whoosh(.8,250,1800,.4),.4,-.6,.6)
put(26.2,flare(.5),.38); put(26.84,puff(),.6); put(27.36,whoosh(.25,500,3000),.22); put(27.55,whoosh(.2,700,3500),.25); put(27.72,flare(.5),.38); put(28.0,puff(),.6)
for a in(28.92,29.12): put(a,strike(),.42)
put(29.34,flare(.9),.75); put(29.42,bell(1318,1.0,4),.22); put(29.42,bell(1760,1.0,4),.14)
put(30.16,foomp(1.1),.85); put(30.3,whoosh(2.6,120,1300,.65),.75)
put(34.42,whoosh(.45,350,3000),.6,-.6,.6); put(34.85,thud(60,.4),.5)
for i in range(11): put(36.32+i*.115+rng.random()*.03,nrm(bp(nz(.08),2200,7500)*env(.08,.02,.04)),.16,.1)
put(37.72,splash(.6),.3); put(38.15,splash(.5),.25); put(38.66,splash(1.0),.7); put(38.7,whoosh(.35),.3)
for i in range(6): put(39.42+i*.28,crunch(.18),.42,0); put(39.42+i*.28,thud(80,.15),.25)
put(40.05,nrm(bp(nz(1.2),3000,10000)*env(1.2,.1,.9)),.3); put(41.0,whoosh(.35),.45); 
for i in range(4):
    for j in range(3): put(42.12+i*.31+j*.035,nrm(np.sin(2*np.pi*4300*tt(.025))*env(.025,.005,.01)),.07,.5)
put(42.36,tick(),.3); d=.66;put(42.76,nrm(sweep(d,1500,620)*env(d,.05,.1)),.10,-.4,0); put(43.44,foomp(.6),.6); put(43.72,pop(300),.3)
for i in range(12): put(44.14+i*.055,step(),.32,(-.6 if i%2 else .6)*i/12)
put(44.12,whoosh(.55,250,2200,.4),.45,0,-.5)
put(44.8,bell(1046,.8,5),.15)
for i in range(4): put(46.05+i*.37,tick(),.18); put(46.1+i*.37,puff(),.12)
put(47.74,crumble(.8),.55,.2)
for i in range(17): put(48.45+i*.155,step(),.22,.1)
for i in range(7): put(48.52+i*.35,crunch(.2),.40,-.1)
put(51.0,step(),.3); 
for i,ff in enumerate((311,294,277)): put(51.5+i*.15,nrm(bp(np.sign(np.sin(2*np.pi*ff*tt(.22+.12*(i==2)))),200,1200)*env(.22+.12*(i==2),.02,.12)),.13)
d=.42;t=tt(d);put(52.44,nrm(bp(np.sign(np.sin(2*np.pi*np.cumsum(92+16*np.sin(2*np.pi*14*t)-20*t/d)/SR)),70,900)*env(d,.02,.14)),.35)
put(52.75,whoosh(1.1,120,1000,.6),.42)
put(57.0,whoosh(2.1,80,700,.95),.8); put(59.18,foomp(1.4),1.0); put(59.2,thud(45,.9),.9); put(60.1,whoosh(.8,200,2000,.45),.6)
put(60.95,whoosh(1.4,100,1500,.4),.85,-.9,-.5); put(61.1,whoosh(1.5,100,1400,.4),.85,.9,.5); put(62.5,whoosh(1.0,100,800,.4),.4)
put(63.9,nrm(bp(nz(1.4),1500,7000)*env(1.4,.2,1.1)),.18)
for i,a in enumerate((66.06,66.36,66.62,66.84)): put(a,pop(360+i*70),.5,(-.5,.5,-.2,.3)[i]); put(a+.02,whoosh(.22,600,3500),.22)
put(66.98,pop(700),.45,.2); put(67.06,pop(240),.5)
for a in(65.2,65.55,67.35,68.95): 
    for j in range(3): d=.07; put(a+j*.1,nrm(sweep(d,3200,4300)*env(d,.01,.03)),.07,.6)
put(68.22,crumble(.9),.75); put(68.55,nrm(sweep(.22,700,260)*env(.22,.01,.08)),.14); put(68.74,thud(110,.2),.45); put(68.86,tick(),.32); put(69.04,tick(),.32)
sf.write("work/sfx.wav",out[:N],SR); print("sfx ok",np.abs(out).max())
