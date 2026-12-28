import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceDeskDrawer,drawerHandTarget} from '../dist/drawer-hand-target58.js';
import {BUS_ALL_SEATS,BUS_SEATS,coachStorageFor,coachItemOffset} from '../dist/bus-layout86.js';
import {createSeatLayout,LAYOUT_PATTERNS,OFFICE_DESKS,OFFICE_CHAIRS} from '../dist/classroom-layout.js';

test('all classroom layouts keep the open tray in front of seated hands without double applying floor height',()=>{
 for(const map of ['classroom','computer','tiered'])for(const pattern of LAYOUT_PATTERNS){
  const seats=createSeatLayout(19,pattern,map);
  for(const seat of seats){const player={...seat,seatId:seat.id,seatYaw:seat.yaw,seated:true};
   const target=drawerHandTarget({player,drawer:{open:true},seats,map,amount:1});
   assert.ok(Math.abs(target.centerX)<1e-9);assert.ok(Math.abs(target.centerZ+(map==='computer'?.34:.30))<1e-9);
   assert.equal(target.floor,map==='computer'?.620:.659);assert.equal(target.width,map==='computer'?.51:.93);
  }
 }
});
test('both bus decks track the cabinet anchor, with a separate shallow drawer for table passengers',()=>{
 assert.equal(Math.abs(coachItemOffset(0)),0);
 assert.equal(coachItemOffset(.20),coachItemOffset(0));
 assert.ok(coachItemOffset(.50)<0&&coachItemOffset(.50)>coachItemOffset(1));
 for(const s of BUS_ALL_SEATS){
  const player={...s,seatId:s.id,seatYaw:s.yaw,seated:true};
  for(const amount of [0,.5,1]){
   const target=drawerHandTarget({player,drawer:{open:true},seats:BUS_ALL_SEATS,map:'bus',amount});
   if(s.id>=BUS_SEATS.length){assert.equal(target,null);continue;}
   const unit=coachStorageFor(s),forward=Math.hypot(s.deskX-s.x,s.deskZ-s.z);
   assert.ok(Math.abs(target.centerX)<1e-8);
   assert.ok(Math.abs(-target.centerZ-(forward-unit.inset+coachItemOffset(amount)))<1e-8);
   // The locker shelf and table drawer floor are centred on the hinge.
   // Probe the actual panel top so a taller locker cannot bury the target.
   const panelTop=unit.shelf+(s.surface==='bus-table'?.031:.025)/2;
   assert.ok(target.floor>panelTop&&target.floor-panelTop<.004);
   assert.ok(Math.abs(target.floor-unit.shelf-.016)<1e-8);
   assert.ok(target.floor<target.lip&&target.lip<unit.top);
  }
 }
});

test('office targets follow each real desk and retain its full drawer width',()=>{
 for(const desk of OFFICE_DESKS){const chair=OFFICE_CHAIRS.find(c=>c.deskId===desk.id),p={...chair,seated:true,seatYaw:chair.yaw,officeChair:true,officeDeskId:desk.id};
  const target=drawerHandTarget({player:p,drawer:{open:true},seats:[],map:'classroom',amount:1});
  assert.ok(Math.abs(target.centerX)<1e-9);const distanceToDesk=Math.hypot(chair.x-desk.x,chair.z-desk.z);
  assert.ok(Math.abs(target.centerZ+distanceToDesk-.60)<1e-9);
  assert.equal(target.floor,.57);assert.equal(target.lip,.82);assert.equal(target.width,1.38);
 }
});
test('drawer target travels with the physical tray, and drops when standing or captured',()=>{
 const seats=createSeatLayout(),s=seats[0],player={...s,seatId:s.id,seated:true,seatYaw:s.yaw};
 const get=(amount,p=player)=>drawerHandTarget({player:p,drawer:{open:true},seats,map:'classroom',amount});
 const shut=get(0),half=get(.5),open=get(1);
 assert.ok(Math.abs(half.centerZ-(shut.centerZ+open.centerZ)/2)<1e-9);
 assert.ok(Math.abs(open.centerZ-shut.centerZ-.40)<1e-9);
 assert.equal(get(1,{...player,seated:false}),null);assert.equal(get(1,{...player,caught:true}),null);
});

test('drawer rails wait for finger contact and retrace their path on a reversed pull',()=>{
 const drawer={open:0};
 advanceDeskDrawer(drawer,true,.09);assert.equal(drawer.open,0);
 advanceDeskDrawer(drawer,true,.16);const halfway=drawer.open;
 assert.ok(Math.abs(halfway-.5)<1e-8);
 advanceDeskDrawer(drawer,false,.10);assert.ok(drawer.open>0&&drawer.open<halfway);
 advanceDeskDrawer(drawer,true,.10);assert.ok(Math.abs(drawer.open-halfway)<1e-8);
 advanceDeskDrawer(drawer,true,.16);assert.equal(drawer.open,1);
 advanceDeskDrawer(drawer,true,.09);advanceDeskDrawer(drawer,false,.09);assert.equal(drawer.open,1);
 advanceDeskDrawer(drawer,false,.41);assert.equal(drawer.open,0);
});
