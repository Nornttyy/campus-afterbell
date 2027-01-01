import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {streamedMap} from '../dist/streamed-map456.js';
import {prepareEntryArtwork,CAMPUS_ARTWORK_SOURCES} from '../dist/campus-artwork.js';
import {loadCampusSurfaces} from '../dist/surface-materials.js';

function intercept(t){
 const pending=[],small=[];
 for(const key of ['ImageData','document','Image']){
  const old=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key];});
 }
 globalThis.document={};
 globalThis.Image=class{constructor(){small.push(this);}};
 globalThis.ImageData=class{constructor(data,w,h){Object.assign(this,{data,width:w,height:h});}};
 t.mock.method(T.ImageLoader.prototype,'load',(url,done,progress,fail)=>pending.push({url,done,fail}));
 return {pending,small};
}
test('bulletin boards and awards are already coloured before entry and wall drawings start clear',async t=>{
 const {pending,small}=intercept(t);
 const keys=['daily','classroomAward','dayChalkboard','chalkNewspaper','graffitiHomework','graffitiSnack'];
 const prints=prepareEntryArtwork(Object.fromEntries(keys.map(k=>[k,CAMPUS_ARTWORK_SOURCES[k]])));
 const maps=await prints.ready;
 assert.equal(pending.length,0);
 assert.equal(small.length,4);
 for(const key of keys){
  const m=maps[key],c=m.image.data;
  assert.equal(m.colorSpace,T.SRGBColorSpace);assert.equal(m.anisotropy,4);
  if(key.startsWith('graffiti'))assert.equal(c[3],0);
  else assert.ok(c[3]===255&&c[0]+c[1]+c[2]>100);
 }
 prints.start();prints.start();
 assert.equal(pending.length,keys.length);
 const retained=maps.daily;
 let released=0;retained.addEventListener('dispose',()=>released++);
 small[0].onload();assert.equal(retained.image,small[0]);
 assert.match(small[0].src,/^data:image\/webp;base64,UklGR/);
 const daily={width:900,height:1360};pending[0].done(daily);
 assert.equal(maps.daily,retained);assert.equal(retained.image,daily);
 assert.equal(released,2);assert.equal(retained.version,3);
 const award={width:768,height:512};pending[1].done(award);small[1].onload();
 assert.equal(maps.classroomAward.image,award);
});
test('a failed request keeps the local mip and unloading a room prevents late texture uploads',t=>{
 const {pending,small}=intercept(t);
 t.mock.method(console,'warn',()=>{});
 for(const k of ['exam','dormclean','dormday','green','terrazzo','journal','thanks','snack','chips','noodles','gum','coca-cola-cn']){
  const m=streamedMap(k,k+'.webp');
  pending.at(-1).fail();small.at(-1).onload();assert.equal(m.image,small.at(-1));
  assert.equal(m.version,2);m.dispose();
 }
 const old=streamedMap('journal','journal.webp'),v=old.version;
 old.dispose();small.at(-1).onload();pending.at(-1).done({width:800});
 assert.equal(old.version,v);
 const later=[],gone=streamedMap('daily','daily.webp',later),n=pending.length;
 gone.dispose();later[0]();assert.equal(pending.length,n);
});
test('one unavailable campus surface cannot discard the decoded floors, wood or books',async t=>{
 const {pending,small}=intercept(t);
 const ready=loadCampusSurfaces({floor:'floor.webp',wall:'wall.webp',board:'board.webp'},{corridorEntry:true});
 assert.equal(pending.length,3);
 const floor={src:'floor.webp',width:1024};
 pending[0].done(floor);pending[1].fail();pending[2].fail();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(pending.length,4);assert.ok(pending[3].url.endsWith('/board.webp'));
 const board={src:'board.webp',width:1024};
 pending[3].done(board);
 const maps=await ready;
 assert.equal(maps.floor.image,floor);assert.equal(maps.board.image,board);
 assert.equal(maps.board.userData.fullGrain,undefined);
 assert.ok(maps.wall.image.data[0]>120);
 small[0].onload();assert.equal(maps.wall.image,small[0]);
});
