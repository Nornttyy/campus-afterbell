import test from 'node:test';
import assert from 'node:assert/strict';
import {loadGeometry} from './gltf-geometry.mjs';
import {prepareCast300} from '../dist/cast300.js';

for(const role of ['boy','glasses','girl','ponytail']){
 test(role+' finger shading shares one bake and leaves the grip and weights intact',async t=>{
  const {scene}=await loadGeometry('student-'+role+'300.glb');
  const g=scene.getObjectByName('Hands').geometry;
  const pos=g.attributes.position.array.slice(),weights=g.attributes.skinWeight.array.slice();
  const actor=prepareCast300(scene);
  t.after(()=>actor.dispose());
  const ao=g.getAttribute('campusOcclusion');
  assert.ok(ao?.normalized&&ao.array instanceof Uint8Array);
  assert.equal(ao.count,g.attributes.position.count);
  assert.ok(Math.max(...ao.array)>110&&Math.min(...ao.array)<12);
  const other=prepareCast300(scene.clone());
  t.after(()=>other.dispose());
  assert.equal(g.getAttribute('campusOcclusion'),ao);
  assert.deepEqual(g.attributes.position.array,pos);
  assert.deepEqual(g.attributes.skinWeight.array,weights);
 });
}
