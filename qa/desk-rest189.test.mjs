import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Quaternion} from '../dist/vendor/three.module.js';
import {createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';
import {createRiggedTeacher} from '../dist/imported-actors.js';
import {createSeatedMusicPose} from '../dist/seated-hands188.js';
import {deskRestSurface} from '../dist/desk-rest189.js';
import {loadGeometry} from './gltf-geometry.mjs';

// Inspect all visibly weighted hand vertices, independently of the contact solver.
function handBounds(actor,side){
 let near=Infinity,low=Infinity,palmLow=Infinity;
 const p=new Vector3();
 actor.group.updateMatrixWorld(true);
 actor.group.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const {skinWeight,skinIndex}=mesh.geometry.attributes;
  for(let i=0;i<skinIndex.count;i++){
   let k=0;
   for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,k))k=j;
   const bone=mesh.skeleton.bones[skinIndex.getComponent(i,k)].name.replace(/^mixamorig[:_]?/,'');
   if(!bone.startsWith(side+'Hand'))continue;
   actor.group.worldToLocal(mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld));
   near=Math.min(near,p.z);low=Math.min(low,p.y);
   if(bone===side+'Hand')palmLow=Math.min(palmLow,p.y);
  }
 });
 return {near,low,palmLow};
}
for(const variant of [...Object.keys(STUDENT_ASSETS),'teacher']){
 test(variant+' seated hand skin rests inside the near edge of the real desk',async()=>{
  const teacher=variant==='teacher';
  const src=await loadGeometry(teacher?'teacher-v2.glb':STUDENT_ASSETS[variant].file+'.glb');
  const forward=new Vector3(0,0,1);
  if(!teacher){
   let head;src.scene.traverse(b=>{if(b.isBone&&b.name.endsWith('Head'))head=b;});
   forward.applyQuaternion(head.getWorldQuaternion(new Quaternion()).invert());
  }
  const actor=teacher?createRiggedTeacher(src):createRiggedStudent(src,{variant});
  actor.group.position.set(-1.3,.64,2.1);actor.group.rotation.y=1.26;
  let time=0;
  for(const map of teacher?['office']:['classroom','computer','office']){
   const surface=deskRestSurface(map,map==='office');
   actor.setMood?.(map==='computer'?'computer-idle':'listening');
   actor.setMotion?.({seated:true,restDesk:surface,lookYaw:.35});
   for(let i=0;i<90;i++)actor.update(time+=1/60,teacher?{seated:true,phase:'watching',restDesk:surface}:1/60);
   assert.ok(Math.abs(actor.deskRestHeight()-surface.top-.64)<1e-5);
   if(!teacher){
    const aim=forward.clone().applyQuaternion(actor.head.getWorldQuaternion(new Quaternion()));
    assert.ok(Math.abs(aim.y)<.002,'resting gaze should be level on every chair');
    assert.ok(Math.abs(Math.atan2(aim.x,aim.z)-1.26-.35)<.005,'head follows the chosen yaw, relative to the chair');
   }
   for(const side of ['Left','Right']){
    const b=handBounds(actor,side),wrist=actor.group.worldToLocal(actor.bones[side+'Hand'].getWorldPosition(new Vector3()));
    const edge=map==='office'?.91-.892/2:map==='computer'?.78-.80/2:.78-.42436;
    assert.ok(wrist.z>edge+.014,variant+' '+map+' wrist hangs behind the desk');
    assert.ok(b.low>surface.top-.003&&b.low<surface.top+.005,variant+' '+map+' '+side+' lowest skin '+b.low);
    assert.ok(b.palmLow<surface.top+(teacher?.024:.075),variant+' '+map+' palm hangs above its fingertips');
   }
  }
  if(!teacher){
   actor.setMotion({restDesk:deskRestSurface('computer'),drawerOpen:true,seated:true});actor.update(time+=1/60,1/60);assert.equal(actor.deskRestHeight(),null);
   actor.setMotion({restDesk:deskRestSurface('computer'),seated:true});actor.setMood('computer');actor.update(time+=1/60,1/60);assert.equal(actor.deskRestHeight(),null);
  }
  actor.dispose();
 });
}
test('seats without a desk retain their own resting pose',()=>{
 for(const map of ['toilet','dorm','playground','pool'])assert.equal(deskRestSurface(map),null);
});

test('seated music leaves both animated arms and grip anchors in place on every rig',async()=>{
 for(const variant of [...Object.keys(STUDENT_ASSETS),'teacher']){
  const teacher=variant==='teacher',src=await loadGeometry(teacher?'teacher-v2.glb':STUDENT_ASSETS[variant].file+'.glb');
  const actor=teacher?createRiggedTeacher(src):createRiggedStudent(src,{variant});
  const music=createSeatedMusicPose(),world=o=>{o.updateWorldMatrix(true,false);return o.matrixWorld.clone();};
  const joints=['Left','Right'].flatMap(side=>['Shoulder','Arm','ForeArm','Hand','HandIndex1'].map(name=>actor.bones[side+name]));
  joints.push(actor.getHand('left'),actor.getHand('right'));
  let time=0;actor.group.position.set(.32,.64,-2.1);actor.group.rotation.y=1.26;
  try{
   for(const mood of teacher?['resting']:['resting','writing','computer','phone']){
    actor.setMood?.(mood);actor.setMotion?.({seated:true,restDesk:deskRestSurface('classroom')});
    for(let frame=0;frame<12;frame++){
     actor.update(time+=1/30,teacher?{seated:true,phase:'watching',restDesk:deskRestSurface('office',true)}:1/30);
     const auto=joints.map(j=>j.matrixAutoUpdate),expected=joints.map(world),head=world(actor.bones.Head),stretch=frame%2===0;
     music.apply(actor,stretch?{width:.975,height:1.15}:{width:1,height:.85});
     const same=(a,b)=>a.elements.every((n,i)=>Math.abs(n-b.elements[i])<1e-6);
     assert.ok(!same(head,world(actor.bones.Head)),variant+' torso should still pulse');
     joints.forEach((j,i)=>assert.ok(same(expected[i],world(j)),variant+' '+mood+' '+j.name));
     music.restore();assert.ok(same(head,world(actor.bones.Head)));
     assert.deepEqual(joints.map(j=>j.matrixAutoUpdate),auto);
    }
   }
  }finally{music.restore();actor.dispose();}
 }
});
