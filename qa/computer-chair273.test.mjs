import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createComputerChair} from '../dist/computer-chair273.js';
import {createRoomVariants} from '../dist/room-variants.js';
import {createSeatLayout} from '../dist/classroom-layout.js';
import {instanceRigidProps} from '../dist/rigid-instances.js';

test('the folding seat supports the unchanged seated rig and its four feet touch the floor',()=>{
 const model=createComputerChair();model.group.updateMatrixWorld(true);
 try{
  const bounds=new T.Box3().setFromObject(model.group,true);
  assert.ok(bounds.min.y>=0&&bounds.min.y<.005,'foot contact');
  const seatHit=new T.Raycaster(new T.Vector3(0,.65,.06),new T.Vector3(0,-1,0)).intersectObject(model.group,true)[0];
  assert.ok(seatHit&&Math.abs(seatHit.point.y-.42)<.015,'the authored sitting pose must remain on the cushion');
  const gap=new T.Raycaster(new T.Vector3(0,.59,-.60),new T.Vector3(0,0,1)).intersectObject(model.group,true);
  assert.equal(gap.length,0,'a folding chair has an open gap below the back pad');
  const backHit=new T.Raycaster(new T.Vector3(0,.82,-.60),new T.Vector3(0,0,1)).intersectObject(model.group,true)[0];
  assert.equal(backHit?.object.name,'computer-chair-pad');
  assert.ok(bounds.max.x-bounds.min.x<.56&&bounds.max.z-bounds.min.z<.60,'keep the established chair clearance');
 }finally{model.dispose();}
});

test('computer chairs follow seat rotation and remain pickable through instancing and map changes',()=>{
 const scene=new T.Scene(),materials=[];
 const mat=(color,options={})=>{const m=new T.MeshStandardMaterial({color,...options});materials.push(m);return m;};
 const box=(m,p,s,r,parent)=>{const o=new T.Mesh(new T.BoxGeometry(...s),m);o.position.fromArray(p);if(r)o.rotation.set(...r);parent.add(o);return o;};
 const variants=createRoomVariants({scene,box,rounded:(m,p,s,r,rot,parent)=>box(m,p,s,rot,parent),mat,texture:()=>new T.Texture(),bakeStatic:()=>{},batchHardware:instanceRigidProps});
 try{
  for(const pattern of ['rows-wide','rows-long','pairs','fours']){
   variants.setMap('computer');const seats=createSeatLayout(73,pattern);variants.setSeats(seats);variants.update({students:[]});scene.updateMatrixWorld(true);
   assert.equal([...variants.chairs.values()].filter(c=>c.visible).length,seats.length);
   for(const s of seats){
    const chair=variants.seatTarget(s.id),p=chair.getWorldPosition(new T.Vector3());
    assert.equal(chair,variants.chairs.get(s.id));
    assert.ok(Math.abs(p.x-s.x)<1e-6&&Math.abs(p.z-s.z)<1e-6,'model must follow the gameplay seat anchor');
    const ray=new T.Raycaster(chair.localToWorld(new T.Vector3(0,.7,.06)),new T.Vector3(0,-1,0));
    const hit=ray.intersectObject(chair,true)[0];
    assert.ok(hit?.object.userData.rigidInstanceSource,'instanced geometry remains an interaction target');
   }
   variants.setMap('classroom');variants.update({students:[]});
   assert.equal(variants.seatTarget(seats[0].id),null);
   assert.equal(variants.group.visible,false);
   assert.ok(scene.children.filter(o=>o.isInstancedMesh).every(o=>!o.visible),'no black chair ghosts on other floors');
  }
 }finally{variants.dispose();scene.traverse(o=>o.geometry?.dispose());materials.forEach(m=>m.dispose());}
});
