import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {CLASSROOM} from '../dist/classroom-layout.js';
import {applyDayMapLighting} from '../dist/room-lighting58.js';

test('brighten shaded surfaces without losing directional light, warm afternoon or cool cabin',()=>{
 const lights={ambient:new T.HemisphereLight(),sun:new T.DirectionalLight(),fill:new T.DirectionalLight(),teachingFill:new T.DirectionalLight(),ceilingMaterial:new T.MeshStandardMaterial()};
 let base;
 for(const map of ['classroom','exam','tiered','computer','cafeteria','toilet','hotpot','cleanup','bus','playground','classroom']){
  const profile=applyDayMapLighting(map,lights);
  const beam=lights.sun.intensity*profile.exposure;
  const sky=lights.ambient.intensity*profile.exposure;
  assert.ok(beam>4&&beam>sky&&beam/sky<2.4,map);
  assert.ok(sky>=(map==='playground'?2.8:3.45),map);
  if(map==='bus')assert.ok(sky>=4.5&&beam/sky<1.8);
  if(map==='cleanup')assert.ok(lights.sun.color.b<.4);
  if(map==='bus')assert.ok(lights.ambient.color.b>lights.ambient.color.r);
  if(map==='classroom'){
   assert.ok(beam>7&&beam<8&&sky>=4.3&&sky<4.7);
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
   const read=(x,z,channel=0)=>{
    const i=Math.floor((x-CLASSROOM.minX)/(CLASSROOM.maxX-CLASSROOM.minX)*width);
    const j=Math.floor((z-CLASSROOM.minZ)/(CLASSROOM.maxZ-CLASSROOM.minZ)*height);
    return data[2*(j*width+i)+channel];
   };
   for(const [x,z] of [[.563,-.394],[-.563,.394],[.225,-.84-.277],[-.225,-.84+.224]]){
    const a=x*Math.cos(yaw)+z*Math.sin(yaw),b=z*Math.cos(yaw)-x*Math.sin(yaw);
    assert.ok(read(a,b)>225);
    assert.ok(read(a+.09,b)<15);
   }
   assert.equal(read(0,0),0);
   assert.equal(data.length,width*height*2);
   // The desk rotates but the broad source of light stays by the windows.
   const foot=[.563,-.563].flatMap(x=>[.394,-.394].map(z=>[x*Math.cos(yaw)+z*Math.sin(yaw),z*Math.cos(yaw)-x*Math.sin(yaw)]))
     .sort((a,b)=>b[0]-a[0])[0];
   const [u,v]=foot;
   assert.ok(read(u+.08,v-.03,1)>75);
   assert.ok(read(u+.08,v-.03,1)>read(u-.08,v+.03,1));
   assert.ok(read(u+.08,v-.03,0)<24);
   for(const map of ['exam','cafeteria','cleanup']){
    light.setSeats([{...desk,map,standing:map==='cleanup'}]);
    assert.ok(read(u,v)>225,'desk foot stays on the floor in '+map);
    const x=.225,z=-.84-.277;
    const foot=read(x*Math.cos(yaw)+z*Math.sin(yaw),z*Math.cos(yaw)-x*Math.sin(yaw));
    assert.equal(foot>225,map!=='cleanup','only grounded chairs have foot contacts');
   }
   light.setSeats([{...desk,map:'night'}]);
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
   const sample=(z,y,channel=0)=>data[channel+4*(Math.floor((z-CLASSROOM.minZ)*width/(CLASSROOM.maxZ-CLASSROOM.minZ))+width*Math.floor(y*height/4.51))];
   assert.ok(sample(-5.913,2)<10&&sample(-5.80,2)>245);
   for(const y of [1.18,3.50]){
    assert.ok(sample(-6.38,y)>245,'the glass still reflects the full sky');
    assert.ok(sample(-6.38,y,1)<10,'the direct beam is shorter than the full window');
   }
   for(const y of [1.54,2.06,2.59,3.25])assert.ok(sample(-6.38,y,1)>245);
   assert.ok(sample(-6.38,3)<10&&sample(-6.38,3.10)>245);
  }
 }finally{dispose();}
});

test('occlusion fades from a drawer toward its open side and follows rotated pairs',()=>{
 const {campus,dispose}=campusScene();
 try{
  const light=campus.daylight;
  const {width,height,data}=light.seatShade.image;
  for(const yaw of [0,Math.PI/4,Math.PI/2,Math.PI]){
   const desk={map:'classroom',deskX:0,deskZ:0,standing:true,yaw};
   light.setSeats([desk]);
   const read=(s)=>{
    const i=Math.floor((s*Math.sin(yaw)-CLASSROOM.minX)*width/(CLASSROOM.maxX-CLASSROOM.minX));
    const j=Math.floor((s*Math.cos(yaw)-CLASSROOM.minZ)*height/(CLASSROOM.maxZ-CLASSROOM.minZ));
    return data[j*width+i];
   };
   const samples=[0,.18,.36,.55,.75,1,1.5].map(read);
   assert.ok(samples.every((v,i)=>!i||samples[i-1]>v),String(samples));
   const single=read(.55);
   light.setSeats([desk,{...desk,deskX:1.1*Math.sin(yaw),deskZ:1.1*Math.cos(yaw)}]);
   assert.ok(read(.55)>single&&read(.55)<240);
  }
 }finally{dispose();}
});

test('ordinary classroom has its own west wall, masks and curtains on a round trip',()=>{
 const {campus,scene,dispose}=campusScene();
 try{
  const room=scene.getObjectByName('classroom-west-day');
  const others=scene.getObjectByName('classroom-west-shared');
  let original;
  for(const map of ['classroom','cleanup','exam','computer','cafeteria','classroom']){
   campus.setMap(map);
   const ordinary=map==='classroom';
   assert.equal(room.visible,ordinary);
   assert.equal(others.visible,!ordinary);
   const glass=campus.daylight.windowMask;
   if(!original)original=glass;
   assert.equal(glass===original,ordinary);
   const curtains=[];
   scene.traverseVisible(o=>{if(campus.curtains.includes(o))curtains.push(o.position.z);});
   assert.equal(curtains.length,4);
   assert.ok(Math.abs(Math.min(...curtains)-(ordinary?-7.14:-8.0733))<.01);
  }
 }finally{dispose();}
});
