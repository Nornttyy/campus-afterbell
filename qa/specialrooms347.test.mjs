import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createDormRoom,DORM_BEDS} from '../dist/dorm-room70.js';
import {createHotpotRoom} from '../dist/hotpot-room70.js';
import {hotpotLayout} from '../dist/hotpot-layout70.js';
import {actorEyeHeight} from '../dist/classroom-layout.js';
import {makeCookingRound,pointingAtPot,POT_MOUTH} from '../dist/hotpot-rules94.js';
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
  const mattress=bounds('mattress'),pillows=room.group.getObjectByName('dorm-pillows');
  assert.equal(pillows.count,DORM_BEDS.length);
  const matrix=new T.Matrix4();pillows.getMatrixAt(bed.id,matrix);
  matrix.premultiply(pillows.matrixWorld);
  // Test the actual draw, including per-bunk transforms, not its anchor.
  const pillow=new T.Box3().setFromBufferAttribute(pillows.geometry.attributes.position).applyMatrix4(matrix);
  const centre=pillow.getCenter(new T.Vector3());
  assert.ok(Math.hypot(centre.x-bed.headX,centre.z-bed.headZ)<1e-5);
  assert.ok(Math.abs(mattress.max.y-bed.supportHeight)<1e-5);
  assert.ok(pillow.min.y<mattress.max.y&&pillow.max.y>mattress.max.y);
 }
});

test('both sizes of pot share the same visible edge, picking disc and cooking radius in either room direction',t=>{
 for(const turn of [false,true]){
  const plan=hotpotLayout(74,turn),room=roomFor(t,createHotpotRoom,{seats:plan.seats}),pots=makeCookingRound(plan.seats);
  room.group.updateMatrixWorld(true);
  for(const table of room.tables){
   const {id,x,z,size,centreScale}=table;
   const pot=room.group.getObjectByName('hotpot-pot-'+id),disc=room.targets[id];
   const physical=room.solids.find(v=>v.id==='hotpot-pot-'+id);
   const radius=POT_MOUTH.radius*centreScale;
   assert.ok(2*radius/size>.45&&2*radius/size<.50);
   assert.ok(Math.abs(physical.maxX-x-.775*centreScale)<1e-6);
   const stock=pot.children.find(m=>m.geometry.type==='CircleGeometry');
   assert.ok(Math.abs(stock.geometry.parameters.radius*pot.scale.x-radius)<1e-6);
   for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5])for(const delta of [-.02,.02]){
    const r=radius+delta;
    const actor={x:x+r*Math.cos(angle),z:z+r*Math.sin(angle)-1.7,yaw:0,seated:true};
    const eye=actorEyeHeight(actor,'hotpot');
    actor.pitch=Math.atan((eye-POT_MOUTH.height)/1.7);
    const ray=new T.Raycaster(new T.Vector3(actor.x,eye,actor.z),new T.Vector3(0,-Math.sin(actor.pitch),Math.cos(actor.pitch)));
    assert.equal(ray.intersectObject(disc,false).length>0,delta<0);
    assert.equal(pointingAtPot(actor,table),delta<0);
    assert.equal(pointingAtPot(actor,pots[id]),delta<0);
   }
  }
 }
});

test('school stall indicators sit just under the lintel on the outside face of each door',t=>{
 const room=roomFor(t,createToiletRoom,{plan:toiletPlan(73)});
 for(const [id,{panel,hinge}] of room.doors){
  const sign=hinge.getObjectByName('toilet-occupancy-'+id);
  assert.equal(sign.position.x,panel.position.x);
  const gap=panel.position.y+.5*panel.scale.y-(sign.position.y+sign.geometry.parameters.height/2);
  assert.ok(gap>.03&&gap<.055);
  assert.ok(Math.abs(sign.position.z)>panel.scale.z*.5+.024);
 }
});
