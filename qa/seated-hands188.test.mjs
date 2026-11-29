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
