import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createItemOutline} from '../dist/item-outline.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {createSoloRound} from '../dist/solo-round.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {actorEyePosition} from '../dist/classroom-layout.js';
import {advanceDeskDrawer,DESK_DRAWER_TRAVEL} from '../dist/drawer-hand-target58.js';
import {syncCleanupStock} from '../dist/cleanup-view215.js';

import {PLAYGROUND_LAYOUT} from '../dist/playground-layout70.js';
import {stallPoint} from '../dist/toilet-layout70.js';
import {dormRoomPoint,dormDoorPose} from '../dist/dorm-layout70.js';

const target={kind:'clean-drawer',id:'clean-drawer-2',open:false};
const stock={kind:'clean-stock',id:'clean-stock-2'};
function aimAtTray(player,seat,side=0){
 const dx=side,dz=1.5;
 Object.assign(player,{x:seat.deskX+dx,z:seat.deskZ+dz,seated:false,seatId:null});
 const eye=actorEyePosition(player,'cleanup');
 Object.assign(player,{yaw:Math.atan2(-dx,.60-dz),pitch:Math.atan2(eye.y-.71,Math.hypot(dx,.60-dz))});
}

test('cleanup drawer E and Q are explicit, including simultaneous requests from two clients',()=>{
 const room=new CampusRoom({code:'434000',map:'cleanup',seed:73});
 const host=room.join({rolePreference:'teacher'}),a=room.join({}),b=room.join({});
 room.begin(host);
 room.sim.stage='class';room.sim._seatingRoutes.clear();
 aimAtTray(a.context.player,room.sim.seats[2],-.18);
 aimAtTray(b.context.player,room.sim.seats[2],.18);
 const intent=(who,key,t=target)=>interactionIntent(room.snapshot(who),t,key);
 const send=(who,op)=>room.command(who,op.method,op.args);
 assert.equal(intent(a,'Q'),null);
 const openA=intent(a,'E'),openB=intent(b,'E');
 assert.equal(openA.label,'打开抽屉');
 assert.ok(send(a,openA));
 const snapshot=()=>room.snapshot(b).cleanup.drawers[2];
 const item=snapshot().stock;
 assert.ok(item);
 assert.equal(send(b,openB),false);
 assert.equal(snapshot().open,true);
 assert.equal(intent(a,'E'),null);
 const closeA=intent(a,'Q',stock),closeB=intent(b,'Q'),take=intent(b,'E',stock);
 assert.equal(take.label,'拿起');
 assert.equal(closeA.label,'关闭抽屉');
 assert.deepEqual(closeA,closeB);
 assert.ok(send(a,closeA));
 assert.equal(send(b,closeB),false);
 assert.equal(snapshot().open,false);
 assert.equal(send(b,take),false);
 assert.equal(intent(a,'E',stock),null);
 assert.ok(send(b,intent(b,'E')));
 assert.equal(snapshot().stock,item);
 assert.ok(send(b,take));
 assert.equal(send(a,take),false);
 assert.equal(snapshot().stock,null);
 assert.equal(room.snapshot(b).selected,item);
 assert.equal(intent(b,'Q',null).method,'dropItem');
 assert.ok(send(b,intent(b,'Q')));
 assert.equal(snapshot().open,false);
 assert.equal(room.snapshot(b).selected,item);
 assert.equal(intent(b,'Q',null).method,'dropItem');
 assert.equal(send(b,openB),false,'a full hand cannot take another item');
});

test('cleanup drawers keep stock through a reversal and release it when emptied',()=>{
 const tray={group:new T.Group(),open:0};
 const source=new T.Mesh(new T.BoxGeometry(1,.35,.56).translate(.1,.2,-.1),new T.MeshBasicMaterial());
 source.rotation.y=.25;source.visible=false;
 let clones=0;
 const template=()=>{clones++;return source;};
 const state={stock:'chips',open:true};
 let obj;
 for(const [opening,count] of [[true,16],[false,6],[true,30],[false,32]]){
  state.open=opening;
  for(let frame=0;frame<count;frame++){
   advanceDeskDrawer(tray,opening,1/60);
   tray.group.position.z=-tray.open*DESK_DRAWER_TRAVEL;
   syncCleanupStock(tray,state,template);
   obj??=tray.stockItem;
   assert.equal(obj,tray.stockItem);
   assert.equal(obj.parent,tray.group);
   assert.equal(obj.visible,tray.open>0);
   tray.group.updateMatrixWorld(true);
   const b=new T.Box3().setFromObject(obj,true);
   assert.ok(b.min.y>=.6609&&b.max.y<=.8051);
   assert.ok(b.min.x>=-.4301&&b.max.x<=.4301);
   assert.ok(b.min.z>=tray.group.position.z-.3551&&b.max.z<=tray.group.position.z-.0449);
   assert.ok(Math.abs(b.getCenter(new T.Vector3()).z-tray.group.position.z+.2)<1e-6);
  }
 }
 assert.equal(clones,1);
 assert.equal(obj.visible,false);
 assert.equal(source.visible,false);
 assert.equal(source.parent,null);
 assert.equal(obj.geometry,source.geometry);
 syncCleanupStock(tray,{stock:null},template);
 assert.equal(obj.parent,null);
 assert.equal(tray.stockItem,null);
});

test('both carts close on Q over the lid or an item, without dropping the new snack',()=>{
 const r=createSoloRound({map:'playground',role:'student',seed:73});r.start();
 for(const [id,cart] of PLAYGROUND_LAYOUT.coolers.entries()){
  Object.assign(r.player,{seated:false,seatId:null,x:cart.x+Math.sin(cart.yaw)*.9,z:cart.z+Math.cos(cart.yaw)*.9});
  const lid={kind:'cooler-lid',id},slot={kind:'cooler-item',id:id*3};
  const op=(key,t=lid)=>interactionIntent(r.snapshot(),t,key);
  const apply=({method,args})=>r[method](...args);
  assert.equal(op('Q'),null);
  assert.ok(apply(op('E')));
  assert.equal(op('E'),null);
  assert.deepEqual(op('Q',slot),op('Q'));
  assert.ok(apply(op('E',slot)));
  assert.equal(op('Q',null).method,'dropItem');
  assert.equal(op('Q',lid).method,'setCoolerOpen');
  assert.ok(apply(op('Q',lid)));
  assert.equal(r.snapshot().coolerLids[id],false);
  assert.notEqual(r.snapshot().drawer.drawnSlot,null);
  assert.equal(op('E',lid),null);
  assert.ok(r.dropItem());
 }
});

test('repeating E or Q during a swing or a timed dorm hold cannot invert the door or restart the timer',()=>{
 for(const map of ['bus','toilet','dorm']){
  const room=new CampusRoom({map,seed:42});
  const host=room.join({rolePreference:'teacher'}),a=room.join({});
  room.begin(host);room.tick(30);
  const p=a.context.player,dorm=map==='dorm',id=dorm?1:map==='bus'?38:0;
  const door={kind:dorm?'dorm-door':'toilet-door',id,open:false};
  if(map==='toilet'){
   const seat=room.sim.seats[id];
   Object.assign(p,{x:seat.x,z:seat.z,seatId:id,seated:true});
  }
  if(dorm)Object.assign(p,dormRoomPoint(id,0,.76),{seated:false,seatId:null});
  if(map==='bus')Object.assign(p,stallPoint(room.sim.seats[id],.5,2.12),{seated:false,seatId:null,busDeck:0});
  const intent=k=>interactionIntent(room.snapshot(a),door,k);
  const send=({method,args})=>room.command(a,method,args);
  for(const key of ['E','Q']){
   if(dorm){
    const {handle}=dormDoorPose(id,Number(door.open));
    p.yaw=Math.atan2(handle.x-p.x,handle.z-p.z);
   }
   const request=intent(key);
   assert.equal(request.label,key==='Q'?'关门':'开门',map);
   assert.equal(request.args[1],dorm?key==='Q':key==='E');
   assert.ok(send(request),map+' '+key);
   assert.throws(()=>room.command(a,request.method,[id,1]),/无效/);
   if(dorm){
    room.tick(1.5);
    assert.ok(send(request));
    room.tick(.49);
    assert.equal(room.snapshot(a).dormDoors[id],Number(door.open));
    room.tick(.01);
    assert.equal(room.snapshot(a).interaction.kind,null);
    assert.equal(room.snapshot(a).dormDoors[id],Number(door.open));
    assert.equal(send(request),false,map+' stale '+key);
    room.tick(.25);
    assert.equal(send(request),false,map+' in motion '+key);
    room.tick(.25);
   }else{
    assert.equal(send(request),false,map+' duplicate '+key);
    room.tick(.5);
   }
   const state=room.snapshot(a)[dorm?'dormDoors':'toiletDoors'][id];
   assert.ok(key==='E'?state>.95:state<.05,map+' '+key+' '+state);
   door.open=key==='E';
  }
 }
});

test('timed refills in an already open tray appear gradually without moving the base',()=>{
 const tray={group:new T.Group(),open:1};
 const model=new T.Mesh(new T.BoxGeometry(.14,.12,.18).translate(.01,-.06,.03));
 const drawer={open:true,stock:'drink'};
 const sample=dt=>{
  syncCleanupStock(tray,drawer,()=>model,.659,dt);
  tray.group.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(tray.stockItem,true);
  assert.ok(Math.abs(bounds.min.y-.661)<1e-6);
  assert.ok(Math.abs(bounds.getCenter(new T.Vector3()).z+.2)<1e-6);
  return bounds.getSize(new T.Vector3()).y;
 };
 const first=sample(.02),partial=sample(.07);
 assert.ok(first>0&&first<partial&&partial<.12);
 assert.equal(sample(0),partial);
 assert.ok(Math.abs(sample(.1)-.12)<1e-6);
 assert.equal(tray.stockReveal,null);
 syncCleanupStock(tray,null,()=>model,.659,0);
 assert.equal(tray.group.children.length,0);
});

test('the actual drawer lip clips the stock outline without outlining the tray or masking the item itself',()=>{
 let target=null,mask;
 const outline=createItemOutline({
  autoClear:true,getRenderTarget:()=>target,setRenderTarget:t=>target=t,
  getSize:s=>s.set(480,320),getClearAlpha:()=>1,getClearColor:c=>c.set(0),
  setClearColor(){},clear(){},render(scene){
   if(!target)return;
   mask=[];scene.traverseVisible(o=>{if(o.isMesh)mask.push(o);});
  }
 });
 const tray=new T.Group(),lip=new T.Mesh(new T.BoxGeometry(1,.16,.02));
 lip.visible=false;lip.userData.rigidInstanceSource=true;
 const stock=new T.Group(),food=new T.Mesh(new T.BoxGeometry(.14,.04,.18));
 stock.userData.stockAction='chips';stock.add(food);
 tray.add(lip,stock);
 const camera=new T.PerspectiveCamera();
 const desk=new T.Mesh(new T.BoxGeometry(1.2,.04,.8));
 outline.select(stock,[tray,desk]);
 outline.render(camera);
 assert.equal(mask.length,3);
 assert.equal(mask[2].geometry,desk.geometry);
 const [item,blocker]=mask;
 assert.equal(item.geometry,food.geometry);
 assert.equal(item.material.color.getHex(),0xff0000);
 assert.equal(blocker.material.color.getHex(),0);
 assert.ok(blocker.material.depthTest&&blocker.material.depthWrite);
 assert.equal(blocker.geometry,lip.geometry);
 tray.position.z=-.4;outline.render(camera);
 assert.equal(mask[1],blocker);
 assert.equal(blocker.matrixWorld.elements[14],-.4);
 outline.select(tray,[desk]);outline.render(camera);
 assert.deepEqual(mask.map(m=>m.geometry),[lip.geometry,desk.geometry]);
 outline.select(stock);outline.render(camera);
 assert.deepEqual(mask.map(m=>m.geometry),[food.geometry]);
 outline.dispose();desk.geometry.dispose();desk.material.dispose();lip.geometry.dispose();lip.material.dispose();food.geometry.dispose();food.material.dispose();
});
