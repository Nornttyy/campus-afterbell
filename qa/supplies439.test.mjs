import test from 'node:test';
import assert from 'node:assert/strict';
import {ClassroomRound,RESCUE_DURATION} from '../dist/classroom-rules.js';
import {OPEN_CAMPUS_MAPS} from '../dist/campus-destinations.js';
import {actorBodyVolume,actorEyePosition,OFFICE_DESK,OFFICE_CHAIR} from '../dist/classroom-layout.js';
import {equipLoose,takeLoose} from '../dist/field-items116.js';
import {mealPortion,SERVING_LAP} from '../dist/upper-floors85.js';
import {supplyRoll,cleaningReward,outdoorReward,mealAt,BUFFET_MENU,LAB_REWARDS,earnLabReward,
  SUPPLIES,SUPPLY_IDS,EXTRA_FOODS,SMALL_SCALE,GADGETS,DRAWER_TOOLS} from '../dist/supply-list439.js';
import {clawAim} from '../dist/supply-effects439.js';

function play(map='classroom',seed=73){
 const r=new ClassroomRound({map,seed,target:10000});r.start();r.stage='class';
 r._perceive=r._advanceTeacher=()=>{};
 for(const a of r.students)if(a!==r.player){a._decisionAt=Infinity;a.visible=false;}
 Object.assign(r.player,{x:0,z:3.8,yaw:Math.PI,pitch:0,visible:true,seated:false,caught:false,captivity:'free',seatId:null});
 r.teacher.visible=false;
 return r;
}
function other(r,id=0,z=2.8){
 const s=r.students.filter(a=>a!==r.player)[id];
 r._team.add(s.id);
 Object.assign(s,{visible:true,captivity:'free',_returnRoute:null,seated:false,seatId:null,x:0,z,yaw:0,pitch:0,caught:false});
 return s;
}
function start(r,k,pitch=0){
 const p=r.player;
 equipLoose(r,p,k);p.pitch=pitch;
 assert.equal(r.hold(true),true,k);
}
function drink(r,k){
 start(r,k,1.24);r.step(1.65);
 assert.equal(r.player._drawnSlot,null);
}

test('sources are limited to teaching rounds on the existing floors',()=>{
 const draws=fn=>new Set(Array.from({length:10000},(_,i)=>fn((i+.5)/10000)).filter(Boolean));
 const fruits=['dragonFruit','coconutPowder'];
 for(const map of [...OPEN_CAMPUS_MAPS,'art','schoolGate','pool']){
   const expected=[];
   if(['classroom','night','tiered','toilet','cleanup'].includes(map))expected.push(...fruits);
   assert.deepEqual(draws(n=>supplyRoll(map,n,false)),new Set(expected),map);
   if(['classroom','night','tiered','hotpot','exam','bus','cleanup'].includes(map))expected.push(...DRAWER_TOOLS);
   if(['classroom','night','tiered','toilet','dorm','hotpot','exam','bus'].includes(map))expected.push(...GADGETS,'fakeBell');
   assert.deepEqual(draws(n=>supplyRoll(map,n,true)),new Set(expected),map);
 }
 assert.deepEqual(draws(outdoorReward),new Set([...GADGETS,'smoke','flash']));
 assert.deepEqual(draws(n=>cleaningReward(true,n)),new Set(GADGETS));
 assert.deepEqual(draws(n=>cleaningReward(false,n)),new Set([...GADGETS,...fruits]));
 assert.deepEqual(new Set(Array.from({length:2500},(_,i)=>mealAt(i%10,1+Math.floor(i/10)))),new Set(BUFFET_MENU));
 for(const k of ['steamedBun','fries','friedChicken','cakeSlice','drumstick'])assert.ok(Array.from({length:10},(_,i)=>mealAt(i,0)).includes(k));
 assert.deepEqual(SUPPLY_IDS.filter(k=>/backpack|sausage|watermelon|speaker|detector/i.test(k)),[]);
});

test('a normal drawer can present, take, return and consume a new item',()=>{
 const r=new ClassroomRound({map:'classroom',seed:73});r.start();
 const p=r.player,slot=p._slots[0];slot.action='dragonFruit';
 r.stage='class';p.seated=true;p._drawerOpen=false;
 assert.ok(r.setDrawerOpen(true));assert.ok(r.takeSlot(0));
 assert.equal(r.snapshot().selected,'dragonFruit');
 assert.ok(r.returnItem());assert.ok(r.takeSlot(0));assert.equal(r.snapshot().drawer.drawnSlot,0);
 assert.ok(r.setLook(p.yaw,1.2));assert.ok(r.hold(true));r.step(1.8);
 assert.equal(p.completed.dragonFruit,1);assert.equal(slot.action,null);assert.ok(slot.readyAt>r.elapsed);
});

test('all extra foods consume on a real bite, stop on release and credit once',()=>{
 for(const k of EXTRA_FOODS){
  const r=play();start(r,k);r.step(.45);assert.equal(r.player.progress,0,k);
  r.setLook(Math.PI,1.21);r.step(.56);const partial=r.player.progress;
  assert.ok(partial>.2&&partial<.6,k);
  r.hold(false);r.step(.2);assert.equal(r.player._slots[0].progress,0);assert.equal(r.player._eating,false);assert.equal(r.score,0);
  assert.equal(r.hold(true),true);r.step(1.64);
  assert.equal(r.score,SUPPLIES[k].points,k);assert.equal(r.completed[k],1,k);
  assert.equal(r.hold(true),false);assert.equal(r.player._drawnSlot,null);
 }
});

test('fruit and powder have independent, eight second face marks shared with observers',()=>{
 const r=play(),p=r.player,face=()=>r.snapshot().students.find(a=>a.id===p.id).faceMark;
 drink(r,'dragonFruit');assert.equal(face(),'dragonFruit');
 r.step(2);drink(r,'coconutPowder');assert.equal(face(),'mixed');
 r.step(4.45);assert.equal(face(),'coconutPowder');
 r.step(3.61);assert.equal(face(),undefined);
});

test('vials change sight, eye position and collider together; pause and a real stun clear safely',()=>{
 const r=play(),p=r.player,before=actorBodyVolume(p,r.map),eye=actorEyePosition(p,r.map);
 drink(r,'shrink');drink(r,'invisibility');
 assert.equal(r.snapshot().player.small,true);assert.equal(r.snapshot().player.invisible,true);
 const vol=actorBodyVolume(p,r.map),low=actorEyePosition(p,r.map);
 assert.ok(Math.abs((vol.maxX-vol.minX)/(before.maxX-before.minX)-SMALL_SCALE)<1e-6);
 assert.ok(Math.abs(low.y/eye.y-SMALL_SCALE)<1e-6);
 assert.equal(r._canSee(r.teacher,p),false);
 r.pause(true);r.step(2);assert.ok(p.small&&p.invisible);
 r.pause(false);assert.ok(r._stunAny(p,1.5,'chalk'));
 assert.ok(!p.small&&!p.invisible);assert.equal(r.snapshot().supply,undefined);
 const another=play(); drink(another,'shrink');another.step(3);drink(another,'invisibility');
 another.step(25.5);assert.ok(!another.player.small&&another.player.invisible);
 another.step(4.55);assert.equal(another.snapshot().supply,undefined);
});

test('a dart stops at the first body, cannot pass a wall, and expires with the class',()=>{
 const r=play(),s=other(r),bystander=other(r,1,2.28);
 start(r,'blowpipe');assert.equal(r.darts.length,1);assert.equal(r.snapshot().darts.length,1);
 r.step(.10);assert.equal(s.captivity,'stunned');assert.equal(bystander.captivity,'free');
 assert.ok(s._chalkUntil-r.elapsed>4.89);assert.equal(r.snapshot().darts,undefined);
 const wall=play(),a=other(wall);Object.assign(wall.player,{x:6.75,z:0,yaw:Math.PI/2});Object.assign(a,{x:8,z:0});
 start(wall,'blowpipe');wall.step(.15);assert.equal(a.captivity,'free');assert.equal(wall.darts.length,0);
 const t=play();Object.assign(t.teacher,{x:0,z:2.7,visible:true});start(t,'blowpipe');
 t.step(.2);assert.ok(t.teacher._chalkUntil>4.9);
 start(t,'blowpipe');t._finish('won','mischief');assert.equal(t.darts.length,0);
});

test('a miss is free, three real grabs break the pliers, a stunned victim is released',()=>{
 const r=play();equipLoose(r,r.player,'tongs');
 assert.equal(r.hold(true),false);assert.equal(r.snapshot().supply.grabs,3);
 const s=other(r);assert.equal(clawAim(r,r.player)?.id,s.id);
 assert.ok(r.hold(true));assert.equal(s._clampedBy,r.player.id);assert.equal(r.snapshot().supply.grabs,2);
 assert.ok(r.controlSupply('release'));assert.equal(s._clampedBy,undefined);
 const next=other(r,1);Object.assign(s,{x:4,z:6});
 assert.ok(r.hold(true));assert.equal(next._clampedBy,r.player.id);
 assert.ok(r._stunAny(next,2,'chalk'));assert.equal(next._clampedBy,undefined);assert.equal(r.player._clampId,undefined);
 Object.assign(next,{x:4,z:6});other(r,2);assert.ok(r.hold(true));assert.equal(r.snapshot().supply.grabs,0);
 assert.ok(r.controlSupply('release'));assert.equal(r.player._drawnSlot,null);assert.equal(r.hold(true),false);
});

test('dropping on the floor or returning a serving cannot reset the number of grabs',()=>{
 const r=play(),p=r.player;equipLoose(r,p,'tongs');p._slots[0].grabs=2;
 assert.ok(r.dropItem());const item=[...r.groundItems.values()].find(b=>b.action==='tongs');
 assert.equal(item.grabs,2);Object.assign(item,{settled:true,x:p.x,y:.09,z:p.z-.2});assert.ok(takeLoose(r,item.id));
 assert.equal(r.snapshot().supply.grabs,1);
 const buffet=play('cafeteria');let m;
 for(let lap=1;lap<200;lap++){
  buffet._sessionElapsed=(lap+.1)*SERVING_LAP;
  m=mealPortion(0,buffet._sessionElapsed);if(m.action==='tongs')break;
 }
 assert.equal(m.action,'tongs');Object.assign(buffet.player,{x:m.x+.6,z:m.z});assert.ok(buffet.takeMeal(0,m.lap));
 buffet.player._slots[0].grabs=2;assert.ok(buffet.returnItem());assert.ok(buffet.takeMeal(0,m.lap));
 assert.equal(buffet.snapshot().supply.grabs,1);
});

test('pliers shorten the held rescue, then put the rescued pupil in the claw',()=>{
 const r=play(),s=other(r);Object.assign(s,{captivity:'bound',caught:true,_boundAt:r.elapsed});
 equipLoose(r,r.player,'tongs');assert.ok(r.setRescue(s.id));
 r._advanceHeldRescue(RESCUE_DURATION*.68);assert.equal(s.captivity,'bound');
 r._advanceHeldRescue(RESCUE_DURATION*.03);assert.equal(s.captivity,'free');
 assert.equal(s._clampedBy,r.player.id);assert.equal(r.snapshot().supply.grabs,2);
});

test('fake bell is indoor only, leaves humans and the actual lesson in place and assigns distinct seats',()=>{
 const r=play();const p=r.player;equipLoose(r,p,'fakeBell');p.x=9;
 assert.equal(r.hold(true),false);p.x=0;
 r._random=()=>.1;
 for(const a of r.students)if(a!==p){
   const seat=r.seats[a.id];Object.assign(a,{x:seat.x,z:seat.z,visible:true,seated:true,seatId:seat.id});
 }
 const friend=r.students.find(a=>a!==p);friend.networkHuman=true;
 assert.ok(r.hold(true));r.step(1.63);
 assert.equal(r.stage,'class');assert.ok(friend.seated&&!friend._bellTrip);
 const trips=r.students.filter(a=>a._bellTrip);
 assert.ok(trips.length>1);assert.equal(new Set(trips.map(a=>a._targetSeatId)).size,trips.length);
 assert.ok(trips.every(a=>a._targetSeatId!==friend.seatId));
 assert.equal(r._events.filter(e=>e.type==='false-bell').length,1);
});

test('a computer prize survives slot refresh and restores the ordinary item after use',()=>{
 const r=play('computer'),p=r.player;p.seated=true;r._supplyRoll=()=>0;
 const slot=p._slots[0],old=slot.action;
 earnLabReward(r,p,'tetris');assert.equal(slot.action,'drink');assert.equal(slot.underPrize,old);
 earnLabReward(r,p,'tetris');assert.equal(slot.underPrize,old);
 assert.equal(r._events.filter(e=>e.type==='lab-prize').length,1);
 Object.assign(slot,{action:null,readyAt:0});r._refillDrawers();assert.equal(slot.action,old);assert.equal(slot.prize,undefined);
 p._arcades={bricks:{}};for(let i=0;i<3;i++){earnLabReward(r,p,'bricks',1);slot.action=null;r._refillDrawers();}
 assert.equal(p._arcades.bricks.rewarded[1],2);assert.ok(LAB_REWARDS.includes('tongs'));
});

test('the exam has two teacher answer cards and the bus has two loose lunches',()=>{
 const r=play('exam');
 assert.equal([...r.officeSlotsByDesk.values()].flat().filter(slot=>slot.action==='examKey').length,2);
 assert.equal(r.officeSlotsByDesk.get(OFFICE_DESK.id).filter(slot=>slot.action==='examKey').length,2);
 const [first,second]=r.officeSlots;
 assert.notEqual(first.question,second.question);
 const p=r.player;
 Object.assign(p,{x:OFFICE_CHAIR.x,z:OFFICE_CHAIR.z});
 assert.ok(r.openOfficeDrawer());
 assert.equal(r.snapshot().drawer.slots[1].question,second.question);
 assert.ok(r.takeSlot(1));
 assert.equal(r.snapshot().player.cardQuestion,second.question);
 assert.ok(r.hold(true));r.step(1.66);assert.equal(p._examHints.length,1);
 assert.equal(p._examHints[0].question,second.question);
 assert.ok(r.player._examHints[0].until-r.elapsed>119.8);
 const bus=play('bus');const lunch=[...bus.groundItems.values()].filter(o=>o.action==='lunch');
 assert.equal(lunch.length,2);assert.ok(lunch.every(b=>b.settled));
});


test('a pocket bell has to finish indoors and rings once per completed press',()=>{
 const r=play(),p=r.player;equipLoose(r,p,'fakeBell');
 const item=p._slots[p._drawnSlot],rings=()=>r._events.filter(e=>e.type==='false-bell').length;
 assert.ok(r.hold(true));r.step(1.45);assert.equal(rings(),0);r.hold(false);
 assert.equal(item.progress,0);assert.equal(item.action,'fakeBell');
 assert.ok(r.hold(true));r.step(.85);p.x=9;r.step(.85);
 assert.equal(rings(),0);assert.equal(item.action,'fakeBell');
 p.x=0;assert.ok(r.hold(true));r.step(1.55);assert.equal(rings(),0);r.step(.08);
 assert.equal(rings(),1);assert.equal(item.action,null);
 assert.equal(r.score,0);assert.equal(r.stage,'class');
 assert.equal(r.hold(true),false);r.step(1.8);assert.equal(rings(),1);
});

test('one listener gets a vacant seat, 70 percent is exclusive and an active trip cannot be re-rolled',()=>{
 const r=play(),[first,second,guest]=r.students.filter(s=>s!==r.player);
 for(const [i,s] of [first,second,guest].entries()){
   const desk=r.seats[i];
   Object.assign(s,{x:desk.x,z:desk.z,visible:true,seated:true,seatId:i,captivity:'free',networkHuman:s===guest});
 }
 const draws=[.699999,.70];r._random=()=>draws.shift()??.70;
 equipLoose(r,r.player,'fakeBell');r._completeAction(r.player,r.player._slots[0]);
 assert.deepEqual(draws,[]);assert.ok(first._bellTrip);
 assert.ok(![0,1,2].includes(first._targetSeatId));assert.equal(first.seated,false);
 assert.ok(second.seated&&guest.seated&&!second._bellTrip&&!guest._bellTrip);
 const trip=first._bellTrip;
 equipLoose(r,r.player,'fakeBell');r._completeAction(r.player,r.player._slots[0]);
 assert.equal(first._bellTrip,trip);
 r.step(9);
 assert.equal(first._bellTrip,undefined);assert.ok(first.seated);
 assert.notEqual(first.seatId,0);assert.equal(second.seatId,1);assert.equal(guest.seatId,2);
});

test('each numbered answer remains attached across an interrupted read, throw and pickup',()=>{
 for(const seed of [45,73,101,232]){
  const r=play('exam',seed),p=r.player;
  Object.assign(p,{x:OFFICE_CHAIR.x,z:OFFICE_CHAIR.z});
  assert.ok(r.openOfficeDrawer());
  const index=seed%2,number=r.officeSlots[index].question;
  assert.ok(r.takeSlot(index));assert.ok(r.hold(true));r.step(.7);r.hold(false);
  assert.equal(p._examHints?.length||0,0);
  assert.ok(r.dropItem());const card=[...r.groundItems.values()].find(o=>o.action==='examKey');
  assert.equal(card.question,number);
  assert.equal(r.snapshot().groundItems.find(o=>o.id===card.id).question,number);
  Object.assign(card,{x:p.x+.2,z:p.z,y:1.36,settled:true});
  assert.ok(takeLoose(r,card.id));assert.equal(r.snapshot().player.cardQuestion,number);
  assert.ok(r.hold(true));r.step(1.68);
  assert.equal(p._examHints[0].question,number);
 }
});
