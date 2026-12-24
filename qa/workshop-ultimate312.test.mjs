import test from 'node:test';
import assert from 'node:assert/strict';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {TeacherRound} from '../dist/teacher-rules.js';
import {CampusRoom} from '../server/room-simulation.js';
import {NetworkRound} from '../dist/network-client.js';

const ultimates=events=>events.filter(e=>e.type==='workshop-ultimate');
function lesson(kit){
  const Round=kit==='teacher'?TeacherRound:ClassroomRound;
  const r=new Round({workshop:'curse',seed:73,target:10000});
  r.start();
  r._advanceStudents=()=>{};
  r._advanceTeacher=()=>{};
  r._perceive=()=>{};
  if(kit!=='teacher')Object.assign(r.player,{character:kit,_energy:100,seated:false,seatId:null,x:2.5,z:-4,yaw:0});
  r.step(.25);
  return r;
}

for(const kit of ['teacher','boy','glasses','ponytail','girl']){
  test(kit+' emits one private close-up on activation, never on subsequent hits',()=>{
    const r=lesson(kit);
    assert.equal(r.castWorkshop(3),true);
    assert.deepEqual(ultimates(r.drainEvents()),[
      {type:'workshop-ultimate',kit,at:r.elapsed,recipientId:r.player.id}
    ]);
    assert.equal(r.castWorkshop(3),false);
    r.step(6.2); // Includes the fifth echo and three teacher domain pulses.
    if(kit==='girl')assert.equal(r.player._echo,null);
    assert.deepEqual(ultimates(r.drainEvents()),[]);
  });
}

test('ordinary skills, insufficient energy and a blocked rush produce no close-up',()=>{
  const r=lesson('glasses');
  for(const slot of [0,1,2])assert.equal(r.castWorkshop(slot),true);
  r.player._energy=99;
  assert.equal(r.castWorkshop(3),false);
  Object.assign(r.player,{character:'boy',seated:true,_energy:100});
  assert.equal(r.castWorkshop(3),false);
  assert.deepEqual(ultimates(r.drainEvents()),[]);
});

test('interrupting echo does not replay its cue or suppress the next successful cast',()=>{
  const r=lesson('girl');
  assert.equal(r.castWorkshop(3),true);
  assert.equal(ultimates(r.drainEvents()).length,1);
  r.step(.3);
  assert.equal(r._stun(r.player,1),true);
  r.player._energy=100;
  assert.equal(r.castWorkshop(3),false);
  r.step(1.6);
  assert.deepEqual(ultimates(r.drainEvents()),[]);
  assert.equal(r.castWorkshop(3),true);
  assert.deepEqual(ultimates(r.drainEvents()).map(e=>e.at),[r.elapsed]);
});

test('a solo AI ultimate targets the teacher, never the student at the controls',()=>{
  const r=lesson('boy');
  Object.assign(r.teacher,{x:2.5,z:-5.5,yaw:0,intent:'catch',targetId:r.player.id,stamina:100});
  r._workshop.aiAt=0;
  r.step(1/60);
  const events=ultimates(r.drainEvents());
  assert.equal(events.length,1);
  assert.equal(events[0].kit,'teacher');
  assert.equal(events[0].recipientId,-1);
  assert.notEqual(events[0].recipientId,r.player.id);
});

test('same-tick casts stay private to each caster and duplicate packets cannot replay them',()=>{
  const room=new CampusRoom({code:'654321',seed:73,settings:{duration:360,target:1000,workshop:'curse'}});
  const host=room.join({rolePreference:'teacher'}),student=room.join({character:'glasses'}),peer=room.join({character:'boy'});
  assert.equal(room.command(host,'startBell',[]),true);
  for(let i=0;i<300;i++)room.tick(.1);
  assert.equal(room.sim.stage,'class');
  // Feed snapshots directly to the real receiver without starting a network stream.
  class Client extends NetworkRound { _listen(){} }
  const state=room.snapshot(student);
  const client=new Client({result:{state,room:state.room}});
  clearInterval(client._timer);
  client.drainEvents();
  assert.equal(room.command(host,'castWorkshop',[3]),true);
  student.context.player._energy=100;
  assert.equal(room.command(student,'castWorkshop',[3]),true);
  room.tick(.1);
  assert.deepEqual(ultimates(room.snapshot(host).events).map(e=>e.kit),['teacher']);
  assert.deepEqual(ultimates(room.snapshot(peer).events),[]);
  const packet=room.snapshot(student);
  client._receiveState(packet);
  client._receiveState(packet);
  assert.deepEqual(ultimates(client.drainEvents()).map(e=>e.kit),['glasses']);
  assert.deepEqual(ultimates(room.snapshot(student).events),[]);
});
