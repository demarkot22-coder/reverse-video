import sys,json,numpy as np,soundfile as sf
from tts import say
V=sys.argv[1] if len(sys.argv)>1 else "am_fenrir"
# id, text, speed, gap after
L=[
("hook","He poured liquid metal into a lighthouse, until a four ton lens started to float.",1.2,.10),
("slow","You see, this lens is so heavy, it grinds around on iron wheels, and ships only get one flash a minute.",1.25,.06),
("rocks","And on this coast, a minute in the dark is plenty of time to hit the rocks.",1.22,.12),
("insp","He's the new keeper, and when the inspector climbs three hundred steps and finds a lamp room full of mercury, his face goes red.",1.27,.08),
("tub","You've turned my lighthouse into a bathtub!",1.15,.18),
("wheels","But he doesn't even look up. He just pulls out the wheels, one by one.",1.2,.08),
("dive","The inspector dives for the stairs, and waits for the crash.",1.2,.45),
("nothing","But nothing falls.",1.1,.22),
("storm","Then that night, a storm rolls in, with a passenger ship heading straight for the reef.",1.24,.08),
("black","The captain searches for the light, and all he sees is black.",1.2,.12),
("four","It takes four men to turn that thing! the inspector screams.",1.2,.08),
("finger","And the keeper just holds up one finger.",1.12,.2),
("ball","Ever tried to push a beach ball underwater? The water shoves it right back up.",1.22,.08),
("merc","Mercury is thirteen times heavier than water, so it shoves thirteen times harder. Hard enough to hold up four tons of glass.",1.25,.12),
("push","So he gives it one little push, and the whole thing starts to spin.",1.2,.12),
("flash","Flash. Flash. Flash.",1.0,.1),
("ahead","Out at sea, the captain finally sees them. Rocks, dead ahead!",1.2,.08),
("scrape","He throws the wheel over, and the ship scrapes past with a foot to spare.",1.22,.15),
("end","And back in the tower, the inspector leans on the lens to catch his breath, and it takes him with it.",1.18,.0),
]
out=[];t=0;meta=[];sr=24000
for id,tx,sp,g in L:
    a,sr=say(tx,V,sp); a=np.asarray(a)
    e=np.abs(a); on=np.where(e>.012)[0]; a=a[max(0,on[0]-400):on[-1]+900]
    a=a/np.sqrt((a[np.abs(a)>.02]**2).mean())*.12
    meta.append(dict(id=id,text=tx,s=round(t,3),e=round(t+len(a)/sr,3))); out+= [a,np.zeros(int(g*sr))]; t+=len(a)/sr+g
sf.write("narr_raw.wav",np.concatenate(out),sr); json.dump(meta,open("lines.json","w"),indent=1); print("total",t,"words",sum(len(x[1].split()) for x in L))
