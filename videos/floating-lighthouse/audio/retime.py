# voiceover -> tightened narration, captions, and a new-time -> old-time map for the picture
import json,re,subprocess,numpy as np,soundfile as sf
from scipy.interpolate import PchipInterpolator
TEMPO=1.12;SR=48000;x,_=sf.read("vo/raw.wav")
o=subprocess.run(["ffmpeg","-hide_banner","-i","vo/raw.wav","-af","silencedetect=n=-38dB:d=0.22","-f","null","-"],capture_output=True,text=True).stderr
S=list(zip([float(v) for v in re.findall(r"silence_start: ([\d.]+)",o)],[float(v) for v in re.findall(r"silence_end: ([\d.]+)",o)]))
W=json.load(open("vo/words.json"));N=[]
for w in W:
    if w["w"]=="-ton":N[-1]["e"]=w["e"];continue
    if w["w"]=="lamproom":m=(w["s"]+w["e"])/2;N+=[dict(w="lamp",s=w["s"],e=m),dict(w="room",s=m,e=w["e"])];continue
    N.append(dict(w))
d=json.load(open("timing.json"));O=[]
for w in d["words"]:
    if w["w"]=="-ton":O[-1]["e"]=w["e"];continue
    O.append(dict(w))
ref=re.sub("three hundred","300"," ".join(l["text"] for l in d["lines"]));ref=re.sub(r"\bfour ton\b","four-ton",ref.replace("thirteen","13")).split()
assert len(N)==len(O)==len(ref),(len(N),len(O),len(ref))
n=lambda s:re.sub(r"[^a-z0-9]","",s.lower())
print("mismatch",[(a["w"],r) for a,r in zip(N,ref) if n(a["w"])!=n(r)])
# words that whisper starts inside a silence really start at its end
for w in N:
    for a,b in S:
        if a-.08<=w["s"]<b and w["e"]>b-.05: w["s"]=b
# shorten pauses
special={}
i_noth=next(i for i,r in enumerate(ref) if r=="nothing")-1
cuts=[];
for a,b in S:
    if b>=len(x)/SR-.05:continue
    nxt=next((i for i,w in enumerate(N) if w["s"]>=b-.03),None)
    keep=.17
    if nxt==i_noth:keep=.55
    elif nxt is not None and nxt==i_noth+3:keep=.30
    if b-a>keep:cuts.append((a+keep*.45,b-keep*.55))
out=[];p=0;f=int(.006*SR)
def fade(s,i,o):
    s=s.copy();
    if i:s[:f]*=np.linspace(0,1,f)
    if o:s[-f:]*=np.linspace(1,0,f)
    return s
for k,(a,b) in enumerate(cuts):out.append(fade(x[int(p*SR):int(a*SR)],k>0,True));p=b
out.append(fade(x[int(p*SR):],True,True));sf.write("vo/cut.wav",np.concatenate(out),SR)
def R(t):return (t-sum(max(0,min(t,b)-a) for a,b in cuts if t>a))/TEMPO
subprocess.run(["ffmpeg","-v","error","-y","-i","vo/cut.wav","-af",f"rubberband=tempo={TEMPO}:transients=crisp:formant=preserved,highpass=f=70,equalizer=f=3500:t=q:w=1:g=1.5,acompressor=threshold=-24dB:ratio=2.5:attack=6:release=90:makeup=2,loudnorm=I=-15:TP=-1.5:LRA=5","-ar","48000","vo/narr.wav"],check=True)
for w in N:w["s"]=round(R(w["s"]),3);w["e"]=round(max(R(w["e"]),w["s"]+.05),3)
dur=sf.info("vo/narr.wav").duration;print("voice",dur,"expected",R(len(x)/SR),"cuts",len(cuts),"wpm",len(N)/dur*60)
ch=[];i=0
while i<len(N):
    c=[i]
    if i+1<len(N) and len(ref[i])+len(ref[i+1])<=9 and not re.search(r"[.,!?]$",ref[i]) and N[i+1]["s"]-N[i]["e"]<.12 and N[i+1]["e"]-N[i]["s"]<.68:c.append(i+1)
    ch.append([N[c[0]]["s"]," ".join(ref[q] for q in c),N[c[-1]]["e"]]);i+=len(c)
mg=[]
for c in ch:
    if mg and c[0]-mg[-1][0]<.14 and not re.search(r"[.,!?]$",mg[-1][1]):mg[-1]=[mg[-1][0],mg[-1][1]+" "+c[1],c[2]]
    else:mg.append(c)
ch=mg;print("shortest caption",min((b[0]-a[0],a[1]) for a,b in zip(ch,ch[1:])),"longest",max((c[1] for c in ch),key=len))
# anchors: line starts + key words
ids=[];k=0
for l in d["lines"]:
    t=re.sub("three hundred","300",l["text"]);t=re.sub(r"\bfour ton\b","four-ton",t.replace("thirteen","13")).split();ids.append((l["id"],k,t));k+=len(t)
def ix(line,word,nth=0):
    _,k,t=next(q for q in ids if q[0]==line);return k+[i for i,z in enumerate(t) if n(z)==word][nth]
A=[k for _,k,_ in ids if k]+[ix(*q) for q in [("hook","started"),("slow","ships"),("slow","flash"),("insp","inspector"),("insp","finds"),("insp","face"),("wheels","one",0),("wheels","one",1),("dive","dives"),("dive","crash"),("storm","storm"),("storm","heading"),("black","all"),("four","inspector"),("finger","one"),("ball","underwater"),("ball","shoves"),("merc","so"),("merc","hard"),("push","push"),("push","starts"),("flash","flash",1),("flash","flash",2),("ahead","finally"),("ahead","rocks"),("scrape","ship"),("end","leans"),("end","and",1)]]
A=sorted(set(A));no=[0]+[N[i]["s"] for i in A]+[N[-1]["e"]];ol=[0]+[O[i]["s"] for i in A]+[63.3]
END=N[-1]["e"]+.9;no.append(END);ol.append(64.2)
keepi=[0]
for i in range(1,len(no)):
    if no[i]-no[keepi[-1]]>.12 and ol[i]-ol[keepi[-1]]>.1:keepi.append(i)
no=[no[i] for i in keepi];ol=[ol[i] for i in keepi]
f=PchipInterpolator(no,ol);T=np.arange(int(END*30))/30;m=f(T);v=np.diff(m)*30;print("frames",len(T),"speed min/med/max",v.min(),np.median(v),v.max())
for a,b,c in zip(no,ol,[0]+[ (ol[i+1]-ol[i])/(no[i+1]-no[i]) for i in range(len(no)-1)][0:]):pass
print([(round(no[i],1),round((ol[i+1]-ol[i])/(no[i+1]-no[i]),2)) for i in range(len(no)-1)])
json.dump(dict(end=END,map=[round(float(q),4) for q in m]),open("proj/warp.json","w"));json.dump(ch,open("proj/caps.json","w"));json.dump(dict(new=no,old=ol,end=END),open("warp_anchors.json","w"))
