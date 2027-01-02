import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {blocked,moveInRoom,DOORS,CORRIDOR,CEILING_HEIGHT,ceilingVolumes,START_BELL_POSITION as bell} from '../dist/classroom-layout.js';
import {createPlaygroundRoom} from '../dist/playground-room70.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

const wallX=CORRIDOR.minX-.10;
const across=(z,y,side=1)=>new T.Raycaster(new T.Vector3(wallX+side*.85,y,z),new T.Vector3(-side,0,0),0,1.7);
const pose=amount=>Object.fromEntries(DOORS.map(d=>[d.id,{amount,target:amount}]));

test('the field keeps two full school doors, their fixed transoms and both window bays across map swaps',()=>{
 const {campus,scene,dispose}=campusScene();
 try{
  const targets=campus.getTargets().doors;
  let panes;
  for(const map of ['classroom','playground','exam','playground','classroom']){
   campus.setMap(map);
   campus.setDoors({map,frontDoorClosed:true,rearDoorClosed:true,doorMotion:pose(0)});
   scene.updateMatrixWorld(true);
   const visible=[];
   scene.traverseVisible(o=>visible.push(o));
   const meshes=visible.filter(o=>o.isMesh);
   assert.equal(visible.filter(o=>o.name==='indoor-school-door-frames').length,1);
   assert.ok(!visible.some(o=>o.name==='field-gate-leaf'||o.name==='field-gate-surround'));
   if(map!=='exam'){
    const glass=meshes.filter(o=>o.name==='pale-blue-interior-pane').map(o=>new T.Box3().setFromObject(o));
    assert.equal(glass.length,8);
    if(!panes)panes=glass;
    assert.deepEqual(glass,panes);
    for(const z of [-3.81,3.5])for(const side of [-1,1]){
     const pane=across(z,2,side).intersectObjects(meshes,false)[0]?.object;
     assert.equal(pane?.name,'pale-blue-interior-pane');
     assert.equal(pane.material.transparent,true);
    }
   }
   for(const d of DOORS){
    const hinge=campus.doors.get(d.id);
    assert.equal(hinge,targets.find(t=>t.id===d.id).object);
    assert.ok(visible.includes(hinge));
    assert.equal(hinge.scale.y,1);
    const bounds=new T.Box3().setFromObject(hinge);
    assert.ok(Math.abs(bounds.max.y-3.02)<.0001&&Math.abs(bounds.min.y)<.0001);
    assert.ok(Math.abs(bounds.min.z-d.minZ)<.0001&&Math.abs(bounds.max.z-d.maxZ)<.0001);
    const glass=hinge.getObjectByName('classroom-door-glass');
    const size=new T.Box3().setFromObject(glass).getSize(new T.Vector3());
    assert.ok(size.y>size.z);
    for(const side of [-1,1]){
     assert.equal(across(d.center,2.2,side).intersectObjects(meshes,false)[0]?.object,glass);
     assert.equal(glass.userData.campusTarget.id,d.id);
     assert.equal(across(d.center,3.6,side).intersectObjects(meshes,false)[0]?.object.material.transparent,true);
    }
   }
   campus.setDoors({map,doorMotion:pose(1)});
   scene.updateMatrixWorld(true);
   for(const d of DOORS){
    const open=new T.Box3().setFromObject(campus.doors.get(d.id));
    assert.ok(open.min.z>d.maxZ-.10&&open.max.x>8.84);
    for(const height of [1.45,2.2,2.96])assert.equal(across(d.center,height).intersectObjects(meshes,false).length,0);
   }
  }
 }finally{dispose()}
});

test('no low wall or wire covers the field corridor, while the other perimeter spans keep their fence',()=>{
 const field=createPlaygroundRoom({includeBackground:false,includeSky:false});
 try{
  field.group.updateMatrixWorld(true);
  const meshes=[];
  field.group.traverseVisible(o=>{if(o.isMesh)meshes.push(o)});
  const fence=meshes.filter(o=>o.material?.name==='playground-wire');
  for(const z of [-8,-4,0,4,7]){
   assert.equal(across(z,3.15).intersectObjects(fence,false).length,0);
   // Check below the centre print as well as through the four openings.
   assert.equal(across(z,1.2).intersectObjects(meshes,false).length,0);
   if(z!==0)assert.equal(across(z,1.8).intersectObjects(meshes,false).length,0);
  }
  const {minX,maxX,minZ,maxZ}=field.layout.bounds;
  for(const [x,z,dx,dz] of [[minX+1,0,-1,0],[0,minZ+1,0,-1],[0,maxZ-1,0,1],[maxX-1,-21,1,0],[maxX-1,21,1,0]]){
   const ray=new T.Raycaster(new T.Vector3(x,3.15,z),new T.Vector3(dx,0,dz),0,2);
   assert.ok(ray.intersectObjects(fence,false).length,'missing perimeter at '+[x,z]);
  }
 }finally{field.dispose()}
});

const trackPrints=[-16.37,-10.46,-.7,11]; // office, then three solid bays
function fieldWithPrints(t){
 // Keep the actual image URLs but let the test control both load orders.
 const pending=[];
 const loader=t.mock.method(T.TextureLoader.prototype,'load',url=>Object.assign(new T.Texture(),{name:url}));
 const before=['document','Image'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
 try{
  globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})};
  globalThis.Image=class {constructor(){pending.push(this)}};
  const field=createPlaygroundRoom({includeBackground:false,includeSky:false});
  t.after(()=>field.dispose());
  return {field,pending};
 }finally{
  loader.mock.restore();
  for(const [k,desc] of before)if(desc)Object.defineProperty(globalThis,k,desc);else delete globalThis[k];
 }
}

test('from the track, four landscape prints sit on solid wall clear of both doors and window bays',t=>{
 const {campus,scene,dispose}=campusScene();t.after(dispose);
 campus.setMap('playground');
 campus.setDoors({map:'playground',frontDoorClosed:true,rearDoorClosed:true,doorMotion:pose(0)});
 const {field}=fieldWithPrints(t);
 scene.add(field.group);scene.updateMatrixWorld(true);
 const meshes=[];
 scene.traverseVisible(o=>{if(o.isMesh)meshes.push(o)});
 const openings=meshes.filter(o=>o.name==='pale-blue-interior-pane').map(o=>new T.Box3().setFromObject(o));
 openings.push(...Array.from(campus.doors.values(),o=>new T.Box3().setFromObject(o)));
 assert.equal(openings.length,10);
 for(const z of trackPrints){
  const [hit,wall]=across(z,1.9,-1).intersectObjects(meshes,false);
  assert.equal(hit?.object.material.userData.printAspect,3,'missing field-facing poster at '+z);
  assert.match(hit.object.material.map.name,/\/assets\/posters\/.+\.webp$/);
  assert.ok(wall&&wall.distance>hit.distance&&wall.distance-hit.distance<.04,'print needs a backing wall at '+z);
  // Prints share a mesh. The struck triangle spans the complete rectangular sheet.
  const {a,b,c}=hit.face;
  const bounds=new T.Box3().setFromPoints([a,b,c].map(i=>hit.object.localToWorld(new T.Vector3().fromBufferAttribute(hit.object.geometry.attributes.position,i))));
  const size=bounds.getSize(new T.Vector3());
  assert.ok(Math.abs(size.z/size.y-3)<.001,'stretched artwork at '+z);
  for(const box of openings)assert.ok(bounds.max.z<box.min.z||bounds.min.z>box.max.z,'poster covers an opening at '+z);
 }
});

test('the office and corridor prints show inline previews but a late preview cannot replace the full artwork',t=>{
 for(const fullFirst of [false,true]){
  const {field,pending}=fieldWithPrints(t);
  field.group.updateMatrixWorld(true);
  const maps=trackPrints.map(z=>across(z,1.9,-1).intersectObject(field.group,true)[0].object.material.map);
  assert.equal(new Set(maps).size,4);
  const full={width:1080,height:360};
  if(fullFirst)for(const map of maps){map.image=full;map.needsUpdate=true}
  const versions=maps.map(m=>m.version);
  for(const image of pending)image.onload();
  for(const [i,map] of maps.entries()){
   if(fullFirst){
    assert.equal(map.image,full,map.name);
    assert.equal(map.version,versions[i],map.name);
   }else{
    assert.ok(pending.includes(map.image),map.name);
    assert.match(map.image.src,/^data:image\/webp;base64,UklGR/);
    assert.ok(map.version>versions[i],map.name);
   }
  }
 }
});

test('the bell opens the field front only, then a pupil can open the rear and walk through either way',()=>{
 const r=new ClassroomRound({map:'playground',seed:73});r.start({gathering:true});
 const ctx=r.layout,body=.20,rear=DOORS.find(d=>d.id==='rear');
 const cross=(z,side)=>moveInRoom({x:wallX+side*1.3,z},-side*2.6,0,body,ctx);
 for(const d of DOORS){
  assert.ok(blocked(wallX,d.center,body,ctx));
  const obstacles=ctx.wallVolumes.filter(b=>b.doorId===d.id);
  assert.ok(obstacles.length&&obstacles.every(b=>b.maxY===3.02));
  assert.equal(r.setSchoolDoor(d.id,false),false);
 }
 Object.assign(r.player,{x:bell.x+1.17,z:bell.z+.35,yaw:Math.atan2(-1.17,-.35)});
 assert.ok(r.startBell());
 for(let i=0;i<18;i++)r.step(.1);
 assert.equal(ctx.doorMotion.front.amount,1);
 assert.equal(ctx.doorMotion.rear.amount,0);
 assert.ok(cross(rear.center,1).x>CORRIDOR.minX);
 Object.assign(r.player,{x:wallX+1.2,z:rear.center,yaw:-Math.PI/2});
 assert.equal(r.setDoorUse(true,false,'rear'),false);
 r.step(28.2);assert.equal(r.stage,'class');
 Object.assign(r.player,{x:wallX+1.2,z:rear.center,yaw:-Math.PI/2});
 assert.ok(r.setDoorUse(true,false,'rear'));
 for(let i=0;i<36;i++)r.step(.1);
 assert.equal(ctx.doorMotion.rear.amount,1);
 for(const d of DOORS)for(const side of [-1,1]){
  assert.ok(Math.abs(cross(d.center,side).x-(wallX-side*1.3))<.001);
 }
 for(const z of [-3.81,3.5])assert.ok(cross(z,1).x>CORRIDOR.minX);
 const ceiling=ceilingVolumes('playground').filter(v=>v.minX<10&&v.maxX>10&&v.minZ<9&&v.maxZ>9);
 assert.equal(ceiling.length,1);
 assert.equal(ceiling[0].minY,CEILING_HEIGHT);
});

test('a rear door swung open during teacher arrival leaves a walkable route through the front',()=>{
 const r=new ClassroomRound({map:'playground',seed:73});
 r.start({gathering:true});
 assert.ok(r.startBell());
 const front=DOORS.find(d=>d.id==='front');
 let crossed=false,arrived=false;
 for(let i=0;i<640;i++){
  if(i===330)assert.ok(r.setSchoolDoor('rear',false));
  const x=r.teacher.x;
  r.step(.1);
  if(x>=wallX&&r.teacher.x<wallX){
   assert.ok(r.teacher.z>front.minZ&&r.teacher.z<front.maxZ);
   assert.equal(r.layout.doorMotion.rear.amount,1);
   crossed=true;
  }
  if(crossed&&r.teacher.intent==='write'){arrived=true;break;}
 }
 assert.ok(crossed&&arrived,'teacher should pass the open rear leaf and reach the board');
});
