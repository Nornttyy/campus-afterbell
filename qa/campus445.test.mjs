import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {TeacherRound} from '../dist/teacher-rules.js';
import {SoloStudentRound} from '../dist/solo-round.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {DORM_ROOMS,DORM_BOARD,DORM_WATCH,dormDoorPose,dormRoomPoint} from '../dist/dorm-layout70.js';
import {createDormRoom} from '../dist/dorm-room70.js';
import {createBoardTracker,faceBoard} from '../dist/teacher-hand-pose278.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {DOORS,blocked,moveInRoom,updateLayoutDoors} from '../dist/classroom-layout.js';
import {OPEN_CAMPUS_MAPS} from '../dist/campus-destinations.js';
import {radioAnchor} from '../dist/campus-radio93.js';
import {DOOR_HOLD_SECONDS} from '../dist/school-door-motion65.js';

import {PeerRoomHost} from '../dist/peer-room-host79.js';
import {applyNetworkDelta} from '../dist/network-state65.js';

const closeTo=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b);
function stand(p,point){
 Object.assign(p,{seated:false,seatId:null,pitch:0,yaw:0,busDeck:0},point);
}
function atSpeaker(r,p){
 const a=radioAnchor(r.map,r.radioCorner);
 // Stand off-centre to stay beside the bus aisle and cleanup supply rack.
 const yaw=a.yaw+(r.map==='bus'?.41:r.map==='cleanup'?-.30:0);
 stand(p,{x:a.x+1.56*Math.sin(yaw),z:a.z+1.56*Math.cos(yaw),yaw:yaw+Math.PI,pitch:-.55});
 assert.ok(!blocked(p.x,p.z,.205,r.layout,0),r.map+' speaker must be reachable');
}
function atDormDoor(r,p,id){
 stand(p,dormRoomPoint(id,0,.76));
 const handle=dormDoorPose(id,r.dormDoors[id]).handle;
 p.yaw=Math.atan2(handle.x-p.x,handle.z-p.z);
}
function peers(){
 const room=new CampusRoom({map:'dorm',code:'445401',seed:73});
 const teacher=room.join({rolePreference:'teacher'}),a=room.join({rolePreference:'student'}),b=room.join({rolePreference:'student'});
 room.begin(teacher);room.tick(30);
 return {room,teacher,a,b,r:room.sim};
}

test('each playable map draws a different track after a repeated two-second hold and keeps the original owner and score clock',()=>{
 for(const map of OPEN_CAMPUS_MAPS){
  const r=new ClassroomRound({map,seed:73,target:10000});r.start();
  for(let i=0;i<(['cleanup','bus','playground'].includes(map)?1:4);i++){
   r.radioCorner=i;atSpeaker(r,r.player);
   const press=()=>{
    const action=interactionIntent(r.snapshot(),{kind:'radio'},'E');
    assert.equal(action?.method,'setFixtureUse',map+' '+i);
    assert.equal(action.hold,true);
    if(r.radio)assert.equal(action.label,'换歌');
    assert.ok(r.setFixtureUse(...action.args),map+' '+i);
   };
   press();r._advanceFixtures(2);
   const first=r.radio,timer=r._radioNextAt;assert.ok(first);
   press();r._advanceFixtures(1.99);assert.equal(r.radio,first);
   r.setFixtureUse(null);r._advanceFixtures(.2);assert.equal(r.radio,first);
   press();r._advanceFixtures(2);
   assert.notEqual(r.radio.track,first.track);
   assert.equal(r.radio.activation,first.activation+1);
   assert.equal(r.radio.studentId,first.studentId);
   assert.equal(r._radioNextAt,timer);
  }
 }
});

test('peers share a single song change and a teacher stop cancels outstanding holds',()=>{
 const {room,r,teacher,a,b}=peers();
 for(const member of [teacher,a,b])atSpeaker(r,member.context.player);
 const press=m=>assert.ok(room.command(m,'setFixtureUse',['radio']));
 press(a);room.tick(2);
 const original=room.snapshot(b).radio;assert.ok(original);
 press(a);press(b);room.tick(2.1);
 const next=room.snapshot(teacher).radio;
 assert.equal(next.activation,original.activation+1);
 assert.notEqual(next.track,original.track);
 assert.equal(next.studentId,original.studentId);
 assert.deepEqual(room.snapshot(b).radio,next);
 press(b);room.tick(1.95);
 const q=interactionIntent(room.snapshot(teacher),{kind:'radio'},'Q');
 assert.equal(q.method,'changeRadio');assert.ok(room.command(teacher,q.method,q.args));
 room.tick(.25);assert.ok(!room.snapshot(a).radio);assert.equal(r.fixtureUses.size,0);
});

test('the dorm writing plane faces into the corridor, shares lesson ink, and survives a floor change without disposing the atlas',t=>{
 const parent=new T.Group(),helpers=hotpotHelpers(parent),ink=new T.MeshStandardMaterial();
 let disposed=false;
 ink.addEventListener('dispose',()=>disposed=true);
 t.after(()=>{helpers.dispose();ink.dispose();});
 const room=createDormRoom({...helpers,boardInk:ink});
 const face=parent.getObjectByName('dorm-board-face'),sheet=parent.getObjectByName('dorm-board-ink');
 assert.ok(face);assert.equal(sheet.material,ink);
 const board=createBoardTracker(parent,ink)('dorm');
 closeTo(board.x,DORM_BOARD.x);closeTo((board.left+board.right)/2,DORM_BOARD.z);
 closeTo((board.top+board.bottom)/2,DORM_BOARD.y);
 const actor=new T.Group();actor.position.set(9,0,DORM_BOARD.z);
 faceBoard(actor,board,-Math.PI/2);
 assert.ok(actor.position.x>board.x);closeTo(actor.rotation.y,-Math.PI/2);
 parent.updateMatrixWorld(true);
 const hit=new T.Raycaster(new T.Vector3(actor.position.x,DORM_BOARD.y+.12,DORM_BOARD.z),new T.Vector3(-1,0,0)).intersectObjects([sheet,face]);
 assert.equal(hit[0].object,sheet);assert.equal(hit[1].object,face);
 room.dispose();assert.equal(disposed,false);
});

test('dorm teacher writes only on the actual slate, regenerates while writing, stops on turning and shares the chalk with students',()=>{
 const {room,r,teacher,a}=peers();
 const p=teacher.context.player;
 stand(p,DORM_WATCH);r.teacher.stamina=20;
 assert.equal(room.command(teacher,'setWriting',[true]),false);
 stand(p,DORM_BOARD.writePosition);
 const op=interactionIntent(room.snapshot(teacher),{kind:'blackboard'},'E');
 assert.equal(op.method,'setWriting');assert.ok(room.command(teacher,op.method,op.args));
 room.tick(2);const view=room.snapshot(a);
 assert.equal(view.teacher.writing,true);closeTo(view.teacher.boardAmount,.2);closeTo(r.teacher.stamina,40);
 p.yaw=Math.PI/2;room.tick(.1);
 assert.equal(room.snapshot(a).teacher.writing,false);
 room.tick(3);closeTo(r.teacher.stamina,40);closeTo(r.teacher.boardAmount,0);
 stand(p,DORM_BOARD.writePosition);p.pitch=1.25;assert.ok(!room.snapshot(teacher).writeBoardAvailable);
 p.pitch=0;assert.ok(room.command(teacher,'setWriting',[true]));
 room.tick(10.1);assert.equal(r.teacher.writing,false);assert.equal(r.teacher.stamina,100);
});

test('each school leaf supports both directions with no early change in pose or collision',()=>{
 assert.equal(DOOR_HOLD_SECONDS,3);
 for(const map of OPEN_CAMPUS_MAPS.filter(x=>!['bus','dorm'].includes(x))){
  const r=new TeacherRound({map,seed:73});r.start();
  for(const d of DOORS){
   const id=d.id,key=id+'DoorClosed',target={kind:'rear-door',id,doorId:id};
   updateLayoutDoors(r.layout,{[key]:true});
   for(const close of [false,true]){
    stand(r.player,close?{x:8.10,z:d.maxZ-.75}:{x:6.46,z:d.center,yaw:Math.PI/2});
    assert.ok(!blocked(r.player.x,r.player.z,.20,r.layout),map+' '+id+' stand point');
    const action=interactionIntent(r.snapshot(),target,close?'Q':'E');
    assert.equal(action?.method,'setDoorUse',[map,id,close].join(' '));
    assert.deepEqual(action.args,[true,close,id]);assert.ok(action.hold);
    assert.ok(r.setDoorUse(...action.args));
    r._advanceDoorUse(2.99);
    assert.equal(r.layout.doorMotion[id].amount,Number(close));assert.equal(r.layout[key],!close);
    r._advanceDoorUse(.01);
    assert.equal(r.layout.doorMotion[id].amount,Number(!close));assert.equal(r.layout[key],close);
    assert.equal(blocked(7.30,d.center,.16,r.layout),close,map+' '+id);
   }
  }
 }
});

test('countdown cancels pending door holds and changes all four collisions on the same tick',()=>{
 const r=new TeacherRound({map:'dorm',seed:73,target:10000});r.start({gathering:true});r.startBell();r.step(28);
 atDormDoor(r,r.player,1);assert.ok(r.setDoorUse(true,true,1));
 r.step(1.95);assert.equal(r.stage,'seating');
 assert.ok(r.snapshot().interaction.progress>.64);
 for(const {id} of DORM_ROOMS)assert.equal(r.dormDoors[id],1);
 r.step(.05);assert.equal(r.stage,'class');assert.equal(r.doorUses.size,0);
 for(const {id,x,z,yaw} of DORM_ROOMS){
  assert.equal(r.dormDoors[id],0);
  assert.ok(blocked(x-Math.sin(yaw)*.1,z,.18,r.layout));
 }
 r.step(4);assert.deepEqual(r.dormDoors,{1:0,2:0,3:0,4:0});
});

test('players have independent door timers, lose them on disconnect or looking away, and resolve one competing hold',()=>{
 const {room,r,teacher,a,b}=peers();
 const start=(m,id)=>{
  atDormDoor(r,m.context.player,id);
  assert.ok(room.command(m,'setDoorUse',[true,false,id]));
 };
 start(a,1);start(b,2);room.tick(2.9);
 assert.equal(room.snapshot(teacher).interaction.kind,null);
 assert.equal(room.snapshot(a).interaction.doorId,1);assert.equal(room.snapshot(b).interaction.doorId,2);
 a.context.player.yaw+=Math.PI;room.disconnect(b);room.tick(.2);
 assert.equal(r.doorUses.size,0);assert.equal(r.dormDoors[1]+r.dormDoors[2],0);
 start(a,3);room.tick(.4);start(teacher,3);room.tick(2.6);
 assert.equal(r.dormDoors[3],1);assert.equal(r.doorUses.size,0);
 assert.equal(room.snapshot(teacher).interaction.kind,null);
 assert.equal(room.snapshot(a).interaction.kind,null);
});

test('AI walks through the shut dorm entrance after a real wait, then returns to the new board when tired',()=>{
 const r=new SoloStudentRound({map:'dorm',seed:73,target:10000});r.start({gathering:true});r.startBell();r.step(30);
 assert.equal(r._seatingRoutes.size,0);
 for(const {id} of DORM_ROOMS)assert.equal(r.dormDoors[id],0);
 const t=r.teacher;let started;
 for(let i=0;i<350&&!Object.keys(r._dormVisits).length;i++){
  r.step(.1);
  const wait=r._doorApproaches.get(t);
  if(wait&&!started)started={...wait};
  if(started&&r._sessionElapsed-started.since<2.99)assert.equal(r.dormDoors[started.id],0);
 }
 assert.ok(started);assert.equal(r.dormDoors[started.id],1);
 assert.ok(Object.keys(r._dormVisits).length);
 t.stamina=9;
 for(let i=0;i<250&&!(t.phase==='board'&&t.stamina>25);i++)r.step(.1);
 assert.equal(t.phase,'board');assert.ok(t.stamina>25);assert.ok(t.boardAmount>0);
 assert.ok(Math.hypot(t.x-r.board.x,t.z-r.board.z)<.15);
});
test('browser host sends door progress privately and replicates doors, writing and radio through state deltas',t=>{
 const views=new Map(),host=new PeerRoomHost({code:'445611',seed:73,map:'dorm'},(peer,event)=>{
  const {type,payload}=event;
  if(type==='state')views.set(peer,payload);
  if(type==='patch'){
   const previous=views.get(peer);assert.equal(payload.baseSequence,previous.sequence);
   views.set(peer,applyNetworkDelta(previous,payload.patch));
  }
 });
 t.after(()=>host.close());
 const join=(name,rolePreference)=>views.set(name,host.request(name,'/join',{name,rolePreference,syncVersion:2}).state);
 join('teacher','teacher');join('pupil','student');
 const send=(who,name,...args)=>host.request(who,'/api/command',{name,args});
 const sim=host.room.sim,teacher=host.room.teacherActor;
 send('teacher','startBell');host.room.tick(29.8);
 const p=host.clients.get('pupil').context.player;
 const step=n=>{for(let i=0;i<n;i++)host.tick(.05);};
 step(4);
 for(const s of views.values()){
  assert.equal(s.stage,'class');assert.deepEqual(s.dormDoors,{1:0,2:0,3:0,4:0});
 }
 atDormDoor(sim,p,1);stand(teacher,DORM_BOARD.writePosition);sim.teacher.stamina=20;
 send('pupil','setDoorUse',true,false,1);send('teacher','setWriting',true);step(58);
 const stud=views.get('pupil'),tchr=views.get('teacher');
 assert.equal(stud.interaction.kind,'dorm-door');closeTo(stud.interaction.progress,2.9/3);
 assert.equal(tchr.interaction.kind,null);assert.equal(stud.dormDoors[1],0);
 closeTo(stud.teacher.boardAmount,.29);closeTo(tchr.teacher.stamina,49);
 step(2);send('pupil','setDoorUse',false);send('teacher','setWriting',false);
 for(const s of views.values()){assert.equal(s.dormDoors[1],1);assert.ok(!s.interaction.kind);}
 atDormDoor(sim,p,1);send('pupil','setDoorUse',true,true,1);step(60);
 assert.equal(views.get('teacher').dormDoors[1],0);
 atSpeaker(sim,p);
 send('pupil','setFixtureUse','radio');step(40);const track=views.get('teacher').radio.track;
 send('pupil','setFixtureUse','radio');step(40);
 assert.notEqual(views.get('teacher').radio.track,track);
 assert.deepEqual(views.get('teacher').radio,views.get('pupil').radio);
});

test('a newly closed or opened leaf lets only a player already overlapping it back out without crossing through',()=>{
 const r=new ClassroomRound({map:'classroom',seed:13});r.start();
 for(const d of DOORS)for(const closed of [false,true]){
  const axis=closed?'x':'z',center=closed?7.30:d.maxZ;
  r._finishDoorUse(d.id,closed);
  for(const crouched of [true,false])for(const sign of [1,-1]){
   const step=(at,amount)=>moveInRoom({...at,id:2,crouched},closed?amount:0,closed?0:amount,.18,r.layout);
   let at=closed?{x:center+sign*.07,z:d.center}:{x:8.06,z:center+sign*.07};
   assert.ok(blocked(at.x,at.z,.18,r.layout));
   assert.equal(step(at,-sign*.05)[axis],at[axis]);
   for(let i=0;i<8;i++)at=step(at,sign*.05);
   assert.ok(!blocked(at.x,at.z,.18,r.layout));
   const back=step(at,-sign*1.5);
   assert.ok((back[axis]-center)*sign>.18);
  }
 }
});
