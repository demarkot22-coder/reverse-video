import * as T from 'three';
import {build,wave,FL,rng} from './world.js';
import {char,draw} from './chars.js';
import {shotAt} from './shots.js';
const Q=new URLSearchParams(location.search),SC=+(Q.get('s')||1),OW=1080*SC,OH=1920*SC;
await document.fonts.load('900 40px LF');await document.fonts.load('40px Rye');
const caps=await (await fetch('caps.json')).json();
const out=document.getElementById('out');out.width=OW;out.height=OH;const g=out.getContext('2d');
const gc=document.createElement('canvas');const r=new T.WebGLRenderer({canvas:gc,preserveDrawingBuffer:true});r.setSize(OW,OH,false);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.outputColorSpace=T.LinearSRGBColorSpace;r.toneMapping=T.NoToneMapping;
const scene=new T.Scene();scene.fog=new T.FogExp2(0xffffff,.002);const cam=new T.PerspectiveCamera(48,9/16,.08,2000);
const w=build(scene);const sun=new T.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;scene.add(sun,sun.target);const hemi=new T.HemisphereLight(0xffffff,0xffffff,1);scene.add(hemi);
const C=[...Array(9)].map(()=>{const c=char();scene.add(c.m);return c});
const C3=h=>new T.Color(h);
const E={day:{top:C3(0x0f55c8),hor:C3(0xa8d8ff),cl:C3(0xffffff),cd:C3(0xa9b8dc),cov:.5,sd:new T.Vector3(.75,.8,.65),sc:C3(0xfff0d0),si:3.3,hs:C3(0xb9d2ff),hg:C3(0xc08a60),hi:1.45,fd:.0021,deep:C3(0x0a4fa8),lite:C3(0x2fb3dc),foam:C3(0xffffff),A:.55,tint:C3(0xffffff),rain:0},
dusk:{top:C3(0x2b2f86),hor:C3(0xff9350),cl:C3(0xffb27a),cd:C3(0x7a4a8e),cov:.52,sd:new T.Vector3(-.85,.32,.55),sc:C3(0xffb070),si:2.7,hs:C3(0x8a86d8),hg:C3(0x8a4a50),hi:1.35,fd:.0024,deep:C3(0x1b2f7e),lite:C3(0x7a5cb0),foam:C3(0xffd9c2),A:.7,tint:C3(0xffe6d2),rain:0},
night:{top:C3(0x050a26),hor:C3(0x3550a4),cl:C3(0x36458a),cd:C3(0x0a1030),cov:.78,sd:new T.Vector3(-.5,.8,.6),sc:C3(0x7f9cff),si:2.0,hs:C3(0x6c86f0),hg:C3(0x3a3470),hi:1.7,fd:.0045,deep:C3(0x07104a),lite:C3(0x2347a8),foam:C3(0x9fbcff),A:1.9,tint:C3(0xb4c0fa),rain:1}};
function env(a,b,k){const o={};for(const q in E.day){const x=E[a][q],y=E[b][q];o[q]=x.isColor||x.isVector3?x.clone().lerp(y,k):x+(y-x)*k}return o}
const RT=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,...o});
const rt=RT(OW,OH,{samples:4,depthTexture:new T.DepthTexture(OW,OH,T.UnsignedIntType)}),b1=RT(OW/4|0,OH/4|0),b2=RT(OW/4|0,OH/4|0),b3=RT(OW/12|0,OH/12|0),b4=RT(OW/12|0,OH/12|0);
const qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1),qm=new T.Mesh(new T.PlaneGeometry(2,2));qs.add(qm);const vs=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const M=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:f,depthTest:false,depthWrite:false});
const blur=M({t:{value:null},d:{value:new T.Vector2()},th:{value:0}},`varying vec2 u;uniform sampler2D t;uniform vec2 d;uniform float th;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-5;i<=5;i++){float w=exp(-float(i*i)/11.);vec3 q=texture2D(t,u+d*float(i)).rgb;q=mix(q,max(q-.92,0.)*1.1,th);c+=min(q,vec3(4.))*w;s+=w;}gl_FragColor=vec4(c/s,1.);}`);
const comp=M({t:{value:null},b:{value:null},l:{value:null},z:{value:null},f:{value:5},fr:{value:1},cn:{value:.08},cf:{value:2000},wh:{value:0},bl:{value:.8},time:{value:0},dark:{value:0},fp:{value:new T.Vector2(.5,.5)}},`varying vec2 u;uniform sampler2D t,b,l,z;uniform float f,fr,cn,cf,wh,bl,time,dark;uniform vec2 fp;
void main(){float d=texture2D(z,u).r;float v=cn*cf/(cf-d*(cf-cn));float k=clamp((v-f*1.5)/(f*3.5+1.),0.,1.)*fr+clamp((f*.45-v)/(f*.3),0.,1.)*fr;vec3 c=mix(texture2D(t,u).rgb,texture2D(b,u).rgb,clamp(k,0.,.95));c+=texture2D(l,u).rgb*bl;{vec2 a=(u-fp)*vec2(.5625,1.);float r=length(a);c+=wh*vec3(1.,.88,.6)*(exp(-r*r*26.)*2.2+exp(-r*4.2)*.75+.05+exp(-abs(a.y)*60.)*exp(-abs(a.x)*3.)*.8);}
 float lu=dot(c,vec3(.3,.59,.11));c=mix(vec3(lu),c,1.16);c=max(c,0.);c=mix(c,1.-exp(-(c-.72)/.28)*.28,step(.72,c));vec2 q=u-.5;c*=1.-dot(q,q)*.62;c*=1.-dark;c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);gl_FragColor=vec4(c,1.);}`);
function pass(m,to){qm.material=m;r.setRenderTarget(to);r.render(qs,qc)}
const V=(...a)=>new T.Vector3(...a);
const warp=await fetch('warp.json').then(r=>r.ok?r.json():null).catch(()=>null);
const toOld=s=>{if(!warp)return s;const f=Math.min(warp.map.length-1,Math.max(0,s*30)),i=Math.floor(f),j=Math.min(i+1,warp.map.length-1);return warp.map[i]+(warp.map[j]-warp.map[i])*(f-i)};
// now = seconds in the finished video; t = the same moment on the timeline shots.js was written for
window.renderAt=(now)=>{const t=toOld(now);
 const X={w,T,V,t,FL,wave,chars:[],panels:'auto'};C.forEach(c=>c.m.visible=false);let ci=0;
 // defaults
 Object.assign(X,{env:['day','day',0],lensA:0,lensY:1.26,mercY:0,wheels:1,wheelA:0,lamp:0,beam:0,beamA:0,glow:.12,inside:false,ship:null,rock:0,flash:0,bolt:null,cut:false,flasks:0,shR:0,focus:null,dof:1,fov:46,shake:1,white:0,dark:0,over:null,tub:null,scale:null,arrows:null,plate:null,smoke:true,tint:null,mercFlow:0});
 X.char=(kind,pos,p,s=1)=>{X.chars.push([kind,pos,p,s])};
 shotAt(t,X);
 const e=env(...X.env),fl=X.flash;
 w.skyU.top.value.copy(e.top);w.skyU.hor.value.copy(e.hor);w.skyU.cl.value.copy(e.cl);w.skyU.cd.value.copy(e.cd);w.skyU.cov.value=e.cov;w.skyU.t.value=t*(X.skyFast||1)+40;w.skyU.fl.value=fl;w.skyU.sun.value.copy(e.sd);w.skyU.sc.value.copy(e.sc).multiplyScalar(e.rain>.5?.12:1);
 scene.fog.color.copy(e.hor).lerp(e.top,.18);if(fl)scene.fog.color.addScalar(fl*.12);scene.fog.density=e.fd;
 const s=w.seaU;s.t.value=t;s.A.value=e.A;s.deep.value.copy(e.deep);s.lite.value.copy(e.lite);s.foam.value.copy(e.foam);s.skyc.value.copy(e.hor);s.sun.value.copy(e.sd);s.sc.value.copy(e.sc);s.ba.value=X.beamA;s.bi.value=Math.min(.75,X.beam*.6);w.rl.intensity=X.rl||0;w.rl.position.set(...(X.rlp||[96,13,60]));s.fl.value=fl;
 hemi.color.copy(e.hs);hemi.groundColor.copy(e.hg);hemi.intensity=e.hi*(1+fl*2.2)*(X.inside&&e.rain>.5?.62:1);sun.color.copy(e.sc);sun.intensity=e.si*(1+fl*3);
 // camera
 cam.fov=X.inside&&!X.cut?X.fov*1.27:X.fov;const n=(a,b)=>Math.sin(t*a+b)*.6+Math.sin(t*a*2.3+b*3)*.4;const cd=X.cam[0].distanceTo(X.cam[1]),sk=X.shake*cd*.0035;cam.position.copy(X.cam[0]).add(V(n(1.7,1)*sk,n(2.1,2)*sk,0));cam.up.set(Math.sin(X.roll||0),Math.cos(X.roll||0),0);cam.lookAt(X.cam[1].clone().add(V(n(1.3,5)*sk,n(1.9,7)*sk,n(1.5,3)*sk)));cam.updateProjectionMatrix();cam.updateMatrixWorld();
 w.sky.position.copy(cam.position);s.o.value.set(cam.position.x,cam.position.z);
 const tg=X.inside?V(0,FL+2,0):(X.shC||X.cam[1]),R=X.shR||(X.inside?9:46);sun.target.position.copy(tg);sun.position.copy(tg).addScaledVector(e.sd.clone().normalize(),R*2.4+10);const o=sun.shadow.camera;o.left=o.bottom=-R;o.right=o.top=R;o.near=1;o.far=R*5+20;o.updateProjectionMatrix();sun.target.updateMatrixWorld();
 // room
 const ca=Math.atan2(cam.position.x,cam.position.z),cr=Math.hypot(cam.position.x,cam.position.z);w.panels.forEach(p=>{let d=Math.abs(((p.userData.a-ca+9.4248)%6.2832)-3.1416);p.visible=!(X.inside&&cr>2.6&&d<1.15)});w.rail.visible=!X.inside;w.roof.material.color.set(X.inside&&e.rain>.5?0x5a1c28:X.inside?0xb02a26:0xc8322c);w.grass.visible=!X.inside;
 w.lens.position.y=FL+X.lensY;w.lens.rotation.y=X.lensA;w.lens.rotation.z=X.tiltL||0;w.glassM.emissiveIntensity=X.glow;w.bulb.material.color.setRGB(1,.9,.6).multiplyScalar(.9+X.glow*2.4);
 const lam=X.lamp;w.lamp.intensity=lam;
 w.full.visible=!X.cut;w.cut.visible=X.cut;w.floatF.visible=!X.cut;w.floatC.visible=X.cut;w.floatC.position.y=X.lensY;w.spokes.visible=!X.cut;
 const my=.89+X.mercY*.38;for(const q of[w.full,w.cut]){q.userData.ml.position.y=my;q.userData.ml.visible=X.mercY>0}{const a=w.cutA;w.mf.scale.set(.72,Math.max(.01,my-.88),1);w.mf.position.set(Math.sin(a)*1.14,(my+.88)/2,Math.cos(a)*1.14);w.mf.visible=X.mercY>0}
 w.mercM.uniforms.t.value=t;w.flasks.forEach((f,i)=>f.visible=X.flasks>i/w.flasks.length);
 w.wheels.forEach((q,i)=>{q.visible=!!X.wheels;const a=q.userData.a;q.position.set(Math.sin(a)*1.78,FL+.99,Math.cos(a)*1.78);q.rotation.set(0,a+Math.PI/2,0);q.children[0].rotation.x=0;q.rotateX(0);q.scale.setScalar(1);const an=X.wheelA*8;q.children.forEach((c,k)=>{if(k){const z=an+k*1.2566;c.position.set(0,Math.sin(z)*.115,Math.cos(z)*.115)}});if(X.wheelFn)X.wheelFn(q,i,a)});
 w.beams.visible=X.beam>0;w.beams.rotation.y=X.beamA;w.beamU.i.value=X.beam*.55;w.beamU.t.value=t;
 // ship
 w.ship.visible=!!X.ship;if(X.ship){const[x,z,yaw]=X.ship;const f=V(Math.sin(yaw),0,Math.cos(yaw)),h=(a,b)=>wave(x+f.x*a+f.z*b,z+f.z*a-f.x*b,t,e.A*.8);const y=(h(7,0)+h(-7,0)+h(0,3)+h(0,-3))/4;w.ship.position.set(x,y-.1,z);w.ship.rotation.set(0,0,0);w.ship.rotation.order='YXZ';w.ship.rotation.y=yaw;w.ship.rotation.x=-Math.atan2(h(7,0)-h(-7,0),14)*.9+(X.pitch||0);w.ship.rotation.z=Math.atan2(h(0,3)-h(0,-3),6)*.35+(X.list||0);w.ship.updateMatrixWorld();if(X.camShip){const q=w.ship;cam.up.set(0,1,0);const a=q.localToWorld(X.cam[0].clone()),b=q.localToWorld(X.cam[1].clone());cam.position.copy(a);cam.lookAt(b);cam.updateMatrixWorld();w.sky.position.copy(a);s.o.value.set(a.x,a.z);sun.target.position.copy(b);sun.position.copy(b).addScaledVector(e.sd.clone().normalize(),60);sun.target.updateMatrixWorld()}}
 w.helm.rotation.z=X.helm||0;
 w.puffs.forEach((p,i)=>{p.visible=!!X.ship&&X.smoke;if(p.visible){const q=((t*.45+i/16)%1);const b=w.ship.localToWorld(V(0,9.6,-4.6));p.position.set(b.x+q*9+Math.sin(i*3)*q*1.5,b.y+q*8,b.z+q*3);p.scale.setScalar(.5+q*2.2);p.material.opacity=.75*(1-q);p.material.color.set(e.rain>.5?0x3a3a62:0x7a7080)}});
 w.bolt.visible=!!X.bolt;if(X.bolt){w.bolt.position.set(...X.bolt);w.bolt.rotation.y=Math.atan2(cam.position.x-X.bolt[0],cam.position.z-X.bolt[2])}
 w.tub.visible=!!X.tub;if(X.tub){w.ball.position.set(...X.tub.ball);w.ball.rotation.set(X.tub.br||.3,.4,X.tub.br*.7||.2);const q=X.tub.sp;w.drops.forEach(([d,a,b,c])=>{d.visible=q>0&&q<1.1;if(d.visible){const v=2+b*3;d.position.set(X.tub.ball0[0]+Math.sin(a)*(.3+c)*q*1.6,1+v*q*1.5-6*q*q,X.tub.ball0[2]+Math.cos(a)*(.3+c)*q);d.scale.setScalar(.6+c*1.3)}})}
 w.scale.visible=!!X.scale;if(X.scale){w.scale.position.set(...X.scale.pos);w.scale.scale.setScalar(.82);const k=X.scale.tilt;w.beam.rotation.z=k;w.pans.forEach(([p,x])=>{p.position.set(Math.cos(k)*x,2+Math.sin(k)*x,0)});w.cubes.forEach((c,i)=>{const q=Math.min(1,Math.max(0,X.scale.n-i));c.visible=q>0;c.position.y=c.userData.y??(c.userData.y=c.position.y);c.position.y=c.userData.y+(1-q)*.8});}
 w.arrows.forEach((q,i)=>{q.visible=!!X.arrows;if(X.arrows){const a=w.cutA,rr=.935,p=((t*1.5+i/3)%1);const off=.03;q.position.set(Math.sin(a)*rr-Math.cos(a)*off,FL+.82+p*.3,Math.cos(a)*rr+Math.sin(a)*off);q.rotation.y=a-Math.PI/2;q.scale.setScalar(X.arrows);q.children[0].material.opacity=Math.min(1,Math.sin(p*3.14)*2)}});
 w.plate.visible=!!X.plate;if(X.plate){w.plate.position.set(...X.plate);w.plate.lookAt(cam.position)}
 const tint=X.tint?C3(X.tint):e.tint.clone();
 // chars
 for(const[k,pos,p,sc]of X.chars){const c=C[ci++];p.kind=k;p.t=p.t??t;let P=pos;if(p.onShip)P=w.ship.localToWorld(pos.clone());draw(c,p);c.m.position.copy(P);c.m.scale.setScalar(sc);const yaw=Math.atan2(cam.position.x-P.x,cam.position.z-P.z);c.m.rotation.set(0,yaw,p.rz||0);c.m.rotation.order='YXZ';if(p.onShip)c.m.rotation.z=(p.rz||0)+w.ship.rotation.z*.0;c.m.material.color.copy(p.tint?C3(p.tint):tint).multiplyScalar((p.lit||1)*(1+fl*.8));c.m.renderOrder=p.ro||0}
 w.lamp.position.set(0,FL+2.9,0);
 r.setRenderTarget(rt);r.render(scene,cam);
 blur.uniforms.th.value=0;blur.uniforms.t.value=rt.texture;blur.uniforms.d.value.set(1.1/(OW/4),0);pass(blur,b1);blur.uniforms.t.value=b1.texture;blur.uniforms.d.value.set(0,1.1/(OH/4));pass(blur,b2);
 blur.uniforms.th.value=1;blur.uniforms.t.value=b2.texture;blur.uniforms.d.value.set(1.3/(OW/12),0);pass(blur,b3);blur.uniforms.th.value=0;blur.uniforms.t.value=b3.texture;blur.uniforms.d.value.set(0,1.3/(OH/12));pass(blur,b4);
 const u=comp.uniforms;u.t.value=rt.texture;u.b.value=b2.texture;u.l.value=b4.texture;u.z.value=rt.depthTexture;u.f.value=X.focus||cd;u.fr.value=X.dof*(X.inside?.75:.5);u.wh.value=X.white;{const q=V(0,FL+2.9,0).project(cam);u.fp.value.set(q.z<1?q.x*.5+.5:1.2,q.z<1?q.y*.5+.5:.8);if(X.fp)u.fp.value.set(...X.fp)}u.dark.value=X.dark;pass(comp,null);
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.drawImage(gc,0,0,OW,OH);g.setTransform(SC,0,0,SC,0,0);
 if(e.rain>0&&!X.noRain){const q=rng(Math.round(now*30)+5);g.strokeStyle='#cfdcff';g.lineCap='round';const n=(X.inside?0:130)*e.rain;for(let i=0;i<n;i++){const x=q()*1300-100,y=q()*2100-100,l=50+q()*110;g.globalAlpha=.1+q()*.28;g.lineWidth=1.5+q()*3;g.beginPath();g.moveTo(x,y);g.lineTo(x-l*.24,y+l);g.stroke()}g.globalAlpha=1}
 if(X.over)X.over(g);
 if(!Q.get('nocap')){let c=null;for(const q of caps)if(now>=q[0]-.03)c=q;if(c&&now<c[2]+.55){g.font='900 68px LF';g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';const y=1376;g.fillStyle='#000';g.strokeStyle='#000';g.lineWidth=17;g.globalAlpha=.55;g.strokeText(c[1],543,y+7);g.globalAlpha=1;g.lineWidth=15;g.strokeText(c[1],540,y);g.fillStyle='#fff';g.fillText(c[1],540,y)}}
};
window.grab=(t,q=.94)=>{renderAt(t);return out.toDataURL('image/jpeg',q).slice(23)};
window.ready=1;
