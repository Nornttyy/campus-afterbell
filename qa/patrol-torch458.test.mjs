import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createRoomVariants} from '../dist/room-variants.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';
import {CampusRoom} from '../server/room-simulation.js';
import {createSoloRound} from '../dist/solo-round.js';
import {normalizeControls,actionForCode,rebindControl} from '../dist/control-settings64.js';
import {NetworkRound} from '../dist/network-client.js';

test('F defaults to the patrol torch without taking over a saved binding',()=>{
 assert.equal(actionForCode('KeyF',normalizeControls()),'torch');
 for(const action of ['interact','jump','gesture','use','skill']){
  const prefs=normalizeControls({keys:{[action]:'KeyF'}});
  assert.equal(actionForCode('KeyF',prefs),action);
  assert.equal(actionForCode(prefs.keys.torch,prefs),'torch');
  assert.notEqual(prefs.keys.torch,'KeyF');
  assert.ok(rebindControl(prefs,'torch','KeyN'));
  assert.deepEqual(normalizeControls(prefs),prefs);
 }
});
test('the command reaches the host only from a teacher on patrol, never toggling the room switches',()=>{
 for(const map of ['night','dorm','classroom']){
  const room=new CampusRoom({code:'458007',map,seed:73});
  const teacher=room.join({rolePreference:'teacher'}),student=room.join({name:'A'});
  room.begin(teacher);
  assert.equal(teacher.role,'teacher');
  assert.equal(room.command(teacher,'toggleTorch',[]),false);
  for(let i=0;i<305;i++)room.tick(.1);
  const s=()=>room.snapshot(student),t=()=>room.snapshot(teacher);
  assert.equal(t().stage,'class');
  assert.throws(()=>room.command(student,'toggleTorch',[]));
  assert.equal(room.command(teacher,'toggleTorch',[true]),false);
  const lit=t().dormLights,allowed=map!=='classroom';
  if(allowed)assert.equal(t().teacher.torchOn,true);
  const send=NetworkRound.prototype.toggleTorch.bind({command:(cmd,...args)=>room.command(teacher,cmd,args)});
  assert.equal(send(),allowed);
  room.tick(.1);
  assert.equal(t().teacher.torchOn,allowed?false:undefined);
  assert.equal(t().teacher.torchOn,s().teacher.torchOn);
  assert.equal(t().dormLights,lit);
  assert.equal(send(),allowed);
  assert.equal(s().teacher.torchOn,allowed?true:undefined);
 }
});
test('both views lose the real spotlight immediately and regain it on the next toggle',t=>{
 const scene=new T.Scene(),helpers=hotpotHelpers(scene),v=createRoomVariants({...helpers,scene});
 t.after(()=>{v.dispose();helpers.dispose();});
 for(const map of ['dorm','night']){
  v.setMap(map);
  const local=createSoloRound({map,role:'teacher',seed:73});
  local.start({gathering:true});local.startBell();local.step(31);
  local.dormLights=5;
  for(const on of [true,false,true,false]){
   const snap=local.snapshot();
   assert.equal(snap.teacher.torchOn,on);
   for(const role of ['teacher','student']){
    v.update({...snap,role},1/60);
    assert.equal(v.light.visible,on);
   }
   assert.equal(local.dormLights,5);
   assert.ok(local.toggleTorch());
  }
  local.toggleTorch();local.reset(74);
  assert.equal(local.snapshot().teacher.torchOn,true);
 }
});

import {createRiggedTeacher} from '../dist/imported-actors.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {countGripIntersections} from './whole-palm-geometry54.mjs';

test('a patrol changes only the left arm, preserves reach, and lowers the gripped torch with the normal step',async t=>{
 const make=async()=>createRiggedTeacher(await loadGeometry('teacher-male300.glb'));
 const lit=await make(),plain=await make();
 t.after(()=>{lit.dispose();plain.dispose();});
 const tube=lit.group.getObjectByName('teacher-patrol-torch'),v=()=>new T.Vector3();
 const wrist=lit.bones.LeftHand,ref=plain.bones.LeftHand;
 for(let i=0;i<192;i++){
  const time=i/60,p=.87*Math.sin(time*2),yaw=.32*Math.cos(2*time),on=i%96<48;
  const state={phase:'watching',speed:time>1?1.8:0,lookPitch:p,lookYaw:yaw};
  if(i===95||i===145){lit.castChalk(.42,true);plain.castChalk(.42,true);}
  if(i===103||i===153){lit.castChalk(0,true);plain.castChalk(0,true);}
  plain.update(time,state);lit.update(time,{...state,torchOn:on});
  lit.group.updateMatrixWorld(true);plain.group.updateMatrixWorld(true);
  assert.ok(tube.visible);
  for(const [key,b] of Object.entries(lit.bones)){
   if(key.startsWith('Right'))assert.ok(b.matrixWorld.equals(plain.bones[key].matrixWorld),key);
   if(['LeftArm','LeftForeArm','LeftHand'].includes(key))assert.ok(b.position.equals(plain.bones[key].position),key);
  }
  if(i%48>16){
   if(!on)assert.ok(wrist.matrixWorld.equals(ref.matrixWorld));
   else{
    const axis=tube.children[2].getWorldPosition(v()).sub(tube.getWorldPosition(v())).normalize();
    assert.ok(axis.dot(v().set(0,0,1).applyEuler(new T.Euler(p,yaw,0,'YXZ')))>.9999);
   }
  }
  if(i%13===0)lit.group.traverse(o=>{
   if(o.isSkinnedMesh){
    o.skeleton.update();assert.equal(countGripIntersections(o,tube),0);
   }
  });
 }
 lit.update(4,{phase:'watching'});assert.equal(tube.visible,false);
});
