import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {fittedStudent} from './fitted-student199.mjs';
import {STUDENT_EYE_REGIONS,createStudentEyes} from '../dist/student-eyes56.js';
import {useCharacterBaseColor,setCharacterNight,setCharacterClassroomDay} from '../dist/character-materials.js';
import {applyDayMapLighting} from '../dist/room-lighting58.js';
import {createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';
const load=variant=>loadGeometry(STUDENT_ASSETS[variant].file+'.glb');
const v=(x,y,z)=>new T.Vector3(x,y,z);
for(const variant of Object.keys(STUDENT_EYE_REGIONS))test(variant+' has two matte pupil marks on the continuous front of its eye whites',async()=>{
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
  assert.ok(Math.hypot(socket.x-center.x,socket.y-center.y)<radius,'contact must follow the corresponding eye');
  const hits=new T.Raycaster(v(center.x,center.y,1),v(0,0,-1)).intersectObject(wall,false);
  assert.ok(hits.length);assert.ok(Math.abs(hits[0].point.z-center.z)<.006,'ink must meet the actual fitted white');
  assert.doesNotMatch(shader.fragmentShader,/refract\(|eyeBindFromView/,'moving the observer must not re-aim the eyes');
 }
 eyes.dispose();eyes.dispose();assert.equal(mesh.geometry,source);assert.ok(!asset.scene.getObjectByName(wall.name));assert.ok(!balls.parent);
});
// Frontal pupil diameter / white-globe width. Check each pair independently:
// a shared radius made the ponytail and bob students read like the boy.
const pupilWidths={boy:[.155,.195],girl:[.195,.235],ponytail:[.20,.254]};
for(const [variant,[minWidth,maxWidth]] of Object.entries(pupilWidths))test(variant+' has the recorded frontal pupil proportions',async()=>{
 const asset=await fittedStudent(STUDENT_ASSETS[variant].file,variant),eyes=createStudentEyes(asset.scene,{variant});
 const shell=asset.scene.getObjectByName('student-sclera-shell'),pupils=asset.scene.getObjectByName('student-eye-interiors');
 asset.scene.updateMatrixWorld(true);
 const ray=new T.Raycaster(v(),v(0,0,-1)),matrix=new T.Matrix4();
 function depthAt(x,y){
  ray.ray.origin.set(x,y,1);
  return ray.intersectObject(shell,false)[0]?.point.z??0;
 }
 try{
  for(let i=0;i<2;i++){
   pupils.getMatrixAt(i,matrix);
   const centre=v().setFromMatrixPosition(matrix),diameter=2*v().setFromMatrixScale(matrix).x;
   // Measure a contour on the actual globe, clear of the cheek behind it.
   const depth=depthAt(centre.x,centre.y)-.035;
   function extent(dx,dy){
    let inner=0,outer=.082;
    for(let n=0;n<8;n++){
     const at=(inner+outer)/2;
     if(depthAt(centre.x+at*dx,centre.y+at*dy)>depth)inner=at;
     else outer=at;
    }
    return (inner+outer)/2;
   }
   const width=extent(-1,0)+extent(1,0),height=extent(0,-1)+extent(0,1);
   if(variant==='boy')assert.ok(height/width>.90&&height/width<1.05,'the frontal eye contour should be close to circular');
   assert.ok(diameter/width>minWidth&&diameter/width<maxWidth,'the pupil should keep its characteristic size relative to the white');
  }
 }finally{eyes.dispose();}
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
