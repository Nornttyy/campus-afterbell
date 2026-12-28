import test from 'node:test';
import assert from 'node:assert/strict';
import {SoloStudentRound} from '../dist/solo-round.js';
import {canSee} from '../dist/classroom-rules.js';
import {CLASSROOM,createLayoutContext,createSeatLayout,blocked,studyStops,studyWalk,actorFloorHeight,boardForMap,updateLayoutDoors} from '../dist/classroom-layout.js';

const plans={classroom:4,night:4,computer:3,tiered:3,exam:4,cleanup:1};
for(const [map,count] of Object.entries(plans)){
 test(map+': a patrol is routed through this room, with physical cover and no secret target',()=>{
  for(let index=0;index<count;index++){
   const seed=72+index,seats=createSeatLayout(seed,null,map),layout=createLayoutContext(seats);
   const stops=studyStops(layout),label=map+' '+seats[0].pattern;
   assert.equal(stops.length,2,label);
   assert.ok(stops[0].z<stops[1].z);
   let start=boardForMap(map);
   for(const end of [...stops,boardForMap(map)]){
    const path=studyWalk(start,end,layout);
    assert.ok(path.length,label);
    for(const q of path)assert.ok(!blocked(q.x,q.z,.23,layout));
    assert.ok(Math.hypot(path.at(-1).x-end.x,path.at(-1).z-end.z)<.01);
    start=end;
   }
   const s=seats[0],eye={id:-1,yaw:s.yaw,tierPlan:s.tierPlan,x:s.deskX-1.05*Math.sin(s.yaw),z:s.deskZ-1.05*Math.cos(s.yaw)};
   const pupil={id:9,x:s.deskX,z:s.deskZ,crouched:true,tierPlan:s.tierPlan};
   assert.equal(canSee(eye,pupil,[],layout),false,label+' under a desk');
   Object.assign(pupil,{x:s.x,z:s.z});
   assert.equal(canSee(eye,pupil,[],layout),true,label+' at the open side');
  }
 });
}
test('a quiet lesson reaches both banks then the board without a student action or an automatic identification',()=>{
 const r=new SoloStudentRound({seed:74,map:'classroom'});
 r.start();
 const visited=new Set();let back=false;
 for(let i=0;i<500;i++){
  r.step(.1);
  const p=r._plan,t=r.teacher;
  if(p.intent==='inspect'){
   assert.equal(p.targetId,null);
   if(p.arrivedAt!=null)visited.add(p.checkpointId);
  }
  if(t.phase==='board'&&visited.size===2)back=true;
  assert.ok(!blocked(t.x,t.z,.22,r.layout));
  assert.equal([...r._memory.values()].some(m=>m.confirmed),false);
 }
 assert.equal(visited.size,2);assert.ok(back);
 const old=r.layout.studyNavigation;
 updateLayoutDoors(r.layout,{rearDoorClosed:!r.layout.rearDoorClosed});
 studyWalk(r.board,studyStops(r.layout)[0],r.layout);
 assert.notEqual(r.layout.studyNavigation,old);
 r.reset(73);
 assert.equal(r.layout.studyNavigation,undefined);
 assert.deepEqual(r._inspectionVisits,{});
});
test('raised floors, the divider between terminals and empty seats affect the actual round',()=>{
 const r=new SoloStudentRound({seed:72,map:'tiered'});r.start();
 const high=studyStops(r.layout).at(-1);
 assert.ok(actorFloorHeight({...high,tierPlan:r.layout.tierPlan},r.map)>.5);
 const vacant=r.books.filter(b=>!r.students.some(a=>a.seatId===b.id));
 assert.ok(vacant.length);assert.ok(vacant.every(b=>!b.raised&&b.amount===0));
 const lab=new SoloStudentRound({seed:72,map:'computer'});
 const s=lab.seats[0],a={id:1,x:s.deskX,z:s.deskZ,seated:true,yaw:Math.PI/2};
 assert.equal(canSee(a,{...a,x:a.x+1.234},[],lab.layout),false);
});
test('blackout cross-tables and lab pairs are centred, with room between both chair backs',()=>{
 const mid=(CLASSROOM.minX+CLASSROOM.maxX)/2;
 for(const [map,seed] of [['night',74],['computer',72]]){
  const seats=createSeatLayout(seed,null,map);
  for(const a of seats)assert.ok(seats.some(b=>Math.abs(a.deskX+b.deskX-2*mid)<1e-6&&a.deskZ===b.deskZ));
  if(map==='night'){
   const ctx=createLayoutContext(seats);
   for(const back of ctx.chairBacks.slice(0,24))assert.ok(back.maxX<mid-.89||back.minX>mid+.89);
  }
 }
});
