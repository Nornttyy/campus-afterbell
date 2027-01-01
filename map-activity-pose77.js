import * as T from './vendor/three.module.js';
import {barById,toiletBowl} from './map-activities77.js?v=campus-334&rev=446';
import {createFingerRig,handFrame} from './hand-motion.js?v=campus-337&rev=444';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
// A held plunger uses the same shaft and two wrist contacts as a working
// plunger. Only the working tool is anchored to the bowl and pumps vertically.
export function plungerPose(actor,carrying=actor?.carrying&&actor.heldAction==='plunger'){
 if(actor?.mapActivity?.kind==='plunge')return actor.mapActivity;
 if(!actor||!carrying||actor.caught||actor.captivity&&actor.captivity!=='free')return null;
 const yaw=actor.yaw||0,reach=.43;
 return {kind:'carry-plunger',age:0,bodyYaw:yaw,bowl:{x:actor.x+reach*Math.sin(yaw),z:actor.z+reach*Math.cos(yaw)},
  lift:(actor.supportHeight||0)+(actor.jumpHeight||0)+(actor.crouched?-.40:actor.seated?-.13:0)+.12};
}
export function plungerOrigin(a){
 const b=a.bowl||toiletBowl(a.id,a.map);if(!b)return null;
 const yaw=a.bodyYaw??0;
 return V(b.x+.05*Math.sin(yaw),.22+(a.lift||0)+(a.kind==='plunge'?.065*Math.sin(a.age*Math.PI*4):0),b.z+.05*Math.cos(yaw));
}
export function broomFrame(a){
 const yaw=a.bodyYaw||0,forward=V(Math.sin(yaw),0,Math.cos(yaw)),across=V(Math.cos(yaw),0,-Math.sin(yaw));
 const at=V(a.x,a.base||0,a.z),sweep=a.target!=null;
 let origin,axis;
 if(sweep){
  origin=V(a.target.x,.025,a.target.z).addScaledVector(across,.06+.10*Math.sin(a.age*5.6));
  const grip=at.clone().addScaledVector(forward,.41).addScaledVector(across,-.35);grip.y+=1.04;
  axis=grip.sub(origin).normalize();
  // The ends of the broom span 56 cm. Keep that whole edge level. The
  // lower lip is offset by the tilted half-depth of the actual bristles.
  origin.y=.062*Math.hypot(axis.x,axis.z);
 }else{
  // In the reference the bristles point up while the pupil carries the broom.
  origin=at.clone().addScaledVector(forward,.52).addScaledVector(across,a.occupied?.37:.20);origin.y+=a.occupied?.47:1.45;
  axis=V(0,-1,0).addScaledVector(across,-.24).addScaledVector(forward,-.20).normalize();
 }
 const blade=sweep&&Math.hypot(axis.x,axis.z)>1e-6?V(axis.z,0,-axis.x):across;
 const x=blade.addScaledVector(axis,-blade.dot(axis)).normalize();
 const rotation=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,axis,x.clone().cross(axis)));
 return {origin,rotation,axis};
}
// Keep the knuckle row parallel to the actual shaft, even on a diagonal stroke.
export function broomPalm(activity,side){
 const {axis}=broomFrame(activity),sign=side==='Left'?1:-1,yaw=activity.bodyYaw||0;
 const back=V(sign*Math.cos(yaw),.12,-sign*Math.sin(yaw));
 back.addScaledVector(axis,-back.dot(axis)).normalize();
 const along=axis.clone().cross(back).multiplyScalar(sign).normalize();
 return {along,back};
}
export function shaftContact(bones,side){
 const knuckle=bones[side+'HandMiddle1'],tip=bones[side+'HandMiddle3'],thumb=bones[side+'HandThumb3'];
 if(!knuckle||!tip||!thumb)return bones[side+'Hand'].getWorldPosition(V());
 return knuckle.getWorldPosition(V()).lerp(tip.getWorldPosition(V()),.48).lerp(thumb.getWorldPosition(V()),.32);
}
export function activityHandTargets(activity){
 if(!activity)return null;
 if(activity.kind==='broom'){
  if(activity.occupied)return null;
  const {origin,axis}=broomFrame(activity);
  const left=origin.clone().addScaledVector(axis,activity.target?.51:.62);
  return activity.target?{Left:left,Right:origin.clone().addScaledVector(axis,.93)}:{Left:left};
 }
 if(activity.kind==='hang'){const b=barById(activity.id);return b?{Left:V(b.x-.025,b.height-.115,b.z-.23),Right:V(b.x-.025,b.height-.115,b.z+.23)}:null;}
 const origin=plungerOrigin(activity);if(!origin)return null;
 const yaw=activity.bodyYaw||0,side=V(Math.cos(yaw),0,-Math.sin(yaw));
 return {Left:origin.clone().addScaledVector(side,-.035).add(V(0,.64,0)),Right:origin.clone().addScaledVector(side,.035).add(V(0,.535,0))};
}
function frameQuaternion(along,dorsal){const y=along.clone().normalize(),z=dorsal.clone().addScaledVector(y,-dorsal.dot(y)).normalize(),x=V().crossVectors(y,z);return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));}
export function createMapActivityPose(group,bones){
 const saved=new Map(),positions=new Map(),rigs=Object.fromEntries(['Left','Right'].map(s=>[s,createFingerRig(group,bones,s)]));
 const save=b=>{if(b&&!saved.has(b))saved.set(b,b.quaternion.clone());};
 function aim(b,child,target){if(!b||!child)return;const from=b.getWorldPosition(V()),a=child.getWorldPosition(V()).sub(from).normalize(),delta=Q().setFromUnitVectors(a,target.clone().sub(from).normalize()),parent=b.parent.getWorldQuaternion(Q());save(b);b.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent));group.updateMatrixWorld(true);}
 function reach(side,target,lever=null){
  const arm=bones[side+'Arm'],fore=bones[side+'ForeArm'],hand=bones[side+'Hand'];if(!arm||!fore||!hand)return;
  const origin=arm.getWorldPosition(V()),span=origin.distanceTo(fore.getWorldPosition(V()))+fore.getWorldPosition(V()).distanceTo(hand.getWorldPosition(V())),reachScale=lever?1:T.MathUtils.clamp(origin.distanceTo(target)/Math.max(.01,span)+.025,1,2.3);
  for(const bone of [fore,hand]){if(!positions.has(bone))positions.set(bone,bone.position.clone());bone.position.multiplyScalar(reachScale);}group.updateMatrixWorld(true);
  const root=arm.getWorldPosition(V()),mid=fore.getWorldPosition(V()),end=hand.getWorldPosition(V()),upper=root.distanceTo(mid),lower=mid.distanceTo(end),dir=target.clone().sub(root),d=T.MathUtils.clamp(dir.length(),Math.abs(upper-lower)+.001,upper+lower-.001);dir.normalize();
  const pole=lever?lever.pole:V(side==='Left'?-.6:.6,0,-1).applyQuaternion(group.getWorldQuaternion(Q()));pole.addScaledVector(dir,-pole.dot(dir)).normalize();const along=(upper*upper+d*d-lower*lower)/(2*d),rise=Math.sqrt(Math.max(0,upper*upper-along*along));
  aim(arm,fore,root.clone().addScaledVector(dir,along).addScaledVector(pole,rise));aim(fore,hand,root.addScaledVector(dir,d));
 }
 return{restore(){for(const[b,q]of saved)b.quaternion.copy(q);saved.clear();for(const[b,p]of positions)b.position.copy(p);positions.clear();},apply(activity){
  const lever=activity?.kind==='tongs',shaft=activity?.kind==='broom';
  const targets=lever?activity.targets:activityHandTargets(activity);if(!targets)return;
  group.updateMatrixWorld(true);
  if(activity.kind==='broom'&&activity.target&&bones.Spine){save(bones.Spine);bones.Spine.rotateX(.15);group.updateMatrixWorld(true);}
  for(const side of Object.keys(targets)){
   const hand=bones[side+'Hand'];
   if(lever){
    const grip=activity.grips[side];
    reach(side,targets[side],grip);
    save(hand);
    hand.quaternion.copy(hand.parent.getWorldQuaternion(Q()).invert()).multiply(grip.orientation);
    const joint=Q();
    for(const {bone,rest,finger,n} of rigs[side].digits){
     const q=grip.fit[finger]?.[n-1];if(!q)continue;
     save(bone);bone.quaternion.copy(rest).multiply(joint.fromArray(q));
    }
    hand.updateWorldMatrix(false,true);
    continue;
   }
   const align=()=>{
    const axes=handFrame(bones,side);if(!axes)return;
    let along,dorsal;
    if(shaft){const grip=broomPalm(activity,side);along=grip.along;dorsal=grip.back;}
    else{along=activity.kind==='hang'?V(0,1,0):V(side==='Left'?1:-1,0,0);dorsal=activity.kind==='hang'?V(-1,0,0):V(0,0,1);
     for(const dir of [along,dorsal])dir.applyAxisAngle(V(0,1,0),activity.kind==='hang'?0:activity.bodyYaw||0);}
    const delta=frameQuaternion(along,dorsal).multiply(frameQuaternion(axes.along,axes.normal).invert()),parent=hand.parent.getWorldQuaternion(Q());
    save(hand);hand.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent));hand.updateWorldMatrix(false,true);
   };
   if(!shaft){reach(side,targets[side]);align();}
   for(const digit of rigs[side].digits){save(digit.bone);digit.bone.quaternion.copy(digit.rest).multiply(Q().setFromAxisAngle(digit.axis,digit.finger==='Thumb'?.52:[.65,1.1,.85][digit.n-1]));}
   if(shaft){
    align();const wristTarget=targets[side].clone().sub(shaftContact(bones,side)).add(hand.getWorldPosition(V()));
    reach(side,wristTarget);align();
   }
  }
  if(activity.kind==='hang')for(const side of ['Left','Right']){
   const thigh=bones[side+'UpLeg'],shin=bones[side+'Leg'];for(const[b,n]of [[thigh,-.25],[shin,.62]])if(b){save(b);b.quaternion.multiply(Q().setFromAxisAngle(V(1,0,0),n));}
  }
  group.updateMatrixWorld(true);
 }};
}
