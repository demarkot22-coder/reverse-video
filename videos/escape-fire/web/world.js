import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from './BufferGeometryUtils.js';
import {DRAW,hash} from './toon.js';
export const W=1080,H=1920;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
let _s=7;const rnd=()=>{_s|=0;_s=_s+0x6D2B79F5|0;let t=Math.imul(_s^_s>>>15,1|_s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const canvas=document.createElement('canvas');
export const R=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
R.setSize(W,H,false);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;THREE.ColorManagement.enabled=false;
export const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,W/H,.12,1200);
scene.fog=new THREE.FogExp2(0xcfe2ee,.0045);
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const tex=(c,rep)=>{const t=new THREE.CanvasTexture(c);if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=4;return t};

// ---- tiling value noise, baked
const NZ=(()=>{const N=256,o=[4,8,16,32,64],g=o.map(n=>Float32Array.from({length:n*n},rnd));const d=new Uint8Array(N*N*4);
 const s=(k,x,y)=>{const n=o[k],G=g[k],X=x*n/N,Y=y*n/N,i=X|0,j=Y|0,u=X-i,v=Y-j,U=u*u*(3-2*u),V=v*v*(3-2*v);const q=(a,b)=>G[(b%n)*n+a%n];return lerp(lerp(q(i,j),q(i+1,j),U),lerp(q(i,j+1),q(i+1,j+1),U),V)};
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const p=(y*N+x)*4;d[p]=255*(s(0,x,y)*.5+s(1,x,y)*.28+s(2,x,y)*.14+s(3,x,y)*.08);d[p+1]=255*(s(2,x,y)*.6+s(3,x,y)*.4);d[p+2]=255*(s(3,x,y)*.5+s(4,x,y)*.5);d[p+3]=255;}
 const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();

// ---- shared uniforms & burn field
export const U={uT:{value:0},uWF:{value:-999},uP:{value:new THREE.Vector4(0,0,.01,.01)},uCamp:{value:new THREE.Vector4(0,0,.01,.01)},uClr:{value:[0,1,2].map(()=>new THREE.Vector3(0,0,.01))},uNZ:{value:NZ},uGlow:{value:1},uEmber:{value:1},uWind:{value:1},uSun:{value:new THREE.Vector3(1,1,1)},uTint:{value:new THREE.Color(1,1,1)}};
const BURN=`uniform float uWF,uT,uGlow,uEmber,uWind;uniform vec4 uP,uCamp;uniform vec3 uClr[3];uniform sampler2D uNZ;
float wfD(vec2 p){return uWF+1.6*sin(p.x*.21+1.)+.9*sin(p.x*.63)+.35*sin(p.x*1.9+2.)-p.y;}
float paD(vec2 p){vec2 q=(p-uP.xy)/uP.zw;float a=atan(q.y,q.x);return(1.-length(q)+.05*sin(a*5.)+.03*sin(a*11.+2.))*min(uP.z,uP.w);}
float burnD(vec2 p){return max(wfD(p),paD(p));}
float campD(vec2 p){float c=1.-smoothstep(.8,1.15,length((p-uCamp.xy)/uCamp.zw));for(int i=0;i<3;i++)c=max(c,1.-smoothstep(.6,1.2,length(p-uClr[i].xy)/uClr[i].z));return c;}
`;
export const wfOff=x=>1.6*Math.sin(x*.21+1)+.9*Math.sin(x*.63)+.35*Math.sin(x*1.9+2);
const paD=(x,z)=>{const p=U.uP.value,a=(x-p.x)/p.z,b=(z-p.y)/p.w,t=Math.atan2(b,a);return(1-Math.hypot(a,b)+.05*Math.sin(t*5)+.03*Math.sin(t*11+2))*Math.min(p.z,p.w)};
const wfD=(x,z)=>U.uWF.value+wfOff(x)-z;
export const hgt=(x,z)=>{const r=Math.hypot(x,z),k=ss(48,190,r);return k*(5+7*Math.sin(x*.021+1.3)*Math.cos(z*.017+.4)+3*Math.sin(x*.047+z*.031))+ss(110,190,z)*9*(1-ss(230,320,z))+.12*Math.sin(x*.5)*Math.sin(z*.43)};

// ---- sky
const noMip=(c)=>{const t=tex(c,true);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.wrapT=THREE.ClampToEdgeWrapping;return t};
const cloudTex=noMip(cv(1024,512,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<46;i++){const cx=rnd()*w,cy=h*(.12+rnd()*.72),s=(.35+rnd()*.9)*(1.25-cy/h*.7),n=12+rnd()*12|0;
  for(const pass of[0,1,2])for(let j=0;j<n;j++){const u=j/n-.5,x=cx+u*190*s+(hash(i*31+j)-.5)*24*s,y=cy-(1-4*u*u)*28*s*hash(i*7+j)+(pass==0?9*s:pass==2?-6*s:0),r=(10+22*(1-4*u*u)*hash(i*13+j))*s*(pass==2?.62:1);
   for(const X of[x,x-w,x+w]){const q=g.createRadialGradient(X,y,r*.25,X,y,r);const c=['176,190,222','236,240,250','255,255,255'][pass];q.addColorStop(0,`rgba(${c},.8)`);q.addColorStop(.7,`rgba(${c},.45)`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(X-r,y-r,r*2,r*2);}}}}));
export const SKY={top:{value:new THREE.Color(0x2f7fe0)},hor:{value:new THREE.Color(0xcfe6f2)},haze:{value:new THREE.Color(0xf7a043)},hz:{value:0},hzAll:{value:0},cl:{value:cloudTex},uT:U.uT};
const sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,20),new THREE.ShaderMaterial({uniforms:SKY,side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform vec3 top,hor,haze;uniform float hz,hzAll,uT;uniform sampler2D cl;varying vec3 d;void main(){vec3 n=normalize(d);float e=max(n.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.75,e),.62));
 vec2 u=vec2(atan(n.x,n.z)/6.28318*2.+uT*.0016,1.-pow(e,.75)*1.15);vec4 k=texture2D(cl,vec2(u.x,1.-u.y));c=mix(c,k.rgb/max(k.a,.001),k.a*smoothstep(.02,.16,e)*.95*(1.-hzAll*.7));
 float b=smoothstep(.5,-.8,n.z)*smoothstep(.42,.0,e)*.92;c=mix(c,haze,clamp(b*hz+hzAll*(1.-e*.6),0.,1.));gl_FragColor=vec4(c,1.);}`}));sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);

// ---- lights
export const sun=new THREE.DirectionalLight(0xfff1d6,2.2);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:90});sun.shadow.bias=-.0015;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
export const hemi=new THREE.HemisphereLight(0xcfe0ff,0xc79a5a,1.3);scene.add(hemi);
export const fireL=new THREE.PointLight(0xff7a22,0,30,1.4);scene.add(fireL);

// ---- ground
const gMat=new THREE.MeshLambertMaterial({color:0xffffff});
gMat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader='varying vec2 vXZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvXZ=(modelMatrix*vec4(position,1.)).xz;');
 s.fragmentShader='varying vec2 vXZ;\n'+BURN+s.fragmentShader.replace('#include <color_fragment>',`
 float n1=texture2D(uNZ,vXZ*.011).r,n2=texture2D(uNZ,vXZ*.07).g,n3=texture2D(uNZ,vXZ*.31).b;
 vec3 gc=mix(vec3(.80,.58,.20),vec3(.93,.76,.32),smoothstep(.35,.65,n1));gc=mix(gc,vec3(.56,.64,.24),smoothstep(.46,.62,texture2D(uNZ,vXZ*.006+.37).r)*.6);gc*=.80+.34*step(.5,n2)*.5+.22*n3;
 float cp=campD(vXZ);vec3 dirt=mix(vec3(.72,.52,.30),vec3(.82,.63,.38),step(.52,n2));dirt*=.9+.2*step(.62,n3);gc=mix(gc,dirt,cp*.85*smoothstep(.25,.6,n2+cp*.4));
 gc*=.74;float d=burnD(vXZ)+(n2-.5)*.7;vec3 ch=mix(vec3(.15,.125,.16),vec3(.27,.235,.275),smoothstep(.45,.7,n2));ch*=.82+.6*n1;ch=mix(ch,vec3(.46,.42,.44),smoothstep(.60,.72,n3)*.55);
 gc=mix(gc,ch,smoothstep(-.15,.25,d));diffuseColor.rgb=gc;`)
 .replace('#include <opaque_fragment>',`float gl0=exp(-abs(d)*1.1)*uGlow;outgoingLight+=vec3(1.5,.42,.05)*gl0;float em=step(.70,n3)*smoothstep(.2,1.,d)*exp(-d*.13)*(.55+.45*sin(uT*5.+n2*40.));outgoingLight+=vec3(1.6,.38,.05)*em*uEmber;
 outgoingLight+=vec3(.55,.2,.03)*exp(-max(-d,0.)*.16)*step(d,0.)*uGlow;
 #include <opaque_fragment>`);};
{const g=new THREE.PlaneGeometry(900,900,180,180);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,hgt(p.getX(i),p.getZ(i)));g.computeVertexNormals();const m=new THREE.Mesh(g,gMat);m.receiveShadow=true;scene.add(m);}

// ---- grass
const grassMat=new THREE.ShaderMaterial({uniforms:{...U,fogColor:{value:new THREE.Color()},fogDensity:{value:0}},side:THREE.DoubleSide,
 vertexShader:BURN+`attribute vec4 ia;attribute vec4 ib;varying vec3 vC;varying float vF;
 void main(){vec2 o=ia.xz;float s=ib.x,sd=ib.y;float d=burnD(o)+(sd-.5)*.5;float b=smoothstep(-.1,.35,d);
 float h=ia.w*mix(1.,.13,b)*mix(1.,.2,campD(o));float cd=distance(cameraPosition,vec3(o.x,cameraPosition.y,o.y));h*=smoothstep(.5,2.4,cd);
 float c=cos(ib.z),sn=sin(ib.z);vec3 p=position;p.xz=mat2(c,sn,-sn,c)*p.xz*s;float y=p.y;
 float gu=texture2D(uNZ,(o-vec2(0.,uT*7.))*.012).r;float w=(sin(uT*3.1+o.x*.35+o.y*.5+sd*3.)*.12+ (gu-.35)*.95)*uWind;
 p.y*=h;p.z+=w*y*y*h*.75;p.x+=sin(uT*2.3+sd*20.)*.05*y*y*h;p+=vec3(o.x,ia.y,o.y);
 float lit=.72+.28*sd;vec3 base=vec3(.42,.27,.11),tip=mix(vec3(.82,.60,.24),vec3(.56,.60,.24),step(.62,sd));tip=mix(tip,vec3(.92,.76,.42),step(.88,ib.w));
 vC=mix(base,tip,smoothstep(0.,.85,y))*lit*(1.+.26*smoothstep(.48,.62,gu)*y);
 vC=mix(vC,vec3(.10,.08,.10)*(1.+y*.8),b);float dd=max(-d,0.);vC+=vec3(.9,.26,.02)*exp(-dd*.7)*(1.-b)*uGlow*(.4+.6*y)+vec3(.30,.09,.01)*exp(-dd*.13)*(1.-b)*uGlow*y;
 vec4 mv=viewMatrix*vec4(p,1.);vF=length(mv.xyz);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform vec3 fogColor,uTint;uniform float fogDensity;varying vec3 vC;varying float vF;void main(){float f=1.-exp(-fogDensity*fogDensity*vF*vF);gl_FragColor=vec4(mix(vC*uTint,fogColor,f),1.);}`});
const tuft=n=>{const p=[];for(let i=0;i<n;i++){const a=i/n*6.28+hash(i)*2,r=.10+hash(i+5)*.26,x=Math.cos(a)*r,z=Math.sin(a)*r,w=.030+hash(i+9)*.022,q=a+1.2,h=.62+hash(i+3)*.45,l=.16+hash(i+4)*.2,dx=Math.cos(q)*w,dz=Math.sin(q)*w,tx=x+Math.cos(a)*l,tz=z+Math.sin(a)*l,mx=x+Math.cos(a)*l*.3,mz=z+Math.sin(a)*l*.3;
  p.push(x-dx,0,z-dz,x+dx,0,z+dz,mx+dx*.75,h*.58,mz+dz*.75, x-dx,0,z-dz,mx+dx*.75,h*.58,mz+dz*.75,mx-dx*.75,h*.58,mz-dz*.75, mx-dx*.75,h*.58,mz-dz*.75,mx+dx*.75,h*.58,mz+dz*.75,tx,h,tz);}return new Float32Array(p)};
const tA=tuft(9),tB=tuft(6);const chunks=[];
function field(r0,r1,cell,dens,s0,h0,T){for(let cx=-r1;cx<r1;cx+=cell)for(let cz=-r1;cz<r1;cz+=cell){const mx=cx+cell/2,mz=cz+cell/2,r=Math.max(Math.abs(mx),Math.abs(mz));if(r<r0||r>r1)continue;const n=Math.round(dens*cell*cell);const a=new Float32Array(n*4),b=new Float32Array(n*4);
  for(let i=0;i<n;i++){const x=cx+rnd()*cell,z=cz+rnd()*cell;a.set([x,hgt(x,z)-.03,z,h0*(.72+rnd()*.5)],i*4);b.set([s0*(.8+rnd()*.5),rnd(),rnd()*6.28,rnd()],i*4);}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(T,3));g.setAttribute('ia',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('ib',new THREE.InstancedBufferAttribute(b,4));g.instanceCount=n;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(mx,hgt(mx,mz)+.5,mz),cell*.75+1);const m=new THREE.Mesh(g,grassMat);scene.add(m);chunks.push(m);}}
field(0,24,8,9,1.25,1.12,tA);field(24,64,16,2.6,2.6,1.2,tB);field(64,192,32,.42,6,1.7,tB);

// ---- toon materials & ink hulls
const grad=(()=>{const t=new THREE.DataTexture(new Uint8Array([150,150,150,255,205,205,205,255,255,255,255,255]),3,1);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const toon=(o)=>new THREE.MeshToonMaterial({gradientMap:grad,...o});
const inkMat=px=>new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{px:{value:px}},vertexShader:`uniform float px;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);float d=max(p.w,.1);float k=px*min(1.,14./d+.25);p.xy+=normalize(n.xy+1e-5)*vec2(2./1080.,2./1920.)*k*d;p.z+=.0006*d;gl_Position=p;}`,fragmentShader:`void main(){gl_FragColor=vec4(.085,.06,.11,1.);}`});
const INKM=inkMat(3.6);
export function part(parent,geo,mat,ink=true,cast=true){const m=new THREE.Mesh(geo,mat);m.castShadow=cast;m.receiveShadow=true;parent.add(m);if(ink){let g=geo.clone();for(const k of Object.keys(g.attributes))if(k!='position')g.deleteAttribute(k);g=mergeVertices(g.index?g:g,1e-3);g.computeVertexNormals();const h=new THREE.Mesh(g,INKM);parent.add(h);}return m;}
const wood=(base,dark,light,rows=5,vert)=>tex(cv(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);if(vert){g.translate(w,0);g.rotate(Math.PI/2);}const rh=h/rows;for(let i=0;i<rows;i++){g.fillStyle=i%2?light:base;g.globalAlpha=.35;g.fillRect(0,i*rh,w,rh);g.globalAlpha=.45;g.strokeStyle=dark;g.lineWidth=2;for(let j=0;j<4;j++){const y=i*rh+rh*(.2+.2*j);g.beginPath();g.moveTo(rnd()*w*.6,y);g.quadraticCurveTo(w*.5,y+(rnd()-.5)*8,w*(.5+rnd()*.5),y);g.stroke();}g.globalAlpha=1;g.fillStyle=dark;g.fillRect(0,i*rh-2,w,4);g.fillStyle='#2a1c22';[14,w-14].forEach(x=>{g.beginPath();g.arc(x,i*rh+rh/2,3.4,0,7);g.fill()});}}),true);
const M={blue:toon({map:wood('#3f78b8','#234a7c','#5a94d2')}),green:toon({map:wood('#4d9a72','#2a6148','#69b58c')}),teal:toon({map:wood('#2f9a9a','#1b6068','#4cb8b4')}),plum:toon({map:wood('#8a5aa0','#573468','#a578ba')}),
 red:toon({color:0xd8432f}),wood:toon({map:wood('#b9824a','#7c4f2b','#d09c60')}),woodD:toon({map:wood('#7d5236','#4b2e22','#94674a')}),iron:toon({color:0x4a4658}),brass:toon({color:0xe9b23e}),
 canvas:toon({side:THREE.DoubleSide,map:tex(cv(256,256,(g,w,h)=>{g.fillStyle='#fff4dc';g.fillRect(0,0,w,h);for(let i=0;i<9;i++){g.fillStyle=i%2?'rgba(226,200,160,.35)':'rgba(255,255,255,.5)';g.fillRect(i*w/9,0,w/9,h);}g.strokeStyle='#c9a877';g.lineWidth=3;for(let i=1;i<5;i++){g.beginPath();g.moveTo(i*w/5,0);g.lineTo(i*w/5,h);g.stroke();}
  [['#e9b84a',.32,.3],['#7fb3dd',.72,.66]].forEach(([c,x,y])=>{g.fillStyle=c;g.fillRect(x*w,y*h,34,30);g.setLineDash([5,4]);g.strokeStyle='#6b4a36';g.strokeRect(x*w+3,y*h+3,28,24);g.setLineDash([]);});}))}),
 dark:new THREE.MeshBasicMaterial({color:0x4b3447}),white:toon({color:0xfff6e6}),water:new THREE.MeshBasicMaterial({color:0x58b6e8}),barn:toon({map:wood('#cf3b30','#8a2222','#e0574a',9,1)}),roof:toon({map:wood('#5b5068','#3a3146','#736884',8)}),leaf:toon({color:0x6fae4a}),leaf2:toon({color:0x8fc455}),char:toon({color:0x3a3038})};
const box=(w,h,d,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const g=new THREE.BoxGeometry(w,h,d);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);return g};
const cyl=(a,b,h,x=0,y=0,z=0,n=14,rx=0,rz=0)=>{const g=new THREE.CylinderGeometry(a,b,h,n);g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);return g};
function wheel(r){const l=[];const t=new THREE.TorusGeometry(r,.055,8,24);l.push(t);for(let i=0;i<8;i++)l.push(cyl(.026,.03,r*2/2,0,r/2,0,6).rotateZ(i*Math.PI/4));l.push(cyl(.11,.11,.2,0,0,0,10,Math.PI/2));return mergeGeometries(l.map(g=>g.toNonIndexed()));}
const wg=[wheel(.62),wheel(.78)];
const barrelG=(()=>{const p=[];for(let i=0;i<=8;i++){const u=i/8;p.push(new THREE.Vector2(.27+.07*Math.sin(u*3.14),u*.86))}return new THREE.LatheGeometry(p,16)})();
export function barrel(par,x,y,z,s=1,water){const g=new THREE.Group();part(g,barrelG,M.wood);[.14,.7].forEach(h=>part(g,new THREE.CylinderGeometry(.325,.325,.06,16,1,true).translate(0,h,0),M.iron,false));part(g,new THREE.CircleGeometry(.27,16).rotateX(-1.5708).translate(0,.83,0),water?M.water:M.woodD,false,false);g.position.set(x,y,z);g.scale.setScalar(s);par.add(g);return g;}
export function crate(par,x,y,z,s=.6,ry=0,m=M.wood){const g=new THREE.Group();part(g,box(1,1,1,0,.5,0),m);const f=[];for(const sx of[-1,1])for(const a of[0,1])f.push(box(a?1.06:.14,a?.14:1.06,1.08,a?0:sx*.46,a?.5+sx*.46:.5,0).toNonIndexed());part(g,mergeGeometries(f),M.woodD);g.position.set(x,y,z);g.rotation.y=ry;g.scale.setScalar(s);par.add(g);return g;}
export function wagon(col,seed){const g=new THREE.Group();const m=M[col];part(g,box(1.5,.62,3.5,0,1.25,0),m);part(g,box(1.6,.1,3.7,0,1.58,0),M.woodD);part(g,box(1.42,.8,.1,0,1.36,1.83,-.22),m);part(g,box(1.42,.8,.1,0,1.36,-1.83,.22),m);
 // bonnet
 {const N=20,A=14,pos=[],uv=[],ix=[];for(let i=0;i<=N;i++){const u=i/N,z=(u-.5)*3.7*(1+.10),fl=1+.13*Math.pow(Math.abs(u-.5)*2,3),sag=1-.045*Math.abs(Math.sin(u*Math.PI*5));for(let j=0;j<=A;j++){const a=j/A*Math.PI,r=.82*fl*(.5+.5*sag);pos.push(-Math.cos(a)*r,1.6+Math.pow(Math.sin(a),.8)*1.28*fl*sag,z+Math.sin(a)*(u-.5)*.5);uv.push(u,j/A);}}
  for(let i=0;i<N;i++)for(let j=0;j<A;j++){const a=i*(A+1)+j,b=a+A+1;ix.push(a,b,a+1,b,b+1,a+1);}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));q.setIndex(ix);q.computeVertexNormals();part(g,q,M.canvas).receiveShadow=false;
  [-1,1].forEach(s=>{const sh=new THREE.Shape();for(let j=0;j<=16;j++){const a=j/16*Math.PI,x=-Math.cos(a)*.86,y=Math.pow(Math.sin(a),.8)*1.3;j?sh.lineTo(x,y):sh.moveTo(x,y);}const h=new THREE.Path();h.absellipse(0,.62,.42,.46,0,6.283);sh.holes.push(h);const e=new THREE.ShapeGeometry(sh);e.translate(0,1.6,s*1.95);const mm=part(g,e,M.canvas,false);mm.receiveShadow=false;const d=new THREE.CircleGeometry(.46,18);d.translate(0,2.2,0);const dm=part(g,d,M.dark,false,false);dm.position.z=s*1.9;if(s<0)dm.rotation.y=Math.PI;const rg=new THREE.TorusGeometry(.44,.025,6,20);rg.translate(0,2.22,s*1.96);part(g,rg,M.dark,false,false);});}
 [[-.92,.62,1.15,0],[.92,.62,1.15,0],[-.92,.78,-1.1,1],[.92,.78,-1.1,1]].forEach(([x,y,z,k],i)=>{const w=new THREE.Group();w.position.set(x,y,z);w.rotation.set(0,Math.PI/2,0);w.rotation.z=0;const q=new THREE.Group();q.rotation.z=seed+i;w.add(q);part(q,wg[k],M.red);g.add(w);});
 part(g,mergeGeometries([cyl(.05,.05,1.9,0,.62,1.15,8,0,Math.PI/2),cyl(.05,.05,1.9,0,.78,-1.1,8,0,Math.PI/2),box(.12,.12,2.2,0,.72,2.7,.12)].map(q=>q.toNonIndexed())),M.woodD);
 barrel(g,1.08,1.0,.1,.72);part(g,box(.5,.34,.9,-.98,1.2,-.1),M.wood);part(g,mergeGeometries([cyl(.09,.09,.2,.86,1.86,1.5,8),cyl(.03,.03,.16,.86,2.02,1.5,6)].map(q=>q.toNonIndexed())),M.brass);
 return g;}
export function barn(){const g=new THREE.Group();part(g,box(5,4.4,6,0,2.2,0),M.barn);const s=new THREE.Shape();s.moveTo(-2.5,4.4);s.lineTo(-1.8,6.4);s.lineTo(0,7.6);s.lineTo(1.8,6.4);s.lineTo(2.5,4.4);const e=new THREE.ExtrudeGeometry(s,{depth:6,bevelEnabled:false});e.translate(0,0,-3);part(g,e,M.barn);
 [[-1,-2.3,5.35,1.24],[1,2.3,5.35,-1.24],[-1,-.95,7.1,.58],[1,.95,7.1,-.58]].forEach(([k,x,y,r],i)=>part(g,box(i<2?2.4:2.35,.18,6.7,x,0,0,0,0,0).translate(-x,0,0).rotateZ(r).translate(x,y,0),M.roof));
 part(g,mergeGeometries([box(.16,3,.1,-1.1,1.5,3.05),box(.16,3,.1,1.1,1.5,3.05),box(2.36,.16,.1,0,3,3.05),box(.14,3.6,.1,0,1.5,3.06,0,0,.63),box(.14,3.6,.1,0,1.5,3.06,0,0,-.63),box(1.3,.14,.1,0,4.7,3.05),box(1.3,.14,.1,0,6,3.05),box(.14,1.4,.1,-.6,5.35,3.05),box(.14,1.4,.1,.6,5.35,3.05)].map(q=>q.toNonIndexed())),M.white);part(g,box(1.1,1.2,.06,0,5.35,3.02),M.dark,false);return g;}
export function chair(){const g=new THREE.Group();const l=[box(.5,.07,.5,0,.5,0),box(.06,.5,.06,-.21,.25,.21),box(.06,.5,.06,.21,.25,.21),box(.06,1.15,.06,-.21,.58,-.21),box(.06,1.15,.06,.21,.58,-.21),box(.44,.1,.05,0,1.08,-.21),box(.44,.08,.05,0,.84,-.21)];part(g,mergeGeometries(l.map(q=>q.toNonIndexed())),M.wood);return g;}
export function piano(){const g=new THREE.Group();part(g,box(1.7,1.35,.6,0,.7,0),M.plum);part(g,box(1.8,.1,.7,0,1.42,0),M.woodD);part(g,box(1.6,.12,.36,0,.72,.45),M.woodD);const k=[];for(let i=0;i<12;i++)k.push(box(.115,.05,.28,-.70+i*.127,.80,.46).toNonIndexed());part(g,mergeGeometries(k),M.white);const b=[];for(let i=0;i<11;i++)if(i%7!=2&&i%7!=6)b.push(box(.06,.06,.16,-.636+i*.127,.84,.40).toNonIndexed());part(g,mergeGeometries(b),M.dark,false);part(g,mergeGeometries([box(.1,.66,.1,-.72,.33,.55),box(.1,.66,.1,.72,.33,.55)].map(q=>q.toNonIndexed())),M.woodD);return g;}
export function clock(){const g=new THREE.Group();part(g,box(.5,1.9,.36,0,.95,0),M.wood);part(g,box(.64,.12,.46,0,1.94,0),M.woodD);part(g,box(.64,.14,.46,0,.07,0),M.woodD);part(g,new THREE.CircleGeometry(.19,18).translate(0,1.6,.19),M.white,false);part(g,mergeGeometries([box(.025,.15,.01,0,1.66,.2),box(.1,.025,.01,.05,1.6,.2)]),M.dark,false);part(g,box(.26,.8,.02,0,.8,.19),M.dark,false);part(g,cyl(.08,.08,.03,0,.65,.215,12,Math.PI/2),M.brass,false);return g;}
function tree(x,z,s){const g=new THREE.Group();part(g,cyl(.22,.4,3,0,1.5,0,9),M.woodD);[[0,4.2,0,1.9],[1.4,3.5,.3,1.3],[-1.4,3.6,-.2,1.4],[.4,5.2,.2,1.35]].forEach(([a,b,c,r],i)=>part(g,new THREE.IcosahedronGeometry(r,2).translate(a,b,c),i%2?M.leaf2:M.leaf));g.position.set(x,hgt(x,z)-.2,z);g.scale.setScalar(s);scene.add(g);return g;}
export const trees=[tree(-34,-95,1.5),tree(-41,-101,1.1),tree(46,-120,1.7),tree(19,150,2.0),tree(24,157,1.4),tree(-52,120,1.6),tree(70,60,1.4),tree(-75,20,1.6),tree(-16,175,1.5)];
// distant ridges
[[430,34,0x8fb0c8],[330,22,0xb9b98a]].forEach(([r,h,c],k)=>{const p=[],ix=[],n=120;for(let i=0;i<=n;i++){const a=i/n*6.2832,y=h*(.45+.55*Math.abs(Math.sin(a*(k?5:7)+k)*Math.cos(a*3+1)))+4*Math.sin(a*23);p.push(Math.cos(a)*r,-12,Math.sin(a)*r,Math.cos(a)*r,y,Math.sin(a)*r);if(i<n)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);scene.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide})));});

// ---- set: camp props
export const camp=new THREE.Group();scene.add(camp);
export const WG=[['blue',-5.2,-3.4,.5],['green',4.9,-4.4,-.55],['plum',-6.4,4.2,-.3],['teal',6.6,3.4,.35],['blue',0,-8.6,1.45]].map(([c,x,z,r],i)=>{const w=wagon(c,i);w.position.set(x,0,z);w.rotation.y=r;camp.add(w);return w;});
[[-3.2,-1.5,.55,.4],[-2.7,-2.3,.7,.1],[3.1,-1.9,.6,.8],[5.2,.4,.7,.3],[-4.5,1.2,.6,1]].forEach(a=>crate(camp,a[0],0,a[1],a[2],a[3]));barrel(camp,2.4,0,-3);barrel(camp,-3.9,0,.2,.9);barrel(camp,3.9,0,1.4);
export const props={barn:barn(),piano:piano(),chair:chair(),clock:clock(),trunk:crate(new THREE.Group(),0,0,0,.7,0,M.teal),tub:barrel(new THREE.Group(),0,0,0,1.25,true),solo:wagon('blue',3),chair2:chair()};
for(const p of Object.values(props)){p.visible=false;scene.add(p);}

// ---- cards
const pool={};
export function card(id,a,t,camera){const res=a.res||600;const key=id+'_'+res;let c=pool[key];
 if(!c){const cc=document.createElement('canvas');cc.width=res;cc.height=res*1.2;const tx=new THREE.CanvasTexture(cc);tx.anisotropy=4;const mt=new THREE.MeshBasicMaterial({map:tx,transparent:true,alphaTest:.35,fog:true});const geo=new THREE.PlaneGeometry(2.4,2.88);geo.translate(0,2.88/2-.168,0);const m=new THREE.Mesh(geo,mt);m.castShadow=true;m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:tx,alphaTest:.5,side:THREE.DoubleSide});scene.add(m);c=pool[key]={cc,g:cc.getContext('2d'),tx,m};}
 const g=c.g,k=c.cc.width/1000;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.cc.width,c.cc.height);g.setTransform(a.flip?-k:k,0,0,k,500*k,1130*k);DRAW[a.k||'char'](g,a,t+(a.seed||0));c.tx.needsUpdate=true;
 c.m.visible=true;const p=a.p||[0,0,0];c.m.position.set(p[0],(p[1]||0),p[2]);const s=a.s||1;c.m.scale.set(s,s,s);c.m.rotation.set(0,Math.atan2(camera.x-p[0],camera.z-p[2]),a.rz||0,'YXZ');if(a.pitch)c.m.lookAt(camera);c.m.material.color.copy(U.uTint.value).lerp(new THREE.Color(1,1,1),.85);c.m.castShadow=a.shadow!==false;c.m.renderOrder=0;return c.m;}
export const hideCards=()=>{for(const k in pool)pool[k].m.visible=false;};

// ---- fire quads
function quads(N,mat){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,0,0,.5,1,0,-.5,1,0],3));const a=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4),b=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);a.setUsage(35048);b.setUsage(35048);g.setAttribute('ia',a);g.setAttribute('ib',b);const m=new THREE.Mesh(g,mat);m.frustumCulled=false;scene.add(m);
 return{m,N,set(L,cp,fwd){L=L.filter(q=>{const dx=q.x-cp.x,dy=q.y+q.h*.5-cp.y,dz=q.z-cp.z;q.d=dx*fwd.x+dy*fwd.y+dz*fwd.z;return q.d>-(q.h*.2)&&q.h>.02;}).sort((p,q)=>q.d-p.d).slice(-N);L.forEach((q,i)=>{a.array.set([q.x,q.y,q.z,q.w],i*4);b.array.set([q.h,q.s,q.a??1,q.e??0],i*4);});a.needsUpdate=b.needsUpdate=true;g.instanceCount=L.length;}};}
const BV=(lift)=>`attribute vec4 ia,ib;varying vec2 vU;varying vec4 vI;varying float vF;void main(){vU=vec2(position.x+.5,position.y);vI=ib;vec3 c=ia.xyz;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);vec3 u=${lift?'vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])':'normalize(mix(vec3(0.,1.,0.),vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),.35))'};
 vec3 p=c+r*position.x*ia.w+u*(position.y${lift?'-.5':''})*ib.x;vec4 mv=viewMatrix*vec4(p,1.);vF=length(mv.xyz);gl_Position=projectionMatrix*mv;}`;
const flameMat=new THREE.ShaderMaterial({uniforms:{...U},transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:BV(false),
 fragmentShader:`uniform sampler2D uNZ;uniform float uT;varying vec2 vU;varying vec4 vI;varying float vF;void main(){float y=vU.y,x=(vU.x-.5)*2.;float s=vI.y;float sp=1.05+fract(s*3.7)*.5;
 vec4 n=texture2D(uNZ,vec2(vU.x*.10+s*1.37,y*.11-uT*.16*sp+s));vec4 n2=texture2D(uNZ,vec2(vU.x*.16+s*2.1,y*.10-uT*.30*sp));
 x+=(n.g-.5)*1.5*y;float w=pow(max(1.-y,0.),.62)*smoothstep(-.12,.10,y)*(.62+.38*(1.-y));float d=w-abs(x)-(n2.g-.36)*1.5*y-(n.r-.5)*.5-smoothstep(.72,1.,y)*1.1;
 if(d<.0)discard;float al=smoothstep(0.,.035,d);float k=d*(1.25-y*.55);
 vec3 c=mix(vec3(.86,.14,.05),vec3(1.05,.36,.04),smoothstep(.065,.11,k));c=mix(c,vec3(1.18,.66,.10),smoothstep(.23,.28,k));c=mix(c,vec3(1.35,1.02,.38),smoothstep(.47,.53,k));c=mix(c,vec3(1.45,1.32,.85),smoothstep(.72,.78,k));
 c*=mix(1.,.93,smoothstep(40.,160.,vF));gl_FragColor=vec4(c,al*vI.z*smoothstep(0.,.05,y+.02));}`});
const puffTex=tex(cv(512,512,(g)=>{for(let q=0;q<4;q++){const ox=(q%2)*256+128,oy=(q>>1)*256+128;const B=[];for(let i=0;i<15;i++){const a=i*2.4+rnd()*.5,r=Math.sqrt(i/15)*70;B.push([ox+Math.cos(a)*r,oy+Math.sin(a)*r*.85,30+rnd()*17]);}B.sort((a,b)=>b[1]-a[1]);
  g.fillStyle='rgb(60,0,0)';B.forEach(([x,y,r])=>{g.beginPath();g.arc(x,y+5,r+3,0,7);g.fill()});
  B.forEach(([x,y,r],i)=>{const v=110+60*(1-(y-oy+90)/180);g.save();g.beginPath();g.arc(x,y,r,0,7);g.clip();const G=g.createLinearGradient(x,y-r,x,y+r);G.addColorStop(0,`rgb(${v},0,0)`);G.addColorStop(1,`rgb(${v-45},0,0)`);g.fillStyle=G;g.fillRect(x-r,y-r,r*2,r*2);const Q=g.createRadialGradient(x-r*.22,y-r*.34,r*.45,x-r*.22,y-r*.34,r*.82);Q.addColorStop(0,`rgba(${v+58},0,0,1)`);Q.addColorStop(.55,`rgba(${v+50},0,0,.9)`);Q.addColorStop(1,`rgba(${v+20},0,0,0)`);g.fillStyle=Q;g.fillRect(x-r,y-r,r*2,r*2);g.restore();});}}));
export const SM={lo:{value:new THREE.Color(0x261c30)},hi:{value:new THREE.Color(0xb39aa0)}};
const smokeMat=new THREE.ShaderMaterial({uniforms:{...U,tx:{value:puffTex},...SM},transparent:true,depthWrite:false,vertexShader:BV(true),
 fragmentShader:`uniform sampler2D tx;uniform vec3 lo,hi;varying vec2 vU;varying vec4 vI;varying float vF;void main(){float s=floor(vI.y*4.);vec2 u=vU;float an=vI.y*6.28;u=(u-.5)*mat2(cos(an*.12),sin(an*.12),-sin(an*.12),cos(an*.12))+.5;u=clamp(u,.01,.99);vec4 t=texture2D(tx,(u+vec2(mod(s,2.),floor(s/2.)))*.5);float a=smoothstep(.15,.85,t.a)*vI.z;if(a<.01)discard;
 float l=t.r*1.15;vec3 c=mix(lo,hi,l);c=mix(c,mix(vec3(.62,.12,.05),vec3(1.25,.58,.14),l),vI.w*(1.1-vU.y*.8));gl_FragColor=vec4(c,a);}`});
const F=quads(620,flameMat),SMK=quads(260,smokeMat);F.m.renderOrder=6;SMK.m.renderOrder=5;
const EMB=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(600),3));const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(62./-m.z,2.5,17.);}`,fragmentShader:`void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(mix(vec3(1.5,1.1,.4),vec3(1.3,.35,.05),d*2.),1.);}`}));m.frustumCulled=false;m.renderOrder=7;scene.add(m);return m})();

// build fire state for a frame. f:{h wall height, wfSmoke, ph patch flame, extra flames[], extra smoke[], embers:{c,r,n}}
export function buildFire(f,t){const L=[],K=[],cp=cam.position,fwd=new THREE.Vector3();cam.getWorldDirection(fwd);const wf=U.uWF.value,h=f.h||0;
 if(h>0){const step=f.step||1.5,X=f.span||110;for(let r=0;r<3;r++)for(let i=Math.floor((cp.x-X)/step);i*step<cp.x+X;i++){const s=hash(i*3.3+r*91),x=i*step+(s-.5)*1.4+(r%2)*step*.5,far=Math.abs(x-cp.x);if(far>50&&(i+r)%2)continue;const z=wf+wfOff(x)-r*1.3-.2;if(paD(x,z)>-.2)continue;const k=(far>50?1.6:1)*h*(.52+.62*s)*(1+.14*Math.sin(t*(2+s*2)+s*30))*(r==0?.62:1);L.push({x,y:hgt(x,z)-.15,z,w:k*.80,h:k,s:s*7,a:1});}
  const n=f.smoke??90;for(let i=0;i<n;i++){const s=hash(i*1.7+4),sp=.10+.05*hash(i+8),u=(t*sp+hash(i*2.9))%1,x=cp.x+(s-.5)*2*(f.smX||80),z=wf-4+u*(f.smLean??16)-hash(i+77)*8;if(paD(x,wf)>1&&u<.3)continue;const sz=h*(.55+u*1.5);K.push({x:x+Math.sin(u*5+i)*2,y:hgt(x,z)+h*.55+u*h*3.6,z,w:sz*1.15,h:sz,s:hash(i+31),a:Math.min(1,u*7)*Math.min(1,(1-u)*2.2)*(f.smA??.92),e:Math.max(0,1-u*2.6)});}}
 const p=U.uP.value;if(f.ph>0){const N=f.pn||84;for(let r=0;r<2;r++)for(let i=0;i<N;i++){const s=hash(i*5.1+r*17),a=(i+s*.8+r*.5)/N*6.2832,q=(1+.05*Math.sin(a*5)+.03*Math.sin(a*11+2))*(1-r*.03),x=p.x+Math.cos(a)*p.z*q,z=p.y+Math.sin(a)*p.w*q;if(wfD(x,z)>-.3||z<(f.pMin??-999))continue;const k=f.ph*(.34+.75*clamp(Math.sin(a)*.8+.35))*(.65+.6*s)*(1+.15*Math.sin(t*4+s*30));L.push({x,y:hgt(x,z)-.06,z,w:k*.85,h:k,s:s*7});
   if(i%3==0&&f.phSmoke!==0){const u=(t*.35+s)%1,sz=k*(.7+u*1.6);K.push({x,y:k*.7+u*k*3.2,z:z+u*k*2.2,w:sz,h:sz,s,a:Math.min(1,u*6)*(1-u)*.7*(f.phSmoke??1),e:Math.max(0,.9-u*2.4)});}}}
 (f.flames||[]).forEach(q=>L.push({w:q.h*.8,s:1,...q}));(f.puffs||[]).forEach(q=>K.push({w:q.h,s:.3,a:1,...q}));
 F.set(L,cp,fwd);SMK.set(K,cp,fwd);
 const e=f.emb,A=EMB.geometry.attributes.position;let n=0;if(e)for(;n<Math.min(200,e.n);n++){const s=hash(n),u=(t*(.16+.2*hash(n+3))+s)%1;A.setXYZ(n,e.x+(hash(n+11)-.5)*2*e.r+Math.sin(t*2+n)*.5,.2+u*(e.h||6),e.z+(hash(n+19)-.5)*2*e.r+u*(e.lean??5)+Math.cos(t*2.3+n)*.4);}EMB.geometry.setDrawRange(0,n);A.needsUpdate=true;}

// ---- post
const rtOpt={type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
const rt=new THREE.WebGLRenderTarget(W,H,{...rtOpt,samples:4}),b1=new THREE.WebGLRenderTarget(W/4,H/4,rtOpt),b2=b1.clone();
const fsq=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),pc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),ps=new THREE.Scene();fsq.frustumCulled=false;ps.add(fsq);
const pv=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;const pm=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:pv,fragmentShader:f,depthTest:false,depthWrite:false});
const mB=pm({t:{value:rt.texture}},`uniform sampler2D t;varying vec2 v;void main(){vec2 p=vec2(1./1080.,1./1920.);vec3 c=(texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+p*vec2(1.,-1.)).rgb+texture2D(t,v+p*vec2(-1.,1.)).rgb)*.25;gl_FragColor=vec4(max(c-vec3(.98,.9,.85),0.)*1.2+max(vec3(c.r-c.b-.62),0.)*c*.32,1.);}`);
const mBl=pm({t:{value:null},d:{value:new THREE.Vector2()}},`uniform sampler2D t;uniform vec2 d;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb*.16;for(int i=1;i<8;i++){float w=.16*exp(-float(i*i)/22.);c+=(texture2D(t,v+d*float(i)*1.6).rgb+texture2D(t,v-d*float(i)*1.6).rgb)*w;}gl_FragColor=vec4(c*.62,1.);}`);
export const G={sat:{value:1.12},vig:{value:.22},bloom:{value:.75},warm:{value:0},flash:{value:0}};
const mF=pm({t:{value:rt.texture},b:{value:b1.texture},...G},`uniform sampler2D t,b;uniform float sat,vig,bloom,warm,flash;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*bloom;c=min(c,vec3(1.));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c*=mix(vec3(1.),vec3(1.07,.98,.86),warm);c=mix(c,c*c*(3.-2.*c),.22);c=c*.965+vec3(.02,.016,.03);vec2 q=v-.5;c*=1.-vig*smoothstep(.25,.85,length(q*vec2(.8,1.)));c=mix(c,vec3(1.),flash);gl_FragColor=vec4(clamp(c,0.,1.),1.);}`);
const pass=(m,to)=>{fsq.material=m;R.setRenderTarget(to);R.render(ps,pc);};
export function draw(){scene.fog.color&&grassMat.uniforms.fogColor.value.copy(scene.fog.color);grassMat.uniforms.fogDensity.value=scene.fog.density;R.setRenderTarget(rt);R.clear();R.render(scene,cam);pass(mB,b1);mBl.uniforms.t.value=b1.texture;mBl.uniforms.d.value.set(4/W,0);pass(mBl,b2);mBl.uniforms.t.value=b2.texture;mBl.uniforms.d.value.set(0,4/H);pass(mBl,b1);pass(mF,null);}
export {THREE,clamp,lerp,ss,hash};
