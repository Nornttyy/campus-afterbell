import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {blocked,moveInRoom,FIELD_GATE as gate,START_BELL_POSITION as bell} from '../dist/classroom-layout.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

test('field gate swaps at the hinge, and the tall surrounds do not stick through the mesh fence',()=>{
 const {campus,scene,dispose}=campusScene();
 try{
  campus.enclosure.visible=true;
  const hinge=campus.doors.get('front'),target=campus.getTargets().doors.find(t=>t.id==='front');
  for(const map of ['classroom','playground','exam','playground','classroom']){
   const field=map==='playground';
   campus.setMap(map);
   campus.setDoors({map,frontDoorClosed:true,doorMotion:{front:{amount:0,target:0}}});
   scene.updateMatrixWorld(true);
   assert.equal(hinge,target.object);
   assert.equal(hinge.children.length,1);
   assert.equal(hinge.scale.y,1);
   const bounds=new T.Box3().setFromObject(hinge);
   assert.ok(Math.abs(bounds.max.y-(field?gate.leafTop:3.02))<.0001);
   assert.equal(campus.doors.get('rear').visible,!field);
   let frames=0;
   scene.traverseVisible(o=>{if(o.name==='indoor-school-door-frames')frames++});
   assert.equal(frames,field?0:1);
   if(!field)continue;
   assert.ok(bounds.min.y>=gate.sill&&bounds.max.y<gate.head);
   const glass=hinge.getObjectByName('classroom-door-glass');
   const size=new T.Box3().setFromObject(glass).getSize(new T.Vector3());assert.ok(size.y>size.z);
   const surround=campus.landing1.getObjectByName('field-gate-surround');
   assert.ok(new T.Box3().setFromObject(surround).max.y<=2.08);
   for(const side of [-1,1]){
    const ray=new T.Raycaster(new T.Vector3(gate.x+side*.76,1.45,gate.z),new T.Vector3(-side,0,0),0,1.34);
    assert.equal(ray.intersectObject(hinge,true)[0]?.object,glass);
    assert.equal(glass.userData.campusTarget.id,'front');
    assert.equal(ray.intersectObject(surround,true).length,0);
   }
   campus.setDoors({map,doorMotion:{front:{amount:1,target:1}}});
   scene.updateMatrixWorld(true);
   const open=new T.Box3().setFromObject(hinge);
   assert.ok(open.min.z>gate.maxZ-.10 && open.max.x>8.84);
  }
 }finally{dispose()}
});

test('field entrance blocks before the bell then admits players from either side',()=>{
 const r=new ClassroomRound({map:'playground',seed:73});r.start({gathering:true});
 const ctx=r.layout,body=.20;
 assert.ok(blocked(gate.x+.10,gate.z,body,ctx));
 const obstacles=ctx.wallVolumes.filter(b=>b.doorId==='front');
 assert.ok(obstacles.length&&obstacles.every(b=>b.maxY===gate.leafTop));
 assert.ok(!ctx.wallVolumes.some(b=>b.doorId==='rear'));
 assert.equal(r.setSchoolDoor('front',false),false);
 Object.assign(r.player,{x:bell.x+1.17,z:bell.z+.35,yaw:Math.atan2(-1.17,-.35)});
 assert.ok(r.startBell());
 for(let i=0;i<18;i++)r.step(.1);
 assert.equal(ctx.doorMotion.front.amount,1);
 for(const side of [-1,1]){
  const target=moveInRoom({x:gate.x+side*1.3,z:gate.z},-side*2.6,0,body,ctx);
  assert.ok(Math.abs(target.x-(gate.x-side*1.3))<.001);
 }
});
