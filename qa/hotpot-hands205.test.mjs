import test from 'node:test';
import assert from 'node:assert/strict';
import {createDeskHands} from '../dist/game-actors.js';
import {createRiggedPalm,createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';
import {dishLabels} from '../dist/hotpot-food94.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {handSamplingRig,propSurface} from './whole-palm-geometry54.mjs';

test('authored carry and eat clips select the new serving before the first frame',async()=>{
 const models=await Promise.all(['left','right'].map(s=>loadGeometry('ponytail-hand-'+s+'-v2.glb')));
 const hands=createDeskHands({createHand:(side,scale)=>createRiggedPalm(models[side<0?0:1],side,scale)});
 const palm={position:[0,0,0],rotation:[0,0,0],curl:.8};
 for(const [action,clipId] of [['hotpotPlate','student-carry-food'],['hotpotBite','student-eat-food']]){
  for(const dish of Object.keys(dishLabels)){
   hands.update(0,{action,mealDish:dish,carrying:true,animationPose:{clipId,left:palm,right:palm}});
   assert.equal(hands.getProp(action).userData.dish,dish);
   assert.ok(hands.getProp(action).visible);
  }
 }
});

for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
 test(variant+' grips the rim or food surface during carry, eating and walking',async()=>{
  const actor=createRiggedStudent(await loadGeometry(file+'.glb'),{variant,seated:true});
  const skin=handSamplingRig({group:actor.group,setCurl(){}},{samples:1000});
  try{
   for(const kind of ['hotpotPlate','hotpotBite'])for(const dish of Object.keys(dishLabels)){
    for(const [seated,using] of [[true,false],[true,true],[false,false]]){
     actor.setMood(kind);
     actor.setMotion({seated,carrying:true,heldAction:kind,using,dish,speed:seated?0:1.2});
     for(let i=0;i<30;i++)actor.update(i/60);
     actor.group.updateMatrixWorld(true);
     let prop;
     actor.group.traverse(o=>{if(o.userData.foodStyle&&o.visible)prop=o;});
     assert.equal(prop?.userData.dish,dish);
     const surface=propSurface(prop),local=prop.matrixWorld.clone().invert().multiply(actor.group.matrixWorld);
     for(const digit of ['Thumb','Index']){
      const gaps=skin.points(digit).filter(p=>p.pad).map(p=>surface.query(p.applyMatrix4(local)).distance);
      assert.ok(Math.min(...gaps)<.004,kind+' '+dish+' '+digit+' misses the held surface');
     }
    }
   }
  }finally{actor.dispose();}
 });
}

test('an empty wrapper uses the original item’s grip while keeping its own mesh',async()=>{
 const models=await Promise.all(['left','right'].map(s=>loadGeometry('ponytail-hand-'+s+'-v2.glb')));
 const rig=()=>createDeskHands({createHand:(side,k)=>createRiggedPalm(models[side<0?0:1],side,k)});
 const food=rig(),waste=rig();
 for(const action of ['drink','chips','noodles','lunch']){
  for(let i=0;i<40;i++){
   const state={seated:false,movement:1,walkPhase:i*.2,carrying:true};
   food.update(i/60,{...state,action});waste.update(i/60,{...state,action:'foodWaste',mealDish:action});
  }
  food.group.updateMatrixWorld(true);waste.group.updateMatrixWorld(true);
  assert.ok(waste.getProp('foodWaste').visible);assert.equal(waste.getProp(action).visible,false);
  assert.equal(waste.getProp('foodWaste').userData.wasteKind,action);
  assert.deepEqual(waste.getProp('foodWaste').matrixWorld.elements,food.getProp(action).matrixWorld.elements);
 }
});
