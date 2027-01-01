import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {SoloStudentRound} from '../dist/solo-round.js';
import {actorEyeHeight} from '../dist/classroom-layout.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {pointingAtPot,HOTPOT_RECIPES} from '../dist/hotpot-rules94.js';
import {hotpotLayout} from '../dist/hotpot-layout70.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';
import {createHotpotRoom} from '../dist/hotpot-room70.js';

function lookAtSide(p,t){
 const d=Math.hypot(p.x-t.x,p.z-t.z),eye=actorEyeHeight(p,'hotpot');
 p.pitch=Math.atan2(eye-1.01,d-.73*t.centreScale);
 return new T.Raycaster(new T.Vector3(p.x,eye,p.z),new T.Vector3(Math.sin(p.yaw),-Math.tan(p.pitch),Math.cos(p.yaw)).normalize());
}
test('food floating over the soup cannot hide the pot when pouring, cooking or picking up',()=>{
 const plan=hotpotLayout(73,true),helper=hotpotHelpers(new T.Group());
 const room=createHotpotRoom({...helper,seats:plan.seats});
 try{
  const t=plan.tables[0];
  for(const time of [1,11]){
   room.update(time,[{id:t.id,pieces:[{id:1,dish:'beef',readyAt:10}]}]);
   room.group.updateMatrixWorld(true);
   const piece=room.group.getObjectByName('hotpot-food-0:1');
   const ray=new T.Raycaster(new T.Vector3(piece.position.x,2,piece.position.z),new T.Vector3(0,-1,0));
   assert.equal(piece.userData.foodStyle,time<10?'raw':'cooked');
   assert.ok(ray.intersectObject(room.targets[0],true).length>0);
   assert.ok(ray.intersectObject(room.pourTargets[0],true).length>0);
   assert.equal(ray.intersectObject(piece,true).length,0);
  }
 }finally{room.dispose();helper.dispose();}
});
for(const seed of [73,74]){
 const plan=hotpotLayout(seed,true);
 test(plan.pattern+' allows pouring over the near basin wall, never picking through it',()=>{
  const helper=hotpotHelpers(new T.Group()),room=createHotpotRoom({...helper,seats:plan.seats});
  room.group.updateMatrixWorld(true);
  for(const seat of plan.seats){
   const t=plan.tables[seat.tableId],p={...seat,seated:true},ray=lookAtSide(p,t);
   assert.ok(!pointingAtPot(p,t));
   assert.ok(pointingAtPot(p,t,true));
   assert.ok(ray.intersectObject(room.pourTargets[t.id],false).length>0);
   assert.equal(ray.intersectObject(room.targets[t.id],false).length,0);
   p.pitch=1.1;assert.ok(!pointingAtPot(p,t,true));
   lookAtSide(p,t);p.yaw+=Math.PI;assert.ok(!pointingAtPot(p,t,true));
  }
  room.dispose();helper.dispose();
 });
 test(plan.pattern+' E pours exactly one plate and leaves hands free on release',()=>{
  const r=new SoloStudentRound({map:'hotpot',seed});r.start();
  const p=r.player,t=r.hotpots[r.seats[p.seatId].tableId];
  r.setDrawerOpen(true);assert.ok(r.takeSlot(0));const dish=r.snapshot().drawer.source.dish;
  p.yaw=Math.atan2(t.x-p.x,t.z-p.z);lookAtSide(p,t);
  const target={kind:'hotpot',id:t.id},intent=interactionIntent(r.snapshot(),target,'E');
  assert.deepEqual(intent,{method:'hold',args:[true,t.id],label:'下锅',hold:false});
  assert.equal(r.hold(true,(t.id+1)%r.hotpots.length),false);
  assert.equal(r[intent.method](...intent.args),true);assert.equal(r.hold(true,t.id),false);
  assert.equal(t.pieces.length,HOTPOT_RECIPES[dish]);assert.equal(r.score,0);
  assert.equal(r.snapshot().drawer.drawnSlot,null);assert.ok(!p.holding&&!r.holding);
  assert.equal(interactionIntent(r.snapshot(),target,'E'),null);
 });
}
test('folded divider collision follows each panel while leaving the aisle pockets clear',()=>{
 for(const seed of [73,74])for(const turned of [false,true]){
  const plan=hotpotLayout(seed,turned);
  for(const volumes of [plan.walk,plan.solids]){
   const panels=volumes.filter(b=>b.id.startsWith('hotpot-screen-'));
   const blocked=(x,z)=>panels.some(b=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ);
   for(const p of plan.screens){
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    for(let i=-20;i<=20;i++){
     const offset=p.width*i/41;
     assert.ok(blocked(p.x+c*offset,p.z-s*offset));
    }
    assert.ok(!blocked(p.x+.28*c,p.z+.28*s));
   }
  }
 }
});
test('server checks the actual pot, rejects replays, and sends the same batch to peers',()=>{
 const room=new CampusRoom({code:'soup',map:'hotpot',seed:74});
 const host=room.join({rolePreference:'teacher'}),guest=room.join({});
 room.begin(host);room.sim.stage='class';
 const seat=room.sim.seats.at(-1),pot=room.sim.hotpots[seat.tableId];
 const p=Object.assign(guest.context.player,{x:seat.x,z:seat.z,seated:true,seatId:seat.id,yaw:seat.yaw});
 assert.ok(room.command(guest,'setDrawerOpen',[true]));
 assert.ok(room.command(guest,'takeSlot',[0]));
 lookAtSide(p,pot);
 const state=room.snapshot(guest),action=interactionIntent(state,{kind:'hotpot',id:pot.id},'E');
 assert.equal(room.command(guest,action.method,[true,0]),false);
 assert.equal(room.command(guest,action.method,action.args),true);
 assert.equal(room.command(guest,action.method,action.args),false);
 const seen=room.snapshot(host).hotpots[pot.id].pieces;
 assert.equal(seen.length,HOTPOT_RECIPES[state.drawer.source.dish]);
 assert.deepEqual(seen,room.snapshot(guest).hotpots[pot.id].pieces);
 assert.equal(room.snapshot(guest).drawer.drawnSlot,null);
});
