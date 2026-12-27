import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createDormRoom,DORM_BEDS} from '../dist/dorm-room70.js';
import {createHotpotRoom} from '../dist/hotpot-room70.js';
import {hotpotLayout} from '../dist/hotpot-layout70.js';
import {POT_MOUTH} from '../dist/hotpot-rules94.js';
import {createToiletRoom,toiletPlan} from '../dist/toilet-room70.js';
import {BUS_RESTROOM} from '../dist/bus-layout86.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

function roomFor(t,make,options={}){
 const helpers=hotpotHelpers(new T.Group());
 const room=make({...helpers,...options});
 t.after(()=>{room.dispose();helpers.dispose();});
 return room;
}

test('washroom glaze has square tiles at both axes, independent of contact shadows and coach flooring',t=>{
 for(const seed of [0,1,2]){
  const room=roomFor(t,createToiletRoom,{plan:toiletPlan(seed)});
  const mesh=room.group.getObjectByName('toilet-tiled-floor');
  const {width,height}=mesh.geometry.parameters;
  const {map,bumpMap,roughnessMap,aoMap}=mesh.material;
  assert.ok(Math.abs(width/map.repeat.x-height/map.repeat.y)<1e-6);
  assert.ok(map.repeat.equals(bumpMap.repeat));
  assert.equal(roughnessMap,bumpMap);
  assert.deepEqual(aoMap.repeat.toArray(),[1,1]);
  assert.equal(aoMap.colorSpace,T.NoColorSpace);
  let released=0;
  aoMap.addEventListener('dispose',()=>released++);
  room.dispose();
  assert.equal(released,1);
 }
 const coach=roomFor(t,createToiletRoom,{plan:BUS_RESTROOM,standaloneFloor:false});
 assert.equal(coach.group.getObjectByName('toilet-tiled-floor'),undefined);
});

test('both dining plans keep the stock inside the basin and the floor gradients fade at their outer edges',t=>{
 for(const seed of [73,74]){
  const room=roomFor(t,createHotpotRoom,{seats:hotpotLayout(seed).seats});
  const pot=room.group.getObjectByName('hotpot-pot-0');
  const soup=pot.children.find(m=>m.geometry.type==='CircleGeometry');
  const basin=pot.children.find(m=>m.geometry.type==='LatheGeometry');
  assert.equal(soup.geometry.parameters.radius,POT_MOUTH.radius);
  assert.ok(basin.geometry.parameters.points.some(p=>p.y===soup.position.y&&Math.abs(p.x-POT_MOUTH.radius)<.005));
  const shadows=room.group.getObjectByName('hotpot-fixed-furniture').children.filter(m=>m.geometry?.type==='RingGeometry');
  assert.equal(shadows.length,room.tables.length);
  for(const {geometry:g} of shadows){
   const {color}=g.attributes;
   for(let i=0;i<color.count;i++)assert.ok(color.getW(i)>=0&&color.getW(i)<=1);
   for(let i=0;i<=g.parameters.thetaSegments;i++)assert.equal(color.getW(color.count-i-1),0);
  }
 }
});

test('mattress welt follows both bunk support levels and leaves the pillow touching the mattress',t=>{
 const room=roomFor(t,createDormRoom);
 room.group.updateMatrixWorld(true);
 for(const bed of DORM_BEDS){
  const bounds=kind=>new T.Box3().setFromObject(room.group.getObjectByName('dorm-'+kind+'-'+bed.id));
  const mattress=bounds('mattress'),pillow=bounds('pillow');
  assert.ok(Math.abs(mattress.max.y-bed.supportHeight)<1e-5);
  assert.ok(pillow.min.y<mattress.max.y&&pillow.max.y>mattress.max.y);
 }
});
