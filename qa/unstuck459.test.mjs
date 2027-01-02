import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound,switchSoloRole} from '../dist/solo-round.js';
import {OPEN_CAMPUS_MAPS} from '../dist/campus-destinations.js';
import {elevatorDuration} from '../dist/elevator-session.js';
import {OFFICE,LIFT,teacherSpawnFor,blocked,moveInRoom,updateLayoutDoors} from '../dist/classroom-layout.js';
import {BUS,onBus,onBusStair} from '../dist/bus-layout86.js';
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

test('on each playable floor both roles return to their own start even from outside the map',()=>{
 for(const map of OPEN_CAMPUS_MAPS)for(const role of ['student','teacher']){
  for(const gathering of [false,true]){
   const r=createSoloRound({map,role,seed:73});r.start({gathering});
   const p=r.player,d=p.busDeck??0,exit=p.seated?r._seatExit(p):null;
   const expected=exit?[exit.x,exit.z,d]:coords(p);
   if(!p.seated)place(p,-120,68,map==='bus'?1:0);
   r.pause();r.pause(false);
   assert.equal(r.unstuck(),true,map+' '+role);
   assert.ok(!p.seated&&!p.lying&&p.bedId==null);
   assert.deepEqual(coords(p),expected,map+' '+role+(gathering?' lobby':' lesson'));
   expectFooting(p,r.layout);
   if(role==='teacher')assert.deepEqual(coords(r.teacher),coords(p));
  }
 }
});

test('closed classroom and office leaves cannot redirect recovery to the trapped side',()=>{
 for(const sign of [-1,1])for(const id of ['front','rear','office']){
  const r=createSoloRound({map:'classroom',seed:73});r.start({gathering:true});
  const p=r.player,spawn=coords(p);
  updateLayoutDoors(r.layout,{frontDoorClosed:true,rearDoorClosed:true,officeLocked:true});
  const leaves=r.layout.walls.filter(s=>s.doorId===id);
  assert.ok(leaves.length>1);
  const office=id==='office',mid=office?OFFICE.doorZ:(leaves[0].minX+leaves[0].maxX)/2;
  const seam=office?leaves[3].minX:leaves[3].minZ;
  place(p,office?seam:mid+sign*.01,office?mid+sign*.01:seam);
  assert.ok(blocked(p.x,p.z,.18,r.layout));
  assert.ok(r.unstuck(),id);expectFooting(p,r.layout);
  assert.deepEqual(coords(p),spawn);
  assert.ok(r.layout.walls.some(s=>s.doorId===id),'return must not open a door');
 }
});

test('the teacher starts at the office or cab after the bell; late passengers stay aboard',()=>{
 for(const map of ['classroom','bus','dorm','playground']){
  const r=createSoloRound({role:'teacher',map,seed:73});r.start({gathering:true});
  assert.ok(r.startBell());const origin=coords(r.player);
  assert.deepEqual(origin,coords(teacherSpawnFor(map)));
  place(r.player,-10,22,1);if(map!=='bus')delete r.player.busDeck;
  assert.ok(r.unstuck());assert.deepEqual(coords(r.player),origin);assert.deepEqual(coords(r.teacher),origin);
 }
 const r=createSoloRound({map:'bus',seed:73});r.start({gathering:true});
 const p=r.player;assert.ok(!onBus(p.x,p.z));assert.ok(r.startBell());r.step(30);
 assert.equal(r.stage,'class');assert.ok(onBus(p.x,p.z));
 const seat=r._seatExit(p),expected=[seat.x,seat.z,p.busDeck];
 place(p,BUS.table.x,BUS.table.z,1);
 assert.ok(r.unstuck());expectFooting(p,r.layout);
 assert.deepEqual(coords(p),expected);assert.ok(onBus(p.x,p.z));
});

test('a completely sealed trap is escapable; fallback checks the spawn only and refuses a blocked destination',()=>{
 for(const mode of ['trap','covered','buried']){
  const r=solo('classroom','teacher'),p=r.player,home=coords(p);
  place(p,9.5,0);
  const panels=[[-.5,-.22,-1,1],[.22,.5,-1,1],[-1,1,-.5,-.22],[-1,1,.22,.5]].map(
   ([a,b,minZ,maxZ])=>({minX:p.x+a,maxX:p.x+b,minZ,maxZ}));
  r.layout.walkSolids=panels;r.layout.walls=panels;
  if(mode!=='trap'){
   const d=mode==='covered'?.18:2;
   panels.push({minX:home[0]-d,maxX:home[0]+d,minZ:home[1]-d,maxZ:home[1]+d});
  }
  const before=coords(p);assert.equal(r.unstuck(),mode!=='buried');
  if(mode==='buried'){assert.deepEqual(coords(p),before);assert.equal(p.relocation,undefined);}
  else{
   expectFooting(p,r.layout);
   if(mode==='trap')assert.deepEqual(coords(p),home);
   else assert.ok(Math.hypot(p.x-home[0],p.z-home[1])<.5);
  }
 }
});

test('arrival registers a new floor-local return point in solo and for each network peer',()=>{
 const r=createSoloRound({map:'classroom',seed:73});r.start({gathering:true});
 place(r.player,LIFT.x+.34,LIFT.z);
 assert.ok(r.travelFloor('bus'));assert.equal(r.unstuck(),false);
 r.step(elevatorDuration('classroom','bus'));
 const arrived=coords(r.player);assert.equal(r.map,'bus');
 place(r.player,8.6,-.15);assert.ok(r.unstuck());assert.deepEqual(coords(r.player),arrived);
 const room=new CampusRoom({map:'classroom',seed:73,code:'461042'});
 const a=room.join({name:'a'}),b=room.join({name:'b'});
 place(a.context.player,LIFT.x-.37,LIFT.z);place(b.context.player,LIFT.x+.37,LIFT.z);
 assert.ok(room.travelFloor(a,'bus'));room.tick(elevatorDuration('classroom','bus'));
 const homes=[a,b].map(m=>coords(m.context.player));assert.notDeepEqual(...homes);
 for(const [i,m] of [a,b].entries()){
  const p=m.context.player;
  place(p,8.6,-.15);assert.ok(room.command(m,'unstuck',[]));
  assert.deepEqual(coords(p),homes[i]);expectFooting(p,room.sim.layout);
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
 const home=coords(guest.context.player);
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
  assert.deepEqual(coords(teacher),old);assert.deepEqual(coords(s),home);expectFooting(s,room.sim.layout);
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

test('departure on either flight returns to the correct landing, never through a railing or to the station',()=>{
 for(const flight of BUS.flights)for(const deck of [0,1]){
  const r=createSoloRound({map:'bus',seed:73});r.start({gathering:true});r.startBell();
  const sign=(deck?1:-1)*flight.rise,z=(flight.minZ+flight.maxZ)/2;
  place(r.player,(flight.minX+flight.maxX)/2+sign*.07,z+.15,deck);
  r._departBus();
  place(r.player,-40,11,1-deck);
  assert.ok(r.unstuck());const p=r.player;
  assert.ok(onBus(p.x,p.z)&&!onBusStair(p.x,p.z));
  assert.ok(sign>0?p.x>flight.maxX:p.x<flight.minX);
  assert.equal(p.z,z);assert.equal(p.busDeck,deck);expectFooting(p,r.layout);
 }
});

test('a lobby wardrobe change retains the player’s elevator arrival, not the wardrobe or the default bell',()=>{
 const r=createSoloRound({map:'dorm',role:'student',seed:73});r.start({gathering:true});
 place(r.player,LIFT.x+.27,LIFT.z);assert.ok(r.travelFloor('classroom'));
 r.step(elevatorDuration('dorm','classroom'));
 const here=coords(r.player);
 place(r.player,9.2,-2);
 const next=switchSoloRole(r,'teacher');assert.ok(next);
 assert.ok(next.unstuck());assert.deepEqual(coords(next.player),here);
});
