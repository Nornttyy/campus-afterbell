import test from 'node:test';
import assert from 'node:assert/strict';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {TeacherRound} from '../dist/teacher-rules.js';
import {equipLoose,spawnLoose} from '../dist/field-items116.js';
import * as T from '../dist/vendor/three.module.js';
import {createWorkshopFX} from '../dist/workshop-fx309.js';

// Use the open aisle of a real classroom. Hold unrelated AI decisions still
// while the ordinary fixed-step simulation advances casts, items and timers.
function lesson(kit){
  const teacher=kit==='teacher',Round=teacher?TeacherRound:ClassroomRound;
  const r=new Round({workshop:'curse',seed:73,target:10000});
  r.start();
  r._advanceStudents=()=>{};
  r._perceive=()=>{};
  if(!teacher)r._advanceTeacher=()=>{};
  const p=r.player,t=r.teacher;
  const stand=(a,z)=>Object.assign(a,{x:2.5,z,yaw:0,pitch:0,seated:false,seatId:null,visible:true});
  for(const s of r.students)s.visible=false;
  stand(p,-4);stand(t,teacher?-4:-2.4);
  if(!teacher)Object.assign(p,{character:kit,_energy:100});
  const peer=r.students.find(s=>s!==p&&r._team.has(s.id));
  stand(peer,teacher?-2.4:2);
  const view=()=>r.snapshot().workshop;
  assert.equal(view().kit,kit);
  function cast(i,cost){
    const before=view().energy;
    assert.equal(r.castWorkshop(i),true,kit+' cast '+i);
    assert.equal(view().energy,before-cost);
  }
  return {r,p,t,peer,view,cast};
}
const close=(n,expected)=>assert.ok(Math.abs(n-expected)<1e-5,n+' != '+expected);

test('all five kits reject insufficient energy and invalid slot IDs without side effects',()=>{
  for(const kit of ['teacher','boy','girl','glasses','ponytail']){
    const {r,t,p,view}=lesson(kit);
    t.stamina=p._energy=0;
    for(const i of [0,1,2,3,-1,4,1.5,'3',null])assert.equal(r.castWorkshop(i),false);
    assert.equal(view().energy,0);
    assert.deepEqual(view().fx,[]);
  }
});
test('teacher breaks shields, dispels haste, disarms and repeats casts without a cooldown',()=>{
  const {r,peer,cast}=lesson('teacher');
  peer._shield=true;peer._haste=5;
  assert.equal(r.castWorkshop(2),false);
  cast(0,15);assert.equal(peer.captivity,'free');
  cast(1,25);assert.equal(peer._shield,false);assert.equal(peer._haste,0);
  close(peer._chalkUntil,2.5);
  r.step(2.6);
  equipLoose(r,peer,'chips');
  cast(0,15);
  assert.equal(peer._drawnSlot,null);
  assert.equal([...r.groundItems.values()][0].action,'chips');
  close(peer._chalkUntil-r.elapsed,1.5);
  cast(0,15);
});
test('teacher delayed area attack requires both prerequisites and cancels when interrupted',()=>{
  for(const interrupt of [false,true]){
    const {r,t,peer,cast}=lesson('teacher');
    peer.visible=false;
    cast(0,15);
    assert.equal(r.castWorkshop(2),false);
    cast(1,25);
    peer.visible=true;
    cast(2,40);
    assert.equal(r.castWorkshop(0),false);
    r.step(1.1);
    assert.equal(peer.captivity,'free');
    if(interrupt)r._stunAny(t,.5,'workshop');
    r.step(.2);
    assert.equal(peer.captivity,interrupt?'free':'stunned');
    close(peer._energySpeed,interrupt?1:.6);
    r.step(6.1);
    close(peer._energySpeed,1);
  }
});
test('teacher zone reveals actors inside, pulses every two seconds and expires',()=>{
  const {r,p,peer,cast,view}=lesson('teacher');
  cast(3,100);
  close(view().left,15);
  assert.ok(view().fx.some(f=>f.kind==='locate'&&f.x===peer.x&&f.z===peer.z));
  r.step(1.9);close(p._energySpeed,1.25);
  assert.equal(peer.captivity,'free');
  r.step(.2);assert.equal(peer.captivity,'stunned');
  r.step(1.8);assert.equal(peer.captivity,'free');
  r.step(.2);assert.equal(peer.captivity,'stunned');
  r.step(11.1);close(p._energySpeed,1);close(view().left,0);
  assert.ok(!view().fx.some(f=>f.kind==='locate'));
});
test('shield drains while active, pull fuses with a second cast and lands after one second',()=>{
  const {r,p,t,cast,view}=lesson('glasses');
  cast(0,5);r.step(1);close(p._energy,91);
  cast(0,0);r.step(1);close(p._energy,91);
  cast(1,15);cast(2,45);
  assert.ok(view().fx.some(e=>e.kind==='fusion'));
  assert.ok(!view().fx.some(e=>e.kind==='pull'));
  r.step(.95);assert.equal(t.captivity,'free');
  r.step(.1);assert.equal(t.captivity,'stunned');
  close(t._chalkUntil-r.elapsed,2.95);
});
test('student burst freezes everyone else without using normal chalk stun',()=>{
  const {r,p,t,peer,cast,view}=lesson('glasses');
  cast(3,100);
  assert.equal(view().frozen,0);
  assert.equal(t._stillUntil,8);assert.equal(peer._stillUntil,3);
  assert.equal(t.captivity,'free');assert.equal(peer.captivity,'free');
  assert.equal(r.setLook(.1,0),true);close(p.yaw,.1);
});
test('boost refreshes immediately, second punch lands after 0.4 seconds and releases a captive',()=>{
  const {r,p,t,peer,cast}=lesson('boy');
  cast(0,15);r.step(1);cast(0,15);close(p._haste,6);
  peer.z=t.z;
  assert.ok(r._stun(peer,1));assert.ok(r._grab(peer));
  cast(1,25);
  assert.equal(t.carriedId,null);assert.equal(peer.captivity,'free');
  close(t.z,-.4);
  r.step(.35);assert.equal(t.captivity,'free');
  r.step(.1);close(t.z,3.6);close(t._chalkUntil-r.elapsed,1.45);
  close(p._energy,45);
});
test('strong throw requires an item and rush stuns only after closing the gap',()=>{
  const {r,p,cast}=lesson('boy');
  assert.equal(r.castWorkshop(2),false);
  equipLoose(r,p,'chips');cast(2,15);
  assert.equal(p._drawnSlot,null);
  assert.equal(r.groundItems.size,1);
  assert.equal(r._workshop.shots.size,1);
  r.step(.1);
  assert.equal(r._workshop.shots.size,0);
  assert.equal(r.teacher.captivity,'stunned');
  assert.ok(r.teacher._chalkUntil>2&&r.teacher._chalkUntil<=2.1);
  const other=lesson('boy');
  other.cast(3,100);
  assert.ok(other.p.z>-4);close(other.t._chalkUntil,6);
  const miss=lesson('boy');
  miss.t.x-=2;
  miss.cast(3,100);
  assert.equal(miss.t.captivity,'free');
});
test('nails cap at ten, consume together and cap the resulting stun at five seconds',()=>{
  const {r,t,cast,view}=lesson('girl');
  assert.equal(r.castWorkshop(1),false);
  for(let i=0;i<11;i++)cast(0,5);
  assert.equal(view().fx.filter(e=>e.kind==='nail').length,10);
  cast(1,15);
  assert.ok(!view().fx.some(e=>e.kind==='nail'));
  close(t._chalkUntil,5);
});
test('a landed teacher chalk provides exactly one mark to expend',()=>{
  const {r,p,t,cast,view}=lesson('girl');
  assert.equal(r.castWorkshop(2),false);
  r.chalks.push({id:1,x:p.x+.45,z:p.z,y:.03,vx:0,vy:-2,vz:0,age:0,throwerId:-1});
  r.step(.1);assert.equal(view().marks,1);
  cast(2,30);close(t._chalkUntil-r.elapsed,3);
  assert.equal(view().marks,0);assert.equal(r.castWorkshop(2),false);
});
test('echo sequence has five pulses, stops on stun and cannot leak across reset',()=>{
  for(const end of ['complete','stun','reset']){
    const {r,p,t,cast,view}=lesson('girl');
    cast(3,100);close(t._chalkUntil,.8);
    r.step(1.55);close(t._chalkUntil,2.3);
    if(end==='stun')r._stun(p,1);
    if(end==='reset'){
      r.reset(73);r.start();r.step(6.2);
      assert.equal(view().energy,0);assert.equal(r._workshop.tasks.length,0);
      assert.ok(!view().fx.some(e=>e.kind==='echo'));
    }else{
      r.step(6.2);close(t._chalkUntil,end==='complete'?6.8:2.3);
      assert.ok(!p._echo);
    }
  }
});
test('the wheel coexists with other summons, stunning the teacher and releasing a captive only on impact',()=>{
  const {r,t,peer,cast,view}=lesson('ponytail');
  cast(0,20);cast(1,25);
  for(const kind of ['hound','flock','locate'])assert.ok(view().fx.some(e=>e.kind===kind));
  peer.z=t.z;
  assert.ok(r._stun(peer,1));assert.ok(r._grab(peer));
  cast(2,40);
  const wheel=view().fx.find(e=>e.kind==='wheel');
  assert.equal(wheel.r,3.5);assert.equal(wheel.z,t.z);
  assert.deepEqual(r._workshop.snapshot(t).fx.find(e=>e.kind==='wheel'),wheel);
  r.step(.95);
  assert.equal(t.carriedId,peer.id);assert.equal(t.captivity,'free');
  r.step(.1);
  assert.equal(t.carriedId,null);assert.equal(peer.captivity,'free');
  assert.equal(t.captivity,'stunned');close(t._chalkUntil,4);
  r.step(.55);assert.ok(!view().fx.some(e=>e.kind==='wheel'));
  r.step(5.5);assert.ok(!view().fx.some(e=>e.kind==='flock'));
});
test('the wheel stays on its aimed point, rejects cross-deck hits and respects the classroom wall',()=>{
  for(const evasion of ['walk','deck','wall']){
    const {r,t,p,cast,view}=lesson('ponytail');
    if(evasion==='wall'){
      p.x=6;p.yaw=Math.PI/2;
      t.x=8;t.z=p.z;
    }
    cast(2,40);
    const wheel=view().fx.find(e=>e.kind==='wheel');
    if(evasion==='wall')assert.ok(wheel.x<7.2&&wheel.x>7);
    if(evasion==='walk')t.x+=3.51;
    if(evasion==='deck')t.busDeck=1;
    r.step(1.1);
    assert.equal(t.captivity,'free',evasion);
    assert.equal(view().fx.find(e=>e.kind==='wheel').x,wheel.x);
  }
});
test('successive wheels spend energy independently, leave loose items alone and reset cleanly',()=>{
  const {r,p,t,cast,view}=lesson('ponytail');
  t.x=-1;
  const item=spawnLoose(r,{...p,z:-2},'chips'),dropZ=item.z;
  cast(2,40);
  p.pitch=Math.atan(1.45/3);
  cast(2,40);
  assert.equal(r.castWorkshop(2),false);
  const wheels=view().fx.filter(e=>e.kind==='wheel');
  assert.equal(wheels.length,2);
  close(wheels[0].z,p.z+10);close(wheels[1].z,p.z+3);
  assert.equal(r.groundItems.get(item.id).z,dropZ);
  assert.equal(r._workshop.tasks.length,2);
  r._finish('lost','timeout');
  assert.equal(r._workshop.tasks.length,0);assert.deepEqual(view().fx,[]);
});
test('late viewers can render a wheel at any phase and hide it after impact',()=>{
  const {cast,view}=lesson('ponytail');
  cast(2,40);
  const fx=view(),wheel=fx.fx.find(e=>e.kind==='wheel');
  const scene=new T.Scene(),render=createWorkshopFX(T,scene,{floorAt:()=>3.28});
  for(const age of [.4,1.1,.9]){
    wheel.left=wheel.duration-age;
    render.update({workshop:fx});
    const node=scene.getObjectByName('workshop-wheel');
    assert.ok(node.visible);
    const disc=node.children[0];
    assert.ok(age<1?disc.position.y>4:disc.position.y<3.5);
    scene.updateMatrixWorld();
    node.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  }
  render.update(null);
  assert.equal(scene.getObjectByName('workshop-wheel').visible,false);
  render.dispose();assert.equal(scene.children.length,0);
});
test('shadow entry and exit allow movement, block interactions and respect zone expiry',()=>{
  const {r,p,cast,view}=lesson('ponytail');
  cast(3,100);
  assert.equal(view().fx.filter(e=>e.kind==='clone').length,3);
  assert.equal(r.setCrouch(true),true);
  r.step(.1);
  assert.equal(r.snapshot().player.hiddenInShadow,true);
  assert.equal(r.setMovement(0,1),true);
  assert.equal(r.jump(),false);
  assert.equal(r._stun(p),false);
  r.step(.2);assert.ok(p.z>-4);
  r.setMovement(0,0);r.setCrouch(false);r.step(.1);
  assert.equal(p._shadow,false);assert.equal(r._classInputAllowed(),true);
  r.setCrouch(true);r.step(15);
  assert.equal(p._shadow,false);close(p._energySpeed,1);
});

test('a basic push at exactly 30 energy cannot trigger a free fusion',()=>{
  const {p,t,cast,view}=lesson('glasses');
  p._energy=45;
  cast(1,15);cast(2,30);
  assert.ok(t.z>-2.4);
  assert.ok(view().fx.some(e=>e.kind==='push'));
  assert.ok(!view().fx.some(e=>e.kind==='fusion'));
  assert.equal(view().energy,0);
});
test('an emptied shield turns off and students do not passively recharge',()=>{
  const {r,p,cast,view}=lesson('glasses');
  p._energy=7;
  cast(0,5);r.step(.6);
  assert.equal(view().shield,false);
  assert.equal(view().energy,0);
  r.step(4);assert.equal(view().energy,0);
});
test('ending a lesson removes scheduled hits and effects before the next round',()=>{
  const {r,t,cast,view}=lesson('boy');
  cast(1,25);
  assert.ok(r._workshop.tasks.length);
  r._finish('lost','timeout');
  assert.equal(r._workshop.tasks.length,0);
  assert.deepEqual(view().fx,[]);
  r.reset(73);r.start();r.step(.5);
  assert.notEqual(r.teacher,t);
  assert.equal(r.teacher.captivity,'free');
  assert.equal(view().energy,0);
});

test('consecutive teacher hits extend the same stun to the latest deadline without stacking',()=>{
  const {r,peer,cast}=lesson('teacher');
  cast(0,15);close(peer._chalkUntil,1.5);
  cast(1,25);close(peer._chalkUntil,2.5);
  cast(2,40);
  r.step(1.25);
  close(peer._chalkUntil,3.2);
  r.step(1.5);assert.equal(peer.captivity,'stunned');
  r.step(.5);assert.equal(peer.captivity,'free');
});
test('solo shadow forbids taking, using or tossing items until the student reappears',()=>{
  const {r,p,cast}=lesson('ponytail');
  const item=spawnLoose(r,p,'chips');
  cast(3,100);r.setCrouch(true);r.step(.1);
  assert.equal(p._shadow,true);
  assert.equal(r.takeGroundItem(item.id),false);
  assert.equal(r.groundItems.has(item.id),true);
  // An equipped item must not bypass the use or drop checks.
  equipLoose(r,p,'snack');
  assert.equal(r.hold(true),false);
  assert.equal(r.dropItem(),false);
  r.setCrouch(false);r.step(.1);
  assert.equal(p._shadow,false);
  assert.equal(r.hold(true),true);
  r.hold(false);
  assert.equal(r.dropItem(),true);
  assert.equal(r.takeGroundItem(item.id),true);
});
