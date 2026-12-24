import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {campusScene} from './campus-geometry54-helpers.mjs';
import assert from 'node:assert/strict';
import {ROLE_LOCKER} from '../dist/classroom-layout.js';
import {createSoloRound,switchSoloRole} from '../dist/solo-round.js';
import {createSessionUI} from '../dist/session-ui.js';
import {CampusRoom} from '../server/room-simulation.js';
import {createRolePortraits} from '../dist/role-figures57.js';
import {createRiggedStudent} from '../dist/student-assets.js';
import {createRiggedTeacher} from '../dist/imported-actors.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {mountDoubao} from '../dist/teacher-effects129.js';
import {GLTFLoader} from '../dist/vendor/addons/loaders/GLTFLoader.js';
import * as T from '../dist/vendor/three.module.js';

function solo(){const r=createSoloRound({seed:55,map:'night6',duration:420,target:83});r.start({gathering:true});return r;}
test('solo changing role keeps the exact lobby world, pose, settings and used lift',()=>{
 const r=solo();r.elevator.used=true;r.paused=true;r._sessionElapsed=19;Object.assign(r.player,{x:9.2,z:6.2,yaw:.42,pitch:.17});
 const seats=r.snapshot().seats,trip=r.elevator;
 const teacher=switchSoloRole(r,'teacher');assert.equal(teacher.snapshot().role,'teacher');assert.equal(teacher.paused,true);
 for(const k of ['seed','map','target','_defaultDuration','_sessionElapsed'])assert.equal(teacher[k],r[k],k);
 assert.equal(teacher.elevator,trip);assert.deepEqual(teacher.snapshot().seats,seats);assert.equal(teacher.stage,'gathering');
 const student=switchSoloRole(teacher,'student');assert.equal(student.snapshot().role,'student');assert.deepEqual(student.snapshot().seats,seats);assert.equal(student.elevator,trip);assert.equal(student._team.size,1);
 for(const k of ['x','z','yaw','pitch'])assert.equal(student.player[k],r.player[k]);
 teacher.stage='seating';assert.equal(switchSoloRole(teacher,'student'),null);teacher.stage='class';assert.equal(switchSoloRole(teacher,'student'),null);
 r.elevator.phase='travel';assert.equal(switchSoloRole(r,'teacher'),null);
});

test('network locker previews change immediately after command without assigning multiple actual teachers',()=>{
 const room=new CampusRoom({code:'570001',seed:73}),host=room.join({}),a=room.join({}),b=room.join({});
 room.command(a,'setPreference',[{rolePreference:'teacher'}]);room.command(b,'setPreference',[{rolePreference:'teacher'}]);
 assert.equal(room.snapshot(a).lobbyRole,'teacher');assert.equal(room.snapshot(host).students.find(s=>s.id===a.studentId).previewRole,'teacher');assert.equal(a.role,'student');
 room.begin(host);assert.ok([a,b].includes(room.teacherMember));assert.equal([...room.members.values()].filter(m=>m.role==='teacher').length,1);
 assert.equal(room.snapshot(a).lobbyRole,null);assert.throws(()=>room.command(a,'setPreference',[{rolePreference:'student'}]),/开始后/);
 room.sim.status='won';room.rematch(host);assert.equal(room.sim.stage,'gathering');room.command(a,'setPreference',[{rolePreference:'student'}]);room.command(b,'setPreference',[{rolePreference:'student'}]);room.begin(host);assert.ok([host,a,b].includes(room.teacherMember));
});

test('host settings are rejected during seating/class and guests cannot configure before or after class',()=>{
 const room=new CampusRoom({code:'570002',seed:73}),host=room.join({}),guest=room.join({});const values={duration:300,target:30};
 assert.throws(()=>room.configureRound(guest,values),/房主/);assert.equal(room.configureRound(host,values),true);room.begin(host);
 assert.throws(()=>room.configureRound(host,{duration:600,target:60}),/开局后/);room.sim.stage='class';assert.throws(()=>room.configureRound(host,values),/开局后/);
 room.sim.status='won';room.rematch(host);assert.equal(room.configureRound(host,{duration:1200,target:120}),true);assert.throws(()=>room.configureRound(guest,values),/房主/);
 const r=solo();r.pause(true);assert.equal(r.configureRound(values),true);assert.equal(r.paused,true);r.elevator.phase='travel';assert.equal(r.configureRound({duration:600,target:60}),false);r.elevator.phase='idle';r.stage='seating';assert.equal(r.configureRound(values),false);
});

function uiFixture({network=false,guest=false}={}){
 const saved=new Map(),nodes=new Map();
 class Element extends EventTarget{
  constructor(){super();this.nodes=new Map();this.children=[];this.style={};this.dataset={};this.attrs={};this.value='';this.open=false;this.firstElementChild={style:{}};}
  set id(value){this._id=value;nodes.set('#'+value,this);}get id(){return this._id;}
  set innerHTML(html){for(const m of html.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)){const n=new Element();n.id=m[1];n.value=m[0].match(/\bvalue="([^"]*)"/)?.[1]||'';const c=m[0].match(/data-choice="([^"]+)"/);if(c)n.dataset.choice=c[1];this.nodes.set('#'+n.id,n);}}
  querySelector(k){if(!this.nodes.has(k))this.nodes.set(k,new Element());return this.nodes.get(k);}
  querySelectorAll(s){return s==='[data-choice]'?[...this.nodes.values()].filter(n=>n.dataset.choice):[...this.nodes.values()].filter(n=>n.open);}
  append(n){this.children.push(n);}setAttribute(k,v){this.attrs[k]=v;}showModal(){this.open=true;}close(){this.open=false;}remove(){}reportValidity(){return false;}
 }
 const pause=new Element();pause.id='pause-dialog';pause.showModal();const document={activeElement:null,createElement:()=>new Element(),querySelector:s=>nodes.get(s)||null},root=new Element();
 for(const[name,value]of Object.entries({document,matchMedia:()=>({matches:false}),navigator:{maxTouchPoints:0}})){saved.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{value,writable:true,configurable:true});}
 const room=network?new CampusRoom({code:'570003',seed:73}):null,host=room?.join({}),peer=room?.join({}),member=guest?peer:host;let round=room?{room:room.publicRoom(member)}:solo(),resumed=0,suspended=0;
 const ui=createSessionUI({root,commands:{unlock(){},suspend(){suspended++;round.pause?.(true);},resumeLook(){resumed++;round.pause?.(false);},previews:appearance=>({student:'data:student',teacher:appearance==='doubao'?'data:doubao':'data:teacher'}),preference:(role,teacherAppearance)=>{if(room){room.command(member,'setPreference',[{rolePreference:role,teacherAppearance}]);return true;}const next=switchSoloRole(round,role);if(!next)return false;next.teacher.appearance=teacherAppearance;round=next;return true;},configure:settings=>room?room.configureRound(member,settings):round.configureRound(settings)}});
 const update=()=>{if(room)round.room=room.publicRoom(member);ui.update(room?room.snapshot(member):round.snapshot(),round);};update();
 return{ui,pause,nodes,room,host,member,update,get round(){return round;},get resumed(){return resumed;},get suspended(){return suspended;},click(id){nodes.get(id).dispatchEvent(new Event('click'));},type(id,value){nodes.get(id).value=String(value);nodes.get(id).dispatchEvent(new Event('input'));nodes.get(id).dispatchEvent(new Event('change'));},close(){ui.dispose();for(const[name,d]of saved)if(d)Object.defineProperty(globalThis,name,d);else delete globalThis[name];}};
}

test('real session locker click applies selected role once, closes and resumes view without a Done button',()=>{
 const f=uiFixture();try{assert.equal(f.nodes.has('#locker-close'),false);f.pause.close();assert.equal(f.ui.openLocker(),true);assert.equal(f.suspended,1);assert.equal(f.ui.modal,true);assert.equal(f.nodes.get('#locker-teacher-image').src,'data:teacher');f.click('#locker-teacher');assert.equal(f.round.snapshot().role,'teacher');assert.equal(f.ui.modal,false);assert.equal(f.resumed,1);assert.equal(f.round.paused,false);f.update();f.ui.openLocker();f.click('#locker-student');assert.equal(f.round.snapshot().role,'student');assert.equal(f.resumed,2);f.update();f.ui.openLocker();const q=new Event('keydown',{cancelable:true});Object.defineProperty(q,'code',{value:'KeyQ'});f.nodes.get('#locker-dialog').dispatchEvent(q);assert.equal(f.ui.modal,false);assert.equal(f.round.snapshot().role,'student');assert.equal(f.resumed,3);}finally{f.close();}
});

test('pause menu settings entry is clickable, edits paused solo, and returns to pause until Continue',()=>{
 const f=uiFixture();try{f.round.pause(true);f.update();assert.ok(f.pause.children.includes(f.nodes.get('#session-settings-open')));f.click('#session-settings-open');assert.equal(f.nodes.get('#session-settings').open,true);f.type('#session-duration',5);f.type('#session-target',30);assert.deepEqual(f.round.snapshot().settings,{duration:300,target:30,chalkStamina:false});assert.equal(f.round.paused,true);f.click('#session-settings-close');assert.equal(f.nodes.get('#session-settings').open,false);assert.equal(f.pause.open,true);assert.equal(f.resumed,0);f.round.stage='seating';f.update();assert.equal(f.nodes.get('#session-settings-open').hidden,true);assert.equal(f.ui.openSettings(),false);}finally{f.close();}
 const guest=uiFixture({network:true,guest:true});try{assert.equal(guest.nodes.get('#session-settings-open').hidden,false);assert.equal(guest.ui.openSettings(),true);assert.equal(guest.nodes.get('#session-room-title').disabled,true);}finally{guest.close();}
});

test('locker icons reuse the shipped rigs at original metric sizes, with no world attachment',async()=>{
 const boy=await loadGeometry('student-boy-v4.glb'),gltf=await loadGeometry('teacher-v2.glb');const student=createRiggedStudent(boy,{variant:'boy',metric:true,motionProfile:boy.parser.json.asset.extras.characters40,seated:false}),teacher=createRiggedTeacher(gltf);student.setMotion({seated:false,speed:0});student.setMood('resting');student.update(0,0);
 const figures=createRolePortraits({student,teacher});student.group.updateMatrixWorld(true);teacher.group.updateMatrixWorld(true);const height=o=>new T.Box3().setFromObject(o,true).getSize(new T.Vector3()).y;
 assert.ok(height(teacher.group)>height(student.group)*1.1);assert.deepEqual(student.group.scale.toArray(),[1,1,1]);assert.deepEqual(teacher.group.scale.toArray(),[1,1,1]);assert.equal(figures.group,undefined);assert.equal(figures.targets,undefined);assert.equal(teacher.group.parent,null);assert.equal(student.group.parent,null);figures.dispose();
});

test('the original physical cabinet remains the world target; no teacher/student figures replace it',async()=>{
 const f=campusScene();try{const targets=f.campus.getTargets().lockers;assert.equal(targets.length,1);assert.equal(targets[0].object.name,'role-changing-locker');assert.equal(targets[0].object.visible,true);assert.ok(targets[0].object.children.length>10);let skins=0;targets[0].object.traverse(o=>{if(o.isSkinnedMesh)skins++;});assert.equal(skins,0);assert.equal(f.scene.getObjectByName('role-changing-figures'),undefined);
 const source=await readFile(new URL('../dist/classroom.js',import.meta.url),'utf8');assert.doesNotMatch(source,/roleFigures|lockers\.splice|old\.object\.visible=false/);assert.match(source,/let rolePortraits=null;[\s\S]*function getRolePreviews\(\)/);
 }finally{f.dispose();}
});

test('centre crosshair hits each of the three locker doors and their role target',()=>{
 const f=campusScene();try{const locker=f.campus.getTargets().lockers[0].object;const direction=new T.Vector3(1,-Math.tan(.06),0).normalize();for(const z of[-.99,0,.99].map(offset=>ROLE_LOCKER.z+offset)){const ray=new T.Raycaster(new T.Vector3(ROLE_LOCKER.x-1.79,1.65,z),direction,0,2.5),hit=ray.intersectObject(locker,true)[0];assert.ok(hit,'centred crosshair must not pass through an empty door seam');assert.equal(locker.getObjectsByProperty('name','locker-door').length,3);assert.equal(hit.object.userData.campusTarget.type,'locker');const blocker=ray.intersectObject(f.scene,true).find(h=>!h.object.material.transparent);assert.equal(blocker.object,hit.object,'no invisible or through-wall target');}}
 finally{f.dispose();}
});

test('locker offers just the two roles, and obsolete solo skins cannot survive switching or reset',()=>{
 const f=uiFixture();
 try{
  f.round.teacher.appearance='doubao';f.update();f.pause.close();f.ui.openLocker();
  assert.equal(f.ui.modal,true);assert.equal(f.nodes.get('#locker-teacher-image').src,'data:teacher');
  assert.equal(f.nodes.has('#locker-doubao'),false);assert.equal(f.nodes.has('#locker-male'),false);
  assert.doesNotMatch(f.nodes.get('#locker-note').textContent,/外观/);
  f.click('#locker-teacher');assert.equal(f.round.snapshot().role,'teacher');
  assert.equal(f.round.teacher.variant,'male');assert.equal(f.round.teacher.appearance,'male');
  f.round.teacher.appearance='doubao';f.round.reset(42);assert.equal(f.round.teacher.appearance,'male');
  for(const role of ['teacher','student']){
   const r=createSoloRound({role,teacherAppearance:'doubao'});
   assert.equal(r.teacher.variant,'male');assert.equal(r.teacher.appearance,'male');
  }
 }finally{f.close();}
});

test('room converts a retired skin on join before sharing the lobby',()=>{
 const room=new CampusRoom({code:'570004',seed:75});
 const member=room.join({rolePreference:'teacher',teacherAppearance:'doubao'});
 assert.equal(member.teacherAppearance,'male');assert.equal(room.snapshot(member).teacher.appearance,'male');
});

test('legacy lobby preferences resolve to the same active teacher before and after the bell',()=>{
 const f=uiFixture({network:true,guest:true});
 try{
  f.pause.close();f.ui.openLocker();f.click('#locker-teacher');
  const {room,host,member}=f;
  assert.equal(room.snapshot(host).teacher.appearance,'male');
  assert.equal(room.snapshot(host).students.find(s=>s.id===member.studentId).previewTeacherAppearance,'male');
  room.command(member,'setPreference',[{character:'girl',teacherVariant:'doubao',teacherAppearance:'doubao'}]);
  assert.equal(room.snapshot(member).teacher.appearance,'male');
  room.begin(host);
  assert.equal(room.teacherMember,member);
  for(const m of [member,host]){
   const {teacher}=room.snapshot(m);assert.equal(teacher.appearance,'male');assert.equal(teacher.variant,'male');
  }
  assert.throws(()=>room.command(member,'setPreference',[{teacherAppearance:'male'}]),/开始后/);
 }finally{f.close();}
});

test('new homeroom skin loads once on demand, follows walk and preserves board and collar contact',async t=>{
 const actor=createRiggedTeacher(await loadGeometry('teacher-male300.glb'));
 const load=t.mock.method(GLTFLoader.prototype,'loadAsync',url=>{
  assert.match(url,/teacher-homeroom300\.glb$/);return loadGeometry('teacher-homeroom300.glb');
 });
 const skin=mountDoubao(actor.group,null,actor.alignAppearance),male=actor.group.children[0];
 skin({teacher:{appearance:'male'}});assert.equal(load.mock.callCount(),0);
 const [body,other]=await Promise.all([skin.prepare(),skin.prepare()]);
 assert.equal(load.mock.callCount(),1);assert.equal(body,other);assert.equal(body.visible,false);
 const point=o=>o.getWorldPosition(new T.Vector3());
 for(let i=0;i<36;i++){
  const writing=i>4&&i<20,carrying=i>=20;
  actor.update(i/10,{phase:writing?'board':'watching',speed:i>0&&i<5?2:0});
  if(carrying)actor.gripNeck(new T.Vector3(.28,1.32,.53),true);
  skin({teacher:{variant:'male',appearance:'doubao',writing,carriedId:carrying?0:null}},.1);
  actor.group.updateMatrixWorld(true);
  assert.equal(body.visible,true);assert.equal(male.visible,false);
  const side=carrying?'Left':'Right',wrist=body.getObjectByName('mixamorig'+side+'Hand');
  assert.ok(point(actor.getHand(side.toLowerCase())).distanceTo(point(wrist))<1e-5);
  if(i===0)assert.ok(Math.abs(new T.Box3().setFromObject(body,true).max.y-2.40)<.005);
  if(i===15||i===32){
   assert.equal(actor.chalk.visible,writing);assert.ok(point(actor.bones[side+'Hand']).distanceTo(point(wrist))<.005);
  }
 }
 skin({teacher:{appearance:'male'}});assert.equal(male.visible,true);assert.equal(body.visible,false);actor.dispose();
});

test('a pre-update host cannot re-enable a disabled preview or change a shared snapshot',async()=>{
 const {activeTeacherSnapshot}=await import('../dist/teacher-roster304.js');
 const previous=Object.freeze({teacher:Object.freeze({variant:'doubao',appearance:'doubao',carriedId:2})});
 const active=activeTeacherSnapshot(previous);
 assert.deepEqual(active.teacher,{variant:'male',appearance:'male',carriedId:2});
 assert.equal(activeTeacherSnapshot(active),active);
 assert.equal(activeTeacherSnapshot(null),null);
});

test('random role assignment ignores disabled skins from older members',()=>{
 for(const seed of [3,19,42,80]){
  const room=new CampusRoom({code:'570005',seed});
  const members=[room.join({}),room.join({})];
  for(const member of members){
   member.teacherAppearance='doubao';
   member.teacherVariant='doubao';
  }
  room.begin(members[0]);
  assert.equal(members.filter(m=>m.role==='teacher').length,1);
  for(const member of members){
   const {teacher}=room.snapshot(member);
   assert.equal(teacher.appearance,'male');
   assert.equal(teacher.variant,'male');
  }
 }
});
