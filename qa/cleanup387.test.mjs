import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Raycaster,Vector3} from '../dist/vendor/three.module.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {createSoloRound} from '../dist/solo-round.js';
import {CORRIDOR,actorEyePosition} from '../dist/classroom-layout.js';
import {broomHooks,cleaningBins} from '../dist/cleanup215.js';
import {looseItemView} from '../dist/field-fixtures116.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {useVerb} from '../dist/round-guide287.js';

function party(){
 const room=new CampusRoom({code:'clean387',map:'cleanup',seed:106});
 const teacher=room.join({rolePreference:'teacher'}),a=room.join({}),b=room.join({});
 room.begin(teacher);room.sim._beginClass();
 return {room,a,b};
}
function aim(p,at,dx,dz,height=at.y){
 Object.assign(p,{x:at.x+dx,z:at.z+dz,seated:false,seatId:null,yaw:Math.atan2(-dx,-dz)});
 p.pitch=Math.atan2(actorEyePosition(p,'cleanup').y-height,Math.hypot(dx,dz));
}
const discoveries=r=>[...r.groundItems.values()].filter(i=>!i.litterSite);

test('11F: a visible packet at the pickup limit supports a whole sweep and separate collection',()=>{
 const r=createSoloRound({map:'cleanup',role:'student',seed:106});
 r.start();
 aim(r.player,broomHooks[0],.8,0);
 assert.ok(r.setFixtureUse('hook-0'));
 const packet=[...r.groundItems.values()].find(i=>i.x>=CORRIDOR.minX&&i.z<0),id='sweep-'+packet.id;
 const scene=new Scene(),items=looseItemView(scene);
 items.update([...r.groundItems.values()]);scene.updateMatrixWorld(true);
 aim(r.player,packet,0,-2.1,.045);
 const state=r.snapshot(),p=state.player,eye=new Vector3().copy(actorEyePosition(p,r.map));
 const ray=new Raycaster(eye,new Vector3(0,-Math.sin(p.pitch),Math.cos(p.pitch)),0,2.5);
 assert.ok(eye.distanceTo(packet)>2.55);
 assert.ok(ray.intersectObject(items.get(packet.id),true).length);
 assert.equal(interactionIntent(state,{kind:'ground-item',id:packet.id,litter:true},'E').method,'takeGroundItem');
 assert.equal(useVerb(state),'清扫');
 assert.ok(r.setFixtureUse(id));r.step(4.9);
 assert.ok(r.snapshot().fixtureUse.progress>.97);
 assert.ok(r.groundItems.has(packet.id));
 r.step(.15);
 const [found]=discoveries(r);
 assert.deepEqual([found.x,found.z],[packet.x,packet.z]);
 assert.equal(r.snapshot().drawer.drawnSlot,null);
 aim(r.player,found,0,-1.2);
 assert.ok(r.takeGroundItem(found.id));
 assert.equal(r.snapshot().selected,found.action);
 assert.equal(r.player.broomHook,0);
});

test('11F: direct pickup cancels an active sweep for both clients without creating a second reward',()=>{
 const {room,a,b}=party(),pa=a.context.player,pb=b.context.player;
 aim(pa,broomHooks[0],.8,0);
 assert.ok(room.command(a,'setFixtureUse',['hook-0']));
 const packet=[...room.sim.groundItems.values()].find(i=>i.x>=CORRIDOR.minX&&i.z<0),id='sweep-'+packet.id;
 aim(pa,packet,0,-2.4);
 assert.equal(room.command(a,'setFixtureUse',[id]),false);
 aim(pa,packet,0,-2.1,.045);
 assert.ok(room.command(a,'setFixtureUse',[id]));
 room.tick(.5);assert.ok(room.snapshot(a).fixtureUse.progress>0);
 aim(pb,packet,.65,0);
 assert.ok(room.command(b,'takeGroundItem',[packet.id]));
 assert.equal(room.snapshot(a).fixtureUse,null);
 assert.equal(room.snapshot(b).selected,'foodWaste');
 assert.equal(room.command(a,'takeGroundItem',[packet.id]),false);
 room.tick(5);
 assert.equal(room.sim.cleanup.cleaned,0);
 assert.equal(discoveries(room.sim).length,0);
});

test('11F: reconnect keeps the borrowed broom but clears held input, and rematch returns it',()=>{
 const {room,a,b}=party(),p=a.context.player;
 aim(p,broomHooks[0],.8,0);
 assert.ok(room.command(a,'setFixtureUse',['hook-0']));
 const packet=[...room.sim.groundItems.values()].find(i=>i.x>=CORRIDOR.minX&&i.z<0),id='sweep-'+packet.id;
 aim(p,packet,0,-1.2);
 assert.ok(room.command(a,'setFixtureUse',[id]));
 room.tick(.8);assert.ok(room.snapshot(a).fixtureUse.progress>.15);
 room.disconnect(a);room.reconnect(a);
 assert.equal(room.snapshot(a).fixtureUse,null);
 assert.equal(room.snapshot(a).player.broomHook,0);
 assert.ok(room.command(a,'setFixtureUse',[id]));
 room.tick(.2);assert.ok(room.snapshot(a).fixtureUse.progress<.05);
 room.sim._finish('won','mischief');room.tick(6);
 const state=room.snapshot(a);
 assert.equal(state.stage,'gathering');assert.equal(state.player.broomHook,null);
 assert.equal(state.fixtureUse,null);assert.equal(state.cleanup.cleaned,0);
 assert.deepEqual(state.groundItems,room.snapshot(b).groundItems);
 assert.ok(state.groundItems.every(i=>i.litter));
});

test('11F: zero refill time still resolves one shared search, then allows an immediate new attempt',()=>{
 const {room,a,b}=party(),bin=cleaningBins[1];
 room.sim.tuning.binCooldown=0;
 const search=m=>room.command(m,'setFixtureUse',['bin-1']);
 for(const m of [a,b])aim(m.context.player,bin,-.9,0);
 assert.ok(search(a));assert.ok(search(b));room.tick(2.02);
 assert.equal(discoveries(room.sim).length,1);
 assert.ok(room.snapshot(a).cleanup.ready[1]);
 assert.ok(search(a));room.tick(.5);assert.ok(search(b));room.tick(1.52);
 assert.equal(room.snapshot(b).fixtureUse,null);
 assert.equal(discoveries(room.sim).length,2);
 assert.deepEqual(room.snapshot(a).groundItems,room.snapshot(b).groundItems);
 room.tick(1);assert.equal(discoveries(room.sim).length,2);
});

test('11F: replenished bins leave distinct pickups, with a physical drop on overflow',()=>{
 const {room,a,b}=party(),r=room.sim;
 r.tuning.binCooldown=.1;r.tuning.binSeconds=.2;
 for(const [index,bin] of cleaningBins.entries()){
  const dx=Math.sin(bin.yaw),dz=Math.cos(bin.yaw);
  for(const m of [a,b])aim(m.context.player,bin,.95*dx,.95*dz);
  for(let n=0;n<4;n++){
   assert.ok(room.command(a,'setFixtureUse',['bin-'+index]));
   room.tick(.22);
   assert.equal(room.command(b,'setFixtureUse',['bin-'+index]),false);
   room.tick(.12);
  }
  const finds=discoveries(r);
  assert.equal(finds.length,4);
  assert.ok(finds[3].age>0&&finds[3].y>.1);
  room.tick(2);
  for(const [i,point] of finds.entries()){
   assert.ok(!r._blocked(point.x,point.z,.15));
   for(const other of finds.slice(i+1))assert.ok(Math.hypot(point.x-other.x,point.z-other.z)>.15);
  }
  if(index===0){
   assert.ok(room.command(a,'takeGroundItem',[finds[1].id]));
   assert.equal(room.command(b,'takeGroundItem',[finds[1].id]),false);
   assert.ok(room.command(b,'takeGroundItem',[finds[2].id]));
  }
  for(const point of finds)r.groundItems.delete(point.id);
 }
});
