import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createFirstPersonView} from '../dist/first-person-view.js';
import {ROOM_LIGHTING} from '../dist/room-lighting58.js';
import {HALL} from '../dist/campus-ends.js';

function fixture(){
 const night=ROOM_LIGHTING.night;
 const world=new T.Scene(),sky=new T.HemisphereLight(night.sky,night.ground,night.ambient);
 const torch=new T.SpotLight('#fff4d5',50);
 world.add(sky,torch,torch.target);
 const renderer={autoClear:true,shadowMap:{enabled:false},clearDepth(){},render(){}};
 const view=createFirstPersonView(renderer,new T.PerspectiveCamera(),[new T.Group()],world);
 const local=view.scene.children.find(light=>light.isHemisphereLight);
 const beam=view.scene.children.find(light=>light.isSpotLight);
 view.setNight(true,false,'dorm');
 return {world,sky,torch,view,local,beam};
}

test('dorm foreground has warm diffuse return while the teacher beam remains external to the hand pass',()=>{
 const {sky,torch,view,local,beam}=fixture();
 const base=sky.clone();
 view.render();
 assert.ok(beam.visible,'a student can still be lit by the teacher');
 const student=local.clone();
 assert.ok(student.color.r>student.color.g&&student.color.g>student.color.b);
 assert.ok(student.color.r*student.intensity>sky.color.r*sky.intensity);
 view.render(torch);
 assert.equal(beam.visible,false);
 assert.equal(torch.visible,true);
 assert.ok(local.intensity>student.intensity);
 assert.ok(local.color.r>local.groundColor.r);
 assert.equal(sky.intensity,base.intensity);
 assert.ok(sky.color.equals(base.color)&&sky.groundColor.equals(base.groundColor));
 torch.visible=false;
 view.render(torch);
 assert.equal(local.intensity,student.intensity);
 assert.ok(local.color.equals(student.color));
});

test('dorm hand light follows the hallway transition on either side and resets for blackout and daylight',()=>{
 const {world,sky,torch,view,local}=fixture();
 const count=world.children.length;
 for(const [x,dir] of [[HALL.minX,1],[HALL.maxX,-1]]){
  const samples=[-1,0,1].map(d=>{
   view.anchor.position.x=x+dir*d;
   view.render(torch);
   return local.intensity;
  });
  assert.ok(samples[0]<samples[1]&&samples[1]<samples[2]);
  sky.intensity*=.5;
  view.render(torch);
  assert.equal(local.intensity,samples[2]*.5);
 }
 for(const [night,map] of [[true,'night'],[false,'dorm'],[false,'classroom']]){
  view.setNight(night,!night,map);
  view.render(torch);
  assert.equal(local.intensity,sky.intensity);
  assert.ok(local.color.equals(sky.color)&&local.groundColor.equals(sky.groundColor));
 }
 assert.equal(world.children.length,count);
});
