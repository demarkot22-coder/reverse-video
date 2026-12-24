// 2D cast. Canvas 900x1000 units, soles at (450,930), y-up helper coordinates.
export const CW=900,CH=1000,GX=450,GY=930,U=0.0028;
const INK='#17121c';
export const OUT={
 hero:{base:'#f2b01e',dark:'#c97f12',belt:'#5b3a22',hair:'#7a4320',hairS:'bowlcut',cowl:'#2f8f5b',skirt:1,patch:1},
 king:{base:'#8a3fc0',dark:'#5e2590',belt:'#f4c430',hair:'#d9d9e2',hairS:'side',beard:'#dcdce6',beardS:'big',hat:'crown',ermine:1,skirt:1,long:1},
 guard:{base:'#2f6fd6',dark:'#1d4aa0',belt:'#4b3423',hat:'kettle',hair:'#4a2d1c',hairS:'side',stache:'#4a2d1c',split:'#e9eef8',skirt:1},
 guard2:{base:'#2f6fd6',dark:'#1d4aa0',belt:'#4b3423',hat:'nasal',hair:'#b5562a',hairS:'side',beard:'#b5562a',beardS:'short',split:'#e9eef8',skirt:1},
 cook:{base:'#f3efe6',dark:'#c9c0b4',belt:'#c23b3b',hat:'coif',hair:'#333',hairS:'side',stache:'#33241c',apron:1,skirt:1},
 lady:{base:'#19a89a',dark:'#0f7269',belt:'#f4c430',hat:'cone',hair:'#e0a83a',hairS:'long',skirt:1,long:1,lash:1},
 girl:{base:'#ef6b8f',dark:'#b83e63',belt:'#fff2d8',hair:'#3a2218',hairS:'buns',skirt:1,long:1,lash:1},
 farmer:{base:'#6aa84f',dark:'#437a30',belt:'#5b3a22',hat:'straw',hair:'#8a5a2c',hairS:'side',beard:'#8a5a2c',beardS:'short',skirt:1},
 bard:{base:'#ff8a3c',dark:'#c95a18',belt:'#2d6a8f',hat:'feather',hair:'#2c1c16',hairS:'side',split:'#2d9cc0',skirt:1},
 miner:{base:'#c8323c',dark:'#8c1c2a',belt:'#3a2820',hat:'lampcap',hair:'#3a2820',hairS:'side',beard:'#5a3a26',beardS:'big',dirt:1,skirt:1},
 miner2:{base:'#c8323c',dark:'#8c1c2a',belt:'#3a2820',hat:'lampcap',hair:'#c98a2b',hairS:'side',stache:'#c98a2b',dirt:1,skirt:1},
 miner3:{base:'#c8323c',dark:'#8c1c2a',belt:'#3a2820',hat:'lampcap',hair:'#222',hairS:'side',dirt:1,skirt:1},
 enemy:{base:'#c8323c',dark:'#8c1c2a',belt:'#2a2028',hat:'nasal',hair:'#3a2820',hairS:'side',split:'#2b2430',skirt:1},
 enemy2:{base:'#c8323c',dark:'#8c1c2a',belt:'#2a2028',hat:'kettle',hair:'#3a2820',hairS:'side',beard:'#4a2f20',beardS:'short',skirt:1,mail:1},
 general:{base:'#2b2430',dark:'#15101a',belt:'#f4c430',hat:'plume',hair:'#15101a',hairS:'side',stache:'#15101a',curl:1,split:'#c8323c',epaul:1,skirt:1,long:1},
};
const L=(a,b,t)=>a+(b-a)*t, R=d=>d*Math.PI/180;
function ln(c,pts,w,col=INK){c.strokeStyle=col;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],-p[1]):c.moveTo(p[0],-p[1]));c.stroke();}
function limb(c,a,b,bend,len,w){ // two-bone limb with a soft joint
  const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.max(1,Math.hypot(dx,dy)),h=Math.sqrt(Math.max(0,(len/2)**2-(Math.min(d,len)/2)**2));
  const mx=(a[0]+b[0])/2-dy/d*h*bend,my=(a[1]+b[1])/2+dx/d*h*bend;
  const cx=2*mx-(a[0]+b[0])/2,cy=2*my-(a[1]+b[1])/2;
  c.strokeStyle=INK;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(a[0],-a[1]);
  const k=.74;c.lineTo(L(a[0],mx,k),-L(a[1],my,k));c.quadraticCurveTo(mx,-my,L(b[0],mx,k),-L(b[1],my,k));c.lineTo(b[0],-b[1]);c.stroke();return[mx,my];}
function shape(c,f,fill,w=11){c.beginPath();f(c);if(fill){c.fillStyle=fill;c.fill();}if(w){c.strokeStyle=INK;c.lineWidth=w;c.lineJoin=c.lineCap='round';c.stroke();}}
const ell=(x,y,rx,ry,r=0)=>c=>c.ellipse(x,-y,rx,ry,r,0,7);
// ---------- props (drawn in hand space, y-up, pointing +y) ----------
export const PROPS={
 pick(c){ln(c,[[0,-70],[0,190]],24);ln(c,[[0,-68],[0,188]],13,'#a9713c');
  shape(c,c=>{c.moveTo(-125,-140);c.quadraticCurveTo(0,-245,125,-140);c.quadraticCurveTo(0,-196,-125,-140);},'#aab4c4',10);},
 shovel(c){ln(c,[[0,-90],[0,170]],24);ln(c,[[0,-88],[0,168]],13,'#b67a40');ln(c,[[-28,-96],[28,-96]],20);
  shape(c,c=>{c.moveTo(-42,-160);c.lineTo(42,-160);c.lineTo(38,-225);c.quadraticCurveTo(0,-285,-38,-225);c.closePath();},'#b8c1cf',10);},
 sword(c){shape(c,c=>{c.moveTo(-13,-20);c.lineTo(-13,-230);c.lineTo(0,-262);c.lineTo(13,-230);c.lineTo(13,-20);c.closePath();},'#dfe7f2',9);ln(c,[[0,30],[0,225]],4,'#9aa6ba');ln(c,[[-38,18],[38,18]],22);ln(c,[[-36,18],[36,18]],11,'#f4c430');ln(c,[[0,-34],[0,8]],18);},
 spear(c){ln(c,[[0,-260],[0,330]],20);ln(c,[[0,-258],[0,328]],10,'#a9713c');shape(c,c=>{c.moveTo(-22,-325);c.lineTo(0,-395);c.lineTo(22,-325);c.closePath();},'#dfe7f2',9);},
 mug(c){shape(c,c=>c.rect(-30,-42,60,74),'#a9713c',9);shape(c,c=>c.arc(38,-4,20,-1.4,1.4),null,9);shape(c,c=>{c.arc(-18,-46,17,3,0);c.arc(8,-52,20,3,0);c.arc(28,-44,13,3,0.6);c.closePath();},'#fffdf4',8);},
 cup(c){shape(c,c=>{c.moveTo(-26,-34);c.lineTo(26,-34);c.quadraticCurveTo(22,14,0,14);c.quadraticCurveTo(-22,14,-26,-34);},'#fffaf0',8);shape(c,c=>c.arc(28,-14,12,-1.5,1.5),null,7);},
 bowl(c){shape(c,c=>{c.moveTo(-74,-18);c.quadraticCurveTo(-60,52,0,52);c.quadraticCurveTo(60,52,74,-18);c.closePath();},'#e8762c',10);ln(c,[[-52,0],[52,0]],9,'#fff0d0');shape(c,c=>c.ellipse(0,-18,74,17,0,0,7),'#46b6f0',9);ln(c,[[-34,20],[10,24]],6,'#d8f4ff');},
 bucket(c){shape(c,c=>c.arc(0,-6,44,3.2,6.2),null,8);shape(c,c=>{c.moveTo(-48,0);c.lineTo(48,0);c.lineTo(36,82);c.lineTo(-36,82);c.closePath();},'#b67a40',10);ln(c,[[-43,-28],[43,-28]],9,'#6d7686');shape(c,c=>c.ellipse(0,0,48,12,0,0,7),'#46b6f0',8);},
 torch(c){ln(c,[[0,-70],[0,60]],24);ln(c,[[0,-68],[0,58]],13,'#8a5a30');},
 lute(c){c.rotate(.9);ln(c,[[0,40],[0,170]],24);ln(c,[[0,40],[0,166]],12,'#6b3f1f');shape(c,c=>c.ellipse(0,10,52,66,0,0,7),'#d98a3a',10);shape(c,c=>c.arc(0,-4,16,0,7),'#4a2a16',0);},
 rod(c){ln(c,[[0,-40],[0,300]],14);ln(c,[[0,-38],[0,298]],6,'#c79a5a');},
};
// ---------- hats: head-local, y down, head radius 118 ----------
const HAT={
 crown(c){shape(c,c=>{c.moveTo(-88,-72);c.lineTo(-104,-172);c.lineTo(-54,-128);c.lineTo(0,-196);c.lineTo(54,-128);c.lineTo(104,-172);c.lineTo(88,-72);c.quadraticCurveTo(0,-104,-88,-72);},'#ffcf33');
  for(const[x,y]of[[-104,-176],[0,-200],[104,-176]])shape(c,c=>c.arc(x,y,13,0,7),'#ff5a6a',8);shape(c,c=>c.arc(0,-116,13,0,7),'#3bb2f0',7);shape(c,c=>c.arc(-50,-108,9,0,7),'#ff5a6a',6);shape(c,c=>c.arc(50,-108,9,0,7),'#ff5a6a',6);},
 kettle(c){shape(c,c=>{c.moveTo(-96,-62);c.bezierCurveTo(-92,-186,92,-186,96,-62);c.closePath();},g(c,'#e3e9f2','#8b96aa'));shape(c,c=>{c.moveTo(-162,-42);c.quadraticCurveTo(0,-104,162,-42);c.quadraticCurveTo(0,-62,-162,-42);},'#aab4c4');ln(c,[[0,82],[0,150]],7,'#7a859a');},
 nasal(c){shape(c,c=>{c.moveTo(-116,-34);c.bezierCurveTo(-112,-140,-40,-166,0,-198);c.bezierCurveTo(40,-166,112,-140,116,-34);c.quadraticCurveTo(0,-76,-116,-34);},g(c,'#dbe2ee','#7f8aa0'));ln(c,[[-108,46],[0,68],[108,46]],20);ln(c,[[-108,46],[0,68],[108,46]],9,'#f0b83a');},
 plume(c){shape(c,c=>{c.moveTo(-10,-168);c.bezierCurveTo(-30,-300,130,-310,196,-150);c.bezierCurveTo(190,-90,160,-60,150,-50);c.bezierCurveTo(150,-160,90,-210,16,-164);c.closePath();},'#ff3b4a');for(let i=0;i<5;i++)ln(c,[[30+i*28,192-i*6],[44+i*30,232-i*18]],6,'#a3142a');
  shape(c,c=>{c.moveTo(-118,-34);c.bezierCurveTo(-116,-190,116,-190,118,-34);c.quadraticCurveTo(0,-80,-118,-34);},g(c,'#5a5266','#211a2a'));ln(c,[[-108,48],[0,72],[108,48]],20);ln(c,[[-108,48],[0,72],[108,48]],10,'#f4c430');},
 coif(c){shape(c,c=>{c.moveTo(-104,-58);c.bezierCurveTo(-150,-120,-120,-200,-60,-176);c.bezierCurveTo(-40,-226,50,-226,64,-178);c.bezierCurveTo(128,-196,146,-110,104,-58);c.quadraticCurveTo(0,-96,-104,-58);},'#ffffff');ln(c,[[-40,96],[-46,146]],6,'#c9c9d6');ln(c,[[30,98],[38,150]],6,'#c9c9d6');},
 cone(c){shape(c,c=>{c.moveTo(-92,-70);c.quadraticCurveTo(-20,-220,60,-322);c.quadraticCurveTo(66,-200,98,-66);c.quadraticCurveTo(0,-108,-92,-70);},'#ff6fa5');ln(c,[[-60,132],[88,160]],12,'#ffd1e3');shape(c,c=>{c.moveTo(60,-322);c.quadraticCurveTo(170,-250,150,-120);c.quadraticCurveTo(110,-210,60,-300);},'#fff0f6',7);},
 straw(c){shape(c,c=>{c.moveTo(-84,-70);c.bezierCurveTo(-74,-190,74,-190,84,-70);c.closePath();},'#f0cf6a');shape(c,c=>{c.ellipse(0,-66,178,32,-.05,0,7)},'#f7dd84');ln(c,[[-80,92],[0,100],[80,92]],12,'#d0483a');},
 feather(c){shape(c,c=>{c.moveTo(-116,-50);c.bezierCurveTo(-120,-160,60,-190,170,-60);c.quadraticCurveTo(20,-110,-116,-50);},'#2d9cc0');shape(c,c=>{c.moveTo(-60,-120);c.bezierCurveTo(-120,-190,-160,-250,-220,-250);c.bezierCurveTo(-200,-170,-140,-120,-60,-104);},'#fff',9);},
 lampcap(c){shape(c,c=>{c.moveTo(-118,-40);c.bezierCurveTo(-118,-186,118,-186,118,-40);c.quadraticCurveTo(0,-86,-118,-40);},g(c,'#b0713c','#6e3f1e'));ln(c,[[-60,138],[0,152],[60,138]],6,'#5a3218');shape(c,c=>c.rect(-24,-134,48,34),'#ffcf33',9);shape(c,c=>c.rect(-9,-168,18,34),'#fff6dc',7);},
};
function g(c,a,b){const G=c.createLinearGradient(-110,0,110,0);G.addColorStop(0,a);G.addColorStop(.45,a);G.addColorStop(1,b);return G;}
function hairBack(c,o){const h=o.hair;if(o.hairS=='long')shape(c,c=>{c.moveTo(-104,-60);c.bezierCurveTo(-170,60,-150,170,-110,190);c.lineTo(110,190);c.bezierCurveTo(150,170,170,60,104,-60);},h);
 if(o.hairS=='buns')for(const s of[-1,1])shape(c,c=>c.arc(s*104,-84,46,0,7),h);}
function hairFront(c,o,d){const h=o.hair;if(!h)return;c.save();c.beginPath();c.arc(0,0,118,0,7);c.clip();
 if(o.hairS=='bowlcut'){shape(c,c=>{c.moveTo(-140,18);c.lineTo(-104,20);c.quadraticCurveTo(-98,-46,-84,-46);c.quadraticCurveTo(d*20,-66,84,-46);c.quadraticCurveTo(98,-46,104,20);c.lineTo(140,18);c.lineTo(140,-150);c.lineTo(-140,-150);c.closePath();},h,10);
  for(const x of[-60,-20,24,62])ln(c,[[x,104-Math.abs(x)*.4],[x*1.18,58]],5,'#5a2e14');}
 else if(o.hairS=='buns'||o.hairS=='long'){shape(c,c=>{c.moveTo(-140,20);c.quadraticCurveTo(-90,-60,-10,-66);c.quadraticCurveTo(80,-62,140,20);c.lineTo(140,-150);c.lineTo(-140,-150);c.closePath();},h,10);}
 else for(const s of[-1,1])shape(c,c=>{c.moveTo(s*140,30);c.lineTo(s*92,26);c.quadraticCurveTo(s*96,-30,s*66,-60);c.lineTo(s*140,-90);c.closePath();},h,9);
 c.restore();
 if(o.hairS=='bowlcut'){ln(c,[[-6,116],[-22,146]],9,INK);ln(c,[[8,116],[16,150]],9,INK);}}
// ---------- face ----------
const F={ // eye: half,open,closed,happy,squint,shock ; brow [inner,outer] raise ; mouth
 calm:['half',[0,0],'flat'],focus:['half',[-10,4],'flat'],smirk:['half',[-4,8],'smirk'],happy:['happy',[8,8],'grin'],laugh:['happy',[12,10],'laugh'],
 angry:['half',[-20,12],'frown'],yell:['open',[-22,14],'yell'],shock:['shock',[22,16],'o'],worried:['open',[16,-6],'wavy'],bored:['half',[0,-2],'flat'],
 sleepy:['closed',[0,0],'flat'],grin:['open',[-14,12],'teeth'],evil:['half',[-18,12],'teeth'],sniff:['closed',[12,10],'smile'],whisper:['half',[4,4],'oo'],squint:['squint',[-8,2],'smirk'],scream:['shock',[26,20],'scream'],puzzled:['open',[14,2],'side']};
function face(c,o,p){const d=p.dir||0,[e0,br,m0]=F[p.face||'calm'],ex=d*34,e=p.blink&&e0!='shock'?'closed':e0,lk=p.look||[d*5,0];
 for(const s of[-1,1]){const x=ex+s*38*(1-Math.abs(d)*.12),y=2;
  if(e=='half'){shape(c,c=>c.ellipse(x+lk[0],y+6,13,17,0,0,7),INK,0);c.fillStyle='#fff';c.beginPath();c.rect(x-26,y-22,56,20);c.fill();ln(c,[[x-22,-y+2],[x+22,-y+2]],8);shape(c,c=>c.arc(x+lk[0]-4,y+8,4,0,7),'#fff',0);}
  else if(e=='open'){shape(c,c=>c.ellipse(x+lk[0],y+2-lk[1],13,20,0,0,7),INK,0);shape(c,c=>c.arc(x+lk[0]-4,y-6-lk[1],5,0,7),'#fff',0);if(o.lash)ln(c,[[x+s*14,14],[x+s*26,24]],6);}
  else if(e=='shock'){shape(c,c=>c.arc(x,y-2,31,0,7),'#fff',8);shape(c,c=>c.arc(x+lk[0],y-2-lk[1],9,0,7),INK,0);}
  else if(e=='closed'){shape(c,c=>c.arc(x,y-4,19,.35,2.8),null,8);}
  else if(e=='happy'){shape(c,c=>c.arc(x,y+14,20,3.5,5.95),null,9);}
  else if(e=='squint'){ln(c,[[x-20,-y-4+s*3],[x+20,-y-4-s*3]],9);shape(c,c=>c.arc(x+lk[0],y+8,8,0,7),INK,0);}
  const by=-y+ (e0=='shock'?50:34);ln(c,[[x-s*20,by+br[0]],[x+s*24,by+br[1]]],11);}
 const t=p.talk||0,mx=ex*1.15,my=54;let m=m0;
 c.save();c.translate(mx,my);
 if(o.beard){const b=o.beard;c.save();c.translate(-ex*.35,0);const big=o.beardS=='big';shape(c,c=>{c.moveTo(-100,-18);c.quadraticCurveTo(-60,-22,-40,-14);c.quadraticCurveTo(0,-34,40,-14);c.quadraticCurveTo(60,-22,100,-18);c.bezierCurveTo(104,40,64,big?128:76,0,big?136:78);c.bezierCurveTo(-64,big?128:76,-104,40,-100,-18);},b,10);if(big)for(const x of[-46,-12,24,54])ln(c,[[x,-58],[x*.8,-92+Math.abs(x)*.4]],6,'rgba(0,0,0,.28)');c.restore();c.translate(0,6);}
 const wh=o.beard?'#fff':'#fff';
 if(t>.15&&['flat','frown','smirk','smile','oo','wavy','side'].includes(m)){shape(c,c=>c.ellipse(0,2,15+t*8,5+t*17,0,0,7),'#5a1524',8);}
 else if(m=='flat')ln(c,[[-20,0],[20,0]],8);
 else if(m=='side')ln(c,[[-14,-4],[22,6]],8);
 else if(m=='frown')shape(c,c=>c.arc(0,20,24,3.7,5.7),null,8);
 else if(m=='smirk')shape(c,c=>{c.moveTo(-20,0);c.quadraticCurveTo(10,14,28,-8);},null,8);
 else if(m=='smile')shape(c,c=>c.arc(0,-14,26,.5,2.6),null,8);
 else if(m=='oo')shape(c,c=>c.ellipse(0,2,9,8,0,0,7),'#5a1524',8);
 else if(m=='wavy')shape(c,c=>{c.moveTo(-28,2);c.quadraticCurveTo(-14,-12,0,2);c.quadraticCurveTo(14,14,28,0);},null,8);
 else if(m=='o')shape(c,c=>c.ellipse(0,8,14,19,0,0,7),'#5a1524',8);
 else if(m=='grin'){shape(c,c=>{c.moveTo(-38,-10);c.quadraticCurveTo(0,0,38,-10);c.quadraticCurveTo(30,34,0,34);c.quadraticCurveTo(-30,34,-38,-10);},'#5a1524',8);}
 else if(m=='laugh'){const k=1+t*.4;shape(c,c=>{c.moveTo(-42,-14);c.quadraticCurveTo(0,-6,42,-14);c.quadraticCurveTo(36,40*k,0,42*k);c.quadraticCurveTo(-36,40*k,-42,-14);},'#5a1524',8);shape(c,c=>c.ellipse(0,28*k,20,10,0,0,7),'#ff7b8a',0);}
 else if(m=='teeth'){shape(c,c=>{c.moveTo(-46,-14);c.quadraticCurveTo(0,4,46,-14);c.quadraticCurveTo(40,30,0,32);c.quadraticCurveTo(-40,30,-46,-14);},'#fff',8);ln(c,[[-40,-6],[0,-13],[40,-6]],5);for(const x of[-22,0,22])ln(c,[[x,6],[x*.9,-26]],5);}
 else if(m=='yell'||m=='scream'){const k=(m=='scream'?1.15:.85)+t*.4;shape(c,c=>c.ellipse(0,14,27,30*k,0,0,7),'#5a1524',9);shape(c,c=>c.ellipse(0,14+18*k,16,9*k,0,0,7),'#ff7b8a',0);shape(c,c=>c.rect(-16,14-28*k+3,32,9),'#fff',0);}
 if(o.stache){shape(c,c=>{c.moveTo(0,-26);c.bezierCurveTo(-20,-40,-52,-24,o.curl?-74:-62,o.curl?-34:2);c.bezierCurveTo(-48,14,-18,2,0,-10);c.bezierCurveTo(18,2,48,14,o.curl?74:62,o.curl?-34:2);c.bezierCurveTo(52,-24,20,-40,0,-26);},o.stache,8);}
 c.restore();
 if(o.dirt){c.fillStyle='rgba(110,70,40,.32)';for(const[x,y,r]of[[-64,30,18],[-48,42,11],[66,-14,14],[58,46,10]]){c.beginPath();c.ellipse(x,y,r*1.3,r*.8,.4,0,7);c.fill();}}
 if(p.sweat){shape(c,c=>{const x=-ex*.3+(d>=0?-88:88),y=-34+p.sweat*30;c.moveTo(x,y-24);c.quadraticCurveTo(x+18,y+6,x,y+12);c.quadraticCurveTo(x-18,y+6,x,y-24);},'#7fd4ff',6);}
}
// ---------- whole figure ----------
export function drawChar(c,p,res=1){
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,CW*res,CH*res);c.setTransform(res,0,0,res,GX*res,GY*res);
 const o=OUT[p.o],hx=p.hx||0,hy=(p.hy??168),lean=R(p.lean||0),sq=p.sq||1;
 if(p.rot){c.translate(0,-(p.rotY??250));c.rotate(R(p.rot));c.translate(0,(p.rotY??250));}
 const loc=(x,y)=>[hx+x*Math.cos(lean)+y*sq*Math.sin(lean),hy-x*Math.sin(lean)+y*sq*Math.cos(lean)];
 const d=p.dir||0,fL=p.fL||[-40,0],fR=p.fR||[40,0],hL=p.hL||[-112,170],hR=p.hR||[112,170];
 const leg=(f,s)=>{const h=loc(s*34,6);limb(c,h,[f[0],f[1]+7],f[2]??(d>=0?1:-1)*.9,Math.max(172,p.legLen||0),13);ln(c,[[f[0],f[1]+7],[f[0]+(Math.abs(d)<.3?s*24:Math.sign(d)*30),f[1]+5]],13);};
 leg(fL,-1);leg(fR,1);
 const arm=(h,s)=>{const a=loc(s*60,158);limb(c,a,h,(h[2]??-s*.8),175,13);shape(c,c=>c.arc(h[0],-h[1],10,0,7),INK,0);};
 const prop=(pr)=>{if(!pr||pr.under)return;const h=pr.at||(pr.hand=='L'?hL:hR);c.save();c.translate(h[0],-h[1]);c.rotate(R(pr.a||0));if(pr.s)c.scale(pr.s,pr.s);PROPS[pr.t](c);c.restore();};
 if(p.armBack=='L'||p.armBack=='LR')arm(hL,-1);if(p.armBack=='R'||p.armBack=='LR')arm(hR,1);
 if(p.propBack)prop(p.prop);
 // body
 c.save();c.translate(hx,-hy);c.rotate(lean);c.scale(1/Math.sqrt(sq),sq);
 if(o.skirt){const l=o.long?100:44;shape(c,c=>{c.moveTo(-68,-40);c.lineTo(-(82+(p.sway||0)*8),l);c.quadraticCurveTo((p.sway||0)*20,l+16,82-(p.sway||0)*8,l);c.lineTo(68,-40);c.closePath();},o.dark);
  if(o.ermine){c.lineWidth=16;shape(c,c=>{c.moveTo(-86,l-14);c.quadraticCurveTo(0,l+2,86,l-14);c.lineTo(88,l+6);c.quadraticCurveTo(0,l+26,-88,l+6);c.closePath();},'#fff',9);for(const x of[-54,-14,28,64])ln(c,[[x,-l-3],[x,-l-9]],8);}
  for(const x of[-34,0,34])ln(c,[[x,4],[x*1.15,-l+14]],5,'rgba(0,0,0,.25)');}
 const bean=c=>{c.moveTo(-72,-6);c.bezierCurveTo(-92,-80,-74,-206,0,-208);c.bezierCurveTo(74,-206,92,-80,72,-6);c.quadraticCurveTo(0,20,-72,-6);c.closePath();};
 c.beginPath();bean(c);const G=c.createLinearGradient(-80,0,85,0);G.addColorStop(0,o.base);G.addColorStop(.55,o.base);G.addColorStop(1,o.dark);c.fillStyle=G;c.fill();
 c.save();c.clip();
 if(o.split){c.fillStyle=o.split;c.fillRect(0,-220,100,240);c.fillStyle='rgba(0,0,0,.16)';c.fillRect(44,-220,60,240);}
 if(o.mail||o.epaul){c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=4;for(let y=-190;y<0;y+=20)for(let x=-90;x<90;x+=22){c.beginPath();c.arc(x+(y/20%2?11:0),y,10,0,3.14);c.stroke();}}
 if(o.apron){c.fillStyle='#fff';c.fillRect(-44,-150,88,200);c.strokeStyle='#c9c0b4';c.lineWidth=5;c.strokeRect(-44,-150,88,200);}
 c.strokeStyle='rgba(0,0,0,.13)';c.lineWidth=5;for(const x of[-50,-20,30,56]){c.beginPath();c.moveTo(x,-60);c.quadraticCurveTo(x*.9,-110,x*.75,-150);c.stroke();}
 if(o.belt){c.fillStyle=INK;c.fillRect(-100,-66,200,34);c.fillStyle=o.belt;c.fillRect(-100,-60,200,22);}
 if(o.patch){c.save();c.translate(40,-18);c.rotate(.2);c.fillStyle='#e0902a';c.fillRect(-18,-14,34,28);c.setLineDash([6,6]);c.strokeStyle='#7a4a12';c.lineWidth=4;c.strokeRect(-18,-14,34,28);c.restore();}
 c.restore();shape(c,bean,null);
 if(o.belt)shape(c,c=>c.rect(d*22-15,-66,30,34),'#ffd75a',7);
 if(o.cowl)shape(c,c=>{c.moveTo(-84,-168);c.quadraticCurveTo(-60,-116,-20,-118);c.lineTo(0,-96);c.lineTo(20,-118);c.quadraticCurveTo(60,-116,84,-168);c.quadraticCurveTo(0,-210,-84,-168);},o.cowl);
 if(o.ermine){shape(c,c=>{c.moveTo(-90,-168);c.quadraticCurveTo(-66,-104,0,-100);c.quadraticCurveTo(66,-104,90,-168);c.quadraticCurveTo(0,-206,-90,-168);},'#fff');for(const[x,y]of[[-56,-138],[-22,-122],[22,-122],[56,-138]])ln(c,[[x,-y],[x,-y-9]],8);}
 if(o.epaul)for(const s of[-1,1])shape(c,c=>c.ellipse(s*66,-160,30,20,s*.5,0,7),'#f4c430',9);
 // head
 c.save();c.translate(d*10+(p.headX||0),-(208+80)+(p.headY||0));c.rotate(R(p.head||0)-lean*(p.level??.0));
 hairBack(c,o);
 const H=c.createRadialGradient(-34,-34,20,0,0,124),pale=p.pale||0,mix=(a,b)=>`rgb(${a.map((v,i)=>Math.round(L(v,b[i],pale))).join()})`;
 const tint=p.tint;H.addColorStop(0,tint||mix([255,255,255],[190,226,245]));H.addColorStop(.72,tint||mix([252,250,252],[158,208,236]));H.addColorStop(1,tint||mix([214,206,222],[110,164,206]));
 shape(c,c=>c.arc(0,0,118,0,7),H,12);
 hairFront(c,o,d);face(c,o,p);
 if(pale>.3){c.globalAlpha=pale;for(const x of[-52,-18,18,52])ln(c,[[x,o.hairS=='bowlcut'?40:88],[x,(o.hairS=='bowlcut'?16:60)]],5,'#5b8fb8');c.globalAlpha=1;}
 if(o.hat&&!p.noHat){c.save();c.translate(0,-(p.hatUp||0));c.rotate(R(p.hatR||0));HAT[o.hat](c);c.restore();}
 c.restore();c.restore();
 if(!p.propBack&&p.propBehindArm!==false)prop(p.prop);prop(p.prop2);
 if(!(p.armBack=='L'||p.armBack=='LR'))arm(hL,-1);if(!(p.armBack=='R'||p.armBack=='LR'))arm(hR,1);
 if(p.finger){ln(c,[[hR[0],hR[1]],[hR[0]+4,hR[1]+36]],11);}
}
