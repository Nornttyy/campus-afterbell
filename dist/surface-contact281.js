import {InstancedBufferAttribute,InstancedMesh,Matrix4,PlaneGeometry,ShaderMaterial,Vector3,DynamicDrawUsage,MathUtils} from './vendor/three.module.js';
import {TEXTBOOK} from './study-book58.js?v=campus-281&rev=465';

// The offscreen colour buffer uses alpha below .94 for interior glass.
// Reserve a narrow band above it for opaque skin with its own local contact
// shading. No additional render target is needed.
export const SHADED_FACE_ALPHA=.96;

// Short-range contact is missing where the whole floor is already in the
// building's shadow. Use the same world-space footprint on both quality levels.
// One batch for the whole room, with no extra depth texture or per-frame rays.
export function createSurfaceContacts(seats,posts=0){
 // A prone student adds two planted palms and a torso to the normal
 // shoe pair. The two local palms share this same room draw call.
 const capacity=7*seats+4+posts;
 const geometry=new PlaneGeometry(2,2).rotateX(-Math.PI/2);
 const softness=new InstancedBufferAttribute(new Float32Array(capacity*2),2);
 geometry.setAttribute('falloff',softness.setUsage(DynamicDrawUsage));
 const material=new ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`attribute vec2 falloff;
   varying vec2 shape;
   varying vec2 coord;
   void main(){
    shape=falloff;coord=position.xz;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 coord;
   varying vec2 shape;
   void main(){
    vec2 d=abs(coord);
    float r=mix(dot(d,d),max(d.x,d.y),shape.y);
    float alpha=shape.x*(1.-smoothstep(.02+.64*shape.y,1.,r));
    if(shape.y>.8){
     // A flat cover meets the wood at the spine. The outer edges lift
     // towards the reader, casting a broader and softer shadow.
     float turn=smoothstep(.02,.92,d.x);
     vec2 margin=1.-smoothstep(vec2(.58,.77-.22*turn),vec2(1.),d);
     alpha=shape.x*margin.x*margin.y*mix(1.,.57,turn);
    }
    gl_FragColor=vec4(.014,.012,.009,alpha);
    #include <colorspace_fragment>
   }`
 });
 const mesh=new InstancedMesh(geometry,material,capacity);
 mesh.name='campus-surface-contacts';mesh.count=0;mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(DynamicDrawUsage);
 const matrix=new Matrix4(),scale=new Vector3(),foot=new Vector3(),toe=new Vector3();
 function add(x,y,z,yaw,w,d,shade,box=0){
  if(mesh.count>=capacity||shade<=.002)return;
  matrix.makeRotationY(yaw).scale(scale.set(w,1,d)).setPosition(x,y,z);
  softness.setXY(mesh.count,shade,box);mesh.setMatrixAt(mesh.count++,matrix);
 }
 function shoe(ankle,tip,floor,yaw,teacher,outdoor){
  if(!ankle)return;
  ankle.getWorldPosition(foot);
  if(tip){
   tip.getWorldPosition(toe);
   const dx=toe.x-foot.x,dz=toe.z-foot.z;
   if(dx*dx+dz*dz>.0001)yaw=Math.atan2(dx,dz);
   foot.lerp(toe,.54);
  }
  const air=Math.max(0,foot.y-floor-(teacher?.115:.09));
  const fade=1-MathUtils.smoothstep(air,.014,.33);
  const size=(teacher?1.1:1)+air*1.3;
  // The field shadow map spans the full track. Hold a slightly wider
  // contact under each grounded sole where its filtered shadow falls away.
  const pad=outdoor?size*1.13:size;
  add(foot.x,floor+(outdoor?.011:.005),foot.z,yaw,.147*pad,.216*pad,(outdoor?.62:.49)*fade);
 }
 function palm(wrist,floor,yaw,outdoor=false,local=false){
  if(!wrist?.visible||!Number.isFinite(floor))return;
  wrist.getWorldPosition(foot);
  const height=foot.y-floor;
  if(height<-.005)return;
  const lift=Math.max(0,height-(local?.047:.12));
  const fade=1-MathUtils.smoothstep(lift,0,.09),spread=1+lift*3;
  const reach=local?.044:.05;
  add(foot.x+Math.sin(yaw)*reach,floor+(outdoor?.011:.005),foot.z+Math.cos(yaw)*reach,
      yaw,.11*spread,.13*spread,.40*fade);
 }
 function actor(bones,floor,yaw,teacher=false,outdoor=false,prone=false){
  if(!bones||!Number.isFinite(floor))return;
  shoe(bones.LeftFoot,bones.LeftToeBase,floor,yaw,teacher,outdoor);
  shoe(bones.RightFoot,bones.RightToeBase,floor,yaw,teacher,outdoor);
  if(prone&&bones.Spine){
   palm(bones.LeftHand,floor,yaw,outdoor);
   palm(bones.RightHand,floor,yaw,outdoor);
   bones.Spine.getWorldPosition(foot);
   const shade=.44*(1-MathUtils.smoothstep(foot.y-floor,.22,.48));
   add(foot.x,floor+(outdoor?.011:.005),foot.z,yaw,.34,.50,shade);
  }
 }
 function desk(book,pen,penYaw=book.rotation.y){
  const yaw=book.rotation.y,s=Math.sin(yaw),c=Math.cos(yaw);
  const top=(book.userData.floorY||0)+.876,unit=book.userData.unit??1;
  if(book.visible){
   const reach=.5*TEXTBOOK.leafHeight*Math.sin(book.rotation.x);
   const z=(reach+.003)*unit;
   add(book.position.x+s*z,top,book.position.z+c*z,yaw,(TEXTBOOK.leafWidth+.076)*unit,(reach+.056)*unit,.57,.95);
  }
  if(pen?.visible){
   pen.getWorldPosition(foot);
   add(foot.x,top,foot.z,penYaw,.119*unit,.024*unit,.47,.28);
  }
 }
 function post({x,y,z}){
  add(x,y+.005,z,0,.19,.19,.42);
 }
 return {mesh,actor,palm,desk,post,begin(){mesh.count=0;},end(){
  mesh.visible=mesh.count>0;
  if(mesh.visible){mesh.instanceMatrix.needsUpdate=true;softness.needsUpdate=true;}
 }};
}
