import test from 'node:test';
import assert from 'node:assert/strict';
import {SoloStudentRound} from '../dist/solo-round.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {CampusRoom} from '../server/room-simulation.js';

function fixture(map){
  const r=new SoloStudentRound({map,seed:59});r.start();
  for(const p of r.students)if(p!==r.player)Object.assign(p,{seated:false,seatId:null,visible:false,x:-45-p.id,z:-45});
  return r;
}
function key(round,code,target=null){
  const action=interactionIntent(round.snapshot(),target,code);
  assert.ok(action,'expected '+code+' prompt');
  return round[action.method](...action.args);
}
function sit(r,dest){
  Object.assign(r.player,{x:dest.exitX??dest.x,z:dest.exitZ??dest.z});
  assert.equal(r.interact(dest.id),'seated');
}
function drink(r){
  r.player._slots[0].action='drink';
  assert.ok(key(r,'E',{kind:'desk'}));
  assert.ok(key(r,'E',{kind:'item',slot:0}));
}

for(const map of ['classroom','night','computer','bus'])test(map+' returning to the desk beside you never opens the new drawer',()=>{
  const r=fixture(map),p=r.player,source=p._slots,at=p.seatId;
  const dist=s=>Math.hypot(s.x-p.x,s.z-p.z);
  const dest=r.seats.filter(s=>s.id!==at&&(s.busDeck??0)===(p.busDeck??0)).sort((a,b)=>dist(a)-dist(b))[0];
  assert.ok(dist(dest)<1.35);
  drink(r);
  assert.equal(key(r,'Space'),'stood');sit(r,dest);
  assert.ok(r.snapshot().drawer.canReturn);
  assert.ok(key(r,'Q'));
  assert.equal(p._drawerOpen,false);
  assert.equal(source[0].action,'drink');
  assert.equal(source[0].heldBy,undefined);
  assert.notEqual(p._slots,source);
  assert.equal(r.classSlotsBySeat.get(dest.id),p._slots);
  assert.equal(r.classSlotsBySeat.get(at),source);
  assert.ok(key(r,'E',{kind:'desk'}));
});

test('a cupboard cannot be reopened with Q while lying down or from the other bunk',()=>{
  const r=fixture('dorm'),p=r.player,bed=r.seats[p.seatId],stock=p._slots;
  const other=r.seats.find(s=>s.bunkId===bed.bunkId&&s.id!==bed.id);
  assert.ok(r.setBedLying(false));drink(r);assert.ok(r.setBedLying(true));
  assert.equal(r.snapshot().drawer.canReturn,false);
  assert.equal(interactionIntent(r.snapshot(),null,'Q').method,'dropItem');
  assert.equal(r.returnItem(),false);assert.equal(p._drawerOpen,false);
  assert.equal(key(r,'Space'),'stood');sit(r,other);assert.ok(r.setBedLying(false));
  assert.equal(r.returnItem(),false);assert.equal(p._drawerOpen,false);
  assert.equal(stock[0].heldBy,p.id);assert.equal(p._drawnSlot,0);
  assert.equal(key(r,'Space'),'stood');sit(r,bed);assert.ok(r.setBedLying(false));
  assert.ok(key(r,'Q'));assert.equal(p._drawerOpen,true);assert.equal(p._slots,stock);
  assert.equal(stock[0].heldBy,undefined);
});

test('one hand keeps the book up while using storage, Q always resolves to one available action',()=>{
  const r=fixture('classroom'),p=r.player,book=r.books[p.seatId];
  if(!book.raised)assert.ok(r.setBookRaised(true));
  drink(r);assert.ok(book.raised);
  assert.notEqual(r.snapshot().students[p.id].mood,'reading');
  assert.ok(key(r,'Q',{kind:'book'}));
  assert.ok(book.raised);assert.ok(p._drawerOpen);assert.equal(p._drawnSlot,null);
  assert.equal(r.snapshot().students[p.id].mood,'reading');
  assert.ok(key(r,'Q',{kind:'book'}));assert.equal(book.raised,false);assert.ok(p._drawerOpen);
  assert.ok(key(r,'Q',{kind:'book'}));assert.equal(p._drawerOpen,false);
  assert.ok(key(r,'E',{kind:'book'}));assert.ok(key(r,'Q',{kind:'desk'}));
  assert.equal(book.raised,false);assert.equal(p._drawerOpen,false);
});

test('one pupil carrying away a drink never supplies action progress to the next pupil',()=>{
  const room=new CampusRoom({code:'387001',map:'classroom',seed:59});
  const t=room.join({rolePreference:'teacher'}),a=room.join({name:'甲'}),b=room.join({name:'乙'});
  room.begin(t);for(let i=0;i<301;i++)room.tick(.1);
  room.sim._seatingRoutes.clear();
  for(const p of room.sim.students)if(!p.networkHuman)Object.assign(p,{seated:false,seatId:null,x:-40-p.id,z:-40});
  const seat=room.sim.seats[9],first=a.context.player,second=b.context.player;
  const sitHere=m=>{
    Object.assign(m.context.player,{x:seat.x,z:seat.z});
    assert.equal(room.command(m,'interact',[seat.id]),'seated');
    assert.ok(room.command(m,'setDrawerOpen',[true]));
  };
  sitHere(a);first._slots[0].action=first._slots[1].action='drink';
  assert.ok(room.command(a,'takeSlot',[0]));
  assert.equal(room.command(a,'interact',['stand']),'stood');
  Object.assign(first,{x:8.8,z:2});
  sitHere(b);room.command(a,'setLook',[0,1.2]);room.command(a,'hold',[true]);
  for(let i=0;i<24;i++)room.tick(1/60);
  assert.ok(room.snapshot(a).actionProgress>0);
  assert.equal(room.snapshot(b).actionProgress,0);
  assert.equal(room.snapshot(b).students[b.studentId].progress,0);
  assert.equal(room.snapshot(b).drawer.slots[0].action,null);
  assert.ok(room.command(b,'selectAction',['drink']));
  assert.equal(second._selectedSlot,1);
  assert.equal(room.command(b,'takeSlot',[0]),false);
  assert.ok(room.command(b,'takeSlot',[1]));
  assert.ok(room.command(b,'returnItem'));
  assert.ok(room.snapshot(a).actionProgress>0);
  assert.equal(first._slots[0].heldBy,first.id);
});
