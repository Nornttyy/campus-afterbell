// The in-game label seam must survive every transition from storage to a posed hand.
import fs from 'node:fs';
import {header} from './layout.mjs';
import assert from 'node:assert/strict';
const atlas=new Map(header('stock.tex').images.map(im=>[im.key,im]));
// A missing data texture used to leave classroom steel almost flat white.
const common=new Map(header('shared.tex').images.map(im=>[im.key,im]));
const frameMaterials=new Map([[26,'linear-school-steel'],[54,'linear-school-enamel']]);
for(const key of frameMaterials.values())assert.equal(common.get(key)?.linear,true,key);
const furnished = new Set(['classroom','cleanup','night','tiered','exam','cafeteria','hotpot']);

for(const file of fs.readdirSync(new URL('../../Assets/StreamingAssets/Campus',import.meta.url))){
 if(!file.endsWith('.camp')||file==='items.camp')continue;
 const h=header(file);
 for(const [mode,key] of frameMaterials){
   const pieces=h.meshes.filter(mesh=>mesh.flags>>10===mode);
   assert.equal(pieces.length>0,furnished.has(h.map),file+' '+key);
   for(const mesh of pieces)assert.ok(mesh.count>0&&mesh.key===key,file+' '+key);
 }
}
const kit=header('items.camp'), models=new Map(kit.models.map(m=>[m.name,m]));
const names=['boy','girl','glasses','ponytail','teacher','studentView','teacherView'];
const used=new Set(),members=new Set();
let meshes=0,clips=0,metal=0,rigs=0;
function check(mesh){
 meshes++;
 if(mesh.key&&!atlas.has(mesh.key))assert.ok(members.has(mesh.key),'Unresolved texture '+mesh.key);
 if(mesh.detail){
  assert.ok(atlas.get(mesh.detail)?.linear,'Missing linear lookup '+mesh.detail);
  used.add(mesh.detail);metal++;
 }
}
for(const im of header('club.tex').images)members.add(im.key);
for(const model of kit.models)model.meshes.forEach(check);
const wrapped=name=>{
 const model=models.get(name);
 assert.ok(model,name);
 const face=model.meshes.find(m=>m.wrap===1);
 assert.ok(face?.key,name+' must wrap U independently');
 return face.key;
};
const cola=wrapped('drink'),smoke=wrapped('smoke');
for(const n of ['loose:drink','meal:drink','cooler:drink','foodWaste:drink','loose:foodWaste:drink'])
 assert.equal(wrapped(n),cola,n);
assert.equal(wrapped('loose:smoke'),smoke);
for(const name of names.flatMap(n=>[n,'club-'+n])){
 const h=header(name+'.rig');
 rigs++;clips+=h.clips.length;
 const keys=new Set(h.clips.map(c=>c.key));
 assert.equal(keys.size,h.clips.length,'duplicate animations '+name);
 for(const c of h.clips)assert.ok(c.first>=0&&c.first+c.n<=h.h&&c.n>0,name+' '+c.key);
 h.meshes.forEach(check);
 if(name.endsWith('View')){
   assert.ok(Math.abs(h.handScale-.828)<.00001);
   assert.equal(h.markers,h.fingers+29);
 }
 if(name.includes('teacher')){
  if(name.endsWith('teacherView'))assert.equal(h.fingers,17);
  for(const key of name.endsWith('teacherView')?['board','torchBoard']:['board','bus.board']){
    const track=h.clips.find(c=>c.key===key);
    assert.ok(track?.synchronized&&track.rate===50&&track.n===74,name+' '+key);
  }
  for(const action of ['throw','eraser','board'])assert.ok(keys.has(action),name+' '+action);
 }else{
  if(!name.endsWith('View'))assert.ok(h.clips.find(c=>c.key==='keys')?.synchronized,name+' typing');
  for(const action of ['hold-drink','hold-chips','hold-pen','hold-smoke','hold-flash','plunger','plunge','broom','sweep'])
    assert.ok(keys.has(action),name+' '+action);
  for(const tex of [cola,smoke]){
    const found=h.meshes.filter(m=>m.key===tex);
    assert.ok(found.length&&found.every(m=>m.wrap===1),name+' missing cylindrical wrap');
  }
  assert.equal(h.limbs.length*3,h.w,name+' grip joints');
  assert.ok(h.markers>=19,name+' grip targets');
 }
}
assert.ok(used.size>=8);
console.log(JSON.stringify({rigs,clips,models:models.size,mounts:kit.poses.length,meshes,materialLayers:used.size,detailedParts:metal}));

