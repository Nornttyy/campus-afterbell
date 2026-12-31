import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {hotpotHelpers} from './hotpot70-helpers.mjs';
import {BUS} from '../dist/bus-layout86.js';
import {createDormRoom} from '../dist/dorm-room70.js';
import {DORM_ROOMS} from '../dist/dorm-layout70.js';
import {createBusRoom} from '../dist/bus-room86.js';

const bounds=o=>new T.Box3().setFromObject(o,true);
const centre=b=>b.getCenter(new T.Vector3());
const near=(a,b)=>Math.abs(a-b)<1e-5;
function meshes(f,map){
 f.campus.setMap(map);f.scene.updateMatrixWorld(true);
 const all=[];
 f.scene.traverseVisible(o=>{if(o.isMesh)all.push(o);});
 return all;
}
const named=(all,name)=>all.filter(o=>o.name===name);
const maps=['classroom','tiered','computer','playground','night','toilet','hotpot','cafeteria','exam','cleanup'];

test('metal sills cover the full wall thickness without coplanar plaster or overlapping adjacent lips',t=>{
 const f=campusScene();t.after(f.dispose);
 for(const map of maps){
  const all=meshes(f,map);
  const seats=named(all,'school-sill-seat').map(bounds);
  const faces=named(all,'school-window-sill').map(bounds);
  const walls=named(all,'window-plaster-apron').map(bounds);
  assert.ok(seats.length>0,map);
  assert.equal(faces.length,seats.length,map);
  for(const seat of seats){
   const p=centre(seat);
   const wall=walls.find(b=>near(centre(b).x,p.x)&&near(centre(b).z,p.z));
   assert.ok(wall&&near(wall.max.y,seat.min.y),map+' plaster to sill');
   for(const a of ['x','z'])for(const edge of ['min','max'])assert.ok(near(wall[edge][a],seat[edge][a]),map+' reveals');
   assert.ok(faces.some(b=>near(centre(b).z,p.z)&&near(b.max.y,seat.max.y)&&
    (near(b.min.x,seat.max.x)||near(b.max.x,seat.min.x))),map+' sill return');
  }
  for(const [i,a]of faces.entries())for(const b of faces.slice(i+1)){
   const overlap=a.clone().intersect(b).getSize(new T.Vector3());
   assert.ok(Math.min(...overlap.toArray())<1e-5,map+' overlapping ledges');
  }
 }
});

test('each sliding-window pull bears on the stile and leaves the view through the pane clear',t=>{
 const f=campusScene();t.after(f.dispose);
 for(const map of maps){
  const all=meshes(f,map),pulls=named(all,'window-sash-pull');
  const stiles=all.filter(o=>o.geometry.type==='BoxGeometry'&&near(o.geometry.parameters.width,.052)).map(bounds);
  assert.ok(pulls.length,map);
  for(const pull of pulls){
   const p=bounds(pull);
   assert.ok(stiles.some(b=>b.min.z<p.min.z&&b.max.z>p.max.z&&b.min.y<p.min.y&&b.max.y>p.max.y&&
    (near(b.max.x,p.min.x)||near(b.min.x,p.max.x))),map+' detached pull');
  }
 }
});

test('the short field landing sill and high washroom glass have no exposed slit along the rails',t=>{
 const f=campusScene();t.after(f.dispose);
 const field=meshes(f,'playground');
 const seat=bounds(named(field,'landing-sill-seat')[0]);
 const wall=named(field,'landing-window-reveal').map(bounds).find(b=>near(centre(b).z,centre(seat).z)&&b.min.y<.01);
 assert.ok(wall&&near(wall.max.y,seat.min.y)&&near(wall.min.x,seat.min.x)&&near(wall.max.x,seat.max.x));
 const toilet=meshes(f,'toilet');
 const high=named(toilet,'clear-exterior-pane').map(bounds).filter(b=>b.max.x<0);
 assert.ok(high.length>1);
 for(const glass of high){
  for(const y of [glass.min.y-.030,glass.max.y+.030]){
   const origin=new T.Vector3(glass.max.x+.26,y,glass.min.z+.28);
   const ray=new T.Raycaster(origin,new T.Vector3(-1,0,0),0,.48);
   assert.ok(ray.intersectObjects(toilet,false).some(h=>!h.object.material.transparent),'unfilled rail at '+origin.toArray());
  }
 }
});

test('both office vision panels travel with their leaves, close the view in both directions and release the doorway',t=>{
 const {scene,campus,dispose}=campusScene();t.after(dispose);
 const panes=campus.officeDoors.map(door=>door.getObjectByName('staffroom-door-glass'));
 const transom=scene.getObjectsByProperty('name','staffroom-transom');
 assert.equal(transom.length,2);
 let closed;
 for(const amount of [0,.43,1,0]){
  campus.setDoors({officeDoorClosed:!amount,doorMotion:{office:{amount,target:amount}}});
  scene.updateMatrixWorld(true);
  for(const pane of [...panes,...transom]){
   assert.ok(pane.castShadow&&pane.material.depthWrite&&!pane.material.transparent);
   const point=pane.getWorldPosition(new T.Vector3());
   const normal=new T.Vector3(panes.includes(pane)?1:0,0,panes.includes(pane)?0:1).transformDirection(pane.matrixWorld);
   for(const side of [-1,1]){
    const origin=point.clone().addScaledVector(normal,side*.32);
    const ray=new T.Raycaster(origin,normal.clone().multiplyScalar(-side),0,.35);
    assert.ok(ray.intersectObject(pane,false).length,'unbacked office pane');
   }
  }
  closed??=panes.map(o=>o.getWorldPosition(new T.Vector3()));
  for(const p of closed){
   const ray=new T.Raycaster(p.clone().add(new T.Vector3(0,0,.31)),new T.Vector3(0,0,-1),0,.62);
   assert.equal(ray.intersectObjects(panes,false).length>0,amount===0);
  }
 }
});

test('the coach headliner and its rubber strips stop inside the slanted windscreen on both sides',t=>{
 t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture());
 const scene=new T.Group(),helpers=hotpotHelpers(scene);
 const bus=createBusRoom({...helpers,scene,stationDoorModel:new T.Group(),bakeStatic:()=>{}});
 t.after(()=>{bus.dispose();helpers.dispose();});
 bus.setActive(true);scene.updateMatrixWorld(true);
 const coach=scene.getObjectByName('coach-shell-and-passenger-cabin');
 const {glassTop,brow}=BUS.nose;
 for(const [side,wall] of [[1,BUS.body.minZ],[-1,BUS.body.maxZ]]){
  const hits=(dx,dz)=>{
   const p=new T.Vector3(glassTop+dx,brow-.23,wall+dz*side);
   const ray=new T.Raycaster(p,new T.Vector3(0,1,0),0,.245);
   return ray.intersectObject(coach,true).filter(h=>!h.object.material.transparent);
  };
  assert.ok(hits(-.13,.17).length,'missing inside seal');
  for(const z of [.17,.23,.30])assert.equal(hits(.22,z).length,0,'trim outside windscreen');
 }
});

test('all four dorm windows seat their panes and both pulls on the middle stile',t=>{
 const helpers=hotpotHelpers(new T.Group()),room=createDormRoom(helpers);
 t.after(()=>{room.dispose();helpers.dispose();});
 room.group.updateMatrixWorld(true);
 for(const {id} of DORM_ROOMS){
  const group=room.group.getObjectByName('dorm-end-window-'+id);
  const pulls=named(group.children,'dorm-sash-pull');
  const centrePost=group.children.find(o=>o.material===pulls[0].material&&o.position.x===0&&o.position.y===0);
  const rail=group.children.find(o=>o.material===pulls[0].material&&o.position.y>0);
  const panes=group.children.filter(o=>o.material.transparent);
  assert.equal(pulls.length,2);
  assert.equal(panes.length,8);
  for(const pull of pulls){
   const a=bounds(centrePost),b=bounds(pull);
   assert.ok(near(a.min.z,b.max.z)||near(a.max.z,b.min.z));
   assert.ok(Math.min(a.max.x,b.max.x)>Math.max(a.min.x,b.min.x));
  }
  for(const pane of panes){
   const a=bounds(rail),b=bounds(pane);
   assert.ok(near(a.min.y,b.max.y)||near(a.max.y,b.min.y));
  }
 }
});
