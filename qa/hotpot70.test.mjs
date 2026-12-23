import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../dist/vendor/three.module.js';
import {HOTPOT_TABLE_SIZE,HOTPOT_TABLES,HOTPOT_SEATS,HOTPOT_SCREENS,HOTPOT_SOLIDS,hotpotLayout} from '../dist/hotpot-layout70.js';
import {createHotpotRoom} from '../dist/hotpot-room70.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';
import {loadGeometry} from './gltf-geometry.mjs';
const inside=(x,z,r=0)=>HOTPOT_SOLIDS.some(s=>x>s.minX-r&&x<s.maxX+r&&z>s.minZ-r&&z<s.maxZ+r);
test('hotpot layout data can be shared by renderer and server without loading Three or DOM',async()=>{const code=await readFile(new URL('../dist/hotpot-layout70.js',import.meta.url),'utf8');assert.doesNotMatch(code,/^import\s/m);assert.ok(Object.isFrozen(HOTPOT_SEATS)&&Object.isFrozen(HOTPOT_SOLIDS));});
test('both dining rooms have one seat per square or octagonal edge, complete drawer anchors and accessible places',()=>{
 for(const [seed,count,places] of [[73,4,32],[6,7,36]]){
  const plan=hotpotLayout(seed);assert.equal(plan.tables.length,count);assert.equal(plan.seats.length,places);
  for(const table of plan.tables){
   const seats=plan.seats.filter(s=>s.tableId===table.id);assert.equal(seats.length,4*table.perSide);assert.equal(new Set(seats.map(s=>s.yaw)).size,4*table.perSide);
   const corner=table.size/2-.12;
   const atCorner=plan.walk.some(v=>table.x+corner>v.minX&&table.x+corner<v.maxX&&table.z+corner>v.minZ&&table.z+corner<v.maxZ);
   assert.equal(atCorner,table.perSide===1);
   for(const s of seats){
    assert.equal(s.map,'hotpot');assert.ok(Math.abs(Math.hypot(s.x-s.deskX,s.z-s.deskZ)-.78)<1e-9);
    const dx=table.x-s.x,dz=table.z-s.z;assert.ok(Math.abs(dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw))<1e-6);assert.ok(Math.abs(dx*Math.sin(s.yaw)+dz*Math.cos(s.yaw)-(table.size/2+.395))<1e-6);
    assert.ok(!plan.walk.some(v=>s.x>v.minX-.2&&s.x<v.maxX+.2&&s.z>v.minZ-.2&&s.z<v.maxZ+.2));
   }
  }
 }
});
test('all seats have a connected walking exit, both doors and the lectern aisle stay clear',()=>{
 const minX=-6.4,minZ=-9.75,step=.15,nx=90,nz=123,clear=(i,j)=>i>=0&&i<nx&&j>=0&&j<nz&&!inside(minX+i*step,minZ+j*step,.2),index=(x,z)=>[Math.round((x-minX)/step),Math.round((z-minZ)/step)];
 const start=index(6.5,7),queue=[start],seen=new Set([start.join(',')]);for(let n=0;n<queue.length;n++){const[i,j]=queue[n];for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj,key=a+','+b;if(clear(a,b)&&!seen.has(key)){seen.add(key);queue.push([a,b]);}}}
 for(const s of HOTPOT_SEATS){const candidates=[-1,1].map(side=>index(s.x+Math.cos(s.yaw)*.55*side,s.z-Math.sin(s.yaw)*.55*side));assert.ok(candidates.some(c=>seen.has(c.join(','))),'seat '+s.id+' side exit must connect to the front door');}
 for(const z of[-8,7])assert.ok(!inside(6.9,z,.25));for(let x=-5;x<=6;x+=.25)assert.ok(!inside(x,6.45,.25));
});
test('folding-screen neighbours meet without a floating panel gap; their collision reaches the visible top',()=>{
 for(const p of HOTPOT_SCREENS){const solid=HOTPOT_SOLIDS.find(s=>s.id==='hotpot-screen-'+p.id);assert.equal(solid.maxY,p.height);if(p.id%4===3)continue;const next=HOTPOT_SCREENS[p.id+1];const end=[p.x+Math.cos(p.yaw)*p.width/2,p.z-Math.sin(p.yaw)*p.width/2],start=[next.x-Math.cos(next.yaw)*next.width/2,next.z+Math.sin(next.yaw)*next.width/2];assert.ok(Math.hypot(end[0]-start[0],end[1]-start[1])<.025);}
});
test('actual hotpot geometry has closed bowl surfaces, red soup, square pedestal tops and stays below 8000 triangles per table',()=>{
 const parent=new T.Group(),helpers=hotpotHelpers(parent),room=createHotpotRoom(helpers);parent.updateMatrixWorld(true);
 for(const data of HOTPOT_TABLES){const table=room.group.getObjectByName('hotpot-table-'+data.id);let triangles=0;table.traverse(o=>{if(o.isMesh){triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;assert.ok(o.geometry.attributes.normal);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}});assert.ok(triangles<8000,'table '+data.id+': '+triangles);const bounds=new T.Box3().setFromObject(table);assert.ok(Math.abs(bounds.min.x-(data.x-HOTPOT_TABLE_SIZE/2))<.003);assert.ok(Math.abs(bounds.max.x-(data.x+HOTPOT_TABLE_SIZE/2))<.003);assert.ok(bounds.max.y<=1.17);assert.ok(room.group.getObjectByName('hotpot-pot-'+data.id));}
 assert.equal(room.group.children.filter(g=>g.name.startsWith('hotpot-steam-')).length,HOTPOT_TABLES.length);room.dispose();helpers.dispose();
});
test('steam and broth animate by shared time without scaling furniture or leaking outside a hidden room',()=>{
 const parent=new T.Group(),helpers=hotpotHelpers(parent),room=createHotpotRoom(helpers),before=[];room.group.traverse(o=>before.push([o,o.position.toArray(),o.scale.toArray()]));room.update(4);room.update(NaN);room.update(8);
 for(const[o,p,s]of before){assert.deepEqual(o.position.toArray(),p);assert.deepEqual(o.scale.toArray(),s);}
 const steam=room.group.getObjectByName('hotpot-steam-0');assert.equal(steam.material.uniforms.uTime.value,8);assert.equal(steam.material.depthWrite,false);assert.equal(steam.material.depthTest,true);assert.equal(steam.userData.animated,true);assert.equal(steam.parent,room.group);
 const soup=room.group.getObjectByName('hotpot-pot-0').children.find(o=>o.geometry.type==='CircleGeometry'&&o.geometry.parameters.radius>.7),shader={uniforms:{},vertexShader:'#include <begin_vertex>'};soup.material.onBeforeCompile(shader);assert.equal(shader.uniforms.hotpotTime.value,8);room.update(12);assert.equal(shader.uniforms.hotpotTime.value,12);room.dispose();helpers.dispose();
});
test('disposing the hotpot scene removes it and releases its own resources once without disposing borrowed helper geometry',()=>{
 const parent=new T.Group(),helpers=hotpotHelpers(parent);let sharedDisposed=0;for(const g of helpers.sharedGeometries)g.addEventListener('dispose',()=>sharedDisposed++);const room=createHotpotRoom(helpers),pot=room.group.getObjectByName('hotpot-pot-0');let bowlDisposed=0;pot.children[0].geometry.addEventListener('dispose',()=>bowlDisposed++);room.dispose();room.dispose();room.update(100);assert.equal(parent.children.length,0);assert.equal(sharedDisposed,0);assert.equal(bowlDisposed,1);helpers.dispose();
});
test('the imported drawers clear the top, pedestal and adjacent drawers through the full travel',async()=>{
 const {scene}=await loadGeometry('desk-v2.glb'),source=scene.getObjectByName('DeskDrawer'),parent=new T.Group(),helpers=hotpotHelpers(parent),room=createHotpotRoom(helpers);parent.updateMatrixWorld(true);
 for(const s of HOTPOT_SEATS){
  const drawer=source.clone(true),t=HOTPOT_TABLES[s.tableId];
  drawer.scale.set(s.drawerScale,1,s.drawerScale);
  // Test in the drawer's coordinate system: the world AABB includes
  // empty corners outside a rotated drawer.
  const local=new T.Matrix4().makeRotationY(s.yaw).setPosition(s.deskX,0,s.deskZ).invert();
  const table=room.group.getObjectByName('hotpot-table-'+s.tableId);
  for(const amount of[0,.25,.5,.75,1]){
   drawer.position.set(0,0,-amount*.40);
   drawer.updateMatrixWorld(true);
   const bounds=new T.Box3().setFromObject(drawer,true);
   const inner=t.size/2-.385-bounds.max.z;
   assert.ok(Math.max(-bounds.min.x,bounds.max.x)<inner*Math.tan(Math.PI/t.sides),'drawers share a corner at '+s.id);
   for(const mesh of table.children.filter(o=>o.isMesh)){
    const other=new T.Box3().setFromBufferAttribute(mesh.geometry.attributes.position).applyMatrix4(local.clone().multiply(mesh.matrixWorld));
    const overlap=other.intersect(bounds).getSize(new T.Vector3());
    assert.ok(Math.min(overlap.x,overlap.y,overlap.z)<=.0001,'furniture overlap at '+s.id+' travel '+amount);
   }
  }
 }
 room.dispose();helpers.dispose();
});

test('a preloaded hotpot room keeps its pots on the active tables when the class faces the opposite way',async()=>{
 const {createRoomVariants}=await import('../dist/room-variants.js');
 const scene=new T.Scene(),helpers=hotpotHelpers(scene),v=createRoomVariants({...helpers,scene});
 try{
  // On an elevator ride, the destination is built before its seats arrive.
  const initial=v.hotpot;
  assert.equal(initial.pattern,hotpotLayout(73,true).pattern);
  v.setMap('hotpot');
  for(const seed of [73,6,73]){
   const layout=hotpotLayout(seed,true);
   v.setSeats(layout.seats);
   assert.equal(v.hotpot.targets.length,layout.tables.length);
   for(const t of layout.tables){
    const target=v.hotpot.targets[t.id];
    assert.deepEqual([target.position.x,target.position.z],[t.x,t.z]);
    assert.equal(v.hotpot.group.visible,true);
   }
   const current=v.hotpot;v.setSeats(layout.seats.map(s=>({...s})));
   assert.equal(v.hotpot,current,'new snapshots do not rebuild an unchanged floor');
  }
  assert.equal(initial.group.parent,null);
 }finally{v.dispose();helpers.dispose();}
});

test('seven-pot arrangement puts both screens between the large rear tables and the five smaller ones',()=>{
 const plan=hotpotLayout(74,true);
 const big=plan.tables.filter(t=>t.perSide===2),small=plan.tables.filter(t=>t.perSide===1);
 assert.equal(big.length,2);assert.equal(small.length,5);
 for(const screen of plan.screens){
  const bounds=plan.walk.find(b=>b.id==='hotpot-screen-'+screen.id);
  assert.ok(big.every(t=>t.z-t.size/2>bounds.maxZ));
  assert.ok(small.every(t=>t.z+t.size/2<bounds.minZ));
  for(const s of plan.seats){
   assert.ok(s.x<bounds.minX-.25||s.x>bounds.maxX+.25||s.z<bounds.minZ-.25||s.z>bounds.maxZ+.25);
  }
 }
});
