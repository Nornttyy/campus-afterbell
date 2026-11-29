import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {toiletPlan,stallPoint} from '../dist/toilet-layout70.js';
import {createToiletRoom} from '../dist/toilet-room70.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';
import {createSeatLayout,createLayoutContext,clearWallSegment,blocked} from '../dist/classroom-layout.js';
import {advanceLoose,spawnLoose} from '../dist/field-items116.js';
import {ClassroomRound} from '../dist/classroom-rules.js';

test('each layout uses the same anchors for seats, exit and cabinet on server and client',()=>{
 for(const seed of [73,74,75]){
  const plan=toiletPlan(seed),seats=createSeatLayout(seed,null,'toilet'),ctx=createLayoutContext(seats);
  const helpers=hotpotHelpers(new T.Group()),room=createToiletRoom({...helpers,layoutSeats:seats});
  assert.equal(room.pattern,plan.pattern);
  for(const seat of seats){
   const anchor=room.seats.get(seat.id).seatTarget.getWorldPosition(new T.Vector3());
   assert.ok(Math.hypot(anchor.x-seat.x,anchor.z-seat.z)<.00001);
   const front=stallPoint(seat,0,.8);assert.ok(!blocked(front.x,front.z,.18,ctx));
   if(!plan.stalls[seat.id].shared)continue;
   const start=seat.id-seat.id%4;
   for(const other of seats.slice(start,start+4))assert.ok(clearWallSegment(seat,other,ctx),'four seated students have an uninterrupted view');
  }
  room.dispose();helpers.dispose();
 }
});
test('the interior of every cubicle shows the large notice, with occupancy only on the aisle face',()=>{
 const helpers=hotpotHelpers(new T.Group()),room=createToiletRoom(helpers);
 for(const [id,door] of room.doors){
  const plaques=door.hinge.children.filter(o=>o.name.startsWith('toilet-occupancy-'));
  assert.equal(plaques.length,1);assert.ok(plaques[0].position.z>0);assert.equal(plaques[0].material.side,T.FrontSide);
  const poster=door.hinge.getObjectByName('toilet-notice-'+id);
  assert.ok(poster.position.z<0&&Math.cos(poster.rotation.y)<0);
  assert.ok(poster.geometry.parameters.width>=.85&&poster.geometry.parameters.height>=1.08);
 }
 room.dispose();helpers.dispose();
});
test('a centred stack stays up; an offset stack tips under the combined load',()=>{
 function stack(shift){
  const r=new ClassroomRound({map:'playground'});r.start();const items=[];
  for(let i=0;i<5;i++){
   const body=spawnLoose(r,r.player,'lunch');
   Object.assign(body,{x:i*shift,y:1.5,z:0,yaw:0,vx:0,vy:0,vz:0});items.push(body);
   for(let f=0;f<160;f++)advanceLoose(r,1/60);
  }
  return items;
 }
 const centred=stack(0);
 for(let i=1;i<centred.length;i++)assert.equal(centred[i].supportId,centred[i-1].id);
 const offset=stack(.073);
 assert.ok(offset.every(body=>body.settled));
 assert.ok(offset.filter(body=>!body.supportId).length>1);
 assert.ok(Math.max(...offset.map(body=>body.y))<centred[4].y-.04);
});
