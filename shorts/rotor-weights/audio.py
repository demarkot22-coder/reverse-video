"""Synthesised sound effects, cued to the picture, mixed under the untouched voice. No music.
SFX gated RMS sits 6 dB under the voice (half its level); peaks capped at 0.7x the voice peak."""
import numpy as np, subprocess, wave
SR=48000; N=int(71.967*SR); rng=np.random.default_rng(3); mix=np.zeros(N+SR*2)
def T(d): return np.arange(int(d*SR))/SR
def bp(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); g=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4); return np.fft.irfft(X*np.sqrt(g),len(x))
def noise(d,lo,hi): x=bp(rng.standard_normal(int(d*SR)),lo,hi); return x/np.abs(x).max()
def env(t,a,k): return np.minimum(t/a,1)*np.exp(-np.maximum(t-a,0)*k)
def put(t,x,g=1.):
    i=int(t*SR); x=x[:max(0,len(mix)-i)]; n=min(len(x),240); x=x.copy(); x[-n:]*=np.linspace(1,0,n); mix[i:i+len(x)]+=x*g
def sweep(d,f0,f1,p=1.): t=T(d); f=f0*(f1/f0)**((t/d)**p); return np.sin(2*np.pi*np.cumsum(f)/SR)
def whoosh(d=.5,lo=300,hi=3500): t=T(d); return noise(d,lo,hi)*np.sin(np.pi*t/d)**2
def clank(f=1900,d=.28): t=T(d); return sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*k) for m,a,k in[(1,1,18),(1.51,.6,24),(2.27,.5,30),(3.1,.3,45)])*.5+noise(d,2000,9000)*np.exp(-t*120)*.5
def ratchet(d=.32): x=np.zeros(int(d*SR)); c=noise(.012,1500,8000)*np.exp(-T(.012)*300); [x.__setitem__(slice(i,i+len(c)),x[i:i+len(c)]+c) for i in range(0,len(x)-len(c),int(.032*SR))]; return x
def pop(f=420): t=T(.13); return np.sin(2*np.pi*np.cumsum(f*(1+2.2*t/.13))/SR)*np.exp(-t*24)
def coin(p=1.): t=T(.32); return (np.sin(2*np.pi*2100*p*t)*(t<.06)+np.sin(2*np.pi*2800*p*t)*(t>=.06)*np.exp(-(t-.06)*12))*.6
def thud(f=85,d=.45): t=T(d); return np.sin(2*np.pi*np.cumsum(f*np.exp(-t*3.5)+32)/SR)*np.exp(-t*9)+noise(d,80,900)*np.exp(-t*28)*.5
def click(): t=T(.09); return noise(.09,1200,9000)*np.exp(-t*90)+np.sin(2*np.pi*240*t)*np.exp(-t*60)*.8
def boing(): t=T(.5); return np.sin(2*np.pi*(220+90*np.sin(2*np.pi*13*t)*np.exp(-t*5))*t)*np.exp(-t*6)
def squeak(): t=T(.16); return np.sin(2*np.pi*np.cumsum(1500+700*np.sin(np.pi*t/.16))/SR)*np.sin(np.pi*t/.16)
def purr(d=1.1): t=T(d); return noise(d,60,420)*(.5+.5*np.sign(np.sin(2*np.pi*25*t)))*np.sin(np.pi*t/d)
def rotor(t0,t1,rate,gain,lo=60,hi=700):
    """chop-chop: noise thumps at rate(t) per second with gain(t)"""
    d=t1-t0; t=T(d); r=np.interp(t+t0,*rate); ph=np.cumsum(r)/SR; c=np.exp(-(ph%1)*5.5)*np.minimum((ph%1)/.06,1)
    x=(noise(d,lo,hi)*.75+np.sin(2*np.pi*62*t)*.45)*c*np.interp(t+t0,*gain); n=int(.05*SR); x[:n]*=np.linspace(0,1,n); x[-n:]*=np.linspace(1,0,n); put(t0,x)
def engine(t0,t1,f,gain):
    d=t1-t0; t=T(d); ff=np.interp(t+t0,*f); p=np.cumsum(ff)/SR; x=sum(np.sin(2*np.pi*p*k)/k for k in(1,2,3,4,6))*(.7+.3*np.sin(2*np.pi*p*.5)); put(t0,bp(x,50,900)*np.interp(t+t0,*gain)*.35)
def wind(t0,t1,g0,g1,lo=250,hi=1600): d=t1-t0; t=T(d); put(t0,noise(d,lo,hi)*np.linspace(g0,g1,len(t))*(1+.25*np.sin(2*np.pi*1.7*t))*np.minimum(np.minimum(t/.15,(d-t)/.12),1))
# hangar
for t in(.32,1.2,2.1): put(t,ratchet(),.35)
put(.05,clank(1700),.4); put(2.0,whoosh(1.1,200,1800),.3); put(4.05,whoosh(.35),.3)
for t in(5.75,6.45): put(t,squeak(),.16)
put(7.5,pop(360),.55); put(8.0,ratchet(),.22); put(9.3,ratchet(),.22)
put(10.22,whoosh(.3),.45)
for i in range(5): put(10.35+i*.38,whoosh(.34,150,900),.33)
put(11.45,boing(),.22)
for t in(12.4,13.6,14.42,15.22): put(t,ratchet(.34),.42)
put(14.9,clank(2100),.4)
# start and spin-up
put(15.75,thud(70),.5)
engine(15.8,28.08,([15.8,16.6,20.5,23,25.3,27.2,28.08],[22,34,36,62,64,78,78]),([15.8,16.3,20.3,23,28.08],[.0,.42,.34,.55,.55]))
rotor(16.0,20.4,([16,20.4],[1.3,1.6]),([16,20.4],[.25,.25]))
rotor(20.4,28.08,([20.4,23,28.08],[2,13,14]),([20.4,22.8,28.08],[.3,.62,.6]))
put(17.0,squeak(),.12); put(19.0,pop(300),.25)
put(24.1,whoosh(.7),.6); put(24.85,thud(95),.85); put(25.35,whoosh(1.2,200,2200),.4)
# engine cut: one click, power-down, then near silence
put(28.05,click(),1.); put(28.1,sweep(.8,190,38)*np.exp(-T(.8)*2.2),.5)
rotor(28.15,30.2,([28.15,30.2],[6,5]),([28.15,30.2],[.12,.09]))
put(29.3,squeak(),.10); put(29.55,squeak(),.08)
# fall
put(30.3,sweep(1.0,1250,330),.17); wind(30.3,35.9,.18,.42)
rotor(30.2,40.7,([30.2,34,40.7],[6,9,9]),([30.2,34.2,34.9,40.7],[.14,.18,.42,.30]))
put(32.75,whoosh(.25,1500,7000),.35)
put(34.2,whoosh(.4),.4)
for i in range(5): put(36.8+i*.42,whoosh(.55,500,3800),.26)
put(39.1,pop(500),.4)
for i in range(14): put(39.2+i*.105,noise(.025,1200,5000)*np.exp(-T(.025)*140),.24)
# piggy bank
put(40.72,whoosh(.35),.3); put(41.92,pop(330),.75)
for i in range(22): put(43.28+i*.068,coin(1+.018*i),.20)
put(44.45,clank(2600,.3),.2)
# countdown
wind(44.8,47.6,.4,.62); rotor(44.8,47.6,([44.8,47.6],[10,11]),([44.8,47.6],[.35,.42]))
for t,g in((45.02,.5),(46.05,.6),(46.87,.75)): put(t,whoosh(.32,400,3000),g); put(t+.08,thud(75,.25),g*.6)
# lever
def levr(t): put(t,ratchet(.4),.4); put(t+.42,thud(120,.25),.7); put(t+.42,clank(900,.25),.3)
levr(48.35)
rotor(49.05,56.9,([49,51.4,53.5,56.9],[11,10,6,1.6]),([49,51.4,52.6,53.6,56.6,56.9],[.4,.6,.6,.3,.12,0]))
for i in range(16): put(49.75+i*.09,coin(1.35-.022*i),.17)
put(51.45,noise(1.9,70,1400)*np.sin(np.pi*T(1.9)/1.9)**1.3,.95); put(51.5,thud(55,.7),.8)
put(55.72,thud(80,.4),.5); put(55.75,boing(),.12); put(56.3,purr(1.05),.42)
# grass
for t in(57.55,57.9,58.25,58.6): put(t,noise(.14,900,5000)*np.sin(np.pi*T(.14)/.14),.3)
put(59.05,pop(700),.35); put(59.7,squeak(),.28); put(59.98,pop(340),.45)
# demo
engine(62.6,66.24,([62.6,64.6,66.24],[24,62,64]),([62.6,63.1,65.0,66.24],[0,.42,.52,.52]))
rotor(62.7,66.24,([62.7,64.8,66.24],[1.5,13,13.5]),([62.7,64.6,66.24],[.25,.58,.58]))
put(66.2,click(),1.); put(66.26,sweep(.6,190,40)*np.exp(-T(.6)*2.5),.5)
rotor(66.3,71.96,([66.3,71.9],[11,10]),([66.3,68.2,69.8,70.6,71.96],[.16,.16,.5,.62,.5]))
levr(67.2)
put(69.65,noise(2.0,80,1200)*np.sin(np.pi*T(2.0)/2.0)**1.2,.6); put(71.35,coin(.8),.25)
sfx=mix[:N]
raw=subprocess.run(['ffmpeg','-v','error','-i','work/voice.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
voice=np.frombuffer(raw,np.float32).astype(float); L=len(voice); sfx=np.pad(sfx,(0,max(0,L-N)))[:L]
def grms(x):
    w=int(.05*SR); n=len(x)//w; r=np.sqrt((x[:n*w].reshape(n,w)**2).mean(1)); return np.sqrt((r[r>r.max()*.05]**2).mean())
sfx*=grms(voice)*.5/grms(sfx); cap=np.abs(voice).max()*.7*.95
sfx=np.where(np.abs(sfx)>cap*.6,np.sign(sfx)*(cap*.6+cap*.4*np.tanh((np.abs(sfx)-cap*.6)/(cap*.4))),sfx)
lv=lambda a:20*np.log10(a)
print(f"voice RMS {lv(grms(voice)):.1f} dB, sfx {lv(grms(sfx)):.1f} dB, ratio {lv(grms(sfx)/grms(voice)):.2f} dB; peaks voice {np.abs(voice).max():.3f} sfx {np.abs(sfx).max():.3f}; {L/SR:.2f}s")
def save(p,x):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','pcm_f32le',p],input=x.astype(np.float32).tobytes(),check=True)
save('work/sfx.wav',sfx); save('work/mix.wav',voice+sfx)
