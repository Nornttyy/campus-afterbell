import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {CLASSROOM,CEILING_HEIGHT,teachingRoomHeight} from '../dist/classroom-layout.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

function uniforms(material){
 const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
 material.onBeforeCompile(shader);
 return shader.uniforms;
}

for(const map of ['classroom','hotpot'])test(map+' gathered curtain edges block the window-light mask while the neighbouring glass stays clear',t=>{
 const {campus,scene,dispose}=campusScene();
 t.after(dispose);
 campus.setMap(map);scene.updateMatrixWorld(true);
 const {width,height,data}=campus.daylight.windowMask.image;
 const read=z=>data[4*(Math.floor(height*2/CEILING_HEIGHT)*width+Math.floor(width*(z-CLASSROOM.minZ)/(CLASSROOM.maxZ-CLASSROOM.minZ)))];
 const panels=[];
 scene.traverseVisible(o=>{if(campus.curtains.includes(o))panels.push(new T.Box3().setFromObject(o,true));});
 assert.equal(panels.length,4);
 panels.sort((a,b)=>a.min.z-b.min.z);
 for(const [i,b] of panels.entries()){
  assert.ok(b.max.z-b.min.z>.6);
  assert.equal(read((b.min.z+b.max.z)/2),0);
  assert.ok(read(i%2?b.min.z-.25:b.max.z+.25)>230);
 }
});

test('lowering the tubes keeps the ceiling boundary fixed and restores the previous volume on other floors',t=>{
 const {campus,scene,dispose}=campusScene();
 t.after(dispose);
 const landing=scene.getObjectByName('classroom-maple-landing');
 campus.fluorescents.bind(landing);
 const u=uniforms(landing.material);
 for(const map of ['classroom','tiered','night','cleanup','computer','classroom']){
  const day=map!=='night',ordinary=map==='classroom';
  campus.setMap(map);campus.setDaylight(day);
  campus.daylight.setOrdinary(day,ordinary||map==='cleanup');
  const lift=campus.ceilingRig.position.y;
  campus.fluorescents.activate(day,map,lift,ordinary?lift:0);
  assert.equal(u.mapleDay.value,ordinary||map==='tiered');
  assert.equal(u.schoolTubesOn.value,day);
  if(!day)continue;
  assert.equal(u.schoolClassLift.value,ordinary?0:lift);
  assert.ok(Math.abs(u.schoolTubeHeights.value.z+u.schoolClassLift.value-teachingRoomHeight(map)-.035)<1e-6);
 }
});
