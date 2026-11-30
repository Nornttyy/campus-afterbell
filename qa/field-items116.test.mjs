import test from 'node:test';
import assert from 'node:assert/strict';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {advanceLoose,spawnLoose,takeLoose,nextSnack,GROUND_ITEM_SCALE} from '../dist/field-items116.js';
import {PLAYGROUND_LAYOUT} from '../dist/playground-layout70.js';
import {createThrowableProjectile} from '../dist/projectile-effects-rules.js';
import {stepSmokeProjectile} from '../dist/smoke-physics.js';

function field(){
 const r=new ClassroomRound({map:'playground'});r.start();
 Object.assign(r.player,{x:PLAYGROUND_LAYOUT.track.cx+5.8,z:PLAYGROUND_LAYOUT.track.cz+8,seated:false});
 return r;
}
test('a flat packet rests on a lid and drops when its support is collected',()=>{
 const r=field(),p=r.player,drop=action=>Object.assign(spawnLoose(r,p,action),{x:p.x,z:p.z,y:1.25,yaw:0,vx:0,vy:0,vz:0});
 const settle=()=>{for(let i=0;i<240;i++)advanceLoose(r,1/60);};
 const base=drop('lunch');settle();const packet=drop('gum');settle();
 assert.ok(base.settled&&packet.settled);
 assert.ok(Math.abs(packet.y-base.y-.054*GROUND_ITEM_SCALE)<.002);
 assert.ok(takeLoose(r,base.id));settle();
 assert.ok(packet.settled&&Math.abs(packet.y-.075)<.002);
});
test('an off-centre impact transfers motion between two loose bodies',()=>{
 const r=field(),p=r.player;
 const drop=(action,x,z,vx)=>Object.assign(spawnLoose(r,p,action),{x:p.x+x,z:p.z+z,y:.09,yaw:0,vx,vy:0,vz:0});
 const target=drop('drink',0,0,0);
 for(let i=0;i<120;i++)advanceLoose(r,1/60);
 const start=target.x;
 drop('drink',-.24,.045,2.3);
 for(let i=0;i<90;i++)advanceLoose(r,1/60);
 assert.ok(target.x>start+.04,'the second can must move on impact');
 assert.ok(Math.abs(target.rotation[2])>.04,'the can should rotate as it rolls');
 assert.ok(Math.abs(Math.hypot(...target.rotation)-1)<1e-5);
});
test('two seconds on the vending switch always dispenses a new collectible, even beyond thirty on the floor',()=>{
 const r=field(),v=PLAYGROUND_LAYOUT.vending[0];Object.assign(r.player,{x:v.x+1.16,z:v.z});
 for(let i=0;i<34;i++){assert.ok(r.setFixtureUse(v.id));r._advanceFixtures(2);}
 assert.equal(r.groundItems.size,34);assert.equal(new Set(r.groundItems.keys()).size,34);
 const choices=new Set();for(let i=0;i<1000;i++){r._random=()=>i/1000;choices.add(nextSnack(r));}
 for(const k of ['flash','smoke','banana','chips','drink','noodles','burger'])assert.ok(choices.has(k),k);
});
test('upward aim reaches a higher apex than level aim and a vertical throw falls back under gravity',()=>{
 const r=field(),p=r.player;
 function arc(pitch){p.pitch=pitch;const obj=createThrowableProjectile(p,1,'smoke',1,r.map,r.layout);let top=obj.y;
 const start={x:obj.x,z:obj.z};for(let i=0;i<650&&obj.firstImpact===null;i++){stepSmokeProjectile(obj,.008,r.layout);top=Math.max(top,obj.y);}
 return {top,range:Math.hypot(start.x-obj.x,start.z-obj.z),impacted:obj.firstImpact!==null};}
 const level=arc(0),up=arc(-Math.PI/2);assert.ok(up.top>level.top+3);assert.ok(up.range<.02);assert.ok(up.impacted);
});

test('rotated can hulls remain on the field side of both corner walls',()=>{
 const round=field(),bounds=PLAYGROUND_LAYOUT.bounds;
 for(let i=0;i<8;i++)Object.assign(spawnLoose(round,round.player,'drink'),{
  x:bounds.maxX-.15-i*.035,z:bounds.maxZ-.18-i*.06,y:1.1+i*.04,vx:1.1,vy:0,vz:.9});
 for(let i=0;i<600;i++)advanceLoose(round,1/60);
 for(const can of round.groundItems.values()){
  const [x,y,z,w]=can.rotation,r=.044*GROUND_ITEM_SCALE,half=.066*GROUND_ITEM_SCALE;
  for(const [center,direction,vertical,wall] of [
   [can.x,2*(x*z+y*w),2*(x*y-z*w),bounds.maxX],
   [can.z,1-2*(x*x+y*y),2*(y*z+x*w),bounds.maxZ]]){
   const projected=r*Math.sqrt(Math.max(0,1-direction*direction))+half*Math.abs(direction);
   assert.ok(center+(r-.075)*vertical+projected<=wall+.003);
  }
 }
});
