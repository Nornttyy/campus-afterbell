import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {SoloStudentRound} from '../dist/solo-round.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {actorEyePosition} from '../dist/classroom-layout.js';
import {DORM_BEDS} from '../dist/dorm-layout70.js';
import {createDormRoom} from '../dist/dorm-room70.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';
import {createDrawerPickTarget,pickDrawerItem} from '../dist/drawer-picking.js';

function press(snapshot,call,key,target=null){
 const action=interactionIntent(snapshot,target,key);
 assert.ok(action,'missing '+key+' for '+JSON.stringify(target));
 return call(action.method,...action.args);
}

test('E opens the occupied cupboard, aimed Q closes it with a snack in hand and Q away returns it',()=>{
 const r=new SoloStudentRound({map:'dorm',seed:59});r.start();
 const p=r.player,call=(name,...args)=>r[name](...args);
 const key=(code,target)=>press(r.snapshot(),call,code,target);
 for(const s of r.students)if(s!==p)Object.assign(s,{seated:false,seatId:null,visible:false,x:-45-s.id,z:-45});
 const bed=r.seats[p.seatId],other=r.seats.find(s=>s.bunkId===bed.bunkId&&s.id!==bed.id);
 for(const current of [bed,other]){
  const desk={kind:'desk',id:current.id};
  assert.equal(interactionIntent(r.snapshot(),desk,'E'),null);
  assert.equal(r.setDrawerOpen(true),false);
  assert.ok(r.setBedLying(false));
  assert.ok(key('E',desk));
  assert.ok(key('E',{kind:'item',slot:0}));
  const slot=p._slots[0],owner=slot.heldBy;
  assert.equal(interactionIntent(r.snapshot(),desk,'E'),null);
  assert.equal(interactionIntent(r.snapshot(),desk,'Q').label,'关闭柜门');
  assert.ok(key('Q',desk));
  assert.equal(p._drawerOpen,false);
  assert.equal(r.setDrawerOpen(false),false);
  assert.equal(r.snapshot().drawer.drawnSlot,0);
  assert.equal(slot.heldBy,owner);
  assert.ok(key('E',desk));
  assert.equal(p._drawerOpen,true);
  assert.ok(key('Q',desk));
  assert.ok(key('Q'));
  assert.equal(slot.heldBy,undefined);
  assert.equal(p._drawnSlot,null);
  assert.ok(key('Q'));
  assert.equal(p._drawerOpen,false);
  assert.ok(key('E',desk));
  assert.ok(key('E',{kind:'item',slot:0}));
  assert.ok(r.setBedLying(true));
  assert.equal(interactionIntent(r.snapshot(),desk,'E'),null);
  assert.equal(r.setDrawerOpen(true),false);
  assert.equal(key('Space'),'stood');
  if(current===bed){
   Object.assign(p,{x:other.exitX,z:other.exitZ});
   assert.equal(r.interact(other.id),'seated');
   assert.ok(r.setBedLying(false));
   assert.equal(interactionIntent(r.snapshot(),{kind:'desk',id:other.id},'E'),null);
   assert.equal(r.setDrawerOpen(true),false);
   assert.ok(key('Q'));
   assert.ok(r.setBedLying(true));
  }
 }
});

test('room host sees the same cupboard opening and closing while the guest holds its snack',()=>{
 const room=new CampusRoom({code:'391882',seed:71,map:'dorm'});
 const host=room.join({rolePreference:'teacher'}),guest=room.join({rolePreference:'student'});
 room.begin(host);room.sim.stage='class';room.sim._seatingRoutes.clear();
 const p=guest.context.player,bed=room.sim.seats[p.id],desk={kind:'desk',id:bed.id};
 for(const a of room.sim.students)if(a!==p&&a.seatId===bed.id){a.seated=false;a.seatId=null;}
 Object.assign(p,{x:bed.exitX,z:bed.exitZ,seated:false,seatId:null});
 const call=(name,...args)=>room.command(guest,name,args);
 const key=(code,target)=>press(room.snapshot(guest),call,code,target);
 assert.ok(call('interact',bed.id));
 assert.equal(call('setDrawerOpen',true),false);
 assert.ok(call('setBedLying',false));
 assert.ok(key('E',desk));
 assert.ok(key('E',{kind:'item',slot:0}));
 for(const open of [true,false,true]){
  if(p._drawerOpen!==open)assert.ok(key(open?'E':'Q',desk));
  assert.equal(call('setDrawerOpen',open),false);
  room.tick(.4);
  const mine=room.snapshot(guest),theirs=room.snapshot(host);
  assert.equal(mine.drawer.drawnSlot,0);
  assert.equal(mine.dormCabinets[bed.id],theirs.dormCabinets[bed.id]);
  assert.equal(mine.dormCabinets[bed.id]>.5,open);
 }
 assert.ok(key('Q'));
 assert.equal(p._drawnSlot,null);
 assert.ok(call('setBedLying',true));
 assert.equal(call('setDrawerOpen',true),false);
 assert.ok(key('Space'));
 assert.equal(p.seated,false);
});

test('cupboard target remains selectable as the shutter reveals the lower shelf first, then the upper shelf',()=>{
 const parent=new T.Group(),helpers=hotpotHelpers(parent),room=createDormRoom(helpers);
 const mat=helpers.mat('#f00');
 for(const bed of DORM_BEDS){
  const cabinet=room.cabinets.get(bed.id);
  const from=new T.Vector3().copy(actorEyePosition({...bed,seated:true,lying:false},'dorm'));
  const rayTo=object=>new T.Raycaster(from,object.getWorldPosition(new T.Vector3()).sub(from).normalize(),0,2.5);
  const targets=cabinet.foodAnchors.map((a,i)=>createDrawerPickTarget(helpers.box(mat,[0,a.position.y+.085,a.position.z],[.10,.15,.08],null,cabinet.foodAnchor),i));
  const blockers=[parent];
  for(const opened of [0,.58,1]){
   room.update({dormCabinets:{[bed.id]:opened}});
   parent.updateMatrixWorld(true);
   assert.ok(rayTo(cabinet.bodyTarget).intersectObject(cabinet.bodyTarget).length);
   for(const {object,slot} of targets)assert.equal(pickDrawerItem(rayTo(object),targets,blockers),(opened===1||opened===.58&&slot===0)?slot:null,'bed '+bed.id+' shelf '+slot+' open '+opened);
  }
 }
 helpers.dispose();
});
