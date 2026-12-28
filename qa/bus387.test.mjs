import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {BUS_SEATS,COACH_STORAGE,COACH_PANEL,coachPanelPose} from '../dist/bus-layout86.js';
import {drawerHandTarget} from '../dist/drawer-hand-target58.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {createBusRoom} from '../dist/bus-room86.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

const passengers=BUS_SEATS.filter(s=>s.surface==='bus-seat');
const tables=BUS_SEATS.filter(s=>s.surface==='bus-table');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
test('all passenger pulls clear the knees and use the same seat-local rail in the hand and the cabinet',()=>{
 assert.equal(passengers.length,34);
 for(const seat of passengers){
  const player={...seat,seatId:seat.id,seated:true,seatYaw:seat.yaw};
  let last=Infinity;
  for(const amount of [0,.04,.12,.33,.60,.80,1]){
   const pose=coachPanelPose(amount);
   assert.ok(pose.y<=last && pose.y>.03);
   last=pose.y;
   const hand=drawerHandTarget({player,drawer:{},seats:BUS_SEATS,map:'bus',amount});
   near(hand.handle.y,pose.gripY);
   near(hand.handle.z,seat.x-seat.deskX-pose.gripZ);
   assert.ok(-hand.handle.z>.82);
  }
  assert.ok(last+COACH_PANEL.height<COACH_STORAGE.shelf);
 }
});

test('both decks keep three independent item targets inside open locker shelves while the four table trays fold out',t=>{
 t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture());
 const scene=new T.Group(),helpers=hotpotHelpers(scene);
 const bus=createBusRoom({...helpers,scene,stationDoorModel:new T.Group(),bakeStatic:()=>{}});
 t.after(()=>{bus.dispose();helpers.dispose();});
 bus.setActive(true);
 const students=BUS_SEATS.map(s=>({seated:true,seatId:s.id,drawerOpen:true}));
 const update=()=>{
  for(let i=0;i<6;i++)bus.update({students,sceneElapsed:1},.14);
  scene.updateMatrixWorld(true);
 };
 const front=-COACH_STORAGE.depth/2;
 const sight=(seat,level)=>{
  const {target}=bus.cabinets.get(seat.id);
  const point=level.localToWorld(new T.Vector3(0,.025,0));
  const eye=new T.Vector3(seat.x,seat.supportHeight+1.43,seat.z);
  const ray=new T.Raycaster(eye,point.clone().sub(eye).normalize(),0,point.distanceTo(eye));
  return ray.intersectObject(target,true).length>0;
 };
 scene.updateMatrixWorld(true);
 for(const s of passengers){
  const rec=bus.cabinets.get(s.id);
  assert.equal(rec.foodAnchors.length,3);
  for(const level of rec.foodAnchors)assert.ok(sight(s,level));
 }
 update();
 for(const s of passengers){
  const {foodAnchor,foodAnchors,shelfSpace,drawer}=bus.cabinets.get(s.id);
  assert.ok(foodAnchor.visible);
  near(drawer.rotation.x,0);
  near(drawer.position.y,coachPanelPose(1).y);
  assert.ok(foodAnchor.position.z-shelfSpace.depth/2>front+.015);
  near(foodAnchor.position.y,COACH_STORAGE.shelf+.0125);
  for(const [i,level] of foodAnchors.entries()){
   near(level.position.x,(i-1)*shelfSpace.width);
   assert.ok(!sight(s,level),'unobstructed '+s.id+'/'+i);
  }
 }
 for(const s of tables)assert.ok(bus.cabinets.get(s.id).drawer.rotation.x < -1.5);
 students[0].drawerOpen=false;
 update();
 assert.equal(bus.cabinets.get(0).foodAnchor.visible,false);
 assert.equal(bus.cabinets.get(1).foodAnchor.visible,true);
 near(bus.cabinets.get(0).drawer.position.y,COACH_STORAGE.shelf);
});

test('the E and Q prompts distinguish a seat locker from the tabletop drawer',()=>{
 for(const seat of BUS_SEATS){
  const state={status:'playing',stage:'class',role:'student',seats:BUS_SEATS,map:'bus',player:{seated:true,seatId:seat.id},drawer:{open:false}};
  const noun=seat.surface==='bus-seat'?'柜门':'抽屉';
  assert.equal(interactionIntent(state,{kind:'desk'},'E').label,'打开'+noun);
  state.drawer.open=true;
  assert.equal(interactionIntent(state,{kind:'desk'},'Q').label,'关闭'+noun);
 }
});
