import test from 'node:test';
import assert from 'node:assert/strict';
import {loadGeometry} from './gltf-geometry.mjs';
import {bindWorkshopUniform,setWorkshopUniform} from '../dist/workshop-uniform309.js?v=campus-309&rev=311';

test('Workshop wardrobe applies to student rigs only, even when a teacher uses a student lobby slot',async()=>{
 for(const name of ['teacher-male','teacher-homeroom','student-boy','student-glasses','student-ponytail','student-girl']){
  const {scene:group}=await loadGeometry(name+'300.glb');
  const actor={group},mesh=group.getObjectByName(name+'300');
  const original=mesh.material,fragmentShader='// workshop-fabric-slot';
  const shader={uniforms:{},fragmentShader};
  bindWorkshopUniform(mesh,mesh.userData.cast300)(shader);
  for(const enabled of [true,false,true]){
   setWorkshopUniform(actor,enabled);
   const garment=group.getObjectByName('Workshop tailoring');
   if(name.startsWith('teacher')){
    assert.equal(mesh.material,original);
    assert.deepEqual(shader,{uniforms:{},fragmentShader});
    assert.equal(garment,undefined);
   }else{
    assert.equal(shader.uniforms.clubJacket.value,Number(enabled));
    assert.equal(garment.visible,enabled);
   }
  }
 }
});
