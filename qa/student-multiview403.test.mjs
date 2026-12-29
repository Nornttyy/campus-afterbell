import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {prepareCast300} from '../dist/cast300.js';

async function fitted(role,t){
 const name='student-'+role+'300';
 const {scene}=await loadGeometry(name+'.glb');
 const mesh=scene.getObjectByName(name),g=mesh.geometry,unit=mesh.userData.unitScale*.00145;
 const cast=prepareCast300(scene);
 t.after(()=>cast.dispose());
 const {position,normal,_garment:pattern}=g.attributes;
 const point=i=>new Vector3().fromBufferAttribute(position,i).divideScalar(unit);
 const cloth=[...new Set(g.index.array)].filter(i=>pattern.getW(i)>0);
 return {g,point,normal,pattern,cloth};
}

for(const role of ['ponytail','glasses']){
 test(role+' uniform splits have identical shading and deformation on both sides',async t=>{
  const {g,point,normal,pattern,cloth}=await fitted(role,t);
  const {skinIndex,skinWeight,campusOcclusion}=g.attributes;
  const attrs=[pattern,normal,campusOcclusion,skinIndex,skinWeight,...g.morphAttributes.position];
  assert.ok(g.morphAttributes.position.length);
  const first=new Map();
  let splits=0;
  for(const i of cloth){
   const key=point(i).toArray().join(',');
   if(!first.has(key)){first.set(key,i);continue;}
   const j=first.get(key);
   for(const a of attrs)for(let k=0;k<a.itemSize;k++){
    assert.equal(a.getComponent(i,k),a.getComponent(j,k),'split at '+i+' / '+j);
   }
   splits++;
  }
  assert.equal(splits,role==='ponytail'?235:309);
 });

 test(role+' keeps the lower shoe, planted sole and full jacket in profile',async t=>{
  const {cloth,point,pattern}=await fitted(role,t);
  const shoes=cloth.filter(i=>pattern.getY(i)*640<111).map(point);
  const body=cloth.filter(i=>Math.abs(pattern.getX(i)*640-320)<125&&
   pattern.getY(i)*640>=362&&pattern.getY(i)*640<=481).map(point);
  const depth=Math.max(...body.map(p=>p.z))-Math.min(...body.map(p=>p.z));
  assert.ok(depth>233&&depth<265);
  for(const sign of [-1,1]){
   const foot=shoes.filter(p=>sign*p.x>0).map(p=>p.y);
   const bottom=Math.min(...foot),top=Math.max(...foot);
   assert.ok(bottom>=-.01&&bottom<1,'floating heel');
   assert.ok(top>66&&top<83,'ankle height');
  }
 });

 test(role+' adjacent crown normals stay in the same hemisphere across each fitted triangle',async t=>{
  const {g,normal}=await fitted(role,t);
  const [lo,end]=role==='ponytail'?[1706,2172]:[1554,1965];
  const indices=g.index.array,n=i=>new Vector3().fromBufferAttribute(normal,i);
  let count=0;
  for(let i=0;i<indices.length;i+=3){
   if(indices[i]<lo||indices[i]>=end)continue;
   count++;
   for(let j=0;j<3;j++){
    const a=indices[i+j],b=indices[i+(j+1)%3];
    assert.ok(n(a).dot(n(b))>0,'opposing shading normals '+a+' / '+b);
   }
  }
  assert.equal(count,role==='ponytail'?616:352);
 });
}
