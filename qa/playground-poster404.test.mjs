import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.js';
import {createPlaygroundRoom} from '../dist/playground-room70.js';

test('a playground preview releases its GPU storage before the full poster upload, in either load order',t=>{
 const pending=[],mips=[];
 const context={fillRect(){},fillText(){}};
 const doc=globalThis.document,img=globalThis.Image;
 globalThis.document={createElement:()=>({getContext:()=>context})};
 globalThis.Image=class{set src(value){mips.push(this)}};
 t.after(()=>{
  if(doc===undefined)delete globalThis.document;else globalThis.document=doc;
  if(img===undefined)delete globalThis.Image;else globalThis.Image=img;
 });
 // Snack artwork also streams while the field is built. Keep its
 // full-size request in flight independently of the posters below.
 t.mock.method(T.ImageLoader.prototype,'load',()=>new Image());
 t.mock.method(T.TextureLoader.prototype,'load',function(url,onLoad){
  const map=new T.Texture();
  if(url.includes('/posters/'))pending.push({url,map,onLoad});
  return map;
 });
 const room=createPlaygroundRoom({includeSky:false,includeBackground:false});
 t.after(()=>room.dispose());
 assert.ok(mips.length>=2);
 const sport=pending.find(x=>x.url.includes('playground-sports'));
 assert.ok(sport);
 let freed=0;
 sport.map.addEventListener('dispose',()=>freed++);
 const full={width:2172,height:724};
 const load=job=>{job.map.image=full;job.map.needsUpdate=true;job.onLoad(job.map)};
 const early=pending.find(x=>x!==sport&&x.onLoad);
 let earlyDispose=0;
 early.map.addEventListener('dispose',()=>earlyDispose++);
 load(early);
 for(const mip of mips)mip.onload();
 assert.equal(early.map.image,full);
 assert.equal(earlyDispose,0);
 assert.ok(mips.includes(sport.map.image));
 const version=sport.map.version;
 load(sport);
 assert.equal(freed,1);
 assert.equal(sport.map.image,full);
 assert.ok(sport.map.version>version);
});
