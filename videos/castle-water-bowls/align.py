import json,re,difflib,numpy as np,soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
x,sr=sf.read('work/am_fenrir.wav',dtype='float32');x=resample_poly(x,2,3).astype(np.float32)
m=WhisperModel("base.en",compute_type="int8",cpu_threads=4)
sent=json.load(open('work/am_fenrir.json'));out=[]
n=lambda s:re.sub(r'[^a-z0-9]','',s.lower())
g,_=m.transcribe(x,word_timestamps=True,beam_size=3);W=[w for s in g for w in s.words]
print('HEARD:',''.join(w.word for w in W))
for t,a,b in sent:
    ws=t.split();h=[w for w in W if a-.15<=(w.start+w.end)/2<=b+.15]
    st=[None]*len(ws)
    for bl in difflib.SequenceMatcher(None,[n(w) for w in ws],[n(w.word) for w in h]).get_matching_blocks():
        for i in range(bl.size): st[bl.a+i]=h[bl.b+i].start
    st[0]=a
    miss=[ws[i] for i in range(len(ws)) if st[i] is None]
    if miss: print('interp',miss)
    # interpolate by chars
    i=0
    while i<len(ws):
        if st[i] is None:
            j=i
            while j<len(ws) and st[j] is None:j+=1
            e=st[j] if j<len(ws) else b
            L=[len(w)+1 for w in ws[i-1:j]];c=np.cumsum(L)/sum(L);s0=st[i-1]
            for k in range(i,j): st[k]=s0+(e-s0)*c[k-i]
            i=j
        i+=1
    for i,w in enumerate(ws):
        out.append([w,round(max(a,st[i]),3),round(st[i+1] if i+1<len(ws) else b,3)])
json.dump(out,open('work/words.json','w'))
for t,a,b in sent: print(round(a*30),round(b*30),t)
print(round(len(x)/16000*30),'frames; words',len(out)); print([ (w,round(s*30)) for w,s,e in out])
