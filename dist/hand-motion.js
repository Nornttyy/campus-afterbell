import * as T from './vendor/three.module.js';
import {strugglePose} from './capture-poses.js?v=campus-83&rev=443';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
// Pose the palm using the actual digit bases. The female right rig has its
// transverse axis reversed, so a left/right sign alone is not sufficient.
function basis(along,dorsal){
 const y=along.clone().normalize(),z=dorsal.clone().addScaledVector(y,-dorsal.dot(y)).normalize(),x=V().crossVectors(y,z).normalize();
 return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
}
// Work in the imported anatomical frame, not a guessed Mixamo local X axis.
// Tripo may retain Ring bones for a four-finger hand; animate every weighted
// chain without adding, deleting or changing any visible finger geometry.
export function handFrame(bones,side){
 const wrist=bones[side+'Hand'];if(!wrist)return null;
 const at=name=>bones[side+'Hand'+name]?.getWorldPosition(V());
 const middle=at('Middle1'),index=at('Index1'),pinky=at('Pinky1')||at('Ring1'),thumb=at('Thumb1');
 if(!middle||!index||!pinky||!thumb)return null;
 const along=middle.clone().sub(wrist.getWorldPosition(V())).normalize();
 const radial=thumb.sub(middle);radial.addScaledVector(along,-radial.dot(along)).normalize();
 const across=index.sub(pinky);if(across.dot(radial)<0)across.negate();
 across.multiplyScalar(side==='Left'?1:-1).addScaledVector(along,-across.dot(along)).normalize();
 return {along,across,normal:V().crossVectors(across,along).normalize()};
}
export function createFingerRig(group,bones,side){
 group.updateMatrixWorld(true);const frame=handFrame(bones,side),digits=[];
 if(!frame)return {digits,frame};
 for(const finger of ['Index','Middle','Ring','Pinky','Thumb'])for(let n=1;n<=3;n++){
  const bone=bones[side+'Hand'+finger+n];if(!bone)continue;
  const next=bones[side+'Hand'+finger+(n+1)],previous=bones[side+'Hand'+finger+(n-1)];
  const tangent=next?next.getWorldPosition(V()).sub(bone.getWorldPosition(V())):previous?bone.getWorldPosition(V()).sub(previous.getWorldPosition(V())):frame.along.clone();tangent.normalize();
  // Positive flexion rotates the fingertip toward the palm, never through its back.
  const axis=(finger==='Thumb'?V().crossVectors(frame.normal,tangent).normalize():frame.across.clone().negate()).applyQuaternion(bone.getWorldQuaternion(Q()).invert());
  digits.push({bone,finger,n,rest:bone.quaternion.clone(),axis});
 }
 return {digits,frame};
}
// Additional finger flexion measured on the relaxed, skinned hands above
// the school desk. Angles match each imported rig, in index-to-pinky order.
const deskFlex={
 boy:[[.48,.48,.48,.48],[.48,.48,.48,.44]],
 girl:[[.23,.31,.48,.22],[.26,.28,.48,.32]],
 glasses:[[.22,.26,.48,.48],[.21,.28,.48,.48]],
 ponytail:[[.14,.18,.48,.27],[.08,.10,.48,.11]]
};
export function createStudentHandMotion(group,bones,{seed=0,authoredNeutral=false,authoredTableContact=false,variant}={}){
 group.updateMatrixWorld(true);const hands=[];let restraintBlend=0,applied=false;
 const school=!!group.userData.cast300;
 // Calibrate the thumb fold and palm roll in the imported hand frame.
 const boy=variant==='boy',glasses=variant==='glasses';
 const grip=Q(),digitTurn=Q(),wristRotation=Q(),tmp=V(),size=V();
 for(const [side,sign]of [['Left',1],['Right',-1]]){
  const wrist=bones[side+'Hand'];if(!wrist)continue;
  const rig=createFingerRig(group,bones,side);if(!rig.frame)continue;
  const {along,across,normal}=rig.frame,inv=wrist.getWorldQuaternion(Q()).invert();
  const h={saved:Q(),wrist,sign,side,across:across.clone().applyQuaternion(inv),along:along.clone().applyQuaternion(inv),normal:normal.clone().applyQuaternion(inv),digits:rig.digits,previous:null,idleWeight:0,contactWeight:0,gripWeight:authoredNeutral?0:1,values:{curl:authoredNeutral?.08:.15,rx:0,ry:0,rz:0,thumb:0}};
  for(const d of h.digits){
   d.saved=Q();
   const digit=['Index','Middle','Ring','Pinky'].indexOf(d.finger);
   d.deskCurl=(deskFlex[variant]?.[side==='Left'?0:1]?.[digit]||0)*[.88,.38,.16][d.n-1];
  }
  h.supportBlend=0;
  h.localBasis=basis(h.along,h.normal).invert();
  hands.push(h);
 }
 return{
  restore(){
   if(!applied)return;
   for(const h of hands){
    h.wrist.quaternion.copy(h.saved);
    for(const d of h.digits)d.bone.quaternion.copy(d.saved);
   }
   applied=false;
  },
  apply({time=0,dt=0,reset=false,seated=true,mood='resting',restraint='free',moving=0,carrying=false,capture=null,deskFist=false,sitWeight=1,writeWeight=0}={}){
   const a=reset?1:1-Math.exp(-13*dt),phase=time+seed*.73;
   const freeMood=!seated&&!carrying&&['writing','computer','phone','snack','thinking','chat','hero'].includes(mood)?'resting':mood;
   const kind=capture&&capture.kind!=='free'?capture.kind:restraint==='free'?freeMood:restraint;
   const poseTime=capture?.age??time;
   const struggle=kind==='carried'?strugglePose(poseTime):null;
   const posed=['carried','bound','stunned','recovering'].includes(kind);restraintBlend=T.MathUtils.damp(restraintBlend,posed?1:0,11,dt);
   for(const h of hands){
    const {sign,side,values}=h,right=side==='Right',effort=(struggle?.beat??poseTime*4)+sign*1.8,squeeze=.5+.5*Math.sin(effort),turn=Math.sin(effort-.55),release=.5+.5*Math.sin(effort-1.1);
    // Most of the time a hand simply stays relaxed or holds its contact point.
    // Visible wrist articulation belongs to a gesture, not a constant idle wobble.
    let curl=authoredNeutral?.08:.18,rx=0,ry=0,rz=0,thumb=authoredNeutral?.05:.12,activeGrip=posed;
    if(kind==='writing'){
     activeGrip=right;curl=right?(authoredNeutral?.24:.52):.16;thumb=right?(authoredNeutral?.35:.55):.12;rx=right?.025*Math.sin(phase*5.4):0;
    }else if(['phone','snack'].includes(kind)||(carrying&&restraint==='free'&&kind!=='recovering')){
     const holds=!right||(!authoredNeutral&&carrying);activeGrip=holds;curl=holds?.63:.19;thumb=holds?.56:.15;
    }else if(kind==='carried'){const lift=T.MathUtils.smoothstep(struggle[side.toLowerCase()][1],-.14,.12);curl=.24+.33*lift;thumb=.35+.18*lift;}
    else if(kind==='bound'){
     curl=school?(boy?.40:variant==='ponytail'?.34:.29):.32+.018*squeeze;
     thumb=school?(boy?1.15:.91):.42;
    }
    else if(kind==='stunned'){curl=.22;thumb=.13;}
    else if(kind==='recovering'){curl=.26;thumb=.20;}
    const tableContact=authoredTableContact&&seated&&!posed&&restraint==='free'&&(['resting','writing'].includes(kind)||(right&&kind==='snack'));
    h.contactWeight=reset?(tableContact?1:0):T.MathUtils.damp(h.contactWeight,tableContact?1:0,13,dt);
    if(tableContact){activeGrip=false;rx=0;}
    if(deskFist){activeGrip=true;curl=1.12;thumb=.84;}
    const restingPad=authoredTableContact&&seated&&!carrying&&!posed&&restraint==='free'&&
      (kind==='resting'||kind==='listening'||kind==='writing'&&!right);
    h.supportBlend=reset?Number(restingPad):T.MathUtils.damp(h.supportBlend,Number(restingPad),12,dt);
    for(const[k,v]of Object.entries({curl,rx,ry,rz,thumb}))values[k]=T.MathUtils.lerp(values[k],v,a);
    h.gripWeight=authoredNeutral?(reset?(activeGrip?1:0):T.MathUtils.damp(h.gripWeight,activeGrip?1:0,13,dt)):1;
    h.saved.copy(h.wrist.quaternion);
    if(posed||restraintBlend>.001){
     let along,dorsal;
     if(kind==='carried'){
      // Follow the actual forearm when pulling; relax at the wrist on release.
      // A permanently negative Y target made every sampled pose point down.
      const forearm=h.wrist.getWorldPosition(V()).sub(bones[side+'ForeArm'].getWorldPosition(V())).normalize();
      forearm.applyQuaternion(group.getWorldQuaternion(Q()).invert());
      const pull=T.MathUtils.smoothstep(struggle[side.toLowerCase()][1],-.14,.12);
      along=V(sign*.28,-.76,.35).normalize().lerp(forearm,.12+.79*pull).normalize();
      // Keep a lateral component even when the forearm points
      // forward, so the back of the hand cannot flip through its axis.
      dorsal=V(-sign*(.78+.12*turn),.10+.17*release,.75);
     }
     // Turn the palms towards each other before closing behind the post.
     else if(kind==='bound'){
      const across=school?(glasses?.505:.417):.68,back=school?(glasses?.863:.909):.73;
      along=V(-sign*across,school?-.05:-.04,-back);
      dorsal=V(sign*back,school?(boy?.25:glasses?.18:0):0,-across);
     }
     else if(kind==='stunned'){along=V(sign*.12,-1,.17);dorsal=V(sign*.12,.10,1);}
     else if(kind==='recovering'){along=V(sign*.10,-1,.11);dorsal=V(sign*.12,0,1);}
     const character=group.getWorldQuaternion(Q());
     if(along){const target=basis(along,dorsal);
      target.multiply(h.localBasis);
      // Filter in character space: the palm can lag the moving forearm, but
      // must travel with its carrier through a turn. World-space history left
      // the hand behind, and even reversed it while the recovery faded out.
      h.previous=(h.previous||character.clone().invert().multiply(h.wrist.getWorldQuaternion(Q()))).slerp(target,1-Math.exp(-(struggle?17:kind==='bound'&&school?12:6)*dt));}
     if(h.previous)h.wrist.quaternion.slerp(h.wrist.parent.getWorldQuaternion(Q()).invert().multiply(character).multiply(h.previous),restraintBlend);
    }else h.previous=null;
    // In ordinary standing/walking the back of each hand faces out and its
    // thumb faces forward. Apply only wrist pronation; retain the clip's real
    // shoulder/elbow flexion and follow the forearm instead of locking world Y.
    const idle=!authoredNeutral&&!seated&&!carrying&&!posed&&kind==='resting';
    h.idleWeight=reset?(idle?1:0):T.MathUtils.damp(h.idleWeight,idle?1:0,12,dt);
    if(h.idleWeight>.001){
     const character=group.getWorldQuaternion(Q()),forearm=bones[side+'ForeArm'];
     const along=forearm?h.wrist.getWorldPosition(V()).sub(forearm.getWorldPosition(V())).normalize().applyQuaternion(character.clone().invert()):V(0,-1,0);
     const dorsal=V(sign,0,0).addScaledVector(along,-sign*along.x).normalize();
     const target=basis(along,dorsal).multiply(h.localBasis);
     h.wrist.quaternion.slerp(h.wrist.parent.getWorldQuaternion(Q()).invert().multiply(character).multiply(target),h.idleWeight*(1-restraintBlend));
    }
    h.wrist.quaternion.multiply(Q().setFromAxisAngle(h.across,values.rx));
    for(const d of h.digits){
     d.saved.copy(d.bone.quaternion);
     const stagger=posed&&kind!=='bound'&&d.finger!=='Thumb'?.035*Math.sin(effort-(d.finger==='Index'?0:d.finger==='Middle'?.30:.58)):0;
     const amount=d.finger==='Thumb'?values.thumb*.32:values.curl*(d.finger==='Pinky'?1.08:d.finger==='Index'?.9:1)+stagger;
     // The new exported Idle/Walk clips already contain a relaxed hand. A
     // blanket bind-pose curl here erased those keys and made every idle hand
     // hook inward. Only blend toward an explicit grip while it is requested.
     grip.copy(d.rest).multiply(digitTurn.setFromAxisAngle(d.axis,amount*(d.n===2?.87:.62)));
     d.bone.quaternion.slerp(grip,h.gripWeight);
     if(!deskFist&&h.supportBlend>.001&&d.deskCurl)d.bone.quaternion.multiply(digitTurn.setFromAxisAngle(d.axis,h.supportBlend*d.deskCurl*.90*T.MathUtils.smoothstep(!right&&kind==='writing'?writeWeight:sitWeight,.86,.997)));
    }
    // Rotate the thumb toward the index/middle grip, in the imported joint basis.
    // Thumb placement only samples this hand. The final sync below
    // still updates both arms and any attachments once per pose.
    h.wrist.updateWorldMatrix(true,true);
    const root=bones[side+'HandThumb1'],end=bones[side+'HandThumb3'];
    const origin=V().setFromMatrixPosition(root.matrixWorld);
    const from=V().setFromMatrixPosition(end.matrixWorld).sub(origin).normalize();
    const to=V().setFromMatrixPosition(bones[side+'HandIndex2'].matrixWorld).sub(origin).normalize();
    root.parent.matrixWorld.decompose(tmp,wristRotation,size);
    const delta=Q().setFromUnitVectors(from,to),parent=wristRotation;
    // Source A-pose thumbs splay straight forward. A small adduction softens
    // the empty hand without replacing the authored long-finger keys.
    const neutralThumb=authoredNeutral?Math.min(.1,.14/Math.max(.001,Q().angleTo(delta)))*(1-h.gripWeight)*(1-h.contactWeight):0;
    root.quaternion.premultiply(parent.clone().invert().multiply(Q().slerp(delta,neutralThumb+values.thumb*.7*h.gripWeight)).multiply(parent));
   }
   applied=true;group.updateMatrixWorld(true);
  },
  diagnostics:()=>{group.updateMatrixWorld(true);const inverse=group.getWorldQuaternion(Q()).invert();return hands.map(h=>({side:h.side,...h.values,idleWeight:h.idleWeight,gripWeight:h.gripWeight,contactWeight:h.contactWeight,dorsal:h.normal.clone().applyQuaternion(h.wrist.getWorldQuaternion(Q())).applyQuaternion(inverse).toArray(),along:h.along.clone().applyQuaternion(h.wrist.getWorldQuaternion(Q())).applyQuaternion(inverse).toArray(),fingerChains:[...new Set(h.digits.map(d=>d.finger))]}));}
 };
}
