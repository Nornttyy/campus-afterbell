import test from 'node:test';
import assert from 'node:assert/strict';
import {coachFloorOcclusion} from '../dist/coach-finish93.js';
import {BUS,BUS_SEATS,COACH_CUSHION} from '../dist/bus-layout86.js';

function bake(deck){
 const w=1024,h=256,{body:b}=BUS;
 let bytes;
 coachFloorOcclusion({
   createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
   putImageData(image){bytes=image.data;}
 },w,h,deck);
 return (x,z)=>bytes[4*(Math.floor((x-b.minX)*w/(b.maxX-b.minX))+w*Math.floor((z-b.minZ)*h/(b.maxZ-b.minZ)))];
}
test('coach seats, frame, table and steps darken their own decks without closing the aisle or entrance',()=>{
 const lower=bake(0),upper=bake(1),{table:t,body,entry}=BUS;
 for(const s of BUS_SEATS.filter(s=>s.surface==='bus-seat')){
  const x=s.x+COACH_CUSHION[s.surface].centerZ;
  const sample=s.busDeck?upper:lower;
  assert.ok(sample(x+.14,s.z)<65);
  assert.ok(sample(x+.14,s.z)<sample(x+.34,s.z));
 }
 for(const f of BUS.flights){
  const near=(f.rise>0?f.minX:f.maxX)-f.rise*.055;
  const z=(f.minZ+f.maxZ)/2;
  assert.ok(lower(near,z)<100);
  assert.ok(lower(near,z)<lower(near-f.rise*.30,z));
 }
 for(const x of [-1,1])for(const z of [-1,1]){
  const leg=t.size/2-.09;
  assert.ok(upper(t.x+x*(leg+.035),t.z+z*leg)<65);
 }
 assert.ok(lower(t.x,t.z)>240);
 assert.ok(upper(t.x,t.z)<160);
 assert.ok(lower((entry.minX+entry.maxX)/2,body.maxZ-.13)>230);
 assert.ok(upper((entry.minX+entry.maxX)/2,body.maxZ-.13)<130);
});

import * as T from '../dist/vendor/three.module.js';
import {createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';
import {loadGeometry} from './gltf-geometry.mjs';

// Sample the skinned shin as well as the joint. A knee can look fine
// from the front even while the trouser leg exits under the cushion.
test('passenger knees and lower legs clear the rolled edge for all four student rigs',async()=>{
 const pad=COACH_CUSHION['bus-seat'],front=pad.centerZ+pad.depth/2;
 for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
  const actor=createRiggedStudent(await loadGeometry(file+'.glb'),{variant,seated:false,seed:5});
  actor.setMotion({seated:true,seatSurface:'bus-seat'});actor.setMood('riding');
  for(let i=0;i<=40;i++)actor.update(i/30);
  actor.group.updateMatrixWorld(true);
  for(const side of ['Left','Right']){
   const knee=actor.group.worldToLocal(actor.bones[side+'Leg'].getWorldPosition(new T.Vector3()));
   assert.ok(knee.y>pad.top&&knee.z>front+.06,variant+' '+side);
  }
  let samples=0;
  const vertex=new T.Vector3();
  actor.group.traverse(mesh=>{
   if(!mesh.isSkinnedMesh)return;
   mesh.skeleton.update();
   for(let i=0;i<mesh.geometry.attributes.position.count;i++){
    actor.group.worldToLocal(mesh.getVertexPosition(i,vertex).applyMatrix4(mesh.matrixWorld));
    if(Math.abs(vertex.x)<pad.width/2&&vertex.y>pad.top-.128&&vertex.y<pad.top-.063){
     assert.ok(vertex.z>front,variant+' shin intersects the front lip');
     samples++;
    }
   }
  });
  assert.ok(samples>0,variant+' must include vertices at seat height');
 }
});
