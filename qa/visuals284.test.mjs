import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {createPlaygroundRoom} from '../dist/playground-room70.js';
import {createPlaygroundLayout} from '../dist/playground-layout70.js';
import {fieldBlocks,courtyardBlocks} from '../dist/campus-skyline284.js';
import {fittedStudent} from './fitted-student199.mjs';
import {createStudentEyes} from '../dist/student-eyes56.js';

test('all field residences stay outside the fence, with a single shadow-free mesh',()=>{
 for(const options of [{},{width:66,length:118,entranceZ:4}]){
  const layout=createPlaygroundLayout(options),{bounds:b}=layout;
  for(const [x,z,w,d] of fieldBlocks(layout)){
   assert.ok(x+w/2<b.minX||x-w/2>b.maxX||z+d/2<b.minZ||z-d/2>b.maxZ);
  }
  const field=createPlaygroundRoom({layout,includeSky:false});
  const mesh=field.group.getObjectByName('playground-residences');
  let disposed=0;
  try{
   assert.equal(mesh.castShadow,false);assert.equal(mesh.receiveShadow,false);
   mesh.geometry.addEventListener('dispose',()=>disposed++);
   mesh.material.addEventListener('dispose',()=>disposed++);
   const {position,normal,color,uv}=mesh.geometry.attributes;
   for(const channel of [normal,color,uv]){
    assert.equal(channel.count,position.count);
    assert.ok(channel.array.every(Number.isFinite));
   }
   assert.ok(mesh.geometry.index.count/3<5000);
   assert.ok(uv.array.some(n=>n<0)&&uv.array.some(n=>n>3));
   const shader={...T.ShaderLib.lambert};
   mesh.material.onBeforeCompile(shader);
   assert.match(shader.fragmentShader,/fwidth\(bay284\)/);
  }finally{field.dispose();}
  assert.equal(disposed,2);
 }
 const plain=createPlaygroundRoom({includeBackground:false});
 try{assert.equal(plain.group.getObjectByName('playground-residences'),undefined);}
 finally{plain.dispose();}
});

test('the rear window sightline reaches the skyline beyond the school wing, never at night',()=>{
 const {scene,campus,dispose}=campusScene();
 try{
  campus.setMap('classroom');campus.setNight(false);
  scene.updateMatrixWorld(true);
  const distant=scene.getObjectByName('courtyard-residences');
  assert.equal(distant.visible,true);assert.equal(distant.castShadow,false);
  assert.ok(courtyardBlocks.every(([x,z,w,d])=>x+w/2<-4&&Math.abs(z)-d/2>15));
  const eye=new T.Vector3(-3.09,1.38,-5.63);
  const panes=[];
  scene.traverseVisible(o=>{if(o.material?.name==='courtyard-clear-pane')panes.push(o);});
  // The view from the front row alternates between the two buildings
  // and sky. Test through the panes, rather than through a wall pier.
  for(const z of [-1.5,0,3]){
   const direction=new T.Vector3(-6.55,1.84,z).sub(eye).normalize();
   const ray=new T.Raycaster(eye,direction);
   const glass=ray.intersectObjects(panes)[0];assert.ok(glass&&glass.distance<11);
   const hit=ray.intersectObject(distant)[0];
   if(z===0)assert.equal(hit,undefined,'keep a gap for the sky');
   else assert.ok(hit&&hit.distance>20&&hit.distance<50);
  }
  campus.setNight(true);assert.equal(distant.visible,false);
  campus.setNight(false);assert.equal(distant.visible,true);
 }finally{dispose();}
});

test('the fabric gathers at the header and gathers shade in the folds',()=>{
 const {campus,dispose}=campusScene();
 try{
  const fabric=campus.curtains[0];
  const {position,uv,color}=fabric.geometry.attributes;
  const spans=[new T.Box3(),new T.Box3()];
  for(let i=0;i<position.count;i++){
   const height=uv.getY(i);
   if(height===0||height===1)spans[height].expandByPoint(new T.Vector3().fromBufferAttribute(position,i));
  }
  assert.ok(spans[0].getSize(new T.Vector3()).x>spans[1].getSize(new T.Vector3()).x+.045);
  assert.equal(color.count,position.count);
  assert.ok(Math.max(...color.array)-Math.min(...color.array)>.2);
  assert.equal(fabric.material.vertexColors,true);
 }finally{dispose();}
});

test('the brow follows the fringe in profile and the pupils remain independent of the viewer',async()=>{
 const asset=await fittedStudent('student-girl-v4','girl');
 const eyes=createStudentEyes(asset.scene,{variant:'girl'});
 try{
  const shell=asset.scene.getObjectByName('student-sclera-shell');
  asset.scene.updateMatrixWorld(true);
  const surfaces=shell.geometry.attributes.position;
  const p=new T.Vector3();let samples=0;
  for(let i=0;i<surfaces.count;i++){
   p.fromBufferAttribute(surfaces,i).applyMatrix4(shell.matrixWorld);
   if(p.y<1.502||p.y>1.529||Math.abs(p.x)>.011||p.z<.16)continue;
   assert.ok(p.z<.204,'point protrudes from upper bridge');samples++;
  }
  assert.ok(samples>=2);
  const shader={...T.ShaderLib.basic,uniforms:{}};
  shell.material.onBeforeCompile(shader);
  const iris=shader.uniforms.eyeBall0.value.clone();
  assert.ok(iris.w>.013&&iris.w<.015);
  for(const side of [-1,1]){
   const camera=new T.PerspectiveCamera();
   camera.position.set(side,1.49,1.22);camera.updateMatrixWorld(true);
   shell.onBeforeRender(null,null,camera);
   assert.ok(shader.uniforms.eyeBall0.value.equals(iris));
  }
 }finally{eyes.dispose();}
});

test('the running track sees the panel and its rear supports, without a second writing target',()=>{
 const field=createPlaygroundRoom({includeBackground:false,includeSky:false});
 try{
  field.group.updateMatrixWorld(true);
  const b=field.board;
  function fromBack(x,y){
   const eye=new T.Vector3(b.x+x,b.y+y,b.z-1);
   const ray=new T.Raycaster(eye,new T.Vector3(0,0,1),0,2);
   assert.equal(ray.intersectObject(field.boardTarget).length,0);
   return ray.intersectObject(field.group,true)[0].point.z;
  }
  const panel=fromBack(0,0);
  assert.ok(panel<b.z);
  for(const sign of [-1,1]){
   const rail=fromBack(0,sign*.39);
   const fixing=fromBack(sign*(b.width/2-.28),sign*.39);
   assert.ok(fixing<rail&&rail<panel);
  }
 }finally{field.dispose();}
});
