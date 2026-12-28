import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound} from '../dist/solo-round.js';
import {AI_WALK_SPEEDS,RESCUE_DURATION} from '../dist/classroom-rules.js';
import {postApproach,blocked} from '../dist/classroom-layout.js';

function captive(map,postId,seed=106){
 const r=createSoloRound({map,seed,soloTeammates:1,target:10000});
 r.start();
 const p=r.player,a=r.students.find(s=>s.isTeammate),post=r.posts[postId];
 r._perceive=()=>{};r._advanceTeacher=()=>{};
 Object.assign(r.teacher,postApproach(post,map,1),{carriedId:p.id});
 Object.assign(p,{seated:false,lying:false,bedId:null,seatId:null,captivity:'carried'});
 assert.ok(r._bind(post.id));
 Object.assign(r.teacher,{x:20,z:-30});
 return {r,p,a,seat:r.seats[a.seatId]};
}

for(const [map,postId] of [['dorm',7],['toilet',1]])test(map+' teammate leaves through a closed door, rescues and returns to the original seat',()=>{
 const {r,p,a,seat}=captive(map,postId),dorm=map==='dorm';
 if(dorm){
   for(const id of Object.keys(r.dormDoors))r._dormDoorTargets[id]=false;
   assert.equal(a.lying,true);
 }
 const door=()=>dorm?r.dormDoors[seat.roomId]:r.toiletDoors[seat.id];
 r.step(2.95);assert.equal(door(),0);assert.ok(a.seated);
 let left=false,opened=false,rescuing=false;
 for(let i=0;i<450;i++){
   const {x,z,seated}=a;r.step(.1);
   if(!a.seated){
     if(!seated)assert.ok(Math.hypot(a.x-x,a.z-z)<=AI_WALK_SPEEDS.student*.1+1e-7);
     assert.ok(!blocked(a.x,a.z,.2,r.layout));
     assert.equal(a.bedId,null);assert.equal(a.lying,false);
     left=true;
   }
   if(door()>.9)opened=true;
   if(a.mood==='rescuing'){
     assert.ok(opened&&left);
     assert.ok(r._clearWallSegment(a,p));assert.ok(Math.hypot(a.x-p.x,a.z-p.z)<=.95);
     rescuing=true;
   }
   if(left&&a.seated)break;
 }
 assert.ok(rescuing);assert.equal(p.captivity,'free');assert.equal(a.seatId,seat.id);
 assert.equal(a.lying,dorm);
 if(!dorm){
   r.step(1);assert.equal(door(),0);
   r._setStallDoor(seat.id,true);r.step(4.95);assert.equal(door(),1);
   r.step(.1);assert.equal(r._toiletDoorTargets[seat.id],false);
 }
});

test('all washroom variants leave both the bound pupil and the approach in the aisle',()=>{
 for(const seed of [105,106,107]){
   const {r,p,seat}=captive('toilet',1,seed);
   const approach=postApproach(r.posts[1],r.map,1.09);
   assert.ok(!blocked(p.x,p.z,.2,r.layout));
   assert.ok(r._clearWallSegment(approach,p));
   assert.ok(r._walkRoute(r._seatApproach(seat),approach).length);
 }
});

test('a rescue interrupted during exit still returns the teammate without binding the door open',()=>{
 const {r,p,a,seat}=captive('toilet',0);
 r.step(3.1);assert.ok(a._leavingStall);
 r._release(p);r.step(5);
 assert.equal(a.seatId,seat.id);assert.equal(r.toiletDoors[seat.id],0);
});

test('coach rescue requires the same deck and uninterrupted time and never drives a network player',()=>{
 const {r,p,a}=captive('bus',0);
 Object.assign(a,{seated:false,seatId:null,x:p.x,z:p.z,busDeck:1-p.busDeck,_rescueTarget:p.id,_helpProgress:1});
 r._advanceRescuer(a,1/60);assert.equal(a._helpProgress,0);
 Object.assign(a,{networkHuman:true,busDeck:p.busDeck,x:p.x,z:p.z});
 assert.equal(r._advanceRescuer(a,RESCUE_DURATION),false);assert.equal(p.captivity,'bound');
 a.networkHuman=false;
 for(let i=1;i<RESCUE_DURATION*60;i++)r._advanceRescuer(a,1/60);
 assert.equal(p.captivity,'bound');
 r._advanceRescuer(a,1/60);assert.equal(p.captivity,'free');
});
