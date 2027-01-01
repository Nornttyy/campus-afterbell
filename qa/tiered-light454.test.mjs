import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {createSeatLayout,CLASSROOM,floorHeight} from '../dist/classroom-layout.js';
import {createFluorescentLighting} from '../dist/fluorescent-lighting262.js';

function sample({data,width:w,height:h},x,z,c=0,r=0){
 const dx=Math.floor(w*(x-CLASSROOM.minX)/(CLASSROOM.maxX-CLASSROOM.minX));
 const dz=Math.floor(h*(z-CLASSROOM.minZ)/(CLASSROOM.maxZ-CLASSROOM.minZ));
 let n=0;
 for(let i=dx-r;i<=dx+r;i++)for(let j=dz-r;j<=dz+r;j++) n=Math.max(n,data[(j*w+i)*(data.length/w/h)+c]);
 return n;
}

test('each lecture layout anchors tabletop, tube and rubber shadows to the actual steps and clears them on a night floor',t=>{
 const {campus,scene,dispose}=campusScene(),light=campus.daylight;
 const m=new T.MeshStandardMaterial();
 t.after(()=>{m.dispose();dispose();});
 light.bind(m,'floor');
 const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
 m.onBeforeCompile(shader);
 const visible=name=>{const a=[];scene.traverseVisible(o=>{if(o.name===name)a.push(o);});return a;};
 campus.setMap('tiered');campus.setDaylight(true);
 const windows=visible('school-door-transom');
 assert.equal(windows.length,2);
 assert.equal(visible('lecture-window-cap').length,2);
 assert.equal(visible('lecture-bell-pier').length,1);
 assert.equal(visible('standard-school-transoms').length,0);
 const plans=new Set();
 for(const seed of [16,74,75]){
  const seats=createSeatLayout(seed,null,'tiered');light.setSeats(seats);
  plans.add(seats[0].tierPlan);
  const foot=shader.uniforms.footContacts.value.image,low=light.legShade.image,shade=light.seatShade.image;
  assert.ok(foot.data.some((a,i)=>i%2&&a>0));
  for(const s of seats){
   const top=floorHeight(s.deskX,s.deskZ,'tiered',0,seats);
   assert.equal(sample(low,s.deskX,s.deskZ,1),Math.round(top*160));
   const centre=sample(shade,s.deskX,s.deskZ);
   assert.ok(centre>160&&centre<255,'soft occlusion under each top');
   const c=Math.cos(s.yaw),b=Math.sin(s.yaw);
   for(const x of [-.563,.563])for(const z of [-.394,.394]){
    assert.ok(sample(foot,s.deskX+c*x+b*z,s.deskZ-b*x+c*z,0,2)>160);
   }
  }
 }
 assert.equal(plans.size,3);
 campus.setMap('night');campus.setDaylight(false);
 light.setSeats(createSeatLayout(16,null,'night'));
 assert.ok(shader.uniforms.footContacts.value.image.data.every(a=>!a));
 assert.ok(light.legShade.image.data.every(a=>!a));
 assert.equal(visible('lecture-window-cap').length,0);
 assert.equal(visible('standard-school-transoms').length,1);
 campus.setMap('classroom');campus.setDaylight(true);
 light.setSeats(createSeatLayout(16,null,'classroom'));
 assert.ok(shader.uniforms.footContacts.value.image.data.some(a=>a>0));
 assert.ok(light.legShade.image.data.every((a,i)=>!(i%2)||!a));
});

test('moving a desktop up and down between terraces rebuilds all affected light cells and leaves no high shadow',t=>{
 const rooms=[-8,-4,0].map(x=>({minX:x-2,maxX:x+2,minZ:-2,maxZ:2,height:4.5,lamps:[{x,y:4,z:0}],power:6.9}));
 const assets=new Set(),light=createFluorescentLighting(rooms,assets);
 t.after(()=>{for(const a of assets)a.dispose?.();});
 const elevate=deskTop=>light.setClassroomDesks([{deskX:0,deskZ:0,yaw:0,deskTop}]);
 elevate(.875);light.activate(true,'tiered');
 const volume=Array.from(assets).find(a=>a.isData3DTexture),initial=volume.image.data.slice();
 elevate(2.135);
 assert.ok(volume.image.data.some((v,i)=>v!==initial[i]));
 elevate(.875);
 assert.deepEqual(volume.image.data,initial);
 assert.equal(Array.from(assets).filter(a=>a.isData3DTexture).length,1);
});
