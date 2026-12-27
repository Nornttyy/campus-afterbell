import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Group} from '../dist/vendor/three.module.js';
import {COACH_CUSHION} from '../dist/bus-layout86.js';
import {STUDENT_ASSETS,createRiggedStudent} from '../dist/student-assets.js';
import {loadGeometry} from './gltf-geometry.mjs';

const pad=COACH_CUSHION['bus-seat'],lip=pad.centerZ+pad.depth/2;

for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
 test(variant+' keeps both arms bent and the hips supported through the coach idle cycle',async()=>{
  const source=await loadGeometry(file+'.glb');
  for(const seed of [4,5]){
   const actor=createRiggedStudent(source,{variant,seed,seated:false});
   const seat=new Group();
   seat.position.set(1.58,.7,-12.178);
   seat.rotation.y=seed%2?Math.PI/2:-Math.PI/2;
   seat.add(actor.group);seat.updateMatrixWorld(true);
   const point=name=>seat.worldToLocal(actor.bones[name].getWorldPosition(new Vector3()));
   actor.setMotion({seatSurface:'bus-seat',seated:true});
   actor.setMood('riding');
   for(let i=0;i<=130;i++){
    actor.update(i/10);
    if(i<15||i%5)continue;
    seat.updateMatrixWorld(true);
    const hip=point('Hips'),neck=point('Neck'),waist=point('Spine1');
    assert.ok(hip.z>pad.centerZ&&lip-hip.z>.14,'sitting on front edge');
    assert.ok(waist.z<hip.z-.01&&neck.z>waist.z+.02,'straightened torso');
    for(const side of ['Left','Right']){
     const joint=name=>point(side+name);
     const knee=joint('Leg'),thigh=joint('UpLeg'),foot=joint('Foot');
     assert.ok(knee.z>lip+.065&&knee.y>pad.top+.035,'knee too low or buried in pad');
     assert.ok(thigh.y-knee.y<.072&&foot.z-knee.z<.07,'leg pitches too far down or out');
     const elbow=joint('ForeArm'),wrist=joint('Hand'),knuckles=joint('HandMiddle1');
     const angle=joint('Arm').sub(elbow).angleTo(wrist.sub(elbow));
     assert.ok(angle>1.3&&angle<2.85,'locked or folded elbow');
     assert.ok(Math.abs(elbow.x)>.18&&Math.abs(knuckles.z-knee.z)<.075,'arm inside jacket or hand off lap');
    }
   }
   actor.dispose();
  }
 });
}
