import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createDormRoom} from '../dist/dorm-room70.js';
import {createBusRoom} from '../dist/bus-room86.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

// Cast in the moving leaf's own coordinates to test both sides of the opening.
function materialsAlong(group,point,direction){
 const origin=group.localToWorld(new T.Vector3(...point));
 const axis=new T.Vector3(...direction).transformDirection(group.matrixWorld);
 return new T.Raycaster(origin,axis,0,1).intersectObject(group,true).map(hit=>hit.object.material);
}

test('each dorm door has one night pane matching the end window and solid paint below',t=>{
 const scene=new T.Group(),helpers=hotpotHelpers(scene),room=createDormRoom(helpers);
 t.after(()=>{room.dispose();helpers.dispose();});
 scene.updateMatrixWorld(true);
 assert.ok(room.doors.size);
 for(const [id,door] of room.doors){
  const window=scene.getObjectByName('dorm-end-window-'+id);
  const [pane]=materialsAlong(window,[.59,-.30,-.28],[0,0,1]);
  assert.ok(pane.transparent&&!pane.depthWrite);
  assert.equal(pane.opacity,.83);
  for(const side of [-1,1]){
   const hits=materialsAlong(door.group,[.85,2.12,.5*side],[0,0,-side]);
   assert.equal(hits.length,1);
   assert.ok(hits[0]===pane);
   const [paint]=materialsAlong(door.group,[.85,1.34,.5*side],[0,0,-side]);
   assert.equal(paint.transparent,false);
  }
 }
});

test('coach driver and passenger glazing shares the side tint, station windows share school door glass',t=>{
 t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture());
 const scene=new T.Group(),helpers=hotpotHelpers(scene),stationDoorModel=new T.Group();
 const schoolPane=helpers.mat('#a5cdce',{transparent:true,opacity:.67});
 const model=new T.Mesh(new T.BoxGeometry(),schoolPane);
 model.name='classroom-door-glass';stationDoorModel.add(model);
 const bus=createBusRoom({...helpers,scene,stationDoorModel,bakeStatic:()=>{}});
 t.after(()=>{bus.dispose();model.geometry.dispose();helpers.dispose();});
 bus.setActive(true);scene.updateMatrixWorld(true);
 const driver=scene.getObjectByName('coach-driver-partition-door');
 let stationPanes=0,coachPanes=0,glazing;
 scene.traverse(o=>{
  if(o.material===schoolPane)stationPanes++;
  if(o.material?.customProgramCacheKey?.()==='coach-glazing'){coachPanes++;glazing=o.material;}
 });
 assert.equal(stationPanes,3);
 assert.ok(coachPanes>12&&glazing.transparent);
 for(const side of [-1,1]){
  const stop=scene.getObjectByName('excursion-origin-station');
  const through=materialsAlong(stop,[7.18+.5*side,2.06,-.4],[-side,0,0]);
  assert.equal(through.length,1,'no opaque sheet on the boarding side');
  assert.ok(through[0]===schoolPane);
  const hits=materialsAlong(driver,[.5*side,1.5,.03],[-side,0,0]);
  assert.equal(hits.length,1);
  assert.ok(hits[0]===glazing);
 }
 const shader={...T.ShaderLib.basic};
 glazing.onBeforeCompile(shader);
 assert.match(shader.vertexShader,/coachPaneEye=vec4/);
 assert.match(shader.fragmentShader,/diffuseColor\.a.*coachFresnel/);
});
