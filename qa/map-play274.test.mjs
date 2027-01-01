import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Scene} from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {broomFrame} from '../dist/map-activity-pose77.js';
import {TeacherRound} from '../dist/teacher-rules.js';
import {createSoloRound} from '../dist/solo-round.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {actorEyePosition,boardForMap,DOORS,CLASSROOM,CORRIDOR} from '../dist/classroom-layout.js';
import {looseItemView} from '../dist/field-fixtures116.js';
import {cleaningBins,broomHooks,restockLitter} from '../dist/cleanup215.js';
import {createPlaygroundLayout,onRunningTrack,PLAYGROUND_LAYOUT} from '../dist/playground-layout70.js';
import {reachesRadio,radioAnchor} from '../dist/campus-radio93.js';
import {setCoolerOpen,takeCooler,takeLoose} from '../dist/field-items116.js';

function until(r,condition,seconds){
 for(let n=0;n<seconds*20&&!condition();n++)r.step(.05);
 assert.ok(condition(),'no '+condition+' after '+seconds+' seconds');
}
function aimAt(p,target,dx,dz){
 Object.assign(p,{x:target.x+dx,z:target.z+dz,seated:false,seatId:null,yaw:Math.atan2(-dx,-dz)});
 p.pitch=Math.atan2(actorEyePosition(p,'cleanup').y-target.y,Math.hypot(dx,dz));
}
function training(map){
 const r=new TeacherRound({map,seed:73,target:10000});
 r.start();
 return r;
}
test('the shorter routes cross the wall only at the door nearest the blackboard',()=>{
 const wallX=(CLASSROOM.maxX+CORRIDOR.minX)/2;
 for(const map of ['classroom','tiered','computer','exam','night','cleanup','cafeteria']){
  const r=new TeacherRound({map,seed:3});
  r.start({gathering:true});assert.ok(r.startBell());
  const board=boardForMap(map);
  const front=DOORS.reduce((a,b)=>Math.abs(a.center-board.z)<Math.abs(b.center-board.z)?a:b);
  assert.ok(r._seatingRoutes.size);
  for(const [id,route] of r._seatingRoutes){
   let previous=r.students[id],crossings=0;
   for(const p of route){
    if((previous.x>wallX)!==(p.x>wallX)){
     const z=previous.z+(p.z-previous.z)*(wallX-previous.x)/(p.x-previous.x);
     assert.ok(z>front.minZ+.19&&z<front.maxZ-.19,map+' entrance '+z);
     crossings++;
    }
    previous=p;
   }
   assert.equal(crossings,1,map+' should use only one doorway');
  }
 }
});
test('pole and switch are clear of lane four and the front of the button is reachable',()=>{
 for(const options of [{},{width:43,length:78},{postCount:2}]){
  const {speaker,track,bounds,colliders}=createPlaygroundLayout(options);
  const base=colliders.find(c=>c.id==='field-pa-base');
  const inside=track.cz-track.straightHalf-track.innerRadius;
  assert.ok(base.minZ>inside&&base.maxZ<bounds.maxZ);
  assert.ok(Math.abs((base.minZ+base.maxZ)/2-inside-1.87)<1e-8);
  assert.equal(onRunningTrack(speaker.x,speaker.z,track),false);
 }
 const r=training('playground'),pole=radioAnchor(r.map),p={x:pole.x,z:pole.z+.76};
 assert.ok(reachesRadio(r.map,p)&&!r._blocked(p.x,p.z,.2));
 assert.ok(!onRunningTrack(p.x,p.z));
});
function visitCart(id){
 const r=training('playground'),p=r.students.find(o=>o.isTeammate),cart=PLAYGROUND_LAYOUT.coolers[id];
 for(const o of r.students)if(o!==p)Object.assign(o,{networkHuman:true,x:-20,z:0,_outdoorGoal:null});
 Object.assign(p,{x:cart.x+.90*Math.sin(cart.yaw),z:cart.z+.90,_outdoorGoal:null,_restUntil:0,_outdoorAt:0});
 assert.ok(!r._blocked(p.x,p.z,.2));
 until(r,()=>r.coolerLids[id],3);
 assert.equal(p._outdoorGoal.cartId,id);
 assert.ok(Math.hypot(p.x-cart.x,p.z-cart.z)<1.10);
 const slot=p._outdoorGoal.slot;
 assert.equal(Math.floor(slot/3),id);
 return {r,p,slot,food:r.coolerSlots[slot].action,cart};
}
for(const id of [0,1,2])test('bot opens cart '+id+', waits, takes visible stock and walks away',()=>{
 const {r,p,slot,food,cart}=visitCart(id);
 r.step(.5);assert.equal(p._drawnSlot,null);assert.equal(r.coolerSlots[slot].action,food);
 r.step(.25);assert.equal(p._slots[p._drawnSlot].action,food);
 assert.equal(r.coolerSlots[slot].action,null);assert.equal(r.score,0);
 until(r,()=>Math.hypot(p.x-cart.x,p.z-cart.z)>2.6,6);
});
test('another player can close a lid or take the chosen slot during the pause',()=>{
 for(const interrupt of ['close','take']){
  const {r,p,slot,food}=visitCart(1),other=r.students.find(o=>o!==p);
  Object.assign(other,{x:p.x,z:p.z+.18});
  if(interrupt==='close')assert.ok(setCoolerOpen(r,false,1,other));
  else assert.ok(takeCooler(r,slot,other));
  r.step(.85);
  assert.equal(p._drawnSlot,null);
  assert.equal(r.coolerSlots[slot].action,interrupt==='close'?food:null);
  if(interrupt==='take')assert.equal(other._slots[other._drawnSlot].action,food);
  assert.equal(r.score,0);
 }
});
test('field rescue overrides running and the freed pupil stays out of classroom seating logic',()=>{
 const r=training('playground'),[a,b]=r.students.filter(o=>o.isTeammate),post=r.posts[0];
 Object.assign(r.player,{x:-44,z:5});
 Object.assign(a,{x:post.x,z:post.z-1.15});
 Object.assign(b,{x:post.x,z:post.z-.39,captivity:'bound',caught:true,postId:post.id,_boundAt:-5});
 r.step(.45);
 assert.equal(a._rescueTarget,b.id);assert.equal(a._outdoorGoal,null);
 r.step(1.54);
 assert.equal(b.captivity,'bound','a field rescue must take the full two seconds');
 r.step(.01);
 assert.equal(b.captivity,'free');assert.equal(b.postId,null);
 for(const o of [a,b]){assert.ok(!o._returnRoute);assert.equal(o.seated,false);}
});
test('packets are above the floor and outside the desks in different rounds',()=>{
 const view=looseItemView(new Scene());
 for(const seed of [73,74,32,245]){
  const r=createSoloRound({map:'cleanup',role:'student',seed});r.start();
  const items=Array.from(r.groundItems.values());
  view.update(items);
  for(const item of items){
   const bounds=new Box3().setFromObject(view.get(item.id),true);
   assert.ok(Math.abs(bounds.min.y)<.001,item.dish+' at '+bounds.min.y);
   assert.ok(!r._blocked(item.x,item.z,.18));
  }
 }
});
test('the sweeping edge of the actual broom stays level along the floor',async()=>{
 const {scene}=await loadGeometry('cleanup-broom215.glb');
 scene.scale.setScalar(1.38);
 for(const yaw of [0,.61,1.71,-2.4])for(const age of [0,.27,.56,.84]){
  const target={x:.78*Math.sin(yaw),z:.78*Math.cos(yaw)};
  const f=broomFrame({x:0,z:0,bodyYaw:yaw,age,target});
  scene.position.copy(f.origin);scene.quaternion.copy(f.rotation);scene.updateMatrixWorld(true);
  const b=new Box3().setFromObject(scene,true);
  assert.ok(Math.abs(b.min.y)<.002,'broom gap '+b.min.y);
 }
});
test('students see classmates borrow actual brooms, uncover food without scoring and return the tools',()=>{
 const r=createSoloRound({map:'cleanup',role:'student',seed:73});r.start();
 const borrowed=new Set(),returned=new Set();
 for(let n=0;n<420;n++){
  r.step(.1);
  const hooks=new Set();
  for(const o of r.students){
   if(o.broomHook==null){if(borrowed.has(o.id))returned.add(o.id);continue;}
   assert.ok(!hooks.has(o.broomHook));hooks.add(o.broomHook);
   if(!borrowed.has(o.id)){
    const b=broomHooks[o.broomHook];
    assert.ok(Math.hypot(o.x-b.x,o.z-b.z)<1.1);borrowed.add(o.id);
   }
  }
  assert.ok(hooks.size<=broomHooks.length-2);
 }
 assert.ok(borrowed.size>0&&returned.size>0);
 const gifts=[...r.groundItems.values()].filter(i=>i.sharedDiscovery);
 assert.equal(gifts.length,2);assert.equal(r.score,0);assert.equal(r.cleanup.cleaned,2);
 aimAt(r.player,gifts[0],.48,0);
 assert.ok(r.takeGroundItem(gifts[0].id));assert.equal(r.selected,gifts[0].action);
});
test('a competing pupil uses the whole sweep interval, then leaves time to take the find',()=>{
 const r=training('cleanup');
 until(r,()=>r.fixtureUses.size>0,22);
 const [p,use]=r.fixtureUses.entries().next().value,packet=r.groundItems.get(Number(use.id.slice(6)));
 assert.ok(packet.litterSite&&p.broomHook!=null);
 r.step(4.8);assert.equal(r.cleanup.cleaned,0);assert.ok(r.groundItems.has(packet.id));
 until(r,()=>p._cleanJob?.kind==='collect',1);
 const find=r.groundItems.get(p._cleanJob.item);
 assert.deepEqual([find.x,find.z],[packet.x,packet.z]);
 assert.notEqual(find.action,packet.dish);
 r.step(.6);assert.equal(p._drawnSlot,null);assert.ok(r.groundItems.has(find.id));
 const guest=r.students.find(o=>o!==p&&!o.isTeammate&&o.broomHook==null);
 Object.assign(guest,{networkHuman:true,x:p.x,z:p.z});
 assert.ok(takeLoose(r,find.id,guest));
 r.step(.35);assert.equal(p._drawnSlot,null);assert.equal(guest._slots[0].action,find.action);
 assert.equal(r.score,0);
});
test('a short respawn interval cannot bury an unclaimed find',()=>{
 const r=training('cleanup'),site=r.cleanup.sites[0];
 const i=[...r.groundItems.values()].find(o=>o.litterSite===site);
 r.groundItems.delete(i.id);
 r.groundItems.set(i.id,{id:i.id,action:'chips',x:i.x,y:i.y,z:i.z});
 site.next=0;restockLitter(r);
 // The site may now refill beside the prize. It must never cover
 // the prize, or issue a second wrapper once the prize is claimed.
 const packets=()=>[...r.groundItems.values()].filter(v=>v.litterSite===site);
 assert.equal(packets().length,1);
 const [replacement]=packets();
 assert.ok(Math.hypot(replacement.x-i.x,replacement.z-i.z)>=.52);
 assert.equal(r.groundItems.get(i.id).action,'chips');
 r.groundItems.delete(i.id);r._sessionElapsed+=1.01;restockLitter(r);
 assert.deepEqual(packets(),[replacement]);
});
test('bin lid starts with the search, cancels and shares cooldown with both clients',()=>{
 const room=new CampusRoom({code:'bin274',map:'cleanup',seed:73});
 const host=room.join({rolePreference:'teacher'}),one=room.join({}),two=room.join({});
 room.begin(host);room.sim._beginClass();room.sim.tuning.binCooldown=4;
 const observe=(open,ready)=>{
  for(const m of [host,one,two]){
   const c=room.snapshot(m).cleanup;
   assert.equal(c.searching[1],open);assert.equal(c.ready[1],ready);assert.equal(c.searching[0],false);
  }
 };
 for(const m of [one,two])aimAt(m.context.player,cleaningBins[1],-.9,0);
 const count=room.sim.groundItems.size;
 assert.ok(room.command(one,'setFixtureUse',['bin-1']));room.tick(.4);observe(true,true);
 assert.ok(room.command(one,'setFixtureUse',[null]));observe(false,true);
 for(const m of [one,two])assert.ok(room.command(m,'setFixtureUse',['bin-1']));
 room.tick(2.1);observe(false,false);assert.equal(room.sim.groundItems.size,count+1);
 room.tick(4.1);observe(false,true);
});
