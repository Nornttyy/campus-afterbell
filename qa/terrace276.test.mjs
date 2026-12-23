import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {CLASSROOM,LAYOUT_PATTERNS,createSeatLayout,createLayoutContext,floorHeight,blocked} from '../dist/classroom-layout.js';
import {simulateLooseItems} from '../dist/loose-rigid-body200.js';
import {GROUND_ITEM_ANCHOR} from '../dist/ground-item-size191.js';

test('terraces are present under every seat and desktop, right up to the back wall',()=>{
 const {scene,campus,dispose}=campusScene();
 try{
  const boards=scene.getObjectByName('classroom-rear-display-group');
  const reportY=()=>boards.getWorldPosition(new T.Vector3()).y;
  campus.setMap('classroom');scene.updateMatrixWorld(true);
  const original=reportY();
  campus.setMap('tiered');scene.updateMatrixWorld(true);
  const ray=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,4);
  function surface(x,z){
   ray.ray.origin.set(x,3,z);
   const top=ray.intersectObject(campus.tiered,true)[0];
   return top?.point.y??0;
  }
  assert.ok(Math.abs(reportY()-original-1.26)<1e-6);
  for(const pattern of LAYOUT_PATTERNS){
   const seats=createSeatLayout(73,pattern,'tiered');
   campus.setLectureSurface(seats);scene.updateMatrixWorld(true);
   for(const s of seats){
    const target=floorHeight(s.x,s.z,'tiered',0,seats);
    for(const [x,z] of [[s.x,s.z],[s.deskX,s.deskZ],[s.deskX-.59,s.deskZ-.42],[s.deskX+.59,s.deskZ+.42]]){
     assert.ok(Math.abs(surface(x,z)-target)<.003,pattern+' seat '+s.id+' does not rest on its rendered landing');
    }
   }
  }
  campus.setLectureSurface(null);scene.updateMatrixWorld(true);
  for(let i=0;i<=12;i++){
   const x=CLASSROOM.maxX-.05-i*.10,z=7.35;
   assert.ok(Math.abs(surface(x,z)-.105*i)<.003,'corridor tread '+i);
   assert.ok(Math.abs(floorHeight(x,z,'tiered')-.105*i)<1e-6);
  }
  assert.equal(surface(-5,CLASSROOM.maxZ-.05).toFixed(2),'1.26');
  assert.equal(surface(0,-8),0,'terrace geometry must not overlap the lectern');
  campus.setMap('classroom');scene.updateMatrixWorld(true);
  assert.equal(reportY(),original);assert.equal(campus.tiered.visible,false);
 }finally{dispose();}
});

test('loose items stop on all four landings, including the top row near the wall',()=>{
 const map='tiered',layout=createLayoutContext(createSeatLayout(73,'rows-long',map));
 const groundItems=new Map();
 for(const [id,z] of [-4.7,-.68,2.4,7.56].entries()){
  groundItems.set(id,{id,x:0,z,y:id*.42+.62,action:'phone',age:0,yaw:0});
 }
 const round={map,layout,groundItems};
 for(let i=0;i<180;i++)simulateLooseItems(round,1/60,()=>[105,26,176]);
 for(const [id,item] of groundItems){
  assert.ok(item.settled,'landing '+id);
  assert.ok(Math.abs(item.y-GROUND_ITEM_ANCHOR-id*.42)<.002,'item fell through landing '+id);
 }
});

test('a loose phone dropped in the same aisle settles on the landing selected by each room',()=>{
 const map='tiered',rooms=[72,73,74].map(seed=>{
  const layout=createLayoutContext(createSeatLayout(seed,null,map));
  const groundItems=new Map([[0,{id:0,x:0,z:8.06,y:2.2,action:'phone',age:0,yaw:0}]]);
  return {map,layout,groundItems};
 });
 for(let i=0;i<200;i++)for(const r of rooms)simulateLooseItems(r,1/60,()=>[105,26,176]);
 for(const [index,r] of rooms.entries()){
  const item=r.groundItems.get(0),h=index===0?.63:1.26;
  assert.ok(item.settled,r.layout.tierPlan);
  assert.ok(Math.abs(item.y-GROUND_ITEM_ANCHOR-h)<.002,r.layout.tierPlan+' dropped at '+item.y);
 }
});

test('the first raised island steps down only on its aisle side',()=>{
 const ctx=createLayoutContext(createSeatLayout(72,'quads','tiered'));
 const h=(x,z)=>Math.round(floorHeight(x,z,'tiered',0,ctx)/.105);
 assert.deepEqual([2.17,2.38,2.56,2.66].map(x=>h(x,-4.03)),[0,1,2,3]);
 assert.deepEqual([-5.42,-5.30].map(z=>h(4.16,z)),[0,3]);
 assert.equal(blocked(4.16,-5.32,.07,ctx),true);
 assert.equal(blocked(2.56,-4.03,.07,ctx),false);
});
