import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {createSeatLayout} from '../dist/classroom-layout.js';
import {BUS_RESTROOM,BUS_SEATS} from '../dist/bus-layout86.js';
import {stallPoint,stallFrontZ} from '../dist/toilet-layout70.js';
import {SoloStudentRound} from '../dist/solo-round.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {takeLoose,dropLoose} from '../dist/field-items116.js';

test('front groups face across the room, desks stay joined in groups of four, and rear groups face lengthwise',()=>{
 const seats=createSeatLayout(75,'quads','classroom');
 assert.equal(seats.length,30);
 for(let i=0;i<28;i+=4){
  const group=seats.slice(i,i+4),cross=i===8||i===20||i===24;
  const span=key=>Math.max(...group.map(s=>s[key]))-Math.min(...group.map(s=>s[key]));
  assert.ok(Math.abs(span(cross?'deskZ':'deskX')-1.208)<1e-5);
  assert.ok(Math.abs(span(cross?'deskX':'deskZ')-.856)<1e-5);
  for(const s of group){
   assert.ok(Math.abs((s.deskX-s.x)-Math.sin(s.yaw)*.78)<1e-6);
   assert.ok(Math.abs((s.deskZ-s.z)-Math.cos(s.yaw)*.78)<1e-6);
   assert.equal(Math.abs(Math.sin(s.yaw))>.99,cross);
  }
 }
});

test('board reflectors and their baked contribution switch together without leaking into the next map',t=>{
 const {campus,scene,dispose}=campusScene();t.after(dispose);
 const lights=campus.fluorescents,mat=new T.MeshStandardMaterial(),quad=new T.Mesh(new T.PlaneGeometry(),mat);
 t.after(()=>{mat.dispose();quad.geometry.dispose();});
 lights.bind(quad);
 const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
 mat.onBeforeCompile(shader);
 const sample=map=>{
  campus.setMap(map);scene.updateMatrixWorld(true);
  let count=0;
  scene.traverseVisible(o=>{if(o.name==='chalkboard-floodlight')count++;});
  assert.equal(count,map==='classroom'?2:0);
  lights.activate(true,map,.21,.21);
  return shader.uniforms.schoolTubeField.value;
 };
 const texture=sample('classroom'),initial=texture.image.data.slice();
 assert.equal(sample('hotpot'),texture);
 assert.ok(initial.some((v,i)=>v!==texture.image.data[i]));
 assert.equal(sample('classroom'),texture);
 assert.deepEqual(texture.image.data,initial);
});

function eat(r,p,kind){
 const slot={id:0,action:kind,progress:2,heldBy:p.id};
 p._slots=[slot];p._drawnSlot=0;
 r._completeAction(p,slot);
}
const waste=r=>[...r.groundItems.values()].filter(item=>item.action==='foodWaste');
test('coach litter checks both door planes, the deck and the origin of food carried between seats',()=>{
 for(const stall of BUS_RESTROOM.stalls){
  const r=new SoloStudentRound({map:'bus'});r.start();
  const p=r.player;
  const place=(z,busDeck,id)=>{
   Object.assign(p,stallPoint(stall,.2,z),{busDeck,seated:false,seatId:null,_heldSource:{seatId:id}});
  };
  for(const id of [0,16,25]){
   place(0,0,id);eat(r,p,'drink');
   assert.equal(waste(r).length,0);
  }
  for(const [z,level] of [[stallFrontZ(stall)+.02,0],[0,1],[-1.3,0]]){
   place(z,level,stall.id);eat(r,p,'noodles');assert.equal(waste(r).length,0);
  }
  place(0,0,stall.id);eat(r,p,'burger');assert.equal(waste(r).length,0);
  place(0,0,stall.id);eat(r,p,'snack');assert.deepEqual(waste(r).map(w=>w.dish),['snack']);
 }
});
test('putting down and picking up food does not change passenger food into washroom stock or vice versa',()=>{
 for(const fromStall of [true,false]){
  const r=new SoloStudentRound({map:'bus'});r.start();const p=r.player,s=r.seats[BUS_SEATS.length];
  Object.assign(p,{x:s.x,z:s.z,busDeck:0,seated:false,seatId:null,_drawnSlot:0,_heldSource:{seatId:fromStall?s.id:0}});
  p._slots=[{id:0,action:'drink',heldBy:p.id,progress:0}];
  assert.ok(dropLoose(r));
  const body=[...r.groundItems.values()].find(v=>v.action==='drink');
  Object.assign(body,{x:p.x,y:s.supportHeight+.46,z:p.z});
  assert.ok(takeLoose(r,body.id,p));
  r._completeAction(p,p._slots[0]);
  assert.equal(waste(r).length,Number(fromStall));
 }
});
test('both players see one wrapper when the other player eats on the deck directly above',()=>{
 const room=new CampusRoom({map:'bus',seed:42});
 const host=room.join({rolePreference:'teacher'}),a=room.join({}),b=room.join({});
 room.begin(host);room.sim.stage='class';
 const r=room.sim,s=r.seats[BUS_SEATS.length+1];
 for(const [member,deck] of [[a,0],[b,1]]){
  const p=member.context.player;
  Object.assign(p,{x:s.x,z:s.z,busDeck:deck,seated:!deck,seatId:deck?null:s.id,_heldSource:{seatId:s.id}});
  eat(r,p,deck?'drink':'chips');
 }
 for(const member of [a,b,host])assert.deepEqual(room.snapshot(member).groundItems.filter(i=>i.action==='foodWaste').map(i=>[i.busDeck,i.dish]),[[0,'chips']]);
});
