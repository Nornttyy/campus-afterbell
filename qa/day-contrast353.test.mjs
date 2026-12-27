import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {applyDayMapLighting} from '../dist/room-lighting58.js';

test('raise direct illumination relative to sky fill while retaining the warm afternoon and cool cabin',()=>{
 const lights={ambient:new T.HemisphereLight(),sun:new T.DirectionalLight(),fill:new T.DirectionalLight(),teachingFill:new T.DirectionalLight(),ceilingMaterial:new T.MeshStandardMaterial()};
 let base;
 for(const map of ['classroom','exam','tiered','computer','cafeteria','toilet','hotpot','cleanup','bus','playground','classroom']){
  const profile=applyDayMapLighting(map,lights);
  const beam=lights.sun.intensity*profile.exposure;
  const sky=lights.ambient.intensity*profile.exposure;
  assert.ok(beam>4&&beam/sky>1.25,map);
  if(map==='cleanup')assert.ok(lights.sun.color.b<.4);
  if(map==='bus')assert.ok(lights.ambient.color.b>lights.ambient.color.r);
  if(map==='classroom'){
   assert.ok(beam>7&&sky>=3&&sky<3.6);
   base??=[beam,sky];
   assert.deepEqual([beam,sky],base);
  }
 }
 lights.ceilingMaterial.dispose();
});

test('the floor and desks reuse the filtered sun sample and keep it out of wall and ceiling finishes',()=>{
 const {campus,dispose}=campusScene();
 try{
  for(const finish of ['floor','furniture','wall','ceiling','fixture']){
   const material=new T.MeshStandardMaterial();
   campus.daylight.bind(material,finish);
   const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
   material.onBeforeCompile(shader);
   const code=shader.fragmentShader;
   if(finish==='floor'||finish==='furniture'){
    assert.match(code,/roomSunVisibility = .*getShadow\( directionalShadowMap/);
    assert.equal(code.split('getShadow( directionalShadowMap').length,2);
    assert.match(code,/if\(campusDay88&&inside88\)[\s\S]*if\(!hall88\)[\s\S]*float cover=\(1\.-roomSunVisibility\)/);
   }else assert.doesNotMatch(code,/roomSunVisibility/);
   material.dispose();
  }
 }finally{dispose();}
});

test('the open aisle and occupied desk receive different bounce when the seating plan changes',()=>{
 const {campus,dispose}=campusScene();
 const material=new T.MeshStandardMaterial();
 try{
  const lighting=campus.daylight;
  lighting.bind(material,'floor');
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
  material.onBeforeCompile(shader);
  const mask=shader.uniforms.seatShade.value;
  const center=()=>{
   const {width,height,data}=mask.image;
   return data[Math.floor(height/2)*width+Math.floor(width/2)];
  };
  const desk={map:'classroom',yaw:0,deskX:.275,deskZ:-.60,x:.275,z:-1.44};
  lighting.setSeats([desk]);
  assert.ok(center()>140,'a desk shelters the tile beneath it');
  lighting.setSeats([{...desk,deskX:3,x:3}]);
  assert.equal(center(),0,'the old desk position becomes an open aisle');
  assert.equal(mask,lighting.seatShade);
  assert.match(shader.fragmentShader,/if\(dayRoom\)\s*\{[^{}]*float openFloor=smoothstep\([^;]+diffuseShelter\)/);
  assert.match(shader.fragmentShader,/returnedLight\*=1\.-[\d.]+\*openFloor\*roomSunVisibility/);
 }finally{material.dispose();dispose();}
});
