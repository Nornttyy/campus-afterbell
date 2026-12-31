import test from 'node:test';
import assert from 'node:assert/strict';
import {SEATS,CLASSROOM,ALCOVE_ENTRY,START_BELL_POSITION,OFFICE,LIFT,boardForMap,BOARD,TEACHER_SPAWN,OFFICE_CHAIR,OFFICE_CHAIRS,OFFICE_DESKS,DETENTION,detentionForMap,postApproach,DOORS,DOOR_LEAVES,CORRIDOR,CAMPUS_MAPS,LAYOUT_PATTERNS,CEILING_HEIGHT,TIERED_CEILING_HEIGHT,createSeatLayout,createLayoutContext,updateLayoutDoors,mapKind,teachingRoomHeight,ceilingVolumes,enclosureVolumes,blocked,moveInRoom,chairExit,walkRoute,clearWallSegment,floorHeight,actorFloorHeight,floorTiles} from '../dist/classroom-layout.js';
import {DORM_BOUNDS} from '../dist/dorm-layout70.js';
import {OPEN_CAMPUS_MAPS} from '../dist/campus-destinations.js';
import {chalkHit} from '../dist/teacher-rules.js';
import {createSmokeProjectile,stepSmokeProjectile} from '../dist/smoke-physics.js';

function validRoute(a,b,r,ctx){const path=walkRoute(a,b,r,ctx);assert.ok(path.length,`No path from ${JSON.stringify(a)} to ${JSON.stringify(b)}`);assert.deepEqual(path.at(-1),{...b});let from=a;for(const to of path){const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.04));for(let i=0;i<=n;i++)assert.equal(blocked(from.x+(to.x-from.x)*i/n,from.z+(to.z-from.z)*i/n,r,ctx),false);from=to;}return path;}

test('six deterministic twenty/thirty-seat arrangements preserve furniture sizes and free seat positions',()=>{
 for(const pattern of LAYOUT_PATTERNS){const seats=createSeatLayout(73,pattern),ctx=createLayoutContext(seats);assert.equal(seats.length,pattern.startsWith('rows-')?20:30);assert.equal(new Set(seats.map(s=>s.id)).size,seats.length);assert.deepEqual(seats,createSeatLayout(73,pattern));for(const s of seats){const across=pattern==='quads'&&((s.id>=8&&s.id<12)||(s.id>=20&&s.id<28));assert.ok((across?[Math.PI/2,3*Math.PI/2]:[0,Math.PI]).includes(s.yaw));assert.equal(blocked(s.x,s.z,.23,ctx),false);assert.ok(Math.abs(Math.hypot(s.x-s.deskX,s.z-s.deskZ)-(pattern==='pairs'?.744:.78))<1e-9);}for(let i=0;i<ctx.desks.length;i++)for(let j=i+1;j<ctx.desks.length;j++){const a=ctx.desks[i],b=ctx.desks[j];assert.ok(a.maxX<=b.minX||a.minX>=b.maxX||a.maxZ<=b.minZ||a.minZ>=b.maxZ,'tables must not overlap');}}
 assert.notDeepEqual(createSeatLayout(0),createSeatLayout(1));assert.notDeepEqual(createSeatLayout(0),createSeatLayout(4));
});

test('actual shipped desk meshes do not intersect in single, pair, square or mixed layouts',async()=>{
 const T=await import('../dist/vendor/three.module.js'),{loadGeometry}=await import('./gltf-geometry.mjs'),{scene}=await loadGeometry('desk-v2.glb'),body=scene.getObjectByName('DeskBody');assert.ok(body);body.updateMatrixWorld(true);
 const original=new T.Box3().setFromObject(body,true),size=original.getSize(new T.Vector3());assert.ok(size.z>.84,'test must measure the actual imported .8486m deep desktop');
 const overlap=(a,b)=>Math.min(a.max.x,b.max.x)-Math.max(a.min.x,b.min.x)>1e-6&&Math.min(a.max.z,b.max.z)-Math.max(a.min.z,b.min.z)>1e-6;
 for(const seed of[7,73,91])for(const pattern of [...LAYOUT_PATTERNS,'facing-aisle']){const boxes=createSeatLayout(seed,pattern).map(s=>original.clone().applyMatrix4(new T.Matrix4().makeRotationY(s.yaw)).translate(new T.Vector3(s.deskX,0,s.deskZ)));for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)assert.equal(overlap(boxes[i],boxes[j]),false,`${pattern}/${seed}: imported tables ${i} and ${j} intersect`);}
});

test('multiple room layout and door contexts cannot mutate each other or the default seats',()=>{
 const baseline=JSON.stringify(SEATS),a=createLayoutContext(createSeatLayout(0)),b=createLayoutContext(createSeatLayout(2));const route=walkRoute(LIFT,TEACHER_SPAWN,.23,b);updateLayoutDoors(a,{officeLocked:true,rearDoorClosed:true});assert.deepEqual(walkRoute(LIFT,TEACHER_SPAWN,.23,b),route);assert.equal(JSON.stringify(SEATS),baseline);assert.notStrictEqual(a.routeGrids,b.routeGrids);assert.notStrictEqual(a.walkSolids,b.walkSolids);
});

test('every seat in every layout can reach the front and rear of class and the detention posts',()=>{
 for(const pattern of LAYOUT_PATTERNS){const seats=createSeatLayout(73,pattern),ctx=createLayoutContext(seats);for(const radius of [.20,.23])for(const seat of seats){validRoute(seat,{x:6.8,z:DOORS[0].center},radius,ctx);for(const post of DETENTION)validRoute(seat,postApproach(post,ctx.map),radius,ctx);}}
});

test('both classroom door apertures open onto the long corridor, while partition and leaves are solid',()=>{
 const ctx=createLayoutContext(SEATS),stopped=moveInRoom({x:6.7,z:0},2,0,.23,ctx);assert.ok(stopped.x<=CLASSROOM.maxX-.23+1e-8);
 for(const d of DOORS){const crossed=moveInRoom({x:6.7,z:d.center},2.8,0,.23,ctx);assert.ok(crossed.x>9.2);assert.equal(clearWallSegment({x:6.7,z:d.center},{x:9.2,z:d.center},ctx),true);}
 for(const leaf of DOOR_LEAVES){const x=(leaf.minX+leaf.maxX)/2,stopped=moveInRoom({x,z:leaf.minZ-.6},0,1.2,.2,ctx);assert.ok(stopped.z<=leaf.minZ-.2+1e-8);}
});

test('closed office door prevents preparation-phase escape, then clears navigation when opened',()=>{
 const ctx=createLayoutContext(SEATS,{officeLocked:true}),inside={x:OFFICE.doorX,z:OFFICE.doorZ-1.1},outside={x:OFFICE.doorX,z:OFFICE.doorZ+.9};assert.equal(clearWallSegment(inside,outside,ctx),false);assert.deepEqual(walkRoute(inside,outside,.23,ctx),[]);assert.ok(moveInRoom(inside,0,3,.23,ctx).z<=OFFICE.doorZ-.23);updateLayoutDoors(ctx,{officeLocked:false});validRoute(inside,outside,.23,ctx);assert.ok(moveInRoom(inside,0,3,.23,ctx).z>outside.z);
});

test('rear door closes the local opening but leaves the front door available',()=>{
 const ctx=createLayoutContext(SEATS),rear=DOORS[0],front=DOORS[1],a={x:6.8,z:rear.center},b={x:9.2,z:rear.center};assert.equal(clearWallSegment(a,b,ctx),true);updateLayoutDoors(ctx,{rearDoorClosed:true});assert.equal(clearWallSegment(a,b,ctx),false);assert.ok(moveInRoom(a,2.4,0,.2,ctx).x<7.1);validRoute(a,b,.2,ctx);assert.equal(clearWallSegment({x:6.8,z:front.center},{x:9.2,z:front.center},ctx),true);
});

test('office, both classroom entrances and elevator form one continuous walkable school',()=>{
 const ctx=createLayoutContext(SEATS);for(const end of [TEACHER_SPAWN,OFFICE_CHAIR,...DOORS.map(d=>({x:6.8,z:d.center})),SEATS[9]])validRoute(LIFT,end,.23,ctx);assert.equal(blocked(OFFICE.minX-.3,TEACHER_SPAWN.z,.2,ctx),true);assert.equal(blocked(TEACHER_SPAWN.x,TEACHER_SPAWN.z,.2,ctx),false);assert.equal(blocked(0,-12,.2,ctx),true);assert.equal(blocked(LIFT.x,LIFT.z,.2,ctx),false);assert.equal(blocked(TEACHER_SPAWN.x,TEACHER_SPAWN.z,.6,ctx),false);
});

test('cached navigation preserves caller endpoints and cannot be corrupted by consuming a route',()=>{
 const ctx=createLayoutContext(SEATS),end={...SEATS[9]},expected=walkRoute(TEACHER_SPAWN,end,.23,ctx);assert.ok(expected.length>2);const consumed=walkRoute(TEACHER_SPAWN,end,.23,ctx);consumed[0].x=1000;consumed[1].z=-1000;consumed.at(-1).id=-1;consumed.splice(2,5);assert.deepEqual(walkRoute(TEACHER_SPAWN,end,.23,ctx),expected);assert.deepEqual(end,{...SEATS[9]});
});

test('different actor radii never reuse narrower doorway clearance',()=>{
 const ctx=createLayoutContext([]),a={x:6,z:4.8},b={x:9.2,z:4.8};for(const radius of[.2,.81,.23,.81,.2]){assert.equal(blocked(a.x,a.z,radius,ctx),false);assert.equal(blocked(b.x,b.z,radius,ctx),false);const path=walkRoute(a,b,radius,ctx);if(radius===.81)assert.deepEqual(path,[]);else assert.ok(path.length);}
});

test('small actors cannot route through a thin open door leaf',()=>{
 const ctx=createLayoutContext(SEATS);for(const leaf of DOOR_LEAVES){const x=(leaf.minX+leaf.maxX)/2;validRoute({x,z:leaf.minZ-.20},{x,z:leaf.maxZ+.20},.02,ctx);}
});

test('chalk geometry follows the enlarged partitions, open door headers, lectern and per-room closed doors',()=>{
 const ctx=createLayoutContext(SEATS),a={x:6.7,y:1.4,z:0},b={x:9.3,y:1.4,z:0};assert.equal(chalkHit(a,b,[],[],'classroom',ctx).kind,'wall');for(const door of DOORS){const student={id:1,x:9.1,z:door.center,seated:false};assert.equal(chalkHit({...a,z:door.center},{...b,z:door.center},[student],[],'classroom',ctx).kind,'student');assert.equal(chalkHit({...a,y:3.4,z:door.center},{...b,y:3.4,z:door.center},[],[],'classroom',ctx).kind,'wall');}updateLayoutDoors(ctx,{rearDoorClosed:true});assert.equal(chalkHit({...a,z:DOORS[0].center},{...b,z:DOORS[0].center},[],[],'classroom',ctx).kind,'wall');
});

test('school maps preserve corridor/office roofs and give the outdoor playground open sky',()=>{
 assert.deepEqual(CAMPUS_MAPS,['playground','classroom','night','tiered','computer','toilet','hotpot','dorm','cafeteria','exam','cleanup','bus','pool']);for(const map of CAMPUS_MAPS.filter(m=>m!=='bus')){const expected=map==='dorm'?DORM_BOUNDS.height:teachingRoomHeight(map);for(const [x,z,height]of[[map==='dorm'?4.1:0,0,expected],[9.2,0,CEILING_HEIGHT],[TEACHER_SPAWN.x,TEACHER_SPAWN.z,OFFICE.height]]){const roof=ceilingVolumes(map).find(v=>x>=v.minX&&x<=v.maxX&&z>=v.minZ&&z<=v.maxZ&&v.minY===height);assert.equal(Boolean(roof),map!=='playground'||x!==0);if(roof)assert.ok(enclosureVolumes(map).includes(roof));}}
});

test('each floor variant supports a whole table and chair on the same local elevation',()=>{
 for(const map of ['classroom','night','tiered','computer','hotpot']){assert.equal(floorTiles(map).length>0,mapKind(map)==='tiered');for(const pattern of LAYOUT_PATTERNS)for(const seat of createSeatLayout(73,pattern,map)){const h=floorHeight(seat.x,seat.z,map,0,seat);assert.equal(floorHeight(seat.deskX,seat.deskZ,map,0,seat),h);if(mapKind(map)!=='tiered')assert.equal(h,0);}assert.equal(floorHeight(boardForMap(map).x,boardForMap(map).z,map),.16);}
 const carrier={x:BOARD.x,z:BOARD.z},actor={x:0,z:3,captivity:'carried'};assert.equal(actorFloorHeight(actor,'classroom',carrier),.16);actor.captivity='free';assert.equal(actorFloorHeight(actor,'classroom',carrier),0);
});

test('throws collide with each room layout and update when that room closes a door',()=>{
 const ctx=createLayoutContext(createSeatLayout(2)),d=DOORS[0];for(const closed of[false,true]){updateLayoutDoors(ctx,{rearDoorClosed:closed});const p=createSmokeProjectile({id:0,x:6.75,z:d.center,yaw:Math.PI/2,pitch:0},1,0,'classroom',ctx);for(let i=0;i<24;i++)stepSmokeProjectile(p,1/120,ctx);assert.ok(closed?p.x<7.2:p.x>7.4);}
 const seat=ctx.seats[0],p=createSmokeProjectile({id:0,x:seat.x,z:seat.z,yaw:seat.yaw,pitch:0,seated:true},2,0,'tiered',ctx);for(let i=0;i<240;i++){stepSmokeProjectile(p,1/120,ctx);assert.ok(p.y>=floorHeight(p.x,p.z,'tiered')+.07499);}assert.ok(p.bounces>0);
});

test('rendered walls, floors, open floor controls and interactive furniture agree with collision coordinates',async()=>{
 const T=await import('../dist/vendor/three.module.js'),{buildReferenceCampus}=await import('../dist/reference-campus.js'),scene=new T.Scene(),room=new T.Group();scene.add(room);const assets=new Set(),materials=new Set();
 const mat=(color,o={})=>{const m=new T.MeshStandardMaterial({color,...o});materials.add(m);return m;},mesh=(g,m,p,s=[1,1,1],r=null,parent=room)=>{const o=new T.Mesh(g,m);o.position.set(...p);o.scale.set(...s);if(r)o.rotation.set(...r);parent.add(o);return o;},box=(m,p,s,r=null,parent=room)=>mesh(new T.BoxGeometry(...s),m,p,[1,1,1],r,parent),rounded=(m,p,s,rad,r=null,parent=room)=>box(m,p,s,r,parent),cylinder=(m,p,s,r=null,parent=room)=>mesh(new T.CylinderGeometry(s[0],s[2],s[1],8),m,p,[1,1,1],r,parent),texture=()=>new T.Texture(),base=mat('#fff'),M=new Proxy({},{get:()=>base});
 const campus=buildReferenceCampus({scene,room,M,mat,mesh,box,rounded,cylinder,texture,assets,materials,floorMat:base});campus.enclosure.visible=true;campus.attachUpperArchitecture();scene.updateMatrixWorld(true);
 const hit=(p,d,filter=o=>!o.material.transparent)=>new T.Raycaster(new T.Vector3(...p),new T.Vector3(...d),0,3).intersectObject(scene,true).find(h=>h.object.material&&filter(h.object));
 for(const z of[-9.9,-8.1,-7.4,0,3.2,11.7])assert.ok(Math.abs(hit([10,3.25,z],[1,0,0]).point.x-CORRIDOR.maxX)<.12,`outer wall hole at ${z}`);
 assert.ok(Math.abs(hit([8,1.52,START_BELL_POSITION.z],[-1,0,0]).point.x-7.40)<1e-5);assert.ok(hit([8,2,-3.81],[-1,0,0],o=>o.name==='pale-blue-interior-pane'&&o.material.transparent&&o.material.opacity===.67));
 const midZ=(ALCOVE_ENTRY.minZ+ALCOVE_ENTRY.maxZ)/2;
 assert.equal(hit([9.5,2,midZ],[-1,0,0]),undefined,'side opening must be clear');
 assert.ok(hit([9.5,ALCOVE_ENTRY.height+.20,midZ],[-1,0,0]),'solid lintel above the new opening');
 assert.ok(hit([8.10,2,CORRIDOR.maxZ-.30],[0,0,1]),'former opening now faces a solid pier');
 const floor=hit([9.2,.8,0],[0,-1,0],o=>o.material===base);assert.ok(Math.abs(floor.point.y)<1e-6);assert.ok(Math.abs(floor.uv.x-floor.point.x/1.6)<1e-6);assert.ok(Math.abs(floor.uv.y-floor.point.z/1.6)<1e-6);
 const planarOverlap=(a,b)=>Math.min(a.max.x,b.max.x)-Math.max(a.min.x,b.min.x)>1e-6&&Math.min(a.max.z,b.max.z)-Math.max(a.min.z,b.min.z)>1e-6;
 for(const [objects,count] of [[scene.getObjectsByProperty('name','campus-continuous-floor'),7],[['classroom','corridor','office'].map(part=>scene.getObjectByName('campus-ceiling-'+part)),3]]){assert.equal(objects.length,count);assert.ok(objects.every(Boolean));const boxes=objects.map(o=>new T.Box3().setFromObject(o,true));for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)assert.equal(planarOverlap(boxes[i],boxes[j]),false,'coplanar school slabs overlap and flicker at the room seam');}
 const floorButtons=campus.liftPanel.children.filter(o=>o.userData.floorMap);
 assert.deepEqual(floorButtons.map(o=>o.userData.floorMap),OPEN_CAMPUS_MAPS);
 assert.deepEqual(floorButtons.map(o=>o.userData.floor),[1,2,3,4,5,6,7,8,9,10,11,0]);
 const [left,right,nextRow]=floorButtons;const ground=floorButtons.find(o=>o.userData.floorMap==='bus');assert.equal(ground.position.y,left.position.y);assert.ok(ground.position.z>left.position.z);assert.ok(floorButtons.some(b=>b.userData.floor===7));assert.ok(left.position.y<nextRow.position.y);assert.equal(left.position.y,right.position.y);assert.ok(left.position.z>right.position.z);
 const t=campus.getTargets();assert.equal(t.doors.length,4);assert.deepEqual([...new Set(t.doors.map(d=>d.id))].sort(),['front','office','rear']);assert.equal(t.officeDesks.length,OFFICE_DESKS.length);assert.equal(t.officeChairs.length,OFFICE_CHAIRS.length);assert.equal(t.lockers.length,1);for(const target of[...t.doors,...t.officeDesks,...t.officeChairs,...t.lockers])target.object.traverse(o=>{if(o.isMesh&&o.userData.campusTarget)assert.equal(o.userData.animated,true);});
 const liftRay=new T.Raycaster(new T.Vector3(LIFT.x,1.6,CORRIDOR.maxZ-.6),new T.Vector3(0,0,1),0,1.4),closed={elevator:{doorClosed:true}},opened={elevator:{doorClosed:false}};
 assert.equal(campus.liftDoors.length,2);assert.equal(liftRay.intersectObjects(campus.liftDoors,true).length,0);
 campus.update(closed,.1);assert.ok(campus.liftDoors[0].userData.openAmount>0&&campus.liftDoors[0].userData.openAmount<1,'door begins sliding rather than snapping');
 for(let i=0;i<4;i++)campus.update(closed,.1);scene.updateMatrixWorld(true);assert.equal(campus.liftDoors[0].userData.openAmount,0);assert.ok(liftRay.intersectObjects(campus.liftDoors,true).length>0,'closed door fills the real doorway');
 for(let i=0;i<4;i++)campus.update(opened,.1);scene.updateMatrixWorld(true);assert.equal(campus.liftDoors[0].userData.openAmount,1);assert.equal(liftRay.intersectObjects(campus.liftDoors,true).length,0);
 for(const door of campus.liftDoors)door.traverse(o=>{if(o.isMesh)assert.equal(o.userData.animated,true,'sliding leaf cannot be baked into static geometry');});
 campus.setDoors({officeLocked:true,rearDoorClosed:true});assert.equal(campus.doors.get('rear').rotation.y,-Math.PI/2);campus.update({officeLocked:true,rearDoorClosed:true},.1);assert.ok(campus.doors.get('rear').rotation.y<0&&campus.doors.get('rear').rotation.y>-Math.PI/2);campus.update({officeLocked:true,rearDoorClosed:true},2);assert.equal(campus.doors.get('rear').rotation.y,0);campus.setOfficeDrawer(true);campus.update({officeDeskOpen:true},1);assert.ok(campus.officeDrawer.position.z<-.4);campus.setMap('tiered8');assert.equal(campus.tiered.visible,true);campus.setMap('computer7');assert.equal(campus.tiered.visible,false);
 scene.traverse(o=>o.geometry?.dispose());for(const m of materials)m.dispose();for(const a of assets)a.dispose?.();
});

test('ordinary pupils face the board with the hall to their right and can walk into the bay left of the lift',()=>{
 for(const map of ['classroom','night']){
  const seats=createSeatLayout(73,'single',map),ctx=createLayoutContext(seats),board=boardForMap(map);
  for(const seat of seats){
   const forward={x:Math.sin(seat.yaw),z:Math.cos(seat.yaw)};
   assert.ok((board.x-seat.x)*forward.x+(board.z-seat.z)*forward.z>0);
   assert.ok(-(CORRIDOR.minX-seat.x)*forward.z>0);
  }
  const mouth=ALCOVE_ENTRY,midZ=(mouth.minZ+mouth.maxZ)/2;
  for(const radius of [.18,.23]){
   let point={x:LIFT.x,z:LIFT.z};
   for(const [x,z] of [[LIFT.x,midZ],[mouth.wallX-.30,midZ]]){
    point=moveInRoom(point,x-point.x,z-point.z,radius,ctx);
    assert.ok(Math.hypot(x-point.x,z-point.z)<.001);
   }
   const stop=moveInRoom(point,-5,0,radius,ctx);
   assert.ok(stop.x>=mouth.stopX+radius-.001&&stop.x<mouth.stopX+radius+.081);
   assert.ok(blocked(mouth.stopX-.1,midZ,radius,ctx));
   assert.ok(moveInRoom(stop,0,-4,radius,ctx).z>=mouth.minZ+radius-.001);
   assert.ok(moveInRoom(stop,0,4,radius,ctx).z<=mouth.maxZ-radius+.001);
   assert.ok(moveInRoom(stop,mouth.wallX-mouth.stopX,0,radius,ctx).x>mouth.wallX);
   assert.ok(blocked(8.10,CORRIDOR.maxZ+.10,radius,ctx),'former end-wall opening is closed');
  }
 }
});

test('the lift recess admits a full step behind the outer lip without changing the inner walls',()=>{
 const {wallX:x,minZ:z,maxZ,rightWidth:w,rightDepth:d,stopX}=ALCOVE_ENTRY;
 assert.equal(w,.80);assert.equal(d,.12);
 assert.ok(Math.abs(maxZ-z-3.84)<1e-6);
 assert.ok(Math.abs(x-stopX-1.25)<1e-6);
 for(const map of CAMPUS_MAPS.filter(m=>!['bus','dorm','playground'].includes(m))){
  const ctx=createLayoutContext(createSeatLayout(73,null,map),{map});
  for(const [id,r,crouched] of [[0,.18,false],[0,.18,true],[-1,.23,false]]){
   // Keep looking into the recess while shuffling sideways, then back
   // out. In the prone pose the shoes reach the lip before the hips.
   const step=(p,dx,dz)=>moveInRoom({...p,id,crouched,yaw:-Math.PI/2},dx,dz,r,ctx);
   const start={x:x+.55,z:z+w+.5};
   const inside=step(start,-1.5,0);
   assert.ok(Math.abs(inside.x-(x-.95))<1e-6,map);
   const tucked=step(inside,0,-.90);
   assert.ok(Math.abs(tucked.z-(z+.40))<1e-6,map);
   assert.ok(!clearWallSegment(tucked,{x:start.x,z:tucked.z},ctx),map);
   const stopped=step(tucked,2,0);
   const reach=crouched?.606:r;
   assert.ok(stopped.x<=x-d-reach+1e-6&&stopped.x>x-d-reach-.081,map);
   assert.ok(step(step(stopped,0,.90),1,0).x>x+r,map);
  }
 }
});

test('the rear group closes the facing aisle, and paired banks keep both walkways open',()=>{
 const seats=createSeatLayout(6,'facing-aisle','classroom'),rear=seats.filter(s=>s.deskZ>4&&Math.abs(s.deskX)<1.5);
 assert.equal(seats.length,28);assert.equal(rear.length,4);
 assert.equal(new Set(rear.map(s=>s.deskX)).size,2);
 assert.equal(new Set(rear.map(s=>s.deskZ)).size,2);
 for(const s of rear)assert.ok(Math.abs(s.deskX)<1&&Math.abs(s.z-5.25)>Math.abs(s.deskZ-5.25));
 const endRow=seats.filter(s=>s.deskZ>4);
 assert.equal(endRow.length,12);
 assert.deepEqual(endRow.filter(s=>Math.abs(s.deskX)<1.5),rear);
 for(const s of endRow){
  assert.ok(Math.abs(s.x-s.deskX)<.001);
  assert.ok(endRow.some(t=>t.id!==s.id&&Math.abs(t.deskX-s.deskX)<.001&&Math.abs(t.deskZ-s.deskZ)>.84&&Math.cos(t.yaw-s.yaw)<-.99));
 }
 for(const s of seats.filter(s=>s.deskZ<=4))assert.ok(Math.abs(s.z-s.deskZ)<.001);
 for(const map of ['classroom','cleanup']){
  const banks=createSeatLayout(73,'pairs',map);
  assert.equal(banks.length,30);
  for(let i=0;i<5;i++){
   const bank=banks.filter(s=>s.row===i);
   const row=bank.map(s=>s.deskX).sort((a,b)=>a-b);
   assert.equal(row.length,6);
   const first=map==='classroom'&&i===4;
   const [left,second,near,far,fifth,right]=bank.map(s=>s.deskZ);
   assert.equal(left,second);assert.equal(fifth,right);assert.equal(left,right);
   assert.equal(near,far);
   assert.ok(Math.abs(left-near-(map==='classroom'?[0,.12,.46,1.14,1.29][i]:0))<1e-8);
   for(let i=1;i<6;i++){
    const span=row[i]-row[i-1];
    if(i%2===0)assert.ok(span>2);
    else if(i===3&&first)assert.ok(Math.abs(span-1.92)<1e-6,'clear route to the lectern');
    else assert.ok(Math.abs(span-(map==='classroom'?1.208:1.25))<.001);
   }
  }
 }
});
test('the back two posts are accessible on the highest landing of the tiered room',()=>{
 const ctx=createLayoutContext(createSeatLayout(73,null,'tiered'));
 const rear=detentionForMap('tiered').filter(p=>p.z>7);
 assert.equal(rear.length,2);
 for(const p of rear){
  const dest=postApproach(p,'tiered');
  assert.ok(dest.z<p.z&&floorHeight(p.x,p.z,'tiered')>1);
  assert.equal(floorHeight(dest.x,dest.z,'tiered'),floorHeight(p.x,p.z,'tiered'));
  validRoute({x:6.75,z:-8},dest,.23,ctx);
 }
});
test('all twenty serving places face the board and leave the four L counters accessible',async()=>{
 const {SERVING_BELTS,SERVING_SOLIDS}=await import('../dist/upper-floors85.js');
 const seats=createSeatLayout(73,null,'cafeteria'),ctx=createLayoutContext(seats);
 assert.equal(boardForMap('classroom').z,boardForMap('cafeteria').z);
 assert.equal(seats.length,20);
 assert.equal(SERVING_SOLIDS.length,8);
 for(const s of seats){
  const belt=SERVING_BELTS[Math.floor(s.col/2)];
  assert.ok(s.z>s.deskZ&&s.yaw===Math.PI);
  assert.ok(belt.runs.some(({long})=>s.deskZ-.425>long.minZ&&s.deskZ+.425<long.maxZ));
  const gap=Math.abs(s.deskX-belt.x)-belt.width/2-.60;
  assert.ok(gap>=0&&gap<.04);
  for(const solid of SERVING_SOLIDS)for(const d of [ctx.desks[s.id],ctx.chairBacks[s.id]]){
   assert.ok(d.maxX<=solid.minX||d.minX>=solid.maxX||d.maxZ<=solid.minZ||d.minZ>=solid.maxZ,'counter overlaps seat '+s.id);
  }
  const exit=chairExit(s,.23,ctx);assert.ok(exit,'no way to stand at seat '+s.id);
  validRoute({x:0,z:-7},exit,.23,ctx);
 }
});

test('a teacher can cross the food hall both ways and walk its three aisles end to end',async()=>{
 const {SERVING_BELTS,SERVING_AISLE}=await import('../dist/upper-floors85.js');
 const ctx=createLayoutContext(createSeatLayout(73,null,'cafeteria'));
 const z=(SERVING_AISLE.minZ+SERVING_AISLE.maxZ)/2;
 const routes=[[{x:-5.91,z},{x:6.09,z}],...[-5.91,0,6.09].map(x=>[{x,z:-7},{x,z:8}])];
 for(const [a,b] of routes)for(const [start,end] of [[a,b],[b,a]]){
  const moved=moveInRoom(start,end.x-start.x,end.z-start.z,.24,ctx);
  assert.ok(Math.hypot(moved.x-end.x,moved.z-end.z)<1e-6,'aisle obstructed '+JSON.stringify(start));
 }
 for(const belt of SERVING_BELTS)for(const run of belt.runs){
  const x=(run.arm.minX+run.arm.maxX)/2,z=run.path[1].z;
  assert.ok(blocked(x,z,.23,ctx),'return arm must collide');
  assert.ok(blocked(belt.x,z,.23,ctx),'elbow must collide');
  assert.ok(!blocked(0,z,.23,ctx),'central access must stay open');
 }
});
test('all four running lanes stay clear past the gate and lift alcove',async()=>{
 const {track,entrance}= (await import('../dist/playground-layout70.js')).PLAYGROUND_LAYOUT;
 const ctx=createLayoutContext(createSeatLayout(73,null,'playground'));
 assert.equal(track.laneCount,4);
 for(let i=0;i<track.laneCount;i++){
  const x=track.cx+track.innerRadius+(i+.5)*track.laneWidth;
  for(const sign of [-1,1]){
   const start={x,z:entrance.z+3-sign*5};
   const end=moveInRoom(start,0,sign*10,.23,ctx);
   assert.ok(Math.abs(end.x-x)<.001&&Math.abs(end.z-start.z-sign*10)<.001);
  }
 }
});

test('successive rounds choose distinct usable arrangements and replay the same seats on every peer',()=>{
 for(const [map,count] of Object.entries({classroom:4,night:4,tiered:3,computer:3,hotpot:2,toilet:3,exam:4})){
  const patterns=new Set();let last;
  for(let i=0;i<2*count;i++){
   const seed=73+i,seats=createSeatLayout(seed,null,map);
   assert.deepEqual(seats,createSeatLayout(seed,null,map));
   assert.notEqual(seats[0].pattern,last,map);
   last=seats[0].pattern;patterns.add(last);
  }
  assert.equal(patterns.size,count,map);
 }
});
test('computer workstations have clear approaches, drawers in front and solid ends below the dividers',()=>{
 for(const seed of [73,74,75]){
  const seats=createSeatLayout(seed,null,'computer'),ctx=createLayoutContext(seats);
  assert.equal(seats.length,30);
  for(const s of seats){
   assert.ok(Math.abs((s.deskX-s.x)*Math.sin(s.yaw)+(s.deskZ-s.z)*Math.cos(s.yaw)-.78)<1e-6);
   validRoute({x:6.74,z:-8},{x:s.x,z:s.z},.20,ctx);
   const end=ctx.furnitureVolumes.find(v=>v.id==='lab-divider-'+s.id+'-1-base');
   assert.ok(end.minY<.05&&end.maxY>.80&&ctx.walkSolids.includes(end));
   const a=ctx.desks[s.id];
   const sideOn=Math.abs(Math.sin(s.yaw))>.5;
   const depth=sideOn?a.maxX-a.minX:a.maxZ-a.minZ;
   assert.ok(Math.abs(depth-.80)<1e-6,'the lab footprint must end at the actual 80 cm desktop edge');
   for(const b of ctx.desks.slice(s.id+1)){
    assert.ok(a.minX>=b.maxX||a.maxX<=b.minX||a.minZ>=b.maxZ||a.maxZ<=b.minZ,'workstation footprint overlap');
   }
  }
 }
});
test('each dorm room has a route past its table to every bed and to the end window',()=>{
 const seats=createSeatLayout(73,null,'dorm'),ctx=createLayoutContext(seats,{dormDoors:{1:1,2:1,3:1,4:1}});
 const hall={x:9.92,z:-.55};
 for(const s of seats.filter(s=>!s.level))validRoute(hall,{x:s.exitX,z:s.exitZ},.18,ctx);
 const posts=detentionForMap('dorm');
 assert.equal(posts.filter(p=>p.x<7||p.x>13).length,4);
 for(const p of posts)validRoute(hall,postApproach(p,'dorm'),.23,ctx);
});

test('the central classroom aisle is centred on the rear table and both post approaches stay accessible',async()=>{
 // Check the student roster before teacher practice randomly assigns opponents.
 const {ClassroomRound}=await import('../dist/classroom-rules.js');
 for(const seed of [2,74,78]){
  const round=new ClassroomRound({map:'classroom',seed});
  round.start();
  const {seats,students}=round;
  assert.equal(seats[0].pattern,'facing-aisle');
  assert.deepEqual(seats.map(s=>s.id),Array.from({length:28},(_,i)=>i));
  const homes=new Set(students.map(s=>s.homeSeatId));
  assert.equal(homes.size,students.length);
  for(const s of seats.slice(24))assert.ok(homes.has(s.id));
  for(const pupil of students.filter(s=>s.isPlayer||s.isTeammate)){
   assert.equal(pupil.homeSeatId,Math.floor(pupil.id*seats.length/students.length));
  }
  const mid=seats.slice(24).reduce((sum,s)=>sum+s.deskX,0)/4;
  for(const row of [0,8,16]){
   const occupied=seats.slice(row,row+8).filter(s=>homes.has(s.id));
   const count=side=>occupied.filter(s=>Math.sign(s.x-mid)===side).length;
   assert.equal(count(1),row===16?2:3);
   assert.equal(count(-1),count(1));
  }
  for(const s of seats.slice(0,24)){
   assert.ok(seats.some(t=>Math.abs(t.deskX+s.deskX-2*mid)<1e-6&&t.deskZ===s.deskZ));
   const fromAisle=Math.abs(s.x-mid);
   if(s.id<8)assert.ok(fromAisle>1.4);
   else{
    const centres=s.id<16?[1.338,3.682]:[1.400,3.744];
    assert.ok(centres.some(expected=>Math.abs(fromAisle-expected)<1e-6));
   }
  }
  const ctx=createLayoutContext(seats);
  for(const post of DETENTION.slice(-2)){
   assert.equal(post.height,2.34);
   assert.ok(blocked(post.x,post.z,.20,ctx));
   validRoute({x:mid,z:-2},postApproach(post,'classroom'),.23,ctx);
  }
 }
});

test('daytime classroom banks clear both perimeter paths and keep the stage in reach',()=>{
 const mid=(CLASSROOM.minX+CLASSROOM.maxX)/2;
 for(const pattern of ['pairs','mixed','quads','facing-aisle']){
  for(const seed of [2,11,73,91]){
   const seats=createSeatLayout(seed,pattern,'classroom'),ctx=createLayoutContext(seats);
   const end=Math.max(...ctx.desks.map(d=>d.maxZ)),front=Math.min(...ctx.desks.map(d=>d.minZ));
   assert.ok(end<6.12&&front< -4.69,pattern+' spans room without sealing the rear');
   for(const d of ctx.desks)assert.ok(d.minX>CLASSROOM.minX+1.08&&d.maxX<CLASSROOM.maxX-1.08);
   if(pattern==='facing-aisle'){
    const middle=seats.slice(8,16),near=seats.slice(16,24);
    const meanZ=row=>row.reduce((z,s)=>z+s.deskZ,0)/row.length;
    const gaps=[meanZ(middle)-meanZ(near),meanZ(seats.slice(24))-meanZ(middle)];
    assert.ok(Math.abs(gaps[0]-gaps[1])<.3);
    for(let z=-6;z<3;z+=.15)for(const offset of [-.65,0,.65])assert.ok(!blocked(mid+offset,z,.23,ctx));
   }
  }
 }
});

test('cross-facing seats let pupils stand, approach both rows and pass the chair backs',()=>{
 const seats=createSeatLayout(106,'facing-aisle','classroom'),ctx=createLayoutContext(seats);
 const mid=(CLASSROOM.minX+CLASSROOM.maxX)/2;
 for(const seat of seats){
  const exit=chairExit(seat,.23,ctx);
  assert.ok(exit&&!blocked(exit.x,exit.z,.23,ctx),'no safe exit at '+seat.id);
  assert.ok(Math.abs(Math.hypot(seat.x-seat.deskX,seat.z-seat.deskZ)-.744)<1e-6);
  validRoute({x:mid,z:-5.2},exit,.23,ctx);
 }
 // Walking collision permits passing under backrests. Also check actual
 // physical clearance between opposite steel loops for two-way traffic.
 for(const row of [8,16]){
  const backs=ctx.chairBacks.slice(row,row+8);
  const right=Math.min(...backs.filter(b=>b.minX>mid).map(b=>b.minX));
  const left=Math.max(...backs.filter(b=>b.maxX<mid).map(b=>b.maxX));
  const clearWidth=right-left;
  assert.ok(Number.isFinite(clearWidth));
  assert.ok(Math.abs(clearWidth-(row===8?1.912:2.036))<1e-6);
  // Two players can walk abreast without touching even the rendered backs.
  for(const x of [mid-.55,mid+.55])assert.ok(x-.23>left&&x+.23<right);
  assert.ok(Math.abs((right+left)/2-mid)<.001);
 }
});
