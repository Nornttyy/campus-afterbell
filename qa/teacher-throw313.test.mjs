import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,PerspectiveCamera,Vector3} from '../dist/vendor/three.module.js';
import {TeacherRound} from '../dist/teacher-rules.js';
import {applyTeacherThrow} from '../dist/teacher-throw313.js';
import {createRiggedPalm} from '../dist/student-assets.js';
import {loadGeometry} from './gltf-geometry.mjs';

const right=await loadGeometry('teacher-hand-right-v1.glb');
function rig(pitch=0,aspect=1.6){
 const camera=new PerspectiveCamera(50,aspect,.02,50),root=new Group(),arm=new Group();
 const grip=createRiggedPalm(right,1,1.38,'teacher');
 const wrist=grip.group;
 wrist.scale.multiplyScalar(wrist.userData.firstPersonScale);
 root.add(arm);arm.add(wrist);root.userData.viewCamera=camera;
 camera.position.set(3,2.3,5);camera.rotation.set(-pitch,1.4,0,'YXZ');camera.updateMatrixWorld();
 root.position.copy(camera.position);root.rotation.y=1.4;
 const rest=()=>{
  wrist.position.set(.231,-1.11,-.064);wrist.rotation.set(-1.26,1.52,-1.57);
  grip.setCurl(.25);grip.setFingerCurl('Index',.61);
  root.updateMatrixWorld();
 };
 const project=()=>{
  const p=wrist.localToWorld(new Vector3(-.01,.098,-.015)).project(camera);
  return [(p.x+1)/2,(1-p.y)/2];
 };
 rest();
 return {grip,wrist,rest,project};
}
const frame=(throwAge,attackAge=null)=>({player:{},teacher:{attackKind:'eraser',attackAge},throwAge});

test('right palm rises clear of the reticle, sweeps in and exits downwards as the teacher aims',()=>{
 for(const [pitch,aspect] of [[0,1.6],[1.26,2],[-.8,.92]]){
  const {grip,rest,project}=rig(pitch,aspect);
  for(const [age,x,y] of [[.08,.78,.36],[.17,.66,.26],[.25,.61,.39],[.33,.57,.84]]){
   rest();
   const cast=applyTeacherThrow(frame(age),grip);
   assert.equal(cast.held,false);
   const [u,v]=project();
   assert.ok(Math.abs(u-x)<.036&&Math.abs(v-y)<.045,[pitch,age,u,v].join(' '));
  }
 }
});

test('chalk is already airborne on click, only the eraser stays in the grip during windup',()=>{
 const {grip,rest}=rig();
 const r=new TeacherRound();r.start();
 assert.ok(r.throwChalk());
 assert.equal(applyTeacherThrow(r.snapshot(),grip).held,false);
 assert.ok(r.teacherSkill());
 const prop=r.chalks.find(c=>c.kind==='eraser');
 assert.ok(prop.windup>0);
 for(const dt of [0,.08,.079,.002,.16]){
  r._sessionElapsed+=dt;r._advanceChalk(dt);rest();
  const cast=applyTeacherThrow(r.snapshot(),grip);
  assert.equal(cast.kind,'eraser');
  assert.equal(cast.held,prop.windup>0);
 }
});

test('interrupting a follow-through starts the eraser from that same wrist, then restores the running pose',()=>{
 const {grip,wrist,rest}=rig();
 const initial=wrist.position.clone(),rotation=wrist.quaternion.clone(),bones=[];
 wrist.traverse(o=>{if(o.isBone)bones.push([o,o.quaternion.clone(),o.position.clone()]);});
 applyTeacherThrow(frame(.17),grip);
 const raised=wrist.position.clone(),turn=wrist.quaternion.clone();
 rest();
 assert.equal(applyTeacherThrow(frame(.17,0),grip).kind,'eraser');
 assert.ok(wrist.position.distanceTo(raised)<1e-6&&wrist.quaternion.angleTo(turn)<1e-5);
 rest();
 assert.equal(applyTeacherThrow(frame(.66,.49),grip).held,false);
 assert.ok(initial.equals(wrist.position)&&rotation.equals(wrist.quaternion));
 for(const [o,q,p] of bones)assert.ok(p.equals(o.position)&&q.equals(o.quaternion));
});

test('writing, carrying, stun, workshop and inactive snapshots leave both pose and props to their existing paths',()=>{
 const {grip,wrist}=rig(),position=wrist.position.clone(),rotation=wrist.quaternion.clone();
 for(const state of [frame(null),frame(.61,.52),{...frame(.12),workshop:{}},
    {...frame(.12),teacher:{carriedId:0}},{...frame(.12),teacher:{writing:true}},
    {...frame(.12),player:{stunLeft:.1}},{...frame(.12),player:{captivity:'stunned'}}]){
  assert.equal(applyTeacherThrow(state,grip),null);
  assert.ok(position.equals(wrist.position)&&rotation.equals(wrist.quaternion));
 }
});
