import test from 'node:test';
import assert from 'node:assert/strict';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {advanceLoose,nextSnack} from '../dist/field-items116.js';
import {advancePoolStock} from '../dist/pool-stock.js';
import {cleaningReward,mealAt,TOOL_CHANCE,TOOL_GUARANTEE} from '../dist/supply-list439.js';

const basic=['phone','smoke','flash','ink'];
const gadgets=['invisibility','shrink','blowpipe','drone','tongs'];
const indoor=[...gadgets,'fakeBell'],all=[...basic,...indoor];
const full=['classroom','night','tiered','hotpot','exam','bus'];
const samples=10000;
test('before a guarantee the mixed refill gate is 10%, with a uniform draw from eligible tools',()=>{
  assert.equal(TOOL_CHANCE,.1);
  for(const map of [...full,'toilet','dorm','cleanup','computer']){
    const r=new ClassroomRound({map,seed:73});
    const tools=full.includes(map)?all:map==='computer'?[]:map==='cleanup'?basic:indoor;
    const hits=new Map(tools.map(k=>[k,0]));
    let plates=0;
    // Sweep the independent dice on a grid. In particular, low food
    // rolls on a missed category draw must never yield more tools.
    for(let i=0;i<samples;i++){
      r._drawerRoll=()=>(i+.5)/samples;
      r._supplyRoll=()=>((i%100)+.5)/100;
      const {action}=r._deskSlot(1,true);
      if(action==='hotpotPlate')plates++;
      assert.equal(all.includes(action),i<1000&&tools.length>0,map+' '+i+' '+action);
      if(all.includes(action)){
        assert.ok(hits.has(action),map+' '+action);
        hits.set(action,hits.get(action)+1);
      }
    }
    for(const [k,n] of hits)assert.ok(Math.abs(n-1000/tools.length)<=10,map+' '+k+' '+n);
    if(map==='hotpot'){
      assert.equal(plates,6000);
      r._drawerRoll=()=>.01;
      assert.equal(r._deskSlot(0,true).action,'hotpotPlate');
    }
    r._drawerRoll=()=>.1;
    r._supplyRoll=()=>0;
    assert.ok(!all.includes(r._deskSlot(1,true).action));
  }
});
test('a depleted slot rolls once at its deadline and clears the old tong charges',()=>{
  const r=new ClassroomRound({map:'classroom',seed:73});
  r.start();
  const slot=r.player._slots[1];
  Object.assign(slot,{action:null,grabs:2,readyAt:5});
  const calls=[];
  r._drawerRoll=()=>{calls.push('category');return .099999;};
  r._supplyRoll=()=>{calls.push('item');return .85;};
  r.elapsed=4.99;r._refillDrawers();
  assert.equal(slot.action,null);assert.deepEqual(calls,[]);
  r.elapsed=5;r._refillDrawers();r._refillDrawers();
  assert.deepEqual(calls,['category','item']);
  assert.ok(all.includes(slot.action));
  assert.equal(slot.grabs,undefined);
});
test('a correct tool roll survives duplicate checks at the trolley and map exclusions',()=>{
  for(const draw of [x=>nextSnack({_random:()=>x}),x=>cleaningReward(false,x),x=>cleaningReward(true,x)]){
    const tools=[];
    for(let i=0;i<samples;i++){
      const action=draw((i+.5)/samples);
      if(all.includes(action))tools.push(action);
    }
    assert.equal(tools.length,1000);
    assert.ok(!tools.includes('fakeBell'));
    assert.ok(gadgets.every(k=>tools.includes(k)));
    assert.ok(!all.includes(draw(.1)));
  }
  const r=new ClassroomRound({map:'playground'});
  r.start();r.stage='class';r._random=()=>0;
  r.coolerSlots=[{action:'invisibility'},{action:'shrink'},{action:null,readyAt:0}];
  advanceLoose(r,0);
  assert.equal(r.coolerSlots[2].action,'blowpipe');
});
test('pool opportunities respect the tool cap and exclude the upper boundary',()=>{
  const r=new ClassroomRound({map:'pool'});
  r.start();r.stage='class';r.poolTimers={snack:999,locker:999,tool:30};
  r._drawerRoll=()=>.1;
  const stock=()=>[...r.groundItems.values()].filter(i=>i.poolSource==='tool');
  r.elapsed=30;advancePoolStock(r);assert.equal(stock().length,0);
  r._drawerRoll=()=>.099999;
  r.elapsed=60;advancePoolStock(r);r.elapsed=90;advancePoolStock(r);
  assert.equal(stock().length,1);
});
test('the buffet preserves the opening circuit and rolls one shared item per slot and lap',()=>{
  let n=0;const seen=new Set();
  for(let i=0;i<10;i++)assert.ok(!all.includes(mealAt(i,0)));
  // The last position of each five-place belt wraps first.
  for(const start of [0,5]){
    let misses=0;
    for(let lap=1;lap<=5000;lap++)for(let i=start+4;i>=start;i--){
      const item=mealAt(i,lap);
      assert.equal(mealAt(i,lap),item);
      if(all.includes(item)){n++;seen.add(item);misses=0;}
      else assert.ok(++misses<TOOL_GUARANTEE,'belt '+start+' lap '+lap);
    }
  }
  // The rate now includes the forced last draw of the truncated wait.
  const effective=TOOL_CHANCE/(1-(1-TOOL_CHANCE)**TOOL_GUARANTEE);
  assert.ok(Math.abs(n/50000-effective)<.005,String(n));
  assert.deepEqual(seen,new Set(all));
});
