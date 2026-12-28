import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {hotpotHelpers} from './hotpot70-helpers.mjs';
import {createToiletRoom} from '../dist/toilet-room70.js';
import {TOILET_CABINET,toiletPlan} from '../dist/toilet-layout70.js';
import {BUS_RESTROOM} from '../dist/bus-layout86.js';
import {CEILING_HEIGHT} from '../dist/classroom-layout.js';

function localBox(mesh){
 mesh.updateMatrix();
 mesh.geometry.computeBoundingBox();
 return mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix);
}

test('the front writing area is recessed, with all four rails outside the ink',()=>{
 const {scene,dispose}=campusScene();
 try{
  const ink=scene.getObjectByName('teaching-board-writing'),writing=localBox(ink);
  const rails=ink.parent.children.filter(m=>m.name==='teaching-board-rail');
  assert.equal(rails.length,4);
  const frame=new T.Box3();
  for(const rail of rails){
   const side=localBox(rail);
   assert.ok(side.min.z<writing.min.z && side.max.z>writing.max.z);
   assert.ok(!side.intersectsBox(writing));
   frame.union(side);
  }
  assert.ok(frame.containsBox(writing));
 }finally{dispose();}
});

test('shared light fittings meet the ceiling and leave both tubes visible from below',()=>{
 const {campus,dispose}=campusScene();
 try{
  const fixture=campus.hallLamp;
  fixture.updateMatrixWorld(true);
  assert.ok(Math.abs(new T.Box3().setFromObject(fixture).max.y-CEILING_HEIGHT)<1e-5);
  const tubes=fixture.children.filter(m=>m.material?.emissive?.getHex() && m.position.y===fixture.userData.tubeHeight);
  assert.equal(tubes.length,2);
  for(const tube of tubes){
   assert.equal(tube.position.y,fixture.userData.tubeHeight);
   const ray=new T.Raycaster(new T.Vector3(0,4,tube.position.z),new T.Vector3(0,1,0));
   assert.equal(ray.intersectObject(fixture,true)[0].object,tube);
  }
 }finally{dispose();}
});

test('classroom and coach cabinet guides clear the full sliding panel, with a recessed grip behind the pull',()=>{
 for(const plan of [toiletPlan(73),BUS_RESTROOM]){
  const helpers=hotpotHelpers(new T.Group()),room=createToiletRoom({...helpers,plan});
  try{
   room.group.updateMatrixWorld(true);
   for(const [id,door] of room.doors){
    const bounds=localBox(door.hinge.getObjectByName('toilet-notice-'+id));
    for(const side of [-1,1]){
     const handle=door.hinge.getObjectByName('toilet-grip-'+id+'-'+side);
     assert.ok(bounds.min.x>0 && bounds.max.x<localBox(handle).min.x);
     assert.ok(side*localBox(handle).getCenter(new T.Vector3()).z>0);
    }
   }
   const cabinet=room.cabinets.values().next().value;
   const guides=cabinet.group.children.filter(m=>m.name==='toilet-cabinet-guide');
   const pull=cabinet.door.getObjectByName('toilet-cabinet-pull');
   assert.equal(guides.length,2);
   const panel=localBox(cabinet.panel),bar=localBox(pull);
   assert.ok(bar.max.x<panel.max.x && bar.min.x>panel.min.x);
   assert.ok(bar.min.z<=panel.max.z && bar.max.z>panel.max.z);
   for(const guide of guides){
    const pos=guide.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
     const p=new T.Vector3().fromBufferAttribute(pos,i);
     const point=cabinet.door.worldToLocal(cabinet.group.localToWorld(p));
     assert.ok(Math.abs(point.x)>panel.max.x || Math.abs(point.z)>panel.max.z);
    }
    const height=localBox(guide).max.y;
    if(plan===BUS_RESTROOM)assert.ok(height>2*plan.cabinet.doorHeight);
    else{
     assert.ok(Math.abs(height-TOILET_CABINET.height)<1e-6);
     assert.ok(height>TOILET_CABINET.travel);
    }
   }
   const center=bar.getCenter(new T.Vector3());
   if(plan!==BUS_RESTROOM){
    assert.ok(Math.abs(center.x)<1e-6&&Math.abs(center.y+TOILET_CABINET.doorHeight/2)<1e-6);
    const ratio=(bar.max.x-bar.min.x)/(panel.max.x-panel.min.x);
    assert.ok(ratio>.46&&ratio<.49,'short centred pull spans almost half the door');
    assert.ok(bar.max.y-bar.min.y>.03);
   }
   center.z=panel.max.z+.003;
   const origin=cabinet.door.localToWorld(center),axis=cabinet.door.getWorldDirection(new T.Vector3());
   const hits=new T.Raycaster(origin,axis,0,.03).intersectObject(pull);
   assert.ok(hits.length && hits[0].distance>.001);
  }finally{room.dispose();helpers.dispose();}
 }
});
