import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, Scene, Vector3} from '../dist/vendor/three.module.js';
import {createRiggedStudent, STUDENT_ASSETS} from '../dist/student-assets.js';
import {createGestureArms, createSocialPose} from '../dist/social-pose93.js';
import {loadGeometry} from './gltf-geometry.mjs';

test('wheel gestures use the same articulated sleeves in both views and restore the walking skeleton',async()=>{
  const rig=createRiggedStudent(await loadGeometry(STUDENT_ASSETS.boy.file+'.glb'),{variant:'boy',seated:false});
  const scene=new Scene(), arms=createGestureArms(scene), pose=createSocialPose(rig);
  const at=name=>rig.bones[name].getWorldPosition(new Vector3());
  const initial=rig.bones.RightForeArm.quaternion.clone();
  try{
    pose.pose({id:'cross',start:0},0);
    assert.ok(at('LeftHand').x<at('RightHand').x,'wrists pass one another');
    assert.ok(at('LeftHandMiddle3').y>at('LeftHand').y,'fingers angle towards the cheek');
    assert.ok(arms.show(rig,new Group(),'cross'));
    const view=scene.children.find(o=>o.isSkinnedMesh);
    assert.ok(view.geometry.index.count>0);
    assert.ok(view.skeleton.bones.includes(rig.bones.RightHand));
    pose.restore();
    assert.ok(initial.angleTo(rig.bones.RightForeArm.quaternion)<1e-6);
    pose.pose({id:'edg',start:0},0);
    for(const digit of ['Middle','Index']){
      assert.ok(at('LeftHand'+digit+'3').y>at('LeftHand'+digit+'1').y);
      assert.ok(at('RightHand'+digit+'3').y<at('RightHand'+digit+'1').y);
    }
    const heelDifference=phase=>{
      pose.restore();pose.pose({id:'rex',start:0},phase/6.4);
      return at('LeftFoot').y-at('RightFoot').y;
    };
    assert.ok(heelDifference(Math.PI/2)>.12);
    assert.ok(heelDifference(3*Math.PI/2)<-.12);
    arms.show(null,new Group());assert.ok(scene.children.every(o=>!o.visible));
  }finally{arms.dispose();rig.dispose();}
});
