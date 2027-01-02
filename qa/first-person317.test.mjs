import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Box3} from '../dist/vendor/three.module.js';
import {createRiggedPalm} from '../dist/student-assets.js';
import {loadGeometry} from './gltf-geometry.mjs';

// Weld coincident vertices at shading seams before counting the two sides of
// each edge. A second closed shell (a detached finger or wrist cap) must fail.
function checkSurface({index,attributes:{position:p,color}}){
 assert.ok(index.count%3===0&&index.count/3<=8000,'triangle budget');
 assert.equal(color.count,p.count);
 const vertices=new Map(),links=[],edges=new Map(),palette=new Set();
 const ids=Array.from({length:p.count},(_,i)=>{
  const xyz=[0,1,2].map(k=>Math.round(p.getComponent(i,k)*1e6)).join(',');
  if(!vertices.has(xyz)){vertices.set(xyz,links.length);links.push([]);}
  palette.add([0,1,2].map(k=>Math.round(color.getComponent(i,k)*255)).join(','));
  return vertices.get(xyz);
 });
 assert.ok(palette.size>1,'baked vertex colours');
 for(let i=0;i<index.count;i+=3)for(let k=0;k<3;k++){
  const a=ids[index.getX(i+k)],b=ids[index.getX(i+(k+1)%3)];
  assert.notEqual(a,b,'collapsed triangle');
  links[a].push(b);links[b].push(a);
  const key=Math.min(a,b)*links.length+Math.max(a,b);
  edges.set(key,(edges.get(key)||0)+1);
 }
 assert.ok([...edges.values()].every(n=>n===2),'open or non-manifold edge');
 const seen=new Set([0]);
 for(const v of seen)for(const next of links[v])seen.add(next);
 assert.equal(seen.size,links.length,'separate pieces');
}

const joints=mesh=>mesh.skeleton.bones.map(b=>[b.name,mesh.skeleton.bones.indexOf(b.parent)]);
for(const role of ['student','teacher'])test(role+' first-person palms are closed, paired and compatible with the authored hand rig',async()=>{
 const boxes=[];
 for(const side of ['left','right']){
  const file=role+'-hand-'+side+'-317.glb';
  // loadGeometry replaces materials, so check dependencies on the original GLB.
  const bytes=await readFile(new URL('../dist/assets/models/'+file,import.meta.url));
  const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  assert.equal(json.asset.extras.characters40.viewHand,317);
  assert.ok(!json.images?.length&&!json.textures?.length&&json.buffers.every(b=>!b.uri),'standalone hand');
  const model=await loadGeometry(file),meshes=[];
  model.scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
  assert.equal(meshes.length,1);
  const [mesh]=meshes,geom=mesh.geometry;
  const source=await loadGeometry(role==='student'?'ponytail-hand-'+side+'-v2.glb':'teacher-hand-'+side+'-v1.glb');
  assert.deepEqual(joints(mesh),joints(source.scene.getObjectByProperty('isSkinnedMesh',true)));
  checkSurface(geom);
  // Compare bind geometry on both sides, not the envelope of every
  // corrective pose (only the left hand has a flashlight pose).
  boxes.push(new Box3().setFromBufferAttribute(geom.attributes.position));
  const sign=side==='left'?-1:1,palm=createRiggedPalm(model,sign,1,role);
  assert.equal(palm.group.userData.asset+'.glb',file);
  const weights=geom.attributes.skinWeight;
  for(let i=0;i<weights.count;i++){
   const sum=[0,1,2,3].reduce((a,k)=>a+weights.getComponent(i,k),0);
   assert.ok(Math.abs(sum-1)<1e-6,'normalised skin weights');
  }
  palm.setCurl(0);
  const tip=palm.indexTip();
  assert.ok(-sign*tip.x>.015&&Math.abs(tip.y-(role==='student'?.144:.225))<.025,'index contact in grip space');
  palm.setCurl(1);
  assert.ok(tip.distanceTo(palm.indexTip())>.04,'finger skin must follow the chain');
  palm.pointIndex(1);
  assert.ok(tip.distanceTo(palm.indexTip())<.005,'writing finger can extend independently');
 }
 const [left,right]=boxes;
 for(const [a,b] of [[left.min,right.min],[left.max,right.max]]){
  assert.ok(Math.abs(a.y-b.y)<.012&&Math.abs(a.z-b.z)<.016,'paired palm size');
 }
 assert.ok(Math.abs(left.max.x+right.min.x)<.012&&Math.abs(left.min.x+right.max.x)<.012,'mirrored thumb sides');
});
