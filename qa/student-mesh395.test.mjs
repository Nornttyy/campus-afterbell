import test from 'node:test';
import assert from 'node:assert/strict';
import {loadGeometry} from './gltf-geometry.mjs';
import {modelTriangles} from '../dist/model-budget64.js';
import {prepareCast300} from '../dist/cast300.js';

// Only count faces actually submitted, including both hands and both lenses.
// The rig uses position IDs for material masks, not one vertex per spatial point.
for(const [role,previous,hands] of [
 ['boy',8000,1304],['girl',7991,1325],['ponytail',7965,1157],['glasses',7666,1330]
]){
 test(role+' reduced body keeps closed seams, original hands and weighted knees',async t=>{
  const {scene}=await loadGeometry('student-'+role+'300.glb');
  const bind=prepareCast300(scene);
  t.after(()=>bind.dispose());
  assert.ok(modelTriangles(scene)<=previous*.69);
  assert.equal(scene.getObjectByName('Hands').geometry.index.count,3*hands);
  const mesh=scene.getObjectByName('student-'+role+'300');
  const {position:p,skinIndex,skinWeight,uv}=mesh.geometry.attributes;
  const ids=new Map(),keys=Array.from({length:p.count},(_,i)=>{
   const key=[p.getX(i),p.getY(i),p.getZ(i)].join(',');
   if(!ids.has(key))ids.set(key,i);
   return ids.get(key);
  });
  const idx=mesh.geometry.index.array,edges=new Map(),triangles=new Set();
  const knees=new Map(),eye=[new Set(),new Set()],skin=new Set();
  for(const i of new Set(idx)){
   (uv.getY(i)>.5?eye[Number(p.getX(i)>0)]:skin).add(keys[i]);
   for(let k=0;k<4;k++){
    const name=mesh.skeleton.bones[skinIndex.getComponent(i,k)].name;
    if(name.endsWith('KneeSupport')&&skinWeight.getComponent(i,k)>.01)
     knees.set(name,(knees.get(name)||0)+1);
   }
  }
  assert.equal(knees.size,2);
  for(const n of knees.values())assert.ok(n>=20);
  for(const side of eye){
   const rim=[...side].filter(k=>skin.has(k));
   assert.ok(rim.length>=10);
   if(role!=='glasses')assert.ok(rim.length<=50);
  }
  for(let k=0;k<idx.length;k+=3){
   const face=[keys[idx[k]],keys[idx[k+1]],keys[idx[k+2]]];
   assert.equal(new Set(face).size,3);
   for(let j=0;j<3;j++){
    const a=face[j],b=face[(j+1)%3],edge=[Math.min(a,b),Math.max(a,b)].join(',');
    const dirs=edges.get(edge)||[];
    dirs.push(a<b);edges.set(edge,dirs);
   }
   const id=face.sort((a,b)=>a-b).join(',');
   assert.ok(!triangles.has(id));triangles.add(id);
  }
  let open=0;
  for(const dirs of edges.values()){
   if(dirs.length===1){open++;continue;}
   assert.equal(dirs.length,2);assert.notEqual(dirs[0],dirs[1]);
  }
  // The original spectacles have a separate, double-sided lens draw.
  assert.equal(open,role==='glasses'?64:0);
 });
}
