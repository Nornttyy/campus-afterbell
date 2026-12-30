import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.js';
import {ALCOVE_ENTRY,ALCOVE_STORAGE,LIFT_ALCOVE} from '../dist/classroom-layout.js';
import {createDayPicture} from '../dist/daylight-picture415.js';
import {createSmokeEffects} from '../dist/smoke-effects.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

function compile(material){
 const shader={...T.ShaderLib.standard,uniforms:{}};
 if(material.isShaderMaterial){
  shader.fragmentShader=material.fragmentShader;
  Object.assign(shader.uniforms,material.uniforms);
 }
 material.onBeforeCompile(shader);
 return shader;
}

test('direct, first-person and composited draws meter the original display colour only once',t=>{
 const picture=createDayPicture(),m=new T.MeshStandardMaterial();
 t.after(()=>m.dispose());
 picture.bindMaterial(m);
 picture.bindMaterial(m);
 const direct=compile(m);
 let resolve,target=null,glass=false;
 const renderer={
  getContext:()=>({getContextAttributes:()=>({antialias:true})}),
  getDrawingBufferSize:v=>v.set(720,450),getRenderTarget:()=>target,
  setRenderTarget:v=>{target=v;},getClearAlpha:()=>1,getClearColor(){},setClearColor(){},
  render(scene){if(!target&&scene.children.length)resolve=scene.children[0].material;}
 };
 const fx=createSmokeEffects(renderer,{dayPicture:picture,glassInView:()=>glass});
 t.after(()=>fx.dispose());
 const world=new T.Scene(),camera=new T.PerspectiveCamera();
 const frame=(quality,day=true)=>fx.render(world,camera,quality,null,day);
 picture.set(1.5,0,1.8);
 frame('low');
 assert.equal(resolve,undefined,'low without glass keeps the single direct draw');
 glass=true;frame('low');
 const output=compile(resolve),u=output.uniforms;
 assert.equal(u.contactStrength.value,0);
 for(const shader of [direct,output]){
  const f=shader.fragmentShader;
  assert.equal(shader.uniforms.dayControls415,u.dayControls415);
  assert.equal(shader.uniforms.dayShade416,u.dayShade416);
  assert.equal(f.match(/uniform float dayShade416/g)?.length,1);
  assert.ok(f.indexOf('#include <colorspace_fragment>')<f.indexOf('float y416='));
  assert.match(f,/#ifdef TONE_MAPPING\s+if\([^{}]+dayShade416/);
  assert.ok(f.includes('if(y416>toe416)'));
 }
 assert.ok(direct.fragmentShader.indexOf('#include <fog_fragment>')<direct.fragmentShader.indexOf('float y416='));
 assert.ok(output.fragmentShader.includes('!fixedAlcove &&'));
 assert.ok(!direct.fragmentShader.includes('fixedAlcove'));
 for(const strength of [0,1.5,1,0]){
  picture.set(.5,strength,0);
  frame('high');
  assert.equal(u.dayShade416.value,strength);
  assert.equal(u.contactStrength.value,.76,'the full physical contact survives every slider position');
 }
 picture.setNight(true);frame('high',false);
 assert.equal(u.contactStrength.value,.52);
 assert.equal(u.dayShade416.value,1);
 assert.deepEqual(u.dayControls415.value.toArray(),[1,1]);
 picture.setNight(false);frame('high');
 assert.equal(u.dayShade416.value,0);
 assert.deepEqual(u.dayControls415.value.toArray(),[.5,0]);
});

test('the open lift recess shades the entire bay at its world coordinates and keeps torch light at night',t=>{
 const {scene,campus,dispose}=campusScene();t.after(dispose);
 const bay=scene.getObjectByName('indoor-lift-alcove');
 const materials=new Set();
 bay.traverse(o=>{if(o.material?.userData.fixedAlcove)materials.add(o.material);});
 const {wallX,minZ,maxZ,height}=ALCOVE_ENTRY;
 const sun=new T.DirectionalLight(),sky=new T.HemisphereLight();
 const all=Array.from(materials,compile);
 assert.equal(all.length,7);
 for(const shader of all){
  const u=shader.uniforms;
  assert.deepEqual(u.alcoveOpening.value.toArray(),[wallX,minZ,maxZ,height]);
  assert.deepEqual(u.alcoveBoxes.value.toArray(),[ALCOVE_STORAGE.x,ALCOVE_STORAGE.z,LIFT_ALCOVE.minX]);
  assert.ok(shader.fragmentShader.includes('cameraPosition-vViewPosition*mat3(viewMatrix)'));
  assert.ok(shader.fragmentShader.indexOf('if(alcoveDay)')>shader.fragmentShader.indexOf('#include <opaque_fragment>'));
 }
 for(const map of ['classroom','playground','night','toilet','dorm','cleanup']){
  const night=map==='night'||map==='dorm';
  campus.setMap(map);campus.setNight(night);campus.setAlcoveLight(sun,sky,night);
  for(const {uniforms} of all)assert.equal(uniforms.alcoveDay.value,!night);
 }
});
