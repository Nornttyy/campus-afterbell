import test from 'node:test';
import assert from 'node:assert/strict';
import {stat} from 'node:fs/promises';
import {loadGeometry} from './gltf-geometry.mjs';
import {workshopShape,workshopBody,bindWorkshopHead} from '../dist/workshop-head310.js?v=campus-310&rev=310';
import {studentPortrait} from '../dist/workshop-menu309.js?v=campus-309&rev=310';

for(const role of ['boy','girl','ponytail','glasses']){
 test('Workshop model, original data and portrait: '+role,async()=>{
  const name='student-'+role+'300';
  const {scene}=await loadGeometry(name+'.glb');
  const mesh=scene.getObjectByName(name),base=mesh.geometry,unit=mesh.userData.unitScale*.00145;
  const backup=base.index.array.slice();
  const body=workshopBody(base,role,unit),head=workshopShape(role,base,unit);
  assert.notEqual(body,base);
  assert.equal(body,workshopBody(base,role,unit));
  assert.equal(mesh.geometry,base);
  assert.deepEqual(base.index.array,backup);
  assert.equal(body.attributes.skinWeight,base.attributes.skinWeight);
  assert.equal(body.attributes.position,base.attributes.position);

  // Check triangles, not just total bounds: the rims in the glasses model
  // are interleaved with some of the last knee vertices.
  const y=i=>base.attributes.position.getY(i)/unit;
  const legs=indices=>Array.from(indices).filter(i=>y(i)<540);
  assert.deepEqual(legs(body.index.array),legs(backup));
  assert.ok(body.index.array.every(i=>y(i)<660));
  assert.ok(body.index.count%3===0&&head.index.count%3===0);
  for(const key of ['position','uv','normal','color'])assert.ok(head.attributes[key].array.every(Number.isFinite));
  assert.ok(head.index.array.every(i=>i<head.attributes.position.count));
  const u=head.attributes.uv,p=head.attributes.position;
  const eyes=[[],[]];
  for(let i=0;i<u.count;i++)if(u.getY(i)===2)eyes[Number(p.getX(i)>0)].push(i);
  for(const eye of eyes){
   if(role==='glasses'){assert.equal(eye.length,0);continue;}
   assert.ok(eye.length>250);
   const heights=eye.map(i=>p.getY(i)),depths=eye.map(i=>p.getZ(i));
   assert.ok(Math.max(...heights)-Math.min(...heights)>86);
   assert.ok(Math.max(...depths)>143&&Math.min(...depths)<96);
  }
  assert.equal(studentPortrait(role,false),'./assets/portraits/'+role+'.webp');
  const portrait=studentPortrait(role,true);
  assert.equal(portrait,'./assets/portraits/workshop-'+role+'310.webp');
  assert.ok((await stat(new URL('../dist/'+portrait,import.meta.url))).size>2000);
 });
}
test('Workshop student head cannot attach to teacher',()=>{
 const base={};
 for(const role of ['male','teacher','doubao']){
  assert.equal(workshopBody(base,role,1),base);
  assert.equal(bindWorkshopHead({role}),undefined);
 }
});

test('workshop students share the fixed inset gaze and keep eyelids attached to the face',async()=>{
 const {paintWorkshopFace}=await import('../dist/workshop-face310.js');
 const material={onBeforeCompile(){}};
 paintWorkshopFace(material,null,{lids:{value:0},ink:{value:0}});
 const shader={vertexShader:'#include <uv_vertex>',fragmentShader:'#include <color_fragment>',uniforms:{}};
 material.onBeforeCompile(shader);
 const center=shader.vertexShader.match(/vec3 center=vec3\(64\.\*sign\(position.x\),776\.,([\d.]+)\);/);
 assert.ok(center&&Number(center[1])>96&&Number(center[1])<130,'fixed center inside the copied convex eyes');
 assert.match(shader.vertexShader,/insetPupil350\(modelViewMatrix,position,center,1\.\),position.y-center.y/);
 assert.doesNotMatch(shader.vertexShader,/look310|castGaze|cameraPosition|\btime\b/);
 assert.match(shader.fragmentShader,/length\(pupilOffset310.xy\)/);
 assert.match(shader.fragmentShader,/abs\(pupilOffset310.z\)/);
 assert.match(shader.fragmentShader,/close310/);
 assert.match(shader.fragmentShader,/ink310/);
});
