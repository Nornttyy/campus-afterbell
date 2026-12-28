import test from 'node:test';
import assert from 'node:assert/strict';
import {ClassroomRound} from '../dist/classroom-rules.js';
function lost(map='classroom'){
  const r=new ClassroomRound({seed:74,map});r.start();
  for(const a of r.students)if(a!==r.player)a._decisionAt=Infinity;
  const p=r.player,t=r.teacher;
  Object.assign(t,{x:9.45,z:-3.5,yaw:0,intent:'scan',phase:'watching',warning:false});
  Object.assign(p,{x:9.45,z:.5,yaw:0,action:'drink',seated:false,_drawnSlot:0});
  r._perceive(3.1);
  const m=r._memory.get(p.id);assert.ok(m.confirmed);
  Object.assign(p,{x:.275,z:1.6,action:'pen',_drawnSlot:null});
  assert.equal(r._canSee(t,p,[]),false);
  return {r,p,t,m};
}
test('a hidden pupil cannot keep a confirmed chase pinned to an empty corridor',()=>{
 for(const map of ['classroom','night','computer','tiered','exam']){
  const {r,p,t,m}=lost(map);
  r.step(3);assert.equal(t.intent,'catch');assert.equal(m.x,9.45);
  r.step(4);
  assert.notEqual(t.intent,'catch',map);assert.ok(m.confirmed);assert.equal(t.targetId,null);
  assert.ok(Math.hypot(t.x-m.x,t.z-m.z)>1,map);
  assert.equal(p.captivity,'free');assert.ok(!r.drainEvents().some(e=>e.type==='chalk'));
 }
});
test('after checking the last sighting, another public clue brings the teacher back',()=>{
 for(const cue of ['see','hear']){
  const {r,p,t,m}=lost();
  r.step(7);assert.notEqual(t.intent,'catch');assert.ok(m.confirmed);
  Object.assign(t,{x:9.45,z:-3.5,yaw:0,warning:false});
  if(cue==='see'){Object.assign(p,{x:9.45,z:2.5});r._perceive(.1)}
  else r._hear(p,1);
  r._think();
  assert.equal(t.intent,'catch');assert.equal(t.targetId,p.id);
  assert.equal(m.x,p.x);assert.equal(m.z,p.z);
 }
});
