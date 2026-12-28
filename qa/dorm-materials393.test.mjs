import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {createDormRoom} from '../dist/dorm-room70.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

test('dorm streams one set of real material tiles and swaps textures without touching shared sources',t=>{
 const pending=new Map(),base=new T.Texture({width:64,height:64});
 const original=base.image;
 t.mock.method(T.ImageLoader.prototype,'load',(url,onLoad)=>{
  if(/dorm-.*393\.webp$/.test(url)){
   assert.ok(!pending.has(url));
   pending.set(url,onLoad);
  }
 });
 const before=[globalThis.Image,globalThis.document];
 globalThis.Image=class {};
 globalThis.document={};
 const helpers=hotpotHelpers(new T.Group());
 let room;
 try{
  room=createDormRoom({...helpers,finishes:{floor:base,cloth:base}});
 }finally{
  for(const [i,k] of ['Image','document'].entries()){
   if(before[i]===undefined)delete globalThis[k];
   else globalThis[k]=before[i];
  }
 }
 t.after(()=>{room.dispose();helpers.dispose();base.dispose()});
 const {group,cabinets}=room;
 const sheets=group.getObjectByName('dorm-mattress-0').material;
 const panel=cabinets.get(0).panel.material;
 const fallback=panel.map;
 const tiles=[panel,sheets,group.getObjectByName('dorm-room-1-end').material,group.getObjectByName('dorm-terrazzo-floor-1').material];
 assert.equal(pending.size,4);
 for(const [url,ready] of pending){
  const bytes=readFileSync(new URL(url));
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  const img={src:url,width:512,height:512};
  ready(img);
  const m=tiles.find(m=>url.endsWith('/'+m.map.name));
  assert.equal(m.map.image,img);
  assert.equal(m.map.colorSpace,T.SRGBColorSpace);
  assert.equal(m.map.wrapT,T.MirroredRepeatWrapping);
 }
 assert.equal(base.image,original);
 assert.notEqual(panel.map,fallback);
 assert.equal(sheets.map,group.getObjectByName('dorm-mattress-31').material.map);
 assert.equal(panel.map,group.getObjectByName('dorm-bunk-0').children[0].material.map);
 assert.equal(panel.map,cabinets.get(31).panel.material.map);
});
test('retracting the cupboard crops vertical grain with the board, independently at each bed',t=>{
 const helpers=hotpotHelpers(new T.Group()),room=createDormRoom(helpers);
 t.after(()=>{room.dispose();helpers.dispose()});
 const lower=room.cabinets.get(0).panel,other=room.cabinets.get(2).panel;
 const size=other.scale.y;
 const span=panel=>{
  const {uv,normal}=panel.geometry.attributes;
  const values=Array.from({length:uv.count},(_,i)=>i).filter(i=>normal.getZ(i)>.9).map(i=>uv.getY(i));
  return Math.max(...values)-Math.min(...values);
 };
 let cropped=false;
 for(const amount of [0,.5,1,.1,0]){
  room.update({dormCabinets:{0:amount}});
  if(lower.scale.y<size-.01)cropped=true;
  assert.ok(Math.abs(span(lower)-lower.scale.y)<1e-6);
  assert.ok(Math.abs(span(other)-size)<1e-6);
 }
 assert.equal(cropped,true);
});
