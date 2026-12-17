import test from 'node:test';
import assert from 'node:assert/strict';
import {campusScene} from './campus-geometry54-helpers.mjs';
import * as T from '../dist/vendor/three.module.js';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {toiletPlan,stallPoint} from '../dist/toilet-layout70.js';
import {advanceBoard} from '../dist/board-lesson93.js';
import {PLAYGROUND_LAYOUT as field} from '../dist/playground-layout70.js';
import {createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {applyRoomLighting,applyDayMapLighting,DAY_SUN_SCALE,ROOM_LIGHTING} from '../dist/room-lighting58.js';

test('reopening a bot cubicle starts a fresh five-second timer, human and empty cubicles stay open',()=>{
 const r=new ClassroomRound({map:'toilet',seed:74});r.start();
 const bot=r.students.find(a=>!a.isPlayer),stall=toiletPlan(r.seed).stalls[bot.seatId];
 Object.assign(r.player,stallPoint(stall,.59,1.59),{seated:false,seatId:null});
 assert.ok(r.toggleToiletDoor(stall.id));
 const tick=seconds=>{for(let n=0;n<Math.round(60*seconds);n++){r._sessionElapsed+=1/60;r._advanceFurniture(1/60);}};
 tick(3);assert.ok(r.toiletDoors[stall.id]>.99);
 r._setStallDoor(stall.id,false);r._setStallDoor(stall.id,true);
 tick(4.95);assert.equal(r._toiletDoorTargets[stall.id],true);
 tick(.1);assert.equal(r._toiletDoorTargets[stall.id],false);tick(1);assert.ok(r.toiletDoors[stall.id]<.01);
 for(const a of [{networkHuman:true,seated:true},{networkHuman:false,seated:false}]){
  Object.assign(bot,a);r._setStallDoor(stall.id,false);r._setStallDoor(stall.id,true);tick(6);
  assert.equal(r._toiletDoorTargets[stall.id],true);
 }
});
test('all three stall plans have uninterrupted rear walls and cycle on rematch',()=>{
 const r=new ClassroomRound({map:'toilet',seed:73}),patterns=new Set();
 for(let i=0;i<3;i++){
  patterns.add(r.seats[0].pattern);
  const p=toiletPlan(r.seed);
  for(const s of p.stalls){
   const spine=s.sharedBack?s.row-1:s.row;
   const wall=p.solids.find(b=>b.id==='toilet-rear-'+spine*p.columns);
   for(const dx of [-.84,.0,.84]){
    const v=stallPoint(s,dx,-1.19);
    assert.ok(v.x>=wall.minX-1e-8&&v.x<=wall.maxX+1e-8&&v.z>=wall.minZ-1e-8&&v.z<=wall.maxZ+1e-8);
   }
  }
  r._finishDismissal();
 }
 assert.equal(patterns.size,3);
});
test('a writing session keeps one lesson and a full cycle visits all twelve',()=>{
 const t={boardLesson:8},lessons=new Set();
 for(let i=0;i<12;i++){
  advanceBoard(t,.1,true);const id=t.boardLesson;lessons.add(id);
  advanceBoard(t,.2,true);assert.equal(t.boardLesson,id);advanceBoard(t,.05,false);
 }
 assert.equal(lessons.size,12);
});
test('supply station has a framed solid screen in front of its two carts',()=>{
 const cover=field.colliders.find(b=>b.id==='playground-supply-cover');
 assert.ok(cover.crawlUnder&&cover.minY>0&&cover.maxY>1.6);
 for(const cart of field.coolers.slice(1))assert.ok(cover.maxX<cart.x&&cover.minZ<cart.z&&cart.z<cover.maxZ);
});
for(const [variant,{file}] of Object.entries(STUDENT_ASSETS))test(variant+' observer holds the right hand still through five left-hand bites',async()=>{
 const actor=createRiggedStudent(await loadGeometry(file+'.glb'),{variant});
 let time=0;
 for(const seated of [true,false]){
  const state={carrying:true,heldAction:'chips',using:false,throwProgress:0,seated,speed:seated?0:1};
  actor.setMood('resting');actor.setMotion(state);
  for(let i=0;i<80;i++)actor.update(time+=1/60);
  const right=['RightArm','RightForeArm','RightHand','RightHandThumb2'].map(name=>actor.bones[name]);
  const baseline=right.map(b=>b.matrixWorld.clone()),left=actor.getHand('left'),base=left.position.clone();
  const prop=left.children.find(c=>c.visible&&c!==left);assert.ok(prop,'a snack must be held');
  assert.equal(prop.userData.printedAsset,'chips');
  const box=new T.Box3().setFromObject(prop,true),tip=new T.Vector3();
  actor.bones.LeftHandIndex3.getWorldPosition(tip);
  assert.ok(box.distanceToPoint(tip)<.045,'index finger must reach the held pouch');
  assert.ok(prop.position.y>.12,'leave the printed pouch exposed above the grip');
  const rel=prop.position.clone();let peaks=0,rising=false,last=base.y,highest=last;
  actor.setMood('chips');
  for(let i=0;i<=120;i++){
   actor.setMotion({...state,using:true,throwProgress:i/120});actor.update(time+=1/60);
   for(const [j,b] of right.entries())assert.ok(b.matrixWorld.elements.every((v,k)=>Math.abs(v-baseline[j].elements[k])<1e-6),'empty right arm drift');
   assert.ok(prop.visible&&prop.parent===left&&prop.position.distanceTo(rel)<1e-8);
   const y=left.position.y;if(rising&&y<last-1e-7)peaks++;rising=y>last+1e-7;last=y;highest=Math.max(y,highest);
  }
  assert.equal(peaks,5);assert.ok(highest>base.y+.035);
  assert.ok(left.position.distanceTo(base)<1e-6,'hand returns to the actual carry position');
  actor.setMotion({...state,restraint:'stunned',stunLeft:3});actor.update(time+=1/60);
  assert.ok(right.every(b=>b.matrixAutoUpdate),'stun releases pose immediately');
 }
 actor.dispose();
});
test('each daylight floor retains its own indirect light and three quarters of its direct sun after a blackout',()=>{
 const refs={scene:new T.Scene(),ambient:new T.HemisphereLight(),sun:new T.DirectionalLight(),fill:new T.DirectionalLight(),teachingFill:new T.DirectionalLight(),lampMat:new T.MeshStandardMaterial(),ceilingMaterial:new T.MeshStandardMaterial()};
 refs.scene.background=new T.Color();refs.scene.fog=new T.Fog(0,1,10);
 const day=new Map();
 for(const map of ['classroom','tiered','computer','toilet','hotpot','cafeteria','exam','playground','bus','cleanup']){
  const profile=applyDayMapLighting(map,refs);
  assert.ok(refs.ambient.intensity>ROOM_LIGHTING.night.ambient);
  assert.equal(refs.sun.intensity,profile.direct*DAY_SUN_SCALE);
  day.set(map,{ambient:refs.ambient.intensity,sun:refs.sun.color.clone(),ceiling:refs.ceilingMaterial.color.clone()});
  applyRoomLighting(true,refs);
  const night=ROOM_LIGHTING.night;
  assert.equal(refs.ambient.intensity,night.ambient);assert.equal(refs.fill.intensity,night.fill);
  assert.equal(refs.sun.intensity,night.sun);assert.equal(refs.ambient.groundColor.getHex(),new T.Color(night.ground).getHex());
 }
 assert.ok(day.get('classroom').ambient>day.get('playground').ambient);
 assert.ok(day.get('cleanup').sun.b<day.get('classroom').sun.b);
 assert.ok(day.get('toilet').ceiling.b>day.get('hotpot').ceiling.b);
 assert.equal(DAY_SUN_SCALE,.75);
});


test('classroom window light follows the active facade without recompiling a bound material',()=>{
 const {campus,dispose}=campusScene();
 try{
  const day=campus.daylight,wood=new T.MeshStandardMaterial();
  day.bind(wood,'fixture');
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
  wood.onBeforeCompile(shader);
  const window=shader.uniforms.campusWindow94,bounce=shader.uniforms.campusBounce88;
  const openWidth=y=>{
   const {data,width,height}=window.value.image,row=Math.floor(y/4.51*height);
   let widthInPixels=0;
   for(let x=0;x<width;x++)if(data[4*(row*width+x)]>128)widthInPixels++;
   return widthInPixels;
  };
  campus.setMap('classroom');const classroom=window.value,sky=bounce.value;
  const normalWidth=openWidth(1.95);assert.ok(normalWidth>100);
  campus.setMap('tiered');assert.ok(openWidth(1.95)>100);assert.equal(openWidth(3.38),0);
  campus.setMap('toilet');assert.equal(openWidth(1.95),0);assert.ok(openWidth(3.38)>0);assert.notEqual(bounce.value,sky);
  campus.setMap('hotpot');assert.ok(openWidth(1.95)>0&&openWidth(1.95)<normalWidth);
  campus.setMap('classroom');assert.equal(window.value,classroom);assert.equal(bounce.value,sky);
  wood.dispose();
 }finally{dispose();}
});
