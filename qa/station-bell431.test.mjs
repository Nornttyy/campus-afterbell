import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createSoloRound} from '../dist/solo-round.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {CAMPUS_MAPS,LIFT,START_BELL_POSITION} from '../dist/classroom-layout.js';
import {elevatorDuration} from '../dist/elevator-session.js';
import {BUS} from '../dist/bus-layout86.js';
import {stationGlazing} from '../dist/coach-finish93.js';
import {createBusRoom} from '../dist/bus-room86.js';
import {BELL_FACE,startBellPosition} from '../dist/start-bell431.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

const station=startBellPosition('bus');
const enterLift=player=>Object.assign(player,{x:LIFT.x,z:LIFT.z,seated:false});
function face(round,point,offset=1.25){
  Object.assign(round.player,{x:point.x+offset,z:point.z});
  round.setLook(-Math.PI/2,0);
}

test('the G button and its sign fit the plaster strip between the station window and the door',()=>{
  const {plateWidth,labelZ,labelWidth,labelX}=BELL_FACE;
  const left=station.z+plateWidth/2,right=station.z+labelZ-labelWidth/2;
  assert.ok(station.x+labelX>BUS.stationDoor.x+.07);
  assert.ok(labelZ+labelWidth/2 < -plateWidth/2);
  assert.ok(left<stationGlazing.start-.05);
  assert.ok(right>BUS.stationDoor.maxZ+.0275);
  assert.ok(Math.abs(left+right-stationGlazing.start-BUS.stationDoor.maxZ)<.04);
  assert.ok(labelZ-labelWidth/2 > -1.46);
  for(const map of CAMPUS_MAPS)if(map!=='bus')assert.deepEqual(startBellPosition(map),START_BELL_POSITION);
});

for(const role of ['student','teacher']){
  test(role+' can ring the G bell after travelling from 2F, exactly once and at the visible button',()=>{
    const r=createSoloRound({role,seed:431});
    r.start({gathering:true});
    assert.deepEqual(r.snapshot().startBell,START_BELL_POSITION);
    enterLift(r.player);
    assert.ok(r.travelFloor('bus'));
    assert.equal(r.startBell(),false);
    r.step(elevatorDuration('classroom','bus'));
    assert.equal(r.snapshot().floor,0);
    assert.deepEqual(r.snapshot().startBell,station);
    assert.equal(r.startBell(),false);
    face(r,START_BELL_POSITION);
    assert.equal(r.startBell(),false,'ordinary classroom spot must not trigger at G');
    face(r,station,1.7);
    assert.equal(r.startBell(),false);
    face(r,station,-.55);
    r.setLook(Math.PI/2,0);
    assert.equal(r.startBell(),false,'through station wall');
    face(r,station);
    r.setLook(Math.PI/2,0);
    assert.equal(r.startBell(),false,'looking away');
    r.setLook(-Math.PI/2,0);
    assert.equal(r.snapshot().startBellAvailable,true);
    assert.equal(r.startBell(),true);
    assert.equal(r.startBell(),false);
    assert.equal(r.snapshot().stage,'seating');
    assert.deepEqual(r.drainEvents().filter(e=>e.type==='school-bell'),[{type:'school-bell',...station}]);
  });
}

test('close aim on the lettering still works without extending reach or selecting the adjacent wall',()=>{
  for(const map of ['classroom','bus']){
    const r=createSoloRound({map,seed:431});
    const {startBell:bell}=r.start({gathering:true});
    const label={x:bell.x,z:bell.z+BELL_FACE.labelZ};
    face(r,label,.58);
    assert.equal(r.snapshot().startBellAvailable,true);
    face(r,{x:label.x,z:label.z-BELL_FACE.labelWidth/2-.05},.58);
    assert.equal(r.startBell(),false);
    face(r,label,1.55);
    assert.equal(r.startBell(),false);
    face(r,label,.58);
    assert.equal(r.startBell(),true);
  }
});

for(const bellAccess of ['host','all']){
  test('G uses the same bell position for both peers and respects '+bellAccess+' access',()=>{
    const room=CampusRoom.forPlay({code:'431431',seed:431,settings:{duration:600,target:120,bellAccess}});
    const host=room.join({name:'甲'});
    assert.equal(room.snapshot(host).startBellAvailable,false);
    const guest=room.join({name:'乙'});
    for(const m of [host,guest])enterLift(m.context.player);
    assert.ok(room.command(host,'travelFloor',['bus']));
    assert.equal(room.snapshot(host).startBellAvailable,false);
    room.tick(elevatorDuration('classroom','bus'));
    for(const m of [host,guest]){
      const s=room.snapshot(m);
      assert.deepEqual(s.startBell,station);
      assert.equal(s.startBellAvailable,m===host||bellAccess==='all');
    }
    if(bellAccess==='host')assert.throws(()=>room.command(guest,'startBell',[]),{status:403});
    assert.ok(room.command(bellAccess==='host'?host:guest,'startBell',[]));
    room.tick(.08);
    for(const m of [host,guest])assert.equal(room.snapshot(m).stage,'seating');
    const events=room.events.filter(e=>e.type==='school-bell');
    assert.deepEqual(events.map(({x,z})=>({x,z})),[station]);
  });
}

test('the station renders its own clickable cap at the authoritative target and depresses it without moving 2F',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture());
  const scene=new T.Group(),helpers=hotpotHelpers(scene),schoolBell=new T.Group();
  schoolBell.position.set(START_BELL_POSITION.x,0,START_BELL_POSITION.z);
  const cap=helpers.box(helpers.mat('#ef5d4d'),[BELL_FACE.capX,BELL_FACE.y,0],[.045,.42,.42],null,schoolBell);
  cap.name='school-start-button';
  const bus=createBusRoom({...helpers,scene,schoolBell,stationDoorModel:new T.Group(),bakeStatic:()=>{}});
  t.after(()=>{bus.dispose();helpers.dispose();});
  bus.setActive(true);
  const r=createSoloRound({map:'bus',seed:431});
  const s=r.start({gathering:true});
  bus.update(s,1/60);
  scene.updateMatrixWorld(true);
  const p=s.player,origin=new T.Vector3(p.x,BELL_FACE.y,p.z);
  const direction=new T.Vector3(Math.sin(p.yaw),0,Math.cos(p.yaw));
  const ray=new T.Raycaster(origin,direction,0,2.2);
  assert.equal(ray.intersectObject(bus.bell,true)[0]?.object,bus.bellCap);
  const centre=bus.bellCap.getWorldPosition(new T.Vector3());
  assert.ok(Math.abs(centre.x-s.startBell.x-BELL_FACE.capX)<1e-6);
  assert.equal(centre.z,s.startBell.z);
  assert.ok(s.startBellAvailable&&r.startBell());
  bus.update(r.snapshot(),1/60);
  assert.equal(bus.bellCap.position.x,BELL_FACE.pressedX);
  assert.equal(cap.position.x,BELL_FACE.capX);
});
