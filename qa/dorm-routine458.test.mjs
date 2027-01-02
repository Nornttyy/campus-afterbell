import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.js';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {TeacherRound} from '../dist/teacher-rules.js';
import {CampusRoom} from '../server/room-simulation.js';
import {DORM_BEDS,DORM_ROOM_BOUNDS,DORM_REST_VIEW,DORM_BED_SIZE,DORM_PILLOW} from '../dist/dorm-layout70.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';
import {createSleeperPlacement} from '../dist/bed-pose78.js';

test('the side view rolls 75 degrees and sitting leaves the eye at the pillow end on every bunk',()=>{
 assert.ok(Math.abs(75+DORM_REST_VIEW.roll*180/Math.PI)<1e-7);
 assert.equal(DORM_BEDS.length,32);
 for(const b of DORM_BEDS){
  assert.ok(Math.hypot(b.x-b.headX,b.z-b.headZ)<DORM_PILLOW.width*.5);
  assert.ok(Math.abs((b.x-b.lieX)*Math.sin(b.yaw)+(b.z-b.lieZ)*Math.cos(b.yaw)+.70)<1e-6);
 }
});

test('quiet dorm pupils wake at different times, turn, then return to the same pillow without leaving bed',()=>{
 const r=new TeacherRound({map:'dorm',seed:73,target:10000});r.start();
 const quiet=r.students.filter(s=>!s.isTeammate);
 const watched=quiet.map(s=>({s,id:s.bedId,up:Infinity,angle:null}));
 for(let i=0;i<270;i++){
  r.step(.1);
  for(const rec of watched){
   const {s,id}=rec,bed=r.seats[id];
   assert.equal(s.bedId,id);assert.equal(s.seated,true);
   assert.equal(s.studyBookHeld,false);assert.equal(s.holding,false);
   assert.equal(s.x,s.lying?bed.lieX:bed.x);assert.equal(s.z,s.lying?bed.lieZ:bed.z);
   if(!s.lying){
    if(!Number.isFinite(rec.up)){rec.up=i;rec.angle=s.yaw;}
    if(Math.abs(Math.sin(rec.angle-s.yaw))>.21)rec.turned=true;
    assert.equal(s.seatYaw,bed.yaw);
   }else if(i>rec.up)rec.down=true;
  }
 }
 assert.ok(new Set(watched.map(a=>a.up)).size>=5);
 for(const rec of watched){assert.ok(rec.up>=14);assert.ok(rec.turned);assert.ok(rec.down);}
});

test('no dorm routine takes over a local student, another network player or a held item',()=>{
 const r=new ClassroomRound({map:'dorm',seed:71,target:10000});r.start();
 r._advanceTeacher=()=>{};r._perceive=()=>{};r._hear=()=>{};
 const p=r.player,remote=r.students.find(s=>s!==p&&!s.isTeammate);
 remote.networkHuman=true;
 r.setBedLying(false);p.yaw=.124;p.pitch=.3;
 for(let i=0;i<255;i++){if(i===50)r.dormLights=15;r.step(.1);}
 assert.equal(p.lying,false);assert.equal(p.yaw,.124);assert.equal(p.pitch,.3);
 assert.equal(remote.lying,true);
 assert.ok(r.students.some(s=>s.isTeammate&&s!==p&&Object.values(s.completed).some(n=>n>0)));
});

test('ordinary room snapshots carry the same bot turn to teacher and student, independent of player input',()=>{
 const room=new CampusRoom({code:'458110',map:'dorm',seed:73});
 const teacher=room.join({rolePreference:'teacher'}),guest=room.join({name:'guest'});
 room.begin(teacher);
 for(let i=0;i<305;i++)room.tick(.1);
 const seen=new Set();
 for(let i=0;i<95;i++){
  room.tick(.1);
  const view=room.snapshot(teacher),other=room.snapshot(guest);
  for(const s of view.students){
   if(!s.onBed||s.id===guest.studentId)continue;
   const g=other.students.find(p=>p.id===s.id);
   assert.deepEqual([s.lying,s.bedId,s.yaw,s.pitch],[g.lying,g.bedId,g.yaw,g.pitch]);
   if(!s.lying)seen.add(s.id);
  }
 }
 assert.ok(seen.size>=2);
});

for(const [variant,{file}] of Object.entries(STUDENT_ASSETS))
test(variant+' clears the upper slats and ceiling throughout a turn on both bunks',async t=>{
 const actor=createRiggedStudent(await loadGeometry(file+'.glb'),{variant,seated:true});
 t.after(()=>actor.dispose());
 const group=new T.Group(),place=createSleeperPlacement(),v=new T.Vector3();
 group.add(actor.group);
 const skin=[];
 actor.group.traverse(o=>{if(o.isSkinnedMesh)skin.push(o);});
 assert.ok(skin.length>0);
 let time=0;
 for(const level of [0,1]){
  const bed={...DORM_BEDS[level]};
  const top=level?DORM_ROOM_BOUNDS.height:DORM_BED_SIZE.upper-.64+.402-.019;
  for(const yaw of [-1.04,0,1.04])for(const pitch of [-.36,.50])for(let i=0;i<=12;i++){
   bed.rise=i/12;group.position.set(bed.x,bed.supportHeight,bed.z);
   place({group,variant},bed);
   actor.setMotion({onBed:true,lying:i===0,bedRise:bed.rise,bedLevel:level,lookYaw:yaw,lookPitch:pitch,seated:i>0});
   for(let n=0;n<(i?3:24);n++)actor.update(time+=1/60);
   group.updateMatrixWorld(true);
   let lo=Infinity,hi=-Infinity;
   for(const mesh of skin){
    mesh.skeleton.update();
    for(let j=0;j<mesh.geometry.attributes.position.count;j++){
     mesh.getVertexPosition(j,v).applyMatrix4(mesh.matrixWorld);
     lo=Math.min(lo,v.y);hi=Math.max(hi,v.y);
    }
   }
   assert.ok(lo>=bed.supportHeight-.018&&hi<top,'level '+level+' rise '+i+' occupied '+lo+' to '+hi);
  }
 }
});
