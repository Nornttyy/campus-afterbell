import {writingPageY,bookSpineHeight,TEXTBOOK} from '../dist/study-book58.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {propSurface} from './whole-palm-geometry54.mjs';
import {ordinaryStudyState} from '../dist/npc-study58.js';
import {createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';
import {createSoloRound} from '../dist/solo-round.js';
import {CampusRoom} from '../server/room-simulation.js';
import {loadGeometry} from './gltf-geometry.mjs';
const V=(...a)=>new T.Vector3(...a);
function bookSource(){const book=new T.Group();book.position.set(0,bookSpineHeight(Math.PI/2),TEXTBOOK.seatDistance);book.rotation.x=Math.PI/2;for(const sign of [-1,1]){const leaf=new T.Group();leaf.rotation.y=sign*TEXTBOOK.leafYaw;book.add(leaf);const page=new T.Mesh(new T.BoxGeometry(TEXTBOOK.leafWidth,TEXTBOOK.leafHeight,.018),new T.MeshStandardMaterial());page.position.set(sign*TEXTBOOK.leafWidth/2,TEXTBOOK.leafHeight/2,0);page.visible=false;page.userData.rigidInstanceSource=true;leaf.add(page);}return book;}
function bodySamples(actor){const samples=[];actor.group.updateMatrixWorld(true);actor.group.traverse(mesh=>{if(!mesh.isSkinnedMesh)return;const {skinIndex,skinWeight}=mesh.geometry.attributes;for(let i=0;i<skinIndex.count;i++){let max=-1,j=0;for(let k=0;k<4;k++)if(skinWeight.getComponent(i,k)>max){max=skinWeight.getComponent(i,k);j=skinIndex.getComponent(i,k);}const name=mesh.skeleton.bones[j].name;if(/Hand|Head/.test(name))samples.push({mesh,index:i,head:name.includes('Head'),side:name.includes('Left')?'Left':name.includes('Right')?'Right':null});}});return samples;}
for(const [variant,{file}]of Object.entries(STUDENT_ASSETS))test(`${variant}: real reading hands support original book, computer-idle never writes`,async t=>{
 const asset=await loadGeometry(file+'.glb'),fingerRest=new Map();asset.scene.traverse(b=>{if(b.isBone&&/Hand(?:Middle2|Thumb1)$/.test(b.name))fingerRest.set(b.name,b.quaternion.clone());});
 const actor=createRiggedStudent(asset,{variant,seated:true}),source=bookSource(),samples=bodySamples(actor),lengths=Object.entries(actor.bones).filter(([name])=>/^(Left|Right)(ForeArm|Hand)/.test(name)).map(([,b])=>[b,b.position.clone()]);actor.setStudyBook(source);actor.setMood('reading');actor.setMotion({seated:true,carrying:false,lookPitch:.08});let time=0,maxDeskDepth=0,maxBookDepth=0,minHandGap=Infinity,worstSideGap=0,headGap=Infinity;
 for(let f=0;f<480;f++){
  // A bot can keep its last downward drawer look while resuming reading.
  // Measure the real clipped pose as well as the ordinary reading pose.
  if(f===320)actor.setMotion({seated:true,carrying:false,lookPitch:1.18});
  actor.update(time+=1/60);if(f<180||f%20)continue;actor.group.updateMatrixWorld(true);const updated=new Set(),pages=[];actor.group.getObjectByName('held-study-book').traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();pages.push({mesh:o,box:o.geometry.boundingBox,inverse:o.matrixWorld.clone().invert()});assert.equal(o.visible,true);}});assert.equal(pages.length,2);assert.equal(actor.studyBookVisible(),true);assert.equal(actor.group.getObjectByName('held-writing-pencil').visible,false);const sideGap={Left:Infinity,Right:Infinity};
  for(const side of ['Left','Right']){const middle=actor.bones[side+'HandMiddle2'];assert.ok(middle.quaternion.angleTo(fingerRest.get(middle.name))>.3,'reading keeps fingers spread open instead of curling around cover');}
  for(const tip of Object.values(actor.diagnostics().gestures.readingTips))assert.ok(Math.abs(tip[0])>TEXTBOOK.leafWidth*.74,'hands hold near the book spine instead of its outer lower corners');
  for(const {mesh,index,head,side}of samples){if(!updated.has(mesh.skeleton)){updated.add(mesh.skeleton);mesh.skeleton.update();}const p=mesh.getVertexPosition(index,V()).applyMatrix4(mesh.matrixWorld);if(!head&&Math.abs(p.x)<.55&&p.z>.3557&&p.z<1.12)maxDeskDepth=Math.max(maxDeskDepth,.875-p.y);for(const {box,inverse}of pages){const q=p.clone().applyMatrix4(inverse);if(head)headGap=Math.min(headGap,box.distanceToPoint(q));else{const gap=box.distanceToPoint(q);minHandGap=Math.min(minHandGap,gap);if(side)sideGap[side]=Math.min(sideGap[side],gap);}if(box.containsPoint(q))maxBookDepth=Math.max(maxBookDepth,Math.min(q.x-box.min.x,box.max.x-q.x,q.y-box.min.y,box.max.y-q.y,q.z-box.min.z,box.max.z-q.z));}}
  worstSideGap=Math.max(worstSideGap,sideGap.Left,sideGap.Right);
  for(const [bone,p] of lengths){
   if(/(?:ForeArm|Hand)$/.test(bone.name)){
    const extension=bone.position.length()/p.length();
    assert.ok(extension>1.05&&extension<=1.851,'both reading arm segments should extend towards the cover');
    assert.ok(bone.position.clone().normalize().distanceTo(p.clone().normalize())<1e-5,'extension must follow the joint axis');
   }else assert.ok(bone.position.distanceTo(p)<.00002,'reading changes finger length');
  }
 }
 assert.ok(headGap>.012,'the face must stay behind the desk-supported book: '+headGap);
 // A reader reaches with the upper body, without sliding the hips to the
 // front lip or simply scaling the head up to close the gap to the page.
 const forward=part=>actor.group.worldToLocal(actor.bones[part].getWorldPosition(V())).z;
 const pelvis=forward('Hips'),shoulders=(forward('LeftArm')+forward('RightArm'))*.5;
 assert.ok(pelvis>0&&pelvis<.11,'pelvis stays supported near the middle of the seat');
 assert.ok(shoulders>pelvis+.07&&forward('Head')>shoulders+.035,'the torso and neck both incline toward the book');
 assert.ok(headGap<.18,'reader remains too far behind the book: '+headGap);
 assert.ok(worstSideGap<.008,`one reading hand floats away during breath ${worstSideGap}`);
 actor.setMood('computer-idle');for(let n=0;n<180;n++){actor.update(time+=1/60);assert.equal(actor.group.getObjectByName('held-writing-pencil').visible,false,'computer idle shows a pencil while changing pose');}assert.equal(actor.studyBookVisible(),false);for(const [bone,p] of lengths)assert.ok(bone.position.distanceTo(p)<.00002,'arm extension carried over into keyboard pose');assert.ok(actor.diagnostics().weights.Write<1e-8);assert.ok(actor.diagnostics().weights.Sit>.9999);
 actor.setMood('computer');for(let n=0;n<180;n++)actor.update(time+=1/60);assert.ok(actor.diagnostics().gestures.typingTips);actor.setMood('computer-idle');for(let n=0;n<180;n++)actor.update(time+=1/60);assert.equal(actor.diagnostics().gestures.typingTips,null);
 t.diagnostic(JSON.stringify({maxDeskDepth,maxBookDepth,minHandGap,worstSideGap,headGap}));actor.dispose();
});

for(const [variant,{file}] of Object.entries(STUDENT_ASSETS))test(variant+': writing on the first frame reaches across the notebook with the other hand on the page',async()=>{
 const actor=createRiggedStudent(await loadGeometry(file+'.glb'),{variant});
 let samples;
 const pen=actor.group.getObjectByName('school-writing-pen');
 actor.setStudyBook(bookSource());actor.setMood('reading');actor.setMotion({seated:true,lookPitch:.52});
 actor.update(1);actor.setMood('writing');
 const point=V(),closest=V(),shaft=new T.Line3();
 for(let frame=0;frame<150;frame++){
  actor.update(1+(frame+1)/60);
  if(frame%6)continue;
  actor.group.updateMatrixWorld(true);
  const nib=pen.localToWorld(V(0,-.0875,0));
  samples??=bodySamples(actor).filter(s=>s.head||s.side==='Left');
  shaft.set(nib,pen.localToWorld(V(0,.0815,0)));
  assert.ok(nib.z>.57&&nib.z<TEXTBOOK.flatSeatDistance+TEXTBOOK.leafHeight,'pen writes by the near edge');
  assert.ok(Math.abs(nib.y-writingPageY(nib.x))<.003,'pen leaves the sloping paper');
  let penGap=Infinity,supportGap=Infinity;
  for(const {mesh,index,head} of samples){
   mesh.getVertexPosition(index,point).applyMatrix4(mesh.matrixWorld);
   if(head){
    shaft.closestPointToPoint(point,true,closest);
    penGap=Math.min(penGap,closest.distanceTo(point)-.010);
   }else if(point.x>0&&point.x<TEXTBOOK.leafWidth*Math.cos(TEXTBOOK.leafYaw)&&
     point.z>TEXTBOOK.flatSeatDistance&&point.z<TEXTBOOK.flatSeatDistance+TEXTBOOK.leafHeight){
    supportGap=Math.min(supportGap,point.y-writingPageY(point.x));
   }
  }
  assert.ok(penGap>.025,'pen shaft touches face or glasses: '+penGap);
  assert.ok(Math.abs(supportGap)<.012,'supporting hand leaves the opposite page: '+supportGap);
 }
 actor.dispose();
});

test('ordinary study schedule alternates three useful actions without items or score and looks toward teacher',()=>{
 for(const id of [0,7,29]){
  const actor={id,x:0,z:0,seatYaw:0},teacher={x:3,z:2},moods=new Set(),directions=new Set();
  for(let elapsed=0;elapsed<75;elapsed+=.1){
   const s=ordinaryStudyState(actor,teacher,elapsed,42);
   moods.add(s.mood);assert.equal(s.holding,false);assert.equal(s.action,null);assert.equal(s._computerActive,false);
   if(s.mood==='listening')directions.add(s.yaw);
   const pc=ordinaryStudyState(actor,teacher,elapsed,42,true);
   assert.ok(['computer','computer-idle'].includes(pc.mood));assert.equal(pc.studyBookHeld,false);assert.equal(pc._computerApp,'photoshop');
  }
  assert.deepEqual([...moods].sort(),['listening','reading','writing']);
  assert.ok(directions.has(0)&&directions.has(Math.atan2(3,2)),'looks ahead and occasionally turns to the teacher');
 }
});

for(const map of ['classroom','computer'])test(`${map}: solo/network ordinary NPCs never use food, including initial and arrival paths`,()=>{
 const rooms=[createSoloRound({map,seed:73}),createSoloRound({map,seed:73,role:'teacher'})];const network=new CampusRoom({code:'580058',seed:73,map}),host=network.join({rolePreference:'teacher'}),guest=network.join({rolePreference:'student'});network.begin(host);
 for(const r of rooms){r.start();r._advanceTeacher=()=>{};r._perceive=()=>{};}
 const inspect=(snapshot)=>{for(const s of snapshot.students.filter(s=>!s.isTeammate&&!s.isPlayer)){if(!s.seated)continue;assert.equal(s.holding,false);if(map==='computer'){assert.ok(['computer','computer-idle'].includes(s.mood),s.mood);assert.equal(s.studyBookHeld,false);}else assert.ok(['listening','reading','writing'].includes(s.mood),s.mood);assert.equal(Object.values(s.completed).reduce((a,b)=>a+b,0),0);}};
 for(let f=0;f<700;f++){for(const r of rooms){r.step(.1);inspect(r.snapshot());}network.tick(.1);inspect(network.snapshot(guest));}
});

for(const [variant,{file}]of Object.entries(STUDENT_ASSETS))test(`${variant}: shared thick pen clears complete skin and larger strokes stay on actual page`,async t=>{
 const actor=createRiggedStudent(await loadGeometry(file+'.glb'),{variant}),samples=bodySamples(actor).filter(s=>!s.head),pen=actor.group.getObjectByName('school-writing-pen'),nibs=[];actor.setMood('writing');let time=0,maxDepth=0;
 for(let f=0;f<360;f++){actor.update(time+=1/60);if(f<180)continue;actor.group.updateMatrixWorld(true);const nib=pen.localToWorld(V(0,-.0875,0));nibs.push(nib);const page=writingPageY(nib.x);assert.ok(nib.z>TEXTBOOK.flatSeatDistance+.008&&nib.z<TEXTBOOK.flatSeatDistance+TEXTBOOK.leafHeight-.008&&Math.abs(nib.x)<TEXTBOOK.leafWidth*Math.cos(TEXTBOOK.leafYaw)-.008,'pen must land inside the printed page');assert.ok(Math.abs(nib.y-page)<.003,'actual shared pen nib left page');if(f%60)continue;const surface=propSurface(pen),inverse=pen.matrixWorld.clone().invert(),updated=new Set();for(const {mesh,index}of samples){if(!updated.has(mesh.skeleton)){mesh.skeleton.update();updated.add(mesh.skeleton);}const p=mesh.getVertexPosition(index,V()).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);maxDepth=Math.max(maxDepth,-surface.query(p).signed);}}
 const span=Math.max(...nibs.map(p=>p.x))-Math.min(...nibs.map(p=>p.x));assert.ok(span>.035,'writing barely moves across paper');assert.ok(maxDepth<.002,`thick school pen enters real skin ${maxDepth}`);assert.deepEqual(pen.scale.toArray(),[1,1,1]);
 actor.setMood('pen');actor.setMotion({seated:true,carrying:true,heldAction:'pen',penTwirling:true});for(let f=0;f<200;f++)actor.update(time+=1/60);let previousSpin=null,minSpin=Infinity,maxSpin=0,maxTwirlGap=0,maxTwirlDepth=0;for(let f=0;f<240;f++){actor.update(time+=1/60);actor.group.updateMatrixWorld(true);const axis=V(0,1,0).transformDirection(pen.matrixWorld);assert.ok(Math.abs(axis.y)<.0001,'pen twirls vertically instead of flat above desk');const spin=pen.getWorldQuaternion(new T.Quaternion());if(previousSpin){const turn=spin.angleTo(previousSpin);minSpin=Math.min(minSpin,turn);maxSpin=Math.max(maxSpin,turn);}previousSpin=spin;if(f%60===0){const surface=propSurface(pen),inverse=pen.matrixWorld.clone().invert(),updated=new Set();let nearest=Infinity;for(const {mesh,index,side}of samples){if(side!=='Right')continue;if(!updated.has(mesh.skeleton)){mesh.skeleton.update();updated.add(mesh.skeleton);}const p=mesh.getVertexPosition(index,V()).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse),distance=surface.query(p).signed;nearest=Math.min(nearest,Math.abs(distance));maxTwirlDepth=Math.max(maxTwirlDepth,-distance);}maxTwirlGap=Math.max(maxTwirlGap,nearest);}}assert.ok(maxTwirlGap<.006,`twirling pen loses real finger contact ${maxTwirlGap}`);assert.ok(maxTwirlDepth<.002,`horizontal twirl cuts through real knuckles ${maxTwirlDepth}`);assert.ok(minSpin<.0001&&maxSpin>.02,'twirling never settles into a finger catch between turns');
 t.diagnostic(JSON.stringify({maxDepth,strokeSpan:span,maxTwirlGap,maxTwirlDepth}));actor.dispose();
});

test('seated NPC samples a moving teacher and a real classmate in separate mouse strokes',()=>{
 const pupil={id:7,seatYaw:0,x:0,z:0,seated:true},teacher={x:2,z:3},peer={id:3,x:-1,z:.75,seated:true};
 const times={forward:0,teacher:0,peer:0};let steady=0;
 for(let tick=0;tick<60*40;tick++){
  teacher.x=2+Math.sin(tick*.02);
  const previous=pupil._studyLookSlot,priorYaw=pupil.yaw;
  Object.assign(pupil,ordinaryStudyState(pupil,teacher,tick/60,42,'classroom',true,[pupil,peer]));
  if(pupil._studyLookSlot==null)continue;
  if(pupil._studyLookSlot===previous){assert.equal(pupil.yaw,priorYaw);steady++;}
  times[pupil.yaw===0?'forward':pupil.yaw>0?'teacher':'peer']++;
 }
 assert.ok(times.forward>times.teacher&&times.teacher>0&&times.peer>0);
 assert.ok(steady>60);
});

test('sitting down levels the camera once and leaves subsequent mouse look in control',()=>{
 const round=createSoloRound({map:'classroom',seed:73});round.start();
 const seat=round.seats[round.player.seatId];assert.equal(round.interact(),'stood');
 round.setLook(seat.yaw+.56,1.19);assert.equal(round.interact(seat.id),'seated');
 assert.equal(round.snapshot().player.pitch,0);assert.equal(round.player.yaw,seat.yaw);
 round.setLook(seat.yaw-.4,.62);round.step(.4);assert.equal(round.player.pitch,.62);
});
