import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {finishSchoolFurniture} from '../dist/school-furniture91.js';
import {loadGeometry} from './gltf-geometry.mjs';

async function furniture(){
  const drawer=(await loadGeometry('desk-v2.glb')).scene.getObjectByName('DeskDrawer');
  // Geometry-only loading removes the source GLB material names.
  const names=['TripoFurnitureOriginalPBR','TrayInteriorPaint','DrawerHandleRubber'];
  drawer.children.forEach((o,i)=>{o.material=o.material.clone();o.material.name=names[i];});
  const sourcePan=drawer.children[1].geometry;
  const result=finishSchoolFurniture({},drawer,{},new T.Texture());
  return {...result,sourcePan};
}
const bounds=o=>new T.Box3().setFromObject(o,true);
function hit(o,origin,direction){
  const ray=new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...direction));
  return ray.intersectObject(o,true)[0]?.point;
}
test('pressed drawer moves inside fixed channels, with an open grip and unchanged inventory floor',async()=>{
  const {body,drawer,sourcePan,drawerFloor}=await furniture();
  const [face,pan,pull]=drawer.children;
  assert.equal(pan.geometry,sourcePan);
  assert.ok(Math.abs(bounds(pan).min.y+.012-drawerFloor)<.001);
  const guides=body.children.filter(o=>o.name==='desk-drawer-guide');
  assert.equal(guides.length,2);
  const back=bounds(body.getObjectByName('desk-rear-apron'));
  const lip=bounds(body.getObjectByName('desk-upper-lip'));
  for(const z of [0,-.12,-.24]){
    drawer.position.z=z;
    drawer.updateMatrixWorld(true);
    assert.ok(back.min.z>bounds(pan).max.z);
    assert.ok(lip.min.y>bounds(face).max.y);
    assert.ok(bounds(pull).intersectsBox(bounds(face)));
    assert.ok(hit(pull,[0,1,z-.421],[0,-1,0]));
    assert.ok(!hit(pull,[0,1,z-.401],[0,-1,0]));
    for(const guide of guides){
      const x=Math.sign(bounds(guide).max.x)*.48;
      const runner=hit(guide,[x,.65,-.15],[0,-1,0]);
      const clearance=bounds(pan).min.y-runner.y;
      assert.ok(clearance>=0&&clearance<.003);
    }
  }
});

test('chair has attached hardware and closed feet within the repeated furniture budget',async()=>{
  const {chair,body,drawer}=await furniture();
  chair.updateMatrixWorld(true);
  const panel=chair.getObjectByName('school-plywood-back');
  const frame=chair.getObjectByName('chair-back-loop');
  const origin=[0,.95,-.5],forward=[0,0,1];
  const reveal=hit(panel,origin,forward).z-hit(frame,origin,forward).z;
  assert.ok(reveal>.01&&reveal<.026);
  const bolts=chair.children.filter(o=>o.name==='seat-fastener');
  assert.equal(bolts.length,4);
  const seat=chair.getObjectByName('school-plywood-seat');
  for(const bolt of bolts){
    const {x,z}=bolt.position;
    const top=hit(seat,[x,.5,z],[0,-1,0]).y;
    const rim=bounds(bolt);
    assert.ok(rim.min.y<top&&rim.max.y>top&&rim.max.y-top<.005);
  }
  for(const part of [chair,body]){
    part.updateMatrixWorld(true);
    const feet=part.children.filter(o=>o.name==='school-foot');
    assert.equal(feet.length,4);
    for(const foot of feet){
      const {x,z}=foot.position;
      const y=hit(foot,[x,-.1,z],[0,1,0]).y;
      assert.ok(y>=0&&y<.002);
    }
  }
  // Count each submitted part, including shared geometry drawn repeatedly.
  let triangles=0;
  for(const part of [chair,body,drawer])part.traverse(o=>{
    if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
  });
  assert.ok(triangles<=4500,'triangles per desk, drawer and chair '+triangles);
});
