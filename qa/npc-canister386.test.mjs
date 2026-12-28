import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';
import {STUDENT_ASSETS,createRiggedStudent} from '../dist/student-assets.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {propSurface} from './whole-palm-geometry54.mjs';

// The nearest fingertip vertex can be on the shell even when the rest of
// the finger passes through it. Sample the entire posed hand as well.
function checkGrip(actor,kind,label){
 actor.group.updateMatrixWorld(true);
 const prop=actor.getHand('left').children.find(p=>p.visible&&p.userData.throwableKind===kind);
 assert.ok(prop,label+' missing from left hand');
 assert.deepEqual(prop.scale.toArray(),[1,1,1]);
 const up=new Vector3(0,1,0).transformDirection(prop.matrixWorld);
 assert.ok(up.y>.4&&up.x<-.55,label+' cap should point up and inward');
 const surface=propSurface(prop),inverse=prop.matrixWorld.clone().invert(),point=new Vector3();
 const pads={Thumb:Infinity,Index:Infinity,Middle:Infinity,Pinky:Infinity};
 let deepest=0;
 actor.group.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  mesh.skeleton.update();
  const {skinIndex,skinWeight}=mesh.geometry.attributes;
  const bones=mesh.skeleton.bones.map(b=>b.name.match(/LeftHand(Thumb|Index|Middle|Pinky)?(\d)?$/));
  for(let i=0;i<skinIndex.count;i++){
   let strongest=0;
   for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,strongest))strongest=j;
   const hand=bones[skinIndex.getComponent(i,strongest)];
   if(!hand)continue;
   mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);
   const {signed,distance}=surface.query(point);
   deepest=Math.min(deepest,signed);
   if(hand[2]==='3')pads[hand[1]]=Math.min(pads[hand[1]],distance);
  }
 });
 assert.ok(deepest>-.001,label+' skin inside shell '+deepest);
 for(const [finger,gap] of Object.entries(pads)){
  assert.ok(gap<(finger==='Pinky'?.009:.004),label+' '+finger+' gap '+gap);
 }
}

test('all four students cradle each canister while seated and in motion, then let go',async()=>{
 for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
  const actor=createRiggedStudent(await loadGeometry(file+'.glb'),{variant});
  let t=0;
  try{
   for(const seated of [true,false])for(const kind of ['smoke','flash']){
    actor.setMood(seated?'resting':'standing');
    actor.setMotion({seated,speed:seated?0:3,carrying:true,heldAction:kind,throwProgress:seated?0:1});
    for(let i=0;i<90;i++)actor.update(t+=1/60);
    checkGrip(actor,kind,variant+' '+kind+(seated?' seated':' moving'));
    actor.setMotion({seated,carrying:false,throwAge:.016});
    actor.update(t+=1/60);
    assert.ok(!actor.getHand('left').children.some(o=>o.visible&&o.userData.throwableKind));
   }
  }finally{actor.dispose();}
 }
});
