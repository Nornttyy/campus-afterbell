import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {SoloStudentRound} from '../dist/solo-round.js';
import {canSee,DEVELOPMENT_TUNING} from '../dist/classroom-rules.js';
import {actorEyePosition,createLayoutContext,createSeatLayout,updateLayoutDoors} from '../dist/classroom-layout.js';
import {advanceLoose,equipLoose,takeLoose} from '../dist/field-items116.js';
import {COOK_SECONDS,HOTPOT_RECIPES,ingredientAim,POT_MOUTH} from '../dist/hotpot-rules94.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {canTossDish,useVerb} from '../dist/round-guide287.js';
import {createDartPowder} from '../dist/dart-powder454.js';
import {SMOKE_RADIUS,smokeEnvelope,smokeBlocks,smokeBounds} from '../dist/smoke-physics.js';

function game(seed=73,map='hotpot'){
 const r=new SoloStudentRound({seed,map,target:9000});r.start();r.stage='class';r.teacher.visible=false;
 r._perceive=r._advanceTeacher=()=>{};
 for(const s of r.students)if(s!==r.player){s.visible=false;s._decisionAt=Infinity;}
 return r;
}
function place(p,s){
 Object.assign(p,{x:s.x,z:s.z,visible:true,caught:false,seatId:s.id,seated:true,captivity:'free',yaw:s.yaw,pitch:0});
}
function aim(p,t){
 const eye=actorEyePosition(p,'hotpot'),x=t.x-eye.x,z=t.z-eye.z;
 p.yaw=Math.atan2(x,z);p.pitch=Math.atan2(eye.y-POT_MOUTH.height,Math.hypot(x,z));
}
function serve(r,dish='beef',action='hotpotPlate'){
 const p=r.player,seat=r.seats.find(s=>s.tableId===0&&Math.abs(s.yaw)<.1)??r.seats[0];
 place(p,seat);equipLoose(r,p,action,dish);aim(p,r.hotpots[1]);
 return p;
}
function fly(r,time=1.6,step=1/60){
 for(let i=0;i<Math.round(time/step);i++){r.elapsed+=step;advanceLoose(r,step);}
}

test('both layouts let each raw serving travel across a table gap then cook in the destination alone',()=>{
 for(const seed of [6,73])for(const [dish,count] of Object.entries(HOTPOT_RECIPES)){
  const r=game(seed),p=serve(r,dish),b=r.hotpots[1],source=r.hotpots[0];
  assert.ok(Math.hypot(b.x-p.x,b.z-p.z)>POT_MOUTH.reach);
  assert.equal(ingredientAim(r,p),b);
  assert.equal(useVerb(r.snapshot()),'投掷食材');
  assert.ok(r.throwIngredient());assert.equal(r.throwIngredient(),false);
  const item=[...r.groundItems.values()][0];assert.ok(item.tossed&&item.looseServing);
  assert.ok(!takeLoose(r,item.id));assert.equal(p._drawnSlot,null);
  const y=item.y;fly(r,.18);
  const phase=r.snapshot().groundItems[0].tossPhase;
  assert.ok(phase>0&&phase<1);
  assert.ok(item.y>y);assert.equal(source.pieces.length+b.pieces.length,0);
  fly(r,1.4,seed===6?1/30:1/120);
  assert.equal(source.pieces.length,0);assert.equal(b.pieces.length,count);
  assert.ok(b.pieces.every(f=>f.dish===dish&&f.readyAt>COOK_SECONDS&&f.readyAt<COOK_SECONDS+1.25));
  assert.equal(r.groundItems.size,0);assert.equal(r.score,0);
  assert.equal(r.drainEvents().filter(e=>e.type==='hotpot-splash'&&e.potId===1).length,1);
 }
});

test('near the same pot E pours directly, primary throws an arc, and Q never cooks a plate',()=>{
 for(const seed of [6,73])for(const key of ['E','primary','Q']){
  const r=game(seed),p=serve(r),pot=r.hotpots[0];
  aim(p,pot);
  const state=r.snapshot(),target={kind:'hotpot',id:pot.id};
  assert.ok(canTossDish(state));
  const pour=interactionIntent(state,target,'E');
  assert.equal(pour?.label,'下锅');assert.deepEqual(pour.args,[true,pot.id]);
  assert.equal(interactionIntent(state,null,'E'),null);
  if(key==='primary'){
   assert.ok(r.throwIngredient());assert.equal(pot.pieces.length,0);
   assert.ok(r.snapshot().groundItems[0]?.tossed);
  }else{
   const action=interactionIntent(state,target,key);
   assert.ok(r[action.method](...action.args));
   assert.equal(pot.pieces.length,key==='E'?3:0);
   assert.ok(r.snapshot().groundItems.every(item=>!item.tossed));
  }
  assert.equal(p._drawnSlot,null);assert.equal(r.throwIngredient(),false);
  fly(r);assert.equal(pot.pieces.length,key==='Q'?0:3);
 }
});

test('a cooked bite stays a single ready piece, and looking down preserves eating',()=>{
 const r=game(),p=serve(r,'cabbage','hotpotBite');
 assert.ok(canTossDish(r.snapshot()));assert.equal(useVerb(r.snapshot()),'投掷涮菜');
 p.pitch=1.25;assert.ok(!canTossDish(r.snapshot()));assert.equal(useVerb(r.snapshot()),'吃涮菜');
 aim(p,r.hotpots[1]);assert.ok(r.throwIngredient());fly(r);
 const food=r.hotpots[1].pieces;assert.equal(food.length,1);assert.ok(food[0].readyAt<=r.elapsed);
 assert.equal(food[0].dish,'cabbage');assert.equal(r.score,0);
});

test('misses, capacity limits and physical screen collisions retain the original food, not a second serving',()=>{
 const r=game(),p=serve(r,'lotus');
 p.pitch=1.30;
 assert.ok(r.throwIngredient());fly(r,2.6);
 assert.ok(r.hotpots.every(t=>!t.pieces.length));
 const item=[...r.groundItems.values()][0];assert.ok(!item.tossed);
 assert.equal(item.dish,'lotus');assert.ok(takeLoose(r,item.id));
 assert.equal(p._slots[p._drawnSlot].dish,'lotus');assert.equal(r.groundItems.size,0);
 const full=game();serve(full,'beef');
 full.hotpots[1].pieces=Array.from({length:46},(_,id)=>({dish:'lotus',id,readyAt:13}));
 assert.ok(full.throwIngredient());fly(full,2);
 assert.equal(full.hotpots[1].pieces.length,46);
 assert.equal(full.groundItems.size,1);
 const screened=game(6),actor=screened.player;
 place(actor,screened.seats[7]);equipLoose(screened,actor,'hotpotPlate','luncheon');
 aim(actor,screened.hotpots[2]);assert.ok(screened.throwIngredient());fly(screened,2);
 assert.equal(screened.hotpots[2].pieces.length,0);
 assert.equal(screened.groundItems.size,1);
});

test('only free students during class may throw an ingredient and Q still drops it',()=>{
 const r=game(),p=serve(r);r.stage='prepare';assert.equal(r.throwIngredient(),false);
 r.stage='class';r.pause(true);assert.equal(r.throwIngredient(),false);r.pause(false);
 p.captivity='stunned';assert.equal(r.throwIngredient(),false);p.captivity='free';
 p._slots[0].heldBy=p.id+1;assert.equal(r.throwIngredient(),false);p._slots[0].heldBy=p.id;
 assert.ok(r.dropItem());assert.ok(![...r.groundItems.values()][0].tossed);
 fly(r);assert.ok(r.hotpots.every(t=>!t.pieces.length));
 const other=game(73,'classroom');equipLoose(other,other.player,'hotpotPlate','beef');
 assert.equal(other.throwIngredient(),false);
});

test('shared room owns both throws, their landing and cooking clocks, rejects forged destination and duplicate commands',()=>{
 const room=new CampusRoom({code:'pot454',seed:73,map:'hotpot'});
 const host=room.join({rolePreference:'teacher'}),one=room.join({}),two=room.join({});
 room.begin(host);const r=room.sim;r.stage='class';r._perceive=()=>{};
 const diners=r.seats.filter(s=>s.tableId===0);
 const expected=[];
 for(const [i,m] of [one,two].entries()){
  const p=m.context.player;
  place(p,diners[i]);assert.ok(room.command(m,'setDrawerOpen',[true]));assert.ok(room.command(m,'takeSlot',[0]));
  const dish=room.snapshot(m).drawer.source.dish;
  expected.push(...Array(HOTPOT_RECIPES[dish]).fill(dish));
  aim(p,r.hotpots[1]);
  assert.throws(()=>room.command(m,'throwIngredient',[1]),/投掷/);
  assert.ok(room.command(m,'throwIngredient',[]));assert.equal(room.command(m,'throwIngredient',[]),false);
 }
 const first=room.snapshot(host).groundItems;
 assert.equal(first.length,2);
 assert.ok(first.every(i=>i.tossed&&i.looseServing));assert.deepEqual(first,room.snapshot(two).groundItems);
 for(let i=0;i<32;i++)room.tick(.05);
 const seen=room.snapshot(host).hotpots[1].pieces;
 assert.deepEqual(seen.map(i=>i.dish).sort(),expected.sort());
 assert.equal(new Set(seen.map(f=>f.id)).size,expected.length);
 for(const m of [one,two]){
  assert.equal(room.snapshot(m).drawer.drawnSlot,null);
  assert.deepEqual(room.snapshot(m).hotpots[1].pieces,seen);
 }
});

test('the grown smoke envelope screens a new outer ray but leaves distant sightlines and expired clouds clear',()=>{
 const from={x:0,z:0,yaw:0},to={x:0,z:5};
 const s={...smokeEnvelope(2,4),remaining:4,x:2.12,z:2.5};
 assert.equal(DEVELOPMENT_TUNING.smokeRadius,SMOKE_RADIUS);assert.equal(SMOKE_RADIUS,2.25);
 assert.ok(canSee(from,to,[{...s,radius:1.9}]));
 assert.ok(!canSee(from,to,[s]));assert.ok(canSee(from,to,[{...s,x:2.26}]));
 assert.ok(canSee(from,to,[{...s,density:.2}]));assert.ok(canSee(from,to,[{...s,remaining:0}]));
});

test('dart dust follows flight samples, stops at the real impact and expires even after a one-packet hit',()=>{
 const r=game(73,'classroom'),p=r.player;
 Object.assign(p,{x:6.75,z:0,yaw:Math.PI/2,pitch:0,seated:false,caught:false,visible:true,captivity:'free'});
 equipLoose(r,p,'blowpipe');assert.ok(r.hold(true));r.step(.12);
 const events=r.drainEvents(),shot=events.find(e=>e.type==='dart-shot'),hit=events.find(e=>e.type==='dart-hit');
 assert.equal(hit.dartId,shot.dartId);assert.ok(Number.isFinite(hit.y)&&hit.x>shot.x&&hit.x<7.5);
 const scene=new T.Scene(),fx=createDartPowder(scene),state={status:'playing'};
 assert.equal(scene.children.length,0);fx.emit(shot);fx.emit(hit);fx.update(state,.016);
 const q=scene.children[0];assert.ok(q.visible&&q.geometry.drawRange.count>35);
 assert.ok(q.material.depthTest&&!q.material.depthWrite);
 const positions=q.geometry.attributes.position,colors=q.geometry.attributes.tint;
 for(let i=0;i<q.geometry.drawRange.count;i++){
  assert.ok(colors.getY(i)>colors.getX(i)&&colors.getY(i)>colors.getZ(i));
  assert.ok(positions.getX(i)<=hit.x+.08);
  assert.ok(q.geometry.attributes.style.getX(i)<=.074,'powder should stay fine near the reticle');
 }
 for(let i=0;i<11;i++)fx.update(state,.06);
 assert.equal(q.visible,false);
 fx.emit(shot);fx.update({...state,darts:[{id:shot.dartId,x:shot.x-2,y:shot.y,z:0}]},.01);
 assert.ok(q.visible&&q.geometry.drawRange.count>40);
 const prev=Array.from(positions.array);fx.update({...state,paused:true},.08);
 assert.deepEqual(Array.from(positions.array),prev);
 fx.update(null,0);assert.ok(!q.visible);
 fx.dispose();assert.equal(scene.children.length,0);
});

test('smoke respects a corridor partition, a live door in both directions and the floor of the upper coach',()=>{
 const c=createLayoutContext();
 const s={x:6.96,y:.075,z:-.5,radius:SMOKE_RADIUS};
 const hall=x=>[{x,z:s.z-.6},{x,z:s.z+.6}];
 assert.ok(smokeBlocks(s,...hall(6.5),c));
 assert.ok(!smokeBlocks(s,...hall(7.88),c));
 assert.equal(smokeBounds(s,c)[1],7.2);
 s.z=7;
 assert.ok(smokeBlocks(s,...hall(7.88),c));
 updateLayoutDoors(c,{frontDoorClosed:true});
 assert.ok(!smokeBlocks(s,...hall(7.88),c));
 updateLayoutDoors(c,{frontDoorClosed:false});
 assert.ok(smokeBlocks(s,...hall(7.88),c));
 const coach=createLayoutContext(createSeatLayout(73,null,'bus'));
 const cloud={x:3.06,y:.77,z:-13.28,radius:SMOKE_RADIUS};
 const line=y=>[{...cloud,x:2,y},{...cloud,x:4,y}];
 assert.ok(smokeBlocks(cloud,...line(1.60),coach,true));
 assert.ok(!smokeBlocks(cloud,...line(3.48),coach,true));
 const r=game(73,'bus');
 r.smokes=[{...cloud,age:2,remaining:5,density:1}];
 assert.deepEqual(r.snapshot().smokes[0].clip,smokeBounds(cloud,coach));
});

test('a very short dart flight includes its powder endpoints for the shooter, another student and the host',()=>{
 const room=new CampusRoom({code:'powder454',seed:73,map:'classroom'});
 const host=room.join({rolePreference:'teacher'}),shooter=room.join({}),other=room.join({});
 room.begin(host);const r=room.sim;r.stage='class';r._perceive=()=>{};
 const p=shooter.context.player;
 Object.assign(p,{x:6.33,z:1.8,visible:true,caught:false,seated:false,seatId:null,captivity:'free'});
 equipLoose(r,p,'blowpipe');
 assert.ok(room.command(shooter,'setLook',[Math.PI/2,0]));
 assert.ok(room.command(shooter,'hold',[true]));room.tick(.1);
 for(const m of [shooter,other,host]){
  const s=room.snapshot(m);
  assert.ok(!s.darts?.length);
  const v=s.events.filter(e=>e.type==='dart-shot'||e.type==='dart-hit');
  assert.deepEqual(v.map(e=>e.type),['dart-shot','dart-hit']);
  assert.equal(v[0].dartId,v[1].dartId);
  assert.ok(v.every(e=>[e.x,e.y,e.z].every(Number.isFinite)));
  assert.ok(v[1].x>v[0].x&&v[1].x<7.41);
  assert.ok(!room.snapshot(m).events.some(e=>e.dartId===v[0].dartId));
 }
});
