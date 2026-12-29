import test from 'node:test';
import assert from 'node:assert/strict';
import {loadGeometry} from './gltf-geometry.mjs';
import {modelTriangles} from '../dist/model-budget64.js';
import {fitStudentLids} from '../dist/student-lids407.js';
import {roundStudentEyes} from '../dist/student-eyes408.js';
import {prepareCast300} from '../dist/cast300.js';
import {workshopBody} from '../dist/workshop-head310.js';

const point=(a,i)=>[a.getX(i),a.getY(i),a.getZ(i)];
function checkEdges(g){
 const {position:p,uv}=g.attributes,idx=g.index.array;
 // Positions are split at material boundaries. Compare the two directed
 // half-edges by their bind positions, not by UV-specific vertex IDs.
 const edge=new Map(),rim=new Set();
 for(let k=0;k<idx.length;k+=3){
  const tri=[idx[k],idx[k+1],idx[k+2]];
  const eye=uv.getY(tri[0])>.5;
  for(let j=0;j<3;j++){
   const a=tri[j],b=tri[(j+1)%3];
   assert.equal(uv.getY(a)>.5,eye);
   const x=point(p,a).join(),y=point(p,b).join();
   assert.notEqual(x,y);
   const key=x<y?x+'/'+y:y+'/'+x;
   const list=edge.get(key)??[];
   list.push({a,b,eye,forward:x<y});
   edge.set(key,list);
  }
 }
 for(const list of edge.values()){
  if(!list.some(e=>e.eye))continue;
  assert.equal(list.length,2,'open eye edge');
  const [a,b]=list;
  assert.notEqual(a.forward,b.forward,'winding');
  if(a.eye!==b.eye){
   const e=a.eye?a:b;
   rim.add(e.a);rim.add(e.b);
  }
 }
 return rim;
}

for(const [role,cx,cy,radius] of [
 ['boy',65.75,805,43.4],['girl',64.5,804,43.4],['ponytail',64.65,807,43.25],['glasses',65.7,805,18.16]
]){
 for(const lids of [false,true])test(role+' mirrored round eyes preserve the '+(lids?'fitted':'normal')+' face',async t=>{
  const name='student-'+role+'300';
  const {scene}=await loadGeometry(name+'.glb');
  const mesh=scene.getObjectByName(name),unit=mesh.userData.unitScale*.00145;
  if(lids)fitStudentLids(scene,role);
  const hands=scene.getObjectByName('Hands').geometry,lenses=scene.getObjectByName('Lenses')?.geometry;
  const old=mesh.geometry.clone(),budget=modelTriangles(scene);
  const fixed=new Set(),keep=[];
  for(const id of old.index.array){
   if(old.attributes.uv.getY(id)>.5)continue;
   fixed.add(id);keep.push(id);
  }
  roundStudentEyes(scene,role);
  const g=mesh.geometry,{position:p,normal,uv,skinIndex,skinWeight}=g.attributes;
  const idx=g.index;
  roundStudentEyes(scene,role);
  assert.equal(g.index,idx);
  assert.equal(scene.getObjectByName('Hands').geometry,hands);
  assert.equal(scene.getObjectByName('Lenses')?.geometry,lenses);
  assert.ok(modelTriangles(scene)<=budget);
  assert.equal(p.count,old.attributes.position.count);
  assert.deepEqual([...idx.array.subarray(0,keep.length)],keep);
  function unchanged(a,b){
   for(const id of fixed)for(let k=0;k<a.itemSize;k++){
    assert.equal(a.getComponent(id,k),b.getComponent(id,k));
   }
  }
  for(const [k,a] of Object.entries(old.attributes))unchanged(a,g.attributes[k]);
  for(const [k,list] of Object.entries(old.morphAttributes))
   list.forEach((a,i)=>unchanged(a,g.morphAttributes[k][i]));
  const rim=checkEdges(g),sides=[new Set(),new Set()];
  assert.equal(rim.size,role==='glasses'?64:92);
  for(const id of new Set(idx.array)){
   if(fixed.has(id))continue;
   assert.match(mesh.skeleton.bones[skinIndex.getX(id)].name,/Head$/);
   assert.equal(skinWeight.getX(id),1);
   assert.ok(Math.abs(Math.hypot(...point(normal,id))-1)<1e-5);
   assert.equal(uv.getX(id),1);
   if(uv.getY(id)<.5)continue;
   const [x,y,z]=point(p,id).map(v=>v/unit);
   if(rim.has(id))assert.ok(Math.abs(Math.hypot(Math.abs(x)-cx,y-cy)-radius)<.001);
   sides[Number(x>0)].add([Math.abs(x),y,z,...point(normal,id).map((v,k)=>k?v:Math.abs(v))].join());
  }
  assert.deepEqual(sides[0],sides[1]);
  assert.deepEqual(workshopBody(g,role,unit).index.array,workshopBody(old,role,unit).index.array);
  const fx=prepareCast300(scene);
  t.after(()=>fx.dispose());
  fx.update({stunned:true,inkLeft:3},1,true);
  assert.deepEqual(fx.diagnostics(),{closed:1,ink:1});
  fx.update({},1,true);
  assert.deepEqual(fx.diagnostics(),{closed:0,ink:0});
  assert.deepEqual(fx.eyes.diagnostics().gaze,[0,0]);
 });
}
