import test from 'node:test';
import assert from 'node:assert/strict';
import {CampusRoom} from '../dist/room-simulation.js';
import {DORM_SWITCHES} from '../dist/dorm-switch439.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {createSoloRound} from '../dist/solo-round.js';
import {launchDrone,flightSnapshot} from '../dist/rescue-drone439.js';

function stand(p,pt,range=.88){
  Object.assign(p,{x:pt.x+pt.nx*range,z:pt.z,seated:false,seatId:null,lying:false,visible:true,crouched:false,
    yaw:-pt.nx*Math.PI/2,pitch:0,captivity:'free'});
}
function dorm(){
  const room=new CampusRoom({map:'dorm',seed:73,code:'439007'});
  const a=room.join({rolePreference:'teacher'}),b=room.join({rolePreference:'student'});
  room.begin(a);room.tick(30);
  assert.equal(room.sim.map,'dorm');assert.equal(a.role,'teacher');
  return {room,a,b,act:(actor,id)=>room.command(actor,'setFixtureUse',[id])};
}

test('four dark rooms with independent inside and outside switches, direct press',()=>{
  const {room,a,b,act}=dorm();
  assert.equal(DORM_SWITCHES.length,8);
  assert.equal(room.snapshot(a).dormLights,0);
  for(const pt of DORM_SWITCHES){
    const user=pt.inside?a:b;
    stand(user.context.player,pt);
    const prompt=interactionIntent(room.snapshot(user),{kind:'dorm-light',id:pt.id},'E');
    assert.equal(prompt?.label,pt.inside?'开灯':'关灯');assert.equal(prompt.hold,false);
    assert.ok(act(user,pt.id),pt.id);
    assert.equal(room.snapshot(user).fixtureUse,null);
    assert.equal(room.snapshot(user).dormLights,pt.inside?pt.mask:0);
    room.tick(.22);
    for(const other of [a,b])assert.equal(room.snapshot(other).dormLights,pt.inside?pt.mask:0);
  }
  assert.throws(()=>act(a,'dorm-light-5-in'),/无效按钮/);
  assert.equal(act(a,'radio'),false);
});
test('wall, distance and press coalescing protect a tap, releasing E never undoes it',()=>{
  const {room,a,b,act}=dorm(),[inside,outside]=DORM_SWITCHES;
  stand(a.context.player,inside);stand(b.context.player,outside);
  assert.equal(act(b,inside.id),false);
  stand(b.context.player,outside,3.2);
  assert.equal(act(b,outside.id),false);
  assert.equal(room.snapshot(a).dormLights,0);
  stand(b.context.player,outside);
  assert.ok(act(a,inside.id));assert.ok(act(b,outside.id));
  act(a,null);act(b,null);room.tick(1.13);
  assert.equal(room.snapshot(a).dormLights,inside.mask);
  assert.ok(act(b,outside.id));
  assert.equal(room.snapshot(a).dormLights,0);
});
test('a switch works before and during the seating countdown and keeps its state at the bell',()=>{
 const r=createSoloRound({role:'student',map:'dorm',seed:73}),pt=DORM_SWITCHES[1];
 r.start({gathering:true});
 const {x,z,yaw,pitch}=r.player;
 for(const stage of ['gathering','seating']){
  if(stage==='seating'){Object.assign(r.player,{x,z,yaw,pitch});assert.ok(r.startBell());}
  assert.equal(r.stage,stage);
  stand(r.player,pt);
  const intent=interactionIntent(r.snapshot(),{kind:'dorm-light',id:pt.id},'E');
  assert.equal(intent?.hold,false);
  assert.ok(r[intent.method](...intent.args));assert.equal(r.snapshot().dormLights,pt.mask);
  if(stage==='gathering')assert.ok(r.setFixtureUse(pt.id));
 }
 r.step(30);assert.equal(r.stage,'class');assert.equal(r.snapshot().dormLights,pt.mask);
 r.reset();assert.equal(r.snapshot().dormLights,0);
});
test('drone needs to stay beside the correct rocker for the full second and can cancel',()=>{
  const r=createSoloRound({role:'student',map:'dorm',seed:73});r.start();r.stage='class';
  r._advanceTeacher=r._perceive=()=>{};
  const p=r.player,pt=DORM_SWITCHES[1];stand(p,pt,1.4);
  assert.ok(launchDrone(r,p));
  const d=r.flights.get(p.id);
  stand(d,pt,.49);d.y=pt.y;
  assert.equal(flightSnapshot(r,p).flight.target?.id,pt.id);
  assert.ok(r.controlSupply('use'));r.step(.65);
  assert.ok(r.snapshot().flight.progress>.6);
  assert.ok(r.controlSupply('cancel'));r.step(.6);
  assert.equal(r.snapshot().dormLights,0);
  assert.ok(r.controlSupply('use'));r.step(1.04);
  assert.equal(r.snapshot().dormLights,pt.mask);
  assert.equal(r.snapshot().flight.target.label,'关灯');
  assert.ok(r.controlSupply('use'));r.step(.7);stand(d,pt,2.7);r.step(.45);
  assert.equal(r.snapshot().dormLights,pt.mask);
  r.reset();assert.equal(r.dormLights,0);
});
