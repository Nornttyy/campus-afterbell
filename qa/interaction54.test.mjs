import {checkFoodScore} from './food-award156.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createClassroomGame} from '../dist/classroom-game.js';
import {ClassroomRound,CLASSROOM_ACTIONS} from '../dist/classroom-rules.js';
import {TeacherRound} from '../dist/teacher-rules.js';
import {createSoloRound} from '../dist/solo-round.js';
import {LIFT} from '../dist/classroom-layout.js';
import {BUS} from '../dist/bus-layout86.js';
import {CampusRoom} from '../server/room-simulation.js';
import {DOORS,OFFICE_CHAIR,ROLE_LOCKER,updateLayoutDoors} from '../dist/classroom-layout.js';
import {PLAYGROUND_LAYOUT} from '../dist/playground-layout70.js';
import {mealPortion} from '../dist/upper-floors85.js';
import {actorEyeHeight} from '../dist/classroom-layout.js';
import {HOTPOT_RECIPES} from '../dist/hotpot-rules94.js';
import {spawnLoose} from '../dist/field-items116.js';
import {NetworkRound} from '../dist/network-client.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {hud54Model} from '../dist/reference-hud54.js';
import {readFileSync} from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
function fixture({map='classroom',teacher=false,scene={},lift=false,touch=false}={}){
 const saved=new Map(),nodes=new Map(),frames=new Map();let now=0,nextFrame=0,target=null,commands,rendered=null,computer=false,touchSide=0,touchCrawl=false,lockerOpens=0;
 class Element extends EventTarget{
  constructor(){super();this.dataset={};this.style={};this.attrs={};this.open=false;this.classList={add(){},remove(){},toggle(){}};}
  setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}focus(){}showModal(){this.open=true;}close(){this.open=false;}
 }
 const doc=new EventTarget(),win=new EventTarget();doc.body=new Element();
 doc.querySelector=id=>{if(id==='#locker-dialog[open]')return null;if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);};
 const canvas=doc.querySelector('#classroom');doc.pointerLockElement=canvas;doc.exitPointerLock=()=>doc.pointerLockElement=null;canvas.requestPointerLock=()=>doc.pointerLockElement=canvas;
 for(const[name,value]of Object.entries({document:doc,window:win,performance:{now:()=>now},requestAnimationFrame:fn=>{frames.set(++nextFrame,fn);return nextFrame;},cancelAnimationFrame:id=>frames.delete(id)})){saved.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{value,writable:true,configurable:true});}
 const round=lift?createSoloRound({map,role:teacher?'teacher':'student'}):new (teacher?TeacherRound:ClassroomRound)({map,target:100000});round._advanceTeacher=()=>{};round._perceive=()=>{};round._hear=()=>{};
 const game=createClassroomGame({round,scene:{setGameplay:s=>rendered=s,getInteraction:()=>typeof target==='function'?target():target,playFeedback(){},...scene},audio:{apply(){},start(){},effect(){},click(){}},sessionFactory:options=>{commands=options.commands;return{touch,openLocker(){lockerOpens++;return true;},setActionLabels(open,close){doc.querySelector('#touch-q').label=close?.label;doc.querySelector('#touch-e').label=open?.label;doc.querySelector('#touch-e').prompt=open?.text;},get computer(){return computer;},axes:()=>({side:touchSide,forward:0,crawl:touchCrawl}),clearCrawl(){touchCrawl=false;},update:s=>computer=!!s.player.computerActive,reset(){computer=false;},dispose(){}};}});game.start();round.reset(73);round.start();
 for(const s of round.students)s._decisionAt=Infinity;round.teacher.x=round.teacher.z=40;
 const send=(type,props={})=>{const e=new Event(type,{cancelable:true});for(const[k,v]of Object.entries(props))Object.defineProperty(e,k,{value:v});doc.dispatchEvent(e);};
 const advance=seconds=>{for(let left=seconds;left>1e-9;){const dt=Math.min(1/60,left);left-=dt;now+=dt*1000;const pending=[...frames.values()];frames.clear();for(const fn of pending)fn(now);}};
 return{game,round,commands,setTouchSide(value){touchSide=value;},setTouchCrawl(value){touchCrawl=value;},get lockerOpens(){return lockerOpens;},get rendered(){return rendered;},element:doc.querySelector,advance,mouse:pressed=>send(pressed?'mousedown':'mouseup',{button:0}),down:code=>send('keydown',{code}),repeat:code=>send('keydown',{code,repeat:true}),up:code=>send('keyup',{code}),key:code=>{send('keydown',{code});send('keyup',{code});},target:t=>target=t,
  rebind(keys){const e=new Event('campus-controls-change');e.detail={keys};win.dispatchEvent(e);},
  take(kind){round.player._slots[0]={id:0,action:kind,progress:0,readyAt:0};round.player._selectedSlot=0;round.player._drawnSlot=null;round.selected=round.player.action=kind;target={kind:'desk'};if(!round.player._drawerOpen)this.key('KeyE');target={kind:'item',slot:0};this.key('KeyE');target=null;assert.equal(round.snapshot().drawer.drawnSlot,0);},
  close(){game.dispose();for(const[name,descriptor]of saved){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}}
 };
}


for(const teacher of [false,true])test(`lift panel: ${teacher?'teacher on the bus':'student at school'} can reselect with mouse, keyboard and touch before confirming`,()=>{
 const f=fixture({lift:true,teacher,map:teacher?'bus':'classroom'});
 try{
  const r=f.round,bounds=teacher?BUS.lift:LIFT;
  r.reset(73);r.start({gathering:true});
  const board=()=>Object.assign(r.player,{x:(bounds.minX+bounds.maxX)/2,z:(bounds.minZ+bounds.maxZ)/2,seated:false});
  const aim=map=>f.target(map?{kind:'lift',map,current:map===r.map}:{kind:'lift-confirm'});
  const click=()=>{f.mouse(true);f.mouse(false);};
  const selected=()=>f.rendered.elevator.selectedMap;
  let shots=0,uses=0,requests=[];
  const travel=r.travelFloor.bind(r);
  r.travelFloor=map=>{requests.push(map);return travel(map);};
  r.throwChalk=()=>{shots++;};r.releaseUse=()=>{uses++;};
  const prompt=()=>{f.advance(.12);return f.element('#touch-e').prompt;};
  board();aim();click();assert.deepEqual(requests,[]);
  if(!teacher){aim('bus');assert.equal(prompt(),'E 选择 G 层');}
  aim('night');assert.equal(prompt(),'E 选择 3 层');f.mouse(true);
  assert.equal(prompt(),'已选 3 层 · 按红色关门键确认');
  assert.equal(selected(),'night');assert.equal(r.elevator.used,false);
  assert.equal(r.elevator.phase,'idle');assert.equal(r.elevator.targetMap,null);
  aim();f.advance(.5);f.mouse(false);assert.deepEqual(requests,[],'holding a number while aiming at the red key cannot confirm');
  assert.equal(f.element('#touch-e').label,'确认');
  assert.equal(prompt(),'E 确认前往 3 层');
  aim('tiered');assert.equal(prompt(),'E 改选 4 层');f.key('KeyE');f.key('KeyE');assert.equal(selected(),'tiered');
  aim('computer');f.commands.interact();f.commands.interactEnd();assert.equal(selected(),'computer');
  f.target(null);f.advance(.12);assert.equal(selected(),'computer','moving the crosshair between buttons preserves the highlight');
  f.key('KeyQ');assert.equal(selected(),undefined);aim();f.commands.interact();assert.deepEqual(requests,[]);
  aim('night');click();aim(r.map);click();assert.equal(selected(),undefined);
  aim('night');click();r.player.z=bounds.minZ-.4;f.advance(.04);assert.equal(selected(),undefined);
  board();aim();click();assert.deepEqual(requests,[]);
  aim('night');f.key('KeyE');aim('computer');click();f.advance(.25);
  assert.ok(f.rendered.elevator.canTravel);assert.equal(f.rendered.elevator.doorClosed,false);assert.deepEqual(requests,[]);
  aim();if(teacher)click();else f.commands.interact();
  assert.deepEqual(requests,['computer']);assert.equal(r.elevator.phase,'travel');assert.equal(r.elevator.used,true);
  assert.equal(selected(),undefined);assert.equal(shots,0);assert.equal(uses,0);
  f.key('KeyE');assert.deepEqual(requests,['computer']);
 }finally{f.close();}
});

test('keyboard and touch open a seated drawer only when the crosshair hits it',()=>{
 for(const map of ['classroom','computer']){
  const f=fixture({map});
  try{
   for(const press of [()=>f.key('KeyE'),()=>f.commands.interact()]){
    f.target(null);press();assert.equal(f.round.snapshot().drawer.open,false);
    f.target({kind:'desk'});press();assert.equal(f.round.snapshot().drawer.open,true);
    f.target(null);f.commands.return();assert.equal(f.round.snapshot().drawer.open,false);
   }
  }finally{f.close();}
 }
 const office=fixture({role:'teacher'});
 try{
  assert.equal(interactionIntent({...office.round.snapshot(),player:{...office.round.player,seated:true,officeChair:true}},null,'E'),null);
 }finally{office.close();}
});

test('Q returns a pen over the drawer without opening it or standing; E can open only on the next action',()=>{
 const f=fixture();try{f.target({kind:'pen'});f.key('KeyE');f.target({kind:'desk'});assert.equal(f.round.player._drawerOpen,false);f.key('KeyQ');assert.equal(f.round.player._drawerOpen,false);assert.equal(f.round.player._drawnSlot,null);assert.equal(f.round.player.seated,true);f.key('KeyE');assert.equal(f.round.player._drawerOpen,true);}finally{f.close();}
});
test('Space keeps the item, closes the drawer and stands once, E and Q stay contextual',()=>{
 const f=fixture();try{
  f.take('burger');const p=f.round.player,origin=p.seatId;
  f.round.books[origin].raised=false;f.target({kind:'desk'});f.key('KeyE');assert.ok(p.seated);
  f.down('Space');f.repeat('Space');f.up('Space');
  assert.equal(p._drawnSlot,0);assert.equal(p.seated,false);assert.equal(p._drawerOpen,false);assert.equal(p.jumpSpeed,undefined);
  f.key('KeyQ');assert.equal(p._drawnSlot,null);assert.equal(p._drawerOpen,false);assert.equal(p.seated,false);
  f.target({kind:'chair',id:origin});f.key('KeyE');assert.equal(p.seated,true);
  f.target({kind:'desk'});f.key('KeyE');assert.equal(p._drawerOpen,true);
  f.key('KeyQ');assert.equal(p._drawerOpen,false);assert.equal(p.seated,true);
  f.target({kind:'chair',id:origin});f.key('KeyQ');assert.equal(p.seated,true);
  f.target(null);f.key('Space');assert.equal(p.seated,false);f.key('Space');assert.ok(p.jumpSpeed>0);
 }finally{f.close();}
});
test('Space never releases a held crawl or turns it into a jump',()=>{
 const f=fixture();try{
  const p=f.round.player;f.key('Space');assert.equal(p.seated,false);
  for(const [crawl,jump] of [['ShiftLeft','Space'],['KeyC','KeyJ']]){
   f.rebind({crawl,jump});
   f.down(crawl);f.key(jump);f.advance(.05);
   assert.ok(p.crouched,'crawl takes priority before the next movement tick');assert.ok(!p.jumpSpeed);
   f.down(jump);f.repeat(crawl);f.repeat(jump);f.advance(.1);f.up(jump);
   assert.ok(p.crouched);assert.ok(!p.jumpSpeed);
   f.up(crawl);f.advance(.05);assert.equal(p.crouched,false);assert.ok(!p.jumpSpeed);
  }
 }finally{f.close();}
});
test('touch crawl remains latched across jump taps until toggled off',()=>{
 const f=fixture();try{
  const p=f.round.player;f.commands.jump();assert.equal(p.seated,false);
  f.setTouchCrawl(true);f.commands.jump();f.advance(.05);assert.ok(p.crouched);
  f.commands.jump();f.advance(.1);assert.ok(p.crouched);assert.ok(!p.jumpSpeed);
  f.setTouchCrawl(false);f.advance(.05);assert.equal(p.crouched,false);
  f.commands.jump();assert.ok(p.jumpSpeed>0);
 }finally{f.close();}
});
test('holding the teacher sprint key still allows jumping',()=>{
 const f=fixture({teacher:true});try{
  f.down('ShiftLeft');f.key('Space');assert.ok(f.round.player.jumpSpeed>0);
 }finally{f.close();}
});
test('dorm keyboard and touch cupboard prompts do not return a snack on E or take it while lying down',()=>{
 for(const touch of [false,true]){
  const f=fixture({map:'dorm',touch});
  try{
   const press=touch?()=>{f.commands.interact();f.commands.interactEnd();}:()=>f.key('KeyE');
   const p=f.round.player,desk={kind:'desk',id:p.seatId};
   f.target(desk);press();assert.equal(p._drawerOpen,false);
   if(touch)f.commands.bedPosture();else f.key('ShiftLeft');
   press();assert.ok(p._drawerOpen);
   f.target({kind:'item',slot:0});press();assert.equal(p._drawnSlot,0);
   f.target(desk);f.advance(.12);assert.equal(f.element('#touch-e').label,undefined);
   assert.equal(f.element('#touch-q').label,'关闭柜门');
   press();assert.ok(p._drawerOpen);assert.equal(p._drawnSlot,0);
   if(touch)f.commands.return();else f.key('KeyQ');
   assert.equal(p._drawerOpen,false);assert.equal(p._drawnSlot,0);
   f.advance(.12);assert.equal(f.element('#touch-e').label,'打开柜门');
   assert.equal(f.element('#touch-q').label,'放回物品');
   if(touch)f.commands.return();else f.key('KeyQ');
   assert.equal(p._drawnSlot,null);assert.ok(p._drawerOpen);
   if(touch)f.commands.jump();else f.key('Space');
   assert.equal(p.seated,false);assert.equal(p._drawerOpen,false);
  }finally{f.close();}
 }
});
test('Space leaves a dorm bed even while Shift is held and does not crawl on landing',()=>{
 const f=fixture({map:'dorm'});try{
  const p=f.round.player;assert.ok(f.round.snapshot().player.onBed);
  f.key('ShiftLeft');assert.equal(p.lying,false);
  f.down('ShiftLeft');assert.ok(p.lying);
  f.down('Space');f.repeat('ShiftLeft');f.repeat('Space');f.advance(.1);
  assert.equal(p.seated,false);assert.equal(p.lying,false);assert.equal(p.crouched,false);assert.ok(!p.jumpSpeed);
 }finally{f.close();}
});
test('a bus passenger stands by Space with a drawn item and keeps it after the drawer closes',()=>{
 const f=fixture({map:'bus'});try{
  f.take('burger');const p=f.round.player;
  f.down('Space');f.repeat('Space');f.up('Space');f.advance(.1);
  assert.equal(p.seated,false);assert.equal(p._drawerOpen,false);assert.equal(p._drawnSlot,0);assert.ok(!p.jumpSpeed);
 }finally{f.close();}
});
test('the rebound jump key leaves a seat even while reading, without targeting the chair',()=>{
 const f=fixture();try{
  f.target({kind:'book'});f.key('KeyE');assert.ok(f.round.snapshot().player.bookRaised);
  f.rebind({jump:'KeyJ'});f.key('Space');assert.ok(f.round.player.seated);
  f.key('KeyJ');assert.equal(f.round.player.seated,false);assert.equal(f.round.player.jumpSpeed,undefined);
 }finally{f.close();}
});
test('the touch jump action leaves the teacher office chair without a jump',()=>{
 const f=fixture({teacher:true});try{
  const p=f.round.player;Object.assign(p,{x:OFFICE_CHAIR.x,z:OFFICE_CHAIR.z});
  f.target({kind:'office-chair',id:OFFICE_CHAIR.id});f.key('KeyE');assert.ok(p.seated);
  assert.equal(f.round.interact(OFFICE_CHAIR.id),false);assert.ok(p.seated);
  f.target(null);f.key('KeyQ');assert.ok(p.seated);f.commands.jump();assert.equal(p.seated,false);assert.equal(p.jumpSpeed,undefined);
 }finally{f.close();}
});
test('Space leaves an exam desk without keeping the paper open or losing the next jump',()=>{
 const f=fixture({map:'exam'});try{
  const r=f.round;assert.equal(r.setExamMode('paper'),true);f.key('Space');
  assert.equal(r.player.seated,false);assert.equal(r.player._examMode,null);assert.equal(r.player.jumpSpeed,undefined);
  f.key('Space');assert.ok(r.player.jumpSpeed>0);
 }finally{f.close();}
});
test('the stand shortcut does not bypass movement locks or pause',()=>{
 const f=fixture();try{
  const s=f.round.snapshot();assert.ok(s.player.seated);
  for(const lock of [{caught:true},{still:true},{stunLeft:.2},{captivity:'bound'},{mapActivity:{kind:'plunge'}}]){
   assert.equal(interactionIntent({...s,player:{...s.player,...lock}},null,'Space'),null);
  }
  assert.equal(interactionIntent({...s,paused:true},null,'Space'),null);
  assert.equal(interactionIntent({...s,elevator:{phase:'travel'}},null,'Space'),null);
 }finally{f.close();}
});
test('book E/Q are explicit, and holding a pen makes E change only pen mode',()=>{
 const f=fixture();try{f.target({kind:'book'});f.key('KeyE');assert.equal(f.round.snapshot().player.bookRaised,true);f.key('KeyE');assert.equal(f.round.snapshot().player.bookRaised,true);f.key('KeyQ');assert.equal(f.round.snapshot().player.bookRaised,false);f.target({kind:'pen'});f.key('KeyE');assert.equal(f.round.snapshot().player.penTwirling,true);f.target({kind:'book'});f.key('KeyE');assert.equal(f.round.snapshot().player.penWriting,true);assert.equal(f.round.snapshot().player.bookRaised,false);f.key('KeyE');assert.equal(f.round.snapshot().player.penTwirling,true);assert.equal(f.round.score,0);}finally{f.close();}
});
test('monitor focus is independent of E, Q and touch return; looking away keeps the player seated',()=>{
 const f=fixture({map:'computer'});try{
  f.target({kind:'computer'});f.advance(.12);assert.equal(f.round.player._computerActive,true);
  f.commands.return();f.key('KeyQ');f.key('KeyE');assert.equal(f.round.player._computerActive,true);
  assert.equal(f.round.player._computerApp,'desktop');f.target(null);f.advance(.13);
  assert.equal(f.round.player._computerActive,false);assert.equal(f.round.player._drawerOpen,false);assert.equal(f.round.player.seated,true);
 }finally{f.close();}
});
test('Q returns an unused throwable without throwing, consuming, closing or standing',()=>{
 const f=fixture();try{f.take('smoke');f.advance(.7);f.commands.return();assert.equal(f.round.projectiles.length,0);assert.equal(f.round.player._slots[0].action,'smoke');assert.equal(f.round.player._drawnSlot,null);assert.equal(f.round.player._drawerOpen,true);assert.equal(f.round.player.seated,true);f.mouse(false);assert.equal(f.round.projectiles.length,0);}finally{f.close();}
});
test('E takes two seconds and Q needs aim on the swung leaf',()=>{
 const r=new ClassroomRound();r.start();updateLayoutDoors(r.layout,{rearDoorClosed:true});
 Object.assign(r.player,{x:6.30,z:-8,yaw:Math.PI/2,seated:false});r._advanceTeacher=()=>{};
 assert.equal(r.setDoorUse(true,false),true);r.step(1.99);assert.equal(r.layout.rearDoorClosed,true);
 r.step(.02);assert.equal(r.layout.rearDoorClosed,false);assert.equal(r.setDoorUse(true,true),false);r.step(2);
 assert.equal(r.layout.doorMotion.rear.amount,1);assert.equal(r.setDoorUse(true,false),false);
});
test('two clients share explicit drawer/book/pen states and simultaneous open commands cannot reverse the door',()=>{
 const room=new CampusRoom({code:'540001',seed:54}),t=room.join({name:'老师',rolePreference:'teacher'}),a=room.join({name:'甲'}),b=room.join({name:'乙'});room.begin(t);for(let i=0;i<300;i++)room.tick(.1);room.sim._seatingRoutes.clear();for(const p of room.sim.students)if(!p.networkHuman)Object.assign(p,{seated:false,x:-100,z:-100});
 const actor=a.context.player;Object.assign(actor,{seated:true,seatId:0,x:room.sim.seats[0].x,z:room.sim.seats[0].z});
 assert.equal(room.command(a,'interact',[0]),false);assert.ok(actor.seated,'a repeated E seat command must not stand');
 assert.equal(room.command(a,'setDrawerOpen',[true]),true);assert.equal(room.command(a,'setDrawerOpen',[true]),false);assert.equal(room.command(a,'setDrawerOpen',[false]),true);assert.equal(room.command(a,'takePen'),true);assert.equal(room.snapshot(b).students[a.studentId].penTwirling,true);assert.equal(room.command(a,'togglePenMode'),true);assert.equal(room.snapshot(b).students[a.studentId].penWriting,true);assert.equal(room.command(a,'returnItem'),true);assert.equal(room.snapshot(a).drawer.open,false);
 updateLayoutDoors(room.sim.layout,{rearDoorClosed:true});
 for(const m of[a,b])Object.assign(m.context.player,{x:6.3,z:-8,yaw:Math.PI/2,seated:false});
 for(const m of[a,b])assert.equal(room.command(m,'setDoorUse',[true,false]),true);
 for(let i=0;i<119;i++)room.tick(1/60);
 assert.equal(room.sim.layout.rearDoorClosed,true);assert.ok(room.snapshot(a).interaction.progress>.99);
 room.tick(1/60);assert.equal(room.sim.layout.rearDoorClosed,false);
 for(const m of[a,b])assert.equal(room.snapshot(m).interaction.kind,null);
});
test('food rewards, bubble stages and ranking all use the awarded amount, with a 10-minute default',()=>{
 const r=new ClassroomRound({target:1000});r.start();r.player.pitch=1.20;r._advanceTeacher=()=>{};for(const p of r.students)p._decisionAt=Infinity;assert.equal(r.duration,600);
 for(const [kind,points]of[['snack',1],['drink',1],['burger',1],['banana',1],['lunch',3]]){assert.equal(CLASSROOM_ACTIONS[kind].points,points);const before=r.score;r.player._burpUntil=0;r.player._slots[0]={id:0,action:kind,progress:0,readyAt:0};r.player._selectedSlot=r.player._drawnSlot=0;r.selected=r.player.action=kind;r.hold(true);r.step(2);checkFoodScore(r.score-before,kind);}
 r.player._slots[0]={id:0,action:'gum',progress:0,readyAt:0};r.player._selectedSlot=r.player._drawnSlot=0;r.selected=r.player.action='gum';r.player._burpUntil=0;r.hold(true);const prior=r.score;for(let i=0;i<5;i++){r.step(1.5);assert.equal(r.score,prior);}r.releaseUse();assert.ok(Math.abs(r.score-prior-5)<1e-8);assert.equal(r.player._drawnSlot,null);
 const model=hud54Model(r.snapshot());assert.equal(model.rows.find(p=>p.id===r.player.id).points,r.score);assert.equal(model.rows.reduce((n,p)=>n+p.points,0),r.score);assert.equal(model.rows[0].isSelf,true);assert.ok(model.rows.slice(1).every(p=>p.points===0));
});
test('touch has a dedicated Q return command and pause controls describe the new semantics',()=>{
 const source=readFileSync(new URL('../dist/session-ui.js',import.meta.url),'utf8');assert.match(source,/id="touch-q"/);assert.match(source,/commands\.return\(\)/);assert.doesNotMatch(source,/id="computer-desktop"/);
});

test('pink mouth bubbles never travel, never attach to self or through a wall; charge changes duration not attached size',()=>{
 const r=new ClassroomRound({target:1000});r.start();r._advanceTeacher=()=>{};const p=r.player;for(const other of r.students)if(other!==p)Object.assign(other,{x:-100,z:-100,seated:false});r.teacher.x=r.teacher.z=40;
 Object.assign(p,{x:6.9,z:0,yaw:Math.PI/2,seated:false,_bubbleElapsed:4});const other=r.students.find(s=>s!==p);Object.assign(other,{x:8,z:0});assert.equal(r._touchMouthBubble(p),false,'solid classroom wall must prevent adhesion');assert.equal(r.bubbles.length,0);
 Object.assign(p,{x:10,z:0,yaw:0,_bubbleElapsed:3.75});Object.assign(other,{x:10,z:.8});assert.equal(r._touchMouthBubble(p),true);assert.equal(r.bubbles[0].attachedId,other.id);assert.equal(r.bubbles[0].charge,1);assert.equal(r.bubbles[0].lifetime,6);r.bubbles=[];other._bubbleUntil=0;p._bubbleElapsed=7.5;other.z=1.27;assert.equal(r._touchMouthBubble(p),true);assert.equal(r.bubbles[0].charge,1);assert.equal(r.bubbles[0].lifetime,10);
 other.x=30;other.z=30;r.bubbles=[];p._bubbleElapsed=4;assert.equal(r._releaseBubble(p),true);assert.equal(r.bubbles.length,0);r._advanceBubbles(2);assert.equal(r.bubbles.length,0);
});

test('surveillance E deploys or views, and Q closes surveillance before touching an item underneath',()=>{
 const s={status:'playing',stage:'class',role:'teacher',player:{},teacher:{carriedId:null},drawer:{drawnSlot:null},surveillance:{viewing:null}};
 assert.equal(interactionIntent(s,{kind:'surveillance',id:'wall-a',ready:true,installed:false},'E').method,'deploySurveillance');
 assert.equal(interactionIntent(s,{kind:'surveillance',id:'wall-a',ready:false,installed:true},'E').method,'viewSurveillance');
 assert.equal(interactionIntent(s,{kind:'surveillance',id:'wall-a',ready:false,installed:false},'E'),null);
 s.surveillance.viewing='wall-a';s.teacher.carriedId=3;assert.equal(interactionIntent(s,{kind:'rear-door'},'Q').method,'closeSurveillance');
});

test('raised books limit the visible mouth bubble and block adhesion; lowering the book clears the route',()=>{
 const r=new ClassroomRound({target:1000});r.start();const p=r.player,target=r.students.find(s=>s!==p);for(const actor of r.students)if(actor!==p)Object.assign(actor,{x:-100,z:-100});r.teacher.x=r.teacher.z=40;
 Object.assign(p,{_bubbleElapsed:4,action:'gum',_drawnSlot:0});Object.assign(target,{x:p.x,z:p.z+Math.cos(p.yaw)*.8,seated:true});
 const book=r.books[p.seatId];book.amount=1;book.raised=true;const blocked=r._mouthBubbleGeometry(p),bookZ=r.seats[p.seatId].deskZ-Math.cos(p.yaw)*.28;
 assert.ok(blocked.radius<.11);assert.ok(Math.hypot(Math.max(0,Math.abs(blocked.center.z-bookZ)-.02),blocked.center.y-1.35)>blocked.radius);assert.equal(r._touchMouthBubble(p),false);assert.equal(r.bubbles.length,0);assert.equal(r.snapshot().player.bubble.radius,blocked.radius);
 book.amount=0;book.raised=false;assert.ok(r._mouthBubbleGeometry(p).radius>blocked.radius);assert.equal(r._touchMouthBubble(p),true);assert.equal(r.bubbles[0].attachedId,target.id);
 Object.assign(p,{x:6.9,z:0,yaw:Math.PI/2,seated:false});const wallBubble=r._mouthBubbleGeometry(p);assert.ok(wallBubble.center.x+wallBubble.radius<=7.20+.001,'displayed sphere cannot extend into the classroom wall');
});

test('classroom door opens with people in its swing and keeps their positions',()=>{
 const r=new ClassroomRound();r.start();const bystander=r.students.find(s=>s!==r.player);
 for(const person of [bystander,r.teacher]){
  updateLayoutDoors(r.layout,{rearDoorClosed:true});
  Object.assign(person,{x:7.30,z:-8});assert.ok(r.setRearDoor(false));assert.equal(r.layout.rearDoorClosed,false);
  assert.equal(person.x,7.30);assert.equal(person.z,-8);
 }
});
test('server door completion allows a second human to cross during the 2-second hold',()=>{
 const room=new CampusRoom({code:'540009',seed:54}),host=room.join({name:'老师',rolePreference:'teacher'}),a=room.join({name:'甲'}),b=room.join({name:'乙'});room.begin(host);for(let i=0;i<301;i++)room.tick(.1);room.sim._seatingRoutes.clear();for(const p of room.sim.students)Object.assign(p,{seated:false,x:-100,z:-100,_decisionAt:Infinity});
 updateLayoutDoors(room.sim.layout,{rearDoorClosed:true});Object.assign(a.context.player,{x:6.3,z:-8,yaw:Math.PI/2,seated:false});Object.assign(b.context.player,{x:7.3,z:-8,seated:false});assert.equal(room.command(a,'setDoorUse',[true,false]),true);for(let i=0;i<31;i++)room.tick(.1);assert.equal(room.sim.layout.rearDoorClosed,false);assert.equal(b.context.player.x,7.3);
});

test('aiming at the physical role badges changes in place with E or touch, without a dialog',()=>{
 const f=fixture(),world=campusScene();
 try{
  const round=createSoloRound({role:'student',seed:73});
  round.start({gathering:true});f.game.setRound(round);
  const p=round.player;
  Object.assign(p,{x:ROLE_LOCKER.x-1.79,z:ROLE_LOCKER.z,seated:false,yaw:Math.PI/2,pitch:.06,character:'girl',variant:'girl'});
  const locker=world.campus.getTargets().lockers[0].object;
  function aim(z){
   const ray=new T.Raycaster(new T.Vector3(p.x,1.65,p.z),new T.Vector3(1.41,-.32,z).normalize(),0,2.5);
   const hit=ray.intersectObject(locker,true)[0],tag=hit.object.userData.campusTarget;
   f.target(tag?{kind:tag.type,id:tag.id,role:tag.role}:null);
   f.advance(.1);
  }
  aim(.99);assert.equal(f.element('#touch-e').label,'变身男老师');f.key('KeyE');
  assert.equal(f.rendered.role,'teacher');assert.equal(f.rendered.teacher.appearance,'male');
  assert.equal(f.rendered.paused,false);assert.ok(Math.hypot(f.rendered.player.x-p.x,f.rendered.player.z-p.z)<1e-6);
  aim(0);assert.equal(f.element('#touch-e').label,'变身学生');f.commands.interact();
  assert.equal(f.rendered.role,'student');assert.equal(f.rendered.player.character,'girl');
  assert.equal(f.rendered.paused,false);assert.equal(f.lockerOpens,0);
  assert.equal(document.pointerLockElement,f.element('#classroom'));
 }finally{world.dispose();f.close();}
});

test('locker sends only the chosen role to the room and rejects invalid or late interactions',()=>{
 const f=fixture(),room=new CampusRoom({code:'580308',seed:73}),host=room.join({}),player=room.join({character:'ponytail'});
 try{
  const calls=[];
  f.round.stage='gathering';f.round.player.seated=false;
  f.round.network=true;
  f.round.setPreference=(rolePreference,character,teacherVariant,teacherAppearance)=>{
   calls.push(rolePreference);
   room.command(player,'setPreference',[{rolePreference,character,teacherVariant,teacherAppearance}]);
  };
  const preview=()=>room.snapshot(host).students.find(s=>s.id===player.studentId);
  f.target({kind:'locker',role:'teacher'});f.key('KeyE');
  assert.equal(preview().previewRole,'teacher');assert.equal(preview().previewTeacherAppearance,'male');
  f.target({kind:'locker',role:'student'});f.commands.interact();
  assert.equal(preview().previewRole,'student');assert.equal(player.character,'ponytail');
  f.target({kind:'locker',role:'role'});f.key('KeyE');
  f.target({kind:'locker',role:'teacher'});f.round.stage='class';f.key('KeyE');
  assert.deepEqual(calls,['teacher','student']);assert.equal(f.lockerOpens,0);
 }finally{f.round.network=false;f.close();}
});


test('E only switches pen mode even over the chair, Space stands with the pen',()=>{
 const f=fixture();try{f.target({kind:'pen'});f.key('KeyE');f.key('KeyE');assert.equal(f.round.snapshot().player.penWriting,true);f.target({kind:'chair',id:f.round.player.seatId});f.key('KeyE');assert.ok(f.round.player.seated);assert.ok(f.round.snapshot().player.penTwirling);f.key('KeyE');assert.ok(f.round.snapshot().player.penWriting);f.key('Space');assert.equal(f.round.player.seated,false);assert.equal(f.round.snapshot().player.penTwirling,true);assert.equal(f.round.snapshot().player.penWriting,false);f.key('KeyQ');assert.equal(f.round.player._drawnSlot,null);}finally{f.close();}
});


test('carrying a pen into the office cannot trap a pupil in the chair or write on a missing book',()=>{
 const f=fixture();try{
  const p=f.round.player,source=p.seatId;f.target({kind:'pen'});f.key('KeyE');f.target({kind:'chair',id:source});f.key('Space');assert.equal(p.seated,false);
  Object.assign(p,{x:OFFICE_CHAIR.x,z:OFFICE_CHAIR.z});f.target({kind:'office-chair',id:OFFICE_CHAIR.id});f.key('KeyE');assert.equal(p.seated,true);assert.equal(p._officeChair,true);assert.equal(f.round.snapshot().drawer.canReturn,false);
  assert.equal(f.round.togglePenMode(),false,'there is no classroom book at the office chair');assert.equal(f.round.snapshot().player.penTwirling,true);
  f.target({kind:'office-desk',id:p._officeDeskId});f.key('KeyE');assert.ok(p.seated);f.key('Space');assert.equal(p.seated,false);assert.equal(p._penTaken,true);assert.equal(p._penSeatId,source);assert.equal(f.round.score,0);
 }finally{f.close();}
});

test('E and touch resolve the target once per press, without reusing an earlier hover',()=>{
 const f=fixture();
 try{
  for(const press of [()=>f.key('KeyE'),()=>f.commands.interact()]){
   f.target({kind:'desk'});f.advance(.1);
   f.target(null);press();assert.equal(f.round.snapshot().drawer.open,false);
   let reads=0;
   f.target(()=>++reads===1?{kind:'desk'}:null);
   press();assert.equal(f.round.snapshot().drawer.open,true);
   f.round.setDrawerOpen(false);
  }
 }finally{f.close();}
});
test('empty hands get the sit prompt only in range, and it vanishes when another player takes the seat',()=>{
 const f=fixture();try{
  const r=f.round,p=r.player,seat=r.seats[p.seatId],t={kind:'chair',id:seat.id};
  Object.assign(p,{seated:false,seatId:null,x:seat.x,z:seat.z+1.38});
  f.target(t);f.advance(.1);
  assert.equal(r.interact(seat.id),false);assert.equal(f.element('#touch-e').label,undefined);
  p.z=seat.z+.84;f.advance(.1);
  assert.equal(f.element('#touch-e').label,'坐下');
  const other=r.students.find(o=>o!==p);other.seatId=seat.id;other.seated=true;
  assert.equal(interactionIntent(r.snapshot(),t,'E'),null);
  other.seated=false;
  f.key('KeyE');assert.equal(p.seatId,seat.id);assert.equal(p.seated,true);
 }finally{f.close();}
});
test('door prompts use the same aim and reach as starting the hold, releasing stops just that hold',()=>{
 const f=fixture();
 try{
  const r=f.round,p=r.player,t={kind:'rear-door',id:'rear',doorId:'rear'};
  updateLayoutDoors(r.layout,{rearDoorClosed:true});
  Object.assign(p,{x:5.15,z:-8,yaw:Math.PI/2,seated:false,seatId:null});
  assert.equal(r.setDoorUse(true,false,'rear'),false);assert.equal(interactionIntent(r.snapshot(),t,'E'),null);
  p.x=6.30;f.target(t);assert.ok(interactionIntent(r.snapshot(),t,'E').hold);
  f.down('KeyE');f.advance(.42);assert.equal(r.snapshot().interaction.kind,'rear-door');f.up('KeyE');assert.equal(r.snapshot().interaction.kind,null);
  f.down('KeyE');f.advance(1.9);assert.equal(r.layout.rearDoorClosed,true);
  f.advance(.2);f.up('KeyE');assert.equal(r.layout.rearDoorClosed,false);
  assert.ok(r.layout.doorMotion.rear.amount>0&&r.layout.doorMotion.rear.amount<1);
  f.advance(.5);assert.equal(r.layout.doorMotion.rear.amount,1);
  Object.assign(p,{x:8.1,z:-8.15,yaw:0});
  assert.equal(interactionIntent(r.snapshot(),t,'E'),null);
  assert.equal(interactionIntent(r.snapshot(),t,'Q')?.hold,true);
  f.down('KeyQ');f.advance(1.9);
  assert.equal(f.element('#use-progress').attrs['aria-label'],'关门进度');
  f.up('KeyQ');f.advance(.2);
  assert.equal(r.layout.rearDoorClosed,false);
  assert.equal(r.snapshot().interaction.kind,null);
  f.commands.return();f.advance(.8);f.commands.returnEnd();f.advance(2.4);
  assert.equal(r.layout.rearDoorClosed,false);
  f.commands.return();f.advance(2.1);f.commands.returnEnd();
  assert.equal(r.layout.rearDoorClosed,true);
 }finally{f.close();}
});
test('an E tap never cancels unrelated held actions or floods the command queue with release commands',()=>{
 const f=fixture();try{
  const calls=[];
  for(const name of ['setFixtureUse','setRescue','setWriting','setDoorUse'])f.round[name]=(...args)=>calls.push([name,...args]);
  f.target({kind:'desk'});f.key('KeyE');f.commands.interactEnd();
  assert.equal(f.round.snapshot().drawer.open,true);assert.deepEqual(calls,[]);
 }finally{f.close();}
});
test('a batched E press keeps the aim that preceded it when the player turns before send',()=>{
 const r=Object.assign(Object.create(NetworkRound.prototype),{_connected:true,_last:{},_state:{role:'student'},_queued:[],_lookSeq:0});
 r.setLook(0,0);r.setLook(Math.PI/2,0);r.setDoorUse(true,false,'rear');r.setLook(.5,0);r.setLook(.4,.1);
 assert.deepEqual(r._queued.map(c=>[c.name,...c.args]),[['setLook',Math.PI/2,0],['setDoorUse',true,false,'rear'],['setLook',.4,.1]]);
});

test('only a refused interaction sends feedback, never a stale batch or normal key release',async()=>{
 const r=Object.assign(Object.create(NetworkRound.prototype),{_connected:true,_events:[],_last:{},_state:{role:'student'},_queued:[],_lookSeq:0,_rtt:50});
 const press={method:'takeGroundItem',args:[8]};
 r._post=async(_,payload)=>{
  assert.deepEqual(JSON.parse(JSON.stringify(payload.commands[0])),{name:'takeGroundItem',args:[8],inputSeq:0});
  return {results:[false,false]};
 };
 r.sendInteraction(press);r.setRescue(null);await r._flush();
 assert.deepEqual(r.drainEvents(),[{type:'interaction-rejected',method:'takeGroundItem'}]);
 r._post=async()=>({results:[true,false]});
 r.sendInteraction(press);r.setRescue(null);await r._flush();assert.deepEqual(r.drainEvents(),[]);
 r._post=async()=>{r._inflight.clear();return {results:[false]};};
 r.sendInteraction(press);await r._flush();assert.deepEqual(r.drainEvents(),[]);
});

test('E handles a single pending bell press even with multiple taps while preparing the classroom',async()=>{
 let finishLoading;
 const loading=new Promise(resolve=>{finishLoading=resolve;});
 let preparations=0,rings=0;
 const f=fixture({scene:{classAssetsReady:false,prepareClassAssets(){preparations++;return loading;}}});
 try{
  f.round.stage='gathering';f.round.startBell=()=>{rings++;return true;};f.target({kind:'bell'});
  f.key('KeyE');f.key('KeyE');f.commands.interact();
  assert.equal(preparations,1);assert.equal(rings,0);
  finishLoading();await loading;await Promise.resolve();
  assert.equal(rings,1);
 }finally{f.close();}
});
test('pickup prompt follows the physical item, disappears after a competing pickup, and cannot take another item',()=>{
 const f=fixture();try{
  const r=f.round,p=r.player;
  Object.assign(p,{x:0,z:0,seated:false,seatId:null,yaw:0});
  const a=spawnLoose(r,p,'burger'),b=spawnLoose(r,p,'chips'),target={kind:'ground-item',id:a.id,action:'burger'};
  f.target(target);Object.assign(a,{x:0,z:3,y:.12});
  assert.equal(interactionIntent(r.snapshot(),target,'E'),null);
  a.z=.7;assert.equal(interactionIntent(r.snapshot(),target,'E').label,'拿取');
  r.groundItems.delete(a.id);f.key('KeyE');assert.equal(p._drawnSlot,null);assert.ok(r.groundItems.has(b.id));
  Object.assign(b,{x:0,z:.7,y:.1});f.target({kind:'ground-item',id:b.id,action:b.action});f.key('KeyE');
  assert.equal(r.groundItems.has(b.id),false);assert.equal(r.snapshot().selected,'chips');
 }finally{f.close();}
});
test('supply cart E only offers a reachable lid and an available item in an open cart',()=>{
 const f=fixture({map:'playground'});try{
  const r=f.round,cart=PLAYGROUND_LAYOUT.coolers[0];
  const lid={kind:'cooler-lid',id:0},item={kind:'cooler-item',id:0};
  Object.assign(r.player,{seated:false,x:cart.x+4,z:cart.z});
  assert.equal(interactionIntent(r.snapshot(),lid,'E'),null);
  r.player.x=cart.x+Math.sin(cart.yaw)*.9;
  assert.equal(interactionIntent(r.snapshot(),item,'E'),null);
  f.target(lid);f.key('KeyE');assert.ok(r.snapshot().coolerLids[0]);
  f.target(item);f.key('KeyE');assert.equal(r.snapshot().coolerSlots[0],null);
  r.dropItem();assert.equal(interactionIntent(r.snapshot(),item,'E'),null);
 }finally{f.close();}
});

test('computer E opens the hovered icon and fires, Q returns to desktop then releases focus without standing',()=>{
 const f=fixture({map:'computer'});try{
  const r=f.round,p=r.player,id=p.seatId;
  const slot=r.snapshot().drawer.slots;
  f.target({kind:'computer',id,app:'miner'});f.advance(.13);assert.equal(p._computerApp,'desktop');
  f.key('KeyE');assert.equal(p._computerApp,'miner');
  f.key('KeyE');assert.equal(p._arcades.miner.phase,'cast');
  f.key('KeyQ');assert.equal(p._computerApp,'desktop');assert.ok(p.seated&&p._computerActive);
  f.key('KeyQ');f.advance(.6);assert.equal(p._computerActive,false);assert.ok(p.seated);
  f.key('KeyE');assert.ok(p._computerActive);assert.equal(p._computerApp,'desktop');
  f.key('KeyS');f.key('KeyS');f.key('KeyS');f.key('KeyS');f.key('KeyE');
  assert.equal(p._computerApp,'tetris','keyboard selection takes priority over hover');
  const before=[p.x,p.z];f.down('KeyA');f.advance(.1);f.up('KeyA');f.key('KeyE');
  assert.ok(p._arcades.tetris.rows.some(Boolean));assert.deepEqual([p.x,p.z],before);
  assert.deepEqual(r.snapshot().drawer.slots,slot);
  f.key('Space');f.advance(.5);assert.equal(p.seated,false);assert.equal(p._computerActive,false);
 }finally{f.close();}
});
test('computer touch and custom bindings share the same commands and never back out of two states at once',()=>{
 const f=fixture({map:'computer'});try{
  const p=f.round.player,id=p.seatId;
  f.target({kind:'computer',id,app:'snake'});f.advance(.14);
  f.commands.interact();assert.equal(p._computerApp,'snake');
  f.commands.return();f.commands.returnEnd();assert.equal(p._computerApp,'desktop');assert.ok(p.seated);
  f.rebind({interact:'KeyF',return:'KeyR',jump:'KeyJ',use:'Mouse0'});
  f.target({kind:'computer',id,app:'miner'});f.advance(.1);
  f.key('KeyE');assert.equal(p._computerApp,'desktop');
  f.key('KeyF');assert.equal(p._computerApp,'miner');
  f.key('KeyR');assert.equal(p._computerApp,'desktop');
  f.key('KeyJ');assert.equal(p.seated,false);
 }finally{f.close();}
});
test('a standing diner can hand the same meal back to the belt and cannot return it after the belt moves away',()=>{
 const f=fixture({map:'cafeteria'});try{
  const r=f.round,p=r.player,m=mealPortion(0,r._sessionElapsed);
  Object.assign(p,{seated:false,seatId:null,x:m.x+.81,z:m.z});
  f.target({kind:'meal',id:0,lap:m.lap});f.key('KeyE');assert.equal(r.snapshot().drawer.source.meal,0);
  f.target(null);f.key('KeyQ');assert.equal(r.snapshot().mealsTaken[0],undefined);assert.equal(r.groundItems.size,0);
  f.target({kind:'meal',id:0,lap:m.lap});f.key('KeyE');p.z+=3;
  assert.equal(r.returnItem(),false);assert.equal(r.snapshot().mealsTaken[0],m.lap);
  f.target(null);f.key('KeyQ');assert.equal(r.groundItems.size,1);
 }finally{f.close();}
});
test('left click tosses one serving along the reticle even without a near prompt or with a stale target',()=>{
 for(const stale of [false,true]){
  const f=fixture({map:'hotpot'});try{
   const r=f.round,p=r.player,pot=r.hotpots[r.seats[p.seatId].tableId];
   r.setDrawerOpen(true);assert.ok(r.takeSlot(0));const dish=r.snapshot().drawer.source.dish;
   const dx=pot.x-p.x,dz=pot.z-p.z;
   r.setLook(Math.atan2(dx,dz),Math.atan2(actorEyeHeight(p,r.map)-1.15,Math.hypot(dx,dz)));
   f.target(stale?{kind:'hotpot',id:(pot.id+1)%r.hotpots.length}:null);
   f.mouse(true);f.mouse(false);
   assert.equal(r.snapshot().drawer.drawnSlot,null);
   assert.equal(pot.pieces.length,0);
   assert.equal(r.groundItems.size,1);
   assert.equal(r.snapshot().groundItems[0].dish,dish);
   r.step(1.25);
   assert.equal(pot.pieces.length,HOTPOT_RECIPES[dish]);
   assert.equal(r.groundItems.size,0);
   assert.equal(r.score,0);
  }finally{f.close();}
 }
});

test('menu solo entry can detach the room and start successive rounds without losing layout rotation',()=>{
 const f=fixture();
 try{
  for(const map of ['computer','toilet','hotpot','dorm','classroom']){
   let previous=null;
   for(let n=0;n<2;n++){
    f.game.exit();
    f.game.setRound(null);
    f.game.start({role:'student',map,solo:true});
    f.advance(.05);
    assert.equal(f.rendered.map,map);
    assert.equal(f.rendered.stage,'gathering');
    const next=f.rendered.seats[0].pattern;
    if(map!=='dorm')assert.notEqual(next,previous);
    previous=next;
   }
  }
 }finally{f.close();}
});

test('bricks on touch: hold the stick to move the paddle, tap to serve and back out',()=>{
 const f=fixture({map:'computer'});try{
  const p=f.round.player,id=p.seatId;
  f.target({kind:'computer',id,app:'bricks'});f.advance(.14);f.commands.interact();f.advance(.1);
  assert.equal(p._computerApp,'bricks');const s=p._arcades.bricks;
  f.setTouchSide(-1);f.advance(.6);assert.ok(s.paddle<356);assert.equal(s.x,s.paddle);
  f.setTouchSide(0);f.commands.interact();f.advance(.1);assert.equal(s.phase,'playing');assert.ok(s.y<354);
  f.commands.return();f.commands.returnEnd();assert.equal(p._computerApp,'desktop');assert.ok(p.seated);
 }finally{f.close();}
});
