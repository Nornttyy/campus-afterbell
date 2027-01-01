import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {toiletCrossing,stallFrontZ,plungerHome,toiletPlan,stallPoint,TOILET_CABINET,toiletCabinetDoorSolids} from '../dist/toilet-layout70.js';
import {BUS,BUS_RESTROOM,coachDoorSolids} from '../dist/bus-layout86.js';
import {createToiletRoom} from '../dist/toilet-room70.js';
import {instanceRigidProps} from '../dist/rigid-instances.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';
import {createSeatLayout,createLayoutContext,clearWallSegment,blocked,floorHeight} from '../dist/classroom-layout.js';
import {advanceLoose,spawnLoose,GROUND_ITEM_SCALE} from '../dist/field-items116.js';
import {ClassroomRound,canSee} from '../dist/classroom-rules.js';

test('each layout uses the same anchors for seats, exit and cabinet on server and client',()=>{
 for(const seed of [73,74,75]){
  const plan=toiletPlan(seed),seats=createSeatLayout(seed,null,'toilet'),ctx=createLayoutContext(seats);
  const helpers=hotpotHelpers(new T.Group()),room=createToiletRoom({...helpers,layoutSeats:seats});
  assert.equal(room.pattern,plan.pattern);
  for(const seat of seats){
   const anchor=room.seats.get(seat.id).seatTarget.getWorldPosition(new T.Vector3());
   assert.ok(Math.hypot(anchor.x-seat.x,anchor.z-seat.z)<.00001);
   const front=stallPoint(seat,0,.8);assert.ok(!blocked(front.x,front.z,.18,ctx));
   if(!plan.stalls[seat.id].shared)continue;
   const {groupSize:width,groupStart:start}=plan.stalls[seat.id];
   assert.equal(seats[start].row,seats[start+width-1].row);
   assert.ok(seat.id>=start&&seat.id<start+width);
   for(const other of seats.slice(start,start+width))assert.ok(clearWallSegment(seat,other,ctx),'students in the same enclosure have an uninterrupted view');
  }
  room.dispose();helpers.dispose();
 }
});
test('the interior of every cubicle shows a centred notice, with occupancy only on the aisle face',()=>{
 const helpers=hotpotHelpers(new T.Group()),room=createToiletRoom(helpers);
 for(const [id,door] of room.doors){
  const plaques=door.hinge.children.filter(o=>o.name.startsWith('toilet-occupancy-'));
  assert.equal(plaques.length,1);const outside=toiletPlan(73).stalls[id].hingeAtEnd?-1:1;
  assert.ok(outside*plaques[0].position.z>0&&outside*Math.cos(plaques[0].rotation.y)>0);assert.equal(plaques[0].material.side,T.FrontSide);
  const poster=door.hinge.getObjectByName('toilet-notice-'+id);
  assert.ok(outside*poster.position.z<0&&outside*Math.cos(poster.rotation.y)<0);
  const fraction=poster.geometry.parameters.width/door.panel.scale.x;
  assert.ok(fraction>.48&&fraction<.6&&poster.geometry.parameters.height>.85);
  assert.ok(Math.abs(poster.position.x-door.panel.position.x)<.02);
 }
 room.dispose();helpers.dispose();
});
test('a centred stack stays up; an offset stack tips under the combined load',()=>{
 function stack(shift){
  const r=new ClassroomRound({map:'playground'});r.start();const items=[];
  for(let i=0;i<5;i++){
   const body=spawnLoose(r,r.player,'lunch');
   Object.assign(body,{x:i*shift,y:1.5,z:0,yaw:0,vx:0,vy:0,vz:0});items.push(body);
   for(let f=0;f<160;f++)advanceLoose(r,1/60);
  }
  return items;
 }
 const centred=stack(0);
 for(let i=1;i<centred.length;i++)assert.ok(Math.abs(centred[i].y-centred[i-1].y-.054*GROUND_ITEM_SCALE)<.005);
 const offset=stack(.145);
 assert.ok(offset.some((body,i)=>Math.abs(body.x-i*.145)>.025),'at least one offset box must tip sideways');
 assert.ok(Math.max(...offset.map(body=>body.y))<centred[4].y-.04);
});

test('both shelves close and raised cupboard doors remain concealed by the pier in every washroom',()=>{
 for(const plan of [...[73,74,75].map(toiletPlan),BUS_RESTROOM]){
  const helpers=hotpotHelpers(new T.Group()),room=createToiletRoom({...helpers,plan});
  const deck=plan===BUS_RESTROOM?BUS.low:0;
  room.group.position.y=deck;
  try{
   for(const stall of plan.stalls){
    const cab=room.cabinets.get(stall.id),pier=plan.solids.find(s=>s.id==='toilet-pier-0-'+stall.id);
    room.group.updateMatrixWorld(true);
    const shell=new T.Box3().setFromObject(cab.group).expandByScalar(1e-7),spec=plan.cabinet;
    const coach=plan===BUS_RESTROOM;
    assert.ok(shell.max.y<pier.maxY+deck);
    const firstShelf=cab.foodAnchors[0].getWorldPosition(new T.Vector3());
    const nextShelf=cab.foodAnchors[1].getWorldPosition(new T.Vector3());
    if(coach){
     assert.equal(spec.height,.94);assert.equal(spec.bottom,.46);assert.equal(spec.travel,.45);
    }else{
     assert.ok(Math.abs(shell.max.y-.91)<1e-6,'the fixed case ends immediately above the top bay');
     assert.ok(Math.abs(firstShelf.y-.362)<1e-6&&Math.abs(nextShelf.y-.636)<1e-6);
     for(const [i,anchor] of [firstShelf,nextShelf].entries()){
      const board=plan.solids.find(v=>v.id==='toilet-cabinet-shelf-'+i+'-'+stall.id);
      assert.ok(Math.abs(board.maxY-anchor.y)<1e-6);
      assert.ok(anchor.x>board.minX&&anchor.x<board.maxX&&anchor.z>board.minZ&&anchor.z<board.maxZ);
     }
     assert.ok(!plan.solids.some(v=>v.id==='toilet-cabinet-slide-back-'+stall.id));
    }
    const side=cab.door.rotation.y;
    for(const amount of [0,.25,.5,.75,1,0]){
     room.update({toiletCabinets:{[stall.id]:{openness:amount}}});room.group.updateMatrixWorld(true);
     const panel=new T.Box3().setFromObject(cab.panel),assembly=new T.Box3().setFromObject(cab.door);
     if(coach)assert.ok(shell.containsBox(assembly),'coach retains its enclosed mechanism');
     else{
      assert.ok(assembly.max.y<=1.5&&assembly.max.y<pier.maxY,'the raised pull and leaf stay below the partition');
      for(const axis of ['x','z'])assert.ok(shell.min[axis]<=assembly.min[axis]&&shell.max[axis]>=assembly.max[axis]);
      assert.ok(panel.min.y<=shell.max.y-spec.shelfThickness+1e-6,'lower edge stays engaged in guides');
      if(amount===1)assert.ok(Math.abs(panel.min.y-(shell.max.y-spec.shelfThickness))<1e-6);
     }
     assert.ok(Math.abs(panel.min.y-(spec.bottom+deck+amount*spec.travel))<1e-6);
     assert.deepEqual(cab.door.rotation.toArray().slice(0,3),[0,side,0]);
     const solid=deck?coachDoorSolids({toiletCabinets:{[stall.id]:amount}}).find(v=>v.id==='toilet-cabinet-door-'+stall.id):toiletCabinetDoorSolids(stall,amount)[0];
     if(amount>0&&amount<1){assert.equal(solid,undefined);continue;}
     for(const axis of ['x','y','z'])for(const end of ['min','max'])
      assert.ok(Math.abs(panel[end][axis]-solid[end+axis.toUpperCase()])<1e-6);
     if(amount===0)assert.ok(panel.min.y<firstShelf.y&&panel.max.y>nextShelf.y+.15);
     else assert.ok(panel.min.y>nextShelf.y+.15,'the open leaf clears both snack shelves');
    }
   }
  }finally{room.dispose();helpers.dispose();}
 }
});

test('arrival closes only the occupied stall and the door remains manually operable',()=>{
 for(const seed of [73,74,75]){
  const r=new ClassroomRound({map:'toilet',seed});r.start({gathering:true});r.startBell();
  const stalls=toiletPlan(seed).stalls,seen=new Set(),opened=new Set();
  for(let frame=0;frame<900;frame++){
   r.step(1/30);
   for(const a of r.students)if(a._enteringStall!=null&&r.toiletDoors[a._enteringStall]>.90&&!a.seated)opened.add(a.id);
   for(const a of r.students.filter(a=>!a.isPlayer&&a.seated&&!seen.has(a.id))){
    assert.ok(opened.has(a.id));seen.add(a.id);assert.equal(r._toiletDoorTargets[a.seatId],false);
   }
  }
  assert.equal(seen.size,r.students.filter(a=>!a.isPlayer).length);
  r.step(1);
  for(const a of r.students.filter(a=>seen.has(a.id)))assert.equal(r.toiletDoors[a.seatId],0);
  const a=r.students.find(a=>seen.has(a.id)),stall=stalls[a.seatId];
  {
   Object.assign(r.player,stallPoint(stall,.59,1.59),{seated:false,seatId:null});
   assert.equal(r.toggleToiletDoor(a.seatId),true);r.step(1);assert.ok(r.toiletDoors[a.seatId]>.99);
  }
 }
});

test('the cabinet backs onto the fixed pier on the right of each seated pupil',()=>{
 for(const seed of [73,74,75]){
  const plan=toiletPlan(seed);
  assert.deepEqual([0,1,2,3].map(row=>plan.stalls.filter(s=>s.row===row).length),[7,7,7,7]);
  for(const stall of plan.stalls){
   const seat=plan.seats[stall.id],cab=TOILET_CABINET;
   assert.ok((seat.cabinetX-seat.x)*Math.cos(seat.yaw)-(seat.cabinetZ-seat.z)*Math.sin(seat.yaw)<0);
   const pier=plan.solids.find(v=>v.id==='toilet-pier-0-'+stall.id);
   for(const side of [-1,1]){
    const edge=stallPoint(stall,cab.x+side*cab.width/2,cab.z+cab.depth/2);
    assert.ok(edge.x>=pier.minX-1e-8&&edge.x<=pier.maxX+1e-8&&edge.z>=pier.minZ-1e-8&&edge.z<=pier.maxZ+1e-8);
   }
   assert.ok(cab.bottom>=pier.minY&&cab.bottom+cab.height<=pier.maxY);
  }
 }
});

test('all 28 places have separate doors and each section of the central island has a shared opaque spine',()=>{
 for(const seed of [73,74,75]){
  const plan=toiletPlan(seed),r=new ClassroomRound({map:'toilet',seed});r.start();
  assert.equal(plan.solids.filter(p=>p.id.startsWith('toilet-rear-')).length,seed===74?5:4);
  assert.equal(r.groundItems.size,28);
  for(const s of plan.stalls){
   const seat=plan.seats[s.id],next=plan.stalls[s.id+1];
   if(next?.row===s.row)assert.equal(clearWallSegment(seat,plan.seats[next.id],r.layout),!s.lastInGroup);
   if(s.row===1)assert.ok(!clearWallSegment(seat,plan.seats[20-s.col],r.layout));
   Object.assign(r.player,{x:seat.x,z:seat.z,seatId:seat.id,seated:true});
   assert.ok(r.toggleToiletDoor(s.id));
   assert.deepEqual(Object.keys(r._toiletDoorTargets).filter(k=>r._toiletDoorTargets[k]),[String(s.id)]);
   r.toiletDoors[s.id]=1;r._advanceFurniture(0);
   assert.ok(r.toggleToiletDoor(s.id),'close door from seat '+s.id);
   r.toiletDoors[s.id]=0;r._advanceFurniture(0);
  }
 }
});

test('the cross aisle connects both runs, including with every door open',()=>{
 for(const seed of [73,74,75]){
  const plan=toiletPlan(seed);
  for(const open of [0,1]){
   const ctx=createLayoutContext(plan.seats,{toiletDoors:Object.fromEntries(plan.seats.map(s=>[s.id,open]))});
   const z=(toiletCrossing.minZ+toiletCrossing.maxZ)/2;
   assert.ok(clearWallSegment({x:-3.1,z},{x:3.62,z},ctx));
   for(let x=-3.1;x<=3.62;x+=.04)assert.ok(!blocked(x,z,.23,ctx),seed+' at '+x);
  }
  const pair=plan.stalls.filter(s=>s.yaw===Math.PI);
  assert.equal(pair.length,seed===74?2:0);
  for(const s of pair)assert.ok(plan.seats[s.id].exitZ<s.z);
 }
});

test('a closed door and its fixed return both conceal seated pupils at arm’s length',()=>{
 for(const seed of [73,74,75]){
  const plan=toiletPlan(seed),ctx=createLayoutContext(plan.seats);
  for(const s of plan.stalls){
   const t=plan.seats[s.id],p={...t,seated:true};
   const home=plungerHome(t);
   assert.ok(Math.abs(home.x-t.x)+Math.abs(home.z-t.z)>1.65);
   assert.ok(!blocked(home.x,home.z,.14,ctx));
   for(const u of [-.62,0,.3]){
    const eye={...stallPoint(s,u,stallFrontZ(s)+.24),id:-1,yaw:s.yaw+Math.PI,fov:360};
    assert.equal(canSee(eye,p,[],ctx),false);
    assert.equal(clearWallSegment(eye,p,ctx),false);
   }
  }
 }
});

test('the toilet platform supports players on the landing and front step and blocks the lectern',()=>{
 const walk=createLayoutContext(toiletPlan(73).seats);
 assert.equal(floorHeight(0,-8.35,'toilet'),.16);
 assert.equal(floorHeight(0,-7.61,'toilet'),.08);
 assert.equal(floorHeight(0,-7.22,'toilet'),0);
 assert.ok(blocked(1.25,-8,.18,walk));
});

test('a slow notice image leaves the door visible until all 28 inside prints are ready',t=>{
 const helpers=hotpotHelpers(new T.Group());
 const pending=new Map();
 t.mock.method(T.TextureLoader.prototype,'load',(url,loaded)=>{
  pending.set(url.split('/').pop(),loaded);return new T.Texture();
 });
 const before=['document','Image'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
 const room=(()=>{
  try{
   globalThis.document={};globalThis.Image=class {};
   return createToiletRoom({...helpers,batchHardware:instanceRigidProps});
  }finally{
   for(const [key,desc] of before)if(desc)Object.defineProperty(globalThis,key,desc);else delete globalThis[key];
  }
 })();
 t.after(()=>{room.dispose();helpers.dispose();});
 const leaf=room.doors.get(0),mat=leaf.hinge.getObjectByName('toilet-notice-0').material;
 const batch=room.group.children.find(m=>m.isInstancedMesh&&m.material===mat);
 assert.equal(batch.count,28);
 assert.ok(leaf.panel.material.visible);
 assert.equal(batch.material.visible,false);
 assert.deepEqual([...pending.keys()].sort(),['campus449.webp','toilet-care375.webp','toilet-notice185.webp','toilet-water375.webp']);
 for(const [name,file] of [['toilet-side-print','toilet-care375.webp'],['toilet-cistern-label','toilet-water375.webp']]){
  const print=room.group.getObjectByName(name);
  assert.equal(print.material.visible,false);
  assert.equal(print.material.map.colorSpace,T.SRGBColorSpace);
  pending.get(file)();assert.equal(print.material.visible,true);
  assert.equal(batch.material.visible,false);
 }
 pending.get('toilet-notice185.webp')();
 assert.equal(batch.material.visible,true);
});

test('raised door contacts pivot with each leaf, share one batch, ignore picking and follow personal shadow strength',t=>{
 const helpers=hotpotHelpers(new T.Group());
 const daylight={bind(){},shadowStrength:{value:1}};
 const room=createToiletRoom({...helpers,daylight,batchHardware:instanceRigidProps});
 t.after(()=>{room.dispose();helpers.dispose();});
 const d=room.doors.get(0),shade=d.hinge.getObjectByName('toilet-door-shade-0');
 const batch=room.group.children.find(m=>m.isInstancedMesh&&m.material===shade.material);
 assert.equal(batch.count,28);assert.equal(batch.castShadow,false);assert.equal(batch.material.depthWrite,false);
 const pos=()=>shade.getWorldPosition(new T.Vector3());
 const closed=pos();
 daylight.shadowStrength.value=0;
 room.update({toiletDoors:{0:1}});
 assert.equal(batch.material.opacity,0);
 assert.ok(pos().distanceTo(closed)>.6);
 assert.ok(Math.abs(pos().y-closed.y)<1e-6);
 const ray=new T.Raycaster(pos().add(new T.Vector3(0,.8,0)),new T.Vector3(0,-1,0));
 assert.equal(ray.intersectObject(batch).length,0);
 daylight.shadowStrength.value=1.3;
 room.update({toiletDoors:{0:0}});
 assert.ok(batch.material.opacity>.21);
 assert.ok(pos().distanceTo(closed)<.001);
});
