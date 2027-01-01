import test from 'node:test';
import assert from 'node:assert/strict';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {TOOL_CHANCE,TOOL_GUARANTEE,GADGETS,DRAWER_TOOLS,refillRoll,mealAt} from '../dist/supply-list439.js';
import {advanceLoose} from '../dist/field-items116.js';
import {PLAYGROUND_LAYOUT} from '../dist/playground-layout70.js';
import {finishCleaning,cleaningBins} from '../dist/cleanup215.js';
import {advancePoolStock} from '../dist/pool-stock.js';
import {isEnergy} from '../dist/workshop-items309.js';

const indoor=[...GADGETS,'fakeBell'],all=[...DRAWER_TOOLS,...indoor];
const outdoor=[...GADGETS,'smoke','flash'];
function play(map='classroom',workshop){
 const r=new ClassroomRound({map,seed:73,workshop});r.start();
 // Keep normal category rolls above the 10% gate, leaving the deadline
 // and all actual inventory updates in the round simulation.
 r._drawerRoll=()=>.86;r._supplyRoll=()=>.42;
 return r;
}
function refill(r,slots,index=0){
 Object.assign(slots[index],{action:null,readyAt:r.elapsed});
 r._refillDrawers();
 return slots[index].action;
}
function misses(r,slots,count,index=0){
 for(let i=0;i<count;i++)assert.ok(!all.includes(refill(r,slots,index)),r.map+' unexpected tool on '+(i+1));
}

test('fifteenth mixed refill is a tool across slots, with no streak from opening, returning, waiting, or snapshots',()=>{
 assert.equal(TOOL_GUARANTEE,15);assert.equal(TOOL_CHANCE,.10);
 for(const map of ['classroom','night','tiered','bus','toilet','dorm']){
  const r=play(map),slots=r.player._slots;
  const pool=slots.length===2?indoor:all;
  if(map==='dorm')assert.ok(r.setBedLying(false));
  assert.ok(r.setDrawerOpen(true));
  assert.ok(r.takeSlot(0));assert.ok(r.returnItem());
  assert.ok(r.setDrawerOpen(false));
  for(let i=1;i<=30;i++){
   const index=i%slots.length;
   Object.assign(slots[index],{action:null,readyAt:r.elapsed+1});
   r._refillDrawers();assert.equal(slots[index].action,null);
   r.elapsed+=1;r._refillDrawers();
   const first=slots[index].action;
   assert.equal(pool.includes(first),i%15===0,map+' #'+i+' '+first);
   r._refillDrawers();r.snapshot();r.snapshot();
   assert.equal(slots[index].action,first);
  }
 }
});

test('a natural hit resets only its desk, and same-tick replacements each count exactly once',()=>{
 const r=play(),a=r.player._slots,b=[...r.classSlotsBySeat.values()].find(x=>x!==a);
 misses(r,a,13);misses(r,b,14);
 r._drawerRoll=()=>.099999;
 assert.ok(all.includes(refill(r,a)));
 r._drawerRoll=()=>.10;
 assert.ok(all.includes(refill(r,b)));
 misses(r,a,13);
 for(const slot of a)Object.assign(slot,{action:null,readyAt:0});
 r._refillDrawers();
 assert.deepEqual(a.map(s=>all.includes(s.action)),[false,true,false]);
 misses(r,a,13);
 r.reset(73);r.start();
 misses(r,r.player._slots,14);
 assert.ok(all.includes(refill(r,r.player._slots)));
});

test('forced refills retain the complete local tool pool and independent stock die',()=>{
 for(const map of ['classroom','toilet','dorm','hotpot']){
  const r=play(map),pool=['dorm','toilet'].includes(map)?indoor:all;
  let draws=0;
  r._drawerRoll=()=>{draws++;return .95;};
  for(const [i,tool] of pool.entries()){
   r._supplyRoll=()=>(i+.5)/pool.length;
   misses(r,r.player._slots,14,1);
   assert.equal(refill(r,r.player._slots,1),tool);
  }
  assert.equal(draws,15*pool.length);
 }
});

test('mixed hotpot plates count while dedicated ingredients, energy, office lunch and lab food keep their roles',()=>{
 const r=play('hotpot','curse'),d=r.player._slots;
 r._drawerRoll=()=>.4;
 const office=[...r.officeSlotsByDesk.values()][0];
 for(let i=0;i<14;i++){
  assert.equal(refill(r,d,0),'hotpotPlate');assert.ok(isEnergy(refill(r,d,2)));
  assert.equal(refill(r,office),'lunch');
  assert.equal(refill(r,d,1),'hotpotPlate');
 }
 assert.ok(all.includes(refill(r,d,1)));assert.equal(d[1].dish,undefined);
 const lab=play('computer');
 misses(lab,lab.player._slots,32);
});

test('vending machines and carts each protect their own deliveries and a forced cart roll skips occupied tools',()=>{
 const r=play('playground'),v=PLAYGROUND_LAYOUT.vending;
 r._random=()=>.10001;
 function vend(machine){
  Object.assign(r.player,{x:machine.x+1.05,z:machine.z,seated:false});
  assert.ok(r.setFixtureUse(machine.id));r._advanceFixtures(1);
  const result=r.groundItems.get(r.nextGroundId-1);
  assert.equal(result.origin,machine.id);
  return result.action;
 }
 function cart(){
  const slots=r.coolerSlots;
  const i=slots[2];i.action=null;i.readyAt=0;
  advanceLoose(r,0);
  return i.action;
 }
 r.coolerSlots[0].action='invisibility';r.coolerSlots[1].action='shrink';
 for(let i=1;i<=14;i++){
  assert.ok(!outdoor.includes(vend(v[0])));
  assert.ok(!outdoor.includes(cart()));
 }
 assert.ok(!outdoor.includes(vend(v[1])));
 assert.equal(vend(v[0]),'invisibility');
 assert.equal(cart(),'blowpipe');
 assert.ok(!outdoor.includes(cart()));
});

test('only successful cleanup finds advance the cleaner, with no cross-talk between workers or special drawers',()=>{
 const r=play('cleanup','curse'),p=r.player,other=r.students.find(s=>s!==p);
 r._random=()=>.94;
 const drawer=r.cleanup.drawers[0]={open:true,stock:null,readyAt:0};
 function refillCabinet(){
  drawer.stock=null;drawer.readyAt=0;r._refillDrawers();return drawer.stock;
 }
 const bin=p=>finishCleaning(r,p,'bin-0',cleaningBins[0]).action;
 const site=[...r.groundItems.values()].find(i=>i.litterSite);
 assert.ok(!all.includes(finishCleaning(r,p,'sweep-'+site.id,site).action));
 assert.equal(finishCleaning(r,p,'sweep-'+site.id,site),undefined);
 for(let i=0;i<13;i++)assert.ok(!all.includes(bin(p)));
 for(let i=0;i<14;i++)assert.ok(!all.includes(refillCabinet()));
 assert.ok(!all.includes(bin(other)));assert.ok(GADGETS.includes(bin(p)));
 assert.ok(DRAWER_TOOLS.includes(refillCabinet()));
});

test('a full pool tool slot consumes no chances and the next eligible streak restarts after a drop',()=>{
 const r=play('pool');
 r.poolTimers={snack:Infinity,locker:Infinity,tool:30};
 const stock=()=>[...r.groundItems.values()].filter(i=>i.poolSource==='tool');
 const wait=()=>{r.elapsed+=30;advancePoolStock(r);};
 for(let i=1;i<=14;i++){wait();assert.equal(stock().length,0);}
 wait();assert.equal(stock().length,1);const saved=stock()[0];
 for(let i=1;i<=14;i++)wait();
 assert.deepEqual(stock(),[saved]);r.groundItems.delete(saved.id);
 wait();assert.equal(stock().length,0);
});

test('the room host counts refills once regardless of peer snapshots and keeps the counter out of the payload',()=>{
 const room=new CampusRoom({code:'SKU447',seed:73});
 const h=room.join({rolePreference:'teacher'}),a=room.join({rolePreference:'student'}),b=room.join({rolePreference:'student'});
 room.begin(h);room.tick(30);
 const r=room.sim,sa=a.context.player._slots,sb=b.context.player._slots;
 r._drawerRoll=()=>.9;r._supplyRoll=()=>.75;
 for(let i=1;i<=15;i++){
  Object.assign(sa[i%3],{readyAt:r.elapsed,action:null});
  if(i%2===0)Object.assign(sb[0],{readyAt:r.elapsed,action:null});
  room.tick(.05);room.snapshot(h);
  const first=room.snapshot(a),second=room.snapshot(a);
  assert.ok(!('_toolMisses' in first));
  assert.deepEqual(first.drawer,second.drawer);
  assert.equal(all.includes(first.drawer.slots[i%3].action),i===15);
  if(i%2===0)assert.ok(!all.includes(room.snapshot(b).drawer.slots[0].action));
 }
});

test('single-die guarantees cover every allowed tool without another RNG call, including both interval edges',()=>{
 const r=play(),source={},counts=Array(10).fill(0);
 for(let i=0;i<10000;i++){
  for(let n=0;n<14;n++)assert.equal(refillRoll(r,source,.1),.1);
  const next=refillRoll(r,source,(i+.5)/10000);
  assert.ok(next>=0&&next<TOOL_CHANCE);counts[Math.floor(next/TOOL_CHANCE*10)]++;
 }
 assert.deepEqual(counts,Array(10).fill(1000));
 for(let i=0;i<14;i++)refillRoll(r,source,.1);
 assert.ok(refillRoll(r,source,1-Number.EPSILON)<TOOL_CHANCE);
});

test('buffet pickups are stable when viewed in reverse order or queried by a late joiner',()=>{
 const schedule=[];
 for(let lap=1;lap<=80;lap++)for(let id=0;id<10;id++)schedule.push({lap,id,item:mealAt(id,lap)});
 for(const {lap,id,item} of schedule.reverse())assert.equal(mealAt(id,lap),item);
});
