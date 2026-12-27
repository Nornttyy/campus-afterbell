import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {CLASSROOM} from '../dist/classroom-layout.js';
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
  assert.match(shader.fragmentShader,/if\(dayRoom\)\s*\{[^{}]*openFloor=smoothstep\([^;]+diffuseShelter\)/);
  assert.doesNotMatch(shader.fragmentShader,/openFloor\*roomSunVisibility/);
  assert.match(shader.fragmentShader,/mix\(mix\(a,b,t.x\),mix\(c,d,t.x\),t.y\)/);
 }finally{material.dispose();dispose();}
});

test('the contact mask follows each chair foot through rotations and clears on map changes',()=>{
 const {campus,dispose}=campusScene();
 const mat=new T.MeshStandardMaterial();
 try{
  const light=campus.daylight;
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
  light.bind(mat,'floor');
  mat.onBeforeCompile(shader);
  for(const yaw of [0,Math.PI/2,Math.PI]){
   const desk={map:'classroom',deskX:0,deskZ:0,yaw,x:-Math.sin(yaw)*.84,z:-Math.cos(yaw)*.84};
   light.setSeats([desk]);
   const {data,width,height}=shader.uniforms.footContacts.value.image;
   const read=(x,z)=>{
    const i=Math.floor((x-CLASSROOM.minX)/(CLASSROOM.maxX-CLASSROOM.minX)*width);
    const j=Math.floor((z-CLASSROOM.minZ)/(CLASSROOM.maxZ-CLASSROOM.minZ)*height);
    return data[j*width+i];
   };
   for(const [x,z] of [[.532,-.325],[-.532,.325],[.225,-.84-.277],[-.225,-.84+.224]]){
    const a=x*Math.cos(yaw)+z*Math.sin(yaw),b=z*Math.cos(yaw)-x*Math.sin(yaw);
    assert.ok(read(a,b)>225);
    assert.ok(read(a+.09,b)<15);
   }
   assert.equal(read(0,0),0);
   light.setSeats([{...desk,map:'cleanup',standing:true}]);
   assert.ok(data.every(v=>v===0));
  }
 }finally{mat.dispose();dispose();}
});

test('the bright classroom projects one slim grid and restores the sash casters on exit',()=>{
 const {campus,scene,dispose}=campusScene();
 try{
  const trim=scene.getObjectByName('courtyard-sliding-trim');
  assert.ok(trim.children.length>0);
  for(const map of ['classroom','cleanup','exam','classroom']){
   campus.setMap(map);
   assert.ok(trim.children.every(m=>m.visible&&m.castShadow===(map!=='classroom')));
   const {data,width,height}=campus.daylight.windowMask.image;
   if(map!=='classroom')continue;
   const sample=(z,y)=>data[4*(Math.floor((z-CLASSROOM.minZ)*width/(CLASSROOM.maxZ-CLASSROOM.minZ))+width*Math.floor(y*height/4.51))];
   assert.ok(sample(-6.613,2)<10&&sample(-6.52,2)>245);
   assert.ok(sample(-6.38,3)<10&&sample(-6.38,3.10)>245);
  }
 }finally{dispose();}
});
