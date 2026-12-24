import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {SCHOOL_PEN} from '../dist/pen-motion.js';
import {fittedStudent} from './fitted-student199.mjs';
import {STUDENT_EYE_REGIONS,createStudentEyes} from '../dist/student-eyes56.js';
import {useCharacterBaseColor,setCharacterNight,setCharacterClassroomDay} from '../dist/character-materials.js';
import {applyDayMapLighting} from '../dist/room-lighting58.js';
import {createRiggedStudent} from '../dist/student-assets.js';
import {SOURCE_STUDENTS as STUDENT_ASSETS} from './source-students40.mjs';
const load=variant=>loadGeometry(STUDENT_ASSETS[variant].file+'.glb');
const v=(x,y,z)=>new T.Vector3(x,y,z);
for(const variant of Object.keys(STUDENT_EYE_REGIONS))test(variant+' has two recessed matte pupils behind a continuous white surface',async()=>{
 const asset=await load(variant);asset.scene.updateMatrixWorld(true);useCharacterBaseColor(asset.scene);
 let mesh;asset.scene.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});
 const source=mesh.geometry,oldUV=source.attributes.uv.array,originalTriangles=source.index.count;
 const eyes=createStudentEyes(asset.scene,{variant}),balls=asset.scene.getObjectByName('student-eye-interiors'),wall=asset.scene.getObjectByName('student-sclera-shell');
 assert.equal(balls.count,2);assert.equal(wall.skeleton,mesh.skeleton);assert.equal(wall.material.transparent,false,'the near eye must occlude the far eye in profile');
 assert.equal(wall.material.depthWrite,true,'adjacent skin triangles must respect the visible eye surface');
 assert.equal(mesh.geometry.index.count+wall.geometry.index.count,originalTriangles);
 assert.equal(wall.geometry.attributes.position,mesh.geometry.attributes.position);
 assert.equal(wall.geometry.attributes.normal,mesh.geometry.attributes.normal);
 assert.deepEqual(wall.geometry.attributes.skinWeight.array,source.attributes.skinWeight.array);
 const n=v(),normals=wall.geometry.attributes.normal;
 for(const k of new Set(wall.geometry.index.array)){
  const length=n.fromBufferAttribute(normals,k).length();
  assert.ok(Math.abs(length-1)<.003,'the fitted wall should keep continuous unit normals');
 }
 assert.deepEqual(mesh.geometry.attributes.uv.array,oldUV);
 asset.scene.updateMatrixWorld(true);
 const basic=T.ShaderLib.basic;
 const shader={uniforms:{},vertexShader:basic.vertexShader,fragmentShader:basic.fragmentShader};
 wall.material.onBeforeCompile(shader);
 for(let i=0;i<2;i++){
  const matrix=new T.Matrix4();balls.getMatrixAt(i,matrix);
  const center=v().setFromMatrixPosition(matrix),radius=v().setFromMatrixScale(matrix).x;
  // An unset vec4 defaults to zero in WebGL. The shader still compiles, but
  // the skin beside this particular student's eye loses its contact shadow.
  const socket=shader.uniforms['eyeSocket'+i]?.value;
  assert.ok(socket&&socket.z>3*radius&&socket.w>3*radius,'this eye needs its fitted socket radii');
  // Resting gaze can be off-centre by more than one small pupil radius.
  // Measure against the white aperture, so changing pupil size does not
  // change the permitted gaze or allow pigment to cross into the other eye.
  assert.ok(Math.hypot((socket.x-center.x)/socket.z,(socket.y-center.y)/socket.w)<.30,'pupil must remain within the central part of its own aperture');
  const hits=new T.Raycaster(v(center.x,center.y,1),v(0,0,-1)).intersectObject(wall,false);
  assert.ok(hits.length);
  const recess=hits[0].point.z-center.z;
  assert.ok(recess>radius*.64+.006&&recess<.034,'the pigment must be under the white and clear of the back of the socket');
  assert.doesNotMatch(shader.fragmentShader,/refract\(|eyeBindFromView/,'moving the observer must not re-aim the eyes');
 }
 eyes.dispose();eyes.dispose();assert.equal(mesh.geometry,source);assert.ok(!asset.scene.getObjectByName(wall.name));assert.ok(!balls.parent);
});
// Bounded visual proportions from BV1LsWj6eEEU at 01:45–01:56. The video
// does not support subpixel measurements; keep small pupils without claiming
// exact source dimensions. Probe the aperture, not the cheek behind the white.
const proportions={
 boy:{aspect:[.79,.96],pupil:[.12,.18]},
 girl:{aspect:[.93,1.06],pupil:[.15,.20]},
 ponytail:{aspect:[.85,.96],pupil:[.15,.20]}
};
for(const [variant,range] of Object.entries(proportions))test(variant+' has the recorded frontal pupil proportions',async()=>{
 const asset=await fittedStudent(STUDENT_ASSETS[variant].file,variant),eyes=createStudentEyes(asset.scene,{variant});
 const shell=asset.scene.getObjectByName('student-sclera-shell');
 asset.scene.updateMatrixWorld(true);
 const shader={uniforms:{},vertexShader:'',fragmentShader:''};shell.material.onBeforeCompile(shader);
 const ray=new T.Raycaster(v(),v(0,0,-1));
 try{
  for(let i=0;i<2;i++){
   const socket=shader.uniforms['eyeSocket'+i].value,pupil=shader.uniforms['eyeBall'+i].value;
   const join=shader.uniforms.eyeJoin.value.getComponent(i),depth=shader.uniforms.eyeDepth.value;
   function extent(dx,dy){
    let inner=0,outer=.115;
    for(let n=0;n<9;n++){
     const at=(inner+outer)/2,x=dx*at/socket.z,y=dy*at/socket.w;
     ray.ray.origin.set(socket.x+dx*at,socket.y+dy*at,1);
     const hit=ray.intersectObject(shell,false)[0];
     const lid=join+depth*(.15+.08*y*y-.15*Math.sign(socket.x)*x);
     if(Math.hypot(x,y)<1&&hit&&hit.point.z>lid)inner=at;else outer=at;
    }
    return (inner+outer)/2;
   }
   const width=extent(-1,0)+extent(1,0),aspect=(extent(0,-1)+extent(0,1))/width;
   assert.ok(aspect>range.aspect[0]&&aspect<range.aspect[1],'white height / width: '+aspect);
   assert.ok(2*pupil.w/width>range.pupil[0]&&2*pupil.w/width<range.pupil[1],'pupil diameter / visible white width: '+2*pupil.w/width);
  }
 }finally{eyes.dispose();}
});
for(const variant of ['girl','ponytail'])test(variant+' keeps the same resting gaze as a spectator circles the face',async()=>{
 const student=createRiggedStudent(await load(variant),{variant,seated:true});
 try{
  const shell=student.group.getObjectByName('student-sclera-shell');
  const shader={uniforms:{},vertexShader:'',fragmentShader:''};shell.material.onBeforeCompile(shader);
  const {eyeGaze,eyeViewer,eyeBall0,eyeBall1}=shader.uniforms;
  assert.ok(variant==='girl'?eyeBall0.value.y<shader.uniforms.eyeSocket0.value.y:eyeBall0.value.y>shader.uniforms.eyeSocket0.value.y);
  student.setMotion({seated:true,lookYaw:-.65,lookPitch:.16,restraint:'free'});
  for(let n=0;n<40;n++)student.update(n/30,1/30);
  assert.ok(eyeGaze.value.x<0&&eyeGaze.value.y<0,'the pupil pair should follow the character looking aside and down');
  const aim=eyeGaze.value.clone(),anchors=[eyeBall0.value.clone(),eyeBall1.value.clone()];
  const camera=new T.PerspectiveCamera();
  camera.position.set(-1.5,1.5,1);camera.updateMatrixWorld();shell.onBeforeRender(null,null,camera);
  const previous=eyeViewer.value.clone();
  camera.position.x=1.5;camera.updateMatrixWorld();shell.onBeforeRender(null,null,camera);
  assert.ok(previous.distanceTo(eyeViewer.value)>1,'the observer must move in eye space');
  assert.deepEqual(eyeGaze.value,aim);assert.deepEqual([eyeBall0.value,eyeBall1.value],anchors);
 }finally{student.dispose();}
});
test('the classroom mesh includes the old painted eye corners in the cheek repair on both sides',async()=>{
 const asset=await fittedStudent(STUDENT_ASSETS.boy.file,'boy');
 let body;asset.scene.traverse(mesh=>{if(mesh.isSkinnedMesh)body=mesh;});
 const eyes=createStudentEyes(asset.scene,{variant:'boy'}),shell=asset.scene.getObjectByName('student-sclera-shell');
 asset.scene.updateMatrixWorld(true);
 try{
  const shader={uniforms:{},vertexShader:'',fragmentShader:''};shell.material.onBeforeCompile(shader);
  for(const side of [-1,1]){
   // These side-on rays hit the temple texels that remained white even
   // after correcting the forward-facing eye on the classroom mesh.
   const join=shader.uniforms.eyeJoin.value.getComponent(side<0?0:1);
   for(const z of [.130,.139,.147]){
    const [hit]=new T.Raycaster(v(side,1.43,z),v(-side,0,0)).intersectObjects([body,shell],false);
    assert.equal(hit?.object,shell,'the rear UV edge must use the same material as the cornea');
    assert.ok(hit.point.z<join-.02,'the former white edge should lie on the cheek side of the join');
   }
  }
 }finally{eyes.dispose();}
});
test('animated heads and different viewing angles never move the pupils within their sockets',async()=>{
 const a=createRiggedStudent(await load('boy'),{variant:'boy',seated:false});
 try{
  const balls=a.group.getObjectByName('student-eye-interiors'),wall=a.group.getObjectByName('student-sclera-shell');
  assert.equal(balls.parent,a.head);const matrices=balls.instanceMatrix.array.slice();
  for(let i=0;i<64;i++){
   a.setMotion({seated:false,speed:1,lookYaw:Math.sin(i/9)*.7,lookPitch:.15});a.update(i/20);
   const cam=new T.PerspectiveCamera();cam.position.set(Math.sin(i/9),1.4,1);cam.updateMatrixWorld();wall.onBeforeRender(null,null,cam);
   assert.deepEqual(balls.instanceMatrix.array,matrices);
  }
  const day=wall.material;setCharacterNight(a.group,true);assert.ok(wall.material.isMeshLambertMaterial&&balls.material.isMeshLambertMaterial);
  assert.equal(wall.material.onBeforeCompile,day.onBeforeCompile);
  assert.equal(wall.material.defines.CAMPUS_DAY_LIGHT,undefined);
  setCharacterNight(a.group,false,true);
  const shader={uniforms:{},vertexShader:'',fragmentShader:''};wall.material.onBeforeCompile(shader);
  assert.equal(wall.material.defines.CAMPUS_DAY_LIGHT,1);
  assert.ok(shader.uniforms.campusActorSunDir&&shader.uniforms.skyShare&&shader.uniforms.eyeBall0);
 }finally{a.dispose();}
});
test('the spectacled student keeps the original opaque lenses',async()=>{
 const asset=await load('glasses');const eyes=createStudentEyes(asset.scene,{variant:'glasses'});
 assert.equal(eyes.diagnostics().reason,'opaque-original-lenses');assert.equal(asset.scene.getObjectByName('student-eye-interiors'),undefined);eyes.dispose();
});

test('both girls share the active map daylight on their faces and eye whites when the floor changes',async()=>{
 const lights={ambient:new T.HemisphereLight(),sun:new T.DirectionalLight(),fill:{},teachingFill:{},ceilingMaterial:{color:new T.Color()}};
 const students=await Promise.all(['girl','ponytail'].map(async variant=>createRiggedStudent(await load(variant),{variant})));
 try{
  const surfaces=students.flatMap(student=>{
   setCharacterNight(student.group,false,true);
   const shell=student.group.getObjectByName('student-sclera-shell');
   return [shell.parent,shell].map(mesh=>{
    const shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader};
    mesh.material.onBeforeCompile(shader);
    return shader.uniforms;
   });
  });
  const common=surfaces[0];
  for(const s of surfaces)for(const key of ['dayGroundTint','daySkyTint','daySunTint','skyShare','campusActorSunDir']){
   assert.ok(common[key],key);assert.equal(s[key],common[key],key);
  }
  let previousGround;
  for(const map of ['classroom','hotpot','classroom']){
   applyDayMapLighting(map,lights);
   setCharacterClassroomDay(true,lights.sun,lights.ambient);
   const ground=common.dayGroundTint.value;
   if(previousGround)assert.ok(!previousGround.equals(ground),'reused material retained the previous room tint');
   previousGround=ground.clone();
   assert.ok(ground.equals(new T.Color(1,1,1).lerp(lights.ambient.groundColor,.60)));
   assert.ok(common.daySkyTint.value.equals(new T.Color(1,1,1).lerp(lights.ambient.color,.52)));
  }
 }finally{
  setCharacterClassroomDay(false);students.forEach(student=>student.dispose());
 }
});

for(const variant of ['boy','girl','ponytail'])test(variant+' studies the actual page and releases that gaze when standing',async()=>{
 const student=createRiggedStudent(await fittedStudent(STUDENT_ASSETS[variant].file,variant),{variant,seated:true});
 const book=new T.Group(),world=new T.Group();
 world.add(student.group,book);
 // Both actor and desk may face along any of the four classroom directions.
 world.rotation.y=.83;world.position.set(-2,0,4);
 const shader={uniforms:{},vertexShader:'',fragmentShader:''};
 const eyes=student.group.getObjectByName('student-eye-interiors');
 student.group.getObjectByName('student-sclera-shell').material.onBeforeCompile(shader);
 const gaze=shader.uniforms.eyeGaze.value;
 let t=0;
 const settle=()=>{for(let i=0;i<14;i++)student.update(t+=1/30);world.updateMatrixWorld(true);};
 try{
  book.position.set(-.26,.89,.76);student.setStudyBook(book);
  student.setMotion({seated:true});student.setMood('reading');settle();
  const left=gaze.x;
  book.position.x=.26;settle();
  assert.ok(left<-.004&&gaze.x>.004,'moving the reading page to the other side should redirect both pupils');
  student.setMood('writing');settle();
  const tip=student.group.getObjectByName('school-writing-pen');
  const nib=eyes.worldToLocal(tip.localToWorld(v(0,SCHOOL_PEN.tipY,0)));
  const {eyeBall0,eyeBall1}=shader.uniforms;
  const mid=v(eyeBall0.value.x,eyeBall0.value.y,eyeBall0.value.z).lerp(eyeBall1.value,.5);
  const residual=nib.sub(mid),onPage=new T.Vector2(residual.x,residual.y);
  assert.ok(onPage.normalize().dot(gaze.clone().normalize())>.95,'pupils must turn towards the nib beneath the face');
  const forward=v(0,0,1).transformDirection(eyes.matrixWorld);
  assert.ok(forward.y<-.10&&forward.y>-.55,'the eyes should still be visible to a classmate across the desk');
  student.setMood('resting');student.setMotion({seated:false});settle();
  assert.ok(gaze.length()<.00001,'standing up must immediately release the reading/writing target');
 }finally{student.dispose();}
});
