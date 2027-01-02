import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {buildReferenceCampus} from '../dist/reference-campus.js';
import {createSoloRound} from '../dist/solo-round.js';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {HALL_WINDOW,CAMPUS_MAPS,LAYOUT_PATTERNS,LIFT,CLASSROOM,CORRIDOR,boardForMap,BOARD,OFFICE,TEACHER_SPAWN,createSeatLayout,createLayoutContext,mapKind,floorHeight,floorTiles,blocked,chairExit,walkRoute,moveInRoom} from '../dist/classroom-layout.js';

function campusScene(){
 const scene=new T.Scene(),room=new T.Group();scene.add(room);const assets=new Set(),materials=new Set();
 const mat=(color,o={})=>{const m=new T.MeshStandardMaterial({color,...o});materials.add(m);return m;};
 const mesh=(g,m,p,s=[1,1,1],r=null,parent=room)=>{const o=new T.Mesh(g,m);o.position.set(...p);o.scale.set(...s);if(r)o.rotation.set(...r);parent.add(o);return o;};
 const box=(m,p,s,r=null,parent=room)=>mesh(new T.BoxGeometry(...s),m,p,[1,1,1],r,parent),rounded=(m,p,s,rad,r=null,parent=room)=>box(m,p,s,r,parent),cylinder=(m,p,s,r=null,parent=room)=>mesh(new T.CylinderGeometry(s[0],s[2],s[1],8),m,p,[1,1,1],r,parent),texture=()=>new T.Texture(),base=mat('#fff'),M=new Proxy({},{get:()=>base});
 const artwork={teacherTutorial:new T.Texture(),studentTutorial:new T.Texture(),daily:new T.Texture(),study:new T.Texture(),nospar:new T.Texture(),graffitiSnack:new T.Texture(),graffitiHomework:new T.Texture()},campus=buildReferenceCampus({scene,room,M,mat,mesh,box,rounded,cylinder,texture,assets,materials,floorMat:base,artwork});campus.enclosure.visible=true;campus.attachUpperArchitecture();scene.updateMatrixWorld(true);
 return{scene,campus,artwork,dispose(){scene.traverse(o=>o.geometry?.dispose());for(const m of materials)m.dispose();for(const a of assets)a.dispose?.();}};
}

test('all six tiered patterns support every real desk and chair on one complete terrace',async()=>{
 const [{scene:desk},{scene:chair}]=await Promise.all([loadGeometry('desk-v2.glb'),loadGeometry('chair-v2.glb')]);
 const body=desk.getObjectByName('DeskBody');assert.ok(body);const deskBox=new T.Box3().setFromObject(body,true),chairBox=new T.Box3().setFromObject(chair,true);
 for(const seed of [0,1,2,3,73])for(const pattern of LAYOUT_PATTERNS){const seats=createSeatLayout(seed,pattern,'tiered8');assert.equal(seats.length,pattern.startsWith('rows-')?20:30);const heights=new Set();
  for(const s of seats){const h=floorHeight(s.deskX,s.deskZ,'tiered8');heights.add(h);assert.equal(floorHeight(s.x,s.z,'tiered8'),h);
   for(const [box,x,z,label]of [[deskBox,s.deskX,s.deskZ,'desk'],[chairBox,s.x,s.z,'chair']]){
    const world=box.clone().applyMatrix4(new T.Matrix4().makeRotationY(s.yaw)).translate(new T.Vector3(x,h,z));
    for(const xx of [world.min.x,world.max.x])for(const zz of [world.min.z,world.max.z])assert.ok(Math.abs(floorHeight(xx,zz,'tiered8')-h)<1e-8,`${seed}/${pattern}/${s.id}: ${label} straddles a step`);
   }
  }
  assert.deepEqual([...heights].sort((a,b)=>a-b).map(h=>+h.toFixed(2)),[0,.42,.84,1.26]);
 }
});

test('tiered seats have navigable routes and chair exits; path support rises by at most one twelve-centimetre step',()=>{
 for(const pattern of LAYOUT_PATTERNS){const seats=createSeatLayout(73,pattern,'tiered'),ctx=createLayoutContext(seats);
  for(const seat of seats){assert.equal(blocked(seat.x,seat.z,.23,ctx),false);assert.ok(chairExit(seat,.18,ctx));
   const route=walkRoute(LIFT,seat,.23,ctx);assert.ok(route.length,`${pattern}/${seat.id}: no route`);let from=LIFT,last=floorHeight(from.x,from.z,'tiered',0,ctx);
   for(const to of route){const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.015));for(let i=1;i<=n;i++){const p={x:from.x+(to.x-from.x)*i/n,z:from.z+(to.z-from.z)*i/n},h=floorHeight(p.x,p.z,'tiered',0,ctx);assert.equal(blocked(p.x,p.z,.23,ctx),false);assert.ok(Math.abs(h-last)<=.120001,`route crosses cliff ${pattern}/${seat.id}`);last=h;}from=to;}
  }
 }
});

test('three actual lecture floors change the steps themselves, keep all feet supported and survive a round trip',async()=>{
 const {scene,campus,dispose}=campusScene();
 try{
  const [{scene:desk},{scene:chair}]=await Promise.all([loadGeometry('desk-v2.glb'),loadGeometry('chair-v2.glb')]);
  const deskBox=new T.Box3().setFromObject(desk.getObjectByName('DeskBody'),true),chairBox=new T.Box3().setFromObject(chair,true);
  const layouts=new Map();
  campus.setMap('tiered');
  for(const seed of [72,73,74,72]){
   const seats=createSeatLayout(seed,null,'tiered'),ctx=createLayoutContext(seats),tiles=floorTiles('tiered',ctx);
   assert.equal(ctx.tierPlan,['islands','banks','wings'][seed%3]);
   campus.setLectureSurface(seats);scene.updateMatrixWorld(true);
   assert.equal(campus.tiered.children.length,2);
   const height=(x,z)=>floorHeight(x,z,'tiered',0,ctx);
   assert.equal(height(7.16,6.8),0);
   if(ctx.tierPlan==='wings')assert.ok(seats.some(s=>Math.abs(Math.sin(s.yaw))>.1));
   if(ctx.tierPlan==='islands')assert.ok(height(4.1,-4)>height(0,-4));
   if(ctx.tierPlan==='banks')assert.equal(new Set(seats.map(s=>height(s.x,s.z))).size,5);
   layouts.set(ctx.tierPlan,JSON.stringify(tiles));
   for(const [i,t] of tiles.entries()){
    const x=(t.minX+t.maxX)/2,z=(t.minZ+t.maxZ)/2;
    const hit=new T.Raycaster(new T.Vector3(x,3,z),new T.Vector3(0,-1,0)).intersectObject(campus.tiered,true)[0];
    assert.ok(hit&&Math.abs(hit.point.y-height(x,z))<1e-5);
    for(const a of tiles.slice(i+1))assert.ok(a.maxX<=t.minX||a.minX>=t.maxX||a.maxZ<=t.minZ||a.minZ>=t.maxZ);
   }
   for(const seat of seats){
    const h=height(seat.x,seat.z);
    for(const [box,x,z] of [[deskBox,seat.deskX,seat.deskZ],[chairBox,seat.x,seat.z]]){
     for(const dx of [box.min.x,box.max.x])for(const dz of [box.min.z,box.max.z]){
      const v=new T.Vector3(dx,0,dz).applyAxisAngle(new T.Vector3(0,1,0),seat.yaw);
      assert.equal(height(x+v.x,z+v.z),h,ctx.tierPlan+' unsupported furniture at '+seat.id);
     }
    }
   }
  }
  assert.equal(new Set(layouts.values()).size,3);
 }finally{dispose();}
});

test('tier floor rendered surfaces are non-overlapping and exactly match walking support',()=>{
 const {scene,campus,dispose}=campusScene();try{campus.setMap('tiered');scene.updateMatrixWorld(true);assert.equal(campus.tiered.visible,true);
 const tiles=floorTiles('tiered');assert.ok(tiles.length>12);for(let i=0;i<tiles.length;i++){const a=tiles[i],x=(a.minX+a.maxX)/2,z=(a.minZ+a.maxZ)/2;const hit=new T.Raycaster(new T.Vector3(x,3,z),new T.Vector3(0,-1,0)).intersectObject(campus.tiered,true)[0];assert.ok(hit);assert.ok(Math.abs(hit.point.y-floorHeight(x,z,'tiered'))<1e-6);for(let j=i+1;j<tiles.length;j++){const b=tiles[j];assert.ok(a.maxX<=b.minX||a.minX>=b.maxX||a.maxZ<=b.minZ||a.minZ>=b.maxZ);}}
 campus.setMap('classroom');assert.equal(campus.tiered.visible,false);
 }finally{dispose();}
});

test('raised four-light corridor windows have eight panes and solid end piers',()=>{
 const {scene,campus,dispose}=campusScene();try{
  for(const key of ['classroom','toilet','computer','tiered','cleanup','night','cafeteria','hotpot','exam']){
   campus.setMap(key);scene.updateMatrixWorld(true);
   const wall=scene.getObjectByName('corridor-long-window-wall'),panes=[];
   assert.ok(wall.visible);assert.equal(scene.getObjectByName('corridor-landing-window-wall').visible,false);
   wall.traverseVisible(o=>{if(o.name==='clear-exterior-pane')panes.push(o);});
   assert.equal(panes.length,8,key);
   const {start,end,sill,top}=HALL_WINDOW;
   for(const pane of panes){
    const p=pane.getWorldPosition(new T.Vector3());
    assert.ok(p.z>=start&&p.z<=end&&p.y>sill&&p.y<top);
    assert.ok(p.x>CORRIDOR.maxX-.01&&p.x<CORRIDOR.maxX+.20);
    assert.equal(pane.material.opacity,.23);
    assert.ok(pane.material.transparent&&!pane.material.depthWrite);
   }
   for(const z of[-9.0,-3.8,5.89,11.7]){
    const hit=new T.Raycaster(new T.Vector3(CORRIDOR.maxX-.5,2,z),new T.Vector3(1,0,0),0,1).intersectObject(wall,true).find(h=>h.object.name==='corridor-long-wall-pier');
    assert.ok(hit,key+' hole at z='+z);assert.ok(Math.abs(hit.point.x-CORRIDOR.maxX)<1e-6);
    assert.equal(hit.object.material.transparent,false);
   }
  }
  const inner=scene.getObjectsByProperty('name','pale-blue-interior-pane');assert.ok(inner.length>10);assert.deepEqual([...new Set(inner.map(p=>p.material.opacity))].sort(),[.57,.67]);
 }finally{dispose();}
});

test('teacher and student tutorials use independent 2:1 image planes without canvas text overlays',()=>{
 const {scene,artwork,dispose}=campusScene();try{
  const teacher=scene.getObjectByName('teacher-tutorial-whiteboard'),student=scene.getObjectByName('corridor-student-tutorial');assert.ok(teacher&&student);
  assert.equal(teacher.material.map,artwork.teacherTutorial);assert.ok(Math.abs(teacher.geometry.parameters.width/teacher.geometry.parameters.height-2)<1e-9);
  const picture=student.children.find(o=>o.geometry?.type==='PlaneGeometry');assert.equal(student.children.length,1,'student tutorial is only a transparent wall decal, no white panel/frame');assert.equal(picture.material.transparent,true);assert.equal(picture.material.map,artwork.studentTutorial);assert.equal(picture.geometry.parameters.width/picture.geometry.parameters.height,2);
  assert.equal(scene.getObjectsByProperty('name','classroom-red-award').length,9);
 }finally{dispose();}
});

test('round and one-use lift reconstruct terrain-compatible seats while preserving seed, pattern and cabin pose',()=>{
 for(const role of ['student','teacher']){const r=createSoloRound({role,seed:402,map:'classroom'});r.start({gathering:true});Object.assign(r.player,{x:LIFT.x,z:LIFT.z});assert.equal(r.travelFloor('tiered8'),true);r.step(r.elevator.remaining);assert.equal(r.map,'tiered');assert.equal(r.seed,402);assert.equal(r.seats[0].pattern,createSeatLayout(402,null,r.map)[0].pattern);assert.deepEqual(r.seats,createSeatLayout(402,null,'tiered'));assert.deepEqual({x:r.player.x,z:r.player.z},{x:LIFT.x,z:LIFT.z});assert.equal(r.travelFloor('night'),false);}
 for(const map of CAMPUS_MAPS){const r=new ClassroomRound({map,seed:73});assert.deepEqual(r.seats,createSeatLayout(73,null,map));assert.equal(r.layout.map,mapKind(map));}
});

test('pre-class exterior boundaries stay closed while class and office door rules remain independent',()=>{
 const r=new ClassroomRound({seed:3});r.start({gathering:true});
 // The chalk tray and office window sill project into the old starting points.
 // Start clear of both and require each sweep to stop before that ledge.
 for(const [x,z]of [[0,-9.6],[OFFICE.maxX-2.7,OFFICE.minZ+.4]]){
  assert.equal(blocked(x,z,.18,r.layout),true);
  assert.equal(blocked(x,z+.2,.18,r.layout),false);
  const q=moveInRoom({x,z:z+.2},0,-3,.18,r.layout);
  assert.ok(q.z>z&&q.z<z+.2);
  assert.equal(blocked(q.x,q.z,.18,r.layout),false);
 }
 for(const [p,dx,dz]of [[{x:CORRIDOR.maxX-.3,z:0},3,0],[{x:CLASSROOM.minX+.4,z:0},-3,0],[{x:LIFT.x,z:LIFT.maxZ-.3},0,3]]){const q=moveInRoom(p,dx,dz,.18,r.layout);assert.equal(blocked(q.x,q.z,.18,r.layout),false);assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<.5);}
 assert.equal(r.layout.officeLocked,false);r.startBell();assert.equal(r.layout.officeLocked,true);r.step(1.2);assert.ok(walkRoute(LIFT,{x:6.8,z:7},.18,r.layout).length);assert.deepEqual(walkRoute(LIFT,TEACHER_SPAWN,.18,r.layout),[]);
 assert.equal(floorHeight(boardForMap('tiered').x,boardForMap('tiered').z,'tiered'),.16);
});


test('both classroom chalk decals sit above every floor and below the window sill without a backing panel',()=>{
 const {scene,campus,artwork,dispose}=campusScene();try{
  for(const [name,key,ratio] of [['classroom-graffiti-snack','graffitiSnack',1],['classroom-graffiti-homework','graffitiHomework',1295/1214]]){
   const decal=scene.getObjectByName(name);assert.ok(decal);assert.equal(decal.material.map,artwork[key]);assert.equal(decal.material.transparent,true);assert.equal(decal.material.depthWrite,false);assert.equal(decal.children.length,0);
   assert.ok(Math.abs(decal.geometry.parameters.width/decal.geometry.parameters.height-ratio)<1e-9);
   const originalZ=decal.position.z;
   for(const map of ['classroom','tiered','classroom']){
    campus.setMap(map);scene.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(decal),point=decal.getWorldPosition(new T.Vector3());
    for(const z of [box.min.z,point.z,box.max.z])assert.ok(box.min.y>floorHeight(point.x,z,map),'chalk buried in a step');
    assert.ok(box.max.y<1.03,'graffiti intersects window sill');
    assert.ok(Math.abs(point.x-(CLASSROOM.minX+.015))<1e-6);assert.ok(decal.visible);
    if(map==='classroom')assert.equal(point.z,originalZ);
   }
  }
 }finally{dispose();}
});
