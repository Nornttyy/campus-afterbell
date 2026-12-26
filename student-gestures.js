import {createSkinContact} from './skin-contact68.js';
import * as T from './vendor/three.module.js';
import {handFrame,createFingerRig} from './hand-motion.js?v=campus-337&rev=337';
import {TEXTBOOK,studyBookPose} from './study-book58.js?v=campus-281&rev=281';
import {createPenFingerContact} from './pen-motion.js?v=campus-117&rev=191';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
const armName=/^(Left|Right)(Shoulder|Arm|ForeArm|Hand.*)$/;

// Measured on each skinned hand. The thumb pad touches the print while the
// curled fingers meet the opposite face of that same book corner.
const readingGrip={
 boy: {
  Left: {depth:0.0618,thumb:[0.404,-0.0189,0.3104,0.8603]},
  Right: {depth:0.0596,thumb:[-0.361,-0.0447,-0.2831,0.8874]},
 },
 girl: {
  Left: {depth:0.0545,thumb:[-0.5032,-0.0206,-0.029,0.8635]},
  Right: {depth:0.0608,thumb:[-0.0441,-0.1082,0.3807,0.9173]},
 },
 glasses: {
  Left: {depth:0.0708,thumb:[-0.2307,-0.0621,-0.1449,0.9602]},
  Right: {depth:0.0754,thumb:[-0.0006,0.0068,0.2741,0.9617]},
 },
 ponytail: {
  Left: {depth:0.0664,thumb:[-0.1824,0.0157,0.0228,0.9828]},
  Right: {depth:0.0493,thumb:[-0.1458,-0.1134,0.2999,0.9359]},
 },
};

// Reading lengthens the two arm segments along their rig axes to reach the desk.
export function createStudentGestures(group,bones,clips,attachments){
 const saved=new Map(),previous=new Map(),sideBlend={Left:0,Right:0};let blend=0,typingBlend=0,lastMood=null,settled=0;
 const armLengths=new Map();
 const managed=Object.entries(bones).filter(([name])=>armName.test(name)).map(([,b])=>b);
 const seatedHands={Left:[],Right:[]};
 for(const track of clips.find(clip=>clip.name==='Sit')?.tracks??[]){
  const name=track.name.replace(/^mixamorig[:_]?/,'').replace(/\.quaternion$/,'');
  if(track.name.endsWith('.quaternion')&&armName.test(name)&&bones[name]){
   seatedHands[name.startsWith('Left')?'Left':'Right'].push([bones[name],Q().fromArray(track.createInterpolant().evaluate(0))]);
  }
 }
 const fingerRig=createFingerRig(group,bones,'Right');
 const typingRigs={Left:createFingerRig(group,bones,'Left'),Right:fingerRig},typingTips={Left:[],Right:[]};
 const readingTips=Object.fromEntries(['Left','Right'].map(side=>[side,createPenFingerContact(group,bones,{side,finger:'Middle'})]));
 const thumbTip=createPenFingerContact(group,bones,{side:'Left',finger:'Thumb'});
 let phoneFitted=false;
 group.traverse(mesh=>{if(!mesh.isSkinnedMesh)return;const {skinIndex,skinWeight}=mesh.geometry.attributes;
  for(const side of ['Left','Right']){
   const tip=bones[side+'HandIndex3'],joint=mesh.skeleton.bones.indexOf(tip),origin=tip.getWorldPosition(V()),axis=origin.clone().sub(tip.parent.getWorldPosition(V())).normalize(),candidates=[];let furthest=-Infinity;
   for(let i=0;i<skinIndex.count;i++){let weight=0;for(let k=0;k<4;k++)if(skinIndex.getComponent(i,k)===joint)weight+=skinWeight.getComponent(i,k);if(weight<.35)continue;const d=mesh.getVertexPosition(i,V()).applyMatrix4(mesh.matrixWorld).sub(origin).dot(axis);furthest=Math.max(furthest,d);candidates.push({mesh,index:i,d,sample:createSkinContact(mesh,i)});}
   // Cache only the real index tip skin. Choosing the underside after posing
   // makes contact independent of each imported rig's local finger axes.
   typingTips[side].push(...candidates.filter(p=>p.d>furthest-.018));
  }
 });
 const tmpPosition=V(),tmpScale=V();
 function rotationOf(bone){
  const rotation=Q();
  bone.matrixWorld.decompose(tmpPosition,rotation,tmpScale);
  return rotation;
 }
 function aim(bone,child,target){
  const origin=V().setFromMatrixPosition(bone.matrixWorld);
  const from=V().setFromMatrixPosition(child.matrixWorld).sub(origin).normalize();
  const to=target.clone().sub(origin).normalize(),parent=rotationOf(bone.parent);
  const delta=Q().setFromUnitVectors(from,to);
  bone.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent));
  bone.updateWorldMatrix(false,true);
 }
 function arm(side,target,poleHint=null){
  const shoulder=bones[side+'Arm'],elbow=bones[side+'ForeArm'],wrist=bones[side+'Hand'];
  // One wrist read updates the shoulder and elbow as well.
  const end=wrist.getWorldPosition(V()),root=V().setFromMatrixPosition(shoulder.matrixWorld),middle=V().setFromMatrixPosition(elbow.matrixWorld);
  const upper=root.distanceTo(middle),lower=middle.distanceTo(end),direction=target.clone().sub(root),d=T.MathUtils.clamp(direction.length(),Math.abs(upper-lower)+.005,upper+lower-.005);direction.normalize();target=root.clone().addScaledVector(direction,d);
  // Elbows hang beneath the shoulders; the former outward pole made wrists
  // fold ninety degrees while both arms looked like they were holding a tray.
  const sign=side==='Left'?1:-1,pole=(poleHint||V(sign*.14,-1,-.04)).clone().applyQuaternion(group.getWorldQuaternion(Q()));pole.addScaledVector(direction,-pole.dot(direction)).normalize();
  const along=(upper*upper+d*d-lower*lower)/(2*d),height=Math.sqrt(Math.max(0,upper*upper-along*along));
  aim(shoulder,elbow,root.clone().addScaledVector(direction,along).addScaledVector(pole,height));aim(elbow,wrist,target);
 }
 function orient(side,along,dorsal){
  group.updateMatrixWorld(true);const frame=handFrame(bones,side),current=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(frame.across,frame.along,frame.normal));
  const y=along.clone().normalize(),z=dorsal.clone().addScaledVector(y,-dorsal.dot(y)).normalize(),x=V().crossVectors(y,z).normalize(),target=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)),wrist=bones[side+'Hand'],parent=wrist.parent.getWorldQuaternion(Q());
  wrist.quaternion.premultiply(parent.clone().invert().multiply(target.multiply(current.invert())).multiply(parent));wrist.updateWorldMatrix(false,true);
 }
 function restSeatedHand(side){for(const [bone,rotation] of seatedHands[side])bone.quaternion.copy(rotation);group.updateMatrixWorld(true);}
 function hold(side,{seated,mood,time,lowSnack=false,nearCenter=false}){
  const shoulder=bones[side+'Arm'].getWorldPosition(V()),elbow=bones[side+'ForeArm'].getWorldPosition(V()),wrist=bones[side+'Hand'].getWorldPosition(V()),reach=shoulder.distanceTo(elbow)+elbow.distanceTo(wrist),root=group.worldToLocal(shoulder.clone()),sign=side==='Left'?1:-1;
  const food=['snack','drink','burger'].includes(mood);
  // Food keeps the requested small up/down use, never a mouth-reaching action.
  const bob=food?.0175*(1-Math.cos(time*Math.PI/ .6)):0;
  const phone=mood==='phone'&&seated;
  const local=V(nearCenter?sign*.015:root.x-sign*.025,root.y-(phone?.115:.035)+bob,root.z+reach*(phone?.72:.63)-(phone?.067:0));
  if(lowSnack){
   // Rest the packet outside the line from the bowed head to the desktop.
   // Only the wrist target changes; the authored prop mount and fingers follow.
   local.x+=sign*.075;local.y-=seated?.148:.18;local.z-=.055;
  }
  arm(side,group.localToWorld(local));
  // The oversized source head extends below its Head bone. Keep the phone
  // almost flat above the desk, with actual palms below the chin rather than
  // merely placing the wrist below the neck joint.
  const rotation=group.getWorldQuaternion(Q());orient(side,V(0,phone?.435:.76,phone?.90:.65).normalize().applyQuaternion(rotation),V(0,phone?-.90:-.65,phone?.435:.76).normalize().applyQuaternion(rotation));
 }
 function restThumbOnPhone(anchor){
  anchor.updateWorldMatrix(true,false);
  const fit=attachments.left.phone,rotation=Q().setFromEuler(new T.Euler(...fit.rotation)),key=V(-.024,-.016,.016);
  if(!phoneFitted){
   // Fit the handset once so the resting thumb meets the glass on this rig.
   const base=anchor.worldToLocal(bones.LeftHandThumb1.getWorldPosition(V()));
   const last=anchor.worldToLocal(bones.LeftHandThumb3.getWorldPosition(V()));
   const rest=anchor.worldToLocal(thumbTip()),prior=key.clone().applyQuaternion(rotation).add(V().fromArray(fit.position));
   const reach=base.distanceTo(last)+last.distanceTo(rest);
   const contact=prior.sub(base).setLength(reach*.73).add(base);
   fit.position=contact.sub(key.clone().applyQuaternion(rotation)).toArray();phoneFitted=true;
  }
  const target=anchor.localToWorld(key.applyQuaternion(rotation).add(V().fromArray(fit.position)));
  // Only the three thumb joints move in this contact solve.
  bones.LeftHandThumb1.updateWorldMatrix(true,true);
  for(let pass=0;pass<8;pass++)for(const n of [3,2,1]){
   const joint=bones['LeftHandThumb'+n],base=V().setFromMatrixPosition(joint.matrixWorld),pad=thumbTip(),from=pad.sub(base),to=target.clone().sub(base);
   if(from.lengthSq()<1e-8||to.lengthSq()<1e-8)continue;
   const turn=Q().setFromUnitVectors(from.normalize(),to.normalize()),parent=rotationOf(joint.parent);
   joint.quaternion.premultiply(parent.clone().invert().multiply(Q().slerp(turn,.8)).multiply(parent));joint.updateWorldMatrix(false,true);
  }
 }
 function typingPoint(side,worldReady=false){
  if(!worldReady)group.updateMatrixWorld(true);let low=Infinity,point=null;const inverse=group.matrixWorld.clone().invert();
  for(const sample of typingTips[side]){const p=sample.sample(V()).applyMatrix4(inverse);if(p.y<low){low=p.y;point=p;}}
  return point?group.localToWorld(point):bones[side+'HandIndex3'].getWorldPosition(V());
 }
 function deskLean(weight,reading=0){
  // Rotate in the student's sagittal plane, including at side-facing desks.
  const axis=V(1,0,0).applyQuaternion(group.getWorldQuaternion(Q()));
  const neckReach=.40*reading;
  // The neck carries the skull forward from the collar. Counter-rotate at
  // the skull so the later gaze layer can independently aim at the page.
  const rotations=[['Spine',.22*weight],['Spine1',.18*weight],
   ['Neck',neckReach-.16*weight],['Head',-neckReach-.24*weight]];
  for(const [name,angle] of rotations){
   const bone=bones[name];if(!bone)continue;
   saved.set(bone,bone.quaternion.clone());
   const parent=bone.parent.getWorldQuaternion(Q()),turn=Q().setFromAxisAngle(axis,angle);
   bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
   bone.updateWorldMatrix(false,true);
  }
 }
 const taps={Left:V(),Right:V()};
 let tapping=false;
 // Keep a little bend when reaching a book or key. Extend only along the
 // arm segment axes and restore their lengths before sampling the next pose.
 function extendTo(side,goal,slack){
  const upper=bones[side+'Arm'],forearm=bones[side+'ForeArm'],hand=bones[side+'Hand'];
  const shoulder=upper.getWorldPosition(V()),elbow=forearm.getWorldPosition(V());
  const length=shoulder.distanceTo(elbow)+elbow.distanceTo(hand.getWorldPosition(V()));
  const extension=T.MathUtils.clamp((shoulder.distanceTo(goal)+slack)/length,1,1.85);
  if(extension<=1)return;
  for(const joint of [forearm,hand]){
   armLengths.set(joint,joint.position.clone());
   joint.position.multiplyScalar(extension);
  }
  upper.updateWorldMatrix(false,true);
 }
 function settleOnKey(side,contact){
  const wrist=bones[side+'Hand'];
  for(let pass=0;pass<3;pass++){
   const tip=typingPoint(side,true),rotation=rotationOf(wrist);
   const target=V().setFromMatrixPosition(wrist.matrixWorld).add(contact.clone().sub(tip));
   arm(side,target);
   wrist.quaternion.copy(rotationOf(wrist.parent).invert().multiply(rotation));
   wrist.updateWorldMatrix(false,true);
  }
 }
 function keyboard(time,keyRow){
  const character=group.getWorldQuaternion(Q());
  for(const side of ['Left','Right']){
   const left=side==='Left';
   // Alternate nearby keys in offset phrases. Each hand travels a different
   // distance instead of pecking one spot in perfect opposition.
   const phase=time*Math.PI*2.46+.35*Math.sin(time*2.2)+(left?0:Math.PI+.22*Math.sin(time*3.1));
   const tap=(1-Math.cos(phase))*.5;
   const keyOffset=.014*Math.sin(time*(left?2.65:2.1)+(left?.7:2.4));
   for(const d of typingRigs[side].digits){const long=d.finger!=='Thumb',offset={Index:0,Middle:.8,Ring:1.1,Pinky:1.4}[d.finger]||0,wave=(1-Math.cos(phase+offset))*.5,flex=!long?-.28:d.finger==='Pinky'?-.03+.03*wave:d.finger==='Ring'?.01+.04*wave:.05+.05*wave;d.bone.quaternion.copy(d.rest).multiply(Q().setFromAxisAngle(d.axis,flex*[.62,.87,.62][d.n-1]));}
   orient(side,V(0,-.06,1).normalize().applyQuaternion(character),V(0,1,.06).normalize().applyQuaternion(character));
   // The imported open thumb hangs below the palm. Lift its real base toward
   // the keyboard plane instead of letting it cut through the front desktop.
   const thumb=bones[side+'HandThumb1'],parent=thumb.parent.getWorldQuaternion(Q()),turn=Q().setFromAxisAngle(V(0,0,1).applyQuaternion(character),side==='Left'?-.38:.38);thumb.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));group.updateMatrixWorld(true);
   const contact=taps[side].set((left?.075:-.18)+keyOffset,(keyRow?.top??.901)+.001+.009*tap,keyRow?.reach??.535);
   group.localToWorld(contact);
   if(group.userData.cast300){
    const hand=bones[side+'Hand'];
    const goal=hand.getWorldPosition(V()).add(contact.clone().sub(typingPoint(side,true)));
    extendTo(side,goal,.002);
   }
   settleOnKey(side,contact);
  }
 }
 function computerRest(){
  const character=group.getWorldQuaternion(Q());
  for(const side of ['Left','Right']){
   // Rest on the clear front strip of the real computer desk, before the
   // keyboard (z=.51). The source Sit clip leaves the small hands suspended.
   for(const d of typingRigs[side].digits){const flex=d.finger==='Thumb'?-.28:d.finger==='Pinky'?-.09:.03;d.bone.quaternion.copy(d.rest).multiply(Q().setFromAxisAngle(d.axis,flex*[.62,.87,.62][d.n-1]));}
   orient(side,V(0,-.04,1).normalize().applyQuaternion(character),V(0,1,.04).normalize().applyQuaternion(character));
   const thumb=bones[side+'HandThumb1'],parent=thumb.parent.getWorldQuaternion(Q()),turn=Q().setFromAxisAngle(V(0,0,1).applyQuaternion(character),side==='Left'?-.38:.38);thumb.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));group.updateMatrixWorld(true);
   const contact=group.localToWorld(V(side==='Left'?.23:-.23,.864,.425));
   settleOnKey(side,contact);
  }
 }
 function readBook(time,bookPose=null){
  const pose=bookPose||studyBookPose(time),character=group.getWorldQuaternion(Q()),bookRotation=pose.quaternion?Q().fromArray(pose.quaternion):Q().setFromEuler(new T.Euler(...pose.rotation));
  for(const side of ['Left','Right']){
   const sign=side==='Left'?1:-1;
   // Roll the clavicles forward as the hands reach. Leaning the whole head
   // into the textbook used to put the pupils through the printed pages.
   const shoulder=bones[side+'Shoulder'],parent=shoulder.parent.getWorldQuaternion(Q());
   const reach=Q().setFromAxisAngle(V(0,1,0).applyQuaternion(character),-sign*.85);
   shoulder.quaternion.premultiply(parent.clone().invert().multiply(reach).multiply(parent));
   shoulder.updateWorldMatrix(false,true);
   // Curved fingers support the outside cover; the thumb opposes them
   // around its lower outer corner. Use real skin pads, not bone tips.
   const page=Q().setFromAxisAngle(V(0,1,0),sign*TEXTBOOK.leafYaw);
   const orientation=character.clone().multiply(bookRotation).multiply(page);
   for(const d of typingRigs[side].digits){
    const flex={Thumb:.24,Index:.44,Middle:.53,Ring:.59,Pinky:.67}[d.finger];
    d.bone.quaternion.copy(d.rest).multiply(Q().setFromAxisAngle(d.axis,flex*[.60,.87,.50][d.n-1]));
   }
   const fit=(readingGrip[group.userData.character]||readingGrip.boy)[side];
   bones[side+'HandThumb1'].quaternion.multiply(Q().fromArray(fit.thumb).normalize());
   orient(side,V(sign*.04,.20,1).applyQuaternion(orientation),V(sign,.02,.05).applyQuaternion(orientation));
   const size=group.userData.cast300?bones[side+'Hand'].scale.x:1;
   const edge=group.localToWorld(V(sign*(TEXTBOOK.leafWidth-.041*size),.078,fit.depth*size).applyQuaternion(page).applyQuaternion(bookRotation).add(V(...pose.position)));
   const wristGoal=bones[side+'Hand'].getWorldPosition(V()).add(edge).sub(readingTips[side]());
   extendTo(side,wristGoal,.017);
   // Move the wrist and elbow together, preserving the fitted hand rotation.
   for(let k=0;k<3;k++){
    group.updateMatrixWorld(true);
    const wrist=bones[side+'Hand'],rotation=wrist.getWorldQuaternion(Q());
    arm(side,wrist.getWorldPosition(V()).add(edge.clone().sub(readingTips[side]())));
    wrist.quaternion.copy(wrist.parent.getWorldQuaternion(Q()).invert().multiply(rotation));
   }

  }
 }

 return {
  restore(){
   for(const [joint,position] of armLengths)joint.position.copy(position);
   armLengths.clear();
   for(const [bone,rotation] of saved)bone.quaternion.copy(rotation);
   saved.clear();
  },
  // The local hands render separately. Reuse these world-space strokes
  // so their fingertips hit the same keys, in the same phase, as the avatar.
  typingContact(side,out){return tapping?out.copy(taps[side]):null;},
  apply({time,dt,reset,seated,mood,carrying,restraint,bookPose=null,lowSnack=false,keyRow=null}){
   if(mood!==lastMood){reset=true;lastMood=mood;settled=0;}else settled+=dt;
   const typing=seated&&mood==='computer',computerIdle=seated&&mood==='computer-idle',reading=seated&&mood==='reading'&&(bookPose?.active??true),thinking=seated&&['thinking','chat','hero'].includes(mood),ordinary=typing||computerIdle||reading||thinking||['phone','snack','drink','burger'].includes(mood),active=restraint==='free'&&ordinary&&(seated||carrying);
   tapping=active&&typing;
   if(restraint!=='free'){previous.clear();blend=typingBlend=0;sideBlend.Left=sideBlend.Right=0;return;}
   blend=reset?(active?1:0):T.MathUtils.damp(blend,active?1:0,15,dt);
   // Let the torso come back from the keyboard gradually while the hands
   // slide to the desk edge; dropping the parent pose first jerks both arms.
   const readingReach=reading?(bookPose?.contact??1):0;
   // Bring the shoulders forward to meet the book standing on the desk.
   const lean=typing?1:.45*readingReach;
   typingBlend=reset?lean:T.MathUtils.damp(typingBlend,lean,computerIdle?4:15,dt);
   if(typingBlend>.0001)deskLean(typingBlend,readingReach);
   for(const side of ['Left','Right']){
    const owned=active&&(typing||computerIdle||reading||thinking||side==='Left'||seated&&mood==='phone');
    sideBlend[side]=reset||(!seated&&side==='Right')?Number(owned):T.MathUtils.damp(sideBlend[side],Number(owned),15,dt);
   }
   if(!active&&blend<.0001){for(const b of managed)previous.set(b,b.quaternion.clone());return;}
   for(const b of managed)saved.set(b,b.quaternion.clone());
   if(active){
    if(typing)keyboard(time,keyRow);
    else if(computerIdle)computerRest();
    else if(reading)readBook(time,bookPose);
    else if(thinking){restSeatedHand('Left');restSeatedHand('Right');}
    else {hold('Left',{seated,mood,time,lowSnack,nearCenter:mood==='phone'&&seated});
     if(mood==='phone'&&seated)restSeatedHand('Right');
    }
   }
   // Follow continuously on entry, interruption and return. Never reset the
   // limb to the beginning of a gesture when a repeated state is received.
   const rate=computerIdle?3+15*T.MathUtils.smoothstep(settled,0,.6):blend>.98?6+12*T.MathUtils.smoothstep(settled,0,.5):6,alpha=reset||reading&&bookPose?1:1-Math.exp(-rate*dt);
   for(const b of managed){
    const side=b.name.includes('Left')?'Left':'Right',desired=b.quaternion.clone();
    if(sideBlend[side]<.0001){previous.set(b,desired);continue;}
    if(!previous.has(b))previous.set(b,saved.get(b).clone());
    const weight=lowSnack&&side==='Left'?1:alpha;
    b.quaternion.copy(previous.get(b).slerp(desired,weight));previous.set(b,b.quaternion.clone());
   }
   group.updateMatrixWorld(true);
  },
  restThumbOnPhone,diagnostics(){return {blend,thumbTip:lastMood==='phone'?thumbTip().toArray():null,readingTips:lastMood==='reading'?Object.fromEntries(['Left','Right'].map(side=>[side,group.worldToLocal(readingTips[side]()).toArray()])):null,restingTips:lastMood==='computer-idle'?Object.fromEntries(['Left','Right'].map(side=>[side,group.worldToLocal(typingPoint(side)).toArray()])):null,typingTips:lastMood==='computer'?Object.fromEntries(['Left','Right'].map(side=>[side,group.worldToLocal(typingPoint(side)).toArray()])):null};}
 };
}
