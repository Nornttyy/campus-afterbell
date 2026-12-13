import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createPlaygroundRoom} from '../dist/playground-room70.js';
import {createBoardTracker,faceBoard} from '../dist/teacher-hand-pose278.js';
import {TeacherRound} from '../dist/teacher-rules.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {createRiggedStudent} from '../dist/student-assets.js';
import {setCharacterNight} from '../dist/character-materials.js';
import {fittedStudent} from './fitted-student199.mjs';
import {loadGeometry} from './gltf-geometry.mjs';

test('from the grass the ink, writing prompt and teacher meet on the same board face',()=>{
 const ink=new T.MeshBasicMaterial();
 const field=createPlaygroundRoom({boardInk:ink,includeBackground:false,includeSky:false});
 try{
  const {board:b,boardTarget:target,group}=field,stance=b.writePosition;
  group.updateMatrixWorld(true);
  const plane=createBoardTracker(group,ink)('playground');
  assert.ok(plane.z>b.z && stance.z>plane.z);
  const normal=target.getWorldDirection(new T.Vector3());
  const ray=new T.Raycaster(new T.Vector3(stance.x,b.y,stance.z),new T.Vector3(Math.sin(stance.yaw),0,Math.cos(stance.yaw)));
  assert.ok(normal.dot(ray.ray.direction)<-.999);
  const [hit]=ray.intersectObject(target);
  assert.ok(Math.abs(plane.z-hit.point.z)<1e-5);
  const visible=ray.intersectObject(group,true).find(h=>h.object!==target);
  assert.equal(visible.object.material,ink);
  const actor=new T.Group();actor.position.set(stance.x,0,stance.z);
  faceBoard(actor,plane,stance.yaw);
  assert.ok(actor.position.z>plane.z&&actor.position.z<stance.z);
  const collider=field.colliders.find(c=>c.id===b.id);
  assert.ok(collider.minX<plane.left&&collider.maxX>plane.right);
  const round=new TeacherRound({map:'playground'});round.start();
  Object.assign(round.player,stance,{seated:false,pitch:0});
  assert.equal(round.setWriting(true),true);round.step(.25);
  assert.ok(round.teacher.writeProgress>0);
  round.setWriting(false);
  round.player.pitch=Math.atan2(2.23-b.y,stance.z-plane.z);
  assert.equal(round.canWriteBoard(),true,'aimed at the middle of the lower board');
  for(const pitch of [-.5,1.42]){
   round.player.pitch=pitch;
   assert.equal(round.canWriteBoard(),false,'aimed at sky or grass');
  }
  round.player.pitch=0;
  for(const x of [plane.left-.1,plane.right+.1]){
   round.player.x=x;assert.equal(round.setWriting(true),false);
  }
  Object.assign(round.player,{x:b.x,z:b.z-.6});
  assert.equal(round.setWriting(true),false);
 }finally{field.dispose();ink.dispose();}
});

test('the field mesh keeps a continuous filtered wire pattern without an opaque fence shadow',()=>{
 const field=createPlaygroundRoom();
 try{
  const fences=[];field.group.traverse(o=>{if(o.material?.name==='playground-wire')fences.push(o);});
  assert.equal(fences.length,1);
  const [fence]=fences;
  assert.ok(fence.geometry.attributes.uv&&fence.material.transparent);
  assert.equal(fence.castShadow,false);
  assert.equal(fence.material.depthWrite,false);
  const shader={...T.ShaderLib.basic,uniforms:{}};
  fence.material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/fwidth\(woven\)/);
  assert.match(shader.fragmentShader,/diffuseColor\.a\*=/);
 }finally{field.dispose();}
});

test('chalk rail hangs below the ordinary classroom board and stays off other floors',()=>{
 const {campus,scene,dispose}=campusScene();
 try{
  const fittings=scene.getObjectByName('ordinary-class-front-fittings');
  const rail=fittings.getObjectByName('classroom-chalk-rail');
  for(const map of ['classroom','exam','night','classroom']){
   campus.setMap(map);scene.updateMatrixWorld(true);
   assert.equal(fittings.visible,map==='classroom');
   const b=new T.Box3().setFromObject(rail);
   assert.ok(b.max.y<1.45&&b.min.y>.45&&b.max.z-b.min.z<.35);
   assert.ok(b.max.x-b.min.x>7);
  }
  const rulers=rail.children.filter(o=>o.name==='hanging-set-square');
  assert.equal(rulers.length,2);
  assert.ok(rail.getObjectByName('chalkboard-cloth'));
 }finally{dispose();}
});

test('all four imported students use separate dyes in actual scene daylight and return from night',async()=>{
 const dyes=new Set();
 for(const [variant,asset]of [['boy','boy-v4'],['girl','girl-v4'],['ponytail','ponytail-v1'],['glasses','glasses-v2']]){
  const actor=createRiggedStudent(await loadGeometry('student-'+asset+'.glb'),{variant,seated:false});
  try{
   const mesh=actor.group.getObjectByProperty('isSkinnedMesh',true);
   setCharacterNight(actor.group,false,true);
   const day=mesh.material,shader={...T.ShaderLib.lambert,uniforms:{}};
   assert.ok(day.defines.CAMPUS_SCENE_DAYLIGHT);
   day.onBeforeCompile(shader);
   const match=shader.fragmentShader.match(/#ifdef CAMPUS_SCENE_DAYLIGHT\s*\{[^{}]*?vec3 dye=vec3\(([^)]+)\)/);
   assert.ok(match,variant+' has a daylight dye');dyes.add(match[1]);
   setCharacterNight(actor.group,true);assert.ok(!mesh.material.defines.CAMPUS_SCENE_DAYLIGHT);
   setCharacterNight(actor.group,false,true);assert.equal(mesh.material,day);
  }finally{actor.dispose();}
 }
 assert.equal(dyes.size,4);
});

test('the two atlas sides above the right eye stay joined after bob and eye fitting',async()=>{
 const asset=await fittedStudent('student-girl-v4','girl');
 const actor=createRiggedStudent(asset,{variant:'girl',seated:false});
 try{
  // The brow stitches two islands of the supplied atlas. Sample the three
  // duplicate pairs bounding this patch on the actual classroom mesh.
  const shell=actor.group.getObjectByName('student-sclera-shell');
  const position=shell.geometry.attributes.position;
  for(const [a,b] of [[3225,4546],[3227,4544],[3229,4539]]){
   const p=new T.Vector3().fromBufferAttribute(position,a);
   const q=new T.Vector3().fromBufferAttribute(position,b);
   assert.ok(p.distanceTo(q)<1e-6,'open brow seam at '+a);
  }
 }finally{actor.dispose();}
});

test('fitted classmates keep their ears and hair on the pillow after the change in head width',async()=>{
 const {dormBodyOffset,DORM_PILLOW}=await import('../dist/dorm-layout70.js');
 const {STUDENT_ASSETS}=await import('../dist/student-assets.js');
 const origin=new T.Vector3(),point=new T.Vector3();
 for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
  const actor=createRiggedStudent(await fittedStudent(file,variant),{variant,seated:false});
  try{
   const pose=dormBodyOffset(0,true,variant),pivot=new T.Group();
   pivot.position.set(pose.x,pose.y,pose.z);
   pivot.rotation.set(pose.pitch,0,pose.roll,'YXZ');pivot.add(actor.group);
   actor.setMotion({onBed:true,lying:true,sleeping:true,seated:false,speed:0});
   for(let frame=0;frame<100;frame++)actor.update(frame/60);
   pivot.updateMatrixWorld(true);
   const skin=actor.group.getObjectByProperty('isSkinnedMesh',true);
   skin.skeleton.update();
   const {skinIndex,skinWeight}=skin.geometry.attributes;
   const joint=skin.skeleton.bones.indexOf(actor.bones.Head);
   let bottom=Infinity;
   for(let i=0;i<skinIndex.count;i++){
    if(skinIndex.getX(i)!==joint||skinWeight.getX(i)<.8)continue;
    skin.getVertexPosition(i,point).applyMatrix4(skin.matrixWorld);
    if(point.y<bottom){bottom=point.y;origin.copy(point);}
   }
   assert.ok(Math.abs(origin.x-DORM_PILLOW.x)<DORM_PILLOW.width/2,variant+' pillow end');
   assert.ok(Math.abs(bottom-DORM_PILLOW.aboveMattress-DORM_PILLOW.height/2)<.023,variant+' pillow height '+bottom);
  }finally{actor.dispose();}
 }
});
