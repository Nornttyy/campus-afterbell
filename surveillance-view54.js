import * as THREE from './vendor/three.module.js';
import {createCameraFixtures} from './camera-trap-view271.js?v=campus-334&rev=464';
import {createSmokeEffects} from './smoke-effects.js?v=campus-294&rev=464';

export function createSurveillanceView(scene,renderer,{beforeRender=null,glassInView=null,layout=null,torch=null}={}){
 const fixtures=createCameraFixtures(scene,layout);
 const width=384,height=216,target=new THREE.WebGLRenderTarget(width,height,{depthBuffer:false}),linear=new THREE.WebGLRenderTarget(width,height,{type:THREE.HalfFloatType,depthBuffer:true}),camera=new THREE.PerspectiveCamera(79,width/height,.1,55),pixels=new Uint8Array(width*height*4),view=document.createElement('aside');
 const monitorSmoke=createSmokeEffects(renderer,{width,height,samples:0,glassInView}),frustum=new THREE.Frustum(),projectionView=new THREE.Matrix4(),outputScene=new THREE.Scene(),outputCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 // Render targets contain linear HDR values. Canvas pixels need the same
 // Neutral tone curve and sRGB encoding as the game's main framebuffer.
 const outputMaterial=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{image:{value:linear.texture},exposure:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D image;uniform float exposure;varying vec2 v;
 vec3 neutral(vec3 c){c*=exposure;float x=min(c.r,min(c.g,c.b));c-=x<.08?x-6.25*x*x:.04;float peak=max(c.r,max(c.g,c.b));if(peak<.76)return c;float d=.24;float next=1.-d*d/(peak+d-.76);c*=next/peak;float g=1.-1./(.15*(peak-next)+1.);return mix(c,vec3(next),g);}
 vec3 encode(vec3 c){c=max(c,vec3(0.));return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));}
 void main(){gl_FragColor=vec4(encode(neutral(texture2D(image,v).rgb)),1.);}`});
 const outputQuad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),outputMaterial);outputScene.add(outputQuad);
 view.id='surveillance-feed';view.setAttribute('aria-label','监控画面');view.hidden=true;view.style.cssText='position:fixed;right:2vw;bottom:4vh;width:min(384px,40vw);z-index:12;background:#182629;border:3px solid #eef0df;border-radius:5px;box-shadow:0 5px 20px #0005;color:#fff9df;font:16px sans-serif;pointer-events:none';
 const picture=document.createElement('canvas');picture.width=384;picture.height=216;picture.style.cssText='width:100%;display:block';const label=document.createElement('div');label.style.cssText='padding:5px 9px';view.append(picture,label);document.body.append(view);
 const context=picture.getContext('2d'),image=context.createImageData(width,height);let state=null,last=-Infinity,pending=null,disposed=false;
 const cooldownLabel=document.createElement('div');cooldownLabel.id='surveillance-countdown';cooldownLabel.hidden=true;cooldownLabel.style.cssText='position:fixed;right:2vw;top:18vh;z-index:10;color:#fffce9;text-shadow:0 1px 3px #24353a;font:16px sans-serif;pointer-events:none';document.body.append(cooldownLabel);
 const update=s=>{
  state=s;fixtures.update(s);
  const live=s?.status==='playing'&&s.stage==='class',info=s?.surveillance;
  view.hidden=!(live&&!s.paused&&s.role==='teacher'&&info?.viewing&&info.devices.some(d=>d.id===info.viewing));if(view.hidden)pending=null;
  cooldownLabel.hidden=!(live&&!s.paused&&s.role==='teacher'&&info?.charges>0&&info.remaining>0);
  cooldownLabel.textContent=cooldownLabel.hidden?'':'可布置陷阱 ×'+info.charges;
 };
 // Called before the main actor update, once per frame. Only the eight feed
 // frames each second extend the actor visibility set; no second pose update.
 function prepare(s,now){
  update(s);pending=null;if(disposed||view.hidden||now-last<125)return;
  const record=fixtures.records.find(r=>r.mount.id===state.surveillance.viewing);if(!record)return;
  const eye=record.optics;camera.position.set(eye.x,eye.y,eye.z);camera.lookAt(eye.x+eye.dx,eye.y+eye.dy,eye.z+eye.dz);camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(projectionView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));pending=record;
 }
 function render(now){
  if(disposed||view.hidden||now-last<125)return;if(!pending)prepare(state,now);const m=pending;if(!m)return;pending=null;last=now;
  const old=renderer.getRenderTarget(),face=renderer.getActiveCubeFace?.()||0,mip=renderer.getActiveMipmapLevel?.()||0,oldAuto=renderer.autoClear,oldXR=renderer.xr.enabled,was=m.device.visible,beamWas=m.cone.visible;let cleanup;
  try{
   cleanup=beforeRender?.();m.device.visible=false;m.cone.visible=false;renderer.xr.enabled=false;renderer.autoClear=true;
   // setRenderTarget applies its own physical viewport and scissor. Calling
   // setViewport here would multiply 384×216 by the main renderer's DPR.
   monitorSmoke.update(state.smokes||[],state,torch?.(),layout?.());renderer.setRenderTarget(linear);monitorSmoke.render(scene,camera,'low',fixtures.beams);
   outputMaterial.uniforms.exposure.value=renderer.toneMappingExposure??1;renderer.setRenderTarget(target);renderer.render(outputScene,outputCamera);renderer.readRenderTargetPixels(target,0,0,width,height,pixels);
   for(let y=0;y<height;y++)image.data.set(pixels.subarray((height-1-y)*width*4,(height-y)*width*4),y*width*4);
   context.putImageData(image,0,0);label.textContent=('监控 '+(fixtures.records.indexOf(m)+1))+'   Q 关闭';
  }finally{cleanup?.();m.device.visible=was;m.cone.visible=beamWas;renderer.setRenderTarget(old,face,mip);renderer.autoClear=oldAuto;renderer.xr.enabled=oldXR;}
 }
 return{update,prepare,render,beams:fixtures.beams,intersectsSphere:sphere=>Boolean(pending&&frustum.intersectsSphere(sphere)),targets:(snapshot=state)=>fixtures.records.filter(r=>r.panel.visible).flatMap(r=>[r.panel,r.device].map(object=>({object,id:r.mount.id,installed:Boolean(snapshot?.surveillance?.devices.some(m=>m.id===r.mount.id)),ready:Boolean(snapshot?.surveillance?.available)}))),dispose(){if(disposed)return;disposed=true;pending=null;view.remove();cooldownLabel.remove();fixtures.dispose();monitorSmoke.dispose();linear.dispose();target.dispose();outputQuad.geometry.dispose();outputMaterial.dispose();}};
}
