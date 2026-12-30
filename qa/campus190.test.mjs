import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound} from '../dist/solo-round.js';
import {deskRestSurface} from '../dist/desk-rest189.js';
import {CART,PLAYGROUND_LAYOUT} from '../dist/playground-layout70.js';
import {LIFT,CORRIDOR} from '../dist/classroom-layout.js';
import {BUS} from '../dist/bus-layout86.js';
import {OPEN_CAMPUS_MAPS} from '../dist/campus-destinations.js';
import {createHallNotice,destinations,referenceNotice} from '../dist/reference-notices55.js';
test('resting wrists keep precisely 65 percent of their previous horizontal separation',()=>{
 for(const [map,half] of [['classroom',.415],['computer',.365],['office',.27]]){
  assert.ok(Math.abs(deskRestSurface(map,map==='office').spread-half*.65)<1e-8);
 }
});
test('each cart has independent reach, closed lid, stock and replenishment',()=>{
 const r=createSoloRound({map:'playground'});r.start();
 const {coolers,supplySign}=PLAYGROUND_LAYOUT;
 assert.equal(coolers.length,3);
 // One full cover must swing between the two bins without touching either lip.
 const between=coolers[2].z-coolers[1].z-2*CART.half;
 assert.ok(between>Math.hypot(2*CART.half+.012,CART.lid/2));
 assert.ok(Math.abs((coolers[2].z+coolers[1].z)/2-supplySign.z)<.001);
 for(const i of [0,1,2]){
  Object.assign(r.player,{seated:false,x:coolers[i].x+Math.sin(coolers[i].yaw)*.9,z:coolers[i].z});
  assert.equal(r.setCoolerOpen(true,(i+1)%3),false);
  assert.equal(r.takeCoolerItem(i*3),false);
  assert.equal(r.setCoolerOpen(true,i),true);assert.equal(r.takeCoolerItem(i*3),true);
  assert.equal(r.snapshot().coolerSlots[i*3],null);assert.ok(r.dropItem());
  assert.equal(r.setCoolerOpen(false,i),true);
 }
 r.step(3.2);assert.equal(r.snapshot().coolerSlots.filter(Boolean).length,9);
 assert.deepEqual(r.snapshot().coolerLids,[false,false,false]);
});
test('each destination stays hidden inside the lift and appears on exit, including G',()=>{
 for(const map of OPEN_CAMPUS_MAPS){
  const poll=createHallNotice(),cabin=map==='bus'?BUS.lift:LIFT;
  const doorZ=map==='bus'?BUS.station.maxZ-.10:CORRIDOR.maxZ;
  const s={map,stage:'gathering',elevator:{used:true,phase:'idle'},player:{x:LIFT.x,z:(cabin.minZ+cabin.maxZ)/2}};
  assert.equal(poll(s),null,map);
  s.player.z=doorZ+.02;assert.equal(poll(s),null,map);
  s.player.z=doorZ-.02;assert.equal(poll(s),map==='bus'?'秋游大巴':destinations[map],map);
  s.player.z=cabin.minZ+.4;assert.equal(poll(s),null,map);
  s.player.z=doorZ-.4;assert.equal(poll(s),null,map);
 }
});
test('destination banner follows the local rider over the exit threshold once',()=>{
 const poll=createHallNotice(),s={player:{...LIFT},stage:'gathering',elevator:{used:true,phase:'travel'},map:'exam'};
 assert.equal(poll(s),null);s.elevator.phase='idle';assert.equal(poll(s),null);
 s.player.z=CORRIDOR.maxZ-.05;assert.equal(poll(s),'考场');assert.equal(poll(s),null);
 s.player.z=LIFT.z;assert.equal(poll(s),null);s.player.z=CORRIDOR.maxZ-.3;assert.equal(poll(s),null);
 s.stage='dismissal';assert.equal(poll(s),null);s.stage='gathering';s.elevator.used=false;assert.equal(poll(s),'课间休息！');
 assert.equal(referenceNotice({type:'class-started'},'student').text,'目标：别被抓到');
 assert.equal(referenceNotice({type:'class-started'},'teacher'),null);
});

test('two players open different supply carts and receive the same stock updates',async()=>{
 const {CampusRoom}=await import('../server/room-simulation.js');
 const room=CampusRoom.forPlay({code:'990190',map:'playground',seed:190});
 const host=room.join({name:'甲'}),guest=room.join({name:'乙'});
 for(const [member,id] of [[host,1],[guest,2]]){
  const cart=PLAYGROUND_LAYOUT.coolers[id];
  Object.assign(member.context.player,{x:cart.x+Math.sin(cart.yaw)*.85,z:cart.z+Math.cos(cart.yaw)*.85,seated:false});
  assert.equal(room.command(member,'setCoolerOpen',[true,id]),true);
 }
 assert.equal(room.command(guest,'takeCoolerItem',[4]),false);
 assert.equal(room.command(host,'takeCoolerItem',[4]),true);
 assert.equal(room.command(guest,'takeCoolerItem',[7]),true);
 for(const member of [host,guest]){
  const state=room.snapshot(member);
  assert.deepEqual(state.coolerLids,[false,true,true]);
  assert.equal(state.coolerSlots.length,9);
  assert.deepEqual(state.coolerSlots.flatMap((kind,id)=>kind?[]:[id]),[4,7]);
 }
});

test('changing a room finish reuses its texture, respects the wall bounds and preserves existing lighting',async()=>{
 const {createWallFinish}=await import('../dist/wall-finish190.js');
 const {MeshStandardMaterial}=await import('../dist/vendor/three.module.js');
 const owned=new Set(),mat=new MeshStandardMaterial();
 mat.onBeforeCompile=shader=>{shader.uniforms.wallLight={value:.8};};
 const finish=createWallFinish(owned,{minX:-6,maxX:8,minZ:-10,maxZ:9});
 finish.bind(mat);
 const shader={uniforms:{},vertexShader:'#include <worldpos_vertex>',fragmentShader:'#include <map_fragment>'};
 mat.onBeforeCompile(shader);
 const {wallLight,wallFinishImage,wallFinishActive,wallFinishBounds}=shader.uniforms;
 assert.equal(wallLight.value,.8);
 assert.deepEqual(wallFinishBounds.value.toArray(),[-6,-10,8,9]);
 finish.set('toilet');const tiled=wallFinishImage.value;assert.equal(wallFinishActive.value,1);
 finish.set('cafeteria');assert.notEqual(wallFinishImage.value,tiled);
 finish.set('toilet');assert.equal(wallFinishImage.value,tiled);assert.equal(owned.size,2);
 finish.set('classroom');assert.equal(wallFinishActive.value,0);
});
