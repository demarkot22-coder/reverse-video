import * as T from 'three';
import {FL,wave} from './world.js';
import {sh} from './chars.js';
const V=(...a)=>new T.Vector3(...a),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),I='#17131c';
const ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},li=(a,b,x)=>cl((x-a)/(b-a)),eo=(a,b,x)=>1-Math.pow(1-li(a,b,x),3),ba=(a,b,x)=>{const k=li(a,b,x)-1;return k<=-1?0:1+2.7*k*k*k+1.7*k*k};
// camera keys: [t, px,py,pz, tx,ty,tz, fov]
function cam(X,t,K){let i=0;while(i<K.length-1&&t>=K[i+1][0])i++;const a=K[i],b=K[Math.min(i+1,K.length-1)];const u=a===b?0:cl((t-a[0])/(b[0]-a[0])),e=b[8]=='l'?u:b[8]=='o'?1-Math.pow(1-u,3):b[8]=='i'?u*u*u:u*u*u*(u*(6*u-15)+10);const m=j=>a[j]+((b[j]??46)-a[j])*e;X.cam=[V(m(1),m(2),m(3)),V(m(4),m(5),m(6))];X.fov=(a[7]||46)+((b[7]||46)-(a[7]||46))*e}
const talk=t=>cl(Math.abs(Math.sin(t*15.3))*.75+Math.abs(Math.sin(t*26.1))*.4);
const flask=(x,y,r,s=1)=>g=>{g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);sh(g,g=>{g.moveTo(-.13,-.2);g.lineTo(.13,-.2);g.quadraticCurveTo(.16,.1,.05,.16);g.lineTo(.05,.27);g.lineTo(-.05,.27);g.lineTo(-.05,.16);g.quadraticCurveTo(-.16,.1,-.13,-.2)},'#8c92ab',.036);g.fillStyle='rgba(255,255,255,.45)';g.fillRect(-.09,-.15,.04,.24);sh(g,g=>g.rect(-.085,-.13,.17,.13),'#f4e3b2',.02);g.fillStyle=I;g.save();g.scale(1,-1);g.font='bold .1px sans-serif';g.restore();g.beginPath();g.arc(0,-.065,.034,0,7);g.fill();g.restore()};
const stream=(x,y0,y1,t)=>g=>{g.beginPath();const w=.058+.01*Math.sin(t*30);g.moveTo(x-w,y0);g.quadraticCurveTo(x+.05,y0-.02,x+.06-w,y1);g.lineTo(x+.06+w,y1);g.quadraticCurveTo(x+.09,y0+.02,x,y0+.05);g.closePath();g.fillStyle='#dfe8f5';g.fill();g.lineWidth=.024;g.strokeStyle=I;g.stroke();g.strokeStyle='#fff';g.lineWidth=.014;g.beginPath();g.moveTo(x+.035,y0-.1);g.lineTo(x+.055,y1+.05-.1*Math.sin(t*25));g.stroke()};
const lantern=(x,y)=>g=>{const q=g.createRadialGradient(x,y-.2,.02,x,y-.2,.5);q.addColorStop(0,'rgba(255,210,110,.9)');q.addColorStop(1,'rgba(255,180,60,0)');sh(g,g=>g.rect(x-.1,y-.36,.2,.28),'#ffe08a',.035);sh(g,g=>{g.moveTo(x-.13,y-.08);g.lineTo(x,y+.02);g.lineTo(x+.13,y-.08)},'#8a2140',.03)};
const mug=(x,y)=>g=>{sh(g,g=>g.rect(x-.09,y-.1,.18,.2),'#e8f0f4',.034);sh(g,g=>g.arc(x+.11,y,.055,-1.5,1.5),null,.03)};
const spy=(x,y,r)=>g=>{g.save();g.translate(x,y);g.rotate(r);sh(g,g=>g.rect(0,-.045,.24,.09),'#d99a2b',.03);sh(g,g=>g.rect(.22,-.065,.26,.13),'#d99a2b',.03);sh(g,g=>g.rect(.46,-.085,.05,.17),'#f2c33c',.03);g.restore()};
const F0=FL;
const SHIP0=[130,75],REEF=[78,40];
const hitch=(X,t)=>{const p=V(88.2,3.2,50.4);X.char('cast',p,{sit:1,hb:[-.42,.1],hf:[.5,.62+.05*Math.sin(t*9)],finger:[0,.13],look:[.6,.1],eyes:'half',brow:0,mouth:'flat',lean:-.05,...(X.castP||{})},1.25)};
// lens spin angle across the night part
const spin=t=>{const a=49.55;if(t<a)return 0;const u=t-a;return u<2?-1.9*u*u:-(7.6+7.6*(u-2))};
export function shotAt(t,X){
 X.lensA=spin(t);
 // ---------- 1 HOOK
 if(t<4.1){X.inside=true;X.flasks=1;const pour=t<1.75,l=ss(2.55,3.5,t);X.mercY=.25+.65*li(0,2.5,t)+.1*l;X.lensY=1.24+.36*l+.025*Math.sin(t*5)*l;X.tiltL=.025*Math.sin(t*4)*l;X.wheels=0;X.glow=.15+.3*l;
  X.lensA=.25*ss(2.6,4.1,t);
  cam(X,t,[[0,-.75,F0+3.2,5.7,-.85,F0+1.5,.9,42],[1.5,-.55,F0+3.0,4.7,-.7,F0+1.5,.9,40],[2.4,.05,F0+2.55,4.2,-.1,F0+1.45,.9,40],[3.3,.2,F0+2.2,4.3,-.05,F0+1.6,.7,42],[4.1,.1,F0+2.1,6.9,-.3,F0+2.3,0,46]]);
  const w=Math.sin(t*7);X.char('keeper',V(-1.8,F0,1.0),{lean:.16+.02*w,hf:[.5,.98+.02*w],hb:[.42,.8],prop:g=>{if(pour||t<2.2)stream(.85,.86,.22,t)(g);flask(.58,1.06+.02*w,-2.15,1.2)(g)},look:[1,-.8],tilt:.12+.03*w,eyes:t>2.6?'happy':'half',mouth:t>2.6?'grin':'smirk',brow:0},1.12);return}
 // ---------- 2 old wheels
 if(t<7.35){X.inside=true;X.tint='#ffe9d2';const u=t-4.1;X.lensA=.16*u+.012*Math.sin(u*14);X.wheelA=.35*u;X.wheels=1;X.lensY=1.26+.006*Math.sin(t*40);
  cam(X,t,[[4.1,.5,F0+2.3,7.8,-.35,F0+2.2,0,48],[5.4,.6,F0+2.0,6.8,-.35,F0+2.0,0,46],[6.2,1.9,F0+1.35,3.5,.75,F0+1.05,1.5,38],[7.35,1.35,F0+1.25,3.6,.6,F0+1.05,1.5,36]]);
  const p=Math.sin(t*4);X.char('keeper',V(-1.55,F0,1.75),{lean:.5+.05*p,hf:[.5,.45],hb:[.42,.58],legs:[[-.55,.03],[.02,.03]],eyes:'squint',mouth:'grit',brow:-.6,tilt:.1,look:[.6,-.2],red:.22},1.1);
  X.over=g=>{if(t>5.75)for(let i=0;i<16;i++){const q=((t*3.1+i*.37)%1),a=i*2.4;g.globalAlpha=1-q;g.strokeStyle='#ffd45e';g.lineWidth=12*(1-q)+2;const x=520+Math.cos(a)*q*330,y=1090+Math.sin(a)*q*200+q*q*240;g.beginPath();g.moveTo(x,y);g.lineTo(x-Math.cos(a)*46,y-Math.sin(a)*30);g.stroke()}g.globalAlpha=1};return}
 // ---------- 3 out to the reef
 if(t<12.6){X.env=['day','dusk',1];X.lamp=30;X.glow=.8;X.beam=1;const u=t-7.35;X.beamA=1.75-.62*u+(u>2?0:0);X.lensA=X.beamA;X.wheels=1;X.dof=.6;X.white=.55*Math.exp(-Math.pow((t-8.5)/.13,2));
  const az=Math.atan2(26,44);if(t<9.3)X.beamA=az+(8.5-t)*.9;
  cam(X,t,[[7.35,4,F0+2.3,8,0,F0+2.4,0,48],[8.45,27,F0+3,45,0,F0-3,0,46],[9.2,30,F0-1,50,0,F0-7,0,46],[10.7,103,12,63,60,9,30,52],[11.7,101,6.4,60.5,84,7.2,45,44],[12.6,97.6,5.9,57.2,85,6.4,46.8,40]]);
  if(t>9.3){hitch(X,t)}return}
 // ---------- 4 keeper / inspector
 if(t<18.55){X.inside=true;X.flasks=1;X.mercY=.9;X.lensY=1.26;X.wheels=1;
  cam(X,t,[[12.6,-1.0,F0+1.75,5.4,-1.15,F0+1.6,2.2,38],[13.5,-1.0,F0+1.75,5.1,-1.15,F0+1.65,2.2,38],[13.95,1.9,F0+1.6,5.6,2.6,F0+.85,1,40],[15.35,2.0,F0+1.7,5.1,2.6,F0+1.35,1,40],[15.9,3.9,F0+3.3,3.4,-.3,F0+.7,.6,58],[17.35,3.5,F0+3.1,3.9,-.5,F0+.8,.4,56],[17.75,2.35,F0+1.75,3.9,2.55,F0+1.78,1.1,36],[18.55,2.4,F0+1.8,3.3,2.55,F0+1.85,1.1,33]]);
  if(t<14)X.char('keeper',V(-1.15,F0,2.2),{hf:[.36,.35],hb:[-.36,.42],prop:flask(.36,.45,.1+.2*Math.sin(t*6)),look:[-.1,.1],eyes:t<13?'happy':'half',mouth:t<13?'grin':'smirk',tilt:.08*Math.sin(t*5)},1.1);
  else X.char('keeper',V(-1.45,F0,2.0),{lean:.35,crouch:.25,hf:[.5,.4],hb:[.42,.36],prop:flask(.52,.5,-1.9),look:[.8,-.9],eyes:'half',mouth:'smile',tilt:.1},1.1);
  if(t>13.4){const up=ba(13.75,15.2,t),c=t<15.3,r=ss(17.55,18.25,t);X.char('insp',V(2.72,F0-2.25*(1-up)+(c?.05*Math.sin(t*16)*(1-up):0),1.05),{hb:[-.42,.1],hf:t<15.4?[.38,.62]:[.42,.2],lean:c?.1*Math.sin(t*8):0,look:c?[0,.1]:[t<17.3?-1:-.2,-.4],eyes:c?'squint':t<17.6?'wide':'half',mouth:c?'talk':t<17.6?'o':'grit',open:c?talk(t):0,brow:t>17.5?-1.3:.3,red:Math.max(r,c?.12:0),steam:ss(18,18.4,t),tilt:t>17.6?.03*Math.sin(t*50)*r:0,flip:0},1.12)}return}
 // ---------- 5 yell
 if(t<20.35){X.inside=true;X.flasks=1;X.mercY=.9;X.wheels=1;cam(X,t,[[18.55,2.1,F0+1.75,4.6,2.15,F0+1.65,1.1,40],[19.2,.45,F0+1.9,8.4,.2,F0+1.55,1.4,43],[20.35,.4,F0+1.9,8.0,.2,F0+1.55,1.4,43]]);const y=t<20.05;
  X.char('insp',V(1.3,F0,1.95),{hf:[.5,.75+.12*Math.sin(t*19)],hb:[-.5,.8+.12*Math.cos(t*17)],lean:-.18+.05*Math.sin(t*14),look:[-.8,-.1],eyes:'wide',bup:-.04,brow:-1.3,mouth:y?'yell':'grit',open:talk(t),red:1,steam:1,tilt:.05*Math.sin(t*30),hat:{y:.05*Math.abs(Math.sin(t*15))}},1.12);
  X.char('keeper',V(-1.2,F0,2.3),{crouch:.75,lean:.3,hf:[.5,.12+.03*Math.sin(t*9)],hb:[.44,.08],look:[.9,-.7],eyes:'half',mouth:'flat',tilt:.1},1.1);return}
 // ---------- 6 wheels out
 if(t<23.65){X.inside=true;X.flasks=1;X.mercY=.92;const lf=ss(22.9,23.5,t);X.lensY=1.26+.2*lf;
  cam(X,t,[[20.35,-.75,F0+1.35,5.2,-.75,F0+1.15,1.9,38],[21.7,-.7,F0+1.3,4.7,-.7,F0+1.1,1.9,37],[22.4,-.25,F0+1.6,6.0,-.35,F0+1.0,1.7,41],[23.65,-.2,F0+1.55,6.2,-.3,F0+.95,1.7,42]]);
  const T0=[22.55,22.95,23.2],ord=[7,0,1];X.wheelFn=(q,i,a)=>{const k=ord.indexOf(i);if(k<0){return}const s=t-T0[k];if(s<0)return;const x0=Math.sin(a)*1.78,z0=1.78*Math.cos(a);const y=Math.max(.2,.99+2.2*s-9*s*s);q.position.set(x0+s*(1.6+.5*k),F0+y,z0+.35+s*(.9-.2*k));q.rotation.set(0,Math.PI/2+.25,0);q.children.forEach((c,j)=>{if(j){const z=s*9+j*1.2566;c.position.set(0,Math.sin(z)*.115,Math.cos(z)*.115)}})};
  const pl=t>22.4?Math.max(0,...T0.map(q=>Math.exp(-Math.pow((t-q-.05)/.09,2)))):0;
  X.char('keeper',V(-1.25,F0,2.35),{crouch:.8,lean:.32-.25*pl,hf:[.52-.1*pl,.2+.15*pl],hb:[.46,.1],look:[.9,-.6],eyes:'half',mouth:t>21.6?'smirk':'flat',tilt:.1-.1*pl,prop:t<22.4?(g=>{g.save();g.translate(.56,.2);g.rotate(-.9+.35*Math.sin(t*8));sh(g,g=>g.rect(-.03,-.3,.06,.4),'#8a90a8',.026);sh(g,g=>g.arc(0,.13,.075,0,7),'#8a90a8',.03);g.restore()}):null},1.1);return}
 // ---------- 7 dive
 if(t<26.42){X.inside=true;X.flasks=1;X.mercY=.95;X.lensY=1.46+.015*Math.sin(t*3);X.wheels=0;
  cam(X,t,[[23.65,1.3,F0+1.8,6.6,1.15,F0+1.35,1.2,42],[24.3,1.7,F0+1.7,6.2,1.9,F0+1.2,1,42],[24.95,2.5,F0+1.5,4.9,2.72,F0+.55,1.05,36],[26.42,2.6,F0+1.3,3.9,2.72,F0+.5,1.05,34]]);
  if(t<24.85){const u=li(24.0,24.7,t),j=ss(23.7,24,t);const x=.6+2.15*u,y=u<=0?-.12*j:1.1*Math.sin(u*2.5)-2.6*u*u*u;X.char('insp',V(x,F0+Math.max(-2.6,y),2.5-1.4*ss(0,.6,u)),{lean:.2+u*.3,rz:-1.9*ss(0,.8,u),hf:[.35,.95],hb:[.1,.95],eyes:'squint',mouth:'yell',open:.9,red:.35,legs:[[-.3,.05],[.1,.02]],hat:{x:0,y:.12*u}},1.12)}
  else X.char('insp',V(2.72,F0-1.62+.12*ba(24.85,25.1,t)+.012*Math.sin(t*40),1.05),{hb:[-.4,.92],hf:[.4,.92],eyes:'shut',bup:.02,brow:.9,mouth:'grit',look:[0,.1],tilt:.02*Math.sin(t*45),front:null},1.12);return}
 // ---------- 8 nothing falls
 if(t<27.6){X.inside=true;X.flasks=1;X.mercY=.97;X.lensY=1.46+.03*Math.sin(t*4);X.tiltL=.02*Math.sin(t*3);X.wheels=0;X.glow=.4;cam(X,t,[[26.42,-.4,F0+2.3,4.9,-.45,F0+1.45,1.2,40],[27.6,-.7,F0+2.3,6.9,-.75,F0+1.75,.8,43]]);
  X.char('keeper',V(-1.6,F0,2.1),{hf:[.42,.55],hb:[-.36,.1],prop:mug(.42,.6),lean:-.06,look:[.1,.05],eyes:'half',brow:.2,bup:.02,mouth:'smirk'},1.12);return}
 // ---------- 9 storm rolls in
 if(t<31.42){const k=ss(27.7,29.0,t);X.env=['dusk','night',k];X.skyFast=1;X.lamp=0;X.glow=.05;
  X.flash=(t>28.55&&t<28.62||t>28.7&&t<28.9)?1:(t>30.5&&t<30.56||t>30.62&&t<30.75?.9:0);if(X.flash)X.bolt=t<29.5?[190,0,150]:[170,0,120];
  const s=li(29,31.4,t);X.ship=[128-9*s,73-6*s,-2.159];X.pitch=.05*Math.sin(t*2.2);
  cam(X,t,[[27.6,-16,F0+9,-20,8,F0+1,10,52],[28.7,10,F0+9,-12,60,F0-6,40,54],[29.9,88,15,24,118,4,66,52],[31.42,63,18,25,100,3,55.5,44]]);X.dof=.35;return}
 // ---------- 10 black
 const ship10=()=>{X.env=['night','night',0];const s=li(31.4,55,t);X.ship=[119-9*s,67-5*s,-2.159];X.pitch=.03*Math.sin(t*2);X.camShip=true};
 if(t<34.05){ship10();X.dof=.5;cam(X,t,[[31.42,1.0,7.1,4.2,.05,6.75,-.4,40],[32.4,.75,7.0,3.3,.05,6.85,-.4,38],[32.41,.75,7.0,3.3,.05,6.85,-.4,38],[34.05,.6,7,3,.05,6.9,-.4,37]]);
  const pov=t>32.62&&t<33.75;X.flash=0;X.char('capt',V(0,5.24,-.42),{onShip:1,tint:'#dde2ff',hb:[-.3,.3],hf:t<32.62?[.42,.83]:[.35,.3],prop:t<32.62?spy(.2,.93,.03):null,look:t<32.62?[.9+.2*Math.sin(t*2),.1]:[.2,.2],eyes:t<32.62?'shut':'wide',brow:t<32.62?-.4:.8,mouth:t<32.62?'flat':'o',bup:t<32.62?0:.02,tilt:.06*Math.sin(t*2.3),lean:.03*Math.sin(t*2)},1.05);
  if(pov)X.over=g=>{g.fillStyle='#020308';g.fillRect(0,0,1080,1920);const x=540+18*Math.sin(t*3),y=860+14*Math.cos(t*2.4);const q=g.createRadialGradient(x,y,80,x,y,440);q.addColorStop(0,'#141c40');q.addColorStop(.85,'#0a0f26');q.addColorStop(1,'#05070f');g.fillStyle=q;g.beginPath();g.arc(x,y,430,0,7);g.fill();g.save();g.clip();g.strokeStyle='rgba(170,185,240,.35)';g.lineWidth=3;for(let i=0;i<34;i++){const a=(i*173+t*1500*(1+i%3*.2))%1000,b=(i*311)%900;g.beginPath();g.moveTo(x-450+b,y-460+a);g.lineTo(x-465+b,y-400+a);g.stroke()}g.restore();g.lineWidth=26;g.strokeStyle='#c78a28';g.beginPath();g.arc(x,y,438,0,7);g.stroke();g.lineWidth=7;g.strokeStyle=I;for(const r of[424,452]){g.beginPath();g.arc(x,y,r,0,7);g.stroke()}};return}
 // ---------- 11-12 four men / one finger
 const nr=()=>{X.inside=true;X.env=['night','night',0];X.flasks=1;X.mercY=.97;X.wheels=0;X.lensY=1.46+.02*Math.sin(t*3);X.lamp=26;X.glow=.55;X.tint='#ffdfb4'};
 if(t<36.68){nr();cam(X,t,[[34.05,1.6,F0+1.8,5.8,1.55,F0+1.6,1.9,38],[35.4,1.5,F0+1.8,4.9,1.5,F0+1.65,1.9,37],[36.68,1.1,F0+1.8,5.4,1.05,F0+1.65,1.9,40]]);if(t>35.2&&t<35.28)X.flash=1;
  X.char('insp',V(1.5,F0,1.95),{hf:t<35.5?[.5,.86+.06*Math.sin(t*17)]:[.42,.5],hb:[-.5,.55+.1*Math.sin(t*13)],prop:null,look:[-.7,.1],eyes:'wide',brow:-1.2,bup:-.03,mouth:t<35.55?'yell':'grit',open:talk(t),red:.65,lean:-.12+.06*Math.sin(t*15),tilt:.05*Math.sin(t*21),hat:{r:.06*Math.sin(t*20),y:.03}},1.12);return}
 if(t<38.65){nr();cam(X,t,[[36.68,-1.25,F0+1.9,5.6,-1.25,F0+1.75,2.1,38],[37.5,-1.2,F0+1.9,5.3,-1.12,F0+1.75,2.1,39],[38.65,-1.15,F0+1.95,4.7,-1.1,F0+1.8,2.1,38]]);const u=ba(37.6,37.95,t);
  X.char('keeper',V(-1.3,F0,2.1),{hf:[.38+.22*u,.1+.62*u],finger:u>.3?[.01,.2*u]:null,hb:[-.36,.12],look:[.1,.1],eyes:'half',brow:.25,bup:.03*u,mouth:'smirk',tilt:-.06*u},1.12);return}
 // ---------- 13 beach ball
 if(t<42.33){X.wheels=0;X.fov=44;X.shR=16;cam(X,t,[[38.65,10.2,10.9,16.6,7.1,9.65,9.5,42],[40.6,9.5,10.4,14.9,7.2,9.4,9.5,40],[41.0,9.5,10.4,14.9,7.2,9.4,9.5,40],[41.3,9.7,10.7,16.6,7.2,10.6,9.5,46],[42.33,9.8,10.7,17.0,7.2,10.7,9.5,46]]);
  const T1=41.02,dn=ss(39.2,40.3,t),st=.03*Math.sin(t*42)*dn;let y=1.32-.62*dn+st,bx=.55,bz=.42;const u=t-T1;const T2=.98;if(u>0){if(u<T2){y=.7+ (9.4*u-9.2*u*u);bx=.55-.5*u/T2;bz=.42-.3*u}else{const v=u-T2;y=2.42+2*v-9*v*v;bx=.05-1.5*v;bz=.12+.5*v}}
  X.tub={ball:[bx,y,bz],ball0:[.55,1,.42],br:u>0?u*7:.3,sp:u};const hit=u>T2?Math.exp(-(u-T2)*9):0;
  X.char('keeper',V(7-.42,7.95-.02+(u>0?.1*Math.exp(-u*5):0),9.35),{sit:1,lean:.1+.24*dn*(u>0?0:1),hf:u>0?[.45,.8]:[.62,.62-.42*dn+st],hb:u>0?[-.45,.75]:[.36,.6-.42*dn+st],look:u>0?[.3,1]:[.8,-.8],eyes:hit>.02?'squint':u>0?'wide':dn>.1?'squint':'half',mouth:u>0?'o':dn>.1?'grit':'smile',brow:dn>.1&&u<0?-.6:.2,red:u<0?.25*dn:0,hat:{r:-.25*hit,y:-.08*hit}},1.12);return}
 // ---------- 14 mercury
 if(t<44.55){X.inside=true;X.flasks=.5;X.wheels=0;X.mercY=.97;X.lensY=1.46;const n=13*li(42.85,43.75,t);X.scale={pos:[0,F0+.35,2.9],n,tilt:.3*(1-ss(43.3,44.0,t))+.03*Math.sin(t*9)*Math.exp(-(t-42.3)*1.5)};cam(X,t,[[42.33,-.1,F0+2.0,8.9,.06,F0+1.6,2.9,42],[44.55,.25,F0+2.1,8.4,.1,F0+1.6,2.9,42]]);
  X.over=g=>{const c=Math.min(13,Math.floor(n));if(c>0){g.font='900 120px LF';g.textAlign='center';g.lineJoin='round';const p=1+.18*(1-(n%1))*(n<13?1:0);g.save();g.translate(800,560);g.scale(p,p);g.lineWidth=26;g.strokeStyle='#000';g.strokeText('×'+c,0,0);g.fillStyle='#7fd8ff';g.fillText('×'+c,0,0);g.restore()}g.font='900 96px LF';g.textAlign='center';g.lineWidth=22;g.strokeStyle='#000';g.strokeText('×1',270,560);g.fillStyle='#e6ecf8';g.fillText('×1',270,560)};return}
 if(t<48.6){X.inside=true;X.cut=true;X.wheels=0;X.flasks=0;X.mercY=.97;X.lensY=1.46+.025*Math.sin(t*5);X.glow=.35;const up=eo(44.7,45.0,t);X.arrows=.01+.5*up+.35*ba(44.95,45.35,t)+(t>46.3?.2*Math.sin(t*10):0);if(t>47.3)X.plate=null;
  cam(X,t,[[44.55,-1.7,F0+1.9,3.4,.76,F0+1.2,.83,42],[45.9,-1.35,F0+1.6,2.85,.78,F0+1.15,.83,38],[46.3,-1.3,F0+1.6,2.85,.78,F0+1.16,.83,38],[47.3,-1.9,F0+2.0,7.2,0,F0+2.25,0,46],[48.6,-2.0,F0+2.1,7.0,0,F0+2.3,0,45]]);if(t>46.9){X.plate=[-.35,F0+4.05-.15*(1-ba(47.3,47.6,t)),1.45]}return}
 // ---------- 15 push
 if(t<51.5){nr();const pu=li(49.3,49.55,t),ex=li(49.55,49.9,t);X.lamp=26+30*ss(50,51.4,t);X.glow=.55+1.1*ss(50,51.4,t);X.beam=0;
  cam(X,t,[[48.6,-1.0,F0+2.2,6.2,-1.0,F0+1.7,1.4,40],[49.4,-.95,F0+2.1,5.0,-.98,F0+1.65,1.4,37],[49.75,-.9,F0+2.1,5.0,-.95,F0+1.67,1.4,37],[51.5,1.2,F0+2.3,7.6,0,F0+2.35,0,50]]);
  X.char('keeper',V(-1.6,F0,1.95),{hf:[.44+.2*pu-.12*ex,.74],finger:[.17,.0],hb:[-.36,.12],lean:.02+.12*pu-.12*ex,look:[t<50?.9:.3,.05],eyes:t>50.1?'happy':'half',mouth:t>50.1?'grin':'smirk',tilt:.05},1.12);
  if(t>49.9)X.char('insp',V(1.75,F0,1.6),{hf:[.4,.95],hb:[-.4,.95],look:[-.6,.4],eyes:'wide',bup:.05,brow:.8,mouth:'yell',open:.8,tilt:.05*Math.sin(t*12)},1.1);return}
 // ---------- 16 flash
 if(t<52.7){X.env=['night','night',0];X.lamp=60;X.glow=1.8;X.beam=1.6;X.dof=.3;const F=[51.6,51.86,52.14];const k=t<51.8?0:t<52.06?1:2;const c=[[46,16,52],[34,24,40],[60,5,70]][k];cam(X,t,[[51.5,...c,0,F0-5+k,0,[46,40,50][k]],[52.7,c[0]*.93,c[1],c[2]*.93,0,F0-5+k,0,[46,40,50][k]]]);const az=Math.atan2(c[0],c[2]);X.beamA=az+(t-F[k])*(k==2?3.6:7);X.lensA=X.beamA;X.white=1.0*Math.exp(-Math.pow((t-F[k])/.055,2));return}
 // ---------- 17 rocks dead ahead
 const beamAt=(x,z,t0,sp)=>{X.beam=1.5;X.glow=1.6;X.beamA=Math.atan2(x,z)+(t-t0)*sp;X.lensA=X.beamA};
 if(t<54.62){ship10();X.dof=.5;cam(X,t,[[52.7,-.7,7.1,4.6,0,6.75,-.4,40],[54.62,-.45,7.0,3.1,0,6.9,-.4,36]]);const hit=Math.exp(-Math.pow((t-53.55)/.16,2))+Math.exp(-Math.pow((t-54.2)/.16,2));X.white=.3*hit;X.fp=[1.05,.72];beamAt(X.ship[0],X.ship[1],54.2,2.6);const s=t>53.5;
  X.char('capt',V(0,5.24,-.42),{onShip:1,tint:hit>.3?'#fff0c8':'#c9d0ff',lit:1+.2*hit,hb:[-.34,.38],hf:[.34,.38],look:[s?-.2:.5,.1],eyes:s?'wide':'half',brow:s?.8:-.3,bup:s?.04:0,mouth:t>54.1?'yell':s?'o':'flat',open:.7,tilt:.05*Math.sin(t*2.6)},1.05);return}
 if(t<55.45){X.env=['night','night',0];X.ship=[107,61.5,-2.159];X.smoke=false;beamAt(80,42,54.95,.35);X.beam=1.4;X.dof=0;X.rl=260*ss(54.6,54.75,t);X.rlp=[97,12,58];X.white=.25*Math.exp(-(t-54.62)*7);X.castP={eyes:'half',look:[.2,.2],hf:[.45,.95+.08*Math.sin(t*12)],finger:null,tint:'#ffe9bd'};hitch(X,t);cam(X,t,[[54.62,101,8.6,60,84.5,7.0,46,44],[55.45,95.5,7.6,56,84.3,7.0,46,40]]);return}
 // ---------- 18 scrape past
 if(t<56.2){ship10();X.ship=[105,63,-2.0];const u=eo(55.5,56.15,t);X.helm=-u*9;X.list=.0;X.roll=.16*u;X.dof=.5;cam(X,t,[[55.45,.6,6.9,3.3,0,6.6,-.3,42],[56.2,.4,6.8,3.0,0,6.55,-.3,42]]);X.char('capt',V(0,5.24,-.42),{onShip:1,tint:'#e6e2ff',hb:[-.42+.3*Math.sin(u*9),.42+.2*Math.cos(u*9)],hf:[.42*Math.cos(u*9),.45-.22*Math.sin(u*9)],lean:-.35*u,look:[-.6,0],eyes:'squint',brow:-1,mouth:'grit',tilt:-.15*u,hat:{r:.12*u}},1.05);return}
 if(t<58.8){X.env=['night','night',0];const u=(t-56.2)/2.6;X.ship=[107-31*u,60.6-1.2*u,-1.62];X.list=-.13*Math.sin(cl(u*1.4)*3.14);beamAt(86,55,57.3,.55);X.beam=1.4;X.dof=0;X.rl=95;X.rlp=[84,10,47];X.castP={look:[t<57.4?.8:-.8,.3],hf:[.42,.78+.03*Math.sin(t*9)],finger:[.02,.16],tint:'#ffe9bd',mouth:t>58?'sad':'flat'};hitch(X,t);
  cam(X,t,[[56.2,90.5,6.3,39.5,87.6,6.1,54,56],[58.8,89.6,5.9,41.5,86.6,5.9,54,53]]);
  ['p1','p2','p3','p4','p1','p3'].forEach((k,i)=>{X.char(k,V(2.35,i%2?2.62:2.6,[9,6,2.6,-1,-5.5,-8.5][i]),{onShip:1,tint:'#ffe2b8',hf:[.4,.92+.1*Math.sin(t*14+i)],hb:[-.4,.92+.1*Math.cos(t*13+i)],eyes:i%3==1?'wide':'happy',mouth:i%3==1?'yell':'grin',open:.7,yo:0,tilt:.1*Math.sin(t*10+i*2)},.98)});X.char('capt',V(0,5.24,-.42),{onShip:1,tint:'#ffe2b8',hb:[-.3,.5],hf:[.3,.45],eyes:'squint',mouth:'grit',brow:-1},1.05);return}
 // ---------- 19 end gag
 nr();X.lamp=30;X.glow=1.0;const TG=62.08,a0=.62,W=t=>{const u=Math.max(0,t-58.8);return-1.1*u},ri=t>TG?(t-TG):0;const gr=ri<.35?ri*ri*1.6:(.196+(ri-.35)*4.2);X.lensA=W(Math.min(t,TG))-gr*(1)+0;
 cam(X,t,[[58.8,1.5,F0+1.95,6.6,1.0,F0+1.75,1.6,41],[60.1,1.0,F0+1.95,6.2,.75,F0+1.75,1.6,41],[61.95,.7,F0+1.95,6.1,.55,F0+1.8,1.5,41],[62.6,-.1,F0+2.3,8.3,-.1,F0+2.05,.5,50],[64.2,-.15,F0+2.3,8.1,-.1,F0+2.05,.5,50]]);
 {const a=a0-0-gr,r=1.98,ln=ss(59.95,60.25,t);if(ri==0){const st=1.75-.0*ln;X.char('insp',V(1.62-.32*ln,F0,1.75),{flip:1,lean:.05+.3*ln,hf:ln>.05?[.38+.14*ln,.55+.12*ln]:[.3,.95],hb:t<60?[.1,1.02]:[-.38,.1],look:t<60?[0,.1]:[-.3,-.2],eyes:t<59.9?'shut':t>61.75?'half':'shut',mouth:t<61.6?'talk':'smile',open:.55+.45*Math.sin(t*7),tilt:.05*Math.sin(t*7),sq:.02*Math.sin(t*7),red:.15,prop:t<60?(g=>sh(g,g=>g.rect(.06,.96,.2,.13),'#fff',.028)):null,hat:{r:-.08}},1.12)}
  else X.char('insp',V(Math.sin(a)*r,F0+.42+.05*Math.sin(t*20),Math.cos(a)*r),{flip:1,rz:-.32,hf:[.42,.75],hb:[.36,.62],lean:.1,legs:[[-.5,.0+.12*Math.sin(t*22)],[-.28,-.02-.12*Math.sin(t*22)]],look:[0,.1],eyes:'wide',brow:.9,bup:.04,mouth:'yell',open:.9,hat:{off:1}},1.08);
  if(ri>0&&ri<1.6){/* hat left spinning in the air */X.over=null;const q=ri,y=2.55+.9*q-2.6*q*q;X.char('hat',V(1.25,F0+Math.max(.06,y),2.3),{r:q<1.05?-1.1*Math.sin(q*3):0},1.12)}}
 X.char('keeper',V(-1.72,F0,2.35),{hf:[.36,.55+(t>60.6&&t<61.5||t>63.1?.17:0)],hb:[-.36,.1],prop:g=>mug(.36,.62+(t>60.6&&t<61.5||t>63.1?.17:0))(g),look:ri>0?[Math.sin(a0-gr)*.9,.1]:[.7,.05],eyes:'half',brow:.2,mouth:ri>0?'smirk':'flat'},1.12);
 if(t>64)X.dark=0;
}
