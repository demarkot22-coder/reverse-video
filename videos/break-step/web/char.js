// Cast: 2D bean-head characters drawn on canvas, 800x1000 design units, soles at y=965.
import {clamp,lerp,TAU} from './util.js';
const K='#17131f';
export const CAST={
 hero:{jac:'#2f8f5b',dk:'#1f6b45',hair:'#d9702b',hat:'shako',freckle:1},
 sgt:{jac:'#c8323f',dk:'#8f1f33',hair:'#4a3328',hat:'shako',mous:1,sash:1,big:1.12},
 a:{jac:'#2f8f5b',dk:'#1f6b45',hair:'#2b2230',hat:'shako'},
 b:{jac:'#2f8f5b',dk:'#1f6b45',hair:'#6b4426',hat:'shako',side:1},
 c:{jac:'#2f8f5b',dk:'#1f6b45',hair:'#e0b04a',hat:'shako',mous2:1},
 d:{jac:'#2f8f5b',dk:'#1f6b45',hair:'#51382c',hat:'shako',beard:1},
 kid:{jac:'#ffc93c',dk:'#e59a1c',hair:'#8a4b2a',hat:'bow',kid:1},
};
const st=(c,w=13,col=K)=>{c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round'};
const ell=(c,x,y,a,b,r=0)=>{c.beginPath();c.ellipse(x,y,a,b,r,0,TAU)};
function limb(c,x0,y0,kx,ky,x1,y1,w=14){st(c,w);c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(kx,ky,x1,y1);c.stroke()}
function shako(c,o,s){ // drawn relative to head centre
 c.save();c.translate(0,-92);c.rotate(s.hatT||0);c.translate(0,-(s.hatUp||0));
 const back=s.back;
 // plume
 c.save();c.translate(-4,-150);c.rotate((s.plume||0)*.35);st(c,11);
 c.beginPath();c.moveTo(-13,6);c.bezierCurveTo(-40,-40,-22,-92,6,-100);c.bezierCurveTo(38,-86,36,-36,13,6);c.closePath();
 c.fillStyle=o.sash?'#fff4e2':'#57c46a';c.fill();c.stroke();st(c,5,o.sash?'#d8c7ae':'#2f8f5b');c.beginPath();c.moveTo(0,-10);c.quadraticCurveTo(-8,-45,6,-76);c.moveTo(4,-14);c.quadraticCurveTo(18,-40,16,-62);c.stroke();c.restore();
 st(c,13);c.beginPath();c.moveTo(-108,18);c.lineTo(-122,-128);c.quadraticCurveTo(0,-168,122,-128);c.lineTo(108,18);c.quadraticCurveTo(0,46,-108,18);c.closePath();
 const g=c.createLinearGradient(-120,0,120,0);g.addColorStop(0,'#4a4868');g.addColorStop(.35,'#35324d');g.addColorStop(1,'#1f1c31');c.fillStyle=g;c.fill();c.stroke();
 st(c,11,'#c8323f');c.beginPath();c.moveTo(-114,-112);c.quadraticCurveTo(0,-148,114,-112);c.stroke();
 if(!back){
  st(c,7);c.save();c.translate((s.lx||0)*26,-52);c.beginPath();for(let i=0;i<16;i++){const r=i%2?24:38,a=i*TAU/16;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.fillStyle='#ffe08a';c.fill();c.stroke();ell(c,0,0,11,11);c.fillStyle='#c8323f';c.fill();c.restore();
  st(c,12);c.beginPath();c.moveTo(-112,14);c.quadraticCurveTo((s.lx||0)*30,64,112,14);c.quadraticCurveTo((s.lx||0)*50,96,-112,14);c.closePath();c.fillStyle='#2a2740';c.fill();c.stroke();
 }
 c.restore()}
function eye(c,x,y,f,s,side){
 const bl=s.blink;const lookx=(s.ex||0)*9,looky=(s.ey||0)*7;
 if(bl&&!['happy','laugh','whistle','wince'].includes(f)){st(c,9);c.beginPath();c.moveTo(x-22,y+2);c.quadraticCurveTo(x,y+12,x+22,y+2);c.stroke();return}
 if(f=='shock'||f=='worry'||f=='dizzy'){const r=f=='shock'?36:30;ell(c,x,y,r,r);c.fillStyle='#fff';c.fill();st(c,9);c.stroke();
  if(f=='dizzy'){st(c,6);c.beginPath();for(let a=0;a<11;a+=.4)c.lineTo(x+Math.cos(a+(s.spin||0))*a*2.1,y+Math.sin(a+(s.spin||0))*a*2.1);c.stroke();return}
  ell(c,x+lookx,y+looky,f=='shock'?8:12,f=='shock'?8:12);c.fillStyle=K;c.fill();return}
 if(f=='happy'||f=='laugh'||f=='whistle'){st(c,11);c.beginPath();c.moveTo(x-24,y+8);c.quadraticCurveTo(x,y-24,x+24,y+8);c.stroke();return}
 if(f=='wince'){st(c,11);c.beginPath();c.moveTo(x-20*side,y-16);c.lineTo(x+16*side,y);c.lineTo(x-20*side,y+16);c.stroke();return}
 ell(c,x+lookx,y+looky,14,19);c.fillStyle=K;c.fill();ell(c,x+lookx-4,y+looky-7,4.5,5.5);c.fillStyle='#fff';c.fill();
 if(f=='flat'||f=='smug'){c.fillStyle='#fbfaff';c.fillRect(x-28,y-26,56,f=='flat'?20:17);st(c,9);c.beginPath();c.moveTo(x-25,y-7);c.lineTo(x+25,y-7);c.stroke()}
}
function brow(c,x,y,f,side){st(c,13);const m={angry:[-26,14],shout:[-26,14],worry:[16,-14],shock:[-6,-22],sad:[16,-12],smug:[side>0?-22:2,side>0?-12:2],flat:[0,0],happy:[-6,-10],laugh:[-4,-12],wince:[-10,14],proud:[-4,-12],whistle:[-4,-14]}[f]||[0,0];
 // m: [outer rise, inner drop]
 const oy=m[0]<0&&(f=='angry'||f=='shout'||f=='wince')?-14:(m[0]>0?10:0), iy=(f=='angry'||f=='shout'||f=='wince')?14:(m[0]>0?-12:m[1]);
 c.beginPath();c.moveTo(x+side*30,y+oy+(m[1]<0&&m[0]<0?m[1]:0));c.quadraticCurveTo(x,y+(oy+iy)/2-6+(m[1]<0&&m[0]<0?m[1]:0),x-side*26,y+iy+(m[1]<0&&m[0]<0?m[1]*.0:0));c.stroke()}
function mouth(c,x,y,f,s){st(c,10);const o=s.mo||0;
 if(f=='shout'||(o>0&&f!='laugh')){const h=lerp(16,62,o||.8),w=lerp(34,58,o||.8);c.beginPath();c.moveTo(x-w,y-h*.35);c.quadraticCurveTo(x,y-h*.75,x+w,y-h*.35);c.quadraticCurveTo(x+w*.9,y+h,x,y+h);c.quadraticCurveTo(x-w*.9,y+h,x-w,y-h*.35);c.closePath();c.fillStyle='#5c1330';c.fill();c.save();c.clip();ell(c,x,y+h,w*.7,h*.5);c.fillStyle='#ff6b7d';c.fill();c.fillStyle='#fff';c.fillRect(x-w,y-h*.8,w*2,h*.36);c.restore();c.stroke();return}
 if(f=='angry'){c.beginPath();c.roundRect(x-44,y-16,88,38,14);c.fillStyle='#fff';c.fill();c.stroke();st(c,6);for(let i=-1;i<2;i++){c.beginPath();c.moveTo(x+i*22,y-14);c.lineTo(x+i*22,y+20);c.stroke()}c.beginPath();c.moveTo(x-42,y+3);c.lineTo(x+42,y+3);c.stroke();return}
 if(f=='laugh'){const h=44+o*14;c.beginPath();c.moveTo(x-62,y-16);c.quadraticCurveTo(x,y-4,x+62,y-16);c.quadraticCurveTo(x+50,y+h,x,y+h);c.quadraticCurveTo(x-50,y+h,x-62,y-16);c.closePath();c.fillStyle='#5c1330';c.fill();c.save();c.clip();ell(c,x,y+h,38,24);c.fillStyle='#ff6b7d';c.fill();c.fillStyle='#fff';c.fillRect(x-70,y-24,140,22);c.restore();c.stroke();return}
 if(f=='whistle'){ell(c,x,y+4,13,15);c.fillStyle='#5c1330';c.fill();st(c,9);c.stroke();return}
 if(f=='shock'){ell(c,x,y+12,20,28);c.fillStyle='#5c1330';c.fill();c.stroke();return}
 if(f=='worry'||f=='dizzy'){c.beginPath();c.moveTo(x-38,y+8);for(let i=1;i<=6;i++)c.lineTo(x-38+i*12.6,y+8+(i%2?-10:6));c.stroke();return}
 if(f=='wince'){c.beginPath();c.moveTo(x-34,y+14);c.quadraticCurveTo(x,y-12,x+34,y+14);c.stroke();return}
 if(f=='happy'||f=='proud'){c.beginPath();c.moveTo(x-42,y-4);c.quadraticCurveTo(x,y+36,x+42,y-4);c.stroke();return}
 if(f=='smug'){c.beginPath();c.moveTo(x-26,y+6);c.quadraticCurveTo(x+14,y+16,x+38,y-10);c.stroke();return}
 if(f=='sad'){c.beginPath();c.moveTo(x-28,y+12);c.quadraticCurveTo(x,y-10,x+28,y+12);c.stroke();return}
 c.beginPath();c.moveTo(x-24,y+3);c.lineTo(x+24,y+3);c.stroke()}

/** s: {o,f,lx,ly,ex,ey,blink,mo,ph,step,side,arms:[[hx,hy,bend],[..]],lean,ht,hatT,hatUp,noHat,back,prop,sweat,wet,sit,red} */
export function drawChar(c,s){
 const o=CAST[s.o],W=800;c.save();
 const kid=o.kid?.72:1;c.translate(400,965);c.scale((o.big||1)*kid,kid*(o.big?1.04:1));c.translate(-400,-965);
 const lean=s.lean||0,cx=400;
 // legs
 const ph=s.ph,step=s.step??1;let L=[-46,0,0],R=[46,0,0],bob=0;
 if(ph!=null){const a=Math.sin(ph*TAU),up=x=>Math.pow(Math.max(0,x),.7);L=[-46+(s.side||0)*70*Math.cos(ph*TAU),up(a)*150*step,1];R=[46-(s.side||0)*70*Math.cos(ph*TAU),up(-a)*150*step,1];bob=-Math.abs(a)*14*step}
 if(s.feet){L=[s.feet[0][0],s.feet[0][1]];R=[s.feet[1][0],s.feet[1][1]]}
 const hy=742+bob;const fd=(s.lx||0);
 c.save();
 const foot=(p,sd)=>{const fx=cx+p[0],fy=955-p[1],hx=cx+sd*44+lean*30;const kx=(hx+fx)/2+sd*(8+p[1]*.42)+fd*p[1]*.3,ky=(hy+fy)/2-p[1]*.35;limb(c,hx,hy-16,kx,ky,fx,fy);ell(c,fx+sd*8+fd*16,fy-3,32,17,s.toe?sd*s.toe:0);c.fillStyle=K;c.fill();ell(c,fx+sd*8+fd*16-8,fy-9,10,4);c.fillStyle='#5b5874';c.fill()};
 if(!s.sit){foot(L,-1);foot(R,1)}
 c.restore();
 // upper body group
 c.save();c.translate(cx,hy);c.rotate(lean*.35);c.translate(-cx,-hy);c.translate(0,bob);
 const sh=[[cx-86,505],[cx+86,505]];
 const arms=s.arms||[[-60,170,-34],[60,170,34]];
 const hand=i=>[sh[i][0]+arms[i][0],sh[i][1]+arms[i][1]];
 // rifle behind
 if(s.prop=='rifle'){const h=hand(1);c.save();c.translate(h[0]-8,h[1]);c.rotate(.13);st(c,12);c.beginPath();c.roundRect(-11,-430,14,300,5);c.fillStyle='#8d93ad';c.fill();c.stroke();c.beginPath();c.moveTo(-15,-190);c.lineTo(9,-190);c.lineTo(14,-10);c.lineTo(30,70);c.lineTo(-20,76);c.lineTo(-17,-10);c.closePath();c.fillStyle='#a5602f';c.fill();c.stroke();c.restore()}
 const arm=i=>{const h=hand(i),a=arms[i];const mx=(sh[i][0]+h[0])/2+(a[2]||0),my=(sh[i][1]+h[1])/2+(a[3]||0);limb(c,sh[i][0]+(i?-8:8),sh[i][1],mx,my,h[0],h[1],15);ell(c,h[0],h[1],16,16);c.fillStyle=K;c.fill()};
 const front=arms.map(a=>a[4]);
 if(!front[0])arm(0);if(!front[1])arm(1);
 if(o.kid){st(c,13);c.beginPath();c.moveTo(cx-58,470);c.quadraticCurveTo(cx-90,620,cx-140,752);c.quadraticCurveTo(cx,800,cx+140,752);c.quadraticCurveTo(cx+90,620,cx+58,470);c.closePath();c.fillStyle=o.jac;c.fill();c.stroke();st(c,8,'#fff3c4');c.beginPath();c.moveTo(cx-128,728);c.quadraticCurveTo(cx,772,cx+128,728);c.stroke();for(const[x,y]of[[-40,600],[30,640],[-60,680],[70,700],[0,560]]){ell(c,cx+x,y,9,9);c.fillStyle='#fff3c4';c.fill()}}
 else{
 // body bean
 const body=()=>{c.beginPath();c.moveTo(cx-78,452);c.bezierCurveTo(cx-140,520,cx-140,700,cx-112,742);c.bezierCurveTo(cx-70,782,cx+70,782,cx+112,742);c.bezierCurveTo(cx+140,700,cx+140,520,cx+78,452);c.closePath()};
 st(c,14);body();c.fillStyle=o.jac;c.fill();c.save();c.clip();
 const g=c.createLinearGradient(cx-140,0,cx+140,0);g.addColorStop(0,'rgba(255,255,255,.16)');g.addColorStop(.45,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(10,5,50,.34)');c.fillStyle=g;c.fillRect(200,400,400,400);
 // cloth hatching
 st(c,3,'rgba(10,20,30,.18)');for(let i=0;i<9;i++){c.beginPath();c.moveTo(cx+60+i*9,560+i*8);c.lineTo(cx+88+i*7,640+i*12);c.stroke()}
 const sx=(s.back?0:(s.lx||0)*22);
 if(s.back){st(c,11);c.beginPath();c.roundRect(cx-82,500,164,150,18);c.fillStyle='#7a5636';c.fill();c.stroke();c.beginPath();c.roundRect(cx-92,470,184,48,22);c.fillStyle='#b9b4c8';c.fill();c.stroke();st(c,8);c.beginPath();c.moveTo(cx-40,520);c.lineTo(cx-40,640);c.moveTo(cx+40,520);c.lineTo(cx+40,640);c.stroke();}
 else{
  st(c,24);c.beginPath();c.moveTo(cx-100,470);c.lineTo(cx+112,700);c.stroke();st(c,13,o.sash?'#fff':'#4b4660');c.beginPath();c.moveTo(cx-100,470);c.lineTo(cx+112,700);c.stroke();
  for(let r=0;r<4;r++){ell(c,cx+sx,512+r*52,10,10);c.fillStyle='#ffe08a';c.fill();st(c,5);c.stroke()}
  st(c,7,o.sash?'#ffd25e':'#c8323f');for(let r=0;r<3;r++){c.beginPath();c.moveTo(cx+sx-44,512+r*52);c.lineTo(cx+sx-16,512+r*52);c.moveTo(cx+sx+16,512+r*52);c.lineTo(cx+sx+44,512+r*52);c.stroke()}
 }
 if(o.sash&&!s.back){st(c,7,'#ffd25e');for(let k=0;k<3;k++){c.beginPath();c.moveTo(cx-118,560+k*20);c.lineTo(cx-94,580+k*20);c.lineTo(cx-70,560+k*20);c.stroke()}}
 st(c,10);c.beginPath();c.moveTo(cx-140,694);c.quadraticCurveTo(cx,730,cx+140,694);c.lineTo(cx+140,722);c.quadraticCurveTo(cx,760,cx-140,722);c.closePath();c.fillStyle=o.sash?'#5a2a7c':'#3b3650';c.fill();c.stroke();
 if(!s.back){c.beginPath();c.roundRect(cx+sx-20,706,40,34,6);c.fillStyle='#ffe08a';c.fill();st(c,7);c.stroke()}
 if(s.wet){c.fillStyle='rgba(30,70,190,.28)';c.fillRect(200,400,400,400)}
 c.restore();st(c,14);body();c.stroke();
 // collar
 st(c,11);c.beginPath();c.moveTo(cx-74,452);c.quadraticCurveTo(cx,492,cx+74,452);c.lineTo(cx+66,432);c.lineTo(cx-66,432);c.closePath();c.fillStyle=o.sash?'#ffd25e':'#c8323f';c.fill();c.stroke();}
 // head
 c.save();c.translate(cx+lean*40,440);c.rotate(s.ht||0);c.translate(0,-118);
 const hx=(s.lx||0)*34,hyy=(s.ly||0)*22;const RX=138,RY=130;
 if(o.kid){for(const d of[-1,1]){st(c,12);ell(c,d*158,10,40,58,d*.35+(s.ht||0));c.fillStyle=o.hair;c.fill();c.stroke()}}
 ell(c,0,0,RX,RY);c.fillStyle=s.red?`rgb(${255},${Math.round(250-150*s.red)},${Math.round(255-150*s.red)})`:'#fbfaff';c.fill();c.save();c.clip();
 // shade crescent
 c.globalAlpha=.55;c.beginPath();c.rect(-200,-200,400,400);c.ellipse(-22,-20,RX+6,RY+4,0,0,TAU,true);c.fillStyle=s.red?'#c03050':'#c4c5e4';c.fill('evenodd');c.globalAlpha=1;
 c.fillStyle=o.hair;
 if(s.back){c.fillRect(-160,-160,320,215);st(c,6,'rgba(0,0,0,.25)');for(let i=-5;i<6;i++){c.beginPath();c.moveTo(i*26,-60);c.quadraticCurveTo(i*28,10,i*24,48);c.stroke()}}
 else if(o.kid){st(c,10);c.beginPath();c.moveTo(-160,10);c.quadraticCurveTo(-90,-50,hx-10,-90);c.quadraticCurveTo(90,-50,160,10);c.lineTo(160,-160);c.lineTo(-160,-160);c.closePath();c.fill();c.stroke()}
 else{st(c,9);for(const d of[-1,1]){const off=hx*.9;c.beginPath();c.moveTo(d*170,-100);c.lineTo(d*96+off,-100);c.quadraticCurveTo(d*88+off,-40,d*104+off,o.side?40:-4);c.lineTo(d*170,o.side?50:20);c.closePath();c.fill();c.stroke()}
  if(o.beard){c.beginPath();c.moveTo(-170,0);c.lineTo(-112+hx,-10);c.quadraticCurveTo(-100+hx,60,-60+hx,58);c.lineTo(60+hx,58);c.quadraticCurveTo(100+hx,60,112+hx,-10);c.lineTo(170,0);c.lineTo(170,170);c.lineTo(-170,170);c.closePath();c.fill();c.stroke()}}
 c.restore();st(c,14);ell(c,0,0,RX,RY);c.stroke();
 if(o.freckle&&!s.back){ // messy fringe poking out
  st(c,9);c.fillStyle=o.hair;c.beginPath();c.moveTo(-104,-70);c.lineTo(-92+hx*.5,-26);c.lineTo(-60+hx*.6,-58);c.lineTo(-38+hx*.8,-18);c.lineTo(-8+hx*.8,-60);c.lineTo(24+hx*.7,-30);c.lineTo(52+hx*.6,-68);c.lineTo(100,-74);c.closePath();c.fill();c.stroke();
  for(const d of[-1,1])for(const[x,y]of[[62,34],[78,42],[70,54]]){ell(c,hx+d*x,y+hyy,4.5,4.5);c.fillStyle='#e58a55';c.fill()}}
 if(!s.back){const f=s.f||'flat';const ex=48,ey=2+hyy;
  c.save();c.translate(hx,0);eye(c,-ex,ey,f,s,-1);eye(c,ex,ey,f,s,1);const by=ey-(f=='shock'?52:42);if(!(o.freckle&&f=='flat')||1){brow(c,-ex,by,f,-1);brow(c,ex,by,f,1)}
  if(f=='laugh'||f=='happy'||f=='whistle'){for(const d of[-1,1]){ell(c,d*86,ey+30,19,11);c.fillStyle='rgba(255,120,130,.5)';c.fill()}}
  mouth(c,0,ey+(o.beard?74:66),f,s);
  if(o.mous){st(c,9);c.fillStyle=o.hair;const y=ey+40;c.beginPath();c.moveTo(0,y-12);c.bezierCurveTo(-40,y-30,-80,y+16,-98,y-16);c.bezierCurveTo(-92,y+38,-34,y+34,0,y+12);c.bezierCurveTo(34,y+34,92,y+38,98,y-16);c.bezierCurveTo(80,y+16,40,y-30,0,y-12);c.closePath();c.fill();c.stroke()}
  if(o.mous2){st(c,8);c.fillStyle=o.hair;const y=ey+42;c.beginPath();c.moveTo(-46,y+10);c.quadraticCurveTo(0,y-26,46,y+10);c.quadraticCurveTo(0,y+4,-46,y+10);c.closePath();c.fill();c.stroke()}
  c.restore()}
 if(o.hat=='shako'&&!s.noHat)shako(c,o,s);
 else if(o.hat=='shako'){st(c,11);c.fillStyle=o.hair;c.beginPath();c.moveTo(-128,-40);c.lineTo(-112,-96);c.lineTo(-86,-94);c.lineTo(-70,-140);c.lineTo(-34,-122);c.lineTo(-6,-166);c.lineTo(22,-124);c.lineTo(62,-146);c.lineTo(76,-100);c.lineTo(116,-98);c.lineTo(128,-40);c.quadraticCurveTo(60,-84+(s.back?80:0),0,-76+(s.back?80:0));c.quadraticCurveTo(-70,-80+(s.back?80:0),-128,-40);c.closePath();c.fill();c.stroke()}
 if(o.hat=='bow'){st(c,11);c.fillStyle='#ff5d73';for(const d of[-1,1]){c.beginPath();c.moveTo(20,-122);c.quadraticCurveTo(20+d*40,-190,20+d*80,-160);c.quadraticCurveTo(20+d*84,-110,20,-122);c.closePath();c.fill();c.stroke()}ell(c,20,-126,16,16);c.fill();c.stroke()}
 if(s.sweat)for(const[x,y,k]of[[150,-60,1],[-156,-20,.8]]){const yy=y+(s.sweat%1)*50;st(c,7);c.beginPath();c.moveTo(x,yy-26*k);c.quadraticCurveTo(x+24*k,yy+10*k,x,yy+18*k);c.quadraticCurveTo(x-24*k,yy+10*k,x,yy-26*k);c.fillStyle='#7fd3ff';c.fill();c.stroke()}
 c.restore();
 if(front[0])arm(0);if(front[1])arm(1);
 if(s.prop=='baton'){const h=hand(1);c.save();c.translate(h[0],h[1]);c.rotate(s.pr??.6);st(c,11);c.beginPath();c.roundRect(-9,-190,18,230,9);c.fillStyle='#a5602f';c.fill();c.stroke();ell(c,0,-196,20,20);c.fillStyle='#ffe08a';c.fill();c.stroke();c.restore();ell(c,h[0],h[1],17,17);c.fillStyle=K;c.fill()}
 c.restore();c.restore()}
