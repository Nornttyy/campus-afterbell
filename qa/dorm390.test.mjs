import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {DORM_ROOMS,DORM_ROOM_BOUNDS,DORM_BUNKS,DORM_PILLOW,DORM_CABINET,DORM_SEATS,dormRoomPoint,dormDoorPose} from '../dist/dorm-layout70.js';
import {createDormRoom} from '../dist/dorm-room70.js';
import {createLayoutContext} from '../dist/classroom-layout.js';
import {cameraControlApproach,cameraOptics,restAngles,surveillanceMounts} from '../dist/surveillance54.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

test('teacher and student can close and reopen each dorm door in the same session',()=>{
 const r=new CampusRoom({map:'dorm',seed:73,code:'391801'});
 const host=r.join({rolePreference:'teacher'}),guest=r.join({rolePreference:'student'});
 r.begin(host);r.tick(30);
 assert.equal(host.role,'teacher');assert.equal(guest.role,'student');
 const shut={1:0,2:0,3:0,4:0};
 assert.deepEqual(r.snapshot(host).dormDoors,shut,'countdown closes all four rooms');
 for(const {id} of DORM_ROOMS){
  for(const member of [host,guest]){
   const close=member===guest;
   const p=member.context.player;
   Object.assign(p,dormRoomPoint(id,0,.76),{seated:false,seatId:null,pitch:0});
   const handle=dormDoorPose(id,close?1:0).handle;
   p.yaw=Math.atan2(handle.x-p.x,handle.z-p.z);
   assert.ok(r.command(member,'setDoorUse',[true,close,id]),member.role+' '+id);
   r.tick(1.9);
   assert.equal(r.snapshot(member).interaction.kind,'dorm-door');
   assert.equal(r.snapshot(member).dormDoors[id],close?1:0);
   r.tick(.1);
   assert.equal(r.snapshot(member).dormDoors[id],close?1:0);
   assert.equal(r.snapshot(member).interaction.kind,null);
   r.tick(.5);
   const state=r.snapshot(host).dormDoors;
   assert.deepEqual(r.snapshot(guest).dormDoors,state);
   assert.deepEqual(state,{...shut,[id]:close?0:1});
  }
 }
 for(const args of [[0],[5],['4'],[2.5],[],[1,2]])assert.throws(()=>r.command(host,'toggleDormDoor',args),/无效宿舍/);
});

test('dorm window cameras look down the aisle and entrance controls remain reachable',()=>{
 const layout=createLayoutContext(DORM_SEATS),mounts=surveillanceMounts('dorm');
 for(const {id,yaw} of DORM_ROOMS){
  const m=mounts.find(m=>m.id==='dorm-'+id),end=dormRoomPoint(id,0,DORM_ROOM_BOUNDS.maxZ);
  assert.ok(Math.hypot(m.x-end.x,m.z-end.z)<.6);
  const a=restAngles(m),eye=cameraOptics(m,'dorm',a.yaw,a.pitch);
  assert.ok(eye.dx*Math.sin(yaw)+eye.dz*Math.cos(yaw)<-.9);
  const entrance=dormRoomPoint(id,0,0),p=cameraControlApproach(m,layout);
  assert.ok(p);
  assert.ok(Math.hypot(p.x-entrance.x,p.z-entrance.z)<1.9);
  assert.ok((p.x-m.panel.x)*Math.sin(m.panelYaw)+(p.z-m.panel.z)*Math.cos(m.panelYaw)>.5);
 }
});

test('cups and thermos sit on opposite ends, cloth stays behind the pillow away from the cupboard',()=>{
 const parent=new T.Group(),helpers=hotpotHelpers(parent),room=createDormRoom(helpers);
 try{
  parent.updateMatrixWorld(true);
  for(const {id} of DORM_ROOMS){
   const table=parent.getObjectByName('dorm-centre-table-'+id);
   const bottle=table.getObjectByName('dorm-thermos-'+id);
   for(const i of [0,1]){
    const cup=table.getObjectByName('dorm-cup-'+id+'-'+i);
    assert.equal(cup.position.y,bottle.position.y);
    assert.ok(cup.position.z>0&&bottle.position.z<0);
    assert.ok(new T.Box3().setFromObject(cup).getSize(new T.Vector3()).y>.15);
   }
  }
  for(const b of DORM_BUNKS.filter(b=>b.row===0)){
   const towel=parent.getObjectByName('dorm-towel-'+b.id);
   towel.geometry.computeBoundingBox();
   const ext=towel.geometry.boundingBox.clone().translate(towel.position);
   assert.ok(ext.max.z<-DORM_PILLOW.depth/2);
   assert.ok(ext.max.x<DORM_CABINET.x-DORM_CABINET.width/2);
   assert.ok(ext.max.y>2.20&&ext.max.y<2.33);
  }
 }finally{room.dispose();helpers.dispose();}
});
