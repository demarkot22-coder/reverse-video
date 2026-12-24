import sys,glob,numpy as np,soundfile as sf,os
from kokoro_onnx import Kokoro
R=glob.glob(os.path.expanduser("~/.cache/huggingface/hub/models--onnx-community--Kokoro-82M-v1.0-ONNX/snapshots/*"))[0]
def voices():
    return {os.path.basename(f)[:-4]:np.fromfile(f,np.float32).reshape(-1,1,256) for f in glob.glob(R+"/voices/*.bin")}
np.savez("voices.npz",**voices()); os.replace("voices.npz","voices.bin")
k=Kokoro(R+"/onnx/model.onnx","voices.bin")
def say(t,v,s=1.0,lang="en-us"): return k.create(t,voice=v,speed=s,lang=lang)
if __name__=="__main__":
    for v in sys.argv[1:]:
        a,sr=say("He poured poison into a lighthouse, so a four ton lens could float.",v,1.15); sf.write(f"look/{v}.wav",a,sr); print(v,len(a)/sr,sr)
