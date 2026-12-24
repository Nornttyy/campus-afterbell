import test from 'node:test';
import assert from 'node:assert/strict';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {CampusRoom} from '../server/room-simulation.js';
import {blocked} from '../dist/classroom-layout.js';

function scene(character='boy',workshop='curse'){
  const r=new ClassroomRound({seed:73,target:10000,workshop});
  r.start();
  r._advanceTeacher=()=>{};
  r._perceive=()=>{};
  const p=r.player,s=r.seats[0];
  Object.assign(p,{character,x:s.deskX,z:s.deskZ-.70,seated:false,seatId:null,yaw:0,_energy:100});
  for(const actor of r.students)if(actor!==p)actor.visible=false;
  return {r,p,s};
}
test('ordinary jumps stop at desks in both modes, but the boosted jump clears a whole desk',()=>{
  for(const [mode,boost] of [[null,false],['curse',false],['curse',true]]){
    const {r,p,s}=scene('boy',mode);
    if(boost)assert.equal(r.castWorkshop(0),true);
    assert.equal(r.setMovement(0,1),true);
    assert.equal(r.jump(),true);
    r.step(.4);
    if(boost){
      assert.equal(r.snapshot().player._vault,true);
      assert.ok(p.jumpHeight>1.2&&Math.abs(p.z-s.deskZ)<.1);
    }else assert.ok(p.z<s.deskZ-.60);
    r.step(.6);
    assert.equal(p._vault,undefined);
    assert.equal(p.jumpHeight,undefined);
    assert.ok(boost?p.z>s.deskZ+.61:p.z<s.deskZ-.60);
    assert.equal(blocked(p.x,p.z,.18,r.layout),false);
  }
});
test('a stopped vault stays on the desktop across expiry, then walks off and lands',()=>{
  const {r,p,s}=scene();
  r.castWorkshop(0);r.setMovement(0,1);r.jump();r.step(.4);
  r.setMovement(0,0);r.step(5);
  assert.ok(p._haste<=r.elapsed);
  assert.equal(p.jumpHeight,.875);
  assert.equal(p.jumpSpeed,0);
  assert.equal(r.jump(),false);
  r.setMovement(0,1);r.step(.5);
  assert.ok(p.z>s.deskZ+.61&&p.jumpHeight>0&&p.jumpHeight<.875);
  r.step(.3);
  assert.equal(p.jumpHeight,undefined);
});
function shot(r,p){
  p.x=p.z=0;
  const c={id:1,x:0,y:1.27,z:-2,vz:28.8,vy:0,vx:0,age:0,throwerId:-1};
  r.chalks.push(c);
  r._advanceChalk(.1);
  return c;
}
test('shield catches a fast chalk at its visible surface, suspends and drops it without stunning',()=>{
  const {r,p}=scene('glasses');
  assert.equal(r.castWorkshop(0),true);
  const c=shot(r,p),first={x:c.x,y:c.y,z:c.z};
  assert.ok(c.z<-.7&&c.z>-.79);
  assert.ok(r.snapshot().chalks[0].suspended>0);
  assert.equal(r.castWorkshop(0),true);
  p.z=c.z;
  r._advanceChalk(.3);
  assert.deepEqual({x:c.x,y:c.y,z:c.z},first);
  r._advanceChalk(.3);
  assert.ok(c.y<first.y&&c.y>0);
  assert.equal(c.z,first.z);
  r._advanceChalk(.4);
  assert.equal(r.chalks.length,0);
  assert.equal(p.captivity,'free');
  assert.ok(!r.drainEvents().some(e=>e.type==='stunned'||e.type==='chalk-hit'));
});
test('a normal chalk strike retains its effect without a shield',()=>{
  for(const mode of [null,'curse']){
    const {r,p}=scene('glasses',mode);
    shot(r,p);
    assert.equal(r.chalks.length,0);
    assert.equal(p.captivity,'stunned');
  }
});

test('host and student snapshots agree on the boosted flight, desktop support and landing',()=>{
  const r=new CampusRoom({code:'666555',seed:73,settings:{duration:360,target:1000,workshop:'curse'}});
  const host=r.join({rolePreference:'teacher'}),student=r.join({character:'boy'});
  r.command(host,'startBell');
  for(let i=0;i<300;i++)r.tick(.1);
  const s=r.sim.seats[0];
  Object.assign(student.context.player,{x:s.deskX,z:s.deskZ-.70,seated:false,seatId:null,yaw:0,_energy:100});
  assert.equal(r.command(student,'castWorkshop',[0]),true);
  assert.equal(r.command(student,'jump'),true);
  assert.equal(r.command(student,'setMovement',[0,1]),true);
  for(let i=1;i<=10;i++){
    r.tick(.1);
    const p=r.snapshot(student).player;
    const seen=r.snapshot(host).students.find(a=>a.id===student.studentId);
    assert.equal(seen._vault,p._vault);
    assert.equal(seen.jumpHeight,p.jumpHeight);
    if(i===4)assert.ok(p._vault&&p.jumpHeight>1.2);
    if(i===6)assert.equal(p.jumpHeight,.875);
    if(i===10)assert.ok(!p._vault&&p.jumpHeight==null&&p.z>s.deskZ+.61);
  }
});
