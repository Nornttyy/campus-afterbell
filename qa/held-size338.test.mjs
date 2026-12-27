import test from 'node:test';
import assert from 'node:assert/strict';

const items=['snack','chips','noodles','gum','drink','banana','lunch','burger','phone','ink','smoke','flash','bananaPeel'];

test('each student prop has one authored scale, grip position and set of finger bends',async()=>{
 const {studentCarryFits}=await import('../dist/student-carry338.js');
 assert.deepEqual(Object.keys(studentCarryFits).sort(),[...items].sort());
 for(const kind of items){
  const fit=studentCarryFits[kind];
  assert.ok(Number.isFinite(fit.viewScale)&&fit.viewScale>0,kind);
  assert.equal(fit.position.length,3,kind);
  assert.ok(fit.position.every(Number.isFinite),kind);
  for(const digit of ['Index','Middle','Pinky','Thumb']){
   const chain=fit.profile[digit];
   assert.equal(chain.length,digit==='Thumb'?5:4,kind+' '+digit);
   assert.ok(chain.every(Number.isFinite),kind+' '+digit);
  }
 }
});

test('old prop preferences cannot override the game or change the touch controls',async t=>{
 const accesses=[];
 const storage={
  getItem(key){
   accesses.push(key);
   if(key.startsWith('campus-held-size'))return '{"chips":"small","gum":"large"}';
   if(key.startsWith('campus-controls'))return '{"touch":{"size":92}}';
   return null;
  },
  setItem(key){accesses.push(key);}
 };
 const location={search:''};
 for(const [key,value] of Object.entries({location,localStorage:storage,sessionStorage:storage})){
  const previous=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{value,configurable:true});
  t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
 }
 for(const search of ['','?qaControls=1']){
  location.search=search;
  const {readControls}=await import('../dist/control-settings64.js'+search);
  await import('../dist/game-actors.js'+search);
  assert.equal(readControls().touch.size,92);
 }
 assert.ok(!accesses.some(key=>key.startsWith('campus-held-size')));
});

test('settings show keyboard and touch editing without any prop size controls',async t=>{
 const {setupControlSettings}=await import('../dist/control-settings64.js');
 const node=()=>Object.assign(new EventTarget(),{append(){},style:{setProperty(){}}});
 const host=Object.assign(node(),{querySelectorAll:()=>[],querySelector:node});
 const document=Object.assign(node(),{querySelector:s=>s==='#control-settings'?host:node(),createElement:node});
 const controls=setupControlSettings({document,window:new EventTarget()});
 t.after(()=>controls.dispose());
 assert.match(host.innerHTML,/data-bind="interact"/);
 assert.match(host.innerHTML,/id="edit-touch"/);
 assert.match(host.innerHTML,/data-touch="size"/);
 assert.doesNotMatch(host.innerHTML,/手持物大小|held-size/);
});
