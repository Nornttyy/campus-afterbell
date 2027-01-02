import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {CampusRoom,MAX_ROOM_PLAYERS} from '../server/room-simulation.js';
import {NetworkRound} from '../dist/network-client.js';
import {validRoundSettings} from '../dist/round-settings55.js';
import {createSoloRound} from '../dist/solo-round.js';
import {PLAYGROUND_LAYOUT as field,playgroundFloorHeight} from '../dist/playground-layout70.js';
import {SMALL_FIELD_SCALE as small,LARGE_MAP_SCALE,scaleForPlayers} from '../dist/room-size464.js';
import {createMapView} from '../dist/map-view464.js';
import {groundMoveSpeed} from '../dist/movement55.js';
import * as L from '../dist/classroom-layout.js';

function populate(map,count,seed=76){
 const room=new CampusRoom({map,seed,code:'464464'});
 const players=Array.from({length:count},(_,i)=>room.join({name:'同学'+i,rolePreference:i?'student':'teacher'}));
 return {room,players};
}
const big=LARGE_MAP_SCALE;
test('capacity and map size are independent, including the teacher at the six/seven boundary',()=>{
 assert.equal(MAX_ROOM_PLAYERS,12);
 assert.equal(scaleForPlayers(1),1);
 assert.equal(scaleForPlayers(6),1);
 assert.ok(big>1);
 assert.equal(scaleForPlayers(7),big);
 for(const capacity of [1,6,7,12,13,11.5,'12'])assert.equal(validRoundSettings({duration:300,target:120,capacity}),[6,7,12].includes(capacity));
 const {room,players:p}=populate('classroom',12);
 assert.throws(()=>room.join({}),/已满/);
 for(const m of p.slice(6))room.disconnect(m);
 assert.ok(room.begin(p[0]));
 assert.equal(room.sim.roundPlayers,6);
 assert.equal(room.sim.layout.mapScale,1);
 assert.deepEqual(room.sim.seats,L.createSeatLayout(room.seed,null,'classroom',1));
 for(const m of p.slice(6))room.reconnect(m);
 assert.ok(room.sim.posts.length>=11);
 assert.equal(room.snapshot(p[11]).mapScale,1);
 room.sim._finish('lost','timeout');room.rematch(p[0]);
 assert.equal(room.snapshot(p[0]).roundPlayers,0);
 room.preference(p[0],{rolePreference:'teacher'});
 assert.ok(room.begin(p[0]));
 assert.equal(room.snapshot(p[1]).mapScale,big);
 assert.equal(room.sim.roundPlayers,12);
 for(const m of p.slice(6))room.leave(m);
 assert.equal(room.snapshot(p[1]).mapScale,big);
 room.sim._finish('lost','timeout');room.rematch(p[0]);
 assert.ok(room.begin(p[0]));
 assert.equal(room.snapshot(p[1]).mapScale,1);
 assert.equal(room.sim.roundPlayers,6);
});

for(const map of L.CAMPUS_MAPS)test(map+': normal and large rooms use one plan per bell, with a reachable post for each student',()=>{
 for(const count of [6,7,12]){
  const {room,players}=populate(map,count);
  const expected=map==='playground'?(count<=6?small:1):(count<=6?1:big);
  assert.equal(room.maxPlayers,12);
  for(const {context:{player:a}} of players)assert.ok(!L.blocked(a.x,a.z,.2,room.sim.layout,a.busDeck),'spawn '+a.id);
  assert.equal(room.snapshot(players[0]).mapScale,1);
  assert.ok(room.begin(players[0]));
  const sim=room.sim;
  assert.equal(sim.layout.mapScale,expected);
  assert.equal(sim.roundPlayers,count);
  assert.ok(sim.seats.length>=count-1);
  if(count===6)assert.deepEqual(sim.seats,L.createSeatLayout(76,null,map));
  for(const p of players){
   const s=room.snapshot(p);
   assert.equal(s.roundPlayers,count);
   assert.equal(s.mapScale,expected);
   assert.equal(s.teamSize,count-1);
   assert.deepEqual(s.seats,sim.seats);
   assert.equal(s.posts.length,sim.posts.length);
   assert.ok(s.posts.length>=count-1);
  }
  if(count!==12)continue;
  room.tick(30);room.tick(.12);
  if(map==='dorm'){
   for(const id of Object.keys(sim.dormDoors))sim.dormDoors[id]=1;
   L.updateSpecialFurnitureCollisions(sim.layout,sim._storageState());
  }
  const origin=L.postApproach(sim.posts[0],map);
  for(const [i,post] of sim.posts.entries()){
   const a=L.postApproach(post,map),yaw=Math.atan2(post.x-a.x,post.z-a.z);
   assert.ok(!L.blocked(a.x,a.z,.18,sim.layout,a.busDeck),'post approach '+i);
   assert.ok(L.walkRoute(origin,a,.18,sim.layout).length,'route to post '+i);
   const pupil=players[i%11+1].context.player,friend=players[(i+1)%11+1].context.player;
   for(const actor of [sim.player,sim.teacher,pupil,friend])Object.assign(actor,a,{yaw,pitch:.15,seated:false,seatId:null,captivity:'free',caught:false,crouched:false,visible:true});
   sim.teacher.carriedId=null;pupil.captivity='stunned';pupil._chalkUntil=50;
   assert.ok(sim._grab(pupil));
   assert.ok(room.command(players[0],'bindStudent',[post.id,pupil.id]),'bind at '+i);
   assert.equal(sim.rescueTarget(friend)?.id,pupil.id,'rescue at '+i);
   sim._release(pupil,friend);sim.teacher.carriedId=null;
  }
 }
});

test('a vacant lobby slot can be refilled before twelve people change floors together',()=>{
 const {room,players}=populate('exam',12);
 room.leave(players[3]);players[3]=room.join({});
 const positions=new Set(players.map(m=>[m.context.player.x,m.context.player.z].join()));
 assert.equal(positions.size,12);
 for(const [i,m] of players.entries())Object.assign(m.context.player,{x:L.LIFT.x+(i%4-1.5)*.52,z:L.LIFT.z+(Math.floor(i/4)-1)*.55});
 assert.ok(room.travelFloor(players[0],'bus'));
 room.tick(room.elevator.remaining);
 assert.equal(room.map,'bus');
 assert.equal(new Set(players.map(p=>[p.context.player.x,p.context.player.z].join())).size,12);
 assert.ok(room.begin(players[0]));
 assert.equal(room.snapshot(players[11]).mapScale,big);
});

test('prediction replaces the lobby layout on bell, reconnect and next round',t=>{
 const {room,players:p}=populate('classroom',7),who=p[1];
 t.mock.method(NetworkRound.prototype,'_listen',async()=>{});
 const client=new NetworkRound({endpoint:'https://rooms.invalid',result:{token:who.token,room:room.publicRoom(who),state:room.snapshot(who)}});
 t.mock.method(client,'_post',async()=>({ok:true}));t.after(()=>client.leave());
 const receive=()=>{
  const state=room.snapshot(who);client._receiveState({...state,room:room.publicRoom(who)});
  assert.equal(client._predictionLayout.mapScale,state.mapScale);
  assert.equal(client._predictionLayout.seats.length,room.sim.seats.length);
  const source={x:9.2,z:4};
  const dest=client._moveVisual(source,{x:0,z:1},.05,0);
  const speed=groundMoveSpeed(state.player,state.map,state.radio,1);
  assert.ok(Math.abs((dest.z-source.z)*state.mapScale-.05*speed)<1e-7);
 };
 receive();room.begin(p[0]);receive();
 room.disconnect(p[6]);receive();room.reconnect(p[6]);receive();
 room.leave(p[6]);room.sim._finish('lost','timeout');room.rematch(p[0]);receive();
 room.begin(p[0]);receive();
});
test('same FOV and reticle, larger horizontal distances, unchanged eye height and hand camera',()=>{
 const source=new T.PerspectiveCamera(56,16/9,.08,70),mapView=createMapView();
 source.position.set(2,1.3,-1);
 assert.equal(mapView(source,1),source);
 for(const scale of [small,big])for(const yaw of [-2,0,1.34])for(const pitch of [-1.31,-.5,0,.26,.78]){
  source.rotation.set(pitch,yaw,0,'YXZ');source.updateMatrixWorld(true);
  const v=mapView(source,scale),ray=new T.Raycaster();ray.setFromCamera({x:0,y:0},v);
  assert.ok(ray.ray.direction.distanceTo(source.getWorldDirection(new T.Vector3()))<1e-8);
  assert.deepEqual(v.projectionMatrix.elements,source.projectionMatrix.elements);
  const pt=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(v.matrixWorldInverse);
  assert.ok(Math.abs(pt(0,0,0).distanceTo(pt(3,0,4))-scale*5)<1e-7);
  assert.ok(Math.abs(pt(0,0,0).distanceTo(pt(0,1,0))-1)<1e-7);
  assert.ok(Math.abs(source.matrixWorldInverse.determinant()-1)<1e-7);
 }
});

test('the field shrinks only for one through six humans, independent of capacity and solo teammates',()=>{
 for(const role of ['teacher','student']){
  const solo=createSoloRound({map:'playground',role,soloTeammates:2});
  assert.equal(solo.start({gathering:true}).mapScale,1);
  assert.ok(solo.startBell());
  assert.equal(solo.snapshot().mapScale,small);
  assert.equal(createSoloRound({map:'playground',role}).start().mapScale,small);
 }
 assert.ok(small<1&&small>0);
 for(const count of [2,3,4,5,6,7,8,9,10,11,12]){
  const {room,players:p}=populate('playground',count);
  room.begin(p[0]);room.tick(1);
  const layout=room.sim.layout,scale=count<=6?small:1;
  assert.equal(layout.mapScale,scale);
  const a=p[1].context.player;
  for(const [offset,speed] of [[-10,1.8],[-23,3.10]]){
   const x=field.track.cx+offset,z=field.track.cz-2;
   Object.assign(a,{x,z,yaw:0,pitch:0,caught:false,crouched:false,visible:true});
   room.command(p[1],'setMovement',[0,1]);room.tick(.5);
   room.command(p[1],'setMovement',[0,0]);
   assert.ok(Math.abs((a.z-z)*scale*2-speed)<1e-6,'normal pace on grass and track');
  }
  const {cx,cz}=field.track;
  const deck=L.moveInRoom({x:cx-4,z:cz},4,0,.18,layout);
  assert.ok(Math.abs(deck.x-cx)<1e-5);
  assert.equal(playgroundFloorHeight(deck.x,deck.z),field.steps.at(-1).top);
  for(const closed of [true,false]){
   L.updateLayoutDoors(layout,{frontDoorClosed:closed,rearDoorClosed:closed});
   for(const {x,z} of field.entrances){
    const out=L.moveInRoom({x:x-1,z},2.1,0,.18,layout);
    assert.equal(out.x<x,closed,'door clearance');
    if(!closed)assert.ok(L.moveInRoom(out,-2.1,0,.18,layout).x<x-.8);
   }
  }
  if(count===7){
   room.disconnect(p[6]);assert.equal(room.snapshot(p[0]).mapScale,1);
   room.sim._finish('lost','timeout');room.rematch(p[0]);
   room.begin(p[0]);assert.equal(room.snapshot(p[0]).mapScale,small);
   room.reconnect(p[6]);assert.equal(room.snapshot(p[6]).mapScale,small);
  }
 }
});
