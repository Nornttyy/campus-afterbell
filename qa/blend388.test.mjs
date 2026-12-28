import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound} from '../dist/solo-round.js';
import {CampusRoom} from '../dist/room-simulation.js';

for (const map of ['classroom','night','tiered']) test(map+': after the bell, mischief bots blend in and use a real book between actions',()=>{
 const r=createSoloRound({role:'teacher',map,seed:74});
 r.start({gathering:true});
 assert.equal(r.startBell(),true);
 for(let i=0;i<300;i++)r.step(.1);
 assert.equal(r.stage,'class');
 const actions=new Set(),readAgain=new Set(),used=new Set();
 for(let i=0;i<600;i++){
  const snap=r.step(.1);
  for(const s of snap.students){
   if(!s.isTeammate||!s.seated||s.captivity!=='free')continue;
   const reading=s.mood==='reading';
   assert.equal(s.studyBookHeld,reading);
   assert.equal(snap.books[s.seatId].raised,reading);
   assert.equal(snap.books[s.seatId].amount,Number(reading));
   if(s.eating){used.add(s.id);assert.equal(reading,false);}
   if(reading){
    assert.ok(s.pitch>=0&&s.pitch<.35);
    assert.ok(!s.carrying&&!s.holding);
    if(used.has(s.id))readAgain.add(s.id);
   }
   actions.add(s.mood);
  }
 }
 for(const mood of ['listening','writing','reading'])assert.ok(actions.has(mood),mood);
 assert.ok(readAgain.size>0);
 assert.ok(r.score>0);
});

test('a bot resumes its interrupted slot after a study break without consuming another item',()=>{
 const r=createSoloRound({map:'classroom',seed:74,soloTeammates:1});
 r.start();
 const s=r.students.find(a=>a.isTeammate);
 const first=s._slots[0],others=s._slots.slice(1).map(t=>t.action);
 Object.assign(first,{action:'drink',progress:.3});
 Object.assign(s,{action:'drink',_selectedSlot:0,_drawnSlot:0,_decisionAt:0,_restUntil:2,pitch:1.1});
 r._localRisk=()=>0;
 r.step(1);
 assert.equal(s._drawnSlot,null);
 assert.equal(s._slots[0].progress,.3);
 assert.equal(r.score,0);
 r.step(1.3);
 assert.equal(s._drawnSlot,0);assert.equal(s._eating,true);
 assert.equal(s._slots[0].action,'drink');assert.ok(s._slots[0].progress>.3);
 assert.deepEqual(s._slots.slice(1).map(t=>t.action),others);
 assert.equal(r.books[s.seatId].raised,false);
});

test('teacher and student peers see the same books after seating, human view and book remain manual',()=>{
 const room=new CampusRoom({code:'388001',seed:74,map:'classroom'});
 const host=room.join({rolePreference:'teacher'}),guest=room.join({name:'小明'});
 assert.ok(room.begin(host));
 for(let i=0;i<301;i++)room.tick(.1);
 const sim=room.sim,p=guest.context.player,seat=sim.seats.find(seat=>!sim.students.some(a=>a.seated&&a.seatId===seat.id));
 Object.assign(p,{x:seat.x,z:seat.z});
 assert.equal(room.command(guest,'interact',[seat.id]),'seated');
 assert.ok(room.command(guest,'setBookRaised',[true]));
 assert.ok(room.command(guest,'setLook',[seat.yaw+.17,.35]));
 const moods=new Set();
 for(let i=0;i<85;i++){
  room.tick(.1);
  const t=room.snapshot(host),g=room.snapshot(guest);
  assert.deepEqual(t.books,g.books);assert.ok(g.player.bookRaised);
  assert.equal(g.player.pitch,.35);
  for(const a of t.students){
   if(!a.seated||a.id===p.id)continue;
   moods.add(a.mood);
   const b=g.students.find(s=>s.id===a.id);
   assert.equal(b.mood,a.mood);assert.equal(t.books[a.seatId].raised,a.mood==='reading');
  }
 }
 assert.ok(moods.has('reading')&&moods.has('writing'));
});
