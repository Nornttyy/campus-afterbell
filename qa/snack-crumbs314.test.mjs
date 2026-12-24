import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Vector3,Group,PerspectiveCamera} from '../dist/vendor/three.module.js';
import {FOOD_ACTIONS} from '../dist/classroom-rules.js';
import {createItemEffects50} from '../dist/item-effects50.js';
function rig(){
 const scene=new Group(),camera=new PerspectiveCamera(),actor={group:new Group(),bones:{Head:new Group()}};
 actor.group.add(actor.bones.Head);
 actor.group.position.set(4,1.3,3);
 const fx=createItemEffects50(scene,{camera,getActor:()=>actor});
 const mesh=scene.getObjectByName('snack-crumbs');
 const state={role:'student',status:'playing',stage:'class',map:'classroom',player:{id:2,eating:true},
  holding:true,selected:'drink',drawer:{drawnSlot:0},students:[]};
 function at(t){
  state.sceneElapsed=t;
  fx.update(state);
  const m=new Matrix4();
  return Array.from({length:mesh.count},(_,i)=>{
   mesh.getMatrixAt(i,m);
   return {pos:new Vector3().setFromMatrixPosition(m),size:new Vector3().setFromMatrixScale(m).length()};
  });
 }
 return {state,at,mesh,actor,fx};
}
test('all eight meals and drinks scatter throughout use, idle and non-food uses stay quiet',()=>{
 const {at,state,fx}=rig();
 for(const kind of FOOD_ACTIONS){
  state.selected=kind;
  state.player.eating=false;
  assert.equal(at(0).length,0);
  state.player.eating=true;
  assert.equal(at(.01).length,1);
  for(let i=1;i<=15;i++)assert.ok(at(i*.1).length>=2,kind);
  state.player.eating=false;
  assert.equal(at(1.81).length,0);
 }
 state.player.eating=true;
 for(const kind of ['gum','phone','pen','foodWaste','hotpotPlate','energySmall']){
  state.selected=kind;assert.equal(at(2).length,0);
 }
 state.selected='drink';state.drawer.drawnSlot=null;
 assert.equal(at(3).length,0);
 fx.dispose();
});
test('each particle flies straight, shrinks, and vanishes exactly 300 ms after birth',()=>{
 const {at,state,fx}=rig();
 const first=at(10)[0];
 state.player.eating=false;
 const halfway=at(10.125)[0],small=at(10.25)[0];
 assert.ok(small.pos.distanceTo(first.pos)>.02);
 assert.ok(first.pos.clone().lerp(small.pos,.5).distanceTo(halfway.pos)<1e-6);
 assert.ok(small.size<first.size*.5);
 assert.ok(at(10.299)[0].size<first.size*.01);
 assert.equal(at(10.30).length,0);
 fx.dispose();
});
test('particles surround the bite point, pause in place, and clear on interruption or leaving',()=>{
 const {at,state,fx,mesh}=rig();
 const sectors=new Set();
 for(let i=0;i<24;i++){
  for(const {pos} of at(i/30))sectors.add((pos.x>.009?1:0)+(pos.y>-.014?2:0));
 }
 assert.equal(sectors.size,4);
 const frozen=at(.8);state.paused=true;
 assert.deepEqual(at(.95),frozen);
 state.paused=false;state.player.stunLeft=1;
 assert.equal(at(1.1).length,0);
 state.player.stunLeft=0;
 assert.equal(at(99).length,1);
 fx.update(null);assert.equal(mesh.count,0);
 assert.equal(at(0).length,1);
 state.stage='dismissal';assert.equal(at(.04).length,0);
 fx.dispose();assert.equal(mesh.parent,null);
});
test('one stream per mouth in student and teacher views, including a moving remote student',()=>{
 const {at,state,fx,actor}=rig();
 const bot={id:2,eating:true,carrying:true,heldAction:'snack',visible:true};
 state.students=[bot];
 assert.equal(at(0).length,1);
 state.role='teacher';state.player={id:-1};
 const first=at(.1);assert.ok(first.some(p=>p.pos.x>3.5));
 actor.group.position.x=9;
 assert.ok(at(.2).some(p=>p.pos.x>8.5));
 bot.visible=false;assert.equal(at(.51).length,0);
 bot.visible=true;bot.captivity='bound';assert.equal(at(.6).length,0);
 fx.dispose();
});
