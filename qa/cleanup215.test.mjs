import test from 'node:test';
import assert from 'node:assert/strict';
import {CampusRoom} from '../dist/room-simulation.js';
import {createSoloRound} from '../dist/solo-round.js';
import {CORRIDOR,actorEyePosition,campusFloor,detentionForMap,postApproach,LIFT} from '../dist/classroom-layout.js';
import {radioAnchor} from '../dist/campus-radio93.js';
import {broomHooks,cleaningBins,cleanupRules} from '../dist/cleanup215.js';

function aim(player,point,dx=.05,dz=-.83){
 Object.assign(player,{x:point.x+dx,z:point.z+dz,seated:false,seatId:null});
 player.yaw=Math.atan2(-dx,-dz);
 player.pitch=Math.atan2(actorEyePosition(player,'cleanup').y-point.y,Math.hypot(dx,dz));
}
function openRoom(){
 const room=new CampusRoom({code:'clean',map:'cleanup',seed:73});
 const teacher=room.join({rolePreference:'teacher'}),one=room.join({}),two=room.join({});
 room.begin(teacher);
 return {room,teacher,one,two};
}
function tool(room,who,i){
 aim(who.context.player,broomHooks[i],.8*Math.sin(broomHooks[i].yaw),0);
 assert.equal(room.command(who,'setFixtureUse',['hook-'+i]),true);
}
test('a party boards the ordinary elevator together and arrives on floor 11 with the same supplies',()=>{
 const room=new CampusRoom({code:'lift',map:'exam',seed:73}),host=room.join({}),guest=room.join({});
 for(const [i,member] of [host,guest].entries())Object.assign(member.context.player,{x:LIFT.x+i*.35,z:LIFT.z});
 assert.ok(room.travelFloor(host,'cleanup'));room.tick(room.elevator.remaining);
 for(const member of [host,guest]){
  const state=room.snapshot(member);
  assert.equal(state.floor,11);assert.equal(state.map,'cleanup');assert.equal(state.stage,'gathering');
  assert.ok(state.groundItems.some(i=>i.litter));
 }
 assert.deepEqual(room.snapshot(host).groundItems,room.snapshot(guest).groundItems);
});
test('floor 11 keeps the ordinary desks, never seats pupils and allows direct pickup inside the classroom before class',()=>{
 const r=createSoloRound({map:'cleanup',role:'student',seed:73});r.start({gathering:true});
 assert.equal(campusFloor('cleanup'),11);assert.equal(campusFloor('bus'),0);
 assert.ok(r.seats.length&&r.seats.every(s=>s.standing&&s.hideBook&&s.hidePen));
 const wrapper=[...r.groundItems.values()].find(i=>i.x<CORRIDOR.minX);aim(r.player,wrapper);
 assert.equal(r.takeGroundItem(wrapper.id),true);assert.equal(r.snapshot().selected,'foodWaste');assert.equal(r.cleanup.cleaned,0);
});
test('two brooms can sweep the same packet, which is replaced once and picked up separately',()=>{
 const {room,teacher,one,two}=openRoom();tool(room,one,0);
 aim(two.context.player,broomHooks[0],.8,0);assert.equal(room.command(two,'setFixtureUse',['hook-0']),false);tool(room,two,1);
 const wrapper=[...room.sim.groundItems.values()].find(i=>i.x<CORRIDOR.minX),count=room.sim.groundItems.size;
 for(const member of [one,two]){
  aim(member.context.player,wrapper);assert.equal(room.command(member,'setFixtureUse',['sweep-'+wrapper.id]),true);
 }
 room.tick(4.90);
 for(const member of [one,two])assert.ok(room.snapshot(member).fixtureUse.progress>.97);
 const observed=room.snapshot(teacher).students.find(s=>s.id===one.studentId);
 assert.ok(observed.broomPose.target);assert.ok(room.sim.groundItems.has(wrapper.id));
 room.tick(.12);assert.equal(room.sim.cleanup.cleaned,1);assert.equal(room.sim.groundItems.size,count);
 const found=Array.from(room.sim.groundItems.values()).find(i=>!i.litterSite);
 assert.deepEqual([found.x,found.z],[wrapper.x,wrapper.z]);assert.ok(!room.sim.groundItems.has(wrapper.id));assert.equal(room.sim.score,0);
 assert.equal(room.snapshot(one).drawer.drawnSlot,null);
 assert.equal(room.command(two,'takeGroundItem',[found.id]),true);assert.equal(room.command(one,'takeGroundItem',[found.id]),false);
 assert.equal(room.snapshot(two).player.broomHook,1);assert.equal(room.snapshot(two).selected,found.action);
});
test('turning away, releasing input and being stunned discard only the current cleaning progress',()=>{
 const {room,one}=openRoom();tool(room,one,2);const p=one.context.player,item=[...room.sim.groundItems.values()].find(i=>i.x<CORRIDOR.minX);
 const use=()=>room.command(one,'setFixtureUse',['sweep-'+item.id]);
 for(const action of ['look','release','stun']){
  aim(p,item);assert.equal(use(),true);room.tick(.3);
  if(action==='look')p.yaw+=Math.PI;
  if(action==='release')room.command(one,'setFixtureUse',[null]);
  if(action==='stun')room.sim._stun(p);
  room.tick(.05);assert.equal(room.snapshot(one).fixtureUse,null);assert.equal(room.sim.groundItems.has(item.id),true);
 }
});
test('music keeps scoring while a pupil with a broom searches the bin, and resets in the next round',()=>{
 const {room,one}=openRoom();room.sim.stage='class';tool(room,one,3);
 const p=one.context.player;aim(p,radioAnchor('cleanup'),-.85,-.77);
 assert.equal(room.command(one,'setFixtureUse',['radio']),true);room.tick(2.01);
 assert.ok(room.sim.radio);const score=room.sim.score,count=room.sim.groundItems.size;
 aim(p,cleaningBins[1],-.9,0);assert.equal(room.command(one,'setFixtureUse',['bin-1']),true);
 room.tick(1.90);assert.equal(room.sim.groundItems.size,count);room.tick(.15);
 assert.ok(room.sim.score>score);assert.equal(room.sim.groundItems.size,count+1);
 assert.equal(room.command(one,'setFixtureUse',['bin-1']),false);assert.equal(room.snapshot(one).player.broomHook,3);
 room.sim.reset(85);assert.equal(room.sim.radio,null);assert.equal(room.sim.score,0);assert.equal(room.sim.fixtureUses.size,0);assert.equal(room.sim.cleanup.cleaned,0);
 assert.ok(room.sim.cleanup.bins.every(t=>t===null));assert.ok([...room.sim.groundItems.values()].every(i=>i.litterSite));
});
test('a student can release a bound teammate while keeping the broom',()=>{
 const {room,one,two}=openRoom();room.sim.stage='class';tool(room,one,2);
 const target=two.context.player,sim=room.sim,t=sim.teacher,post=detentionForMap('cleanup')[0];t.x=target.x;t.z=target.z+.8;sim._stun(target);assert.ok(sim._grab(target));
 t.x=post.x;t.z=post.z+.9;assert.ok(sim._bind(0));assert.equal(target.captivity,'bound');
 aim(one.context.player,{x:target.x,y:1.25,z:target.z});
 assert.ok(room.command(one,'setRescue',[target.id]));room.tick(2.04);
 assert.equal(target.captivity,'free');assert.equal(room.snapshot(one).player.broomHook,2);
});
for(const [target,score,detained] of [[150,99,7],[150,150,3],[80,82,3]]){
 test('eight-person cleanup result with '+score+'/'+target+' points and '+detained+'/7 on posts',()=>{
  const room=new CampusRoom({code:'finish',map:'cleanup',seed:73}),host=room.join({rolePreference:'teacher'});
  const pupils=Array.from({length:7},()=>room.join({}));room.begin(host);room.sim.stage='class';room.sim.target=target;
  const sim=room.sim;
  // Keep a deterministic four-point award for both exact and excess wins.
  sim.tuning.foodPoints=4;
  sim._creditScore(pupils[6].context.player,score>=target?score-4:score);
  for(let i=0;i<detained;i++){
   const p=pupils[i].context.player,post=sim.posts[i];
   Object.assign(p,{x:0,z:0,seated:false});sim.teacher.x=0;sim.teacher.z=.85;
   assert.ok(sim._stun(p));assert.ok(sim._grab(p));Object.assign(sim.teacher,postApproach(post,sim.map,.9));assert.ok(sim._bind(post.id));
  }
  if(score>=target)sim._completeAction(pupils[6].context.player,{id:0,action:'snack',progress:1});
  room.tick(.05);
  const student=room.snapshot(pupils[0]),teacher=room.snapshot(host);
  assert.equal(student.caughtCount,detained);assert.equal(student.score,score);assert.equal(student.resultReason,detained===7?'all-caught':'mischief');assert.equal(teacher.score,student.score);
 });
}

test('a long bin cooldown starts on the first search, and the broom returns only to its own rack',()=>{
 const {room,one}=openRoom();const p=one.context.player;
 room.sim._beginClass();room.sim.tuning.binCooldown=2000;tool(room,one,3);
 aim(p,cleaningBins[1],-.9,0);
 assert.equal(room.command(one,'setFixtureUse',['return-broom']),false);
 assert.equal(room.command(one,'setFixtureUse',['bin-1']),true);
 room.tick(2.1);assert.equal(room.command(one,'setFixtureUse',['bin-1']),false);
 aim(p,broomHooks[3],.8,0);assert.equal(room.command(one,'setFixtureUse',['return-broom']),true);
 assert.equal(p.broomHook,null);
});

test('the wall racks work from both aisles, and each bin has its own search cooldown',()=>{
 const {room,one}=openRoom(),p=one.context.player;
 assert.equal(broomHooks.filter(h=>h.x<0).length,4);
 assert.equal(broomHooks.filter(h=>h.x>0).length,4);
 for(const [i,hook] of broomHooks.entries()){
  tool(room,one,i);assert.equal(p.broomHook,i);
  assert.ok(!room.sim._blocked(p.x,p.z,.18));
  assert.ok(room.command(one,'setFixtureUse',['return-broom']));
  assert.equal(p.broomHook,null);
 }
 room.sim._beginClass();
 assert.equal(cleaningBins.length,3);
 for(const [i,bin] of cleaningBins.entries()){
  aim(p,bin,.90*Math.sin(bin.yaw),.90*Math.cos(bin.yaw));
  assert.ok(!room.sim._blocked(p.x,p.z,.18));
  assert.ok(room.command(one,'setFixtureUse',['bin-'+i]));room.tick(2.1);
  assert.notEqual(room.sim.cleanup.bins[i],null);
 }
 assert.throws(()=>room.command(one,'setFixtureUse',['bin-3']),{status:400});
});
