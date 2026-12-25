import * as THREE from 'three';
import {drawChar} from './char.js';
export const Q=new URLSearchParams(location.search);
export const W=+(Q.get('w')||720),H=Math.round(W*16/9),SS=+(Q.get('ss')||1.5);
const IW=Math.round(W*SS),IH=Math.round(H*SS);
export const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
renderer.setSize(W,H,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.LinearSRGBColorSpace; // the final pass encodes
export const scene=new THREE.Scene();
export const cam=new THREE.PerspectiveCamera(40,9/16,.12,1400);
const mk=(w,h,d)=>{const t=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:d});if(d){t.depthTexture=new THREE.DepthTexture(w,h,THREE.FloatType)}return t};
const rtA=mk(IW,IH,true),rtB=mk(IW,IH,false);
export const sun=new THREE.DirectionalLight('#fff1d6',2.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
export const hemi=new THREE.HemisphereLight('#a9c4ff','#8a7ab8',1.35);scene.add(hemi);
export function light(o={}){const {az=.8,el=.85,c=[0,0,0],r=26,sunC='#fff1d6',sunI=3.1,skyC='#a9c4ff',gndC='#8a7ab8',hemiI=1.35,fog='#bcd9ff',near=70,far=520}=o;
 const d=new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
 sun.target.position.set(...c);sun.position.copy(sun.target.position).addScaledVector(d,90);sun.target.updateMatrixWorld();
 const s=sun.shadow.camera;s.left=-r;s.right=r;s.top=r;s.bottom=-r;s.near=5;s.far=190;s.updateProjectionMatrix();
 sun.color.set(sunC);sun.intensity=sunI;hemi.color.set(skyC);hemi.groundColor.set(gndC);hemi.intensity=hemiI;scene.fog=new THREE.Fog(fog,near,far)}
const grad=(()=>{const n=64,d=new Uint8Array(n*4);for(let i=0;i<n;i++){const x=i/(n-1);const s=(a,b)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)};const v=.02+.62*s(.47,.56)+.36*s(.7,.98);d.set([v*255,v*255,v*255,255],i*4)}const t=new THREE.DataTexture(d,n,1);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t})();
const noInk=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace(/}\s*$/,'gl_FragColor.a=0.;}')};return m};
export const toon=(o={})=>{const {ink=true,...r}=o;const m=new THREE.MeshToonMaterial({gradientMap:grad,...r});return ink?m:noInk(m)};
export const flat=(o={})=>{const {ink=false,...r}=o;const m=new THREE.MeshBasicMaterial(r);return ink?m:noInk(m)};
export const canvasTex=(cv,rep=true)=>{const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
export const mkCanvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
// ---- character + fx cards
const cache=new Map();
let frameNo=0,bytes=0;const BUDGET=4.5e8; // cap by size, not count: four workers share the machine
function texFor(key,make){let t=cache.get(key);if(t){cache.delete(key);cache.set(key,t);t.seen=frameNo;return t}t=make();t.seen=frameNo;t.bytes=t.image.width*t.image.height*4*2.4;bytes+=t.bytes;cache.set(key,t);
 if(bytes>BUDGET)for(const[k,o]of cache){if(bytes<=BUDGET*.8)break;if(o.seen>=frameNo-1)continue;o.dispose();o.image.width=o.image.height=1;bytes-=o.bytes;cache.delete(k)}return t}
const plane=new THREE.PlaneGeometry(1,1);plane.translate(0,.5,0);
const cplane=new THREE.PlaneGeometry(1,1);
const pool=[];let used=0;
function card(tex,geo){let m=pool[used];if(!m){m=new THREE.Mesh(geo,flat({alphaTest:.5,side:THREE.DoubleSide}));m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,alphaTest:.5,side:THREE.DoubleSide});pool.push(m);scene.add(m)}used++;m.geometry=geo;m.visible=true;
 if(m.material.map!==tex){if(!m.material.map)m.material.needsUpdate=true;m.material.map=tex;if(!m.customDepthMaterial.map)m.customDepthMaterial.needsUpdate=true;m.customDepthMaterial.map=tex}return m}
export function beginCards(){used=0;frameNo++}
export function endCards(){for(let i=used;i<pool.length;i++)pool[i].visible=false}
const rd=(v,q)=>Math.round(v*q)/q;
function norm(s){const o={};for(const k in s){const v=s[k];if(typeof v=='number')o[k]=rd(v,k=='ph'?16:(k=='ht'||k=='lean'||k=='hatT'||k=='pr'||k=='plume')?40:k=='sweat'?6:k=='hatUp'?1:8);else if(Array.isArray(v))o[k]=v.map(a=>a.map(x=>Math.round(x/3)*3));else if(v)o[k]=v}return o}
/** hero-quality card: px = canvas height. Card is 1.8 x 2.25 m, origin at the soles. */
export function put(s,x,y,z,{sc=1,rot=0,px=0,yaw=null,flip=1,tint='#ffffff',shadow=true,pitch=0,mid=false}={}){
 if(!px){const d=Math.max(.6,Math.hypot(x-cam.position.x,y+1-cam.position.y,z-cam.position.z));const want=2.7*sc/(2*d*Math.tan(cam.fov*Math.PI/360))*H*1.25;px=[200,320,520,800,1200,1700].find(v=>v>=want)||1700}
 const n=norm(s);const key=px+JSON.stringify(n);
 const t=texFor(key,()=>{const c=mkCanvas(px*2/3,px,g=>{g.scale(px/1200,px/1200);g.translate(0,200);drawChar(g,n)});const t=canvasTex(c,false);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t});
 const m=card(t,plane);const yy=yaw??Math.atan2(cam.position.x-x,cam.position.z-z);
 m.position.set(x,y-.075*sc,z);m.rotation.set(pitch,yy,0,'YXZ');m.scale.set(1.8*sc*flip,2.7*sc,1);
 if(rot){ // spin about body centre
  const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),rot);m.quaternion.multiply(q);const o=new THREE.Vector3(0,mid?1.0*sc:0,0);const r=o.clone().applyQuaternion(m.quaternion);m.position.add(o).sub(r)}
 m.material.color.set(tint);m.castShadow=shadow;return m}
export function fx(key,draw,x,y,z,size,{rot=0,face=true,asp=1,shadow=false,tint='#fff',px=256,up=false}={}){
 if(size<=.002)return;const t=texFor('fx'+key,()=>canvasTex(mkCanvas(px*asp,px,(g)=>{g.scale(px/256,px/256);draw(g)}),false));
 const m=card(t,cplane);m.position.set(x,y,z);if(up)m.rotation.set(-Math.PI/2,0,rot,'YXZ');else{m.quaternion.copy(cam.quaternion);if(rot)m.rotateZ(rot)}m.scale.set(size*asp,size,1);m.castShadow=shadow;m.material.color.set(tint);return m}
// ---- post
const fsq=new THREE.Mesh(new THREE.PlaneGeometry(2,2));fsq.frustumCulled=false;const fs=new THREE.Scene();fs.add(fsq);const oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const inkM=new THREE.ShaderMaterial({vertexShader:vs,uniforms:{c:{value:rtA.texture},d:{value:rtA.depthTexture},px:{value:new THREE.Vector2(1/IW,1/IH)},nf:{value:new THREE.Vector2(.12,1400)},r:{value:1.15*SS*W/720},cr:{value:1}},depthTest:false,depthWrite:false,
fragmentShader:`varying vec2 v;uniform sampler2D c,d;uniform vec2 px,nf;uniform float r,cr;
float lz(float x){return nf.x*nf.y/(nf.y-x*(nf.y-nf.x));}
void main(){vec4 C=texture2D(c,v);float k=texture2D(d,v).r;vec2 o=px*r;
 float a=texture2D(d,v+vec2(o.x,0)).r,b=texture2D(d,v-vec2(o.x,0)).r,e=texture2D(d,v+vec2(0,o.y)).r,f=texture2D(d,v-vec2(0,o.y)).r;
 float z=lz(k),m=min(min(min(texture2D(c,v+vec2(o.x,0)).a,texture2D(c,v-vec2(o.x,0)).a),min(texture2D(c,v+vec2(0,o.y)).a,texture2D(c,v-vec2(0,o.y)).a)),C.a);
 float zn=min(z,min(min(lz(a),lz(b)),min(lz(e),lz(f))));
 float g=(max(abs(a+b-2.*k),abs(e+f-2.*k)))/nf.x*zn; // relative curvature of 1/z: zero on any plane
 float cre=smoothstep(.0011,.0024,g/cr)*.8,sil=smoothstep(.02,.06,g);
 float w=max(cre*(1.-smoothstep(14.,45.,zn)),sil*(1.-smoothstep(60.,330.,zn)*.9))*m;
 if(k>=1.)w=min(w,sil*m*(1.-smoothstep(60.,330.,zn)));
 gl_FragColor=vec4(mix(C.rgb,vec3(.012,.008,.03),w*.93),1.);}`});
const finM=new THREE.ShaderMaterial({vertexShader:vs,depthTest:false,depthWrite:false,uniforms:{c:{value:rtB.texture},d:{value:rtA.depthTexture},px:{value:new THREE.Vector2(1/IW,1/IH)},nf:{value:new THREE.Vector2(.12,1400)},focus:{value:5},coc:{value:0},inv:{value:new THREE.Matrix4()},prev:{value:new THREE.Matrix4()},mb:{value:1},flash:{value:0},vig:{value:.2},warm:{value:new THREE.Vector3(1,1,1)},sat:{value:1.18}},
fragmentShader:`varying vec2 v;uniform sampler2D c,d;uniform vec2 px,nf;uniform float focus,coc,mb,flash,vig,sat;uniform mat4 inv,prev;uniform vec3 warm;
float lz(float x){return nf.x*nf.y/(nf.y-x*(nf.y-nf.x));}
float cz(float z){return coc*clamp(abs(1.-focus/z)*1.6-.12,0.,1.);}
void main(){float k=texture2D(d,v).r;float z=lz(k);vec3 s=texture2D(c,v).rgb;float n=1.;
 vec4 w=inv*vec4(vec3(v,k)*2.-1.,1.);w/=w.w;vec4 p=prev*w;vec2 vel=(v-(p.xy/p.w*.5+.5))*mb;float L=length(vel);if(L>.09)vel*=.09/L;
 float jit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
 if(coc>.01){float me=cz(z);for(int i=0;i<22;i++){float a=(float(i)+jit)*2.39996,rr=sqrt((float(i)+.5)/22.)*coc;vec2 q=v+vec2(cos(a),sin(a))*rr*px;float zz=lz(texture2D(d,q).r);float cc=cz(zz);if(zz>z)cc=min(cc,me);float t=smoothstep(rr-1.5,rr+.5,cc);s+=texture2D(c,q).rgb*t;n+=t;}s/=n;n=1.;}
 if(length(vel/px)>1.5){vec3 q=s;for(int i=0;i<10;i++){float t=(float(i)+jit)/10.-.5;q+=texture2D(c,v+vel*t).rgb;}s=q/11.;}
 s*=warm;float l=dot(s,vec3(.2126,.7152,.0722));s=max(vec3(0.),mix(vec3(l),s,sat));
 s=s*(1.+s*.12)/(1.+s*.16); s=pow(clamp(s,0.,1.),vec3(1./2.2));
 s=mix(s,s*s*(3.-2.*s),.35);s=s*.97+vec3(.018,.014,.03);
 vec2 q=(v-.5)*vec2(1.,1.15);s*=1.-vig*smoothstep(.12,.55,dot(q,q)*1.35);
 s=mix(s,vec3(1.),flash);gl_FragColor=vec4(s,1.);}`});
export function present({focus=6,dof=0,prevVP,mb=1,flash=0,vig=.16,sat=1.18,cr=1}){
 renderer.setRenderTarget(rtA);renderer.setClearColor('#000',1);renderer.clear();renderer.render(scene,cam);
 inkM.uniforms.cr.value=cr*(cam.fov/40);fsq.material=inkM;renderer.setRenderTarget(rtB);renderer.render(fs,oc);
 const u=finM.uniforms;u.focus.value=focus;u.coc.value=dof*SS*W/720;u.mb.value=mb;u.flash.value=flash;u.vig.value=vig;u.sat.value=sat;
 const vp=new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);u.inv.value.copy(vp).invert();u.prev.value.copy(prevVP||vp);
 fsq.material=finM;renderer.setRenderTarget(null);renderer.render(fs,oc)}
