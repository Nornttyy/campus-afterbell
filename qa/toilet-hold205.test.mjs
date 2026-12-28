import {plungerHome} from '../dist/toilet-layout70.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound} from '../dist/solo-round.js';
import {DESK_ITEM_KINDS} from '../dist/game-actors.js';
import {interactionIntent} from '../dist/interaction-intent54.js';

test('every stocked item can be flushed once, including a full tray and an unused throwable',()=>{
 for(const action of DESK_ITEM_KINDS){
  const round=createSoloRound({map:'toilet',seed:42});round.start();
  const player=round.player,id=player.seatId;
  const dish=action==='foodWaste'?'drink':action.startsWith('hotpot')?'lotus':null;
  Object.assign(player._slots[0],{action,dish,heldBy:player.id});
  player._drawnSlot=0;round.selected=action;round.setLook(player.yaw,1.1);round._drawerRoll=()=>.5;
  const target={kind:'toilet-bowl',id,blocked:false,clogged:false};
  assert.equal(interactionIntent(round.snapshot(),target,'E')?.method,'dropIntoToilet',action);
  assert.ok(round.dropIntoToilet(id),action);
  assert.equal(round.toiletFlushes[id].item,action);assert.equal(round.toiletFlushes[id].dish,dish||undefined);
  assert.equal(round.dropIntoToilet(id),false);assert.equal(player._drawnSlot,null);
 }
});
test('a seated student cannot target or collect the plunger; standing can pick up and flush it',()=>{
 const r=createSoloRound({map:'toilet',seed:42});r.start();const p=r.player,id=p.seatId,b=r.seats[id];
 const tool=[...r.groundItems.values()].find(t=>t.action==='plunger'&&Math.hypot(t.x-plungerHome(b).x,t.z-plungerHome(b).z)<.001);
 assert.ok(tool);
 const target={kind:'ground-item',id:tool.id,action:'plunger'};
 assert.equal(interactionIntent(r.snapshot(),target,'E'),null);
 assert.equal(r.takeGroundItem(tool.id),false);
 r.toggleToiletDoor(id);r.step(.75);assert.equal(r.interact(),'stood');
 Object.assign(p,{x:b.x+.8*Math.sin(b.yaw),z:b.z+.8*Math.cos(b.yaw),pitch:1.1});
 assert.ok(r.takeGroundItem(tool.id));r._drawerRoll=()=>.049;
 assert.ok(r.dropIntoToilet(id));assert.equal(r.toiletFlushes[id].item,'plunger');assert.ok(r.toiletClogs[id]);
 assert.equal(r.groundItems.get(tool.id),tool);assert.equal(p._drawnSlot,null);
});

test('a remote flush removes only the sender’s food and both clients see the same contents',async()=>{
 const {CampusRoom}=await import('../dist/room-simulation.js');
 const room=new CampusRoom({map:'toilet',seed:6});
 const host=room.join({rolePreference:'teacher'}),a=room.join({}),b=room.join({});
 room.begin(host);room.sim.stage='class';
 const id=0,seat=room.sim.seats[id];
 for(const member of [a,b]){
  const p=member.context.player;
  Object.assign(p,{x:seat.x,z:seat.z,seated:true,seatId:id,pitch:1.4,_drawnSlot:0,_selectedSlot:0});
  p._slots=[{action:'drink',id:0,heldBy:p.id,progress:0,temporary:true}];
 }
 room.sim._drawerRoll=()=>.5;
 assert.ok(room.command(a,'dropIntoToilet',[id]));
 assert.equal(room.command(b,'dropIntoToilet',[id]),false);
 assert.equal(a.context.player._drawnSlot,null);assert.equal(b.context.player._drawnSlot,0);
 for(const member of [a,b])assert.equal(room.snapshot(member).toiletFlushes[id].item,'drink');
});
