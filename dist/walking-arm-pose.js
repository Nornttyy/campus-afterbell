import * as T from './vendor/three.module.js';
export const STANDING_SLEEVE_ANGLE=Object.freeze({boy:.17,girl:.152,glasses:.212,ponytail:.197});

// Rotation needed to clear each tailored cuff as it passes the hip.
const castSwing={boy:.225,girl:.29,glasses:.34,ponytail:.302};

// Enlarge the existing gait in its own phase. Rotate real shoulder, elbow and
// wrist joints; keep the original foot timing and limb lengths.
export function createWalkingArmPose(group,bones){
 // The delivered uniforms already offset the shoulders to clear their sleeves.
 let fittedJacket=false;
 group.traverse(node=>{if(node.morphTargetDictionary?.SeatedJacket!==undefined)fittedJacket=true;});
 const joints=new Map(),applied=[],axis=new T.Vector3(),parent=new T.Quaternion(),turn=new T.Quaternion(),character=new T.Quaternion();
 const leftAnkle=new T.Vector3(),rightAnkle=new T.Vector3(),local=new T.Matrix4();
 function rotate(bone,x,y,z,angle){
  if(!bone||Math.abs(angle)<.000001)return;
  let joint=joints.get(bone);
  if(!joint){joint={bone,rotation:new T.Quaternion(),active:false};joints.set(bone,joint);}
  if(!joint.active){joint.rotation.copy(bone.quaternion);joint.active=true;applied.push(joint);}
  axis.set(x,y,z).applyQuaternion(character);bone.parent.getWorldQuaternion(parent);
  turn.setFromAxisAngle(axis,angle);
  turn.multiply(parent).premultiply(parent.invert());
  bone.quaternion.premultiply(turn);
 }
 return {
  restore(){
   for(const joint of applied){joint.bone.quaternion.copy(joint.rotation);joint.active=false;}
   applied.length=0;
  },
  apply({run=0,weight=0,seated=false,crawling=false,restraint='free',mood='resting',carrying=false,walkTime=0,cycleDuration=1,teacher=false,jumpHeight=0,occupiedSide=carrying?'Left':null}={}){
   if(seated||crawling||restraint!=='free'||mood==='rescuing'||(weight<.00001&&jumpHeight<=0))return;
   group.updateMatrixWorld(true);
   group.getWorldQuaternion(character);
   if(jumpHeight>0){
    const lift=T.MathUtils.smoothstep(jumpHeight,0,.55);
    for(const [side,lead] of [['Left',.83],['Right',1]]){
     rotate(bones[side+'UpLeg'],1,0,0,-.39*lift*lead);
     rotate(bones[side+'Leg'],1,0,0,.65*lift*lead);
     rotate(bones[side+'Foot'],1,0,0,-.20*lift);
     if(side!==occupiedSide)rotate(bones[side+'ForeArm'],1,0,0,-.23*lift);
    }
    weight*=1-lift;
   }
   // Allow the free elbow to pass the widest part of each student's jacket.
   const variant=group.userData.character;
   const angle=group.userData.cast300 ? castSwing[variant] : teacher?0:fittedJacket?STANDING_SLEEVE_ANGLE[variant]??.14:T.MathUtils.degToRad(variant==='ponytail'?21:variant==='glasses'?22:17);
   const blend=T.MathUtils.clamp(weight,0,1);
   const phase=walkTime/Math.max(.001,cycleDuration)*Math.PI*2;
   let ankleDifference=0;
   if(run>0&&blend>0){
    local.copy(group.matrixWorld).invert();
    bones.LeftFoot.getWorldPosition(leftAnkle).applyMatrix4(local);
    bones.RightFoot.getWorldPosition(rightAnkle).applyMatrix4(local);
    ankleDifference=leftAnkle.y-rightAnkle.y;
   }
   for(const [side,sign]of [['Left',1],['Right',-1]]){
    const step=Math.cos(phase)*sign;
    if(run>0){
     // Fold only the leg that the source clip has already lifted. The
     // supporting leg keeps its authored contact during the hand-off.
     const lift=T.MathUtils.smoothstep(sign*ankleDifference,.003,.048)*run*blend*(teacher?.73:.83);
     rotate(bones[side+'UpLeg'],1,0,0,-.29*lift);
     rotate(bones[side+'Leg'],1,0,0,.70*lift);
     rotate(bones[side+'Foot'],1,0,0,-.32*lift);
     if(side!==occupiedSide){
      rotate(bones[side+'Arm'],1,0,0,.17*step*run*blend);
      rotate(bones[side+'ForeArm'],1,0,0,-.40*run*blend);
     }
    }
    // The working hand keeps its prop contact; only the other arm swings.
    if(side===occupiedSide)continue;
    const ph=phase+(side==='Right'?Math.PI:0);
    // Clearance is widest as the elbow passes the jacket; ahead of the
    // torso the arm can swing closer to the body's direction of travel.
    const travel=Math.cos(ph);
    rotate(bones[side+'Arm'],0,0,1,sign*angle*(fittedJacket?1:1-.14*travel*travel)*blend);
    rotate(bones[side+'Arm'],1,0,0,(teacher?.075:group.userData.character==='glasses'?.25:.18)*travel*blend);
    // The elbow folds as the hand comes forward, then relaxes behind the hip.
    // A delayed wrist follows that arc instead of holding a rigid palm.
    rotate(bones[side+'ForeArm'],1,0,0,-.21*(.5-.5*Math.cos(ph-.43))*blend);
    rotate(bones[side+'Hand'],1,0,0,.055*Math.sin(ph-.55)*blend);
   }
   group.updateMatrixWorld(true);
  }
 };
}
