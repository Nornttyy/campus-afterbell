import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {CLASS_TURN,PODIUM,floorHeight} from '../dist/classroom-layout.js';
import {platformGeometry} from '../dist/teaching-platform336.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

test('the top and all three returns of the platform meet the walking surface once',t=>{
 const mesh=new T.Mesh(platformGeometry(PODIUM),new T.MeshBasicMaterial());
 t.after(()=>{mesh.geometry.dispose();mesh.material.dispose();});
 const {halfWidth:w,front:z,tread:d}=PODIUM;
 const ray=new T.Raycaster();
 for(const x of [.125,-w-.45*d,w+.45*d,-w+.011,w-.011]){
  for(const depth of [z-.5*d,z-.009,z+.008,z+.031,z+.83]){
   ray.set(new T.Vector3(x,1,depth),new T.Vector3(0,-1,0));
   const hits=ray.intersectObject(mesh);
   // The nosing intentionally projects 12 mm over the lower tread.
   const overhang=depth>z&&Math.abs(x)<w&&(depth<z+.012||Math.abs(x)>w-.012);
   assert.equal(hits.length,overhang?2:1);
   if(hits.length>1)assert.ok(hits[0].distance+.07<hits[1].distance);
   const h=floorHeight(CLASS_TURN.x-x,CLASS_TURN.z-depth,'classroom');
   assert.ok(Math.abs(hits[0].point.y-h)<1e-6);
  }
 }
});

test('maple courses close end to end with staggered cuts and a constant tint on each board',t=>{
 const g=platformGeometry(PODIUM);
 t.after(()=>g.dispose());
 const {position:p,color:c}=g.attributes,rows=new Map(),tones=new Set();
 for(let i=0;i<p.count;i+=4){
  if(Math.abs(p.getY(i)-PODIUM.height)>1e-6||p.getZ(i+1)-p.getZ(i)<.10)continue;
  const z=p.getZ(i),l=p.getX(i),r=p.getX(i+2);
  assert.ok(r-l>.20&&r-l<1.30);
  const color=j=>new T.Vector3().fromBufferAttribute(c,j).toArray().join();
  const tint=color(i);
  for(let j=1;j<4;j++)assert.equal(color(i+j),tint);
  tones.add(tint);
  if(!rows.has(z))rows.set(z,[]);
  rows.get(z).push({l,r,tint});
 }
 assert.ok(rows.size>=10&&tones.size>=5);
 let previous=[];
 for(const boards of rows.values()){
  assert.ok(boards.length>=5);
  assert.ok(Math.abs(boards[0].l+PODIUM.halfWidth)<.01);
  assert.ok(Math.abs(boards.at(-1).r-PODIUM.halfWidth)<.01);
  const cuts=[];
  for(let i=1;i<boards.length;i++){
   assert.equal(boards[i-1].r,boards[i].l);
   assert.notEqual(boards[i-1].tint,boards[i].tint);
   assert.ok(previous.every(x=>Math.abs(x-boards[i].l)>.15));
   cuts.push(boards[i].l);
  }
  previous=cuts;
 }
});

test('window returns keep outward winding and curtain headings stay inside their own tracks',t=>{
 const {scene,campus,dispose}=campusScene();
 t.after(dispose);
 const p=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3();
 for(const name of ['window-plaster-apron','window-plaster-header']){
  const walls=scene.getObjectsByProperty('name',name);
  assert.ok(walls.length>0);
  for(const {geometry:g} of walls){
   const {position,normal,uv,color}=g.attributes;
   assert.ok(uv.array.every(Number.isFinite)&&color.array.every(Number.isFinite));
   for(let j=0;j<g.index.count;j+=3){
    const i=g.index.getX(j);
    p.fromBufferAttribute(position,i);
    a.fromBufferAttribute(position,g.index.getX(j+1)).sub(p);
    b.fromBufferAttribute(position,g.index.getX(j+2)).sub(p);
    assert.ok(a.cross(b).dot(n.fromBufferAttribute(normal,i))>0,name);
   }
  }
 }
 const rails=scene.getObjectsByProperty('name','curtain-track');
 assert.ok(rails.length>0);
 assert.equal(rails.length*2,campus.curtains.length);
 for(const cloth of campus.curtains){
  const {position,uv}=cloth.geometry.attributes;
  const rail=rails.find(r=>r.parent===cloth.parent&&new T.Box3().setFromObject(r).containsPoint(cloth.getWorldPosition(p)));
  assert.ok(rail);
  const bounds=new T.Box3().setFromObject(rail);
  for(let i=0;i<position.count;i++)if(uv.getY(i)===1){
   assert.equal(Math.abs(position.getY(i)),0);
   assert.ok(bounds.containsPoint(cloth.localToWorld(p.fromBufferAttribute(position,i))));
  }
 }
});

import {renderPixelRatio,initialQuality} from '../dist/render-budget67.js';
import {actionGlyph,stickAxes} from '../dist/touch-pad336.js';

test('phone sharpness is opt-in and respects both screen density and the tablet pixel ceiling',()=>{
 const screen={mobile:true,width:844,height:390,dpr:3};
 assert.equal(initialQuality(null,true),'high');
 assert.equal(initialQuality('ultra',false),'high');
 assert.equal(initialQuality('ultra',true),'ultra');
 assert.equal(renderPixelRatio(screen),1.6*.9);
 assert.equal(renderPixelRatio({...screen,quality:'low'}),.9);
 assert.equal(renderPixelRatio({...screen,quality:'ultra'}),2.25*.9);
 assert.equal(renderPixelRatio({...screen,quality:'ultra',dpr:2}),1.8);
 const scale=renderPixelRatio({...screen,quality:'ultra',width:1600,height:1200});
 assert.ok(1600*1200*scale*scale<=3600001);
});

test('thumbstick filters drift, preserves diagonals and caps speed outside the ring',()=>{
 assert.deepEqual(stickAxes(2,1,50),{side:0,forward:0});
 const straight=stickAxes(-3,-50,50);
 assert.equal(straight.side,0);
 assert.ok(Math.abs(straight.forward-1)<=Number.EPSILON);
 const {side,forward}=stickAxes(120,-120,50);
 assert.ok(side>0&&side===forward);
 assert.ok(Math.abs(Math.hypot(side,forward)-1)<1e-6);
});

test('context buttons change icons with hand contents, role and stance',()=>{
 for(const [key,text,icon] of [['e','打开抽屉','bag'],['use','喝可乐','drink'],['use','吃','food'],['use','扫地','broom'],['skill','黑板擦','eraser'],['crawl','躺下','bed'],['jump','起身','lift']]){
  assert.equal(actionGlyph(key,text),icon);
 }
});
