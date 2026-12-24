// Original cast, drawn on 2D canvases. Design space 800x1000, soles at (400,970).
export const INK='#2c1c3f';
const TAU=Math.PI*2;
const el=(g,x,y,a,b,r=0)=>{g.beginPath();g.ellipse(x,y,a,b,r,0,TAU)};
const fs=(g,f,w=9,s=INK)=>{g.fillStyle=f;g.fill();if(w){g.lineWidth=w;g.strokeStyle=s;g.stroke()}};
const shade=(h,k)=>{const n=parseInt(h.slice(1),16);const f=v=>Math.max(0,Math.min(255,Math.round(k<0?v*(1+k):v+(255-v)*k)));return `rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`};
function limb(g,a,b,bend,w,col){
  const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;
  const cx=mx-dy/L*bend,cy=my+dx/L*bend;g.lineCap='round';
  for(const [ww,c] of [[w+15,INK],[w,col]]){g.beginPath();g.moveTo(...a);g.quadraticCurveTo(cx,cy,...b);g.lineWidth=ww;g.strokeStyle=c;g.stroke()}
}
export const CAST={
  mech:{skin:'#eab086',suit:'#2b8fa3',boot:'#5a4038',hat:'cap',hatc:'#f2852b',hair:'#cfc8d6',stache:'#efeaf2',belt:'#8a5a35',girth:108},
  loud:{skin:'#ffd6b0',suit:'#f5bd2e',boot:'#6b4a3a',hat:'helmet',hatc:'#fbf6ee',hair:'#e0592a',freckles:1,scarf:'#e5484d',girth:98},
  tall:{skin:'#94603f',suit:'#4fb98a',boot:'#4a3a55',hat:'flat',hair:'#33213d',glasses:1,girth:84,tall:40},
  smol:{skin:'#f3c59c',suit:'#a688e6',boot:'#4a3a55',hat:'bun',hair:'#3a2348',band:'#ff7fa8',girth:94,tall:-55},
};
const D={lh:[255,770],rh:[545,770],lb:18,rb:-18,lf:[350,952],rf:[450,952],rot:0,tilt:0,hx:0,hy:0,look:[0,0],eyes:'open',brow:0,browy:0,mouth:'flat',open:.5,sweat:0,squash:0,lift:0,sit:0};
function hand(g,C,h,prop,side,P){
  if(prop){g.save();g.translate(...h);prop(g,P);g.restore()}
  el(g,h[0],h[1],25,24);fs(g,C.skin,8);
}
export const PROPS={
  wrench:a=>g=>{g.rotate(a);g.lineCap='round';g.beginPath();g.moveTo(0,70);g.lineTo(0,-120);g.lineWidth=40;g.strokeStyle=INK;g.stroke();g.lineWidth=24;g.strokeStyle='#c9d3e2';g.stroke();
    g.beginPath();g.moveTo(-46,-112);g.lineTo(-46,-178);g.lineTo(-18,-190);g.lineTo(-18,-146);g.lineTo(18,-146);g.lineTo(18,-190);g.lineTo(46,-178);g.lineTo(46,-112);g.lineTo(0,-86);g.closePath();fs(g,'#dfe7f2',9);},
  mug:g=>{g.beginPath();g.roundRect(-14,-62,74,72,10);fs(g,'#ff6b5e',8);g.beginPath();g.ellipse(23,-62,36,10,0,0,TAU);fs(g,'#6d3f2a',6);},
  will:s=>g=>{g.rotate(-.08);g.beginPath();g.roundRect(-85,-190*s,175,215*s,8);fs(g,'#fff7df',8);if(s>.8){g.fillStyle=INK;g.font='900 38px LF';g.textAlign='center';g.fillText('MY WILL',2,-140);g.lineWidth=6;g.strokeStyle='#b9a98a';for(let i=0;i<4;i++){g.beginPath();g.moveTo(-60,-105+i*27);g.lineTo(i==3?10:64,-105+i*27);g.stroke()}}},
  point:a=>g=>{g.rotate(a);g.lineCap='round';g.beginPath();g.moveTo(0,0);g.lineTo(0,-48);g.lineWidth=30;g.strokeStyle=INK;g.stroke();g.lineWidth=15;g.strokeStyle='#ffd6b0';g.stroke()},
  stick:g=>{g.lineCap='round';g.beginPath();g.moveTo(0,40);g.lineTo(0,-190);g.lineWidth=22;g.strokeStyle=INK;g.stroke();g.lineWidth=9;g.strokeStyle='#fff';g.stroke()},
};
export function drawChar(g,C,p){
  const P={...D,...p},T=C.tall||0;
  g.clearRect(0,0,800,1000);g.lineJoin='round';g.save();
  g.translate(400,970);g.rotate(P.rot);g.scale(1+P.squash*.5,1-P.squash);g.translate(-400,-970-P.lift);
  const hipY=812,shY=585-T,cx=400;
  if(!P.sit)for(const [h,f,b] of [[[cx-40,hipY],P.lf,6],[[cx+40,hipY],P.rf,-6]]){
    limb(g,h,f,b,30,shade(C.suit,-.22));
    g.beginPath();g.ellipse(f[0]+(f[0]<400?-9:9),f[1]+6,38,20,0,0,TAU);fs(g,C.boot,8);
  }
  const G=C.girth;
  // torso
  g.beginPath();g.moveTo(cx-G*.62,shY-20);g.bezierCurveTo(cx-G*1.15,shY+70,cx-G*1.1,hipY+22,cx-G*.6,hipY+30);
  g.lineTo(cx+G*.6,hipY+30);g.bezierCurveTo(cx+G*1.1,hipY+22,cx+G*1.15,shY+70,cx+G*.62,shY-20);g.closePath();
  fs(g,C.suit,10);g.save();g.clip();
  g.fillStyle=shade(C.suit,-.17);g.beginPath();g.ellipse(cx+G*1.05,hipY-90,G*.62,230,.1,0,TAU);g.fill();
  g.fillStyle=shade(C.suit,.25);g.beginPath();g.ellipse(cx-G*.62,hipY-150,14,70,.12,0,TAU);g.fill();
  g.strokeStyle=shade(C.suit,-.4);g.lineWidth=5;g.beginPath();g.moveTo(cx,shY);g.lineTo(cx,hipY+30);g.stroke();
  g.fillStyle=C.belt||shade(C.suit,-.38);g.fillRect(cx-160,hipY-52,320,26);
  g.fillStyle='#ffd34d';g.fillRect(cx-19,hipY-57,38,36);g.lineWidth=5;g.strokeStyle=INK;g.strokeRect(cx-19,hipY-57,38,36);
  g.fillStyle=shade(C.suit,.35);g.fillRect(cx+22,shY+92,44,40);g.lineWidth=4;g.strokeRect(cx+22,shY+92,44,40);
  g.restore();
  if(C.scarf){g.beginPath();g.ellipse(cx,shY+6,62,24,0,0,TAU);fs(g,C.scarf,8)}
  const sl=[cx-G*.72,shY+34],sr=[cx+G*.72,shY+34];
  const armL=()=>{limb(g,sl,P.lh,P.lb,34,C.suit);hand(g,C,P.lh,P.lp,-1,P)},armR=()=>{limb(g,sr,P.rh,P.rb,34,C.suit);hand(g,C,P.rh,P.rp,1,P)};
  if(P.armsBehind){armL();armR()}
  // head
  g.save();g.translate(cx+P.hx,430-T+P.hy);g.translate(0,130);g.rotate(P.tilt);g.translate(0,-130);
  if(C.hat=='bun'){el(g,0,-172,58,52);fs(g,C.hair,9);}
  for(const s of[-1,1]){el(g,s*150,14,27,33);fs(g,C.skin,8)}
  if(C.hat=='flat'){g.beginPath();g.roundRect(-140,-196,280,150,38);fs(g,C.hair,9)}
  // bean head
  g.beginPath();g.moveTo(-150,-20);g.bezierCurveTo(-155,-190,155,-190,150,-20);g.bezierCurveTo(158,110,92,152,0,152);g.bezierCurveTo(-92,152,-158,110,-150,-20);g.closePath();
  fs(g,P.flush?mix(C.skin,'#ef5a5a',P.flush):C.skin,10);
  g.save();g.clip();g.fillStyle='rgba(120,50,90,.13)';g.beginPath();g.ellipse(118,60,70,170,.25,0,TAU);g.fill();
  g.fillStyle='rgba(255,120,110,.30)';for(const s of[-1,1]){g.beginPath();g.ellipse(s*98,62,27,17,0,0,TAU);g.fill()}
  if(C.hat=='flat'){g.fillStyle=C.hair;g.fillRect(-170,-190,340,92)}
  if(C.hat=='bun'){g.fillStyle=C.hair;g.beginPath();g.moveTo(-170,-190);g.lineTo(170,-190);g.lineTo(165,-20);g.quadraticCurveTo(110,-95,20,-92);g.quadraticCurveTo(-110,-90,-165,-10);g.closePath();g.fill();g.fillStyle=C.band;g.fillRect(-170,-128,340,26)}
  if(C.hat=='cap'){g.fillStyle=C.hair;g.fillRect(-170,-70,48,70);g.fillRect(122,-70,48,70)}
  if(C.hat=='helmet'){g.fillStyle=C.hair;g.beginPath();g.moveTo(-60,-120);g.lineTo(-34,-42);g.lineTo(-6,-84);g.lineTo(18,-34);g.lineTo(44,-86);g.lineTo(70,-120);g.fill()}
  g.restore();
  face(g,C,P);
  if(C.hat=='cap'){g.beginPath();g.moveTo(-158,-58);g.bezierCurveTo(-160,-215,160,-215,158,-58);g.quadraticCurveTo(0,-104,-158,-58);g.closePath();fs(g,C.hatc,10);
    g.beginPath();g.ellipse(6+P.look[0]*8,-66,128,25,0,Math.PI*.98,TAU*1.01);g.quadraticCurveTo(0,-22,-122,-62);fs(g,shade(C.hatc,-.2),9);
    el(g,0,-128,30,26);fs(g,'#fff3d6',7);g.fillStyle='#c8453b';g.font='900 34px LF';g.textAlign='center';g.fillText('H',0,-116);
    el(g,0,-178,12,8);fs(g,shade(C.hatc,-.25),6)}
  if(C.hat=='helmet'){const j=P.hat||0;g.save();g.translate(0,-j*60);g.rotate(j*.25);
    g.beginPath();g.moveTo(-176,-34);g.bezierCurveTo(-190,-245,190,-245,176,-34);g.quadraticCurveTo(150,-92,0,-98);g.quadraticCurveTo(-150,-92,-176,-34);g.closePath();fs(g,C.hatc,10);
    g.save();g.clip();g.fillStyle='#e5484d';g.fillRect(-27,-240,54,170);g.restore();g.lineWidth=6;g.strokeStyle=INK;g.beginPath();g.moveTo(-27,-188);g.lineTo(-27,-97);g.moveTo(27,-188);g.lineTo(27,-97);g.stroke();
    for(const s of[-1,1]){el(g,s*164,-6,27,40);fs(g,'#4a4260',8)}g.restore()}
  if(P.sweat){for(const [x,y,k] of [[-196,-60,1],[190,-90,.8],[208,-10,.6]]){g.beginPath();g.moveTo(x,y-24*k);g.quadraticCurveTo(x+18*k,y+6,x,y+14*k);g.quadraticCurveTo(x-18*k,y+6,x,y-24*k);fs(g,'#8fdcff',5)}}
  g.restore();
  if(!P.armsBehind){armL();armR()}
  g.restore();
}
function mix(a,b,k){const f=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];const A=f(a),B=f(b);return`rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*k)).join()})`}
function face(g,C,P){
  const lx=P.look[0]*13,ly=P.look[1]*13,E=P.eyes;g.strokeStyle=INK;g.lineCap='round';
  for(const s of[-1,1]){const x=s*56,y=-12;
    if(E=='shut'||P.blink){g.lineWidth=9;g.beginPath();g.moveTo(x-26,y+4);g.quadraticCurveTo(x,y+14,x+26,y+4);g.stroke()}
    else if(E=='happy'){g.lineWidth=10;g.beginPath();g.moveTo(x-26,y+12);g.quadraticCurveTo(x,y-24,x+26,y+12);g.stroke()}
    else if(E=='squeeze'){g.lineWidth=10;g.beginPath();g.moveTo(x-s*24,y-16);g.lineTo(x+s*14,y);g.lineTo(x-s*24,y+16);g.stroke()}
    else{const w=E=='wide'?41:33,h=E=='wide'?47:37;el(g,x,y,w,h);fs(g,'#fff',8);
      const pr=E=='wide'?9:15;el(g,x+lx,y+ly,pr,pr*1.1);g.fillStyle=INK;g.fill();if(E!='wide'){el(g,x+lx-5,y+ly-6,4.5,4.5);g.fillStyle='#fff';g.fill()}
      if(E=='flat'){g.save();el(g,x,y,w-3,h-3);g.clip();g.fillStyle=shade(C.skin,-.13);g.fillRect(x-50,y-50,100,42);g.restore();g.lineWidth=9;g.beginPath();g.moveTo(x-w,y-8);g.lineTo(x+w,y-8);g.stroke()}}
    // brow
    g.lineWidth=C.stache?17:12;g.strokeStyle=C.stache?'#b9b0c4':(C.hair||INK);g.beginPath();const by=y-58+P.browy-(E=='wide'?16:0),k=P.brow*16;if(!(C.hat=='flat'&&0)){g.moveTo(x-s*26,by+k);g.lineTo(x+s*26,by-k*.6);g.stroke()}g.strokeStyle=INK;
  }
  if(C.glasses){g.lineWidth=8;g.strokeStyle='#f6d14a';for(const s of[-1,1]){el(g,s*56,-12,50,50);g.stroke()}g.beginPath();g.moveTo(-8,-16);g.lineTo(8,-16);g.stroke();g.strokeStyle=INK}
  if(C.freckles){g.fillStyle='#e08a55';for(const [x,y] of [[-104,40],[-88,52],[-112,58],[104,40],[88,52],[112,58]]){el(g,x,y,5,5);g.fill()}}
  // nose
  if(C.stache){el(g,0,30,25,20);fs(g,shade(C.skin,-.08),7)}
  const my=C.stache?92:80,M=P.mouth;g.lineWidth=9;
  const dark=(w,h,y=my)=>{el(g,0,y,w,h);fs(g,'#7a1f3d',9);g.save();el(g,0,y,w-4,h-4);g.clip();el(g,0,y+h*.8,w*.75,h*.55);g.fillStyle='#ff7d8c';g.fill();g.fillStyle='#fff';if(h>18)g.fillRect(-w*.7,y-h,w*1.4,h*.34);g.restore()};
  if(M=='flat'){g.beginPath();g.moveTo(-30,my);g.lineTo(30,my);g.stroke()}
  if(M=='smile'){g.beginPath();g.moveTo(-42,my-10);g.quadraticCurveTo(0,my+26,42,my-10);g.stroke()}
  if(M=='smirk'){g.beginPath();g.moveTo(-32,my+4);g.quadraticCurveTo(12,my+18,46,my-16);g.stroke()}
  if(M=='frown'){g.beginPath();g.moveTo(-36,my+14);g.quadraticCurveTo(0,my-16,36,my+14);g.stroke()}
  if(M=='grin'){g.beginPath();g.moveTo(-62,my-18);g.quadraticCurveTo(0,my-6,62,my-18);g.quadraticCurveTo(46,my+44,0,my+44);g.quadraticCurveTo(-46,my+44,-62,my-18);g.closePath();fs(g,'#fff',9);g.lineWidth=5;g.beginPath();g.moveTo(-54,my+8);g.quadraticCurveTo(0,my+18,54,my+8);g.stroke()}
  if(M=='talk')dark(30+P.open*10,6+P.open*28);
  if(M=='o')dark(22,28);
  if(M=='scream')dark(58+P.open*6,44+P.open*14,my+4);
  if(M=='kiss'){for(const s of[-1,1]){el(g,0,my+s*10,15,12);fs(g,'#ff6f86',7)}}
  if(M=='teeth'){g.beginPath();g.roundRect(-50,my-18,100,40,14);fs(g,'#fff',9);g.lineWidth=5;for(let i=-1;i<2;i++){g.beginPath();g.moveTo(i*25,my-16);g.lineTo(i*25,my+20);g.stroke()}g.beginPath();g.moveTo(-48,my+2);g.lineTo(48,my+2);g.stroke()}
  if(C.stache){const w=P.puff||0;g.beginPath();g.moveTo(0,48-w*4);g.bezierCurveTo(-34,30,-96,48,-112,94-w*18);g.bezierCurveTo(-74,92,-34,98,0,76);g.bezierCurveTo(34,98,74,92,112,94-w*18);g.bezierCurveTo(96,48,34,30,0,48-w*4);g.closePath();fs(g,C.stache,8)}
}
export function drawElephant(g,t){ // 1000x1000
  g.clearRect(0,0,1000,1000);const S='#9fb0d6',fl=Math.sin(t*5)*.12;g.lineJoin='round';
  g.beginPath();g.roundRect(170,470,660,470,90);fs(g,'#e5604f',12);for(const x of[110,740]){g.beginPath();g.roundRect(x,560,150,370,64);fs(g,'#d14c43',12)}
  el(g,500,720,240,210);fs(g,S,12);el(g,500,755,150,140);fs(g,'#c3d0ec',0);
  for(const s of[-1,1]){el(g,500+s*150,905,86,60);fs(g,S,12);for(let i=-1;i<2;i++){el(g,500+s*150+i*34,930,14,12);fs(g,'#fff',5)}}
  for(const s of[-1,1]){g.save();g.translate(500+s*120,330);g.rotate(s*(.12+fl));el(g,s*140,20,140,175);fs(g,S,12);el(g,s*138,30,90,122);fs(g,'#ffb9c9',0);g.restore()}
  el(g,500,350,180,175);fs(g,S,12);
  g.beginPath();g.roundRect(335,285,140,86,30);fs(g,INK,8);g.beginPath();g.roundRect(525,285,140,86,30);fs(g,INK,8);g.lineWidth=12;g.beginPath();g.moveTo(470,312);g.lineTo(530,312);g.stroke();
  g.lineWidth=9;g.strokeStyle='#8fdcff';g.beginPath();g.moveTo(365,345);g.lineTo(395,308);g.moveTo(555,345);g.lineTo(585,308);g.stroke();
  const tr=[[500,400],[500,560],[650,600],[700,500+Math.sin(t*3)*8]];g.lineCap='round';
  for(const [w,c] of[[98,INK],[76,S]]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(...tr[0]);g.bezierCurveTo(...tr[1],...tr[2],...tr[3]);g.stroke()}
  g.save();g.translate(tr[3][0]+6,tr[3][1]-60);g.beginPath();g.moveTo(-52,-60);g.lineTo(52,-60);g.lineTo(34,60);g.lineTo(-34,60);g.closePath();fs(g,'#ffd35c',9);g.lineWidth=10;g.strokeStyle='#ff6f86';g.beginPath();g.moveTo(8,-40);g.lineTo(38,-120);g.stroke();el(g,-46,-62,26,26);fs(g,'#ff9d3c',7);g.restore();
  g.strokeStyle=INK;g.lineWidth=10;g.beginPath();g.moveTo(400,455);g.quadraticCurveTo(425,490,452,480);g.stroke();
}
export function drawCat(g,s,t){ // 800x640; s = settle squash
  g.clearRect(0,0,800,640);g.save();g.translate(400,600);g.scale(1+s*.12,1-s*.14);g.translate(-400,-600);
  const F='#f59a3e',tw=Math.sin(t*2.5)*18;
  g.lineCap='round';for(const [w,c] of[[62,INK],[42,F]]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(610,520);g.bezierCurveTo(740,500,740,360,680+tw,310);g.stroke()}
  g.beginPath();g.moveTo(150,590);g.bezierCurveTo(130,330,300,300,430,310);g.bezierCurveTo(640,300,690,470,660,590);g.closePath();fs(g,F,12);
  g.fillStyle='#d9772a';for(const x of[440,510,580]){g.beginPath();g.moveTo(x-16,322);g.lineTo(x+22,330);g.lineTo(x+4,412);g.fill()}
  for(const s2 of[-1,1]){g.beginPath();g.moveTo(290+s2*110,240);g.lineTo(290+s2*122,110);g.lineTo(290+s2*30,168);g.closePath();fs(g,F,11)}
  el(g,290,285,150,128);fs(g,F,12);g.fillStyle='#fff3e0';el(g,290,335,70,48);g.fill();
  g.fillStyle='#d9772a';for(const x of[258,290,322]){g.beginPath();g.moveTo(x-9,164);g.lineTo(x+9,164);g.lineTo(x,206);g.fill()}
  g.lineWidth=10;g.strokeStyle=INK;for(const s2 of[-1,1]){g.beginPath();g.moveTo(290+s2*62-26,278);g.quadraticCurveTo(290+s2*62,302,290+s2*62+26,278);g.stroke()}
  g.beginPath();g.moveTo(278,314);g.lineTo(302,314);g.lineTo(290,328);g.closePath();fs(g,'#ff7d8c',5);
  g.lineWidth=7;g.beginPath();g.moveTo(262,340);g.quadraticCurveTo(278,356,290,336);g.quadraticCurveTo(302,356,318,340);g.stroke();
  g.lineWidth=5;for(const s2 of[-1,1])for(const k of[-1,1]){g.beginPath();g.moveTo(290+s2*82,326+k*8);g.lineTo(290+s2*160,322+k*20);g.stroke()}
  for(const x of[230,350]){el(g,x,585,48,26);fs(g,'#fff3e0',9)}
  g.restore();
}
export function drawSheep(g,look){ // 600x600
  g.clearRect(0,0,600,600);for(const x of[210,270,340,400]){g.fillStyle=INK;g.fillRect(x-11,440,24,130)}
  g.beginPath();for(let i=0;i<14;i++){const a=i/14*TAU,x=310+Math.cos(a)*160,y=350+Math.sin(a)*100;g.moveTo(x+52,y);g.arc(x,y,52,0,TAU)}g.lineWidth=20;g.strokeStyle=INK;g.stroke();g.fillStyle='#fffaf0';g.fill();el(g,310,350,170,110);g.fill();
  g.save();g.translate(180,270);g.rotate(-look*.5);el(g,0,0,62,80);fs(g,'#4b3b5e',9);for(const s of[-1,1]){el(g,s*78,-22,32,17,s*.4);fs(g,'#4b3b5e',8);el(g,s*24,-14,19,22);fs(g,'#fff',5);el(g,s*24,-14-look*10,7,8);fs(g,INK,0)}el(g,0,-72,44,28);fs(g,'#fffaf0',8);g.restore();
}
export function drawSnail(g,t){ // 300x220
  g.clearRect(0,0,300,220);const s=Math.sin(t*4)*6;g.lineCap='round';g.beginPath();g.moveTo(30,195);g.lineTo(235+s,195);g.quadraticCurveTo(275+s,190,268+s,120);g.quadraticCurveTo(240+s,110,232+s,150);g.lineTo(60,165);g.closePath();fs(g,'#ffe0a3',8);
  g.lineWidth=7;g.strokeStyle=INK;for(const k of[0,24]){g.beginPath();g.moveTo(246+s+k*.7,118);g.lineTo(240+s+k*1.4,80);g.stroke();el(g,240+s+k*1.4,76,10,10);fs(g,'#fff',6)}
  el(g,130,120,76,72);fs(g,'#ff8fae',8);g.lineWidth=8;g.beginPath();for(let a=0;a<13;a+=.2){const r=60-a*4.4;g.lineTo(130+Math.cos(a)*r,122+Math.sin(a)*r)}g.stroke();
}
export function drawArm(g,C,grip){ // 1500x600, hand at (150,300), sleeve exits right
  g.clearRect(0,0,1500,600);g.lineCap='butt';g.lineJoin='round';
  g.beginPath();g.moveTo(230,235);g.lineTo(1540,120);g.lineTo(1540,500);g.lineTo(230,368);g.closePath();fs(g,C.suit,13);
  g.beginPath();g.roundRect(205,222,56,160,22);fs(g,shade(C.suit,.3),12);
  if(grip){el(g,140,300,82,80);fs(g,C.skin,12);g.lineWidth=9;for(let i=0;i<3;i++){g.beginPath();g.moveTo(68,268+i*32);g.quadraticCurveTo(104,262+i*32,124,272+i*32);g.stroke()}}
  else{g.lineCap='round';for(const[w,c]of[[66,INK],[42,C.skin]]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(150,280);g.lineTo(42,262);g.stroke()}el(g,160,305,66,68);fs(g,C.skin,12);g.lineWidth=9;g.strokeStyle=INK;for(let i=0;i<2;i++){g.beginPath();g.moveTo(108,306+i*28);g.quadraticCurveTo(136,300+i*28,150,310+i*28);g.stroke()}}
}
