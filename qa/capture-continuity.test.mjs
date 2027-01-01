import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {POST_RADIUS} from '../dist/post-timber328.js';
import {STUDENT_ASSETS,createRiggedStudent} from '../dist/student-assets.js';
import {strugglePose,STRUGGLE_PERIOD} from '../dist/capture-poses.js';
import {captureMotionKind,sampleActorMotion,sampleActorHeading,captureBodyYaw} from '../dist/classroom.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {TONG_HANDLE} from '../dist/supply-models439.js';
import {countGripIntersections} from './whole-palm-geometry54.mjs';

const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
const cases=[['boy','student-boy-v3.glb'],['girl','student-girl-v3.glb'],['glasses','student-glasses-v1.glb']];
function fingerSamples(actor){
 const samples=[];
 actor.group.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const {skinIndex,skinWeight}=mesh.geometry.attributes;
  for(const side of ['Left','Right'])for(const digit of ['Index','Middle','Pinky','Thumb']){
   const joint=mesh.skeleton.bones.indexOf(actor.bones[side+'Hand'+digit+'3']);
   if(joint<0)continue;
   const indices=[];
   for(let i=0;i<skinIndex.count;i++){
    let weight=0;for(let k=0;k<4;k++)if(skinIndex.getComponent(i,k)===joint)weight+=skinWeight.getComponent(i,k);
    if(weight>.55)indices.push(i);
   }
   const stride=Math.max(1,Math.ceil(indices.length/6));
   for(let i=0;i<indices.length;i+=stride)samples.push({mesh,index:indices[i],side,digit});
  }
 });
 return samples;
}
function skinPoints(actor,samples){
 actor.group.updateMatrixWorld(true);
 actor.group.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.update();});
 return samples.map(({mesh,index})=>{
  const p=V().fromBufferAttribute(mesh.geometry.attributes.position,index);
  mesh.applyBoneTransform(index,p);return actor.group.worldToLocal(mesh.localToWorld(p));
 });
}

// Turning a carried student through a doorway must transport the palms with
// the body. Their old world directions must not remain behind while the
// teacher turns. Compare actual skinned digits against the same motion under
// a stationary parent, including a mid-capture change of parent orientation.
for(const [name,file]of cases)test(`${name}: turning the carrier does not twist wrists or pull four fingers off their grip`,async()=>{
 const stationary=createRiggedStudent(await loadGeometry(file),{variant:name==='girl'?'girl':'boy',seated:false});
 const turning=createRiggedStudent(await loadGeometry(file),{variant:name==='girl'?'girl':'boy',seated:false});
 const carrier=new T.Group();carrier.add(turning.group);
 const sampleA=fingerSamples(stationary),sampleB=fingerSamples(turning);
 assert.equal(sampleA.length,sampleB.length);assert.ok(sampleA.length>=32);
 let time=0,maxPalmError=0,maxSkinError=0;
 for(const state of ['carried','bound','free']){
  for(const actor of [stationary,turning]){actor.setMood('resting');actor.setMotion({restraint:state,seated:false});}
  for(let frame=0;frame<120;frame++){
   time+=1/60;
   carrier.rotation.set(Math.sin(time*1.7)*.06,time*1.8,0);
   carrier.position.set(Math.sin(time)*2,.2,Math.cos(time)*2);carrier.updateMatrixWorld(true);
   stationary.update(time);turning.update(time);
   const inverseA=stationary.group.getWorldQuaternion(Q()).invert(),inverseB=turning.group.getWorldQuaternion(Q()).invert();
   for(const side of ['Left','Right']){
    const a=inverseA.clone().multiply(stationary.bones[side+'Hand'].getWorldQuaternion(Q()));
    const b=inverseB.clone().multiply(turning.bones[side+'Hand'].getWorldQuaternion(Q()));
    maxPalmError=Math.max(maxPalmError,a.angleTo(b));
   }
   if(frame%4===0){const a=skinPoints(stationary,sampleA),b=skinPoints(turning,sampleB);for(let i=0;i<a.length;i++)maxSkinError=Math.max(maxSkinError,a[i].distanceTo(b[i]));}
  }
 }
 stationary.dispose();turning.dispose();
 assert.ok(maxPalmError<.015,`carrier rotation twists the local palm by ${(maxPalmError*180/Math.PI).toFixed(2)} degrees`);
 assert.ok(maxSkinError<.004,`carrier rotation pulls the visible fingertips by ${maxSkinError.toFixed(4)} m`);
});

test('carried wrist keeps travelling between pull and release instead of stopping at sampled poses',()=>{
 const epsilon=.0001,speed=t=>(strugglePose(t+epsilon).left[1]-strugglePose(t-epsilon).left[1])/(2*epsilon);
 // Follow the entire descending and ascending parts of the faster cycle,
 // excluding the natural reversal at the two extremes.
 assert.equal(STRUGGLE_PERIOD,.75);
 for(let t=.01;t<STRUGGLE_PERIOD/2-.01;t+=.002){
   assert.ok(speed(t)<-.055,'left wrist stalls on descent at '+t);
   assert.ok(speed(t+STRUGGLE_PERIOD/2)>.055,'left wrist stalls on ascent at '+t);
 }
 // Loop joins also preserve velocity rather than creating a separate reset.
 for(const key of ['roll','pitch']){
  const before=(strugglePose(STRUGGLE_PERIOD-epsilon)[key]-strugglePose(STRUGGLE_PERIOD-2*epsilon)[key])/epsilon;
  const after=(strugglePose(2*epsilon)[key]-strugglePose(epsilon)[key])/epsilon;
  assert.ok(Math.abs(before-after)<.02,`${key} jumps in velocity at the loop seam`);
 }
});

test('a moving or turning carrier never adds a walk stride to either kind of lift',()=>{
 for(const attachment of [{captivity:'carried'},{captivity:'free',clampedBy:0}]){
  const pupil={x:0,z:0,seated:false,yaw:0,captivity:'free'};
  let motion=sampleActorMotion(null,pupil,0),heading=sampleActorHeading(null,pupil,0);
  for(let i=1;i<=45;i++){
   const time=i/60,yaw=.05*i;
   Object.assign(pupil,attachment,{x:time*2.4,z:time*.2,yaw});
   const facing=captureBodyYaw(pupil,{teacher:{yaw:yaw-Math.PI}});
   heading=sampleActorHeading(heading,pupil,time,facing);
   motion=sampleActorMotion(motion,pupil,time);
   assert.equal(captureMotionKind(pupil),'carried');
   assert.equal(heading.lock,'carried');
   assert.ok(Math.abs(heading.yaw-yaw)<1e-6);
   assert.equal(motion.speed,0);
  }
  Object.assign(pupil,{clampedBy:null,captivity:'free'});
  assert.equal(captureMotionKind(pupil),'free');
  motion=sampleActorMotion(motion,pupil,46/60);
  pupil.x+=.02;
  assert.ok(sampleActorMotion(motion,pupil,47/60).speed>0);
 }
});

for(const [variant,asset] of Object.entries(STUDENT_ASSETS))test(variant+': suspended elbows fold and extend as each heel sweeps behind the hip',async()=>{
 const actor=createRiggedStudent(await loadGeometry(asset.file+'.glb'),{variant,seated:false});
 actor.setMood('resting');
 actor.setMotion({restraint:'carried',restraintStartedAt:0,seated:false,speed:0});
 const sides=['Left','Right'],range=sides.map(()=>({elbow:[],heel:[],sole:[]}));
 const pos=k=>actor.group.worldToLocal(actor.bones[k].getWorldPosition(V()));
 for(let i=1;i<=135;i++){
  actor.update(i/60);
  if(i<90)continue;
  actor.group.updateMatrixWorld(true);
  for(const [j,side] of sides.entries()){
   const segment=(a,b)=>pos(side+a).sub(pos(side+b));
   const foot=segment('ToeBase','Foot');
   range[j].elbow.push(segment('Hand','ForeArm').angleTo(segment('ForeArm','Arm')));
   range[j].heel.push(segment('Foot','UpLeg').z);
   range[j].sole.push(Math.atan2(-foot.y,foot.z));
  }
  if(i===90||i===113){
   const sign=i===90?1:-1;
   const gap=(part,axis)=>sign*(pos('Left'+part)[axis]-pos('Right'+part)[axis]);
   assert.ok(gap('Hand','y')>.23&&gap('Foot','z')<-.17,'heel sweeps back on the raised side');
   assert.ok(gap('Arm','z')>.012,'shoulder turns into the reach');
  }
 }
 for(const {elbow,heel,sole} of range){
  assert.ok(Math.max(...elbow)-Math.min(...elbow)>.58,'elbows stayed rigid');
  assert.ok(Math.min(...heel)<-.16&&Math.max(...heel)>.06,'foot only moved vertically');
  assert.ok(Math.max(...sole)-Math.min(...sole)>.8,'sole never turned away');
 }
 actor.dispose();
});

function postGaps(actor){
 const surfaces=[];
 actor.group.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
  const hand=[],head=[];
  for(let i=0;i<position.count;i++){
   let best=0,name='';
   for(let j=0;j<4;j++){
    const w=skinWeight.getComponent(i,j);
    if(w>best){best=w;name=mesh.skeleton.bones[skinIndex.getComponent(i,j)].name;}
   }
   if(name.includes('Hand'))hand.push(i);
   if(name.includes('Head'))head.push(i);
  }
  surfaces.push({mesh,hand,head});
 });
 const p=V(),local=new T.Matrix4(),inv=new T.Matrix4();
 return ()=>{
  actor.group.updateMatrixWorld(true);
  inv.copy(actor.group.matrixWorld).invert();
  const min={head:Infinity,hand:Infinity};
  for(const surface of surfaces){
   const {mesh}=surface;
   mesh.skeleton.update();
   local.multiplyMatrices(inv,mesh.matrixWorld);
   for(const key of ['head','hand'])for(const index of surface[key]){
    mesh.getVertexPosition(index,p).applyMatrix4(local);
    if(p.y>1.86||p.y<-.2)continue;
    min[key]=Math.min(min[key],p.x*p.x+(p.z+.39)**2);
   }
  }
  return [Math.sqrt(min.head)-POST_RADIUS,Math.sqrt(min.hand)-POST_RADIUS];
 };
}

for(const [variant,{file}] of Object.entries(STUDENT_ASSETS))test(variant+': opposing limbs on the carry beat, clear hair and wrists while settling on the post',async t=>{
 const actor=createRiggedStudent(await loadGeometry(file+'.glb'),{variant,seated:false});
 t.after(()=>actor.dispose());
 actor.setMood('resting');
 assert.ok(actor.group.userData.cast300);
 const position=key=>actor.group.worldToLocal(actor.bones[key].getWorldPosition(V()));
 const gaps=postGaps(actor);
 const digitSamples=fingerSamples(actor);
 const arms=['Left','Right'].map(side=>{
  const parts=['Shoulder','Arm','ForeArm','Hand'].map(part=>side+part);
  const lengths=()=>parts.slice(1).map((name,i)=>position(name).distanceTo(position(parts[i])));
  const digits=digitSamples.filter(s=>s.side===side&&s.digit!=='Thumb');
  return {side,lengths,digits};
 });
 let time=0;
 actor.setMotion({restraint:'free',seated:false,speed:0,lookYaw:0,lookPitch:0});
 for(let n=0;n<75;n++)actor.update(time+=1/60);
 for(const arm of arms)arm.idle=arm.lengths();
 const collar=actor.bones.Neck.getWorldQuaternion(Q());
 function checkArms(){
  for(const {side,idle,lengths} of arms){
   const [socket,upper,forearm]=lengths();
   assert.ok(socket<idle[0]+.001,side+' shoulder pulled out past its standing reach');
   assert.ok(Math.abs(upper-idle[1])<.0001&&Math.abs(forearm-idle[2])<.0001,
     side+' upper arm or forearm stretched to reach the timber');
  }
 }
 for(const frames of [45,56,68,79]){
  actor.setMotion({restraint:'carried',restraintStartedAt:time,seated:false,speed:0,lookYaw:0,lookPitch:0});
  for(let n=1;n<=frames;n++){
   actor.update(time+=1/60);
   checkArms();
   if(n===45||n===68){
    const side=n===45?1:-1;
    const delta=k=>side*(position('Left'+k).y-position('Right'+k).y);
    assert.ok(delta('Hand')>.23&&delta('Arm')>.035,'raised wrist and shoulder');
    assert.ok(delta('Foot')<-.12,'the opposite heel tucks up');
   }
  }
  const start=time;
  actor.setMotion({restraint:'bound',restraintStartedAt:start,seated:false,speed:0,lookPitch:0,lookYaw:0});
  for(let i=1;i<=90;i++){
   actor.update(time+=1/60);
   checkArms();
   if(i!==1&&i%3)continue;
   const [head,fingers]=gaps();
   assert.ok(head>0&&head<Infinity&&fingers>0&&fingers<Infinity,
     variant+' frame '+i+' post gaps '+[head,fingers]);
  }
  const [hair,pads]=gaps();
  assert.ok(hair<.021,'the back of the head should rest close to the post');
  assert.ok(position('Hips').z<-.020,'hips settle back towards the timber');
  assert.ok(actor.bones.Neck.getWorldQuaternion(Q()).angleTo(collar)<.025,'keep neck upright');
  assert.ok(pads<.025,'fingers still touch the edge of the post');
  assert.ok(Math.abs(position('LeftFoot').y-position('RightFoot').y)<.02);
  for(const {side,digits} of arms){
   const elbow=position(side+'ForeArm'),wrist=position(side+'Hand');
   const tips=skinPoints(actor,digits);
   assert.ok(wrist.z<-.39&&tips.length>=3&&tips.every(p=>p.z<-.39),side+' hand stays behind post axis');
   assert.ok(tips.some(p=>p.z<-.39-POST_RADIUS&&Math.abs(p.x)<POST_RADIUS),side+' fingertips wrap onto far side');
   assert.ok(elbow.y> wrist.y+.045&&elbow.z>wrist.z+.10&&wrist.z<-.22,side+' arm should reach back and down');
  }
  for(const [yaw,pitch] of [[-.45,0],[.45,0],[-.45,.45],[.45,.45]]){
   actor.setMotion({restraint:'bound',restraintStartedAt:start,seated:false,speed:0,lookPitch:pitch,lookYaw:yaw});
   for(let n=0;n<28;n++)actor.update(time+=1/60);
   assert.ok(gaps().every(v=>v>0),'looking around while tied');
  }
  actor.setMotion({restraint:'free',seated:false,speed:0,lookPitch:0,lookYaw:0});
  for(let n=0;n<18;n++){
   actor.update(time+=1/60);
   checkArms();
   assert.ok(gaps().every(v=>v>0),'hand or hair crossed the timber on release at '+n);
  }
  assert.equal(actor.diagnostics().capture.kind,'free');
  assert.ok(position('LeftHand').z>-.15&&position('RightHand').z>-.15);
 }
 if(variant==='ponytail'){
  const mesh=actor.group.getObjectByProperty('isSkinnedMesh',true);
  const slot=mesh.morphTargetDictionary.PostTail;
  assert.equal(mesh.morphTargetInfluences[slot],1);
  actor.group.position.z+=.4;
  actor.update(time+=1/60);
  assert.equal(mesh.morphTargetInfluences[slot],0,'free hair after stepping away');
 }
});

test('a student helping at the post keeps the ordinary idle pose through hold and cancellation',async t=>{
 const make=async()=>createRiggedStudent(await loadGeometry(STUDENT_ASSETS.boy.file+'.glb'),{variant:'boy',seated:false,seed:19});
 const idle=await make(),helper=await make();
 t.after(()=>{idle.dispose();helper.dispose();});
 for(const a of [idle,helper]){
  a.setMood('resting');a.setMotion({restraint:'free',seated:false,speed:0});
 }
 for(let n=0;n<160;n++){
  if(n===10)helper.setMood('rescuing');
  if(n===130)helper.setMood('resting');
  for(const a of [idle,helper])a.update(n/60);
  assert.equal(helper.diagnostics().capture.weight,0);
  for(const bone of ['Spine1','Neck','LeftArm','RightArm','LeftHand','RightHand','LeftHandIndex2','RightHandIndex2']){
   assert.ok(idle.bones[bone].quaternion.angleTo(helper.bones[bone].quaternion)<.001,bone+' moved while helping');
  }
 }
});

// Check the live character files as well as the 317 first-person palms.
// A correct jaw animation alone does not guarantee the other player's
// hand skin stays on the lever when their elbows extend.
for(const [variant,{file}] of Object.entries(STUDENT_ASSETS))test(variant+': both red handles stay in the observer palms',async t=>{
 const actor=createRiggedStudent(await loadGeometry(file+'.glb'),{variant,seated:false});
 t.after(()=>actor.dispose());
 const model=actor.group.children[0],target=new T.Group();
 const hands={Left:[],Right:[]};
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const {skinIndex,skinWeight}=mesh.geometry.attributes;
  for(let i=0;i<skinIndex.count;i++){
   let best=0,key='';
   for(let j=0;j<4;j++){
    const w=skinWeight.getComponent(i,j);
    if(w>best){best=w;key=mesh.skeleton.bones[skinIndex.getComponent(i,j)].name;}
   }
   const m=key.match(/(Left|Right)Hand(Thumb|Index|Middle|Pinky|Ring)?[0-9]?$/);
   if(m)hands[m[1]].push([mesh,i,m[2]||'Palm']);
  }
 });
 actor.setMood('drink');
 let time=0;
 for(const [clamping,lookPitch,speed] of [[false,0,0],[true,0,0],[true,.9,1.2],[true,-.9,1.5],[false,.35,.6]]){
  target.position.set(0,T.MathUtils.clamp(.41-.58*Math.sin(lookPitch),0,.62),.78);
  actor.setMotion({seated:false,carrying:true,heldAction:'tongs',speed,clamping,lookPitch,clampTarget:clamping?target:null});
  for(let i=0;i<28;i++){
   actor.update(time+=1/60);
   if(i!==0&&i!==2&&i!==27)continue;
   actor.group.updateMatrixWorld(true);
   const prop=actor.group.getObjectByName('student-tongs');
   assert.ok(prop?.visible);
   model.traverse(m=>{if(m.isSkinnedMesh)m.skeleton.update();});
   assert.equal(countGripIntersections(model,prop),0,'sleeves, body or fingers crossed the tool');
   for(const side of ['Left','Right']){
    const sign=side==='Left'?1:-1,part=prop.children.find(c=>c.userData.sign===-sign);
    const inv=part.matrixWorld.clone().invert(),p=V(),axis=V().set(0,0,1);
    const centre=V().set(sign*TONG_HANDLE.x,TONG_HANDLE.y,0);
    const gaps={Thumb:Infinity,Index:Infinity,Middle:Infinity,Pinky:Infinity,Palm:Infinity};
    for(const [m,id,digit] of hands[side]){
     m.getVertexPosition(id,p).applyMatrix4(m.matrixWorld).applyMatrix4(inv).sub(centre);
     p.applyAxisAngle(axis,-sign*TONG_HANDLE.angle);
     if(p.y<-.073||p.y>.028||!(digit in gaps))continue;
     const gap=(Math.hypot(p.x,p.z)-TONG_HANDLE.radius)*prop.scale.x;
     gaps[digit]=Math.min(gaps[digit],gap);
    }
    for(const [digit,gap] of Object.entries(gaps))assert.ok(gap>=0&&gap<.0035,side+' '+digit+' '+gap);
    const at=key=>actor.bones[side+key].getWorldPosition(V());
    const forearm=at('Hand').sub(at('ForeArm')),palm=at('HandMiddle1').sub(at('Hand'));
    assert.ok(palm.angleTo(forearm)<Math.PI/3,'wrist bend');
    if(i===27&&clamping){
     const end=V().set(-sign*.054,.065,0).applyMatrix4(part.matrixWorld).sub(target.position);
     assert.ok(end.y>.55&&end.y<1.02&&end.z>-.20&&end.z<-.12,'grip must follow the lifted pupil');
    }
   }
  }
 }
 actor.setMotion({seated:false,carrying:false,heldAction:null,clamping:false});
 actor.update(time+=1/60);
 assert.equal(actor.group.getObjectByName('student-tongs').visible,false);
});
