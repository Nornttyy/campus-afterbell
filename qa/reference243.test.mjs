import test from 'node:test';
import assert from 'node:assert/strict';
import {CampusRoom} from '../dist/room-simulation.js';
import {validRoundSettings} from '../dist/round-settings55.js';
import {PLAYGROUND_LAYOUT as field,practiceHurdles,hurdleSolids,onRunningTrack} from '../dist/playground-layout70.js';

test('the track, extended straight and collision use the same four lanes and seeded hurdles',()=>{
 const {track:t,bounds:b,entrance}=field;
 assert.equal(b.width,40*1.4);assert.ok(Math.abs(b.length-68*1.4)<1e-10);
 assert.equal(entrance.z,(b.minZ+b.maxZ)/2);assert.equal(t.laneCount,4);
 for(let i=0;i<t.laneCount;i++){
  const x=t.cx-t.innerRadius-(i+.5)*t.laneWidth;
  assert.ok(onRunningTrack(x,t.cz-t.straightHalf-t.runout+.1));
 }
 assert.notDeepEqual(practiceHurdles(3),practiceHurdles(4));
 for(const seed of [0,1,16,77]){
  const colliders=hurdleSolids(seed);
  for(const [i,h] of practiceHurdles(seed).entries()){
   const rail=colliders.find(c=>c.id==='practice-bar-'+i);
   assert.equal((rail.minX+rail.maxX)/2,h.x);
   assert.equal((rail.minZ+rail.maxZ)/2,h.z);
  }
 }
});

test('room notebook applies host settings, bell access and private member actions',()=>{
 const room=new CampusRoom({code:'432109'});
 const owner=room.join({name:'甲'}),guest=room.join({name:'乙'}),third=room.join({name:'丙'});
 const settings={title:'操场班',duration:4800.5,target:220.5,bellAccess:'all',visibility:'public',tuning:{sweepSeconds:.25,scorePerBag:1.75,binCooldown:5000}};
 assert.ok(validRoundSettings(settings));assert.ok(room.configureRound(owner,settings));
 assert.deepEqual(room.publicRoom(guest).settings,settings);
 assert.throws(()=>room.configureRound(guest,settings),/房主/);
 const social=(m,...args)=>room.command(m,'roomSocial',args);
 assert.ok(social(guest,'friend',owner.id));assert.ok(social(owner,'friend',guest.id));
 const friend=room.publicRoom(owner).members.find(m=>m.id===guest.id);
 assert.ok(friend.friendSent&&friend.friendReceived);
 assert.ok(social(owner,'message',guest.id,'传纸条'));assert.equal(room.publicRoom(guest).notes.at(-1).text,'传纸条');assert.equal(room.publicRoom(third).notes.length,0);
 assert.equal(social(guest,'remove',third.id),false);
 assert.ok(social(owner,'remove',third.id));assert.equal(room.command(third,'roomSocial',['message',owner.id,'离开']),false);
 assert.ok(room.command(guest,'startBell'));assert.equal(room.sim.stage,'seating');
});
