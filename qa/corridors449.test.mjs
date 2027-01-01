import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {createHallSigns} from '../dist/hall-details449.js';
import {createHallPrints} from '../dist/hall-signs448.js';
import {createBusRoom} from '../dist/bus-room86.js';
import {BUS,busBlocked} from '../dist/bus-layout86.js';
import {createHotpotRoom} from '../dist/hotpot-room70.js';
import {cautionSigns,cleaningBins} from '../dist/cleanup215.js';
import {EXAM_PORTALS,EXAM_NOTICE} from '../dist/exam-hall449.js';
import {DORM_ROOMS,DORM_LOCKER,DORM_BOARD,DORM_CHAIR} from '../dist/dorm-layout70.js';
import {bellLabelPlan,facesBellLabel} from '../dist/start-bell431.js';
import {CORRIDOR,OFFICE,DOORS,LIFT,ROLE_LOCKER,START_BELL_POSITION,createLayoutContext,createSeatLayout,blocked,walkRoute,moveInRoom} from '../dist/classroom-layout.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

const bounds=object=>{object.updateWorldMatrix(true,true);return new T.Box3().setFromObject(object,true);};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' differs from '+b);
const layout=(map,seed=73)=>createLayoutContext(createSeatLayout(seed,null,map),{officeDoorClosed:false,officeLocked:false});
function signs(t){
 const scene=new T.Group(),helpers=hotpotHelpers(scene),hallPrints=createHallPrints();
 const view=createHallSigns({...helpers,scene,hallPrints});
 t.after(()=>{view.dispose();helpers.dispose();hallPrints.dispose();});
 return {scene,view,hallPrints,show(name){view.show(name);scene.updateMatrixWorld(true);}};
}

test('the exam gates are open in both directions while the paired centre uprights and board are solid',t=>{
 const {scene,show}=signs(t);show('exam');
 const ctx=layout('exam');
 assert.equal(EXAM_PORTALS.length,2);
 for(const {left,right,z,id,bottom,top} of EXAM_PORTALS){
  const x=(left+right)/2;
  const gate=scene.getObjectByName('exam-entry-'+id);
  const through=y=>new T.Raycaster(new T.Vector3(x,y,z-1),new T.Vector3(0,0,1),0,2).intersectObject(gate,true);
  assert.equal(through(.21).length,0);
  assert.equal(through(2.2).length,0);
  assert.ok(through((bottom+top)/2).length>0);
  assert.ok(ctx.furnitureVolumes.some(b=>b.id==='exam-hall-header-'+id));
  for(const at of [left,right]){
   assert.ok(blocked(at,z,.2,ctx));
   assert.ok(ctx.walls.some(b=>b.id?.startsWith('exam-hall-jamb-')&&at>b.minX&&at<b.maxX));
  }
  for(const radius of [.18,.23])for(const dir of [-1,1]){
   // Stop outside the gate and before the open front classroom door.
   const a={x,z:z-.84*dir},b={x,z:z+.84*dir};
   assert.ok(walkRoute(a,b,radius,ctx).length);
   const last=moveInRoom(a,0,1.68*dir,radius,ctx);
   near(last.x,x);near(last.z,b.z);
   const inside={x:LIFT.x,z:DOORS[1].center-1};
   assert.ok(walkRoute(LIFT,a,radius,ctx).length);
   assert.ok(walkRoute(b,inside,radius,ctx).length);
   assert.ok(Math.abs(moveInRoom({...a,x:(CORRIDOR.minX+CORRIDOR.maxX)/2},0,2*dir,radius,ctx).z-z)>.2);
  }
 }
 const {x,z}=EXAM_NOTICE;
 assert.ok(blocked(x,z,.2,ctx));assert.ok(!blocked(x-.5,z,.2,ctx));
 assert.ok(ctx.walls.some(v=>v.id==='exam-hall-board'));
 const notice=bounds(scene.getObjectByName('exam-notice'));
 assert.ok(notice.min.x<x&&notice.max.z<0);
 assert.ok(bounds(scene.getObjectByName('exam-over-door')).min.y>3.06);
});

test('the office door is centred and walkable from the lift on each teaching floor',()=>{
 near(OFFICE.doorX,(CORRIDOR.maxX+CORRIDOR.minX)/2);
 for(const map of ['classroom','night','tiered','computer','toilet','hotpot','cafeteria','exam','cleanup','dorm','playground']){
  const ctx=layout(map);
  const dest={x:OFFICE.doorX,z:OFFICE.doorZ-.57};
  for(const r of [.18,.23]){
   const path=walkRoute(LIFT,dest,r,ctx);
   assert.ok(path.length,map+' '+r);
   const approach={x:dest.x,z:dest.z+1.25};
   const crossed=moveInRoom(approach,0,-1.25,r,ctx);
   near(crossed.z,dest.z);
  }
 }
});

test('door plaques are double-sided, clear the moving leaves, and disappear on a floor change',t=>{
 const {scene,show,hallPrints,view}=signs(t);
 const maps=['classroom','night','tiered','computer','toilet','cleanup'];
 for(const name of maps){
  show(name);
  const panels=scene.getObjectsByProperty('name',name+'-room-plate');
  assert.equal(panels.length,4);
  for(const [i,d] of DOORS.entries()){
   const pair=panels.slice(2*i,2*i+2);
   for(const plate of pair){
    const b=bounds(plate);
    assert.ok(b.min.y>3.06&&b.min.x>CORRIDOR.minX);
    assert.ok(b.max.z<d.minZ||b.min.z>d.maxZ);
    assert.equal(plate.material.map,hallPrints.plates);
   }
   near(pair[0].getWorldDirection(new T.Vector3()).dot(pair[1].getWorldDirection(new T.Vector3())),-1);
  }
 }
 for(const name of ['exam','dorm','bus','classroom','playground','cleanup','hotpot','cafeteria','night']){
  show(name);
  const names=[];scene.traverseVisible(o=>{if(o.name.endsWith('-room-plate'))names.push(o.name);});
  assert.deepEqual(names,maps.includes(name)?Array(4).fill(name+'-room-plate'):[]);
 }
 for(const atlas of [hallPrints.plates,hallPrints.school,hallPrints.decals]){
  const data=readFileSync(new URL('../dist/assets/posters/'+atlas.name,import.meta.url));
  assert.equal(data.toString('ascii',8,12),'WEBP');
  assert.equal(atlas.colorSpace,T.SRGBColorSpace);
 }
 let released=0;
 hallPrints.plates.addEventListener('dispose',()=>released++);
 view.dispose();assert.equal(scene.children.length,0);assert.equal(released,0);
 hallPrints.dispose();assert.equal(released,1);
});

test('lecture-room sign sits under the sash, while the normal and G bell targets keep their original span',()=>{
 const label=bellLabelPlan('tiered');
 assert.ok(label.labelY-label.labelHeight/2>.13&&label.labelY+label.labelHeight/2<1.02);
 const p={x:START_BELL_POSITION.x+.56,z:START_BELL_POSITION.z-1.47,yaw:-Math.PI/2};
 assert.ok(facesBellLabel(p,START_BELL_POSITION,'tiered'));
 assert.ok(!facesBellLabel(p,START_BELL_POSITION,'classroom'));
 assert.equal(bellLabelPlan('bus'),bellLabelPlan('classroom'));
});

test('11F: two warning signs have printed leaves on both sides, feet on the floor and a clear lane',t=>{
 const {scene,show}=signs(t);show('cleanup');const ctx=layout('cleanup');
 assert.equal(cautionSigns.length,2);
 for(const sign of cautionSigns){
  const group=scene.getObjectByName('caution-'+sign.id);
  const b=bounds(group);
  assert.equal(group.getObjectsByProperty('name','wet-floor-print').length,2);
  assert.ok(b.min.y>=-.01&&b.min.y<.05);
  assert.ok(b.min.x>CORRIDOR.minX&&b.max.x<CORRIDOR.maxX);
  assert.ok(blocked(sign.x,sign.z,.2,ctx));
  assert.ok(!blocked(9.92,sign.z,.23,ctx));
  for(const bin of cleaningBins)assert.ok(Math.hypot(sign.x-bin.x,sign.z-bin.z)>1);
 }
});

test('8F: room identifiers, locker, writing point and side chair match the active layout',()=>{
 const ctx=layout('dorm'),other=layout('classroom');
 for(const [side,ids] of [[-1,[3,4]],[1,[2,1]]]){
  assert.deepEqual(DORM_ROOMS.filter(room=>Math.sign(room.yaw)===side).sort((a,b)=>b.z-a.z).map(room=>room.id),ids);
 }
 assert.ok(blocked(DORM_LOCKER.x,DORM_LOCKER.z,.18,ctx));
 assert.ok(!blocked(DORM_LOCKER.x,DORM_LOCKER.z,.18,other));
 assert.ok(blocked(ROLE_LOCKER.x,ROLE_LOCKER.z,.18,other));
 assert.ok(!blocked(ROLE_LOCKER.x,ROLE_LOCKER.z,.18,ctx));
 assert.ok(blocked((DORM_CHAIR.minX+DORM_CHAIR.maxX)/2,(DORM_CHAIR.minZ+DORM_CHAIR.maxZ)/2,.2,ctx));
 const mark=DORM_BOARD.writePosition;
 assert.ok(!blocked(mark.x,mark.z,.23,ctx));
 assert.ok(walkRoute(LIFT,mark,.23,ctx).length);
});

test('G phone survives batching of the school copy, with the locker and prints confined to their station wall',t=>{
 t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture());
 const shared=campusScene();shared.campus.setMap('dorm');
 const scene=new T.Group(),helpers=hotpotHelpers(scene),sheets=createHallPrints();
 shared.scene.getObjectByName('corridor-green-wall-phone').clear();
 const room=createBusRoom({...helpers,scene,hallPhone:shared.campus.hallPhone,roleLocker:shared.campus.roleLocker,outing:sheets.outing,stationDoorModel:new T.Group(),bakeStatic:()=>{}});
 t.after(()=>{room.dispose();sheets.dispose();helpers.dispose();shared.dispose();});
 room.setActive(true);scene.updateMatrixWorld(true);
 const tel=bounds(scene.getObjectByName('station-phone'));
 const locker=bounds(scene.getObjectByName('role-changing-locker'));
 const route=scene.getObjectByName('station-route'),trip=scene.getObjectByName('station-trip');
 assert.ok(!tel.isEmpty()&&tel.min.z>locker.max.z&&tel.max.z<bounds(route).min.z);
 assert.equal(trip.material.map,sheets.outing);assert.equal(route.material.map,sheets.outing);
 assert.ok(busBlocked(12.08,BUS.lockerZ,.18,0,{}));
 assert.ok(!busBlocked(11.27,BUS.lockerZ,.18,0,{}));
});

test('7F has two different prints clear of the centred office opening',t=>{
 const h=hotpotHelpers(new T.Group()),sheets=createHallPrints();
 const pot=createHotpotRoom({...h,dining:sheets.dining,outing:sheets.outing,vegetables:new T.Texture()});
 t.after(()=>{pot.dispose();h.dispose();sheets.dispose();});
 const a=pot.group.getObjectByName('hotpot-office-greens-print'),b=pot.group.getObjectByName('hotpot-office-beef-print');
 assert.ok(bounds(a).max.x<OFFICE.doorMinX&&bounds(b).min.x>OFFICE.doorMaxX);
 assert.equal(a.material.map,sheets.outing);assert.equal(b.material.map,sheets.outing);
 assert.notEqual(a.geometry.attributes.uv.getX(0),b.geometry.attributes.uv.getX(0));
});
