import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {prepareCast300} from '../dist/cast300.js';

// Strict interior hits only. The eyelid and sclera share a boundary.
function enters({v},{v:[a],u,w}){
 const d=new Vector3(),p=new Vector3(),q=new Vector3(),s=new Vector3();
 for(let j=0;j<3;j++){
  d.subVectors(v[(j+1)%3],v[j]);
  p.crossVectors(d,w);
  const det=u.dot(p);
  if(Math.abs(det)<1e-8)continue;
  s.subVectors(v[j],a);
  q.crossVectors(s,u);
  const x=p.dot(s)/det,y=q.dot(d)/det,t=q.dot(w)/det;
  if(Math.min(x,y,1-x-y,t,1-t)>1e-5)return true;
 }
 return false;
}

for(const role of ['boy','girl','glasses','ponytail']){
 test(role+' face and whites do not intersect when fitted',async t=>{
  const {scene}=await loadGeometry('student-'+role+'300.glb');
  const cast=prepareCast300(scene);
  t.after(()=>cast.dispose());
  const mesh=scene.getObjectByName('student-'+role+'300');
  const g=mesh.geometry,{position,normal,castSkin,uv}=g.attributes;
  const point=i=>new Vector3().fromBufferAttribute(position,i).divideScalar(mesh.userData.unitScale*.00145);
  const faces=[];
  for(let i=0;i<g.index.count;i+=3){
   const indices=Array.from(g.index.array.subarray(i,i+3));
   const white=uv.getY(indices[0])>.5;
   if(!white&&!indices.every(k=>castSkin.getX(k)))continue;
   const v=indices.map(point),box=new Box3().setFromPoints(v);
   if(box.min.y<675)continue;
   const u=v[1].clone().sub(v[0]),w=v[2].clone().sub(v[0]);
   if(white){
    const n=indices.reduce((sum,k)=>sum.add(new Vector3().fromBufferAttribute(normal,k)),new Vector3());
    assert.ok(new Vector3().crossVectors(u,w).dot(n)>0,'Inverted eye fan '+indices);
   }
   faces.push({indices,v,box,u,w});
  }
  assert.ok(faces.length>500);
  checkTriangles(faces);
 });
}

function checkTriangles(faces){
  faces.sort((a,b)=>a.box.min.x-b.box.min.x);
  for(let i=0;i<faces.length;i++){
   const a=faces[i];
   for(let j=i+1;j<faces.length;j++){
    const b=faces[j];
    if(b.box.min.x>a.box.max.x)break;
    if(!b.box.intersectsBox(a.box))continue;
    if(enters(a,b)||enters(b,a))assert.fail('Crossed edges '+a.indices+' / '+b.indices);
   }
  }
}

// The ponytail and the main cap deliberately meet at the elastic.
// Test each connected component on its own, after fitting and skin setup.
const cuts={boy:[1735,2197],girl:[1734,2185],glasses:[1554,1965],ponytail:[1706,2346]};
for(const [role,[first,end]] of Object.entries(cuts)){
 test(role+' hair has no folded triangles or crossings within a lock',async t=>{
  const {scene}=await loadGeometry('student-'+role+'300.glb');
  const cast=prepareCast300(scene);
  t.after(()=>cast.dispose());
  const mesh=scene.getObjectByName('student-'+role+'300');
  const {index,attributes:{position,normal}}=mesh.geometry;
  const parent=new Map(),faces=[];
  function component(k){
   while(parent.has(k)) k=parent.get(k);
   return k;
  }
  const point=i=>new Vector3().fromBufferAttribute(position,i).divideScalar(mesh.userData.unitScale*.00145);
  for(let i=0;i<index.count;i+=3){
   const indices=Array.from(index.array.subarray(i,i+3));
   if(indices[0]<first||indices[0]>=end)continue;
   const a=component(indices[0]);
   for(const k of indices){
    assert.ok(k>=first&&k<end);
    const b=component(k);
    if(b!==a)parent.set(b,a);
   }
   const v=indices.map(point),box=new Box3().setFromPoints(v);
   const u=v[1].clone().sub(v[0]),w=v[2].clone().sub(v[0]);
   const n=indices.reduce((sum,k)=>sum.add(new Vector3().fromBufferAttribute(normal,k)),new Vector3());
   assert.ok(new Vector3().crossVectors(u,w).dot(n)>0,'Inverted hair surface '+indices);
   faces.push({indices,v,box,u,w});
  }
  assert.ok(faces.length>300);
  const islands=new Set(faces.map(f=>component(f.indices[0])));
  assert.equal(islands.size,role==='ponytail'?2:1);
  for(const id of islands)checkTriangles(faces.filter(f=>component(f.indices[0])===id));
 });
}
