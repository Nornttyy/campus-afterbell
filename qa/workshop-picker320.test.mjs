import test from 'node:test';
import assert from 'node:assert/strict';
import {canPickStudent,pickStudent} from '../dist/workshop-pick320.js';
import {createSoloRound,switchSoloRole} from '../dist/solo-round.js';

function start(workshop='curse'){
  const r=createSoloRound({seed:0,role:'student',workshop});
  r.start({gathering:true});
  return r;
}

test('workshop students select a matching kit and appearance, locked at the start of class',()=>{
  const r=start();
  for(const id of ['boy','girl','glasses','ponytail']){
    assert.ok(pickStudent(r,id,0));
    assert.equal(r.snapshot().workshop.kit,id);
    assert.equal(r.player.variant,id);
    assert.equal(r.player.character,id);
  }
  assert.ok(r.startBell());
  assert.equal(r.snapshot().workshop.kit,'ponytail');
  assert.ok(pickStudent(r,'glasses',0));
  r.step(31);
  assert.equal(r.stage,'class');
  assert.equal(pickStudent(r,'boy',0),false);
  assert.equal(r.snapshot().workshop.kit,'glasses');
  r._finishDismissal();
  assert.equal(pickStudent(r,'girl',0),false);
  assert.ok(pickStudent(r,'girl',1));
  assert.equal(r.snapshot().workshop.kit,'girl');
});

test('reject ordinary mode, non-students, invalid, paused or travelling picks',()=>{
  const r=start();
  assert.equal(pickStudent(start(null),'boy',0),false);
  assert.equal(pickStudent(switchSoloRole(r,'teacher'),'boy',0),false);
  assert.equal(pickStudent(r,'teacher',0),false);
  r.pause(true);
  assert.equal(pickStudent(r,'girl',0),false);
  assert.equal(canPickStudent({...r.snapshot(),elevator:{phase:'travel'}}),false);
});

test('network picker follows assignment, sends no role edit and handles offline commands',()=>{
  let s={stage:'gathering',lobbyRole:'teacher',role:'student',room:{seed:12},status:'playing',workshop:{kit:'boy'}};
  const sent=[],r={network:true,snapshot:()=>s,setPreference(...args){sent.push(args);return true;}};
  assert.equal(pickStudent(r,'girl',12),false);
  s.stage='seating';
  assert.equal(pickStudent(r,'girl',12),true);
  assert.deepEqual(sent,[[undefined,'girl']]);
  assert.equal(s.workshop.kit,'boy');
  r.setPreference=()=>false;
  assert.equal(pickStudent(r,'ponytail',12),false);
  s.role='teacher';
  assert.equal(canPickStudent(s),false);
});
