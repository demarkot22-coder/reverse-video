import os,sys,numpy as np,soundfile as sf
from concurrent.futures import ProcessPoolExecutor
v,sp=sys.argv[1],float(sys.argv[2]); sr=24000; M=os.environ.get("KOKORO_DIR","models")
lines=open("work/script.txt").read().strip().split("\n")
K=None
def one(l):
    global K
    if K is None:
        import onnxruntime as rt; from kokoro_onnx import Kokoro
        o=rt.SessionOptions(); o.intra_op_num_threads=1
        K=Kokoro.from_session(rt.InferenceSession(M+"/kokoro-v1.0.onnx",o,providers=["CPUExecutionProvider"]),M+"/voices-v1.0.bin")
    a,_=K.create(l,voice=v,speed=sp); i=np.flatnonzero(np.abs(a)>.01); return a[max(0,i[0]-480):i[-1]+1200]
if __name__=="__main__":
    with ProcessPoolExecutor(4) as p: A=list(p.map(one,lines))
    out=[]
    for n,a in enumerate(A): out+=[a,np.zeros(int(sr*({8:.35,9:.35,11:.3}.get(n,.12))),np.float32)]
    out[-1]=np.zeros(int(1.0*sr),np.float32)
    a=np.concatenate(out).astype(np.float32); a*=.85/np.abs(a).max(); sf.write("work/voice.wav",a,sr); print(v,round(len(a)/sr,2))
