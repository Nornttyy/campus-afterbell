import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound} from '../dist/solo-round.js';
import {CAMPUS_MAPS,OFFICE,blocked,moveInRoom,updateLayoutDoors} from '../dist/classroom-layout.js';
import {BUS,onBus} from '../dist/bus-layout86.js';
import {equipLoose} from '../dist/field-items116.js';
import {CampusRoom} from '../server/room-simulation.js';
import {NetworkRound} from '../dist/network-client.js';
import {validCommand} from '../dist/room-validation79.js';

function solo(map='classroom',role='student'){
 const r=createSoloRound({map,role,seed:73});
 r.start();r.drainEvents();
 return r;
}
const place=(p,x,z,busDeck=0)=>Object.assign(p,{x,z,busDeck,seated:false,seatId:null,lying:false,bedId:null,crouched:false});
const coords=p=>[p.x,p.z,p.busDeck??0];
function expectFooting(p,layout){
 assert.equal(blocked(p.x,p.z,.18,layout,p.busDeck),false,layout.map);
 assert.ok([[0,.34],[0,-.34],[-.34,0],[.34,0]].some(([x,z])=>{
  const q=moveInRoom(p,x,z,.18,layout);
  return Math.hypot(p.x-q.x,p.z-q.z)>.33&&(q.busDeck??0)===(p.busDeck??0);
 }),layout.map+' needs a walking exit');
}

test('pause preserves overhead clearance, recovery preserves the round, props and facing',()=>{
 const r=solo(),p=r.player,d=r.layout.desks[0];
 place(p,(d.minX+d.maxX)/2,(d.minZ+d.maxZ)/2);
 equipLoose(r,p,'chips');
 assert.ok(r.setCrouch(true));
 const held=p._slots[p._drawnSlot];
 assert.equal(held.action,'chips');
 const state=()=>[p.id,r.map,r.stage,r.score,r.elapsed,r.seed,p.yaw,p.pitch,r.teacher.stamina,p._drawnSlot,p._slots.length];
 const before=state(),start=coords(p);
 r.pause(true);assert.ok(p.crouched);
 r.pause(false);assert.ok(p.crouched);assert.deepEqual(coords(p),start);
 assert.ok(r.unstuck());
 expectFooting(p,r.layout);assert.ok(!p.crouched&&!p._standWhenClear);
 assert.deepEqual(state(),before);
 assert.equal(p._slots[p._drawnSlot],held);
 assert.ok(r.drainEvents().some(e=>e.type==='unstuck'&&e.recipientId===p.id));
 assert.ok(!r.unstuck(),'double click moved twice');
});

test('student and teacher can recover locally on every playable map, leaving seats and beds normally',()=>{
 for(const map of CAMPUS_MAPS)for(const role of ['student','teacher']){
  const r=solo(map,role),p=r.player,[x,z,d]=coords(p),wasSeated=p.seated,initialSeat=p.seatId;
  r.pause();r.pause(false);
  assert.equal(r.unstuck(),true,map+' '+role);
  assert.ok(!p.seated&&!p.lying&&p.bedId==null);
  assert.equal(p.seatId,wasSeated?null:initialSeat);
  assert.ok(Math.hypot(p.x-x,p.z-z)>0&&Math.hypot(p.x-x,p.z-z)<=2.8);
  assert.equal(p.busDeck??0,d);
  expectFooting(p,r.layout);
  if(role==='teacher')assert.deepEqual(coords(r.teacher),coords(p));
 }
});

test('the two sides of a closed office or classroom door remain separate, including at leaf seams',()=>{
 for(const sign of [-1,1])for(const id of ['front','rear','office']){
  const r=solo(),p=r.player;
  updateLayoutDoors(r.layout,{frontDoorClosed:true,rearDoorClosed:true,officeLocked:true});
  const leaves=r.layout.walls.filter(s=>s.doorId===id);
  assert.ok(leaves.length>1);
  const office=id==='office',axis=office?'z':'x',mid=office?OFFICE.doorZ:(leaves[0].maxX+leaves[0].minX)/2;
  const seam=office?leaves[3].minX:leaves[3].minZ;
  place(p,office?seam:mid+sign*.01,office?mid+sign*.01:seam);
  assert.ok(blocked(p.x,p.z,.18,r.layout));
  assert.ok(r.unstuck(),id);expectFooting(p,r.layout);
  assert.ok(sign*(p[axis]-mid)>.18,id+' crossed a closed leaf');
 }
});

test('coach table, aisle and lower lavatory do not change deck or leave the bus',()=>{
 for(const [x,z,deck] of [[BUS.table.x,BUS.table.z,1],[-4.644,-11.92,0],[-5.59,-10.924,0],[-6.43,-10.924,0]]){
  const r=solo('bus'),p=place(r.player,x,z,deck);
  assert.ok(blocked(x,z,.18,r.layout,deck));
  assert.ok(r.unstuck());expectFooting(p,r.layout);
  assert.equal(p.busDeck,deck);assert.ok(onBus(p.x,p.z));
 }
});

test('a trapped pocket needs a walking exit; if completely sealed, keep player and equipment in place',()=>{
 for(const sealed of [false,true]){
  const r=solo(),p=place(r.player,9.5,0);
  const panels=[[-.5,-.22,-1,1],[.22,.5,-1,1],[-1,1,-.5,-.22],[-1,1,.22,.5]].map(
   ([a,b,minZ,maxZ])=>({minX:p.x+a,maxX:p.x+b,minZ,maxZ}));
  r.layout.walkSolids=panels;
  if(sealed)r.layout.walls=panels;
  assert.ok(!blocked(p.x,p.z,.18,r.layout));
  const before=coords(p);
  assert.equal(r.unstuck(),!sealed);
  if(sealed){assert.deepEqual(coords(p),before);assert.equal(p.relocation,undefined);}
  else expectFooting(p,r.layout);
 }
});

test('no escape from capture, stun, a clamp, special control, a moving elevator or a finished round',()=>{
 for(const status of [{captivity:'bound',caught:true},{captivity:'carried'},{captivity:'stunned'},{_clampedBy:0},
  {_clampId:0},{_stillUntil:4},{_shadow:true},{_piloting:true},{mapActivity:{kind:'hang'}}]){
  const r=solo(),p=Object.assign(r.player,status),from=coords(p);
  assert.equal(r.unstuck(),false);assert.deepEqual(coords(p),from);
 }
 const r=solo('classroom','teacher');
 r.teacher.carriedId=0;assert.ok(!r.unstuck());r.teacher.carriedId=null;
 r.elevator.phase='travel';assert.ok(!r.unstuck());r.elevator.phase='idle';
 r.status='lost';assert.ok(!r.unstuck());
});

test('the host chooses the location for the requesting peer, with private feedback and no interpolated drift',async()=>{
 const room=new CampusRoom({code:'459042',map:'classroom',seed:73});
 const host=room.join({rolePreference:'teacher'}),guest=room.join({name:'同学'});
 room.begin(host);room.tick(30.5);
 assert.equal(room.sim.stage,'class');
 const teacher=host.context.player,s=guest.context.player,d=room.sim.layout.desks[0];
 const old=coords(teacher);
 place(s,(d.minX+d.maxX)/2,(d.minZ+d.maxZ)/2);
 const before=room.snapshot(guest);
 assert.equal(validCommand({name:'unstuck',args:[{x:3,z:4}]}),false);
 assert.equal(room.command(guest,'unstuck',[100,100]),false);
 assert.equal(validCommand({name:'unstuck',args:[]}),true);
 class LocalPeer extends NetworkRound{
  _listen(){}
  async _post(path,{commands=[]}={}){
   return {ok:true,results:commands.map(c=>Boolean(room.command(guest,c.name,c.args,c.inputSeq)))};
  }
 }
 const client=new LocalPeer({result:{token:guest.token,room:before.room,state:before}});
 try{
  client._connected=true;client._visualPosition={x:s.x,z:s.z};
  client.pause();client.pause(false);assert.ok(client.unstuck());
  await client._flush();
  assert.deepEqual(coords(teacher),old);expectFooting(s,room.sim.layout);
  room.tick(.05);
  const next=room.snapshot(guest),other=room.snapshot(host);
  assert.ok(next.events.some(e=>e.type==='unstuck'));
  assert.ok(!other.events.some(e=>e.type==='unstuck'));
  client._receiveState(next);
  const seen=other.students.find(a=>a.id===s.id);
  assert.deepEqual(coords(client.player),coords(seen));assert.equal(seen.relocation,1);
  assert.deepEqual(client._correction,{x:0,z:0});
  const returned=coords(s);
  assert.ok(room.command(host,'unstuck',[]));assert.deepEqual(coords(s),returned);
  assert.deepEqual(coords(teacher),coords(room.sim.teacher));
  room.disconnect(guest);assert.equal(room.command(guest,'unstuck',[]),false);
 }finally{await client.leave();}
});


test('a pupil at a terminal closes the session and can move freely after recovery',()=>{
 const r=solo('computer'),p=r.player;
 assert.ok(r.startComputer(p.seatId));assert.ok(p._computerActive);
 r.pause();r.pause(false);
 assert.ok(r.unstuck());assert.ok(!p.seated&&!p._computerActive&&!p._drawerOpen);
 assert.equal(r.snapshot().player.computer.active,false);
 expectFooting(p,r.layout);
});

test('recovering out of a jump clears its vertical motion without consuming a potion',()=>{
 const r=solo(),p=place(r.player,9.6,0);
 Object.assign(p,{invisible:true,_invisibleUntil:20,small:true,_smallUntil:10});
 assert.ok(r.jump());assert.ok(r._jumpers.has(p));
 assert.ok(r.unstuck());
 assert.ok(!r._jumpers.has(p));assert.equal(p.jumpHeight,undefined);
 assert.ok(p.small&&p.invisible);assert.equal(p._smallUntil,10);assert.equal(p._invisibleUntil,20);
 expectFooting(p,r.layout);
});
