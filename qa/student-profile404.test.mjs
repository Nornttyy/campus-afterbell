import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {createRiggedStudent} from '../dist/student-assets.js';
import {prepareCast300} from '../dist/cast300.js';
import {createPlaygroundRoom} from '../dist/playground-room70.js';

async function student(t,role){
 const name='student-'+role+'300';
 const {scene}=await loadGeometry(name+'.glb');
 const actor=prepareCast300(scene);
 t.after(()=>actor.dispose());
 const mesh=scene.getObjectByName(name),g=mesh.geometry,unit=mesh.userData.unitScale*.00145;
 const points=Array.from({length:g.attributes.position.count},(_,i)=>
  new T.Vector3().fromBufferAttribute(g.attributes.position,i).divideScalar(unit));
 return {scene,g,points,live:new Set(g.index.array)};
}

test('a thin eyelid shadow follows both rolled lips and leaves the centre of the eye clear',async t=>{
 const {g,points,live}=await student(t,'ponytail');
 const {castSkin,uv,lidContour}=g.attributes;
 assert.ok(lidContour.array instanceof Uint8Array);
 assert.equal(lidContour.count,points.length);
 const key=i=>points[i].toArray().join(',');
 const skin=new Set([...live].filter(i=>castSkin.getX(i)).map(key));
 for(const side of [-1,1]){
  const eye=[...live].filter(i=>uv.getY(i)>.5&&side*points[i].x>0);
  const border=eye.filter(i=>skin.has(key(i)));
  assert.ok(border.length>=42);
  for(const i of border)assert.equal(lidContour.getX(i),0);
  const pole=eye.reduce((i,j)=>points[i].z>points[j].z?i:j);
  assert.ok(lidContour.getX(pole)>120);
  const upper=[...live].filter(i=>castSkin.getX(i)&&points[i].x*side>0&&
    points[i].y>846&&points[i].z>90&&lidContour.getX(i)===0);
  assert.ok(upper.length>=4);
  assert.ok(upper.some(i=>!border.map(key).includes(key(i))),'use the crest in front of the welded edge');
 }
});

test('solid eyeglass lenses stay circular, paired and recessed within their matching frames',async t=>{
 const {points,scene}=await student(t,'glasses');
 assert.equal(scene.getObjectByName('Lenses').material.transparent,false);
 for(const [start,side] of [[4328,-1],[4426,1]]){
  const axis=points[start+65].clone().sub(points[start+16]);
  assert.ok(axis.length()>7&&axis.length()<12);
  axis.normalize();
  assert.ok(axis.x*side>.26&&axis.z>.9);
  for(const first of [start,start+49]){
   const center=points[first+16];
   for(let k=0;k<16;k++){
    const outer=points[first+33+k],inner=points[first+k];
    assert.ok(inner.distanceTo(points[first+17+k])<.001);
    assert.ok(Math.abs(axis.dot(outer.clone().sub(center)))<.002);
    assert.ok(Math.abs(inner.distanceTo(center)-49.7)<.002);
    assert.ok(outer.distanceTo(inner)>4&&outer.distanceTo(inner)<6);
   }
  }
 }
});

// Cast rays at the actual triangles on both sides. A passing bounding-box
// overlap test still left a triangle of skin poking through behind each ear.
test('the hair covers skin behind both ears down to the cut at the nape',async t=>{
 const {points,g}=await student(t,'glasses'),index=g.index.array;
 const triangles=[];
 for(let k=0;k<index.length;k+=3){
  const i=index[k],j=index[k+1],l=index[k+2];
  if(i>=24&&i<1965)triangles.push([points[i],points[j],points[l],i>=1554]);
 }
 const hit=new T.Vector3();
 for(const side of [-1,1])for(const y of [735,741,750,764])for(const z of [-86,-80,-74,-68]){
  const ray=new T.Ray(new T.Vector3(230*side,y,z),new T.Vector3(-side,0,0));
  let head=0,hair=0;
  for(const [a,b,c,isHair] of triangles){
   if(!ray.intersectTriangle(a,b,c,false,hit))continue;
   if(isHair)hair=Math.max(hair,side*hit.x);
   else head=Math.max(head,side*hit.x);
  }
  assert.ok(head>0&&hair-head>1,'hair clearance at '+[side,y,z,head,hair]);
 }
});

test('the lower rear hair edge stays level between the ears with the temples below the frames',async t=>{
 const {points,live}=await student(t,'glasses');
 const hem=[...live].filter(i=>i>=1554&&i<1965&&points[i].z< -95&&Math.abs(points[i].x)<82);
 const low=Math.min(...hem.map(i=>points[i].y));
 assert.ok(low>727&&low<742,'rear cut does not sag in the middle');
 for(const [neck,tip,arch] of [[1651,1655,1654],[1889,1669,1670]]){
  assert.ok(Math.abs(points[neck].y-low)<15);
  assert.ok(points[tip].y>low+30&&points[tip].y<799);
  assert.ok(points[arch].y>points[tip].y+27);
 }
});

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
// Measure the complete skinned surface in world space. Independent bind
// poses and different hair silhouettes must not resize an individual torso.
test('all students share one neutral body from the shoulder to the shoe',async t=>{
 let baseline;
 for(const variant of ['boy','girl','glasses','ponytail']){
  const name='student-'+variant+'300';
  const actor=createRiggedStudent(await loadGeometry(name+'.glb'),{variant,seated:false,seed:3});
  t.after(()=>actor.dispose());
  actor.setMood('resting');
  actor.setMotion({seated:false,speed:0,using:false,carrying:false});
  for(let i=1;i<=15;i++){
   actor.update(i/60);
   actor.group.updateMatrixWorld(true);
  }
  const mesh=actor.group.getObjectByName(name),g=mesh.geometry;
  mesh.skeleton.update();
  const xyz=new Map();
  const ids=[...new Set(g.index.array)].sort((a,b)=>a-b);
  for(const i of ids){
   if(g.attributes._garment.getW(i)<=0)continue;
   const point=mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld);
   const key=new T.Vector3().fromBufferAttribute(g.attributes.position,i).toArray().join(',');
   if(!xyz.has(key))xyz.set(key,point);
   else assert.ok(xyz.get(key).distanceTo(point)<1e-7,'split UV seam opens');
  }
  const current=[...xyz.values()];
  assert.ok(current.length>560);
  baseline??=current;
  assert.equal(current.length,baseline.length);
  for(const [i,v] of current.entries()){
   const d=v.clone().sub(baseline[i]);
   // Each skeleton keeps the vertical foot clearance of its walk cycle.
   const lift=v.y<.02?.003:.00002;
   assert.ok(Math.abs(d.x)<.00002&&Math.abs(d.z)<.00002&&Math.abs(d.y)<lift,
     [variant,i,d.toArray(),v.y].join(' '));
  }
 }
});
// Both body tailoring and hair fitting used to move the same cheek.
test('the game uses each sculpted face once and preserves its smooth normals',async t=>{
 for(const role of ['boy','girl','glasses','ponytail']){
  const name='student-'+role+'300';
  const {scene}=await loadGeometry(name+'.glb');
  const g=scene.getObjectByName(name).geometry;
  const original=g.attributes.position.clone(),smooth=g.attributes.normal.clone();
  const actor=prepareCast300(scene);
  t.after(()=>actor.dispose());
  assert.equal(g.userData.fittedFace,true);
  const {castSkin,normal,position}=g.attributes;
  let n=0;
  for(const i of new Set(g.index.array)){
   if(!castSkin.getX(i))continue;
   for(let component=0;component<3;component++){
    assert.equal(position.getComponent(i,component),original.getComponent(i,component),role+' face moved '+i);
    assert.equal(normal.getComponent(i,component),smooth.getComponent(i,component),role+' normal changed '+i);
   }
   n++;
  }
  assert.equal(n,{boy:488,girl:724,glasses:756,ponytail:667}[role]);
 }
});

// A silhouette alone can hide a dent below the lower eyelid. Sample the
// nearest skin on transverse sections, outside the lip corners and inside
// the hairline. Work in the same head space as the lid tests.
test('the cheek rolls outward between the mouth and the ear on both sides',async t=>{
 for(const role of ['boy','girl','glasses','ponytail']){
  const {g,points}=await student(t,role),skin=g.attributes.castSkin;
  const index=g.index.array,triangles=[];
  for(let k=0;k<index.length;k+=3){
   if(!skin.getX(index[k]))continue;
   triangles.push([points[index[k]],points[index[k+1]],points[index[k+2]]]);
  }
  const hit=new T.Vector3(),ray=new T.Ray(new T.Vector3(),new T.Vector3(0,0,-1));
  for(const side of [-1,1])for(let y=692;y<=752;y+=2){
   const slice=triangles.filter(([a,b,c])=>Math.min(a.y,b.y,c.y)<=y&&Math.max(a.y,b.y,c.y)>=y);
   const z=[];
   // The wide mouth of the ponytailed student ends at x=62.
   // Begin close enough to the mouth to catch the former diagonal under the lenses.
   const start=role==='ponytail'&&Math.abs(y-728)<5?64:40;
   for(let x=start;x<=102;x+=2){
    ray.origin.set(side*x,y,215);
    let nearest=-Infinity;
    for(const [a,b,c] of slice){
     if(ray.intersectTriangle(a,b,c,false,hit))nearest=Math.max(nearest,hit.z);
    }
    assert.ok(nearest>0,role+' incomplete cheek at '+[x*side,y]);
    z.push(nearest);
   }
   const curve=z.map((v,i)=>v-T.MathUtils.lerp(z[0],z.at(-1),i/(z.length-1)));
   assert.ok(Math.min(...curve)>-.5&&Math.max(...curve)>1.5,role+' profile at '+[side,y]);
  }
 }
});
