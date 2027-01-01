import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound} from '../dist/solo-round.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {CLASS_START_TIMING} from '../dist/classroom-rules.js';
import {CORRIDOR,OFFICE,actorEyePosition} from '../dist/classroom-layout.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {lockedWaste,broomHooks,cleaningBins,restockLitter,showBroomUse} from '../dist/cleanup215.js';
import {canPick,spawnLoose} from '../dist/field-items116.js';

const hall=i=>i.x>=CORRIDOR.minX&&i.z>=CORRIDOR.minZ&&i.z<=CORRIDOR.maxZ;
const office=i=>i.x>=OFFICE.minX&&i.x<=OFFICE.maxX&&i.z>=OFFICE.minZ&&i.z<=OFFICE.maxZ;
const bin=cleaningBins.find(hall),binId='bin-'+cleaningBins.indexOf(bin);
const target=item=>item===bin?{kind:'clean-bin',id:binId}:{kind:'ground-item',id:item.id,action:item.action,litter:true};
function aim(p,item,dx=0,dz=-.9){
 Object.assign(p,{x:item.x+dx,z:item.z+dz,yaw:Math.atan2(-dx,-dz),seated:false,seatId:null});
 p.pitch=Math.atan2(actorEyePosition(p,'cleanup').y-item.y,Math.hypot(dx,dz));
}
function solo(seed=73){
 const r=createSoloRound({map:'cleanup',seed,role:'student'});
 r.start({gathering:true});
 return r;
}

test('11F: 34 classroom, ten corridor and six office packets fit the floor and have a clear approach',()=>{
 const locations=new Set();
 for(const seed of [0,1,73,106,929,7357,88317,0xFFFFFFFF]){
  const r=solo(seed),sites=r.cleanup.sites;
  assert.equal(sites.length,50);
  assert.equal(sites.filter(hall).length,10);
  assert.equal(sites.filter(office).length,6);
  assert.equal(sites.filter(p=>p.x<CORRIDOR.minX).length,34);
  assert.equal(r.groundItems.size,sites.length);
  assert.deepEqual([...r.groundItems.values()],[...solo(seed).groundItems.values()]);
  locations.add(sites.at(-1).z);
  for(const [i,s] of sites.entries()){
   assert.ok(!r._blocked(s.x,s.z,.20),JSON.stringify(s));
   assert.ok(sites.slice(i+1).every(p=>Math.hypot(p.x-s.x,p.z-s.z)>.52));
   assert.ok([[0,1],[0,-1],[1,0],[-1,0]].some(([x,z])=>{
    const from={x:s.x+x*.82,z:s.z+z*.82};
    return !r._blocked(from.x,from.z,.20)&&r._clearWallSegment(from,s);
   }));
  }
 }
 assert.ok(locations.size>1);
});

test('11F: lobby and countdown reject E, broom and bin requests until the first class tick',()=>{
 const r=solo(),p=r.player,outside=[...r.groundItems.values()].filter(i=>hall(i)||office(i));
 const pickup=i=>interactionIntent(r.snapshot(),target(i),'E');
 function locked(){
  p.broomHook=0;
  for(const i of outside){
   aim(p,i);
   assert.equal(pickup(i),null);
   assert.equal(canPick(r,p,i),false);
   assert.equal(r.takeGroundItem(i.id),false);
   assert.equal(r.setFixtureUse('sweep-'+i.id),false);
  }
  aim(p,bin,-.91,0);
  assert.deepEqual(r.snapshot().cleanup.ready,[true,false,true]);
  assert.equal(pickup(bin),null);
  assert.equal(r.setFixtureUse(binId),false);
  assert.equal(r.snapshot().fixtureUse,null);
  assert.equal(r.groundItems.size,50);
  assert.equal(r.cleanup.cleaned,0);
  assert.ok(r.cleanup.bins.every(time=>time==null));
  p.broomHook=null;
 }
 const entry={...p};
 locked();
 Object.assign(p,entry);
 assert.ok(r.startBell());assert.equal(r.stage,'seating');
 locked();
 r.step(CLASS_START_TIMING.seating-.06);
 assert.equal(r.stage,'seating');locked();
 r.step(.09);assert.equal(r.stage,'class');
 aim(p,bin,-.91,0);assert.equal(pickup(bin).method,'setFixtureUse');
 assert.ok(r.setFixtureUse(binId));r.step(.3);assert.ok(r.snapshot().cleanup.searching[1]);
 assert.ok(r.setFixtureUse(null));
 const i=outside[0];
 aim(p,i);p.broomHook=0;
 assert.equal(pickup(i).method,'takeGroundItem');
 assert.ok(r.setFixtureUse('sweep-'+i.id));
 assert.ok(r.takeGroundItem(i.id));assert.equal(r.fixtureUses.has(p),false);
});

test('11F: a locked packet is still drawn, and a dropped wrapper cannot bypass the lock',()=>{
 const r=solo(),p=r.player;
 const inside=[...r.groundItems.values()].find(i=>!hall(i));
 aim(p,inside);assert.ok(r.takeGroundItem(inside.id));
 aim(p,bin,-2.2,0);
 assert.ok(r.dropItem());
 const dropped=[...r.groundItems.values()].find(i=>i.action==='foodWaste'&&!i.litterSite);
 assert.ok(dropped&&hall(dropped));
 assert.ok(r.snapshot().groundItems.some(i=>i.id===dropped.id));
 assert.equal(r.takeGroundItem(dropped.id),false);
 // A regular item at the same location is unaffected.
 dropped.action='drink';
 assert.ok(r.takeGroundItem(dropped.id));
});

test('11F: the room host checks every client, preserves lobby locks on rejoin, then unlocks both actions',()=>{
 const room=new CampusRoom({code:'114488',map:'cleanup',seed:73});
 const host=room.join({rolePreference:'teacher'}),a=room.join({}),b=room.join({});
 const sim=room.sim;
 const packet=[...sim.groundItems.values()].find(hall),sweep='sweep-'+packet.id;
 const work=(m,id)=>room.command(m,'setFixtureUse',[id]);
 function rejected(){
  for(const m of [a,b]){
   assert.equal(room.snapshot(m).cleanup.ready[1],false);
   const p=m.context.player;
   aim(p,bin,-.9,0);
   assert.equal(work(m,binId),false);
   aim(p,packet);
   assert.equal(room.command(m,'takeGroundItem',[packet.id]),false);
   if(p.broomHook!=null)assert.equal(work(m,sweep),false);
   assert.equal(room.snapshot(m).fixtureUse,null);
  }
 }
 rejected();room.disconnect(a);room.reconnect(a);rejected();
 assert.ok(room.begin(host));
 aim(a.context.player,broomHooks[0],.84,0);assert.ok(work(a,'hook-0'));
 rejected();
 room.tick(CLASS_START_TIMING.seating+.05);
 assert.equal(room.snapshot(a).stage,'class');
 assert.ok(work(a,sweep));
 aim(b.context.player,bin,-.9,0);assert.ok(work(b,binId));
 room.tick(2.1);
 assert.equal(room.snapshot(a).cleanup.ready[1],false);
 assert.ok(room.snapshot(b).cleanup.searching.every(v=>!v));
 room.tick(3);
 assert.ok(!sim.groundItems.has(packet.id));
 assert.equal(sim.cleanup.cleaned,1);
 assert.deepEqual(room.snapshot(a).groundItems,room.snapshot(b).groundItems);
 sim._finish('won','mischief');room.tick(6);
 assert.equal(room.snapshot(a).stage,'gathering');
 rejected();
});

test('11F: replacement packets use the same phase rule and classroom bins remain available',()=>{
 const r=solo(),p=r.player;
 aim(p,cleaningBins[0],0,-.9);
 assert.ok(r.setFixtureUse('bin-0'));r.step(2.1);
 assert.equal(r.snapshot().cleanup.ready[0],false);
 const h=[...r.groundItems.values()].find(hall);
 r.groundItems.delete(h.id);h.litterSite.next=0;restockLitter(r);
 const fresh=[...r.groundItems.values()].find(i=>i.litterSite===h.litterSite);
 assert.ok(fresh&&fresh.id!==h.id);aim(p,fresh);
 assert.equal(r.takeGroundItem(fresh.id),false);
});


test('11F: an old crosshair target cannot keep the sweep controls on before class',()=>{
 const r=solo(),p=r.player;
 const outer=[...r.groundItems.values()].find(hall);
 const inner=[...r.groundItems.values()].find(i=>!hall(i));
 p.broomHook=0;aim(p,outer);
 assert.equal(showBroomUse(r.snapshot(),null),false);
 assert.equal(showBroomUse(r.snapshot(),target(outer)),false);
 assert.equal(showBroomUse(r.snapshot(),target(inner)),true);
 aim(p,inner);assert.equal(showBroomUse(r.snapshot(),null),true);
 r._beginClass();aim(p,outer);
 assert.equal(showBroomUse(r.snapshot(),null),true);
 r._finish('won','mischief');
 assert.equal(r.snapshot().cleanup.ready[1],false);
 assert.equal(showBroomUse(r.snapshot(),target(outer)),false);
});

test('6F: a discarded wrapper is locked in the school hall only, not an ordinary snack or coach item',()=>{
 const r=createSoloRound({map:'toilet',seed:73,role:'student'});
 r.start({gathering:true});
 const p=r.player;
 Object.assign(p,{x:10,z:-1.7,yaw:0,pitch:.85});
 const i=spawnLoose(r,p,'foodWaste','chips');
 const packet=spawnLoose(r,p,'chips');
 assert.ok(hall(i));
 assert.equal(interactionIntent(r.snapshot(),target(i),'E'),null);
 assert.ok(!r.takeGroundItem(i.id)&&r.groundItems.has(i.id));
 assert.ok(canPick(r,p,packet));
 assert.equal(lockedWaste({map:'bus',stage:'gathering'},i),false);
 assert.equal(lockedWaste(r,{...i,x:0}),false);
 r._beginClass();aim(p,i);
 assert.equal(interactionIntent(r.snapshot(),target(i),'E')?.method,'takeGroundItem');
 assert.ok(r.takeGroundItem(i.id));
});
