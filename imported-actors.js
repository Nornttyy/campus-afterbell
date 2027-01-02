import {createPatrolTorch} from './patrol-torch458.js?v=campus-337&rev=458';
import {CHALK_AXIS,chalkStroke} from './teacher-hand-pose278.js?v=campus-281&rev=445';
import {createDeskSkinSupport} from './desk-rest189.js?v=campus-281&rev=281';
import {createCastDeformation,prepareCast300} from './cast300.js?v=campus-334&rev=465';
import {TEACHER_PROPORTIONS} from './teacher-proportions73.js?v=campus-83&rev=372';
import {createFacialEffects} from './facial-effects64.js?v=campus-300&rev=465';
import {requireModelBudget} from './model-budget64.js';
import {createCapturePose} from './capture-poses.js?v=campus-83&rev=444';
import * as THREE from './vendor/three.module.js';
import {normalWalkCycleRate,NORMAL_WALK_SPEEDS,TEACHER_RUN_SPEED} from './movement55.js?v=campus-299&rev=464';
import {cloneCharacter as cloneSkin} from './clone-character57.js?v=campus-83';
import {CampusModelLoader as GLTFLoader} from './model-delivery93.js?v=campus-270&rev=462';
import {createCrawlPose} from './crawl-pose.js?v=campus-334&rev=444';
import {useCharacterBaseColor} from './character-materials.js?v=campus-334&rev=465';
import {createStudentHandMotion,createFingerRig,handFrame} from './hand-motion.js?v=campus-337&rev=444';
import {createWalkingArmPose} from './walking-arm-pose.js?v=campus-300&rev=443';

export async function loadTeacherModel(){
  const url=new URL('./assets/models/teacher-male300.glb?v=mesh-307',import.meta.url);
  const source=await new GLTFLoader().loadAsync(url.href);
  requireModelBudget(source,'teacher-male300');
  const create=()=>createRiggedTeacher({...source,scene:cloneSkin(source.scene)});
  const actor=create();actor.createClone=create;return actor;
}

import {schoolDrawerPack} from './inventory-packs160.js?v=campus-270&rev=270';
import {finishSchoolFurniture} from './school-furniture91.js?v=campus-283&rev=463';

export async function loadDeskModel(grain=null){
  const loader=new GLTFLoader(undefined,{gameMaterials:true});
  // Both frames are built by finishSchoolFurniture. Only the authored drawer is rendered.
  if(typeof window!=='undefined'&&typeof DecompressionStream==='function'){
    try{
      const part=await loader.parsePack(schoolDrawerPack);
      const drawer=part.scene.getObjectByName('DeskDrawer');
      if(!drawer)throw Error('Missing school drawer');
      requireModelBudget(drawer,'desk drawer');
      const furniture=finishSchoolFurniture({name:'DeskBody'},drawer,{name:'ChairBody'},await grain);
      requireModelBudget(furniture.body,'school desk');requireModelBudget(furniture.chair,'school chair');
      drawer.removeFromParent();
      return furniture;
    }catch(error){console.warn('Loading complete school furniture',error);}
  }
  const [gltf,chairAsset]=await Promise.all(['desk-v2','chair-v2'].map(name=>loader.loadAsync(new URL(`./assets/models/${name}.glb?v=mesh-64`,import.meta.url).href)));
  requireModelBudget(gltf,'desk-v2');requireModelBudget(chairAsset,'chair-v2');
  const body=gltf.scene.getObjectByName('DeskBody'),drawer=gltf.scene.getObjectByName('DeskDrawer');
  const chair=chairAsset.scene.getObjectByName('ChairBody');
  if(!body||!drawer||!chair)throw new Error('Furniture must have separate body, drawer and chair');
  const finished=finishSchoolFurniture(body,drawer,chair,await grain);
  requireModelBudget(finished.body,'school desk');requireModelBudget(finished.chair,'school chair');
  drawer.removeFromParent();
  const keptMaterials=new Set(),keptMaps=new Set(),oldMaterials=new Set(),oldMaps=new Set();
  drawer.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat()){keptMaterials.add(m);for(const v of Object.values(m))if(v?.isTexture)keptMaps.add(v);}});
  for(const source of [body,chair])source.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of [o.material].flat())oldMaterials.add(m);}});
  for(const m of oldMaterials)if(!keptMaterials.has(m)){for(const v of Object.values(m))if(v?.isTexture&&!keptMaps.has(v))oldMaps.add(v);m.dispose();}
  for(const map of oldMaps)map.dispose();
  return finished;
}

// Runtime consumes the authored skin and clips. Only root navigation is external.
export function createRiggedTeacher(gltf){
  const group=new THREE.Group();group.name='classroom-teacher-tripo';
  const model=gltf.scene;group.add(model);
  const metric=gltf.parser?.json?.asset?.extras?.characters40?.normalized===true;
  if(!metric){const bounds=new THREE.Box3().setFromObject(model,true),size=bounds.getSize(new THREE.Vector3()),factor=TEACHER_PROPORTIONS.height/size.y;model.scale.multiplyScalar(factor);model.position.y-=bounds.min.y*factor;}
  group.updateMatrixWorld(true);
  const cast=gltf.parser?.json?.asset?.extras?.characters40?.cast300;
  group.userData.asset=cast?'teacher-male300':metric?'teacher-v2':'teacher-v1';group.userData.fingersPerHand=4;
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;}});
  if(!cast)useCharacterBaseColor(model);
  const faceEffects=cast?prepareCast300(model):createFacialEffects(model,{variant:'teacher'});
  if(metric)model.scale.multiplyScalar(TEACHER_PROPORTIONS.height/(gltf.parser.json.asset.extras.characters40.height||TEACHER_PROPORTIONS.sourceHeight));
  group.updateMatrixWorld(true);
  const bones={};model.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig[:_]?/,'')]=o;});
  for(const name of ['Head','LeftHand','RightHand'])if(!bones[name])throw new Error(`Teacher rig missing ${name}`);
  const mixer=new THREE.AnimationMixer(model),actions={};
  for(const clip of gltf.animations){actions[clip.name]=mixer.clipAction(clip);actions[clip.name].setEffectiveWeight(0).play();}
  for(const name of ['Idle','Walk','Write','Card','Throw'])if(!actions[name])throw new Error(`Teacher clip missing ${name}`);
  const anchors={left:new THREE.Group(),right:new THREE.Group()};
  for(const [side,anchor] of Object.entries(anchors)){anchor.name=`teacher-${side}-grip`;group.add(anchor);}
  const chalk=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.11,10),new THREE.MeshStandardMaterial({color:'#fff7df',roughness:.9}));
  // Match the first-person chalk shaft in anatomical coordinates. The
  // exposed end is +Y in cylinder space, independent of the wrist rotation.
  chalk.position.set(-.102,.173,-.108);
  chalk.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),CHALK_AXIS);
  chalk.name='teacher-writing-chalk';anchors.right.add(chalk);
  const localTip=new THREE.Vector3(0,.055,0).applyQuaternion(chalk.quaternion).add(chalk.position);
  let castingChalk=true;
  const position=new THREE.Vector3(),rotation=new THREE.Quaternion(),inverse=new THREE.Quaternion();
  const lookRotation=new THREE.Quaternion();
  const nominalWalkSpeed=Number(gltf.parser?.json?.asset?.extras?.characters40?.nominalWalkSpeed)||1.35;
  let lastTime=null,gesture={card:false,cast:0},lookValue=0,lookPitchValue=0,neckContact=null,walkRate=1,lastDt=0,neckRequestedAt=-Infinity,seatWeight=0,seatHipSaved=null;
  const crawlPose=createCrawlPose(group,bones),capturePose=createCapturePose(group,bones),handMotion=createStudentHandMotion(group,bones,{authoredNeutral:metric}),gripRig=createFingerRig(group,bones,'Left'),poseSaved=new Map();
  const neckPose=new Map(),groundPose=new Map();
  let previousAction=null;
  const deformation=cast?createCastDeformation(model,bones):null;
  const walkingArms=metric?createWalkingArmPose(group,bones):null;
  function saveBone(bone){if(!poseSaved.has(bone))poseSaved.set(bone,bone.quaternion.clone());}
  function aimBone(bone,child,target,save=saveBone){
    group.updateMatrixWorld(true);const from=child.getWorldPosition(new THREE.Vector3()).sub(bone.getWorldPosition(new THREE.Vector3())).normalize(),to=target.clone().sub(bone.getWorldPosition(new THREE.Vector3())).normalize();
    const parent=bone.parent.getWorldQuaternion(new THREE.Quaternion()),delta=new THREE.Quaternion().setFromUnitVectors(from,to);save(bone);
    bone.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent));group.updateMatrixWorld(true);
  }
  function chairLimb(a,b,c,target,pole,save=saveBone){
    if(!a||!b||!c)return;
    const origin=a.getWorldPosition(new THREE.Vector3()),middle=b.getWorldPosition(new THREE.Vector3()),end=c.getWorldPosition(new THREE.Vector3());
    const upper=origin.distanceTo(middle),lower=middle.distanceTo(end),direction=target.clone().sub(origin),distance=THREE.MathUtils.clamp(direction.length(),Math.abs(upper-lower)+.001,upper+lower-.003);direction.normalize();
    const bend=pole.clone().sub(origin).addScaledVector(direction,-pole.clone().sub(origin).dot(direction)).normalize();
    const along=(upper*upper+distance*distance-lower*lower)/(2*distance),height=Math.sqrt(Math.max(0,upper*upper-along*along));
    const wristRotation=c.getWorldQuaternion(new THREE.Quaternion());save(c);
    aimBone(a,b,origin.clone().addScaledVector(direction,along).addScaledVector(bend,height),save);aimBone(b,c,origin.clone().addScaledVector(direction,distance),save);
    // Preserve the feet's ground-facing soles while the knees bend.
    c.quaternion.copy(c.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(wristRotation));group.updateMatrixWorld(true);
  }
  const patrol=cast?createPatrolTorch(group,bones,anchors.left,chairLimb,saveBone):null;
  const idleFingers={Left:gripRig.digits,Right:createFingerRig(group,bones,'Right').digits};
  // Build the same pinch for a chalk wind-up and for writing, once per rig.
  // Use the imported flexion axes and oppose the thumb towards the index pad.
  function gripDigits(side,amount,index,thumb){
    const digits=idleFingers[side];
    for(const {bone,rest,axis,finger,n} of digits){
      const flex=finger==='Thumb'?thumb*[0,.36,.28][n-1]:(finger==='Index'?index:amount)*[.62,.87,.62][n-1];
      bone.quaternion.copy(rest).multiply(new THREE.Quaternion().setFromAxisAngle(axis,flex));
    }
    const base=bones[side+'HandThumb1'],tip=bones[side+'HandThumb3'],pad=bones[side+'HandIndex3'];
    if(base&&tip&&pad){
      const origin=base.getWorldPosition(new THREE.Vector3());
      const from=tip.getWorldPosition(new THREE.Vector3()).sub(origin).normalize();
      const to=pad.getWorldPosition(new THREE.Vector3()).sub(origin).normalize();
      const parent=base.parent.getWorldQuaternion(new THREE.Quaternion());
      const turn=new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(from,to),thumb);
      base.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
    }
    const rotations=digits.map(({bone})=>[bone,bone.quaternion.clone().normalize()]);
    for(const d of digits)d.bone.quaternion.copy(d.rest);
    return rotations;
  }
  const chalkDigits=gripDigits('Right',.80,.80,.80),collarDigits=gripDigits('Left',.81,.70,.73);

  // Move the clavicle as the arm reaches out. The head and the unoccupied
  // shoulder keep their own pose, and neither arm segment changes length.
  function reachShoulder(side){
    const joint=bones[side+'Shoulder'];
    if(!joint)return;
    const axis=new THREE.Vector3(0,1,0).applyQuaternion(group.getWorldQuaternion(new THREE.Quaternion()));
    const parent=joint.parent.getWorldQuaternion(new THREE.Quaternion());
    const rotation=new THREE.Quaternion().setFromAxisAngle(axis,side==='Right'?.69:-.71);
    if(side==='Left'){
      const up=new THREE.Vector3(0,0,1).applyQuaternion(group.getWorldQuaternion(new THREE.Quaternion()));
      rotation.multiply(new THREE.Quaternion().setFromAxisAngle(up,.18));
    }
    saveBone(joint);
    joint.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent));
    joint.updateWorldMatrix(false,true);
  }
  // The throw clip's wrist was authored on the old skeleton. Use the
  // current rig's neutral wrist and hinge through the release instead of
  // reproducing the source's reversed hand axis.
  const elbowRest=bones.RightForeArm.quaternion.clone();
  const wristRest=bones.RightHand.quaternion.clone();
  const wristAxis=bones.RightHand.position.clone().normalize();
  const knuckles=cast?bones.RightHandIndex1.position.clone().sub(bones.RightHandPinky1.position).normalize():null;
  function throwArm(progress){
    const elbow=bones.RightForeArm,wrist=bones.RightHand;
    saveBone(elbow);saveBone(wrist);
    const base=wristAxis.clone().applyQuaternion(elbowRest);
    const bent=wristAxis.clone().applyQuaternion(elbow.quaternion);
    const bend=base.angleTo(bent);
    if(bend>1.82){
      const reduce=new THREE.Quaternion().setFromUnitVectors(bent,base);
      elbow.quaternion.premultiply(reduce.slerp(new THREE.Quaternion(),1.82/bend));
    }
    const wind=THREE.MathUtils.smoothstep(progress,0,.26);
    const release=THREE.MathUtils.smoothstep(progress,.35,.68);
    const relax=THREE.MathUtils.smoothstep(progress,.68,1);
    const flex=(.22*wind-.52*release)*(1-relax);
    wrist.quaternion.copy(wristRest).multiply(new THREE.Quaternion().setFromAxisAngle(knuckles,flex));
  }
  function writeOnBoard({tip,frame}){
    const wrist=bones.RightHand;
    const target=group.localToWorld(tip.sub(localTip.clone().applyQuaternion(frame)));
    const desired=group.getWorldQuaternion(new THREE.Quaternion()).multiply(frame);
    const source=anchors.right.getWorldQuaternion(new THREE.Quaternion());
    const orientation=desired.multiply(source.invert()).multiply(wrist.getWorldQuaternion(new THREE.Quaternion()));
    reachShoulder('Right');
    const pole=group.localToWorld(new THREE.Vector3(-.50,1.08,.24));
    chairLimb(bones.RightArm,bones.RightForeArm,wrist,target,pole);
    wrist.quaternion.copy(wrist.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(orientation));
    syncAnchors();
  }
  const deskSkin={Left:createDeskSkinSupport(model,'Left'),Right:createDeskSkinSupport(model,'Right')};
  let activeDesk=null;
  function sitOnOfficeChair(seated,dt,reset,restDesk){
    activeDesk=seated&&!gesture.card&&!gesture.cast?restDesk:null;
    seatWeight=reset?(seated?1:0):THREE.MathUtils.damp(seatWeight,seated?1:0,9,dt);
    if(seatWeight<.0001){seatWeight=0;return;}
    group.updateMatrixWorld(true);const hip=bones.Hips;if(!hip)return;
    const feet={},hands={};for(const side of ['Left','Right']){feet[side]=group.worldToLocal(bones[side+'Foot'].getWorldPosition(new THREE.Vector3()));hands[side]=group.worldToLocal(bones[side+'Hand'].getWorldPosition(new THREE.Vector3()));}
    // The cushion top is 0.5225 m. The pelvis is above it, with thighs going
    // forward and shins down; this is separate from the 0.34 m floor stun.
    seatHipSaved=hip.position.clone();const pelvis=group.worldToLocal(hip.getWorldPosition(new THREE.Vector3()));pelvis.y=THREE.MathUtils.lerp(pelvis.y,.5225+(.685-.5225)*TEACHER_PROPORTIONS.height/TEACHER_PROPORTIONS.sourceHeight,seatWeight);pelvis.z-=.025*seatWeight;hip.position.copy(hip.parent.worldToLocal(group.localToWorld(pelvis)));group.updateMatrixWorld(true);
    if(activeDesk&&bones.Spine){
      const spine=bones.Spine;saveBone(spine);
      const parent=spine.parent.getWorldQuaternion(new THREE.Quaternion());
      const lean=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0).applyQuaternion(group.getWorldQuaternion(new THREE.Quaternion())),.31*seatWeight);
      spine.quaternion.premultiply(parent.clone().invert().multiply(lean).multiply(parent));spine.updateWorldMatrix(false,true);
    }
    for(const [side,sign]of [['Left',1],['Right',-1]]){
      const foot=feet[side].clone().lerp(new THREE.Vector3(sign*.14,feet[side].y,.24),seatWeight);
      chairLimb(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],group.localToWorld(foot),group.localToWorld(new THREE.Vector3(sign*.25,.55,.68)));
      if(gesture.cast>0||gesture.card)continue;
      const rest=restDesk?new THREE.Vector3(sign*restDesk.spread,restDesk.top+.055,restDesk.wristZ):new THREE.Vector3(sign*.235,.70,.26);
      const hand=hands[side].clone().lerp(rest,seatWeight);
      chairLimb(bones[side+'Arm'],bones[side+'ForeArm'],bones[side+'Hand'],group.localToWorld(hand),group.localToWorld(new THREE.Vector3(sign*.38,.91,.08)));
      if(activeDesk){
        for(const {bone,rest,axis} of idleFingers[side]){
          saveBone(bone);
          const relaxed=rest.clone().multiply(new THREE.Quaternion().setFromAxisAngle(axis,-.20));
          bone.quaternion.slerp(relaxed,seatWeight);
        }
        bones[side+'Hand'].updateWorldMatrix(false,true);
      }
      const wrist=bones[side+'Hand'],frame=handFrame(bones,side),character=group.getWorldQuaternion(new THREE.Quaternion());
      const along=new THREE.Vector3(0,0,1).applyQuaternion(character),dorsal=new THREE.Vector3(0,1,0).applyQuaternion(character),across=new THREE.Vector3().crossVectors(along,dorsal).normalize();
      const source=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(frame.across,frame.along,frame.normal)),desired=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across,along,dorsal));
      const delta=desired.multiply(source.invert()),parent=wrist.parent.getWorldQuaternion(new THREE.Quaternion()),rotation=wrist.quaternion.clone();saveBone(wrist);wrist.quaternion.slerp(parent.clone().invert().multiply(delta).multiply(parent).multiply(rotation),seatWeight);
      group.updateMatrixWorld(true);
      if(activeDesk){
        const bottom=deskSkin[side](),target=wrist.getWorldPosition(new THREE.Vector3());
        if(Number.isFinite(bottom)){
          target.y+=(group.getWorldPosition(new THREE.Vector3()).y+restDesk.top+.001-bottom)*seatWeight;
          chairLimb(bones[side+'Arm'],bones[side+'ForeArm'],wrist,target,group.localToWorld(new THREE.Vector3(sign*.36,.88,.16)));
        }
      }
    }
  }
  let collarStart=-Infinity;
  function gripNeck(contact,collar=false){
    if(!contact?.toArray().every(Number.isFinite))return;
    if(collar&&(!neckContact||lastTime-neckRequestedAt>lastDt*1.5+1e-7))collarStart=lastTime;
    neckContact=contact.clone();neckRequestedAt=lastTime;group.updateMatrixWorld(true);
    const arm=bones.LeftArm,elbow=bones.LeftForeArm,wrist=bones.LeftHand;if(!arm||!elbow||!wrist)return;
    const affected=[arm,elbow,wrist,...gripRig.digits.map(d=>d.bone)];
    if(collar&&bones.LeftShoulder)affected.push(bones.LeftShoulder);
    const before=new Map(affected.map(bone=>[bone,bone.quaternion.clone()]));
    if(collar&&bones.LeftShoulder){
      // settleNeckPose may have restored the previous contact this frame.
      const joint=bones.LeftShoulder;
      if(poseSaved.has(joint))joint.quaternion.copy(poseSaved.get(joint));
      reachShoulder('Left');
    }
    const character=group.getWorldQuaternion(new THREE.Quaternion()),along=(collar?new THREE.Vector3(0,.77,.638):new THREE.Vector3(0,.28,.96)).normalize().applyQuaternion(character);
    const origin=arm.getWorldPosition(new THREE.Vector3()),middle=elbow.getWorldPosition(new THREE.Vector3()),end=wrist.getWorldPosition(new THREE.Vector3()),goal=contact.clone().addScaledVector(along,-.075);
    if(collar){
      // Offset to the actual middle fingertip on the current teacher mesh.
      const pad=cast?new THREE.Vector3(0,.038,.161):new THREE.Vector3(0,.067,.170);
      goal.copy(contact).sub(pad.applyQuaternion(character));
    }
    const upper=origin.distanceTo(middle),lower=middle.distanceTo(end),direction=goal.clone().sub(origin),distance=THREE.MathUtils.clamp(direction.length(),.025,upper+lower-.008);direction.normalize();
    const pole=new THREE.Vector3(1,-.65,0).applyQuaternion(character);pole.addScaledVector(direction,-pole.dot(direction)).normalize();
    const reach=(upper*upper+distance*distance-lower*lower)/(2*distance),bend=Math.sqrt(Math.max(0,upper*upper-reach*reach));
    aimBone(arm,elbow,origin.clone().addScaledVector(direction,reach).addScaledVector(pole,bend));aimBone(elbow,wrist,origin.clone().addScaledVector(direction,distance));
    const frame=handFrame(bones,'Left'),dorsal=(collar?new THREE.Vector3(0,.638,-.77):new THREE.Vector3(0,.96,-.28)).normalize().applyQuaternion(character);
    const source=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(frame.across,frame.along,frame.normal));
    const across=new THREE.Vector3().crossVectors(along,dorsal).normalize(),target=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across,along,dorsal));
    const delta=target.multiply(source.invert()),parent=wrist.parent.getWorldQuaternion(new THREE.Quaternion());saveBone(wrist);wrist.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent));
    if(collar)for(const [bone,q] of collarDigits){saveBone(bone);bone.quaternion.copy(q);}
    else for(const d of gripRig.digits){saveBone(d.bone);const amount=d.finger==='Thumb'?.35:d.finger==='Index'?.46:.57;d.bone.quaternion.copy(d.rest).multiply(new THREE.Quaternion().setFromAxisAngle(d.axis,amount*[.62,.87,.62][d.n-1]));}
    // IK computes the contact pose, but never teleports the visible arm there.
    // Store local rotations so carrying turns transport the hand with its body.
    // Once closed, track the cloth directly, including on the first
    // stride when the walk clip lowers the shoulders.
    const blend=collar&&lastTime-collarStart>.22?1:1-Math.exp(-(collar?19:10)*lastDt);
    for(const bone of affected){bone.quaternion.copy(before.get(bone).slerp(bone.quaternion,blend));neckPose.set(bone,bone.quaternion.clone());}
    deformation?.syncGripTwist();
    syncAnchors();
  }
  function settleNeckPose(time,dt){
    if(!neckPose.size)return;
    // gripNeck is called after update by the classroom. Retain the previous
    // contact for that one frame, then blend back if no new request arrives.
    const stillRequested=neckContact&&time-neckRequestedAt<=Math.max(dt,lastDt)*1.5+1e-7;
    const blend=stillRequested?0:1-Math.exp(-10*dt);let remaining=0;
    for(const [bone,previous]of neckPose){
      const target=bone.quaternion.clone();saveBone(bone);bone.quaternion.copy(previous.clone().slerp(target,blend));
      remaining=Math.max(remaining,bone.quaternion.clone().normalize().angleTo(target.normalize()));neckPose.set(bone,bone.quaternion.clone());
    }
    if(!stillRequested&&remaining<.0002){neckPose.clear();neckContact=null;}
  }
  const weights={Idle:1,Walk:0,Write:0,Card:0,Throw:0};
  actions.Idle.setEffectiveWeight(1);
  function syncAnchors(rig=bones){
    group.updateMatrixWorld(true);group.getWorldQuaternion(inverse).invert();
    for(const [side,anchor] of Object.entries(anchors)){
      const bone=rig[side==='right'?'RightHand':'LeftHand'];
      bone.getWorldPosition(position);anchor.position.copy(group.worldToLocal(position));
      const frame=handFrame(rig,side==='right'?'Right':'Left');
      rotation.setFromRotationMatrix(new THREE.Matrix4().makeBasis(frame.across,frame.along,frame.normal));anchor.quaternion.copy(inverse).multiply(rotation);
    }
    group.updateMatrixWorld(true);
  }
  // A second skin has different limb lengths. Reuse the contact solver so
  // its palm reaches the same collar / chalk tip, with unscaled fingers.
  function alignAppearance(rig,carrying){
    if(seatWeight>0)rig.Hips.position.lerp(bones.Hips.position,seatWeight);
    for(const side of ['Left','Right']){
      const contact=side==='Left'?carrying:chalk.visible&&gesture.cast===0;
      if(!contact&&!activeDesk)continue;
      const target=bones[side+'Hand'].getWorldPosition(new THREE.Vector3());
      const pole=bones[side+'ForeArm'].getWorldPosition(new THREE.Vector3());
      chairLimb(rig[side+'Arm'],rig[side+'ForeArm'],rig[side+'Hand'],target,pole,()=>{});
    }
    syncAnchors(rig);
  }
  function update(time,{board=null,restDesk=null,torchOn=null,jumpHeight=0,inkLeft=0,walking=0,speed=null,sprinting=false,backwards=false,look=0,lookYaw=null,lookPitch=0,phase='board',crawling=false,seated=false}={}){
    // The teacher never crawls, including stale motion snapshots or editor input.
    crawling=false;
    const reset=lastTime===null||time<lastTime;
    // Match the game's 250 ms foreground bound; dropping time here alone
    // makes the teacher move farther than its feet animate on slow frames.
    const dt=reset?0:Math.min(.25,Math.max(0,time-lastTime));lastTime=time;lastDt=dt;
    if(reset){neckPose.clear();neckContact=null;neckRequestedAt=-Infinity;}
    // A measured speed controls cadence. Do not also shrink the stride by
    // mixing Idle into Walk at that same fractional speed.
    const moving=phase==='stunned'||seated?0:Number.isFinite(speed)?(speed>.03?1:0):THREE.MathUtils.clamp(walking,0,1),write=phase==='board'&&!seated?(1-moving):0;
    const target={Idle:1-moving-write,Walk:moving,Write:write,Card:0,Throw:0};
    if(gesture.card){Object.keys(target).forEach(k=>target[k]=k==='Card'?1:0);}
    else if(gesture.cast>0){Object.keys(target).forEach(k=>target[k]=k==='Throw'?1:0);}

    for(const [name,action] of Object.entries(actions)){
      weights[name]=target[name]||0;
      action.setEffectiveWeight(weights[name]);
      if(reset)action.time=0;
    }
    const run=metric&&sprinting&&moving?THREE.MathUtils.smoothstep(speed,NORMAL_WALK_SPEEDS.teacher,TEACHER_RUN_SPEED):0;
    const requestedRate=Number.isFinite(speed)?metric?normalWalkCycleRate('teacher',speed,nominalWalkSpeed):THREE.MathUtils.clamp(Math.max(0,speed)/nominalWalkSpeed,.1,3.8):.55+moving*.45;
    const stride=cast&&Number.isFinite(speed)?THREE.MathUtils.smoothstep(speed,nominalWalkSpeed,NORMAL_WALK_SPEEDS.teacher):0;
    walkRate=moving?requestedRate*(1+.42*run)*(1+.28*stride):0;
    actions.Walk.setEffectiveTimeScale(backwards?-walkRate:walkRate);
    actions.Throw.paused=true;actions.Throw.time=THREE.MathUtils.clamp(gesture.cast,0,1)*actions.Throw.getClip().duration;
    deformation?.restore();
    for(const [bone,q]of groundPose)bone.quaternion.copy(q);groundPose.clear();
    capturePose.restore();crawlPose.restore();
    if(seatHipSaved){bones.Hips.position.copy(seatHipSaved);seatHipSaved=null;}
    walkingArms?.restore();
    for(const [bone,rotation]of poseSaved)bone.quaternion.copy(rotation);poseSaved.clear();handMotion.restore();mixer.update(dt);
    handMotion.apply({time,dt,reset,seated:write>.35,mood:write>.35?'writing':'resting',moving,carrying:false});settleNeckPose(time,dt);
    walkingArms?.apply({jumpHeight,run,stride,occupiedSide:neckContact?'Left':null,weight:weights.Walk||0,seated,crawling,restraint:phase==='stunned'?'stunned':'free',teacher:true,walkTime:actions.Walk.time,cycleDuration:actions.Walk.getClip().duration});
    sitOnOfficeChair(seated&&phase!=='stunned',dt,reset,restDesk);
    // Look offset is applied after sampling, never accumulated into the bind pose.
    const stroke=weights.Write>.35?chalkStroke(time,board,group.getWorldPosition(new THREE.Vector3()).y):null;
    let yawTarget=Number.isFinite(lookYaw)?lookYaw:THREE.MathUtils.clamp(look,-.5,.5);
    let pitchTarget=Number(lookPitch)||0;
    if(cast&&stroke){
      // Follow the line of writing, with only a fraction of the wrist's motion.
      yawTarget+=THREE.MathUtils.clamp(.44*Math.atan2(stroke.tip.x,stroke.tip.z),-.22,.05);
      pitchTarget+=THREE.MathUtils.clamp((1.848-stroke.tip.y)*.52,-.08,.18);
    }
    // The body already turns towards the aim in the scene controller.
    const alpha=reset||cast?1:1-Math.exp(-dt*12);
    lookValue+=Math.atan2(Math.sin(yawTarget-lookValue),Math.cos(yawTarget-lookValue))*alpha;lookPitchValue=THREE.MathUtils.lerp(lookPitchValue,pitchTarget,alpha);
    const characterRotation=group.getWorldQuaternion(new THREE.Quaternion()),headParent=bones.Head.parent.getWorldQuaternion(new THREE.Quaternion());
    lookRotation.setFromEuler(new THREE.Euler(lookPitchValue,lookValue,0,'YXZ')).premultiply(characterRotation).multiply(characterRotation.clone().invert());
    saveBone(bones.Head);bones.Head.quaternion.premultiply(headParent.clone().invert().multiply(lookRotation).multiply(headParent));
    crawlPose.apply({active:crawling&&!seated,time,dt,speed:Number.isFinite(speed)?speed:0,reset});
    const support={};for(const side of ['Left','Right']){const foot=bones[side+'Foot'];if(foot)support[side]={height:group.worldToLocal(foot.getWorldPosition(new THREE.Vector3())).y,rotation:foot.getWorldQuaternion(new THREE.Quaternion())};}
    capturePose.apply(phase==='stunned'?'stunned':'free',time,dt,{reset});
    if(capturePose.state().weight>.001){
      // Pose blending alone can send a recovering knee through the floor.
      // Replant each foot after that blend, without moving/scaling the root.
      const save=bone=>{if(!groundPose.has(bone))groundPose.set(bone,bone.quaternion.clone());};
      for(const [side,sign]of [['Left',1],['Right',-1]]){const foot=bones[side+'Foot'],base=support[side];if(!base)continue;const goal=group.worldToLocal(foot.getWorldPosition(new THREE.Vector3()));goal.y=Math.max(goal.y,base.height);chairLimb(bones[side+'UpLeg'],bones[side+'Leg'],foot,group.localToWorld(goal),group.localToWorld(new THREE.Vector3(sign*.28,.42,.58)),save);foot.quaternion.copy(foot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(base.rotation));group.updateMatrixWorld(true);}
    }
    faceEffects.update({stunned:phase==='stunned',inkLeft},dt,reset);
    const winding=gesture.cast>0&&gesture.cast<.68&&castingChalk;
    chalk.visible=phase!=='stunned'&&!gesture.card&&(winding||gesture.cast===0&&write>0&&weights.Write>.35);
    if(chalk.visible)for(const [bone,rotation] of chalkDigits){saveBone(bone);bone.quaternion.copy(rotation);}
    if(cast&&weights.Throw>0)throwArm(gesture.cast);
    patrol?.(phase==='stunned'||neckContact?null:torchOn,yawTarget,lookPitch,dt,reset);
    syncAnchors();
    if(chalk.visible&&!winding&&stroke)writeOnBoard(stroke);
    const action=weights.Throw?'throw':write?'board':'rest';
    deformation?.apply(reset||previousAction!==action,dt);
    previousAction=action;
  }
  update(0,{phase:'watching'});
  return{group,bones,chalk,update,alignAppearance,deskRestHeight:()=>activeDesk?group.getWorldPosition(position).y+activeDesk.top:null,getHand:side=>anchors[side],castChalk:(progress,withChalk=true)=>{castingChalk=withChalk;gesture.cast=THREE.MathUtils.clamp(Number(progress)||0,0,1);},gripNeck,setGesture:value=>{gesture={card:false,cast:0,...value};},
    dispose(){faceEffects.dispose();mixer.stopAllAction();mixer.uncacheRoot(model);},
    diagnostics:()=>({asset:group.userData.asset,clips:Object.keys(actions),weights:{...weights},height:TEACHER_PROPORTIONS.height,face:faceEffects.diagnostics(),animation:{time:mixer.time,walkRate,nominalWalkSpeed},hands:handMotion.diagnostics(),headLook:{yaw:lookValue,pitch:lookPitchValue},seatedWeight:seatWeight,capture:capturePose.state(),crawl:crawlPose.state()})};
}
