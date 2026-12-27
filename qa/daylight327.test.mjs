import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {placeCampusSun} from '../dist/room-lighting58.js';
import {BUS} from '../dist/bus-layout86.js';
import {CLASSROOM,CORRIDOR,OFFICE} from '../dist/classroom-layout.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

test('the classroom transom lands in the front aisle and the shadow map covers both ends of the hall',()=>{
 const sun=new T.DirectionalLight();
 placeCampusSun('classroom',sun);
 const d=sun.position.clone().sub(sun.target.position);
 const through=(y,z)=>new T.Vector3(CLASSROOM.minX-.10,y,z).addScaledVector(d,-y/d.y);
 // First internal upright in the four-light bay next to the podium.
 const first=CLASSROOM.minZ+2.50;
 const stile=first+((CLASSROOM.minZ+CLASSROOM.maxZ)/2-.55-first)/4;
 const cross=through(3,stile);
 assert.ok(cross.x>.35&&cross.x<.94);
 assert.ok(cross.z< -6.95&&cross.z> -7.45);
 assert.ok(through(1.10,stile).x< -3&&through(3.60,stile).x>2);
 // Clear lower and upper limits of the direct beam. The upright must
 // project diagonally across the aisle, even with no occupants.
 const span=through(3.39,stile).sub(through(1.995,stile));
 assert.ok(span.x>3.3&&span.x<3.5);
 assert.ok(span.z<-.50&&span.z>-.56);
 sun.updateMatrixWorld();sun.target.updateMatrixWorld();sun.shadow.updateMatrices(sun);
 for(const bounds of [CLASSROOM,CORRIDOR,OFFICE]){
  for(const x of [bounds.minX,bounds.maxX])for(const z of [bounds.minZ,bounds.maxZ])for(const y of [0,4.8]){
   const p=new T.Vector3(x,y,z).project(sun.shadow.camera);
   assert.ok(p.toArray().every(a=>Math.abs(a)<1),JSON.stringify({x,y,z,p}));
  }
 }
});

test('side-window rays reach the coach aisle, with no change to other floors on return',()=>{
 const sun=new T.DirectionalLight();
 const pose=()=>{const c=sun.shadow.camera;return [sun.position.toArray(),sun.target.position.toArray(),c.projectionMatrix.toArray()]};
 placeCampusSun('tiered',sun);const saved=pose();
 placeCampusSun('bus',sun);
 const d=sun.position.clone().sub(sun.target.position);
 const side=BUS.body.minZ+.04;
 const z=(BUS.body.minZ+BUS.body.maxZ)/2;
 const hit=new T.Vector3(0,BUS.low,z).addScaledVector(d,(side-z)/d.z);
 assert.ok(hit.y>1.766&&hit.y<2.99);
 assert.ok(hit.x<-.1&&hit.x>-.60);
 placeCampusSun('classroom',sun);
 placeCampusSun('tiered',sun);
 assert.deepEqual(pose(),saved);
});

test('daytime classroom material response clears on blackout, changing rooms, and returning to the menu',()=>{
 const {campus,dispose}=campusScene();
 try{
  const light=campus.daylight;
  for(const map of ['classroom','cleanup','tiered','night','classroom']){
   light.setWindowPlan(map);
   light.setOrdinary(map!=='night',map==='classroom'||map==='cleanup');
   light.setActive(map!=='night');
   assert.equal(light.isClassroom,map==='classroom');
  }
  light.setActive(false);
  assert.equal(light.isClassroom,false);
 }finally{dispose();}
});
