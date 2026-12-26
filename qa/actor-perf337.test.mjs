import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, Vector3, Quaternion, Matrix4} from '../dist/vendor/three.module.js';
import {STUDENT_ASSETS,createRiggedStudent} from '../dist/student-assets.js';
import {deskRestSurface} from '../dist/desk-rest189.js';
import {handFrame} from '../dist/hand-motion.js';
import {loadGeometry} from './gltf-geometry.mjs';

const poses=[
 ['resting',{seated:true,restDesk:deskRestSurface('classroom')}],
 ['writing',{seated:true}],
 ['computer',{seated:true}],
 ['resting',{seated:true,seatSurface:'bus-seat'}],
 ['resting',{seated:false,speed:1.75}],
 ['resting',{seated:false,crawling:true,speed:1.1}],
];

for(const variant of Object.keys(STUDENT_ASSETS)){
 test(variant+' updates both hand sockets under a moving parent without repeated full pose sampling',async t=>{
  const actor=createRiggedStudent(await loadGeometry(STUDENT_ASSETS[variant].file+'.glb'),{variant});
  t.after(()=>actor.dispose());
  const parent=new Group();
  parent.add(actor.group);
  let visits=0;
  parent.updateMatrix=function(){visits++;Group.prototype.updateMatrix.call(this);};
  let time=0;
  for(const [mood,settings] of poses){
   actor.setMood(mood);actor.setMotion({...settings,lookYaw:.21,lookPitch:.04});
   actor.update(time+=.16);
   parent.position.set(time,.25,-time);parent.rotation.y=1+time;
   visits=0;actor.update(time+=.16);
   // Budget parent-chain walks, not elapsed time on a particular CPU.
   const limit=settings.crawling?175:mood==='computer'?120:75;
   assert.ok(visits<limit,mood+' visited the root '+visits+' times');
   parent.updateMatrixWorld(true);
   for(const side of ['Left','Right']){
    const anchor=actor.getHand(side.toLowerCase());
    const origin=actor.bones[side+'Hand'].getWorldPosition(new Vector3());
    assert.ok(origin.distanceTo(anchor.getWorldPosition(new Vector3()))<1e-7);
    const frame=handFrame(actor.bones,side);
    const basis=new Matrix4().makeBasis(frame.across,frame.along,frame.normal);
    const expected=new Quaternion().setFromRotationMatrix(basis);
    assert.ok(expected.angleTo(anchor.getWorldQuaternion(new Quaternion()))<1e-6);
   }
  }
 });
}
