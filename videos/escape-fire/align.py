import json,re,difflib
W=json.load(open("work/v16.wav.json")); lines=open("work/script.txt").read().strip().split("\n")
S=[(w,i) for i,l in enumerate(lines) for w in l.split()]
n=lambda s:re.sub(r"[^a-z']","",s.lower())
a=[n(w) for w,_ in S]; b=[n(w[0]) for w in W]
t=[None]*len(a)
for op,i1,i2,j1,j2 in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
    if op=="equal" or (i2-i1==j2-j1):
        for k in range(i2-i1): t[i1+k]=(W[j1+k][1],W[j1+k][2])
miss=[S[i][0] for i in range(len(a)) if t[i] is None]
for i in range(len(a)):
    if t[i] is None:
        p=t[i-1][1]; q=next((t[k][0] for k in range(i+1,len(a)) if t[k]),p+.2); t[i]=(p,max(p+.05,q))
words=[dict(w=S[i][0],l=S[i][1],s=round(t[i][0],3),e=round(t[i][1],3)) for i in range(len(a))]
caps=[];cur=None
for w in words:
    x=w["w"].strip('"') if False else w["w"].replace('"','')
    if cur and cur["l"]==w["l"] and len(cur["t"])+1+len(x)<=11 and not re.search(r"[.,?!]$",cur["t"]): cur["t"]+=" "+x; cur["e"]=w["e"]
    else:
        cur=dict(t=x,l=w["l"],s=w["s"],e=w["e"]); caps.append(cur)
for i,c in enumerate(caps):
    nx=caps[i+1]["s"] if i+1<len(caps) else 99; c["e"]=nx if nx-c["e"]<.35 else c["e"]+.15
json.dump(dict(words=words,caps=caps),open("web/timing.json","w"))
print("missing:",miss,len(caps))
for l in range(len(lines)): print(l,"  ".join(f'{w["w"]}@{w["s"]:.2f}' for w in words if w["l"]==l))
