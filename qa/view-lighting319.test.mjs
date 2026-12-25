import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createFirstPersonView} from '../dist/first-person-view.js';
import {createRiggedPalm} from '../dist/student-assets.js';
import {createFluorescentLighting} from '../dist/fluorescent-lighting262.js';
import {loadGeometry} from './gltf-geometry.mjs';

test('the hand pass follows moving lights, parent visibility and the existing shadow map',()=>{
 const world=new T.Scene(),room=new T.Group(),spot=new T.SpotLight(),sky=new T.HemisphereLight();
 const sun=new T.DirectionalLight(),camera=new T.PerspectiveCamera();
 world.add(room,sky,sun);room.add(spot,spot.target);room.visible=false;
 sun.castShadow=spot.castShadow=true;
 const renderer={
  autoClear:true,shadowMap:{enabled:true,autoUpdate:true,needsUpdate:true},
  clearDepth(){},render(){
   assert.equal(this.autoClear,false);
   assert.deepEqual(this.shadowMap,{enabled:true,autoUpdate:false,needsUpdate:false});
  }
 };
 const view=createFirstPersonView(renderer,camera,[new T.Group()],world);
 const light=type=>view.scene.children.find(o=>o.type===type);
 view.render();
 assert.equal(light('SpotLight').visible,false);
 assert.equal(light('DirectionalLight').shadow,sun.shadow);
 assert.equal(sun.parent,world);
 room.visible=true;room.position.set(2,0,3);
 spot.position.set(.3,1.7,.5);spot.target.position.set(0,1,3);spot.intensity=75;
 sky.groundColor.set('#82775b');sky.intensity=2.46;
 world.updateMatrixWorld(true);view.render();
 const beam=light('SpotLight');
 assert.equal(beam.visible,true);assert.equal(beam.intensity,75);
 assert.equal(beam.target,spot.target);assert.equal(beam.shadow,spot.shadow);
 assert.ok(beam.matrixWorld.equals(spot.matrixWorld));
 assert.equal(light('HemisphereLight').intensity,2.46);
 assert.ok(light('HemisphereLight').groundColor.equals(sky.groundColor));
 view.render(spot);
 assert.equal(beam.visible,false);assert.equal(spot.visible,true);
 assert.equal(spot.parent,room);assert.equal(spot.target.parent,room);
 assert.equal(renderer.autoClear,true);
 assert.deepEqual(renderer.shadowMap,{enabled:true,autoUpdate:true,needsUpdate:true});
});

test('low quality keeps shadows off and render failures restore the world pass',()=>{
 const renderer={autoClear:true,shadowMap:{enabled:false,autoUpdate:true,needsUpdate:false},
  clearDepth(){},render(){assert.equal(this.shadowMap.enabled,false);throw Error('draw failed');}};
 const view=createFirstPersonView(renderer,new T.PerspectiveCamera(),[new T.Group()],new T.Scene());
 assert.throws(()=>view.render(),/draw failed/);
 assert.equal(renderer.autoClear,true);
 assert.deepEqual(renderer.shadowMap,{enabled:false,autoUpdate:true,needsUpdate:false});
});

for(const role of ['student','teacher'])test(role+' hands use scene lighting, window bounce and tube light while retaining contact at night',async()=>{
 const gltf=await loadGeometry(role+'-hand-left-317.glb');
 const {group}=createRiggedPalm(gltf,-1,1,role);
 const mesh=group.getObjectByProperty('isSkinnedMesh',true);
 const view=createFirstPersonView({},new T.PerspectiveCamera(),[group],new T.Scene());
 const compile=()=>{
  const {vertexShader,fragmentShader}=T.ShaderLib.lambert;
  const shader={vertexShader,fragmentShader,uniforms:{}};
  mesh.material.onBeforeCompile(shader);
  return shader;
 };
 view.setNight(false);
 const day=mesh.material;
 assert.ok(day.isMeshLambertMaterial&&day.defines.CAMPUS_SCENE_DAYLIGHT);
 assert.ok(mesh.receiveShadow&&!mesh.castShadow);
 const tubes=createFluorescentLighting([],new Set());
 tubes.bind(group);
 const shader=compile();
 assert.ok(shader.uniforms.actorWindowMap&&shader.uniforms.schoolTubeField);
 assert.match(shader.fragmentShader,/reflectedLight.indirectDiffuse\*localWindowFill/);
 assert.equal(shader.uniforms.viewPads.value.length,12);
 view.setNight(true);tubes.bind(group);
 assert.ok(mesh.material.defines.CAMPUS_NIGHT);
 const night=compile();
 assert.equal(night.uniforms.schoolTubeField,undefined);
 assert.equal(night.uniforms.viewPads.value,shader.uniforms.viewPads.value);
 view.setNight(false);tubes.bind(group);
 assert.equal(mesh.material,day);
 assert.equal(compile().fragmentShader,shader.fragmentShader);
});
