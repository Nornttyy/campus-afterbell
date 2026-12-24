import test from 'node:test';
import assert from 'node:assert/strict';
import {CampusRoom,RoomError} from '../server/room-simulation.js';

function tick(room,tenths){
  for(let i=0;i<tenths;i++)room.tick(.1);
}
function start({workshop=true,extra=false}={}){
  const settings={duration:360,target:1000};
  const room=new CampusRoom({code:'654321',seed:73,settings:workshop?{...settings,workshop:'curse'}:settings});
  const host=room.join({name:'老师',rolePreference:'teacher'});
  const caster=room.join({name:'甲',character:'glasses'});
  const witness=extra?room.join({name:'乙',character:'boy'}):null;
  assert.equal(room.command(host,'startBell',[settings]),true);
  tick(room,300);
  assert.equal(room.sim.stage,'class');
  assert.equal(host.role,'teacher');
  assert.equal(caster.role,'student');
  return {room,host,caster,witness};
}
function refused(room,member,cmd,args){
  try {assert.equal(room.command(member,cmd,args),false,cmd);}
  catch(e){
    if(!(e instanceof RoomError) || ![400,409].includes(e.status))throw e;
  }
}
function pose(p){return [p.x,p.z,p.yaw,p.pitch];}
function checkLocked(room,m){
  const original=pose(m.context.player);
  refused(room,m,'setLook',[1.3,.2]);
  refused(room,m,'setMovement',[0,1]);
  assert.deepEqual(pose(m.context.player),original);
}
function checkFree(room,m){
  assert.equal(room.command(m,'setLook',[1.3,.2]),true);
  assert.ok(Math.abs(m.context.player.yaw-1.3)<1e-7);
  assert.equal(m.context.player.pitch,.2);
  assert.equal(room.command(m,'setMovement',[0,1]),true);
}
function cast(room,caster){
  caster.context.player._energy=100;
  assert.equal(room.snapshot(caster).workshop.energy,100);
  assert.equal(room.command(caster,'castWorkshop',[3]),true);
  assert.equal(room.snapshot(caster).workshop.energy,0);
}
test('ordinary host settings leave the room free of workshop casts',()=>{
  const {room,host,caster}=start({workshop:false});
  for(const m of [host,caster]){
    assert.ok(!room.snapshot(m).workshop);
    m.context.player._energy=100;
    refused(room,m,'castWorkshop',[3]);
  }
  checkFree(room,host);
  checkFree(room,caster);
});
test('host enables workshop at the bell, preserving the selected student and rejecting forged casts',()=>{
  const {room,host,caster}=start();
  const p=caster.context.player;
  assert.equal(room.snapshot(caster).room.settings.workshop,'curse');
  assert.equal(room.snapshot(caster).workshop.energy,0);
  assert.equal(room.snapshot(host).workshop.kit,'teacher');
  refused(room,caster,'setPreference',[{rolePreference:'student',character:'boy'}]);
  assert.equal(room.snapshot(caster).player.character,'glasses');
  assert.equal(p.character,'glasses');
  assert.equal(room.snapshot(caster).workshop.kit,'glasses');
  p._energy=99;
  refused(room,caster,'castWorkshop',[3]);
  assert.equal(p._energy,99);
  p._energy=100;
  for(const args of [null,{},'3',[],[-1],[4],[.5],['3'],[null],[{}],[3,100]]){
    refused(room,caster,'castWorkshop',args);
    assert.equal(p._energy,100);
    assert.equal(room.snapshot(host).workshop.frozen,0);
  }
});
test('two humans and all AI bystanders observe the same three and eight second lock windows',()=>{
  const {room,host,caster}=start();
  const bots=room.sim.students.filter(a=>a!==caster.context.player);
  assert.ok(bots.length>0&&bots.every(a=>!a.networkHuman));
  assert.equal(room.command(host,'setMovement',[0,-1]),true);
  cast(room,caster);
  assert.equal(room.snapshot(caster).workshop.frozen,0);
  assert.equal(room.snapshot(host).workshop.frozen,8);
  for(const m of [host,caster]){
    const s=room.snapshot(m);
    assert.deepEqual(s.workshop.fx,[]);
    assert.equal(s.teacher.still,true);
    assert.equal(s.player.still,m===host);
    assert.deepEqual(s.students.filter(a=>!a.still).map(a=>a.id),[caster.studentId]);
  }
  refused(room,host,'castWorkshop',[0]);
  const initial=pose(host.context.player);
  const poses=bots.map(pose);
  for(const bot of bots){
    assert.equal(bot._stillUntil,room.sim.elapsed+3);
    assert.equal(bot.seated,false);
  }
  checkFree(room,caster);
  checkLocked(room,host);
  tick(room,29);
  assert.deepEqual(bots.map(pose),poses);
  assert.deepEqual(pose(host.context.player),initial);
  checkLocked(room,host);
  tick(room,2);
  assert.ok(bots.every(a=>!(a._stillUntil>room.sim.elapsed)));
  assert.ok(room.snapshot(caster).students.every(a=>!a.still));
  tick(room,48);
  assert.deepEqual(pose(host.context.player),initial);
  checkLocked(room,host);
  tick(room,2);
  assert.equal(room.snapshot(host).workshop.frozen,0);
  assert.equal(room.snapshot(caster).teacher.still,false);
  checkFree(room,host);
});
test('a third human cannot move, look or cast until the short lock ends',()=>{
  const {room,host,caster,witness}=start({extra:true});
  witness.context.player._energy=100;
  assert.equal(room.command(witness,'setMovement',[1,0]),true);
  cast(room,caster);
  assert.equal(room.snapshot(witness).workshop.frozen,3);
  const initial=pose(witness.context.player);
  checkLocked(room,witness);
  refused(room,witness,'castWorkshop',[0]);
  tick(room,29);
  assert.deepEqual(pose(witness.context.player),initial);
  checkLocked(room,witness);
  tick(room,2);
  assert.equal(room.snapshot(witness).workshop.frozen,0);
  assert.equal(room.snapshot(witness).workshop.energy,100);
  checkFree(room,witness);
  assert.equal(room.command(witness,'castWorkshop',[0]),true);
  assert.equal(room.snapshot(witness).workshop.energy,85);
  checkLocked(room,host);
});
