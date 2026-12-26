import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {shareBakedVertices} from '../dist/mobile-geometry337.js';
import {createMobileBatches} from '../dist/classroom.js';

test('mobile static indexing preserves every triangle, including seams and vertex alpha',()=>{
 const mesh=new T.BoxGeometry(1,1,1,4,4,4).toNonIndexed();
 const {position}=mesh.attributes;
 mesh.setAttribute('color',new T.BufferAttribute(new Float32Array(position.count*4).fill(1),4));
 mesh.attributes.color.setW(2,.3);
 const original=mesh.clone();
 shareBakedVertices(mesh);
 assert.ok(mesh.index.array instanceof Uint16Array);
 assert.equal(mesh.index.count,original.attributes.position.count);
 assert.ok(mesh.attributes.position.count<original.attributes.position.count/2);
 const restored=mesh.toNonIndexed();
 for(const [name,attr]of Object.entries(original.attributes))assert.deepEqual(restored.attributes[name].array,attr.array,name);
});

test('large mobile meshes keep indices above the 16-bit range intact',()=>{
 const mesh=new T.PlaneGeometry(10,10,256,256).toNonIndexed();
 const {position}=mesh.attributes;
 mesh.setAttribute('color',new T.BufferAttribute(new Float32Array(position.count*3).fill(1),3));
 shareBakedVertices(mesh);
 assert.ok(mesh.index.array instanceof Uint32Array);
 assert.equal(mesh.attributes.position.count,257*257);
 assert.deepEqual(mesh.toNonIndexed().attributes.position.array,position.array);
});

test('mobile culling restores the scene between views and retains offscreen shadows and torch casters',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100);
 const sun=new T.DirectionalLight(),torch={visible:false},renderer={shadowMap:{enabled:true}};
 const add=(baked,x,z)=>{
  const geometry=new T.BoxGeometry();
  if(baked){geometry.userData.bakedSurface=true;geometry.computeBoundingBox();}
  const item=new T.Mesh(geometry,new T.MeshBasicMaterial());
  item.castShadow=true;
  item.position.set(x,0,z);
  scene.add(item);
  return item;
 };
 const behind=add(true,0,4),moving=add(false,0,4),onScreen=add(true,0,-4),castingIn=add(true,5,-4);
 sun.position.set(1,0,0);
 const collect=createMobileBatches(scene,sun,torch);
 collect();
 const draw=()=>{
  camera.updateMatrixWorld();scene.updateMatrixWorld();
  scene.onBeforeRender(renderer,scene,camera);
 };
 draw();
 assert.equal(behind.visible,false);
 assert.equal(moving.castShadow,false);
 assert.equal(onScreen.visible,true);
 assert.equal(castingIn.visible,true);
 scene.onAfterRender();
 assert.equal(behind.visible,true);
 assert.equal(moving.castShadow,true);
 camera.lookAt(0,0,1);
 draw();
 assert.equal(behind.visible,true);
 assert.equal(onScreen.visible,false);
 scene.onAfterRender();
 torch.visible=true;
 draw();
 assert.equal(onScreen.visible,true);
 scene.onAfterRender();
});

import {createRoomVariants} from '../dist/room-variants.js';
test('lab props sync for actual drawer travel and seat changes while screens keep updating',()=>{
 const scene=new T.Scene(),counts=[],moves=[];
 function box(material,p,size,r,parent){
  const o=new T.Mesh(new T.BoxGeometry(...size),material);
  o.position.fromArray(p);if(r)o.rotation.set(...r);parent.add(o);return o;
 }
 const lab=createRoomVariants({scene,box,rounded:(m,p,s,r,rot,parent)=>box(m,p,s,rot,parent),
  mat:(color,opts)=>new T.MeshStandardMaterial({color,...opts}),texture:()=>new T.Texture(),
  bakeStatic(){},batchHardware:()=>({sync:()=>moves.push(1),dispose(){}}),
  screenContent:{update:(_,visible)=>counts.push(visible.size),dispose(){}}});
 const state={students:[],player:{id:1,seatId:0,seated:true},drawer:{open:false}};
 function frame(){lab.updateDrawers(state,1/60);lab.update(state,1/60);}
 try{
  lab.setMap('computer');lab.setSeats([{id:0,deskX:2,deskZ:-3}]);frame();
  const first=moves.length;
  for(let i=0;i<10;i++)frame();
  assert.equal(moves.length,first);assert.deepEqual(counts,Array(11).fill(1));
  state.drawer.open=true;for(let i=0;i<90;i++)frame();
  const second=moves.length;
  assert.ok(second>first);frame();assert.equal(moves.length,second);
  lab.setSeats([{id:0,deskX:-2,deskZ:1}]);frame();assert.equal(moves.length,second+1);
  lab.setMap('classroom');frame();assert.equal(counts.at(-1),0);
 }finally{lab.dispose();scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.();});}
});
