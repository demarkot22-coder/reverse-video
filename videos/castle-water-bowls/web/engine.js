import * as THREE from 'three';
import {mergeGeometries} from './three/utils/BufferGeometryUtils.js';
import {drawChar,CW,CH,GX,GY,U} from './chars.js';
export {THREE};
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,
 ss=t=>{t=cl(t);return t*t*t*(t*(t*6-15)+10)},pr=(f,a,b)=>cl((f-a)/(b-a)),eo=t=>1-(1-cl(t))**3,ei=t=>cl(t)**2.4,
 back=t=>{t=cl(t)-1;return 1+2.7*t*t*t+1.7*t*t},spring=t=>t<=0?0:1-Math.exp(-6*t)*Math.cos(14*t),
 n1=(x,s=0)=>Math.sin(x*1.7+s*7.1)*.5+Math.sin(x*2.9+s*3.7+1)*.3+Math.sin(x*5.3+s*1.3+2)*.2;
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const W=1080,H=1920;
const glc=document.createElement('canvas');
export const R=new THREE.WebGLRenderer({canvas:glc,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
const Q=new URLSearchParams(location.search);export const SC=+(Q.get('sc')||1);
R.setPixelRatio(1);R.setSize(W*SC,H*SC,false);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.outputColorSpace=THREE.LinearSRGBColorSpace;
export const scene=new THREE.Scene();export const cam=new THREE.PerspectiveCamera(40,W/H,.15,900);
// ---------- textures ----------
export function ctex(w,h,draw,{rep=true,aniso=4,mip=true}={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;if(!mip){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;}return t;}
// ink mask: alpha 0 = no ink from the outline pass
export const noInk=m=>{const o=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{o&&o(s,r);s.fragmentShader=s.fragmentShader.replace(/}\s*$/,'gl_FragColor.a=0.0;\n}')};m.customProgramCacheKey=()=>'noink'+(m.userData.k||'');m.blending=THREE.NoBlending;return m;};
export const lam=(o)=>new THREE.MeshLambertMaterial(o),bas=o=>new THREE.MeshBasicMaterial(o);
export const noInkBlend={blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor};
// ---------- geometry builder, merges by material ----------
export class Builder{constructor(){this.m=new Map();this.st=[new THREE.Matrix4()];}
 put(mat,g,x=0,y=0,z=0,ry=0,rx=0,rz=0,col){if(g.index)g=g.toNonIndexed();const M=new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),V(1,1,1));g.applyMatrix4(M);g.applyMatrix4(this.st.at(-1));
  for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);if(!this.m.has(mat))this.m.set(mat,[]);this.m.get(mat).push(g);return this;}
 push(x,y,z,ry=0){const M=new THREE.Matrix4().makeRotationY(ry);M.setPosition(x,y,z);this.st.push(this.st.at(-1).clone().multiply(M));return this;}
 pop(){this.st.pop();return this;}
 box(mat,w,h,d,x,y,z,ry=0,rx=0,rz=0,s=1){return this.put(mat,tbox(w,h,d,s),x,y,z,ry,rx,rz);}
 cyl(mat,r1,r2,h,x,y,z,n=16,ru=1,rv=1,open=false,rx=0,rz=0){const g=new THREE.CylinderGeometry(r1,r2,h,n,1,open);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*ru,u.getY(i)*rv);return this.put(mat,g,x,y,z,0,rx,rz);}
 build(parent,{cast=true,recv=true}={}){const G=new THREE.Group();for(const[mat,l]of this.m){const m=new THREE.Mesh(mergeGeometries(l),mat);m.castShadow=cast&&!mat.transparent;m.receiveShadow=recv;G.add(m);}parent.add(G);return G;}}
export function tbox(w,h,d,s=1){const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv,D=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let i=0;i<24;i++){const[a,b]=D[i>>2];u.setXY(i,u.getX(i)*a*s,u.getY(i)*b*s);}return g;}
// ---------- lights ----------
export const sun=new THREE.DirectionalLight('#fff',3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
export const hemi=new THREE.HemisphereLight('#bfe0ff','#8a7a90',1.6);scene.add(hemi);
export const pts=[0,1,2].map(()=>{const p=new THREE.PointLight('#ffb35a',0,14,1.6);scene.add(p);return p;});
export function setSun(az,el,c,I,ctr,r=16){const a=az*Math.PI/180,e=el*Math.PI/180;sun.color.set(c);sun.intensity=I;sun.target.position.copy(ctr);sun.position.set(ctr.x+Math.sin(a)*Math.cos(e)*90,ctr.y+Math.sin(e)*90,ctr.z+Math.cos(a)*Math.cos(e)*90);const k=sun.shadow.camera;k.left=k.bottom=-r;k.right=k.top=r;k.near=10;k.far=190;k.updateProjectionMatrix();}
// ---------- character cards ----------
const plane=new THREE.PlaneGeometry(CW*U,CH*U);plane.translate((CW/2-GX)*U,(GY-CH/2)*U,0);
const blobT=ctex(128,128,(c)=>{const g=c.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'rgba(20,10,40,.62)');g.addColorStop(.6,'rgba(20,10,40,.32)');g.addColorStop(1,'rgba(20,10,40,0)');c.fillStyle=g;c.fillRect(0,0,128,128);},{rep:false});
class Card{constructor(){this.res=0;const m=noInk(bas({alphaTest:.5,side:THREE.DoubleSide}));m.userData.k='card';this.mesh=new THREE.Mesh(plane,m);this.mesh.castShadow=true;this.mesh.visible=false;scene.add(this.mesh);
  this.blob=new THREE.Mesh(new THREE.PlaneGeometry(1,1),bas({map:blobT,transparent:true,depthWrite:false}));this.blob.rotation.x=-Math.PI/2;this.blob.renderOrder=1;this.blob.visible=false;scene.add(this.blob);}
 set(p,res){if(this.res!=res){this.cv=document.createElement('canvas');this.cv.width=CW*res;this.cv.height=CH*res;this.cx=this.cv.getContext('2d');this.tex?.dispose();this.tex=new THREE.CanvasTexture(this.cv);this.tex.colorSpace=THREE.SRGBColorSpace;this.tex.anisotropy=2;this.mesh.material.map=this.tex;this.mesh.material.needsUpdate=!this.res;this.res=res;this.key='';}
  const k=JSON.stringify(p);if(k!=this.key){this.key=k;drawChar(this.cx,p,res);this.tex.needsUpdate=true;}}}
const cards=[];let nc=0;export let cardTint=new THREE.Color(1,1,1);
const q=v=>typeof v=='number'?Math.round(v*4)/4:v;
// char(params,{x,y,z,s,res,blob,ry})
export function char(p,o={}){const k=cards[nc]||(cards[nc]=new Card());nc++;const P={};for(const a in p){const v=p[a];P[a]=(a=='dir'||a=='talk'||a=='blink'||a=='pale'||a=='sweat'||a=='sq'||a=='sway')&&typeof v=='number'?Math.round(v*20)/20:Array.isArray(v)?v.map(q):q(v);}
 k.set(P,o.res||1);const m=k.mesh,s=o.s||1;m.visible=true;m.position.set(o.x||0,o.y||0,o.z||0);m.scale.set(o.flip?-s:s,s,s);
 m.rotation.set(0,o.ry??Math.atan2(cam.position.x-m.position.x,cam.position.z-m.position.z),(o.rz||0),'YXZ');m.material.color.copy(cardTint).multiplyScalar(o.lit??1);m.castShadow=o.shadow!==false;
 k.blob.visible=o.blob!==0;k.blob.position.set(m.position.x,(o.gy??m.position.y)+.025,m.position.z);k.blob.scale.set(1.15*s*(o.blob||1),.7*s*(o.blob||1),1);return m;}
export const blinkAt=(f,s)=>{const k=(f+s*37)%(88+s%5*9);return k<4?1:0};
export const clock={t:0};// real-time frame, not warped
export const talkAt=(f,a,b)=>f<a||f>b?0:Math.abs(Math.sin(clock.t*.93)+.5*Math.sin(clock.t*1.71))*.75;
// ---------- sprite pools ----------
const pools={};export function sprite(tex,x,y,z,s,{r=0,a=1,c='#fff',add=false,sx=1,ink=false,ro=5,ry,fog=true}={}){const id=tex.uuid+add;const P=pools[id]||(pools[id]={l:[],n:0});let m=P.l[P.n];if(!m){m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),bas({map:tex,transparent:true,depthWrite:false,side:THREE.DoubleSide,...(add?{blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}:noInkBlend)}));m.renderOrder=ro;P.l.push(m);scene.add(m);}
 P.n++;m.visible=true;m.position.set(x,y,z);m.scale.set(s*sx,s,1);if(ry==null){m.quaternion.copy(cam.quaternion);m.rotateZ(r);}else m.rotation.set(0,ry,r);m.material.opacity=a;m.material.color.set(c);return m;}
export function beginFrame(){nc=0;for(const k in pools)pools[k].n=0;for(const c of cards){c.mesh.visible=false;c.blob.visible=false;}for(const k in pools)for(const m of pools[k].l)m.visible=false;}
// ---------- crowd: instanced static figures ----------
export class Crowd{constructor(variants,places){this.v=variants.map((p,i)=>{const t=ctex(CW/2,CH/2,c=>{const b=document.createElement('canvas');b.width=CW;b.height=CH;drawChar(b.getContext('2d'),p);c.drawImage(b,0,0,CW/2,CH/2);},{rep:false});const mat=noInk(bas({map:t,alphaTest:.45,side:THREE.DoubleSide}));mat.userData.k='card';const L=places.filter((_,j)=>j%variants.length==i);const m=new THREE.InstancedMesh(plane,mat,L.length);m.frustumCulled=false;m.castShadow=true;scene.add(m);return{m,L,mat};});this.vis(false);}
 vis(b){for(const v of this.v)v.m.visible=b;}
 tick(f,mode='idle',amp=1){const M=new THREE.Matrix4(),qn=new THREE.Quaternion(),e=new THREE.Euler();for(const v of this.v){v.mat.color.copy(cardTint);v.L.forEach((p,i)=>{const h=Math.abs(Math.sin(f*.16+p[3]*9))*(mode=='hop'?.3:.03)*amp;e.set(0,Math.atan2(cam.position.x-p[0],cam.position.z-p[2]),Math.sin(f*.09+p[3]*20)*.045*amp);qn.setFromEuler(e);const s=p[4]||1;M.compose(V(p[0],p[1]+h,p[2]),qn,V(p[3]>.5?s:-s,s,s));v.m.setMatrixAt(i,M);});v.m.instanceMatrix.needsUpdate=true;}}}
// ---------- post: ink + dof + grade ----------
const rt=new THREE.WebGLRenderTarget(W*SC,H*SC,{type:THREE.HalfFloatType,samples:+(Q.get('aa')||4),depthTexture:new THREE.DepthTexture(W*SC,H*SC,THREE.UnsignedIntType)});
export const post={foc:{value:5},ap:{value:0},flash:{value:0},sat:{value:1.16},tint:{value:new THREE.Color(1,1,1)},vig:{value:.28},lift:{value:.0},con:{value:.18}};
const pm=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{C:{value:rt.texture},D:{value:rt.depthTexture},px:{value:new THREE.Vector2(1/(W*SC),1/(H*SC))},nf:{value:new THREE.Vector2(.15,900)},SC:{value:SC},...post},
vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`varying vec2 u;uniform sampler2D C,D;uniform vec2 px,nf;uniform float foc,ap,flash,sat,vig,lift,con,SC;uniform vec3 tint;
float Z(float d){return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
float ink(vec2 p,out float z){float c=texture2D(D,p).x;z=Z(c);vec2 r=px*1.55*SC;float l=texture2D(D,p-vec2(r.x,0.)).x,R=texture2D(D,p+vec2(r.x,0.)).x,t=texture2D(D,p+vec2(0.,r.y)).x,b=texture2D(D,p-vec2(0.,r.y)).x;
 float k=1.-c+1e-6;float e=max(abs(l+R-2.*c),abs(t+b-2.*c))/k;float a=min(min(texture2D(C,p).a,texture2D(C,p-r).a),texture2D(C,p+r).a);
 return smoothstep(.006,.026,e)*a*(1.-smoothstep(45.,170.,z))*step(c,.99999);}
void main(){float z;float e=ink(u,z);vec3 col=texture2D(C,u).rgb;
 if(ap>0.){float cc=clamp(ap*abs(1.-foc/z),0.,11.)*SC;float n=1.;vec3 s=col;if(cc>.8){for(int i=0;i<22;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/22.);vec2 o=vec2(cos(a),sin(a))*r*cc*px;float zz=Z(texture2D(D,u+o).x);float c2=clamp(ap*abs(1.-foc/zz),0.,11.)*SC;float w=smoothstep(r*cc-1.5,r*cc+.5,c2+ (zz>z?cc*.8:0.));s+=texture2D(C,u+o).rgb*w;n+=w;}col=s/n;e*=1.-smoothstep(1.,4.,cc);}}
 col=mix(col,vec3(.035,.02,.06),e*.9);
 col*=tint;float g=dot(col,vec3(.3,.59,.11));col=max(mix(vec3(g),col,sat),0.);
 col=col/(1.+max(max(col.r,max(col.g,col.b))-.85,0.)*.55);
 col=mix(col*12.92,1.055*pow(max(col,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,col));
 col=mix(col,col*col*(3.-2.*col),con)+lift*(1.-col);vec2 v=(u-.5)*vec2(.9,1.);col*=1.-vig*smoothstep(.2,.75,length(v));col=mix(col,vec3(1.,.98,.94),flash);
 gl_FragColor=vec4(col,1.);}`});
const ps=new THREE.Scene(),pc=new THREE.Camera();ps.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),pm));ps.children[0].frustumCulled=false;
export const out=document.createElement('canvas');out.width=W*SC;out.height=H*SC;export const ox=out.getContext('2d',{willReadFrequently:false});
export function render(){R.setRenderTarget(rt);R.render(scene,cam);R.setRenderTarget(null);R.render(ps,pc);ox.setTransform(1,0,0,1,0,0);ox.drawImage(glc,0,0);ox.setTransform(SC,0,0,SC,0,0);}
