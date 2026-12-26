import * as Wd from './world.js';import {SHOTS,DUR,life} from './story.js';
const {THREE,scene,cam,U,SKY,SM,G,sun,hemi,fireL,camp,props,card,hideCards,buildFire,draw,canvas,W,H,clamp,lerp,ss,hash}=Wd;
const tm=await(await fetch('timing.json')).json();await document.fonts.load('60px Cap');
const outC=document.createElement('canvas');outC.width=W;outC.height=H;const g=outC.getContext('2d');document.body.append(outC);
const col=(a,b,k)=>new THREE.Color(a).lerp(new THREE.Color(b),k);const clear=new THREE.Color(0xcfe2ee),haze=new THREE.Color(0xf6c07a);
function apply(sh,T){const i=SHOTS.indexOf(sh),b=i+1<SHOTS.length?SHOTS[i+1].a:DUR,t=T-sh.a,s=sh.f(T,t,clamp(t/(b-sh.a),0,1.1));
 U.uT.value=T;U.uWF.value=s.wf??-999;U.uP.value.set(...(s.P||[0,0,.001,.001]));U.uCamp.value.set(...(s.camp||[0,0,.001,.001]));for(let k=0;k<3;k++)U.uClr.value[k].set(...((s.clr||[])[k]||[0,-9999,.01]));U.uWind.value=s.wind??1;U.uGlow.value=s.glow??1;U.uEmber.value=s.ember??1;
 const hz=s.hz??0;SKY.hz.value=hz;SKY.hzAll.value=s.hzAll||0;scene.fog.color.copy(clear).lerp(haze,Math.min(1,hz*.42+(s.hzAll||0)));scene.fog.density=.0042+hz*.0012;U.uTint.value.set(1,1,1).lerp(new THREE.Color(1.08,.94,.84),hz*.4);sun.color.set(0xfff1d6).lerp(new THREE.Color(0xffd2a0),hz*.6);G.warm.value=hz*.2;G.flash.value=s.flash||0;
 const nz=(a,b)=>(Math.sin(T*1.13+a)+Math.sin(T*1.91+b)*.6)*.008,kk=s.kick||[0,0],q=s.shake||0,sx=Math.sin(T*41)*q+kk[0],sy=Math.cos(T*53)*q+kk[1],D=Math.hypot(s.cam[0]-s.look[0],s.cam[2]-s.look[2])*.25+.5;
 cam.fov=s.fov||40;cam.position.set(s.cam[0]+nz(1,2)*D,s.cam[1]+nz(3,4)*D+sy,s.cam[2]);const lk=new THREE.Vector3(s.look[0]+nz(5,6)*D+sx,s.look[1]+nz(7,8)*D+sy*.4,s.look[2]);cam.up.set(Math.sin(T*.7)*.006+kk[0]*.3,1,0);cam.lookAt(lk);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 // set
 const solo=s.solo;camp.visible=!s.noCamp&&!solo&&(s.camp||s.campP!=null);camp.position.z=s.campP??0;
 for(const[k,o]of Object.entries(props)){const p=(s.props||{})[k];o.visible=!!p;if(p){o.position.set(...p.p);o.rotation.set(p.rx||0,p.r||0,p.rz||0);}}
 hideCards();const A=(s.act||[]);let fc=[lk.x,0,lk.z];if(A.length){fc=A[A.length-1].p;fc=[fc[0],0,fc[2]];}if(s.shc)fc=s.shc;const n={};for(const a of A){life(a,T);let id=a.id||a.k;if(n[id])id+=n[id]++;else n[id]=1;card(id,a,T,cam.position);}
 sun.target.position.set(...fc);const sd=cam.position.z<fc[2]&&!(s.look[2]<s.cam[2])?-1:1;sun.position.set(fc[0]+11,18,fc[2]+13*sd);sun.target.updateMatrixWorld();
 fireL.intensity=(s.fi||0)*(1+.18*Math.sin(T*27)+.1*Math.sin(T*41));fireL.position.set(...(s.fl||[0,2,0]));
 const em=s.emb;if(em)em.h=em.h||6;
 if(s.drops){const d=[];}
 buildFire(s,T);draw();return s;}
function caption(T){const c=tm.caps.find(c=>T>=c.s-.03&&T<c.e-.03);if(!c)return;const y=1362,p=clamp((T-c.s+.03)/.1);let fsz=68;g.font=fsz+'px Cap';let w=g.measureText(c.t).width;g.save();g.translate(W/2,y);const s=lerp(.9,1,1-(1-p)**2);g.scale(s,s);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.fillStyle='rgba(0,0,0,.45)';g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=14;g.shadowOffsetY=6;g.lineWidth=17;g.strokeStyle='#0d0a12';g.strokeText(c.t,0,0);g.shadowColor='transparent';g.fillStyle='#fff';g.fillText(c.t,0,0);g.restore();}
window.renderFrame=(f,q=.93)=>{const T=f/30;let i=SHOTS.length-1;while(i>0&&SHOTS[i].a>T+1e-6)i--;const s=SHOTS[i],x=s.x||0,k=x?clamp((T-s.a+1/30)/x):1;g.globalAlpha=1;if(k<1&&i>0){apply(SHOTS[i-1],T);g.drawImage(canvas,0,0);g.globalAlpha=k*k*(3-2*k);}apply(s,T);g.drawImage(canvas,0,0);g.globalAlpha=1;caption(T);return outC.toDataURL('image/jpeg',q);};
window.ready=1;
