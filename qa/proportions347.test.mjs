import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {BUS,BUS_SEATS,BUS_FURNITURE,COACH_CUSHION,COACH_STORAGE,coachItemOffset} from '../dist/bus-layout86.js';
import {drawerHandTarget} from '../dist/drawer-hand-target58.js';
import {placeCampusSun} from '../dist/room-lighting58.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {createSeatLayout,CLASSROOM} from '../dist/classroom-layout.js';

const pad=COACH_CUSHION['bus-seat'];
const regular=BUS_SEATS.filter(s=>s.surface==='bus-seat');
test('two full-size seat pairs flank the same usable aisle on both decks',()=>{
 const center=(BUS.body.maxZ+BUS.body.minZ)*.5;
 for(const deck of [0,1]){
  const rows=regular.filter(s=>s.busDeck===deck);
  const lanes=[...new Set(rows.map(s=>s.z))].sort((a,b)=>a-b);
  assert.equal(lanes.length,4);
  const [a,b,c,d]=lanes,gap=c-b-pad.width;
  assert.ok(gap>=1.40 && gap<=1.88*pad.width);
  for(const seam of [b-a-pad.width,d-c-pad.width])assert.ok(seam>.01&&seam<.05);
  assert.ok(a-pad.width/2>BUS.body.minZ && d+pad.width/2<BUS.body.maxZ);
  for(const s of rows){
   const box=BUS_FURNITURE.find(x=>x.id===(deck?'upper-chair-':'coach-chair-')+s.id);
   assert.ok(Math.abs(box.maxZ-box.minZ-pad.width)<1e-6);
   assert.ok(Math.abs(box.maxY-s.supportHeight-pad.headTop)<1e-6);
   assert.ok(Math.abs(s.z-center)-pad.width/2>=.70);
  }
 }
});
test('paired storage stays inside the seat footprint and leaves the aisle, knees and hand sweep clear',()=>{
 const {width,depth,bottom,top}=COACH_STORAGE;
 // The two cabinet fronts seen together on the upper deck leave a narrow
 // reveal. Test the pair itself, not cabinets on opposite sides of the aisle.
 assert.ok(width>=pad.width*.78&&width<=pad.width*.83);
 assert.ok(bottom>pad.top+.04&&top<pad.headTop-.30);
 const center=(BUS.body.maxZ+BUS.body.minZ)*.5;
 assert.ok(coachItemOffset(1)<-depth/2);
 for(const s of regular){
  const face=s.deskX-depth/2;
  const box=BUS_FURNITURE.find(o=>o.id==='seat-cabinet-'+s.id);
  assert.ok(Math.abs(box.maxZ-box.minZ-width)<1e-6);
  assert.ok(Math.abs((box.maxZ+box.minZ)*.5-s.z)<1e-6);
  assert.ok(Math.min(Math.abs(box.minZ-center),Math.abs(box.maxZ-center))>=.70);
  const mate=regular.find(o=>o.busDeck===s.busDeck&&o.x===s.x&&o.id!==s.id&&(o.z-center)*(s.z-center)>0);
  assert.ok(mate,'a separate cabinet is present at the adjacent seat');
  const gap=Math.abs(s.deskZ-mate.deskZ)-width;
  assert.ok(gap>.18*width&&gap<.32*width);
  assert.ok(Math.abs(box.minX-face)<1e-6);
  assert.ok(face-s.x-pad.centerZ-pad.depth/2>.55);
  const player={...s,seatId:s.id,seatYaw:s.yaw-Math.PI,seated:true};
  for(const amount of [0,.24,.5,1]){
   const target=drawerHandTarget({player,drawer:{},seats:BUS_SEATS,map:'bus',amount});
   assert.ok(Math.abs(target.centerX)<1e-6);
   assert.ok(Math.abs(target.centerZ+s.x-s.deskX-coachItemOffset(amount))<1e-6);
   assert.ok(target.floor>bottom&&target.lip<top&&target.lip>target.floor);
  }
 }
});
test('daylight clears the inner locker and reaches the aisle through glass below the roof',()=>{
 const sun=new T.DirectionalLight();placeCampusSun('bus',sun);
 const ray=sun.position.clone().sub(sun.target.position);
 const center=(BUS.body.minZ+BUS.body.maxZ)/2;
 const heightAt=z=>BUS.low+(z-center)*ray.y/ray.z;
 assert.ok(heightAt(BUS.body.minZ+.04)>2.58&&heightAt(BUS.body.minZ+.04)<2.99);
 const inner=Math.max(...regular.filter(s=>s.z<center).map(s=>s.z));
 assert.ok(heightAt(inner)>BUS.low+COACH_STORAGE.top);
});
test('classroom shade follows the turned desks and clears the aisle when furniture moves',t=>{
 const {campus,dispose}=campusScene();t.after(dispose);
 const light=campus.daylight,{width,height,data}=light.seatShade.image;
 function read(x,z){
  const u=Math.floor((x-CLASSROOM.minX)/(CLASSROOM.maxX-CLASSROOM.minX)*width);
  const v=Math.floor((z-CLASSROOM.minZ)/(CLASSROOM.maxZ-CLASSROOM.minZ)*height);
  return data[u+v*width];
 }
 const desks=createSeatLayout(75,'quads','classroom');
 light.setSeats(desks);
 for(const s of desks){
  assert.ok(read(s.deskX,s.deskZ)>145);
  assert.ok(read(s.x,s.z)>125);
 }
 light.setSeats([]);
 assert.ok(data.every(p=>p===0));
});
