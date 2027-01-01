import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createHallPrints} from '../dist/hall-signs448.js';
import {createWallFinish} from '../dist/wall-finish190.js';

function slowImages(t){
 const defaults=['document','Image','ImageData'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
 const pending=[],small=[];
 t.after(()=>{
  for(const [key,old] of defaults)if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key];
 });
 globalThis.document={};
 globalThis.Image=class {constructor(){small.push(this);}};
 globalThis.ImageData=class {
  constructor(data,width){this.data=data;this.width=width;this.height=data.length/4/width;}
 };
 t.mock.method(T.ImageLoader.prototype,'load',(url,done)=>{pending.push({url,done});});
 return {pending,small};
}
function wall(){
 const owned=new Set(),finish=createWallFinish(owned),m=new T.MeshStandardMaterial();
 finish.bind(m);
 const shader={uniforms:{},vertexShader:'',fragmentShader:''};
 m.onBeforeCompile(shader);
 return {owned,select(map){finish.set(map);return shader.uniforms.wallFinishImage.value;}};
}

test('6F: the first frame is light, then tiles are visible even while the PNG is pending',t=>{
 const {pending,small}=slowImages(t),w=wall(),tile=w.select('toilet');
 assert.equal(pending.length,1);
 assert.match(pending[0].url,/wall-tile190\.png$/);
 const {data,height,width}=tile.image;
 assert.equal(width,1);assert.equal(height,75);
 // Sample a tile face, not a grout line. Keep the top of the band transparent.
 assert.ok(data[4*37]>210&&data[4*37+1]>210&&data[4*37+2]>210);
 assert.equal(data[4*37+3],255);assert.equal(data[3],0);
 assert.ok(tile.version>0);
 assert.match(small[0].src,/^data:image\/webp;base64,UklGR/);
 const releases=[];
 tile.addEventListener('dispose',()=>releases.push(tile.version));
 small[0].onload();
 assert.equal(tile.image,small[0]);
 const full={width:192,height:300};
 pending[0].done(full);
 assert.equal(w.select('toilet'),tile);assert.equal(tile.image,full);
 assert.equal(releases.length,2);
 assert.ok(releases[1]>releases[0]&&tile.version>releases[1]);
 assert.equal(pending.length,1);
});

test('a late wall image updates just its own texture after changing floors',t=>{
 const {pending,small}=slowImages(t),w=wall();
 const a=w.select('toilet'),b=w.select('hotpot'),c=w.select('dorm'),d=w.select('cafeteria');
 assert.equal(w.owned.size,4);assert.equal(pending.length,4);
 assert.equal(c.image.data[4*11+3],255);assert.equal(c.image.data[4*36+3],0);
 assert.ok(b.image.data[4*48]>125);
 assert.ok(d.image.data[4*42]>210);
 const full={width:192,height:300};
 pending[0].done(full);
 const stamp=a.version;
 small[0].onload();
 assert.equal(a.version,stamp);assert.equal(a.image,full);
 assert.equal(w.select('cafeteria'),d);assert.notEqual(d.image,full);
 assert.equal(w.select('toilet'),a);
 w.select('computer');w.select('classroom');
 assert.equal(pending.length,4);
});

test('hall sheets stay lazy and a late preview never replaces the sharp artwork',t=>{
 const {pending,small}=slowImages(t),sheets=createHallPrints();
 t.after(()=>sheets.dispose());
 assert.equal(pending.length,0);
 for(const key of ['campus','decals','plates','dining','school','hall','outing']){
  const i=pending.length,tex=sheets[key];
  assert.equal(tex,sheets[key]);assert.equal(pending.length,i+1);
  assert.equal(tex.image.data[3],key==='decals'?0:255);
  assert.equal(tex.colorSpace,T.SRGBColorSpace);
  assert.match(small[i].src,/^data:image\/webp;base64,UklGR/);
  if(i%2===0){small[i].onload();assert.equal(tex.image,small[i]);}
  const full={width:1536,height:1024};
  pending[i].done(full);const version=tex.version;
  if(i%2)small[i].onload();
  assert.equal(tex.image,full);assert.equal(tex.version,version);
 }
});
