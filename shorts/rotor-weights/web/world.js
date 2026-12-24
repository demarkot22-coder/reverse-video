import {T,Batch,G,rng,tex,toon,inkMat,TX,Card,cl} from './kit.js';
export const LZ=30;const clearL=(x,z)=>z>LZ+3.2&&Math.abs(x)<1.1+(z-LZ-3)*.22; // landing site z
export const scene=new T.Scene;
export const PI=Math.PI;
const SKYH='#c9ecfb';
scene.fog=new T.Fog(SKYH,90,1500);
export const sun=new T.DirectionalLight('#fff1d6',2.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sun.shadow.radius=2;
scene.add(sun,sun.target,new T.HemisphereLight('#dff1ff','#cdb6e8',2.0));
export function aim(x,y,z,r){sun.target.position.set(x,y,z);sun.position.set(x-34,y+60,z+42);const c=sun.shadow.camera;c.left=c.bottom=-r;c.right=c.top=r;c.near=1;c.far=170;c.updateProjectionMatrix()}
// sky
{const g=new T.SphereGeometry(2200,24,24),P=g.attributes.position,a=new Float32Array(P.count*3),A=new T.Color('#1f8fe8'),B=new T.Color('#69c3f7'),C=new T.Color(SKYH),q=new T.Color;for(let i=0;i<P.count;i++){const h=P.getY(i)/2200;if(h<.18)q.copy(C).lerp(B,cl(h/.18));else q.copy(B).lerp(A,cl((h-.18)/.6));a.set([q.r,q.g,q.b],i*3)}g.setAttribute('color',new T.BufferAttribute(a,3));const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));m.renderOrder=-10;scene.add(m);scene.userData.sky=m}
const R=rng(42),pick=a=>a[Math.floor(R()*a.length)];
// ---------- clouds ----------
export const clouds=new T.Group;scene.add(clouds);
{const mk=()=>{const L=[];const n=5+Math.floor(R()*4);for(let i=0;i<n;i++){const g=new T.IcosahedronGeometry(6+R()*7,3);g.scale(1.25,.8,1);g.translate((i-n/2)*8,R()*5-(Math.abs(i-n/2))*1.5,R()*8-4);L.push(g)}let c=0;for(const g of L)c+=g.attributes.position.count;const p=new Float32Array(c*3),k=new Float32Array(c*3);let o=0;for(const g of L){p.set(g.attributes.position.array,o);const a=g.attributes.position.array;for(let i=0;i<a.length;i+=3){const h=cl((a[i+1]+7)/11);const w=h>.62?1:h>.3?.955:.89;k.set([w*(h>.3?1:.93),w*(h>.3?1:.97),1],o+i)}o+=a.length}const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(k,3));return g};
 const gs=[mk(),mk(),mk(),mk()],mat=new T.MeshBasicMaterial({vertexColors:true,fog:false});
 for(let i=0;i<46;i++){const m=new T.Mesh(gs[i%4],mat);const a=R()*PI*2,r=170+R()*620;m.position.set(Math.cos(a)*r,95+R()*300,Math.sin(a)*r);m.scale.setScalar(1+R()*1.7);m.rotation.y=-a+PI/2;clouds.add(m)}}
// ---------- landscape ----------
export const land=new T.Group;scene.add(land);
{const ft=tex(2048,2048,(g,w)=>{g.fillStyle='#8fd065';g.fillRect(0,0,w,w);const cs=['#8fd065','#a9dd72','#f2d765','#7cc25c','#c9e27a','#f6c95a','#6fb95e','#b7e08a','#e9e08d'];const n=17,s=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=i*s+(R()-.5)*14,y=j*s+(R()-.5)*14;g.save();g.beginPath();g.moveTo(x,y);g.lineTo(x+s+R()*16-8,y+R()*20-10);g.lineTo(x+s,y+s);g.lineTo(x+R()*16-8,y+s);g.closePath();g.fillStyle=pick(cs);g.fill();g.lineWidth=5;g.strokeStyle='#5d9c55';g.stroke();g.clip();if(R()<.7){g.strokeStyle='rgba(80,120,60,.20)';g.lineWidth=4;const v=R()<.5;for(let k=0;k<s;k+=11){g.beginPath();v?(g.moveTo(x+k,y),g.lineTo(x+k,y+s)):(g.moveTo(x,y+k),g.lineTo(x+s,y+k));g.stroke()}}g.restore();if(R()<.35)for(let k=0;k<7;k++){g.beginPath();g.arc(x+R()*s,y+R()*12,5+R()*4,0,7);g.fillStyle='#4d9a58';g.fill()}}
  g.lineCap='round';for(const [lw,c]of[[34,'#f7ecc6'],[24,'#59b9ee'],[8,'#a5e1fb']]){g.lineWidth=lw;g.strokeStyle=c;g.beginPath();g.moveTo(-20,1420);g.bezierCurveTo(500,1250,700,1750,1150,1560);g.bezierCurveTo(1500,1400,1700,1700,2080,1500);g.stroke()}
  g.lineWidth=13;g.strokeStyle='#f4e6c2';g.beginPath();g.moveTo(1040,1040);g.quadraticCurveTo(1300,900,1360,500);g.lineTo(1420,-10);g.moveTo(1040,1040);g.quadraticCurveTo(700,980,300,1080);g.lineTo(-10,1060);g.stroke();},0);
 const g=new T.PlaneGeometry(1500,1500);g.rotateX(-PI/2);const m=new T.Mesh(g,toon({map:ft}));m.position.y=-.5;m.receiveShadow=true;land.add(m);
 const g2=new T.PlaneGeometry(6000,6000);g2.rotateX(-PI/2);const m2=new T.Mesh(g2,toon({color:'#8ccc68'}));m2.position.y=-2.5;land.add(m2);
 const b=new Batch;const mt=['#8fa8e0','#9db4ea','#7f9ad8'];
 for(let i=0;i<30;i++){const a=i/30*PI*2+R()*.12,r=880+R()*160,h=190+R()*200,w=130+R()*80;const x=Math.cos(a)*r,z=Math.sin(a)*r;b.add(G.cone(w,h,7),{p:[x,h/2-5,z],r:[0,R()*3,0],c:mt[i%3],ink:0});b.add(G.cone(w*.345,h*.34,7),{p:[x,h*.836-4,z],r:[0,0,0],c:'#ffffff',ink:0})}
 for(let i=0;i<34;i++){const a=i/34*PI*2+R()*.1,r=500+R()*170,s=70+R()*70;b.add(G.sph(1,18,10),{p:[Math.cos(a)*r,-12,Math.sin(a)*r],s:[s*1.5,s*.55,s],c:pick(['#7cc774','#8ad07c','#6fbd78','#96d684']),ink:0})}
 land.add(b.build({cast:0,ink:0}));}
// ---------- airfield ----------
export const field=new T.Group;scene.add(field);
function tree(b,x,z,s=1,kind=0){const tr='#a5694a';if(kind==0){b.add(G.cyl(.22*s,.34*s,2.2*s,8),{p:[x,1*s,z],c:tr});const c=pick(['#58b867','#6cc56c','#49a964']);b.add(G.ico(1.5*s,2),{p:[x,3.1*s,z],c});b.add(G.ico(1.05*s,2),{p:[x+.95*s,2.6*s,z+.3*s],c});b.add(G.ico(1.0*s,2),{p:[x-.9*s,2.7*s,z-.2*s],c:'#7fd077'});b.add(G.ico(.9*s,2),{p:[x+.1*s,4.2*s,z],c:'#8ad981'})}
 else if(kind==1){b.add(G.cyl(.18*s,.26*s,1.2*s,8),{p:[x,.5*s,z],c:tr});for(let i=0;i<4;i++)b.add(G.cone((1.5-i*.32)*s,1.7*s,9),{p:[x,(1.6+i*1.05)*s,z],r:[0,i,0],c:['#3f9d74','#48ab7c','#54b985','#6ac994'][i]})}
 else{b.add(G.cyl(.15*s,.2*s,.8*s,8),{p:[x,.3*s,z],c:tr});b.add(G.sph(1,12,10),{p:[x,3*s,z],s:[.75*s,2.9*s,.75*s],c:'#4aa66e'})}}
function flower(b,x,z,s=1){const c=pick(['#ff7fa8','#ffd24d','#ffffff','#ff9d4d','#c08cf0']);b.add(G.cyl(.018*s,.018*s,.3*s,5),{p:[x,.15*s,z],c:'#4fa85a',ink:0});for(let k=0;k<5;k++)b.add(G.sph(.055*s,6,5),{p:[x+Math.cos(k*1.257)*.075*s,.31*s,z+Math.sin(k*1.257)*.075*s],c,ink:.45});b.add(G.sph(.05*s,6,5),{p:[x,.34*s,z],c:'#ffb52e',ink:0})}
function tuft(b,x,z,s=1){for(let k=0;k<4;k++)b.add(G.cone(.045*s,(.26+R()*.16)*s,4),{p:[x+(k-1.5)*.07*s,.12*s,z+R()*.06],r:[R()*.3-.15,0,(1.5-k)*.22],c:pick(['#5fbf5a','#79cf63','#4eae58']),ink:.4})}
function barrel(b,x,y,z,c){b.add(G.cyl(.38,.38,1.05,14),{p:[x,y+.53,z],c});for(const h of[.22,.53,.84])b.add(G.tor(.385,.03,16),{p:[x,y+h,z],r:[PI/2,0,0],c:'#ffffff',ink:.6})}
function crate(b,x,y,z,s,ry=0,c='#e2a868'){b.add(G.box(s,s,s),{p:[x,y+s/2,z],r:[0,ry,0],c,t:'plank',k:1.2});}
{const b=new Batch;
 const gr=G.cyl(82,82,.4,48);b.add(gr,{p:[0,-.2,0],c:'#93d567',t:'grass',k:.16,ink:0});
 b.add(G.box(30,.12,34),{p:[0,0,-6],c:'#d9d0e0',t:'conc',k:.125,ink:.5});b.add(G.box(9,.1,60),{p:[-46,.0,0],c:'#cfc9da',t:'conc',k:.125,ink:.4});
 for(let i=-4;i<5;i++)b.add(G.box(.5,.02,3.4),{p:[-46,.07,i*6.4],c:'#fff',ink:0});
 // H pad
 b.add(new T.RingGeometry(4.6,5.1,48).rotateX(-PI/2),{p:[0,.075,0],c:'#ffd23f',ink:0});for(const x of[-1.4,1.4])b.add(G.box(.75,.02,4.6),{p:[x,.07,0],c:'#fff',ink:0});b.add(G.box(2.4,.02,.75),{p:[0,.07,0],c:'#fff',ink:0});
 // tower
 {const x=17,z=-20;b.add(G.box(4.6,1,4.6),{p:[x,.5,z],c:'#d9cfe2',t:'conc'});for(let i=0;i<5;i++)b.add(G.box(3.6,1.8,3.6),{p:[x,1.9+i*1.8,z],c:i%2?'#fff6ea':'#ef5b4f',t:'plank',k:.4});b.add(G.box(5.2,.35,5.2),{p:[x,10.2,z],c:'#fff6ea'});b.add(G.cyl(2.5,2.1,2.1,8),{p:[x,11.4,z],c:'#7fd3ee'});for(let i=0;i<8;i++){const a=i/8*PI*2;b.add(G.box(.18,2.3,.18),{p:[x+Math.cos(a)*2.45,11.4,z+Math.sin(a)*2.45],r:[0,-a,0],c:'#fff6ea'})}b.add(G.cone(3.2,1.7,8),{p:[x,13.3,z],c:'#ef5b4f'});b.add(G.cyl(.06,.06,2.6,6),{p:[x,15.2,z],c:'#8a7a99'});b.add(G.sph(.2,10,8),{p:[x,16.5,z],c:'#ffd23f'});for(const [dx,dy] of[[-1,3],[1,5.4],[-.6,7.8]]){b.add(G.box(.95,1,.12),{p:[x+dx*.8,dy,z+1.83],c:'#fff'});b.add(G.box(.7,.75,.14),{p:[x+dx*.8,dy,z+1.86],c:'#6fc7e8',ink:.5})}b.add(G.box(1,1.9,.14),{p:[x+.5,1.9,z+1.83],c:'#2b8fa3'});}
 // small hut
 {const x=-14.5,z=-17;b.add(G.box(5,2.8,4),{p:[x,1.4,z],c:'#ffe3a1',t:'plank',k:.4});b.add(G.cyl(.01,3.1,1.7,4),{p:[x,3.6,z],r:[0,PI/4,0],s:[1.15,1,.95],c:'#2fa39a'});b.add(G.box(1,1.9,.14),{p:[x-1.2,.95,z+2.02],c:'#ef5b4f'});b.add(G.box(1.3,1.05,.14),{p:[x+1,1.55,z+2.02],c:'#fff'});b.add(G.box(1.05,.8,.17),{p:[x+1,1.55,z+2.04],c:'#6fc7e8',ink:.5});b.add(G.box(1.5,.3,.4),{p:[x+1,.88,z+2.2],c:'#c9814c'});b.add(G.cyl(.28,.28,1.3,8),{p:[x+1.4,4,z-.4],c:'#d9775c'});for(let i=0;i<5;i++)b.add(G.ico(.16,1),{p:[x+.5+i*.26,1.13,z+2.22],c:pick(['#ff7fa8','#ffd24d','#fff'])})}
 // truck
 {const x=11,z=-5;b.add(G.cyl(1.05,1.05,4.2,16),{p:[x+.2,1.75,z-.9],r:[PI/2,0,0],c:'#ffd23f'});for(const q of[-2,0,1.2])b.add(G.tor(1.06,.06,18),{p:[x+.2,1.75,z-.9+q],c:'#fff6ea'});b.add(G.box(2.1,1.7,1.7),{p:[x+.2,1.55,z+2.2],c:'#ef5b4f'});b.add(G.box(1.8,.7,.1),{p:[x+.2,1.95,z+3.06],c:'#7fd3ee'});b.add(G.box(2.2,.3,.3),{p:[x+.2,.65,z+3.15],c:'#e7e1ee'});for(const q of[-.7,.7])b.add(G.sph(.17,10,8),{p:[x+.2+q,1.1,z+3.07],c:'#fff6c9'});for(const dx of[-1,1.4])for(const dz of[-2.2,-.8,2.1])b.add(G.cyl(.5,.5,.35,14),{p:[x+dx,.5,z+dz],r:[0,0,PI/2],c:'#4a3f5e'})}
 barrel(b,-8.8,.06,-9,'#ef5b4f');barrel(b,-9.7,.06,-8.4,'#2b8fa3');barrel(b,-9.2,.06,-7.6,'#ffd23f');crate(b,-11,.06,-8,1.2,.3);crate(b,-12.3,.06,-8.6,.9,-.2);crate(b,-11.1,1.26,-8,.75,.7,'#f0bd7d');
 // tool cart & cones
 for(const [x,z]of[[5.6,4.4],[-5.6,4.6],[6.2,-4.6],[-6,-4.2],[3.2,8.8],[-7.8,9.4]]){b.add(G.box(.5,.05,.5),{p:[x,.09,z],c:'#f2852b'});b.add(G.cone(.2,.62,10),{p:[x,.4,z],c:'#f2852b'});b.add(G.cyl(.1,.14,.13,10),{p:[x,.42,z],c:'#fff',ink:.4})}
 // fence + trees
 for(let i=0;i<46;i++){const a=i/46*PI*2;if(Math.abs(Math.sin(a)+1)<.05)continue;const x=Math.cos(a)*62,z=Math.sin(a)*62;b.add(G.box(.3,1.5,.3),{p:[x,.7,z],r:[0,-a,0],c:'#fff6ea'});b.add(G.box(.14,.2,8.5),{p:[Math.cos(a+.068)*62,1.0,Math.sin(a+.068)*62],r:[0,-a-.068,0],c:'#fff6ea'})}
 for(let i=0;i<26;i++){const a=R()*PI*2,r=66+R()*13,n=2+Math.floor(R()*3),k=Math.floor(R()*3);for(let j=0;j<n;j++)tree(b,Math.cos(a)*r+R()*7-3.5,Math.sin(a)*r+R()*7-3.5,.9+R()*.9,k)}
 for(const [x,z,s,k]of[[-22,-20,1.4,0],[-25,-15,1.1,2],[-20,-28,1.5,1],[24,-24,1.5,1],[27,-19,1.2,0],[23,2,1.2,0],[26,7,1,2],[-24,14,1.3,0],[-28,20,1.4,1],[-20,36,1.2,0],[20,38,1.4,0],[24,30,1.1,1],[17,50,1.3,2],[-14,52,1.4,0],[4,56,1.2,1],[-3,58,1.3,0],[11,55,1.2,0],[-8,56,1.1,2]])tree(b,x,z,s,k);
 // lawn dressing near the landing site
 for(let i=0;i<230;i++){const a=R()*PI*2,r=2.6+R()*R()*17,x=Math.cos(a)*r,z=LZ+Math.sin(a)*r;if(!clearL(x,z))tuft(b,x,z,1+R()*.7);else if(z<LZ+11)tuft(b,x,z,.5)}
 for(let i=0;i<110;i++){const a=R()*PI*2,r=3.2+R()*15,x=Math.cos(a)*r,z=LZ+Math.sin(a)*r;if(!clearL(x,z))flower(b,x,z,1+R()*.6);else if(z<LZ+8)flower(b,x,z,.5)}
 for(let i=0;i<20;i++){const a=R()*PI*2,r=5+R()*12;if(!clearL(Math.cos(a)*r,LZ+Math.sin(a)*r))b.add(G.ico(.2+R()*.25,1),{p:[Math.cos(a)*r,.08,LZ+Math.sin(a)*r],s:[1.2,.7,1],c:pick(['#cfc7dc','#dcd5e6'])})}
 for(let i=0;i<40;i++){tuft(b,-15.4-R()*5,-20+R()*32,1.2);tuft(b,15.4+R()*5,-20+R()*32,1.2);tuft(b,R()*26-13,11.6+R()*4,1.2);if(i%2)flower(b,R()*26-13,12+R()*4,1.3)}
 // bunting + lamp posts on apron edge
 for(const x of[-13,13])for(const z of[-14,-2,9]){b.add(G.cyl(.09,.12,4.4,8),{p:[x,2.2,z],c:'#2b8fa3'});b.add(G.sph(.3,12,10),{p:[x,4.5,z],c:'#fff3b8'})}
 for(const x of[-13,13])for(const [z0,z1]of[[-14,-2],[-2,9]])for(let i=1;i<14;i++){const u=i/14,y=4.2-Math.sin(u*PI)*.9;b.add(G.cone(.2,.42,3),{p:[x,y-.2,z0+(z1-z0)*u],r:[PI,PI/6*(i%2),0],s:[.25,1,1],c:['#ef5b4f','#ffd23f','#2fa39a','#fff'][i%4],ink:.6})}
 field.add(b.build());}
// windsock
export const sock=new T.Group;{const b=new Batch;b.add(G.cyl(.1,.14,7,8),{p:[0,3.5,0],c:'#fff6ea'});field.add((()=>{const g=b.build();g.position.set(9.5,0,14);return g})());sock.position.set(9.5,6.8,14);field.add(sock);for(let i=0;i<5;i++){const q=new Batch;q.add(G.cyl(.5-i*.07,.43-i*.07,.72,12,false),{p:[.36,0,0],r:[0,0,PI/2],c:i%2?'#fff':'#ef5b4f'});const s=q.build();const pv=new T.Group;pv.add(s);(i?sock.userData.last:sock).add(pv);if(i)pv.position.x=.7;sock.userData.last=pv;(sock.userData.j||(sock.userData.j=[])).push(pv)}}
// ---------- hangar ----------
export const hangar=new T.Group;field.add(hangar);
{const b=new Batch,rf=new Batch,W=11,Z0=-25,Z1=-54,D=Z0-Z1;const n=12;
 b.add(G.box(W*2,.12,D),{p:[0,.02,(Z0+Z1)/2],c:'#dcd2e2',t:'conc',k:.17,ink:.4});
 for(let i=0;i<n;i++){const a0=PI*i/n,a1=PI*(i+1)/n,x0=Math.cos(a0)*W,y0=Math.sin(a0)*7.2+1.2,x1=Math.cos(a1)*W,y1=Math.sin(a1)*7.2+1.2,L=Math.hypot(x1-x0,y1-y0);if(i==5||i==6)rf.add(G.box(L+.1,.1,D),{p:[(x0+x1)/2,(y0+y1)/2,(Z0+Z1)/2],r:[0,0,Math.atan2(y1-y0,x1-x0)],c:'#a9e2f5',ink:.6});else rf.add(G.box(L+.12,.18,D),{p:[(x0+x1)/2,(y0+y1)/2,(Z0+Z1)/2],r:[0,0,Math.atan2(y1-y0,x1-x0)],c:i%2?'#fff1de':'#f0675a',t:'corr',k:.8});
  for(let k=0;k<6;k++)rf.add(G.box(L+.1,.28,.28),{p:[(x0+x1)/2*.975,(y0+y1)/2*.975,Z0-.2-k*D/5*.985],r:[0,0,Math.atan2(y1-y0,x1-x0)],c:'#5c87b8',ink:.7})}
 for(const s of[-1,1])b.add(G.box(.2,1.4,D),{p:[s*W,.7,(Z0+Z1)/2],c:'#fff1de',t:'corr',k:.8});
 // back wall
 b.add(G.box(W*2,9,.2),{p:[0,4.2,Z1],c:'#ffe0b0',t:'plank',k:.35});for(const x of[-6,0,6]){b.add(G.box(3.4,2.5,.16),{p:[x,5,Z1+.15],c:'#fff'});b.add(G.box(3,2.1,.2),{p:[x,5,Z1+.16],c:'#a5e1f7',ink:.5});b.add(G.box(.12,2.1,.24),{p:[x,5,Z1+.18],c:'#fff',ink:.4});b.add(G.box(3,.12,.24),{p:[x,5,Z1+.18],c:'#fff',ink:.4})}
 // pegboard, bench, shelves
 b.add(G.box(7,2,.12),{p:[-5.5,2.4,Z1+.25],c:'#58b9ae'});for(let i=0;i<9;i++){const x=-8.6+i*.75;b.add(G.box(.12,.8+R()*.5,.08),{p:[x,2.4,Z1+.36],r:[0,0,R()*.3-.15],c:pick(['#ef5b4f','#ffd23f','#e7edf6'])});b.add(G.box(.34,.24,.1),{p:[x,2.95,Z1+.37],c:'#dfe7f2'})}
 b.add(G.box(7.4,.18,1.3),{p:[-5.5,1.12,Z1+1],c:'#d08c52',t:'plank'});for(const x of[-9,-5.5,-2])b.add(G.box(.2,1.1,1.1),{p:[x,.55,Z1+1],c:'#b06f42'});for(let i=0;i<8;i++){const h=.25+R()*.35;b.add(i%2?G.cyl(.14,.16,h,10):G.box(.4,h,.35),{p:[-8.6+i*.85,1.22+h/2,Z1+1],c:pick(['#ef5b4f','#ffd23f','#2fa39a','#a688e6','#fff'])})}
 for(let k=0;k<3;k++){b.add(G.box(5.6,.14,.9),{p:[6,1+k*1.05,Z1+.7],c:'#d08c52',t:'plank'});for(let i=0;i<6;i++){const h=.35+R()*.4;b.add(i%3?G.box(.55,h,.5):G.cyl(.24,.24,h,10),{p:[3.8+i*.88,1.07+k*1.05+h/2,Z1+.7],c:pick(['#ef5b4f','#ffd23f','#2fa39a','#a688e6','#fff','#f7a14b'])})}}
 // side dressing
 for(const [x,z,c]of[[-9.3,-33,'#ef5b4f'],[-9.4,-34.1,'#ffd23f'],[-8.5,-33.5,'#2fa39a'],[9.3,-30,'#ffd23f'],[9.2,-31.1,'#2b8fa3'],[8.4,-46,'#ef5b4f']])barrel(b,x,.08,z,c);
 for(const [x,z,s]of[[-9.2,-46,1.3],[-9.4,-44.5,1],[9.2,-36,1.4],[9.4,-37.6,1],[7.9,-49,1.2],[8.9,-28,1.1],[-8.8,-28.5,1.3]])crate(b,x,.08,z,s,R()*.6-.3);crate(b,-9.2,1.38,-46,.8,.4,'#f0bd7d');crate(b,9.2,1.48,-36,.8,.3,'#f0bd7d');
 for(let i=0;i<5;i++)b.add(G.tor(.48,.17,16),{p:[9.0,.25+i*.33,-41+Math.sin(i)*.08],r:[PI/2,0,0],c:'#4a3f5e'});
 // red tool chest
 b.add(G.box(1.5,1.2,.8),{p:[3.4,.75,-45.5],r:[0,-.3,0],c:'#ef5b4f'});for(let i=0;i<3;i++)b.add(G.box(1.35,.3,.06),{p:[3.4-.13,.45+i*.36,-45.5+.41],r:[0,-.3,0],c:'#ff8375',ink:.6});
 // hanging lamps
 for(const z of[-31,-38,-46])for(const x of[-5,5]){rf.add(G.cyl(.03,.03,2.2,5),{p:[x,6.6,z],c:'#4a3f5e',ink:.4});rf.add(G.cone(.75,.55,14),{p:[x,5.35,z],c:'#2fa39a'});rf.add(G.sph(.26,10,8),{p:[x,5.05,z],c:'#fff3a6',ink:.5})}
 // bunting inside
 for(const z of[-34.5,-49])for(let i=0;i<22;i++){const u=i/21;rf.add(G.cone(.24,.5,3),{p:[-9+18*u,5.6-Math.sin(u*PI)*1.2,z],r:[PI,0,0],s:[1,1,.2],c:['#ef5b4f','#ffd23f','#2fa39a','#ffffff'][i%4],ink:.6})}
 // sign over the door
 // scaffold
 {const x=-5.55,z=-42.4;b.add(G.box(1.95,.12,1.5),{p:[x,1.49,z],c:'#f0b26c',t:'plank',k:1});for(const dx of[-.9,.9])for(const dz of[-.65,.65])b.add(G.cyl(.05,.05,1.5,8),{p:[x+dx,.75,z+dz],c:'#ffd23f'});b.add(G.cyl(.04,.04,2.3,6),{p:[x,.75,z+.65],r:[0,0,.95],c:'#ffd23f'});for(const dx of[-.9,.9])b.add(G.cyl(.04,.04,1,6),{p:[x+dx,2.0,z-.65],c:'#ffd23f'});b.add(G.cyl(.04,.04,1.8,6),{p:[x,2.45,z-.65],r:[0,0,PI/2],c:'#ffd23f'});
  for(const dz of[-.25,.25])b.add(G.cyl(.04,.04,1.9,6),{p:[x-1.15,.92,z+dz+.5],r:[0,0,-.12],c:'#e7edf6'});for(let i=0;i<5;i++)b.add(G.cyl(.03,.03,.5,6),{p:[x-1.24+i*.045,.3+i*.33,z+.5],r:[PI/2,0,0],c:'#e7edf6'});b.add(G.box(.4,.24,.26),{p:[x+.72,1.67,z+.4],c:'#ef5b4f'});b.add(G.box(.16,.06,.08),{p:[x+.72,1.82,z+.4],c:'#4a3f5e'})}
 hangar.add(b.build());const roof=rf.build({cast:0});hangar.add(roof);
 const st=tex(1024,200,(g)=>{g.fillStyle='#fff6df';g.fillRect(0,0,1024,200);g.lineWidth=16;g.strokeStyle='#2b8fa3';g.strokeRect(12,12,1000,176);g.fillStyle='#e0483f';g.font='900 112px LF';g.textAlign='center';g.fillText('MEADOW FIELD',512,140)},0);const sg=new T.Mesh(G.plane(8.4,1.64),new T.MeshBasicMaterial({map:st}));sg.position.set(0,9.7,Z0+.2);hangar.add(sg);const q=new Batch;q.add(G.box(8.7,1.9,.25),{p:[0,9.7,Z0+.05],c:'#2b8fa3'});for(const x of[-3,3])q.add(G.box(.2,1.4,.2),{p:[x,8.6,Z0],c:'#2b8fa3'});hangar.add(q.build());}
// ---------- helicopter ----------
export const heli=new T.Group;scene.add(heli);export const rotor=new T.Group,tailr=new T.Group;
export const BL=4.55;
export function bladeBatch(weights=1){const b=new Batch;for(const s of[-1,1]){b.add(G.box(BL-.35,.075,.36),{p:[s*(BL+.35)/2,0,0],c:'#fff4e2'});b.add(G.box(.5,.085,.37),{p:[s*(BL-.75),0,0],c:'#ef5b4f'});b.add(G.box(.7,.12,.2),{p:[s*.5,0,0],c:'#8f86a8'});if(weights){b.add(G.box(.46,.25,.46),{p:[s*(BL-.12),0,0],c:'#ffc22e'});b.add(G.cyl(.23,.23,.27,12),{p:[s*(BL+.11),0,0],c:'#ffc22e'});for(const z of[-1,1])for(const dx of[-.26,.02])b.add(G.cyl(.055,.055,.09,6),{p:[s*(BL+dx),0,z*.25],r:[PI/2,0,0],c:'#e9eef7',ink:.7})}}b.add(G.cyl(.2,.26,.26,12),{p:[0,0,0],c:'#8f86a8'});b.add(G.sph(.15,12,8),{p:[0,.17,0],c:'#ffc22e'});return b}
export const bladesM=bladeBatch().build();rotor.add(bladesM);rotor.position.set(0,3.2,-.15);
// blur: disc + ghost blades + gold tip ring
export const blur=new T.Group;rotor.add(blur);
{const dt=tex(512,512,(g)=>{g.clearRect(0,0,512,512);const n=200;for(let i=0;i<n;i++){const a=i/n*PI*2,k=(Math.cos(a*2)*.5+.5)**3;g.beginPath();g.moveTo(256,256);g.arc(256,256,240,a,a+PI*2/n+.01);g.closePath();g.fillStyle=`rgba(255,250,238,${.10+k*.42})`;g.fill()}},0);
 const m=new T.Mesh(new T.CircleGeometry(BL,48).rotateX(-PI/2),new T.MeshBasicMaterial({map:dt,transparent:true,side:T.DoubleSide,depthWrite:false,fog:false}));blur.add(m);
 const r=new T.Mesh(new T.RingGeometry(BL-.36,BL+.3,64).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#ffc21f',transparent:true,opacity:.62,side:T.DoubleSide,depthWrite:false,fog:false}));r.position.y=.01;blur.add(r);const r2=new T.Mesh(new T.TorusGeometry(BL+.28,.05,6,64).rotateX(PI/2),new T.MeshBasicMaterial({color:'#fff0a8',transparent:true,opacity:.95,depthWrite:false}));blur.add(r2);blur.userData={m,r,r2}}
{const b=new Batch,RED='#ef5b4f',CR='#fff1dd';
 // lower shell (front half bowl), seats, body
 b.add(new T.SphereGeometry(1.12,28,12,0,PI*2,PI*.52,PI*.33),{p:[0,1.55,.75],c:RED});b.add(new T.CylinderGeometry(1.125,1.125,.1,28,1,true),{p:[0,1.47,.75],c:CR,ink:.8});
 b.add(G.cyl(1.05,1.05,.08,24),{p:[0,.98,.75],c:'#8f86a8',ink:0});
 b.add(G.box(1.9,1.5,.16),{p:[0,1.75,.02],c:'#ffe3b8',ink:.8});for(const x of[-.43,.43]){b.add(G.box(.7,.95,.2),{p:[x,1.7,.16],c:'#2fa39a'});b.add(G.box(.6,.16,.6),{p:[x,1.12,.5],c:'#2fa39a'})}
 b.add(G.box(2.0,1.75,1.3),{p:[0,1.75,-.68],c:RED});b.add(G.box(2.04,.24,1.34),{p:[0,1.75,-.68],c:CR,ink:.6});b.add(G.box(1.5,.5,1.7),{p:[0,2.75,-.55],c:CR});b.add(G.cyl(.62,.75,.35,14),{p:[0,2.95,-.15],c:'#8f86a8'});b.add(G.cyl(.09,.11,.55,10),{p:[0,3.05,-.15],c:'#d9d3e6'});
 b.add(G.cyl(.13,.13,.6,10),{p:[.55,2.95,-1.35],r:[-.7,0,0],c:'#8f86a8'});
 // boom
 b.add(G.cyl(.2,.52,4.2,14),{p:[0,2.15,-3.3],r:[PI/2+.06,0,0],c:RED});for(let i=0;i<4;i++)b.add(G.cyl(.47-i*.075,.49-i*.075,.2,14),{p:[0,2.14-i*.052*-1,-2.0-i*.95],r:[PI/2+.06,0,0],c:CR,ink:.6});
 b.add(G.box(.12,1.6,.75),{p:[0,2.85,-5.35],r:[-.35,0,0],c:CR});b.add(G.box(.14,.4,.7),{p:[0,3.35,-5.55],r:[-.35,0,0],c:RED});b.add(G.box(1.7,.1,.45),{p:[0,2.25,-4.7],c:CR});
 // skids
 for(const s of[-1,1]){b.add(G.cyl(.075,.075,3.5,10),{p:[s*1.12,.08,.1],r:[PI/2,0,0],c:'#ffd23f'});b.add(G.cyl(.075,.075,.55,10),{p:[s*1.12,.23,2.03],r:[PI/2-.65,0,0],c:'#ffd23f'});for(const z of[-.65,.95])b.add(G.cyl(.055,.055,1.05,8),{p:[s*.88,.52,z],r:[0,0,s*.5],c:'#d9d3e6'})}
 // headlight + number stripe
 b.add(G.sph(.17,12,10),{p:[0,.78,1.62],c:'#fff6c0'});
 // door frame lines on bubble
 b.add(new T.TorusGeometry(1.125,.032,6,40,PI),{p:[0,1.52,.75],r:[0,PI/2,0],c:CR,ink:.6});b.add(new T.TorusGeometry(1.125,.032,6,40,PI),{p:[0,1.52,.75],r:[0,0,0],c:CR,ink:.6});
 heli.add(b.build(),rotor,tailr);
 const gl=new T.Mesh(new T.SphereGeometry(1.11,28,16,0,PI*2,0,PI*.52),new T.MeshBasicMaterial({color:'#bfeaff',transparent:true,opacity:.13,depthWrite:false}));gl.position.set(0,1.55,.75);gl.renderOrder=5;heli.add(gl);
 for(const [a,w]of[[.55,.05],[.72,.022]]){const h=new T.Mesh(new T.TorusGeometry(1.1,w,4,16,.75),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.75}));h.position.set(0,1.55,.75);h.rotation.set(0,-a-PI/2+.2,.55,'YXZ');h.renderOrder=6;heli.add(h)}
 const t=new Batch;for(let i=0;i<2;i++)t.add(G.box(.07,1.5,.16),{r:[i*PI/2,0,0],c:'#fff4e2'});t.add(G.sph(.12,8,6),{c:'#ffc22e'});tailr.add(t.build());tailr.position.set(.16,2.75,-5.55)}
// ---------- height pole ----------
export const pole=new T.Group;scene.add(pole);
{const b=new Batch;for(let i=0;i<18;i++)b.add(G.cyl(.09,.09,1,10),{p:[0,i+.5,0],c:i%2?'#fff':'#ef5b4f',ink:.8});b.add(G.sph(.22,12,10),{p:[0,18.1,0],c:'#ffd23f'});pole.add(b.build());for(const [ft,c]of[[50,'#2fa39a'],[20,'#f2852b'],[10,'#e5484d']]){const y=ft*.3048;const q=new Batch;q.add(G.box(1.3,.86,.1),{p:[0,y+1.55,.1],c:'#fff'});pole.add(q.build());const s=new T.Mesh(G.plane(1.2,.77),new T.MeshBasicMaterial({map:tex(400,256,(g)=>{g.fillStyle=c;g.fillRect(0,0,400,256);g.fillStyle='#fff';g.font='900 168px LF';g.textAlign='center';g.fillText(ft,136,190);g.font='900 78px LF';g.fillText('FT',300,190)},0)}));s.position.set(0,y+1.55,.16);pole.add(s)}}
pole.position.set(1.25,0,LZ+5.2);
// ---------- elephant room ----------
export const room=new T.Group;scene.add(room);export const fan=new T.Group;
{const wp=tex(512,512,(g)=>{g.fillStyle='#ffd9e2';g.fillRect(0,0,512,512);for(let i=0;i<4;i++){g.fillStyle='#ffc6d4';g.fillRect(i*128,0,64,512)}g.fillStyle='#fff';for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.beginPath();g.arc(i*128+96,j*128+(i%2?96:32),11,0,7);g.fill()}});TX.wall=wp;
 const b=new Batch;b.add(G.box(9,.2,9),{p:[0,-.1,0],c:'#e0a066',t:'plank',k:.5});b.add(G.box(9,8,.2),{p:[0,4,-3],c:'#ffffff',t:'wall',k:.4});b.add(G.box(9,.5,.3),{p:[0,.25,-2.85],c:'#fff'});b.add(G.box(9,.2,9),{p:[0,6.1,0],c:'#fff1de',t:'plank',k:.4});
 b.add(G.cyl(2.3,2.3,.05,32),{p:[0,.03,.3],c:'#58b9ae'});b.add(G.cyl(1.9,1.9,.06,32),{p:[0,.035,.3],c:'#ffe3a1',ink:.5});
 b.add(G.box(1.5,1.9,.14),{p:[-1.75,3.4,-2.86],c:'#fff'});b.add(G.box(1.25,1.6,.16),{p:[-1.75,3.4,-2.84],c:'#8fdcf7',ink:.5});b.add(G.sph(.28,12,8),{p:[-1.55,3.7,-2.76],s:[1,1,.1],c:'#ffd23f',ink:.4});b.add(G.box(1.6,.15,.4),{p:[-1.75,2.4,-2.7],c:'#fff'});
 b.add(G.box(1.1,1.3,.1),{p:[1.75,3.5,-2.86],c:'#d08c52'});b.add(G.box(.86,1.05,.12),{p:[1.75,3.5,-2.84],c:'#a688e6',ink:.5});b.add(G.sph(.26,12,8),{p:[1.75,3.5,-2.76],s:[1,1.1,.12],c:'#ffe0a3',ink:.6});
 b.add(G.cyl(.36,.28,.6,12),{p:[-1.95,.3,-1.4],c:'#ef5b4f'});for(let i=0;i<8;i++){const a=i*.785;b.add(G.sph(.5,8,6),{p:[-1.95+Math.cos(a)*.42,1.2+(i%3)*.24,-1.4+Math.sin(a)*.3],r:[0,-a,.9],s:[1.1,.2,.34],c:i%2?'#4aa66e':'#5fbf77'})}
 b.add(G.cyl(.5,.5,.08,16),{p:[1.75,.95,-.4],c:'#d08c52'});b.add(G.cyl(.07,.1,.95,8),{p:[1.75,.47,-.4],c:'#b06f42'});for(let i=0;i<9;i++)b.add(G.sph(.1,8,6),{p:[1.6+(i%3)*.14,1.07+Math.floor(i/5)*.12,-.5+(i%2)*.15],s:[1.3,.8,.8],c:'#e2a24e',ink:.6});
 room.add(b.build({cast:0}));fan.add(bladeBatch().build());fan.scale.setScalar(.5);fan.position.set(0,4.55,-.4);room.add(fan);const q=new Batch;q.add(G.cyl(.05,.05,1.5,8),{p:[0,5.3,-.4],c:'#8f86a8'});q.add(G.cyl(.3,.2,.2,12),{p:[0,6,-.4],c:'#8f86a8'});room.add(q.build());room.position.set(0,0,0)}
// ---------- cockpit panel + lever ----------
export const panel=new T.Group;scene.add(panel);export const sw=new T.Group,needles=[];export let lamp;
{const b=new Batch;b.add(G.box(3.4,4.6,.3),{p:[0,0,0],c:'#ffe6bd'});for(let i=0;i<6;i++)for(const s of[-1,1])b.add(G.cyl(.05,.05,.06,8),{p:[s*1.05,-2+i*.8,.17],r:[PI/2,0,0],c:'#c9bcd6',ink:.6});b.add(G.box(1.5,1.55,.08),{p:[0,-.35,.17],c:'#2b8fa3'});b.add(G.cyl(.2,.24,.12,16),{p:[0,-.42,.24],r:[PI/2,0,0],c:'#dfe7f2'});
 for(const [x,y]of[[-.46,1.25],[.46,1.25]]){b.add(G.tor(.38,.06,28),{p:[x,y,.17],c:'#8f86a8'});b.add(G.cyl(.37,.37,.05,24),{p:[x,y,.15],r:[PI/2,0,0],c:'#fffaf0',ink:0});for(let i=0;i<7;i++){const a=PI*1.2-i/6*PI*1.4;b.add(G.box(.09,.03,.02),{p:[x+Math.cos(a)*.28,y+Math.sin(a)*.28,.19],r:[0,0,a],c:i>4?'#e5484d':'#4a3f5e',ink:0})}const n=new T.Group;const q=new Batch;q.add(G.box(.3,.045,.03),{p:[.1,0,0],c:'#e5484d',ink:.7});q.add(G.cyl(.05,.05,.05,10),{r:[PI/2,0,0],c:'#4a3f5e',ink:.6});n.add(q.build());n.position.set(x,y,.22);panel.add(n);needles.push(n)}
 for(let i=0;i<4;i++)b.add(G.cyl(.09,.09,.12,12),{p:[-.6+i*.4,-1.5,.2],r:[PI/2,0,0],c:['#ef5b4f','#ffd23f','#2fa39a','#a688e6'][i]});
 panel.add(b.build());const lb=new T.Mesh(G.plane(1.4,1.4),new T.MeshBasicMaterial({transparent:true,map:tex(512,512,(g)=>{g.textAlign='center';g.fillStyle='#fff';g.font='900 82px LF';g.fillText('ENGINE',290,92);g.font='900 50px LF';g.fillStyle='#ffe27a';g.fillText('ON',256,170);g.fillStyle='#fff';g.fillText('OFF',256,478)},0)}));lb.position.set(0,-.35,.215);panel.add(lb);
 const s=new Batch;s.add(G.cyl(.055,.085,.5,12),{p:[0,.25,0],c:'#e9eef7'});s.add(G.sph(.12,14,10),{p:[0,.53,0],c:'#ef5b4f'});sw.add(s.build());sw.position.set(0,-.42,.28);panel.add(sw);
 lamp=new T.Mesh(G.sph(.1,14,10),new T.MeshBasicMaterial({color:'#7dff8a'}));lamp.position.set(-.51,.2,.24);panel.add(lamp);const k=new Batch;k.add(G.tor(.11,.03,18),{p:[-.51,.2,.22],c:'#dfe7f2'});panel.add(k.build())}
export const lever=new T.Group,leverArm=new T.Group;scene.add(lever);
{const b=new Batch;b.add(G.box(4,.3,3),{p:[0,-.15,0],c:'#8f86a8',t:'corr',k:.6});b.add(G.box(4,5,.2),{p:[0,2.3,-1.3],c:'#ffe3b8',t:'plank',k:.4});b.add(G.box(.8,.4,.7),{p:[0,.2,0],c:'#2b8fa3'});b.add(G.box(.2,.06,.6),{p:[0,.42,0],c:'#3b2a50'});b.add(G.box(.9,.9,.1),{p:[-.55,2.55,-1.15],c:'#fff'});lever.add(b.build());
 const s=new T.Mesh(G.plane(.84,.84),new T.MeshBasicMaterial({map:tex(256,256,(g)=>{g.fillStyle='#ffd23f';g.fillRect(0,0,256,256);g.fillStyle='#2c1c3f';g.font='900 74px LF';g.textAlign='center';g.fillText('PULL',128,102);g.beginPath();g.moveTo(128,122);g.lineTo(190,180);g.lineTo(150,180);g.lineTo(150,236);g.lineTo(106,236);g.lineTo(106,180);g.lineTo(66,180);g.fill()},0)}));s.position.set(-.55,2.55,-1.08);lever.add(s);
 const q=new Batch;q.add(G.cyl(.07,.09,1.5,12),{p:[0,.75,0],c:'#e9eef7'});q.add(G.cyl(.12,.12,.5,14),{p:[0,1.35,0],c:'#4a3f5e'});q.add(G.sph(.17,14,10),{p:[0,1.68,0],c:'#ef5b4f'});leverArm.add(q.build());leverArm.position.set(0,.4,0);lever.add(leverArm)}
// ---------- piggy bank ----------
export const piggy=new T.Group;{const b=new Batch,P='#ff9fbe';b.add(G.sph(.5,24,18),{p:[0,.52,0],s:[1.2,1,1],c:P});b.add(G.cyl(.2,.23,.2,16),{p:[.62,.5,0],r:[0,0,PI/2],c:'#ff83aa'});for(const z of[-.075,.075])b.add(G.sph(.036,8,6),{p:[.73,.5,z],c:'#8b2f56',ink:0});for(const z of[-1,1]){b.add(G.cone(.15,.26,4),{p:[.3,.98,z*.27],r:[z*.35,0,-.2],c:'#ff83aa'});b.add(G.sph(.055,10,8),{p:[.5,.68,z*.22],c:'#2c1c3f',ink:0});b.add(G.sph(.02,6,5),{p:[.545,.7,z*.21],c:'#fff',ink:0});for(const x of[-.3,.3])b.add(G.cyl(.12,.13,.26,10),{p:[x,.1,z*.25],c:P})}b.add(G.box(.34,.04,.08),{p:[-.05,1.01,0],c:'#8b2f56',ink:.5});b.add(G.tor(.09,.028,12),{p:[-.64,.62,0],r:[0,.4,0],c:'#ff83aa'});piggy.add(b.build());}
rotor.add(piggy);piggy.position.set(BL-.1,.12,0);
// ---------- pillow ----------
export const pillow=new T.Group;{const b=new Batch;b.add(G.sph(1,24,14),{s:[.78,.2,.55],p:[0,.2,0],c:'#c9a6f5'});for(const x of[-1,1])for(const z of[-1,1])b.add(G.cone(.09,.22,8),{p:[x*.66,.2,z*.42],r:[0,0,-x*1.3],c:'#ffd23f'});pillow.add(b.build())}scene.add(pillow);
// ---------- pinwheel ----------
export const pin=new T.Group,pinw=new T.Group;{const cs=['#ef5b4f','#ffd23f','#2fa39a','#a688e6','#ff9fbe','#59b9ee'];const b=new Batch;for(let i=0;i<6;i++){const a=i*PI/3;const g=new T.BufferGeometry;const v=(r,t,z)=>[Math.cos(a+t)*r,Math.sin(a+t)*r,z];const A=v(0,0,.02),B=v(.62,.0,.02),C=v(.52,.62,.12),D=v(.3,.75,.16);const tri=[A,B,C,A,C,D];g.setAttribute('position',new T.BufferAttribute(new Float32Array(tri.flat()),3));g.computeVertexNormals();b.add(g,{c:cs[i],ink:0});const g2=new T.BufferGeometry;g2.setAttribute('position',new T.BufferAttribute(new Float32Array([A,C,B,A,D,C].flat()),3));g2.computeVertexNormals();b.add(g2,{c:cs[i],ink:0});const pts=[A,B,C,D,A].map(p=>new T.Vector3(...p));for(let k=0;k<4;k++){const d=pts[k+1].clone().sub(pts[k]);const L=d.length();const m=pts[k].clone().add(pts[k+1]).multiplyScalar(.5);b.add(G.cyl(.011,.011,L,5),{p:m.toArray(),r:new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).toArray().slice(0,3),c:'#2c1c3f',ink:0})}}b.add(G.sph(.075,12,8),{p:[0,0,.17],c:'#ffd23f'});pinw.add(b.build());pin.add(pinw);const q=new Batch;q.add(G.cyl(.028,.028,1.6,8),{p:[0,-.8,-.03],c:'#fff'});pin.add(q.build())}scene.add(pin);
// ---------- effect pools ----------
const pool=(n,mk)=>{const a=[];for(let i=0;i<n;i++){const o=mk(i);o.visible=false;scene.add(o);a.push(o)}return a};
const pfB=new Batch;for(const [x,y,z,s] of [[0,0,0,.8],[.7,-.12,.1,.55],[-.68,-.1,.15,.6],[.2,.5,-.1,.55],[-.3,.36,.3,.5]])pfB.add(G.ico(s,2),{p:[x,y,z],c:'#ffffff',ink:.45});const pf0=pfB.build({cast:0,recv:0});
export const puffs=pool(90,()=>pf0.clone());
const cB=new Batch;cB.add(G.cyl(.14,.14,.05,16),{r:[PI/2,0,0],c:'#ffc91f'});cB.add(G.cyl(.09,.09,.06,12),{r:[PI/2,0,0],c:'#ffe88a',ink:0});const c0=cB.build({cast:0});
export const coins=pool(60,()=>c0.clone());
const stG=G.box(.035,1,.035),stM=new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.75,fog:false,depthWrite:false});export const streaks=pool(46,()=>new T.Mesh(stG,stM));
// air arrows: chunky up arrows
const aB=new Batch;aB.add(G.box(.34,1.5,.12),{p:[0,-.75,0],c:'#ffffff'});aB.add(G.cone(.48,.7,4),{p:[0,.35,0],r:[0,PI/4,0],s:[1,1,.3],c:'#ffffff'});const a0=aB.build({cast:0,recv:0,mats:{flat:new T.MeshBasicMaterial({color:'#4fc8ff',transparent:true,opacity:.88,fog:false,depthWrite:false})}});
export const arrows=pool(16,()=>a0.clone());
const rG=new T.TorusGeometry(1,.16,10,40).rotateX(PI/2);export const rings=pool(8,()=>new T.Mesh(rG,new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.8,fog:false,depthWrite:false})));
export const birds=pool(7,()=>{const o=new T.Group;for(const s of[-1,1]){const b=new Batch;b.add(G.box(.62,.05,.24),{p:[s*.3,0,0],c:'#ffffff',ink:.8});b.add(G.box(.2,.055,.2),{p:[s*.62,0,-.03],c:'#5b4f73',ink:.6});o.add(b.build({cast:0}))}const b=new Batch;b.add(G.sph(.14,8,6),{s:[.8,.7,1.9],c:'#ffffff',ink:.8});o.add(b.build({cast:0}));return o});
// wrench (3D) for the insert
export const wrench=new T.Group;{const b=new Batch;b.add(G.box(.09,.75,.05),{p:[0,-.45,0],c:'#dfe7f2'});b.add(G.cyl(.13,.13,.06,6),{r:[PI/2,0,0],c:'#dfe7f2'});wrench.add(b.build())}scene.add(wrench);
export const hideAll=()=>{for(const p of[puffs,coins,streaks,arrows,rings,birds])for(const o of p)o.visible=false;for(const o of[room,panel,lever,piggy,pillow,pin,wrench,pole])o.visible=false;for(const o of[land,field,hangar,heli,clouds])o.visible=true;bladesM.visible=true};
