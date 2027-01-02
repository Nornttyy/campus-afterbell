import test from 'node:test';
import assert from 'node:assert/strict';
import {actorEyePosition,blocked} from '../dist/classroom-layout.js';
import {createSoloRound} from '../dist/solo-round.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {advanceClassLife,pupilLook,patrolLook} from '../dist/class-life461.js';
import {gestureById,gestureFrame,LOWER_TIME} from '../dist/gesture-rules436.js';
import {captureHeadLook} from '../dist/classroom.js';
import {ordinaryStudyState} from '../dist/npc-study58.js';

const span=values=>Math.max(...values)-Math.min(...values);
const near=(a,b,d=1e-4)=>assert.ok(Math.abs(a-b)<d,a+' vs '+b);
function aim(r,id){
 const a=r.students[id],p=r.player,yaw=a.seatYaw||0,c=Math.cos(yaw),s=Math.sin(yaw);
 const x=a.x+s*1.46+c*.26,z=a.z+c*1.46-s*.26;
 assert.ok(!blocked(x,z,.20,r.layout));
 Object.assign(p,{x,z,seated:false,seatId:null,yaw:Math.atan2(a.x-x,a.z-z),busDeck:a.busDeck??0});
 const from=actorEyePosition(p,r.map),to=actorEyePosition(a,r.map);
 p.pitch=Math.atan2(from.y-to.y,Math.hypot(x-to.x,z-to.z));
 r.setLook(p.yaw,p.pitch);
 assert.ok(r._canSee(p,a,r.smokes)&&!a.isPlayer&&!a.networkHuman);
 return a;
}
function setup(seed,id,role='teacher'){
 const r=createSoloRound({map:'classroom',role,seed});r.start();r.step(.17);
 return [r,aim(r,id)];
}
const trace=(r,id,n=90)=>Array.from({length:n},()=>r.step(1/30).students[id]);

test('real lessons: a passing glance is ignored, a sustained one can produce a two-beat nod, a shake, or no answer',()=>{
 const [r,a]=setup(4,0),xy=[a.x,a.z,a.seatId],q=trace(r,a.id);
 assert.ok(q.every(p=>p.seated&&p.mood==='listening'&&!p.gesture));
 assert.deepEqual([a.x,a.z,a.seatId],xy);
 assert.ok(q.slice(0,12).every(p=>Math.abs(p.pitch)<.08));
 const p=q.map(s=>s.pitch),turn=q.findIndex(s=>s.pitch<-.398);
 assert.ok(turn>12);
 const crests=p.filter((v,i)=>i>turn&&i<turn+26&&v>p[i-1]&&v>=p[i+1]);
 assert.equal(crests.length,2);
 assert.ok(crests[0]>crests[1]+.08&&crests[1]>-.33);
 near(p.at(-1),0);
 const [b,t]=setup(52,13),yaw=trace(b,t.id).slice(26,51).map(p=>p.yaw-t.seatYaw);
 assert.ok(span(yaw)>.43&&yaw.some(v=>v<0)&&yaw.some(v=>v>.3));
 const [c,u]=setup(8,9);
 assert.ok(trace(c,u.id).every(p=>Math.abs(p.pitch)<.08));
 const [d,f]=setup(4,0);d.step(.25);d.setLook(d.player.yaw+1.5,0);
 assert.ok(trace(d,f.id,54).every(p=>Math.abs(p.pitch)<.08));
});

test('no eye contact through smoke, when invisible, looking down, or while a pupil needs their hands',()=>{
 for(const mode of ['smoke','invisible','down','drawer','about-to-write']){
  const [r,a]=mode==='about-to-write'?setup(1,13):setup(4,0),p=r.player;
  if(mode==='invisible'){p.invisible=true;p._invisibleUntil=12;}
  if(mode==='down')r.setLook(p.yaw,1.38);
  if(mode==='drawer')Object.assign(a,{isTeammate:true,_decisionAt:Infinity,_drawerOpen:true,_studyDrawer:false});
  if(mode==='smoke')r.smokes.push({id:43,age:1,density:1,remaining:9,x:(a.x+p.x)/2,z:(a.z+p.z)/2,y:.84,radius:2});
  const views=trace(r,a.id,60);
  assert.ok(views.every(s=>s.pitch>-.1&&!s.gesture),mode);
  if(mode==='drawer')assert.ok(views.every(s=>s.drawerOpen));
  if(mode==='about-to-write')assert.ok(views.some(s=>s.mood==='writing'));
 }
});

test('player thumbs-up has its usual duration and one seated partner can answer after seeing it',()=>{
 const [r,a]=setup(37,15,'student');
 assert.ok(r.playGesture('like'));
 const views=trace(r,a.id,102),event=views.find(s=>s.gesture)?.gesture;
 assert.equal(event?.id,'like');
 assert.ok(event.at>r.player._gesture.at+.36&&event.duration>1&&event.duration<1.8);
 assert.ok(views.every(s=>s.seated&&(!s.gesture||s.gesture.at===event.at)));
 assert.ok(!views.at(-1).gesture);
 assert.ok(gestureFrame(event,event.at+.5).weight>.9);
 assert.equal(gestureFrame(event,event.at+event.duration+LOWER_TIME+.01),null);
 assert.equal(r.player._gesture.duration,undefined);
 assert.ok(gestureFrame(r.player._gesture,7));
 assert.equal(gestureById('like').duration,8);
});

test('both peers see one host decision even when their snapshot rates differ',()=>{
 const room=new CampusRoom({code:'461054',map:'classroom',seed:4});
 const a=room.join({name:'A',rolePreference:'teacher'}),b=room.join({name:'B'});
 assert.ok(room.begin(a));room.tick(30);room.tick(.17);
 assert.equal(a.role,'teacher');
 const p=aim(room.sim,0),v=[];
 for(let k=0;k<30;k++){
  room.tick(.1);
  for(let i=0;i<k%3;i++)room.snapshot(b);
  const x=room.snapshot(a).students[p.id],y=room.snapshot(b).students[p.id];
  assert.deepEqual([x.pitch,x.yaw,x.gesture],[y.pitch,y.yaw,y.gesture]);
  v.push(x.pitch);
 }
 assert.ok(Math.min(...v)<-.39);
 let reply=false;
 for(let i=0;i<90;i++){
  room.tick(.1);const actors=room.snapshot(a).students,events=actors.filter(p=>p.gesture);
  if(events.length){
   const g=events[0];
   assert.deepEqual(room.snapshot(b).students[g.id].gesture,g.gesture);
   assert.notEqual(g.id,b.context.player.id);
   reply=true;break;
  }
 }
 assert.ok(reply);
});

test('a stare selects only the front pupil and cannot reroll every time the pupil resumes listening',()=>{
 const [r,a]=setup(4,0),p=r.player;
 const behind={...a,id:45,x:a.x+(a.x-p.x)*.49,z:a.z+(a.z-p.z)*.49};
 r.students=[behind,a];r._sessionElapsed=0;
 a._studyFreeUntil=behind._studyFreeUntil=90;
 // Isolate host checks. Keep the front pupil in the same seat for 35 s.
 const run=n=>Array.from({length:n},()=>{
  r._sessionElapsed+=.05;advanceClassLife(r,.05);
  return [pupilLook(a).pitch,pupilLook(behind).pitch];
 });
 const first=run(58);
 assert.ok(first.some(([pitch])=>pitch<-.35)&&first.every(([,pitch])=>Math.abs(pitch)<.08));
 a._drawerOpen=true;run(26);a._drawerOpen=false;
 behind.visible=false;
 assert.ok(run(640).every(([pitch])=>Math.abs(pitch)<.08));
});

test('passing a wall or standing behind a pupil is not a signal; standing head turns leave the walking direction alone',()=>{
 const [r,a]=setup(4,0),p=r.player,body=a.seatYaw;
 Object.assign(a,{seated:false,seatId:null,yaw:body,mood:'standing',pitch:0});
 p.pitch=Math.atan2(2.07-1.53,1.48);
 r.students=[a];let blocked=true;
 const see=r._canSee.bind(r);r._canSee=(...args)=>!blocked&&see(...args);
 const run=n=>Array.from({length:n},()=>{
  r._sessionElapsed+=1/30;advanceClassLife(r,1/30);
  const v=pupilLook(a);
  return captureHeadLook({yaw:a.yaw,gazeYaw:v.yaw,pitch:v.pitch},a.yaw);
 });
 assert.ok(run(52).every(s=>Math.abs(s.pitch)<.01));
 blocked=false;a.yaw=body+Math.PI;
 assert.ok(run(49).every(s=>Math.abs(s.pitch)<.01));
 a.yaw=body;
 const nod=run(90);
 assert.ok(nod.some(s=>s.pitch<-.28&&s.yaw>.13));
 assert.equal(a.yaw,body);assert.equal(a.pitch,0);
});

test('incidental gestures are staggered and never stand up, stop reading, or score for a pupil',()=>{
 for(const map of ['classroom','playground','computer','bus','dorm']){
  const r=createSoloRound({role:'teacher',seed:73,map});r.start();
  const seen=new Set();
  for(let i=0;i<200;i++){
   r.step(.1);
   const events=r.students.filter(p=>p._gesture);
   assert.ok(events.length<=1);
   for(const a of events){
    assert.ok(!a._drawerOpen&&!a.studyBookHeld&&!a.holding&&!a._computerActive);
    assert.ok(a.seated||map==='playground');
    assert.ok(!gestureById(a._gesture.id).full||map==='playground');
    if(!a.isTeammate)assert.equal(a._earnedPoints||0,0);
    seen.add(a._gesture.at);
   }
  }
  if(map==='dorm')assert.equal(seen.size,0);
  else assert.ok(seen.size>=1&&seen.size<4,map);
 }
});

test('study rhythm varies across pupils and cycles; patrol pauses, then changes direction gradually',()=>{
 function rhythm(id){
  const a={id,seated:true,seatYaw:0};
  return Array.from({length:370},(_,i)=>{
   const s=ordinaryStudyState(a,null,i*.2,73,'classroom');
   return s._drawerOpen?'drawer':s.mood;
  });
 }
 const a=rhythm(5);
 assert.deepEqual(a,rhythm(5));assert.notDeepEqual(a,rhythm(8));
 for(const activity of ['reading','writing','listening','drawer'])assert.ok(a.includes(activity));
 const at=t=>patrolLook({elapsed:t,seed:73},{since:0,arrivedAt:0},2,.8);
 near(at(0),2);near(at(.65),at(1));
 assert.ok(at(.65)<2&&at(2)>2);
});
