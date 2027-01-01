import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {createStaminaVision} from '../dist/stamina-vision55.js';

test('a renewed invisibility dose can cross a full wave loop without fading in again',t=>{
 let stamp,extent,calls=0;
 const size=new T.Vector2(844,390);
 const renderer={
  autoClear:true,getDrawingBufferSize:v=>v.copy(size),
  render(scene){
   calls++;
   const {uniforms}=scene.children[0].material;
   stamp=uniforms.time.value;extent=uniforms.extent.value.toArray();
  }
 };
 const vision=createStaminaVision(renderer);
 t.after(()=>vision.dispose());
 const active={role:'student',player:{invisible:true},status:'playing'};
 const period=20*Math.PI,dt=.05;
 for(let frame=0;frame<2600;frame++){
  const old=stamp;
  vision.render(active,dt);
  if(frame===0)continue;
  const delta=stamp-old;
  assert.ok(Math.abs(delta-dt)<1e-8||Math.abs(delta+period-dt)<1e-8);
  if(frame>10)assert.ok(stamp>.26,'the entrance fade is only for a fresh activation');
 }
 assert.deepEqual(extent,[844/390,1]);
 const before=stamp;
 size.set(390,844);vision.render({...active,paused:true},dt);
 assert.deepEqual(extent,[1,844/390]);assert.equal(stamp,before);
 vision.render({...active,player:{}},dt);assert.equal(calls,2601);
 vision.render(active,dt);assert.equal(stamp,dt);
 vision.reset();vision.render(active,dt);assert.equal(stamp,dt);
});

test('only daylight receiving materials gain window light, and portable lecture floors sample the opening once',t=>{
 const {campus,dispose}=campusScene(),light=campus.daylight;
 t.after(dispose);
 const pass=finish=>{
  const material=new T.MeshStandardMaterial();
  t.after(()=>material.dispose());
  light.bind(material,finish);
  const shader={...T.ShaderLib.standard,uniforms:{}};
  material.onBeforeCompile(shader);
  return shader;
 };
 const floor=pass('floor'),desk=pass('furniture');
 for(const shader of [floor,desk]){
  const code=shader.fragmentShader;
  assert.match(code,/if\(campusDay88&&inside88&&!hall88&&!lateCleanup\)\s*extraWindowLight=/);
  assert.match(code,/getDirectionalLightInfo[\s\S]*extraWindowLight \* step\([^;]+directionToSun/);
  assert.equal(code.split('getShadow( directionalShadowMap').length-1,1);
 }
 for(const key of ['ceiling','wall','glass'])assert.doesNotMatch(pass(key).fragmentShader,/extraWindowLight/);
 assert.match(floor.fragmentShader,/if\(!dayRoom&&\(!lecture\|\|hall88\)\)\{\s*#ifndef USE_SHADOWMAP/);
 assert.match(desk.fragmentShader,/if\(!dayRoom\)\{\s*#ifndef USE_SHADOWMAP/);
 const ray=new T.DirectionalLight();ray.position.set(-18,7,2);ray.target.position.set(-1,1,2);
 light.setSun(ray);
 const dir=new T.Vector3(-17,6,0).normalize();
 for(const map of ['tiered','night','classroom','dorm','cleanup','tiered']){
  campus.setMap(map);
  const day=map!=='night'&&map!=='dorm';
  campus.setDaylight(day);
  for(const shader of [floor,desk]){
   const u=shader.uniforms;
   assert.ok(u.directionToSun.value.distanceTo(dir)<1e-8);
   assert.equal(u.campusDay88.value,day);
   assert.equal(u.lecture.value,map==='tiered');assert.equal(u.lateCleanup.value,map==='cleanup');
  }
 }
});
