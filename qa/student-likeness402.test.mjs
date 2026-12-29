import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {prepareCast300} from '../dist/cast300.js';
import {workshopShape} from '../dist/workshop-head310.js';

async function head(role,t){
 const name='student-'+role+'300';
 const {scene}=await loadGeometry(name+'.glb');
 const cast=prepareCast300(scene);
 t.after(()=>cast.dispose());
 const mesh=scene.getObjectByName(name);
 const g=mesh.geometry,unit=mesh.userData.unitScale*.00145;
 const point=i=>new Vector3().fromBufferAttribute(g.attributes.position,i).divideScalar(unit);
 return {g,point,unit,scene};
}

test('ponytail eye corners follow short arcs with continuous skinning across the rim',async t=>{
 const {g,point}=await head('ponytail',t);
 const {castSkin,uv,skinIndex,skinWeight}=g.attributes;
 const ix=g.index.array,live=[...new Set(ix)];
 const key=i=>point(i).toArray().join(',');
 const skin=new Map(live.filter(i=>castSkin.getX(i)).map(i=>[key(i),i]));
 for(const sign of [-1,1]){
  const edge=new Set(live.filter(i=>uv.getY(i)>.5&&point(i).x*sign>0&&skin.has(key(i))));
  assert.ok(edge.size>=42);
  for(const i of edge){
   const j=skin.get(key(i));
   for(const attr of [skinIndex,skinWeight,...g.morphAttributes.position]){
    for(let k=0;k<attr.itemSize;k++)assert.equal(attr.getComponent(i,k),attr.getComponent(j,k));
   }
  }
  // Long single chords made the exposed cheek-side corner look square.
  let chords=0;
  for(let k=0;k<ix.length;k+=3)for(let a=0;a<3;a++){
   const i=ix[k+a],j=ix[k+(a+1)%3];
   if(!edge.has(i)||!edge.has(j))continue;
   const p=point(i),q=point(j);
   if(Math.max(p.y,q.y)>847&&Math.min(Math.abs(p.x),Math.abs(q.x))<90)continue;
   chords++;
   assert.ok(p.distanceTo(q)<22,'straight eye corner '+i+','+j);
  }
  assert.ok(chords>=9);
 }
});

test('both spectacle panes wrap back toward the ears without losing lens clearance',async t=>{
 const {g,point,unit,scene}=await head('glasses',t);
 const lenses=scene.getObjectByName('Lenses').geometry;
 for(const sign of [-1,1]){
  const pane=[...new Set(lenses.index.array)].map(i=>
   new Vector3().fromBufferAttribute(lenses.attributes.position,i).divideScalar(unit)
  ).filter(p=>sign*p.x>0);
  const near=pane.filter(p=>Math.abs(p.x)<26),outer=pane.filter(p=>Math.abs(p.x)>108);
  assert.ok(near.length&&outer.length);
  const mean=a=>a.reduce((sum,p)=>sum+p.z,0)/a.length;
  assert.ok(mean(near)-mean(outer)>20,'hinge should recede toward the ear');
  const eyes=[...new Set(g.index.array)].filter(i=>g.attributes.uv.getY(i)>.5).map(point).filter(p=>p.x*sign>0);
  assert.ok(eyes.length>0);
  assert.ok(Math.min(...pane.map(p=>p.z))>Math.max(...eyes.map(p=>p.z)),'eye through pane');
 }
 // The neck widens below the nape but must still tuck into the collar.
 assert.ok(point(83).z< -67&&point(604).z> -50);
});

test('the workshop still centres both ponytail whites on its own sockets',async t=>{
 const {g,unit}=await head('ponytail',t);
 const workshop=workshopShape('ponytail',g,unit);
 const {position:p,uv}=workshop.attributes;
 for(const sign of [-1,1]){
  const rows=[];
  for(let i=0;i<p.count;i++)if(uv.getY(i)===2&&p.getX(i)*sign>0)rows.push(p.getY(i));
  const top=Math.max(...rows),bottom=Math.min(...rows);
  assert.ok(Math.abs((top+bottom)*.5-776)<1.5);
  assert.ok(top-bottom>86&&top-bottom<91);
 }
});

test('the ponytail tapers down and has a separate shading island behind the crown',async t=>{
 const {g,point}=await head('ponytail',t);
 const tail=i=>i>=2172&&i<2346;
 const ids=g.index.array;
 for(let i=0;i<ids.length;i+=3){
  const hits=Number(tail(ids[i]))+Number(tail(ids[i+1]))+Number(tail(ids[i+2]));
  assert.ok(hits===0||hits===3,'triangle spans knot and scalp');
 }
 const strand=[...new Set(ids)].filter(tail).map(point);
 const tip=strand.filter(p=>p.y<850),knot=strand.filter(p=>p.y>920);
 const width=pts=>Math.max(...pts.map(p=>p.x))-Math.min(...pts.map(p=>p.x));
 assert.ok(tip.length>3&&knot.length>3);
 assert.ok(width(tip)<.4*width(knot));
 assert.ok(Math.max(...tip.map(p=>p.z))< -175);
});
