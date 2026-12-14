import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound} from '../dist/solo-round.js';
import {CampusRoom} from '../server/room-simulation.js';
import {campusFloor,LIFT,CAMPUS_MAPS} from '../dist/classroom-layout.js';
import {ART_SECONDS,artSubject} from '../dist/art-studio287.js';
import {courseInfo,useVerb} from '../dist/round-guide287.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
function artClass(){
 const r=createSoloRound({map:'art',seed:73});
 r.start();r._advanceTeacher=()=>{};r._perceive=()=>{};r._hear=()=>{};
 r.setLook(r.player.seatYaw,.48);
 return r;
}
test('the solo lift takes both roles to the twelfth floor with a fresh studio',()=>{
 for(const role of ['student','teacher']){
  const r=createSoloRound({role,map:'classroom'});r.start({gathering:true});
  Object.assign(r.player,{x:LIFT.x,z:LIFT.z});
  assert.equal(r.travelFloor('art'),true);
  r.step(r.elevator.remaining+.05);
  const s=r.snapshot();assert.equal(s.map,'art');assert.equal(s.floor,12);
  assert.ok(s.art.works.length);assert.ok(s.art.works.every(([n,q])=>!n&&!q));
  assert.equal(s.art.active,false);assert.equal(s.stage,'gathering');
 }
});
test('a brush is linked to one seat, requires aim, stops on turning away, and awards inventory only once',()=>{
 const r=artClass(),p=r.player,id=p.seatId;
 const start=r.snapshot();assert.equal(start.art.serial,0);
 assert.equal(start.drawer.slots.filter(s=>s.action!=null).length,0);
 assert.equal(r.artInput('take',id+1,0),false);
 assert.equal(r.artInput('paint',id,0),false);
 const intent=interactionIntent(start,{kind:'art-paper',id},'E');
 assert.equal(intent.method,'artInput');assert.deepEqual(intent.args,['take',id,0]);
 assert.equal(r.artInput(...intent.args),true);
 assert.equal(r.setDrawerOpen(true),false);assert.equal(r.artInput('paint',id,0),true);
 r.step(1);r.setLook(p.seatYaw+1.2,.48);r.step(.3);
 const paused=r.snapshot().art;
 assert.equal(paused.using,false);assert.ok(Math.abs(paused.progress-.25)<.01);
 assert.equal(r.artInput('paint',id,0),false);
 r.setLook(p.seatYaw,.48);r.step(.5);assert.equal(r.snapshot().art.progress,paused.progress);
 assert.equal(r.artInput('paint',id,0),true);r.step(ART_SECONDS-.95);
 const s=r.snapshot(),subject=artSubject(s.seed,id,0);
 assert.equal(s.art.finished,subject);assert.equal(s.art.serial,1);
 assert.deepEqual(s.art.works[id],[0,48]);assert.equal(s.score,0);
 assert.equal(s.drawer.slots[0].action,subject);assert.equal(s.drawer.drawnSlot,null);
 assert.equal(r.artInput('paint',id,1),false);
 assert.equal(r.artInput('put'),true);assert.equal(r.artInput('take',id,0),false);
 assert.equal(r.setDrawerOpen(true),true);assert.equal(r.takeSlot(0),true);
 assert.equal(r.snapshot().drawer.drawnSlot,0);assert.equal(r.snapshot().score,0);
});
test('three completed pictures fill the desk, block a fourth and never overwrite stock',()=>{
 const r=artClass(),id=r.player.seatId;
 for(let n=0;n<3;n++){
  assert.ok(r.artInput('take',id,n));assert.ok(r.artInput('paint',id,n));
  r.step(ART_SECONDS+.1);assert.equal(r.snapshot().art.serial,n+1);r.artInput('put');
 }
 const s=r.snapshot();assert.equal(s.art.full,true);
 assert.equal(r.artInput('take',id,3),false);assert.equal(interactionIntent(s,{kind:'art-paper',id},'E'),null);
 assert.deepEqual(s.drawer.slots.map(slot=>slot.action),[0,1,2].map(n=>artSubject(r.seed,id,n)));
 r.reset(77);assert.ok(r.snapshot().art.works.every(([n,q])=>!n&&!q));
});
test('two network pupils see the same progress, cannot use another desk, and disconnect stops strokes',()=>{
 const room=new CampusRoom({code:'772871',map:'art',seed:73});
 const host=room.join({rolePreference:'teacher'}),a=room.join({name:'A'}),b=room.join({name:'B'});
 room.begin(host);const sim=room.sim;sim.stage='class';sim._seatingRoutes.clear();
 const tick=n=>{for(let i=0;i<n;i++)room.tick(1/60);};
 for(const m of [a,b]){
  const p=m.context.player,seat=sim.seats[p.id];
  Object.assign(p,{x:seat.x,z:seat.z,seatId:seat.id,yaw:seat.yaw,pitch:.48,seated:true});sim._switchDeskStock(p,false,seat.id);
 }
 const id=a.context.player.seatId,cmd=(m,...args)=>room.command(m,'artInput',args);
 assert.throws(()=>cmd(a,'paint',id,-1));
 assert.equal(cmd(b,'take',id,0),false);assert.equal(cmd(a,'take',id,0),true);
 assert.equal(cmd(a,'paint',id,0),true);tick(90);
 const view=m=>room.snapshot(m).art;
 assert.equal(view(a).using,true);assert.equal(view(b).active,false);assert.deepEqual(view(a).works[id],view(b).works[id]);
 assert.ok(view(b).works[id][1]>0);tick(156);
 assert.equal(view(a).serial,1);assert.ok(view(a).finished);assert.equal(view(b).finished,null);
 assert.equal(room.snapshot(a).score,0);
 assert.equal(cmd(a,'put'),true);assert.equal(cmd(a,'take',id,0),false);
 assert.equal(cmd(a,'take',id,1),true);assert.equal(cmd(a,'paint',id,1),true);tick(20);
 const old=view(b).works[id];room.disconnect(a);tick(30);
 assert.deepEqual(view(b).works[id],old);
});
test('role hints cover all playable maps and keep private data off teacher and spectator prompts',()=>{
 const names=new Set();
 for(const map of CAMPUS_MAPS.filter(m=>m!=='pool')){
  const s={map,stage:'class',player:{},teacher:{},art:{finished:'burger'}};
  const pupil=courseInfo(s),teacher=courseInfo({...s,role:'teacher'});names.add(pupil.location);
  assert.ok(pupil.location.startsWith(campusFloor(map)?campusFloor(map)+'F':'G 层'));
  assert.notEqual(teacher.intro,pupil.intro);assert.equal(teacher.task,'');
 }
 assert.equal(names.size,13);
 const state={map:'exam',stage:'class',player:{seated:true},exam:{answered:5,copies:1,hints:[{},{}]}};
 assert.match(courseInfo(state).task,/已答 2 .*灵感 2 .*可抄 1/);
 assert.equal(useVerb({player:{},art:{active:true}}),'上色');
 assert.equal(useVerb({player:{broomHook:0},cleanup:{}}),'清扫');
 assert.equal(useVerb({player:{},selected:'bananaPeel',drawer:{drawnSlot:0}}),'扔蕉皮');
});

test('art entry uses the ordinary board-side door and solo classmates work without scoring for the player',()=>{
 const doors=map=>{const r=createSoloRound({map,seed:73});r.start({gathering:true});
  assert.ok(r.layout.frontDoorClosed&&r.layout.rearDoorClosed);assert.ok(r.startBell());r.step(.7);
  return [r.layout.frontDoorClosed,r.layout.rearDoorClosed];};
 assert.deepEqual(doors('art'),doors('classroom'));assert.equal(doors('art').filter(Boolean).length,1);
 const r=artClass();
 r.step(3);assert.ok(r.students.some(p=>!p.isPlayer&&p._painting));
 r.step(5);const s=r.snapshot();
 assert.equal(s.score,0);assert.equal(s.art.serial,0);assert.ok(s.art.works.some(([n])=>n>0));
});
