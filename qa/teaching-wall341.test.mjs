import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {CLASSROOM} from '../dist/classroom-layout.js';

test('the ordinary teaching end shows uninterrupted plaster and restores the other wall skins on map changes',t=>{
 const {campus,scene,dispose}=campusScene();
 t.after(dispose);
 const dado=scene.getObjectByName('end-wall-dado');
 const plaster=scene.getObjectByName('classroom-rear-end-wall');
 const fittings=scene.getObjectByName('ordinary-class-front-fittings');
 for(const map of ['classroom','computer','classroom','night','cleanup','classroom']){
  campus.setMap(map);
  scene.updateMatrixWorld(true);
  assert.equal(dado.visible,map!=='classroom');
  assert.equal(fittings.visible,map==='classroom');
  assert.ok(plaster.visible);
  const hit=new T.Raycaster(new T.Vector3(.25,1.145,-9.5),new T.Vector3(0,0,-1)).intersectObject(plaster)[0];
  assert.ok(Math.abs(hit.point.z-CLASSROOM.minZ)<1e-5);
 }
});

test('window-side set squares hang on separate hooks above the landing and below the chalk tray',t=>{
 const {campus,scene,dispose}=campusScene();
 t.after(dispose);
 campus.setMap('classroom');scene.updateMatrixWorld(true);
 const spans=scene.getObjectsByProperty('name','hanging-set-square')
  .map(o=>new T.Box3().setFromObject(o,true)).sort((a,b)=>a.min.x-b.min.x);
 assert.equal(spans.length,2);
 const [long,short]=spans;
 assert.ok(long.max.x<short.min.x);
 assert.ok(long.min.y+.24<short.min.y);
 for(const b of spans){
  assert.ok(b.min.y>.45&&b.max.y<1.28);
  assert.ok(b.min.z>CLASSROOM.minZ&&b.max.z<CLASSROOM.minZ+.10);
 }
});
