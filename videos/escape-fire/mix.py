import numpy as np, soundfile as sf, subprocess
SR=48000
subprocess.run("ffmpeg -v error -y -i work/voice.wav -ar 48000 -ac 1 work/v48.wav",shell=True,check=True)
v,_=sf.read("work/v48.wav"); s,_=sf.read("work/sfx.wav"); n=min(len(v),len(s)); v=v[:n]; s=s[:n]
def grms(x):
    m=x if x.ndim==1 else np.sqrt((x**2).mean(1)); w=4800; r=np.sqrt((m[:len(m)//w*w].reshape(-1,w)**2).mean(1)); g=r>r.max()*10**(-30/20); return np.sqrt((r[g]**2).mean())
db=lambda x:20*np.log10(x)
tgt=grms(v)*10**(-6.5/20); cap=.7*np.abs(v).max()
for _ in range(6): s*=tgt/grms(s); s=cap*np.tanh(s/cap)
print("SFX vs voice: %.1f dB, sfx peak/voice peak %.2f"%(db(grms(s)/grms(v)),np.abs(s).max()/np.abs(v).max()))
m=v[:,None]+s; m/=np.abs(m).max(); sf.write("work/mix.wav",m*.89,SR)
