import * as T from './vendor/three.module.js';
import {broomFrame} from './map-activity-pose77.js?v=campus-334&rev=463';

// World-space tools are animated at their working end. Both palms follow
// the shaft. The left and right thumbs have different rest frames on 317.
export const SHAFT_RADIUS=.0245;
const V=()=>new T.Vector3();
function basis(axis,back){
  const y=axis.clone().normalize(),z=back.clone().addScaledVector(y,-back.dot(y)).normalize();
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(y,z),y,z));
}
function profile(origin,axis,angles){
  return {origin:V().fromArray(origin),inverse:basis(V().fromArray(axis),new T.Vector3(0,0,1)).invert(),angles};
}
const grips={
  Left:profile([0, 0.04769371, -0.06004766], [0.99589763, 0.08998749, 0.00949503], {
    Thumb:[0.842208, -0.011642, 0.15845, -0.055229, 0.454475],
    Index:[-0.0468, 0.190496, 0.354122, 0.032596],
    Middle:[0.18233, 0.530781, 0.437307, -0.022794],
    Pinky:[0.131243, 0.501685, 0.41122, -0.034285],
  }),
  Right:profile([0, 0.05337242, -0.06159856], [-0.99058972, 0.12723237, -0.05043733], {
    Thumb:[0.788997, 0.014957, 0.172827, 0.104846, -0.406402],
    Index:[-0.065107, 0.145886, 0.300267, -0.036689],
    Middle:[0.172224, 0.522156, 0.429286, 0.021687],
    Pinky:[0.132894, 0.512431, 0.422414, 0.033571],
  }),
};
// A rigid mount for a Y-aligned shaft. Cache once for each moving handle.
export function shaftMount(side,back){
  const {origin,inverse,angles}=grips[side];
  const rotation=basis(new T.Vector3(0,1,0),back).multiply(inverse);
  return {angles,rotation,wrist:origin.clone().negate().applyQuaternion(rotation)};
}
export function placeShaftHand(hands,hand,side,a,target,origin){
  const grip=grips[side];
  if(!hands.wrapShaft?.(side,grip.angles))return false;
  const left=side==='Left',yaw=a.bodyYaw||0;
  const pole=a.kind==='broom'?broomFrame(a).axis:new T.Vector3(0,1,0);
  if(pole.y<0)pole.negate();
  if(origin)target.copy(origin).y+=left?.675:.485;
  const back=new T.Vector3(left?1:-1,0,-.36).applyAxisAngle(new T.Vector3(0,1,0),yaw);
  const rotation=basis(pole,back).multiply(grip.inverse);
  const palm=hand.group,parent=palm.parent;
  palm.quaternion.copy(parent.getWorldQuaternion(new T.Quaternion())).invert().multiply(rotation);
  const wrist=target.sub(grip.origin.clone().applyQuaternion(rotation));
  palm.position.copy(parent.worldToLocal(wrist));
  return true;
}

// Only the straight grip area of the local player's held broom is rounded
// to fit the fingers. The blade, sweep, rack and other players stay unchanged.
export function heldBroomGeometry(mesh){
  const geometry=mesh.geometry.clone(),p=geometry.attributes.position;
  // The detached clone has its import scale on the root. Work in metres.
  const transform=mesh.matrixWorld;
  const inverse=transform.clone().invert(),v=V();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(transform);
    const blend=T.MathUtils.smoothstep(v.y,.32,.39)*(1-T.MathUtils.smoothstep(v.y,1.055,1.11));
    if(blend<=0)continue;
    const length=Math.hypot(v.x,v.z);
    if(length<.017||length>.023)continue;
    const ratio=T.MathUtils.lerp(1,SHAFT_RADIUS/length,blend);
    v.x*=ratio;v.z*=ratio;
    v.applyMatrix4(inverse);
    p.setXYZ(i,v.x,v.y,v.z);
  }
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return geometry;
}
