import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {toiletPlan,stallPoint,TOILET_CABINET,toiletCabinetDoorSolids} from '../dist/toilet-layout70.js';
import {createToiletRoom} from '../dist/toilet-room70.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';
import {createSeatLayout,createLayoutContext,clearWallSegment,blocked} from '../dist/classroom-layout.js';
import {advanceLoose,spawnLoose,GROUND_ITEM_SCALE} from '../dist/field-items116.js';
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
   const width=plan.stalls[seat.id].groupSize,start=seat.id-seat.id%width;
   for(const other of seats.slice(start,start+width))assert.ok(clearWallSegment(seat,other,ctx),'students in the same enclosure have an uninterrupted view');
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
 for(let i=1;i<centred.length;i++)assert.ok(Math.abs(centred[i].y-centred[i-1].y-.054*GROUND_ITEM_SCALE)<.005);
 const offset=stack(.145);
 assert.ok(offset.some((body,i)=>Math.abs(body.x-i*.145)>.025),'at least one offset box must tip sideways');
 assert.ok(Math.max(...offset.map(body=>body.y))<centred[4].y-.04);
});

test('the full-height cupboard front closes both shelves and slides vertically without rotating',()=>{
 for(const seed of [73,74,75]){
  const plan=toiletPlan(seed),helpers=hotpotHelpers(new T.Group()),room=createToiletRoom({...helpers,layoutSeats:plan.seats});
  const stall=plan.stalls[0],c=room.cabinets.get(stall.id),h=TOILET_CABINET.height;
  const tip=()=>c.door.localToWorld(new T.Vector3(0,-h,0));
  let lower,hinge;
  try{
   for(const amount of [0,.5,1,0]){
    room.update({toiletCabinets:{[stall.id]:amount}});room.group.updateMatrixWorld(true);
    const end=tip(),top=c.door.getWorldPosition(new T.Vector3());
    if(!hinge){hinge=top;lower=end;}
    assert.ok(Math.abs(top.y-hinge.y-amount*h)<1e-8);assert.ok(Math.hypot(top.x-hinge.x,top.z-hinge.z)<1e-8);
    if(amount===0)assert.ok(Math.abs(end.y-TOILET_CABINET.bottom)<1e-8);
    else assert.ok(end.y>lower.y+.25&&Math.hypot(end.x-lower.x,end.z-lower.z)<1e-8);
    if(amount===.5)continue;
    const bounds=new T.Box3().setFromObject(c.panel),[solid]=toiletCabinetDoorSolids(stall,amount);
    for(const axis of ['x','y','z'])for(const side of ['min','max']){
     assert.ok(Math.abs(bounds[side][axis]-solid[side+axis.toUpperCase()])<1e-6);
    }
   }
  }finally{room.dispose();helpers.dispose();}
 }
});

test('arrival closes only the occupied stall and the door remains manually operable',()=>{
 for(const seed of [73,74,75]){
  const r=new ClassroomRound({map:'toilet',seed});r.start({gathering:true});r.startBell();
  const stalls=toiletPlan(seed).stalls,seen=new Set(),opened=new Set();
  for(let frame=0;frame<900;frame++){
   r.step(1/30);
   for(const a of r.students)if(a._enteringStall!=null&&r.toiletDoors[a._enteringStall]>.90&&!a.seated)opened.add(a.id);
   for(const a of r.students.filter(a=>!a.isPlayer&&a.seated&&!seen.has(a.id))){
    assert.ok(opened.has(a.id));seen.add(a.id);assert.equal(r._toiletDoorTargets[a.seatId],false);
   }
  }
  assert.equal(seen.size,r.students.filter(a=>!a.isPlayer).length);
  r.step(1);
  for(const a of r.students.filter(a=>seen.has(a.id)))assert.equal(r.toiletDoors[a.seatId],0);
  const a=r.students.find(a=>seen.has(a.id)),stall=stalls[a.seatId];
  {
   Object.assign(r.player,stallPoint(stall,.59,1.59),{seated:false,seatId:null});
   assert.equal(r.toggleToiletDoor(a.seatId),true);r.step(1);assert.ok(r.toiletDoors[a.seatId]>.99);
  }
 }
});

test('the cabinet backs onto the fixed pier on the right of each seated pupil',()=>{
 for(const seed of [73,74,75]){
  const plan=toiletPlan(seed);
  assert.deepEqual([0,1].map(row=>plan.stalls.filter(s=>s.row===row).length),[8,8]);
  for(const stall of plan.stalls){
   const seat=plan.seats[stall.id],cab=TOILET_CABINET;
   assert.ok((seat.cabinetX-seat.x)*Math.cos(seat.yaw)-(seat.cabinetZ-seat.z)*Math.sin(seat.yaw)<0);
   const pier=plan.solids.find(v=>v.id==='toilet-pier-0-'+stall.id);
   for(const side of [-1,1]){
    const edge=stallPoint(stall,cab.x+side*cab.width/2,cab.z+cab.depth/2);
    assert.ok(edge.x>=pier.minX-1e-8&&edge.x<=pier.maxX+1e-8&&edge.z>=pier.minZ-1e-8&&edge.z<=pier.maxZ+1e-8);
   }
   assert.ok(cab.bottom>=pier.minY&&cab.bottom+cab.height<=pier.maxY);
  }
 }
});
