import {T,rng,cl,seg,sm,eo,ei,back,mixn,Card,inkMat} from './kit.js';
import * as W from './world.js';
import * as K from './cast.js';
const {PI,LZ,scene,heli,rotor,blur,BL}=W,PR=K.PROPS,sin=Math.sin,cos=Math.cos;
const VW=1080,VH=1920,FPS=30;
let R,cam,words,caps;const out=document.createElement('canvas');out.width=VW;out.height=VH;const O=out.getContext('2d');
const S=.0022;const act={};for(const k in K.CAST)act[k]=new Card(800,1000,S,30);
const ele=new Card(1000,1000,.0031,60),cat=new Card(800,640,.0017,45),sheep=new Card(600,600,.0021,30),snail=new Card(300,220,.0021,25),arm=new Card(1500,600,.0028,300);
for(const c of[ele,cat,sheep,snail,arm])scene.add(c.o);for(const k in act)scene.add(act[k].o);
arm.m.castShadow=false;
const armAt=(x,y,z,s,r,grip,who='mech')=>{arm.draw(g=>K.drawArm(g,K.CAST[who],grip));arm.put(x,y,z,s,r);arm.m.position.set(1.68*cos(r),1.68*sin(r),0)};
const blink=(t,s)=>((t+s*1.37)%3.1)<.12;
// actor(name, parent, x,y,z, pose, {s,rz,flip})
function A(t,n,x,y,z,p={},o={}){const C=act[n],i={mech:0,loud:1,tall:2,smol:3}[n];const par=o.par||scene;if(C.o.parent!==par)par.add(C.o);const b=sin(t*2.6+i*1.9);
  C.draw(g=>K.drawChar(g,K.CAST[n],{squash:b*.008,tilt:sin(t*1.7+i)*.025,hy:b*2.5,blink:p.eyes!='wide'&&blink(t,i),...p}));C.put(x,y,z,o.s||1,o.rz||0,o.flip||1);C.m.castShadow=o.shadow!==false;return C}
const talk=(t,k=0)=>.5+.5*sin(t*19+k)*sin(t*7.3+k);
// camera interpolation: keys [t, px,py,pz, lx,ly,lz, fov, roll]
function ck(t,ks){let i=0;while(i<ks.length-2&&t>ks[i+1][0])i++;const a=ks[i],b=ks[i+1]||a;let u=b===a?0:cl((t-a[0])/(b[0]-a[0]),-.1,1.1);u=u<0||u>1?u:.4*u+.6*sm(u);return a.map((v,j)=>mixn(v,b[j],u)).slice(1)}
const shake=(t,a,d,m)=>{const u=t-a;return u>0&&u<d?m*(1-u/d)*sin(u*70):0};
function setCam(c){const [px,py,pz,lx,ly,lz,f=45,r=0]=c;cam.up.set(0,1,0);cam.position.set(px,py,pz);cam.fov=f;cam.lookAt(lx,ly,lz);cam.rotateZ(r);cam.updateProjectionMatrix();cam.updateMatrixWorld(true)}
// helicopter
function H(x,y,z,ry,rx,rz,ang,bl,op=1){heli.position.set(x,y,z);heli.rotation.set(rx,ry,rz,'YXZ');rotor.rotation.y=ang;W.tailr.rotation.x=ang*3.1;blur.visible=bl>.02;W.bladesM.visible=bl<.98;const u=blur.userData;u.m.material.opacity=cl(bl*1.1)*op;u.r.material.opacity=.62*bl;u.r2.material.opacity=.95*bl;u.m.rotation.y=ang*.13;}
const seat=(t,m,l)=>{A(t,'mech',-.43,.72,.62,{sit:1,...m},{par:heli,s:.74,shadow:false});if(l)A(t,'loud',.43,.72,.62,{sit:1,...l},{par:heli,s:.74,shadow:false})};
const fly=()=>{W.field.visible=true};
const HR=[0,.06,-42];
const puff=(i,x,y,z,s)=>{if(i<W.puffs.length&&s>.005){const p=W.puffs[i];p.visible=true;p.position.set(x,y,z);p.scale.setScalar(s);p.rotation.set(i,i*2,0)}};
const R0=rng(5),rnd=Array.from({length:400},()=>R0());
const wind=(t,cx,cy,cz,v,n=46,rad=6,h=16)=>{for(let i=0;i<n;i++){const s=W.streaks[i],a=rnd[i]*PI*2,r=1.9+rnd[i+50]*rad;s.visible=true;const y=((rnd[i+100]*h+v*t)%h+h)%h-h/2;s.position.set(cx+cos(a)*r,cy+y,cz+sin(a)*r);s.scale.set(1,1.2+rnd[i+150]*2.2,1);s.userData.w=1}};
const birds=(t,x,y,z,n=5,v=3)=>{for(let i=0;i<n;i++){const b=W.birds[i];b.visible=true;b.position.set(x+t*v+i*1.7-(i%2)*.8,y+rnd[i]*2.2+sin(t*2+i)*.3,z+rnd[i+9]*4);b.rotation.y=.3;const q=sin(t*11+i*2)*.55+.15;b.children[0].rotation.z=-q;b.children[1].rotation.z=q}};
const ground3=(t,L,z,poses,xs=[-.8,.02,.8])=>{['tall','loud','smol'].forEach((n,i)=>poses[n]&&A(t,n,xs[i],L,z+(i==1?.5:-.1),poses[n]))};
const landH=(y,ang,bl)=>H(-.35,y,LZ,.25,0,0,ang,bl);
function arrowsUp(t,k=1){for(let i=0;i<14;i++){const a=W.arrows[i];const u=((rnd[i]+t*.75)%1);const an=i*2.4,r=1.3+rnd[i+20]*3.1;a.visible=k>0;a.position.set(heli.position.x+cos(an)*r*(1+.25*u),heli.position.y-4.2+u*11.5,heli.position.z+sin(an)*r*.8);const s=k*sin(cl(u*1.02)*PI)**.5*.95;a.scale.set(s,s*1.15,s);a.rotation.set(0,Math.atan2(cam.position.x-a.position.x,cam.position.z-a.position.z),0)}}
// ------------------------------------------------ shots
const X={// expressions
 dead:{eyes:'flat',mouth:'none'}};
const SH=[
{b:4.06,aim:[-3,0,-42,13],f:t=>{ // mechanic at the tip -> whole helicopter
  H(...HR,0,0,0,0,0);const w=sin(t*7)*.32;A(t,'mech',-5.3,1.56,-42.45,{...X.dead,rh:[628+w*8,318+w*16],rb:-34,rp:PR.wrench(.95+w*.5),lh:[270,742],look:[.7,-.35],tilt:.05+w*.03});
  setCam(ck(t,[[0,-4.35,3.05,-39.05,-4.95,2.78,-42.4,40,.03],[1.6,-4.1,3.0,-38.3,-4.85,2.72,-42.4,43,0],[4.06,-.7,2.7,-27.2,-1.95,2.35,-42,53,-.01]]))}},
{b:7.36,aim:[0,0,-34,12],f:t=>{H(...HR,0,0,0,0,0);const c=t*9;
  ground3(t,.08,-33.6,{tall:{eyes:'flat',mouth:'frown',lh:[300,560],lb:60,lp:null,tilt:-.08+sin(t*3)*.03,look:[.4,.1],brow:-.4},loud:{eyes:'open',mouth:t>5.6?'teeth':'o',rh:[592+cos(c)*20,418+sin(c)*18],rb:-70,rp:PR.point(-.5),look:[-.5,-.3],brow:.6,browy:-6},smol:{eyes:'wide',mouth:'frown',lh:[330,560],rh:[470,560],lb:40,rb:-40,browy:-5}});
  setCam(ck(t,[[4,.5,1.75,-38.6,.05,1.42,-33.6,48,-.02],[7.4,-.1,1.62,-37.7,.02,1.42,-33.6,46,.02]]))}},
{b:10.24,aim:[-5,0,-42,10],f:t=>{H(...HR,0,0,0,0,0);const w=sin(t*7)*.32,r=back(seg(t,7.5,7.95));
  A(t,'mech',-5.18,1.56,-42.5,{...X.dead,rh:[628+w*8,318+w*16],rb:-34,rp:PR.wrench(.95+w*.5),look:[.7,-.3],tilt:.05});
  A(t,'loud',-6.22,1.56-1.75+r*1.15,-41.95,{eyes:'open',mouth:t>8.55?'talk':'flat',open:talk(t),look:[.7,-.2],brow:.35,browy:-6,rh:[600,560+sin(t*6)*18],rb:-30,tilt:.08+sin(t*5)*.05,hat:t>9.3&&t<9.6?.25:.0});
  setCam(ck(t,[[7.3,-5.35,2.75,-37.9,-5.68,2.4,-42.3,44,.02],[10.3,-5.6,2.72,-38.4,-5.75,2.42,-42.3,42,-.02]]))}},
{b:12.22,cut:1,aim:[0,0,0,8],f:t=>{ // elephant
  for(const o of[W.land,W.field,heli,W.clouds])o.visible=false;W.room.visible=true;W.fan.rotation.y=t*2.6;ele.draw(g=>K.drawElephant(g,t));ele.put(0,.08,.2,1,sin(t*2)*.012);
  for(let i=0;i<6;i++){const s=W.streaks[i];s.visible=true;const u=(rnd[i]+t*1.1)%1;s.position.set(-1.1+rnd[i+8]*2.2,3.9-u*2.0,.5);s.scale.set(.8,.45,1)}
  setCam(ck(t,[[10.2,.3,2.9,6.9,0,2.3,-.2,52,-.04],[12.3,-.1,2.1,5.9,0,2.0,0,50,.02]]))}},
{b:13.72,cut:1,aim:[-5,0,-42,8],dof:3.6,f:t=>{H(...HR,0,0,0,0,0);const w=sin(t*7)*.3;
  A(t,'mech',-5.18,1.56,-42.4,{...X.dead,rh:[628+w*8,318+w*16],rb:-34,rp:PR.wrench(.95+w*.5),look:[.75,-.25],tilt:.03,puff:sin(t*5)>.6?.5:0});
  A(t,'loud',-5.98,.98,-43.3,{eyes:'open',mouth:'flat',look:[.6,0],brow:-.4,browy:4});
  setCam(ck(t,[[12.2,-4.75,2.95,-40.0,-5.2,2.75,-42.4,40,.02],[13.8,-4.95,2.9,-40.55,-5.2,2.78,-42.4,36,-.02]]))}},
{b:15.42,aim:[-5,0,-42,6],f:t=>{H(...HR,0,0,0,0,0);const u=(t-13.6)*1.25,q=(u%1),a=-.65+(q<.62?sm(q/.62)*.95:(1-sm((q-.62)/.38))*.95);
  W.wrench.visible=true;const bx=-(BL+.02),by=3.26,bz=-42.15+.31;W.wrench.position.set(bx,by,bz);W.wrench.rotation.set(0,0,a);const hx=bx+sin(a)*.78,hy=by-cos(a)*.78;armAt(hx,hy,bz+.05,.62,-.62+a*.25,1);
  if(q>.5&&q<.75)for(let i=0;i<5;i++){const c=W.coins[i];c.visible=true;const k=(q-.5)/.25,an=i*1.3;c.position.set(bx+cos(an)*(.15+k*.3),by+sin(an)*(.15+k*.3),bz+.1);c.scale.setScalar(.22*(1-k))}
  setCam(ck(t,[[13.6,bx+.75,3.45,bz+2.55,bx+.12,by-.12,bz,38,.05],[15.5,bx+.2,3.3,bz+2.05,bx+.1,by-.1,bz,37,-.04]]))}},
{b:16.72,aim:[0,0,0,14],f:t=>{const an=.55+(t-15.8)*.12*seg(t,15.8,16.6);H(0,.06,0,.35,0,0,an,0);seat(t,{...X.dead,look:[0,0]});
  for(let i=0;i<8;i++){const u=((t*1.4+i/8)%1);puff(i,-.35+sin(i)*.1+u*.5,3.2+u*2.4,-1.6-u*1.2,(t>15.7?1:0)*.42*sin(u*PI)**.6)}
  setCam(ck(t,[[15.4,-4.6,1.4,12.0,.0,2.3,0,46,.02],[16.8,-3.4,1.8,11.2,.0,2.2,0,46,0]]))}},
{b:18.7,aim:[2,0,4,12],f:t=>{const an=-1.18+(t-16.7)*.13;H(0,.06,0,.35,0,0,an,0);seat(t,{...X.dead,look:[.5,0]});heli.updateMatrixWorld(true);const v=new T.Vector3(BL-.15,.15,0).applyMatrix4(rotor.matrixWorld);
  snail.draw(g=>K.drawSnail(g,t));snail.put(v.x,v.y,v.z,1.05,0,1);birds(t-16,-9,8,-16,4,2.5);
  setCam(ck(t,[[16.7,v.x+.9,3.75,v.z+2.5,v.x-.05,3.35,v.z,42,.03],[18.8,v.x+1.0,3.95,v.z+3.9,v.x-.35,3.1,v.z,44,-.02]]))}},
{b:20.36,cut:1,aim:[0,0,9,9],f:t=>{H(0,.06,0,0,0,0,0,0);const n=sin(cl((t-18.9)*7,0,99))*.04;
  ground3(t,.06,9,{tall:{eyes:'happy',mouth:'smirk',lh:[330,690],rh:[470,690],armsBehind:0,lb:50,rb:-50,tilt:n},loud:{eyes:t>19.4?'happy':'flat',mouth:t<20.05&&t>18.85?'talk':'grin',open:talk(t),rh:[600,520],rb:-30,rp:PR.point(.5),lh:[320,740],lb:60,tilt:-n*2,look:[.6,-.4],brow:-.3},smol:{eyes:'happy',mouth:'grin',lh:[360,600],rh:[440,600],lb:40,rb:-40,hy:-6+sin(t*15)*5,tilt:n*2}});
  setCam(ck(t,[[18.7,.7,1.5,4.0,.05,1.38,9,46,.03],[20.4,.05,1.45,4.6,.02,1.34,9,43,-.02]]))}},
{b:23.5,aim:[0,0,2,14],f:t=>{const u=seg(t,20.4,23.0),an=.4+.5*(t-20.3)+ (u**3)*26,bl=sm(seg(t,21.9,22.95));H(0,.06+sin(t*50)*.012*bl,0,-.35,0,0,an,bl);seat(t,{...X.dead});const k=bl;
  A(t,'loud',-1.75,.06,5.3,{eyes:bl>.3?'wide':'happy',mouth:bl>.3?'o':'grin',lh:bl>.3?[262,300]:[255,770],lb:bl>.3?60:18,rh:bl>.3?[538,300]:[545,770],rb:bl>.3?-60:-18,tilt:-.16*k+sin(t*22)*.03*k,rot:-.06*k,look:[-.5,-.4]});
  for(let i=0;i<22;i++){const v=((t*1.1+rnd[i])%1),a=rnd[i+30]*PI*2;puff(i,cos(a)*(2+v*6.5),.2+v*.5,sin(a)*(2+v*6.5)*.8+1,.42*k*sin(v*PI))}
  setCam(ck(t,[[20.3,-1.6,.75,10.6,.0,2.5,0,48,-.04],[23.6,-2.3,.65,9.2,.1,2.45,0,51,.04]]).map((v,i)=>i==1?v+sin(t*40)*.012*bl:v))}},
{b:25.36,aim:[0,0,2,12],f:t=>{H(0,.06+sin(t*50)*.01,0,0,0,0,t*20,1);const g=seg(t,24.1,24.85),land=t>24.85,x=mixn(1.5,.43,eo(g)),y=.06+sin(g*PI)*2.3+g*.7,z=mixn(3.0,.62,g);
  A(t,'mech',-.43,.72,.62,{sit:1,...X.dead,look:[t<24.9?.9:.0,.1],rh:t<24.5?[640-seg(t,24.1,24.5)*90,520]:[545,700],rb:-20},{par:heli,s:.74,shadow:false});
  if(!land)A(t,'loud',x,y,z,{eyes:g>0?'wide':'happy',mouth:g>0?'scream':'grin',lh:g>0?[180,330]:[255,770],rh:g>0?[620,330]:[545,770],lf:g>0?[300,900]:[350,952],hat:g*.6},{rz:g*PI*2,s:mixn(1,.74,g)});
  else{const q=t-24.85;A(t,'loud',.43,.72,.62,{sit:1,eyes:'wide',mouth:'frown',squash:.16*Math.exp(-q*7)*cos(q*26),sweat:1},{par:heli,s:.74,shadow:false})}
  for(let i=0;i<8;i++){const u=seg(t,24.84,25.3);puff(i,.55+cos(i*.8-1.4)*(.3+u*.6),1.25+sin(i*.8-1.4)*.2-u*.15,1.85,.13*sin(u*PI))}
  setCam(ck(t,[[23.4,.9,1.9,8.6,.55,1.7,0,42,.02],[25.4,.25,2.0,6.6,.1,1.75,.6,41,-.02]]).map((v,i)=>i==1?v+shake(t,24.85,.35,.06):v))}},
{b:27.16,aim:[0,0,0,30],f:t=>{const u=seg(t,25.3,27.2),y=.5+300*(u**2.1);H(0,y,0,.5+u*.7,-.08,.06,t*20,1);seat(t,{...X.dead},{eyes:'wide',mouth:'teeth',sweat:1,lh:[240,560]});
  setCam(ck(t,[[25.3,-3.2,y+1.2,11.5,0,y+1.8,0,48,.02],[27.2,-3.6,y+9.5,13.5,0,y+1.2,0,50,-.05]]));aimS=[0,y,0,9]}},
{b:28.92,aim:[0,0,0,5],f:t=>{for(const o of[W.land,W.field,heli])o.visible=false;W.panel.visible=true;const on=t<28.08,k=sm(seg(t,27.98,28.1));W.sw.rotation.x=mixn(-.35,.35,0)+0;W.sw.rotation.set(mixn(.55,2.45,k),0,0);W.lamp.material.color.set(on?'#6dff7c':'#5b4a5e');const d=eo(seg(t,28.08,28.75));W.needles.forEach((n,i)=>n.rotation.z=mixn(PI*.25+sin(t*23+i)*.05,PI*1.15,d));
  const r=back(seg(t,27.3,27.75)),aw=sm(seg(t,28.35,28.8));const ty=mixn(.13,-.72,k);armAt(mixn(1.8,.42,r)+aw*1.4,ty-.02+(1-r)*-.3,.75,.95,-.12,0);
  setCam(ck(t,[[27.1,.35,.35,4.9,.05,.25,0,43,.04],[29.0,.1,-.05,3.9,.03,.0,0,43,-.02]]).map((v,i)=>i==1?v+shake(t,28.08,.3,.05):v))}},
{b:30.2,aim:[0,300,0,12],f:t=>{H(0,300+sin(t*2)*.15,0,1.15,0,.03,t*7,.75);seat(t,{...X.dead,look:[0,0]},{eyes:'wide',mouth:'flat'});birds(t-28.9,-6,303,-4,1,3.4);
  setCam(ck(t,[[28.9,-6,296,31,0,302.2,0,44,.0],[30.3,-5,296.5,28,0,302.0,0,44,.01]]))}},
{b:31.34,aim:[0,290,0,14],f:t=>{const q=Math.max(0,t-30.35),y=300-13*q*q;H(0,y,0,1.0,.1*q,-.06,t*10,.9);seat(t,{...X.dead},{eyes:'wide',mouth:'scream',lh:[190,330],rh:[610,330]});wind(t,0,y,0,22,30,7,26);
  setCam([-5,mixn(299,y+4,.82),21,0,y+1.6+q*1.2,0,46,.03+q*.05])}},
{b:34.26,aim:[0,250,0,9],f:t=>{const y=250-(t-31)*7;H(0,y,0,0,.05,sin(t*5)*.03,t*10,.95);const s=seg(t,32.75,33.1);
  seat(t,{...X.dead,look:[t>33.2&&t<34?.8:0,0],rh:[525,600],rb:-34,rp:PR.mug,hy:0},{eyes:'wide',mouth:'scream',open:talk(t),sweat:1,hat:.55+sin(t*17)*.12,tilt:sin(t*21)*.05,lh:[235,330+sin(t*25)*22],lb:50,rh:s>0?[612,648]:[610,360+sin(t*23)*20],rb:-30,rp:s>0?PR.will(back(s)):null});
  wind(t,0,y+1,-1.5,26,40,3.5,14);setCam(ck(t,[[31.2,.6,y+2.2,5.7,.0,y+1.55,.6,40,-.06],[34.3,.22,y+1.9,4.3,.2,y+1.5,.6,42,.03]]).map((v,i)=>i==1?v+sin(t*47)*.02:v))}},
{b:35.98,aim:[0,200,0,9],f:t=>{const y=215-(t-34.2)*9;H(0,y,0,.4+t*.05,0,0,t*9,.72);seat(t,X.dead,{eyes:'wide',mouth:'o'});wind(t,0,y+6,0,24,22,8,20);
  setCam(ck(t,[[34.2,1.2,y+16.5,6.5,0,y+3,0,46,.25],[36.1,-.6,y+12.5,6.2,0,y+3,0,46,-.12]]))}},
{b:39.22,aim:[0,150,0,10],f:t=>{const y=190-(t-35.9)*9;H(0,y,0,.55,0,0,t*11,.8);seat(t,X.dead,{eyes:'wide',mouth:'frown',look:[0,-.9]});
  setCam(ck(t,[[35.9,-3,y-1.8,17.5,0,y+2.1,0,47,-.03],[38.2,-1.0,y+.2,15.5,0,y+2.5,0,46,.02],[39.3,-.6,y+2.0,12.5,0,y+3.0,0,45,.02]]));arrowsUp(t,sm(seg(t,36.7,37.3)));wind(t,0,y,0,14,16,7,22)}},
{b:40.72,aim:[0,150,0,10],dof:7,f:t=>{const y=150-(t-39)*7;H(1.9,y+1.1,-12,.55,0,0,t*11,.8);seat(t,X.dead,{eyes:'wide',mouth:'o'});W.pin.visible=true;W.pin.position.set(-.33,y+2.15,1.2);W.pin.rotation.set(0,.12,.06);W.pinw.rotation.z=t*9;W.pin.scale.setScalar(1);
  armAt(-.36,y+.95,1.3,.6,-1.25,1,'loud');wind(t,0,y,-1,15,20,4,12);
  setCam(ck(t,[[39.1,.3,y+1.6,5.1,.1,y+1.95,0,44,.03],[40.8,.0,y+1.85,4.5,.02,y+2.0,0,43,-.02]]))}},
{b:44.86,aim:[0,150,0,9],f:t=>{const y=170,an=.3-(t-40.6)*.5;H(0,y,0,0,0,0,an,0);seat(t,X.dead,{eyes:'wide',mouth:'o'});W.piggy.visible=true;const pop=back(seg(t,41.9,42.35));const fill=seg(t,42.9,44.5);const beat=Math.max(0,sin(t*18))*.05*seg(t,42.9,43.1);W.piggy.scale.set(pop*(1+fill*.34+beat),pop*(1+fill*.34-beat),pop*(1+fill*.4+beat));W.piggy.rotation.y=.35;
  heli.updateMatrixWorld(true);const L=(x,yy,z)=>new T.Vector3(x,yy,z).applyMatrix4(rotor.matrixWorld);
  for(let i=0;i<26;i++){const st=42.75+i*.075,u=(t-st)/.55;if(u>0&&u<1){const c=W.coins[i];c.visible=true;const sl=[BL-.15,1.2+fill*.35,0];const fx=BL-3.2+rnd[i]*4.4,fz=-1.6+rnd[i+7]*2.6;const p=L(mixn(fx,sl[0],u),mixn(1.3+rnd[i+3],sl[1],u)+sin(u*PI)*.95,mixn(fz,sl[2],u));c.position.copy(p);c.rotation.set(u*9,i+u*5,0);c.scale.setScalar(1-.35*u)}}
  const u=seg(t,40.6,44.9);const cp=L(BL+1.0-1.3*u*.5,1.7-.3*sm(seg(t,40.6,42)),5.6-.9*u),lp=L(BL-.45+.2*u,.62,0);setCam([cp.x,cp.y,cp.z,lp.x,lp.y,lp.z,44,-.04+u*.07])}},
{b:47.62,cut:1,aim:[0,0,LZ,11],f:t=>{const y=ck(t,[[44.7,17.5],[45.2,15.0],[46.1,6.1],[46.9,3.0],[47.7,2.3]].map(k=>[k[0],k[1]]))[0];pTop(t,y);
  setCam([.85,y+1.65,LZ+13.2,.12,y+1.95,LZ,46,sin(t*3)*.02])}},
{b:49.1,aim:[0,0,0,6],f:t=>{leverShot(t,48.2,48.95,47.5,49.2)}},
{b:53.52,aim:[0,0,LZ,13],f:t=>{const y=2.3-.35*seg(t,49,51.4)+.55*sm(seg(t,51.5,52.7)),flare=sm(seg(t,51.3,52.2))*(1-sm(seg(t,52.9,53.6)));landH(y,t*12,cl(1-.35*seg(t,51.5,53.5)));heli.rotation.x=-.10*flare;seat(t,{...X.dead},{eyes:t>52.4?'open':'squeeze',mouth:t>52.4?'o':'teeth',sweat:1});W.pole.visible=true;
  for(let i=0;i<44;i++){const st=49.7+i*.036,u=(t-st)/1.15;if(u>0&&u<1){const c=W.coins[i];c.visible=true;const a=st*12+(i%2)*PI,r=BL+u*2.6;c.position.set(-.35+cos(a)*r,y+3.2+u*1.2-u*u*4.6,LZ+sin(a)*r);c.rotation.set(u*10,i,0);c.scale.setScalar(2.3*(1-u*u*.6))}}
  for(let i=0;i<6;i++){const st=51.45+i*.24,u=(t-st)/.95;if(u>0&&u<1){const r=W.rings[i];r.visible=true;r.position.set(-.35,mixn(y+3.0,.25,eo(u)),LZ);const s=mixn(2.2,5.6,u);r.scale.set(s,mixn(3.6,1.4,u),s);r.material.opacity=.85*(1-u)}}
  for(let i=0;i<34;i++){const st=51.8+rnd[i]*1.3,u=(t-st)/1.15;if(u>0&&u<1){const a=rnd[i+60]*PI*2,r=2+eo(u)*7;puff(i,-.35+cos(a)*r,.3+u*1.0,LZ+Math.min(1.4,sin(a)*r*.8),.8*sin(u*PI)**.7)}}
  watchers(t,'far');kitty(t,-1.55,LZ+6.2,0);setCam(ck(t,[[49,-3.6,1.2,LZ+12.3,-.3,3.5,LZ,49,.03],[51.5,-2.0,1.0,LZ+12.3,-.3,3.2,LZ,48,0],[53.6,-1.2,1.15,LZ+13.6,-.3,2.7,LZ,47,-.02]]).map((v,i)=>i==1?v+shake(t,51.55,.7,.07):v))}},
{b:57.3,aim:[0,0,LZ+2,11],f:t=>{const u=seg(t,53.4,55.75),y=mixn(2.5,0,sm(u)),q=t-55.75;W.pole.visible=true;landH(y,t<54.5?t*12:654+8*(t-54.5)-1.2*(t-54.5)**2,cl(.65*(1-seg(t,54.3,56.6))));if(q>0)heli.scale.set(1+.05*Math.exp(-q*5)*cos(q*17),1-.07*Math.exp(-q*5)*cos(q*17),1);seat(t,{...X.dead},{eyes:t<55.7?'squeeze':'wide',mouth:'frown'});
  const cs=t>56.5?Math.exp(-(t-56.5)*4)*cos((t-56.5)*14):0;kitty(t,-1.55,LZ+6.2,cs);
  for(let i=0;i<14;i++){const v=seg(t,55.6,56.5),a=i*.45;puff(i,-.35+cos(a)*(1.4+v*2.6),.15,LZ+sin(a)*(1.4+v*2.4),.4*sin(v*PI))}watchers(t,'far');
  setCam(ck(t,[[53.5,-1.2,1.15,LZ+13.6,-.3,2.7,LZ,47,-.02],[55.6,-1.1,1.15,LZ+11.5,-.75,1.6,LZ+2,46,0],[57.4,-1.45,.85,LZ+9.7,-1.25,.98,LZ+5,45,-.015]]))}},
{b:62.44,aim:[0,0,LZ+3,9],f:t=>{landH(0,1.1+seg(t,57,60)*.5,0);const x=.72,z=LZ+4.4;
  A(t,'mech',-.92,0,LZ+3.4,{...X.dead,rh:[505,620],rb:-30,rp:PR.mug,look:[.8,t<60?.6:.1],hy:0});
  const cr=seg(t,57.3,58.75),up=back(seg(t,59.95,60.45));const kiss=seg(t,58.8,59.05)-seg(t,59.75,59.95);
  if(up<=0){const st=sin(t*13)*(cr<1?1:0);A(t,'loud',mixn(.2,x+.55,cr),.32+Math.abs(st)*.04,z,{eyes:kiss>.3?'happy':'squeeze',mouth:kiss>.1?'kiss':'teeth',lf:[330+st*26,930],rf:[470-st*26,930],lh:[300,450+st*50],rh:[520,440-st*50],lb:-40,rb:40,sweat:kiss<.2,hat:.1,tilt:0},{rz:1.22+kiss*.32,s:1});
    for(let i=0;i<5;i++){const u=(t-58.95-i*.12)/.8;if(u>0&&u<1){const p=W.puffs[40+i];puff(40+i,mixn(-.35,-.6,u)+i*.12,.35+u*1.1,z+.3,.09*sin(u*PI))}}}
  else A(t,'loud',x-.1,0,z,{squash:.2*(1-up),eyes:t>60.7?'flat':'open',mouth:t>60.85&&t<61.95?'talk':(t>=61.95?'smirk':'flat'),open:talk(t),brow:t>60.8?.5:0,browy:-5,look:[-.8,0],lh:t>60.8?[250,560+sin(t*9)*14]:[255,770],lb:40,lp:t>60.8?PR.point(-1.1):null,rh:[520,745],rb:-60,tilt:-.05});
  setCam(ck(t,[[57.2,.4,1.6,LZ+10.8,.1,1.2,LZ+3,46,.02],[59.2,.15,.95,LZ+9.4,.05,.95,LZ+4,45,.0],[60.4,.1,1.4,LZ+9.9,.0,1.25,LZ+4,43,0],[62.5,.1,1.45,LZ+9.4,-.05,1.25,LZ+4,42,-.02]]))}},
{b:65.44,aim:[0,0,LZ+2,12],f:t=>{const u=seg(t,62.8,64.6);landH(sin(t*50)*.01*u,1.6+u**3*22+(t-62)*.4,sm(seg(t,63.6,64.6)));seat(t,{...X.dead,look:[t<63.4?.8:0,0]});const k=u>.7;
  A(t,'loud',1.5,0,LZ+4.0,{eyes:k?'wide':'flat',mouth:k?'o':'smirk',look:[-.8,-.3],lh:[300,700],rh:[500,700],lb:50,rb:-50,browy:k?-10:0});A(t,'smol',-1.75,0,LZ+3.4,{eyes:'open',mouth:'smile',look:[.8,-.2]});
  for(let i=0;i<20;i++){const v=((t*1.1+rnd[i])%1),a=rnd[i+30]*PI*2;puff(i,-.35+cos(a)*(2+v*6),.15+v*.3,LZ+Math.min(2.4,sin(a)*(2+v*6)*.8),.36*sm(seg(t,63.6,64.8))*sin(v*PI))}
  setCam(ck(t,[[62.3,1.6,1.7,LZ+13.0,-.15,2.0,LZ,46,.02],[65.5,.5,1.3,LZ+12.2,-.15,1.95,LZ,46,-.02]]))}},
{b:66.82,aim:[0,0,0,5],f:t=>{for(const o of[W.land,W.field,heli])o.visible=false;W.panel.visible=true;const T0=66.24,k=sm(seg(t,T0-.1,T0));W.sw.rotation.set(mixn(.55,2.45,k),0,0);W.lamp.material.color.set(t<T0?'#6dff7c':'#5b4a5e');const d=eo(seg(t,T0,T0+.5));W.needles.forEach((n,i)=>n.rotation.z=mixn(PI*.25+sin(t*23+i)*.05,PI*1.15,d));const r=back(seg(t,65.45,65.85));armAt(mixn(1.8,.42,r),mixn(.13,-.72,k)-.02,.75,.95,-.12,0);
  setCam(ck(t,[[65.4,-.25,-.1,3.9,.05,.05,0,42,-.05],[66.9,.0,-.05,3.4,.05,-.05,0,42,.02]]).map((v,i)=>i==1?v+shake(t,T0,.3,.05):v))}},
{b:68.2,aim:[0,0,0,6],f:t=>{leverShot(t,67.05,67.75,66.7,68.3)}},
{b:73,aim:[0,0,LZ+2,13],f:t=>{const y=2.35*sm(seg(t,69.7,71.9))+.04*sin(t*3)*seg(t,70,71);landH(y,t*13,.95);heli.rotation.z=sin(t*1.6)*.025;heli.rotation.x=.17*seg(t,69.8,71.2);seat(t,{...X.dead,...(t>70.9?{rh:[540,520],rb:-30,rp:PR.mug}:{})});W.pole.visible=false;const g=sm(seg(t,69.6,70.2));
  const gp=n=>({eyes:g>.3?'wide':'open',mouth:g>.3?'scream':'flat',open:.4,look:[n,-.9],browy:-8*g,sweat:g>.6});
  A(t,'loud',1.12,0,LZ+5.0,{...gp(-.5),hat:g*.9+sin(t*20)*.05*g,lh:[250,770-g*330],lb:40,rh:[545,770-g*330],rb:-40,tilt:-.12*g});A(t,'tall',-1.5,0,LZ+4.8,{...gp(.5),tilt:.1*g,rh:[545,770-g*220],rb:-50});A(t,'smol',-2.05,0,LZ+3.0,{...gp(.6),tilt:.12*g,lh:[230,770-g*380]});
  for(let i=0;i<30;i++){const v=((t*1.0+rnd[i])%1),a=rnd[i+30]*PI*2;puff(i,-.35+cos(a)*(1.8+v*6.4),.15+v*.4,LZ+Math.min(3.0,sin(a)*(1.8+v*6.4)*.8),.42*sm(seg(t,69.3,70))*sin(v*PI))}
  for(let i=0;i<3;i++){const u=((t*1.1+i/3)%1);const r=W.rings[i];r.visible=t>69.6;r.position.set(-.35,mixn(y+2.6,.2,u),LZ);const s=mixn(2.4,5.2,u);r.scale.set(s,1.6,s);r.material.opacity=.5*(1-u)*seg(t,69.6,70)}
  birds(t-68,-10,9,LZ-14,5,2.4);kitty(t,.3,LZ+9.5,0,.55);
  setCam(ck(t,[[68.1,-.25,1.05,LZ+13.2,-.25,2.0,LZ,46,.02],[70,-.2,.95,LZ+13.0,-.25,2.3,LZ,47,0],[72.1,-.1,.95,LZ+12.6,-.25,2.75,LZ,49,-.02]]))}},
];
let aimS=null;
function pTop(t,y){W.pole.visible=true;landH(y,t*11,.85);seat(t,{...X.dead},{eyes:'wide',mouth:'scream',open:talk(t),sweat:1,hat:.5,lh:[200,340+sin(t*24)*20],rh:[610,340+sin(t*22)*20]});wind(t,0,y+1,LZ-1,30*(1-seg(t,46.6,47.6)*.8),40,5,15);watchers(t,'far');sheep.draw(g=>K.drawSheep(g,seg(t,45,46.4)));sheep.put(-1.75,0,LZ+2.4,1.1,0,-1)}
function kitty(t,x,z,cs,k=1){W.pillow.visible=true;W.pillow.position.set(x,.02,z);W.pillow.scale.set(k*(1+.08*cs),k*(1-.25*cs),k);cat.draw(g=>K.drawCat(g,cs+sin(t*2.2)*.06,t));cat.put(x,(.3-.05*cs)*k,z+.05,k)}
function watchers(t,m){A(t,'tall',-2.45,0,LZ+3.0,{eyes:'wide',mouth:'o',look:[.5,-.8]});A(t,'smol',-3.1,0,LZ+1.6,{eyes:'wide',mouth:'o',look:[.5,-.8],lh:[270,480],rh:[530,480],lb:70,rb:-70})}
function leverShot(t,a,b,c0,c1){for(const o of[W.land,W.field,heli])o.visible=false;W.lever.visible=true;const k=back(seg(t,a,b)),ang=mixn(-.95,.05,k);W.leverArm.rotation.set(0,0,ang);const gx=-sin(ang)*1.38,gy=.4+cos(ang)*1.38,r=eo(seg(t,c0,c0+.45));armAt(gx+(1-r)*1.6,gy-.02,.25,.62,-.45,1);if(t>b-.1)for(let i=0;i<6;i++){const u=seg(t,b-.05,b+.35);puff(i,gx+cos(i*1.05)*(.35+u*.5),gy+.3+sin(i*1.05)*(.35+u*.5),-.2,.09*sin(u*PI))}
  setCam(ck(t,[[c0,.75,1.55,5.2,.3,1.35,0,43,-.05],[c1,.15,1.75,4.2,.15,1.6,0,43,.03]]).map((v,i)=>i==1?v+shake(t,b-.05,.3,.05):v))}
let q0=0;for(const s of SH){s.a=q0;q0=s.b}
export async function init(){
  words=await(await fetch('/work/words.json')).json();caps=mkCaps(words);
  R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});R.setSize(VW,VH,false);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.NoToneMapping;
  cam=new T.PerspectiveCamera(45,9/16,.3,2600);scene.add(cam)}
function draw(s,t){const g=R.getContext();W.hideAll();heli.scale.set(1,1,1);for(const c of[...Object.values(act),ele,cat,sheep,snail,arm])c.o.visible=false;W.bladesM.visible=true;W.pin.scale.setScalar(1);W.wrench.scale.setScalar(1);aimS=null;s.f(t);
  const a=aimS||s.aim;W.aim(...a);W.clouds.rotation.y=t*.0035;W.sock.rotation.y=.5+sin(t*.9)*.15;W.sock.userData.j.forEach((j,i)=>j.rotation.z=-.09+sin(t*4-i*.8)*.09);
  const hy=heli.position.y;W.sun.shadow.needsUpdate=true;
  for(const s of W.streaks)if(s.visible&&s.userData.w&&s.position.distanceTo(cam.position)<5.5)s.visible=false;
  scene.updateMatrixWorld(true);for(const c of[...Object.values(act),ele,cat,sheep,snail,arm])if(c.o.visible)c.face(cam);
  scene.userData.sky.position.set(cam.position.x,0,cam.position.z);
  if(s.dof){cam.near=s.dof;cam.far=2600;cam.updateProjectionMatrix();scene.userData.sky.visible=true;R.setClearColor(0,0);R.render(scene,cam);O.filter='blur(9px)';O.drawImage(R.domElement,-14,-25,VW+28,VH+50);O.filter='none';cam.near=.3;cam.far=s.dof;cam.updateProjectionMatrix();scene.userData.sky.visible=false;W.clouds.visible=false;R.render(scene,cam);O.drawImage(R.domElement,0,0);scene.userData.sky.visible=true;cam.far=2600}
  else{cam.near=.3;cam.far=2600;cam.updateProjectionMatrix();R.render(scene,cam);O.drawImage(R.domElement,0,0)}}
// ---------- captions ----------
function mkCaps(w){const small=new Set("a an the of he his him it's it is and or to in on at up no that we are for they from as i'm you so was says".split(' '));const C=[];let i=0;const cap=[];while(i<w.length){let g=[w[i]];const n=x=>x.w.toLowerCase().replace(/[^a-z']/g,'');const end=x=>/[.,?!]$/.test(x.w);
  if(!end(w[i])&&i+1<w.length&&small.has(n(w[i]))&&(w[i].w+w[i+1].w).length<=14&&w[i+1].s-w[i].s<.42)g.push(w[i+1]);cap.push(g);i+=g.length}
 cap.forEach((g,k)=>{const s=g[0].s-.04,nx=cap[k+1];const e=nx?Math.min(nx[0].s-.04,g.at(-1).e+.45):g.at(-1).e+.6;let e2=e;for(let j=0;j<SH.length-1;j++)if(SH[j+1].cut&&SH[j].b>s+.15&&SH[j].b<e)e2=SH[j].b;C.push({s:Math.max(0,s),e:e2,x:g.map(q=>q.w).join(' ')})});return C}
function caption(t){const c=caps.find(c=>t>=c.s&&t<c.e);if(!c)return;O.font='900 84px LF';O.textAlign='center';O.textBaseline='middle';O.lineJoin='round';const y=1395;O.lineWidth=22;O.strokeStyle='rgba(36,22,52,.96)';O.shadowColor='rgba(30,15,50,.35)';O.shadowBlur=10;O.shadowOffsetY=6;O.strokeText(c.x,540,y);O.shadowColor='transparent';O.fillStyle='#fff';O.fillText(c.x,540,y)}
export function renderFrame(f,q=.94,scale=1){const t=f/FPS;const F=4/FPS;let i=SH.findIndex(s=>t<s.b);if(i<0)i=SH.length-1;const s=SH[i],nx=SH[i+1],pv=SH[i-1];O.globalAlpha=1;
  let other=null,k=0;if(nx&&!nx.cut&&t>s.b-F){other=nx;k=(t-(s.b-F))/(2*F)}else if(pv&&!s.cut&&t<s.a+F){other=pv;k=1-(t-(s.a-F))/(2*F)}
  draw(s,t);if(other&&k>.01){const keep=document.createElement('canvas');keep.width=VW;keep.height=VH;keep.getContext('2d').drawImage(out,0,0);draw(other,t);O.globalAlpha=1-k;O.drawImage(keep,0,0);O.globalAlpha=1}
  caption(t);if(scale!=1){const c=document.createElement('canvas');c.width=VW*scale;c.height=VH*scale;c.getContext('2d').drawImage(out,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q)}
  return out.toDataURL('image/jpeg',q)}
export const shots=SH;
