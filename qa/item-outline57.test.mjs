import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createOutlineProxy,syncOutlineProxy} from '../dist/item-outline.js';
import {createRiggedStudent} from '../dist/student-assets.js';
import {loadGeometry} from './gltf-geometry.mjs';
test('rescue outline follows the actual posed skin through binding and release, without new joints',async()=>{
 const actor=createRiggedStudent(await loadGeometry('student-boy-v4.glb'),{variant:'boy',seated:false}),root=new T.Group(),mask=new T.Scene(),material=new T.MeshBasicMaterial();root.position.set(4,.2,7);root.rotation.y=Math.PI;root.add(actor.group);const pairs=[];actor.group.traverse(source=>{if(source.isSkinnedMesh){const proxy=createOutlineProxy(source,material);mask.add(proxy);pairs.push([source,proxy]);}});assert.ok(pairs.length);let time=0;
 for(const restraint of ['free','carried','bound','free']){actor.setMotion({seated:false,speed:0,restraint});for(let i=0;i<100;i++)actor.update(time+=1/60);root.updateMatrixWorld(true);
  for(const [source,proxy]of pairs){source.skeleton.update();syncOutlineProxy(source,proxy);assert.equal(proxy.skeleton,source.skeleton);assert.equal(proxy.geometry,source.geometry);const positions=source.geometry.attributes.position;for(let i=0;i<positions.count;i+=Math.ceil(positions.count/100)){const p=new T.Vector3().fromBufferAttribute(positions,i),a=source.localToWorld(source.applyBoneTransform(i,p.clone())),b=proxy.localToWorld(proxy.applyBoneTransform(i,p.clone()));assert.ok(a.distanceTo(b)<1e-7,`${restraint}: outline detached from actual skin`);}}
 }
 material.dispose();actor.dispose();
});
test('rigid prop outlines keep their original world-space geometry',()=>{
 const root=new T.Group(),source=new T.Mesh(new T.BoxGeometry(.1,.2,.3)),material=new T.MeshBasicMaterial();root.add(source);root.position.set(3,5,7);source.rotation.x=.6;root.updateMatrixWorld(true);const proxy=createOutlineProxy(source,material);syncOutlineProxy(source,proxy);assert.equal(proxy.isSkinnedMesh,undefined);assert.deepEqual(proxy.matrixWorld.elements,source.matrixWorld.elements);source.geometry.dispose();source.material.dispose();material.dispose();
});

import {createItemOutline} from '../dist/item-outline.js';
test('target outline follows the drawing buffer, keeps CSS width and negotiates compatible MSAA',t=>{
 function exercise(mobile,supported,depth){
  let target,screen,frame,queries=0;
  const bounds=new T.Vector2(1280,720),renderer={
   getContext:()=>({RG8:1,DEPTH_COMPONENT24:2,getInternalformatParameter:(type,format)=>{
    queries++;return new Int32Array(format===1?supported:depth);
   }}),
   getSize:v=>v.set(960,540),getDrawingBufferSize:v=>v.copy(bounds),getRenderTarget:()=>target,
   setRenderTarget:v=>target=v,autoClear:true,getClearColor:v=>v,getClearAlpha:()=>1,setClearColor(){},clear(){},
   render(scene){
    if(target)frame=[target.width,target.height,target.samples];
    else screen=scene.children[0].material.uniforms;
   }
  };
  const pick=createItemOutline(renderer,{mobile});
  const box=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
  t.after(()=>{pick.dispose();box.geometry.dispose();box.material.dispose();});
  pick.select(box);
  return (w,h)=>{
   bounds.set(w,h);
   pick.render(new T.PerspectiveCamera());
   assert.deepEqual(screen.pixel.value.toArray(),[1/960,1/540]);
   assert.deepEqual(screen.texel.value.toArray(),[1/w,1/h]);
   assert.equal(target,undefined);assert.equal(renderer.autoClear,true);
   assert.equal(queries,2);
   assert.deepEqual(frame.slice(0,2),[w,h]);
   return frame[2];
  };
 }
 const testFrame=exercise(false,[8,4,2],[4,2]);
 assert.equal(testFrame(1280,720),4);
 assert.equal(testFrame(2304,1296),2);
 assert.equal(testFrame(3072,1728),0);
 assert.equal(testFrame(1280,720),4);
 assert.equal(exercise(false,[8,4],[2])(1280,720),0);
 assert.equal(exercise(false,[],[])(1280,720),0);
 assert.equal(exercise(true,[4,2],[4,2])(845,390),2);
});
