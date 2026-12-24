import {Matrix4,Quaternion,Vector3} from './vendor/three.module.js';

const snacks=new Set(['snack','chips','noodles','burger','banana','lunch','hotpotBite']);
export const isSnack=kind=>snacks.has(kind);
export const snackLift=progress=>.052*Math.sin(5*Math.PI*Math.max(0,Math.min(1,progress)))**2;

// Pose the observer's skeleton after the chair, gait and authored grip layers.
// All targets are relative to the student so a turning player keeps their grip.
export function createObserverSnackPose(group,bones){
 const joints=[];
 for(const side of ['Left','Right']){
  const shoulder=bones[side+'Shoulder']||bones[side+'Arm'];
  shoulder.traverse(bone=>{
   if(bone.isBone||bone.userData.armSocket)joints.push({bone,shoulder:bone===shoulder,carry:new Matrix4(),saved:new Matrix4(),auto:true});
  });
 }
 const upper=bones.LeftArm,fore=bones.LeftForeArm,wrist=bones.LeftHand;
 const root=new Vector3(),elbow=new Vector3(),hand=new Vector3(),target=new Vector3();
 const direction=new Vector3(),pole=new Vector3(),end=new Vector3(),from=new Vector3(),to=new Vector3();
 const delta=new Quaternion(),rot=new Matrix4(),desired=new Matrix4(),inverse=new Matrix4(),wristWorld=new Matrix4();
 const up=new Vector3(),origin=new Vector3();
 let previous=null,applied=false;
 function setWorld(bone,world){
  bone.matrix.multiplyMatrices(inverse.copy(bone.parent.matrixWorld).invert(),world);
  bone.matrixWorldNeedsUpdate=true;bone.updateWorldMatrix(false,true);
 }
 function aim(bone,child,point){
  origin.setFromMatrixPosition(bone.matrixWorld);
  from.setFromMatrixPosition(child.matrixWorld).sub(origin).normalize();
  to.copy(point).sub(origin).normalize();
  rot.makeRotationFromQuaternion(delta.setFromUnitVectors(from,to));
  desired.multiplyMatrices(rot,bone.matrixWorld).setPosition(origin);
  setWorld(bone,desired);
 }
 function liftHand(amount){
  if(amount<1e-7)return;
  root.setFromMatrixPosition(upper.matrixWorld);elbow.setFromMatrixPosition(fore.matrixWorld);hand.setFromMatrixPosition(wrist.matrixWorld);
  const a=root.distanceTo(elbow),b=elbow.distanceTo(hand);
  up.setFromMatrixColumn(group.matrixWorld,1);
  target.copy(hand).addScaledVector(up,amount);direction.copy(target).sub(root);
  const distance=Math.min(a+b-1e-6,Math.max(Math.abs(a-b)+1e-6,direction.length()));
  direction.normalize();target.copy(root).addScaledVector(direction,distance);
  pole.copy(elbow).sub(root);pole.addScaledVector(direction,-pole.dot(direction));
  if(pole.lengthSq()<1e-10)return;
  const along=(a*a+distance*distance-b*b)/(2*distance);
  end.copy(root).addScaledVector(direction,along).addScaledVector(pole.normalize(),Math.sqrt(Math.max(0,a*a-along*along)));
  wristWorld.copy(wrist.matrixWorld).setPosition(target);
  aim(upper,fore,end);aim(fore,wrist,target);setWorld(wrist,wristWorld);
 }
 return {
  apply(key,using,progress){
   if(!key){previous=null;return;}
   group.updateWorldMatrix(true,true);
   if(!using||previous!==key){
    inverse.copy(group.matrixWorld).invert();
    for(const s of joints){
     if(s.shoulder)s.carry.multiplyMatrices(inverse,s.bone.matrixWorld);
     else s.carry.copy(s.bone.matrix);
    }
    previous=key;
   }
   if(!using)return;
   for(const s of joints){
    const bone=s.bone;s.saved.copy(bone.matrix);s.auto=bone.matrixAutoUpdate;bone.matrixAutoUpdate=false;
    if(s.shoulder)bone.matrix.multiplyMatrices(inverse.copy(bone.parent.matrixWorld).invert(),desired.multiplyMatrices(group.matrixWorld,s.carry));
    else bone.matrix.copy(s.carry);
    bone.matrixWorldNeedsUpdate=true;
   }
   group.updateWorldMatrix(false,true);liftHand(snackLift(progress));applied=true;
  },
  restore(){
   if(!applied)return;
   for(const s of joints){s.bone.matrix.copy(s.saved);s.bone.matrixAutoUpdate=s.auto;s.bone.matrixWorldNeedsUpdate=true;}
   applied=false;
  }
 };
}
