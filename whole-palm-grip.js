import {ponytailGrips} from './ponytail-grips165.js?v=campus-117&rev=174';
import {studentCarryFits,servingFits} from './student-carry338.js?v=campus-338&rev=439';
import {FIRST_PERSON_FOOD_FITS} from './first-person-packet-grips112.js?v=campus-114&rev=171';
import * as T from './vendor/three.module.js';
import {createFingerRig,handFrame} from './hand-motion.js?v=campus-337&rev=395';
import {WHOLE_PALM_PROFILES} from './whole-palm-profiles54.js?v=campus-112&rev=386';
const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();

// Object transforms are fitted offline. The 317 player hand keeps the
// same four finger chains for the entire pickup and carry.
export function createWholePalmGrip(hand,side,studentView=false){
 const bones={};hand.group.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig[:_]?/,'')]=o;});
 const prefix=side<0?'Left':'Right',teacher=hand.group.userData.characterRole==='teacher';
 const toolHand=hand.group.userData.viewHand===317&&(studentView||teacher);
 if(!bones[prefix+'Hand']||!toolHand&&(side>0||teacher))return{fit:()=>null,apply:()=>false};
 hand.setCurl(0);hand.group.updateMatrixWorld(true);const rig=createFingerRig(hand.group,bones,prefix),frame=handFrame(bones,prefix),chains={};
 for(const finger of ['Index','Middle','Pinky','Thumb','Ring']){const digits=rig.digits.filter(d=>d.finger===finger),inverse=digits[0].bone.getWorldQuaternion(Q()).invert();chains[finger]={digits,spread:frame.normal.clone().applyQuaternion(inverse),opposition:frame.along.clone().applyQuaternion(inverse)};}
 function wrap(profile,weight=1,closure=1,openProfile){
  for(const [finger,closed] of Object.entries(profile)){
   const chain=chains[finger],open=closure<1&&openProfile?.[finger];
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
 }
 // The second grip is used only for two-handed tools. Keep ordinary
 // placements and serving mounts on the carrying hand.
 if(side>0||teacher)return {fit:()=>null,apply:()=>false,wrap};
 const local=hand.group.getWorldQuaternion(Q()).invert();
 const axes=(y,z)=>{const up=y.clone().normalize(),back=z.clone().addScaledVector(up,-z.dot(up)).normalize();return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(up,back),up,back));};
 const palmUp=axes(new T.Vector3(.82,.10,-.44),new T.Vector3(-.20,-.78,-.55)).multiply(axes(frame.along,frame.normal).premultiply(local).invert());
 const profiles={...WHOLE_PALM_PROFILES,...FIRST_PERSON_FOOD_FITS};
 if(hand.group.userData.ponytailGrip){
  for(const [kind,fit] of Object.entries(ponytailGrips))profiles[kind]={...profiles[kind],...fit};
 }
 const viewFits=studentView&&hand.group.userData.viewHand===317?studentCarryFits:null;
 if(viewFits){
  // Switching items should never briefly reopen the gripping fingers.
  for(const [kind,fit] of Object.entries({...viewFits,hotpotBite:servingFits['hotpotBite-beef'],hotpotPlate:servingFits['hotpotPlate-beef']})){
   profiles[kind]={...profiles[kind],...fit,openProfile:null};
  }
 }
 const profileFor=kind=>profiles[kind]||null;
 return {
  fit:profileFor,wrap,palmUp,viewMount:kind=>viewFits?.[kind]?.position,
  serving:kind=>viewFits&&servingFits[kind],
  apply(kind,weight=1,closure=1,profile){
   const fit=profileFor(kind);
   if(!fit)return false;
   wrap(profile??fit.profile,weight,closure,fit.openProfile);
   return true;
  }
 };
}
