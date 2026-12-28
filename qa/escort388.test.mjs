import test from 'node:test';
import assert from 'node:assert/strict';
import {ClassroomRound,AI_WALK_SPEEDS} from '../dist/classroom-rules.js';
import {blocked,postApproach,updateLayoutDoors} from '../dist/classroom-layout.js';

function grabAt(map,spot,seed=74){
 const r=new ClassroomRound({seed,map});r.start();
 const p=typeof spot==='number'?postApproach(r.posts[spot],map,1.2):spot;
 assert.ok(!blocked(p.x,p.z,.2,r.layout,p.busDeck));
 Object.assign(r.teacher,p);Object.assign(r.player,p,{seatId:null,seated:false});
 assert.ok(r._stun(r.player)&&r._grab(r.player));
 assert.equal(r.snapshot().caughtCount,0);return r;
}
function follow(r){
 const t=r.teacher,dt=.05;
 for(let i=0;i<500&&t.carriedId!=null;i++){
   const x=t.x,z=t.z;
   r.elapsed+=dt;r._advanceEscort(dt);r._advanceCaptivity(dt);
   assert.ok(Math.hypot(x-t.x,z-t.z)<=AI_WALK_SPEEDS.teacherEscort*dt+1e-6);
   assert.ok(!blocked(t.x,t.z,.2,r.layout,t.busDeck));
 }
 assert.equal(r.player.captivity,'bound');
 assert.equal(r.drainEvents().filter(e=>e.type==='correct-capture').length,1);
 return r.posts.find(p=>p.id===r.player.postId);
}
test('an empty post in reach is usable at the back of class and on both decks',()=>{
 for(const [map,id] of [['classroom',6],['bus',7],['bus',3]]){
  const r=grabAt(map,id),t=r.teacher,{x,z}=t;
  assert.equal(follow(r).id,id);assert.equal(t.x,x);assert.equal(t.z,z);
 }
});
test('a nearby post on the other side of the hallway wall still requires walking through an open door',()=>{
 const r=grabAt('classroom',{x:8.02,z:-6.8});
 assert.ok(!r._clearWallSegment(r.teacher,r.posts[1]));
 r._advanceEscort(.01);assert.ok(r._escortRoute?.length);
 follow(r);assert.ok(r.teacher.x<7.2);
});
test('a taken destination is skipped, even when occupied after escort began',()=>{
 const r=grabAt('classroom',{x:0,z:0});
 r._advanceEscort(.04);
 const taken=r._escortPost,other=r.students.find(s=>s.id!==r.player.id);
 Object.assign(other,{captivity:'bound',caught:true,postId:taken.id});
 assert.notEqual(follow(r).id,taken.id);assert.equal(other.postId,taken.id);
});
test('the bus uses stairs when all four lower posts are occupied',()=>{
 const r=grabAt('bus',7);
 const other=r.students.filter(s=>s.id!==r.player.id);
 for(const p of r.posts.filter(p=>!p.busDeck))Object.assign(other.pop(),{captivity:'bound',caught:true,postId:p.id});
 assert.equal(follow(r).busDeck,1);assert.equal(r.teacher.busDeck,1);assert.equal(r.player.busDeck,1);
});
test('closed classroom doors do not cause remote binding or a search every tick, opening the door resumes escort',()=>{
 const r=grabAt('classroom',{x:9.1,z:-6.8});
 updateLayoutDoors(r.layout,{frontDoorClosed:true,rearDoorClosed:true});
 const plan=r._planEscort.bind(r);let searches=0;
 r._planEscort=(...args)=>{if(!args.length)searches++;return plan(...args)};
 for(let i=0;i<12;i++){r.elapsed+=.02;r._advanceEscort(.02)}
 assert.equal(searches,1);assert.equal(r.player.captivity,'carried');
 updateLayoutDoors(r.layout,{rearDoorClosed:false});follow(r);
});
test('a tiered bank corner has a usable exit with the normal escort footprint',()=>{
 const r=grabAt('tiered',{x:-4.89,z:-1.154},75);
 follow(r);
});
