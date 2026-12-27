import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Quaternion,Euler,Group,Mesh,Vector3,PerspectiveCamera,ShaderLib} from '../dist/vendor/three.module.js';
import {createDeskHands,createDeskItem,loadPropAssets} from '../dist/game-actors.js';
import {CLASSROOM_PROP_SOURCES} from '../dist/prop-assets.js?v=campus-83';
import {createStudentViewPose} from '../dist/student-view279.js';
import {createRiggedPalm} from '../dist/student-assets.js';
import {studentCarryFits} from '../dist/student-carry338.js';
import {createHandAnimationRuntime} from '../dist/hand-animation-runtime59.js';
import {PUBLISHED_HAND_ANIMATIONS} from '../dist/published-hand-animations61.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {handSamplingRig,propSurface} from './whole-palm-geometry54.mjs';

const files={...CLASSROOM_PROP_SOURCES};
delete files.garlic;
const models=await loadPropAssets(files,{loader:{loadAsync:url=>loadGeometry(new URL(url).pathname.split('/').pop())}});
assert.deepEqual(models.failed,[]);
const skins=await Promise.all(['left','right'].map(side=>loadGeometry('student-hand-'+side+'-317.glb')));
const drawer={amount:1,lip:.811,floor:.659,centerX:0,centerZ:-.30,handle:{slide:1}};
const kinds=Object.keys(studentCarryFits);
function fixture(){
 const view=createStudentViewPose();
 const hands=createDeskHands({studentView:view,createHand:(s,k)=>createRiggedPalm(skins[s<0?0:1],s,k)});
 const left=hands.getHand('left'),palm=left.group;
 let bone;
 palm.traverse(p=>{if(p.isBone&&p.name.endsWith('LeftHand'))bone=p;});
 const rotation=obj=>obj.getWorldQuaternion(new Quaternion()).normalize();
 let t=0;
 function frame(action,state={}){
  hands.update(t+=.05,{action,carrying:true,freeLook:true,seated:true,drawer,...state});
  hands.group.updateMatrixWorld(true);
  assert.equal(hands.getItemState().visible,true,action);
  return {prop:hands.getProp(action),wrist:rotation(palm),joint:rotation(bone)};
 }
 return {hands,view,left,frame};
}
function sameWrist(expected,actual,label){
 for(const key of ['wrist','joint'])assert.ok(expected[key].angleTo(actual[key])<1e-6,label+' '+key);
}

test('view contact follows the fingers, clears on switch and never marks world copies',()=>{
 const {left,frame}=fixture();
 const skin=left.group.getObjectByProperty('isSkinnedMesh',true);
 const compile=(material,base)=>{
  const shader={...base,uniforms:{}};
  material.onBeforeCompile(shader);
  return shader.uniforms;
 };
 const {gripShape,toGrip,viewPads}=compile(skin.material,ShaderLib.basic);
 const camera=new PerspectiveCamera();
 camera.position.set(4,.25,-1);
 camera.rotation.set(.3,-.15,.05);
 camera.updateMatrixWorld();
 for(const kind of ['drink','burger','lunch']){
  const {prop}=frame(kind);
  const part=prop.getObjectByProperty('isMesh',true);
  const world=createDeskItem(kind).getObjectByProperty('isMesh',true);
  const material=[part.material].flat()[0],original=[world.material].flat()[0];
  assert.notEqual(material,original);
  assert.equal(compile(original,ShaderLib.standard).gripTips,undefined);
  const tips=compile(material,ShaderLib.standard).gripTips.value;
  for(const progress of [0,.44]){
   frame(kind,{holding:!!progress,eating:!!progress,progress});
   // Draw in reverse order to ensure the prop never uses the previous pose.
   material.onBeforeRender(null,null,camera);
   skin.onBeforeRender();
   assert.ok(gripShape.value.x>0);
   const local=prop.matrixWorld.clone().invert().multiply(skin.matrixWorld);
   assert.ok(toGrip.value.equals(local));
   for(const [i,point] of tips.entries()){
    const pad=viewPads.value[3*i+2].clone().applyMatrix4(skin.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    assert.ok(point.distanceTo(pad)<1e-6,kind+' stale tip '+i);
   }
  }
  frame('snack');
  skin.onBeforeRender();
  assert.equal(gripShape.value.x,0,kind+' shadow stayed on the palm');
 }
});

test('the actual snack wrist is preserved on pickup, item switches, and seated and standing carries',()=>{
 const {frame,view}=fixture();
 const snack=frame('snack');
 const original=new Quaternion().setFromEuler(new Euler(-1.08,.24,.13,'ZXY'))
  .multiply(new Quaternion().setFromEuler(new Euler(0,.72,.19,'ZYX')))
  .multiply(new Quaternion().setFromEuler(new Euler(3.055985,.026803,-2.044266)).invert());
 assert.ok(snack.wrist.angleTo(original)<1e-6);
 for(const ordinary of [true,false]){
  view.ordinary=ordinary;
  for(const state of [{drawer:{...drawer,pickup:{x:-.22,y:.716,z:-.21}}},{seated:false,drawer:null},{seated:true,drawer:null}]){
   const target=frame('snack',state);
   sameWrist(snack,target,'seated and standing grip must match');
   for(const kind of [...kinds,'foodWaste','hotpotPlate','hotpotBite','energySmall','energyLarge']){
    const s={...state,mealDish:kind==='foodWaste'?'drink':'beef'};
    for(let i=0;i<7;i++)sameWrist(target,frame(kind,s),kind);
   }
  }
 }
});

test('changing the held object does not disturb the authored stride',t=>{
 const motion=createHandAnimationRuntime({fallbackDocument:PUBLISHED_HAND_ANIMATIONS,bodyRelativeStanding:true,storage:null,eventTarget:null});
 t.after(()=>motion.dispose());
 const {frame}=fixture();
 for(let i=0;i<32;i++){
  const state={role:'student',character:'boy',seated:false,drawer:null,movement:1,walkPhase:i*.2,carrying:true,freeLook:true};
  state.animationPose=motion.sample(state,i/30);
  const expected=frame('snack',state);
  for(const kind of kinds)sameWrist(expected,frame(kind,state),kind+' step '+i);
 }
});

test('all four finger pads touch each visible prop without resizing the hand or world items',()=>{
 const bounds=obj=>new Box3().setFromObject(obj,true).getSize(new Vector3());
 const originals=new Map(kinds.map(kind=>[kind,bounds(createDeskItem(kind))]));
 const {left,frame}=fixture(),skin=handSamplingRig(left,{samples:Infinity});
 const handScale=left.group.scale.clone(),ref=frame('snack');
 for(const kind of kinds){
  // Let the finger closure finish after pickup.
  for(let i=0;i<4;i++)frame(kind);
  const result=frame(kind),{prop}=result;
  sameWrist(ref,result,kind);
  assert.ok(left.group.scale.equals(handScale),kind+' hand scale');
  assert.ok(bounds(createDeskItem(kind)).distanceTo(originals.get(kind))<1e-6,kind+' world model changed');
  // Ignore hidden submeshes. Sample in metres in the actual viewing frame.
  const visible=new Group();
  prop.traverseVisible(mesh=>{
   if(!mesh.isMesh)return;
   const part=new Mesh(mesh.geometry,mesh.material);
   part.matrixAutoUpdate=false;part.matrix.copy(mesh.matrixWorld);visible.add(part);
  });
  const surface=propSurface(visible);
  for(const digit of ['Index','Middle','Pinky','Thumb']){
   let gap=Infinity;
   for(const v of skin.points(digit))if(v.pad)gap=Math.min(gap,surface.query(v.applyMatrix4(left.group.matrixWorld)).distance);
   assert.ok(gap<.002,kind+' '+digit+' pad gap '+gap);
  }
 }
});

test('the same authored size and mount survive item switches and changes of posture',()=>{
 const {frame,left}=fixture();
 for(const seated of [true,false,true]){
  for(const kind of kinds){
   const {prop}=frame(kind,{seated,drawer:seated?drawer:null});
   const {viewScale,position}=studentCarryFits[kind];
   assert.ok(prop.scale.distanceTo(new Vector3().setScalar(viewScale))<1e-6,kind+' size drift');
   const point=left.group.worldToLocal(prop.getWorldPosition(new Vector3()));
   assert.ok(point.distanceTo(new Vector3().fromArray(position))<1e-6,kind+' mount drift');
  }
 }
});

test('actual wrist and finger bases stay at the same depth across all carried objects',()=>{
 const {left,hands,frame}=fixture();
 const right=hands.getHand('right').group;
 const anchors=[left.group];
 left.group.traverse(b=>{
  if(b.isBone&&/LeftHand((Thumb|Index|Middle|Pinky)1)?$/.test(b.name))anchors.push(b);
 });
 assert.equal(anchors.length,6);
 const read=()=>anchors.map(b=>b.getWorldPosition(new Vector3()));
 const equal=(a,b,what)=>a.forEach((p,i)=>assert.ok(p.distanceTo(b[i])<1e-6,what+' '+anchors[i].name));
 for(const state of [{seated:true,drawer},{seated:false,drawer:null}]){
  frame('snack',state);
  const fixed=read();
  for(const kind of kinds){
   for(let n=0;n<6;n++)frame(kind,state);
   equal(fixed,read(),kind);
   if(state.seated){
    const other=right.getWorldPosition(new Vector3());
    assert.ok(Math.abs(fixed[0].z-other.z)<1e-6&&Math.abs(fixed[0].y-other.y)<1e-6,kind+' unequal rest depths');
   }
  }
 }
});

test('the student holds an upright can with three fingers down the wall and the thumb opposite',()=>{
 const {frame,left}=fixture(),skin=handSamplingRig(left,{samples:Infinity});
 let prop;
 for(let i=0;i<6;i++)({prop}=frame('drink'));
 const surface=propSurface(prop);
 const toCan=prop.matrixWorld.clone().invert().multiply(left.group.matrixWorld);
 const lid=new Vector3(0,1,0).transformDirection(prop.matrixWorld);
 const towardEye=prop.getWorldPosition(new Vector3()).normalize().negate();
 // This is the player's downward view of the desk. Check both the
 // projected axis and how much of the lid is visible before drinking.
 const up=new Vector3(0,Math.cos(1.285),-Math.sin(1.285));
 assert.ok(lid.dot(up)>.86&&Math.abs(lid.x)<.24,'tilted across the palm');
 assert.ok(lid.dot(towardEye)>0&&lid.dot(towardEye)<.5,'should see the side of the can');
 assert.ok(Math.abs(prop.scale.x-prop.scale.y)<1e-6&&Math.abs(prop.scale.y-prop.scale.z)<1e-6,'distorted can');
 const contact={};
 for(const name of ['Index','Middle','Pinky','Thumb','Palm']){
  let gap=Infinity,depth=0;
  for(const p of skin.points(name)){
   const sample=surface.query(p.applyMatrix4(toCan));
   depth=Math.min(depth,sample.signed);
   if(p.pad&&sample.distance<gap){
    gap=sample.distance;
    contact[name]=sample.point.clone();
   }
  }
  assert.ok(gap*prop.scale.x<.0006,name+' gap '+gap);
  assert.ok(depth*prop.scale.x>-.001,name+' sinks into the can');
 }
 const radial=p=>new Vector3(p.x,0,p.z).normalize();
 assert.ok(radial(contact.Thumb).dot(radial(contact.Middle))<-.65,'opposing pads');
 assert.ok(contact.Index.y>contact.Middle.y+.015&&contact.Middle.y>contact.Pinky.y+.015,'fingers out of order');
 for(const p of Object.values(contact))assert.ok(Math.abs(p.y)<.050,'grip should stay clear of both rims');
 assert.ok(Math.abs(contact.Thumb.y-contact.Middle.y)<.018,'thumb should meet the middle of the can');
});

test('drinking keeps the can fixed in the palm, opens once and resets on interruption',()=>{
 const {frame,left}=fixture();
 const socket=prop=>left.group.matrixWorld.clone().invert().multiply(prop.matrixWorld);
 const {prop}=frame('drink'),atRest=socket(prop);
 for(const progress of [.04,.09,.16,.53,.9,.97]){
  frame('drink',{holding:true,eating:true,progress});
  const rel=socket(prop),opening=prop.getObjectByName('opened-drink');
  assert.ok(opening?.visible);
  assert.ok(opening.position.equals(prop.userData.biteOrigin));
  assert.ok(rel.elements.every((v,i)=>Math.abs(atRest.elements[i]-v)<1e-5),'slip '+progress);
 }
 frame('drink');
 assert.equal(prop.children.filter(n=>n.name==='opened-drink').length,1);
 assert.equal(prop.getObjectByName('opened-drink').visible,false);
 assert.equal(prop.userData.biteOrigin,undefined);
});

test('food gestures never reset the fitted prop size, including after releasing early',()=>{
 const {frame}=fixture();
 for(const kind of ['snack','chips','noodles','gum','drink','burger','banana','lunch']){
  const prop=frame(kind).prop,scale=prop.scale.clone();
  for(const progress of [.05,.21,.48,0,0]){
   frame(kind,{holding:!!progress,eating:!!progress,progress});
   assert.ok(prop.scale.distanceTo(scale)<1e-6,kind+' at '+progress);
  }
 }
});

test('the sip tilts the can and wrist together without twisting, and releasing restores the carry',()=>{
 const {frame,view}=fixture();
 const axis=prop=>new Vector3(0,1,0).transformDirection(prop.matrixWorld);
 for(const ordinary of [true,false])for(const seated of [true,false]){
  view.ordinary=ordinary;
  const pose={seated,drawer:seated?drawer:null};
  const rest=frame('drink',pose),up=axis(rest.prop);
  let last=0;
  for(const progress of [.02,.06,.10,.14,.22,.68,.85,.90,.95,.99]){
   const sip=frame('drink',{...pose,holding:true,eating:true,progress});
   const angle=up.angleTo(axis(sip.prop));
   assert.ok(Math.abs(rest.wrist.angleTo(sip.wrist)-angle)<1e-5,'wrist rolled around the can');
   assert.ok(progress<=.85?angle>=last-1e-5:angle<=last+1e-5,'tilt reversed mid-motion');
   if(progress===.68)assert.ok(angle>.45&&angle<1.1,'sip needs a single moderate tilt');
   last=angle;
  }
  frame('drink',{...pose,holding:true,eating:true,progress:.5});
  const released=frame('drink',pose);
  sameWrist(rest,released,'cancel sip');
  assert.ok(up.angleTo(axis(released.prop))<1e-6);
 }
});

test('a bite pitches the whole grip without rolling the wrist or sliding the food',()=>{
 const {frame,left,view}=fixture();
 const mount=prop=>left.group.matrixWorld.clone().invert().multiply(prop.matrixWorld);
 for(const kind of ['banana','burger','lunch','snack','noodles','chips']){
  for(const seated of [true,false]){
   view.ordinary=seated;
   const pose={seated,drawer:seated?drawer:null};
   const rest=frame(kind,pose),socket=mount(rest.prop);
   let maxTilt=0;
   for(const progress of [.025,.065,.14,.32,.5,.7,.93,.98]){
    const bite=frame(kind,{...pose,holding:true,eating:true,progress});
    const label=kind+' '+seated+' '+progress;
    const delta=bite.wrist.clone().multiply(rest.wrist.clone().invert());
    assert.ok(Math.abs(delta.y)+Math.abs(delta.z)<1e-5,label+' rolled wrist');
    maxTilt=Math.max(maxTilt,rest.wrist.angleTo(bite.wrist));
    assert.ok(mount(bite.prop).elements.every((v,i)=>Math.abs(v-socket.elements[i])<1e-5),label+' slipped');
   }
   assert.ok(maxTilt>.035&&maxTilt<.28,kind+' tilt '+maxTilt);
   sameWrist(rest,frame(kind,pose),kind+' interrupted');
  }
 }
});

test('the banana opens at the cut through its curved peel and particles start at the tip',()=>{
 const {frame}=fixture();
 frame('banana');
 const {prop}=frame('banana',{holding:true,eating:true,progress:.45});
 const shell=prop.getObjectByName('opened-banana'),fruit=shell.getObjectByName('exposed-banana');
 const cut=[];
 for(const part of shell.children){
  if(part===fruit)continue;
  const pos=part.geometry.attributes.position;
  for(let i=0;i<pos.count;i++)cut.push(new Vector3().fromBufferAttribute(pos,i));
 }
 const rim=Math.max(...cut.map(v=>v.y)),lip=cut.filter(v=>rim-v.y<.00001);
 assert.ok(lip.length>2);
 for(const axis of ['x','z']){
  const bounds=lip.map(v=>v[axis]);
  const center=(Math.max(...bounds)+Math.min(...bounds))/2;
  assert.ok(Math.abs(fruit.position[axis]-center)<.001,'off center '+axis);
 }
 const pos=fruit.geometry.attributes.position;
 let tip=new Vector3(0,-Infinity,0);
 for(let i=0;i<pos.count;i++)if(pos.getY(i)>tip.y)tip.fromBufferAttribute(pos,i);
 assert.ok(tip.add(fruit.position).distanceTo(prop.userData.biteOrigin)<.001);
 frame('banana');
 assert.equal(shell.visible,false);
 assert.equal(prop.userData.biteOrigin,undefined);
});

test('the peel stays outside the fingers even where a thin flap passes between skin vertices',()=>{
 const {frame,left}=fixture();
 const v=new Vector3();
 const {prop}=frame('bananaPeel');
 const inverse=prop.matrixWorld.clone().invert(),posed=new Group();
 // Sample the deformed hand in prop space. Checking finger pads alone
 // cannot catch the tip of a flap cutting through the middle of a finger.
 left.group.traverseVisible(mesh=>{
  if(!mesh.isMesh)return;
  const geometry=mesh.geometry.clone(),points=geometry.attributes.position;
  const matrix=inverse.clone().multiply(mesh.matrixWorld);
  for(let i=0;i<points.count;i++){
   mesh.getVertexPosition(i,v).applyMatrix4(matrix);
   points.setXYZ(i,v.x,v.y,v.z);
  }
  posed.add(new Mesh(geometry,mesh.material));
 });
 const skin=propSurface(posed);
 let depth=0;
 prop.traverseVisible(mesh=>{
  if(!mesh.isMesh)return;
  const matrix=inverse.clone().multiply(mesh.matrixWorld),points=mesh.geometry.attributes.position;
  for(let i=0;i<points.count;i++){
   const p=v.fromBufferAttribute(points,i).applyMatrix4(matrix);
   depth=Math.min(depth,skin.query(p).signed);
  }
 });
 assert.ok(depth*prop.scale.x>-.001,'peel tip inside the hand');
});

test('bottle necks and grenade rings point up in the shared wrist frame',()=>{
 const {frame}=fixture();
 const up=new Vector3(0,Math.cos(1.285),-Math.sin(1.285));
 for(const kind of ['ink','flash','smoke']){
  const axis=new Vector3(0,1,0).transformDirection(frame(kind).prop.matrixWorld);
  assert.ok(axis.dot(up)>.9&&Math.abs(axis.x)<.16,kind+' tilted across palm');
 }
});

test('size relationships hold on the equipped meshes after their model-specific transforms',()=>{
 const {frame}=fixture();
 const dimensions={};
 for(const kind of kinds){
  const {prop}=frame(kind);
  dimensions[kind]=propSurface(prop).bounds.getSize(new Vector3()).multiply(prop.scale);
 }
 const {gum,drink,ink,flash,smoke,snack,phone,burger,lunch,banana,bananaPeel}=dimensions;
 // Compare in local metric space, before perspective foreshortens the models.
 assert.ok(gum.y<drink.y/2&&ink.y<drink.y);
 assert.ok(flash.y<phone.y&&smoke.y<phone.y);
 assert.ok(lunch.x>burger.x&&burger.x>snack.x);
 assert.ok(banana.x>drink.y&&Math.abs(banana.x-bananaPeel.x)<.02);
 for(const bag of [dimensions.chips,dimensions.noodles]){
  assert.ok(bag.x>snack.x&&bag.y>drink.y);
 }
});
