import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,BoxGeometry,Matrix4,Vector3,Group,PerspectiveCamera} from '../dist/vendor/three.module.js';
import {FOOD_ACTIONS} from '../dist/classroom-rules.js';
import {createItemEffects50} from '../dist/item-effects50.js';
import {createDeskItem} from '../dist/game-actors.js';
import {setHeldDish} from '../dist/hotpot-food94.js';
function rig(){
 const scene=new Group(),camera=new PerspectiveCamera(),actor={group:new Group(),bones:{Head:new Group()}};
 const food=new Mesh(new BoxGeometry(.12,.18,.07)),remote=food.clone();
 actor.getHeldFood=()=>remote;
 actor.group.add(actor.bones.Head,remote);
 scene.add(food,actor.group);
 actor.group.position.set(4,1.3,3);
 const fx=createItemEffects50(scene,{camera,getActor:()=>actor});
 const mesh=scene.getObjectByName('snack-crumbs');
 const state={role:'student',status:'playing',stage:'class',map:'classroom',player:{id:2,eating:true},
  holding:true,selected:'drink',drawer:{drawnSlot:0},students:[]};
 function at(t){
  state.sceneElapsed=t;
  fx.update(state,food);
  const m=new Matrix4();
  return Array.from({length:mesh.count},(_,i)=>{
   mesh.getMatrixAt(i,m);
   return {pos:new Vector3().setFromMatrixPosition(m),size:new Vector3().setFromMatrixScale(m).length()};
  });
 }
 return {state,at,mesh,actor,fx,food,remote,camera};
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
 const sectors=new Set(),start=at(0)[0].pos;
 for(let i=0;i<24;i++){
  for(const {pos} of at(i/30))if(!pos.equals(start))sectors.add((pos.x>start.x?1:0)+(pos.y>start.y?2:0));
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
test('one stream per food item in student and teacher views, including a moving remote student',()=>{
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

function first(mesh){
 const m=new Matrix4();
 assert.equal(mesh.count,1);
 mesh.getMatrixAt(0,m);
 return new Vector3().setFromMatrixPosition(m);
}
test('a rotated and translated grip emits from its pouch seam, even after the camera moves',()=>{
 const {food,camera,at,state,fx}=rig();
 state.selected='chips';
 food.position.set(2,.65,-3);food.rotation.set(-1,.15,.44);
 food.scale.set(1.12,.92,.81);
 const seam=()=>food.localToWorld(new Vector3(0,.09,0));
 assert.ok(at(0)[0].pos.distanceTo(seam())<1e-6);
 food.position.z+=.15;food.rotation.y+=1.5;
 camera.position.x=-4;camera.rotation.y=.78;
 const next=at(.4);
 assert.equal(next.length,1);
 assert.ok(next[0].pos.distanceTo(seam())<1e-6);
 food.visible=false;
 assert.equal(at(.71).length,0);
 fx.dispose();
});
test('lid emitter scales with the actual held can and stays in the hands depth pass',()=>{
 const scene=new Group(),viewAnchor=new Group(),camera=new PerspectiveCamera();
 const prop=createDeskItem('drink'),grip=new Group();
 viewAnchor.add(grip);grip.add(prop);
 viewAnchor.position.set(-3,1.5,2);viewAnchor.rotation.y=1.62;
 grip.rotation.set(.14,.35,1.07);grip.position.set(-.21,-.32,-.1);
 prop.children[0].scale.set(.77,.86,.77);
 const fx=createItemEffects50(scene,{viewAnchor,camera});
 const state={status:'playing',stage:'class',role:'student',player:{id:2,eating:true},
  drawer:{drawnSlot:0},selected:'drink',elapsed:0};
 const local=viewAnchor.getObjectByName('held-food-crumbs');
 fx.update(state,prop);
 assert.equal(scene.getObjectByName('snack-crumbs').count,0);
 const point=prop.worldToLocal(viewAnchor.localToWorld(first(local)));
 assert.ok(Math.abs(point.y-.0633*.86)<.001&&Math.abs(point.z+.016*.77)<.001);
 assert.ok(Math.abs(point.x)<.001);
 state.elapsed=.4;fx.update(state,null);assert.equal(local.count,0);
 fx.dispose();assert.equal(local.parent,null);
});
test('observer emission follows the hand model independently of the head and stops if it is hidden',()=>{
 const {state,actor,remote,at,fx}=rig();
 state.role='teacher';state.player={id:-1};
 state.students=[{id:3,carrying:true,eating:true,heldAction:'snack'}];
 actor.bones.Head.position.set(0,3,0);
 remote.position.set(.34,.54,.26);remote.rotation.x=.5;
 const origin=()=>remote.localToWorld(new Vector3(0,.09,0));
 assert.ok(at(0)[0].pos.distanceTo(origin())<1e-6);
 remote.position.x+=.85;actor.bones.Head.position.y+=1;
 assert.ok(at(.4)[0].pos.distanceTo(origin())<1e-6);
 remote.visible=false;assert.equal(at(.8).length,0);
 remote.visible=true;actor.group.visible=false;assert.equal(at(1).length,0);
 actor.group.visible=true;actor.getHeldFood=()=>null;assert.equal(at(1.4).length,0);
 fx.dispose();
});
test('swapping a hotpot bite remeasures its new fitted mesh',()=>{
 const {state,fx,mesh}=rig(),prop=createDeskItem('hotpotBite');
 state.selected='hotpotBite';
 for(const [i,dish] of ['beef','lotus','meatball'].entries()){
  setHeldDish(prop,dish);
  state.elapsed=i;fx.update(state,prop);
  const m=prop.children[0].children[0],sample=m.worldToLocal(first(mesh));
  assert.ok(Math.abs(sample.y-m.geometry.boundingBox.max.y)<1e-6);
 }
 fx.dispose();
});
