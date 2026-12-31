import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createSeatLayout,createLayoutContext,updateSpecialFurnitureCollisions} from '../dist/classroom-layout.js';
import {createPlaygroundRoom} from '../dist/playground-room70.js';
import {CART,PLAYGROUND_LAYOUT as field,vendingPoint,onRunningTrack} from '../dist/playground-layout70.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {createSoloRound} from '../dist/solo-round.js';
import {RADIO_SONGS,radioAnchor} from '../dist/campus-radio93.js';
import {advanceLoose,spawnLoose,coolerPoint} from '../dist/field-items116.js';
import {mountCooler} from '../dist/field-fixtures116.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {projectileVolumes} from '../dist/smoke-physics.js';

const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
const atSwitch=p=>Object.assign(p,{x:field.speaker.x,z:field.speaker.z+.91,seated:false,seatId:null,captivity:'free',caught:false});

test('all field seeds keep the old hurdle area clear, with one collision at the relocated PA foot',()=>{
 const {track:t,bounds}=field;
 assert.equal(field.bars.length,0);
 assert.deepEqual(radioAnchor('playground'),field.speaker);
 for(let seed=0;seed<6;seed++){
  const ctx=createLayoutContext(createSeatLayout(seed,null,'playground'),{map:'playground'});
  updateSpecialFurnitureCollisions(ctx,{posts:field.posts.slice(0,2+seed)});
  const solids=ctx.walkSolids;
  assert.ok(solids.every(o=>!/^practice-(bar|stand)/.test(o.id)));
  assert.equal(solids.filter(o=>o.id==='field-pa-base').length,1);
  const hits=z=>solids.some(o=>t.cx>=o.minX&&t.cx<=o.maxX&&z>=o.minZ&&z<=o.maxZ);
  assert.ok(!hits(bounds.minZ+1.06));
  const ground=bounds.minZ+10.26-(.335-.003)/Math.tan(.1611);
  assert.ok(hits(ground));near(ground,field.speaker.z-.105,.025);
  assert.ok(!onRunningTrack(t.cx,ground,t));
 }
});

test('four textured lanes reach the wall without a gap, a second floor or a widening wedge',()=>{
 const r=createPlaygroundRoom({includeSky:false,includeBackground:false});
 try{
  const {track:t,bounds}=r.layout,left=t.cx-t.outerRadius;
  r.group.updateMatrixWorld(true);
  const sample=(x,z,h)=>new T.Raycaster(new T.Vector3(x,.08,z),new T.Vector3(0,-1,0),0,.11)
   .intersectObject(r.group,true).filter(hit=>Math.abs(hit.point.y-h)<1e-5);
  for(const z of [bounds.minZ+.009,bounds.minZ+3,bounds.minZ+12,t.cz-t.straightHalf-5]){
   for(let i=0;i<4;i++){
    const x=left+(i+.421)*t.laneWidth,hits=sample(x,z,.004);
    assert.equal(hits.length,1);
    near(hits[0].uv.x,x/.85);near(hits[0].uv.y,z/.85);
   }
   for(let i=0;i<=4;i++)assert.ok(sample(left+i*t.laneWidth,z,.008).length>0);
  }
  for(const x of [left-.3,left+4.2,left+6])assert.equal(sample(x,bounds.minZ+10,.004).length,0);
 }finally{r.dispose();}
});

test('an interrupted change keeps the same song and every full press excludes the playing track',()=>{
 const r=createSoloRound({role:'student',map:'playground'});r.start();atSwitch(r.player);
 const intent=()=>interactionIntent(r.snapshot(),{kind:'radio'},'E');
 r._random=()=>0;
 assert.equal(intent().label,'打开播音器');assert.ok(r.setFixtureUse('radio'));r._advanceFixtures(2);
 const first=r.radio;assert.equal(first.track,RADIO_SONGS[0].id);assert.ok(intent().hold);
 assert.ok(r.setFixtureUse('radio'));r._advanceFixtures(1.9);r.setFixtureUse(null);r._advanceFixtures(.2);
 assert.equal(r.radio,first);
 for(let i=0;i<4;i++){
  const prev=r.radio;
  assert.ok(r.setFixtureUse('radio'));r._advanceFixtures(2);
  assert.notEqual(r.radio.track,prev.track);assert.equal(r.radio.activation,prev.activation+1);
 }
 r.reset();assert.equal(r.snapshot().radio,undefined);assert.equal(r.fixtureUses.size,0);
});

test('the room resolves racing switch requests once and teacher shutdown cancels a pending change',()=>{
 const room=new CampusRoom({code:'425203',seed:19,map:'playground'});
 const teacher=room.join({name:'师'}),a=room.join({name:'甲'}),b=room.join({name:'乙'});
 room.preference(teacher,{rolePreference:'teacher'});room.begin(teacher);
 for(let i=0;i<31;i++)room.tick(1);
 for(const m of [teacher,a,b])atSwitch(m.context.player);
 const hold=m=>room.command(m,'setFixtureUse',['radio']);
 assert.ok(hold(a));room.tick(2);
 const first=room.snapshot(teacher).radio;
 assert.ok(hold(b));assert.ok(hold(a));room.tick(2.08);
 const next=room.snapshot(b).radio;
 assert.equal(next.activation,first.activation+1);assert.notEqual(next.track,first.track);
 assert.equal(next.studentId,first.studentId);assert.ok(next.startedAt>first.startedAt);
 assert.deepEqual(room.snapshot(teacher).radio,next);assert.deepEqual(room.snapshot(a).radio,next);
 near(a.context.player._earnedPoints,.2);near(b.context.player._earnedPoints,0);
 assert.equal(room.sim.fixtureUses.size,0);
 assert.ok(hold(b));room.tick(1.91);assert.ok(room.command(teacher,'changeRadio',[false]));
 room.tick(1);assert.equal(room.snapshot(a).radio,undefined);assert.equal(room.snapshot(b).fixtureUse,null);
});

test('vending progress and button travel match, then the delivery is a separate object',()=>{
 const r=createSoloRound({map:'playground'}),v=field.vending[0];r.start();
 Object.assign(r.player,{x:v.x+1.05,z:v.z,seated:false});
 const view=createPlaygroundRoom({includeBackground:false,includeSky:false});
 try{
  const target=view.vendingTargets.get(v.id),start=target.button.position.clone();
  assert.ok(r.pressVendingButton(v.id));r._advanceFixtures(.5);
  const s=r.snapshot();near(s.fixtureUse.progress,.5);
  view.update(1,{},field.posts,0,s.fixtureUse);
  assert.ok(start.x-target.button.position.x>.02);assert.equal(r.groundItems.size,0);
  r.setFixtureUse(null);view.update(2);near(target.button.position.distanceTo(start),0);
  assert.ok(r.pressVendingButton(v.id));r._advanceFixtures(.99);assert.equal(r.groundItems.size,0);
  r._advanceFixtures(.01);r._advanceFixtures(1);
  assert.equal(r.groundItems.size,1);assert.equal(r.snapshot().drawer.drawnSlot,null);
  const item=r.groundItems.values().next().value;
  assert.ok(r.takeGroundItem(item.id));assert.equal(r.snapshot().selected,item.action);
  assert.ok(!r.takeGroundItem(item.id));
 }finally{view.dispose();}
});

test('every vending drop starts inside the open well, clears the lip and lands in front',()=>{
 const r=createSoloRound({map:'playground'});r.start();
 for(const v of field.vending){
  const outlet=vendingPoint(v,'outlet'),edge=v.x+v.depth/2;
  assert.ok(outlet.x<edge);
  const contains=b=>outlet.x>b.minX&&outlet.x<b.maxX&&outlet.y>b.minY&&outlet.y<b.maxY&&outlet.z>b.minZ&&outlet.z<b.maxZ;
  assert.ok(r.layout.walkSolids.some(contains));assert.ok(!projectileVolumes(r.map,r.layout).some(contains));
  Object.assign(r.player,{x:v.x+.93,z:v.z,seated:false});
  for(const action of ['snack','chips','drink','burger','banana','noodles','gum','smoke','flash']){
   r.groundItems.clear();
   const o=spawnLoose(r,r.player,action,null,v);
   near(o.x,outlet.x);near(o.y,outlet.y);near(o.z,outlet.z);
   for(let j=0;j<6;j++)advanceLoose(r,1/60);
   assert.ok(o.x>edge&&o.y>.25,action);
   for(let j=0;j<84;j++)advanceLoose(r,1/60);
   assert.ok(o.x>edge+.23&&o.x<edge+1.25&&o.y<.17,action);
  }
 }
});

test('each cooler rotates about the correct short edge, reverses mid-stroke and clears one slot at a time',()=>{
 const box=(m,p,[w,h,d],rotation,parent)=>{
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(...p);parent.add(o);return o;
 };
 const tools={mat:(color,opts)=>new T.MeshStandardMaterial({color,...opts}),box,
  rounded:(m,p,size,r,rot,parent)=>box(m,p,size,rot,parent),bakeStatic(){}};
 const contents=['drink','chips','burger'];
 for(const [id,cart] of field.coolers.entries()){
  const group=new T.Group(),view=mountCooler(group,tools,cart,id,null);
  const {slots,lid}=view;
  view.update(contents,false,.1);assert.ok(slots.every(s=>!s.visible));
  near(lid.position.x,CART.half*cart.hinge);near(lid.rotation.z,0);
  view.update(contents,true,.22);const halfAngle=Math.abs(lid.rotation.z);
  assert.ok(halfAngle>Math.PI/2&&halfAngle<Math.PI);
  view.update(contents,false,.06);assert.ok(Math.abs(lid.rotation.z)<halfAngle);
  view.update(contents,true,.5);near(lid.rotation.z,-cart.hinge*(Math.PI+CART.tilt));
  for(const [i,r] of slots.entries()){
   const target=coolerPoint(id*3+i);
   assert.ok(r.visible);near(r.position.x,target.x);near(r.position.z,target.z);
   near(new T.Box3().setFromObject(r,true).min.y,CART.floor);
  }
  const can=slots[0].children[0];view.update(['drink',null,'burger'],true,.05);
  assert.equal(slots[0].children[0],can);assert.deepEqual(slots.map(s=>s.visible),[true,false,true]);
  view.update(contents,false,.5);near(lid.rotation.z,0);assert.ok(slots.every(s=>!s.visible));
  group.getObjectByName('ice-cream-pushcart').traverse(o=>{
   if(!o.isMesh)return;
   o.geometry.dispose();for(const m of [o.material].flat())m.dispose();
  });
 }
});

test('only the return key closes an open lid from the folded end and only that cart closes',()=>{
 const r=createSoloRound({map:'playground'});r.start();
 const [v]=field.coolers;
 Object.assign(r.player,{x:v.x+.91,z:v.z,seated:false});
 assert.equal(interactionIntent(r.snapshot(),{kind:'cooler-lid',id:0},'E').label,'打开');
 assert.ok(r.setCoolerOpen(true));r.player.z+=2.48;
 assert.equal(interactionIntent(r.snapshot(),{kind:'cooler-lid',id:0},'E'),null);
 const op=interactionIntent(r.snapshot(),{kind:'cooler-lid',id:0},'Q');
 assert.equal(op.label,'关闭');assert.deepEqual(op.args,[false]);
 assert.equal(r.setCoolerOpen(true,1),false);
 assert.ok(r.setCoolerOpen(false));assert.equal(r.setCoolerOpen(true),true);
 r.player.z+=3;
 assert.equal(interactionIntent(r.snapshot(),{kind:'cooler-lid',id:0},'E'),null);
 assert.equal(r.setCoolerOpen(false),false);

});
