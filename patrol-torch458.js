import * as T from './vendor/three.module.js';
import {handFrame} from './hand-motion.js?v=campus-337&rev=444';

// The full teacher mesh has different rest axes and a broader palm than
// the viewmodel. These are local joint rotations for its 63 mm grip.
const fingers={
 Thumb1:[-0.2110897,-0.3086085,-0.7299638,0.5721493],
 Thumb2:[-0.2083261,-0.0952489,-0.0446623,0.9723853],
 Thumb3:[0.0162448,0.036038,0.0365162,0.9985509],
 Index1:[-0.0196012,0.1553004,-0.145525,0.9768931],
 Index2:[-0.6981448,-0.2312844,-0.1383476,0.6632959],
 Index3:[-0.0162688,0.0024537,0.0011565,0.999864],
 Middle1:[-0.0918887,0.010841,0.0354004,0.9950808],
 Middle2:[-0.4381748,-0.0597011,-0.0322588,0.8963248],
 Middle3:[0.0876298,0.0317454,0.0184809,0.9954756],
 Pinky1:[-0.3676293,-0.0360774,0.0354479,0.9285961],
 Pinky2:[-0.1350862,0.0112155,-0.0067565,0.9907474],
 Pinky3:[-0.1382692,-0.0212488,-0.0077162,0.9901367]
};
const v=()=>new T.Vector3(),q=()=>new T.Quaternion(),up=new T.Vector3(0,1,0);
const mount=new T.Quaternion().setFromUnitVectors(up,new T.Vector3(1,.03818,-.15402).normalize());
export function createPatrolTorch(group,bones,anchor,place,save){
 const tube=new T.Group();tube.name='teacher-patrol-torch';anchor.add(tube);
 tube.position.set(0,.08514,-.09239);tube.quaternion.copy(mount);tube.visible=false;
 const housing=new T.MeshStandardMaterial({color:'#303032',roughness:.58});
 const ring=new T.MeshStandardMaterial({color:'#982329'});
 const lens=new T.MeshStandardMaterial({color:'#c6cece',roughness:.45});
 const geo=new T.CylinderGeometry(1,1,1,12);
 function part(material,r,y,h){
  const o=new T.Mesh(geo,material);o.position.y=y;o.scale.set(r,h,r);tube.add(o);
 }
 part(housing,.0313,0,.26);
 part(housing,.046,.145,.039);
 part(lens,.039,.165,.007);
 part(ring,.034,-.110,.008);
 const joints=Object.entries(fingers).map(([name,values])=>[bones['LeftHand'+name],q().fromArray(values).normalize()]);
 const wrist=bones.LeftHand,arm=bones.LeftArm,elbow=bones.LeftForeArm;
 const shoulder=v(),goal=v(),pole=v(),forward=v(),x=v(),z=v(),R=q(),P=q(),F=q(),M=new T.Matrix4(),inv=mount.clone().invert();
 const result=[arm,elbow,wrist].map(b=>[b,q()]);
 let progress=0;
 return (on,yaw,pitch,dt,reset)=>{
  if(on==null){tube.visible=false;progress=0;return;}
  tube.visible=true;
  lens.emissive.setHex(on?0xffefc4:0);
  for(const [b,rot]of joints){save(b);b.quaternion.copy(rot);}
  // With no light the closed fingers simply ride the existing wrist.
  progress=reset?Number(on):T.MathUtils.clamp(progress+(on?1:-1)*dt/.19,0,1);
  if(!progress)return;
  const blend=T.MathUtils.smoothstep(progress,0,1);
  for(const [b,r]of result)r.copy(b.quaternion);
  group.getWorldQuaternion(R);
  arm.getWorldPosition(shoulder);
  goal.set(.07,.135,.467).applyEuler(new T.Euler(T.MathUtils.clamp(pitch,-.91,1.23)*.74,yaw,0,'YXZ')).applyQuaternion(R).add(shoulder);
  pole.set(.32,-.36,.08).applyQuaternion(R).add(shoulder);
  place(arm,elbow,wrist,goal,pole);
  const aim=q().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ')).premultiply(R);
  forward.set(0,0,1).applyQuaternion(aim);
  z.set(-.78,-.63,0).normalize().applyQuaternion(aim);
  x.crossVectors(forward,z).normalize();
  const desired=R.setFromRotationMatrix(M.makeBasis(x,forward,z)).multiply(inv);
  const frame=handFrame(bones,'Left');
  F.setFromRotationMatrix(M.makeBasis(frame.across,frame.along,frame.normal));
  const correction=desired.multiply(F.invert());
  wrist.parent.getWorldQuaternion(P);
  wrist.quaternion.premultiply(P.clone().invert().multiply(correction).multiply(P));
  if(blend<1)for(const [b,r]of result)b.quaternion.slerp(r,1-blend);
 };
}
