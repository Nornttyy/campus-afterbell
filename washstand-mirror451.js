import * as T from './vendor/three.module.js';
import {WASHSTAND_MIRROR} from './toilet-layout70.js?v=campus-299&rev=452';
import {createSmokeEffects} from './smoke-effects.js?v=campus-294&rev=463';

// Local X runs along the corridor, Y up the pane, Z out towards the viewer.
// Use this same transform for the glazing, frame and virtual camera.
const {x,y,z,width:w,height:h,tilt,rim}=WASHSTAND_MIRROR;
const basis=new T.Matrix4().makeBasis(new T.Vector3(0,0,1),
 new T.Vector3(Math.sin(tilt),Math.cos(tilt),0),new T.Vector3(-Math.cos(tilt),Math.sin(tilt),0));

function buildFrame({fixed,box,steel,edge,shadow}){
 const frame=new T.Group();
 frame.name='washstand-mirror-frame';
 frame.position.set(x,y,z);frame.quaternion.setFromRotationMatrix(basis);
 fixed.add(frame);
 const bar=(mat,px,py,pz,sx,sy,sz)=>box(mat,[px,py,pz],[sx,sy,sz],null,frame);
 // Rebate the back panel into the metal rim. Its outside edges used to
 // occupy both tall side faces, producing stripes at a grazing angle.
 bar(shadow,0,0,-.017,w,h,.026);
 for(const sign of [-1,1]){
  bar(steel,0,sign*(h+rim)/2,-.006,w+2*rim,rim,.04);
  bar(steel,sign*(w+rim)/2,0,-.006,rim,h,.04);
  bar(edge,0,sign*(h-.006)/2,.003,w,.008,.007);
  bar(edge,sign*(w-.006)/2,0,.003,.008,h-.012,.007);
  // Rubber pads at both points of support. Keep the soles flat on the floor.
  const side=sign*(w/2-.015);
  bar(edge,side,h/2-.021,-.0448,.054,.07,.0296);
  const foot=box(edge,[x-(y-.02)*Math.tan(tilt),.02,z+side],[.066,.04,.06],null,fixed);
  foot.name='washstand-mirror-foot';
 }
 return frame;
}

export function createWashstandMirror(tools){
 const frame=buildFrame(tools);
 const geometry=new T.PlaneGeometry(w,h),uv=geometry.attributes.uv;
 // The reflected camera's horizontal axis runs opposite the pane's.
 for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
 const material=new T.MeshBasicMaterial({color:0xe9f4f2,fog:false});
 const glass=new T.Mesh(geometry,material);
 glass.name='washstand-mirror';
 glass.position.copy(frame.position);glass.quaternion.copy(frame.quaternion);
 tools.group.add(glass);
 const area=new T.Box3(),inverse=new T.Matrix4(),eye=new T.Vector3(),ray=new T.Vector3();
 const full=new T.Box2(new T.Vector2(-w/2,-h/2),new T.Vector2(w/2,h/2));
 const extents=new T.Box2(),crop=new T.Vector4();
 const view=new T.PerspectiveCamera(),matrix=new T.Matrix4(),frustum=new T.Frustum();
 const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
 view.name='washroom-reflected-view';
 const hiddenLabels=[];
 let target=null,pass=null,last=-Infinity,pending=false,disposed=false;
 function prepare(camera,now,mobile=false){
  pending=false;
  if(disposed||!tools.group.visible||!glass.visible)return false;
  camera.updateMatrixWorld();
  glass.updateWorldMatrix(true,false);
  inverse.copy(glass.matrixWorld).invert();
  eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
  const d=eye.z;
  if(d<.025||d>=camera.far-.002){last=-Infinity;return false;}
  area.setFromObject(glass,true);
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  if(!frustum.intersectsBox(area)){last=-Infinity;return false;}
  const gap=eye.length();
  const period=gap>7?100:gap>4?55:mobile?32:15;
  if(now>=last&&now-last<period)return false;
  // At arm's length spend the pixels on the visible patch. Compute every
  // intersection in the pane's coordinates, including the tilt.
  extents.copy(full);
  if(d<2.7){
   extents.makeEmpty();
   for(let i=0;i<4;i++){
    ray.set(i&1?1:-1,i&2?1:-1,0).unproject(camera).applyMatrix4(inverse).sub(eye);
    if(ray.z>=-.001){extents.copy(full);break;}
    extents.expandByPoint(ray.multiplyScalar(-d/ray.z).add(eye));
   }
   extents.expandByScalar(.095).intersect(full);
   if(extents.isEmpty()){last=-Infinity;return false;}
  }
  const {min,max}=extents,sx=max.x-min.x,sy=max.y-min.y;
  if(sx<.001||sy<.001)return false;
  crop.set(w/sx,h/sy,(max.x-full.max.x)/sx,(full.min.y-min.y)/sy);
  // Reflect the eye through the tilted plane and use the glazing itself
  // as the near clipping plane, so neither backing nor wall is reflected.
  view.position.set(eye.x,eye.y,-d).applyMatrix4(glass.matrixWorld);
  view.quaternion.setFromRotationMatrix(glass.matrixWorld).multiply(turn);
  view.near=d+.002;view.far=camera.far;
  const k=view.near/d;
  view.projectionMatrix.makePerspective((eye.x-max.x)*k,(eye.x-min.x)*k,
   (max.y-eye.y)*k,(min.y-eye.y)*k,view.near,view.far);
  view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
  view.updateMatrixWorld();
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
  last=now;pending=true;return true;
 }
 function render(renderer,scene,camera,body,{mobile=false,glassInView,smokes,beams}={}){
  if(!pending||disposed)return;
  pending=false;
  if(!target){
   // Allow for the cropped view when the player is close to the mirror.
   const height=mobile?640:1024,width=mobile?192:320;
   const type=renderer.extensions?.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType;
   target=new T.WebGLRenderTarget(width,height,{type,depthBuffer:true});
   target.texture.name='washroom-reflection';
   material.map=target.texture;material.needsUpdate=true;
   pass=createSmokeEffects(renderer,{width,height,samples:0,glassInView});
  }
  target.texture.repeat.set(crop.x,crop.y);
  target.texture.offset.set(crop.z,crop.w);
  const old=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel();
  const {autoClear,xr,shadowMap}=renderer,wasXR=xr.enabled,auto=shadowMap.autoUpdate,dirty=shadowMap.needsUpdate;
  const wasCamera=camera.visible,wasBody=body?.visible;
  try{
   // The local pose was sampled together with the other pupils. Reveal it
   // only for this pass. Never render camera overlays or first-person hands.
   glass.visible=false;camera.visible=false;if(body)body.visible=true;
   // Nicknames are view-facing UI. A reversed duplicate would cover the
   // reflection when a teammate stands between the player and the glass.
   for(const o of scene.children)if(o.visible&&o.isSprite&&o.name==='teammate-name'){
    o.visible=false;hiddenLabels.push(o);
   }
   xr.enabled=false;renderer.autoClear=true;
   shadowMap.autoUpdate=false;shadowMap.needsUpdate=false;
   renderer.setRenderTarget(target);
   pass.update(smokes||[]);pass.render(scene,view,'low',beams);
  }finally{
   for(const label of hiddenLabels)label.visible=true;
   hiddenLabels.length=0;
   if(body)body.visible=wasBody;
   glass.visible=true;camera.visible=wasCamera;
   renderer.setRenderTarget(old,face,mip);
   renderer.autoClear=autoClear;xr.enabled=wasXR;
   shadowMap.autoUpdate=auto;shadowMap.needsUpdate=dirty;
  }
 }
 return {prepare,render,intersectsSphere:sphere=>pending&&frustum.intersectsSphere(sphere),
  dispose(){
   if(disposed)return;
   disposed=true;pending=false;
   glass.removeFromParent();geometry.dispose();material.dispose();target?.dispose();pass?.dispose();
  }
 };
}
