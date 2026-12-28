import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {DORM_ROOMS,dormDoorPose,dormDoorSolids} from '../dist/dorm-layout70.js';
import {createDormRoom} from '../dist/dorm-room70.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

test('dorm leaf uses the school enamel and night glass, with a stationary transom and pulls aligned to interaction',t=>{
 const parent=new T.Group(),helpers=hotpotHelpers(parent),room=createDormRoom(helpers);
 t.after(()=>{room.dispose();helpers.dispose()});
 const prints=new Set();
 for(const {id} of DORM_ROOMS){
  const {group:hinge,panel}=room.doors.get(id);
  const leaf=panel.parent,glass=leaf.getObjectByName('classroom-door-glass');
  const transom=room.group.getObjectByName('dorm-transom-'+id);
  assert.equal(panel.material.map.name,'classroom-door-paint');
  prints.add(panel.material.map);
  assert.equal(leaf.children.filter(p=>p.material===panel.material).length,4);
  assert.equal(glass.material.opacity,.83);
  assert.equal(glass.material,transom.material);
  assert.equal(glass.userData.interaction,'dorm-door');
  assert.equal(glass.userData.roomId,id);
  const handles=leaf.children.filter(m=>Math.abs(m.position.x)===.059);
  assert.equal(handles.length,2);
  const origin=transom.getWorldPosition(new T.Vector3());
  for(const openness of [0,.5,1]){
   room.update({dormDoors:{[id]:openness}});
   parent.updateMatrixWorld(true);
   assert.deepEqual(transom.getWorldPosition(new T.Vector3()),origin);
   const pose=dormDoorPose(id,openness);
   const centre=handles[0].getWorldPosition(new T.Vector3()).lerp(handles[1].getWorldPosition(new T.Vector3()),.5);
   assert.ok(centre.distanceTo(new T.Vector3().copy(pose.handle))<1e-6);
   if(openness!==.5){
    const end=leaf.localToWorld(new T.Vector3(0,.4,1.599));
    assert.ok(dormDoorSolids(id,openness).some(s=>end.x>=s.minX&&end.x<=s.maxX&&end.z>=s.minZ&&end.z<=s.maxZ));
   }
   for(const side of [-1,1]){
    const dir=new T.Vector3(-side,0,0).transformDirection(leaf.matrixWorld);
    for(const [y,expected] of [[.40,panel],[1.10,panel],[2.23,glass]]){
     const from=leaf.localToWorld(new T.Vector3(side*.35,y,.8));
     const hit=new T.Raycaster(from,dir,0,.45).intersectObject(hinge,true)[0];
     assert.equal(hit?.object===expected,true);
    }
   }
  }
 }
 assert.equal(prints.size,1);
});
