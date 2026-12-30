import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {ALCOVE_ALPHA,createDayPicture} from '../dist/daylight-picture415.js';
import {SHADED_FACE_ALPHA} from '../dist/surface-contact281.js';
import {OFFICE} from '../dist/classroom-layout.js';
import {createRoomVariants} from '../dist/room-variants.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

function shaderFor(m){
 const shader={...T.ShaderLib.standard,uniforms:{}};
 m.onBeforeCompile(shader);
 return shader;
}

test('a teacher spawn cannot light the hall before class, behind a closed office door or after dismissal',t=>{
 const scene=new T.Scene(),helpers=hotpotHelpers(scene);
 const rooms=createRoomVariants({...helpers,scene});
 t.after(()=>{rooms.dispose();helpers.dispose();});
 for(const map of ['night','dorm','classroom','night']){
  rooms.setMap(map);
  const teacher={x:OFFICE.doorX,z:OFFICE.doorZ-3,yaw:0,pitch:.025};
  function step(stage,changes={}){
   rooms.update({map,stage,teacher,role:'student',player:{x:9,z:-2},...changes},1/60);
   return rooms.light.visible;
  }
  assert.equal(step('gathering',{officeDoorClosed:true}),false);
  assert.equal(step('seating',{officeLocked:true}),false);
  assert.equal(step('class',{officeDoorClosed:true}),false);
  assert.equal(step('class',{teacher:null}),false);
  assert.equal(step('class',{teacher:{...teacher,visible:false}}),false);
  teacher.z=OFFICE.doorZ+2;
  assert.equal(step('class',{officeDoorClosed:true}),map!=='classroom');
  assert.equal(step('dismissal'),false);
  assert.equal(step('class',{role:'teacher',player:teacher}),map!=='classroom');
  assert.equal(step('gathering'),false);
 }
});

test('on both dark floors the two faces of a closed office door are on opposite sides of the lamp cutoff',t=>{
 const {scene,campus,dispose}=campusScene();t.after(dispose);
 const lights=campus.fluorescents,leaf=scene.getObjectByName('staffroom-door-lower-panel');
 lights.bind(leaf);
 const u=shaderFor(leaf.material).uniforms;
 for(const map of ['classroom','night','classroom','dorm','classroom']){
  const day=map==='classroom';
  lights.activate(day,map);
  const edge=u.schoolTubeRoomB.value.w;
  assert.equal(u.staffTubesOnly.value,!day);
  assert.ok(OFFICE.doorZ-.03<edge,'inside remains lit');
  assert.equal(OFFICE.doorZ+.03<edge,day,'outer door face');
 }
});

test('day controls are neutral at night and keep edits until the next day, including direct rendering',t=>{
 const picture=createDayPicture(),m=new T.MeshStandardMaterial();t.after(()=>m.dispose());
 picture.set(1.5,0,1.8);
 picture.bindMaterial(m);picture.bindMaterial(m);
 const shader=shaderFor(m),values=shader.uniforms.dayControls415.value;
 assert.equal(shader.fragmentShader.match(/uniform vec2 dayControls415/g).length,1);
 assert.deepEqual(values.toArray(),[1.5,1.8]);assert.equal(picture.shadowStrength,0);
 picture.setNight(true);
 picture.set(.5,1.5,0);
 assert.deepEqual(values.toArray(),[1,1]);assert.equal(picture.shadowStrength,1);
 picture.setNight(false);
 assert.deepEqual(values.toArray(),[.5,0]);assert.equal(picture.shadowStrength,1.5);
});

test('recess and contents use their own floor baseline, with no shared office finishes or glass/skin alpha collisions',t=>{
 const {scene,campus,dispose}=campusScene();t.after(dispose);
 const picture=createDayPicture(),bay=scene.getObjectByName('indoor-lift-alcove');
 const office=scene.getObjectByName('walkable-teacher-office');
 const fixed=new Set();
 bay.traverse(o=>{
  for(const m of [o.material].flat())if(m?.userData.fixedAlcove)fixed.add(m);
 });
 assert.equal(fixed.size,7);
 scene.getObjectByName('recessed-hall-storage').traverse(o=>{if(o.isMesh)assert.ok(fixed.has(o.material));});
 office.traverse(o=>{if(o.isMesh)assert.ok(!fixed.has(o.material));});
 assert.ok(ALCOVE_ALPHA>.94&&ALCOVE_ALPHA<SHADED_FACE_ALPHA);
 assert.equal(ALCOVE_ALPHA*255,Math.round(ALCOVE_ALPHA*255));
 const sun=new T.DirectionalLight(0xffffff,4),sky=new T.HemisphereLight(0xffffff,0xffffff,3);
 sun.shadow.intensity=.96;
 campus.setAlcoveLight(sun,sky);
 sun.intensity=1;sun.shadow.intensity=0;sky.intensity=2;
 picture.bind(bay);
 for(const m of fixed){
  const {fragmentShader,uniforms:u}=shaderFor(m);
  assert.equal(u.dayControls415,undefined);
  assert.equal(u.alcoveSun.value.r,4);assert.equal(u.alcoveShadow.value,.96);
  assert.equal(u.alcoveSky.value.r,3);assert.equal(u.alcoveGround.value.g,3);
  assert.ok(fragmentShader.includes('directionalLight.color=alcoveSun'));
  assert.ok(fragmentShader.includes('directionalLightShadow.shadowIntensity=alcoveShadow'));
  assert.ok(fragmentShader.includes('direction,alcoveSky,alcoveGround)'));
  assert.ok(fragmentShader.includes(ALCOVE_ALPHA.toFixed(7)));
 }
});
