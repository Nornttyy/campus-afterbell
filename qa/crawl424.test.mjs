import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {CRAWL_TUNING as C,CRAWL_CYCLE,crawlContact,fitsCrawlHeight} from '../dist/crawl-profile.js';
import {CAMPUS_MAPS,actorBodyVolume,actorFloorHeight,createSeatLayout,createLayoutContext,moveInRoom,blocked} from '../dist/classroom-layout.js';
import {BUS,busBlocked} from '../dist/bus-layout86.js';
import {DORM_BEDS,DORM_SOLIDS} from '../dist/dorm-layout70.js';
import {HOTPOT_BRACE,hotpotLayout} from '../dist/hotpot-layout70.js';
import {playgroundForPlayers} from '../dist/playground-layout70.js';
import {sampleFirstPersonMotion,firstPersonEyeHeight,createFirstPersonView} from '../dist/first-person-view.js';
import {createHandAnimationRuntime} from '../dist/hand-animation-runtime59.js';
import {PUBLISHED_HAND_ANIMATIONS} from '../dist/published-hand-animations61.js';
import {createDeskHands} from '../dist/game-actors.js';
import {createStudentViewPose} from '../dist/student-view279.js';
import {createRiggedPalm,createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';
import {createSurfaceContacts} from '../dist/surface-contact281.js';
import {CampusRoom} from '../server/room-simulation.js';
import {loadGeometry} from './gltf-geometry.mjs';
const near=(a,b,epsilon=1e-6)=>assert.ok(Math.abs(a-b)<epsilon,a+' != '+b);
const student={id:1,x:9.9,z:0,seated:false,role:'student',yaw:0,crouched:true,captivity:'free'};

test('prone camera, body and hit volume agree relative to the local floor on each map',()=>{
 assert.equal(C.speed,.55);
 near(C.eyeHeight,.335);near(C.bodyMaxY,.69);near(C.clearance-C.bodyMaxY,.02);
 for(const map of CAMPUS_MAPS){
  const actor={...student,busDeck:map==='bus'?1:0};
  const floor=actorFloorHeight(actor,map),volume=actorBodyVolume(actor,map);
  near(firstPersonEyeHeight(actor),C.eyeHeight);
  near(volume.minY-floor,C.bodyMinY);
  near(volume.maxY-floor,C.bodyMaxY);
  assert.ok(C.bodyMinY<C.eyeHeight&&C.eyeHeight<C.bodyMaxY);
  const layout=createLayoutContext(createSeatLayout(73,null,map),{map});
  for(const s of layout.walkSolids)if(s.crawlUnder)assert.ok(fitsCrawlHeight(s.crawlClearance??s.minY),map+' '+s.id);
 }
});

test('only designated gaps that fit the body open to crawlers, and vaults retain their own route',()=>{
 const layout=createLayoutContext();
 const crosses=(height,tag,actor=student)=>{
  const solid={minX:9.45,maxX:10.35,minZ:.5,maxZ:.6,minY:height,maxY:1.1,crawlUnder:tag};
  layout.walkSolids=[solid];
  return moveInRoom(actor,0,1,.18,layout).z>.99;
 };
 assert.ok(crosses(C.bodyMaxY,true));
 assert.ok(!crosses(C.bodyMaxY-.001,true));
 assert.ok(!crosses(C.clearance,false));
 assert.ok(!crosses(C.clearance,true,{...student,crouched:false}));
 assert.ok(!crosses(C.clearance,true,{...student,id:-1}));
 assert.ok(!crosses(undefined,true));
 assert.ok(crosses(0,true,{...student,crouched:false,_vault:true,jumpHeight:.90}));
});

test('bunk frames, notice boards, dining braces and coach table leave 2 cm without moving the work surface',()=>{
 for(const bed of DORM_BEDS.filter(b=>!b.level)){
  const s=DORM_SOLIDS.find(v=>v.id==='dorm-platform-'+bed.bunkId+'-0');
  near(s.minY,C.clearance);near(s.maxY,bed.supportHeight);
 }
 for(const count of [4,8,16,28]){
  const field=playgroundForPlayers(count);
  for(const n of field.notices)near(n.centerY-(n.height+.12)/2,C.clearance);
 }
 near(HOTPOT_BRACE.bottom,C.clearance);
 for(const seed of [6,73]){
  const plan=hotpotLayout(seed);
  const braces=plan.solids.filter(v=>v.id.startsWith('hotpot-brace-'));
  assert.equal(braces.length,plan.seats.length);
  for(const brace of braces)near(brace.minY,C.clearance);
 }
 const t=BUS.table;
 near(t.top,.875);near(t.top-t.thickness,C.clearance);
 assert.ok(busBlocked(t.x,t.z,.18,1,{},false));
 assert.ok(!busBlocked(t.x,t.z,.18,1,{},true));
});

test('camera settles in 100 ms, reverse motion unwinds a stride and a wall cannot drive a new stroke',()=>{
 const p={...student,crouched:false};
 let time=0,m=sampleFirstPersonMotion(null,p,time,true);
 const step=()=>m=sampleFirstPersonMotion(m,p,time+=1/60,true);
 for(const down of [true,false,true]){
  p.crouched=down;
  for(let i=0;i<6;i++)step();
  assert.equal(m.crawlBlend,Number(down));
  assert.ok(m.crawlTransition);
 }
 p.z+=.08;step();near(m.crawlPhase,.08/CRAWL_CYCLE);
 for(let i=0;i<20;i++)step();
 assert.equal(m.amount,0);near(m.crawlPhase,.08/CRAWL_CYCLE);
 p.z-=.08;step();near(m.crawlPhase,0);
 p.z+=4;step();near(m.crawlPhase,0);
 for(let i=-60;i<=60;i++){
  const a=crawlContact(i/60),b=crawlContact(i/60+.5);
  assert.ok(a.lift<1e-7||b.lift<1e-7,'both hands left the floor');
  near(a.sweep,crawlContact(i/60+1).sweep);
 }
});

function skinSamples(group){
 const meshes=[],v=new T.Vector3();
 group.traverseVisible(o=>{
  if(!o.isSkinnedMesh)return;
  const {geometry:g}=o;
  meshes.push([o,g.index?[...new Set(g.index.array)]:Array.from({length:g.attributes.position.count},(_,i)=>i)]);
 });
 assert.ok(meshes.length);
 return ()=>{
  group.updateWorldMatrix(true,true);
  let low=Infinity,high=-Infinity;
  for(const [mesh,ids] of meshes)for(const i of ids){
   mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);
   low=Math.min(low,v.y);high=Math.max(high,v.y);
  }
  return {low,high};
 };
}

// A low wrist alone can mask an upright hand balancing on its thumb.
// Check the pads on both delivered hands while the student is at rest.
function checkPalmSupport(group){
 const pads=new Map(),v=new T.Vector3();
 group.updateWorldMatrix(true,true);
 group.traverseVisible(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const {skinIndex,skinWeight}=mesh.geometry.attributes;
  for(let i=0;i<skinIndex.count;i++){
   let joint=0;
   for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,joint))joint=j;
   const name=mesh.skeleton.bones[skinIndex.getComponent(i,joint)].name;
   const digit=name.match(/(Left|Right)Hand(Index|Middle|Pinky)/)?.[0];
   if(!digit)continue;
   mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);
   pads.set(digit,Math.min(pads.get(digit)??Infinity,v.y));
  }
 });
 assert.equal(pads.size,6);
 for(const [digit,height] of pads)assert.ok(height>-.001&&height<.012,digit+' support at '+height);
}


for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
 test(variant+' delivered skin stays below the new ceiling while reaching and looking around',async t=>{
  const a=createRiggedStudent(await loadGeometry(file+'.glb'),{variant,seated:false});
  t.after(()=>a.dispose?.());
  a.setMood('resting');
  const bounds=skinSamples(a.group);
  for(let i=0;i<46;i++){
   a.setMotion({seated:false,crawling:true,speed:i<4?0:C.speed,backwards:i>=26,lookPitch:i<21?1.3:-1.3,lookYaw:.7});
   a.update(i/30);
   if(i===3)checkPalmSupport(a.group);
   if(i<5)continue;
   const {low,high}=bounds();
   assert.ok(high<C.bodyMaxY,variant+' reaches '+high);
   assert.ok(low>-.001,variant+' sinks to '+low);
  }
 });
}

test('gameplay palms alternate floor contact with actual skinned vertices, leaving authored frames intact',async t=>{
 const copy=JSON.stringify(PUBLISHED_HAND_ANIMATIONS);
 const models=await Promise.all(['left','right'].map(name=>loadGeometry('student-hand-'+name+'-317.glb')));
 const hands=createDeskHands({studentView:createStudentViewPose(),createHand:(side,k)=>createRiggedPalm(models[side<0?0:1],side,k)});
 const runtime=createHandAnimationRuntime({bodyRelativeStanding:true,fadeDuration:0,storage:null,eventTarget:null,fallbackDocument:PUBLISHED_HAND_ANIMATIONS});
 t.after(()=>runtime.dispose());
 const cam=new T.PerspectiveCamera(),view=createFirstPersonView(null,cam,[hands.group]);
 const measure=['left','right'].map(name=>skinSamples(hands.getHand(name).group));
 const top=[0,0],p={...student,freeLook:true,character:'boy'};
 cam.position.y=C.eyeHeight;
 let motion;
 for(let i=0;i<=72;i++){
  const time=i/60;p.z=time*C.speed;cam.position.z=p.z;
  motion=sampleFirstPersonMotion(motion,p,time,true);
  const state={...p,eyeHeight:C.eyeHeight,movement:motion.amount,walkPhase:motion.phase,crawlPhase:motion.crawlPhase,crawlBlend:motion.crawlBlend};
  hands.update(time,{...state,animationPose:runtime.sample(state,time)});
  view.align(p,motion,cam.position);
  const low=measure.map(sample=>sample().low);
  assert.ok(Math.min(...low)>=-.002&&Math.min(...low)<.008,'lost contact at '+i+' '+low);
  for(let j=0;j<2;j++)top[j]=Math.max(top[j],low[j]);
 }
 assert.ok(top.every(y=>y>.034));
 assert.equal(JSON.stringify(PUBLISHED_HAND_ANIMATIONS),copy);
});

test('the palm contact follows the support plane and fades when a wrist lifts',()=>{
 const contacts=createSurfaceContacts(0),wrist=new T.Group(),matrix=new T.Matrix4();
 try{
  wrist.position.set(2,3.047,1);contacts.begin();
  contacts.palm(wrist,3,0,false,true);contacts.end();
  assert.equal(contacts.mesh.count,1);
  contacts.mesh.getMatrixAt(0,matrix);near(matrix.elements[13],3.005);
  wrist.position.y+=.15;contacts.begin();contacts.palm(wrist,3,0,false,true);contacts.end();
  assert.equal(contacts.mesh.count,0);
 }finally{contacts.mesh.geometry.dispose();contacts.mesh.material.dispose();contacts.mesh.dispose();}
});

test('the room keeps a released crawl under a bunk until the student emerges',()=>{
 const room=new CampusRoom({code:'424424',seed:73,map:'dorm'});
 const teacher=room.join({rolePreference:'teacher'}),s=room.join({name:'宿舍同学'});
 room.begin(teacher);
 for(let i=0;i<301;i++)room.tick(.1);
 const p=s.context.player,bed=DORM_BEDS[0];
 Object.assign(p,{x:bed.x,z:bed.z,seated:false,seatId:null,bedId:null,lying:false,captivity:'free',caught:false});
 assert.ok(blocked(p.x,p.z,.18,s.context.layout));
 const remote=()=>room.snapshot(teacher).students.find(u=>u.id===s.studentId).crouched;
 assert.ok(room.command(s,'setCrouch',[true]));
 assert.ok(room.command(s,'setCrouch',[false]));
 room.tick(1/60);assert.ok(remote());
 assert.equal(room.command(s,'jump',[]),false);assert.ok(remote());
 Object.assign(p,{x:bed.exitX,z:bed.exitZ});
 room.tick(.05);assert.equal(remote(),false);
});
