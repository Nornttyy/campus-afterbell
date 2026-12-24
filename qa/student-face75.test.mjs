import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createStudentFaceShape} from '../dist/student-face-shape75.js';
import {createRiggedStudent} from '../dist/student-assets.js';
import {SOURCE_STUDENTS as STUDENT_ASSETS} from './source-students40.mjs';
import {loadGeometry} from './gltf-geometry.mjs';
import {fittedStudent} from './fitted-student199.mjs';
import {STUDENT_EYE_REGIONS,eyeSurfaceWeight} from '../dist/student-eyes56.js';

test('the glasses student has one continuous cheek surface below the spectacle bridge',async()=>{
 const gltf=await loadGeometry(STUDENT_ASSETS.glasses.file+'.glb');
 gltf.scene.updateMatrixWorld(true);
 const regions=[];
 gltf.scene.traverse(m=>{if(m.isSkinnedMesh)regions.push([m,m.geometry.attributes.position]);});
 const sculpt=createStudentFaceShape(gltf.scene,{variant:'glasses'});
 const before=new T.Vector3(),after=new T.Vector3();let samples=0;
 for(const [m,source] of regions)for(let i=0;i<source.count;i++){
  before.fromBufferAttribute(source,i).applyMatrix4(m.matrixWorld);
  if(Math.abs(before.x)>.030||before.y<1.341||before.y>1.374||before.z<.283)continue;
  after.fromBufferAttribute(m.geometry.attributes.position,i).applyMatrix4(m.matrixWorld);
  const cheek=.269-.145*(before.y-1.346)-.68*before.x**2;
  assert.ok(Math.abs(after.z-cheek)<.0005,'the original nose tip still breaks the cheek profile');
  samples++;
 }
 assert.ok(samples>5);sculpt.dispose();
});

test('the classroom faces taper towards the chin while the bob and collar keep their shape',async()=>{
 const mouthHeights={boy:1.289,glasses:1.264,girl:1.294,ponytail:1.255};
 for(const [variant,mouth] of Object.entries(mouthHeights)){
  const asset=await fittedStudent(STUDENT_ASSETS[variant].file,variant);
  asset.scene.updateMatrixWorld(true);
  const mesh=asset.scene.getObjectByProperty('isSkinnedMesh',true),source=mesh.geometry;
  const sculpt=createStudentFaceShape(asset.scene,{variant});
  try{
   const from=new T.Vector3(),to=new T.Vector3(),[hairStart,hairEnd]=source.userData.bobVertexRange??[0,0];
   let chinDrop=0,chinCount=0,cheekSpread=0,cheekCount=0;
   for(let i=0;i<source.attributes.position.count;i++){
    from.fromBufferAttribute(source.attributes.position,i).applyMatrix4(mesh.matrixWorld);
    to.fromBufferAttribute(mesh.geometry.attributes.position,i).applyMatrix4(mesh.matrixWorld);
    if((i>=hairStart&&i<hairEnd)||from.y<1.135){
     assert.ok(from.equals(to),variant+' changed outside the face');
     continue;
    }
    const x=Math.abs(from.x);
    if(x<.057&&from.z>.131&&from.y>mouth-.092&&from.y<mouth-.026){
     chinDrop+=from.y-to.y;chinCount++;
    }
    if(x>.128&&x<.194&&from.z>.118&&Math.abs(from.y-mouth)<.026){
     cheekSpread+=Math.abs(to.x)-x;cheekCount++;
    }
   }
   assert.ok(chinCount>5&&cheekCount>3,variant+' is missing the sampled jaw');
   assert.ok(chinDrop/chinCount>.008,variant+' has lost the curve below the mouth');
   const spread=cheekSpread/cheekCount;
   assert.ok(spread<.020,variant+' has flared lower cheeks');
   if(variant==='glasses')assert.ok(spread>0,'retain the fuller jaw below the lenses');
   if(variant==='girl'||variant==='ponytail')assert.ok(spread<0,'the cheeks should draw inward');
  }finally{sculpt.dispose();}
 }
});

for(const [variant,{file}]of Object.entries(STUDENT_ASSETS)){
 test(`${variant}: local facial sculpt preserves originals, eye surfaces, rig, UVs, hands and topology`,async()=>{
  const gltf=await loadGeometry(file+'.glb'),originals=new Map();gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(m=>{if(m.isSkinnedMesh)originals.set(m,{geometry:m.geometry,bytes:m.geometry.attributes.position.array.slice(),matrix:m.matrixWorld.clone()});});
  const edit=createStudentFaceShape(gltf.scene,{variant});
  assert.ok(edit.diagnostics().changedVertices>30);assert.ok(edit.diagnostics().maxDisplacement<.04);
  for(const [mesh,s]of originals){
   assert.deepEqual(s.geometry.attributes.position.array,s.bytes,'source model was edited');
   assert.deepEqual(mesh.geometry.index.array,s.geometry.index.array,'sculpt changed topology');
   for(const [name,a]of Object.entries(s.geometry.attributes))if(!['position','normal'].includes(name))assert.deepEqual(mesh.geometry.attributes[name].array,a.array,`lost ${name}`);
   const p=s.geometry.attributes.position,q=mesh.geometry.attributes.position,v=new T.Vector3(),w=new T.Vector3();
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(s.matrix);w.fromBufferAttribute(q,i).applyMatrix4(s.matrix);
    assert.ok(w.toArray().every(Number.isFinite));
    const delta=v.distanceTo(w);
    const belowBridge=variant==='glasses'&&Math.abs(v.x)<.045&&v.y<1.414&&v.z>.235;
    if(v.y<1.135||(v.y>1.385&&!belowBridge)||v.z<.045||Math.abs(v.x)>.27)assert.ok(delta<1e-9,'sculpt escaped lower face');
    if(STUDENT_EYE_REGIONS[variant]?.some(r=>eyeSurfaceWeight(v,r)>.01))assert.ok(delta<1e-7,'eye white/pupil was distorted');
    if(delta>1e-7)assert.ok(delta<.04,'unexpected facial displacement');
   }
  }
  edit.dispose();edit.dispose();for(const [mesh,s]of originals)assert.equal(mesh.geometry,s.geometry,'dispose did not restore original');
 });
 test(`${variant}: face revision cannot change the authored bone motion or palm contact`,async()=>{
  const old=createRiggedStudent(await loadGeometry(file+'.glb'),{variant,referenceShape:false,seed:3}),next=createRiggedStudent(await loadGeometry(file+'.glb'),{variant,referenceShape:true,seed:3});
  let time=0;
  for(const pose of ['resting','writing','reading','computer','snack','crawling']){
   for(const a of [old,next]){a.setMood(pose==='crawling'?'resting':pose);a.setMotion({seated:!['resting','crawling'].includes(pose),crawling:pose==='crawling',speed:0,lookYaw:.25,lookPitch:.13});}
   for(let i=0;i<65;i++){time+=1/60;old.update(time);next.update(time);}
   for(const [name,b]of Object.entries(old.bones)){const n=next.bones[name];assert.ok(b.position.distanceTo(n.position)<1e-10,`${pose} ${name} moved`);assert.deepEqual(b.quaternion.toArray(),n.quaternion.toArray(),`${pose} ${name} rotated`);}
  }
  old.dispose();next.dispose();
 });
}
