import sys,json,soundfile as sf,numpy as np
from faster_whisper import WhisperModel
m=WhisperModel("small.en",device="cpu",compute_type="int8",cpu_threads=1)
for f in sys.argv[1:]:
    s,i=m.transcribe(sf.read(f,dtype="float32")[0],word_timestamps=True); w=[x for g in s for x in g.words]
    json.dump([(x.word,x.start,x.end) for x in w],open(f+".json","w"))
    print(f,len(w),"words",round(len(w)/w[-1].end,2),"w/s\n","".join(x.word for x in w),flush=True)
