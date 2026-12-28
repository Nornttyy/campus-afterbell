import test from 'node:test';
import assert from 'node:assert/strict';
import {SoloTeacherRound} from '../dist/solo-round.js';
import {BUS,BUS_SEATS,busBlocked,busRoute,moveOnBus,busFloorHeight,onBusStair} from '../dist/bus-layout86.js';
import {NORMAL_WALK_SPEEDS} from '../dist/movement55.js';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
test('G: both flights carry a full class at normal pace before the departure fallback',()=>{
 const round=new SoloTeacherRound({map:'bus',seed:74});
 round.start({gathering:true});assert.ok(round.startBell());
 const dt=1/30,up=[0,0],boarded=new Set();
 for(let frame=0;frame<29.8/dt;frame++){
  const previous=round.students.map(({x,z,busDeck,seated})=>({x,z,busDeck,seated}));
  round.step(dt);
  for(const pupil of round.students){
   if(!pupil.visible)continue;
   const old=previous[pupil.id],d=pupil.busDeck||0;
   if(pupil.seated){
    if(!old.seated){
     const seat=BUS_SEATS[pupil.seatId];
     assert.ok(dist(old,{x:seat.exitX,z:seat.exitZ})<=NORMAL_WALK_SPEEDS.student*dt+1e-6);
     assert.equal(d,seat.busDeck);
     boarded.add(seat.id);
    }
    continue;
   }
   assert.ok(dist(old,pupil)<=NORMAL_WALK_SPEEDS.student*dt+1e-6);
   assert.equal(busBlocked(pupil.x,pupil.z,.2,d,round.layout),false);
   const dy=busFloorHeight(pupil.x,pupil.z,d)-busFloorHeight(old.x,old.z,old.busDeck);
   assert.ok(Math.abs(dy)<.09,'walk onto the boarding ramp at its foot');
   if(d!==old.busDeck){
    assert.ok(onBusStair(pupil.x,pupil.z));
    up[pupil.x>0?0:1]++;
   }
  }
 }
 assert.equal(round.stage,'seating');
 assert.equal(round.busDepartureAt,null);
 assert.equal(boarded.size,38);
 assert.ok(up.every(n=>n>0));
 assert.equal(up[0]+up[1],22);
});

test('G: teachers approach all occupied seats without stepping through seat backs',()=>{
 const ctx={busDeparted:true};
 for(const seat of BUS_SEATS){
  let pos={...BUS.board,busDeck:0};
  const route=busRoute(pos,seat,.23,ctx);
  assert.ok(route.length);
  for(const to of route){
   const n=Math.ceil(dist(pos,to)/.035)||1,dx=(to.x-pos.x)/n,dz=(to.z-pos.z)/n;
   for(let i=0;i<n;i++)pos=moveOnBus(pos,dx,dz,.23,ctx);
   assert.ok(dist(pos,to)<.001,'teacher blocked on approach to '+seat.id);
  }
  assert.equal(pos.busDeck,seat.busDeck);
  assert.ok(dist(pos,{x:seat.exitX,z:seat.exitZ})<.001);
 }
});

test('G: a recovered rider can step out, but cannot walk back through the cushion',()=>{
 for(const seat of BUS_SEATS){
  const dx=seat.exitX-seat.x,dz=seat.exitZ-seat.z;
  const out=moveOnBus(seat,dx,dz,.18);
  assert.ok(dist(out,{x:seat.exitX,z:seat.exitZ})<.001);
  const back=moveOnBus(out,-dx,-dz,.18);
  assert.ok(dist(back,seat)>.25);
  assert.ok(busBlocked(seat.x,seat.z,.18,seat.busDeck));
 }
});
