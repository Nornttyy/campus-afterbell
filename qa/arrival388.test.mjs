import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound} from '../dist/solo-round.js';
import {DOORS,CLASSROOM} from '../dist/classroom-layout.js';
import {pupilWalkSpeed} from '../dist/new-map-ai83.js';
import {NORMAL_WALK_SPEEDS} from '../dist/movement55.js';

function bell(seed){
 const r=createSoloRound({role:'teacher',map:'classroom',seed});
 r.start({gathering:true});assert.ok(r.startBell());
 return r;
}
function schedule(r){
 return [...r._seatingRoutes].map(([id,path])=>{
  const a=r.students[id];
  return [id,a._targetSeatId,a._arrivalSpeed,path];
 });
}
test('separate matches of the same desk plan vary openings and walks, but replay deterministically',()=>{
 const a=bell(73),b=bell(77);
 assert.equal(a.seats[0].pattern,b.seats[0].pattern);
 const occupied=r=>schedule(r).map(s=>s[1]).sort((x,y)=>x-y);
 assert.notDeepEqual(occupied(a),occupied(b));
 assert.deepEqual(schedule(a),schedule(bell(73)));
 assert.equal(new Set(occupied(b)).size,20);
 assert.equal(a.player._arrivalSpeed,undefined);
});
for(const seed of [72,73,74,75])test('classroom '+seed+': slower walking, separate lines through the open door, no shortcuts across occupied chairs',()=>{
 const r=bell(seed),speeds=schedule(r).map(s=>s[2]);
 assert.ok(Math.max(...speeds)<=NORMAL_WALK_SPEEDS.student);
 assert.ok(Math.min(...speeds)<1.68&&Math.min(...speeds)>1.48);
 const hall=[],door=[],entered=new Set();
 for(let j=0;j<299;j++){
  r.step(.1);
  const walking=r.students.filter(a=>a.visible&&!a.seated);
  for(const p of walking){
   if(p.x>CLASSROOM.maxX&&p.z>2.8&&p.z<3)hall.push(p.x);
   if(p.x>7.1&&p.x<7.4){
    assert.ok(Math.abs(p.z-DOORS[0].center)<.61);
    door.push(p.z);entered.add(p.id);
   }
   if(p.x>CLASSROOM.maxX)continue;
   for(const s of r.seats){
    if(s.id===p._targetSeatId)continue;
    const c=Math.cos(s.yaw),d=Math.sin(s.yaw),x=p.x-s.x,z=p.z-s.z;
    const clearance=Math.hypot(Math.max(0,Math.abs(c*x-d*z)-.29),Math.max(0,Math.abs(d*x+c*z+.06)-.335));
    assert.ok(clearance>=.19,'crossed another chair on the way to seat '+p._targetSeatId);
   }
  }
 }
 assert.equal(entered.size,20);
 assert.ok(Math.max(...hall)-Math.min(...hall)>1.5);
 assert.ok(Math.max(...door)-Math.min(...door)>.45);
 assert.equal(r.students.filter(s=>s.seated).length,20);
});
test('individual casual paces persist between decisions without consuming round randomness',()=>{
 const round={seed:73,map:'pool'};
 const speeds=Array.from({length:20},(_,id)=>pupilWalkSpeed(round,{id}));
 assert.ok(speeds.every(v=>v<1.8&&v>=1.53));
 assert.ok(new Set(speeds).size>10);
 assert.equal(pupilWalkSpeed(round,{id:3}),speeds[3]);
});
