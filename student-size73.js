import {createDeskSkinSupport,deskRestSurface} from './desk-rest189.js?v=campus-281&rev=281';
import * as T from './vendor/three.module.js';
import {TEXTBOOK,writingPageY} from './study-book58.js?v=campus-281&rev=412';
import {STUDENT_PROPORTIONS} from './student-proportions73.js?v=campus-83';
import {STANDING_SLEEVE_ANGLE} from './walking-arm-pose.js?v=campus-300&rev=443';
const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
// Retarget the accepted pose to a shorter body. Keep the furniture and held
// objects in physical units, and preserve the calibrated arm and palm/finger size.
// Source meshes/clips are not rewritten; first-person user clips are separate.
const schoolSeatFits={
 boy:     {lift:.039,forward:.140,ankleLift:.100,ankleForward:.180,paperLift:.043,readLean:.66,writeLean:1.38},
 girl:    {lift:.022,forward:.140,ankleLift:.160,ankleForward:.200,paperLift:.048,readLean:1.36,writeLean:1.56},
 glasses: {lift:.054,forward:.120,ankleLift:.120,ankleForward:.200,paperLift:.038,readLean:1.36,writeLean:1.56},
 ponytail:{lift:.018,forward:.140,ankleLift:.120,ankleForward:.180,paperLift:.049,readLean:1.36,writeLean:1.56}
};
// The new uniform needs a shallower thigh angle to clear the curved front
// lip. Adjust the pelvis and ankle together to preserve the desk reach.
const castChairFits={
 boy:     {lift:.027,ankleLift:.130,paperLift:.022,readLean:1.72,writeLean:1.42,seatBack:.046},
 girl:    {lift:.020,ankleLift:.160,paperLift:.029,readLean:2.24,writeLean:1.78,seatBack:.052,paperReach:.155},
 glasses: {lift:.035,ankleLift:.160,paperLift:.031,readLean:1.99,writeLean:1.72,seatBack:.042},
 ponytail:{lift:.017,ankleLift:.150,paperLift:.035,readLean:2.08,writeLean:1.82,seatBack:.049}
};
// Sitting at a standard desk: support the thigh behind the curved lip
// of the seat. Let the shins hang down from there without stretching them.
// Each target is measured in the avatar frame, relative to the floor.
const seatedRestFit={
 boy:     {lift:.005,forward:-.051,ankleY:.260,ankleZ:.370},
 girl:    {lift:.016,forward:-.026,ankleY:.250,ankleZ:.355},
 glasses: {lift:.015,forward:0,ankleY:.240,ankleZ:.370},
 ponytail:{lift:.015,forward:-.026,ankleY:.250,ankleZ:.385}
};
// Writing support offsets in actor space (metres). Keep the desk fixed and
// fit the non-pen arm of each skeleton to the same sloping page.
const writingSupports={
 boy:     {reach:.18, socket:.016, elbow:-.748},
 girl:    {reach:.203,socket:.012, elbow:-.124, lift:.03, pad:.004},
 glasses: {reach:.187,socket:.036, elbow:-.19},
 ponytail:{reach:.14, socket:.015, elbow:-.34, back:.058, incline:.176, roll:.014, lift:.035}
};
// At full draw both wrists are behind the centre line at z = -.39 m.
// Articulate the existing shoulder sockets; never scale an arm to reach.
const postFits={
 boy:{back:.059,swing:.91,width:.161,height:.856,z:-.422},
 girl:{back:.025,swing:.97,width:.165,height:.882,z:-.428},
 glasses:{back:.043,swing:.96,width:.164,height:.878,z:-.425},
 ponytail:{back:.047,swing:.55,width:.164,height:.851,z:-.422}
};
const classroomDesk=deskRestSurface('classroom');
export function createStudentSize(group,model,bones,variant){
 const factor=STUDENT_PROPORTIONS.height/STUDENT_PROPORTIONS.sourceHeight;
 const sourceScale=model.scale.clone(),sourcePosition=model.position.clone(),saved=new Map();let seatedBlend=0,chairBlend=0,writingLean=0,writingReach=0,pairedBlend=0;
 // Board-relative offsets in metres, calibrated on the four skinned silhouettes.
 // Shoes have different thicknesses, and the broad trouser knees need to clear
 // the rounded front edge before the shins can hang in front of the chair.
 const baseFit=schoolSeatFits[variant]??schoolSeatFits.boy;
 const cast=model.getObjectByProperty('isSkinnedMesh',true)?.userData.cast300;
 const seatFit=cast
  ? {...baseFit,...castChairFits[variant]} : baseFit;
 const jacketMeshes=[];
 model.traverse(mesh=>{if(mesh.morphTargetDictionary?.SeatedJacket!==undefined)jacketMeshes.push(mesh);});
 const deskSkin={Left:createDeskSkinSupport(model,'Left'),Right:createDeskSkinSupport(model,'Right')};
 const hasGlasses=variant==='glasses';
 const penShoulder=hasGlasses?.92:.60,penReach=hasGlasses?.18:.186;
 const penMargin=hasGlasses?-.071:-.049,penCant=hasGlasses?.145:.075;
 const supportElbow=hasGlasses||variant==='ponytail'?.22:-.30,penElbow=hasGlasses?2.8:.70;
 const spinePosition=bones.Spine.position.clone(),nibFromWrist=V();
 const armRoots=['LeftArm','RightArm'].map(n=>bones[n]),armScales=armRoots.map(b=>b.scale.clone());
 // The new jacket is already full width. Place the sockets once per pose,
 // without stretching the clavicles or changing the authored arm lengths.
 const shoulderFit={boy:[.024,.008],girl:[.045,.009],glasses:[.026,.009],ponytail:[.048,.046]}[variant];
 const mounts=armRoots.map(arm=>{
  if(!cast)return arm;
  const mount=new T.Group();mount.name=arm.name+'Socket';mount.userData.armSocket=true;
  arm.parent.add(mount);mount.add(arm);
  return mount;
 });
 const armOffsets=armRoots.map(()=>V());let shouldersShifted=false;
 const postJoints=cast?['Spine','Spine2',...['Left','Right'].flatMap(side=>['Shoulder','Arm','ForeArm','Hand']
   .map(key=>side+key))].map(key=>({bone:bones[key],rotation:Q()})):[];
 let returnTime=0,postZ=0,tailPost=null;
 const spread=V(),shoulderWorld=V(),basis=Q(),outAxis=V(),armParent=Q(),outTurn=Q();
 const sleeveClearance=cast ? {boy:.133,girl:.103,glasses:.131,ponytail:.184}[variant] : STANDING_SLEEVE_ANGLE[variant]??0;
 // Forward reach and ankle height at the sole, in local metres, for
 // rolling the trailing foot about its toe before the swing.
 const toePivot={boy:[.164,.119],glasses:[.159,.098],girl:[.18,.131],ponytail:[.178,.11]}[variant];
 const palmReturn=cast?{boy:.020,girl:.022,glasses:.012,ponytail:.059}[variant]:0;
 function save(b){if(!saved.has(b))saved.set(b,b.quaternion.clone());}
 function turnJoint(bone,axis,angle){
  save(bone);
  bone.parent.getWorldQuaternion(armParent);
  outTurn.setFromAxisAngle(axis,angle);
  bone.quaternion.premultiply(outTurn.multiply(armParent).premultiply(armParent.invert()));
 }
 // One pose owns the hierarchy until apply() returns. Read the joint
 // matrices directly after synchronizing it. getWorldPosition() would
 // recompose the entire chain through the scene root on every sample.
 const frame=Q(),local=new T.Matrix4(),tmpPosition=V(),tmpScale=V();
 function point(bone){return V().setFromMatrixPosition(bone.matrixWorld);}
 function worldRotation(bone){
  const rotation=Q();
  bone.matrixWorld.decompose(tmpPosition,rotation,tmpScale);
  return rotation;
 }
 function aim(a,b,target,descend=true){
  const origin=point(a),from=point(b).sub(origin).normalize(),to=target.clone().sub(origin).normalize();
  const parent=worldRotation(a.parent),turn=Q().setFromUnitVectors(from,to);
  save(a);a.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
  a.updateWorldMatrix(false,descend);
 }
 function limb(a,b,end,target,rotation,palmAlong=null,deskPole=null,poleWeight=0,footRoll=0){
  const origin=point(a),middle=point(b),tip=point(end),upper=origin.distanceTo(middle),lower=middle.distanceTo(tip),direction=target.clone().sub(origin),distance=T.MathUtils.clamp(direction.length(),Math.abs(upper-lower)+.001,upper+lower-.001);direction.normalize();
  // Compute the knee plane from the unmodified step. A new ankle
  // target can otherwise pass the straight leg and send the knee back.
  const axis=footRoll?tip.clone().sub(origin).normalize():direction;
  const bend=middle.clone().sub(origin);
  bend.addScaledVector(axis,-bend.dot(axis));
  if(bend.lengthSq()<1e-8){
   bend.set(0,0,1).applyQuaternion(frame);
   bend.addScaledVector(axis,-bend.dot(axis));
  }
  bend.normalize();
  if(footRoll){
   bend.applyQuaternion(Q().setFromUnitVectors(axis,direction));
   // When the original leg is nearly straight its small sideways offset
   // should not be magnified into a large knee swing on toe-off.
   const forward=V().set(0,0,1).applyQuaternion(frame);
   forward.addScaledVector(direction,-forward.dot(direction)).normalize();
   bend.lerp(forward,.83*T.MathUtils.smoothstep(footRoll,0,.17)).normalize();
  }
  if(palmAlong){
   // Swivel the elbow around the shoulder-to-wrist line. The hand can keep
   // its real contact point while the forearm follows the back of the hand.
   const toward=palmAlong.clone().negate().addScaledVector(direction,palmAlong.dot(direction));
   const deviation=tip.clone().sub(middle).angleTo(palmAlong);
   if(toward.lengthSq()>.001){
    toward.normalize();
    const angle=Math.atan2(direction.dot(V().crossVectors(bend,toward)),bend.dot(toward));
    const swivel=T.MathUtils.clamp(angle,-.76,.76)*T.MathUtils.smoothstep(deviation,.40,1.05);
    bend.applyAxisAngle(direction,swivel);
   }
  }
  if(deskPole){
   deskPole.addScaledVector(direction,-deskPole.dot(direction)).normalize();
   const swivel=Math.atan2(direction.dot(V().crossVectors(bend,deskPole)),bend.dot(deskPole));
   bend.applyAxisAngle(direction,swivel*T.MathUtils.smoothstep(poleWeight,0,.55));
  }
  const along=(upper*upper+distance*distance-lower*lower)/(2*distance),rise=Math.sqrt(Math.max(0,upper*upper-along*along));
  // Solve one link at a time. Only the next link needs to move before
  // the second solve. Update the fingers once, after restoring wrist roll.
  save(end);
  aim(a,b,origin.clone().addScaledVector(direction,along).addScaledVector(bend,rise),false);
  b.updateWorldMatrix(false,false);end.updateWorldMatrix(false,false);
  aim(b,end,origin.addScaledVector(direction,distance),false);
  end.quaternion.copy(worldRotation(end.parent).invert().multiply(rotation));
  b.updateWorldMatrix(false,true);
 }
 return {
  restore(){for(const [b,q] of saved)b.quaternion.copy(q);saved.clear();bones.Spine.position.copy(spinePosition);model.scale.copy(sourceScale);model.position.copy(sourcePosition);armRoots.forEach((b,i)=>{b.scale.copy(armScales[i]);if(shouldersShifted)mounts[i].position.copy(armOffsets[i]);});shouldersShifted=false;},
  apply({post=0,wrap=0,tail=0,classroomDesk:ordinary=false,restDesk=null,freeHandDesk=null,cutStudy=false,seated,crawling,restraint,dt,reset,tableSupport=true,pairedHands=false,deskArms=false,schoolChair=false,emptyLeft=0,emptyRight=0,walking=false,heelLift=0,freeSwing=0,studyPose,writingTip,lookYaw=0}){
   // The seated clip changes immediately. Switch pelvis, shoulder mounts
   // and desk supports on the same frame as the new book or pen target.
   const seatCut=reset||(cast&&cutStudy);
   seatedBlend=seatCut?(seated?1:0):T.MathUtils.damp(seatedBlend,seated?1:0,10,dt);
   group.getWorldQuaternion(frame);
   local.copy(group.matrixWorld).invert();
   // The ponytail can unfold as soon as the student leaves the timber.
   // Releasing control alone does not move the pupil away from the post.
   if(cast==='ponytail'&&restraint==='bound'){
    (tailPost??=V()).set(0,0,-.39).applyMatrix4(group.matrixWorld);
   }else if(tailPost){
    const pole=tmpPosition.copy(tailPost).applyMatrix4(local);
    const gap=Math.hypot(pole.x,pole.z+.35);
    if(gap>=.30||restraint!=='free'||crawling||seated)tailPost=null;
    else tail=1-T.MathUtils.smoothstep(gap,.16,.30);
   }
   for(const mesh of jacketMeshes){
    const {SeatedJacket,PostTail}=mesh.morphTargetDictionary;
    mesh.morphTargetInfluences[SeatedJacket]=seatedBlend;
    if(PostTail!==undefined)mesh.morphTargetInfluences[PostTail]=tail;
   }
   model.updateMatrixWorld(true);
   const resting=restDesk&&seated&&!crawling&&restraint==='free';
   const atChair=seated&&schoolChair&&!crawling&&restraint==='free';
   pairedBlend=seatCut?Number(pairedHands):T.MathUtils.damp(pairedBlend,Number(pairedHands),10,dt);
   const lean=atChair?(studyPose==='writing'?seatFit.writeLean:studyPose==='reading'?seatFit.readLean:studyPose==='pen'?.65:0):0;
   chairBlend=seatCut?Number(atChair):T.MathUtils.damp(chairBlend,Number(atChair),12,dt);
   writingLean=reset||cutStudy?lean:T.MathUtils.damp(writingLean,lean,7,dt);
   const onPage=Number(atChair&&studyPose==='writing'&&Boolean(writingTip));
   // A phone or twirling pen is still moving when the Write clip takes
   // over. Ease the extra desk reach through that overlap. Study cuts land
   // on the paper on their first frame.
   writingReach=reset||cutStudy||!atChair?onPage:T.MathUtils.damp(writingReach,onPage,6,dt);
   const support={};for(const side of ['Left','Right'])for(const part of ['Hand','Foot']){const b=bones[side+part];if(b)support[side+part]={position:point(b).applyMatrix4(local),rotation:worldRotation(b)};}
   if(writingTip)nibFromWrist.copy(writingTip).sub(support.RightHand.position);
   const pivot=point(bones[restraint==='carried'?'Neck':'Hips']).applyMatrix4(local);
   const anchorY=restraint==='carried'?pivot.y:pivot.y*seatedBlend;
   model.scale.copy(sourceScale).multiplyScalar(factor);model.position.copy(sourcePosition);model.position.y+=anchorY*(1-factor);
   // The original seated clips were fitted to a lower chair. Settle onto
   // this seat board, then solve the shoes and working hands independently.
   const fit=cast&&atChair&&resting&&restDesk.top===classroomDesk.top&&restDesk.wristZ===classroomDesk.wristZ
    ?seatedRestFit[variant]:null;
   const hipLift=seatFit.lift+(fit?.lift??0);
   // Keep the same hip support through pen, reading and writing cuts.
   // The calibrated desk-rest pose already includes its own seat offset.
   const seatBack=atChair&&!fit?(seatFit.seatBack??0):0;
   const seatForward=(seatFit.forward+(fit?.forward??0)-seatBack)*chairBlend;
   model.position.y+=(.063+hipLift)*chairBlend;
   const postFit=post>0?postFits[variant]:null;
   model.position.z+=seatForward;
   if(postFit){
    // Set the hips and feet a little closer to the timber. Cancel the
    // small bend at the upper spine so the head and neck stay upright.
    model.position.z-=postFit.back*post;
    outAxis.set(1,0,0).applyQuaternion(frame);
    // A turned head needs slightly more clearance over its shoulder.
    const yaw=Math.abs(Math.atan2(Math.sin(lookYaw),Math.cos(lookYaw)));
    const settle=(.10+.072*T.MathUtils.smoothstep(yaw,0,.45))*post;
    turnJoint(bones.Spine,outAxis,settle);
    turnJoint(bones.Spine2,outAxis,-settle);
    model.updateMatrixWorld(true);
    shouldersShifted=true;
    for(const [i,mount] of mounts.entries()){
     armOffsets[i].copy(mount.position);
     // Rotate the standing clavicle about its own joint on a fixed
     // radius. The sleeve keeps the same reach as the free student.
     const sign=i===0?1:-1,shoulder=mount.parent;
     spread.set(sign*(shoulderFit[0]+(hasGlasses?.020:.016)),shoulderFit[1],hasGlasses||variant==='ponytail'?-.007:0);
     mount.getWorldPosition(shoulderWorld).add(spread.multiplyScalar(post).applyQuaternion(frame));
     mount.position.copy(shoulder.worldToLocal(shoulderWorld));
     turnJoint(shoulder,outAxis.set(0,1,0).applyQuaternion(frame),sign*postFit.swing*post);
    }
   }
   armRoots.forEach((b,i)=>b.scale.copy(armScales[i]).multiplyScalar(1/factor));model.updateMatrixWorld(true);
   // A relaxed student's sleeves hang just outside the wide jacket, with
   // the wrist below its hem. Desk poses keep their calibrated arm roots.
   const writingDesk=ordinary&&atChair&&cast&&studyPose==='writing' ? writingSupports[variant] : null;
   if(jacketMeshes.length&&!crawling&&restraint==='free'&&(seatedBlend<.9999||writingDesk)){
    shouldersShifted=true;basis.copy(frame);
    outAxis.set(0,0,1).applyQuaternion(basis);
    for(const [i,arm] of armRoots.entries()){
     const mount=mounts[i];armOffsets[i].copy(mount.position);
     const sign=i===0?1:-1;
     const relaxed=i===0?emptyLeft:emptyRight;
     // The walking clip already spreads the arms. Reserve the larger
     // socket offset for the relaxed pose so the cuffs clear the hips.
     const lift=hasGlasses&&walking ? .022 : 0;
     const back=cast&&(hasGlasses||variant==='ponytail') ? -.007*relaxed : 0;
     const clearance=walking&&cast ? (hasGlasses ? .002 : .003)
      : (hasGlasses ? .020 : .016)*(walking ? 1 : relaxed);
     spread.set(sign*(cast?shoulderFit[0]+clearance:.059),cast?shoulderFit[1]+lift:-.043,back)
      .multiplyScalar(1-seatedBlend);
     // Bring the supporting shoulder over the page before solving the arm.
     if(writingDesk&&i===0){
      spread.x+=writingDesk.socket*seatedBlend;
      spread.y+=(writingDesk.lift??.021)*seatedBlend;
      spread.z-=(writingDesk.back??0)*seatedBlend;
     }
     mount.getWorldPosition(shoulderWorld).add(spread.applyQuaternion(basis));
     mount.position.copy(mount.parent.worldToLocal(shoulderWorld));
     mount.updateWorldMatrix(false,false);
     if(relaxed>.0001){
      save(arm);
      arm.parent.getWorldQuaternion(armParent);
      outTurn.setFromAxisAngle(outAxis,sign*sleeveClearance*relaxed*(1-seatedBlend));
      outTurn.multiply(armParent).premultiply(armParent.invert());
      arm.quaternion.premultiply(outTurn);
      // Keep the sleeve outside the jacket but let the fingers hang by the thigh.
      if(palmReturn){
       const wrist=i===0?bones.LeftHand:bones.RightHand;
       save(wrist);
       wrist.parent.getWorldQuaternion(armParent);
       outTurn.setFromAxisAngle(outAxis,-sign*palmReturn*relaxed*(1-seatedBlend));
       wrist.quaternion.premultiply(outTurn.multiply(armParent).premultiply(armParent.invert()));
      }
     }
     arm.updateWorldMatrix(false,true);
    }
   }
   // Keep the deeper jaw clear of the phone while the wrist stays on its
   // authored contact target. The seat and the lower body are unchanged.
   if(cast==='boy'&&pairedBlend*seatedBlend>.001){
    const spine=bones.Spine,point=spine.getWorldPosition(V());
    point.y+=.008*pairedBlend*seatedBlend;
    spine.position.copy(spine.parent.worldToLocal(point));spine.updateWorldMatrix(false,true);
   }
   // Sit further onto the front of the seat without pulling the shoulders
   // into the book. Keep the upper body's established desk reach in world space.
   if(chairBlend>.001){
    const spine=bones.Spine;
    const back=V().set(0,-hipLift*chairBlend,.028*chairBlend-seatForward).applyQuaternion(frame);
    spine.position.copy(spine.parent.worldToLocal(spine.getWorldPosition(V()).add(back)));
    spine.updateWorldMatrix(false,true);
   }
   // Raise the seated chest slightly without moving the pelvis off the chair.
   // A small forward lean keeps the existing tabletop contacts within reach;
   // elbows solve to those exact contacts without stretching either limb.
   const upperSupport=tableSupport?1:writingReach;
   if(upperSupport>.001&&seatedBlend>.001&&restraint==='free'){
    const spine=bones.Spine;
    // Avoid lifting the shoulders a second time when the palms meet the desk.
    // The existing arm solver still anchors each palm independently.
    const sitUpright=resting?(fit ? .019 : atChair ? .079 : .025):0;
    const lift=new T.Vector3(0,(.05-.037*chairBlend)*seatedBlend*upperSupport+sitUpright,resting?restDesk.wristZ-.328:0).applyQuaternion(frame);
    const center=point(spine).add(lift);
    // A seated writer's pen target used to pull the waist behind the
    // pelvis, then bend the chest forward again. Rotate that same link
    // over the hips. Feet and hands still use the solved world targets.
    const writing=studyPose==='writing',reading=studyPose==='reading';
    const supported=cast&&ordinary&&atChair&&(resting||writing||reading);
    let incline=0;
    if(supported){
     const hips=point(bones.Hips),length=center.distanceTo(hips);
     // The hips keep their original support. Uncurl the chest at a
     // school desk, before solving the book, pen and palm contacts.
     const tilt=resting ? .038 : .025;
     const up=V().set(0,Math.cos(tilt),Math.sin(tilt)).applyQuaternion(frame);
     center.copy(hips).addScaledVector(up,length+(writing ? 0 : reading ? .125 : .066));
     incline=writing ? (writingDesk?.incline??.130) : reading ? .145 : .036;
    }
    spine.position.copy(spine.parent.worldToLocal(center));spine.updateWorldMatrix(false,true);
    const headRotation=bones.Head.getWorldQuaternion(Q()),world=frame,parent=spine.parent.getWorldQuaternion(Q()),turn=Q().setFromAxisAngle(new T.Vector3(1,0,0).applyQuaternion(world),(.11*seatedBlend-.073*chairBlend)*upperSupport+(resting?(atChair?.164:.24):0)+.115*writingLean+.027*writingReach-incline);
    if(writingReach>.0001)turn.premultiply(Q().setFromAxisAngle(V().set(0,0,1).applyQuaternion(world),(writingDesk?.roll??.055)*writingReach));
    if(atChair&&studyPose==='listening'){
     // Let the shoulders follow a glance at the teacher while the pelvis
     // stays on the seat and the hands keep their recorded desk contacts.
     const twist=T.MathUtils.clamp(lookYaw,-.72,.72)*.31;
     turn.premultiply(Q().setFromAxisAngle(new T.Vector3(0,1,0).applyQuaternion(world),twist));
    }
    save(spine);spine.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));spine.updateWorldMatrix(false,true);
    // Tip the upper chest over the notes without pushing the jacket
    // into the front edge. The pen, wrists and head keep their targets.
    if(supported&&(reading||writing)&&bones.Spine1){
     const shoulder=bones.Spine1,base=shoulder.parent.getWorldQuaternion(Q());
     const bend=Q().setFromAxisAngle(V().set(1,0,0).applyQuaternion(frame),reading ? .077 : .14);
     save(shoulder);
     shoulder.quaternion.premultiply(base.clone().invert().multiply(bend).multiply(base));
     shoulder.updateWorldMatrix(false,true);
    }
    save(bones.Head);bones.Head.quaternion.copy(bones.Head.parent.getWorldQuaternion(Q()).invert().multiply(headRotation));bones.Head.updateWorldMatrix(false,true);
   }
   for(const side of ['Left','Right']){
    // The prone rig has already planted each toe in floor coordinates.
    // Reusing the pre-scale ankle height would float the shorter shoe.
    if(restraint==='free'&&!crawling){
     const foot=support[side+'Foot'],target=foot.position.clone();target.x*=factor;target.z*=factor;
     let footRoll=0;
     if(chairBlend>.001){
      const sideSign=side==='Left'?1:-1;
      if(fit){
       target.y=T.MathUtils.lerp(target.y,fit.ankleY,chairBlend);
       target.z=T.MathUtils.lerp(target.z,fit.ankleZ,chairBlend);
      }else{
       target.y+=seatFit.ankleLift*chairBlend;
       target.z+=(sideSign*.009+seatFit.ankleForward)*chairBlend;
      }
      target.x+=sideSign*.009*chairBlend;
      const across=V().set(1,0,0).applyQuaternion(frame);
      foot.rotation.premultiply(Q().setFromAxisAngle(across,(fit ? .215 : .18+sideSign*.025)*chairBlend));
     }else if(heelLift>.0001){
      const other=support[side==='Left'?'RightFoot':'LeftFoot'];
      const push=T.MathUtils.smoothstep(-target.z,.055,.21);
      const lifted=T.MathUtils.smoothstep(foot.position.y-other.position.y,-.012,.06);
      const swing=T.MathUtils.smoothstep(-target.z,-.115,.146);
      const pivot=heelLift*.155*push;
      const angle=pivot+heelLift*.27*lifted*swing;
      if(angle>.0001){
       footRoll=angle;
       // Rotate the ankle target and the shoe together. The IK solve
       // takes up the changed reach at the knee without scaling the leg.
       const [toe,heel]=toePivot,s=Math.sin(angle),c=1-Math.cos(angle);
       // Use existing clearance for part of the roll in the air.
       // The grounded toe stays planted and a walk keeps a lower arc
       // than the folded leg of a sprint.
       target.y+=s*toe-c*heel-.25*toe*(angle-pivot)*lifted;
       // Once airborne the foot rotates around the ankle. Moving
       // it forward again there would insert a second step reversal.
       target.z+=Math.sin(pivot)*heel+(1-Math.cos(pivot))*toe;
       foot.rotation.premultiply(Q().setFromAxisAngle(outAxis.set(1,0,0).applyQuaternion(frame),angle));
      }
     }
     limb(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],target.applyMatrix4(group.matrixWorld),foot.rotation,null,null,0,footRoll);
    }
    const hand=support[side+'Hand'];
    if(freeSwing>.0001&&seatedBlend<.001){
     // Keep the fingers hanging below the leading wrist. Retain the
     // original arm swing, including the delay at the rear of the step.
     const wrist=bones[side+'Hand'];
     const roll=freeSwing*.43*T.MathUtils.smoothstep(hand.position.z,-.06,.22);
     if(roll>.0001){
      save(wrist);
      const across=outAxis.set(1,0,0).applyQuaternion(frame);
      wrist.parent.getWorldQuaternion(armParent);
      outTurn.setFromAxisAngle(across,roll);
      wrist.quaternion.premultiply(outTurn.multiply(armParent).premultiply(armParent.invert()));
      wrist.updateWorldMatrix(false,true);
     }
    }
    const shoulder=bones[side+'Shoulder'];
    if(writingReach>.0001&&shoulder){
     const sign=side==='Left'?1:-1;
     const world=frame,parent=shoulder.parent.getWorldQuaternion(Q());
     const turn=Q().setFromAxisAngle(V().set(0,1,0).applyQuaternion(world),-sign*(side==='Left'?.32:penShoulder)*writingReach);
     save(shoulder);shoulder.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
     shoulder.updateWorldMatrix(false,true);
     if(side==='Right'){
      // Protract the collar so the bent elbow clears the near desk edge.
      const reach=V().set(0,hasGlasses?.046:.024,.042).multiplyScalar(writingReach).applyQuaternion(world);
      aim(shoulder,bones.RightArm,bones.RightArm.getWorldPosition(V()).add(reach));
     }
    }
    const left=side==='Left';
    const supportDesk=resting?restDesk:atChair&&left?freeHandDesk:null;
    if(supportDesk){
     hand.position.set((left?1:-1)*supportDesk.spread,supportDesk.top+.052,supportDesk.wristZ);
     // Let the heel of the palm bear weight along with the relaxed fingers.
     const across=V().set(1,0,0).applyQuaternion(frame);
     // The shorter forearms need a flatter wrist to keep the cuff off the wood.
     const wristPitch=fit&&hasGlasses ? -.010 : -.085;
     hand.rotation.premultiply(Q().setFromAxisAngle(across,wristPitch));
    }
    hand.position.y+=.063*chairBlend*pairedBlend;hand.position.z+=.028*chairBlend*pairedBlend;
    if(writingReach>.0001){
     // Both wrists come across the front edge. Keep the nib on its
     // calibrated stroke plane and ease the other palm onto the paper.
     const paperReach=writingDesk?.reach??seatFit.paperReach??.165;
     hand.position.z+=(side==='Left'?paperReach:penReach)*writingReach;
     if(side==='Left'){
      if(writingDesk)hand.position.x+=.030*writingReach;
      hand.position.y+=(seatFit.paperLift+(writingDesk ? (writingDesk.pad??.003) : 0))*writingReach;
      // Turn within the leaf before pitching the palm onto the paper,
      // so the middle finger continues along the bent forearm.
      if(writingDesk)hand.rotation.premultiply(Q().setFromAxisAngle(V().set(0,1,0).applyQuaternion(frame),-.34*writingReach));
      const forward=V().set(0,0,1).applyQuaternion(frame);
      hand.rotation.premultiply(Q().setFromAxisAngle(forward,TEXTBOOK.leafYaw*writingReach));
     }else{
      // Cant the writing grip about its actual nib, then move the contact
      // along the sloped page. The barrel and finger pads rotate together.
      const turn=Q().setFromAxisAngle(V().set(1,0,0),penCant*writingReach);
      const dx=penMargin*writingReach,tipX=hand.position.x+nibFromWrist.x;
      hand.position.add(nibFromWrist).sub(nibFromWrist.clone().applyQuaternion(turn));
      hand.position.x+=dx;
      hand.position.y+=writingPageY(tipX+dx)-writingPageY(tipX);
      hand.rotation.premultiply(frame.clone().multiply(turn).multiply(frame.clone().invert()));
     }
    }
    if(((tableSupport||pairedHands||side==='Right'||writingReach>.001)&&seatedBlend>.001)||crawling||restraint==='bound'){
     const current=point(bones[side+'Hand']).applyMatrix4(local),weight=crawling||restraint==='bound'?1:seatedBlend*(tableSupport||pairedHands||side==='Right'?1:T.MathUtils.smoothstep(writingReach,0,.6));
     const palmAlong=deskArms&&seated&&restraint==='free'&&!crawling
      ?point(bones[side+'HandMiddle1']).sub(point(bones[side+'Hand'])).normalize():null;
     // Preserve both fingertip targets and solve only the elbow swivel.
     // With an upright book a hanging elbow would cross the desktop.
     const reading=atChair&&studyPose==='reading';
     const paperElbow=writingDesk?.elbow??supportElbow;
     // Resizing the body changes the shoulder-to-wrist distance. Keep
     // the elbow out to the side as the bound hands reach behind the back.
     const atPost=cast&&restraint==='bound';
     if(postFit){
      const {width,height,z}=postFit;
      const flank=side==='Left'?1:-1;
      hand.position.lerp(V().set(flank*T.MathUtils.lerp(.277,width,wrap),height,z),post);
     }
     const postWeight=atPost?T.MathUtils.smoothstep(post,.89,1):0;
     const deskBend=atPost ? .09 : reading ? (cast&&ordinary ? -.2 : .36) : supportDesk ? -.16 : writingReach>.0001 ? (left?paperElbow:penElbow) : null;
     const deskPole=deskBend===null?null:V().set(side==='Left'?1:-1,deskBend,0).applyQuaternion(frame);
     const upper=bones[side+'Arm'],fore=bones[side+'ForeArm'],wrist=bones[side+'Hand'];
     current.lerp(hand.position,weight);limb(upper,fore,wrist,current.applyMatrix4(group.matrixWorld),hand.rotation,palmAlong,deskPole,atPost?postWeight:reading||supportDesk?1:writingReach);
     if(supportDesk){
      const bottom=deskSkin[side](),height=group.matrixWorld.elements[13]+supportDesk.top;
      if(Number.isFinite(bottom)){
       const target=point(wrist);
       // As the fingers uncurl the contact can shift to the heel of
       // the palm, letting a thick cuff dip into the tabletop. Roll the
       // wrist about the desk, then find the new lowest finger pad.
       const contact=height+.002;
       const clearance=target.y-bottom+.002;
       if(ordinary&&fit&&clearance<.075){
        const pitch=Math.min(.33,(.075-clearance)*15);
        hand.rotation.premultiply(Q().setFromAxisAngle(V().set(1,0,0).applyQuaternion(frame),pitch));
        limb(upper,fore,wrist,target,hand.rotation);
        target.y+=contact-deskSkin[side]();
       }else target.y+=contact-bottom;
       limb(upper,fore,wrist,target,hand.rotation);
      }
     }
    }
   }
   if(cast&&restraint==='bound'){
    for(const {bone,rotation} of postJoints)rotation.copy(bone.quaternion);
    postZ=model.position.z;
    returnTime=.21;
   }else if(returnTime>0){
    // No rescue action: fade the last joint rotations directly to idle.
    // Walking or picking up an item takes control immediately.
    if(reset||seated||crawling||walking||restraint!=='free'||!emptyLeft||!emptyRight)returnTime=0;
    else{
     returnTime=Math.max(0,returnTime-dt);
     const mix=T.MathUtils.smoothstep(returnTime,0,.21);
     // Return the body and both hands together so the wrists clear the wood.
     model.position.z=T.MathUtils.lerp(model.position.z,postZ,mix);
     for(const {bone,rotation} of postJoints){
      save(bone);bone.quaternion.slerp(rotation,mix);
     }
     model.updateMatrixWorld(true);
    }
   }
  },
  diagnostics:()=>({height:STUDENT_PROPORTIONS.height,factor,seatedBlend})
 };
}
