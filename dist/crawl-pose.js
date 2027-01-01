import {CRAWL_TUNING,CRAWL_CYCLE,crawlContact} from './crawl-profile.js?v=campus-83&rev=424';
export {CRAWL_GAIT} from './crawl-profile.js?v=campus-83&rev=424';
import * as T from './vendor/three.module.js';
import {handFrame} from './hand-motion.js?v=campus-337&rev=443';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
const clamp=T.MathUtils.clamp;
function frame(along,normal){const y=along.clone().normalize(),z=normal.clone().addScaledVector(y,-normal.dot(y)).normalize(),x=V().crossVectors(y,z).normalize();return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));}
// Reversible full-body pose layered after the ordinary animation mixer. No
// mesh scale, bone length or skin weights are changed. Goals are in character
// coordinates and solved through each imported bone's actual parent frame.
export function createCrawlPose(group,bones){
 const names=['Hips','Spine','Spine1','Spine2','Neck','Head',...['Left','Right'].flatMap(s=>['Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase'].map(n=>s+n)),...Object.keys(bones).filter(n=>/Hand(?:Thumb|Index|Middle|Ring|Pinky)\d$/.test(n))];
 const controlled=[...new Set(names.map(n=>bones[n]).filter(Boolean))],reference=new Map(),saved=new Map();
 group.updateMatrixWorld(true);const characterInverse=group.getWorldQuaternion(Q()).invert();
 for(const b of controlled)reference.set(b,{q:b.quaternion.clone(),p:b.position.clone(),world:characterInverse.clone().multiply(b.getWorldQuaternion(Q()))});
 const at=n=>group.worldToLocal(bones[n].getWorldPosition(V())),hands={},feet={};
 for(const [side,sign]of [['Left',1],['Right',-1]]){
  const h=handFrame(bones,side),inv=bones[side+'Hand'].getWorldQuaternion(Q()).invert();
  hands[side]={basis:frame(h.along.clone().applyQuaternion(inv),h.normal.clone().applyQuaternion(inv)).invert(),sign,height:.04};
  feet[side]={height:at(side+'Foot').y};
 }
 const meshes=[];group.traverse(o=>{if(o.isSkinnedMesh&&!o.material.userData?.opticalShell)meshes.push(o);});
 // Contact padding comes from delivered sole geometry, not a guessed ankle
 // joint height. Palm padding is measured after its flat orientation below.
 const samples={};for(const side of ['Left','Right'])for(const part of ['Foot','Hand']){
  const key=side+part,list=[];for(const mesh of meshes){const si=mesh.geometry.attributes.skinIndex,sw=mesh.geometry.attributes.skinWeight;
   for(let i=0;i<si.count;i++){let w=0;for(let k=0;k<4;k++){const n=mesh.skeleton.bones[si.getComponent(i,k)]?.name.replace(/^mixamorig[:_]?/,'');if(part==='Foot'?(n===key||n?.startsWith(side+'Toe')):n?.startsWith(key))w+=sw.getComponent(i,k);}if(w>(part==='Foot'?.5:.8))list.push({mesh,index:i});}
  }samples[key]=list;
 }
 // All sole and palm samples use one unchanged pose. Do not walk the
 // actor's parent chain and invert its matrix for every vertex.
 const toActor=new T.Matrix4(),sample=V();
 function minimumY(list){
  group.updateMatrixWorld(true);
  toActor.copy(group.matrixWorld).invert();
  let y=Infinity;
  for(const {mesh,index} of list){
   // Three's getVertexPosition uses the live bone.matrixWorld and
   // inverse bind matrices. Skeleton.update only fills the GPU palette.
   mesh.getVertexPosition(index,sample).applyMatrix4(mesh.matrixWorld).applyMatrix4(toActor);
   y=Math.min(y,sample.y);
  }
  return y;
 }
 function worldRotation(bone,rotation){bone.quaternion.copy(bone.parent.getWorldQuaternion(Q()).invert().multiply(group.getWorldQuaternion(Q())).multiply(rotation));bone.updateWorldMatrix(true,true);}
 // The neutral thumb of some full-body rigs hangs well below the palm.
 // Fit spread fingers to the floor once, in the calibrated hand frame.
 // Only the crawl reference owns these rotations. Restore the live rig
 // before returning it to the mixer or calibrating a different pose.
 function openPalm(side) {
  const prefix=side+'Hand',wrist=at(prefix),inward=hands[side].sign*-1;
  // Finger and thumb depths relative to the wrist, fitted to the
  // different lengths and pads of the imported skinned hands (metres).
  const variant=group.userData.character;
  const fingerDrop=variant==='boy'?.035:variant==='ponytail'?.029:.025;
  const thumbDrop=variant==='boy'?.017:variant==='glasses'?.024:.021;
  const restore=[];
  for(const [finger,spread] of [['Index',.12],['Middle',0],['Ring',-.06],['Pinky',-.12],['Thumb',1.06]]){
   const chain=[1,2,3].map(i=>bones[prefix+finger+i]);
   if(!chain.every(Boolean))continue;
   const thumb=finger==='Thumb';
   const direction=V(inward*spread,0,1).normalize();
   const joints=chain.map(b=>group.worldToLocal(b.getWorldPosition(V())));
   const length=joints[0].distanceTo(joints[1])+joints[1].distanceTo(joints[2]);
   const drop=thumb?thumbDrop:fingerDrop+(finger==='Pinky'&&variant!=='boy'?.006:0);
   const slope=clamp((wrist.y-drop-joints[0].y)/length,-.65,.5);
   for(let i=0;i<2;i++){
    const d=direction.clone();d.y=slope+(i?-.045:.045);
    aim(chain[i],chain[i+1],group.localToWorld(at(prefix+finger+(i+1)).add(d)));
    const ref=reference.get(chain[i]);
    restore.push([chain[i],ref.q]);
    ref.q=chain[i].quaternion.clone();
   }
  }
  return ()=>{for(const [b,q]of restore)b.quaternion.copy(q);};
 }

 for(const side of ['Left','Right']){
  // Plant the front of the shoe, with the heel lifted behind the ankle.
  // Calibrate with the actual skin after rotating, just as for the palms.
  const ankle=bones[side+'Foot'],upright=ankle.quaternion.clone();
  const foot=feet[side];
  foot.rotation=Q().setFromAxisAngle(V(1,0,0),group.userData.cast300?1.30:.55).multiply(reference.get(ankle).world);
  worldRotation(ankle,foot.rotation);
  foot.height=Math.max(.015,at(side+'Foot').y-minimumY(samples[side+'Foot']))+.003;
  ankle.quaternion.copy(upright);ankle.updateWorldMatrix(true,true);
  const bone=bones[side+'Hand'],q=bone.quaternion.clone();worldRotation(bone,frame(V(0,0,1),V(0,1,0)).multiply(hands[side].basis));
  const relax=openPalm(side);
  const forward=V(-hands[side].sign*.14,group.userData.character==='boy'?-.094:-.064,1);
  hands[side].ground=frame(forward,V(0,1,0)).multiply(hands[side].basis);
  worldRotation(bone,hands[side].ground);
  hands[side].height=Math.max(.015,at(side+'Hand').y-minimumY(samples[side+'Hand']))+.002;
  relax();bone.quaternion.copy(q);bone.updateWorldMatrix(true,true);
 }
 const cast=Boolean(group.userData.cast300);
 const hipHeight=cast?.205:.214;
 const gaitSide=[['Left',1],['Right',-1]];
 const supportSamples=Object.values(samples).flat();
 let blend=0,phase=0,lastTime=null,travel=0,gaitWeight=0,transitionFrom=0,transitionTo=0,transitionAge=0;
 function aim(bone,child,target){
  const root=bone.getWorldPosition(V()),from=child.getWorldPosition(V()).sub(root).normalize(),to=target.clone().sub(root).normalize(),parent=bone.parent.getWorldQuaternion(Q());
  bone.quaternion.premultiply(parent.clone().invert().multiply(Q().setFromUnitVectors(from,to)).multiply(parent));bone.updateWorldMatrix(true,true);
 }
 function solve(a,b,c,target,pole){
  const origin=a.getWorldPosition(V()),middle=b.getWorldPosition(V()),end=c.getWorldPosition(V()),l1=origin.distanceTo(middle),l2=middle.distanceTo(end),goal=group.localToWorld(target.clone()),direction=goal.clone().sub(origin),d=clamp(direction.length(),Math.abs(l1-l2)+.001,l1+l2-.001);direction.normalize();
  const bend=group.localToWorld(pole.clone()).sub(origin);bend.addScaledVector(direction,-bend.dot(direction)).normalize();const along=(l1*l1-l2*l2+d*d)/(2*d),joint=origin.clone().addScaledVector(direction,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));
  aim(a,b,joint);aim(b,c,origin.addScaledVector(direction,d));
 }
 function restore(){for(const[b,s]of saved){b.quaternion.copy(s.q);if(b===bones.Hips)b.position.copy(s.p);}saved.clear();}
 function apply({active=false,time=0,dt=0,speed=0,backwards=false,reset=false}={}){
  if(saved.size)restore();
  const rewind=reset||(lastTime!==null&&time<lastTime);lastTime=time;
  if(rewind){blend=active?1:0;transitionFrom=transitionTo=blend;transitionAge=1;phase=0;travel=0;gaitWeight=active&&speed>.015?1:0;}
  else{const goal=active?1:0;if(goal!==transitionTo){transitionFrom=blend;transitionTo=goal;transitionAge=0;}const duration=CRAWL_TUNING.transition;transitionAge=Math.min(duration,transitionAge+Math.max(0,dt));blend=T.MathUtils.lerp(transitionFrom,transitionTo,T.MathUtils.smoothstep(transitionAge,0,duration));}
  if(blend<.0001&&!active){blend=phase=travel=gaitWeight=0;return;}
  const amount=clamp(Number(speed)||0,0,1.8);
  gaitWeight=T.MathUtils.damp(gaitWeight,active&&amount>.015?1:0,12,Math.max(0,dt));
  if(active&&amount>.015){travel+=(backwards?-amount:amount)*Math.max(0,dt);phase=travel/CRAWL_CYCLE;}
  for(const b of controlled){saved.set(b,{q:b.quaternion.clone(),p:b.position.clone()});b.quaternion.copy(reference.get(b).q);}
  // A low forearm crawl. Shift weight over the planted arm, keeping
  // the chest almost parallel to the floor and the neck out in front.
  const travelWave=Math.sin(phase*2*Math.PI)*gaitWeight;
  const hips=bones.Hips,pelvis=at('Hips');
  pelvis.y=hipHeight+.005*travelWave*travelWave;
  pelvis.x=.014*travelWave;pelvis.z=0;
  hips.position.copy(hips.parent.worldToLocal(group.localToWorld(pelvis)));
  aim(hips,bones.Spine2,group.localToWorld(V(-.012*travelWave,hipHeight-.039,.55)));
  const neck=at('Neck');
  aim(bones.Neck,bones.Head,group.localToWorld(V(neck.x,neck.y-(cast?.073:.26),neck.z+.09)));
  worldRotation(bones.Head,Q().setFromAxisAngle(V(1,0,0),.08).multiply(reference.get(bones.Head).world));
  for(const [side,sign]of gaitSide){
   const p=phase+(side==='Left'?0:.5),handCycle=crawlContact(p);
   const swing=handCycle.lift*gaitWeight,sweep=handCycle.sweep*gaitWeight;
   const handGoal=V(sign*(.306+.021*swing),hands[side].height+swing*.055,.464+sweep);
   solve(bones[side+'Arm'],bones[side+'ForeArm'],bones[side+'Hand'],handGoal,V(sign*.44,cast?.306:.155,.215));
   worldRotation(bones[side+'Hand'],hands[side].ground);
   const footCycle=crawlContact(p+.5),footLift=footCycle.lift*gaitWeight,footSweep=footCycle.sweep*gaitWeight;
   const footGoal=V(sign*.171,feet[side].height+footLift*.035,-(cast?.345:.34)+footSweep);
   const knee=V(sign*.40,cast?.065:.176,-.16);
   solve(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],footGoal,knee);
   worldRotation(bones[side+'Foot'],feet[side].rotation);
   const sole=minimumY(samples[side+'Foot']),ground=.002+footLift*.035;
   if(Math.abs(sole-ground)>.001){
    footGoal.y+=ground-sole;
    solve(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],footGoal,knee);
    worldRotation(bones[side+'Foot'],feet[side].rotation);
   }
  }
  for(const[b,s]of saved){b.quaternion.slerpQuaternions(s.q,b.quaternion.clone(),blend);if(b===hips)b.position.lerpVectors(s.p,b.position.clone(),blend);}
  // A quaternion crossfade alone drops the still-extended shoes below the
  // floor on entry/exit. Preserve contact using delivered skinned soles and
  // palms while the knees fold, rather than shrinking legs or guessing a bob.
  if(blend<.999){const low=minimumY(supportSamples);if(low<0){const p=at('Hips');p.y-=low;hips.position.copy(hips.parent.worldToLocal(group.localToWorld(p)));}}
  group.updateMatrixWorld(true);
 }
 return{restore,apply,state:()=>({blend,phase,hipHeight,handHeight:{Left:hands.Left.height,Right:hands.Right.height}})};
}
