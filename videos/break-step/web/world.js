import * as THREE from 'three';import {scene,toon,flat} from './engine.js';import * as X from './tex.js';import {rng,ss,clamp,lerp,TAU,hash,in2} from './util.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const G={valley:new THREE.Group(),parade:new THREE.Group(),park:new THREE.Group()};for(const k in G)scene.add(G[k]);
const M={brick:toon({map:X.brick()}),fac:toon({map:X.facade()}),fac2:toon({map:X.facade('#d98a4a',{seed:5,glass:'#3f7f9a'})}),fac3:toon({map:X.facade('#b8506a',{seed:7,arch:0})}),stone:toon({map:X.stone()}),stoneW:toon({map:X.stone('#d8c9b0',8,'#7d6670')}),plank:toon({map:X.planks()}),plankD:toon({map:X.planks('#8f5a3a',4,14)}),plankR:toon({map:X.planks('#d9604a',4,15)}),cob:toon({map:X.cobble()}),grass:toon({map:X.grass()}),dirt:toon({map:X.dirt()}),roof:toon({map:X.roof()}),roof2:toon({map:X.roof('#c65a3f',18)}),iron:toon({map:X.iron()}),ironR:toon({map:X.iron('#c23b45',11)}),leaf:toon({map:X.leaves()}),leaf2:toon({map:X.leaves('#7cc043',19)}),leaf3:toon({map:X.leaves('#2f8a55',29)}),blossom:toon({map:X.leaves('#ff9fb8',39)}),bark:toon({map:X.planks('#8a5a40',3,24)}),
 cream:toon({color:'#f6e3bd'}),dark:toon({color:'#3a3350'}),gold:toon({color:'#ffc64a'}),red:toon({color:'#e2434f'}),white:toon({color:'#fff6ea'}),blue:toon({color:'#3f7fd0'}),yellow:toon({color:'#ffd23f'})};
export {M};
/** box with world-scaled UVs (t metres per texture repeat) */
export function boxG(w,h,d,t=2){const g=new THREE.BoxGeometry(w,h,d);const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i)+w/2,y=p.getY(i)+h/2,z=p.getZ(i)+d/2;Math.abs(n.getX(i))>.5?u.setXY(i,z/t,y/t):Math.abs(n.getY(i))>.5?u.setXY(i,x/t,z/t):u.setXY(i,x/t,y/t)}return g}
export function box(par,w,h,d,mat,x,y,z,t=2,ry=0,cast=true){const m=new THREE.Mesh(boxG(w,h,d,t),mat);m.position.set(x,y+h/2,z);m.rotation.y=ry;m.castShadow=cast;m.receiveShadow=true;par.add(m);return m}
export function cyl(par,r0,r1,h,mat,x,y,z,s=12,cast=true){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,h,s),mat);m.position.set(x,y+h/2,z);m.castShadow=cast;m.receiveShadow=true;par.add(m);return m}
const UB=new THREE.BoxGeometry(1,1,1);
export class Segs{constructor(par,n,mat){this.m=new THREE.InstancedMesh(UB,mat,n);this.m.frustumCulled=false;this.m.castShadow=this.m.receiveShadow=true;this.i=0;par.add(this.m)}
 reset(){this.i=0}
 seg(a,b,w,h=w,roll=0){const d=b.clone().sub(a),L=d.length()||1e-4;d.divideScalar(L);const q=new THREE.Quaternion().setFromUnitVectors(V(0,0,1),d);if(Math.abs(d.y)<.995){const o=new THREE.Matrix4().lookAt(b,a,V(0,1,0));q.setFromRotationMatrix(o)}if(roll)q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),roll));this.m.setMatrixAt(this.i++,new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),q,V(w,h,L)))}
 mat(m){this.m.setMatrixAt(this.i++,m)}
 done(){this.m.count=this.i;this.m.instanceMatrix.needsUpdate=true}}
// ---- shared scatter
function gable(par,w,h,d,mat,x,y,z,ry=0){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);const p=g.attributes.position,u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<p.count;i++)if(Math.abs(n.getZ(i))<.5)u.setXY(i,p.getZ(i)/3,Math.hypot(p.getX(i),p.getY(i)-h)/3);else u.setXY(i,p.getX(i)/3,p.getY(i)/3);const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;par.add(m);return m}
export function house(par,x,y,z,w,h,d,ry,k=0,far=false){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;par.add(g);box(g,w,h,d,[M.fac,M.fac2,M.fac3][k%3],0,0,0,4);box(g,w+.3,.35,d+.3,M.stoneW,0,0,0,2,0,false);gable(g,w+.9,h*.42,d+.9,k%2?M.roof2:M.roof,0,h,0);box(g,.8,h*.55,.8,M.brick,w*.25,h*.85,d*.2,2);if(!far){box(g,1.2,2.1,.16,k%2?M.blue:M.red,0,0,d/2+.03,2);box(g,1.6,.2,.6,M.stoneW,0,0,d/2+.2,2)}return g}
const ico=new THREE.IcosahedronGeometry(1,2);
export function tree(par,x,y,z,s=1,k=0,seed=1){const r=rng(seed*77+5);const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);par.add(g);cyl(g,.32,.2,2.6,M.bark,0,0,0,8);const mat=[M.leaf,M.leaf2,M.leaf3,M.blossom][k];
 if(k==2){for(let i=0;i<4;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(1.9-i*.38,2.2,10),mat);c.position.y=2.4+i*1.25;c.rotation.y=i;c.castShadow=c.receiveShadow=true;g.add(c)}}
 else for(let i=0;i<7;i++){const a=i*2.4,q=i?1.05:0;const c=new THREE.Mesh(ico,mat);c.position.set(Math.cos(a)*q*(1+r()*.3),3.3+(i?r()*1.7:1.1),Math.sin(a)*q*(1+r()*.3));c.scale.setScalar(i?.95+r()*.45:1.45);c.castShadow=c.receiveShadow=true;g.add(c)}
 return g}
export function bush(par,x,y,z,s,k,seed){const r=rng(seed*13+1);for(let i=0;i<3;i++){const c=new THREE.Mesh(ico,[M.leaf,M.leaf2,M.leaf3,M.blossom][k]);c.position.set(x+(i-1)*s*.75,y+s*.3,z+(r()-.5)*s*.6);c.scale.setScalar(s*(.6+r()*.35));c.castShadow=c.receiveShadow=true;par.add(c)}}
const tuft=(()=>{const p=[],n=[],c=[];const r=rng(3);for(let i=0;i<7;i++){const a=i*TAU/7+r(),x=Math.cos(a)*.1,z=Math.sin(a)*.1,w=.035,h=.28+r()*.28,l=.16;const tx=-Math.sin(a)*w,tz=Math.cos(a)*w;p.push(x-tx,0,z-tz,x+tx,0,z+tz,x+Math.cos(a)*l,h,z+Math.sin(a)*l);for(let k=0;k<3;k++)n.push(0,1,0);c.push(.36,.6,.2,.36,.6,.2,.82,1,.45)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g})();
const grassM=toon({vertexColors:true,side:THREE.DoubleSide,ink:false,color:'#d6ffb0'});
export function tufts(par,n,f,seed){const m=new THREE.InstancedMesh(tuft,grassM,n);const r=rng(seed);let k=0;const o=new THREE.Object3D();for(let i=0;i<n*3&&k<n;i++){const q=f(r);if(!q)continue;o.position.set(...q);o.rotation.set(0,r()*TAU,0);o.scale.setScalar(.7+r()*.9);o.updateMatrix();m.setMatrixAt(k++,o.matrix)}m.count=k;m.receiveShadow=true;m.frustumCulled=false;par.add(m)}
export function flowers(par,n,f,seed){const r=rng(seed);const cs=['#ff6f91','#ffd23f','#ffffff','#b98cff'];const ge=new THREE.SphereGeometry(.075,6,5);for(const col of cs){const m=new THREE.InstancedMesh(ge,flat({color:col}),n);let k=0;const o=new THREE.Object3D();for(let i=0;i<n*3&&k<n;i++){const q=f(r);if(!q)continue;o.position.set(q[0],q[1]+.3+r()*.15,q[2]);o.scale.setScalar(.8+r()*.8);o.updateMatrix();m.setMatrixAt(k++,o.matrix)}m.count=k;m.frustumCulled=false;par.add(m)}}
export function chimney(par,x,y,z,h){cyl(par,1.3,.8,h,M.brick,x,y,z,12);cyl(par,1.05,1.1,.8,M.stoneW,x,y+h-.6,z,12);return[x,y+h,z]}
function mill(par,x,y,z,ry,n,fl,k){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;par.add(g);box(g,n*4,fl*4,12,[M.fac,M.fac2,M.fac3][k],0,0,0,4);gable(g,13.4,3.6,n*4+1,M.roof,0,fl*4,0,Math.PI/2);box(g,n*4+.6,.7,12.6,M.stoneW,0,0,0,2);box(g,n*4+.6,.5,12.6,M.stoneW,0,fl*4-.4,0,2);return g}
// ---- sky
const skyM=new THREE.Mesh(new THREE.SphereGeometry(1000,48,24),new THREE.MeshBasicMaterial({map:X.sky(),side:THREE.BackSide,fog:false,depthWrite:false}));skyM.renderOrder=-5;skyM.frustumCulled=false;scene.add(skyM);export const sky=skyM;
// ---- VALLEY -------------------------------------------------------------
export const DY=5.2,HL=22,TW=2.55,TH=8.6; // deck height, half-length, tower x, tower height above deck
const nz=(x,z)=>Math.sin(x*.05+1.3)*Math.cos(z*.043)*1.6+Math.sin(x*.13+z*.09)*.5;
export function groundH(x,z){const a=Math.abs(z);let bank=ss(20.5,31,a);const near=1-ss(7,12,Math.abs(x));const flatR=1-ss(4,16,Math.abs(x));let h=lerp(-1.2,DY-.12,bank);h+=nz(x,z)*ss(27,60,a)*(1-flatR);h+=ss(85,300,a)*(26+nz(x*.4,z*.4)*9)*(1-.7*(1-ss(0,60,Math.abs(x)))*0);return h}
{const g=G.valley;const N=130,S=640;const ge=new THREE.PlaneGeometry(S,S,N*2,N*2);ge.rotateX(-Math.PI/2);const p=ge.attributes.position,u=ge.attributes.uv;
 for(let i=0;i<p.count;i++){let x=p.getX(i)/320,z=p.getZ(i)/320;x=Math.sign(x)*Math.pow(Math.abs(x),1.7)*320;z=Math.sign(z)*Math.pow(Math.abs(z),1.7)*320;p.setXYZ(i,x,groundH(x,z),z);u.setXY(i,x/5,z/5)}ge.computeVertexNormals();const m=new THREE.Mesh(ge,M.grass);m.receiveShadow=true;g.add(m);
 // roads
 for(const s of[-1,1]){const rg=new THREE.PlaneGeometry(6,66,6,40);rg.rotateX(-Math.PI/2);const q=rg.attributes.position,uu=rg.attributes.uv;for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i)+s*(32+33);q.setXYZ(i,x+Math.sin(z*.7)*.12*Math.sign(x),Math.max(groundH(x,z),DY-.12)+.05,z);uu.setXY(i,x/3.2,z/3.2)}rg.computeVertexNormals();const r=new THREE.Mesh(rg,M.dirt);r.receiveShadow=true;g.add(r);
  // stone abutment
  box(g,8.4,DY+1.6,11,M.stone,0,-1.7,s*(HL+5.2),2.4);box(g,.7,1,10.4,M.stoneW,-3.7,DY-.1,s*(HL+5.6),1.6);box(g,.7,1,10.4,M.stoneW,3.7,DY-.1,s*(HL+5.6),1.6);
  for(const q of[-1,1]){cyl(g,.42,.42,1.7,M.stoneW,q*3.7,DY-.1,s*(HL+11),10);const b=new THREE.Mesh(new THREE.SphereGeometry(.42,12,10),M.stoneW);b.position.set(q*3.7,DY+1.9,s*(HL+11));b.castShadow=true;g.add(b);
   box(g,2.2,1.7,3.4,M.stone,q*(TW+.05)*1.0+q*1.9,DY-.3,s*(HL+16.6),1.8)}}
 // river
 const wg=new THREE.PlaneGeometry(640,62,1,1);wg.rotateX(-Math.PI/2);const wt=X.water();wt.repeat.set(64,6.2);const wm=toon({map:wt});G.water=new THREE.Mesh(wg,wm);G.water.receiveShadow=true;g.add(G.water);G.wt=wt;
 // rocks + reeds on banks
 const r=rng(44);const rk=new THREE.DodecahedronGeometry(1,0);for(let i=0;i<90;i++){const s=r()<.5?-1:1,x=(r()-.5)*110;if(Math.abs(x)<5.5)continue;const z=s*(20.6+r()*3.5);const m=new THREE.Mesh(rk,i%3?M.stone:M.stoneW);m.position.set(x,groundH(x,z)+.1,z);m.scale.set(.4+r()*.9,.3+r()*.6,.4+r()*.8);m.rotation.y=r()*6;m.castShadow=m.receiveShadow=true;g.add(m)}
 const okB=(x,z)=>Math.abs(x)>4.6||Math.abs(z)>62;
 tufts(g,9000,r=>{const s=r()<.5?-1:1,x=(r()-.5)*2*Math.pow(r(),.7)*46,z=s*(24+Math.pow(r(),1.4)*50);return okB(x,z)&&[x,groundH(x,z)-.03,z]},4);
 flowers(g,260,r=>{const s=r()<.5?-1:1,x=(r()-.5)*60,z=s*(27+r()*34);return okB(x,z)&&[x,groundH(x,z),z]},5);
 // trees
 for(let i=0;i<64;i++){const s=i%2?-1:1,sx=(i>>1)%2?-1:1;const x=sx*(8+r()*r()*85),z=s*(30+r()*70);if(Math.abs(x)<9||(z<-24&&z>-64&&x>0&&x<27))continue;tree(g,x,groundH(x,z)-.1,z,1.1+r()*1.1,[0,1,2,0,3,1][i%6],i)}
 for(let i=0;i<40;i++){const s=i%2?-1:1,sx=(i>>1)%2?-1:1;const x=sx*(5.4+r()*12),z=s*(33+r()*28);bush(g,x,groundH(x,z),z,.6+r()*.6,[0,1,3,2][i%4],i)}
 // town: mills + terraces, Broughton side (-z) and Pendleton side (+z)
 G.smoke=[];
 for(const[x,z,ry,n,f,k,c]of[[-26,-78,.25,7,4,0,24],[24,-92,-.2,8,5,1,30],[-58,-104,.1,9,5,2,34],[60,-84,-.35,7,4,0,27],[-34,86,-.2,8,4,1,28],[34,96,.15,8,5,0,32],[72,80,.4,6,4,2,24]]){const y=groundH(x,z)-1;mill(g,x,y,z,ry,n,f,k);G.smoke.push(chimney(g,x+n*2+3,y,z+3,c))}
 for(let i=0;i<9;i++)for(const s of[-1,1]){const x=(i<5?-1:1)*(11+(i%5)*7.2),z=s*(64+(i%2)*1.6);house(g,x,groundH(x,z)-.2,z,6.2,5.2+(i%3),6.4,s>0?Math.PI:0,i+(s>0?1:0))}
 // church (hero landmark, seen past the bridge)
 for(const s of[-1,1]){const c=new THREE.Group();c.position.set(s*-9,groundH(9,s*110)-1,s*112);c.rotation.y=s>0?Math.PI:0;g.add(c);box(c,8,22,8,M.stoneW,0,0,0,4);box(c,9,.8,9,M.stone,0,21.5,0,2);const sp=new THREE.Mesh(new THREE.ConeGeometry(5.2,17,4),M.roof);sp.position.y=30.8;sp.rotation.y=Math.PI/4;sp.castShadow=true;c.add(sp);const f=new THREE.Mesh(new THREE.CylinderGeometry(2.3,2.3,.3,24),M.cream);f.rotation.x=Math.PI/2;f.position.set(0,17.5,4.1);c.add(f);box(c,.25,1.8,.2,M.dark,0,17.5,4.3);box(c,1.3,.25,.2,M.dark,.55,17.4,4.3)}
 // boats, lamps, fence, sign
 for(const[x,z,k]of[[-13,-15,'red'],[15,14,'blue'],[-24,12,'yellow']]){const b=new THREE.Group();b.position.set(x,.1,z);b.rotation.y=x*.1;g.add(b);box(b,1.7,.7,4.4,M[k],0,-.1,0,2);box(b,1.3,.1,3.8,M.plankD,0,.55,0,2);box(b,1.4,.12,.5,M.plank,0,.68,.6,2);(G.boats??=[]).push(b)}
 for(const s of[-1,1])for(const q of[-1,1])for(const z of[40,54]){if(s<0&&q>0)continue;lamp(g,q*4.1,groundH(4,s*z),s*z)}
 for(const s of[-1,1])for(const q of[-1,1])for(let i=0;i<7;i++){const x=q*(5.2+i*2.2),z=s*(35.5);box(g,.22,1.2,.22,M.white,x,groundH(x,z)-.1,z,2);if(i<6){box(g,2.2,.14,.1,M.white,x+q*1.1,groundH(x+q,z)+.45,z,2,0,false);box(g,2.2,.14,.1,M.white,x+q*1.1,groundH(x+q,z)+.8,z,2,0,false)}}
}
export function lamp(par,x,y,z){cyl(par,.2,.14,.6,M.dark,x,y,z,8);cyl(par,.08,.07,3.3,M.dark,x,y+.5,z,8);box(par,.44,.6,.44,M.yellow,x,y+3.8,z);const c=new THREE.Mesh(new THREE.ConeGeometry(.42,.4,4),M.dark);c.position.set(x,y+4.6,z);c.rotation.y=.785;par.add(c)}
// ---- BRIDGE (dynamic)
const BR={g:new THREE.Group()};G.valley.add(BR.g);G.bridge=BR.g;
const NP=88;BR.deck=new THREE.InstancedMesh(boxG(5.3,.2,.47,2),M.plank,NP);BR.deck.castShadow=BR.deck.receiveShadow=true;BR.deck.frustumCulled=false;BR.g.add(BR.deck);
{const c=new THREE.Color(),r=rng(9);for(let i=0;i<NP;i++){c.setScalar(.82+r()*.2);c.g*=.97;BR.deck.setColorAt(i,c)}}
BR.rail=new Segs(BR.g,420,M.ironR);BR.chain=new Segs(BR.g,760,M.iron);BR.hang=new Segs(BR.g,220,M.dark);BR.beam=new Segs(BR.g,120,M.plankD);
BR.tow=[];for(const s of[-1,1])for(const q of[-1,1]){const t=new THREE.Group();t.position.set(q*TW*1.12,DY,s*HL);BR.g.add(t);box(t,1.25,.7,1.25,M.stoneW,0,-.1,0,1.4);const c=cyl(t,.42,.3,TH-.9,M.iron,0,.5,0,14);cyl(t,.55,.55,.3,M.gold,0,.6,0,14);cyl(t,.44,.44,.22,M.gold,0,TH*.5,0,14);cyl(t,.42,.55,.4,M.gold,0,TH-.75,0,14);box(t,1,.45,1,M.iron,0,TH-.4,0,1);const b=new THREE.Mesh(new THREE.SphereGeometry(.42,14,10),M.gold);b.position.y=TH+.4;b.castShadow=true;t.add(b);BR.tow.push({t,s,q})}
// cross signs over each portal
{const sg=X.sign(['BROUGHTON BRIDGE','1826']);const sm=toon({map:sg});for(const s of[-1,1]){const g=new THREE.Group();g.position.set(0,DY+TH-1.5,s*HL);BR.g.add(g);const w=TW*2.24;box(g,w,.3,.3,M.iron,0,1.0,0,1);box(g,w,.22,.22,M.iron,0,-.55,0,1);const f=new THREE.Mesh(new THREE.PlaneGeometry(w-1.1,1.3),sm);f.position.z=.2;const f2=f.clone();f2.rotation.y=Math.PI;f2.position.z=-.2;g.add(f,f2);const bk=box(g,w-1.05,1.34,.3,M.dark,0,-.67,0);BR['sg'+s]=g}}
export const BS={t:0,amp:0,w:2,col:0,tip:0,slack:0,stay:0}; // state for this frame
/** deck pose at z: height offset and roll */
export function deckP(z){const e=Math.cos(z/HL*Math.PI/2);let y=.35*Math.max(0,e);const a=BS.amp;y+=a*Math.sin((z/HL+1)*Math.PI*1.5)*Math.sin(BS.t*Math.PI*2*BS.w)*1; let roll=a*.10*Math.sin((z/HL+1)*Math.PI)*Math.sin(BS.t*TAU*BS.w+1.1);
 if(BS.col>0){const f=1-ss(-HL-.5,-1,z);const fl=1-clamp((z+HL)/21);y-=BS.col*(3.6*fl);roll-=BS.col*.34*Math.min(1,fl*1.4)}
 return{y:DY+y,roll}}
export function deckY(x,z){if(Math.abs(z)>HL)return DY+.02;const p=deckP(z);return p.y+.1+Math.sin(p.roll)*x}
const m4=new THREE.Matrix4(),qq=new THREE.Quaternion(),eu=new THREE.Euler();
const topOf=(s,q)=>{const t=BR.tow.find(o=>o.s==s&&o.q==q).t;t.updateMatrix();return V(0,TH,0).applyMatrix4(t.matrix)};
export function updateBridge(){
 for(const{t,s,q}of BR.tow){t.rotation.set(0,0,0);if(s<0&&q>0){t.rotation.x=BS.tip*1.32;t.rotation.z=BS.tip*.16;t.position.y=DY-BS.tip*BS.tip*1.6}}
 const sg=BR['sg-1'];sg.rotation.z=-BS.tip*.95;sg.position.set(BS.tip*1.2,DY+TH-1.5-BS.tip*3.6,-HL+BS.tip*3.5);
 for(let i=0;i<NP;i++){const z=-HL+(i+.5)*.5,p=deckP(z),p2=deckP(z+.25);eu.set(-Math.atan2(p2.y-p.y,.25),0,p.roll);let pop=0;if(BS.col>0&&z<-HL+7){const h=hash(i);if(h<.4){const k=clamp(BS.colT-h);pop=k>0?6*k-9*k*k:0;eu.x+=k*5*(h-.2);eu.z+=k*3}}qq.setFromEuler(eu);m4.compose(V(0,Math.max(p.y+pop,-.4),z),qq,V(1,1,1));BR.deck.setMatrixAt(i,m4)}BR.deck.instanceMatrix.needsUpdate=true;
 const R=BR.rail,C=BR.chain,H=BR.hang,B=BR.beam;[R,C,H,B].forEach(o=>o.reset());
 const at=(x,y,z)=>{const p=deckP(clamp(z,-HL,HL));return V(x*Math.cos(p.roll)-y*Math.sin(p.roll),p.y+Math.sin(p.roll)*x+y,z)};
 for(let i=0;i<22;i++){const z=-HL+i*2+.0;B.seg(at(-2.9,-.28,z+.6),at(2.9,-.28,z+.6),.26,.3)}
 for(const q of[-1,1]){for(let i=0;i<22;i++){const a=-HL+i*2,b=a+2;B.seg(at(q*2.3,-.28,a),at(q*2.3,-.28,b),.24,.36);R.seg(at(q*2.62,1.12,a),at(q*2.62,1.12,b),.13,.12);R.seg(at(q*2.62,.62,a),at(q*2.62,.62,b),.07);R.seg(at(q*2.62,0,a),at(q*2.62,1.2,a),.13);
   R.seg(at(q*2.62,.1,a),at(q*2.62,1.1,b),.05);R.seg(at(q*2.62,1.1,a),at(q*2.62,.1,b),.05)}
  // main chain: parabola between tower tops, disturbed by collapse
  const A=topOf(-1,q),Z=topOf(1,q);const loose=q>0?BS.tip:0;const ch=u=>{const p=A.clone().lerp(Z,u);const sagY=lerp(p.y,0,0);const base=4*u*(1-u);const dk=deckP(lerp(-HL,HL,u)).y-DY-.35*Math.cos((u-.5)*Math.PI);p.y-=base*(7.1)-dk*base*.8;p.x=lerp(p.x,q*2.72,base*.6);p.x+=Math.sin(BS.t*7+u*9)*.12*loose;p.y=Math.max(p.y,.2);return p};
  const n=88;for(let i=0;i<n;i++){const a=ch((i-.12)/n),b=ch((i+1.12)/n);i%2?C.seg(a,b,.07,.2):C.seg(a,b,.2,.07);if(i%2)C.seg(a.clone().add(V(-.12,0,0)),a.clone().add(V(.12,0,0)),.1)}
  for(let i=1;i<44;i++){const u=i/44,z=lerp(-HL,HL,u);const a=ch(u),b=at(q*2.62,.1,z);if(loose>.05&&u<.32&&hash(i)<loose)continue;H.seg(a,b,.05)}
  // back-stays to the anchors
  for(const s of[-1,1]){const T=topOf(s,q),E=V(q*(TW+1.95),DY+1.35,s*(HL+16.2));const snapped=s<0&&q>0?BS.stay:0;for(let i=0;i<14;i++){const f=u=>{const p=T.clone().lerp(E,u);p.y-=Math.sin(u*Math.PI)*.35;if(snapped){const w=snapped;p.lerp(T.clone().add(V(Math.sin(u*5+w*6)*u*1.6,-u*(TH-1.2)*ss(.1,1,w)+Math.sin(w*9)*u*2*(1-w),-u*3*(1-w*.6))),ss(0,.5,w))}return p};i%2?C.seg(f((i-.08)/14),f((i+1.08)/14),.08,.24):C.seg(f((i-.08)/14),f((i+1.08)/14),.22,.09)}}}
 [R,C,H,B].forEach(o=>o.done())}
// ---- close-up bolt at the Broughton anchor
export const bolt=new THREE.Group();G.valley.add(bolt);bolt.position.set(TW+1.95,DY+1.4,-(HL+16.2));
{const LI=toon({map:X.iron('#93a2cc',41)});const pl=box(bolt,1.5,.16,1.5,M.stoneW,0,0,0,1);const mkH=(x,z,s=1)=>{const g=new THREE.Group();g.position.set(x,.16,z);bolt.add(g);const b=new THREE.Mesh(new THREE.CylinderGeometry(.17*s,.19*s,.14*s,6),M.ironR);b.position.y=.07*s;b.castShadow=true;g.add(b);return g};for(const[x,z]of[[-.58,-.58],[.58,-.58],[-.58,.58],[.58,.58]])mkH(x,z,.62);
 bolt.eyeL=box(bolt,.16,.62,.5,LI,-.26,.14,0,1);bolt.eyeR=box(bolt,.16,.62,.5,LI,.26,.14,0,1);
 const rod=(a,b)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,b-a,14),toon({map:X.iron('#ff9a3c',31)}));m.rotation.z=Math.PI/2;m.position.x=(a+b)/2;m.castShadow=true;const g=new THREE.Group();g.add(m);bolt.add(g);g.position.y=.5;return g};
 bolt.a=rod(-.5,.02);bolt.b=rod(.02,.5);for(const[g,x]of[[bolt.a,-.52],[bolt.b,.52]]){const h=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.14,6),M.ironR);h.rotation.z=Math.PI/2;h.position.x=x;h.castShadow=true;g.add(h)}
 bolt.link=new THREE.Group();bolt.add(bolt.link);bolt.link.position.y=.5;const l=box(bolt.link,.15,.3,3.2,LI,0,-.15,1.5,1);const l2=new THREE.Mesh(new THREE.TorusGeometry(.19,.08,8,18),LI);l2.rotation.y=Math.PI/2;bolt.link.add(l2);
 const cr=X.sign([' '],{});}
// ---- PARADE GROUND ------------------------------------------------------
{const g=G.parade;const p=new THREE.Mesh(new THREE.PlaneGeometry(90,90),M.cob);p.rotation.x=-Math.PI/2;p.receiveShadow=true;const uv=p.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*24,uv.getY(i)*24);g.add(p);
 const wing=(x,z,ry,n,fl,k)=>{const q=new THREE.Group();q.position.set(x,0,z);q.rotation.y=ry;g.add(q);box(q,n*4,fl*4,9,[M.fac,M.fac2,M.fac3][k],0,0,0,4);box(q,n*4+.6,.9,9.6,M.stoneW,0,0,0,2);box(q,n*4+.5,.4,9.5,M.stoneW,0,4,0,2);box(q,n*4+.8,.6,9.8,M.stoneW,0,fl*4-.2,0,2);gable(q,10.8,3.4,n*4+1,M.roof,0,fl*4+.4,0,Math.PI/2);for(let i=0;i<n/2;i++){box(q,1,3,1,M.brick,-n*2+3+i*8,fl*4+1.6,2,2)}return q};
 wing(-15,-27,0,5,3,0);wing(15,-27,0,5,3,0);wing(-25,-4,Math.PI/2,10,2,1);wing(25,-4,-Math.PI/2,10,2,2);
 // gatehouse
 box(g,10.4,15,10,M.brick,0,0,-27,3);box(g,11,.8,10.6,M.stoneW,0,8.4,-27,2);box(g,11,.8,10.6,M.stoneW,0,14.6,-27,2);for(let i=0;i<6;i++)box(g,1.1,1.3,1.1,M.stoneW,-4.75+i*1.9,15.3,-22.3,2);
 const ar=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,.3,28,1,false,Math.PI/2,Math.PI),M.dark);ar.rotation.x=Math.PI/2;ar.rotation.y=0;ar.position.set(0,4.2,-21.9);g.add(ar);box(g,5.2,4.2,.3,M.plankD,0,0,-21.9,2);
 const cf=new THREE.Mesh(new THREE.CylinderGeometry(1.7,1.7,.3,28),M.cream);cf.rotation.x=Math.PI/2;cf.position.set(0,11.7,-21.9);g.add(cf);const rm=new THREE.Mesh(new THREE.TorusGeometry(1.75,.18,8,28),M.gold);rm.position.set(0,11.7,-21.8);g.add(rm);box(g,.18,1.3,.12,M.dark,0,11.7,-21.7);box(g,.95,.18,.12,M.dark,.4,11.62,-21.7);
 const s=new THREE.Mesh(new THREE.PlaneGeometry(6.6,1.65),toon({map:X.sign(['SALFORD BARRACKS'],{bg:'#2a4d8f',fg:'#ffe9b8',border:'#ffe9b8'})}));s.position.set(0,7.3,-21.85);g.add(s);
 cyl(g,.16,.1,12,M.white,-7,0,-15,8);G.flag=[-7,11,-15];
 for(const q of[-1,1]){box(g,1.8,3,1.8,q>0?M.plankR:M.plankR,q*6,0,-20,2);gable(g,2.3,1,2.3,M.roof,q*6,3,-20);box(g,1,2.3,.1,M.dark,q*6,.1,-19.06)}
 for(const[x,z]of[[-9.5,-11],[9.5,-11],[-9.5,2],[9.5,2]])lamp(g,x,0,z);
 const r=rng(8);const brl=(x,z,y=0)=>{cyl(g,.42,.42,1.1,M.plank,x,y,z,12);cyl(g,.46,.46,.12,M.dark,x,y+.2,z,12);cyl(g,.46,.46,.12,M.dark,x,y+.78,z,12)};
 for(const[x,z]of[[-12,-14],[-11,-13.4],[-12.2,-12.8],[11.5,-13.5],[12.4,-13],[7,-12],[-6,-17]])brl(x,z);box(g,1.3,1.3,1.3,M.plank,10,0,-15,1.4,.3);box(g,1.1,1.1,1.1,M.plankD,10,1.3,-15,1.4,.7);box(g,1.4,1.2,1.4,M.plank,-9.5,0,-16,1.4,.5);
 // cannon
 for(const x of[-3.9,3.9]){const c=new THREE.Group();c.position.set(x*2.1,0,-7);c.rotation.y=x>0?-.5:.5;g.add(c);const b=new THREE.Mesh(new THREE.CylinderGeometry(.2,.32,2.6,14),M.dark);b.rotation.x=Math.PI/2-.12;b.position.set(0,1.05,.4);b.castShadow=true;c.add(b);for(const w of[-.55,.55]){const t=new THREE.Mesh(new THREE.TorusGeometry(.62,.1,8,20),M.plankR);t.rotation.y=Math.PI/2;t.position.set(w,.7,0);t.castShadow=true;c.add(t);for(let k=0;k<4;k++){const sp=new THREE.Mesh(new THREE.BoxGeometry(.07,1.2,.09),M.plankR);sp.rotation.x=k*Math.PI/4;sp.position.set(w,.7,0);c.add(sp)}}box(c,.5,.3,2,M.plankD,0,.55,-.7,1)}
 for(const[x,z,s,k,i]of[[-17,-14,1.3,0,1],[17,-14,1.4,1,2],[-13,-33,2.2,2,3],[14,-34,2.3,0,4],[-18,6,1.3,1,5],[18,5,1.2,0,6]])tree(g,x,0,z,s,k,i+90);
 for(const x of[-3.6,3.6]){box(g,1.2,.8,1.2,M.stoneW,x,0,-20.6,1.5);bush(g,x,.8,-20.6,.7,0,x+9)}
}
// ---- SWING MEADOW -------------------------------------------------------
export const parkH=(x,z)=>Math.sin(x*.07)*.5+Math.cos(z*.06+1)*.5-.5+ss(16,90,-z)*9*(.7+.3*Math.sin(x*.05))+ss(9,30,Math.abs(x+2))*1.2;
export const SW={x:.4,y:7.4,z:0,L:5.9};
{const g=G.park;const ge=new THREE.PlaneGeometry(300,300,100,100);ge.rotateX(-Math.PI/2);const p=ge.attributes.position,u=ge.attributes.uv;for(let i=0;i<p.count;i++){let x=p.getX(i)/150,z=p.getZ(i)/150;x=Math.sign(x)*Math.pow(Math.abs(x),1.5)*150;z=Math.sign(z)*Math.pow(Math.abs(z),1.5)*150;p.setXYZ(i,x,parkH(x,z),z);u.setXY(i,x/5,z/5)}ge.computeVertexNormals();const m=new THREE.Mesh(ge,M.grass);m.receiveShadow=true;g.add(m);
 tufts(g,7000,r=>{const x=(r()-.5)*38,z=6-Math.pow(r(),1.3)*40;if(Math.hypot(x-.4,z)<1.6||(z>2&&Math.abs(x-2.2)<2.4))return;return[x,parkH(x,z)-.02,z]},14);flowers(g,220,r=>{const x=(r()-.5)*34,z=5-r()*34;return Math.hypot(x,z)>2.6&&[x,parkH(x,z),z]},15);
 // big oak
 cyl(g,1.0,.62,7.4,M.bark,-3.4,-.6,-1.4,12);const br=new THREE.Mesh(new THREE.CylinderGeometry(.2,.42,7.6,10),M.bark);br.rotation.z=-Math.PI/2+.06;br.position.set(.2,SW.y+.12,-.35);br.rotation.y=-.22;br.castShadow=true;g.add(br);
 const r=rng(61);for(let i=0;i<22;i++){const c=new THREE.Mesh(ico,i%3?M.leaf:M.leaf2);const a=i*2.39996,q=Math.sqrt(i/22)*4.6;c.position.set(-2.4+Math.cos(a)*q*1.25,9.7+r()*2.4-q*.12,-1.6+Math.sin(a)*q);c.scale.setScalar(1.5+r()*.9);c.castShadow=c.receiveShadow=true;g.add(c)}
 for(let i=0;i<34;i++){const x=(r()-.5)*90,z=-14-r()*60;if(Math.abs(x)<4&&z>-30)continue;tree(g,x,parkH(x,z)-.1,z,1+r(),[0,1,3,2,0][i%5],i+40)}for(let i=0;i<22;i++){const x=(r()-.5)*40,z=-7-r()*16;bush(g,x,parkH(x,z),z,.6+r()*.7,[0,3,1,2][i%4],i+20)}
 house(g,9,parkH(9,-34)-.2,-34,6,4.6,6,-.4,1);house(g,-10,parkH(-10,-42)-.2,-42,6.5,5,6,.3,0);G.smokeP=[[10.6,parkH(9,-34)+7.6,-33]];
 for(let i=0;i<14;i++){const x=-14+i*2.2,z=-10+Math.sin(i*.6)*.6;box(g,.2,1.2,.2,M.white,x,parkH(x,z)-.1,z);if(i<13)for(const y of[.4,.8])box(g,2.2,.13,.09,M.white,x+1.1,parkH(x+1.1,z)+y,z,2,0,false)}
 box(g,1.7,.05,1.7,M.red,3.4,parkH(3.4,1)+.04,-1.6,1,.4,false);box(g,.7,.45,.5,M.plank,3.3,parkH(3.3,1)+.06,-1.8,1,.3);
 G.swing=new Segs(g,8,toon({color:'#e9cf94'}));G.seat=box(g,1.15,.1,.5,M.plankR,0,0,0,1)}
export function updateSwing(a){const p=V(SW.x,SW.y,SW.z);G.swing.reset();const seat=V(SW.x,SW.y-Math.cos(a)*SW.L,SW.z+Math.sin(a)*SW.L);for(const q of[-.48,.48])G.swing.seg(p.clone().add(V(q,0,0)),seat.clone().add(V(q,0,0)),.055);G.swing.done();G.seat.position.copy(seat);G.seat.rotation.set(-a,0,0);return seat}
