"""Align script.txt to voice.mp3 word by word.
Whisper checks that the recording matches the script; a wav2vec2 CTC Viterbi alignment gives the word times.
usage: python timing.py voice.mp3 script.txt work/"""
import sys, re, json, subprocess, numpy as np, torch
from pathlib import Path
voice, script, out = sys.argv[1], sys.argv[2], Path(sys.argv[3]); out.mkdir(exist_ok=True)
FPS = 30
raw = subprocess.run(["ffmpeg","-v","error","-i",voice,"-ac","1","-ar","16000","-f","f32le","-"],capture_output=True,check=True).stdout
wav = np.frombuffer(raw, np.float32).copy(); dur = len(wav)/16000
text = Path(script).read_text()
words = text.split()
# --- 1. does the recording say what the script says?
from types import SimpleNamespace
cache = out/"whisper.json"
if not cache.exists():
    from faster_whisper import WhisperModel
    wm = WhisperModel("medium", device="cpu", compute_type="int8")
    segs,_ = wm.transcribe(wav, language="en", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
    json.dump([dict(word=w.word,start=float(w.start),end=float(w.end),p=float(w.probability)) for s in segs for w in s.words], open(cache,"w"))
heard = [SimpleNamespace(**w) for w in json.load(open(cache))]
norm = lambda s: re.sub(r"[^a-z0-9']","",s.lower())
import difflib
a=[norm(w) for w in words]; b=[norm(w.word) for w in heard]
diff=[(op,a[i1:i2],b[j1:j2]) for op,i1,i2,j1,j2 in difflib.SequenceMatcher(None,a,b).get_opcodes() if op!="equal"]
print("script words",len(a),"heard",len(b),"differences:",diff or "none"); print("heard tail:"," ".join(w.word.strip() for w in heard)[-520:])
# --- 2. CTC forced alignment
from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor
name="facebook/wav2vec2-large-960h-lv60-self"
proc=Wav2Vec2Processor.from_pretrained(name); model=Wav2Vec2ForCTC.from_pretrained(name).eval()
x=(wav-wav.mean())/(wav.std()+1e-7)
with torch.inference_mode():
    logp=torch.log_softmax(model(torch.from_numpy(x)[None]).logits[0],-1).numpy()
vocab=proc.tokenizer.get_vocab(); blank=vocab["<pad>"]; bar=vocab["|"]
toks=[];owner=[]
for i,w in enumerate(words):
    cs=[c for c in re.sub(r"[^A-Z']","",w.upper())]
    if i: toks.append(bar); owner.append(-1)
    for c in cs: toks.append(vocab[c]); owner.append(i)
T,L=logp.shape[0],len(toks)
# states: blank/token interleaved, 2L+1
S=2*L+1; seq=[blank]*S
for k,t in enumerate(toks): seq[2*k+1]=t
dp=np.full((T,S),-1e9,np.float32); bp=np.zeros((T,S),np.int8)
dp[0,0]=logp[0,blank]; dp[0,1]=logp[0,seq[1]]
seq=np.array(seq)
for t in range(1,T):
    p=dp[t-1]; c0=p; c1=np.concatenate([[-1e9],p[:-1]]); c2=np.concatenate([[-1e9,-1e9],p[:-2]])
    ok=np.zeros(S,bool); ok[3::2]=seq[3::2]!=seq[1:-2:2]
    c2=np.where(ok,c2,-1e9)
    st=np.stack([c0,c1,c2]); b_=st.argmax(0); bp[t]=b_; dp[t]=st.max(0)+logp[t,seq]
s=S-1 if dp[-1,S-1]>dp[-1,S-2] else S-2
path=np.zeros(T,int)
for t in range(T-1,-1,-1):
    path[t]=s; s-=int(bp[t,s])
hop=dur/T
spans={}
for t,s in enumerate(path):
    if s%2==1 and owner[s//2]>=0:
        i=owner[s//2]; a0,_=spans.get(i,(t,t)); spans[i]=(a0,t)
# refine edges with the energy envelope (CTC spikes start late and end early)
env=np.array([np.sqrt(np.mean(wav[int(max(0,(k*0.01-0.01))*16000):int((k*0.01+0.01)*16000)+1]**2)+1e-12) for k in range(int(dur/0.01))])
db=20*np.log10(env+1e-9); sp=db>-42
res=[]
for i,w in enumerate(words):
    t0,t1=spans[i][0]*hop,(spans[i][1]+1)*hop
    res.append([w,t0,t1])
for i,r in enumerate(res):
    lo=res[i-1][2] if i else 0.0
    k=int(r[1]/0.01)
    while k>0 and k*0.01>max(lo,r[1]-0.14) and sp[min(k-1,len(sp)-1)]: k-=1
    r[1]=max(lo,k*0.01) if k*0.01<r[1] else r[1]
for i,r in enumerate(res):
    hi=res[i+1][1] if i+1<len(res) else dur
    k=int(r[2]/0.01)
    while k<len(sp) and k*0.01<min(hi,r[2]+0.35) and sp[k]: k+=1
    r[2]=min(hi,max(r[2],k*0.01))
W=[dict(i=i,w=w,s=round(a,3),e=round(b,3),f=int(round(a*FPS)),fe=int(round(b*FPS))) for i,(w,a,b) in enumerate(res)]
# cross-check against whisper
if not diff:
    d=np.array([W[i]["s"]-heard[i].start for i in range(len(W))]); print("vs whisper start: median %.3f s, max |d| %.3f s"%(np.median(d),np.abs(d).max()))
phr=[];cur=[]
for i,w in enumerate(W):
    cur.append(i); gap=(W[i+1]["s"]-w["e"]) if i+1<len(W) else 9
    if re.search(r"[.,!?]$",w["w"]) or gap>0.18:
        phr.append(dict(text=" ".join(W[j]["w"] for j in cur),i0=cur[0],i1=cur[-1],s=W[cur[0]]["s"],e=W[cur[-1]]["e"],f=W[cur[0]]["f"],fe=W[cur[-1]]["fe"],gap_after=round(min(gap,9),3))); cur=[]
N=int(round(dur*FPS))
json.dump(dict(duration=round(dur,4),fps=FPS,frames=N,words=W),open(out/"words.json","w"),indent=0)
json.dump(dict(duration=round(dur,4),fps=FPS,frames=N,phrases=phr),open(out/"phrases.json","w"),indent=1)
print("duration %.3f s, %d frames, %d words, %d phrases"%(dur,N,len(W),len(phr)))
for p in phr: print("%6.2f-%6.2f  f%4d-%4d  gap %.2f  %s"%(p["s"],p["e"],p["f"],p["fe"],p["gap_after"],p["text"]))
