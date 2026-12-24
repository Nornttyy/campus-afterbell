import * as T from './vendor/three.module.js';
import {handFrame} from './hand-motion.js?v=campus-309&rev=309';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
// Metre-space bearing positions fitted to each rig on the same porcelain rim.
const toiletFit={
 boy:{lift:.026,toePitch:.20},girl:{lift:.023,toePitch:.22},
 glasses:{lift:.034,toePitch:.23},ponytail:{lift:.015,toePitch:.20}
};
const castRimLift={boy:.030,girl:.031,glasses:.038,ponytail:.025};
// Seat the pelvis on the ring. Let the lower legs hang at their natural length.
export function createToiletSeatPose(group,bones,variant){
 const saved=new Map();
 const fit=toiletFit[variant]||toiletFit.boy;
 const cast=group.getObjectByProperty('isSkinnedMesh',true)?.userData.cast300;
 const lift=cast ? (castRimLift[variant]??fit.lift) : fit.lift;
 // Keep the longer heels clear of the pedestal without shifting the pelvis.
 const shinForward=cast ? .18 : .13;
 function save(b){if(!saved.has(b))saved.set(b,{q:b.quaternion.clone(),p:b.position.clone()});}
 function aim(a,b,target){const origin=a.getWorldPosition(V()),from=b.getWorldPosition(V()).sub(origin).normalize(),to=target.clone().sub(origin).normalize(),parent=a.parent.getWorldQuaternion(Q());save(a);a.quaternion.premultiply(parent.clone().invert().multiply(Q().setFromUnitVectors(from,to)).multiply(parent));a.updateWorldMatrix(false,true);}
 function limb(a,b,end,target,bend,rotation){
  const origin=a.getWorldPosition(V()),middle=b.getWorldPosition(V()),tip=end.getWorldPosition(V()),u=origin.distanceTo(middle),l=middle.distanceTo(tip),dir=target.clone().sub(origin),d=T.MathUtils.clamp(dir.length(),Math.abs(u-l)+.001,u+l-.001);dir.normalize();bend=bend.clone().addScaledVector(dir,-bend.dot(dir)).normalize();const along=(u*u+d*d-l*l)/(2*d),rise=Math.sqrt(Math.max(0,u*u-along*along));aim(a,b,origin.clone().addScaledVector(dir,along).addScaledVector(bend,rise));aim(b,end,origin.addScaledVector(dir,d));save(end);end.quaternion.copy(end.parent.getWorldQuaternion(Q()).invert().multiply(rotation));end.updateWorldMatrix(false,true);
 }
 function frame(along,normal){const y=along.clone().normalize(),z=normal.clone().addScaledVector(y,-normal.dot(y)).normalize(),x=V().crossVectors(y,z);return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));}
 return{
  restore(){for(const[b,s]of saved){b.quaternion.copy(s.q);b.position.copy(s.p);}saved.clear();},
  apply({active=false,carrying=false}){
   if(!active)return;group.updateMatrixWorld(true);const world=group.getWorldQuaternion(Q()),feet={};
   for(const side of ['Left','Right']){
    feet[side]=bones[side+'Foot'].getWorldQuaternion(Q()).premultiply(Q().setFromAxisAngle(V(1,0,0).applyQuaternion(world),fit.toePitch));
   }
   const hips=bones.Hips,p=hips.getWorldPosition(V()).add(V(0,lift,.03).applyQuaternion(world));save(hips);hips.position.copy(hips.parent.worldToLocal(p));hips.updateWorldMatrix(false,true);
   for(const side of ['Left','Right']){
    const foot=feet[side],leg=bones[side+'UpLeg'],shin=bones[side+'Leg'],ankle=bones[side+'Foot'],out=side==='Left'?1:-1;
    aim(leg,shin,leg.getWorldPosition(V()).add(V(.06*out,-.17,1).applyQuaternion(world)));
    aim(shin,ankle,shin.getWorldPosition(V()).add(V(.08*out,-1,shinForward).applyQuaternion(world)));
    save(ankle);ankle.quaternion.copy(ankle.parent.getWorldQuaternion(Q()).invert().multiply(foot));ankle.updateWorldMatrix(false,true);
    // Preserve the complete fitted grip when carrying a prop.
    if(carrying)continue;
    const arm=bones[side+'Arm'],fore=bones[side+'ForeArm'],hand=bones[side+'Hand'],knee=group.worldToLocal(bones[side+'Leg'].getWorldPosition(V())),sign=side==='Left'?1:-1;
    const current=handFrame(bones,side),desired=frame(V(0,-.15,1).applyQuaternion(world),V(0,1,0).applyQuaternion(world)),rotation=current?desired.multiply(frame(current.along,current.normal).invert()).multiply(hand.getWorldQuaternion(Q())):hand.getWorldQuaternion(Q());
    limb(arm,fore,hand,group.localToWorld(V(sign*.17,knee.y+.10,knee.z-.13)),V(sign,.05,-.30).applyQuaternion(world),rotation);
   }
   group.updateMatrixWorld(true);
  }
 };
}
