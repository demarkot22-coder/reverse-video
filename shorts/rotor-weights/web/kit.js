import * as T from 'three';
export {T};
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mixn=(a,b,k)=>a+(b-a)*k;
export const seg=(t,a,b)=>cl((t-a)/(b-a)),sm=x=>x*x*x*(x*(x*6-15)+10),eo=x=>1-(1-x)**3,ei=x=>x*x*x;
export const back=x=>1+2.7*(x-1)**3+1.7*(x-1)**2;
// ---------- textures (near-white, tinted by vertex colour) ----------
export function tex(w,h,f,rep=1){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
const R=rng(7);
export const TX={
  plank:tex(512,512,(g,w)=>{g.fillStyle='#fff';g.fillRect(0,0,w,w);for(let i=0;i<4;i++){g.fillStyle=['#fff','#f0e6e2','#f8f0ea','#e8dcd8'][i];g.fillRect(0,i*128,w,128);g.fillStyle='#8d6f7c';g.fillRect(0,i*128,w,6);const x=(i*197+60)%512;g.fillRect(x,i*128,6,128);g.strokeStyle='#dccbc6';g.lineWidth=4;for(let k=0;k<4;k++){const y=i*128+24+k*26;g.beginPath();g.moveTo(R()*100,y);g.bezierCurveTo(170,y+8,340,y-8,400+R()*100,y);g.stroke()}g.fillStyle='#8d6f7c';for(const q of[18,-14]){g.beginPath();g.arc(x+q,i*128+30,5,0,7);g.arc(x+q,i*128+100,5,0,7);g.fill()}}}),
  corr:tex(256,256,(g,w)=>{for(let i=0;i<4;i++){g.fillStyle='#fff';g.fillRect(i*64,0,64,w);g.fillStyle='#e3d6dc';g.fillRect(i*64+34,0,20,w);g.fillStyle='#b49aa8';g.fillRect(i*64+54,0,5,w)}}),
  conc:tex(1024,1024,(g,w)=>{g.fillStyle='#fff';g.fillRect(0,0,w,w);for(let i=0;i<500;i++){g.fillStyle=['#ece6ea','#f6f2f4','#e2dbe0'][i%3];g.beginPath();g.ellipse(R()*w,R()*w,3+R()*16,2+R()*9,R()*3,0,7);g.fill()}g.strokeStyle='#b3a6b2';g.lineWidth=7;g.strokeRect(0,0,w,w);g.beginPath();g.moveTo(512,0);g.lineTo(512,w);g.moveTo(0,512);g.lineTo(w,512);g.stroke();g.lineWidth=4;g.strokeStyle='#c3b8c1';for(let i=0;i<5;i++){let x=R()*w,y=R()*w;g.beginPath();g.moveTo(x,y);for(let k=0;k<4;k++)g.lineTo(x+=R()*70-35,y+=R()*50);g.stroke()}}),
  grass:tex(1024,1024,(g,w)=>{g.fillStyle='#f0f6e4';g.fillRect(0,0,w,w);for(let i=0;i<60;i++){g.fillStyle=i%2?'#ffffff':'#e0ecd0';g.beginPath();g.ellipse(R()*w,R()*w,50+R()*90,30+R()*50,R()*3,0,7);g.fill()}g.lineCap='round';for(let i=0;i<900;i++){const x=R()*w,y=R()*w,h=12+R()*22;g.strokeStyle=['#c6dcae','#fffff2','#b4d09a'][i%3];g.lineWidth=4;g.beginPath();g.moveTo(x-7,y-h*.8);g.lineTo(x,y);g.lineTo(x+6,y-h);g.stroke()}for(let i=0;i<60;i++){g.fillStyle=['#ffe27a','#ffffff','#ffb3cf'][i%3];const x=R()*w,y=R()*w;for(let k=0;k<5;k++){g.beginPath();g.arc(x+Math.cos(k*1.257)*7,y+Math.sin(k*1.257)*7,5,0,7);g.fill()}}}),
};
// ---------- toon ----------
const grad=new T.DataTexture(new Uint8Array([150,205,255]),3,1,T.RedFormat);grad.needsUpdate=true;grad.minFilter=grad.magFilter=T.NearestFilter;
export const toon=o=>new T.MeshToonMaterial({gradientMap:grad,...o});
export const inkMat=new T.ShaderMaterial({side:T.BackSide,uniforms:{px:{value:3.0}},vertexShader:`attribute vec3 hn;attribute float ik;uniform float px;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vec4 p=projectionMatrix*mv;vec3 n=normalMatrix*hn;vec2 d=(projectionMatrix*vec4(n,0.)).xy;float l=length(d);d=l>1e-5?d/l:vec2(0.);float w=px*ik*clamp(46./max(-mv.z,1.),.0,1.);p.xy+=d*w/vec2(540.,960.)*p.w;p.z+=.00012*p.w;if(ik<.01)p=vec4(2.,2.,2.,1.);gl_Position=p;}`,fragmentShader:`void main(){gl_FragColor=vec4(.17,.10,.25,1.);
#include <colorspace_fragment>
}`});
const _m=new T.Matrix4,_q=new T.Quaternion,_e=new T.Euler,_v=new T.Vector3;
export const G={box:(w,h,d)=>new T.BoxGeometry(w,h,d),cyl:(a,b,h,n=14,o=false)=>new T.CylinderGeometry(a,b,h,n,1,o),sph:(r,n=16,m=12)=>new T.SphereGeometry(r,n,m),cone:(r,h,n=12)=>new T.ConeGeometry(r,h,n),tor:(r,q,n=24,a=6.2832)=>new T.TorusGeometry(r,q,8,n,a),ico:(r,d=1)=>new T.IcosahedronGeometry(r,d),plane:(w,h)=>new T.PlaneGeometry(w,h)};
export class Batch{
  constructor(){this.b={}}
  add(geo,{p=[0,0,0],r=[0,0,0],s=1,c='#ffffff',t='flat',ink=1,k=.5}={}){
    const g=geo.index?geo.toNonIndexed():geo.clone(),P=g.attributes.position,N=g.attributes.normal,n=P.count;
    const S=typeof s=='number'?[s,s,s]:s;
    const map={};for(let i=0;i<n;i++){const key=[P.getX(i),P.getY(i),P.getZ(i)].map(v=>Math.round(v*1e4)).join();const m=map[key]||(map[key]={s:new Set,v:[0,0,0]});const nk=[N.getX(i),N.getY(i),N.getZ(i)].map(v=>Math.round(v*50)).join();if(!m.s.has(nk)){m.s.add(nk);m.v[0]+=N.getX(i);m.v[1]+=N.getY(i);m.v[2]+=N.getZ(i)}}
    const hn=new Float32Array(n*3),uv=new Float32Array(n*2),col=new Float32Array(n*3),ik=new Float32Array(n).fill(ink);const C=new T.Color(c);
    _m.compose(new T.Vector3(...p),_q.setFromEuler(_e.set(...r)),new T.Vector3(...S));const nm=new T.Matrix3().getNormalMatrix(_m);
    for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);const m=map[[x,y,z].map(v=>Math.round(v*1e4)).join()];_v.set(...m.v).applyMatrix3(nm).normalize();hn.set([_v.x,_v.y,_v.z],i*3);
      const ax=Math.abs(N.getX(i)),ay=Math.abs(N.getY(i)),az=Math.abs(N.getZ(i));const X=x*S[0],Y=y*S[1],Z=z*S[2];uv.set(ay>=ax&&ay>=az?[X*k,Z*k]:ax>=az?[Z*k,Y*k]:[X*k,Y*k],i*2);col.set([C.r,C.g,C.b],i*3)}
    g.applyMatrix4(_m);(this.b[t]||(this.b[t]=[])).push({p:g.attributes.position.array,n:g.attributes.normal.array,hn,uv,col,ik});return this}
  build({cast=1,recv=1,ink=1,mats={}}={}){const out=new T.Group;for(const t in this.b){const L=this.b[t];const cat=(k,s)=>{let n=0;for(const x of L)n+=x[k].length;const a=new Float32Array(n);let o=0;for(const x of L){a.set(x[k],o);o+=x[k].length}return new T.BufferAttribute(a,s)};const g=new T.BufferGeometry;g.setAttribute('position',cat('p',3));g.setAttribute('normal',cat('n',3));g.setAttribute('uv',cat('uv',2));g.setAttribute('color',cat('col',3));g.setAttribute('hn',cat('hn',3));g.setAttribute('ik',cat('ik',1));
      const m=new T.Mesh(g,mats[t]||toon({vertexColors:true,map:TX[t]||null}));m.castShadow=!!cast;m.receiveShadow=!!recv;out.add(m);if(ink&&L.some(x=>x.ik[0]>0)){const i=new T.Mesh(g,inkMat);out.add(i)}}return out}
}
// ---------- cards ----------
export class Card{constructor(w,h,scale,foot){this.c=document.createElement('canvas');this.c.width=w;this.c.height=h;this.g=this.c.getContext('2d');this.t=new T.CanvasTexture(this.c);this.t.colorSpace=T.SRGBColorSpace;this.t.generateMipmaps=true;this.t.minFilter=T.LinearMipmapLinearFilter;const geo=new T.PlaneGeometry(w*scale,h*scale);geo.translate(0,(h/2-foot)*scale,0);this.m=new T.Mesh(geo,new T.MeshBasicMaterial({map:this.t,transparent:true,alphaTest:.35,side:T.DoubleSide}));this.m.castShadow=true;this.o=new T.Group;this.o.add(this.m);this.o.visible=false}
  draw(f){f(this.g);this.t.needsUpdate=true}
  put(x,y,z,s=1,rz=0,flip=1){this.o.visible=true;this.o.position.set(x,y,z);this.o.scale.set(s,s,s);this.m.rotation.z=rz;this.m.scale.x=flip;return this}
  face(cam){const d=cam.position;const wp=this.o.getWorldPosition(new T.Vector3);const y=Math.atan2(d.x-wp.x,d.z-wp.z);const pq=this.o.parent.getWorldQuaternion(new T.Quaternion).invert();this.o.quaternion.copy(pq.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),y)))}}
