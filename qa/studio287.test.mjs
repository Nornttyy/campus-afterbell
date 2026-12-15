import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound} from '../dist/solo-round.js';
import {CampusRoom} from '../server/room-simulation.js';
import {campusFloor,LIFT,CAMPUS_MAPS} from '../dist/classroom-layout.js';
import {OPEN_CAMPUS_MAPS} from '../dist/campus-destinations.js';
import {courseInfo,useVerb} from '../dist/round-guide287.js';
test('all released floors keep their numbers and no art state or inputs remain',()=>{
 assert.deepEqual(OPEN_CAMPUS_MAPS.map(campusFloor),[1,2,3,4,5,6,7,8,9,10,11,0]);
 for(const role of ['teacher','student']){
  const r=createSoloRound({role,map:'art'});r.start({gathering:true});
  Object.assign(r.player,{x:LIFT.x,z:LIFT.z});
  assert.equal(r.snapshot().floor,2);assert.equal(r.travelFloor('art'),false);
  assert.equal(r.travelFloor('cleanup'),true);r.step(r.elevator.remaining+.05);
  const s=r.snapshot();assert.equal(s.floor,11);assert.ok(s.cleanup);assert.ok(!('art' in s));
 }
 const room=CampusRoom.forPlay({code:'289012',map:'art',floor:12});
 assert.equal(room.floor,2);assert.equal(room.map,'classroom');
 assert.equal(typeof room.sim.artInput,'undefined');
});
test('role hints cover all playable maps and keep private data off teacher and spectator prompts',()=>{
 const names=new Set();
 for(const map of CAMPUS_MAPS.filter(m=>m!=='pool')){
  const s={map,stage:'class',player:{},teacher:{}};
  const pupil=courseInfo(s),teacher=courseInfo({...s,role:'teacher'});names.add(pupil.location);
  assert.ok(pupil.location.startsWith(campusFloor(map)?campusFloor(map)+'F':'G 层'));
  assert.notEqual(teacher.intro,pupil.intro);assert.equal(teacher.task,'');
 }
 assert.equal(names.size,12);
 const state={map:'exam',stage:'class',player:{seated:true},exam:{answered:5,copies:1,hints:[{},{}]}};
 assert.match(courseInfo(state).task,/已答 2 .*灵感 2 .*可抄 1/);
 assert.equal(useVerb({player:{broomHook:0},cleanup:{}}),'清扫');
 assert.equal(useVerb({player:{},selected:'bananaPeel',drawer:{drawnSlot:0}}),'扔蕉皮');
});
