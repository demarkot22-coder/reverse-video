import * as T from 'three';
export const CW=960,CH=1088,U=300,OX=480,OY=1050;const INK='#17131c';
export const char=()=>{const c=document.createElement('canvas');c.width=CW;c.height=CH;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;
 const m=new T.Mesh(new T.PlaneGeometry(CW/U,CH/U).translate(0,CH/U/2-(CH-OY)/U,0),new T.MeshBasicMaterial({map:t,alphaTest:.45,side:T.DoubleSide}));m.castShadow=true;m.visible=false;return{c,g:c.getContext('2d'),t,m}};
const lw=.05;
function shape(g,f,fill,w=lw){g.beginPath();f(g);if(fill){g.fillStyle=fill;g.fill()}if(w){g.lineWidth=w;g.strokeStyle=INK;g.stroke()}}
function limb(g,a,b,bend,col=INK,w=.058){const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,L=.72,q=Math.sqrt(Math.max(0,L*L-d*d))/2*bend;if(bend===0||bend===undefined){bend=dx*1>=0?-1:1;if(Math.abs(dx)<.05)bend=a[0]>0?-1:1;}const Q=Math.sqrt(Math.max(0,L*L-d*d))/2*bend*.85;const ex=mx-dy/d*Q,ey=my+dx/d*Q;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(...a);g.quadraticCurveTo(ex+(ex-mx)*.6,ey+(ey-my)*.6,...b);g.lineWidth=w;g.strokeStyle=col;g.stroke()}
const mix=(a,b,k)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const x=p(a),y=p(b);return`rgb(${x.map((v,i)=>v+(y[i]-v)*k|0)})`};
export function draw(ch,p){const{g}=ch;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,CW,CH);g.setTransform(U*(p.flip?-1:1),0,0,-U,OX,OY);g.lineJoin=g.lineCap='round';
 if(p.kind=='hat'){g.rotate(p.r||0);shape(g,g=>{g.moveTo(-.31,0);g.lineTo(-.35,.58);g.quadraticCurveTo(0,.66,.35,.58);g.lineTo(.31,0);g.closePath()},'#2c2838');shape(g,g=>g.rect(-.33,.02,.66,.12),'#8a2140',.03);shape(g,g=>g.ellipse(0,0,.53,.075,0,0,7),'#2c2838');shape(g,g=>g.arc(.02,.27,.075,0,7),'#f2c33c',.028);ch.t.needsUpdate=true;ch.m.visible=true;return}
 const cr=p.crouch||0,hip=[0,.62-.36*cr],k=p.kind,wk=p.walk;
 // legs
 if(!p.sit){let fl=[-.15,.03],fr=[.17,.03];if(wk!=null){fl=[Math.sin(wk)*.26,.03+Math.max(0,Math.cos(wk))*.12];fr=[-Math.sin(wk)*.26,.03+Math.max(0,-Math.cos(wk))*.12]}if(p.legs){fl=p.legs[0];fr=p.legs[1]}
  for(const[h,f,s]of[[-.1,fl,1],[.1,fr,1]]){limb(g,[hip[0]+h,hip[1]],f,.9*(cr?1.2:.35)*s*(1));g.beginPath();g.moveTo(f[0],f[1]);g.lineTo(f[0]+.14,f[1]-.005);g.lineWidth=.075;g.strokeStyle=INK;g.stroke()}}
 else{for(const h of[-.08,.1]){g.beginPath();g.moveTo(h,hip[1]);g.quadraticCurveTo(h+.3,hip[1]+.04,h+.34,hip[1]-.12);g.lineTo(h+.33+Math.sin((p.t||0)*3+h*9)*.05,hip[1]-.52);g.lineWidth=.058;g.strokeStyle=INK;g.stroke()}}
 g.save();g.translate(...hip);g.rotate(-(p.lean||0));const sq=1+(p.sq||0);g.scale(1/Math.sqrt(sq),sq);
 const S=[-.2,.4],Sr=[.2,.4];
 const loc=h=>h;const armB=p.hb,armF=p.hf;
 const arm=(s,h,b,sl)=>{limb(g,s,h,b);if(sl){}if(k=='keeper'){shape(g,g=>g.arc(h[0],h[1],.07,0,7),'#f5b81f',.034)}else{g.beginPath();g.arc(h[0],h[1],.05,0,7);g.fillStyle=INK;g.fill()}};
 if(p.back)p.back(g);
 if(armB)arm(S,armB,0);
 // body
 const bt=g=>{g.moveTo(-.19,.56);g.bezierCurveTo(-.3,.4,-.33,.1,-.27,-.02);g.bezierCurveTo(-.2,-.1,.2,-.1,.27,-.02);g.bezierCurveTo(.33,.1,.3,.4,.19,.56);g.closePath()};
 const col={keeper:'#f1e3c2',insp:'#8a2140',capt:'#24428c',cast:'#7fa36b',p1:'#e08a2c',p2:'#2f9c86',p3:'#a04fb0',p4:'#d6453d'}[k];
 shape(g,bt,col,0);g.save();g.beginPath();bt(g);g.clip();
 if(k=='keeper'){g.strokeStyle='#cdb88c';g.lineWidth=.014;for(let i=-6;i<7;i++){g.beginPath();g.moveTo(i*.05,.6);g.lineTo(i*.052,-.1);g.stroke()}g.fillStyle='#2f6f9e';g.fillRect(-.4,-.12,.8,.3);g.fillRect(-.15,.1,.3,.27);g.lineWidth=.022;g.strokeStyle=INK;g.strokeRect(-.15,.17,.3,.2);g.beginPath();g.moveTo(-.4,.18);g.lineTo(-.15,.18);g.moveTo(.15,.18);g.lineTo(.4,.18);g.stroke();g.lineWidth=.05;g.strokeStyle='#2f6f9e';g.beginPath();g.moveTo(-.13,.36);g.lineTo(-.19,.6);g.moveTo(.13,.36);g.lineTo(.19,.6);g.stroke();g.fillStyle='#f2b632';for(const x of[-.12,.12]){g.beginPath();g.arc(x,.34,.024,0,7);g.fill()}}
 if(k=='insp'){g.fillStyle='#e9c25a';g.fillRect(-.09,-.1,.18,.7);g.fillStyle='#5e1230';g.beginPath();g.moveTo(-.09,.6);g.lineTo(-.2,.32);g.lineTo(-.06,.2);g.closePath();g.fill();g.beginPath();g.moveTo(.09,.6);g.lineTo(.2,.32);g.lineTo(.06,.2);g.closePath();g.fill();g.fillStyle=INK;for(const y of[.05,.15,.25]){g.beginPath();g.arc(0,y,.017,0,7);g.fill()}g.strokeStyle='#f7d96a';g.lineWidth=.018;g.beginPath();g.moveTo(.02,.15);g.quadraticCurveTo(.12,.02,.2,.14);g.stroke()}
 if(k=='capt'){g.fillStyle='#f2c33c';for(const x of[-.09,.09])for(const y of[.04,.17,.3]){g.beginPath();g.arc(x,y,.026,0,7);g.fill()}g.strokeStyle='#162a5c';g.lineWidth=.02;g.beginPath();g.moveTo(0,-.1);g.lineTo(0,.6);g.stroke()}
 if(k=='cast'){g.fillStyle='#5f7f50';for(let i=0;i<6;i++)g.fillRect(-.4,-.1+i*.13,.8,.05)}
 const sh=g.createLinearGradient(-.3,0,.3,0);sh.addColorStop(0,'rgba(255,255,255,.16)');sh.addColorStop(.5,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(20,0,40,.32)');g.fillStyle=sh;g.fillRect(-.5,-.2,1,1);g.restore();shape(g,bt,null);
 if(k=='insp'){shape(g,g=>g.ellipse(0,.55,.13,.06,0,0,7),'#f7f2e6',.03)}if(k=='keeper'){shape(g,g=>g.ellipse(0,.55,.17,.055,0,0,7),'#d9443a',.034)}
 // head
 g.save();g.translate(p.hx||0,.88+(p.hy||0));g.rotate(-(p.tilt||0)+(p.lean||0)*.55);
 const Rr=.41;if(p.steam){for(const s of[-1,1])for(let i=0;i<3;i++){const q=((p.t*1.6+i/3)%1);g.globalAlpha=(1-q)*p.steam;shape(g,g=>g.arc(s*(.45+q*.5),.02+q*.3+i*.03,.06+q*.13,0,7),'#fff',.03)}g.globalAlpha=1}
 if(k=='keeper')shape(g,g=>{g.moveTo(-.4,-.02);g.bezierCurveTo(-.56,.3,-.3,.5,0,.48);g.bezierCurveTo(.34,.5,.52,.3,.42,.03);g.closePath()},'#d9742a');
 if(k=='p2'||k=='p4')shape(g,g=>{g.arc(0,.03,.47,-.6,3.74);g.closePath()},k=='p2'?'#5a3420':'#f0c04a');
 const f=mix('#fdfbf7','#d8301f',p.red||0);shape(g,g=>g.arc(0,0,Rr,0,7),f,0);g.save();g.beginPath();g.arc(0,0,Rr,0,7);g.clip();const hs=g.createRadialGradient(-.12,.14,.1,0,0,.55);hs.addColorStop(0,'rgba(255,255,255,0)');hs.addColorStop(.6,'rgba(90,90,170,.05)');hs.addColorStop(1,'rgba(60,50,130,.42)');g.fillStyle=hs;g.fillRect(-1,-1,2,2);g.restore();shape(g,g=>g.arc(0,0,Rr,0,7),null);
 const lx=(p.look?.[0]||0),ly=(p.look?.[1]||0),fx=lx*.13,fy=ly*.08;
 // eyes
 const ex=p.eyes||'half',bl=((p.t||0)+(k.length*.7+k.charCodeAt(1)*.13))%2.7<.09&&ex!='wide'&&ex!='shut'&&ex!='happy';
 for(const s of[-1,1]){const x=fx+s*.135,y=.05+fy;if(ex=='shut'||bl){g.lineWidth=.034;g.strokeStyle=INK;g.beginPath();g.moveTo(x-.06,y);g.quadraticCurveTo(x,y-.03,x+.06,y);g.stroke()}
  else if(ex=='squint'){g.lineWidth=.038;g.strokeStyle=INK;g.beginPath();g.moveTo(x+s*.07,y+.05);g.lineTo(x-s*.05,y);g.lineTo(x+s*.07,y-.05);g.stroke()}
  else if(ex=='happy'){g.lineWidth=.036;g.strokeStyle=INK;g.beginPath();g.moveTo(x-.06,y-.02);g.quadraticCurveTo(x,y+.07,x+.06,y-.02);g.stroke()}
  else if(ex=='wide'){shape(g,g=>g.ellipse(x,y+.01,.095,.115,0,0,7),'#fff',.032);shape(g,g=>g.arc(x+lx*.03,y+ly*.04,.034,0,7),INK,0)}
  else{shape(g,g=>g.ellipse(x,y,.05,.066,0,0,7),INK,0);g.fillStyle='#fff';g.beginPath();g.arc(x+.016,y+.024,.014,0,7);g.fill();if(ex=='half'){g.fillStyle=f;g.fillRect(x-.075,y+.022,.15,.07);g.lineWidth=.03;g.strokeStyle=INK;g.beginPath();g.moveTo(x-.075,y+.024);g.lineTo(x+.075,y+.024);g.stroke()}}
  const b=p.brow||0;g.lineWidth=.04;g.strokeStyle=k=='capt'?'#6b6f7c':INK;const by=y+(ex=='wide'?.2:.135)+(p.bup||0);g.beginPath();g.moveTo(x-s*.075,by-b*.06);g.lineTo(x+s*.075,by+b*.06);g.stroke()}
 // mouth
 const mo=p.mouth||'flat',mx=fx,my=-.17+fy,o=p.open??0;
 const drawM=()=>{if(mo=='talk'){shape(g,g=>g.ellipse(mx,my-.01,.05+.05*o,.02+.075*o,0,0,7),'#5b0f1c',.03);if(o>.4){g.fillStyle='#e8606a';g.beginPath();g.ellipse(mx,my-.045*o,.05,.022,0,0,7);g.fill()}}
 else if(mo=='yell'){shape(g,g=>{g.moveTo(mx-.15,my+.06);g.quadraticCurveTo(mx,my+.1,mx+.15,my+.06);g.quadraticCurveTo(mx+.14,my-.09-.07*o,mx,my-.1-.07*o);g.quadraticCurveTo(mx-.14,my-.09-.07*o,mx-.15,my+.06)},'#5b0f1c',.034);g.fillStyle='#fff';g.fillRect(mx-.1,my+.045,.2,.032)}
 else if(mo=='grit'){shape(g,g=>g.rect(mx-.12,my-.045,.24,.09),'#fff',.032);g.lineWidth=.018;g.beginPath();for(const q of[-.06,0,.06]){g.moveTo(mx+q,my-.045);g.lineTo(mx+q,my+.045)}g.moveTo(mx-.12,my);g.lineTo(mx+.12,my);g.stroke()}
 else if(mo=='o')shape(g,g=>g.ellipse(mx,my-.01,.05,.066,0,0,7),'#5b0f1c',.032);
 else if(mo=='grin'){shape(g,g=>{g.moveTo(mx-.14,my+.04);g.quadraticCurveTo(mx,my+.0,mx+.14,my+.04);g.quadraticCurveTo(mx,my-.17,mx-.14,my+.04)},'#fff',.034)}
 else{g.lineWidth=.036;g.strokeStyle=INK;g.beginPath();if(mo=='smirk'){g.moveTo(mx-.07,my-.01);g.quadraticCurveTo(mx+.03,my-.04,mx+.1,my+.04)}else if(mo=='sad'){g.moveTo(mx-.09,my-.03);g.quadraticCurveTo(mx,my+.05,mx+.09,my-.03)}else if(mo=='smile'){g.moveTo(mx-.1,my+.02);g.quadraticCurveTo(mx,my-.07,mx+.1,my+.02)}else{g.moveTo(mx-.06,my);g.lineTo(mx+.07,my)}g.stroke()}};
 if(k=='capt'){shape(g,g=>{g.moveTo(-.39,-.06);g.quadraticCurveTo(-.2,-.07,fx-.1,-.07+fy);g.lineTo(fx+.1,-.07+fy);g.quadraticCurveTo(.2,-.07,.39,-.06);g.bezierCurveTo(.43,-.4,.2,-.62,0,-.64);g.bezierCurveTo(-.2,-.62,-.43,-.4,-.39,-.06)},'#e4e6ee',.042);}
 if(k=='cast')shape(g,g=>{g.moveTo(-.38,-.08);g.quadraticCurveTo(0,-.02,.38,-.08);g.bezierCurveTo(.4,-.5,.14,-.75,.02,-.9);g.bezierCurveTo(-.14,-.7,-.42,-.5,-.38,-.08)},'#8a5a34',.042);
 drawM();
 if(k=='insp'){shape(g,g=>{g.moveTo(fx,-.055+fy);g.bezierCurveTo(fx+.1,-.02+fy,fx+.2,-.07+fy,fx+.27,-.16+fy);g.bezierCurveTo(fx+.17,-.16+fy,fx+.08,-.14+fy,fx,-.105+fy);g.bezierCurveTo(fx-.08,-.14+fy,fx-.17,-.16+fy,fx-.27,-.16+fy);g.bezierCurveTo(fx-.2,-.07+fy,fx-.1,-.02+fy,fx,-.055+fy)},'#5a4a44',.028)}
 // hats
 const hd=p.hat||{};if(!hd.off){g.save();g.translate(hd.x||0,hd.y||0);g.rotate(hd.r||0);
 if(k=='keeper'){shape(g,g=>{g.moveTo(-.4,.2);g.bezierCurveTo(-.42,.56,.38,.62,.41,.24);g.quadraticCurveTo(0,.34,-.4,.2)},'#f5b81f');shape(g,g=>{g.moveTo(-.52,.12);g.quadraticCurveTo(0,.36,.55,.17);g.quadraticCurveTo(.5,.28,.4,.29);g.quadraticCurveTo(0,.38,-.4,.25);g.quadraticCurveTo(-.5,.22,-.52,.12)},'#e39a12')}
 if(k=='insp'){shape(g,g=>{g.moveTo(-.31,.28);g.lineTo(-.35,.86);g.quadraticCurveTo(0,.94,.35,.86);g.lineTo(.31,.28);g.closePath()},'#2c2838');g.save();g.beginPath();g.rect(-.33,.3,.66,.12);g.fillStyle='#8a2140';g.fill();g.lineWidth=.03;g.strokeStyle=INK;g.stroke();g.restore();g.fillStyle='rgba(255,255,255,.18)';g.fillRect(-.24,.45,.08,.38);shape(g,g=>g.ellipse(0,.28,.53,.075,0,0,7),'#2c2838');shape(g,g=>g.arc(.02,.55,.075,0,7),'#f2c33c',.028)}
 if(k=='capt'){shape(g,g=>{g.moveTo(-.38,.24);g.bezierCurveTo(-.62,.5,-.4,.62,0,.62);g.bezierCurveTo(.4,.62,.62,.5,.38,.24);g.closePath()},'#fbfaf4');shape(g,g=>{g.moveTo(-.39,.2);g.quadraticCurveTo(0,.32,.39,.2);g.lineTo(.38,.32);g.quadraticCurveTo(0,.42,-.38,.32);g.closePath()},'#1c2c5e');shape(g,g=>{g.moveTo(-.3,.2);g.quadraticCurveTo(.05,.28,.42,.18);g.quadraticCurveTo(.3,.08,-.3,.2)},INK);shape(g,g=>g.arc(.02,.42,.07,0,7),'#f2c33c',.026)}
 if(k=='p1')shape(g,g=>{g.moveTo(-.38,.2);g.bezierCurveTo(-.36,.55,.36,.55,.38,.2);g.lineTo(.6,.17);g.lineTo(-.6,.17);g.closePath()},'#5a4030');if(k=='p3')shape(g,g=>{g.ellipse(0,.27,.56,.09,.06,0,7);g.moveTo(-.26,.3);g.bezierCurveTo(-.24,.58,.24,.58,.26,.3)},'#f0d9f5');
 g.restore()}
 g.restore();
 if(p.prop)p.prop(g);
 if(armF)arm(Sr,armF,0);
 if(p.finger){g.lineCap='round';g.beginPath();g.moveTo(...armF);g.lineTo(armF[0]+p.finger[0],armF[1]+p.finger[1]);g.lineWidth=.105;g.strokeStyle=INK;g.stroke();if(k=='keeper'){g.lineWidth=.05;g.strokeStyle='#f5b81f';g.stroke()}}
 if(p.front)p.front(g);
 g.restore();if(p.over)p.over(g);ch.t.needsUpdate=true;ch.m.visible=true}
export const sh=shape;
