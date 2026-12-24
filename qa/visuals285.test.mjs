import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createDeskHandShadows,createPageContact} from '../dist/desk-hand-shadows108.js';
import {TEXTBOOK,bookAngle,bookSpineHeight,writingPageY,setDeskBookReach} from '../dist/study-book58.js';
import {createRiggedStudent} from '../dist/student-assets.js';
import {SOURCE_STUDENTS as STUDENT_ASSETS} from './source-students40.mjs';
import {setCharacterNight} from '../dist/character-materials.js';
import {SHADED_FACE_ALPHA} from '../dist/surface-contact281.js';
import {fittedStudent} from './fitted-student199.mjs';
import {campusScene} from './campus-geometry54-helpers.mjs';

const close=(a,b,tolerance=1e-5)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b);

test('hand shadows sit on both sloping pages at any desk orientation and disappear on pickup',()=>{
 const batch=createDeskHandShadows(1),{mesh}=batch;
 const actor={bones:{}};
 for(const name of ['LeftHandMiddle2','RightHandMiddle2','LeftForeArm','RightForeArm'])actor.bones[name]=new T.Group();
 const top=1.335,book=new T.Group(),matrix=new T.Matrix4(),point=new T.Vector3();
 const {position,pageOrigin}=mesh.geometry.attributes;
 try{
  assert.ok(mesh.isInstancedMesh&&position.count===12);
  for(const yaw of [0,1.2,Math.PI,-Math.PI/2]){
   const seat={deskX:3.7,deskZ:-2.6,yaw};
   const s=Math.sin(yaw),c=Math.cos(yaw);
   book.position.set(seat.deskX-s*TEXTBOOK.deskInset,.46+bookSpineHeight(bookAngle(0)),seat.deskZ-c*TEXTBOOK.deskInset);
   book.rotation.set(bookAngle(0),yaw,0,'YXZ');book.userData.studyReachOffset=0;
   setDeskBookReach(book,false);
   const draw=()=>{batch.begin();batch.add(actor,seat,top,book);batch.end();};
   book.visible=true;draw();mesh.getMatrixAt(0,matrix);
   assert.equal(mesh.count,1);assert.equal(pageOrigin.getY(0),1);
   for(let i=4;i<position.count;i++){
    point.fromBufferAttribute(position,i);
    const x=point.x;
    close(top+point.y,writingPageY(x)+.46);
    point.z+=pageOrigin.getX(0);point.applyMatrix4(matrix);
    const dx=point.x-book.position.x,dz=point.z-book.position.z;
    close(dx*c-dz*s,x);
    close(dx*s+dz*c,position.getZ(i));
    close(point.y,writingPageY(x)+.46+.0008);
   }
   book.visible=false;draw();assert.equal(pageOrigin.getY(0),0);
   book.visible=true;book.rotation.x=bookAngle(.05);draw();assert.equal(pageOrigin.getY(0),0);
   book.rotation.x=bookAngle(1);draw();assert.equal(pageOrigin.getY(0),0);
   batch.begin();batch.end();assert.equal(mesh.count,0);assert.equal(mesh.visible,false);
  }
 }finally{mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();}
});

test('each page gets a different binding edge but shares the seated player contact positions',()=>{
 const left=new T.MeshStandardMaterial(),right=new T.MeshStandardMaterial();
 try{
  createPageContact(left,right);
  const shaders=[left,right].map(material=>{
   const s={fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};
   material.onBeforeCompile(s);return s;
  });
  assert.notEqual(left.customProgramCacheKey(),right.customProgramCacheKey());
  assert.match(shaders[0].fragmentShader,/binding=1\.-vMapUv\.x/);
  assert.match(shaders[1].fragmentShader,/binding=vMapUv\.x/);
  assert.equal(shaders[0].uniforms.deskPads.value,shaders[1].uniforms.deskPads.value);
 }finally{left.dispose();right.dispose();}
});

test('both views of the eye share the fitted curvature and leave glass and night shading separate',async()=>{
 assert.ok(SHADED_FACE_ALPHA>.94&&SHADED_FACE_ALPHA<.998);
 for(const variant of ['boy','girl','ponytail']){
  const asset=await fittedStudent(STUDENT_ASSETS[variant].file,variant);
  const actor=createRiggedStudent(asset,{variant,seated:true,metric:true});
  try{
   const eye=actor.group.getObjectByName('student-sclera-shell');
   setCharacterNight(actor.group,false,true);
   const day=eye.material;
   const shader={...T.ShaderLib.lambert,uniforms:{}};
   day.onBeforeCompile(shader);
   const [a,b]=[0,1].map(i=>shader.uniforms['eyeSocket'+i].value);
   close(a.z,b.z);close(a.w,b.w);
   assert.ok(a.x<0&&b.x>0&&a.x+a.z<b.x-b.z);
   assert.match(shader.fragmentShader,/cheekFrameV\*eyeGradient/);
   assert.ok(day.defines.CAMPUS_SCENE_DAYLIGHT&&day.depthWrite&&!day.transparent);
   assert.ok(shader.fragmentShader.includes('gl_FragColor.a,'+SHADED_FACE_ALPHA.toFixed(3)+',faceCoverage'));
   setCharacterNight(actor.group,true,false);
   assert.ok(!eye.material.defines.CAMPUS_SCENE_DAYLIGHT);
   setCharacterNight(actor.group,false,true);assert.equal(eye.material,day);
  }finally{actor.dispose();}
 }
});

test('window reflections reuse the live classroom apertures with no new image or shader on a seat change',()=>{
 const {campus,dispose}=campusScene(),oak=new T.MeshStandardMaterial();
 try{
  oak.name='School-maple';campus.daylight.bind(oak,'furniture');
  const program={...T.ShaderLib.standard,uniforms:{}};
  oak.onBeforeCompile(program);
  const {campusWindow94,schoolMaple,ordinaryClass103}=program.uniforms;
  assert.ok(schoolMaple.value);
  assert.equal(campusWindow94.value,campus.daylight.windowMask);
  const key=oak.customProgramCacheKey();
  for(const active of [true,false,true]){
   campus.daylight.setOrdinary(active,active);
   assert.equal(ordinaryClass103.value,active);
   assert.equal(oak.customProgramCacheKey(),key);
  }
  assert.match(program.fragmentShader,/textureLod\(campusWindow94,glassUv/);
 }finally{oak.dispose();dispose();}
});

test('only the local desk uses the rendered fingertips and wrists, and the previous viewer does not carry over',()=>{
 const batch=createDeskHandShadows(2),actor={bones:{}},seat={deskX:3.25,deskZ:-2.4,yaw:1.15};
 const pads=[[-.26,.92,-.27],[-.29,.93,-.36],[.25,.94,-.33],[.28,.95,-.36]].map(v=>new T.Vector3(...v));
 const rays=pads.map(p=>p.clone().applyAxisAngle(new T.Vector3(0,1,0),seat.yaw).add(new T.Vector3(seat.deskX,0,seat.deskZ)));
 const source=rays.map(p=>p.clone());
 for(const name of ['LeftHandMiddle2','RightHandMiddle2','LeftForeArm','RightForeArm'])actor.bones[name]=new T.Group();
 const {geometry}=batch.mesh,point=new T.Vector3(),matrix=new T.Matrix4();
 try{
  batch.begin();batch.add(actor,seat,.875);batch.add(actor,seat,.875,null,true);batch.end(rays);
  for(let i=0;i<2;i++){
   batch.mesh.getMatrixAt(i,matrix);
   for(let j=0;j<4;j++){
    point.fromBufferAttribute(geometry.attributes['joint'+j],i).applyMatrix4(matrix);
    if(i===1)assert.ok(point.distanceTo(source[j])<1e-5);
    else assert.ok(point.distanceTo(source[j])>1);
   }
  }
  assert.deepEqual(rays,source,'sampling moved the hand');
  batch.begin();batch.add(actor,seat,.875);batch.end(rays);
  assert.equal(batch.mesh.count,1);
  assert.ok(point.fromBufferAttribute(geometry.attributes.joint0,0).applyMatrix4(matrix).distanceTo(source[0])>1);
 }finally{geometry.dispose();batch.mesh.material.dispose();batch.mesh.dispose();}
});
