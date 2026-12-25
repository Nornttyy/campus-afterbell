import test from 'node:test';
import assert from 'node:assert/strict';
import {ShaderLib} from '../dist/vendor/three.module.js';
import {createRiggedPalm} from '../dist/student-assets.js';
import {setCharacterNight} from '../dist/character-materials.js';
import {loadGeometry} from './gltf-geometry.mjs';

function compile(mesh){
 const {vertexShader,fragmentShader}=ShaderLib[mesh.material.isMeshBasicMaterial?'basic':'lambert'];
 const program={vertexShader,fragmentShader,uniforms:{}};
 mesh.material.onBeforeCompile(program);
 return program.uniforms.viewPads.value;
}

for(const role of ['student','teacher']){
 test(role+' contact shading follows posed fingers in hand space, with no edits to the grip',async()=>{
  const asset=await loadGeometry(role+'-hand-right-317.glb');
  const hand=createRiggedPalm(asset,1,1,role),root=hand.group;
  const mesh=root.getObjectByProperty('isSkinnedMesh',true);
  const pads=compile(mesh);
  assert.equal(pads.length,12);
  const sample=()=>{
   root.updateMatrixWorld(true);
   const bones=mesh.skeleton.bones.map(b=>b.matrixWorld.clone());
   mesh.onBeforeRender();
   assert.ok(bones.every((m,i)=>m.equals(mesh.skeleton.bones[i].matrixWorld)));
   return pads.map(v=>v.clone());
  };
  hand.setCurl(0);
  const open=sample();
  hand.setFingerCurl('Index',1);
  const pointing=sample();
  assert.ok(pointing[2].distanceTo(open[2])>.04);
  assert.ok(pointing.slice(3).every((p,i)=>p.distanceTo(open[i+3])<1e-6));
  root.position.set(13,2,-7);
  root.rotation.set(.15,.7,-.3);
  root.scale.setScalar(.72);
  assert.ok(sample().every((p,i)=>p.distanceTo(pointing[i])<1e-6));
  const other=createRiggedPalm(asset,1,1,role);
  const copy=other.group.getObjectByProperty('isSkinnedMesh',true);
  assert.notEqual(compile(copy),pads);
  setCharacterNight(root,true);
  assert.equal(mesh.material.defines.CAMPUS_NIGHT,1);
  assert.equal(compile(mesh),pads);
  setCharacterNight(root,false);
  hand.setCurl(0);
  assert.ok(sample().every((p,i)=>p.distanceTo(open[i])<1e-6));
 });
}
