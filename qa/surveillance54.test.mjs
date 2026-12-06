import test from 'node:test';
import assert from 'node:assert/strict';
import {TeacherRound} from '../dist/teacher-rules.js';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {CampusRoom} from '../server/room-simulation.js';
import {OPEN_CAMPUS_MAPS} from '../dist/campus-destinations.js';
import {CLASSROOM,START_BELL_POSITION,actorEyePosition,blocked,floorHeight} from '../dist/classroom-layout.js';
import {teacherViewHeight} from '../dist/camera-height58.js';
import {cameraControlApproach,cameraOptics,mountFloor,restAngles,surveillanceMounts,advanceSurveillance,suspiciousStudent,rayFraction,CAMERA_TRAP} from '../dist/surveillance54.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {referenceNotice} from '../dist/reference-notices55.js';
import {soundForEvent} from '../dist/audio-events69.js';
import {loadGeometry} from './gltf-geometry.mjs';

function aim(r,mount,pupil=r.player){
 const point=cameraControlApproach(mount,r.layout);assert.ok(point,r.map+' approach to '+mount.id);
 const {x,z}=point,dx=mount.panel.x-x,dz=mount.panel.z-z,eye=floorHeight(x,z,r.map,mount.busDeck)+teacherViewHeight({});
 Object.assign(pupil,{x,z,seated:false,captivity:'free',caught:false,busDeck:mount.busDeck||0,
  yaw:Math.atan2(dx,dz),pitch:Math.atan2(eye-mountFloor(mount,r.map)-mount.panel.y,Math.hypot(dx,dz))});
}
function lesson(map='classroom',tuning={}){
 const r=new TeacherRound({map,tuning,seed:73,target:100});r.start();r.stage='class';r.teacher.carriedId=null;return r;
}
function sample(r,dt=.5){r.elapsed+=dt;advanceSurveillance(r,dt);}
function withSubject(){
 const r=lesson(),m=surveillanceMounts(r.map)[0];
 r.score=25;aim(r,m);assert.ok(r.deploySurveillance(m.id));
 const d=r.surveillance.devices[0],p=r.students[0];r._team=new Set([p.id]);
 const t=restAngles(m);
 // Stand at eye level on the optical axis. This is a real camera in the classroom.
 const eye=cameraOptics(m,r.map,t.yaw,t.pitch);Object.assign(p,{visible:true,seated:false,crouched:false,caught:false,captivity:'free',_slots:[{action:'snack'}],_drawnSlot:0});
 const range=(eye.y-actorEyePosition(p,r.map).y)/-eye.dy;
 Object.assign(p,{x:eye.x+range*eye.dx,z:eye.z+range*eye.dz});
 return {r,m,d,p};
}

test('each enabled map has reachable wall controls; four rooms in the dorm, no trap on the schoolyard',()=>{
 let count=0;for(const map of OPEN_CAMPUS_MAPS){
  const r=lesson(map),mounts=surveillanceMounts(map);
  assert.equal(mounts.length,map==='playground'?0:map==='dorm'?4:2,map);
  assert.equal(new Set(mounts.map(m=>m.id)).size,mounts.length);
  for(const m of mounts){
   aim(r,m);assert.equal(blocked(r.player.x,r.player.z,.23,r.layout,m.busDeck),false,map+' unavailable approach to '+m.id);
   r.score=75;assert.ok(r.deploySurveillance(m.id),map+' '+m.id);
   r.surveillance.devices.length=0;count++;
  }
 }
 assert.equal(count,24);const field=lesson('playground');field.score=90;sample(field);
 assert.deepEqual(surveillanceMounts('playground2'),[]);assert.equal(field.snapshot().surveillance.enabled,false);
 assert.equal(field.snapshot().surveillance.charges,0);assert.equal(field.deploySurveillance('front'),false);
 assert.ok(!field._events.some(e=>e.type.startsWith('surveillance')));
});
test('charges depend on score thresholds, accumulate, spend once, and reset at dismissal',()=>{
 const r=lesson('dorm'),mm=surveillanceMounts('dorm');
 r.elapsed=400;r.score=24.99;aim(r,mm[0]);assert.equal(r.deploySurveillance(mm[0].id),false);
 r.score=25;sample(r);assert.equal(r.snapshot().surveillance.charges,1);r.score=22;assert.ok(r.deploySurveillance(mm[0].id));
 assert.equal(r.deploySurveillance(mm[0].id),false);
 r.score=75;sample(r);assert.equal(r.snapshot().surveillance.charges,2);
 for(const m of mm.slice(1,3)){aim(r,m);assert.ok(r.deploySurveillance(m.id));}
 aim(r,mm[3]);assert.equal(r.deploySurveillance(mm[3].id),false);
 r._finish('lost','timeout');assert.deepEqual(r.snapshot().surveillance.devices,[]);assert.equal(r.surveillance.earned,0);
 r.reset(32);assert.equal(r.surveillance.devices.length,0);assert.equal(r.snapshot().surveillance.charges,0);
});

test('teaching rooms mount both traps at the same height on opposite side-wall midpoints',()=>{
 const z=(CLASSROOM.minZ+CLASSROOM.maxZ)/2;
 for(const map of ['classroom','classroom2','night','tiered','computer','exam','cleanup','hotpot','cafeteria']){
  const [window,hall]=surveillanceMounts(map);
  assert.ok(Math.abs(window.x-CLASSROOM.minX)<.32);
  assert.ok(Math.abs(hall.x-CLASSROOM.maxX)<.32);
  assert.ok(Math.abs(hall.panel.z-START_BELL_POSITION.z)>.5);
  assert.equal(mountFloor(window,map)+window.y,mountFloor(hall,map)+hall.y);
  for(const m of [window,hall]){
   assert.equal(m.z,z);
   const {yaw,pitch}=restAngles(m),eye=cameraOptics(m,map,yaw,pitch);
   assert.ok((m===window?eye.dx:-eye.dx)>.85&&eye.dy<0&&Math.abs(eye.dz)<1e-6);
   const worldY=mountFloor(m,map)+m.y;
   assert.ok(worldY>3.6&&worldY<4.0);
  }
 }
});
test('host trap settings work with custom targets and do not grant percentages beyond one hundred',()=>{
 const r=lesson('classroom',{trapUnlockPercent:40});r.target=50;r.score=19.99;assert.equal(r.snapshot().surveillance.available,false);
 r.score=20;assert.equal(r.snapshot().surveillance.charges,1);r.score=49;assert.equal(r.snapshot().surveillance.charges,2);assert.equal(r.snapshot().surveillance.nextPercent,null);
 const disabled=lesson('classroom',{trapsEnabled:0});disabled.score=90;sample(disabled);aim(disabled,surveillanceMounts('classroom')[0]);assert.equal(disabled.deploySurveillance('front'),false);
});
test('teacher must be close, looking at the correct control or camera, in class and free',()=>{
 const r=lesson(),m=surveillanceMounts('classroom')[0];r.score=25;aim(r,m);const pose={...r.player};
 for(const change of [{x:2},{yaw:r.player.yaw+Math.PI},{captivity:'stunned'},{id:1},{seated:true}]){
  Object.assign(r.player,pose,change);assert.equal(r.deploySurveillance('front'),false);
 }
 Object.assign(r.player,pose);r.stage='seating';assert.equal(r.deploySurveillance('front'),false);
 r.stage='class';r.player.pitch=Math.atan2(floorHeight(r.player.x,r.player.z,r.map)+teacherViewHeight(r.player)-mountFloor(m,r.map)-m.y,Math.hypot(m.x-r.player.x,m.z-r.player.z));
 assert.ok(r.deploySurveillance('front'));assert.ok(r.viewSurveillance('front'));assert.equal(r.snapshot().surveillance.viewing,'front');
 assert.equal(interactionIntent(r.snapshot(),{kind:'rear-door'},'Q').method,'closeSurveillance');assert.ok(r.closeSurveillance());
});
test('only visible misconduct triggers a five second tracking alarm and no automatic capture',()=>{
 const {r,d,p}=withSubject();p._drawnSlot=null;sample(r,.01);assert.equal(d.alarmId,null);
 p._drawnSlot=0;sample(r,.5);assert.equal(d.alarmId,p.id);const first=d.alarmUntil;
 assert.ok(Math.abs(first-r.elapsed-5)<1e-6);const yaw=d.yaw;p.z+=.15;sample(r,.10);assert.notEqual(yaw,d.yaw);
 for(let i=0;i<50;i++)sample(r,.1);
 assert.equal(d.alarmId,null);assert.equal(p.captivity,'free');
 assert.equal(r._events.filter(e=>e.type==='surveillance-alarm').length,1);
 const notice=r._events.find(e=>e.type==='surveillance-alarm');assert.ok(referenceNotice(notice,'teacher'));assert.equal(referenceNotice(notice,'student'),null);
 assert.equal(soundForEvent(notice,p)?.kind,'surveillance-alarm');
});
test('walking empty-handed, studying, the plunger, and browsing the desktop are safe',()=>{
 const p={captivity:'free',_slots:[{}],_drawnSlot:0};for(const action of ['pen','book','plunger']){p._slots[0].action=action;assert.equal(suspiciousStudent(p),false);}
 p._drawnSlot=null;p._computerActive=true;for(const app of ['desktop','photoshop','unity']){p._computerApp=app;assert.equal(suspiciousStudent(p),false);}
 for(const app of ['snake','valorant','miner','tetris']){p._computerApp=app;assert.equal(suspiciousStudent(p),true);}
 p._computerActive=false;p._drawnSlot=0;p._slots[0].action='gum';p.holding=true;p._bubbleElapsed=1;assert.equal(suspiciousStudent(p),true);
 p._bubbleElapsed=8;assert.equal(suspiciousStudent(p),false);
});
test('walls, smoke, distance, and car decks occlude the lens, including while tracking',()=>{
 const {r,d,p}=withSubject();
 const eye=cameraOptics(d,r.map,d.yaw,d.pitch);
 const smoke={x:(p.x+eye.x)/2,y:(actorEyePosition(p,r.map).y+eye.y)/2-.8,z:(p.z+eye.z)/2,radius:1.2,density:1,remaining:5};
 r.smokes=[smoke];sample(r,.01);assert.equal(d.alarmId,null);
 r.smokes=[];sample(r,.5);assert.equal(d.alarmId,p.id);
 r.smokes=[smoke];sample(r,.5);assert.equal(d.alarmId,null);
 r.smokes=[];p.z-=30;sample(r,.5);assert.equal(d.alarmId,null);
 const wall={minX:-1,maxX:1,minY:0,maxY:4,minZ:1,maxZ:1.2};
 assert.equal(rayFraction({x:0,y:2,z:0},{x:0,y:2,z:4},[wall],0),.25);
 const bus=lesson('bus'),m=surveillanceMounts('bus')[1];bus.score=25;aim(bus,m);assert.ok(bus.deploySurveillance('back'));
 const other=bus.students[0];bus._team=new Set([other.id]);Object.assign(other,{x:m.target.x,z:m.target.z,busDeck:0,_drawnSlot:0,_slots:[{action:'snack'}]});
 sample(bus,.01);assert.equal(bus.surveillance.devices[0].alarmId,null);
});
test('sweep reaches seventy-five degrees, waits five seconds and turns back',()=>{
 const {r,d}=withSubject();r._team.clear();const base=d.yaw;
 for(let i=0;i<75;i++)sample(r,.05);assert.ok(Math.abs(d.yaw-base-CAMERA_TRAP.sweep)<1e-6);
 const atEnd=d.yaw;for(let i=0;i<98;i++)sample(r,.05);assert.equal(d.yaw,atEnd);
 for(let i=0;i<8;i++)sample(r,.05);assert.ok(d.yaw<atEnd);
});
test('multiplayer guests see one authoritative camera and its alarm without access to the teacher feed',()=>{
 const room=new CampusRoom({code:'SURV54',seed:73}),host=room.join({name:'老师',rolePreference:'teacher'}),guest=room.join({name:'学生'});
 room.begin(host);const r=room.sim;r.stage='class';r.score=r.target*.25;
 room.withMember(host,sim=>aim(sim,surveillanceMounts(sim.map)[0]));assert.ok(room.command(host,'deploySurveillance',['front']));
 room.command(host,'viewSurveillance',['front']);assert.throws(()=>room.command(guest,'deploySurveillance',['back']));
 const serverDevice=r.surveillance.devices[0],teacher=room.snapshot(host).surveillance,student=room.snapshot(guest).surveillance;
 assert.deepEqual(student.devices,teacher.devices);assert.equal(teacher.viewing,'front');assert.equal(student.viewing,null);assert.equal(student.available,false);
 student.devices[0].target.x=999;assert.notEqual(serverDevice.target.x,999);
 const p=guest.context.player,eye=cameraOptics(serverDevice,r.map,serverDevice.yaw,serverDevice.pitch);
 Object.assign(p,{seated:false,caught:false,captivity:'free',_slots:[{action:'drink',heldBy:p.id}],_drawnSlot:0});const dist=(eye.y-actorEyePosition(p,r.map).y)/-eye.dy;
 p.x=eye.x+dist*eye.dx;p.z=eye.z+dist*eye.dz;room.tick(.05);
 assert.equal(room.snapshot(host).surveillance.devices[0].alarm,true);assert.equal(room.snapshot(guest).surveillance.devices[0].alarm,true);
 assert.equal('alarmId' in room.snapshot(host).surveillance.devices[0],false);
});
test('an AI teacher in a solo student round can activate the same real wall control',()=>{
 const r=new ClassroomRound({seed:73,target:100});r.start();r.stage='class';r.score=25;
 const m=surveillanceMounts(r.map)[0];aim(r,m,r.teacher);r._teacherEntryRoute=null;r.step(.2);
 assert.equal(r.snapshot().surveillance.devices[0]?.id,m.id);assert.equal(r.snapshot().surveillance.available,false);
});
test('the supplied Tripo geometry has a fixed bracket and a separate rotating lens housing',async()=>{
 const {scene}=await loadGeometry('surveillance-camera271.glb');
 for(const name of ['CameraBracket','CameraHead']){const mesh=scene.getObjectByName(name);assert.ok(mesh?.isMesh);assert.ok(mesh.geometry.index.count>180);}
 for(const m of surveillanceMounts('classroom')){assert.ok(m.x-.15>CLASSROOM.minX&&m.x+.15<CLASSROOM.maxX);assert.ok(m.z>CLASSROOM.minZ&&m.z<CLASSROOM.maxZ);}
});
