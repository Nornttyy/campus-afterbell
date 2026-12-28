import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {CLASSROOM,DOORS,PODIUM} from '../dist/classroom-layout.js';
import {drawWashroomTiles} from '../dist/wall-finish190.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

test('toilet platform keeps the classroom profile and meets the aisle tile grid across map switches',t=>{
 const {scene,campus,dispose}=campusScene();t.after(dispose);
 const landing=scene.getObjectByName('classroom-maple-landing');
 const wall=scene.getObjectByName('classroom-rear-end-wall');
 const shader={...T.ShaderLib.standard,uniforms:{}};
 wall.material.onBeforeCompile(shader);
 const wood=landing.geometry,grain=landing.material;
 for(const map of ['classroom','toilet','night','toilet','bus','classroom']){
  campus.setMap(map);scene.updateMatrixWorld(true);
  const washroom=map==='toilet';
  assert.equal(campus.facades[2].visible,washroom);
  assert.equal(shader.uniforms.washroomFinish.value,washroom);
  assert.equal(landing.material===grain,!washroom);
  assert.equal(landing.geometry===wood,!washroom);
  if(!washroom)continue;
  const {position,normal,uv,color}=landing.geometry.attributes;
  assert.deepEqual(position.array,wood.attributes.position.array);
  let lip=0,tiles=0;
  for(let i=0;i<position.count;i++){
   if(normal.getY(i)<.99||position.getY(i)<PODIUM.height-.001)continue;
   const p=landing.localToWorld(new T.Vector3().fromBufferAttribute(position,i));
   assert.ok(Math.abs(uv.getX(i)*2-(p.x-CLASSROOM.minX))<1e-5);
   assert.ok(Math.abs(uv.getY(i)*2-(CLASSROOM.maxZ-p.z))<1e-5);
   if(color.getX(i)<.3)lip++;else tiles++;
  }
  assert.ok(lip>0&&tiles>0);
 }
});

test('toilet wall trim leaves both doorways and corridor windows clear',t=>{
 const {scene,campus,dispose}=campusScene();t.after(dispose);
 campus.setMap('toilet');scene.updateMatrixWorld(true);
 const find=name=>campus.facades[2].getObjectsByProperty('name',name);
 const bounds=o=>new T.Box3().setFromObject(o);
 const rails=find('washroom-dado-rail').map(bounds),skirt=find('washroom-skirt').map(bounds);
 const panes=find('pale-blue-interior-pane').map(bounds);
 assert.ok(rails.length>4&&skirt.length>4&&panes.length);
 for(const box of [...rails,...skirt]){
  if(box.min.x<CLASSROOM.maxX-.1)continue;
  for(const door of DOORS)assert.ok(box.max.z<=door.minZ||box.min.z>=door.maxZ);
  for(const pane of panes)assert.ok(box.max.z<=pane.min.z||box.min.z>=pane.max.z||box.max.y<=pane.min.y);
 }
 const high=find('clear-exterior-pane');
 assert.equal(high.length,6);
 for(const pane of high){
  assert.ok(bounds(pane).min.y>2.8&&pane.material.transparent);
  assert.equal(pane.material.opacity,.76);
  assert.ok(!pane.castShadow&&!pane.material.depthWrite);
 }
});

test('platform albedo and aisle colour and relief use the same tile and joint dimensions',()=>{
 function grid(size,relief){
  const rows=[];
  drawWashroomTiles({fillRect(...args){rows.push(args.map(n=>n/size));}},size,size,relief);
  return rows;
 }
 const course=grid(256);
 assert.equal(course.length,1+8*8);
 assert.deepEqual(course,grid(512,false));
 assert.deepEqual(course,grid(512,true));
});
