import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {actorEyePosition} from '../dist/classroom-layout.js';
import {broomHooks,cleaningBins} from '../dist/cleanup215.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {createSoloRound} from '../dist/solo-round.js';
import {CampusRoom} from '../dist/room-simulation.js';

function aim(p,fixture,distance,y){
 const dx=distance*Math.sin(fixture.yaw),dz=distance*Math.cos(fixture.yaw);
 Object.assign(p,{x:fixture.x+dx,z:fixture.z+dz,seated:false,seatId:null});
 const eye=actorEyePosition(p,'cleanup');
 return [Math.atan2(-dx,-dz),Math.atan2(eye.y-y,Math.abs(distance))];
}

// Check the visible model, then send the same E intent as classroom-game.
async function prompt(state,fixture,id){
 const bin=id.startsWith('bin-'),p=state.player;
 const {scene}=await loadGeometry(bin?'cleanup-bin218.glb':'cleanup-broom215.glb');
 if(bin){
  scene.scale.set(.744/.550,.98/.712,.64/.585);
  scene.getObjectByName('bin-hinge').rotation.x=Math.PI/2;
 }else scene.scale.setScalar(1.38);
 scene.position.set(fixture.x,bin?0:.023,fixture.z);
 scene.rotation.y=fixture.yaw;
 scene.updateMatrixWorld(true);
 const eye=new Vector3().copy(actorEyePosition(p,'cleanup')),c=Math.cos(p.pitch);
 const dir=new Vector3(Math.sin(p.yaw)*c,-Math.sin(p.pitch),Math.cos(p.yaw)*c);
 const hit=new Raycaster(eye,dir,0,2.5).intersectObject(scene,true)[0];
 assert.ok(hit,'crosshair hits the actual '+id+' mesh');
 const intent=interactionIntent(state,{kind:bin?'clean-bin':'clean-hook',id},'E');
 assert.equal(intent.label,bin?'获取物品':'拿起扫帚');
 return intent;
}

test('solo E picks up a broom by its upper handle but not through the corridor wall',async()=>{
 const r=createSoloRound({map:'cleanup',role:'student',seed:73});r.start({gathering:true});
 const p=r.player;
 assert.ok(r.setLook(...aim(p,broomHooks[4],-.6,1.35)));
 assert.equal(r._clearWallSegment(p,broomHooks[4]),false);
 assert.equal(r.setFixtureUse('hook-4'),false);
 assert.ok(r.setLook(...aim(p,broomHooks[0],.6,1.35)));
 const intent=await prompt(r.snapshot(),broomHooks[0],'hook-0');
 assert.ok(r[intent.method](...intent.args));
 assert.equal(p.broomHook,0);
 // The rack is empty now, so the missing handle cannot be used to return it.
 assert.equal(r.setFixtureUse('hook-0'),false);
 assert.ok(r.setLook(...aim(p,broomHooks[0],.6,broomHooks[0].y)));
 assert.ok(r.setFixtureUse('hook-0'));
 assert.equal(p.broomHook,null);
});

test('a bin face within reach can be searched online and still checks range, aim and cooldown',async()=>{
 const room=new CampusRoom({code:'clean',map:'cleanup',seed:73});
 const host=room.join({rolePreference:'teacher'}),first=room.join({}),second=room.join({});
 room.begin(host);room.sim._beginClass();
 const p=first.context.player,bin=cleaningBins[1];
 assert.ok(room.command(first,'setLook',aim(p,bin,3,.65)));
 assert.equal(room.command(first,'setFixtureUse',['bin-1']),false);
 assert.ok(room.command(first,'setLook',aim(p,bin,2.5,.65)));
 const {method,args}=await prompt(room.snapshot(first),bin,'bin-1');
 assert.ok(room.command(first,method,args));
 room.tick(.25);
 assert.ok(room.snapshot(first).fixtureUse.progress>0);
 assert.ok(room.command(first,'setLook',[p.yaw+Math.PI,0]));
 room.tick(.05);
 assert.equal(room.snapshot(first).fixtureUse,null);
 assert.ok(room.command(first,'setLook',aim(p,bin,2.5,.65)));
 assert.ok(room.command(first,method,args));
 room.tick(2.05);
 assert.equal(room.snapshot(second).cleanup.ready[1],false);
 assert.equal(room.command(first,method,args),false);
 assert.ok(room.command(first,'setLook',aim(p,broomHooks[4],.6,1.35)));
 assert.ok(room.command(first,method,['hook-4']));
 assert.ok(room.command(second,'setLook',aim(second.context.player,broomHooks[4],.6,1.35)));
 assert.equal(room.command(second,method,['hook-4']),false);
});
