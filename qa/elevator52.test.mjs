import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound} from '../dist/solo-round.js';
import {CampusRoom} from '../server/room-simulation.js';
import {LIFT,moveInRoom,createSeatLayout} from '../dist/classroom-layout.js';
import {elevatorDuration} from '../dist/elevator-session.js';
import {createLiftSelection} from '../dist/lift-selection351.js';
import {readFileSync} from 'node:fs';
const board=(p,i=0)=>Object.assign(p,{x:LIFT.x+(i%2?-.4:.4),z:LIFT.z+Math.floor(i/2)*.4,yaw:Math.PI,pitch:0,seated:false,caught:false,captivity:'free'});

test('only the host can preview, change and submit a destination, even with a delayed room snapshot',()=>{
 const r=new CampusRoom({code:'351052'}),host=r.join({}),guest=r.join({}),selection=createLiftSelection();
 const requests=[],send=map=>{requests.push(map);return true;};
 const key=map=>map?{kind:'lift',map}:{kind:'lift-confirm'};
 const press=(member,map)=>selection.press(r.snapshot(member),key(map),send);
 board(host.context.player);
 assert.equal(press(host,'pool'),false);assert.equal(press(host,'classroom'),false);
 assert.equal(press(host,'night'),true);assert.equal(press(host),false,'waiting for all humans');
 assert.equal(press(host,'bus'),true);
 assert.equal(selection.view(r.snapshot(host)).elevator.selectedMap,'bus');
 assert.equal(r.snapshot(host).elevator.selectedMap,undefined);assert.equal(r.snapshot(guest).elevator.targetMap,null);
 board(guest.context.player,1);
 const peer=createLiftSelection();
 assert.equal(peer.press(r.snapshot(guest),key('tiered'),send),false);
 assert.equal(peer.press(r.snapshot(guest),key(),send),false);
 assert.equal(press(host,'computer'),true);assert.deepEqual(requests,[]);
 r.disconnect(guest);assert.equal(press(host),false);assert.deepEqual(requests,[]);
 r.reconnect(guest);assert.equal(press(host),true);assert.equal(press(host),false);
 assert.deepEqual(requests,['computer']);assert.equal(r.elevator.phase,'idle');
 r.command(host,'travelFloor',requests);
 assert.equal(r.snapshot(guest).elevator.targetMap,'computer');assert.equal(r.elevator.phase,'travel');
});

test('a stale floor choice cannot be confirmed after leaving the cabin or losing control of the room',()=>{
 const r=new CampusRoom({code:'351053'}),host=r.join({}),selection=createLiftSelection();
 board(host.context.player);
 const s=r.snapshot(host),never=()=>assert.fail('a previous selection must not survive');
 for(const change of [
  {player:{...s.player,z:LIFT.minZ-.2}},{paused:true},{stage:'class'},{seed:s.seed+1},{map:'tiered'},
  {room:{...s.room,hostId:'other'}},{elevator:{...s.elevator,used:true}},{elevator:{...s.elevator,disabled:true}}
 ]){
  assert.ok(selection.press(s,{kind:'lift',map:'night'},never));
  assert.equal(selection.view({...s,...change}).elevator.selectedMap,undefined);
  assert.equal(selection.press(s,{kind:'lift-confirm'},never),false);
 }
});

for(const role of ['student','teacher'])test(`solo ${role}: no server, all-human boarding, walkable three seconds to adjacent floor, one use and next-round reset`,()=>{
 const r=createSoloRound({role,seed:400,map:'classroom'});r.start({gathering:true});
 assert.equal(r.snapshot().elevator.total,1);assert.equal(r.snapshot().elevator.canTravel,false);
 assert.equal(r.travelFloor('night'),false);assert.equal(r.elevator.used,false);
 board(r.player);assert.equal(r.snapshot().elevator.canTravel,true);
 const pose={x:r.player.x,z:r.player.z},seats=r.seats,seed=r.seed;
 assert.equal(r.travelFloor('classroom'),false);assert.equal(r.travelFloor('unknown'),false);
 assert.equal(r.travelFloor('night'),true);assert.equal(r.layout.elevatorClosed,false);
 assert.equal(r.setMovement(0,1),true);r.step(.2);assert.ok(r.player.z>pose.z,'passenger walks during transit');assert.equal(r.setLook(.6,.2),true);r.setMovement(0,0);pose.x=r.player.x;pose.z=r.player.z;assert.equal(r.interact(0),false);assert.equal(r.startBell(),false);assert.equal(r.travelFloor('computer'),false);
 r.step(2.79);assert.equal(r.layout.elevatorClosed,true);assert.equal(r.map,'classroom');assert.ok(r.elevator.remaining>0);
 assert.deepEqual({x:r.player.x,z:r.player.z},pose);assert.equal(r.snapshot().elevator.doorAmount,0);
 r.step(.01);assert.equal(r.map,'night');assert.equal(r.seed,seed);assert.equal(r.seats[0].pattern,seats[0].pattern);
 // The night room retains its own spacing for the same seating pattern.
 assert.deepEqual(r.seats,createSeatLayout(seed,seats[0].pattern,'night'));
 assert.deepEqual({x:r.player.x,z:r.player.z},pose);assert.equal(r.layout.elevatorClosed,false);assert.equal(r.snapshot().elevator.doorAmount,1);
 assert.equal(r.elevator.used,true);assert.equal(r.travelFloor('computer'),false);assert.equal(r.snapshot().role,role);
 r._finish('won','mischief');r.returnToGathering();assert.equal(r.elevator.used,false);assert.equal(r.map,'night');
 board(r.player);assert.equal(r.travelFloor('computer7'),true);r.step(elevatorDuration('night','computer'));assert.equal(r.map,'computer');assert.equal(r.snapshot().floor,5);
});

test('solo pause freezes cabin and an edge-standing passenger cannot close doors through their body',()=>{
 const r=createSoloRound({seed:22});r.start({gathering:true});board(r.player);
 r.player.z=LIFT.maxZ-.02;assert.equal(r.travelFloor('night'),false);
 board(r.player);r.travelFloor('night');r.pause();r.step(8);assert.equal(r.elevator.remaining,3);r.pause(false);r.step(3);assert.equal(r.map,'night');
});

test('the solo player can walk from the real gathering spawn into the cabin without teleporting',()=>{
 const r=createSoloRound({seed:22});r.start({gathering:true});r.setLook(0,0);
 // Navigate the clear aisle around the open front door and through the actual lift aperture.
 const walkTo=(x,z)=>{for(let frame=0;frame<750;frame++){
  const dx=x-r.player.x,dz=z-r.player.z,len=Math.hypot(dx,dz);
  if(len<.04){r.setMovement(0,0);return;}
  r.setMovement(dx/len,dz/len);r.step(1/60);
 }assert.fail('walking input did not reach '+[x,z]);};
 walkTo(LIFT.x,r.player.z);walkTo(LIFT.x,4);walkTo(LIFT.x,LIFT.z);
 assert.equal(r.snapshot().elevator.canTravel,true);assert.equal(r.travelFloor('night'),true);
 r.step(3);walkTo(LIFT.x,LIFT.minZ-.4);assert.ok(r.player.z<LIFT.minZ-.20,'arrival opens a walkable exit');
});

test('network authority: every human boards; AI, look, blocked actions, joining, disconnect and repeated commands',()=>{
 const r=new CampusRoom({code:'525252',seed:400}),a=r.join({name:'甲'}),b=r.join({name:'乙'});
 assert.throws(()=>r.travelFloor(a,'night'),/所有玩家/);board(a.context.player);assert.equal(r.snapshot(a).elevator.inside,1);
 assert.throws(()=>r.command(a,'travelFloor',['night']),/所有玩家/);board(b.context.player,1);
 assert.throws(()=>r.travelFloor(b,'night'),/房主/);assert.throws(()=>r.travelFloor(a,'missing'),/不存在/);assert.throws(()=>r.travelFloor(a,'classroom'),/这一层/);
 r.disconnect(b);assert.throws(()=>r.travelFloor(a,'night'),/断线/);r.reconnect(b);
 const poses=[a,b].map(m=>({x:m.context.player.x,z:m.context.player.z})),seed=r.seed;
 assert.equal(r.command(a,'travelFloor',['night']),true);assert.equal(r.sim.layout.elevatorClosed,false);
 assert.equal(r.snapshot(a).elevator.total,2);assert.equal(r.snapshot(b).elevator.phase,'travel');
 assert.equal(r.command(b,'setMovement',[0,1]),true);r.tick(.2);assert.ok(b.context.player.z>poses[1].z);r.command(b,'setMovement',[0,0]);poses[1].z=b.context.player.z;assert.equal(r.command(a,'interact',[0]),false);assert.equal(r.command(a,'startBell'),false);
 assert.equal(r.command(b,'setDoorUse',[true]),false);assert.equal(r.command(a,'setPreference',[{rolePreference:'teacher'}]),false);
 assert.throws(()=>r.command(a,'travelFloor',['computer']),/正在运行/);assert.throws(()=>r.join({name:'晚到'}),/正在运行/);
 assert.equal(r.command(a,'setLook',[.8,.1]),true);
 r.disconnect(b);r.tick(2.79);assert.equal(r.map,'classroom');r.tick(.01);
 assert.equal(r.map,'night');assert.equal(r.seed,seed);assert.equal(r.sim.layout.elevatorClosed,false);
 assert.deepEqual([a,b].map(m=>({x:m.context.player.x,z:m.context.player.z})),poses);
 assert.equal(b.connected,false);r.reconnect(b);assert.equal(r.snapshot(b).map,'night');assert.equal(r.snapshot(b).elevator.used,true);
 assert.throws(()=>r.command(a,'travelFloor',['computer']),/已使用/);
 r.sim._finish('won','mischief');r.rematch(a);assert.equal(r.elevator.used,false);assert.equal(r.members.size,2);assert.equal(r.seed,seed+1);
});

test('departed humans no longer block the cabin, host transfer does not reset per-round use',()=>{
 const r=new CampusRoom({code:'525253'}),a=r.join({}),b=r.join({});board(a.context.player);r.disconnect(b);r.leave(b);
 assert.equal(r.travelFloor(a,'computer'),true);const c=a.context.player;
 const crossing=moveInRoom({x:LIFT.x,z:LIFT.maxZ-.3},0,1,.18,r.sim.layout);assert.ok(crossing.z<LIFT.maxZ-.19,'closed physical leaf blocks exit');
 r.tick(elevatorDuration('classroom','computer'));assert.equal(r.map,'computer');assert.equal(r.elevator.used,true);
 const d=r.join({});r.leave(a);board(d.context.player);assert.equal(r.hostId,d.id);assert.throws(()=>r.travelFloor(d,'night'),/已使用/);
});


test('travel time grows with actual floor separation and is symmetric',()=>{
 assert.equal(elevatorDuration('classroom','night'),3);
 assert.equal(elevatorDuration('bus','classroom'),4);
 assert.equal(elevatorDuration('classroom','bus'),4);
 assert.equal(elevatorDuration('classroom','tiered8'),8);
 assert.equal(elevatorDuration('tiered8','classroom'),8);
 assert.equal(elevatorDuration('night6','computer7'),3);
});

for(const role of ['student','teacher'])test(`solo ${role}: moving passengers remain within closed cabin until arrival`,()=>{
 const r=createSoloRound({role,seed:22});r.start({gathering:true});board(r.player);
 r.travelFloor('tiered8');const stamina=r.teacher.stamina,third=r.elevator.duration/3;
 r.setMovement(0,1);r.step(third);assert.ok(r.player.z<=LIFT.maxZ-.18+1e-8);assert.equal(r.map,'classroom');
 r.setMovement(-1,0);r.step(third);assert.ok(r.player.x>=LIFT.minX+.18-1e-8);assert.ok(r.player.x<LIFT.x);
 assert.equal(r.teacher.stamina,stamina,'elevator movement is still before class');
 const pose={x:r.player.x,z:r.player.z};r.setMovement(0,0);r.step(third);assert.equal(r.map,'tiered');
 assert.deepEqual({x:r.player.x,z:r.player.z},pose,'arrival preserves current cabin position');
});

test('transit UI contains no elevator countdown',()=>{
 const source=readFileSync(new URL('../dist/classroom-game.js',import.meta.url),'utf8');
 assert.ok(!/textContent[^;]*elevator\.remaining/.test(source));
 assert.ok(!source.includes('电梯运行 · '));
});
