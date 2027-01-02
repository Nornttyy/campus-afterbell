import * as T from './vendor/three.module.js';

// Fallback for the older hands used by the standalone grip editor.
export function seatChalkInHand(chalk,hand){
  chalk.position.copy(hand.indexTip());
  chalk.position.x-=.028;
  chalk.position.y+=.024;
  chalk.position.z+=.004;
}

export function teacherGripProps({box,cylinder,materials:M,rightPalm,leftPalm}){
  const chalk=cylinder(M.paper,[.035,.075,-.025],[.007,.073,.007],[0,0,.8],rightPalm);
  const torch=new T.Group();torch.name='patrol-torch';leftPalm.add(torch);
  cylinder(M.dark,[0,0,0],[.027,.13,.027],null,torch);
  cylinder(M.torchCap||M.dark,[0,.077,0],[.038,.034,.038],null,torch);
  cylinder(M.paper,[0,.096,0],[.03,.005,.03],null,torch);
  const eraser=box(M.dark,[0,0,0],[.16,.055,.084],null,rightPalm);
  box(M.wood,[0,.58,0],[1,.27,1],null,eraser);
  if(rightPalm.userData.viewHand===317){
    const unit=1/rightPalm.scale.x;
    chalk.scale.set(.0082,.086,.0082).multiplyScalar(unit);
    eraser.scale.set(.160,.055,.084).multiplyScalar(unit);
  }
  if(leftPalm.userData.viewHand===317){
    const [handle,collar,lens]=torch.children;
    const unit=1/leftPalm.scale.x;
    handle.position.y=-.0085*unit;handle.scale.set(.027,.145,.027).multiplyScalar(unit);
    collar.position.y=.0805*unit;collar.scale.set(.0375,.033,.0375).multiplyScalar(unit);
    lens.position.y=.099*unit;lens.scale.set(.030,.004,.030).multiplyScalar(unit);
    // Colour bands stay beyond the four contact patches on the grip.
    const rim=(m,r,y,h)=>cylinder(m,[0,y*unit,0],[r*unit,h*unit,r*unit],null,torch);
    rim(M.torchRing||M.red,.028,-.076,.006);
    rim(M.torchCap||M.dark,.028,-.084,.009);
    rim(M.dark,.038,.094,.006);
    rim(M.dark,.0379,.070,.004);
  }
  eraser.visible=false;
  return {chalk,torch,eraser};
}

// Dimensions are in metres in the first-person pass. Calibrate the tool
// from the wrist once per grip, independent of the hand's current curl.
const mounts={
  chalk:{p:[-0.04117688, 0.09623447, -0.08374489],
   q:[-0.17414339, -0.09104533, 0.47313785, 0.85879299],digits:{
    Thumb:[0.623248,-0.047375,-0.012942,-0.335755,-0.294158],
    Index:[0.351816,0.765923,0.495616,-0.046596],
    Middle:[0.762205,0.841054,0.650965,0.169145],
    Pinky:[0.64,0.91,0.71,0.14]
  }},
  eraser:{p:[-0.00485943, 0.07906043, -0.08353614],
   q:[0.04974891, -0.00856816, -0.1365309, 0.98934875],digits:{
    Thumb:[0.749279,-0.043417,0.126199,0.139732,-0.697699],
    Index:[-0.050188,0.528709,0.590866,-0.033418],
    Middle:[0.608599,0.333059,0.425111,-0.031748],
    Pinky:[0.370114,0.414999,0.479684,-0.012308]
  }},
  torch:{p:[0.00504211, 0.06861586, -0.06873779],
   q:[0.01609056, 0.03086663, -0.6601002, 0.75037062],digits:{
    Thumb:[1.201723,-0.192521,-0.02423,-0.251463,-0.114961],
    Index:[0.378734,0.598813,0.482093,0.027141],
    Middle:[0.589788,0.703683,0.516123,0.000878],
    Pinky:[0.562867,0.46182,0.46653,-0.023158]
  }}
};

export function gripTeacherTool(hands,kind,prop){
  const side=kind==='torch'?'Left':'Right',fit=mounts[kind];
  if(!fit||!hands.wrapShaft?.(side,fit.digits))return false;
  prop.position.fromArray(fit.p).divideScalar(prop.parent.scale.x);
  prop.quaternion.fromArray(fit.q).normalize();
  return true;
}

// Always start from the authored arm pose for this frame. Only the wrist
// and its rigid children rise. Roll around the barrel, not the camera.
const centre=new T.Vector3(),axis=new T.Vector3(),across=new T.Vector3();
const dorsal=new T.Vector3(),basis=new T.Matrix4(),rotation=new T.Quaternion();
const wrist=new T.Vector3(),local=new T.Quaternion();
export function aimHandTorch(prop,light,weight=light?.visible?1:0,aspect=16/9){
  if(!light||weight<=0)return;
  const palm=prop.parent,parent=palm.parent;
  // The hand swings below the shoulder when walking. Preserve the cadence
  // as a small displacement of the handle, with less movement at the lens.
  const dx=T.MathUtils.clamp(palm.position.x+.231,-.10,.10);
  const dy=T.MathUtils.clamp(palm.position.y+.948,-.12,.12);
  const dz=T.MathUtils.clamp(palm.position.z+.07,-.30,.30);
  centre.set(-Math.min(.247,aspect*.185)+.12*dx,-.114+.12*dy+.055*dz,-.612+.15*dz);
  axis.copy(light.target.position);
  parent.worldToLocal(axis).sub(centre).normalize();
  dorsal.set(-.966,-.259,0);
  across.crossVectors(axis,dorsal);
  if(across.lengthSq()<.001)across.crossVectors(axis,dorsal.set(0,0,1));
  across.normalize();
  dorsal.crossVectors(across,axis);
  rotation.setFromRotationMatrix(basis.makeBasis(across,axis,dorsal));
  local.copy(prop.quaternion).invert().premultiply(rotation);
  wrist.copy(prop.position).multiply(palm.scale).applyQuaternion(local).negate().add(centre);
  palm.quaternion.slerp(local,weight);
  palm.position.lerp(wrist,weight);
}
