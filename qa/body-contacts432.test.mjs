import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound,SoloTeacherRound} from '../dist/solo-round.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {NetworkRound} from '../dist/network-client.js';
import {
  OFFICE_CHAIRS,DOORS,createSeatLayout,createLayoutContext,chairExit,withinSeatReach,
  moveInRoom,blocked,clearWallSegment,updateLayoutDoors,queueLayoutDoors,advanceLayoutDoors,layoutDoorSnapshot
} from '../dist/classroom-layout.js';
import {syncDrawerCollisions} from '../dist/drawer-collision58.js';
import {BUS} from '../dist/bus-layout86.js';
import {DORM_BUNKS,DORM_BEDS} from '../dist/dorm-layout70.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const local=(seat,side,along)=>{
  const s=Math.sin(seat.yaw),c=Math.cos(seat.yaw);
  return {x:seat.x+side*c+along*s,z:seat.z-side*s+along*c,yaw:seat.yaw};
};
const behind=(seat,n)=>local(seat,0,-n);
const desks=['classroom','night','tiered','computer','hotpot','cafeteria','exam'];
for(const map of desks)test(map+' keeps free movement outside the seat and all standing exits open',()=>{
  let approaches=0;
  for(const seed of [72,73,74,75]){
    const seats=createSeatLayout(seed,null,map),ctx=createLayoutContext(seats,{map});
    for(const seat of [...seats,...OFFICE_CHAIRS]){
      const start=behind(seat,.86),exit=chairExit(seat,.18,ctx);
      assert.ok(exit&&!blocked(exit.x,exit.z,.18,ctx),map+' exit '+seat.id);
      assert.ok(dist(seat,exit)>.44&&withinSeatReach(exit,seat));
      if(blocked(start.x,start.z,.18,ctx)||!clearWallSegment(start,seat,ctx))continue;
      const end=moveInRoom(start,1.6*Math.sin(seat.yaw),1.6*Math.cos(seat.yaw),.18,ctx);
      assert.ok(dist(end,seat)>.47&&dist(end,seat)<.72,map+' stops in reach of '+seat.id);
      assert.ok(withinSeatReach(end,seat));
      approaches++;
    }
    syncDrawerCollisions(ctx,map,seats.map(s=>({seatId:s.id,seated:true,_drawerOpen:true})));
    for(const seat of seats)assert.ok(chairExit(seat,.18,ctx),'drawer blocked '+seat.id);
  }
  assert.ok(approaches>15);
});

test('a crawler can cross between the feet, but not through front or rear legs or a seat pan',()=>{
  for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const s={id:0,x:0,z:0,deskX:.78*Math.sin(yaw),deskZ:.78*Math.cos(yaw),yaw,map:'classroom'};
    const ctx=createLayoutContext([s]),crawl=(p,yaw,dx,dz)=>moveInRoom({...p,id:1,yaw,crouched:true},dx,dz,.18,ctx);
    const front=crawl(behind(s,1.65),yaw,2*Math.sin(yaw),2*Math.cos(yaw));
    assert.ok(dist(front,s)>1.2&&dist(front,s)<1.34);
    const rear=crawl(behind(s,1.65),yaw+Math.PI,2*Math.sin(yaw),2*Math.cos(yaw));
    assert.ok(dist(rear,s)>.97&&dist(rear,s)<1.11);
    const side=yaw+Math.PI/2,dx=3.5*Math.sin(side),dz=3.5*Math.cos(side);
    for(const depth of [.78-.38,.78+.38]){
      const stopped=crawl(local(s,-1.8,depth),side,dx,dz);
      assert.ok(dist(stopped,local(s,-.55,depth))>.82,'head reached a tube');
    }
    const gap=crawl(local(s,-1.8,.78),side,dx,dz);
    assert.ok(dist(gap,local(s,1.7,.78))<1e-6,'centre aisle is still open');
  }
});

test('upturned cleanup chairs do not create invisible ground-level obstacles',()=>{
  const seats=createSeatLayout(73,null,'cleanup'),ctx=createLayoutContext(seats);
  const seat=seats.find(s=>{const p=behind(s,.78);return !blocked(p.x,p.z,.18,ctx)});
  const p=behind(seat,.78);
  assert.ok(dist(moveInRoom(p,seat.x-p.x,seat.z-p.z,.18,ctx),seat)<1e-6);
});

test('every lower bunk can be entered and backed out of with the cupboard shut',()=>{
  const ctx=createLayoutContext(DORM_BEDS);
  for(const bed of DORM_BUNKS){
    const s=DORM_BEDS[2*bed.id],start={x:s.exitX,z:s.exitZ,yaw:s.yaw,crouched:true,id:1};
    const dx=bed.x-start.x,dz=bed.z-start.z,under=moveInRoom(start,dx,dz,.18,ctx);
    assert.ok(dist(under,bed)<1e-6,'entrance '+bed.id);
    assert.ok(blocked(under.x,under.z,.18,ctx),'standing must wait');
    assert.ok(dist(moveInRoom({...start,...under},-dx,-dz,.18,ctx),start)<1e-6,'exit '+bed.id);
  }
});

test('local forecast, authoritative room and the observing teacher agree at the backrest',()=>{
  const room=new CampusRoom({code:'432001',seed:73,map:'classroom'});
  const host=room.join({rolePreference:'teacher'}),guest=room.join({rolePreference:'student'});
  room.begin(host);
  const s=room.sim.seats[15],a=guest.context.player;
  Object.assign(a,behind(s,.86),{seated:false,seatId:null,crouched:false,captivity:'free'});
  const state=room.snapshot(guest),net=Object.create(NetworkRound.prototype);
  Object.assign(net,{_state:state,_predictionLayout:createLayoutContext(state.seats,state)});
  const m={x:Math.sin(s.yaw),z:Math.cos(s.yaw)};
  let estimate={x:a.x,z:a.z};
  for(let frame=0;frame<40;frame++){
    if(frame%10===0)assert.ok(room.command(guest,'setMovement',[m.x,m.z]));
    room.tick(1/60);
    estimate=net._moveVisual(estimate,m,1/60,s.yaw);
  }
  assert.ok(dist(a,s)>.55&&dist(a,s)<.61);
  const remote=room.snapshot(host).students.find(p=>p.id===guest.studentId);
  assert.ok(dist(estimate,a)<1e-5&&dist(remote,a)<1e-5);
  assert.ok(room.command(guest,'setMovement',[0,0]));
  assert.equal(room.command(guest,'interact',[s.id]),'seated');
  assert.ok(room.command(guest,'interact',['stand']));
  assert.ok(!a.seated&&dist(a,s)>.45);
});

test('school and office panels do not advance a second time between simulation snapshots',()=>{
  const {campus,dispose}=campusScene();
  try{
    const r=createSoloRound({map:'classroom',seed:73});r.start({gathering:true});
    const state=r.snapshot();
    const motion={amount:.26,target:1};
    Object.assign(state,{frontDoorClosed:false,rearDoorClosed:false,officeDoorClosed:false,officeLocked:false,
      doorMotion:{front:motion,rear:motion,office:motion}});
    for(let i=0;i<10;i++)campus.update(state,.1);
    for(const id of ['front','rear','office'])assert.equal(campus.getDoorMotion()[id].amount,.26);
    for(const d of DOORS)assert.ok(Math.abs(campus.doors.get(d.id).rotation.y+.26*Math.PI/2)<1e-7);
    for(const door of campus.officeDoors)assert.ok(Math.abs(Math.abs(door.rotation.y)-.26*Math.PI/2)<1e-7);
  }finally{dispose()}
});

test('turning panels sweep through time, pushing a free player only as far as needed',()=>{
  for(const dt of [1/60,.17,2]){
    const ctx=createLayoutContext(undefined,{frontDoorClosed:true});
    const a={id:1,x:8.5,z:7,visible:true};
    queueLayoutDoors(ctx,{frontDoorClosed:false});
    for(let t=0;t<2;t+=dt){
      const prior={...a};advanceLayoutDoors(ctx,dt,[a]);
      const angle=ctx.doorMotion.front.amount*Math.PI/2;
      const side=(a.x-7.3)*Math.cos(angle)+(a.z-7.8)*Math.sin(angle);
      const along=(a.x-7.3)*Math.sin(angle)-(a.z-7.8)*Math.cos(angle);
      if(along<1.60)assert.ok(side>=.265-1e-5,'panel entered the actor');
      assert.ok(dist(a,prior)<dt*21);
    }
    assert.equal(ctx.doorMotion.front.amount,1);
    assert.ok(a.z>=8.065-1e-6||a.x>8.90);
    assert.ok(!blocked(a.x,a.z,.18,ctx));
  }
});

test('G station leaf and both folding doors stop bodies without blocking their open paths',()=>{
  const ctx=createLayoutContext(createSeatLayout(73,null,'bus'),{map:'bus'});
  const door=BUS.stationDoor;
  const near=moveInRoom({x:door.x+.9,z:door.maxZ+.72},0,-1.6,.18,ctx);
  assert.ok(near.z>door.maxZ+.25&&near.z<door.maxZ+.36);
  const end=moveInRoom({x:door.x+2,z:door.maxZ+.72},0,-1.6,.18,ctx);
  assert.ok(end.z<door.maxZ-.85);
  const centre=(BUS.entry.minX+BUS.entry.maxX)/2;
  const board=(x)=>moveInRoom({x,z:BUS.entry.maxZ+.05},0,-1.78,.18,ctx);
  assert.ok(board(centre).z<BUS.body.maxZ-.4);
  for(const x of [BUS.entry.minX+.24,BUS.entry.maxX-.24])assert.ok(board(x).z>BUS.body.maxZ);
  updateLayoutDoors(ctx,{doorMotion:{rear:{amount:.72,target:1}}});
  const copy=createLayoutContext(ctx.seats,{map:'bus',doorMotion:layoutDoorSnapshot(ctx)});
  const start={x:9.08,z:door.maxZ-.44};
  assert.deepEqual(moveInRoom(start,-1.8,0,.18,ctx),moveInRoom(start,-1.8,0,.18,copy));
  assert.ok(moveInRoom(start,-1.8,0,.18,ctx).x>8);
});

for(const map of ['hotpot','cafeteria'])test(map+' redirects arrivals around occupied dining chairs',()=>{
  const r=createSoloRound({map,role:'student',seed:73});
  r.start({gathering:true});r.startBell();
  for(let i=0;i<100;i++)r.step(.05);
  const bot=r.students[[...r._seatingRoutes.keys()].at(-1)];
  const seat=r.seats[bot._targetSeatId],p=chairExit(seat,.18,r.layout);
  assert.ok(p);
  Object.assign(r.player,p,{seated:false,seatId:null});
  assert.equal(r.interact(seat.id),'seated');
  for(let i=0;i<500;i++){
    r.step(i===499?.04:.05);
    for(const a of r.students){
      if(a.visible===false||a.seated||a.isPlayer)continue;
      for(const s of r.seats){
        if(s.id===a._targetSeatId||Math.abs(a.x-s.x)>.6||Math.abs(a.z-s.z)>.6)continue;
        const c=Math.cos(s.yaw),n=Math.sin(s.yaw),dx=a.x-s.x,dz=a.z-s.z;
        assert.ok(Math.abs(dx*c-dz*n)>.27||Math.abs(dx*n+dz*c+.059)>.324,'walked through seat '+s.id);
      }
    }
  }
  assert.equal(r.player.seatId,seat.id);
  assert.notEqual(bot.seatId,seat.id);
  assert.ok(r.students.every(a=>a.seated));
  assert.equal(new Set(r.students.map(a=>a.seatId)).size,r.students.length);
});
test('a swing waits for a prone head or feet, then resumes once clear',()=>{
  for(const [yaw,z] of [[Math.PI,8.44],[0,8.33]]){
    const ctx=createLayoutContext(undefined,{frontDoorClosed:true});
    const a={id:1,x:8.37,z,yaw,crouched:true};
    queueLayoutDoors(ctx,{frontDoorClosed:false});
    advanceLayoutDoors(ctx,2,[a]);
    const motion=ctx.doorMotion.front;
    assert.ok(motion.amount>.5&&motion.amount<1&&motion.blocked);
    assert.deepEqual([a.x,a.z],[8.37,z]);
    const before=motion.amount;
    advanceLayoutDoors(ctx,.1,[a]);
    assert.equal(motion.amount,before);
    Object.assign(a,moveInRoom(a,0,.75,.18,ctx));
    assert.ok(a.z>z+.7);
    advanceLayoutDoors(ctx,2,[a]);
    assert.equal(motion.amount,1);
    assert.ok(!motion.blocked);
  }
});

test('G station uses the visible gap as a gate swings shut, including near the free end',()=>{
  const ctx=createLayoutContext(createSeatLayout(73,null,'bus'),{map:'bus'});
  const d=BUS.stationDoor,start={x:d.x-.5,z:d.minZ+.27};
  for(const [amount,cross] of [[1,true],[.54,true],[.37,true],[.08,false],[0,false]]){
    updateLayoutDoors(ctx,{doorMotion:{rear:{amount,target:0}}});
    const result=moveInRoom(start,.83,0,.18,ctx);
    if(cross)assert.ok(result.x>d.x+.32);
    else assert.ok(result.x<d.x);
  }
});
