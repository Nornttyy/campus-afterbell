import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {toiletPlan,stallPoint,toiletCrossing,plungerHome} from '../dist/toilet-layout70.js';
import {createToiletRoom} from '../dist/toilet-room70.js';
import {blocked,createLayoutContext} from '../dist/classroom-layout.js';
import {createSoloRound} from '../dist/solo-round.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
for(const seed of [73,74,75]){
 const plan=toiletPlan(seed);
 test(plan.pattern+' keeps the bowl, pick targets, collision and actor on the same centreline',()=>{
  const helpers=hotpotHelpers(new T.Group()),room=createToiletRoom({...helpers,layoutSeats:plan.seats});
  try{
   room.group.updateMatrixWorld(true);
   assert.equal(room.seats.size,28);
   for(const s of plan.stalls){
    const seat=plan.seats[s.id],rendered=room.seats.get(s.id);
    const localX=p=>(p.x-s.x)*Math.cos(s.yaw)-(p.z-s.z)*Math.sin(s.yaw);
    close(localX(seat),0);
    for(const o of [rendered.fixture,rendered.mouth,rendered.target,rendered.seatTarget]){
     close(localX(o.getWorldPosition(new T.Vector3())),0);
    }
    for(const part of ['tank','bowl']){
     const b=plan.solids.find(v=>v.id==='toilet-'+part+'-'+s.id);
     close(localX({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2}),0);
    }
    assert.ok(room.cabinets.get(s.id).shelfSpace.depth>.27);
    const home=plungerHome(seat);
    assert.ok(localX(home)>.5&&localX(home)<.72);
   }
  }finally{room.dispose();helpers.dispose();}
 });
 test(plan.pattern+' allows passing on both sides of the transverse aisle with doors open',()=>{
  const layout=createLayoutContext(plan.seats,{toiletDoors:Object.fromEntries(plan.seats.map(s=>[s.id,1]))});
  const mid=(toiletCrossing.minZ+toiletCrossing.maxZ)/2;
  for(const z of [mid-.65,mid+.65]){
   for(let x=-3.1;x<=3.62;x+=.04)assert.ok(!blocked(x,z,.23,layout),'route blocked at '+x+','+z);
  }
 });
 test(plan.pattern+' allows standing, collecting the plunger and sitting again behind the closed door',()=>{
  const r=createSoloRound({map:'toilet',seed});r.start();
  const id=r.player.seatId,seat=r.seats[id],tool=plungerHome(seat);
  const item=[...r.groundItems.values()].find(t=>t.action==='plunger'&&Math.hypot(tool.x-t.x,tool.z-t.z)<1e-6);
  assert.ok(item);
  assert.equal(r.takeGroundItem(item.id),false);
  assert.equal(r.interact('stand'),'stood');
  const expected=stallPoint(seat,0,.8);
  close(r.player.x,expected.x);close(r.player.z,expected.z);
  assert.ok(r.takeGroundItem(item.id));
  assert.equal(r.interact(id),'seated');
  assert.equal(r.toiletDoors[id],0);
 });
}
