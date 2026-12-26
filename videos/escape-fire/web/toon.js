// 2D cast, drawn on a 1000x1200 design canvas, soles at (0,0) after translate(500,1130). 1 unit = 0.0024 m
const INK='#1a1420';
const TAU=Math.PI*2, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t;
export const hash=n=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s)};
const P=(g,f)=>{g.beginPath();f(g);};
const fs=(g,fill,lw=11,st=INK)=>{if(fill){g.fillStyle=fill;g.fill();}if(lw){g.lineWidth=lw;g.strokeStyle=st;g.stroke();}};
const ell=(g,x,y,rx,ry,fill,lw=11,rot=0)=>{P(g,g=>g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot,0,TAU));fs(g,fill,lw);};
const line=(g,pts,lw=11,st=INK)=>{P(g,g=>{g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)pts[i].length>2?g.quadraticCurveTo(...pts[i]):g.lineTo(...pts[i]);});g.lineWidth=lw;g.strokeStyle=st;g.stroke();};

export const OUTFITS={
 hero:{body:'#f2b632',body2:'#c98316',w:92,wb:112,susp:'#7a3b22',pants:'#3c5a86',scarf:'#1fa39a',hair:'#c5522a',hairStyle:'shag'},
 boss:{body:'#9c2f45',body2:'#6d1c36',w:120,wb:150,coat:1,buttons:'#f3c64b',hair:'#4a3430',beard:'#4a3430',hat:'tall'},
 ma:{body:'#4f86d9',body2:'#335cab',w:88,wb:165,dress:1,apron:'#fff3df',hair:'#7b4526',hat:'bonnet'},
 will:{body:'#4f9a5b',body2:'#2f6d44',w:82,wb:98,vest:1,hair:'#a9a3a8',hairStyle:'bald',specs:1,hat:'derby',mo:'#a9a3a8'},
 dan:{body:'#e9e2d2',body2:'#b9ab98',w:112,wb:120,stripes:'#d2574a',pants:'#6d5140',hair:'#2f2733',hairStyle:'short',hat:'bandana',mo:'#2f2733'},
 kid:{body:'#ee7f3a',body2:'#b9501f',w:86,wb:98,pants:'#5b4a7a',hair:'#8a5a2c',hat:'coon'}
};

function ik(ax,ay,bx,by,l1,l2,s){let dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||1;const m=(l1+l2)*.995;if(d>m){bx=ax+dx*m/d;by=ay+dy*m/d;dx=bx-ax;dy=by-ay;d=m;}
 const a=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),b=Math.atan2(dy,dx)+a*s;return[ax+Math.cos(b)*l1,ay+Math.sin(b)*l1,bx,by];}
function limb(g,ax,ay,bx,by,l1,l2,s,lw=19){const[kx,ky,ex,ey]=ik(ax,ay,bx,by,l1,l2,s);g.lineCap=g.lineJoin='round';
 P(g,g=>{g.moveTo(ax,ay);g.quadraticCurveTo(lerp(ax,kx,.85),lerp(ay,ky,.85),lerp(kx,ex,.12),lerp(ky,ey,.12));g.lineTo(ex,ey);});g.strokeStyle=INK;g.lineWidth=lw;g.stroke();return[ex,ey];}

// toon flame, base at (x,y), height h
export function flame2D(g,x,y,h,t,seed=0){if(h<3)return;const w=h*.36;
 [['#e8421f',1],['#ff8a1c',.76],['#ffd23c',.5],['#fff6c4',.25]].forEach(([c,k],i)=>{const s=Math.sin(t*13+seed)*w*.28*k,s2=Math.sin(t*17+seed*2+1)*w*.2*k,H=h*k*(1+.08*Math.sin(t*21+seed));
  P(g,g=>{g.moveTo(x,y);g.bezierCurveTo(x-w*k*1.25,y,x-w*k*1.1+s2,y-H*.45,x-w*k*.15+s,y-H*.68);g.quadraticCurveTo(x+s*1.3,y-H*.85,x+s*2,y-H);g.bezierCurveTo(x+w*k*.55+s,y-H*.7,x+w*k*1.4+s2,y-H*.4,x+w*k*.8,y-H*.1);g.quadraticCurveTo(x+w*k*.5,y,x,y);});
  g.fillStyle=c;g.fill();if(i==0){g.lineWidth=Math.min(9,h*.045);g.strokeStyle='#7d1713';g.stroke();}});}
export function smoke2D(g,x,y,n,t,s=1,a=.8){for(let i=0;i<n;i++){const u=(t*.7+i/n)%1;g.globalAlpha=a*(1-u)*Math.min(1,u*6);ell(g,x+Math.sin(u*7+i)*16*s*(1+u),y-u*150*s,(8+u*26)*s,(8+u*24)*s,'#cfc6cf',0);}g.globalAlpha=1;}

function eye(g,x,y,mode,lx,ly,side,s=1){g.fillStyle=INK;
 const lid=(k)=>{g.save();P(g,g=>g.rect(x-40,y-19+38*k,80,60));g.clip();ell(g,x+lx*5,y+ly*4,14*s,20*s,INK,0);g.restore();line(g,[[x-22*s,y-19+38*k],[x+22*s,y-19+38*k]],8);};
 if(mode=='open'){ell(g,x+lx*5,y+ly*5,13*s,19*s,INK,0);ell(g,x+lx*5+4,y+ly*5-7,4,5,'#fff',0);}
 else if(mode=='half')lid(.42);
 else if(mode=='wide'){ell(g,x,y,29*s,31*s,'#fff',8);ell(g,x+lx*12,y+ly*13,9*s,10*s,INK,0);}
 else if(mode=='closed')line(g,[[x-20,y+3],[x,y+13,x+20,y+3]],8);
 else if(mode=='happy')line(g,[[x-20,y+8],[x,y-18,x+20,y+8]],9);
 else if(mode=='angry'){g.save();P(g,g=>{g.moveTo(x-32,y-(side<0?18:4)+0);g.lineTo(x+32,y-(side<0?4:18));g.lineTo(x+32,y+40);g.lineTo(x-32,y+40);});g.clip();ell(g,x+lx*5,y+ly*4,14*s,20*s,INK,0);g.restore();}
 else if(mode=='squeeze')line(g,side<0?[[x-18,y-14],[x+14,y],[x-18,y+14]]:[[x+18,y-14],[x-14,y],[x+18,y+14]],8);
}
function brow(g,x,y,side,b){ // b: -1 angry .. 1 worried, y offset incl.
 const k=b.a||0,dy=b.y||0;line(g,[[x-24,y-38+dy+side*k*11],[x+24,y-38+dy-side*k*11]],b.w||10);}
function mouth(g,x,y,m,t,open){
 const o=open??(.5+.5*Math.sin(t*23)*Math.sin(t*11+1));
 if(m=='flat')line(g,[[x-20,y],[x+20,y]],8);
 else if(m=='smirk')line(g,[[x-22,y+3],[x+4,y+8,x+26,y-10]],8);
 else if(m=='smile')line(g,[[x-28,y-6],[x,y+22,x+28,y-6]],8);
 else if(m=='frown')line(g,[[x-24,y+8],[x,y-12,x+24,y+8]],8);
 else if(m=='wavy')line(g,[[x-28,y],[x-18,y-10,x-9,y],[x,y+10,x+9,y],[x+18,y-10,x+28,y]],8);
 else if(m=='o')ell(g,x,y+4,14,18,'#5a1626',8);
 else if(m=='grin'){P(g,g=>{g.moveTo(x-40,y-12);g.quadraticCurveTo(x,y-4,x+40,y-12);g.quadraticCurveTo(x+30,y+30,x,y+30);g.quadraticCurveTo(x-30,y+30,x-40,y-12);});fs(g,'#fff',8);line(g,[[x-34,y+7],[x,y+12,x+34,y+7]],4);[-18,0,18].forEach(d=>line(g,[[x+d,y-7],[x+d*.9,y+26]],4));}
 else if(m=='grit'){P(g,g=>g.roundRect(x-34,y-12,68,30,12));fs(g,'#fff',8);line(g,[[x-32,y+3],[x+32,y+3]],4);[-16,0,16].forEach(d=>line(g,[[x+d,y-11],[x+d,y+17]],4));}
 else if(m=='shout'||m=='talk'){const h=m=='shout'?18+26*o:6+20*o,w=m=='shout'?34:24;P(g,g=>{g.moveTo(x-w,y-8);g.quadraticCurveTo(x,y-16,x+w,y-8);g.bezierCurveTo(x+w,y+h,x+w*.5,y+h+6,x,y+h+6);g.bezierCurveTo(x-w*.5,y+h+6,x-w,y+h,x-w,y-8);});fs(g,'#5a1626',8);g.save();g.clip();ell(g,x,y+h+2,w*.6,11,'#e8687a',0);g.restore();}
}

function hat(g,k,o,c,t){
 if(k=='tall'){const cr=c.crumble||0,ch=c.char||0,f=clamp(ch);const col=f>.02?`rgb(${lerp(58,30,f)|0},${lerp(46,26,f)|0},${lerp(66,30,f)|0})`:'#3a2e42';
  g.save();g.translate(0,-78+(cr>0?0:0));g.rotate(-.05);
  // brim
  const by=cr>0?Math.min(1,cr*1.5)**2*205:0;g.save();g.translate(0,by);
  P(g,g=>{g.moveTo(-185,-8);g.quadraticCurveTo(-120,-46,0,-40);g.quadraticCurveTo(120,-46,185,-8);g.quadraticCurveTo(110,30,0,26);g.quadraticCurveTo(-110,30,-185,-8);});
  if(by<150)fs(g,col);else{fs(g,col,9);}g.restore();
  // crown
  const n=ch>.3;if(cr<.02){P(g,g=>{g.moveTo(-104,-16);g.quadraticCurveTo(-112,-120,-86,-178);
    if(n){for(let i=0;i<8;i++)g.lineTo(-86+i*24.5+hash(i)*8,-165+hash(i+9)*ch*70+(i%2)*22);}else g.quadraticCurveTo(-40,-206,0,-182),g.quadraticCurveTo(44,-206,86,-178);
    g.quadraticCurveTo(112,-120,104,-16);g.quadraticCurveTo(0,4,-104,-16);});fs(g,col);
   g.save();P(g,g=>{g.moveTo(-107,-20);g.quadraticCurveTo(0,2,107,-20);g.lineTo(108,-62);g.quadraticCurveTo(0,-40,-108,-62);g.closePath();});fs(g,n?'#5c2a22':'#d8a23a',8);g.restore();
   if(!n){P(g,g=>{g.moveTo(88,-50);g.bezierCurveTo(150,-90,170,-160,140,-220);g.bezierCurveTo(110,-180,92,-120,88,-50);});fs(g,'#f6efe4',8);line(g,[[92,-56],[130,-110,138,-196]],5);}
   g.globalAlpha=.25;P(g,g=>{g.moveTo(-90,-70);g.quadraticCurveTo(-92,-130,-72,-168);});g.lineWidth=16;g.strokeStyle='#b9a6cf';g.stroke();g.globalAlpha=1;
   if(n)for(let i=0;i<9;i++){g.globalAlpha=.5+.5*Math.sin(t*8+i*2);ell(g,-80+hash(i+3)*160,-60-hash(i+5)*80,5,4,'#ff7a22',0);}g.globalAlpha=1;
  }else{for(let i=0;i<46;i++){const u=clamp(cr*1.5-hash(i)*.35),x=-95+hash(i+20)*190,y=-20-hash(i+40)*150;g.globalAlpha=clamp(2.2-u*2);ell(g,x+(x*.5)*u+Math.sin(u*9+i)*8,y+u*u*330,(13-u*7)*(.5+hash(i+7)),(11-u*6)*(.5+hash(i+8)),i%3?'#2b2430':'#4a4050',0);}g.globalAlpha=1;}
  if(c.hatFire)flame2D(g,-10,-150,c.hatFire*230,t,2),flame2D(g,48,-140,c.hatFire*150,t+.3,5),flame2D(g,-60,-140,c.hatFire*130,t+.7,8);
  if(c.hatSmoke)smoke2D(g,0,-170,5,t,1.2,.8*c.hatSmoke);
  g.restore();}
 else if(k=='bonnet'){P(g,g=>{g.moveTo(-150,60);g.bezierCurveTo(-190,-90,-110,-172,0,-172);g.bezierCurveTo(110,-172,190,-90,150,60);g.bezierCurveTo(140,-10,120,-62,96,-84);g.bezierCurveTo(50,-116,-50,-116,-96,-84);g.bezierCurveTo(-120,-62,-140,-10,-150,60);});fs(g,'#fff0c9');[-60,-20,20,60].forEach(x=>line(g,[[x*.95,-112],[x*1.25,-160]],5,'#d9b978'));P(g,g=>{g.moveTo(-20,136);g.lineTo(-64,164);g.lineTo(-52,120);g.closePath();g.moveTo(20,136);g.lineTo(64,164);g.lineTo(52,120);g.closePath();});fs(g,'#e8587a',7);}
 else if(k=='derby'){P(g,g=>{g.moveTo(-88,-82);g.bezierCurveTo(-92,-190,92,-190,88,-82);g.closePath();});fs(g,'#7a5a3a');ell(g,0,-82,132,20,'#8d6a45');P(g,g=>{g.rect(-86,-112,172,18);});fs(g,'#4a3322',5);}
 else if(k=='bandana'){P(g,g=>{g.moveTo(-126,-34);g.bezierCurveTo(-120,-160,120,-160,126,-34);g.quadraticCurveTo(0,-82,-126,-34);});fs(g,'#d2413a');for(let i=0;i<9;i++)ell(g,-86+(i%5)*43+(i>4?20:0),-88-(i>4?26:0)+Math.abs((i%5)-2)*10,6,6,'#fff',0);P(g,g=>{g.moveTo(118,-44);g.quadraticCurveTo(178,-66,190,-28+Math.sin(t*9)*10);g.quadraticCurveTo(150,-30,118,-34);g.quadraticCurveTo(160,-4,162,24+Math.sin(t*8)*10);g.quadraticCurveTo(130,0,114,-30);});fs(g,'#b8322e',8);}
 else if(k=='coon'){const s=Math.sin(t*7)*14;P(g,g=>{g.moveTo(104,-60);g.bezierCurveTo(170,-40,190,40,158+s,118);g.bezierCurveTo(130+s,120,112,40,92,-20);});fs(g,'#a5744a');[0,.33,.66].forEach(u=>line(g,[[lerp(128,142+s*.8,u),lerp(-10,84,u)],[lerp(164,172+s*.6,u),lerp(-16,74,u)]],13,'#4d3324'));P(g,g=>{g.moveTo(-132,-40);g.bezierCurveTo(-136,-176,136,-176,132,-40);g.quadraticCurveTo(0,-84,-132,-40);});fs(g,'#a5744a');for(let i=0;i<11;i++)line(g,[[-100+i*20,-86-Math.sin(i/10*3.14)*32],[-96+i*20,-108-Math.sin(i/10*3.14)*32]],6,'#6d482c');}
}
function hair(g,o,t,wind=0,back){
 if(back){return;}
 g.fillStyle=o.hair;const w=wind*26;
 if(o.hairStyle=='shag'){const f=i=>Math.sin(t*9+i)*w*.35+w;P(g,g=>{g.moveTo(-134,-10);g.quadraticCurveTo(-152,-60,-124,-96);g.quadraticCurveTo(-130+f(0),-150,-92+f(1),-168);g.quadraticCurveTo(-76,-140,-60,-136);g.quadraticCurveTo(-48+f(2),-190,-8+f(3),-204);g.quadraticCurveTo(-4,-166,14,-150);g.quadraticCurveTo(44+f(4),-192,84+f(5),-184);g.quadraticCurveTo(72,-150,92,-124);g.quadraticCurveTo(130+f(6),-140,156+f(7),-112);g.quadraticCurveTo(128,-84,134,-10);g.quadraticCurveTo(112,-40,104,-66);g.quadraticCurveTo(66,-54,40,-84);g.quadraticCurveTo(8,-54,-34,-82);g.quadraticCurveTo(-66,-56,-100,-62);g.quadraticCurveTo(-110,-36,-134,-10);});fs(g,o.hair);line(g,[[-40+f(2)*.5,-160],[-30,-120]],5,'#8d3418');line(g,[[60+f(5)*.5,-158],[54,-116]],5,'#8d3418');}
 else if(o.hairStyle=='bald'||!o.hairStyle){[-1,1].forEach(s=>{P(g,g=>{g.moveTo(s*128,-40);g.quadraticCurveTo(s*166,-10,s*136,34);g.quadraticCurveTo(s*118,10,s*112,-50);});fs(g,o.hair,9);});}
 else if(o.hairStyle=='short'){[-1,1].forEach(s=>{P(g,g=>{g.moveTo(s*130,-50);g.quadraticCurveTo(s*146,-4,s*130,26);g.lineTo(s*110,-40);});fs(g,o.hair,8);});}
}

const quilt=['#3f62b5','#e9b84a','#d9566b','#3aa39a','#8b62b8'];
export function drawChar(g,c,t){
 const o=OUTFITS[c.o],cr=c.crouch||0,by=c.lift||0; // lift: feet dangling
 const hipY=-250+cr*118+(c.bob||0),lean=(c.lean||0),lk=c.look||0,ly=c.lookY||0,face=c.face||{};
 const lh=c.lh||[-150,-300+cr*110],rh=c.rh||[150,-300+cr*110];
 g.lineCap=g.lineJoin='round';
 const cs=Math.cos(lean),sn=Math.sin(lean),B=(x,y)=>[x*cs-y*sn,hipY+x*sn+y*cs];
 // legs
 const ph=c.walk,st=c.stride??70;let fl=[-46-cr*20,0],fr=[46+cr*20,0];
 if(ph!==undefined){fl=[-14+Math.sin(ph)*st,-Math.max(0,Math.cos(ph))*46];fr=[14-Math.sin(ph)*st,-Math.max(0,-Math.cos(ph))*46];}
 if(c.dangle){fl=[-40+Math.sin(t*6)*18,-8+Math.sin(t*5)*8];fr=[34+Math.sin(t*6+1)*18,-14+Math.cos(t*5)*8];}
 if(c.sit){fl=[-120,-6];fr=[120,-6];}
 [[-42,fl,1],[42,fr,-1]].forEach(([x,f,s])=>{const[hx,hy]=B(x,-6);const e=limb(g,hx,hy,f[0],f[1]-10,132,132,c.sit||cr>.3?s*(1):(ph!==undefined?-Math.sign(c.dir||1):s)*1,20);ell(g,e[0]+(c.dir||lk||0)*10,e[1]+2,27,12,INK,0);});
 // back arm
 const armS=o.dress?70:o.w-14,shy=-235;const L=B(-armS,shy),R=B(armS,shy);
 const pick=(A,h,out)=>{const e=[1,-1].map(s=>ik(A[0],A[1],h[0],h[1],140,140,s)[0]*out);return e[0]>e[1]?1:-1};const bl=c.lb??pick(L,lh,-1),br=c.rb??pick(R,rh,1);
 if(c.backArm=='l')limb(g,L[0],L[1],lh[0],lh[1],140,140,bl);if(c.backArm=='r')limb(g,R[0],R[1],rh[0],rh[1],140,140,br);
 // body
 g.save();g.translate(0,hipY);g.rotate(lean);const sq=c.sq||0;g.scale(1+sq*.5,1-sq);
 const T=-300,W=o.w,WB=o.wb,BB=o.dress?62:o.coat?48:20;
 const bp=g=>{g.moveTo(-W*.7,T+18);g.quadraticCurveTo(-W,T+50,-WB*(o.dress?.62:.94),T+190);g.quadraticCurveTo(-WB*1.04,BB-24,-WB*.86,BB);g.quadraticCurveTo(0,BB+18,WB*.86,BB);g.quadraticCurveTo(WB*1.04,BB-24,WB*(o.dress?.62:.94),T+190);g.quadraticCurveTo(W,T+50,W*.7,T+18);g.closePath();};
 const gr=g.createLinearGradient(-WB,0,WB,0);gr.addColorStop(0,o.body);gr.addColorStop(.6,o.body);gr.addColorStop(1,o.body2);
 P(g,bp);g.fillStyle=gr;g.fill();g.save();g.clip();
 if(o.pants){g.fillStyle=o.pants;g.fillRect(-200,-52,400,120);line(g,[[-200,-52],[0,-42,200,-52]],7);}
 if(o.stripes)for(let y=-270;y<-60;y+=34)line(g,[[-160,y],[0,y+12,160,y]],10,o.stripes);
 if(o.susp){line(g,[[-46,T],[-52,-50]],19,INK);line(g,[[46,T],[52,-50]],19,INK);line(g,[[-46,T],[-52,-50]],12,o.susp);line(g,[[46,T],[52,-50]],12,o.susp);[-52,52].forEach(x=>ell(g,x,-52,8,8,'#f3d36a',4));}
 if(o.coat){P(g,g=>{g.moveTo(-26,T);g.lineTo(-14,90);g.lineTo(14,90);g.lineTo(26,T);});fs(g,'#efe0c2',6);[-190,-130,-70,-10].forEach(y=>{ell(g,-38,y,9,9,o.buttons,4);ell(g,38,y,9,9,o.buttons,4);});P(g,g=>g.rect(-200,-70,400,26));fs(g,'#3a2a2a',6);P(g,g=>g.roundRect(-22,-76,44,38,6));fs(g,'#f3c64b',6);}
 if(o.vest){P(g,g=>{g.moveTo(-40,T);g.lineTo(0,-140);g.lineTo(40,T);});fs(g,'#fff6e6',7);line(g,[[0,-140],[0,60]],6);[-110,-70,-30].forEach(y=>ell(g,12,y,6,6,'#f3c64b',3));}
 if(o.apron){P(g,g=>{g.moveTo(-50,-150);g.quadraticCurveTo(-92,-20,-84,40);g.quadraticCurveTo(0,56,84,40);g.quadraticCurveTo(92,-20,50,-150);});fs(g,o.apron,7);P(g,g=>g.rect(-100,-162,200,18));fs(g,o.apron,6);}
 // fire-side warmth
 if(c.warm){const wg=g.createLinearGradient(c.warmL?-WB:WB,0,0,0);wg.addColorStop(0,`rgba(255,120,20,${.6*c.warm})`);wg.addColorStop(1,'rgba(255,120,20,0)');g.fillStyle=wg;g.fillRect(-220,-330,440,440);}
 g.restore();P(g,bp);fs(g,null,12);
 if(o.scarf){P(g,g=>{g.moveTo(-70,T+16);g.quadraticCurveTo(0,T+46,70,T+16);g.lineTo(58,T+48);g.lineTo(18,T+58);g.lineTo(4,T+100);g.lineTo(-22,T+58);g.lineTo(-60,T+48);g.closePath();});fs(g,o.scarf,9);}
 // head
 g.save();g.translate((c.hx||0)+lk*6,T-88+(c.hy||0));g.rotate((c.tilt||0));
 if(o.hat=='bonnet'){ell(g,0,-14,152,150,'#e9cf94',11);}
 const hg=g.createRadialGradient(-34,-44,20,0,0,142);const fc=c.skin||0;const mix=(a,b)=>`rgb(${[0,1,2].map(i=>lerp(a[i],b[i],fc)|0)})`;
 hg.addColorStop(0,mix([255,255,255],[255,120,96]));hg.addColorStop(.7,mix([252,250,250],[236,72,62]));hg.addColorStop(1,mix([206,198,216],[160,28,48]));
 P(g,g=>g.ellipse(0,0,134,128,0,0,TAU));g.fillStyle=hg;g.fill();
 if(c.warm||c.soot){g.save();g.clip();if(c.warm){const wg=g.createRadialGradient(c.warmL?-150:150,60,10,c.warmL?-110:110,30,190);wg.addColorStop(0,`rgba(255,130,20,${.75*c.warm})`);wg.addColorStop(1,'rgba(255,130,20,0)');g.fillStyle=wg;g.fillRect(-150,-150,300,300);}
  if(c.soot)for(let i=0;i<14;i++){g.globalAlpha=.28*c.soot;ell(g,-110+hash(i+2)*220,-60+hash(i+30)*170,18+hash(i)*20,12+hash(i+5)*12,'#3a3038',0,hash(i)*3);}g.globalAlpha=1;g.restore();}
 P(g,g=>g.ellipse(0,0,134,128,0,0,TAU));fs(g,null,12);
 hair(g,o,t,c.wind||0);
 const fx=lk*46,fy=ly*18+4,e=face.eyes||'open',m=face.mouth||'flat',bw=face.brow||{};
 if(o.beard){P(g,g=>{g.moveTo(-134,-6);g.bezierCurveTo(-150,90,-104,176+Math.sin(t*20)*(m=='shout'?7:1),fx*.5,196);g.bezierCurveTo(104,176,150,90,134,-6);g.bezierCurveTo(118,30,fx+80,28,fx+58,40);g.quadraticCurveTo(fx,24,fx-58,40);g.bezierCurveTo(fx-80,28,-118,30,-134,-6);});fs(g,o.beard);[-60,-20,24,64].forEach(x=>line(g,[[x+fx*.3,110],[x*.9+fx*.3,150]],6,'#2c1d1e'));}
 const blink=c.blink&&!['closed','happy','squeeze'].includes(e);
 eye(g,fx-42,fy-14,blink?'closed':e,lk,ly,-1);eye(g,fx+42,fy-14,blink?'closed':(face.eyes2||e),lk,ly,1);
 if(o.specs&&e!='wide'){[-42,42].forEach(d=>{P(g,g=>g.ellipse(fx+d,fy-12,33,33,0,0,TAU));g.lineWidth=7;g.strokeStyle='#c79a2e';g.stroke();});line(g,[[fx-9,fy-14],[fx+9,fy-14]],7,'#c79a2e');}
 if(bw!=='none'){brow(g,fx-42,fy-14,-1,bw);brow(g,fx+42,fy-14,1,face.brow2||bw);}
 const my=fy+(o.beard?62:50);mouth(g,fx+(m=='smirk'?6:0),my,m,t,face.open);
 if(o.mo){const s=Math.sin(t*20)*(m=='talk'||m=='shout'?3:0);P(g,g=>{g.moveTo(fx,my-30);g.quadraticCurveTo(fx+34,my-40,fx+58,my-4+s);g.quadraticCurveTo(fx+26,my-8,fx,my-14);g.quadraticCurveTo(fx-26,my-8,fx-58,my-4+s);g.quadraticCurveTo(fx-34,my-40,fx,my-30);});fs(g,o.mo,6);}
 if(c.sweat)[0,1].forEach(i=>{const u=(t*1.3+i*.5)%1;g.globalAlpha=1-u;P(g,g=>{const x=(i?1:-1)*(122+u*50),y=-60+u*u*90;g.moveTo(x,y-24);g.quadraticCurveTo(x+16,y,x,y+8);g.quadraticCurveTo(x-16,y,x,y-24);});fs(g,'#7fd0f5',6);g.globalAlpha=1;});
 if(c.steam)[-1,1].forEach(s=>{for(let i=0;i<4;i++){const u=(t*2+i/4)%1;g.globalAlpha=1-u;ell(g,s*(150+u*90),-10-u*40,14+u*22,12+u*20,'#fff',6*(1-u)+.1);}g.globalAlpha=1;});
 if(o.hat&&c.hat!==0)hat(g,o.hat,o,c,t);
 g.restore();
 // blanket over head + body
 if(c.blanket){const k=c.blanket,fl=Math.sin(t*2.2+(c.seed||0))*5;const top=T-88-150-(o.hat=='tall'?150:o.hat?34:40);
  const outer=g=>{g.moveTo(-WB-70,72+cr*0);g.bezierCurveTo(-WB-96,-160,-186+fl,-330,-150,-440);g.bezierCurveTo(-110,top-10,110,top-10,150,-440);g.bezierCurveTo(186+fl,-330,WB+96,-160,WB+70,72);g.quadraticCurveTo(WB*.5,96,0,80);g.quadraticCurveTo(-WB*.5,96,-WB-70,72);};
  g.globalAlpha=Math.min(1,k*3);P(g,g=>{outer(g);g.moveTo(fx+112,-392);g.ellipse(fx,-392,112,(o.beard?98:92)*(c.peek??1),0,0,TAU,true);});
  g.fillStyle='#3f62b5';g.fill('evenodd');g.save();g.clip('evenodd');const ci=Math.floor((c.seed||0)*3);
  for(let y=-8;y<9;y++)for(let x=-4;x<4;x++){const q=(x*3+y*5+ci*2+40)%5;g.fillStyle=quilt[q];g.save();g.translate(x*84+fl,-60+y*84);g.fillRect(0,0,84,84);g.lineWidth=5;g.strokeStyle='rgba(26,20,32,.55)';g.strokeRect(0,0,84,84);if((x+y)%2==0){P(g,g=>{g.moveTo(42,12);g.lineTo(72,42);g.lineTo(42,72);g.lineTo(12,42);g.closePath();});g.fillStyle=quilt[(q+2)%5];g.fill();}g.restore();}
  const sh=g.createLinearGradient(-230,0,230,0);sh.addColorStop(0,'rgba(255,170,60,.28)');sh.addColorStop(.45,'rgba(0,0,30,0)');sh.addColorStop(1,'rgba(20,10,50,.5)');g.fillStyle=sh;g.fillRect(-300,-800,600,960);g.restore();
  P(g,outer);fs(g,null,12);P(g,g=>g.ellipse(fx,-392,112,(o.beard?98:92)*(c.peek??1),0,0,TAU));fs(g,null,10);
  for(let i=0;i<6;i++){const u=(t*.9+hash(i+ci*7))%1,x=-170+i*68;g.globalAlpha=1-u;P(g,g=>{const y=80+u*70;g.moveTo(x,y-18);g.quadraticCurveTo(x+11,y,x,y+6);g.quadraticCurveTo(x-11,y,x,y-18);});fs(g,'#8fdcff',4);}g.globalAlpha=1;}
 g.restore();
 // front arms + props
 if(!c.blanket||c.armsOut){
  let l=c.backArm=='l'?ik(L[0],L[1],lh[0],lh[1],140,140,bl).slice(2):limb(g,L[0],L[1],lh[0],lh[1],140,140,bl);
  let r=c.backArm=='r'?ik(R[0],R[1],rh[0],rh[1],140,140,br).slice(2):limb(g,R[0],R[1],rh[0],rh[1],140,140,br);
  if(c.pl)prop(g,l[0],l[1],c.pl,t,-1);if(c.pr)prop(g,r[0],r[1],c.pr,t,1);
  ell(g,l[0],l[1],20,20,INK,0);ell(g,r[0],r[1],20,20,INK,0);
  if(c.finger){const h=c.finger=='l'?l:r;line(g,[h,[h[0]+4,h[1]-46]],13);}
  if(c.thumb){line(g,[r,[r[0]-2,r[1]-42]],15);}
 }
}
function prop(g,x,y,p,t,s){g.save();g.translate(x,y);g.rotate(p.rot||0);
 if(p.k=='match'){line(g,[[0,14],[0,-86]],17);line(g,[[0,14],[0,-86]],9,'#f0cf96');ell(g,0,-90,10,13,p.burnt?'#2b2228':'#d9362c',5);if(p.lit)flame2D(g,0,-84,p.lit*110,t);if(p.spark)for(let i=0;i<8;i++){const a=hash(i+Math.floor(t*15))*6.28,r=34+hash(i*3+Math.floor(t*15))*84;line(g,[[Math.cos(a)*r*.5,-90+Math.sin(a)*r*.5],[Math.cos(a)*r,-90+Math.sin(a)*r]],7,i%2?'#ffd23c':'#ff8a1c');}if(p.smoke)smoke2D(g,0,-96,4,t,.6);}
 else if(p.k=='will'){g.rotate(-.04);P(g,g=>g.roundRect(-150,-250,230,280,8));fs(g,'#fdf3d6',10);g.fillStyle=INK;g.font='44px Cap';g.textAlign='center';g.fillText('MY WILL',-35,-190);const n=p.n||0;['To my ox:','everything.','Sorry, Ma.'].forEach((s,i)=>{g.font='bold 32px Inter,sans-serif';g.textAlign='left';const k=clamp(n*3-i);g.fillText(s.slice(0,Math.round(s.length*k)),-128,-130+i*50);});}
 else if(p.k=='quill'){line(g,[[-26,34],[0,0]],8);P(g,g=>{g.moveTo(0,0);g.bezierCurveTo(-10,-70,30,-130,80,-150);g.bezierCurveTo(80,-90,50,-30,0,0);});fs(g,'#fff',8);}
 else if(p.k=='blanket'){g.translate(p.dx||0,0);const f=Math.sin(t*8)*10;P(g,g=>{g.moveTo(-100,0);g.quadraticCurveTo(0,20,100,0);g.lineTo(112+f,230);g.quadraticCurveTo(50,250,0,226);g.quadraticCurveTo(-50,250,-108+f,230);g.closePath();});g.save();g.fillStyle='#3f62b5';g.fill();g.clip();for(let i=0;i<20;i++){g.fillStyle=quilt[(i*3+(i/4|0))%5];g.fillRect(-120+(i%4)*60,(i/4|0)*56-10,60,56);g.lineWidth=5;g.strokeStyle='rgba(26,20,32,.5)';g.strokeRect(-120+(i%4)*60,(i/4|0)*56-10,60,56);}g.restore();P(g,g=>{g.moveTo(-100,0);g.quadraticCurveTo(0,20,100,0);g.lineTo(112+f,230);g.quadraticCurveTo(50,250,0,226);g.quadraticCurveTo(-50,250,-108+f,230);g.closePath();});fs(g,null,11);for(let i=0;i<10;i++){const u=(t*1.6+hash(i))%1;g.globalAlpha=1-u*.7;ell(g,-95+i*21,235+u*120,6,11,'#8fdcff',4);}g.globalAlpha=1;}
 g.restore();}

// giant match held from below. c:{lit,burnt,smoke,crumble}
export function drawMatch(g,c,t){g.lineCap='round';const top=-880,r=c.rot||0;g.save();g.rotate(r);
 const bend=(c.burnt||0)*70,cb=c.crumble||0;
 const col=c.burnt?'#2f262c':'#f0cf96';
 line(g,[[0,40],[0,-300]],58,INK);line(g,[[0,40],[0,-300]],38,'#f0cf96');
 if(cb<.02){line(g,[[0,-300],[0,-600,bend,top]],58,INK);line(g,[[0,-300],[0,-600,bend,top]],38,col);
  if(!c.burnt){line(g,[[-9,-60],[-9,-780]],7,'#fff0cc');}else{for(let i=0;i<9;i++)line(g,[[-14+bend*(i/9)**2,-330-i*56],[12+bend*(i/9)**2,-340-i*56]],6,'#5a4a52');}
  ell(g,bend,top-14,42,56,c.burnt||c.dead?'#211a20':'#e0392e',15);if(!c.burnt&&!c.dead)ell(g,-12,top-34,9,14,'#ff9a8c',0);}
 else for(let i=0;i<40;i++){const u=clamp(cb*1.4-hash(i)*.4),yy=lerp(-300,top-40,hash(i+50));g.globalAlpha=clamp(2-u*1.8);ell(g,(hash(i+9)-.5)*50*(1+u*4)+bend*((yy+300)/(top+300))**2,yy+u*u*700,16*(1-u*.5),14*(1-u*.5),i%3?'#2b2228':'#5a4a52',0);}g.globalAlpha=1;
 if(c.lit)flame2D(g,bend,top+30,c.lit*300,t,1);if(c.smoke)smoke2D(g,bend,top-70,7,t,2,c.smoke);
 g.restore();
 g.save();g.rotate(r);line(g,[[c.side*-420||-420,260],[-200,60,-10,-40]],46);ell(g,0,-50,62,58,INK,0);line(g,[[-20,-80],[46,-96]],34);g.restore();}

// the greedy little wildfire. c:{look,eyes,mouth,fat,walk,grass,sit}
export function drawFlameGuy(g,c,t){g.lineCap=g.lineJoin='round';const f=c.fat||0,ph=c.walk;g.save();
 const bob=ph!==undefined?-Math.abs(Math.sin(ph))*22:0;
 if(!f){let a=ph!==undefined?Math.sin(ph)*50:0;limb(g,-60,-120,-70+a,-8,70,70,1,20);limb(g,60,-120,70-a,-8,70,70,-1,20);ell(g,-70+a-12,-4,28,12,INK,0);ell(g,70-a-12,-4,28,12,INK,0);}
 g.translate(0,bob);
 const w=190+f*110,by=f?0:-90;
 [['#e8421f',1],['#ff7a1c',.86],['#ffab2a',.68]].forEach(([c0,k],i)=>{const s=j=>Math.sin(t*11+j*1.7)*18*k;P(g,g=>{const W=w*k,H=(620-f*140)*k,b=by-(1-k)*30;
   g.moveTo(-W*.55,b);g.bezierCurveTo(-W*1.25,b-20,-W*1.15,b-H*.42,-W*.78+s(0),b-H*.62);g.quadraticCurveTo(-W*.62,b-H*.52,-W*.52,b-H*.5);g.quadraticCurveTo(-W*.55+s(1),b-H*.86,-W*.02+s(2)*1.6,b-H);g.quadraticCurveTo(W*.05,b-H*.8,W*.34,b-H*.6);g.quadraticCurveTo(W*.52+s(3),b-H*.68,W*.64+s(4),b-H*.8);g.bezierCurveTo(W*1.0,b-H*.5,W*1.3,b-20,W*.55,b);g.closePath();});
   if(i==0)fs(g,c0,14,'#5e1210');else{g.fillStyle=c0;g.fill();}});
 const lx=(c.look||0)*40,ey=by-250+f*40;ell(g,lx,by-120,w*.55,90,'rgba(255,240,150,.75)',0);
 eye(g,lx-52,ey,c.eyes||'open',c.look||0,c.lookY||0,-1,1.35);eye(g,lx+52,ey,c.eyes||'open',c.look||0,c.lookY||0,1,1.35);
 if(c.brow)[-1,1].forEach(s=>brow(g,lx+s*52,ey-12,s,c.brow));
 mouth(g,lx,ey+88,c.mouth||'grin',t,c.open);
 const hand=(sx,h,gr)=>{const e=limb(g,sx,by-190,h[0],h[1],130,130,sx<0?1:-1,20);if(gr){for(let i=-3;i<4;i++)line(g,[[e[0]+i*5,e[1]],[e[0]+i*16,e[1]-70,e[0]+i*24+Math.sin(t*9+i)*6,e[1]-120+Math.abs(i)*12]],11,i%2?'#e9b63e':'#c98f24');}ell(g,e[0],e[1],21,21,INK,0);};
 hand(-w*.8,c.lh||[-240,-160],c.gl);hand(w*.8,c.rh||[240,-160],c.gr);
 g.restore();}

// ox, facing left, galloping when c.run (phase)
export function drawOx(g,c,t){g.lineCap=g.lineJoin='round';const ph=c.run,run=ph!==undefined,b=run?Math.sin(ph*2)*26:Math.sin(t*2)*3;g.save();
 const leg=(x,p,back)=>{const a=run?Math.sin(ph+p)*120:0,l=run?Math.max(0,Math.cos(ph+p))*70:0;const X=x+a*.9,Y=-14-l;line(g,[[x,-250+b],[lerp(x,X,.5)+(run?20:0),-130+b*.5,X,Y]],50);line(g,[[x,-250+b],[lerp(x,X,.5)+(run?20:0),-130+b*.5,X,Y]],30,back?'#8f5b3c':'#b97a4d');P(g,g=>g.roundRect(X-30,Y-16,54,30,8));fs(g,'#3b2c33',8);};
 leg(-110,.6,1);leg(190,2.6,1);g.translate(0,b);g.rotate(run?Math.sin(ph*2+1)*.05:0);
 line(g,[[300,-420],[390,-440+Math.sin((ph||t)*2)*40,400,-300]],22);ell(g,404,-290,20,34,'#5a3a2c',8);
 P(g,g=>{g.moveTo(-190,-430);g.bezierCurveTo(-120,-520,60,-460,180,-478);g.bezierCurveTo(330,-480,340,-300,290,-240);g.bezierCurveTo(200,-170,-60,-170,-150,-220);g.bezierCurveTo(-230,-280,-230,-380,-190,-430);});const gr=g.createLinearGradient(0,-500,0,-170);gr.addColorStop(0,'#d99a63');gr.addColorStop(1,'#a5653f');fs(g,gr,14);
 g.save();g.clip();ell(g,120,-420,110,70,'#fff4e4',7);ell(g,-60,-250,80,60,'#fff4e4',7);ell(g,280,-270,60,70,'#fff4e4',7);g.restore();
 g.translate(0,-b);leg(-150,3.2);leg(230,5.4);g.translate(0,b*1.4);
 // head
 g.translate(-250,-450);g.rotate(run?-.12+Math.sin(ph*2)*.08:0);
 [[-1,-70],[1,90]].forEach(([s,x])=>{P(g,g=>{g.moveTo(x-20,-70);g.bezierCurveTo(x+s*60,-90,x+s*90,-140,x+s*64,-200);g.bezierCurveTo(x+s*20,-150,x-s*10,-120,x+22,-60);});fs(g,'#fbeed0',11);});
 P(g,g=>{g.moveTo(110,-30);g.quadraticCurveTo(190,-50,200,0);g.quadraticCurveTo(160,40,100,10);});fs(g,'#b97a4d',11);
 P(g,g=>{g.moveTo(-100,-70);g.bezierCurveTo(-60,-120,80,-120,116,-60);g.bezierCurveTo(140,20,100,110,30,124);g.bezierCurveTo(-60,150,-150,140,-160,80);g.bezierCurveTo(-166,30,-120,0,-100,-70);});fs(g,'#c98a58',13);
 ell(g,-80,84,92,58,'#f8d3c0',11);ell(g,-120,70,9,14,INK,0);ell(g,-62,70,9,14,INK,0);
 if(run){P(g,g=>{g.moveTo(-120,116);g.quadraticCurveTo(-70,140,-30,112);g.quadraticCurveTo(20,190,70,176);g.quadraticCurveTo(30,230,-40,180);g.quadraticCurveTo(-90,170,-120,116);});fs(g,'#ef7288',9);}
 else line(g,[[-120,112],[-80,126,-44,108]],8);
 eye(g,-60,-22,c.eyes||(run?'wide':'half'),run?.8:-.4,run?-.2:0,-1,1.2);eye(g,30,-26,c.eyes||(run?'wide':'half'),run?.8:-.4,run?-.2:0,1,1.2);
 if(run)[0,1,2].forEach(i=>{const u=(t*1.6+i/3)%1;g.globalAlpha=1-u;P(g,g=>{const x=130+u*130,y=-120-i*20+u*70;g.moveTo(x,y-20);g.quadraticCurveTo(x+14,y,x,y+8);g.quadraticCurveTo(x-14,y,x,y-20);});fs(g,'#7fd0f5',6);});g.globalAlpha=1;
 g.restore();}
export const DRAW={char:drawChar,match:drawMatch,flame:drawFlameGuy,ox:drawOx};
