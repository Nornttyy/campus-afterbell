import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../dist/vendor/three.module.js';
import {GLTFLoader} from '../dist/vendor/addons/loaders/GLTFLoader.js';
import {STUDENT_ASSETS,createRiggedStudent} from '../dist/student-assets.js';
import {deskRestSurface} from '../dist/desk-rest189.js';
import {CLASSROOM} from '../dist/classroom-layout.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

test('classroom vision lights leave a solid stile and a solid lower panel on both sides of the leaf',()=>{
 const {campus,dispose}=campusScene();
 try{
  assert.equal(campus.doors.size,2);
  for(const [id,door] of campus.doors){
   const glass=door.getObjectByName('classroom-door-glass');
   assert.ok(glass?.material.transparent);
   const panel=glass.parent;
   const lower=panel.getObjectByName('classroom-door-lower-panel');
   assert.ok(lower?.isMesh);
   assert.equal(panel.getObjectByName('classroom-door-kick-plate'),undefined);
   for(const side of [-1,1]){
    const dir=new T.Vector3(-side,0,0).transformDirection(panel.matrixWorld);
    const hit=(y,z)=>{
     const p=panel.localToWorld(new T.Vector3(side*.4,y,z));
     const h=new T.Raycaster(p,dir,0,.6).intersectObject(panel,true)[0];
     assert.deepEqual(h?.object.userData.campusTarget,{type:'door',id});
     return h.object;
    };
    assert.equal(hit(2.06,.80),glass);
    // The entire lower face hits the same leaf, including the former plate area.
    for(const y of [.12,.44,.75,1.08])for(const z of [.16,.4,.8,1.2,1.38]){
     assert.equal(hit(y,z),lower);
    }
    for(const [y,z] of [[2.06,.24],[2.06,1.35],[1.48,.8],[2.68,.8]]){
     assert.equal(hit(y,z).material.transparent,false);
    }
   }
  }
  for(const door of campus.officeDoors)assert.equal(door.getObjectByName('classroom-door-glass'),undefined);
 }finally{dispose();}
});

test('daylight floor distinguishes rubber tips from the broad overhead obstruction on turned desks',()=>{
 const {campus,dispose}=campusScene();
 try{
  const light=campus.daylight,{width,height,data}=light.seatShade.image;
  const at=(x,z)=>data[Math.floor((x-CLASSROOM.minX)*width/(CLASSROOM.maxX-CLASSROOM.minX))+
    width*Math.floor((z-CLASSROOM.minZ)*height/(CLASSROOM.maxZ-CLASSROOM.minZ))];
  const mat=new T.MeshStandardMaterial();
  light.bind(mat,'floor');
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
  mat.onBeforeCompile(shader);
  mat.dispose();
  for(const yaw of [0,Math.PI/2,Math.PI]){
   const c=Math.cos(yaw),s=Math.sin(yaw);
   light.setSeats([{map:'classroom',deskX:0,deskZ:0,x:-s*.83,z:-c*.83,yaw}]);
   assert.ok(at(0,0)>70 && at(0,0)<165);
   for(const a of [-.563,.563])for(const b of [-.394,.394]){
    const x=c*a+s*b,z=c*b-s*a;
    // Only the high-resolution contact texture should have a peak at the
    // rubber tip. The sky contribution continues to fade toward the aisle.
    const tip=shader.uniforms.footContacts.value.image;
    const i=Math.floor((x-CLASSROOM.minX)*tip.width/(CLASSROOM.maxX-CLASSROOM.minX));
    const j=Math.floor((z-CLASSROOM.minZ)*tip.height/(CLASSROOM.maxZ-CLASSROOM.minZ));
    assert.ok(tip.data[2*(j*tip.width+i)]>at(0,0)+30);
    assert.ok(at(x,z)<at(0,0));
   }
  }
  light.setSeats([]);
  assert.ok(data.every(v=>v===0));
 }finally{dispose();}
});

for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
 test(variant+' rests lower than standing with both palms on the desk and the shins hanging naturally',async()=>{
  const bytes=await readFile(new URL('../dist/assets/models/'+file+'.glb',import.meta.url));
  const source=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const actor=createRiggedStudent(source,{variant,seated:false,seed:0});
  const desk=deskRestSurface('classroom');
  let time=0;
  function sample(seated){
   actor.setMood(seated?'listening':'resting');
   actor.setMotion({seated,restDesk:seated?desk:null,speed:0,restraint:'free',carrying:false});
   for(let frame=0;frame<90;frame++)actor.update(time+=1/60);
   actor.group.updateWorldMatrix(true,true);
   const p=new T.Vector3(),hands=[Infinity,Infinity],soles=[Infinity,Infinity];
   let top=-Infinity;
   actor.group.traverseVisible(m=>{
    if(!m.isSkinnedMesh)return;
    m.skeleton.update();
    const indices=m.geometry.index?new Set(m.geometry.index.array):Array.from({length:m.geometry.attributes.position.count},(_,i)=>i);
    for(const i of indices){
     m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld);
     const side=Number(p.x>0);
     top=Math.max(top,p.y);
     soles[side]=Math.min(soles[side],p.y);
     if(m.name==='Hands')hands[side]=Math.min(hands[side],p.y);
    }
   });
   return {hands,soles,top};
  }
  try{
   const start=sample(false),rest=sample(true),back=sample(false);
   assert.ok(start.top-rest.top>.04 && start.top-rest.top<.10);
   for(const y of rest.hands)assert.ok(y>=desk.top-.001&&y<=desk.top+.005,'palm offset '+(y-desk.top));
   for(const y of rest.soles)assert.ok(y>.065&&y<.127,'shoe clearance '+y);
   assert.ok(Math.abs(start.top-back.top)<.004);
  }finally{actor.dispose();}
 });
}

test('ordinary classroom writing straightens the waist without moving the chair, feet or pen',async()=>{
 for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
  const bytes=await readFile(new URL('../dist/assets/models/'+file+'.glb',import.meta.url));
  const source=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const actor=createRiggedStudent(source,{variant,seated:true,seed:0});
  try{
   actor.group.rotation.y=Math.PI/2;
   const pose=classroomDesk=>{
    actor.setMood('writing');
    actor.setMotion({seated:true,classroomDesk,restDesk:deskRestSurface('classroom'),lookPitch:.38});
    for(let i=0;i<60;i++)actor.update(i/60,1/60);
    actor.group.updateWorldMatrix(true,true);
    const at=name=>actor.group.worldToLocal(actor.bones[name].getWorldPosition(new T.Vector3()));
    return Object.fromEntries(['Hips','Spine','Head','LeftFoot','RightFoot','RightHand'].map(name=>[name,at(name)]));
   };
   const base=pose(false),student=pose(true);
   for(const name of ['Hips','LeftFoot','RightFoot','RightHand'])
    assert.ok(student[name].distanceTo(base[name])<.002,variant+' moved '+name);
   assert.ok(Math.abs(student.Spine.distanceTo(student.Hips)-base.Spine.distanceTo(base.Hips))<.001);
   assert.ok(student.Spine.z>student.Hips.z&&student.Spine.z<student.Hips.z+.02);
   assert.ok(student.Head.y>base.Head.y+.02&&student.Head.z>student.Spine.z);
  }finally{actor.dispose();}
 }
});

test('the neutral standing teacher sees and aims from the centre of the shipping eye geometry',async()=>{
 const {createRiggedTeacher}=await import('../dist/imported-actors.js');
 const {loadGeometry}=await import('./gltf-geometry.mjs');
 const {firstPersonEyeHeight}=await import('../dist/first-person-view.js');
 const {actorEyeHeight}=await import('../dist/classroom-layout.js');
 const actor=createRiggedTeacher(await loadGeometry('teacher-male300.glb'));
 try{
  for(let i=0;i<60;i++)actor.update(i/60,{phase:'watching',speed:0});
  actor.group.updateMatrixWorld(true);
  const eyes=new T.Box3();
  actor.group.traverse(m=>{
   if(m.userData.cast300!=='male')return;
   const {position,uv}=m.geometry.attributes;
   m.skeleton.update();
   for(let i=0;i<position.count;i++)if(uv.getY(i)>.5)eyes.expandByPoint(m.localToWorld(m.getVertexPosition(i,new T.Vector3())));
  });
  const teacher={id:-1,seated:false};
  const y=firstPersonEyeHeight(teacher,'teacher');
  assert.ok(!eyes.isEmpty()&&Math.abs(eyes.getCenter(new T.Vector3()).y-y)<.01);
  assert.equal(actorEyeHeight(teacher,'classroom'),y);
  assert.equal(actorEyeHeight(teacher,'bus'),y);
 }finally{actor.dispose();}
});
