import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {CLASSROOM,TEACHER_EYE_HEIGHT} from '../dist/classroom-layout.js';
import {gameplayFov} from '../dist/view-tuning55.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

function enter(campus,map,active=true){
 campus.setMap(map);
 campus.daylight.setOrdinary(active&&['classroom','cleanup','computer','tiered'].includes(map),
  active&&['classroom','cleanup'].includes(map));
 campus.setDaylight(active);
}

test('classroom daylight leaves one clearer lower sash in each west run and keeps the transoms diffused',t=>{
 const {campus,scene,dispose}=campusScene();
 t.after(dispose);
 const panes=scene.getObjectByName('classroom-west-day').getObjectsByProperty('name','clear-exterior-pane');
 enter(campus,'classroom');
 for(const side of [-1,1]){
  const run=panes.filter(p=>Math.sign(p.position.z)===side);
  const clear=run.filter(p=>p.material.name==='classroom-clear-sash');
  assert.equal(run.length,8);
  assert.equal(clear.length,1);
  const [leaf]=clear;
  assert.equal(leaf.position.y,Math.min(...run.map(p=>p.position.y)));
  assert.equal(leaf.material.depthWrite,false);
  assert.ok(run.every(p=>p===leaf||p.material.opacity>leaf.material.opacity));
 }
});

test('the classroom courtyard restores shared materials on exit, including cleanup, night and lobby',t=>{
 const {campus,scene,dispose}=campusScene();
 t.after(dispose);
 const finishes=new Set();
 scene.getObjectByName('courtyard-school-wings').traverse(o=>{
  if(o.isMesh)for(const material of [].concat(o.material))finishes.add(material);
 });
 const colors=()=>[...finishes].map(m=>m.color.toArray());
 const base=colors();
 const pane=scene.getObjectByName('classroom-west-day').getObjectsByProperty('name','clear-exterior-pane');
 const opacity=pane.map(p=>p.material.opacity);
 enter(campus,'classroom');
 const day=colors();
 assert.notDeepEqual(day,base);
 for(const [map,active] of [['cleanup',true],['night',false],['computer',true],['dorm',false],['classroom',false]]){
  enter(campus,map,active);
  assert.equal(campus.daylight.isClassroom,false,map);
  assert.deepEqual(colors(),base,map);
  assert.deepEqual(pane.map(p=>p.material.opacity),opacity,map);
  enter(campus,'classroom');
  assert.deepEqual(colors(),day,map);
 }
});

test('shared maple grain follows each board origin across floors, independent of draw order and view',t=>{
 const {campus,dispose}=campusScene();
 t.after(dispose);
 const maple=new T.MeshStandardMaterial({map:new T.Texture()});
 t.after(()=>{maple.map.dispose();maple.dispose();});
 maple.name='School-maple';
 campus.daylight.bind(maple,'furniture');
 const program={...T.ShaderLib.standard,uniforms:{}};
 maple.onBeforeCompile(program);
 const cut=program.vertexShader.match(/vec4 origin=[^;]+;[^{}]*?veneerOffset=[^;]+;/)?.[0];
 assert.match(cut,/instanceMatrix\s*\*\s*origin/);
 assert.match(cut,/modelMatrix\s*\*\s*origin/);
 assert.doesNotMatch(cut,/gl_InstanceID|viewMatrix|cameraPosition/);
 assert.match(program.fragmentShader,/vec2 cut\s*=\s*veneerOffset\s*;/);
 assert.doesNotMatch(program.fragmentShader,/dayRoom\s*\?\s*veneerOffset/);
 assert.equal(program.uniforms.schoolMaple.value,true);
 enter(campus,'classroom');
 assert.equal(program.uniforms.classroomDay.value,true);
 enter(campus,'computer');
 assert.equal(program.uniforms.classroomDay.value,false);
});

test('the classroom lens changes smoothly across the doorway without narrowing a portrait or student view',()=>{
 const aspect=16/9;
 assert.equal(gameplayFov('teacher',aspect),56);
 assert.equal(gameplayFov('teacher',aspect,8),55);
 assert.equal(gameplayFov('teacher',aspect,-1),56);
 assert.equal(gameplayFov('teacher',aspect,0),56);
 assert.equal(gameplayFov('teacher',aspect,.8),55.5);
 assert.equal(gameplayFov('teacher',aspect,1.6),55);
 for(const w of [.56,.9,4/3,1.5,1.6,aspect,2.2]){
  assert.equal(gameplayFov('student',w,6),gameplayFov('student',w));
  if(w<=1.5)assert.equal(gameplayFov('teacher',w,6),gameplayFov('teacher',w));
  let last=gameplayFov('teacher',w);
  for(let i=0;i<200;i++){
   const current=gameplayFov('teacher',w,i*.01);
   assert.ok(current<=last&&last-current<.01);
   last=current;
  }
 }
});

test('the rear board fits the centre-aisle reference camera with the original eye height and centre aim',t=>{
 const {campus,scene,dispose}=campusScene();
 t.after(dispose);
 enter(campus,'classroom');
 scene.updateMatrixWorld(true);
 const {min,max}=new T.Box3().setFromObject(scene.getObjectByName('rear-chalk-panel'));
 const aspect=16/9;
 // The long shot and the next two walking positions, expressed in relative screen units.
 for(const [x,z,yaw,pitch,width,mid] of [
  [.034,-4.951,.146,.328,.186,.585],
  [.116,-3.719,.154,.335,.205,.594],
  [.05,-2.257,-.057,.342,.229,.462]
 ]){
  const cam=new T.PerspectiveCamera(gameplayFov('teacher',aspect,CLASSROOM.maxX-x),aspect,.01,80);
  cam.position.set(x,TEACHER_EYE_HEIGHT,z);
  cam.rotation.set(-pitch,yaw+Math.PI,0,'YXZ');
  cam.updateMatrixWorld();
  const a=new T.Vector3(max.x,max.y,max.z).project(cam);
  const b=new T.Vector3(min.x,max.y,max.z).project(cam);
  assert.ok(Math.abs((b.x-a.x)/2-width)<.012);
  assert.ok(Math.abs(.5+(b.x+a.x)/4-mid)<.015);
  const aim=new T.Vector3(0,0,0).unproject(cam).sub(cam.position).normalize();
  assert.ok(aim.distanceTo(cam.getWorldDirection(new T.Vector3()))<1e-10);
 }
});
