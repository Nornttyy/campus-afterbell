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
 assert.ok(cross.z< -8.50&&cross.z> -8.70);
 assert.ok(through(1.10,stile).x< -3&&through(3.60,stile).x>1.78);
 // Clear lower and upper limits of the direct beam. The upright must
 // project diagonally across the aisle, even with no occupants.
 const span=through(3.39,stile).sub(through(1.615,stile));
 assert.ok(span.x>4.15&&span.x<4.3);
 assert.ok(span.z< -1.55&&span.z> -1.65);
 sun.updateMatrixWorld();sun.target.updateMatrixWorld();sun.shadow.updateMatrices(sun);
 for(const bounds of [CLASSROOM,CORRIDOR,OFFICE]){
  for(const x of [bounds.minX,bounds.maxX])for(const z of [bounds.minZ,bounds.maxZ])for(const y of [0,4.8]){
   const p=new T.Vector3(x,y,z).project(sun.shadow.camera);
   assert.ok(p.toArray().every(a=>Math.abs(a)<1),JSON.stringify({x,y,z,p}));
  }
 }
});

test('the near aisle sees the window, not the notice pier, and the sill admits light beneath the outer desks',()=>{
 const {campus,dispose}=campusScene();
 try{
  campus.setMap('classroom');
  const sun=new T.DirectionalLight();
  placeCampusSun('classroom',sun);
  const d=sun.position.clone().sub(sun.target.position);
  const {width,height,data}=campus.daylight.windowMask.image;
  function energy(x,z){
   const hit=new T.Vector3(x,0,z).addScaledVector(d,(CLASSROOM.minX-.10-x)/d.x);
   const col=Math.floor(width*(hit.z-CLASSROOM.minZ)/(CLASSROOM.maxZ-CLASSROOM.minZ));
   const row=Math.floor(height*hit.y/4.51);
   return data[4*(row*width+col)+1];
  }
  assert.ok(energy(-.11,-1.54)>240);
  assert.ok(energy(-2.67,1.26)>240);
  assert.equal(energy(-.11,-3.1),0,'a ray through the centre pier must stay blocked');
  assert.equal(energy(-4,1.26),0,'solid wall beneath the sill');
 }finally{dispose();}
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
 sun.updateMatrixWorld();sun.target.updateMatrixWorld();sun.shadow.updateMatrices(sun);
 for(const b of [BUS.apron,BUS.forecourt,BUS.station,BUS.body,BUS.lift]){
  for(const x of [b.minX,b.maxX])for(const z of [b.minZ,b.maxZ])for(const y of [0,6]){
   const point=new T.Vector3(x,y,z).project(sun.shadow.camera);
   assert.ok(point.toArray().every(v=>Math.abs(v)<1));
  }
 }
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
