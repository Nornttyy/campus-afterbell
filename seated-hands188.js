import {Matrix4,Quaternion,Vector3} from './vendor/three.module.js';
import {handFrame} from './hand-motion.js?v=campus-117';

export function createSeatedHandAlignment(hands){
 const records=['Left','Right'].map(side=>{
  const palm=hands.getHand(side.toLowerCase()).group,bones={};
  palm.traverse(object=>{if(object.isBone)bones[object.name.replace(/^mixamorig[:_]?/,'')]=object;});
  return {side,palm,bones};
 });
 const sourceQ=new Quaternion(),turn=new Quaternion(),rotation=new Quaternion(),basis=new Matrix4();
 const wrist=new Vector3(),target=new Vector3(),position=new Vector3();
 const saved=Array.from({length:3},()=>({object:null,position:new Vector3(),quaternion:new Quaternion()}));
 let count=0;
 function move(object){
  const slot=saved[count++];slot.object=object;slot.position.copy(object.position);slot.quaternion.copy(object.quaternion);
  object.getWorldPosition(position).sub(wrist).applyQuaternion(turn).add(target);
  object.getWorldQuaternion(rotation).premultiply(turn);
  object.position.copy(object.parent.worldToLocal(position));
  object.quaternion.copy(object.parent.getWorldQuaternion(sourceQ).invert().multiply(rotation));
  object.updateWorldMatrix(false,true);
 }
 return {
  apply(actor,prop,propSide='left'){
   for(const {side,palm,bones} of records){
    const mount=actor?.getHand?.(side.toLowerCase()),joint=bones[side+'Hand'];
    if(!mount||!joint||!palm.visible)continue;
    const frame=handFrame(bones,side);if(!frame)continue;
    joint.getWorldPosition(wrist);mount.getWorldPosition(target);
    sourceQ.setFromRotationMatrix(basis.makeBasis(frame.across,frame.along,frame.normal));
    turn.copy(mount.getWorldQuaternion(rotation)).normalize().multiply(sourceQ.invert());
    // A separate view-model prop must travel through the same rigid transform
    // as its gripping hand. Props parented to the palm already follow it.
    if(prop?.visible&&propSide===side.toLowerCase()&&prop.parent===hands.group)move(prop);
    move(palm);
   }
   return count>0;
  },
  restore(){
   while(count){const slot=saved[--count];slot.object.position.copy(slot.position);slot.object.quaternion.copy(slot.quaternion);slot.object=null;}
  }
 };
}
