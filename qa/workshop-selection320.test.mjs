import test from 'node:test';
import assert from 'node:assert/strict';
import {CampusRoom,RoomError} from '../server/room-simulation.js';
import {NetworkRound} from '../dist/network-client.js';
import {validCommand} from '../dist/room-validation79.js';

function fixture(workshop=true){
 const settings={duration:360,target:1000,...(workshop?{workshop:'curse'}:{})};
 const room=new CampusRoom({code:'123456',seed:73,settings});
 const host=room.join({rolePreference:'teacher'});
 const student=room.join({character:'boy'});
 const peer=room.join({character:'girl'});
 return {room,host,student,peer};
}
function choose(room,member,character,serialize=false){
 const client=Object.assign(Object.create(NetworkRound.prototype),{_connected:true,_queued:[]});
 assert.ok(client.setPreference(undefined,character));
 const c=client._queued[0];
 assert.ok(validCommand(c));
 assert.equal(room.command(member,c.name,serialize?JSON.parse(JSON.stringify(c.args)):c.args),true);
}
function check(room,member,character){
 const self=room.snapshot(member);
 assert.equal(member.character,character);
 assert.equal(member.context.player.variant,character);
 assert.equal(member.context.player.character,character);
 assert.equal(self.player.character,character);
 assert.equal(self.workshop.kit,character);
 for(const peer of room.members.values()){
  const snapshot=room.snapshot(peer);
  assert.equal(snapshot.students.find(p=>p.id===member.studentId).character,character);
  assert.equal(snapshot.room.members.find(p=>p.id===member.id).character,character);
 }
}
function reject(room,member,choice){
 const before=room.sequence;
 assert.throws(()=>room.command(member,'setPreference',[choice]),e=>e instanceof RoomError&&[400,409].includes(e.status));
 assert.equal(room.sequence,before);
}

test('curse students choose in gathering, keep their kit at the bell and choose again after rematch',()=>{
 const {room,host,student,peer}=fixture();
 choose(room,student,'glasses',true);
 check(room,student,'glasses');
 assert.ok(room.begin(host));
 check(room,student,'glasses');
 assert.equal(room.snapshot(host).workshop.kit,'teacher');
 choose(room,student,'ponytail');
 check(room,student,'ponytail');
 check(room,peer,'girl');
 for(let i=0;i<300;i++)room.tick(.1);
 assert.equal(room.sim.stage,'class');
 reject(room,student,{character:'boy'});
 check(room,student,'ponytail');
 room.sim.status='won';
 room.rematch(host);
 assert.equal(room.sim.stage,'gathering');
 choose(room,student,'boy');
 check(room,student,'boy');
});

test('a volunteer assigned student can pick during seating without changing identities or role assignment',()=>{
 const {room,host,student}=fixture();
 room.preference(student,{rolePreference:'teacher'});
 assert.ok(room.begin(host));
 const teacher=room.teacherMember,other=teacher===host?student:host;
 assert.equal(other.role,'student');
 assert.equal(other.rolePreference,'teacher');
 assert.equal(room.snapshot(other).lobbyRole,null);
 choose(room,other,'ponytail',true);
 check(room,other,'ponytail');
 assert.equal(other.rolePreference,'teacher');
 assert.equal(room.teacherMember,teacher);
 assert.equal(room.snapshot(teacher).workshop.kit,'teacher');
});

test('only a valid student-only choice is accepted during workshop seating',()=>{
 const {room,host,student}=fixture();
 reject(room,student,{character:'teacher'});
 room.begin(host);
 assert.equal(room.sim.stage,'seating');
 reject(room,host,{character:'ponytail'});
 for(const character of [null,'','invalid','teacher','__proto__',0,{},['girl']])reject(room,student,{character});
 for(const extra of [{rolePreference:'teacher'},{rolePreference:'student'},{teacherVariant:'male'},{teacherAppearance:'male'},{studentId:0}]){
  reject(room,student,{character:'girl',...extra});
 }
 check(room,student,'boy');
 assert.equal(room.teacherMember,host);
 const ordinary=fixture(false);
 ordinary.room.begin(ordinary.host);
 reject(ordinary.room,ordinary.student,{character:'glasses'});
});
