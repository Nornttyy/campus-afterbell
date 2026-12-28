import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {finishSchoolFurniture} from '../dist/school-furniture91.js';

const bounds=o=>new T.Box3().setFromObject(o,true);
function at(o,x,y){
  const ray=new T.Raycaster(new T.Vector3(x,y,-1),new T.Vector3(0,0,1));
  return ray.intersectObject(o,true)[0]?.point;
}
function furniture(t){
  const drawer=new T.Group();
  const front=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial());
  front.material.name='TripoFurnitureOriginalPBR';drawer.add(front);
  const parts=finishSchoolFurniture({},drawer,{},new T.Texture());
  for(const root of [parts.body,parts.chair,drawer])root.updateMatrixWorld(true);
  t.after(()=>{for(const root of [parts.body,parts.chair,drawer])root.traverse(o=>{
    o.geometry?.dispose();o.material?.dispose();
  });});
  return parts;
}
test('the backrest is framed by a continuous steel loop reaching both rear boots',t=>{
  const {chair}=furniture(t);
  const loop=chair.getObjectByName('chair-back-loop');
  const panel=chair.getObjectByName('school-plywood-back');
  const width=bounds(panel).max.x;
  assert.ok(width<bounds(loop).max.x);
  for(const side of [-1,1]){
    assert.ok(at(loop,side*.225,.025));
    const x=side*(width-.01);
    for(const y of [.79,.85,.91]){
      const reveal=at(panel,x,y).z-at(loop,x,y).z;
      assert.ok(reveal>.007&&reveal<2*loop.geometry.parameters.radius);
    }
  }
  for(const bolt of chair.children.filter(o=>o.name==='backrest-fastener')){
    const {x,y}=bolt.position;
    const surface=new T.Raycaster(new T.Vector3(x,y,0),new T.Vector3(0,0,-1))
      .intersectObject(panel)[0].point.z;
    assert.ok(surface>bounds(bolt).min.z&&surface<bounds(bolt).max.z);
  }
});
test('clear legroom below the tray and seat; desk hardware stays behind the drawer face and under the top',t=>{
  const {chair,body,drawer}=furniture(t);
  for(const part of [chair,body]){
    const posts=part.children.filter(o=>bounds(o).min.y<.3&&bounds(o).max.y>.1);
    assert.equal(posts.length,part===chair?3:2);
    assert.ok(posts.every(o=>o.geometry.type==='TubeGeometry'));
    for(const post of posts)assert.ok(bounds(post).min.y<.04&&bounds(post).max.y>.35);
  }
  const face=bounds(drawer),top=bounds(body.getObjectByName('school-plywood-top'));
  assert.ok(Math.abs(top.max.y-.875)<1e-6);
  for(const guide of body.children.filter(o=>o.name==='desk-drawer-guide')){
    assert.ok(bounds(guide).min.z>face.max.z);
  }
  const hooks=body.children.filter(o=>o.name==='desk-side-hook');
  assert.equal(hooks.length,2);
  for(const hook of hooks){
    const box=bounds(hook);
    assert.ok(box.min.x>top.min.x&&box.max.x<top.max.x);
    assert.ok(!box.intersectsBox(face));
    assert.ok(box.max.y<top.min.y);
  }
});
test('opposing desks have adjacent but separate feet inside the tabletop footprint',t=>{
  const {body}=furniture(t);
  const top=bounds(body.getObjectByName('school-plywood-top'));
  const legs=body.children.filter(o=>o.geometry?.type==='TubeGeometry' && bounds(o).min.y<.04);
  const boots=body.children.filter(o=>o.name==='school-foot');
  assert.equal(boots.length,4);
  for(const boot of boots){
    const {x,z}=boot.position,box=bounds(boot);
    const leg=legs.find(o=>Math.sign(bounds(o).min.x)===Math.sign(x));
    // A foot may not float beside, or poke out through, its rubber sleeve.
    const tube=leg.geometry,curve=tube.parameters.path;
    const end=curve.getPointAt(z<0?0:1);
    assert.ok(box.containsPoint(end));
    assert.ok(Math.hypot(x-end.x,z-end.z)+tube.parameters.radius<boot.geometry.parameters.radiusTop);
    for(const axis of ['x','z']){
      const outer=Math.max(Math.abs(box.min[axis]),Math.abs(box.max[axis]));
      const gap=2*(top.max[axis]-outer);
      assert.ok(gap>0&&gap<.04,axis+' boot gap '+gap);
    }
  }
});
