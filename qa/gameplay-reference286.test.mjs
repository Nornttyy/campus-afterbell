import test from 'node:test';
import assert from 'node:assert/strict';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {createSoloRound} from '../dist/solo-round.js';
import {hud54Model} from '../dist/reference-hud54.js';
import {createUpperFloorView} from '../dist/upper-floor-view85.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import * as T from '../dist/vendor/three.module.js';

function examRoom(){
 const room=new CampusRoom({code:'286286',map:'exam',seed:73});
 const host=room.join({name:'老师',rolePreference:'teacher'}),a=room.join({name:'甲'}),b=room.join({name:'乙'});
 room.begin(host);room.sim.stage='class';
 for(const member of [a,b]){
  const actor=member.context.player,seat=room.sim.seats[actor.id];
  Object.assign(actor,{x:seat.x,z:seat.z,seated:true,seatId:seat.id});
 }
 return {room,host,a,b};
}
test('a final answer pays in full on both student screens and on the teacher result',()=>{
 const {room,host,a,b}=examRoom(),sim=room.sim;
 sim.target=50;
 sim._creditScore(a.context.player,20);sim._creditScore(b.context.player,29);
 const actor=a.context.player;
 actor._examHints=[{question:3,until:10}];
 assert.ok(room.command(a,'setExamMode',['paper']));
 assert.ok(room.command(a,'setExamUse',[3]));
 room.tick(1.95);assert.equal(sim.score,49);
 room.tick(.05);
 for(const member of [a,b,host]){
  const snap=room.snapshot(member),result=hud54Model(snap);
  assert.equal(snap.status,'won');assert.equal(result.score,51);assert.equal(result.target,50);
  assert.deepEqual(result.rows.map(r=>r.points),[29,22]);
  assert.equal(result.rows.reduce((n,r)=>n+r.points,0),result.score);
 }
 assert.equal(room.events.filter(e=>e.type==='finish').length,1);
 assert.equal(room.events.find(e=>e.type==='exam-answer').points,2);
 assert.equal(sim._creditScore(actor,1),0);
 room.tick(.5);assert.equal(sim.score,51);
});
test('food keeps cents above the goal and records the same winning delta once',()=>{
 const r=createSoloRound({seed:84,target:80});r.start();
 const p=r.player;
 r._creditScore(p,79.75);
 r._foodAward=()=>1.75;
 r._completeAction(p,{id:0,action:'drink',progress:1});
 assert.equal(r.score,81.5);assert.equal(p._earnedPoints,81.5);
 const events=r.drainEvents();
 assert.deepEqual(events.filter(e=>e.type==='complete').map(e=>e.points),[1.75]);
 assert.deepEqual(events.filter(e=>e.type==='finish').map(e=>e.score),[81.5]);
});
test('all three drawer slips can be selected on the host, one remains in hand, no shared hints',()=>{
 const {room,a,b}=examRoom();
 for(const m of [a,b])assert.ok(room.command(m,'setDrawerOpen',[true]));
 const cards=room.snapshot(a).exam.cards;
 assert.equal(cards.length,3);assert.equal(new Set(cards).size,3);
 for(const slot of [0,1,2]){
  const intent=interactionIntent(room.snapshot(a),{kind:'exam-card',id:slot},'E');
  assert.ok(room.command(a,intent.method,intent.args));assert.equal(room.snapshot(a).exam.card,cards[slot]);
  if(slot!==2)assert.ok(room.command(a,'setExamMode',['close']));
 }
 assert.ok(room.command(a,'setExamUse',[-1]));room.tick(2);
 assert.equal(room.snapshot(a).exam.hint,cards[2]);assert.deepEqual(room.snapshot(b).exam.hints,[]);
 assert.ok(room.command(a,'setExamMode',['close']));
 const next=room.snapshot(a).exam.cards;
 assert.deepEqual(next.slice(0,2),cards.slice(0,2));
 assert.ok(!next.includes(cards[2]));
 assert.throws(()=>room.command(a,'setExamMode',['card',3]),/无效试卷/);
 assert.equal(room.sim.score,0);
});
test('a held slip leaves exactly its own physical slot, with no overlap or phantom targets',()=>{
 const scene=new T.Scene();
 const view=createUpperFloorView({scene,box(){},mat:(color,opts)=>new T.MeshBasicMaterial({color,map:opts?.map||null}),texture:()=>new T.Texture()});
 const r=createSoloRound({map:'exam'});r.start();r.setDrawerOpen(true);
 view.setMap('exam');view.setSeats(r.seats);
 try{
  const before=r.snapshot();view.update(before);
  const slots=view.targets(before).filter(t=>t.kind==='exam-card');
  assert.equal(slots.length,3);
  scene.updateMatrixWorld(true);
  const boxes=slots.map(t=>new T.Box3().setFromObject(t.object,true));
  for(let i=1;i<boxes.length;i++)assert.ok(boxes[i-1].max.x<boxes[i].min.x);
  assert.ok(r.setExamMode('card',2));view.update(r.snapshot());
  assert.deepEqual(slots.map(t=>t.object.visible),[true,true,false]);
  assert.ok(r.setExamMode('close'));r.setDrawerOpen(false);view.update(r.snapshot());
  assert.ok(slots.every(t=>!t.object.visible));
 }finally{view.dispose();}
});
test('two adjacent posts use the pupil under the crosshair, changing aim resets rescue',()=>{
 const r=new ClassroomRound({seed:73});r.start();
 const p=r.player,[near,aimed]=r.students.filter(v=>v.isTeammate);
 Object.assign(p,{x:0,z:0,seated:false,seatId:null,yaw:0,pitch:0});
 for(const [s,x,z,postId] of [[near,.48,.85,0],[aimed,0,1.42,1]]){
  Object.assign(s,{x,z,postId,seated:false,seatId:null,captivity:'bound',caught:true,_boundAt:0});
 }
 assert.equal(r.snapshot().rescueAim,aimed.id);
 assert.equal(r.setRescue(near.id),false);assert.ok(r.setRescue(aimed.id));
 r._advanceCaptivity(1);assert.equal(r.snapshot().rescue.progress,.5);
 r.setLook(Math.atan2(near.x,near.z),0);r._advanceCaptivity(.1);
 assert.deepEqual(r.snapshot().rescue,{id:null,progress:0});
 assert.equal(r.snapshot().rescueAim,near.id);
 assert.ok(r.setRescue(near.id));r._advanceCaptivity(2);
 assert.equal(near.captivity,'free');assert.equal(aimed.captivity,'bound');
 r.setLook(0,-1.4);assert.equal(r.snapshot().rescueAim,null);
});
