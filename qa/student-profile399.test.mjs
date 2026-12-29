import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {prepareCast300} from '../dist/cast300.js';
import {modelTriangles} from '../dist/model-budget64.js';

// Measure only the submitted geometry after applying the same profile fit
// as the game. Teeth and the high part of the ponytail are separate islands.
const cuts={boy:[1735,2197,5150],girl:[1734,2185,5381],ponytail:[1706,2346,5385],glasses:[1554,1965,5260]};
const span=a=>Math.max(...a)-Math.min(...a);
for(const [role,[lo,end,budget]] of Object.entries(cuts)){
 test(role+' fitted face and hair keep their silhouette and triangle budget',async t=>{
  const {scene}=await loadGeometry('student-'+role+'300.glb');
  const cast=prepareCast300(scene);
  t.after(()=>cast.dispose());
  assert.ok(modelTriangles(scene)<=budget);
  const mesh=scene.getObjectByName('student-'+role+'300');
  const g=mesh.geometry,unit=mesh.userData.unitScale*.00145;
  const point=i=>new Vector3().fromBufferAttribute(g.attributes.position,i).divideScalar(unit);
  const ids=Array.from(new Set(g.index.array));
  const hair=ids.filter(i=>i>=lo&&i<end).map(point);
  const fringe=hair.filter(p=>p.z>100&&p.y<890);
  if(role==='boy'){
   const rear=hair.filter(p=>p.y<755&&p.z<0);
   assert.ok(Math.min(...rear.map(p=>p.z))<-146,'nape depth');
   assert.ok(span(hair.filter(p=>p.y>980).map(p=>p.z))>135,'flat crown');
   const teeth=ids.filter(i=>i>=2197&&i<2251).map(point);
   assert.equal(teeth.length,54);
   // The lip corner and upper row move together with the refitted jaw.
   const corner=point(583);
   assert.ok(Math.max(...teeth.map(p=>p.z))>corner.z-.5);
   assert.ok(Math.abs(Math.max(...teeth.map(p=>p.y))-corner.y)<6);
  }else if(role==='girl'){
   const part=point(1842).x-point(1859).x;
   assert.ok(part>28&&part<39,'central opening');
   assert.ok(span(fringe.map(p=>p.x))>320);
   assert.ok(span([1855,1859,2059,1842,1875,2098].map(i=>point(i).y))<2);
  }else if(role==='ponytail'){
   const tail=ids.filter(i=>i>=2172&&i<end).map(point);
   const peak=Math.max(...tail.map(p=>p.y));
   assert.ok(peak>992&&peak<1004,'lift the tie without raising standing height');
   assert.ok(Math.min(...tail.map(p=>p.z))< -239);
   assert.ok(span(fringe.map(p=>p.x))>275);
  }else{
   const peak=Math.max(...hair.map(p=>p.y));
   assert.ok(peak>969&&peak<978,'rounded crown');
   assert.ok(span(fringe.map(p=>p.x))>270);
   assert.equal(scene.getObjectByName('Lenses').material.transparent,false);
  }
 });
}
