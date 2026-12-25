"""Word timings from the voice (faster-whisper), text from the script. usage: timing.py modeldir voice16.wav script.txt words.json"""
import sys,json,soundfile as sf
from faster_whisper import WhisperModel
m=WhisperModel('small.en',device='cpu',compute_type='int8',download_root=sys.argv[1])
s,_=m.transcribe(sf.read(sys.argv[2],dtype='float32')[0],word_timestamps=True,beam_size=1)
w=[x for g in s for x in g.words]; t=open(sys.argv[3]).read().split()
assert len(w)==len(t),(len(w),len(t))
D={'seventy-four':'74','seventy-three':'73','forty':'40'}
W=[dict(t=D.get(a,a),s=round(b.start,2),e=round(b.end,2)) for a,b in zip(t,w)]
# captions: 1-2 words, glue short function words to the next word
caps=[];i=0
glue={'a','the','to','of','in','an','his','he','their','it','at','and','of','you','from','on','into','is','so','not','are','or','one'}
while i<len(W):
    g=[W[i]]
    k=W[i]['t'].lower()
    if i+1<len(W) and k in glue and len(W[i+1]['t'])<=8 and W[i+1]['s']-W[i]['e']<.12: i+=1; g.append(W[i])
    caps.append(dict(t=' '.join(x['t'] for x in g),s=g[0]['s'],e=g[-1]['e'])); i+=1
for a,b in zip(caps,caps[1:]): a['e']=b['s'] if b['s']-a['e']<.6 else a['e']+.25
json.dump(dict(words=W,caps=caps),open(sys.argv[4],'w'))
for x in W: print(f"{x['s']:.2f}:{x['t']}",end=' ')
print(); print(' | '.join(c['t'] for c in caps))
