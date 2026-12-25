import * as THREE from 'three';import {renderer,cam,scene,present,beginCards,endCards,W,H} from './engine.js';import {G,BS,bolt,updateBridge,sky} from './world.js';import {SHOTS,hideSign,END} from './story.js';import {lerp,clamp,ss} from './util.js';
const words=await(await fetch('words.json')).json();await document.fonts.load('40px Cap');await document.fonts.load('40px Slab');
const cv=document.createElement('canvas');cv.width=W;cv.height=H;document.body.append(cv);const g=cv.getContext('2d');g.imageSmoothingQuality='high';
function setState(S,t){BS.t=t;BS.amp=S.amp?S.amp(t):0;BS.col=S.col?S.col(t):0;BS.tip=S.tip?S.tip(t):0;BS.stay=0;BS.colT=0}
function setCam(S,t){const c=S.cam(t);const n=.012;cam.fov=c[7];cam.updateProjectionMatrix();cam.position.set(c[1]+Math.sin(t*1.9)*n,c[2]+Math.sin(t*2.3+1)*n,c[3]);cam.up.set(0,1,0);cam.lookAt(c[4],c[5],c[6]);if(c[8])cam.rotateZ(c[8]);cam.updateMatrixWorld()}
function shot(S,t){for(const k in G)if(G[k]?.isGroup&&['valley','parade','park'].includes(k))G[k].visible=k==S.set;hideSign();setState(S,t);
 const pt=Math.max(S.s-.2,t-.6/30);setCam(S,pt);const prev=new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);setState(S,t);setCam(S,t);sky.position.copy(cam.position);sky.rotation.y=t*.004+(S.set=='park'?1.2:S.set=='parade'?2.6:.35);
 beginCards();BS.stay=0;S.draw(t);endCards();
 let fl=0;if(S.flash)fl=Math.max(0,1-(t-S.s)/.2)*.9;if(S.flashAt&&t>=S.flashAt)fl=Math.max(fl,(1-(t-S.flashAt)/.16)*.75);
 present({focus:S.focus,dof:S.dof||0,prevVP:prev,flash:clamp(fl)})}
function caption(t){const c=words.caps.find(c=>t>=c.s-.02&&t<c.e-.02);if(!c)return;const k=W/720,a=clamp((t-c.s+.05)/.1);const s=lerp(.86,1,1-(1-a)**2);g.save();g.translate(W/2,H*.703);g.scale(s,s);g.font=`${46*k}px Cap`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.fillStyle='rgba(0,0,0,.35)';g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=13*k;g.strokeText(c.t,0,4*k);g.strokeStyle='#0b0912';g.lineWidth=12*k;g.strokeText(c.t,0,0);g.fillStyle='#fff';g.fillText(c.t,0,0);g.restore()}
window.frame=(f,q=.95)=>{const t=f/30;let i=SHOTS.findIndex(s=>t>=s.s&&t<s.e);const S=SHOTS[i],N=SHOTS[i+1];g.globalAlpha=1;shot(S,t);g.drawImage(renderer.domElement,0,0);
 if(N&&N.xf&&t>N.s-N.xf){shot(N,t);g.globalAlpha=ss(N.s-N.xf,N.s,t);g.drawImage(renderer.domElement,0,0);g.globalAlpha=1}
 caption(t);return cv.toDataURL('image/jpeg',q)};
window.N=Math.round(END*30);window.ready=true;
