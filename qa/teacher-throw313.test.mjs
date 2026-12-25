import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,PerspectiveCamera,Vector3} from '../dist/vendor/three.module.js';
import {frameCarry,stageCarry,collarPoint} from '../dist/teacher-hand-pose278.js';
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
  // A short lift, one high turning point, then a continuous open-hand descent.
  for(const [age,x,y] of [[.067,.89,.66],[.10,.85,.395],[.17,.75,.12],[.25,.63,.28],[.33,.55,.51],[.37,.54,.73],[.42,.55,1.22]]){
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

test('the release fans the real fingertips, does not cumulatively twist the knuckles, and leaves bone lengths alone',()=>{
 const {grip,wrist,rest}=rig(),p=new Vector3(),q=new Vector3();
 const tip=f=>wrist.getObjectByName('mixamorigRightHand'+f+'3');
 const width=()=>tip('Index').getWorldPosition(p).distanceTo(tip('Pinky').getWorldPosition(q));
 const initial=width(),lengths=[];
 wrist.traverse(b=>{if(b.isBone)lengths.push([b,b.position.clone()])});
 rest();applyTeacherThrow(frame(.275),grip);
 const spread=width();
 assert.ok(spread>initial*1.22);
 for(let i=0;i<12;i++){
  rest();applyTeacherThrow(frame(.275),grip);
  assert.ok(Math.abs(width()-spread)<1e-6);
 }
 for(const [bone,pos] of lengths)assert.ok(pos.equals(bone.position));
});

test('a steep pickup frames the collar beside the reticle without moving the pupil in the world',()=>{
 const parent=new Group(),pass=new Group(),group=new Group(),neck=new Group(),hand=new Group();
 parent.add(group);group.add(neck);pass.add(hand);
 group.position.set(-.235,.79,-.71);neck.position.y=1.12;
 const camera=new PerspectiveCamera(50,1.6,.02,80);camera.position.y=2.23;
 const before=group.position.clone();
 for(const pitch of [0,.31,.54,.69,1.4,-.7]){
  camera.rotation.x=-pitch;camera.updateMatrixWorld();
  hand.quaternion.identity();
  const view=frameCarry({group,actor:{bones:{Neck:neck}}},hand,new Group(),camera,Math.PI,true);
  const restore=stageCarry(view,pass);
  try{
   const anchor=collarPoint(neck,0).project(camera);
   assert.ok(anchor.x<-.15&&anchor.x>-.58&&Math.abs(anchor.y)<.24);
   assert.ok(anchor.z<1&&anchor.z>0);
  }finally{restore()}
  assert.ok(group.position.equals(before)&&group.parent===parent);
 }
});
