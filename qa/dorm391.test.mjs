import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {DORM_ROOMS,DORM_SHELL_SOLIDS,DORM_BEDS,DORM_BUNKS,DORM_RUNGS,DORM_SHELVES,DORM_CABINET,dormPoint,createDormRoom} from '../dist/dorm-room70.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {SoloStudentRound} from '../dist/solo-round.js';

function scene(t){
 const parent=new T.Group(),helpers=hotpotHelpers(parent),room=createDormRoom(helpers);
 parent.updateMatrixWorld(true);
 t.after(()=>{room.dispose();helpers.dispose()});
 return room;
}
test('dorm transoms stay glazed and fixed over all four swinging doors with hall trim only outside',t=>{
 const room=scene(t);
 for(const r of DORM_ROOMS){
  const header=DORM_SHELL_SOLIDS.find(s=>s.id==='dorm-room-'+r.id+'-entry-header');
  const centre=new T.Vector3((header.minX+header.maxX)/2,3.24,(header.minZ+header.maxZ)/2);
  const pane=room.group.getObjectByName('dorm-transom-'+r.id);
  const slab=room.group.getObjectByName('dorm-room-'+r.id+'-entry-left');
  const inner=room.group.getObjectByName(slab.name+'-inside');
  assert.notEqual(slab.material,inner.material);
  assert.equal(inner.material,room.group.getObjectByName('dorm-room-'+r.id+'-end').material);
  const first=pane.matrixWorld.clone();
  for(const fraction of [0,.5,1]){
   room.update({dormDoors:{[r.id]:fraction}});
   room.group.updateMatrixWorld(true);
   assert.ok(first.equals(pane.matrixWorld));
   const normal=new T.Vector3(Math.sin(r.yaw),0,Math.cos(r.yaw));
   const ray=new T.Raycaster(centre.clone().addScaledVector(normal,-.52),normal,0,1.05);
   const hits=ray.intersectObject(room.group,true).filter(hit=>hit.object.material.visible);
   assert.ok(hits.length&&hits.every(hit=>hit.object===pane));
   assert.ok(pane.material.transparent);
  }
 }
});
test('both sides of every dorm aisle allow climbing at the highest rung unless the bed is occupied',t=>{
 const room=scene(t);
 const r=new SoloStudentRound({map:'dorm',seed:73});r.start();
 const state=r.snapshot();
 state.students=[];
 Object.assign(state.player,{seated:false,seatId:null,lying:false,bedId:null});
 for(const bed of DORM_BEDS.filter(b=>b.level)){
  const bunk=DORM_BUNKS[bed.bunkId];
  const pos=dormPoint(bunk,.92,2.01);
  const origin=new T.Vector3(pos.x,1.5,pos.z);
  const top=dormPoint(bunk,.885,.745);
  const direction=new T.Vector3(top.x,DORM_RUNGS.at(-1),top.z).sub(origin).normalize();
  const ray=new T.Raycaster(origin,direction,0,2.15);
  const hit=ray.intersectObject(room.beds.get(bed.id).target,true)[0];
  assert.equal(hit?.object.name,'dorm-upper-ladder-target-'+bed.id);
  Object.assign(state.player,pos);
  const target={kind:'bed',id:bed.id};
  assert.equal(interactionIntent(state,target,'E')?.label,'上床');
  const occupant={id:state.player.id+101,seated:true,seatId:bed.id};
  assert.equal(interactionIntent({...state,students:[occupant]},target,'E'),null);
 }
});
test('snacks are fitted to the clear opening of each of the 64 shelf compartments',t=>{
 const room=scene(t);
 for(const cabinet of room.cabinets.values()){
  const {width,depth,height}=cabinet.shelfSpace;
  assert.ok(Math.abs(width+2*.034-DORM_CABINET.width)<1e-6);
  for(const [i,anchor] of cabinet.foodAnchors.entries()){
   const {y,z}=anchor.position;
   assert.ok(Math.abs(z+depth/2-DORM_CABINET.depth/2)<1e-6);
   assert.ok(Math.abs(z-depth/2+DORM_CABINET.depth/2-.034)<1e-6);
   assert.ok(Math.abs(y+.034+height-DORM_SHELVES[i+1])<1e-6);
  }
 }
});
