import {ponytailGrips} from './ponytail-grips165.js?v=campus-117&rev=174';
import {studentCarryFits} from './student-carry338.js?v=campus-338&rev=341';
import {FIRST_PERSON_FOOD_FITS} from './first-person-packet-grips112.js?v=campus-114&rev=171';
import * as T from './vendor/three.module.js';
import {createFingerRig,handFrame} from './hand-motion.js?v=campus-337&rev=337';
import {WHOLE_PALM_PROFILES} from './whole-palm-profiles54.js?v=campus-112';
const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();

// The four visible digits wrap around separate actual surface patches. Fits
// are made offline; rendering only blends their real joint rotations.
export function createWholePalmGrip(hand,side,studentView=false){
 const bones={};hand.group.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig[:_]?/,'')]=o;});
 const prefix=side<0?'Left':'Right';if(!bones[prefix+'Hand']||side>0||hand.group.userData.characterRole==='teacher')return{fit:()=>null,apply:()=>false};
 hand.setCurl(0);hand.group.updateMatrixWorld(true);const rig=createFingerRig(hand.group,bones,prefix),frame=handFrame(bones,prefix),chains={};
 for(const finger of ['Index','Middle','Pinky','Thumb','Ring']){const digits=rig.digits.filter(d=>d.finger===finger),inverse=digits[0].bone.getWorldQuaternion(Q()).invert();chains[finger]={digits,spread:frame.normal.clone().applyQuaternion(inverse),opposition:frame.along.clone().applyQuaternion(inverse)};}
 const local=hand.group.getWorldQuaternion(Q()).invert();
 const axes=(y,z)=>{const up=y.clone().normalize(),back=z.clone().addScaledVector(up,-z.dot(up)).normalize();return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(up,back),up,back));};
 const palmUp=axes(new T.Vector3(.82,.10,-.44),new T.Vector3(-.20,-.78,-.55)).multiply(axes(frame.along,frame.normal).premultiply(local).invert());
 const profiles={...WHOLE_PALM_PROFILES,...FIRST_PERSON_FOOD_FITS};
 if(hand.group.userData.ponytailGrip){
  for(const [kind,fit] of Object.entries(ponytailGrips))profiles[kind]={...profiles[kind],...fit};
 }
 const viewFits=studentView&&hand.group.userData.viewHand===317?studentCarryFits:null;
 function fitSize(kind,size,anchor,prop){
  const fit=viewFits?.[kind]?.[size];
  if(!fit||profiles[kind].profile===fit.profile)return;
  const old=profiles[kind];
  // Keep the hand and the original model untouched. Change the mount, the
  // view-model copy and the pad contacts together, even during a live switch.
  anchor.position.fromArray(fit.position);
  prop.scale.multiplyScalar(fit.viewScale/(old.viewScale??1));
  // Keep the shorter first-person can proportional through size changes.
  if(kind==='drink')prop.scale.y=prop.scale.x*.8;
  const openProfile={};
  for(const [digit,closed] of Object.entries(fit.profile)){
   const open=openProfile[digit]=closed.slice();
   if(digit==='Thumb')open[3]-=.09;
   else{open[0]-=.06;open[1]-=.06;}
  }
  profiles[kind]={...old,...fit,openProfile};
 }
 const profileFor=kind=>profiles[kind]||null;
 return {
  fit:profileFor,palmUp,fitSize,standard:kind=>viewFits?.[kind]?.normal.position,
  apply(kind,weight=1,closure=1){
   const fit=profileFor(kind);
   if(!fit)return false;
   for(const [finger,closed] of Object.entries(fit.profile)){
    const chain=chains[finger],open=closure<1&&fit.openProfile?.[finger];
    const angle=i=>open?T.MathUtils.lerp(open[i]||0,closed[i]||0,closure):(closed[i]||0);
    for(const [i,digit] of chain.digits.entries()){
     const target=digit.rest.clone().multiply(Q().setFromAxisAngle(digit.axis,angle(i)));
     if(i===0){
      target.multiply(Q().setFromAxisAngle(chain.spread,angle(3)));
      if(finger==='Thumb')target.multiply(Q().setFromAxisAngle(chain.opposition,angle(4)));
     }
     digit.bone.quaternion.slerp(target,weight);
    }
   }
   return true;
  }
 };
}
