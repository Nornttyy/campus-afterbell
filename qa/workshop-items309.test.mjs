import test from 'node:test';
import assert from 'node:assert/strict';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {ENERGY_ITEMS,ENERGY_VALUES,drawEnergy,isEnergy} from '../dist/workshop-items309.js';
import {createDeskHands,createDeskItem} from '../dist/game-actors.js';
import {equipLoose,coolerPoint} from '../dist/field-items116.js';
import {modelTriangles} from '../dist/model-budget64.js';

function fixture(map='classroom'){
 const r=new ClassroomRound({map,seed:73,target:10000,workshop:'curse'});
 r.start();
 r._advanceTeacher=()=>{};r._perceive=()=>{};
 for(const s of r.students)s._decisionAt=Infinity;
 r.teacher.x=40;r.teacher.z=40;
 return r;
}
test('workshop stock is opt-in and uses the 60/30/10 proportions with a private drawer RNG',()=>{
 const normal=new ClassroomRound(),active=fixture();
 for(let i=0;i<300;i++)assert.equal(isEnergy(normal._deskSlot(i%3).action),false);
 assert.equal(active.player._slots.length,normal.player._slots.length);
 const counts=Object.fromEntries(ENERGY_ITEMS.map(k=>[k,0]));
 for(let i=0;i<100;i++)counts[drawEnergy({_drawerRoll:()=>i/100})]++;
 assert.deepEqual(Object.values(counts),[60,30,10]);
 assert.equal(isEnergy(active.player._slots[2].action),true);
});
test('absorption requires an uninterrupted hold, consumes only one orb and leaves score, waste and food sound untouched',()=>{
 for(const kind of ENERGY_ITEMS){
  const r=fixture(),p=r.player,slot=p._slots[2];slot.action=kind;
  assert.ok(r.setDrawerOpen(true));assert.ok(r.takeSlot(2));
  assert.ok(r.hold(true));r.step(1.8);assert.equal(p._energy||0,0);
  r.releaseUse();assert.equal(slot.progress,0);assert.equal(slot.action,kind);
  assert.ok(r.hold(true));r.step(.7);assert.equal(p._energy||0,0);
  r.step(1.31);assert.equal(p._energy,ENERGY_VALUES[kind]);assert.equal(slot.action,null);
  assert.equal(p._drawnSlot,null);assert.equal(r.score,0);assert.equal(r.groundItems.size,0);
  assert.ok(!r.drainEvents().some(e=>['use-crunch','use-gulp','food-complete','complete'].includes(e.type)&&e.studentId===p.id));
  r.step(3.05);assert.ok(isEnergy(slot.action));assert.equal(p._energy,ENERGY_VALUES[kind]);
 }
});
test('full energy protects held orb and excess gain caps at 100',()=>{
 const r=fixture(),p=r.player;p._energy=100;
 r.setDrawerOpen(true);r.takeSlot(2);
 assert.equal(r.hold(true),false);r.step(2.1);assert.equal(p._drawnSlot,2);
 p._energy=98;assert.ok(r.hold(true));r.step(2.1);assert.equal(p._energy,100);
});
test('interruptions return a claimed orb to its desk or drop a loose orb',()=>{
 const r=fixture(),p=r.player,slot=p._slots[2],name=slot.action;
 r.setDrawerOpen(true);r.takeSlot(2);r.hold(true);r.step(1);r._stun(p,1);
 assert.equal(p._energy||0,0);assert.equal(slot.action,name);assert.equal(slot.progress,0);assert.equal(slot.heldBy,undefined);
 const loose=fixture();equipLoose(loose,loose.player,name);loose.hold(true);loose.step(.3);loose._stun(loose.player);
 assert.ok([...loose.groundItems.values()].some(item=>item.action===name));assert.equal(loose.player._energy||0,0);
});
test('lockers, hotpot drawers and field supply carts offer orbs without replacing mandatory dishes',()=>{
 for(const map of ['toilet','dorm','hotpot','bus']){
  const r=fixture(map);assert.ok(r.player._slots.some(s=>isEnergy(s.action)),map);
  if(map==='hotpot')assert.equal(r.player._slots[0].action,'hotpotPlate');
 }
 const r=fixture('playground'),p=r.player;Object.assign(p,coolerPoint(2),{seated:false});
 assert.ok(isEnergy(r.coolerSlots[2].action));
 assert.ok(r.setCoolerOpen(true,0));assert.ok(r.takeCoolerItem(2));
 assert.ok(r.hold(true));r.step(3.1);
 assert.ok(p._energy>=15);assert.ok(isEnergy(r.coolerSlots[2].action));
});
test('all three local orb models use the same held palm, contract while absorbing and hide on release',()=>{
 const hands=createDeskHands();
 for(const action of ENERGY_ITEMS){
  assert.ok(modelTriangles(createDeskItem(action))<8000);
  const held={action,carrying:true,holding:true,eating:true};
  hands.update(0,{...held,progress:0});const orb=hands.getProp(action),size=orb.scale.x;
  assert.equal(hands.getItemState().active,action);assert.equal(orb.visible,true);assert.equal(hands.getProp('drink').visible,false);
  hands.update(1.2,{...held,progress:.6});assert.ok(orb.scale.x<size*.6);
  hands.update(2,{action,carrying:false});assert.equal(orb.visible,false);
 }
});
