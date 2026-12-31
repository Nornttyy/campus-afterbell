import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.js';
import {PLAYGROUND_LAYOUT as field} from '../dist/playground-layout70.js';
import {createPlaygroundRoom} from '../dist/playground-room70.js';
import {createSoloRound} from '../dist/solo-round.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`);
const cover=field.notices.find(n=>n.id==='playground-supply-cover');

test('the low energy banner and both sides of the screen share the landscape print',t=>{
 const doc=globalThis.document,loaded=[];
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
 t.after(()=>{if(doc===undefined)delete globalThis.document;else globalThis.document=doc;});
 t.mock.method(T.TextureLoader.prototype,'load',url=>{
  const map=new T.Texture();map.name=url.split('/').at(-1);loaded.push(map.name);return map;
 });
 const view=createPlaygroundRoom({includeSky:false,includeBackground:false});
 t.after(()=>view.dispose());
 assert.equal(loaded.filter(file=>file==='station190.webp').length,1);
 assert.ok(!loaded.includes('supply-sign426.webp'));
 assert.ok(loaded.includes('cart-label426.webp'));
 const faces=new Map();
 view.group.updateMatrixWorld(true);
 view.group.traverse(mesh=>{
  if(mesh.material?.map?.name!=='station190.webp')return;
  const pos=mesh.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
   const point=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
   if(!faces.has(point.x))faces.set(point.x,new T.Box3());
   faces.get(point.x).expandByPoint(point);
  }
 });
 assert.equal(faces.size,3);
 const [front,back,wall]=[...faces.values()].sort((a,b)=>a.min.x-b.min.x);
 close((front.min.x+back.min.x)/2,cover.x);
 close(wall.min.x,field.bounds.maxX-.084);
 close(wall.max.y,1.99);
 for(const face of [front,back,wall]){
  const size=face.getSize(new T.Vector3());
  close(size.y,face===wall?1.18:1.20);
  close(size.z/size.y,3);
  close((face.min.z+face.max.z)/2,cover.z);
 }
});

test('the restored screen blocks its own footprint and leaves both entrances and cart approaches clear',()=>{
 const r=createSoloRound({map:'playground',seed:73});r.start();
 const {maxX}=field.bounds;
 close(cover.x,maxX-2.90);
 assert.ok(r._blocked(cover.x,cover.z,.24));
 assert.ok(!r._blocked(maxX-8.47,cover.z,.24));
 const aisle=maxX-2.27;
 for(let n=-32;n<=32;n++)assert.ok(!r._blocked(aisle,cover.z+n*.1,.24));
 for(const sign of [-1,1]){
  for(let n=0;n<25;n++)assert.ok(!r._blocked(aisle-n*.1,cover.z+sign*3.2,.24));
 }
 for(const id of [1,2]){
  const cart=field.coolers[id],x=cart.x-.90;
  close(cart.x,maxX-1.18);
  close(cart.z,cover.z+(id===1?-1:1)*1.42);
  assert.ok(!r._blocked(x,cart.z,.24));
  Object.assign(r.player,{x,z:cart.z,seated:false,seatId:null});
  assert.ok(r.setCoolerOpen(true,id));assert.ok(r.takeCoolerItem(3*id+1));
  assert.ok(r.dropItem());assert.ok(r.setCoolerOpen(false,id));
 }
});
