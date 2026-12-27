import test from 'node:test';
import assert from 'node:assert/strict';
import {SoloStudentRound} from '../dist/solo-round.js';
import {BUS,BUS_SEATS,BUS_ALL_SEATS} from '../dist/bus-layout86.js';
import {updateLayoutDoors} from '../dist/classroom-layout.js';
import {advanceLoose,spawnLoose,canPick} from '../dist/field-items116.js';
import {projectileVolumes} from '../dist/smoke-physics.js';

function coach(){
 const r=new SoloStudentRound({map:'bus'});r.start();r._advanceTeacher=()=>{};
 Object.assign(r.player,{x:5.66,z:-13.36,seated:false,seatId:null,busDeck:1,yaw:0,pitch:0,_drawnSlot:null});
 return r;
}
function settle(r){for(let i=0;i<150;i++)advanceLoose(r,1/60);}

test('coach ground-item snapshots and pickup use the occupied deck',()=>{
 const r=coach(),p=r.player;
 const box=spawnLoose(r,p,'phone');
 Object.assign(box,{x:p.x,z:p.z+.2,vx:0,vy:0,vz:0});
 settle(r);
 assert.ok(box.y>=BUS.high);
 assert.equal(canPick(r,p,box),true);
 assert.equal(canPick(r,{...p,busDeck:0},box),false);
 assert.equal(r.snapshot().groundItems.find(i=>i.id===box.id).busDeck,1);
 assert.ok(r.takeGroundItem(box.id));
});

test('when a loose object slides down a flight it becomes a lower deck pickup',()=>{
 const r=coach(),p=r.player;
 const f=BUS.flights[0],box=spawnLoose(r,p,'drink');
 Object.assign(box,{x:f.maxX-.6,y:BUS.high+.15,z:(f.minZ+f.maxZ)/2,vx:-1,vy:0,vz:0});
 advanceLoose(r,1/60);assert.equal(box.busDeck,1);
 settle(r);
 assert.ok(box.x<(f.maxX+f.minX)/2);
 assert.equal(box.busDeck,0);
 assert.ok(canPick(r,{...p,x:box.x,z:box.z,busDeck:0},box));
});

test('only food from the two coach cubicles drops retrievable packaging on their floor',()=>{
 for(const {id} of BUS_ALL_SEATS){
  const r=coach(),p=r.player,s=r.seats[id];
  Object.assign(p,{x:s.x,z:s.z,yaw:s.yaw,seatId:id,busDeck:s.busDeck,seated:true});
  r._completeAction(p,{id:0,action:'chips',progress:2});
  const wrap=[...r.groundItems.values()].find(i=>i.action==='foodWaste');
  if(s.surface!=='toilet'){
   assert.equal(wrap,undefined,'no wrapper at passenger seat '+id);
   assert.ok(r.score>0,'still earns points '+id);
   continue;
  }
  assert.ok(wrap.y>s.supportHeight,'release '+id);
  settle(r);
  assert.ok(wrap.y>=s.supportHeight,'support '+id);assert.equal(wrap.busDeck,s.busDeck);
  assert.ok(canPick(r,p,wrap),'within reach '+id);
 }
});

test('a seated coach washroom user stays supported while stunned and can get up after recovery',()=>{
 const r=coach(),p=r.player,s=r.seats[BUS_SEATS.length];
 Object.assign(p,{x:s.x,z:s.z,seatId:s.id,busDeck:0,seated:true});
 assert.ok(r._stun(p,1));assert.ok(p.seated);assert.equal(p.seatId,s.id);
 assert.equal(r.takeGroundItem(1),false);r.step(1.12);
 assert.equal(r.interact(),'stood');
});

test('upper deck bubbles stay visible to nearby students and cola cannot hit through the deck',()=>{
 const r=coach(),p=r.player,other=r.students.find(a=>a.id!==p.id);
 Object.assign(p,{_bubbleElapsed:.5,_burpUntil:r.elapsed+10});
 const c=r._mouthBubbleGeometry(p).center;
 Object.assign(other,{x:c.x,z:c.z,seated:false,seatId:null,busDeck:1});
 assert.ok(r._touchMouthBubble(p));
 other.busDeck=0;assert.ok(r.burp());
 r._advanceNovelItems(.01);assert.equal(r._isStunned(other),false);
 other.busDeck=1;r._advanceNovelItems(.01);assert.equal(r._isStunned(other),true);
});

test('the closed passenger door seals the gap in the static coach collider and reopens',()=>{
 const r=coach(),hasDoor=()=>projectileVolumes('bus',r.layout).some(b=>b.id==='passenger-door');
 updateLayoutDoors(r.layout,{frontDoorClosed:false,busDeparted:false});assert.equal(hasDoor(),false);
 updateLayoutDoors(r.layout,{busDeparted:true});assert.equal(hasDoor(),true);
 updateLayoutDoors(r.layout,{busDeparted:false});assert.equal(hasDoor(),false);
 updateLayoutDoors(r.layout,{frontDoorClosed:true});assert.equal(hasDoor(),true);
});
