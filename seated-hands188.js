import {BOOK_PAPER_FACE,BOOK_COVER_FACE,TEXTBOOK} from './study-book58.js?v=campus-281&rev=412';
import {SCHOOL_PEN} from './pen-motion.js?v=campus-117&rev=191';
import {SEATED_CATCH_ANGLE} from './study-motion64.js?v=campus-280&rev=280';
import {createSkinContact} from './skin-contact68.js';
import {createDeskSkinSupport} from './desk-rest189.js?v=campus-281&rev=281';
import {Euler,Matrix4,Quaternion,Vector3} from './vendor/three.module.js';
import {handFrame} from './hand-motion.js?v=campus-337&rev=444';

// Use the skin pads of the first-person mesh, which have different thickness
// from the full-body model. Cache bind-space samples on first use.
function contactPads(record){
 const pads={Thumb:[],Index:[],keys:[],support:[]};
 const digits=new Map();
 for(const finger of ['Thumb','Index','Middle','Ring','Pinky'])for(const joint of [1,2,3]){
  const bone=record.bones[record.side+'Hand'+finger+joint];
  if(bone)digits.set(bone,{finger,joint});
 }
 record.palm.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const {skinIndex,skinWeight}=mesh.geometry.attributes;
  for(let i=0;i<skinIndex.count;i++){
   let channel=0;
   for(let k=1;k<4;k++)if(skinWeight.getComponent(i,k)>skinWeight.getComponent(i,channel))channel=k;
   const bone=mesh.skeleton.bones[skinIndex.getComponent(i,channel)];
   const digit=digits.get(bone);
   if(!digit&&bone!==record.bones[record.side+'Hand'])continue;
   const sample=createSkinContact(mesh,i);
   pads.support.push(sample);
   if(digit?.joint===3){
    pads[digit.finger]?.push(sample);
    if(digit.finger!=='Thumb')pads.keys.push(sample);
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
  const digits=Object.values(bones).filter(b=>/Hand(Thumb|Index|Middle|Ring|Pinky)[123]$/.test(b.name))
   .map(bone=>({bone,before:new Quaternion()}));
  return {side,palm,hand,bones,fingers,digits,thumbEnd:{bone:bones[side+'HandThumb3'],before:new Quaternion()},lowest:createDeskSkinSupport(palm,side)};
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
 const key=new Vector3(),pad=new Vector3();
 function center(samples,out){
  out.set(0,0,0);
  for(const sample of samples)out.add(sample(samplePoint));
  return out.multiplyScalar(1/samples.length);
 }
 function shiftPalm(palm,by){
  palm.getWorldPosition(position).add(by);
  palm.position.copy(palm.parent.worldToLocal(position));palm.updateMatrixWorld(true);
 }
 function touchKey(record){
  const {palm}=record,pads=record.pads??=contactPads(record);
  if(!pads.Index.length)return;
  // Anchor horizontally to a stable pad center even as the lowest vertex
  // changes. Let the lowest long finger make contact with the keycap.
  center(pads.Index,pad);pad.y=Infinity;
  for(const sample of pads.keys)pad.y=Math.min(pad.y,sample(samplePoint).y);
  shiftPalm(palm,offset.subVectors(key,pad));
 }
 const angles=new Euler(),localShaft=new Vector3(),normal=new Vector3(),across=new Vector3(),shaft=new Vector3();
 function studyCurl(record,curl,opposition){
  for(const f of record.digits){f.before.copy(f.bone.quaternion);posedFingers.push(f);}
  record.hand.poseCurl(curl);
  record.hand.opposeThumb(opposition);
 }
 function turnInSeat(palm,x,y,z){
  sourceQ.copy(palm.getWorldQuaternion(rotation)).invert();
  turn.copy(hands.group.parent.getWorldQuaternion(rotation)).multiply(digitRotation.setFromEuler(angles.set(x,y,z))).multiply(sourceQ);
  palm.getWorldPosition(wrist);
 }
 // Set the heel just this side of the book. The same relaxed fingers stay
 // here across both pen modes, even on rotated or elevated desks.
 function restByPage(record,book){
  const {palm,lowest}=record;
  studyCurl(record,.46,.63);
  turnInSeat(palm,-1.24,-.22,-.63);
  book.localToWorld(target.set(.165,-.111,0));
  move(palm);
  const top=book.matrixWorld.elements[13]-BOOK_COVER_FACE;
  let lift=top+.001-lowest();
  // Fit the contact to the sloping left leaf only where fingers reach it.
  page.multiplyMatrices(book.matrixWorld,leafRotation.makeRotationY(TEXTBOOK.leafYaw));
  pageInverse.copy(page).invert();
  const pads=record.pads??=contactPads(record);
  for(const sample of pads.keys){
   const p=sample(samplePoint).applyMatrix4(pageInverse);
   if(p.y>=0&&p.x>=0&&p.x<=TEXTBOOK.leafWidth)lift=Math.max(lift,(-BOOK_PAPER_FACE-p.z)/pageInverse.elements[6]);
  }
  shiftPalm(palm,offset.set(0,lift,0));
 }
 function rollPen(record,pen,seatView=false){
  const {palm}=record,pads=record.pads??=contactPads(record);
  if(!pads.Index.length)return;
  // Read the actual shaft, including pauses, instead of advancing another
  // clock. The index pushes, the middle finger yields, then they catch it.
  shaft.copy(yAxis).transformDirection(pen.matrixWorld);
  normal.copy(yAxis);
  if(seatView){
   localShaft.copy(shaft).applyQuaternion(hands.group.parent.getWorldQuaternion(rotation).invert());
   const phase=Math.atan2(-localShaft.z,localShaft.x)-SEATED_CATCH_ANGLE;
   const flick=Math.sin(phase),hold=Math.max(0,Math.cos(phase));
   studyCurl(record,.74+.08*hold,.64+.06*hold);
   record.hand.setFingerCurl('Index',.78+.08*flick);
   record.hand.setFingerCurl('Middle',.77-.12*flick-.145*hold*hold);
   turnInSeat(palm,-.72+.055*flick,.67+.07*flick,-.22+.09*(1-hold));
   target.copy(wrist);move(palm);
   // At the catch the shaft tucks behind the index, then rolls over it.
   normal.applyAxisAngle(shaft,-1.54*hold*hold);
  }
  center(pads.Index,pad);
  contact.set(0,seatView?-.021:SCHOOL_PEN.gripY,0).applyMatrix4(pen.matrixWorld);
  offset.subVectors(contact,pad);
  if(!seatView)offset.y=0;
  shiftPalm(palm,offset);
  pen.getWorldPosition(origin);
  across.crossVectors(shaft,normal).normalize();
  let lift=-Infinity;
  for(const sample of pads.support){
   sample(samplePoint).sub(origin);
   const along=samplePoint.dot(shaft),side=samplePoint.dot(across);
   const radius=along<-.016?SCHOOL_PEN.gripRadius:.0094;
   if(Math.abs(along)>.082||Math.abs(side)>radius)continue;
   lift=Math.max(lift,samplePoint.dot(normal)+Math.sqrt(radius*radius-side*side)-.00035);
  }
  if(Number.isFinite(lift))shiftPalm(palm,offset.copy(normal).multiplyScalar(-lift));
 }
 const page=new Matrix4(),pageInverse=new Matrix4(),leafRotation=new Matrix4();
 function holdPage(record,book){
  const {palm,bones,side}=record,pads=record.pads??=contactPads(record);
  const base=bones[side+'HandThumb1'];
  if(!base||!pads.Thumb.length||!pads.Index.length)return;
  // Solve on each angled leaf, with the long fingers behind the cover and
  // the thumb resting on the printed face. Keep the user's hand scale.
  const sign=side==='Left'?1:-1;
  page.multiplyMatrices(book.matrixWorld,leafRotation.makeRotationY(sign*TEXTBOOK.leafYaw));
  pageInverse.copy(page).invert();
  center(pads.Index,pad).applyMatrix4(pageInverse);
  let back=Infinity;
  for(const sample of pads.keys)back=Math.min(back,sample(samplePoint).applyMatrix4(pageInverse).z);
  offset.set(sign*(TEXTBOOK.leafWidth-.031)-pad.x,-.029,BOOK_COVER_FACE-back);
  shiftPalm(palm,offset.applyMatrix4(page).sub(origin.setFromMatrixPosition(page)));
  fingerParent.copy(base.parent.matrixWorld).invert();
  base.getWorldPosition(origin);
  center(pads.Thumb,pad).applyMatrix4(pageInverse);
  contact.set(sign*(TEXTBOOK.leafWidth-.043),Math.max(.09,pad.y),-BOOK_PAPER_FACE-.02);
  for(let pass=0;pass<3;pass++){
   sourceAxis.copy(pad).applyMatrix4(page).sub(origin).transformDirection(fingerParent);
   targetAxis.copy(contact).applyMatrix4(page).sub(origin).transformDirection(fingerParent);
   base.quaternion.premultiply(digitRotation.setFromUnitVectors(sourceAxis,targetAxis));
   base.updateWorldMatrix(false,true);
   let front=-Infinity;
   for(const sample of pads.Thumb)front=Math.max(front,sample(samplePoint).applyMatrix4(pageInverse).z);
   center(pads.Thumb,pad).applyMatrix4(pageInverse);
   contact.copy(pad);contact.z-=BOOK_PAPER_FACE+front;
  }
 }
 // The spectator pen drives the nib path. Pivot the whole fitted grip
 // at that point, exposing the barrel above the thumb in first person.
 function writeFromSeat(palm,prop,pen,ordinary){
  prop.updateWorldMatrix(true,false);
  sourceAxis.set(0,1,0).transformDirection(prop.matrixWorld);
  hands.group.parent.getWorldQuaternion(rotation);
  // Lean the cap out to the right, toward the writer, in seat space.
  // The grip and the barrel rotate together at the nib, even on a turn.
  if(ordinary)targetAxis.set(.652,.739,.171);
  else targetAxis.set(.48,.87,.015);
  targetAxis.applyQuaternion(rotation).lerp(sourceAxis,.085).normalize();
  // Roll around the barrel so the integrated wrist clears the book
  // without changing the nib, the saved grip or finger contacts.
  const roll=palm.userData.viewHand===317?-.72:-.36;
  turn.setFromUnitVectors(sourceAxis,targetAxis).premultiply(digitRotation.setFromAxisAngle(targetAxis,roll));
  wrist.set(0,SCHOOL_PEN.tipY,0).applyMatrix4(prop.matrixWorld);
  pen.localToWorld(target.set(0,SCHOOL_PEN.tipY,0));
  move(palm);move(prop);
 }
 function pinchBarrel(record,pen){
  const {palm,bones,side}=record,pads=record.pads??=contactPads(record);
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
  shiftPalm(palm,offset);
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
  samplePads(points){
   for(let i=0;i<records.length;i++){
    const {bones,side,palm}=records[i];
    const tip=bones[side+'HandMiddle3'],wrist=bones[side+'Hand'];
    if(!palm.visible||!tip||!wrist)return false;
    tip.getWorldPosition(points[2*i]);wrist.getWorldPosition(points[2*i+1]);
   }
   return true;
  },
  apply(actor,prop,propSide='left',study=null){
   for(const record of records){
    const {side,palm,bones,lowest}=record;
    const physicalSide=side.toLowerCase();
    // Never reorient a drawer contact through the spectator's wrist.
    if(study?.view?.[physicalSide])continue;
    const desktop=actor?.deskRestHeight?.(side);
    const mount=actor?.getHand?.(physicalSide),joint=bones[side+'Hand'];
    if(!mount||!joint||!palm.visible)continue;
    const studyProp=study?.pen?.visible&&prop?.visible&&side.toLowerCase()===propSide;
    const seatView=Boolean(study?.view&&hands.group.parent&&record.hand.poseCurl);
    if(seatView&&side==='Left'&&study.pen?.visible&&study.sheet?.visible&&Math.abs(study.sheet.rotation.x-Math.PI/2)<.001){
     restByPage(record,study.sheet);
     continue;
    }
    if(studyProp&&seatView&&prop.userData.tripod){
     // Use the shared writing path, but never force the avatar's wrist
     // rotation or finger spacing onto the isolated first-person mesh.
     if(!study.twirling){
      prop.localToWorld(wrist.set(0,SCHOOL_PEN.tipY,0));
      study.pen.localToWorld(target.set(0,SCHOOL_PEN.tipY,0));
      turn.identity();
      move(palm);move(prop);
     }
     continue;
    }
    if(studyProp&&!study.twirling&&study.view&&hands.group.parent){
     writeFromSeat(palm,prop,study.pen,study.view.ordinary);
     continue;
    }
    if(studyProp){
     prop.getWorldPosition(wrist);study.pen.getWorldPosition(target);
     // Match the clip as well as the shaft. The shortest rotation between
     // two directions is ambiguous when the pen turns through 180 degrees.
     turn.copy(study.pen.getWorldQuaternion(rotation)).multiply(prop.getWorldQuaternion(sourceQ).invert());
     move(prop);
     if(seatView&&study.twirling){
      rollPen(record,study.pen,true);
      continue;
     }
    }
    if(seatView&&study.rest&&Number.isFinite(desktop)&&!study.pen&&!study.book){
     // Touch down with open fingers, then close to the empty desk pose.
     // Refit the skin to the desk below, keeping the actor's wrist anchor.
     if(study.view.ordinary){
      const open=study.view.seatOpen||0;
      studyCurl(record,.96-.88*open,.57-.5*open);
      if(open)record.hand.layFlat?.(open);
     }else studyCurl(record,.47,.16);
    }
    const frame=handFrame(bones,side);if(!frame)continue;
    joint.getWorldPosition(wrist);mount.getWorldPosition(target);
    sourceQ.setFromRotationMatrix(basis.makeBasis(frame.across,frame.along,frame.normal));
    turn.copy(mount.getWorldQuaternion(rotation)).normalize().multiply(sourceQ.invert());
    // Lap seats have no drawer pose. Follow the seated wrist's location
    // without inheriting the observer model's item-specific palm rotation.
    if(study?.view&&physicalSide==='left'&&propSide==='left'&&prop?.visible&&prop.parent===hands.group)turn.identity();
    // A separate view-model prop must travel through the same rigid transform
    // as its gripping hand. Props parented to the palm already follow it.
    if(!studyProp&&prop?.visible&&propSide===side.toLowerCase()&&prop.parent===hands.group)move(prop);
    move(palm);
    const typing=!study?.pen&&!study?.book&&actor?.typingContact?.(side,key);
    if(actor?.bones&&(study?.pen||study?.book||typing)){
     const prefix=physicalSide==='left'?'Left':'Right';
     copyStudyFingers(record,actor,prefix);
     // Put the distal contact at the same place on the actual book or pen.
     // Moving just the palm leaves each finger and its original scale intact.
     const name=prefix+'HandIndex3',tip=bones[side+'HandIndex3'];
     if(((studyProp&&!study.twirling)||study?.book)&&tip&&actor.bones[name]){
      offset.copy(actor.bones[name].getWorldPosition(target)).sub(tip.getWorldPosition(wrist));
      shiftPalm(palm,offset);
     }
     if(typing)touchKey(record);
     else if(studyProp){
      if(study.twirling)rollPen(record,study.pen);
      else pinchBarrel(record,study.pen);
     }else if(study?.book)holdPage(record,study.book);
    }
    if(Number.isFinite(desktop)){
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
   return count>0||Boolean(study?.view?.left||study?.view?.right);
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
