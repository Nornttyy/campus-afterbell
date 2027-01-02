import test from 'node:test';
import assert from 'node:assert/strict';
import {LECTURE_PIER_DEPTH,classroomFittings} from '../dist/school-fixtures463.js';
import {CLASSROOM,teachingRoomHeight,createSeatLayout,deskReach} from '../dist/classroom-layout.js';
import {surveillanceMounts,mountFloor} from '../dist/surveillance54.js';
import {applyDayMapLighting,DAY_STONE_SCALE} from '../dist/room-lighting58.js';
import * as T from '../dist/vendor/three.module.js';
import {createBusRoom} from '../dist/bus-room86.js';
import {createDormRoom} from '../dist/dorm-room70.js';
import {BUS_SEATS,coachPanelPose} from '../dist/bus-layout86.js';
import {dormCabinetDoorPose} from '../dist/dorm-layout70.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {loadGeometry} from './gltf-geometry.mjs';
import {FURNITURE_SOURCES67,loadFurniture67} from '../dist/furniture-assets67.js?v=campus-99';
import {applyClassShape} from '../dist/model-delivery93.js';
import fs from 'node:fs';
import {deskDrawerInset,DESK_DRAWER_TRAVEL} from '../dist/drawer-hand-target58.js';
import {finishSchoolFurniture} from '../dist/school-furniture91.js';
const bounds=o=>{o.updateWorldMatrix(true,false);return new T.Box3().setFromObject(o,true)};
const parts=(g,exclude=null)=>{
 const a=[];function walk(o){if(o===exclude)return;if(o.isMesh)a.push(o);for(const q of o.children)walk(q)}
 walk(g);return a;
};
const name=o=>[o.name||o.parent?.name,o.material?.name||o.material?.color?.getHexString(),o.geometry.type.slice(0,3)].join(':');
// Flag contact only when a triangle actually penetrates the other local
// box. World bounds alone are especially misleading for a folding panel.
function inBox(mesh,solid){
 const g=mesh.geometry,{position}=g.attributes;
 const m=new T.Matrix4().copy(solid.matrixWorld).invert().multiply(mesh.matrixWorld);
 if(!solid.geometry.boundingBox)solid.geometry.computeBoundingBox();
 const box=solid.geometry.boundingBox.clone().expandByScalar(-.00006);
 const a=new T.Triangle();
 const at=(v,i)=>v.fromBufferAttribute(position,g.index?g.index.getX(i):i).applyMatrix4(m);
 for(let i=0;i<(g.index?.count??position.count);i+=3){
  at(a.a,i);at(a.b,i+1);at(a.c,i+2);
  if(box.intersectsTriangle(a))return true;
 }
 return false;
}
const mm=.00009;
function scope(mover,wall,step,key){
 const staticList=wall.map(o=>[o,bounds(o)]);
 for(const o of mover){
  const b=bounds(o);
  for(const [p,c]of staticList){
   const d=b.clone().intersect(c);
   if(d.isEmpty()||d.getSize(new T.Vector3()).toArray().some(x=>x<mm))continue;
   const a=inBox(p,o),b2=inBox(o,p);
   if(a&&b2||a&&o.geometry.type==='BoxGeometry'||b2&&p.geometry.type==='BoxGeometry')
    assert.fail(key+' at sample '+step+': '+name(o)+' overlaps '+name(p));
  }
 }
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00003,a+' vs '+b);
function noImageLoads(t){
 t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture());
}
test('folding coach trays and dorm cabinet doors clear the rails over the full stroke',t=>{
 noImageLoads(t);
 const bench=new T.Group(),h=hotpotHelpers(bench);
 t.after(h.dispose);
 const bus=createBusRoom({...h,scene:bench,stationDoorModel:new T.Group(),bakeStatic:()=>{}});
 t.after(()=>bus.dispose());
 bus.setActive(true);bench.updateMatrixWorld(true);
 let count=0;
 for(const s of BUS_SEATS){
  const r=bus.cabinets.get(s.id);
  if(!['bus-table','bus-seat'].includes(s.surface))continue;
  count++;
  const body=parts(r.target,r.drawer);
  assert.ok(body.length&&parts(r.drawer).length);
  for(let i=0;i<=40;i++){
   if(r.foodAnchors){const {y,z}=coachPanelPose(i/40);r.drawer.position.set(0,y,z);}
   else r.drawer.rotation.x=-i/40*Math.PI*.49;
   scope(parts(r.drawer),body,i,s.surface+' '+s.id);
  }
 }
 assert.equal(count,38);
 const dorm=createDormRoom(h);dorm.group.visible=true;dorm.group.updateMatrixWorld(true);
 t.after(()=>dorm.dispose());
 assert.equal(dorm.cabinets.size,32);
 for(const [id,r]of dorm.cabinets){
  const body=parts(r.group);
  assert.ok(body.length&&parts(r.door).length);
  for(let i=0;i<=18;i++){
   r.door.position.y=dormCabinetDoorPose(id,i/18).y;
   scope(parts(r.door),body,i,'dorm '+id);
  }
 }
});

test('office desk pans fit the production geometry through 52 cm of travel',async t=>{
 noImageLoads(t);
 const data=fs.readFileSync(new URL('../dist/assets/models/class-shapes103.bin',import.meta.url));
 const offset=data.readUInt32LE(0),defs=JSON.parse(data.toString('utf8',4,offset));
 const key='office-desk';
 const report=await loadFurniture67({sources:{[key]:FURNITURE_SOURCES67[key]},loader:{loadAsync:async url=>{
  const file=new URL(url).pathname.split('/').pop(),m=await loadGeometry(file);
  const shape=defs[file.slice(0,-4)];assert.ok(shape);
  applyClassShape(m,shape,new Uint16Array(data.buffer,data.byteOffset+offset,(data.length-offset)/2));
  return m;
 }}});
 assert.equal(report[0].ok,true,report[0].error);
 const {campus,scene,dispose}=campusScene();t.after(dispose);
 campus.setMap('classroom');scene.updateMatrixWorld(true);
 assert.equal(campus.officeDrawers.size,3);
 for(const [id,o] of campus.officeDrawers){
  const body=parts(o.parent,o);
  assert.ok(body.length&&parts(o).length);
  for(let i=0;i<=26;i++){
   o.position.z=-.08-i*.02;
   scope(parts(o),body,i,'office '+id);
  }
 }
});

test('both the short and full reach school desk pans clear their frames and chair legs',async t=>{
 noImageLoads(t);
 const file='desk-v2.glb',gl=await loadGeometry(file),drawer=gl.scene.getObjectByName('DeskDrawer');
 // loadGeometry drops textures. Restore the real primitive names used by the finisher.
 const raw=fs.readFileSync(new URL('../dist/assets/models/'+file,import.meta.url));
 const g=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
 const {mesh}=g.nodes.find(o=>o.name==='DeskDrawer');
 const names=g.meshes[mesh].primitives.map(p=>g.materials[p.material]?.name);
 assert.equal(names.length,parts(drawer).length);
 parts(drawer).forEach((p,i)=>p.material=new T.MeshBasicMaterial({name:names[i]}));
 const table=finishSchoolFurniture({name:'desk'},drawer,{name:'chair'},null);
 const seats=new Map();
 for(const map of ['classroom','tiered','cleanup','exam','cafeteria'])
  for(const s of createSeatLayout(73,null,map))seats.set(deskReach(s),s);
 assert.ok(seats.size>1);
 for(const [reach,seat] of seats){
  table.chair.position.set(0,0,-reach);
  const fixed=[...parts(table.body),...parts(table.chair)];
  for(let i=0;i<=40;i++){
   drawer.position.z=deskDrawerInset(seat)-DESK_DRAWER_TRAVEL*i/40;
   scope(parts(drawer),fixed,i,'desk '+reach);
  }
 }
});

test('the finish and fixtures share their wall plane when moving to and from stepped rooms',t=>{
 const {scene,campus,dispose}=campusScene();t.after(dispose);
 const pier=scene.getObjectByName('lecture-bell-pier'),skirt=scene.getObjectByName('lecture-pier-skirt');
 const buttons=scene.getObjectByName('classroom-switch-control-cluster');
 for(const map of ['classroom','tiered','computer','tiered','classroom']){
  campus.setMap(map);scene.updateMatrixWorld(true);
  const face=CLASSROOM.maxX-(map==='tiered'?LECTURE_PIER_DEPTH:0);
  near(bounds(buttons).max.x,face-.001);
  if(map==='tiered'){
   const wall=bounds(pier);near(wall.min.x,face);
   near(wall.min.y,bounds(skirt).max.y);near(wall.max.y,teachingRoomHeight(map));
  }
 }
});

test('wall trim clears both rotating camera heads even under the lower ceilings',async t=>{
 const {campus,scene,dispose}=campusScene();t.after(dispose);
 const {scene:glb}=await loadGeometry('surveillance-camera271.glb');
 const head=glb.getObjectByName('CameraHead');head.updateWorldMatrix(true,true);
 // At any downward pitch the rear sweep cannot exceed the radius of
 // the rear half of this mesh. The lens is always in the inward sector.
 let radius=0;
 for(const o of parts(head)){
  const p=o.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
   assert.ok(v.y>-.0001);
   radius=Math.max(radius,Math.hypot(v.x,Math.min(v.z,0)));
  }
 }
 assert.ok(radius>.13);
 for(const map of ['computer','cleanup','hotpot','cafeteria','night']){
  campus.setMap(map);scene.updateMatrixWorld(true);
  const runs=[];
  scene.traverseVisible(o=>{if(o.name==='classroom-green-cornice'&&bounds(o).getSize(new T.Vector3()).z>12)runs.push(o);});
  assert.equal(runs.length,2,map);
  for(const m of surveillanceMounts(map)){
   const axis=new T.Vector3(m.x,0,m.z);
   const wall=runs.find(o=>Math.abs(bounds(o).getCenter(new T.Vector3()).x-m.x)<.5);
   const g=wall.geometry,p=g.attributes.position;
   assert.ok(bounds(wall).min.y<mountFloor(m,map)+m.y+.12);
   const point=i=>new T.Vector3().fromBufferAttribute(p,g.index?g.index.getX(i):i).applyMatrix4(wall.matrixWorld).setY(0);
   let clearance=Infinity;
   for(let i=0;i<(g.index?.count??p.count);i+=3){
    const a=point(i),b=point(i+1),c=point(i+2);
    for(const [u,v]of [[a,b],[b,c],[c,a]])if(u.distanceToSquared(v)>1e-12){
     const near=new T.Line3(u,v).closestPointToPoint(axis,true,new T.Vector3());
     clearance=Math.min(clearance,near.distanceTo(axis));
    }
   }
   assert.ok(clearance>radius+.004,map+' '+m.id+' '+(clearance-radius));
  }
 }
});

test('ceiling sockets, double tubes, vents and rods meet their supports across ceiling heights',t=>{
 const {campus,scene,dispose}=campusScene();t.after(dispose);
 const h=hotpotHelpers(scene);t.after(h.dispose);
 const mesh=(g,m,p,s,q,parent)=>{
  const o=new T.Mesh(g,m);o.position.set(...p);o.scale.set(...s);
  if(q)o.rotation.set(...q);parent.add(o);return o;
 };
 const {tubeBank,hangers,rodLength}=classroomFittings({
  ...h,campus,mesh,assets:h.sharedGeometries,
  cylinder:(m,p,s,q,parent)=>mesh(new T.CylinderGeometry(1,1,1,8),m,p,s,q,parent)
 });
 campus.ceilingRig.add(tubeBank,hangers);
 assert.equal(tubeBank.children.length,6);
 assert.equal(hangers.children.length,12);
 for(const map of ['computer','tiered','hotpot','classroom','night']){
  campus.setMap(map);
  const drop=map==='classroom'?campus.ceilingRig.position.y:0;
  tubeBank.position.y=-drop;hangers.scale.y=1+drop/rodLength;
  scene.updateMatrixWorld(true);
  const roof=teachingRoomHeight(map);
  near(bounds(hangers).min.y,bounds(tubeBank).max.y);
  near(bounds(hangers).max.y,roof-.03);
  const units=campus.ceilingRig.children.filter(o=>o.name==='recessed-ceiling-cassette');
  assert.equal(units.length,4);
  for(const q of units)near(bounds(q).max.y,roof);
  for(const unit of tubeBank.children){
   const tubes=unit.children.filter(o=>o.name==='classroom-tube');
   assert.equal(tubes.length,2);
   for(const tube of tubes){
    const sockets=unit.children.filter(o=>o.name==='lamp-socket'&&o.position.x===tube.position.x);
    assert.equal(sockets.length,2);
    near(bounds(sockets[0]).max.z,bounds(tube).min.z);
    near(bounds(sockets[1]).min.z,bounds(tube).max.z);
   }
  }
 }
});

test('ordinary teaching floors share plaster white point, stone scale and exposure without overwriting dusk',t=>{
 const rig={ambient:new T.HemisphereLight(),sun:new T.DirectionalLight(),fill:new T.DirectionalLight(),
  teachingFill:new T.DirectionalLight(),ceilingMaterial:new T.MeshStandardMaterial()};
 const day=applyDayMapLighting('classroom',rig);
 const dusk=applyDayMapLighting('cleanup',rig);
 assert.notEqual(dusk.sunColor,day.sunColor);
 assert.ok(dusk.exposure<day.exposure);
 for(const map of ['computer','tiered','exam','hotpot','cafeteria','classroom']){
  const p=applyDayMapLighting(map,rig);
  assert.equal(p.exposure,day.exposure,map);
  assert.equal(p.sky,day.sky,map);
  assert.equal(rig.sun.color.getHexString(),p.sunColor.slice(1));
 }
 const {campus,dispose}=campusScene();t.after(dispose);
 const mat=new T.MeshStandardMaterial();
 t.after(()=>mat.dispose());
 campus.daylight.bind(mat,'floor');
 const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
 mat.onBeforeCompile(shader);
 assert.ok(shader.fragmentShader.includes('campusDay88 ? '+DAY_STONE_SCALE+' : 1.'));
});
