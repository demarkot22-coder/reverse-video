import sys,json,numpy as np,soundfile as sf,onnxruntime as ort
from kokoro_onnx import Kokoro
voice,speed=sys.argv[1],float(sys.argv[2])
o=ort.SessionOptions();o.intra_op_num_threads=2
k=Kokoro.from_session(ort.InferenceSession('tts/kokoro.onnx',o),'tts/voices.bin')
out=[np.zeros(int(.05*24000),np.float32)];t=.05;sent=[]
for txt,gap in json.load(open('script.json')):
    a,sr=k.create(txt,voice=voice,speed=speed,lang='en-us')
    e=np.abs(a);i=np.where(e>0.012)[0];a=a[max(0,i[0]-240):i[-1]+720].astype(np.float32)
    n=240;a[:n]*=np.linspace(0,1,n);a[-n:]*=np.linspace(1,0,n)
    sent.append([txt,round(t,3),round(t+len(a)/sr,3)]);out+=[a,np.zeros(int(gap*sr),np.float32)];t+=len(a)/sr+gap
out.append(np.zeros(int(.7*24000),np.float32))
w=np.concatenate(out);sf.write(f'work/{voice}.wav',w/np.abs(w).max()*.9,24000)
json.dump(sent,open(f'work/{voice}.json','w'),indent=0)
# expressiveness: f0 spread in semitones
f=[]
for i in range(0,len(w)-1200,600):
    x=w[i:i+1200]
    if np.sqrt((x**2).mean())<.03: continue
    x=x-x.mean();c=np.correlate(x,x,'full')[1199:];l=np.argmax(c[80:340])+80
    if c[l]>.5*c[0]: f.append(24000/l)
f=np.array(f);print(voice,'dur',round(len(w)/24000,2),'f0',round(np.median(f)),'sd_st',round(np.std(12*np.log2(f/np.median(f))),2))
