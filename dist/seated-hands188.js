import {createSkinContact} from './skin-contact68.js';
import {createDeskSkinSupport} from './desk-rest189.js?v=campus-117&rev=190';
import {Matrix4,Quaternion,Vector3} from './vendor/three.module.js';
import {handFrame} from './hand-motion.js?v=campus-253&rev=253';

// Use the skin pads of the first-person mesh, which have different thickness
// from the full-body model. Cache bind-space samples on first use.
function penPads(record){
 const pads={Thumb:[],Index:[]};
 record.palm.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const {skinIndex,skinWeight}=mesh.geometry.attributes;
  for(let i=0;i<skinIndex.count;i++){
   let channel=0;
   for(let k=1;k<4;k++)if(skinWeight.getComponent(i,k)>skinWeight.getComponent(i,channel))channel=k;
   const bone=mesh.skeleton.bones[skinIndex.getComponent(i,channel)];
   for(const finger of ['Thumb','Index']){
    if(bone===record.bones[record.side+'Hand'+finger+'3'])pads[finger].push(createSkinContact(mesh,i));
   }
  }
 });
 return pads;
}

export function createSeatedHandAlignment(hands){
 const records=['Left','Right'].map(side=>{
  const hand=hands.getHand(side.toLowerCase()),palm=hand.group,bones={};
  palm.traverse(object=>{if(object.isBone)bones[object.name.replace(/^mixamorig[:_]?/,'')]=object;});
  const fingers=[];
  for(const finger of ['Thumb','Index','Middle','Ring','Pinky'])for(let i=1;i<=2;i++){
   const name='Hand'+finger+i,next='Hand'+finger+(i+1),bone=bones[side+name],child=bones[side+next];
   if(bone&&child)fingers.push({bone,child,name,next,before:new Quaternion()});
  }
  return {side,palm,bones,fingers,thumbEnd:{bone:bones[side+'HandThumb3'],before:new Quaternion()},lowest:createDeskSkinSupport(palm,side)};
 });
 const sourceQ=new Quaternion(),turn=new Quaternion(),rotation=new Quaternion(),basis=new Matrix4();
 const wrist=new Vector3(),target=new Vector3(),position=new Vector3();
 const saved=Array.from({length:3},()=>({object:null,position:new Vector3(),quaternion:new Quaternion()}));
 let count=0;
 const worldToLocal=new Matrix4(),posed=new Matrix4(),delta=new Matrix4(),scale=new Vector3(),offset=new Vector3();
 function transform(object){
  object.updateWorldMatrix(true,false);
  offset.copy(wrist).applyQuaternion(turn).negate().add(target);
  delta.makeRotationFromQuaternion(turn).setPosition(offset);
  worldToLocal.copy(object.parent.matrixWorld).invert();
  posed.multiplyMatrices(worldToLocal,delta).multiply(object.matrixWorld).decompose(object.position,object.quaternion,scale);
  object.updateMatrixWorld(true);
 }
 function move(object){
  const slot=saved[count++];slot.object=object;slot.position.copy(object.position);slot.quaternion.copy(object.quaternion);
  transform(object);
 }
 const yAxis=new Vector3(0,1,0),sourceAxis=new Vector3(),targetAxis=new Vector3();
 const origin=new Vector3(),digitRotation=new Quaternion(),fingerParent=new Matrix4(),posedFingers=[];
 function copyStudyFingers(record,actor,prefix){
  // Target joint directions in world space. The isolated hand and the
  // avatar have different bone axes.
  for(const f of record.fingers){
   const source=actor.bones[prefix+f.name],next=actor.bones[prefix+f.next];
   if(!source||!next)continue;
   f.before.copy(f.bone.quaternion);posedFingers.push(f);
   fingerParent.copy(f.bone.parent.matrixWorld).invert();
   targetAxis.copy(next.getWorldPosition(target)).sub(source.getWorldPosition(origin)).transformDirection(fingerParent);
   sourceAxis.copy(f.child.getWorldPosition(wrist)).sub(f.bone.getWorldPosition(origin)).transformDirection(fingerParent);
   f.bone.quaternion.premultiply(digitRotation.setFromUnitVectors(sourceAxis,targetAxis));
   f.bone.updateWorldMatrix(false,true);
  }
 }
 const contact=new Vector3(),samplePoint=new Vector3(),radial=new Vector3(),penInverse=new Matrix4();
 function pinchBarrel(record,pen){
  const {palm,bones,side}=record,pads=record.pads??=penPads(record);
  if(!pads.Index.length||!pads.Thumb.length)return;
  penInverse.copy(pen.matrixWorld).invert();
  const nearest=(samples,goal)=>{
   let best=Infinity,chosen=samples[0];
   for(const sample of samples){
    const distance=sample(samplePoint).distanceToSquared(goal);
    if(distance<best){best=distance;chosen=sample;}
   }
   return chosen;
  };
  // Pin the index against the side of the lower barrel. Bring the thumb to
  // its opposite face by flexing its two joints rather than stretching it.
  contact.set(0,-.024,0).applyMatrix4(pen.matrixWorld);
  const index=nearest(pads.Index,contact);
  radial.copy(index(samplePoint)).applyMatrix4(penInverse);radial.y=0;
  if(radial.lengthSq()<1e-8)radial.set(1,0,0);
  radial.setLength(.0105);
  contact.copy(radial);contact.y=-.024;contact.applyMatrix4(pen.matrixWorld);
  offset.copy(contact).sub(index(samplePoint));
  palm.getWorldPosition(position).add(offset);palm.position.copy(palm.parent.worldToLocal(position));palm.updateMatrixWorld(true);
  contact.set(0,-.022,0).applyMatrix4(pen.matrixWorld);
  const thumb=nearest(pads.Thumb,contact);
  sourceAxis.copy(thumb(samplePoint)).applyMatrix4(penInverse);sourceAxis.y=0;sourceAxis.normalize();
  radial.normalize();
  sourceAxis.addScaledVector(radial,-Math.max(0,sourceAxis.dot(radial)+.35));
  if(sourceAxis.lengthSq()<1e-8)sourceAxis.copy(radial).negate();
  contact.copy(sourceAxis).setLength(.0105);contact.y=-.022;contact.applyMatrix4(pen.matrixWorld);
  const end=record.thumbEnd;
  end.before.copy(end.bone.quaternion);posedFingers.push(end);
  for(let pass=0;pass<5;pass++)for(const n of [3,2,1]){
   const joint=bones[side+'HandThumb'+n];
   fingerParent.copy(joint.parent.matrixWorld).invert();
   joint.getWorldPosition(origin);
   sourceAxis.copy(thumb(samplePoint)).sub(origin).transformDirection(fingerParent);
   targetAxis.copy(contact).sub(origin).transformDirection(fingerParent);
   digitRotation.setFromUnitVectors(sourceAxis,targetAxis);
   turn.identity().rotateTowards(digitRotation,.26);
   joint.quaternion.premultiply(turn);joint.updateWorldMatrix(false,true);
  }
  // The pads have a fixed span. Pick the thumb's height along the barrel
  // from that span, then turn about the planted index as a rigid hand.
  wrist.copy(index(samplePoint));target.copy(wrist);
  sourceAxis.copy(thumb(samplePoint)).sub(wrist);
  const span=sourceAxis.length();
  if(span<.001)return;
  origin.copy(wrist).applyMatrix4(penInverse);
  samplePoint.copy(wrist).add(sourceAxis).applyMatrix4(penInverse);
  const r=.0105,angle=Math.min(Math.PI,2*Math.asin(Math.min(1,span/(2*r))));
  contact.copy(radial).applyAxisAngle(yAxis,angle).multiplyScalar(r);
  const chord=Math.hypot(contact.x-origin.x,contact.z-origin.z);
  const rise=Math.sqrt(Math.max(0,span*span-chord*chord));
  const lower=origin.y-rise,higher=origin.y+rise;
  contact.y=lower>=-.059&&Math.abs(lower-samplePoint.y)<Math.abs(higher-samplePoint.y)?lower:Math.min(.063,higher);
  targetAxis.copy(contact.applyMatrix4(pen.matrixWorld)).sub(wrist).normalize();
  turn.setFromUnitVectors(sourceAxis.normalize(),targetAxis);
  transform(palm);
 }
 return {
  apply(actor,prop,propSide='left',study=null){
   const desktop=actor?.deskRestHeight?.();
   for(const record of records){
    const {side,palm,bones,lowest}=record;
    const physicalSide=side.toLowerCase();
    const mount=actor?.getHand?.(physicalSide),joint=bones[side+'Hand'];
    if(!mount||!joint||!palm.visible)continue;
    const studyProp=study?.pen?.visible&&prop?.visible&&side.toLowerCase()===propSide;
    if(studyProp){
     prop.getWorldPosition(wrist);study.pen.getWorldPosition(target);
     sourceAxis.copy(yAxis).transformDirection(prop.matrixWorld);
     targetAxis.copy(yAxis).transformDirection(study.pen.matrixWorld);
     turn.setFromUnitVectors(sourceAxis,targetAxis);move(prop);
    }
    const frame=handFrame(bones,side);if(!frame)continue;
    joint.getWorldPosition(wrist);mount.getWorldPosition(target);
    sourceQ.setFromRotationMatrix(basis.makeBasis(frame.across,frame.along,frame.normal));
    turn.copy(mount.getWorldQuaternion(rotation)).normalize().multiply(sourceQ.invert());
    // A separate view-model prop must travel through the same rigid transform
    // as its gripping hand. Props parented to the palm already follow it.
    if(!studyProp&&prop?.visible&&propSide===side.toLowerCase()&&prop.parent===hands.group)move(prop);
    move(palm);
    if(actor?.bones&&(study?.pen||study?.book)){
     const prefix=physicalSide==='left'?'Left':'Right';
     copyStudyFingers(record,actor,prefix);
     // Put the distal contact at the same place on the actual book or pen.
     // Moving just the palm leaves each finger and its original scale intact.
     const name=prefix+'HandIndex3',tip=bones[side+'HandIndex3'];
     if((studyProp||study.book)&&tip&&actor.bones[name]){
      offset.copy(actor.bones[name].getWorldPosition(target)).sub(tip.getWorldPosition(wrist));
      palm.getWorldPosition(position).add(offset);
      palm.position.copy(palm.parent.worldToLocal(position));palm.updateMatrixWorld(true);
     }
     if(studyProp)pinchBarrel(record,study.pen);
    }else if(Number.isFinite(desktop)){
     // The selected first-person mesh has different pad thickness from the
     // observer's avatar. Keep its footprint and settle its skin on the desk.
     palm.updateMatrixWorld(true);
     const bottom=lowest();
     if(Number.isFinite(bottom)){
      palm.getWorldPosition(position);position.y+=desktop+.001-bottom;
      palm.position.copy(palm.parent.worldToLocal(position));palm.updateMatrixWorld(true);
     }
    }
   }
   return count>0;
  },
  restore(){
   while(posedFingers.length){const f=posedFingers.pop();f.bone.quaternion.copy(f.before);}
   while(count){const slot=saved[--count];slot.object.position.copy(slot.position);slot.object.quaternion.copy(slot.quaternion);slot.object=null;}
  }
 };
}

// Apply the music pulse after the seated animation has placed its hands.
// The shoulders retain their exact posed world matrices, including shear from
// nonuniform ancestor scales. Grip anchors on the actor root also stay put.
export function createSeatedMusicPose(){
 const cache=new WeakMap(),active=[];
 return {
  apply(actor,beat){
   if(beat.height===1&&beat.width===1)return;
   const bones=actor?.bones;
   if(!bones?.Spine||!bones.LeftShoulder||!bones.RightShoulder)return;
   let pose=cache.get(actor);
   if(!pose){
    const arms=[bones.LeftShoulder,bones.RightShoulder].map(joint=>({joint,world:new Matrix4(),local:new Matrix4(),auto:true}));
    pose={spine:bones.Spine,scale:new Vector3(),arms};cache.set(actor,pose);
   }
   const {spine,scale,arms}=pose;
   for(const arm of arms){
    const joint=arm.joint;joint.updateWorldMatrix(true,false);
    arm.world.copy(joint.matrixWorld);arm.local.copy(joint.matrix);arm.auto=joint.matrixAutoUpdate;
   }
   scale.copy(spine.scale);spine.scale.set(scale.x*beat.width,scale.y*beat.height,scale.z*beat.width);
   for(const {joint,world} of arms){
    joint.parent.updateWorldMatrix(true,false);joint.matrixAutoUpdate=false;
    joint.matrix.copy(joint.parent.matrixWorld).invert().multiply(world);joint.matrixWorldNeedsUpdate=true;
   }
   active.push(pose);
  },
  restore(){
   for(const {spine,scale,arms} of active){
    spine.scale.copy(scale);
    for(const {joint,local,auto} of arms){
     joint.matrix.copy(local);joint.matrixAutoUpdate=auto;joint.matrixWorldNeedsUpdate=true;
    }
   }
   active.length=0;
  }
 };
}
