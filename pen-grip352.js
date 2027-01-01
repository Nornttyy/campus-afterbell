import {CatmullRomCurve3,Euler,Quaternion,Vector3} from './vendor/three.module.js';
import {createFingerRig} from './hand-motion.js?v=campus-337&rev=441';
import {SCHOOL_PEN} from './pen-motion.js?v=campus-117&rev=191';

// Calibrated on the continuous student view mesh, in metres and radians.
// Proximal, middle, distal flexion, base spread, then thumb opposition.
// The finger pads have thickness: do not snap a joint centre to the shaft.
const tripod={
 Thumb:[1.2941,-0.775472,-0.015328,0.140258,-0.404955],
 Index:[0.415047,0.190428,0.06626,0.25284],
 Middle:[1.027988,0.117751,0.214338,0.248685],
 Pinky:[1.2042,1.0537,0.8962,0.3159]
};
const caught={
 Thumb:[0.847845,-0.326931,0.180772,-0.54583,0.2661],
 Index:[0.799312,0.069266,0.06212,-0.414412],
 Middle:[0.08081,0.012149,0.160087,0.490443],
 Pinky:[0.3519,0.7015,0.599,0.0645]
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

// Sampled offsets in millimetres in the palm frame. The shaft rolls
// on the thumb while the index clears the clip. A closed cubic keeps
// both position and velocity continuous across the catch.
const rollContact=new CatmullRomCurve3([
 new Vector3(-2.301,1.583,-0.752),new Vector3(-2.491,1.403,-0.566),new Vector3(-2.906,1.581,-0.616),
 new Vector3(-3.028,2.683,-1.453),new Vector3(-3.015,2.540,-1.268),new Vector3(-2.739,1.886,-0.623),
 new Vector3(-3.393,2.106,-0.318),new Vector3(-5.207,1.886,0.397),new Vector3(-6.617,2.033,0.125),
 new Vector3(-6.987,0.740,-0.558),new Vector3(-5.246,1.113,0.010),new Vector3(-4.696,1.812,-1.108),
 new Vector3(-4.974,2.421,-1.124),new Vector3(-4.825,2.745,-0.398),new Vector3(-4.201,2.350,0.558),
 new Vector3(-4.821,1.565,1.190),new Vector3(-5.679,2.194,2.371),new Vector3(-4.516,1.879,-0.057),
 new Vector3(-3.426,2.175,-2.084),new Vector3(-3.138,2.800,-2.221),new Vector3(-2.970,1.643,-1.225),
 new Vector3(-2.671,1.127,-0.459),new Vector3(-2.699,1.262,-0.353),new Vector3(-2.499,1.360,-0.500)
],true,'catmullrom',.5);
const lengthScale=1.10;
const writingOffset=new Vector3(.12970346,.07258641,.06031689);

export function createStudentPenGrip(hand,penModel){
 const palm=hand.group,bones={};
 if(palm.userData.viewHand!==317)return null;
 // The clip shifts the imported bounds. Put the actual red barrel
 // and nib on the writing axis, without touching the shared desk asset.
 if(penModel){
  if(penModel.userData.propAsset)penModel.children[0].position.z+=.00205;
  penModel.scale.set(1.11,lengthScale,1.11);
 }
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
   centre.copy(tip).addScaledVector(direction,-SCHOOL_PEN.tipY*lengthScale);
   palm.position.copy(writingOffset).applyQuaternion(swing).add(tip).applyMatrix4(inverse);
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
   centre.add(rollContact.getPoint(t/.72,anchor).multiplyScalar(.001).applyQuaternion(catchWrist));
   anchor.set(-.0617,.0603,-.0506);
   centre.add(anchor).applyQuaternion(inverseQ).add(palm.position);
  }
  pen.position.copy(centre);
  if(writing)pen.position.applyMatrix4(inverse);
  pen.quaternion.premultiply(inverseQ);
 };
}
