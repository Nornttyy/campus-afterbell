import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {prepareCast300} from '../dist/cast300.js';

for(const role of ['boy','glasses','girl','ponytail','male']){
 test(role+' uses one tailored shape, fixed eyes and local visibility across shared actors',async()=>{
  const {scene}=await loadGeometry((role==='male'?'teacher-':'student-')+role+'300.glb');
  const mesh=scene.getObjectsByProperty('isSkinnedMesh',true).find(m=>m.userData.cast300===role);
  const geo=mesh.geometry,{uv,position,normal}=geo.attributes;
  const original=position.clone(),weights=geo.attributes.skinWeight.clone();
  const unit=mesh.userData.unitScale*(role==='male'?.00182:.00145);
  const a=prepareCast300(scene);
  const ao=geo.getAttribute('campusOcclusion');
  assert.ok(ao?.normalized&&ao.count===position.count);
  let hair=0,body=0,deep=0;
  const pt=new Vector3(),old=new Vector3(),n=new Vector3();
  for(let i=0;i<position.count;i++){
   pt.fromBufferAttribute(position,i);
   old.fromBufferAttribute(original,i);
   n.fromBufferAttribute(normal,i);
   assert.ok(Number.isFinite(pt.lengthSq()+n.lengthSq()));
   // The students' sneaker uppers are cut lower. Every tread vertex
   // and the full teacher shoe still follow the original contact patch.
   if(uv.getY(i)>.5||old.y<=(role==='male'?100:19)*unit){
    assert.ok(pt.equals(old),'eye shell or foot contact moved at '+i);
   }else if(old.y<100*unit){
    assert.ok(pt.y>19*unit&&pt.y<=old.y&&old.y-pt.y<18*unit,'shoe upper outside the ankle at '+i);
   }
   if(pt.distanceTo(old)>unit*.5){
    if(old.y>840*unit)hair++;
    if(old.y<610*unit)body++;
   }
   if(ao.getX(i)>.22)deep++;
  }
  assert.ok(hair>18&&body>20&&deep>30,[hair,body,deep].join(' '));
  assert.deepEqual(geo.attributes.skinWeight.array,weights.array);
  // Multiple pupils share the same indexed geometry in a round.
  const saved=position.array.slice(),b=prepareCast300(scene.clone());
  assert.deepEqual(position.array,saved);
  assert.equal(ao,geo.getAttribute('campusOcclusion'));
  a.dispose();b.dispose();
 });
}
