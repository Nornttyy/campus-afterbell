import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.js';
import {placeDeskPen,TEXTBOOK,bookSpineHeight} from '../dist/study-book58.js';
import {deskViewFov} from '../dist/view-tuning55.js';
import {createSurfaceContacts} from '../dist/surface-contact281.js';
import {createPageContact} from '../dist/desk-hand-shadows108.js';
import {createDeskHands} from '../dist/game-actors.js';
import {createSeatedHandAlignment} from '../dist/seated-hands188.js';
import {createStudentViewPose} from '../dist/student-view279.js';
import {deskRestSurface} from '../dist/desk-rest189.js';
import {createRiggedStudent,createRiggedPalm,STUDENT_ASSETS} from '../dist/student-assets.js';
import {handSamplingRig} from './whole-palm-geometry54.mjs';
import {loadGeometry} from './gltf-geometry.mjs';
import {fittedStudent} from './fitted-student199.mjs';

const v=(...args)=>new T.Vector3(...args);
test('the pen clears the far page, points to the reader’s left and is reachable on rotated desks',()=>{
 for(const yaw of [0,Math.PI/2,Math.PI,-1.02]){
  const desk=new T.Group(),pen=new T.Group();
  desk.position.set(-2.26,.7,4.18);desk.rotation.y=yaw;
  desk.add(pen);pen.rotation.set(.2,.4,.6,'YXZ');
  pen.add(new T.Mesh(new T.CylinderGeometry(.01,.01,.175,12)));
  placeDeskPen(pen);desk.updateMatrixWorld(true);
  const eye=desk.localToWorld(v(0,1.43,-.78));
  const tip=pen.localToWorld(v(0,-.0875,0));
  const nib=desk.worldToLocal(tip);
  assert.ok(nib.x>.08&&Math.abs(nib.y-.888)<1e-6);
  assert.ok(nib.z+.78>TEXTBOOK.flatSeatDistance+TEXTBOOK.leafHeight+.018&&nib.z<.36);
  const ray=new T.Raycaster(eye,v(0,-Math.sin(.528),Math.cos(.528)).transformDirection(desk.matrixWorld));
  assert.ok(ray.intersectObject(pen,true).some(h=>h.distance<1.3));
 }
});
test('desk framing preserves desktop angles and keeps the two wrists in a portrait frame',()=>{
 for(const aspect of [.44,.462,.62,.80,.89,.90,1,1.6,16/9]){
  const base=aspect<.9?69:56;
  const fov=deskViewFov(base,aspect);
  assert.ok(fov>=base&&fov<=102);
  if(aspect>=.9)assert.equal(fov,base);
  const camera=new T.PerspectiveCamera(fov,aspect,.01,100);
  camera.position.y=1.43;camera.rotation.x=-.528;camera.updateMatrixWorld();
  for(const sign of [-1,1]){
   const p=v(.275*sign,.93,-.406).project(camera);
   assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y))<1,'wrist cropped at '+aspect);
  }
 }
});
test('contact shadows respect height, disappear off the floor and reset on the next frame',()=>{
 const contacts=createSurfaceContacts(2),foot=new T.Group(),toe=new T.Group(),pose=new T.Matrix4();
 const book=new T.Group(),pen=placeDeskPen(new T.Group());
 book.rotation.x=Math.PI/2;book.userData.floorY=.73;book.position.y=.73+bookSpineHeight(book.rotation.x);
 const draw=()=>{
  contacts.begin();contacts.actor({LeftFoot:foot,LeftToeBase:toe},.73,Math.PI);
  contacts.desk(book,pen);contacts.end();
 };
 foot.position.set(-1,.82,1);toe.position.set(-1,.78,1.1);draw();
 assert.equal(contacts.mesh.count,3);
 contacts.mesh.getMatrixAt(0,pose);assert.ok(Math.abs(pose.elements[13]-.735)<1e-6);
 contacts.mesh.getMatrixAt(1,pose);assert.ok(Math.abs(pose.elements[13]-1.606)<1e-6);
 pen.visible=false;draw();assert.equal(contacts.mesh.count,2);
 book.visible=false;toe.position.y=foot.position.y=1.62;draw();
 assert.equal(contacts.mesh.count,0);assert.equal(contacts.mesh.visible,false);
 contacts.mesh.geometry.dispose();contacts.mesh.material.dispose();contacts.mesh.dispose();
});
const palms=await Promise.all(['left','right'].map(s=>loadGeometry('ponytail-hand-'+s+'-v2.glb')));
for(const [variant,{file}]of Object.entries(STUDENT_ASSETS))test(variant+' rests both visible hands on the desk and restores its previous fingers',async t=>{
 const actor=createRiggedStudent(await fittedStudent(file,variant),{variant,seated:true,metric:true});
 const view=createStudentViewPose(),hands=createDeskHands({studentView:view,createHand:(s,k)=>createRiggedPalm(palms[s<0?0:1],s,k)});
 t.after(()=>{actor.dispose();hands.dispose?.();});
 const align=createSeatedHandAlignment(hands),anchor=new T.Group();
 const paper=[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()];
 const update=createPageContact(...paper);
 const shader={fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};
 paper[0].onBeforeCompile(shader);
 const sides=['left','right'];
 const rigs=sides.map((side,i)=>handSamplingRig(hands.getHand(side),{side:i?'Right':'Left',samples:1200}));
 actor.group.position.set(1.4,.46,-3.1);actor.group.rotation.y=.87;
 anchor.add(hands.group);anchor.position.copy(actor.group.position);anchor.position.y+=1.43;
 anchor.rotation.y=actor.group.rotation.y+Math.PI;
 actor.setMood('listening');
 actor.setMotion({seated:true,restDesk:deskRestSurface('classroom')});
 for(let i=0;i<16;i++)actor.update(i/60,1/60);
 actor.group.updateMatrixWorld(true);
 hands.update(1,{seated:true,carrying:false,freeLook:true});anchor.updateMatrixWorld(true);
 const bones=[];hands.group.traverse(o=>{if(o.isBone)bones.push([o,o.quaternion.clone()]);});
 assert.ok(align.apply(actor,null,'left',{view,rest:true}));
 anchor.updateMatrixWorld(true);update(align);
 const u=shader.uniforms;
 assert.ok(u.deskContactOn.value&&u.deskPads.value.every(p=>p.y>1.25));
 for(const [i,side] of sides.entries()){
  const rig=rigs[i],hand=hands.getHand(side);
  const pts=Object.keys(rig.groups).flatMap(k=>rig.points(k)).map(p=>p.applyMatrix4(hand.group.matrixWorld));
  const low=Math.min(...pts.map(p=>p.y));
  assert.ok(Math.abs(low-1.335)<.004,'unsettled '+side+' palm at '+low);
  assert.ok(u.deskPads.value[i*2+1].distanceTo(actor.getHand(side).getWorldPosition(v()))<.055);
 }
 align.restore();update(null);
 assert.ok(!u.deskContactOn.value);
 for(const [joint,before]of bones)assert.ok(joint.quaternion.equals(before));
 for(const p of paper)p.dispose();
});
