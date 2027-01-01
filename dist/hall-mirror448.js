import * as T from './vendor/three.module.js';
import {HALL_MIRROR,HALL_MIRROR_SILL} from './toilet-layout70.js?v=campus-299&rev=448';
import {createSmokeEffects} from './smoke-effects.js?v=campus-294&rev=424';

// Facing the locker wall, the order is basin, water notice, then the rail.
// The three sections of the frame share a single plane and a single reflection.
function buildFrame({fixed,box,steel,edge,shadow,own,render}){
 const {x,y,z,width:w,height:h}=HALL_MIRROR;
 const frame=new T.Group();frame.name='washroom-mirror-frame';
 frame.position.set(x,y,z);fixed.add(frame);
 // Recessed backing, folded channels and the narrow inner lip. All of the
 // hardware stays in the wall margin and goes through the static batch.
 const bar=(finish,px,py,pz,sx,sy,sz)=>box(finish,[px,py,pz],[sx,sy,sz],null,frame);
 bar(edge,.024,0,0,.04,h+.088,w+.09);
 for(const side of [-1,1]){
  bar(steel,-.005,side*(h/2+.018),0,.048,.052,w+.08);
  bar(shadow,-.015,side*(h/2-.009),0,.012,.009,w-.02);
  bar(steel,-.008,0,side*(w/2+.017),.052,h,.051);
  bar(shadow,-.012,0,side*(w/2-.012),.012,h,.009);
  bar(edge,-.008,0,side*w/6,.023,h,.035);
  bar(steel,-.022,0,side*w/6,.018,h,.024);
 }
 const s=HALL_MIRROR_SILL;
 const sill=bar(steel,(s.maxX+s.minX)/2-x,(s.maxY+s.minY)/2-y,0,s.maxX-s.minX,s.maxY-s.minY,s.maxZ-s.minZ);
 sill.name=s.id;
 bar(shadow,s.minX-x+.018,s.minY-y-.009,0,.034,.018,s.maxZ-s.minZ-.012);
 // Folded shelf brackets below the outer jambs and the two mullions.
 const back=s.maxX-x-.041,top=s.minY-y,span=back-(s.minX-x+.092);
 for(const dz of [-w/2+.065,-w/6,w/6,w/2-.065]){
  bar(shadow,back,top-.17,dz,.045,.34,.055);
  bar(steel,back-span/2,top-.017,dz,span,.034,.05);
  bar(steel,back-span/2,top-.165,dz,Math.hypot(span,.286),.024,.03).rotation.z=-Math.atan2(.286,span);
 }
 // A bent tube returns to the wall beside the notice. No floating ends.
 const railY=h/2-.315,left=-w/2-.116,right=w/2+.085,end=.59-y,r=.10;
 const path=new T.CurvePath(),point=(a,b)=>new T.Vector3(-.076,a,b);
 path.add(new T.LineCurve3(point(end,left),point(railY-r,left)));
 path.add(new T.QuadraticBezierCurve3(point(railY-r,left),point(railY,left),point(railY,left+r)));
 path.add(new T.LineCurve3(point(railY,left+r),point(railY,right)));
 const tube=render(own(new T.TubeGeometry(path,96,.022,10,false)),steel,[0,0,0],frame);
 tube.name='washroom-mirror-rail';
 for(const [a,b] of [[end,left],[railY,left+r+.016],[railY,-w/6],[railY,w/6],[railY,right-.018]]){
  bar(shadow,-.014,a,b,.114,.062,.048);
  bar(steel,-.082,a,b,.056,.07,.068);
  if(a===end||b>right-.03)bar(edge,.035,a,b,.018,.103,.095);
 }
}

export function createHallMirror(tools){
 buildFrame(tools);
 const {x,y,z,width:w,height:h}=HALL_MIRROR;
 const geometry=new T.PlaneGeometry(w,h),uv=geometry.attributes.uv;
 // The reflected camera looks down -X. Its right vector is -Z, whereas
 // this wall's right vector viewed from the corridor is +Z.
 for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
 const material=new T.MeshBasicMaterial({color:0xd6e8e5,fog:false});
 const glass=new T.Mesh(geometry,material);
 glass.name='washroom-hall-mirror';glass.position.set(x,y,z);glass.rotation.y=-Math.PI/2;
 tools.group.add(glass);
 const area=new T.Box3(new T.Vector3(x,y-h/2,z-w/2),new T.Vector3(x,y+h/2,z+w/2));
 const ray=new T.Vector3(),extents=new T.Box3(),crop=new T.Vector4();
 const eye=new T.Vector3(),view=new T.PerspectiveCamera(),matrix=new T.Matrix4(),frustum=new T.Frustum();
 view.name='washroom-reflected-view';view.rotation.y=Math.PI/2;
 const hiddenLabels=[];
 let target=null,pass=null,last=-Infinity,pending=false,disposed=false;
 function prepare(camera,now,mobile=false){
  pending=false;
  if(disposed||!tools.group.visible||!glass.visible)return false;
  camera.updateMatrixWorld();
  eye.setFromMatrixPosition(camera.matrixWorld);
  const d=x-eye.x;
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  if(d<.025||!frustum.intersectsBox(area)){last=-Infinity;return false;}
  const gap=area.distanceToPoint(eye);
  const period=gap>7?100:gap>4?55:mobile?32:15;
  if(now>=last&&now-last<period)return false;
  // Project *through the pane*, not through the player's FOV. The near
  // plane is the glass itself, so the wall behind it cannot cover the image.
  // At arm's length most of the mirror extends beyond the screen. Bound
  // the four corner rays on the wall and spend the same pixels on the
  // visible patch. Keep the full pane for grazing angles and distant views.
  extents.copy(area);
  if(d<2.7){
   extents.makeEmpty();
   for(let i=0;i<4;i++){
    ray.set(i&1?1:-1,i&2?1:-1,0).unproject(camera).sub(eye);
    if(ray.x<=.001){extents.copy(area);break;}
    extents.expandByPoint(ray.multiplyScalar(d/ray.x).add(eye));
   }
   extents.expandByScalar(.095).intersect(area);
   if(extents.isEmpty()){last=-Infinity;return false;}
  }
  const {min,max}=extents,spanZ=max.z-min.z,spanY=max.y-min.y;
  if(spanZ<.001||spanY<.001)return false;
  crop.set(w/spanZ,h/spanY,(max.z-area.max.z)/spanZ,(area.min.y-min.y)/spanY);
  view.position.set(x+d,eye.y,eye.z);
  view.near=d+.002;view.far=camera.far;
  const k=view.near/d;
  view.projectionMatrix.makePerspective((eye.z-max.z)*k,(eye.z-min.z)*k,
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
   const width=mobile?512:896,height=Math.round(width*h/w);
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
   // reflection when a teammate stands between the player and the window.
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
