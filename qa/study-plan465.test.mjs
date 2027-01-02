import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../dist/classroom-layout.js';
import {LARGE_MAP_SCALE as scale} from '../dist/room-size464.js';
import {CampusRoom} from '../server/room-simulation.js';

const capacities={
 classroom:[34,36,36,36,40],night:[34,36,36,36],tiered:[36,35,36],
 computer:[36,40,36],exam:[40,40,40,40],cleanup:[36]
};
function* plans(){
 for(const [map,sizes] of Object.entries(capacities)){
  for(const [seed,total] of sizes.entries()){
   const seats=L.createSeatLayout(seed,null,map,scale);
   const layout=L.createLayoutContext(seats,{map,mapScale:scale,posts:L.roundPosts(map,12,12),
    officeLocked:true,frontDoorClosed:true,rearDoorClosed:false});
   yield {map,seed,total,seats,layout};
  }
 }
}
function start(map,seed,count){
 const room=new CampusRoom({map,seed});
 const players=Array.from({length:count},(_,i)=>room.join({name:'同学'+i,rolePreference:i?'student':'teacher'}));
 room.begin(players[0]);
 return {room,players,sim:room.sim};
}

// Project the two rectangular tops onto both sets of local axes, including
// the rotated side rows in the lecture hall. A shared edge is permitted.
function overlap(a,b,w,d){
 const reach=angle=>Math.abs(Math.cos(angle))*w/2+Math.abs(Math.sin(angle))*d/2;
 const dx=(a.deskX-b.deskX)*scale,dz=(a.deskZ-b.deskZ)*scale;
 for(const s of [a,b])for(const rad of [s.yaw,s.yaw+Math.PI/2]){
  if(Math.abs(dx*Math.cos(rad)-dz*Math.sin(rad))>=reach(a.yaw-rad)+reach(b.yaw-rad)-1e-6)return false;
 }
 return true;
}
test('expanded study layouts fit furniture in metres, with contiguous IDs and no overlapping tops',()=>{
 for(const {map,seed,seats,total,layout} of plans()){
  assert.equal(seats.length,total,map+' '+seed);
  assert.ok(total<=L.MAX_CAMPUS_SEATS);
  assert.equal(layout.desks.length,total);
  const lab=map==='computer',width=lab?L.LAB_DIVIDER.width:1.2,depth=lab?L.LAB_DIVIDER.depth:.85;
  for(const [id,s] of seats.entries()){
   assert.equal(s.id,id);
   assert.equal(s.unit*scale,1);
   assert.ok(Math.abs(scale*Math.hypot(s.x-s.deskX,s.z-s.deskZ)-L.deskReach(s))<1e-6);
   for(const other of seats.slice(0,id))assert.ok(!overlap(s,other,width,depth),[map,seed,id,other.id].join('/'));
  }
 }
});
test('paired desks share a seam, with a clear offset passage between groups and a wider entrance',()=>{
 const seats=L.createSeatLayout(1,null,'classroom',scale);
 const gap=(a,b)=>Math.abs((seats[a].deskX-seats[b].deskX)*scale)-1.20;
 assert.ok(gap(12,13)>=0&&gap(12,13)<.012);
 assert.ok(gap(13,14)>.92&&gap(13,14)<1.02);
 assert.ok(gap(15,16)>.92&&gap(15,16)<1.02);
 assert.ok(gap(31,32)>gap(13,14));
 assert.ok(Math.abs(seats[8].deskZ-seats[7].deskZ)>.55);
 assert.ok(Math.abs(scale*(seats[8].deskZ-seats[14].deskZ)-2.1)<.015);
});
test('the first lecture aisle is just under one desk wide and opens up at the next landing',()=>{
 const seats=L.createSeatLayout(1,null,'tiered',scale);
 const passage=i=>(seats[i].deskX-seats[i+4].deskX)*scale-1.2;
 assert.ok(passage(0)>1.0&&passage(0)<1.2);
 assert.ok(passage(7)>1.2&&passage(7)<1.5);
});
test('every station can be approached from the entrance and all lecture furniture rests on its landing',()=>{
 for(const {map,seed,seats,layout} of plans())for(const s of seats){
  const label=[map,seed,s.id].join('/');
  assert.ok(!L.blocked(s.x,s.z,.20,layout),label);
  assert.ok(L.seatArrival(L.STUDENT_ENTRY,s,layout).length,label);
  if(map!=='tiered')continue;
  const base=L.floorHeight(s.x,s.z,map,0,layout);
  for(const side of [-1,1])for(const [u,v] of [[.56,.39],[.56,-.39],[.23,-1.06],[.23,-.55]]){
   const x=s.deskX+(side*u*Math.cos(s.yaw)+v*Math.sin(s.yaw))/scale;
   const z=s.deskZ+(-side*u*Math.sin(s.yaw)+v*Math.cos(s.yaw))/scale;
   assert.equal(L.floorHeight(x,z,map,0,layout),base,label);
  }
 }
});
test('live rooms publish new stations and let a player use a free seat beyond the previous last row',()=>{
 for(const [map,seed] of [['classroom',76],['night',73],['tiered',1],['computer',73],['exam',3]]){
  const {room,sim,players}=start(map,seed,12);
  room.tick(30);room.tick(.12);
  const student=players[1],p=student.context.player;
  const seat=sim.seats.filter(s=>!sim.students.some(a=>a!==p&&a.seated&&a.seatId===s.id)).at(-1);
  assert.ok(seat.id>=30,map);
  assert.equal(sim.books.length,sim.seats.length);
  Object.assign(p,{x:seat.x,z:seat.z,seated:false,seatId:null,_drawnSlot:null});
  assert.equal(room.command(student,'interact',[seat.id]),'seated',map);
  assert.ok(room.command(student,'toggleDrawer'),map);
  for(const peer of players.slice(0,3)){
   const state=room.snapshot(peer);
   assert.equal(state.seats.length,sim.seats.length);
   assert.equal(state.students.find(a=>a.id===student.studentId).seatId,seat.id);
  }
  assert.ok(room.command(student,'toggleDrawer'),map);
  assert.equal(room.command(student,'interact',['stand']),'stood',map);
  assert.ok(!L.blocked(p.x,p.z,.2,sim.layout),map);
 }
});
test('expanding cleanup keeps all desks upturned and all the original litter sites accessible',()=>{
 const {sim}=start('cleanup',7,7);
 assert.ok(sim.seats.every(s=>s.standing));
 const litter=[...sim.groundItems.values()].filter(i=>i.litterSite);
 assert.equal(litter.length,sim.cleanup.sites.length);
 assert.ok(litter.length>0);
 for(const item of litter){
  assert.ok(!sim._blocked(item.x,item.z,.22),item.id);
  assert.equal(item.x,item.litterSite.x);
  assert.equal(item.z,item.litterSite.z);
 }
});
