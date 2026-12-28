import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {OFFICE,OFFICE_SOLIDS,CLASSROOM,ALCOVE_ENTRY,createSeatLayout} from '../dist/classroom-layout.js';
import {schoolDoorSegments} from '../dist/school-door-motion65.js';
import {officeBinPlan,endPoint} from '../dist/campus-ends.js';

test('staffroom leaves, solid lower panels, fixed lights and collision span share the same jambs',()=>{
 const {campus,scene,dispose}=campusScene();
 try{
  const width=(OFFICE.doorMaxX-OFFICE.doorMinX)/2;
  const panes=scene.getObjectsByProperty('name','staffroom-transom');
  assert.equal(panes.length,2);
  for(const door of campus.officeDoors){
   const panel=door.getObjectByName('staffroom-door-lower-panel');
   assert.equal(panel.material.map.name,'classroom-door-paint');
   assert.ok(Math.abs(panel.scale.z-width)<1e-6);
   assert.ok(panes.every(p=>p.material===door.getObjectByName('staffroom-door-glass').material));
  }
  const fixed=panes.map(p=>p.getWorldPosition(new T.Vector3()));
  for(const amount of [0,.25,.50,.75,1]){
   campus.setDoors({doorMotion:{office:{amount,target:amount}}});scene.updateMatrixWorld(true);
   assert.deepEqual(panes.map(p=>p.getWorldPosition(new T.Vector3())),fixed);
   const boxes=schoolDoorSegments('office',amount,{office:OFFICE});
   for(const door of campus.officeDoors){
    const panel=door.getObjectByName('staffroom-door-lower-panel');
    for(const u of [0,.25,.5,.75,1]){
     const {x,z}=panel.parent.localToWorld(new T.Vector3(0,.52,u*width));
     assert.ok(boxes.some(b=>x>=b.minX-1e-6&&x<=b.maxX+1e-6&&z>=b.minZ-1e-6&&z<=b.maxZ+1e-6));
    }
   }
  }
  const bin=endPoint(officeBinPlan.x,officeBinPlan.z);
  assert.ok(bin.x<OFFICE.doorMinX-officeBinPlan.width/2);
  assert.ok(OFFICE_SOLIDS.some(b=>bin.x>b.minX&&bin.x<b.maxX&&bin.z>b.minZ&&bin.z<b.maxZ&&b.maxY===officeBinPlan.height));
 }finally{dispose();}
});

test('standard classroom keeps the front window bank and a break in the back row',()=>{
 for(const map of ['classroom','night']){
  const seats=createSeatLayout(75,'quads',map);
  assert.equal(seats.length,30);
  const centre=(CLASSROOM.minX+CLASSROOM.maxX)/2;
  assert.equal(seats.filter(s=>s.deskZ< -4&&s.deskX<centre-2).length,2);
  assert.equal(seats.filter(s=>s.deskZ>3&&Math.abs(s.deskX-centre)<1.5).length,0);
  for(const s of seats.filter(s=>s.deskZ< -4))assert.ok(s.z> -6.6);
 }
});

test('the floor badge moves from the indoor pier to the lined field landing and back',()=>{
 const {campus,scene,dispose}=campusScene();
 try{
  const mark=scene.getObjectByName('hall-floor-mark');
  for(const map of ['classroom','playground','classroom']){
   campus.setMap(map);scene.updateMatrixWorld(true);
   const b=new T.Box3().setFromObject(mark);
   const foyer=campus.corridorSkin.getObjectByName('field-lift-landing');
   assert.equal(Boolean(foyer?.visible),map==='playground');
   assert.equal(campus.corridorSkin.getObjectByName('indoor-lift-alcove').visible,map!=='playground');
   if(map==='playground'){
    const wall=new T.Box3().setFromObject(foyer.getObjectByName('field-lift-wall-lining'));
    assert.ok(wall.min.z>7.8&&b.min.z>wall.min.z&&b.max.z<wall.max.z);
    assert.ok(b.min.y>2.08&&b.max.y<wall.max.y&&b.min.x>wall.max.x);
   }else{
    assert.ok(b.min.z>CLASSROOM.maxZ+.22&&b.max.z<ALCOVE_ENTRY.minZ);
    assert.ok(mark.position.y>2);
   }
  }
 }finally{dispose();}
});
