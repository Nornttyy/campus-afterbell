import {CRAWL_TUNING} from '../dist/crawl-profile.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../dist/vendor/three.module.js';
import {DORM_BUNKS,DORM_BEDS,DORM_SEATS,DORM_SOLIDS,DORM_WALK_SOLIDS,DORM_PILLOW,DORM_CABINET,DORM_SHELVES,DORM_BOUNDS,DORM_ROOMS,DORM_ROOM_BOUNDS,DORM_SHELL_SOLIDS,dormBodyOffset,dormCabinetDoorPose,dormCabinetDoorSolids} from '../dist/dorm-layout70.js';
import {createDormRoom} from '../dist/dorm-room70.js';
import {createLayoutContext,walkRoute,blocked,moveInRoom,enclosureVolumes,clearWallSegment,ceilingVolumes} from '../dist/classroom-layout.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';
const inside=(x,z,r=.2)=>DORM_WALK_SOLIDS.some(s=>x>s.minX-r&&x<s.maxX+r&&z>s.minZ-r&&z<s.maxZ+r);
test('dorm server layout is pure frozen data and upper/lower beds have independent seats, cupboards and support heights',async()=>{
 const code=await readFile(new URL('../dist/dorm-layout70.js',import.meta.url),'utf8');assert.doesNotMatch(code,/^import.*(?:three|document|window)/m);assert.equal(DORM_SEATS,DORM_BEDS);assert.ok(Object.isFrozen(DORM_BEDS)&&Object.isFrozen(DORM_SOLIDS));assert.equal(DORM_BEDS.length,32);assert.equal(new Set(DORM_BEDS.map(b=>b.id)).size,DORM_BEDS.length);
 for(const bunk of DORM_BUNKS){const beds=DORM_BEDS.filter(b=>b.bunkId===bunk.id);assert.equal(beds.length,2);assert.equal(beds[1].supportHeight-beds[0].supportHeight,1.48);assert.notEqual(beds[0].cabinetId,beds[1].cabinetId);for(const b of beds){assert.equal(b.id,b.seatId);assert.equal(b.id,b.bedId);assert.equal(b.map,'dorm');assert.ok(b.hidePen&&b.hideBook);assert.ok(b.foodY>b.cabinetY&&b.foodY<b.cabinetY+DORM_CABINET.height);assert.ok(!inside(b.exitX,b.exitZ),'unblocked exit '+b.id);}}
});
test('four independent narrow dorm rooms connect to one corridor and every bunk is reachable',()=>{
 const c=createLayoutContext(DORM_SEATS),entrance={x:9.2,z:-8};
 assert.equal(DORM_BUNKS.length,16);assert.equal(DORM_ROOMS.length,4);for(const room of DORM_ROOMS){assert.equal(DORM_BEDS.filter(b=>b.roomId===room.id).length,8);}assert.ok(DORM_ROOM_BOUNDS.maxX-DORM_ROOM_BOUNDS.minX<7);
 for(const b of DORM_BEDS){const dest={x:b.exitX,z:b.exitZ};assert.equal(blocked(dest.x,dest.z,.2,c),false,'exit '+b.id);const route=walkRoute(entrance,dest,.2,c);assert.ok(route.length,'path to '+b.id);let p=entrance;for(const next of route){const steps=Math.ceil(Math.hypot(next.x-p.x,next.z-p.z)/.04),dx=(next.x-p.x)/steps,dz=(next.z-p.z)/steps;for(let i=0;i<steps;i++)p=moveInRoom(p,dx,dz,.2,c);assert.ok(Math.hypot(p.x-next.x,p.z-next.z)<1e-5,'walkable path '+b.id);}}
 assert.equal(clearWallSegment({x:8,z:-8},{x:6.6,z:-8},c),true);
 assert.equal(clearWallSegment({x:8,z:7},{x:6.6,z:7},c),false,'old front door is a solid wall');
 for(const p of [{x:0,z:-3},{x:4,z:7}])assert.equal(blocked(p.x,p.z,.18,c),true,'unused classroom area is inaccessible');
 assert.equal(ceilingVolumes('dorm')[0].minY,DORM_BOUNDS.height);
 const all=enclosureVolumes('dorm',c);for(const v of DORM_SHELL_SOLIDS)assert.ok(all.some(w=>w.minX===v.minX&&w.maxX===v.maxX&&w.minZ===v.minZ&&w.maxZ===v.maxZ));
});
test('bunk and cupboard geometry uses actual rails, ladder, a bare mattress and pillow and stays below 8000 triangles per frame',()=>{
 const parent=new T.Group(),helpers=hotpotHelpers(parent),room=createDormRoom(helpers);parent.updateMatrixWorld(true);
 assert.equal(room.beds.size,DORM_BEDS.length);assert.equal(room.cabinets.size,DORM_BEDS.length);
 for(const b of DORM_BUNKS){const frame=room.group.getObjectByName('dorm-bunk-'+b.id);let tris=0;frame.traverse(o=>{if(o.isMesh){tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;assert.ok(o.geometry.attributes.normal);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}});assert.ok(tris<8000,'bunk '+b.id+' has '+tris+' triangles');}
 for(const b of DORM_BEDS){const anchor=room.beds.get(b.id).seatTarget;assert.equal(anchor.position.y,b.supportHeight);const mattress=room.group.getObjectByName('dorm-mattress-'+b.id),pillow=room.group.getObjectByName('dorm-pillow-'+b.id);
  assert.ok(mattress&&pillow);assert.equal(room.group.getObjectByName('dorm-plaid-blanket-'+b.id),undefined);
  const head=pillow.getWorldPosition(new T.Vector3());assert.ok(Math.hypot(head.x-b.headX,head.z-b.headZ)<1e-6);
  assert.ok(Math.abs(head.y-b.supportHeight-DORM_PILLOW.aboveMattress)<1e-6);
  const cupboard=room.cabinets.get(b.id);assert.equal(cupboard.foodAnchor.position.y,b.foodY);assert.ok(cupboard.door.children.every(o=>o.userData.animated));assert.equal(cupboard.target.userData.cabinetId,b.id);}
 room.dispose();helpers.dispose();
});
test('dorm shutters lift vertically, matching the collision bounds throughout travel and staying below the next bunk',()=>{
 const parent=new T.Group(),helpers=hotpotHelpers(parent),room=createDormRoom(helpers);
 try{
  for(const amount of[0,.1,.3,.5,.75,1]){
   room.update({dormCabinets:Object.fromEntries(DORM_BEDS.map(b=>[b.id,amount]))});
   parent.updateMatrixWorld(true);
   for(const bed of DORM_BEDS){
    const cabinet=room.cabinets.get(bed.id),start=dormCabinetDoorPose(bed.id,0);
    const panelBounds=new T.Box3().setFromObject(cabinet.panel);
    const [solid]=dormCabinetDoorSolids(bed.id,amount);
    assert.equal(cabinet.door.position.x,start.x);
    assert.equal(cabinet.door.position.z,start.z);
    assert.equal(cabinet.door.rotation.y,start.angle);
    assert.ok(Math.abs(solid.minY-bed.cabinetY-amount*(DORM_CABINET.height-.012))<1e-6);
    const colliderBounds=new T.Box3(new T.Vector3(solid.minX,solid.minY,solid.minZ),new T.Vector3(solid.maxX,solid.maxY,solid.maxZ));
    assert.ok(panelBounds.min.distanceTo(colliderBounds.min)<.00001);
    assert.ok(panelBounds.max.distanceTo(colliderBounds.max)<.00001);
    assert.ok(solid.maxY<(bed.level?DORM_ROOM_BOUNDS.height:DORM_BEDS[bed.id+1].supportHeight-.27));
    for(const v of DORM_SOLIDS.filter(v=>v.id.startsWith('dorm-post-'+bed.bunkId+'-')||v.id.startsWith('dorm-endrail-'+bed.bunkId+'-'))){
     const obstacle=new T.Box3(new T.Vector3(v.minX,v.minY,v.minZ),new T.Vector3(v.maxX,v.maxY,v.maxZ));
     assert.equal(panelBounds.intersectsBox(obstacle),false);
    }
   }
  }
  const c=room.cabinets.get(0);
  room.update({dormCabinets:{0:0}});
  room.update({dormCabinets:{0:true}},1/60);
  assert.ok(c.open>0&&c.open<.3);
  const first=c.open;
  for(let i=0;i<90;i++)room.update({dormCabinets:new Map([[0,{open:true}]])},1/60);
  assert.ok(c.open>.999&&c.open>first);
  room.update({dormCabinets:{0:false}},1/60);
  assert.ok(c.open>.7&&c.open<1);
 }finally{room.dispose();helpers.dispose();}
});
test('lower and upper cupboard updates stay independent, support current drawer state, and freeze with dt zero',()=>{
 const parent=new T.Group(),helpers=hotpotHelpers(parent),room=createDormRoom(helpers);for(let i=0;i<60;i++)room.update({player:{seated:true,seatId:1},drawer:{open:true}},1/60);assert.ok(room.cabinets.get(1).open>.99);assert.equal(room.cabinets.get(0).open,0);const before=room.cabinets.get(1).open;room.update({dormCabinets:{1:false}},0);assert.equal(room.cabinets.get(1).open,before);for(let i=0;i<60;i++)room.update({students:[{seated:true,seatId:0,drawerOpen:true}]},1/60);assert.ok(room.cabinets.get(0).open>.99);assert.ok(room.cabinets.get(1).open<.01);room.dispose();helpers.dispose();
});
test('every upper bunk has a reachable ladder target ahead of its solid frame',()=>{
 const parent=new T.Group(),helpers=hotpotHelpers(parent),room=createDormRoom(helpers);parent.updateMatrixWorld(true);
 for(const bed of DORM_BEDS.filter(b=>b.level===1)){
  const access=room.beds.get(bed.id).target.getObjectByName('dorm-upper-ladder-target-'+bed.id);assert.ok(access);
  const origin=new T.Vector3(bed.exitX,1.53,bed.exitZ),aim=access.getWorldPosition(new T.Vector3());
  const ray=new T.Raycaster(origin,aim.clone().sub(origin).normalize(),0,2.15),hit=ray.intersectObject(room.beds.get(bed.id).target,true)[0];
  assert.ok(hit,'upper bunk selectable '+bed.id);
  const barrier=ray.intersectObject(room.group,true).find(h=>h.object.material?.visible!==false&&!h.object.material?.transparent);
  assert.ok(!barrier||hit.distance<=barrier.distance+.035,'no picking through bunk frame '+bed.id);
 }
 room.dispose();helpers.dispose();
});
test('disposing a dormant map releases owned resources once without freeing shared helper geometries',()=>{
 const parent=new T.Group(),helpers=hotpotHelpers(parent),room=createDormRoom(helpers);let borrowedDisposed=0,targetDisposed=0;for(const g of helpers.sharedGeometries)g.addEventListener('dispose',()=>borrowedDisposed++);room.beds.get(0).target.children[0].geometry.addEventListener('dispose',()=>targetDisposed++);room.dispose();room.dispose();room.update({},1);assert.equal(parent.children.length,0);assert.equal(borrowedDisposed,0);assert.equal(targetDisposed,1);helpers.dispose();
});

test('sleeping pupils lie lengthwise with their heads on the pillow in both wall rows',()=>{
 for(const bed of DORM_BEDS){
  const off=dormBodyOffset(bed.lieYaw,true),frame=new T.Object3D();frame.position.set(bed.lieX+off.x,bed.supportHeight+off.y,bed.lieZ+off.z);frame.rotation.set(off.pitch,bed.lieYaw,off.roll,'YXZ');frame.updateMatrixWorld(true);
  const head=frame.localToWorld(new T.Vector3(0,1.49,0));assert.ok(Math.hypot(head.x-bed.headX,head.z-bed.headZ)<.001,'head on pillow '+bed.id);
  const feet=frame.localToWorld(new T.Vector3(0,0,0));assert.ok(Math.abs(head.distanceTo(feet)-1.49)<1e-6);
  const facing=new T.Vector3(0,0,1).transformDirection(frame.matrixWorld);assert.ok(Math.abs(facing.y)<1e-6,'face sideways '+bed.id);
 }
});

test('crawling students fit under either row of bunks and cannot stand until clear',()=>{
 const layout=createLayoutContext(DORM_BEDS);
 for(const b of DORM_BUNKS){
  const seat=DORM_BEDS[b.id*2],start={x:seat.exitX,z:seat.exitZ,id:1,crouched:true};
  const goal={x:b.x,z:b.z};
  const under=moveInRoom(start,goal.x-start.x,goal.z-start.z,.18,layout);
  assert.ok(Math.hypot(under.x-goal.x,under.z-goal.z)<.001);
  assert.ok(blocked(under.x,under.z,.18,layout));
  const platform=DORM_SOLIDS.find(s=>s.id==='dorm-platform-'+b.id+'-0');
  assert.ok(Math.abs(platform.minY-(CRAWL_TUNING.bodyMaxY+.02))<1e-7);
 }
});

test('wall cupboards leave the bunk entrance open and hold two objects on distinct local shelves',()=>{
 const parent=new T.Group(),helpers=hotpotHelpers(parent),room=createDormRoom(helpers);
 try{
  parent.updateMatrixWorld(true);
  for(const bed of DORM_BEDS){
   const cabinet=room.cabinets.get(bed.id),wall=DORM_ROOMS.find(r=>r.id===bed.roomId);
   assert.equal(cabinet.foodAnchors.length,2);
   const fromCenter=Math.abs(bed.cabinetZ-wall.z);
   assert.ok(Math.abs(fromCenter+DORM_CABINET.depth/2-DORM_ROOM_BOUNDS.maxX)<1e-6);
   assert.ok(bed.cabinetY>bed.supportHeight);
   assert.ok(bed.cabinetY+DORM_CABINET.height<(bed.level?DORM_ROOM_BOUNDS.height:DORM_BEDS[bed.id+1].supportHeight-.27));
   for(const [index,anchor] of cabinet.foodAnchors.entries()){
    const p=anchor.getWorldPosition(new T.Vector3());
    const shelf=DORM_SOLIDS.find(v=>v.id==='dorm-cabinet-shelf-'+bed.id+'-'+index);
    assert.ok(Math.abs(p.y-shelf.maxY)<1e-6);
    assert.ok(Math.abs(anchor.position.y-DORM_SHELVES[index])<1e-6);
   }
  }
  for(const bunk of DORM_BUNKS){
   const frame=room.group.getObjectByName('dorm-bunk-'+bunk.id);
   const start=frame.localToWorld(new T.Vector3(0,2.77,1.05));
   const dir=new T.Vector3(0,0,-1).transformDirection(frame.matrixWorld);
   assert.equal(new T.Raycaster(start,dir,0,.95).intersectObject(frame,true).length,0);
   assert.ok(!DORM_SOLIDS.some(v=>v.id==='dorm-upper-frontrail-'+bunk.id));
  }
 }finally{room.dispose();helpers.dispose();}
});
