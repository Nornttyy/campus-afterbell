import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {TEACHER_EYE_HEIGHT,floorHeight} from '../dist/classroom-layout.js';
import {createRoomVariants} from '../dist/room-variants.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

function fixture(t){
 const scene=new T.Scene(),helpers=hotpotHelpers(scene);
 const variants=createRoomVariants({...helpers,scene});
 t.after(()=>{variants.dispose();helpers.dispose();});
 return variants;
}

function sample(variants,map,teacher,role='teacher'){
 // Local aim can lead the last replicated pitch. A student's own camera
 // should never steer the teacher's beam.
 const player=role==='teacher'?teacher:{x:4,z:-1,yaw:2,pitch:-.65};
 variants.update({map,role,player,teacher:role==='teacher'?{...teacher,pitch:.37}:teacher},1/60);
 const beam=variants.light;
 const origin=beam.getWorldPosition(new T.Vector3());
 const direction=beam.target.getWorldPosition(new T.Vector3()).sub(origin).normalize();
 return new T.Ray(origin,direction);
}

function teacherCamera({x,z,yaw,pitch},map){
 const camera=new T.PerspectiveCamera();
 camera.position.set(x,TEACHER_EYE_HEIGHT+floorHeight(x,z,map),z);
 camera.rotation.set(-pitch,yaw+Math.PI,0,'YXZ');
 return camera;
}

test('patrol light has a soft cone and keeps the teacher outside the near shadow plane',t=>{
 const variants=fixture(t);
 variants.setMap('dorm');
 const beam=variants.light;
 assert.ok(beam.visible&&beam.castShadow);
 assert.ok(beam.angle>=.38&&beam.angle<=.428,`angle ${beam.angle}`);
 assert.ok(beam.penumbra>=.82&&beam.penumbra<=1,`penumbra ${beam.penumbra}`);
 assert.ok(beam.decay>=.85&&beam.decay<=1.1,`decay ${beam.decay}`);
 assert.equal(beam.shadow.camera.near,.5);
});

test('the dorm beam follows the left hand as the teacher turns and meets the reticle at three metres for both roles',t=>{
 const variants=fixture(t);
 variants.setMap('dorm');
 for(const [yaw,pitch] of [[0,0],[Math.PI/2,0],[-2.2,0],[.91,.59],[-1.14,-.42],[2.8,1.4]]){
  const pose={x:1.2,z:-3.5,yaw,pitch};
  const camera=teacherCamera(pose,'dorm');
  const local=sample(variants,'dorm',pose);
  const remote=sample(variants,'dorm',pose,'student');
  const view=`yaw ${yaw}, pitch ${pitch}`;
  if(pitch===0){
   // Three cameras look down -Z. Allow a few centimetres for model tuning.
   const offset=camera.worldToLocal(local.origin.clone());
   assert.ok(Math.abs(offset.x+.12)<.035,`${view}: left offset ${offset.x}`);
   assert.ok(Math.abs(offset.y+.14)<.035,`${view}: height offset ${offset.y}`);
   assert.ok(Math.abs(offset.z+.20)<.045,`${view}: forward offset ${offset.z}`);
  }
  const focus=camera.localToWorld(new T.Vector3(0,0,-3));
  assert.ok(local.distanceToPoint(focus)<.02,`${view}: beam misses reticle`);
  assert.ok(local.origin.distanceTo(remote.origin)<1e-5,`${view}: different origins`);
  assert.ok(local.direction.distanceTo(remote.direction)<1e-5,`${view}: different aims`);
 }
});

test('leaving the dorm restores the outage torch at eye level and clears the patrol offset',t=>{
 const variants=fixture(t);
 const pose={x:1.2,z:-3.5,yaw:1.2,pitch:.27};
 variants.setMap('dorm');
 sample(variants,'dorm',pose);
 variants.setMap('night');
 const ray=sample(variants,'night',pose);
 const beam=variants.light,camera=teacherCamera(pose,'night');
 assert.deepEqual([beam.angle,beam.penumbra,beam.decay,beam.intensity,beam.color.getHex(),beam.visible],
  [.43,.65,1.4,75,0xfff4d5,true]);
 assert.equal(beam.shadow.camera.near,.5);
 assert.ok(ray.origin.distanceTo(camera.position)<1e-5);
 assert.ok(ray.direction.distanceTo(camera.getWorldDirection(new T.Vector3()))<1e-5);
 variants.setMap('classroom');
 assert.equal(beam.visible,false);
});

test('the patrol reflector falls off radially, stays in the dorm and survives return trips',t=>{
 const variants=fixture(t);
 variants.setMap('dorm');
 const profile=variants.light.map;
 assert.ok(profile?.isDataTexture);
 const {width,height,data}=profile.image;
 assert.equal(width,height);
 const middle=Math.floor(width/2);
 const sample=(x,y)=>data[4*(x+y*width)];
 assert.ok(sample(middle,middle)>250);
 assert.ok(sample(middle,0)<85);
 for(let i=middle+1;i<width;i++){
  assert.ok(sample(i,middle)<=sample(i-1,middle));
  assert.equal(sample(i,middle),sample(middle,width-i-1));
 }
 variants.setMap('night');
 assert.equal(variants.light.map,null);
 variants.setMap('dorm');
 assert.equal(variants.light.map,profile);
});
