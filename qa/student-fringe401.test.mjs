import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {prepareCast300} from '../dist/cast300.js';

// Use the fitted head, including the shared classroom transformations.
// Landmarks are vertices on the outside of the cut, in bind-pose units.
async function profile(t,role){
 const name='student-'+role+'300';
 const {scene}=await loadGeometry(name+'.glb');
 const cast=prepareCast300(scene);
 t.after(()=>cast.dispose());
 const mesh=scene.getObjectByName(name);
 const {attributes,index}=mesh.geometry;
 const live=new Set(index.array);
 return i=>{
  assert.ok(live.has(i),'missing profile vertex '+i);
  return new Vector3().fromBufferAttribute(attributes.position,i)
   .divideScalar(mesh.userData.unitScale*.00145);
 };
}

test('ponytail fringe sweeps down across the brow with a pointed lock on each temple',async t=>{
 const point=await profile(t,'ponytail');
 const middle=point(1805);
 for(const [start,root,tip] of [[1834,1833,1832],[1811,1812,1816]]){
  const drop=point(start).y-middle.y;
  assert.ok(drop>15&&drop<35,'fringe slope');
  assert.ok(point(root).z-point(tip).z>40,'temple sweeps toward the ear');
  assert.ok(point(tip).y<745&&point(root).y-point(tip).y>137,'temple length');
 }
 assert.ok(point(1834).y-point(1811).y>6,'leading lock is lower');
});

test('glasses profile leaves room for each ear behind a short, level sideburn',async t=>{
 const point=await profile(t,'glasses');
 for(const [front,back,arch,nape] of [[1656,1655,1654,1651],[1668,1669,1670,1889]]){
  const width=point(front).z-point(back).z;
  assert.ok(width>9&&width<16,'width at the tip');
  assert.ok(Math.abs(point(front).y-point(back).y)<2,'level cut');
  assert.ok(point(arch).y-point(back).y>28,'ear opening');
  const neck=point(nape);
  assert.ok(neck.z>-45&&neck.z< -30&&neck.y<732,'nape just behind the ear');
 }
});
