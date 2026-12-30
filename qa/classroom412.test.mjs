import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {CLASSROOM,createSeatLayout,createLayoutContext,chairExit,walkRoute,blocked,deskReach} from '../dist/classroom-layout.js';
import {createSoloRound} from '../dist/solo-round.js';
import {placeDeskPen,TEXTBOOK,bookSpineHeight} from '../dist/study-book58.js';
import {STUDENT_ASSETS,createRiggedStudent} from '../dist/student-assets.js';
import {deskDrawerInset,drawerHandTarget} from '../dist/drawer-hand-target58.js';
import {deskRestSurface} from '../dist/desk-rest189.js';
import {setCharacterClassroomDay,setCharacterNight} from '../dist/character-materials.js';
import {prepareCast300} from '../dist/cast300.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {fittedStudent} from './fitted-student199.mjs';
import {loadGeometry} from './gltf-geometry.mjs';

const mid=(CLASSROOM.minX+CLASSROOM.maxX)/2;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
for(const [seed,pattern] of [[2,'facing-aisle'],[73,'pairs']]){
 test(pattern+' keeps all desks reachable and the book and pen within the same seated reach',()=>{
  const round=createSoloRound({role:'teacher',map:'classroom',seed});
  round.start({gathering:true});
  assert.ok(round.startBell());
  const seats=JSON.parse(JSON.stringify(round.snapshot().seats));
  assert.equal(seats[0].pattern,pattern);
  const ctx=createLayoutContext(seats),from={x:mid,z:-5.18};
  assert.ok(!blocked(from.x,from.z,.23,ctx));
  const pen=new T.Group();
  for(const seat of seats){
   const reach=deskReach(seat);
   close(reach,.744);
   close(deskDrawerInset(seat),.036);
   const target=amount=>drawerHandTarget({seats,map:'classroom',drawer:{open:true},amount,
    player:{...seat,seatId:seat.id,seatYaw:seat.yaw,seated:true}});
   close(target(1).centerZ,-.30);
   close(target(1).centerZ-target(0).centerZ,.40);
   close(seat.x+Math.sin(seat.yaw)*reach,seat.deskX);
   close(seat.z+Math.cos(seat.yaw)*reach,seat.deskZ);
   placeDeskPen(pen,reach);
   close(pen.position.z+reach,TEXTBOOK.flatSeatDistance+TEXTBOOK.leafHeight+.042);
   const exit=chairExit(seat,.23,ctx);
   assert.ok(exit&&!blocked(exit.x,exit.z,.23,ctx));
   const path=walkRoute(from,exit,.23,ctx);
   assert.ok(path.length,'inaccessible seat '+seat.id);
  }
  const targets=new Set(round.students.map(s=>s._targetSeatId));
  assert.equal(targets.size,round.students.length);
  if(pattern==='pairs'){
   assert.ok(!targets.has(26)&&!targets.has(27));
   assert.ok([24,25,28,29].every(id=>targets.has(id)));
   const aisle=(seats[26].deskX+seats[27].deskX)/2;
   close(aisle,(seats[20].deskX+seats[21].deskX)/2);
   for(let z=-7.24;z<-4.57;z+=.04)
    assert.ok(!blocked(aisle,z,.23,ctx),'lectern approach blocked at '+z);
  }else{
   for(const row of [8,16])for(const bank of [0,2]){
    const inner=i=>Math.abs(seats[i].x-mid)<Math.abs(seats[i].deskX-mid);
    const group=[row+bank,row+bank+1,row+bank+4,row+bank+5].filter(i=>targets.has(i));
    assert.ok(group.some(inner)&&group.some(i=>!inner(i)));
    assert.equal(group.filter(inner).length,group.length-1);
   }
  }
 });
}

test('older chair transforms and other classrooms retain their own distances',()=>{
 for(const map of ['night','cleanup','computer','classroom']){
  const seat=createSeatLayout(73,'single',map)[0];
  close(deskReach(seat),.78);
 }
 const legacy={map:'classroom',deskX:2,deskZ:-6,x:2,z:-5.22};
 close(deskReach(legacy),.78);
 close(deskDrawerInset(legacy),0);
 const pen=placeDeskPen(new T.Group());
 close(pen.position.z+.78,TEXTBOOK.flatSeatDistance+TEXTBOOK.leafHeight+.042);
});

for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
 test(variant+' keeps the jacket, arms and wrists clear of the closer desk through study changes',async t=>{
  const model=await fittedStudent(file,variant);
  const actor=createRiggedStudent(model,{variant,seated:true,metric:true});
  t.after(()=>actor.dispose());
  const book=new T.Group();
  book.position.set(0,bookSpineHeight(Math.PI/2),TEXTBOOK.seatDistance);
  book.rotation.x=Math.PI/2;
  actor.setStudyBook(book);
  const mesh=actor.group.getObjectsByProperty('isSkinnedMesh',true).find(m=>m.userData.cast300===variant);
  const used=[...new Set(mesh.geometry.index.array)],p=new T.Vector3();
  const point=bone=>actor.bones[bone].getWorldPosition(new T.Vector3());
  const restDesk=deskRestSurface('classroom');
  const centre=deskReach(createSeatLayout(2)[0]),lip=centre-.428;
  let time=0,hips,reach;
  for(const mood of ['listening','reading','writing','resting']){
   actor.setMood(mood);
   actor.setMotion({seated:true,classroomDesk:true,restDesk,lookPitch:mood==='reading'?.33:.085});
   for(let i=0;i<120;i++){
    actor.update(time+=1/60);
    actor.group.updateMatrixWorld(true);
    mesh.skeleton.update();
    for(const index of used){
     mesh.getVertexPosition(index,p).applyMatrix4(mesh.matrixWorld);
     if(Math.abs(p.x)<.60&&p.z>lip&&p.z<centre+.428&&p.y>.835&&p.y<.8749)
      assert.fail([variant,mood,i,index,'intersects the tabletop',p.toArray()].join(' '));
    }
   }
   const hip=point('Hips'),head=point('Head');
   if(mood==='reading'){
    hips=hip;reach=head.z;
    assert.ok(head.z>.28&&head.z<.38);
   }
   if(mood==='writing'){
    assert.ok(hip.distanceTo(hips)<.001);
    assert.ok(head.z<reach);
   }
  }
 });
}

test('daylight uses the same window, lamp and desk shadow maps for clothing and skin and releases them on exit',async t=>{
 const {campus,dispose}=campusScene();
 const {scene}=await loadGeometry('student-boy300.glb'),cast=prepareCast300(scene);
 t.after(()=>{setCharacterClassroomDay(false);cast.dispose();dispose();});
 campus.setMap('classroom');
 campus.daylight.setOrdinary(true,true);
 campus.setDaylight(true);
 setCharacterClassroomDay(true,new T.DirectionalLight(),new T.HemisphereLight(),campus.daylight);
 setCharacterNight(scene,false,true);
 const program={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader};
 scene.getObjectByName('student-boy300').material.onBeforeCompile(program);
 const {uniforms:u,fragmentShader:glsl}=program;
 assert.equal(u.actorClassDay.value,true);
 assert.equal(u.actorWindowMap.value,campus.daylight.map);
 assert.equal(u.actorLegShade.value,campus.daylight.legShade);
 const lamp=glsl.indexOf('float lamp=field.b'),shadow=glsl.indexOf('texture2D(actorLegShade');
 assert.ok(lamp>0&&shadow>lamp,'receiving the window light must not erase desk occlusion');
 assert.match(glsl,/classroomReturn=.*field\.r/);
 assert.match(glsl,/dot\(viewNormal,viewMatrix\[0\]\.xyz\)/);
 assert.match(glsl,/blueLight\*=mix\(.*sideShade/);
 assert.match(glsl,/sideShade=classroomShade/);
 setCharacterClassroomDay(false);
 assert.equal(u.actorClassDay.value,false);
 assert.equal(u.actorWindowMap.value,null);
 assert.equal(u.actorLegShade.value,null);
});
