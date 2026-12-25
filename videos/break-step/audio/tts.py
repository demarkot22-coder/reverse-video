"""Local voiceover (Kokoro, Apache-2.0). usage: tts.py model.onnx voice.bin script.txt out.wav speed"""
import sys, numpy as np, soundfile as sf, onnxruntime as ort
from kokoro_onnx.tokenizer import Tokenizer
model, voice, script, out, speed = sys.argv[1:6]
o=ort.SessionOptions(); o.intra_op_num_threads=1
s=ort.InferenceSession(model,o); names=[i.name for i in s.get_inputs()]
V=np.fromfile(voice,np.float32).reshape(-1,1,256); T=Tokenizer(); SR=24000
chunks=[]
for line in open(script):
    line=line.strip()
    if not line: continue
    tok=T.tokenize(T.phonemize(line,'en-us'))
    feed={names[0]:np.array([[0,*tok,0]],np.int64),'style':V[len(tok)],'speed':np.array([float(speed)],np.float32)}
    a=s.run(None,feed)[0].reshape(-1)
    k=np.where(np.abs(a)>0.012)[0]; a=a[max(0,k[0]-480):k[-1]+1200]
    a[-600:]*=np.linspace(1,0,600)
    chunks+= [a, np.zeros(int(SR*(0.13 if not line.startswith('Then, bang') else 0.2)),np.float32)]
a=np.concatenate(chunks[:-1]); a=a/np.abs(a).max()*0.89
sf.write(out,a,SR); print(out,len(a)/SR)
