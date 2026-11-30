import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from '../dist/vendor/three.module.js';
import {createSeatedHandAlignment} from '../dist/seated-hands188.js';
import {createRiggedPalm,createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';
import {handFrame} from '../dist/hand-motion.js';
import {loadGeometry} from './gltf-geometry.mjs';

function bonesByName(group){
 const bones={};
 group.traverse(part=>{if(part.isBone)bones[part.name.replace(/^mixamorig[:_]?/,'')]=part;});
 return bones;
}
function handRelativeTransform(palm,prop){
 palm.updateWorldMatrix(true,true);prop.updateWorldMatrix(true,false);
 return palm.matrixWorld.clone().invert().multiply(prop.matrixWorld);
}

test('both seated wrists follow the visible avatar, and restoring them preserves the authored item grip',async()=>{
 const palms={},bones={},group=new Group(),prop=new Group();
 for(const [side,sign] of [['Left',-1],['Right',1]]){
  const asset=await loadGeometry('ponytail-hand-'+side.toLowerCase()+'-v2.glb');
  const palm=createRiggedPalm(asset,sign);
  palms[side.toLowerCase()]=palm;bones[side]=bonesByName(palm.group);
  group.add(palm.group);palm.group.position.set(sign*.25,-.41,-.53);palm.group.rotation.set(.08,.45*sign,-.31);
 }
 group.add(prop);prop.position.set(.25,-.39,-.61);prop.rotation.y=.4;
 const align=createSeatedHandAlignment({group,getHand:side=>palms[side]});
 for(const [variant,spec] of Object.entries(STUDENT_ASSETS)){
  const actor=createRiggedStudent(await loadGeometry(spec.file+'.glb'),{variant,seated:true});
  actor.group.position.set(2,.14,-1);actor.group.rotation.y=1.36;
  for(const [surface,active] of [['toilet','left'],['desk','right']]){
   actor.setMotion({seated:true,seatSurface:surface,lookPitch:.5});actor.update(1,.05);
   group.position.set(2,1.8,-.92);group.rotation.set(-.37,-2.4,.09);
   const objects=[palms.left.group,palms.right.group,prop],authored=objects.map(o=>[o.position.clone(),o.quaternion.clone()]);
   const contact=handRelativeTransform(palms[active].group,prop);
   assert.ok(align.apply(actor,prop,active));
   for(const side of ['Left','Right']){
    const handBones=bones[side],wrist=side+'Hand',target=actor.bones[wrist].getWorldPosition(new Vector3());
    assert.ok(handBones[wrist].getWorldPosition(new Vector3()).distanceTo(target)<.0001,variant+' '+side+' wrist');
    const a=handFrame(actor.bones,side),b=handFrame(handBones,side);
    assert.ok(a.along.dot(b.along)>.9999&&a.normal.dot(b.normal)>.9999,variant+' '+side+' palm');
   }
   const held=handRelativeTransform(palms[active].group,prop);
   assert.ok(held.elements.every((n,i)=>Math.abs(n-contact.elements[i])<1e-6));
   align.restore();
   objects.forEach((o,i)=>{assert.deepEqual(o.position,authored[i][0]);assert.deepEqual(o.quaternion.toArray(),authored[i][1].toArray());});
  }
  actor.dispose();
 }
});

test('the right writing hand fits the real school pen without resizing the seated palms',async()=>{
 const {createDeskHands}=await import('../dist/game-actors.js');
 const {fingerPadSurfaceDistance}=await import('./prop-contact-helpers.mjs');
 const assets=await Promise.all(['left','right'].map(side=>loadGeometry('ponytail-hand-'+side+'-v2.glb')));
 const hands=createDeskHands({createHand:(side,scale)=>createRiggedPalm(assets[side<0?0:1],side,scale)});
 const align=createSeatedHandAlignment(hands);
 const physicalRight=hands.getHand('right'),bones=bonesByName(physicalRight.group);
 const local={group:physicalRight.group,bones};
 const palm=bones.RightHand,knuckles=['RightHandIndex1','RightHandMiddle1','RightHandPinky1'].map(n=>bones[n]);
 const sizes=()=>knuckles.map(b=>b.getWorldPosition(new Vector3()).distanceTo(palm.getWorldPosition(new Vector3())));
 for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
  const actor=createRiggedStudent(await loadGeometry(file+'.glb'),{variant,seated:true});
  actor.setMood('writing');hands.group.position.set(0,1.43,0);hands.group.rotation.y=Math.PI;
  for(let i=0;i<90;i++){
   actor.update(i/60);
   hands.update(i/60,{action:'pen',carrying:true,freeLook:true,penWriting:true,seated:true});
  }
  const actual=actor.group.getObjectByName('school-writing-pen'),view=hands.getProp('pen');
  hands.group.updateMatrixWorld(true);
  const before=sizes();
  assert.ok(align.apply(actor,view,'right',{pen:actual}));
  for(const y of [-.0875,.0875])assert.ok(view.localToWorld(new Vector3(0,y,0)).distanceTo(actual.localToWorld(new Vector3(0,y,0)))<.001);
  for(const finger of ['Index','Thumb']){
   const gap=fingerPadSurfaceDistance(view,local,finger,'Right');
   assert.ok(gap<.006,variant+' '+finger+' leaves the barrel by '+gap);
  }
  sizes().forEach((d,i)=>assert.ok(Math.abs(d-before[i])<1e-6,'the palm or a finger base changed size'));
  align.restore();actor.dispose();
 }
});
