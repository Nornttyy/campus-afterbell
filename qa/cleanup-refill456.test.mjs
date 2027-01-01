import test from 'node:test';
import assert from 'node:assert/strict';
import {CampusRoom} from '../dist/room-simulation.js';
import {createSoloRound} from '../dist/solo-round.js';
import {actorEyePosition,OFFICE,CORRIDOR} from '../dist/classroom-layout.js';
import {broomHooks,removeLitter,restockLitter} from '../dist/cleanup215.js';
import {equipLoose} from '../dist/field-items116.js';

const roomOf=p=>p.x<CORRIDOR.minX?'classroom':p.z<=OFFICE.maxZ?'office':'hall';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const at=(r,s)=>[...r.groundItems.values()].find(i=>i.litterSite===s);
function aim(r,p,i){
 for(const [dx,dz] of [[0,.82],[.82,0],[0,-.82],[-.82,0]]){
  const from={x:i.x+dx,z:i.z+dz};
  if(r._blocked(from.x,from.z,.20)||!r._clearWallSegment(from,i))continue;
  Object.assign(p,from,{yaw:Math.atan2(-dx,-dz),seated:false,seatId:null});
  p.pitch=Math.atan2(actorEyePosition(p,'cleanup').y-i.y,.82);
  return;
 }
 assert.fail('no clear approach to '+JSON.stringify(i));
}
function solo(seed=73){
 const r=createSoloRound({role:'student',map:'cleanup',seed});
 r.start();return r;
}
test('11F: all 50 packets have one refill, with space for unclaimed rewards on every original spot',()=>{
 for(const seed of [0,1,16,53,73,105,1122,Math.imul(0x9E3779B1,99)>>>0,0xFFFFFFFF]){
  const r=solo(seed),original=[...r.groundItems.values()];
  assert.equal(original.length,50);
  for(const i of original){
   assert.ok(!r._blocked(i.x,i.z,.22));
   assert.ok(original.every(j=>i===j||gap(i,j)>.52),'initial wrappers too close');
   aim(r,r.player,i);
  }
  const prizes=[];
  for(const i of original){
   removeLitter(r,i);r.groundItems.delete(i.id);
   const prize={id:r.nextGroundId++,x:i.x,z:i.z,y:i.y,action:'drink'};
   r.groundItems.set(prize.id,prize);prizes.push(prize);
  }
  r._sessionElapsed=44.99;restockLitter(r);assert.equal(r.groundItems.size,50);
  r._sessionElapsed=45;restockLitter(r);restockLitter(r);
  assert.equal(r.groundItems.size,100);
  for(const prize of prizes)assert.equal(r.groundItems.get(prize.id),prize);
  for(const i of original){
   const fresh=at(r,i.litterSite);
   assert.ok(fresh&&fresh.id!==i.id&&fresh.dish!==i.dish);
   assert.equal(roomOf(fresh),roomOf(i));
   assert.ok(gap(i,fresh)<1&&!r._blocked(fresh.x,fresh.z,.2));
   for(const item of r.groundItems.values())if(fresh!==item)assert.ok(gap(item,fresh)>=.52);
   aim(r,r.player,fresh);
  }
  // Collect the prizes and clear a second wave. No drift from home.
  for(const p of prizes)r.groundItems.delete(p.id);
  for(const i of r.groundItems.values()){r.groundItems.delete(i.id);removeLitter(r,i);}
  r._sessionElapsed=90;restockLitter(r);
  assert.equal(r.groundItems.size,50);
  for(const i of original)assert.equal(gap(at(r,i.litterSite),i),0);
 }
});

test('11F: an actual office pickup waits for the room timer and a blocked site retries without overwriting drops',()=>{
 const r=solo(),p=r.player;
 r.tuning={...r.tuning,litterRespawn:2};
 const site=r.cleanup.sites.find(i=>roomOf(i)==='office'),packet=at(r,site);
 aim(r,p,packet);assert.ok(r.takeGroundItem(packet.id));
 r.step(1.94);assert.equal(at(r,site),undefined);
 // All approaches temporarily occupied. Leave other items intact.
 const spare={id:r.nextGroundId++,x:site.x,z:site.z,y:packet.y,action:'chips'};
 r.groundItems.set(spare.id,spare);
 const blocked=r._blocked;
 r._blocked=()=>true;r._sessionElapsed=2;restockLitter(r);r._blocked=blocked;
 assert.equal(at(r,site),undefined);assert.equal(r.groundItems.get(spare.id),spare);
 r.groundItems.delete(spare.id);
 r.step(1.09);
 assert.equal(gap(at(r,site),site),0);
});

test('11F: shared office sweep leaves its find and broadcasts a single replacement to both players and teacher',()=>{
 const room=new CampusRoom({code:'office456',map:'cleanup',seed:106});
 const host=room.join({rolePreference:'teacher'}),a=room.join({}),b=room.join({});
 room.begin(host);room.sim._beginClass();
 const r=room.sim,p=a.context.player;
 r.tuning={...r.tuning,litterRespawn:2};
 const site=r.cleanup.sites.find(i=>roomOf(i)==='office'),packet=at(r,site);
 const use=id=>room.command(a,'setFixtureUse',[id]);
 aim(r,p,broomHooks[0]);assert.ok(use('hook-0'));
 aim(r,p,packet);assert.ok(use('sweep-'+packet.id));
 room.tick(5.08);assert.equal(at(r,site),undefined);
 const prize=[...r.groundItems.values()].find(i=>!i.litterSite&&gap(i,site)<.02);
 assert.ok(prize);
 room.tick(1.76);assert.equal(at(r,site),undefined);room.tick(.24);
 const next=at(r,site);assert.ok(next&&gap(prize,next)>.52);
 for(const m of [a,b,host]){
  const items=room.snapshot(m).groundItems;
  assert.ok(items.some(i=>i.id===prize.id&&!i.litter));
  assert.equal(items.filter(i=>i.id===next.id&&i.litter).length,1);
  assert.ok(!items.some(i=>i.id===packet.id));
 }
 aim(r,p,next);assert.ok(use('sweep-'+next.id));
});

test('fake bell: 70 of 100 evenly spaced rolls stand, never a human or a classmate outside',()=>{
 let stood=0;
 for(let n=0;n<10;n++){
  const r=createSoloRound({map:'classroom',role:'student',seed:73});
  r.start();
  const p=r.player;
  Object.assign(p,{x:0,z:0,visible:true,seated:false,seatId:null});
  const bots=r.students.filter(s=>s!==p);
  assert.ok(bots.length>=12);
  for(const [i,s] of bots.entries()){
   const seat=r.seats[i];Object.assign(s,{x:seat.x,z:seat.z,visible:i<12,seatId:i,seated:true,captivity:'free',networkHuman:i===10});
  }
  bots[11].x=9.5;
  let count=0;
  equipLoose(r,p,'fakeBell');
  r._random=()=>((count++*10+n)+.5)/100;
  r._completeAction(p,p._slots[0]);
  assert.equal(count,10);
  assert.ok(bots[10].seated&&bots[11].seated);
  const moving=bots.filter(s=>s._bellTrip);
  assert.ok(moving.every(s=>!s.seated&&s.seatId===null));
  assert.equal(new Set(moving.map(s=>s._targetSeatId)).size,moving.length);
  stood+=moving.length;
 }
 assert.equal(stood,70);
});
