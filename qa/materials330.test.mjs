import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {surfaceDetail} from '../dist/surface-detail330.js';
import {finishSchoolFurniture} from '../dist/school-furniture91.js';
import {computerDrawerMaterials} from '../dist/computer-hardware55.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

function compile(m){
 const shader={...T.ShaderLib.standard,uniforms:{}};
 m.onBeforeCompile(shader);
 return shader;
}
const tile=m=>compile(m).uniforms.surfaceTile330?.value;

test('reflectance and roughness have independent, centred, mip-filtered maps for each finish',()=>{
 const signatures=new Set();
 for(const k of ['oak','steel','enamel','ceramic','paper','stone','rubber','polymer','fabric']){
  const m=surfaceDetail(new T.MeshStandardMaterial(),k);
  const map=tile(m),{data,width,height}=map.image;
  assert.equal(map.wrapS,T.RepeatWrapping);
  assert.equal(map.wrapT,T.RepeatWrapping);
  assert.equal(map.minFilter,T.LinearMipmapLinearFilter);
  assert.ok(map.generateMipmaps);
  signatures.add(data.slice(0,48).join(','));
  let red=0,variation=0,difference=0;
  for(let i=0;i<data.length;i+=2){
   red+=data[i];variation+=Math.abs(data[i]-127.5);difference+=Math.abs(data[i]-data[i+1]);
  }
  assert.ok(Math.abs(red/(width*height)-127.5)<.51,k);
  assert.ok(variation/(width*height)>16&&difference/(width*height)>12,k);
  m.dispose();
  const fresh=surfaceDetail(new T.MeshStandardMaterial(),k);
  assert.deepEqual(tile(fresh).image.data,data);fresh.dispose();
 }
 assert.equal(signatures.size,9);
});

test('changing physical tile size or strength reuses a program and releases the tile only after the last user',()=>{
 const mat=()=>new T.MeshStandardMaterial();
 const a=surfaceDetail(mat(),'steel'),b=surfaceDetail(mat(),'steel',.5,2);
 const shared=tile(a);
 assert.equal(tile(b),shared);
 const response=m=>compile(m).uniforms.surfaceResponse330.value;
 assert.deepEqual(response(a).multiplyScalar(.5),response(b));
 assert.equal(a.customProgramCacheKey(),b.customProgramCacheKey());
 assert.notEqual(a.customProgramCacheKey(),mat().customProgramCacheKey());
 let released=0;
 shared.addEventListener('dispose',()=>released++);
 surfaceDetail(a,'steel');a.dispose();a.dispose();assert.equal(released,0);
 b.dispose();assert.equal(released,1);
});

test('desk drawers, chairs and lab hardware keep the colour map and instance-based projection',()=>{
 const drawer=new T.Group(),grain=new T.Texture();
 for(const name of ['TripoFurnitureOriginalPBR','DrawerHandleRubber']){
  const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
  mesh.material.name=name;drawer.add(mesh);
 }
 const {body,chair}=finishSchoolFurniture(new T.Group(),drawer,new T.Group(),grain);
 const top=body.getObjectByName('school-plywood-top').material;
 assert.equal(top.map,grain);
 assert.equal(tile(top).name,'campus-detail-oak');
 assert.equal(chair.getObjectByName('school-plywood-seat').material,top);
 assert.equal(tile(drawer.children[0].material).name,'campus-detail-enamel');
 assert.equal(tile(drawer.children[1].material).name,'campus-detail-rubber');
 const lab=computerDrawerMaterials((color,opts)=>new T.MeshStandardMaterial({color,...opts}));
 assert.equal(tile(lab.front).name,'campus-detail-enamel');
 assert.equal(tile(lab.tray).name,'campus-detail-steel');
 const shader=compile(lab.front);
 assert.match(shader.vertexShader,/mat3\(instanceMatrix\)/);
 assert.match(shader.vertexShader,/transformed\*span330/);
 assert.ok(shader.fragmentShader.indexOf('diffuseColor.rgb*=1.0+finish330')<shader.fragmentShader.indexOf('#include <lights_physical_fragment>'));
 for(const root of [body,chair,drawer])root.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
 Object.values(lab).forEach(m=>m.dispose());grain.dispose();
});

test('school doors keep a continuous flat print on both faces around the frosted pane',()=>{
 const {campus,dispose}=campusScene();
 try{
  const cloth=campus.curtains[0].material;
  assert.ok(cloth.map);assert.equal(tile(cloth).name,'campus-detail-fabric');
  const paint=new Set();
  for(const door of campus.doors.values()){
   const pane=door.getObjectByName('classroom-door-glass');
   assert.equal(tile(pane.material),undefined);
   assert.ok(pane.material.opacity>.9);
   assert.match(compile(pane.material).fragmentShader,/vec2 frost=/);
   const lower=door.getObjectByName('classroom-door-lower-panel');
   assert.equal(tile(lower.material).name,'campus-detail-enamel');
   assert.ok(compile(lower.material).uniforms.directionToSun);
   const panels=pane.parent.children.filter(c=>c.material===lower.material);
   assert.equal(panels.length,4); // lower and upper panels, two stiles
   assert.equal(lower.material.map.name,'classroom-door-paint');
   paint.add(lower.material.map);
   // The surrounds are ink on the door. A ray aimed at either rim
   // must hit the same plane as the unprinted white part of the leaf.
   for(const side of [-1,1]){
    const dir=new T.Vector3(-side,0,0).transformDirection(pane.parent.matrixWorld);
    for(const [y,z] of [[.45,.28],[.78,.8],[1.1,.8],[1.77,.8],[2.1,.38]]){
     const origin=pane.parent.localToWorld(new T.Vector3(side*.4,y,z));
     const hit=new T.Raycaster(origin,dir,0,.5).intersectObject(pane.parent,true)[0];
     assert.equal(hit?.object.material,lower.material);
     assert.ok(Math.abs(hit.distance-.37)<1e-5);
    }
   }
   // Both painted faces sample the same whole-door projection, even
   // when the hinge rotates. The narrow edges never sample the stripe.
   for(const part of panels){
    const {position,normal,uv}=part.geometry.attributes;
    for(let i=0;i<uv.count;i++){
     if(Math.abs(normal.getX(i))<.5){
      assert.ok(uv.getY(i)>.26);
      continue;
     }
     const p=new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(part.matrix);
     assert.ok(Math.abs(uv.getX(i)-p.z/1.60)<1e-6);
     assert.ok(Math.abs(uv.getY(i)-p.y/3.02)<1e-6);
    }
   }
  }
  assert.equal(paint.size,1);
 }finally{dispose();}
});
