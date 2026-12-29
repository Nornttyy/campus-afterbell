import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadGeometry} from './gltf-geometry.mjs';
import {prepareCast300} from '../dist/cast300.js';
import {setCharacterNight,setCharacterClassroomDay} from '../dist/character-materials.js';
import * as T from '../dist/vendor/three.module.js';

function compile(mesh){
 const s={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader};
 mesh.material.onBeforeCompile(s);
 return s;
}
for(const role of ['boy','girl','glasses','ponytail','male']){
 test(role+' binds the printed seam to the correct bones without changing the skeleton',async t=>{
  const name=(role==='male'?'teacher-':'student-')+role+'300';
  const {scene}=await loadGeometry(name+'.glb');
  const mesh=scene.getObjectByName(name);
  const joints=mesh.skeleton.bones.map(b=>b.matrix.toArray());
  const sun=new T.DirectionalLight();
  Object.assign(sun.shadow.camera,{left:-19,right:19,near:1,far:65});
  const gray=T.ShaderChunk.shadowmap_pars_fragment;
  const cast=prepareCast300(scene);
  t.after(()=>{setCharacterClassroomDay(false);cast.dispose();});
  setCharacterClassroomDay(true,sun);
  setCharacterNight(scene,false,true);
  const {vertexShader:vs,fragmentShader:fs,uniforms}=compile(mesh);
  assert.equal(uniforms.actorDepthMetres.value,64);
  sun.shadow.camera.far=51;
  assert.equal(uniforms.actorDepthMetres.value,50);
  assert.match(fs,/float sampleSceneShadow\(/);
  assert.equal(fs.match(/float getShadow\(/g)?.length,1);
  assert.match(fs,/if\(castVisibility<0\./);
  if(role==='male'){
   assert.doesNotMatch(vs,/chartPoint/);
  }else{
   const anchor=vs.match(/getBoneMatrix\(_garment.*?\?(\d+)\.:(\d+)\.\)/);
   assert.ok(anchor);
   assert.ok(mesh.skeleton.bones[+anchor[1]].name.endsWith('Spine2'));
   assert.ok(mesh.skeleton.bones[+anchor[2]].name.endsWith('Hips'));
   assert.match(fs,/stitch300\(/);
   assert.match(fs,/seamBody=chartPoint\.y-seam/);
  }
  assert.deepEqual(mesh.skeleton.bones.map(b=>b.matrix.toArray()),joints);
  setCharacterNight(scene,true);
  assert.doesNotMatch(compile(mesh).fragmentShader,/CAST_SINGLE_SUN|castVisibility/);
  assert.equal(T.ShaderChunk.shadowmap_pars_fragment,gray);
 });
}
