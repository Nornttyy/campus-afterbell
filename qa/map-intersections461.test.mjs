import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createLayoutContext,createSeatLayout,blocked,moveInRoom,turnedClass,updateLayoutDoors,
 CLASSROOM,OFFICE,hallPhone} from '../dist/classroom-layout.js';
import {OPEN_CAMPUS_MAPS} from '../dist/campus-destinations.js';
import {BUS,BUS_CAMERA_MOUNTS,CAMERA_ARM} from '../dist/bus-layout86.js';
import {PLAYGROUND_LAYOUT as field} from '../dist/playground-layout70.js';
import {DORM_ROOMS,DORM_ROOM_BOUNDS,dormPoint} from '../dist/dorm-layout70.js';
import {createDormRoom} from '../dist/dorm-room70.js';
import {createToiletRoom} from '../dist/toilet-room70.js';
import {WASHSTAND_MIRROR} from '../dist/toilet-layout70.js';
import {broomHooks,broomApproach} from '../dist/cleanup215.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

const room=map=>createLayoutContext(createSeatLayout(73,null,map),{map});
const near=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<=e,a+' vs '+b);
const bounds=o=>new T.Box3().setFromObject(o,true);
const radius=.18;

test('both sides of each field canopy stop standing traffic, with the crawl route and pole legs intact',()=>{
 const l=room('playground');
 for(const n of field.notices)for(const side of [-1,1]){
  const x=n.x+.85*side,z=n.z,dx=-1.70*side;
  assert.ok(!blocked(x,z,radius,l));
  const stop=moveInRoom({x,z,id:-1},dx,0,radius,l);
  const gap=side*(stop.x-n.x)-n.canopy.depth/2;
  assert.ok(gap>=radius-1e-6&&gap<radius+.081,n.id);
  assert.ok(blocked(n.x,n.z+side*(n.canopy.span/2-.01),radius,l),n.id);
  const pupil={x,z,id:1,crouched:true};
  near(moveInRoom(pupil,dx,0,radius,l).x,x+dx);
  const post=moveInRoom({...pupil,z:n.z+n.width/2-.08},dx,0,radius,l);
  assert.ok(side*(post.x-n.x)>0);
 }
 const {x,z}=field.speaker;
 assert.ok(blocked(x+.45,z,radius,l));
 assert.ok(!blocked(x,z+.91,radius,l));
 near(moveInRoom({id:1,crouched:true,x:x+.45,z:z+.5},0,-1,radius,l).z,z-.5);
});

test('driver can leave the cab and walk up to the chair without going through the back or arms',()=>{
 const c=room('bus'),s=BUS.driverSeat;
 assert.ok(!blocked(BUS.driver.x,BUS.driver.z,.23,c,0));
 for(const [x,z,dx,dz] of [[11.30,s.z,1.08,0],[12.28,-13.86,0,-.88]]){
  assert.ok(!blocked(x,z,radius,c,0));
  const next=moveInRoom({x,z,id:-1,busDeck:0},dx,dz,radius,c);
  assert.ok(Math.hypot(next.x-x,next.z-z)>.15);
  assert.ok(dx?next.x<=s.x-.395-radius+1e-6:next.z>=s.z+s.arm+s.armWidth/2+radius-1e-6);
 }
 const step=moveInRoom({...BUS.driver,id:-1,busDeck:0},-1.4,0,radius,c);
 near(step.x,BUS.driver.x-1.4);
});

test('both coach camera housings follow the visible trap setting and let a person already there leave',()=>{
 const l=room('bus');
 for(const [deck,m] of BUS_CAMERA_MOUNTS.entries()){
  const x=m.x,z=m.z-CAMERA_ARM;
  for(const [stage,enabled,solid] of [['gathering',true,false],['class',false,false],['class',true,true]]){
   updateLayoutDoors(l,{stage,surveillance:{enabled}});
   assert.equal(blocked(x,z,radius,l,deck),solid);
  }
  const first={x,z:z-.85,id:-1,busDeck:deck};
  const stop=moveInRoom(first,0,.85,radius,l);
  assert.ok(stop.z<=z-.30-radius+.00001);
  const exit=moveInRoom({...first,z},0,-.85,radius,l);
  near(exit.z,z-.85);
  near(moveInRoom({...first,id:3,crouched:true},0,.85,radius,l).z,z);
 }
});

test('all four dorm sills and pleats fit inside their rotated collision surfaces and admit prone students',t=>{
 const tools=hotpotHelpers(new T.Group()),model=createDormRoom(tools);
 t.after(()=>{model.dispose();tools.dispose();});
 model.group.updateMatrixWorld(true);
 const l=room('dorm');
 for(const r of DORM_ROOMS){
  for(const name of ['dorm-sill-'+r.id,'dorm-curtain-'+r.id+'-l','dorm-curtain-'+r.id+'-r']){
   const geo=bounds(model.group.getObjectByName(name)),solid=l.walkSolids.find(v=>v.id===name);
   assert.ok(solid?.crawlUnder,name);
   for(const a of ['X','Y','Z']){
    const k=a.toLowerCase();
    assert.ok(geo.min[k]>=solid['min'+a]-1e-4&&geo.max[k]<=solid['max'+a]+1e-4,name+' '+a);
   }
  }
  const a=dormPoint(r,1.30,DORM_ROOM_BOUNDS.maxZ-.75),b=dormPoint(r,1.30,DORM_ROOM_BOUNDS.maxZ-.21);
  assert.ok(!blocked(a.x,a.z,radius,l));
  assert.ok(blocked(b.x,b.z,radius,l));
  const q=moveInRoom({...a,id:3,crouched:true},b.x-a.x,b.z-a.z,radius,l);
  near(q.x,b.x);near(q.z,b.z);
 }
});

test('only present fittings block the wall strip on each open floor, including the dorm phone and the cleanup hooks',()=>{
 for(const map of OPEN_CAMPUS_MAPS){
  if(map==='bus')continue;
  const l=room(map),p=hallPhone(map);
  assert.ok(blocked(p.x+Math.sin(p.yaw)*p.scale*.16,p.z+Math.sin(p.yaw)*p.scale*.094,radius,l),map);
  assert.ok(blocked((OFFICE.minX+OFFICE.maxX)/2,OFFICE.minZ+.23,radius,l));
  const trays=l.walkSolids.filter(v=>v.id?.endsWith('-board-tray'));
  assert.equal(trays.length,turnedClass(map)?map==='tiered'?1:2:0,map);
  if(turnedClass(map))assert.ok(blocked(1,CLASSROOM.minZ+.295,radius,l));
  if(trays.length===2)assert.ok(blocked(.5,CLASSROOM.maxZ-.275,radius,l));
  if(map==='cleanup')for(const hook of broomHooks){
   const point=broomApproach(hook);
   assert.ok(blocked(hook.x,hook.z,radius,l));
   assert.ok(!blocked(point.x,point.z,radius,l));
  }
 }
});

test('mirror backing meets the inside rim; staffroom end trim stops inside both moving leaves',t=>{
 const f=campusScene();t.after(f.dispose);
 for(const door of f.campus.officeDoors){
  const panel=door.getObjectByName('staffroom-door-lower-panel');
  const trim=panel.parent.children.find(m=>m.isMesh&&m.position.z>panel.scale.z-.02);
  assert.ok(trim);
  trim.geometry.computeBoundingBox();
  near(panel.scale.z-(trim.position.z+trim.geometry.boundingBox.max.z*trim.scale.z),.002);
 }
 const scene=new T.Scene(),tools=hotpotHelpers(scene),toilet=createToiletRoom(tools);
 t.after(()=>{toilet.dispose();tools.dispose();});
 const mirror=scene.getObjectByName('washstand-mirror-frame');
 const back=mirror.children.find(o=>Math.abs(o.position.z+.017)<1e-6);
 near(back.scale.x,WASHSTAND_MIRROR.width);
 near(back.scale.y,WASHSTAND_MIRROR.height);
});
