import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.js';
import {setCharacterNight} from '../dist/character-materials.js';
import {createRiggedPalm,createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';
import {GESTURES,gestureById,LOWER_TIME} from '../dist/gesture-rules436.js';
import {createDeskHands} from '../dist/game-actors.js';
import {createStudentViewPose} from '../dist/student-view279.js';
import {createGestureView} from '../dist/gesture-hands436.js';
import {loadGeometry} from './gltf-geometry.mjs';

const pos=bone=>bone.getWorldPosition(new T.Vector3());
const variants=Object.keys(STUDENT_ASSETS);
const rest=[0,0,0,0];
const event=id=>id?{id,at:0}:null;

async function student(t,variant,source){
 const model=source??await loadGeometry(STUDENT_ASSETS[variant].file+'.glb');
 const actor=createRiggedStudent(model,{variant,seated:false});
 t.after(()=>actor.dispose());
 actor.setMood('resting');
 let time=0;
 function pose(id,age=0,extra={}){
  actor.setMotion({seated:false,speed:0,gesture:event(id),gestureTime:age,...extra});
  actor.update(time+=1/30);
  actor.group.updateMatrixWorld(true);
 }
 function uniforms(night){
  setCharacterNight(actor.group,night,!night);
  const mesh=actor.group.getObjectsByProperty('isSkinnedMesh',true).find(m=>m.userData.cast300===variant);
  const {material}=mesh;
  const {vertexShader,fragmentShader}=T.ShaderLib[material.isMeshLambertMaterial?'lambert':'basic'];
  const shader={uniforms:{},vertexShader,fragmentShader};
  material.onBeforeCompile(shader);
  assert.ok(shader.uniforms.castGestureLook);
  assert.match(shader.vertexShader,/castGestureLook\.xy/);
  assert.match(shader.fragmentShader,/castGestureLook\.z/);
  return shader.uniforms;
 }
 return {actor,pose,uniforms,b:actor.bones};
}

async function viewer(){
 const skins=await Promise.all(['left','right'].map(side=>loadGeometry('student-hand-'+side+'-317.glb')));
 const hands=createDeskHands({createHand:(s,k)=>createRiggedPalm(skins[s<0?0:1],s,k),studentView:createStudentViewPose()});
 const parent=new T.Group();parent.add(hands.group);
 const view=createGestureView(hands),bones={};
 hands.group.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig[:_]?/,'')]=o;});
 let time=0;
 return (id,age,aspect=16/9,pitch=0)=>{
  view.restore();
  hands.update(time+=1/30,{seated:false,carrying:false});
  assert.equal(view.apply(event(id),age,aspect,pitch),true);
  const p={};
  for(const side of ['Left','Right']){
   const hand=side+'Hand';
   p[side]={q:bones[hand].getWorldQuaternion(new T.Quaternion()),wrist:pos(bones[hand])};
   for(const key of ['Index1','Middle1','Index3','Middle3','Thumb3'])p[side][key]=pos(bones[hand+key]);
  }
  return p;
 };
}

test('each student uses the pose clock for the gaze, lids and focus in daylight and at night',async t=>{
 for(const variant of variants){
  const {actor,pose,uniforms}=await student(t,variant);
  const look=uniforms(false).castGestureLook;
  assert.equal(uniforms(true).castGestureLook,look);
  const gaze=()=>look.value.toArray();
  pose();assert.deepEqual(gaze(),rest);
  const expressions=new Set();
  for(const g of GESTURES){
   pose(g.id,.63);
   const held=gaze();
   assert.ok(held.every(Number.isFinite)&&held[2]>0&&held[2]<=1);
   expressions.add(held.join(','));
   pose(null);
   assert.deepEqual(gaze(),rest);
   assert.equal(actor.diagnostics().eyes.fixed,true);
   pose(g.id,.63,{seated:!g.full,speed:0});
   assert.deepEqual(gaze(),held,'late observer '+g.id);
   pose(g.id,g.duration+LOWER_TIME);
   assert.deepEqual(gaze(),rest);
  }
  assert.equal(expressions.size,GESTURES.length);
  pose('defy',.59);assert.ok(look.value.y>8&&look.value.z>.25&&look.value.z<.5);
  pose('cross',.285);assert.ok(look.value.z>.86);
  pose('cross',.45);assert.ok(look.value.z<.15);
  pose('shrug',.50);assert.equal(look.value.z,1);
  pose('shrug',.93);assert.equal(look.value.z,1);
  pose('shrug',gestureById('shrug').duration+LOWER_TIME/2);
  assert.ok(Math.abs(look.value.z-.5)<.001);
 }
});

test('two players sharing an asset can emote independently, with stun and ink retaining priority',async t=>{
 // As in the classroom, each student has its own skeleton. Only the
 // source materials and geometry are shared.
 const [primary,other]=await Promise.all([0,1].map(()=>loadGeometry(STUDENT_ASSETS.boy.file+'.glb')));
 const skins=gltf=>gltf.scene.getObjectsByProperty('isSkinnedMesh',true);
 const shared=skins(primary);
 skins(other).forEach((m,i)=>{m.geometry=shared[i].geometry;m.material=shared[i].material;});
 const a=await student(t,'boy',primary),b=await student(t,'boy',other);
 const one=a.uniforms(false),two=b.uniforms(false);
 assert.notEqual(one.castGestureLook,two.castGestureLook);
 a.pose('shrug',.53);b.pose('defy',.55);
 assert.equal(one.castGestureLook.value.z,1);
 assert.ok(two.castGestureLook.value.y>8);
 a.pose('shrug',.59,{stunLeft:1});
 assert.deepEqual(one.castGestureLook.value.toArray(),rest);
 assert.ok(one.castLids.value>0);
 b.pose('point',.5,{inkLeft:2});
 assert.equal(two.castInk.value,1);
 assert.equal(one.castInk.value,0);
 a.pose();b.pose();assert.deepEqual(two.castGestureLook.value.toArray(),rest);
});

test('double thumbs down alternates gaze and wrist height on the same beat in both views',async t=>{
 const view=await viewer();
 const {b,pose,uniforms}=await student(t,'girl');
 const gaze=uniforms(false).castGestureLook.value;
 for(let i=0;i<6;i++){
  const age=.4+i*5/12,side=i%2?-1:1;
  const {Left,Right}=view('down',age);
  pose('down',age,{speed:1.1});
  assert.ok(side*gaze.x>6);
  assert.ok(side*(pos(b.LeftHand).y-pos(b.RightHand).y)>.085);
  assert.ok(side*(Left.wrist.y-Right.wrist.y)>.09);
  assert.ok(side*(Left.wrist.z-Right.wrist.z)>.08);
  for(const p of [Left,Right]){
   assert.ok(p.Thumb3.y<p.wrist.y-.04);
   assert.ok(p.Middle3.y>p.wrist.y+.03);
  }
 }
});

test('crossed hands have staggered depth, opposite fingertip paths and a curved approach',async()=>{
 const view=await viewer(),g=gestureById('cross');
 for(const aspect of [16/9,4/3,9/16]){
  const entry=view(g.id,g.lead+g.rise*.45,aspect);
  const hold=view(g.id,.57,aspect);
  assert.ok(hold.Right.wrist.z-hold.Left.wrist.z>.09);
  assert.ok(hold.Left.wrist.y-hold.Right.wrist.y>.03);
  assert.ok(hold.Left.Index3.x-hold.Right.Index3.x>.14);
  for(const s of ['Left','Right']){
   assert.ok(entry[s].wrist.y<hold[s].wrist.y-.11);
   assert.ok(entry[s].q.angleTo(hold[s].q)>.29);
  }
  const reverse=view(g.id,g.duration+LOWER_TIME*.55,aspect);
  for(const s of ['Left','Right'])assert.ok(reverse[s].wrist.distanceTo(entry[s].wrist)<1e-5);
 }
});

test('opposing finger sign, pointing and fanning retain their separate hand shapes and paths',async()=>{
 const view=await viewer();
 const {Left,Right}=view('sign',.6);
 assert.ok(Left.wrist.z-Right.wrist.z>.09);
 assert.ok(Left.Index3.y-Left.wrist.y>.07&&Right.wrist.y-Right.Index3.y>.065);
 assert.ok(Right.Middle3.x-Right.wrist.x>.05);
 const point=view('point',.6).Right;
 assert.ok(point.Index3.z<point.Index1.z-.035);
 assert.ok(point.Middle3.y<point.Middle1.y-.035);
 assert.ok(point.Index3.y>point.Middle3.y+.035);
 const a=view('fan',.37),b=view('fan',.47),c=view('fan',.57);
 assert.ok(a.Right.wrist.distanceTo(b.Right.wrist)>.065);
 assert.ok(a.Left.wrist.distanceTo(b.Left.wrist)<.02);
 assert.ok(a.Right.q.angleTo(c.Right.q)<.01);
});

test('sway knees lead each arm swing without lifting either foot',async t=>{
 for(const variant of variants){
  const {b,pose}=await student(t,variant);
  pose();
  const feet=[pos(b.LeftFoot),pos(b.RightFoot)];
  const knee=age=>{
   pose('sway',age);
   const l=pos(b.LeftFoot),r=pos(b.RightFoot);
   assert.ok(l.distanceTo(feet[0])<.03&&r.distanceTo(feet[1])<.03);
   return (pos(b.LeftLeg).x+pos(b.RightLeg).x-l.x-r.x)/2;
  };
  const first=knee(.375),second=knee(.785);
  assert.ok(first<-.075&&second>.075);
  assert.ok(Math.abs(knee(.54))<.055&&Math.abs(knee(.95))<.055);
 }
});

test('dinosaur keeps the torso pitched forward at the foot exchange and lifts the trailing heel behind the knee',async t=>{
 for(const variant of variants){
  const {b,pose}=await student(t,variant);
  for(const age of [.18,.41,.64,.87]){
   pose('rex',age);
   const head=pos(b.Head),chest=pos(b.Spine);
   assert.ok(head.z-chest.z>.19,variant+' stood up during a change of support');
   const foot=age===.18?'Right':age===.64?'Left':null;
   if(foot){
    const knee=pos(b[foot+'Leg']),heel=pos(b[foot+'Foot']);
    assert.ok(heel.y>knee.y+.07&&heel.z<knee.z-.085,variant+' rear kick');
    assert.ok(heel.z<chest.z-.33);
   }
  }
 }
});

test('nose guard stays centred and the other hand sweeps to its outside',async t=>{
 for(const variant of variants){
  const {b,pose}=await student(t,variant);
  for(const age of [.25,.37,.47,.57,.67,.75,.87,1.25]){
   pose('fan',age);
   const left=pos(b.LeftHand),right=pos(b.RightHand);
   const guard=pos(b.LeftHandIndex3),head=pos(b.Head);
   assert.ok(Math.abs(guard.x-head.x)<.087&&guard.y>head.y+.074,variant+' face coverage');
   assert.ok(left.distanceTo(right)>.24,variant+' crossed wrists');
   assert.ok(right.x<left.x-.2);
  }
 }
});
