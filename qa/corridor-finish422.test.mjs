import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {CORRIDOR,DOORS,LIFT,OFFICE,ALCOVE_ENTRY} from '../dist/classroom-layout.js';
import {BUS} from '../dist/bus-layout86.js';
import {createBusRoom} from '../dist/bus-room86.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' differs from '+b);
const bounds=o=>new T.Box3().setFromObject(o);
const covers=(boxes,x,y,z)=>boxes.some(b=>b.containsPoint(new T.Vector3(x,y,z)));
function loadHall(t){
 const {scene,campus,dispose}=campusScene();
 t.after(dispose);
 const show=map=>{campus.setMap(map);scene.updateMatrixWorld(true);};
 return {scene,campus,show};
}

test('sports corridor has the same green, timber and base profile through every corner and below the low window',t=>{
 const {campus,show}=loadHall(t);
 show('playground');
 const {minX,maxX,minZ,maxZ}=CORRIDOR;
 for(const [kind,bottom,height,depth] of [
  ['dado',0,.923,.056],['cap',.871,.104,.106],['foot',0,.134,.070],['rim',.134,.012,.074]
 ]){
  const parts=campus.landing1.children.filter(m=>m.name.startsWith('landing-')&&m.name.endsWith('-'+kind));
  assert.equal(parts.length,8,kind);
  const boxes=parts.map(bounds);
  const y=bottom+height/2;
  for(const b of boxes){
   close(b.min.y,bottom);close(b.max.y,bottom+height);
   close(Math.min(b.max.x-b.min.x,b.max.z-b.min.z),depth);
  }
  for(const z of [-11,-9.6,-6,0,5.7,8.6,11,13.7]){
   for(const x of [minX+.01,maxX-.01])assert.ok(covers(boxes,x,y,z),[kind,x,z].join(' '));
  }
  for(const z of [minZ+.01,maxZ-.01]){
   for(const x of [minX+.01,minX+.24,maxX-.24,maxX-.01])assert.ok(covers(boxes,x,y,z));
  }
  for(const d of DOORS)for(const z of [d.minZ,d.center,d.maxZ])assert.ok(!covers(boxes,minX+.01,y,z));
  assert.ok(!covers(boxes,LIFT.x,y,maxZ-.01));
  assert.ok(!covers(boxes,OFFICE.doorX,y,minZ+.01));
  if(kind!=='dado')continue;
  for(const part of parts){
   assert.equal(part.material.map.name,'landing-green377.webp');
   const {position,normal,uv}=part.geometry.attributes;
   const point=new T.Vector3(),center=bounds(part).getCenter(new T.Vector3());
   const side=part.geometry.parameters.width<part.geometry.parameters.depth;
   const direction=Math.sign(side?LIFT.x-center.x:-center.z);
   let count=0;
   for(let i=0;i<uv.count;i++){
    if((side?normal.getX(i):normal.getZ(i))!==direction)continue;
    count++;
    part.localToWorld(point.fromBufferAttribute(position,i));
    close(uv.getX(i)*1.32,point.x+point.z);
    close(uv.getY(i)*1.32,point.y);
   }
   assert.equal(count,4);
  }
 }
});

test('corridor end piers use the same finish as the long wall and never carry it into the office',t=>{
 const {scene,show}=loadHall(t);
 show('hotpot');
 const uniformsOf=name=>{
  const material=scene.getObjectByName(name).material;
  const shader={...T.ShaderLib.standard,uniforms:{}};
  material.onBeforeCompile(shader);
  return shader.uniforms;
 };
 const long=uniformsOf('corridor-solid-outer-wall');
 for(const name of ['office-entry-left-pier','office-entry-right-pier','lift-entry-left-pier']){
  const u=uniformsOf(name),b=bounds(scene.getObjectByName(name));
  assert.strictEqual(u.wallFinishImage,long.wallFinishImage);
  assert.strictEqual(u.wallFinishActive,long.wallFinishActive);
  const limit=u.wallFinishBounds.value;
  if(name.startsWith('office')){
   assert.ok(b.max.z>=limit.y&&b.min.z<limit.y&&limit.y>OFFICE.maxZ);
  }else assert.ok(b.min.z<=limit.w&&b.max.z>limit.w);
 }
 const prints=new Set();
 for(const [map,state] of [['hotpot',1],['cafeteria',1],['toilet',1],['computer',2],['dorm',1],
   ['night',0],['playground',0],['exam',0],['cleanup',0],['tiered',0],['classroom',0],['hotpot',1]]){
  show(map);
  assert.equal(long.wallFinishActive.value,state,map);
  assert.equal(long.washroomFinish.value,map==='toilet');
  assert.equal(scene.getObjectByName('hall-finish-returns').visible,!!state&&map!=='dorm');
  assert.equal(scene.getObjectByName('dorm-finish-returns').visible,map==='dorm');
  assert.equal(scene.getObjectByName('plain-wall-dado-edges').visible,!state);
  if(map==='hotpot'||map==='cafeteria')assert.equal(scene.getObjectByName('end-wall-dado').visible,false);
  if(state===1)prints.add(long.wallFinishImage.value);
 }
 assert.equal(prints.size,4);
});

test('the washroom rail follows the tiled walls without crossing the windows, doors or dark recess',t=>{
 const {scene,show}=loadHall(t);
 show('toilet');
 const caps=scene.getObjectsByProperty('name','washroom-hall-cap').map(bounds);
 const {minX,maxX,minZ,maxZ}=CORRIDOR;
 const y=1.20;
 for(const z of [minZ+.01,maxZ-.01]){
  for(const x of [minX+.25,maxX-.25])assert.ok(covers(caps,x,y,z));
 }
 assert.ok(!covers(caps,OFFICE.doorX,y,minZ+.01));
 assert.ok(!covers(caps,LIFT.x,y,maxZ-.01));
 for(const d of DOORS)assert.ok(!covers(caps,minX+.01,y,d.center));
 const e=ALCOVE_ENTRY;
 assert.ok(covers(caps,minX+.01,y,e.minZ+e.rightWidth-.01));
 assert.ok(!covers(caps,minX+.01,y,e.minZ+e.rightWidth+.01));
 let low=0,raised=0;
 scene.traverseVisible(o=>{
  if(o.name!=='window-plaster-apron')return;
  const {min,max}=bounds(o);
  if(max.x<minX-.001)return;
  const x=min.x<minX?minX+.01:maxX-.01;
  if(x>maxX-.02){
   assert.ok(max.y>1.266);
   assert.ok(covers(caps,x,y,(max.z+min.z)/2));
   raised++;
  }else{
   assert.ok(!covers(caps,x,y,(max.z+min.z)/2));
   low++;
  }
  assert.ok(covers(caps,x,y,min.z-.002));
  assert.ok(covers(caps,x,y,max.z+.002));
 });
 assert.equal(raised,1);assert.equal(low,2);
});

test('the G station meadow has one physical repeat on all four sides and a clear boarding threshold',t=>{
 t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture());
 const scene=new T.Group(),helpers=hotpotHelpers(scene);
 const bus=createBusRoom({...helpers,scene,stationDoorModel:new T.Group(),bakeStatic:()=>{}});
 t.after(()=>{bus.dispose();helpers.dispose();});
 bus.setActive(true);scene.updateMatrixWorld(true);
 const station=scene.getObjectByName('excursion-origin-station');
 const panels=station.getObjectsByProperty('name','station-meadow');
 assert.equal(panels.length,6);
 for(const panel of panels){
  const {uv,position}=panel.geometry.attributes;
  close(panel.geometry.parameters.height,.75);
  close(panel.position.y,.506);
  for(let i=0;i<position.count;i++){
   const v=new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(panel.matrix);
   close(uv.getX(i)*3.60,v.x+v.z);
  }
 }
 const caps=station.getObjectsByProperty('name','station-cap');
 assert.equal(caps.length,6);
 for(const o of [...panels,...caps,...station.getObjectsByProperty('name','station-base')]){
  const b=bounds(o);
  if(b.min.x<7.31)assert.ok(b.max.z<=BUS.stationDoor.minZ||b.min.z>=BUS.stationDoor.maxZ);
  if(b.max.z>BUS.station.maxZ-.2)assert.ok(b.max.x<=BUS.lift.minX||b.min.x>=BUS.lift.maxX);
 }
 const mural=bounds(station.getObjectByName('station-bus-mural'));
 assert.ok(mural.min.y>bounds(caps[0]).max.y&&mural.max.y<3.5);
});
