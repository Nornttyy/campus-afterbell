import test from 'node:test';
import assert from 'node:assert/strict';
import {TeacherRound} from '../dist/teacher-rules.js';
import {CampusRoom} from '../server/room-simulation.js';
import {clearWallSegment} from '../dist/classroom-layout.js';

function bindFirst(round,student){
  const post=round.posts[0],pose={x:post.x,z:post.z+1.4,yaw:Math.PI,pitch:0};
  Object.assign(round.player,pose);
  Object.assign(round.teacher,pose,{carriedId:student.id});
  Object.assign(student,{visible:true,seated:false,seatId:null,captivity:'carried'});
  assert.equal(round.bindStudent(post.id,student.id),true);
}
function fixture(){
  const r=new TeacherRound({map:'classroom',seed:73});
  r.start();
  const [bound,other]=r.students;
  bindFirst(r,bound);
  return {r,bound,other};
}
function stunBeside(r,bound,other){
  Object.assign(other,{x:bound.x-.57,z:bound.z+.08,visible:true,seated:false,seatId:null});
  assert.ok(r._stun(other));
  return Math.atan2(other.x-r.player.x,other.z-r.player.z);
}

test('a level glance at the post works, but looking up, down at the floor or off to one side cannot release',()=>{
  const {r,bound}=fixture();
  assert.equal(r.snapshot().releaseStudent,bound.id);
  for(const [yaw,pitch] of [[Math.PI,-.65],[Math.PI,1.28],[Math.PI-.48,0],[Math.PI-.48,.4]]){
    r.setLook(yaw,pitch);
    assert.equal(r.snapshot().releaseStudent,null);
    assert.equal(r.releaseBoundStudent(bound.id),false);
    assert.equal(bound.captivity,'bound');
  }
  r.setLook(Math.PI,.45);
  assert.equal(r.snapshot().releaseStudent,bound.id);
  assert.equal(r.releaseBoundStudent(bound.id),true);
});

test('the stunned pupil under the crosshair keeps the grab action next to an occupied post',()=>{
  const {r,bound,other}=fixture();
  const yaw=stunBeside(r,bound,other);
  r.setLook(yaw,.25);
  const s=r.snapshot();
  assert.deepEqual(s.teacherAim,{id:other.id,grabReady:true});
  assert.equal(s.releaseStudent,null);
  assert.equal(r.releaseBoundStudent(bound.id),false);
  assert.equal(r.grabStudent(other.id),true);
  assert.equal(bound.captivity,'bound');
});

test('neither the direct nor level release ray bypasses smoke, a wall or a nearer pupil',()=>{
  const {r,bound,other}=fixture();
  const blocked=()=>{
    for(const pitch of [0,.45]){
      r.setLook(r.player.yaw,pitch);
      assert.equal(r.snapshot().releaseStudent,null);
      assert.equal(r.releaseBoundStudent(bound.id),false);
    }
  };
  r.smokes.push({x:bound.x,z:bound.z+.5,density:1,radius:.25,remaining:2});
  blocked();
  r.smokes.length=0;
  Object.assign(other,{visible:true,x:bound.x,z:bound.z+.54,seated:false,seatId:null});
  blocked();
  other.visible=false;
  assert.equal(r.snapshot().releaseStudent,bound.id);
  Object.assign(r.player,{x:7.9,z:0,yaw:-Math.PI/2});
  Object.assign(bound,{x:6.7,z:0});
  assert.equal(clearWallSegment(r.player,bound,r.layout),false);
  blocked();
});

test('the room host rechecks aim after a delayed release command and keeps the student rescue path separate',()=>{
  const room=new CampusRoom({code:'384384',seed:73});
  const teacher=room.join({rolePreference:'teacher'}),a=room.join({}),b=room.join({});
  room.begin(teacher);
  for(let i=0;i<301;i++)room.tick(.1);
  const r=room.sim,bound=a.context.player,other=b.context.player;
  bindFirst(r,bound);
  assert.equal(room.snapshot(teacher).releaseStudent,bound.id);
  Object.assign(other,{x:bound.x,z:bound.z+.8,yaw:Math.PI,pitch:0,seated:false,seatId:null});
  assert.equal(room.snapshot(b).rescueAim,bound.id);
  const yaw=stunBeside(r,bound,other);
  room.command(teacher,'setLook',[yaw,.25]);
  const s=room.snapshot(teacher);
  assert.equal(s.releaseStudent,null);
  assert.deepEqual(s.teacherAim,{id:other.id,grabReady:true});
  assert.equal(room.command(teacher,'releaseBoundStudent',[bound.id]),false);
  assert.equal(room.command(teacher,'grabStudent',[other.id]),true);
  assert.equal(room.snapshot(a).player.captivity,'bound');
  assert.equal(room.snapshot(b).player.captivity,'carried');
});
