import {LIFT,updateLayoutDoors} from '../dist/classroom-layout.js';
import {elevatorDuration} from '../dist/elevator-session.js';
import {CampusRoom} from '../dist/room-simulation.js';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {Vector3,Group,Quaternion} from '../dist/vendor/three.module.js';
import {GESTURES,gestureById,gestureFrame,gestureBlock,LOWER_TIME} from '../dist/gesture-rules436.js';
import {gestureReason,gestureSector} from '../dist/gesture-wheel436.js';
import {createSoloRound} from '../dist/solo-round.js';
import {gestureKey,normalizeControls,rebindControl,actionForCode} from '../dist/control-settings64.js';
import {validCommand} from '../dist/room-validation79.js';
import {PeerRoomHost} from '../dist/peer-room-host79.js';
import {applyNetworkDelta} from '../dist/network-state65.js';
import {createDeskHands} from '../dist/game-actors.js';
import {createStudentViewPose} from '../dist/student-view279.js';
import {STUDENT_ASSETS,createRiggedStudent,createRiggedPalm} from '../dist/student-assets.js';
import {createGestureView} from '../dist/gesture-hands436.js';
import {loadGeometry} from './gltf-geometry.mjs';

const start=(lobby=false,options={})=>{
 const round=createSoloRound({seed:73,map:'classroom',...options});round.start({gathering:lobby});return round;
};
const event=id=>({id,at:0});
const point=b=>b.getWorldPosition(new Vector3());
const close=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);

test('two pages, clockwise sectors, neutral centre and a free shortcut in the workshop',()=>{
 assert.deepEqual(GESTURES.filter(g=>g.page===0).map(g=>g.label),['双手交叉','双手鄙视','霸王龙','摇摆舞步','以下犯上','指向前方','扇鼻','双手倒赞']);
 assert.deepEqual(GESTURES.filter(g=>g.page===1).map(g=>[g.slot,g.label]),[[1,'竖拇点赞'],[2,'摊手无奈']]);
 assert.equal(gestureSector(.07,.06),-1);
 for(const g of GESTURES){
  const a=g.slot*Math.PI/4;assert.equal(gestureSector(.3*Math.sin(a),-.3*Math.cos(a)),g.slot);
 }
 const defaults=normalizeControls();
 assert.equal(gestureKey(defaults.keys,false),'KeyG');assert.equal(gestureKey(defaults.keys,true),'KeyV');
 for(const other of ['interact','use','skill']){
   const settings=normalizeControls({keys:{[other]:'KeyG'}});
   assert.equal(actionForCode('KeyG',settings),other);assert.equal(actionForCode(settings.keys.gesture,settings),'gesture');
   assert.deepEqual(normalizeControls(settings),settings);
 }
 assert.ok(rebindControl(defaults,'interact','KeyV'));
 assert.notEqual(gestureKey(defaults.keys,true),'KeyV');
 assert.ok(rebindControl(defaults,'gesture','KeyZ'));assert.equal(gestureKey(defaults.keys,true),'KeyZ');
});
test('beats and release follow the room clock without restarting on frame rate or page changes',()=>{
 for(const [id,t,period] of [['down',.41,5/6],['sway',.496,.8],['rex',.538,.92],['shrug',.503,.86],['fan',.54,1]]){
   const e={id,at:4.785};
   for(let i=0;i<5;i++)close(gestureFrame(e,e.at+t+i*period/2).beat,i%2?-1:1);
   close(gestureFrame(e,e.at+t+period/4).beat,0);
 }
 close(gestureFrame(event('fan'),.363).fan,1);
 close(gestureFrame(event('fan'),.227).guard,1);
 for(const g of GESTURES){
   const e=event(g.id);assert.equal(gestureFrame(e,-1),null);
   assert.equal(gestureFrame(e,0).weight,0);
   assert.equal(gestureFrame(e,g.duration).weight,1);
   close(gestureFrame(e,g.duration+LOWER_TIME*.5).weight,.5);
   assert.equal(gestureFrame(e,g.duration+LOWER_TIME+.001),null);
 }
 assert.equal(gestureFrame({id:'invalid',at:0},1),null);
});
test('walking and changing gestures leaves movement, look and crouch clearance authoritative',()=>{
 const plain=start(true),r=start(true);
 for(const round of [plain,r]){round.setMovement(0,-1);round.setLook(.3,-.1);}
 for(const g of GESTURES){
  assert.equal(r.playGesture(g.id),true,g.id);
  const state=r.step(.25),other=plain.step(.25);
  for(const key of ['x','z','yaw','pitch','seated','crouched'])assert.equal(state.player[key],other.player[key],key);
  assert.equal(state.player.gesture.id,g.id);assert.equal(state.score,other.score);
  assert.equal(state.students.filter(s=>s.gesture).length,1);
 }
 r.playGesture(null);assert.ok(!r.snapshot().player.gesture);
 const seat=r.seats[0];Object.assign(r.player,{x:seat.deskX,z:seat.deskZ});
 assert.equal(r.setCrouch(true),true);assert.equal(r._blocked(r.player.x,r.player.z),true);
 assert.equal(r.playGesture('cross'),false);assert.ok(r.player.crouched);
 const free=start(true);assert.ok(free.setCrouch(true));assert.ok(free.playGesture('down'));assert.equal(free.player.crouched,false);
 assert.ok(free.setCrouch(true));assert.ok(!free.snapshot().player.gesture);
});
test('seated, carried and bound poses gate only full dances, without releasing the student',()=>{
 for(const pose of ['seated','bound','carried']){
   const r=start();
   if(pose!=='seated')Object.assign(r.player,{captivity:pose,caught:true,seated:false,seatId:null});
   for(const g of GESTURES){
    assert.equal(!gestureReason(g,r.snapshot()),!g.full,g.id+' '+pose);
    assert.equal(r.playGesture(g.id),!g.full,g.id+' '+pose);
    assert.equal(r.player.seated,pose==='seated');assert.equal(r.player.caught,pose!=='seated');
   }
   r.player._chalkUntil=r.elapsed+1;assert.ok(!r.snapshot().player.gesture);
   assert.equal(r.playGesture('down'),false);
 }
 assert.ok(gestureBlock(gestureById('down'),{id:1,onBed:true}));
 assert.equal(start(false,{role:'teacher'}).playGesture('like'),false);
});
test('props, reading, map activities and stun interrupt the pose without changing player equipment',()=>{
 for(const flags of [{_drawerOpen:true},{_penTaken:true},{_computerActive:true},{_shadow:true},{_stillUntil:2},{_chalkUntil:2},{holding:true},{broomHook:0},{mapActivity:{kind:'hang'}}]){
   const r=start();assert.ok(r.playGesture('like'));
   Object.assign(r.player,flags);r._checkGesture(r.player);
   assert.ok(!r.player._gesture);assert.ok(!r.playGesture('point'));
 }
 const r=start();assert.ok(r.playGesture('like'));assert.ok(r.setBookRaised(true));assert.ok(!r.snapshot().player.gesture);
 assert.ok(r.setBookRaised(false));assert.ok(r.playGesture('like'));assert.ok(r.setDrawerOpen(true));
 assert.ok(!r.snapshot().player.gesture);
 assert.ok(r.takeSlot(0));const item=r.snapshot().drawer.drawnSlot;
 assert.notEqual(item,null);assert.ok(!r.playGesture('sign'));assert.equal(r.snapshot().drawer.drawnSlot,item);
});
test('gesture snapshots are independent, pause retains the pose and both duration classes expire',()=>{
 for(const [id,duration] of [['down',8],['sign',8],['sway',12],['fan',12],['rex',12]]){
   const r=start(true);assert.ok(r.playGesture(id));
   const snap=r.snapshot();snap.player.gesture.id='not trusted';
   r.pause(true);assert.equal(r.step(1).player.gesture.id,id);assert.ok(!r.playGesture('like'));
   r.pause(false);r._sessionElapsed+=duration;
   assert.equal(r.snapshot().player.gesture.id,id);
   assert.equal(r.step(.15).player.gesture,undefined);
 }
});
test('peer host accepts only gesture IDs, broadcasts the actor and start time, clears on cancel and disconnect',()=>{
 for(const args of [[],['__proto__'],['bad'],[{}],[false],['down',0],['like',-1,3],[{id:'down',at:0}],null])
   assert.equal(validCommand({name:'playGesture',args}),false);
 const clients=new Map(),states=new Map();
 const host=new PeerRoomHost({code:'ABC123',seed:51},(client,msg)=>{
   if(msg.type==='state')states.set(client,msg.payload);
   if(msg.type==='patch')states.set(client,applyNetworkDelta(states.get(client),msg.payload.patch));
 });
 for(const name of ['viewer','player','other']){
   const result=host.request(name,'/join',{name,rolePreference:name==='viewer'?'teacher':'student',syncVersion:2});
   clients.set(name,host.clients.get(name));states.set(name,result.state);
 }
 const send=(name,id)=>host.request(name,'/api/command',{name:'playGesture',args:[id]}).results[0];
 const broadcast=()=>{host.tick(1/30);host.tick(1/30);};
 assert.equal(send('viewer','sign'),false);assert.ok(send('player','down'));assert.ok(send('other','point'));
 broadcast();const local=states.get('player').player;
 assert.equal(local.gesture.id,'down');assert.equal(states.get('other').player.gesture.id,'point');
 const remote=()=>states.get('viewer').students.find(s=>s.id===local.id).gesture;
 assert.deepEqual(remote(),local.gesture);broadcast();assert.deepEqual(remote(),local.gesture);
 assert.ok(send('player','shrug'));broadcast();assert.equal(remote().id,'shrug');assert.ok(remote().at>local.gesture.at);
 assert.ok(send('player',null));broadcast();assert.equal(remote(),undefined);
 assert.ok(send('player','like'));host.room.disconnect(clients.get('player'));broadcast();assert.equal(remote(),undefined);
});

function checkSign(bones,id,t,firstPerson=false){
 const hand=(side,joint='')=>point(bones[side+'Hand'+joint]);
 const sideUp=side=>hand(side,'Thumb3').y-hand(side).y;
 if(id==='down'){
   for(const side of ['Left','Right'])assert.ok(sideUp(side)<-.04,side+' thumb must point down');
   const delta=hand('Left').y-hand('Right').y;
   assert.ok(t===.4?delta>.08:delta<-.08,'high hand alternates on the beat');
 }else if(id==='like')assert.ok(sideUp('Right')>.045);
 else if(id==='sign')for(const joint of ['Index3','Middle3']){
   assert.ok(hand('Left',joint).y>hand('Left').y+.065);
   if(firstPerson){
     assert.ok(hand('Right',joint).x<hand('Right').x-.06);
     assert.ok(hand('Right',joint).z<hand('Left',joint).z-.08);
   }else assert.ok(hand('Right',joint).y<hand('Right').y-.065);
 }
}
const samples=g=>g.id==='down'?[.4,.4+5/12]:g.id==='rex'?[.538,.998]:[.54,.71];
const transforms=group=>{
 const values=[];
 group.traverse(o=>values.push(o.visible,...o.position,...o.quaternion,...o.scale));
 return values;
};
test('first-person gestures use both real palm rigs and restore the original hand and prop transforms',async()=>{
 const skins=await Promise.all(['left','right'].map(side=>loadGeometry('student-hand-'+side+'-317.glb')));
 const hands=createDeskHands({createHand:(side,scale)=>createRiggedPalm(skins[side<0?0:1],side,scale),studentView:createStudentViewPose()});
 const parent=new Group();parent.add(hands.group);
 const before=transforms(parent);
 const view=createGestureView(hands);
 assert.deepEqual(transforms(parent),before);
 const bones={};hands.group.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig[:_]?/,'')]=o;});
 for(const g of GESTURES)for(const age of samples(g)){
   hands.update(age,{seated:false,carrying:false});
   const original=transforms(parent);
   for(const aspect of [16/9,4/3,9/16]){
    assert.equal(view.apply(event(g.id),age,aspect),true);
    checkSign(bones,g.id,age,true);
    assert.ok(Object.values(bones).every(b=>b.matrixWorld.elements.every(Number.isFinite)));
    for(const side of ['left','right']){
     const palm=hands.getHand(side).group;
     assert.equal(palm.parent.visible,side==='right'||!['point','like'].includes(g.id));
    }
   }
   view.restore();assert.deepEqual(transforms(parent),original);
   assert.equal(view.apply(event(g.id),g.duration+1),false);
   assert.deepEqual(transforms(parent),original);
 }
});

test('all four student skeletons keep limb lengths, mirrored beats, planted feet and a clean return to rest',async()=>{
 for(const [variant,asset] of Object.entries(STUDENT_ASSETS)){
   const actor=createRiggedStudent(await loadGeometry(asset.file+'.glb'),{variant,seated:false});
   actor.setMood('resting');
   const {group,bones}=actor;let now=0;
   function pose(id,age=0){
     actor.setMotion({seated:false,speed:0,gesture:id?event(id):null,gestureTime:age});
     actor.update(now+=1/30);group.updateMatrixWorld(true);
   }
   const lengths=()=>['Left','Right'].flatMap(side=>[['Arm','ForeArm'],['ForeArm','Hand'],['UpLeg','Leg'],['Leg','Foot']].map(
    ([a,b])=>point(bones[side+a]).distanceTo(point(bones[side+b]))
   ));
   pose();const rest=lengths(),hips=bones.Hips.position.clone();
   const standing=['Left','Right'].map(side=>point(bones[side+'Foot']));
   for(const g of GESTURES)for(const age of samples(g)){
     pose(g.id,age);checkSign(bones,g.id,age);
     lengths().forEach((length,i)=>close(length,rest[i],.002));
     for(const b of Object.values(bones)){
       assert.ok(b.matrixWorld.elements.every(Number.isFinite),variant+' '+g.id+' '+b.name);
       close(b.quaternion.lengthSq(),1,.001);
     }
     if(g.full){
       const feet=['Left','Right'].map(side=>point(bones[side+'Foot']));
       const lift=g.id==='rex'?(age===.538?1:0):-1;
       for(let i=0;i<2;i++){
         if(i===lift){
           assert.ok(feet[i].y>standing[i].y+.19);assert.ok(feet[i].z<standing[i].z-.2);
         }else if(g.id==='fan'){
           const delta=feet[i].clone().sub(standing[i]);
           close(delta.x,i?-.083:.083,.004);
           assert.ok(Math.hypot(delta.y,delta.z)<.008,variant+' guard stance');
         }else assert.ok(feet[i].distanceTo(standing[i])<.03,variant+' '+g.id+' support foot');
       }
     }
   }
   for(let i=0;i<12;i++)pose();
   close(hips.distanceTo(bones.Hips.position),0,.001);
   for(const side of ['Left','Right'])assert.ok(point(bones[side+'Hand']).y<point(bones[side+'ForeArm']).y);
   actor.dispose();
 }
});


test('doors take priority; a moving elevator allows signs but never carries them into a new floor',()=>{
 const r=start();updateLayoutDoors(r.layout,{rearDoorClosed:true});
 Object.assign(r.player,{x:6.30,z:-8,yaw:Math.PI/2,seated:false});
 assert.ok(r.playGesture('cross'));
 assert.ok(r.setDoorUse(true,false));assert.equal(r.snapshot().player.gesture,undefined);
 assert.ok(!r.playGesture('point'));r.setDoorUse(false);
 assert.ok(r.playGesture('point'));
 const lift=start(true);
 Object.assign(lift.player,{x:LIFT.x,z:LIFT.z,seated:false});
 assert.ok(lift.travelFloor('computer'));
 assert.ok(lift.playGesture('like'));assert.equal(lift.step(.1).player.gesture.id,'like');
 assert.ok(!lift.setDrawerOpen(true));
 lift.step(elevatorDuration('classroom','computer'));
 assert.equal(lift.map,'computer');assert.equal(lift.snapshot().player.gesture,undefined);
});

test('after the bell the teacher sees both student gestures and cannot start one',()=>{
 const room=new CampusRoom({code:'436700',seed:73});
 const teacher=room.join({rolePreference:'teacher'}),a=room.join({}),b=room.join({});
 assert.ok(room.begin(teacher));
 const send=(member,id)=>room.command(member,'playGesture',[id]);
 for(const g of GESTURES){
   assert.equal(send(teacher,g.id),false);
   assert.ok(send(a,g.id));
   assert.ok(send(b,'shrug'));
   room.tick(1/30);
   const observer=room.snapshot(teacher);
   assert.equal(observer.role,'teacher');
   for(const m of [a,b]){
    const own=room.snapshot(m).player;
    assert.deepEqual(observer.students.find(p=>p.id===own.id).gesture,own.gesture);
    assert.equal(own.gesture.id,m===a?g.id:'shrug');
   }
 }
});

test('the two sides of the dinosaur step exchange without flipping elbows or folding wrists',async()=>{
 for(const [variant,asset] of Object.entries(STUDENT_ASSETS)){
   const actor=createRiggedStudent(await loadGeometry(asset.file+'.glb'),{variant,seated:false});
   const {group,bones}=actor;
   actor.setMood('resting');
   for(const speed of [0,1]){
     const previous=new Map();
     for(let frame=0;frame<=57;frame++){
       const age=.538+frame/60;
       actor.setMotion({seated:false,speed,gesture:event('rex'),gestureTime:age});
       actor.update(age+speed*2,1/60);group.updateMatrixWorld(true);
       for(const side of ['Left','Right']){
         const joint=key=>point(bones[side+key]),wrist=joint('Hand');
         const flex=wrist.clone().sub(joint('ForeArm')).angleTo(joint('HandMiddle1').sub(wrist));
         assert.ok(flex<Math.PI/3,variant+' '+side+' over-bent wrist at '+age+' ('+flex+')');
         for(const name of ['Arm','ForeArm','Hand','Leg','Foot']){
           const b=bones[side+name],q=b.getWorldQuaternion(new Quaternion()).normalize();
           if(previous.has(b)){
             const turn=q.angleTo(previous.get(b));
             assert.ok(turn<Math.PI/3,variant+' '+b.name+' flipped at '+age+' ('+turn+')');
           }
           previous.set(b,q);
         }
       }
     }
   }
   actor.dispose();
 }
});

test('first use can reuse both wheel images already fetched by the world loader',async()=>{
 const read=name=>readFile(new URL('../dist/'+name,import.meta.url),'utf8');
 const html=await read('index.html'),css=await read('gesture-wheel436.css');
 const warm=html.match(/<template id="world-imports">([\s\S]*?)<\/template>/)[1];
 const links=warm.match(/<link [^>]*as="image"[^>]*>/g);
 for(const name of ['gesture-card436.svg','gestures436.webp']){
   const path='./assets/'+name+(name.endsWith('.webp')?'?v=campus-438':'');
   assert.ok(css.includes(path));
   const hint=links.find(l=>l.includes('href="'+path+'"'));
   assert.ok(hint?.includes('rel="preload"'));
   // Mask images use anonymous CORS. CSS backgrounds use no-cors.
   assert.equal(hint.includes('crossorigin'),name.endsWith('.svg'));
 }
});
