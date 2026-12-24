import json
from faster_whisper import WhisperModel
m=WhisperModel("small",device="cpu",compute_type="int8"); K=1.055
seg,_=m.transcribe(__import__("numpy").frombuffer(open("narr16.wav","rb").read()[44:],"int16").astype("float32")/32768,word_timestamps=True,language="en",initial_prompt="lighthouse, keeper, inspector, mercury, reef")
w=[dict(w=x.word.strip(),s=round(x.start,2),e=round(x.end,2)) for s in seg for x in s.words]
L=json.load(open("lines.json"))
for l in L: l["s"]=round(l["s"]/K,3); l["e"]=round(l["e"]/K,3)
json.dump(dict(lines=L,words=w),open("timing.json","w"))
for l in L: print(l["id"],l["s"],l["e"]," ".join(f"{x['w']}@{x['s']}" for x in w if l["s"]-.05<=(x["s"]+x["e"])/2<l["e"]+.05))
