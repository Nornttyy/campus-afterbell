import * as T from './vendor/three.module.js';
import {BED_REST,dormBodyOffset} from './dorm-layout70.js?v=campus-299&rev=458';
import {createFingerRig,handFrame} from './hand-motion.js?v=campus-337&rev=444';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();

// Measured on each skinned body. The neck turns in radians. For the side
// pose, local X points up from the mattress. Seated ankles use local Y.
const bedFit300={
 boy:     {neck:-.67,kneeX:-.123,footX:0,   elbowX:.16, ankleLift:.064},
 girl:    {neck:-.89,kneeX:-.18, footX:0,   elbowX:.215,ankleLift:.04},
 glasses: {neck:-.65,kneeX:-.083,footX:.028,elbowX:.16, ankleLift:.01},
 ponytail:{neck:-.63,kneeX:-.15, footX:0,   elbowX:.20, ankleLift:.05}
};

// A separate bed pose, evaluated after desk, walk and size retargeting.
// It restores every modified bone before the next mixer update. No bone length
// changes, seated animation reuse, or edits to the user's first-person clips.
export function createBedPose(group,bones,variant='boy'){
 // The fitted classmates have a reshaped cheek, ears and hair. Support
 // each silhouette on the same pillow without moving the shoulder or hips.
 const skin=group.getObjectByProperty('isSkinnedMesh',true),fit=bedFit300[skin?.userData.cast300];
 const fitted=skin?.geometry.userData.uniformFitted;
 const angles=fitted?{boy:-.925,glasses:-.89,girl:-.865,ponytail:-.875}
                    :{boy:-.855,glasses:-.81,girl:-1.00,ponytail:-.77};
 const neckAngle=fit?.neck??angles[variant]??-.755;
 const rest=new Map(Object.values(bones).map(b=>[b,{q:b.quaternion.clone(),p:b.position.clone()}]));
 const saved=new Map(),fingers=Object.fromEntries(['Left','Right'].map(s=>[s,createFingerRig(group,bones,s)]));
 let weight=0;
 function save(b){if(b&&!saved.has(b))saved.set(b,{q:b.quaternion.clone(),p:b.position.clone()});}
 function aim(b,child,target){
  if(!b||!child)return;const origin=b.getWorldPosition(V()),from=child.getWorldPosition(V()).sub(origin).normalize(),to=target.clone().sub(origin).normalize(),parent=b.parent.getWorldQuaternion(Q());
  save(b);b.quaternion.premultiply(parent.clone().invert().multiply(Q().setFromUnitVectors(from,to)).multiply(parent));group.updateMatrixWorld(true);
 }
 function turn(b,rotation){
  if(!b)return;
  save(b);
  const q=b.parent.getWorldQuaternion(Q()).invert().multiply(group.getWorldQuaternion(Q()));
  b.quaternion.premultiply(q.clone().multiply(rotation).multiply(q.invert()));
  b.updateWorldMatrix(false,true);
 }
 function frame(along,normal){const y=along.clone().normalize(),z=normal.clone().addScaledVector(y,-normal.dot(y)).normalize(),x=V().crossVectors(y,z);return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));}
 return{
  restore(){for(const[b,p]of saved){b.quaternion.copy(p.q);b.position.copy(p.p);}saved.clear();},
  apply({onBed=false,lying=false,time=0,dt=0,reset=false,carrying=false,using=false,
         level=0,rise=lying?0:1,lookYaw=0,lookPitch=0}){
   weight=reset?+onBed:T.MathUtils.damp(weight,+onBed,12,dt);if(!onBed){weight=0;return;}
   const sit=rise,bed=BED_REST[level],arc=4*sit*(1-sit);
   // Keep a low profile under the upper slats as the lower shoulder lifts.
   const extra=level?({ponytail:-.19,glasses:-.06,girl:-.048}[variant]??0):(variant==='boy'?.052:0);
   const lean=(bed.lean+extra)*sit+(level?.20:.07)*arc;
   const upAxis=V(0,1,0).applyQuaternion(group.getWorldQuaternion(Q()).invert());
   if(weight>.0001){
    // Remove the 90-degree seated hip/knee bends, writing wrists and head look.
    for(const[b,r]of rest){if(carrying&&/RightHand(?:Thumb|Index|Middle|Ring|Pinky)/.test(b.name))continue;save(b);b.quaternion.slerp(r.q,weight);b.position.lerp(r.p,weight);}
    // Side-lying: offset knees mildly, with the upper leg slightly further
    // forward. Both feet follow the shins rather than pointing at the ceiling.
    group.updateMatrixWorld(true);
    for(const side of ['Left','Right']){
     const hip=bones[side+'UpLeg'],knee=bones[side+'Leg'],foot=bones[side+'Foot'],toe=bones[side+'ToeBase'];
     const p=group.worldToLocal(hip.getWorldPosition(V())),upper=side==='Left';
     const sign=upper?1:-1;
     aim(hip,knee,group.localToWorld(p.add(V(upper?-.075:fit?.kneeX??0,-.36,upper?.32:.14).lerp(V(sign*(upper?.222:.215),upper?-.078:-.105,.36),sit).addScaledVector(upAxis,(upper?.049:.022)*arc))));
     const k=group.worldToLocal(knee.getWorldPosition(V()));
     aim(knee,foot,group.localToWorld(k.add(V(upper?-.025:fit?.footX??0,-.37,upper?-.24:-.12).lerp(V(-sign*.57,(upper?.028:.002)+(fit?.ankleLift??0),upper?-.065:-.120),sit).addScaledVector(upAxis,(upper?(variant==="girl"?.092:.198):.023)*arc*arc))));
     if(toe){const a=group.worldToLocal(foot.getWorldPosition(V()));aim(foot,toe,group.localToWorld(a.add(V(0,-.12,.08).lerp(V(-sign*.09,.012,-.04),sit))));}
    }
    // Pivot the trunk above the pelvis. Both knees and the supporting
    // ankle stay on the mattress even when the upper bunk reclines.
    if(sit>0)turn(bones.Spine,Q().setFromAxisAngle(V(1,0,0),-lean*weight));
    const chest=bones.Spine2;if(chest){save(chest);chest.quaternion.multiply(Q().setFromAxisAngle(V(1,0,0),((.005+.04*sit)+Math.sin(time*1.45)*.006)*weight));}
   }
   group.updateMatrixWorld(true);
   // Rest the lower shoulder on the mattress and support the head sideways
   // on the pillow; bend around the anatomical front axis, not bone-local X.
   const gaze=T.MathUtils.clamp(lookYaw,-1.04,1.04);
   const nod=T.MathUtils.clamp(lookPitch,-.36,.50);
   // The bed rest pose erases the desk's head track above. Reapply the
   // living gaze about the supported neck, in the body frame, not world Y.
   for(const name of ['Neck','Head']){
    const share=name==='Neck'?.37:.63;
    const side=Q().setFromAxisAngle(V(0,0,1),neckAngle*.5*weight);
    const tilt=(level?.76:.40)+nod*(level?.35:.57);
    const up=Q().setFromEuler(new T.Euler(tilt*share*weight,gaze*share*weight,0,'YXZ'));
    turn(bones[name],side.slerp(up,sit));
   }
   for(const side of ['Left','Right']){
    const sign=side==='Left'?1:-1,arm=bones[side+'Arm'],elbow=bones[side+'ForeArm'],hand=bones[side+'Hand'];
    const shoulder=group.worldToLocal(arm.getWorldPosition(V())),hip=group.worldToLocal(bones.Hips.getWorldPosition(V()));
    const upper=side==='Left';
    const knee=group.worldToLocal(bones[side+'Leg'].getWorldPosition(V()));
    // The lower arm bends up alongside the pillow. The upper forearm rests
    // across the waist. In the seated pose each palm follows its own knee.
    const ep=V(sign*(upper?.24:fit?.elbowX??.16),shoulder.y-(upper?.26:.12),upper?.04:.24)
     .lerp(V(sign*.30,shoulder.y-.20,shoulder.z+.095),sit);
    const hp=(upper?V(.13,hip.y+.13,.22):V(-.13,shoulder.y+.12,.20))
     .lerp(knee.add(V(-sign*.025,.06,-.03)),sit);
    aim(arm,elbow,group.localToWorld(ep));aim(elbow,hand,group.localToWorld(hp));
    const current=handFrame(bones,side);if(current){
     const world=group.getWorldQuaternion(Q()),along=(upper?V(-.22,-.72,.40):V(.05,.92,-.12)).lerp(V(-sign*.38,-.22,.8),sit),normal=V(sign,0,0).lerp(V(0,1,0),sit),desired=frame(along.applyQuaternion(world),normal.applyQuaternion(world)),delta=desired.multiply(frame(current.along,current.normal).invert()),parent=hand.parent.getWorldQuaternion(Q());save(hand);hand.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent));
    }
    for(const d of carrying&&side==='Right'?[]:fingers[side].digits){save(d.bone);d.bone.quaternion.copy(d.rest).multiply(Q().setFromAxisAngle(d.axis,d.finger==='Thumb'?.18:[.17,.24,.16][d.n-1]));}
   }
   group.updateMatrixWorld(true);
  },
  diagnostics:()=>({lyingWeight:weight})
 };
}

export function createSleeperPlacement(){
  const sideView=new T.Quaternion(),seatView=new T.Quaternion(),bedEuler=new T.Euler();
  const hips=new T.Vector3(),footAnchor=new T.Vector3();
  return function placeSleeper(record,bed){
    const group=record.group,u=bed.rise,variant=record.variant;
    const side=dormBodyOffset(bed.lieYaw,true,variant);
    const seat=dormBodyOffset(bed.yaw,false,variant,bed.level);
    const y=group.position.y;
    sideView.setFromEuler(bedEuler.set(0,bed.lieYaw,side.roll,'YXZ'));
    seatView.setFromAxisAngle(T.Object3D.DEFAULT_UP,bed.yaw);
    // Rotate around the supported pelvis. Interpolating the rig's feet
    // instead sends the head through the bunk above halfway through.
    const height=.65;
    group.position.set(bed.lieX+side.x,y+side.y,bed.lieZ+side.z).add(hips.set(0,height,0).applyQuaternion(sideView));
    footAnchor.set(bed.x+seat.x,y+seat.y+height,bed.z+seat.z);
    group.quaternion.slerpQuaternions(sideView,seatView,u);
    group.position.lerp(footAnchor,u).sub(hips.set(0,height,0).applyQuaternion(group.quaternion));
    // The pelvis rolls off one hip before both thighs support it again.
    group.position.y+=(.068+.038*Math.cos(u*Math.PI))*4*u*(1-u);
  };
}
