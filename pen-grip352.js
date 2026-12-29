import {Euler,Quaternion,Vector3} from './vendor/three.module.js';
import {createFingerRig} from './hand-motion.js?v=campus-337&rev=394';
import {SCHOOL_PEN} from './pen-motion.js?v=campus-117&rev=191';

// Calibrated on the continuous student view mesh, in metres and radians.
// Proximal, middle, distal flexion, base spread, then thumb opposition.
// The finger pads have thickness: do not snap a joint centre to the shaft.
const tripod={
 Index:[0.4591,0.2102,0.0735,0.2537], Middle:[1.0256,0.1175,0.2143,0.2464],
 Pinky:[1.2042,1.0537,0.8962,0.3159], Thumb:[1.2669,-0.7856,-0.017,0.1308,-0.3823]
};
const caught={
 Index:[.7284,.0606,.0678,-.3792], Middle:[.0896,.0128,.1559,.4803],
 Pinky:[.3519,.7015,.599,.0645], Thumb:[.8856,-.2995,.1946,-.5788,.2168]
};
const open={
 Index:[.055,.075,.06,-.23], Middle:[.62,.68,.39,.08],
 Pinky:[.43,.73,.60,.06], Thumb:caught.Thumb
};
function ramp(a,b,time){
 const x=Math.max(0,Math.min(1,(time-a)/(b-a)));
 return x*x*(3-2*x);
}
const up=new Vector3(0,1,0),writingAxis=new Vector3(.52,.803,.29).normalize();
const axle=new Vector3(-.356,1,.201).normalize(),catchAxis=new Vector3(.73,.36,-.56).normalize();
const writingPen=new Quaternion().setFromUnitVectors(up,writingAxis);
const caughtPen=new Quaternion().setFromUnitVectors(up,catchAxis);
// Measured from the catch. The index opens above the pen, then the
// barrel rolls up the thumb before descending into the pinch again.
const pivot=new Vector3(-.0025,-.0172,.0031);
const liftOff=new Vector3(.0003,.01235,.0212),clearance=new Vector3(.00495,-.00075,-.00145);
const sweep=new Vector3(-.0062,-.0031,.0025);
const writeWrist=new Quaternion().setFromEuler(new Euler(-1.5382,0.9352,0.0768));
const catchWrist=new Quaternion().setFromEuler(new Euler(-1.319,1.1981,.1657));

export function createStudentPenGrip(hand){
 const palm=hand.group,bones={};
 if(palm.userData.viewHand!==317)return null;
 // Neutral view-palm calibration includes the relaxed ten percent curl.
 hand.setCurl(.1);
 palm.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig[:_]?/,'')]=o;});
 const {digits}=createFingerRig(palm,bones,'Right');
 const joints=digits.filter(d=>tripod[d.finger]).map(d=>{
  const local=d.bone.getWorldQuaternion(new Quaternion()).invert();
  return {...d,spread:new Vector3(0,0,1).applyQuaternion(local),opposition:up.clone().applyQuaternion(local)};
 });
 if(joints.length!==12)return null;
 const rotation=new Quaternion(),swing=new Quaternion(),orbit=new Quaternion();
 const centre=new Vector3(),direction=new Vector3(),anchor=new Vector3();
 return function pose(pen,tip,writing,age,time,seated,inverse,inverseQ){
  const t=age%.72;
  const release=ramp(.03,.17,t)*(1-ramp(.51,.634,t));
  const push=ramp(.055,.211,t)*(1-ramp(.36,.57,t));
  for(const {bone,rest,n,axis,finger,spread,opposition} of joints){
   const a=writing?tripod[finger]:caught[finger],b=open[finger];
   const blend=writing?0:finger==='Index'?release:push;
   bone.quaternion.copy(rest).multiply(rotation.setFromAxisAngle(axis,a[n-1]+(b[n-1]-a[n-1])*blend));
   if(n===1){
    bone.quaternion.multiply(rotation.setFromAxisAngle(spread,a[3]+(b[3]-a[3])*blend));
    if(finger==='Thumb')bone.quaternion.multiply(rotation.setFromAxisAngle(opposition,a[4]));
   }
  }
  if(writing){
   // Rotate the whole grip *about the nib*, preserving three contacts.
   swing.setFromAxisAngle(up,.038*Math.sin(time*8.4));
   pen.quaternion.copy(writingPen).premultiply(swing);
   direction.copy(writingAxis).applyQuaternion(swing);
   centre.copy(tip).addScaledVector(direction,-SCHOOL_PEN.tipY);
   palm.position.set(0.1251,0.0671,0.0583).applyQuaternion(swing).add(tip).applyMatrix4(inverse);
   palm.quaternion.copy(writeWrist).premultiply(swing).premultiply(inverseQ);
  }else{
   // ThumbAround. The wrist stays put. Roll the shaft over the thumb
   // on a tilted plane and return to the same pinch before each pause.
   const turn=ramp(.105,.62,t),lift=Math.sin(Math.PI*turn);
   orbit.setFromAxisAngle(axle,-2*Math.PI*turn);
   pen.quaternion.copy(caughtPen).premultiply(orbit);
   centre.copy(pivot).negate().applyQuaternion(orbit).add(pivot)
    .addScaledVector(liftOff,release).addScaledVector(clearance,lift)
    .addScaledVector(sweep,Math.sin(2*Math.PI*turn));
   if(seated)palm.position.set(.2417,-.3903,-.5394).applyMatrix4(inverse);
   palm.quaternion.copy(catchWrist).premultiply(inverseQ);
   anchor.set(-.0617,.0603,-.0506);
   centre.add(anchor).applyQuaternion(inverseQ).add(palm.position);
  }
  pen.position.copy(centre);
  if(writing)pen.position.applyMatrix4(inverse);
  pen.quaternion.premultiply(inverseQ);
 };
}
