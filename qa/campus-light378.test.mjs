import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {ALCOVE_ENTRY,LIFT_ALCOVE,OFFICE_DESKS,CORRIDOR,blocked,createLayoutContext,createSeatLayout} from '../dist/classroom-layout.js';
import {BUS} from '../dist/bus-layout86.js';
import {createToiletRoom,HALL_BASIN} from '../dist/toilet-room70.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

function checkStaffLight(u){
 const {image}=u.schoolTubeField.value,b=u.schoolTubeRoomB.value;
 assert.equal(u.schoolStationOffset.value,0);
 assert.ok(b.w<CORRIDOR.minZ,'staff circuit ends at the office door');
 for(const {x,z} of OFFICE_DESKS){
  assert.ok(x>=b.x&&x<=b.z&&z>=b.y&&z<=b.w&&1.1<u.schoolTubeHeights.value.y);
  const p=new T.Vector3(x,1.1,z).multiply(u.schoolTubeStep.value).add(u.schoolTubeBias.value);
  assert.ok(p.toArray().every(v=>v>0&&v<1),'desk is inside the active light volume');
  const i=(Math.floor(p.z*image.depth)*image.height+Math.floor(p.y*image.height))*image.width+Math.floor(p.x*image.width);
  assert.ok(image.data[4*i+3]>0,'baked tube irradiance reaches every staff desk');
 }
}

test('cold night start and switches between campus, dorm and coach keep the two lighting circuits independent',()=>{
 const {scene,campus,dispose}=campusScene(),lights=campus.fluorescents;
 const target=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
 try{
  const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader};
  lights.bind(target);target.material.onBeforeCompile(shader);
  const u=shader.uniforms;
  assert.match(shader.fragmentShader,/schoolTubesOn\s*\|\|\s*staffTubesOnly/);
  assert.match(shader.fragmentShader,/powered\s*=\s*schoolTubesOn\s*&&/);
  assert.match(shader.fragmentShader,/inTubeRoom\(p\.xz,\s*schoolTubeRoomB\)/);
  function enter(map,day,staffOnly){
   campus.setMap(map);campus.setNight(!day);campus.setDaylight(day);
   lights.activate(day,map,campus.ceilingRig.visible?campus.ceilingRig.position.y:null);
   assert.equal(u.schoolTubesOn.value,day,map);
   assert.equal(u.staffTubesOnly.value,staffOnly,map);
   if(map!=='bus')checkStaffLight(u);
   return u.schoolTubeField.value;
  }
  const night=enter('night',false,true);
  const lamps=[];
  scene.traverseVisible(o=>{if(o.material?.name==='staffroom-powered-tubes')lamps.push(o);});
  assert.equal(lamps.length,8);
  assert.ok(lamps.every(o=>o.material.emissiveIntensity>0&&o.material.emissive.getHex()!==0));
  assert.equal(enter('classroom',true,false),night);
  assert.equal(enter('dorm',false,true),night);
  lights.registerStation({...BUS.station,height:3.57,power:6.2,lamps:[{x:9.83,y:3.20,z:2}]});
  assert.notEqual(enter('bus',true,false),night);
  lights.setStationOffset(-31);
  assert.equal(u.schoolStationOffset.value,-31);
  assert.equal(enter('night',false,true),night);
  assert.equal(enter('classroom',true,false),night);
 }finally{target.geometry.dispose();target.material.dispose();dispose();}
});

test('the lift recess opens onto illuminated plaster and survives the outdoor landing swap',()=>{
 const {scene,campus,dispose}=campusScene();
 try{
  const bay=scene.getObjectByName('indoor-lift-alcove');
  const z=(ALCOVE_ENTRY.minZ+ALCOVE_ENTRY.maxZ)/2;
  const ray=new T.Raycaster(new T.Vector3(ALCOVE_ENTRY.wallX+1,1.48,z),new T.Vector3(-1,0,0));
  for(const map of ['classroom','playground','night','toilet']){
   campus.setMap(map);scene.updateMatrixWorld(true);
   assert.equal(scene.getObjectByName('lift-alcove-darkness'),undefined);
   assert.equal(bay.visible,map!=='playground');
   if(!bay.visible)continue;
   const [hit]=ray.intersectObject(bay);
   assert.ok(hit&&Math.abs(hit.point.x-LIFT_ALCOVE.minX)<.01,'clear sight from the hall through the mouth to the back wall');
   const {color}=hit.object.geometry.attributes;
   assert.ok(hit.object.material.vertexColors&&color.getX(hit.face.a)>0);
  }
 }finally{dispose();}
});

test('6F washstand fits its collision volume, leaving the hall clear and the tutorial on other floors',()=>{
 const {campus,scene,dispose}=campusScene(),helpers=hotpotHelpers(scene);
 const seats=createSeatLayout(73,null,'toilet'),room=createToiletRoom({...helpers,layoutSeats:seats});
 try{
  const tutorial=scene.getObjectByName('corridor-student-tutorial');
  campus.setMap('toilet');scene.updateMatrixWorld(true);
  assert.equal(tutorial.visible,false);
  const bowl=room.group.getObjectByName('porcelain-washbowl'),bounds=new T.Box3().setFromObject(bowl);
  const {minX,maxX,minY,maxY,minZ,maxZ}=HALL_BASIN;
  const volume=new T.Box3(new T.Vector3(minX,minY,minZ),new T.Vector3(maxX,maxY,maxZ));
  assert.ok(volume.containsBox(bounds));
  const layout=createLayoutContext(seats),x=(minX+maxX)/2,z=(minZ+maxZ)/2;
  assert.ok(blocked(x,z,.18,layout));
  for(let at=minZ-.5;at<=maxZ+.5;at+=.1)assert.equal(blocked(minX-.4,at,.18,layout),false);
  campus.setMap('classroom');
  assert.equal(tutorial.visible,true);
  assert.equal(blocked(x,z,.18,createLayoutContext(createSeatLayout(73,null,'classroom'))),false);
 }finally{room.dispose();helpers.dispose();dispose();}
});
