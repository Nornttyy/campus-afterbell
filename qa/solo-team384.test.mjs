import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound,switchSoloRole} from '../dist/solo-round.js';
import {LIFT,postApproach} from '../dist/classroom-layout.js';
import {OPEN_CAMPUS_MAPS} from '../dist/campus-destinations.js';
import {visibleClassmates} from '../dist/player-names119.js';

const quiet=(map,soloTeammates=1,seed=106)=>{
 const r=createSoloRound({map,seed,soloTeammates});
 r.start();
 // Isolate the students without disabling their activity, routes or scoring.
 r._advanceTeacher=()=>{};r._perceive=()=>{};
 Object.assign(r.teacher,{x:21,z:-40});
 return r;
};
function bind(r,pupil,post=r.posts[0]){
 Object.assign(pupil,{seated:false,seatId:null,captivity:'carried'});
 Object.assign(r.teacher,{carriedId:pupil.id,...postApproach(post,r.map,1.04)});
 assert.ok(r._bind(post.id));
 Object.assign(r.teacher,{x:21,z:-40});
}
test('all open maps retain their roster at every solo team size, including a lone student',()=>{
 for(const map of OPEN_CAMPUS_MAPS){
  const alone=createSoloRound({map,seed:106});
  assert.equal(alone.snapshot().teamSize,1);
  for(const n of [1,2,3,4]){
   const r=quiet(map,n),s=r.snapshot();
   assert.equal(s.teamSize,n+1,map);
   assert.equal(s.students.length,alone.students.length);
   assert.equal(s.leaderboard.length,n+1);
   assert.equal(visibleClassmates(s).size,n);
   assert.ok(!visibleClassmates(s).has(r.player.id));
   for(const a of r.students.filter(a=>!a.isPlayer))assert.equal(a.isTeammate,r._team.has(a.id));
   if(map==='playground')assert.equal(s.posts.length,n+1);
  }
 }
 for(const bad of [-1,5,Infinity,1.1,'2',null])assert.equal(createSoloRound({soloTeammates:bad}).snapshot().teamSize,1);
});
test('teammates survive travel, role changes and the next round without revealing student targets to teachers',()=>{
 const r=createSoloRound({seed:106,soloTeammates:2});r.start({gathering:true});
 const t=switchSoloRole(r,'teacher');
 assert.equal(t.snapshot().teamSize,5);assert.equal(visibleClassmates(t.snapshot()).size,0);
 const s=switchSoloRole(t,'student');
 Object.assign(s.player,{x:LIFT.x,z:LIFT.z});
 assert.ok(s.travelFloor('bus'));
 s.step(s.elevator.remaining+.01);
 assert.equal(s.map,'bus');assert.equal(s.snapshot().teamSize,3);
 s._finish('won','mischief');s.returnToGathering();
 assert.equal(s.stage,'gathering');assert.equal(s.snapshot().teamSize,3);
 assert.equal(s.score,0);assert.equal(s.snapshot().caughtCount,0);
});
test('solo teammates earn real awards by using real inventory, with no score for the idle player',()=>{
 for(const map of ['classroom','hotpot','bus','cleanup']){
  const r=quiet(map,2);
  const events=[];
  for(let i=0;i<650;i++){r.step(.1);events.push(...r.drainEvents());}
  const awards=events.filter(e=>e.type==='complete'&&e.points>0);
  assert.ok(awards.length,map);
  assert.ok(awards.every(e=>r.students[e.studentId]?.isTeammate));
  assert.equal(r.player._earnedPoints,0);
  assert.ok(Math.abs(r.score-r.snapshot().leaderboard.reduce((n,a)=>n+a.points,0))<1e-5);
  if(map==='hotpot'){
   assert.ok(events.some(e=>e.action==='hotpotPlate'));
   assert.ok(awards.some(e=>e.action==='hotpotBite'));
  }
 }
});
test('student can rescue the selected teammate and the last capture remains decisive',()=>{
 const r=quiet('classroom'),a=r.students.find(a=>a.isTeammate);
 bind(r,a);
 const post=r.posts[0];
 Object.assign(r.player,postApproach(post,r.map,1.1),{seated:false,seatId:null,pitch:0});
 r.player.yaw=Math.atan2(a.x-r.player.x,a.z-r.player.z);
 assert.equal(r.setRescue(a.id),true);
 r.step(1.9);assert.equal(a.captivity,'bound');
 r.step(.1);assert.equal(a.captivity,'free');assert.equal(r.snapshot().caughtCount,0);
 bind(r,a);bind(r,r.player,r.posts[1]);r.step(.1);
 assert.equal(r.resultReason,'all-caught');assert.equal(r.status,'lost');
});
test('a bound player can be rescued on the bus upper deck by a teammate from downstairs',()=>{
 const r=quiet('bus'),a=r.students.find(a=>a.isTeammate),post=r.posts.find(p=>p.busDeck===1);
 assert.equal(a.busDeck,0);bind(r,r.player,post);
 let reachedDeck=false;
 for(let i=0;i<300&&r.player.captivity==='bound';i++){
  r.step(.1);if(a.busDeck===1)reachedDeck=true;
 }
 assert.ok(reachedDeck);assert.equal(r.player.captivity,'free');
 assert.equal(r.snapshot().caughtCount,0);
 for(let i=0;i<300&&!a.seated;i++)r.step(.1);
 assert.equal(a.busDeck,0);assert.ok(a.seated);
});
test('leaving a pot to rescue a teammate returns only the interrupted cooked serving, without scoring',()=>{
 const r=quiet('hotpot'),helper=r.students.find(s=>s.isTeammate);
 const pot=r.hotpots[r.seats[helper.seatId].tableId],drawer=helper._slots;
 pot.pieces.push({id:pot.nextPiece++,dish:'beef',readyAt:0});
 helper._decisionAt=0;r.step(.05);
 assert.equal(helper._heldSource.pieceId,0);
 assert.equal(pot.pieces.length,0);
 bind(r,r.player);r.player._boundAt=r.elapsed-4;r.step(.05);
 assert.equal(helper._rescueTarget,r.player.id);assert.equal(helper._heldSource,null);
 assert.equal(helper._slots,drawer);assert.equal(helper._earnedPoints,0);
 assert.equal(pot.pieces.length,1);
 assert.equal(pot.pieces[0].dish,'beef');assert.equal(pot.pieces[0].id,0);
 r.step(.25);assert.equal(pot.pieces.length,1);
});

for(const map of ['hotpot','bus'])test(map+' rescuer keeps a replacement seat when the original is occupied on a second trip',()=>{
 const r=quiet(map,2),[a,b]=r.students.filter(s=>s.isTeammate),home=a.seatId;
 r._placeAtClassSeat(r.player,r.seats[home]);
 a.seated=false;a.seatId=null;
 const seat=r._availableReturnSeat(a,home);
 assert.ok(seat&&seat.id!==home);
 a._targetSeatId=seat.id;
 r._placeAtClassSeat(a,seat);
 bind(r,b);b._boundAt=-4;
 for(let i=0;i<300&&b.captivity==='bound';i++)r.step(.1);
 assert.equal(b.captivity,'free');
 assert.equal(a._targetSeatId,seat.id);
 const goal=r._seatApproach(seat);
 assert.ok(a._returnRoute.length);
 const last=a._returnRoute.at(-1);
 assert.ok(Math.hypot(last.x-goal.x,last.z-goal.z)<.01);
 for(let i=0;i<300&&!a.seated;i++)r.step(.1);
 assert.equal(a.seatId,seat.id);
});
