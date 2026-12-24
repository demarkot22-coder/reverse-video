import json,re,difflib,soundfile as sf
from faster_whisper import WhisperModel
x,_=sf.read('work/voice16.wav',dtype='float32')
m=WhisperModel("base.en",compute_type="int8",cpu_threads=4)
W=[w for s in m.transcribe(x,word_timestamps=True,beam_size=5)[0] for w in s.words]
n=lambda s:re.sub(r'[^a-z0-9]','',s.lower())
ref=[w for t,_ in json.load(open('script.json')) for w in t.split()]
print(''.join(w.word for w in W));print(len(ref),len(W))
for op,a,b,c,d in difflib.SequenceMatcher(None,[n(w) for w in ref],[n(w.word) for w in W],autojunk=False).get_opcodes():
    if op!='equal':print(op,ref[a:b],[w.word for w in W[c:d]],round(W[min(c,len(W)-1)].start,2))
json.dump([[w.word.strip(),float(w.start),float(w.end),float(w.probability)] for w in W],open('work/heard.json','w'))
