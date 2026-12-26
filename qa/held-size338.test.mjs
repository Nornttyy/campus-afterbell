import test from 'node:test';
import assert from 'node:assert/strict';

function profile(t,search=''){
 const reads=[];
 const local=new Map(),session=new Map();
 const storage=data=>({
  getItem(key){reads.push(key);return data.get(key)??null;},
  setItem(key,value){data.set(key,value);}
 });
 for(const [name,value] of Object.entries({location:{search},localStorage:storage(local),sessionStorage:storage(session)})){
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,name);
  Object.defineProperty(globalThis,name,{configurable:true,value});
  t.after(()=>{if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];});
 }
 return {local,session,reads};
}
let version=0;
const load=()=>import('../dist/held-size338.js?test='+ ++version);

test('all held items keep independent sizes across reloads with no storage reads while rendering',async t=>{
 const {local,reads}=profile(t);
 local.set('campus-controls-v1','unchanged');
 const first=await load();
 const items=['snack','chips','noodles','gum','drink','banana','lunch','burger','phone','ink','smoke','flash','bananaPeel'];
 assert.deepEqual(Object.keys(first.HELD_ITEMS),items);
 for(const [i,kind] of items.entries()){
  assert.equal(first.heldSize(kind),'normal');
  assert.equal(first.setHeldSize(kind,i%2?'small':'large'),true);
 }
 const next=await load();
 const count=reads.length;
 for(let frame=0;frame<300;frame++)for(const [i,kind] of items.entries())assert.equal(next.heldSize(kind),i%2?'small':'large');
 assert.equal(reads.length,count);
 next.setHeldSize('snack','normal');
 assert.equal(next.heldSize('snack'),'normal');
 assert.equal(next.heldSize('chips'),'small');
 assert.equal(next.resetHeldSizes(),true);
 const reset=await load();
 for(const kind of items)assert.equal(reset.heldSize(kind),'normal');
 assert.equal(local.get('campus-controls-v1'),'unchanged');
});

test('qaControls stores only in the QA session and never reads the player profile',async t=>{
 const {local,session,reads}=profile(t,'?qaControls=1');
 local.set('campus-held-size-v1','{"chips":"large"}');
 const qa=await load();
 assert.equal(qa.heldSize('chips'),'normal');
 qa.setHeldSize('chips','small');
 assert.equal((await load()).heldSize('chips'),'small');
 assert.deepEqual([...session.keys()],['campus-held-size-qa-v1']);
 assert.deepEqual(new Set(reads),new Set(['campus-held-size-qa-v1']));
 globalThis.location.search='';
 assert.equal((await load()).heldSize('chips'),'large');
});

test('invalid profiles are ignored and blocked storage leaves the in-memory setting usable',async t=>{
 const {local}=profile(t);
 local.set('campus-held-size-v1','{"banana":"big","ink":"small","other":"large"}');
 const settings=await load();
 assert.equal(settings.heldSize('banana'),'normal');
 assert.equal(settings.heldSize('ink'),'small');
 assert.equal(settings.heldSize('other'),'normal');
 assert.equal(settings.setHeldSize('ink','huge'),false);
 assert.equal(settings.heldSize('ink'),'small');
 local.set('campus-held-size-v1','{');
 assert.equal((await load()).heldSize('ink'),'normal');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('blocked');}});
 const blocked=await load();
 assert.equal(blocked.setHeldSize('snack','large'),false);
 assert.equal(blocked.heldSize('snack'),'large');
 assert.equal(blocked.resetHeldSizes(),false);
 assert.equal(blocked.heldSize('snack'),'normal');
});
