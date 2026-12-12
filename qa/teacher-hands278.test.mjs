import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,PerspectiveCamera,PlaneGeometry,Scene,Vector3} from '../dist/vendor/three.module.js';
import {createRiggedTeacher} from '../dist/imported-actors.js';
import {CARRY_LIFT,alignChalkInView,chalkStroke,collarPoint,createBoardTracker,faceBoard,frameCarry,placeCarriedStudent,createCarryCuff,stageCarry} from '../dist/teacher-hand-pose278.js';
import {loadGeometry} from './gltf-geometry.mjs';

const V=(...a)=>new Vector3(...a);
const at=node=>node.getWorldPosition(V());

test('the installed writing sheet determines reach in both classroom directions and after a map switch',()=>{
 const scene=new Scene(),ink=new MeshBasicMaterial(),measure=createBoardTracker(scene,ink);
 const front=new Mesh(new PlaneGeometry(7.33,2.035),ink),bus=new Mesh(new PlaneGeometry(2.01,.99),ink);
 front.position.set(.55,2.40,-9.875);front.rotation.y=Math.PI;bus.position.set(9.15,2.06,-15.656);
 scene.add(front,bus);bus.visible=false;
 const a=measure('classroom');assert.ok(Math.abs(a.z+9.875)<1e-6);
 assert.equal(a,measure('classroom'));
 bus.visible=true;front.visible=false;
 const b=measure('bus');assert.ok(Math.abs(b.z+15.656)<1e-6);
 assert.ok(Math.abs(b.top-2.555)<1e-5);
 bus.visible=false;assert.equal(measure('dorm'),null);
});

test('a writing stroke touches, lifts and returns with the same tip visible in both cameras',async()=>{
 const actor=createRiggedTeacher(await loadGeometry('teacher-v2.glb'));
 const root=new Group();root.add(actor.group);
 const camera=new PerspectiveCamera(50,1.6,.02,80),pass=new Group(),palm=new Group();
 const prop=new Mesh(new BoxGeometry());prop.position.set(-.032,.093,.075);prop.scale.set(.007,.073,.007);
 pass.add(palm);palm.add(prop);
 const saved=prop.position.clone(),scratch=V();
 for(const yaw of [0,Math.PI]){
  const board={left:-3,right:3,bottom:1.382,top:3.418,z:Math.cos(yaw)*9.875};
  root.position.set(0,.16,Math.cos(yaw)*8.3);faceBoard(root,board,yaw);
  camera.position.set(0,2.39,Math.cos(yaw)*8.3);camera.rotation.set(-.18,yaw+Math.PI,0,'YXZ');camera.updateMatrixWorld();
  let contact=0,lift=0,min=Infinity,max=-Infinity;
  for(let i=0;i<110;i++){
   const time=i/60;
   actor.update(time,{board,phase:'board',speed:0,lookPitch:-.12});
   const tip=actor.chalk.localToWorld(V(0,.055,0)),expected=root.localToWorld(chalkStroke(time,board,.16).tip);
   assert.ok(tip.distanceTo(expected)<.001,'wrist and tip must not drift apart');
   const gap=(board.z-tip.z)*Math.cos(yaw);
   assert.ok(gap>.001&&gap<.035,'tip passed through the sheet or fell short');
   if(gap<.003)contact++;
   if(gap>.022)lift++;
   min=Math.min(min,tip.x);max=Math.max(max,tip.x);
   assert.ok(at(actor.bones.RightHand).y>at(actor.bones.RightForeArm).y+.12);
   actor.getHand('right').getWorldQuaternion(palm.quaternion);
   alignChalkInView(palm,prop,actor.chalk,camera);
   const fp=prop.localToWorld(scratch.set(0,.5,0)).project(camera),world=tip.project(camera);
   assert.ok(Math.hypot(fp.x-world.x,fp.y-world.y)<1e-6);
   assert.ok(prop.position.equals(saved),'the authored prop mount was moved');
  }
  assert.ok(contact>46&&lift>8&&max-min>.16);
 }
 actor.update(2,{phase:'watching',speed:0});assert.equal(actor.chalk.visible,false);
 actor.dispose();
});

test('the left fingers hold the moving collar while the right arm keeps its normal gait',async()=>{
 const model=await loadGeometry('teacher-v2.glb');
 const held=createRiggedTeacher(model),free=createRiggedTeacher(await loadGeometry('teacher-v2.glb'));
 const group=new Group(),neck=new Group();group.add(neck);group.rotation.y=Math.PI;
 placeCarriedStudent(group.position.set(.35,0,.53),0);group.position.y=CARRY_LIFT;
 for(let i=1;i<=150;i++){
  const time=i/60,state={phase:'watching',speed:i>40&&i<110?1.4:0};
  neck.position.set(.017*Math.sin(4*time),1.12,-.03);
  const target=collarPoint(neck,Math.PI);
  free.update(time,state);held.update(time,state);held.gripNeck(target,true);
  for(const bone of ['RightArm','RightForeArm','RightHand']){
   assert.ok(at(free.bones[bone]).distanceTo(at(held.bones[bone]))<.002,bone);
  }
  if(i>25){
   const fingers=held.getHand('left').localToWorld(V(0,.16,-.088));
   assert.ok(fingers.distanceTo(target)<.033,'hand slipped from the collar at frame '+i);
  }
 }
 for(let i=151;i<=220;i++)held.update(i/60,{phase:'watching',speed:0});
 assert.ok(at(held.bones.LeftHand).y<1.15,'let go after release');
 held.dispose();free.dispose();
});

test('the carried student is returned to the world after the teacher hand pass',()=>{
 const parent=new Group(),pass=new Scene(),group=new Group(),neck=new Group(),palm=new Group();
 parent.add(group);group.add(neck);group.position.set(-.235,.79,-.71);neck.position.y=1.12;
 const camera=new PerspectiveCamera(50,1.6,.02,80);camera.position.y=2.23;camera.updateMatrixWorld();
 const before=at(neck);pass.add(palm);
 const view=frameCarry({group,actor:{bones:{Neck:neck}}},palm,new Group(),camera,Math.PI);
 const restore=stageCarry(view,pass);
 try{
  assert.equal(group.parent,pass);
  const collar=collarPoint(neck,0).project(camera);
  assert.ok(collar.x>-.72&&collar.x<-.15&&Math.abs(collar.y)<.48);
 }finally{restore();}
 assert.equal(group.parent,parent);
 assert.ok(at(neck).distanceTo(before)<1e-7);
});

test('the shorter first-person cuff leaves all palm vertices intact and restores both original meshes',async()=>{
 const {scene}=await loadGeometry('teacher-hand-left-v1.glb'),cuff=createCarryCuff(scene);
 const original=new Map();
 scene.traverse(o=>{if(o.isSkinnedMesh)original.set(o,o.geometry);});
 assert.equal(original.size,2);
 cuff.set(true);
 for(const [mesh,geometry] of original){
  const a=geometry.attributes.position,b=mesh.geometry.attributes.position;
  for(let i=0;i<a.count;i++){
   assert.equal(a.getX(i),b.getX(i));assert.equal(a.getZ(i),b.getZ(i));
   if(a.getY(i)>=0)assert.equal(a.getY(i),b.getY(i));
   else assert.ok(b.getY(i)>a.getY(i)&&b.getY(i)<0);
  }
 }
 cuff.set(false);
 for(const [mesh,geometry] of original)assert.equal(mesh.geometry,geometry);
 cuff.dispose();
});
