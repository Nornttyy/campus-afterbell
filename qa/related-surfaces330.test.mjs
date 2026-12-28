import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createDormRoom} from '../dist/dorm-room70.js';
import {createHotpotRoom} from '../dist/hotpot-room70.js';
import {createToiletRoom} from '../dist/toilet-room70.js';
import {BUS_RESTROOM} from '../dist/bus-layout86.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

function build(t,make,options={}){
 const helpers=hotpotHelpers(new T.Group());
 const room=make({...helpers,...options});
 t.after(()=>{room.dispose();helpers.dispose();});
 return room;
}
function shaderOf(material){
 const shader={...T.ShaderLib.standard,uniforms:{}};
 material.onBeforeCompile(shader);
 return shader;
}
test('dorm rails and cupboards keep one grain scale and preserve the original night lighting',t=>{
 const room=build(t,createDormRoom);
 const door=room.cabinets.get(0).panel;
 const frame=room.group.getObjectByName('dorm-bunk-0');
 const rails=frame.children.filter(m=>m.material?.map===door.material.map&&m.geometry.type==='BoxGeometry');
 // Four uprights plus six rails per level share the grain but use a
 // lighter finish than the recessed cupboard in the same night scene.
 assert.ok(door.material.map);
 assert.equal(rails.length,16);
 assert.ok(rails[0].material.color.g>door.material.color.g);
 assert.ok(shaderOf(rails[0].material).uniforms.dormPortals);
 for(const mesh of [...rails,door]){
  const {uv,normal}=mesh.geometry.attributes;
  const box=new T.Box2();
  for(let i=0;i<uv.count;i++)if(normal.getZ(i)>.99)box.expandByPoint(new T.Vector2().fromBufferAttribute(uv,i));
  const size=box.getSize(new T.Vector2());
  assert.ok(Math.abs(size.x-mesh.scale.x)<1e-6&&Math.abs(size.y-mesh.scale.y)<1e-6);
 }
 const shader=shaderOf(door.material);
 assert.ok(shader.uniforms.dormPortals);
 assert.match(shader.fragmentShader,/surfaceTile330/);
 assert.equal(shaderOf(room.group.getObjectByName('dorm-pillow-0').material).uniforms.surfaceTile330.value.name,'campus-detail-fabric');
});
test('the coach and classroom use the same metered door finish without losing the daylight hook',t=>{
 const daylight={bind(m,kind){m.onBeforeCompile=shader=>{shader.uniforms.testLight={value:kind};};}};
 const washroom=build(t,createToiletRoom,{daylight});
 const coach=build(t,createToiletRoom,{daylight,plan:BUS_RESTROOM,standaloneFloor:false});
 const tile=room=>shaderOf(room.doors.values().next().value.panel.material).uniforms;
 assert.equal(tile(washroom).testLight.value,'toiletPanel');
 assert.equal(tile(coach).testLight.value,'fixture');
 assert.equal(tile(washroom).surfaceTile330.value,tile(coach).surfaceTile330.value);
 assert.match(shaderOf(washroom.cabinets.get(0).panel.material).fragmentShader,/surfaceTile330/);
});
test('hotpot veneer repeats at 2:1 without modifying other rooms, and the bowl grooves follow the spun profile',t=>{
 const veneer=new T.Texture();
 const room=build(t,createHotpotRoom,{finishes:{veneer}});
 const table=room.group.getObjectByName('hotpot-table-0');
 const top=table.children[0].material;
 assert.notEqual(top.map,veneer);
 assert.deepEqual(veneer.repeat.toArray(),[1,1]);
 assert.equal(top.map.repeat.y,top.map.repeat.x*2);
 assert.match(shaderOf(top).fragmentShader,/potOcclusion/);
 const pot=room.group.getObjectByName('hotpot-pot-0').children.find(m=>m.geometry.type==='LatheGeometry');
 assert.ok(pot.material.roughnessMap);
 const {position,uv}=pot.geometry.attributes,rows=pot.geometry.parameters.points.length;
 for(let i=1;i<rows;i++){
  assert.equal(uv.getY(i),uv.getY(rows+i));
  const distance=new T.Vector3().fromBufferAttribute(position,i).distanceTo(new T.Vector3().fromBufferAttribute(position,i-1));
  assert.ok(Math.abs((uv.getY(i)-uv.getY(i-1))*.32-distance)<1e-6);
 }
});
