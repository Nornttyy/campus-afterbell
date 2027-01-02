import test from 'node:test';
import assert from 'node:assert/strict';
import {CampusRoom} from '../server/room-simulation.js';
import {validCommand} from '../dist/room-validation79.js';
import {createSoloRound} from '../dist/solo-round.js';
import {OPEN_CAMPUS_MAPS} from '../dist/campus-destinations.js';
import {teacherViewHeight} from '../dist/camera-height58.js';
import {blocked,floorHeight,DOORS,updateLayoutDoors} from '../dist/classroom-layout.js';
import {launchDrone,advanceDrones,steerDrone,flightSnapshot} from '../dist/rescue-drone439.js';
import {radarAnchor,advanceSurveillance,surveillanceMounts} from '../dist/surveillance54.js';
import {equipLoose} from '../dist/field-items116.js';
import {interactionIntent} from '../dist/interaction-intent54.js';

function solo(map='classroom',role='student'){
 const r=createSoloRound({map,role,seed:73});r.start();r.stage='class';
 r._advanceTeacher=r._perceive=()=>{};
 for(const a of r.students)if(a!==r.player){a.visible=false;a._decisionAt=Infinity;}
 if(role==='student')Object.assign(r.player,{x:0,z:3.8,yaw:Math.PI,pitch:0,captivity:'free',seated:false,seatId:null});
 return r;
}
function aim(r){
 const a=radarAnchor(r.map),p=r.player;
 p.busDeck=a.busDeck??0;p.seated=false;
 for(const d of [1.2,1,.75,1.6,1.4,.52])for(const angle of [0,.4,-.4,.74,-.74]){
  const yaw=a.yaw+angle,x=a.x+d*Math.sin(yaw),z=a.z+d*Math.cos(yaw);
  if(blocked(x,z,.22,r.layout,p.busDeck))continue;
  Object.assign(p,{x,z,yaw:yaw+Math.PI,pitch:Math.atan2(teacherViewHeight(p)+floorHeight(x,z,r.map,0,r.layout)-a.y,d)});return a;
 }
 assert.fail('no accessible approach on '+r.map);
}
function peers(){
 const room=new CampusRoom({code:'ITEM39',seed:73});
 const host=room.join({name:'老师',rolePreference:'teacher'}),a=room.join({name:'小松'}),b=room.join({name:'小云'});
 room.begin(host);const r=room.sim;r.stage='class';r.score=r.target*.25;
 assert.equal(host.role,'teacher');assert.equal(a.role,'student');assert.equal(b.role,'student');
 for(const m of [a,b])Object.assign(m.context.player,{x:0,z:m===a?3.8:2.69,yaw:m===a?Math.PI:0,pitch:0,seated:false,seatId:null,captivity:'free',visible:true});
 for(const s of r.students)if(s!==a.context.player&&s!==b.context.player)s.visible=false;
 return {room,r,host,a,b,p:a.context.player,v:b.context.player};
}
function give(room,m,k){
 room.withMember(m,r=>equipLoose(r,r.player,k));
}
function tick(room,seconds){for(let i=0;i<Math.round(seconds*20);i++)room.tick(.05);}

test('every open floor has a reachable two metre radar; it consumes a shared charge once',()=>{
 for(const map of OPEN_CAMPUS_MAPS){
  const r=solo(map,'teacher');aim(r);
  assert.equal(r.enableRadar(),false,map);
  r.score=r.target*.25;
  const command=interactionIntent(r.snapshot(),{kind:'radar'},'E');
  assert.equal(command?.method,'enableRadar',map);
  r.player.yaw+=Math.PI;assert.equal(r.enableRadar(),false,map);r.player.yaw-=Math.PI;
  assert.ok(r.enableRadar(),map);
  assert.equal(r.snapshot().surveillance.charges,0);assert.ok(r.snapshot().radar.active);
  if(map==='playground')assert.equal(surveillanceMounts(map).length,0);
  r.score=r.target*.5;
  assert.equal(r.enableRadar(),false,map);
  assert.equal(r.snapshot().surveillance.charges,map==='playground'?0:1);
  r._finish('lost','timeout');assert.equal(r.snapshot().radar,undefined);
 }
});

test('the radar reports a recent sound, never a student identity or their subsequent path',()=>{
 const {room,r,host,a,p}=peers();room.withMember(host,aim);
 assert.equal(room.command(host,'enableRadar',[1]),false);
 assert.equal(validCommand({name:'enableRadar',args:[]}),true);
 assert.equal(validCommand({name:'enableRadar',args:[123]}),false);
 assert.equal(room.command(host,'enableRadar',[]),true);
 r._events.push({type:'food-complete',studentId:p.id,x:p.x,z:p.z});advanceSurveillance(r,.01);
 const s=room.snapshot(host),first=s.radar.marks[0];
 assert.deepEqual(Object.keys(first).sort(),['bearing','life']);assert.deepEqual(room.snapshot(a).radar,{active:true});
 p.z+=4;assert.equal(room.snapshot(host).radar.marks[0].bearing,first.bearing);
 host.context.player.yaw+=.25;assert.notEqual(room.snapshot(host).radar.marks[0].bearing,first.bearing);
 r.elapsed+=1.01;advanceSurveillance(r,.01);assert.equal(room.snapshot(host).radar.marks.length,0);
});

test('flying does not move the pilot, respects walls and stops automatically after 30 seconds',()=>{
 const r=solo(),p=r.player;equipLoose(r,p,'drone');assert.ok(r.hold(true));r.step(.5);
 assert.equal(r.snapshot().flight,undefined);r.hold(false);r.step(.5);assert.equal(r.snapshot().flight,undefined);
 assert.ok(r.hold(true));r.step(1.05);const start=r.snapshot();
 assert.equal(start.flight.remaining,30);assert.equal(start.player.piloting,true);
 assert.ok(r.controlSupply('up'));assert.ok(r.setMovement(1,0));r.step(4);
 const view=r.snapshot().flight;
 assert.equal(r.player.x,start.player.x);assert.equal(r.player.z,start.player.z);
 assert.ok(view.y>start.flight.y+.1&&view.y<5);
 assert.ok(view.x>start.flight.x+.1&&view.x<7.34);
 assert.ok(r.controlSupply('level'));assert.ok(r.setMovement(0,0));assert.ok(r.setLook(.82,-.44));
 assert.equal(p.yaw,Math.PI);assert.ok(Math.abs(r.snapshot().flight.yaw-.82)<1e-6);
 r.pause(true);const left=r.snapshot().flight.remaining;r.step(12);assert.equal(r.snapshot().flight.remaining,left);
 r.pause(false);r.step(26);
 assert.equal(r.snapshot().flight,undefined);assert.equal(r.snapshot().flights,undefined);
 assert.ok(!p._piloting&&r.setMovement(0,-1));
});

test('flight accelerates, coasts in world space, turns and settles independently of frame rate',()=>{
 const fly=fps=>{
  const r=solo(),p=r.player;assert.ok(launchDrone(r,p));
  const d=r.flights.get(p.id),x=d.x,z=d.z;
  const step=s=>{for(let i=0;i<Math.round(s*fps);i++)advanceDrones(r,1/fps);};
  assert.ok(steerDrone(r,p,'move',1,0));
  step(.1);assert.ok(d.vx>0&&d.vx<1.6&&d.bank>.05);
  step(.3);assert.ok(d.vx>2&&d.vx<=2.5);
  assert.ok(d.bodyYaw<Math.PI-.1&&d.bodyYaw>Math.PI-.33);
  const turn=[d.x-x,d.vx,d.bodyYaw,d.bank];
  assert.ok(steerDrone(r,p,'move',0,0));
  assert.ok(steerDrone(r,p,'look',-Math.PI+.015,0));
  const previous=d.bodyYaw;
  step(.1);assert.ok(d.vx>0&&d.vx<turn[1]&&d.bank>0&&d.bank<turn[3]);
  assert.ok(Math.cos(d.bodyYaw-previous)>.96,'yaw takes the short arc');
  assert.equal(flightSnapshot(r,p).flight.moving,true);
  assert.ok(steerDrone(r,p,'look',.68,.31));
  step(1.2);assert.ok(d.x-x>turn[0]+.20&&d.x-x<turn[0]+.355);
  assert.equal(d.z,z);assert.equal(flightSnapshot(r,p).flight.moving,false);
  assert.ok(Math.abs(d.bodyYaw-.68)<.001&&!d.bank&&!d.lean);
  return [...turn,d.x-x];
 };
 const fine=fly(120);
 for(const fps of [10,20,30,60]){
  const sample=fly(fps);
  assert.ok(sample.every((v,i)=>Math.abs(v-fine[i])<.001),'unstable turn or braking distance at '+fps);
 }
});

test('diagonal speed is limited, thrust can reverse and the ceiling stops only vertical motion',()=>{
 const r=solo(),p=r.player;assert.ok(launchDrone(r,p));
 const d=r.flights.get(p.id);
 steerDrone(r,p,'move',1,-1);r.controlSupply('up');
 advanceDrones(r,.34);
 assert.ok(Math.hypot(d.vx,d.vz)<=2.5&&d.vx>1&&d.vz< -1);
 assert.ok(d.vy>1&&d.vy<=1.5&&d.bank>0&&d.lean>0);
 steerDrone(r,p,'move',-1,0);advanceDrones(r,.025);
 assert.ok(d.vx>0&&d.bank>0,'no instant flip on reversal');
 advanceDrones(r,.27);assert.ok(d.vx<0&&d.bank<0);
 steerDrone(r,p,'move',0,0);advanceDrones(r,3);
 const top=d.y;assert.equal(d.vy,0);
 steerDrone(r,p,'move',1,0);advanceDrones(r,.22);
 assert.ok(d.vx>1&&d.y===top&&d.vy===0,'slide along ceiling');
 r.controlSupply('down');advanceDrones(r,.15);
 assert.ok(d.y<top&&d.vy<0&&d.vy>=-1.5);
});

test('drone rescue needs a continuous nearby hold, cancels on range loss, and operates an actual door',()=>{
 const r=solo(),p=r.player,s=r.students.find(a=>a!==p);r._team.add(s.id);
 assert.ok(launchDrone(r,p));const d=r.flights.get(p.id);
 Object.assign(d,{x:0,y:1.28,z:3.8,pitch:0,yaw:Math.PI});
 Object.assign(s,{x:0,z:2.7,captivity:'bound',caught:true,visible:true,seated:false,seatId:null,_boundAt:0});
 assert.equal(r.snapshot().flight.target?.type,'rescue');assert.ok(r.controlSupply('use'));
 advanceDrones(r,.9);assert.ok(d.progress>0);assert.ok(r.controlSupply('cancel'));assert.equal(d.progress,0);
 assert.ok(r.controlSupply('use'));advanceDrones(r,1);d.z=5;advanceDrones(r,.02);assert.equal(d.progress,0);assert.equal(s.captivity,'bound');
 d.z=3.8;assert.ok(r.controlSupply('use'));advanceDrones(r,2.05);assert.equal(s.captivity,'free');
 const front=DOORS.find(a=>a.id==='front');updateLayoutDoors(r.layout,{frontDoorClosed:true});
 Object.assign(d,{x:6.38,y:1.22,z:front.minZ+.23,yaw:Math.PI/2});
 assert.equal(flightSnapshot(r,p).flight.target?.type,'door');assert.ok(r.controlSupply('use'));
 advanceDrones(r,1.99);assert.equal(r.layout.doorMotion.front.target,0);
 advanceDrones(r,.01);
 assert.equal(r.layout.doorMotion.front.target,1);
 assert.ok(r.controlSupply('exit'));assert.equal(r.controlSupply('use'),false);
});

test('a peer can steer only their own drone and cannot move its pilot or see another remote HUD',()=>{
 const {room,r,host,a,b,p}=peers();give(room,a,'drone');
 assert.ok(room.command(a,'hold',[true]));tick(room,1.1);
 const mine=room.snapshot(a),other=room.snapshot(b);assert.ok(mine.flight);
 assert.equal(room.snapshot(host).flight,undefined);assert.equal(other.flight,undefined);
 assert.deepEqual(other.flights,mine.flights);assert.equal(other.flights.length,1);
 assert.equal(room.command(b,'controlSupply',['exit']),false);
 assert.equal(room.command(host,'controlSupply',['up']),false);
 assert.equal(room.command(a,'controlSupply',['wrench']),false);
 assert.equal(room.command(a,'jump',[]),false);
 assert.ok(room.command(a,'controlSupply',['up']));assert.ok(room.command(a,'setMovement',[0,-1]));
 tick(room,.22);const moving=room.snapshot(a);assert.ok(moving.flight.y>mine.flight.y);
 assert.equal(moving.player.z,mine.player.z);assert.equal(r.flights.size,1);
 assert.ok(moving.flight.lean>.05);
 assert.ok(room.command(a,'setMovement',[1,0]));tick(room,.22);
 const bank=room.snapshot(a).flight;assert.ok(bank.bank>.05);
 for(const observer of [b,host]){
  const seen=room.snapshot(observer).flights[0];
  for(const key of ['x','y','z','bodyYaw','bank','lean'])assert.equal(seen[key],bank[key]);
 }
 assert.ok(room.command(a,'controlSupply',['level']));
 room.disconnect(a);assert.equal(r.flights.size,0);assert.equal(p._piloting,undefined);
 assert.equal(room.snapshot(b).flights,undefined);
});

test('clamped peer can break free, and a disconnect does not strand another player',()=>{
 const {room,r,a,b,p,v}=peers();give(room,a,'tongs');
 assert.ok(room.command(a,'hold',[true]));assert.equal(room.snapshot(b).player.clampedBy,p.id);
 assert.equal(room.command(b,'jump',[]),false);assert.equal(room.command(b,'hold',[true]),false);
 assert.equal(room.command(b,'controlSupply',['release']),true);
 assert.equal(room.snapshot(a).supply.grabs,2);assert.equal(room.snapshot(b).player.clampedBy,undefined);
 r.elapsed+=1.1;assert.ok(room.command(a,'hold',[true]));room.disconnect(a);
 assert.equal(v._clampedBy,undefined);assert.equal(p._clampId,undefined);
});

test('wire validation rejects extra fields, non-finite motion and unsupported flight operations',()=>{
 for(const args of [[],[''],[1],[true],['up',1],['up',{}],['warp'],['use',9]])assert.equal(validCommand({name:'controlSupply',args}),false);
 for(const op of ['exit','use','cancel','level','up','down','release'])assert.ok(validCommand({name:'controlSupply',args:[op]}));
 const r=solo();launchDrone(r,r.player);
 assert.equal(steerDrone(r,r.player,'move',Infinity,0),false);assert.equal(steerDrone(r,r.player,'look',1,NaN),false);
});

test('drone E opens and Q closes the front leaf after a full hold on the correct handle',()=>{
 const r=solo(),p=r.player,door=DOORS.find(a=>a.id==='front');
 assert.ok(launchDrone(r,p));const d=r.flights.get(p.id);
 updateLayoutDoors(r.layout,{frontDoorClosed:true});
 Object.assign(d,{x:6.35,y:1.22,z:door.minZ+.23,yaw:Math.PI/2});
 assert.equal(r.snapshot().flight.target.label,'开门');assert.ok(r.controlSupply('use'));
 advanceDrones(r,1.95);assert.equal(r.controlSupply('use'),false);
 assert.ok(r.controlSupply('cancel'));advanceDrones(r,2);
 assert.equal(r.layout.doorMotion.front.amount,0);
 assert.ok(r.controlSupply('use'));advanceDrones(r,2);
 assert.equal(r.layout.doorMotion.front.amount,0);
 assert.equal(r.layout.doorMotion.front.target,1);
 r.step(.5);
 assert.equal(r.layout.doorMotion.front.amount,1);
 assert.equal(r.snapshot().flight.target,null);
 Object.assign(d,{x:7.30+door.maxZ-door.minZ-.23,z:door.maxZ-.67,yaw:0});
 assert.equal(r.snapshot().flight.target.label,'关门');assert.equal(r.controlSupply('use'),false);
 assert.ok(r.controlSupply('close'));advanceDrones(r,1.99);assert.equal(r.layout.doorMotion.front.target,1);
 advanceDrones(r,.01);
 assert.equal(r.layout.doorMotion.front.target,0);
});

test('a drone operates real dorm and toilet leaves and the two outdoor radio switches',()=>{
 const goals=[
   ['toilet','stall',0,-5,4.52,1.05,.39],
   ['bus','stall',38,-5.47,-13.66,1.75,0],
   ['dorm','dorm',4,5.81,-9.65,1.41,0],
   ['dorm','dorm',1,14.03,-6.35,1.41,Math.PI],
   ['playground','radio',0,-20.80,-33.13,1.18,0],
   ['bus','radio',0,-1.80,-16.56,2.61,0]
 ];
 for(const [map,type,id,x,z,y,yaw] of goals){
   const r=solo(map),p=r.player;
   const d={id:1,x,y,z,yaw,pitch:0,owner:p.id,dx:0,dz:0,lift:0,task:null,progress:0,until:30};
   r.flights.set(p.id,d);p._piloting=true;
   const targets=type==='stall'?r._toiletDoorTargets:r._dormDoorTargets;
   const before=targets?.[id],aim=r.snapshot().flight.target;
   assert.equal(aim?.type,type,map);assert.equal(aim?.id,id,map);
   assert.ok(r.controlSupply(aim.close?'close':'use'),map);
   if(type==='dorm'){
     advanceDrones(r,1.9);assert.equal(targets[id],before);
     advanceDrones(r,.1);
   }
   if(type==='radio'){
     const song=r.radio?.track;assert.ok(song);
     assert.ok(r.controlSupply('use'));assert.notEqual(r.radio?.track,song);
   }else assert.notEqual(targets[id],before);
   assert.ok(r.controlSupply('exit'));
 }
});
