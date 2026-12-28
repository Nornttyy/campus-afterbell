import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {createLayoutContext,createSeatLayout,moveInRoom,LIFT,CLASSROOM,CORRIDOR,OFFICE,TIERED_CEILING_HEIGHT} from '../dist/classroom-layout.js';

function visible(object){for(;object;object=object.parent)if(!object.visible)return false;return true;}
function cast(scene,origin,direction,far=1){return new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...direction),0,far).intersectObject(scene,true).filter(h=>visible(h.object));}
function firstObjects(hits){assert.ok(hits.length,'expected a visible architectural face');return new Set(hits.filter(h=>Math.abs(h.distance-hits[0].distance)<1e-6).map(h=>h.object));}
function maps(check){const f=campusScene();try{for(const map of ['classroom','tiered','computer']){f.campus.setMap(map);f.scene.updateMatrixWorld(true);check(f,map);}}finally{f.dispose();}}

test('exterior end piers and raised classroom wall have closed, actual triangle end caps',()=>maps(({scene},map)=>{
 for(const z of [-10.19,-10.15,8.965,9.015])for(const y of [.35,2,4.4]){
  const hit=cast(scene,[CLASSROOM.minX+.20,y,z],[-1,0,0],.5).find(h=>h.object.name==='classroom-exterior-end-pier');
  assert.ok(hit,`${map}: open west end at y=${y}, z=${z}`);
  assert.ok(Math.abs(hit.point.x-CLASSROOM.minX)<1e-5,'rendering follows the shared inner wall face');
 }
 if(map==='tiered')for(const z of [-10.19,9.015])for(const y of [4.6,5.1,TIERED_CEILING_HEIGHT-.01])assert.ok(cast(scene,[CLASSROOM.minX+.20,y,z],[-1,0,0],.5).length,`raised end cap open at ${y}, ${z}`);
}));

test('lift jamb triangles leave the same clear opening as authoritative actor collision',()=>maps(({scene},map)=>{
 for(const x of [LIFT.minX+.005,LIFT.maxX-.005])for(const y of [.25,1.2,2.7])assert.equal(cast(scene,[x,y,CORRIDOR.maxZ-.2],[0,0,1],.45).length,0,`${map}: jamb projects into clear opening at ${x},${y}`);
 const layout=createLayoutContext(createSeatLayout(73,null,map),{map});
 for(const x of [LIFT.minX+.185,LIFT.maxX-.185]){
  const end=moveInRoom({x,z:CORRIDOR.maxZ-.1},0,.7,.18,layout);
  assert.ok(Math.abs(end.x-x)<1e-7&&Math.abs(end.z-(CORRIDOR.maxZ+.6))<1e-6,`${map}: legal opening path blocked`);
 }
}));

test('wall junctions and lift soffit have one exposed face, not overlapping coplanar surfaces',()=>maps(({scene},map)=>{
 for(const [origin,direction]of [
  [[LIFT.minX-.12,2,CORRIDOR.maxZ-.5],[0,0,1]],[[LIFT.maxX+.12,2,CORRIDOR.maxZ-.5],[0,0,1]],
  [[LIFT.x,3,CORRIDOR.maxZ+.1],[0,1,0]],[[OFFICE.doorMinX-.60,2,OFFICE.maxZ-.7],[0,0,1]],[[OFFICE.doorMaxX+.25,2,OFFICE.maxZ-.7],[0,0,1]],
 ])assert.equal(firstObjects(cast(scene,origin,direction)).size,1,`${map}: coincident visible faces at ${origin}`);
}));

test('partition base trim has a real proud lip on both sides instead of z-fighting with plaster',()=>maps(({scene},map)=>{
 for(const [x,dir]of [[6.9,1],[7.8,-1]]){
  const hits=cast(scene,[x,.06,-9.5],[dir,0,0],.7),trim=hits.find(h=>h.object.name==='partition-base-trim');
  assert.ok(trim,`${map}: missing base trim`);
  const behind=hits.find(h=>h.distance>trim.distance+.005);
  assert.ok(behind&&Math.abs(behind.distance-trim.distance-.012)<1e-5,'plaster and trim must be separate physical surfaces');
 }
}));

test('lift door motion keeps rigid dimensions, closes the aperture and clears it when open',()=>{
 const {scene,campus,dispose}=campusScene();try{
  const sizes=campus.liftDoors.map(g=>g.children.map(o=>o.geometry?.attributes.position.array.slice()));
  for(const closed of [true,false,true,false]){
   for(let i=0;i<120;i++)campus.update({officeLocked:false,rearDoorClosed:false,elevator:{doorClosed:closed}},1/60);
   scene.updateMatrixWorld(true);
   for(const x of [LIFT.minX+.2,LIFT.x-.35,LIFT.x+.45,LIFT.maxX-.2])assert.equal(cast(scene,[x,1.4,CORRIDOR.maxZ-.3],[0,0,1],.7).some(h=>h.object.parent.name.startsWith('lift-door-')),closed);
   for(let i=0;i<campus.liftDoors.length;i++)for(let j=0;j<sizes[i].length;j++)if(sizes[i][j])assert.deepEqual(campus.liftDoors[i].children[j].geometry.attributes.position.array,sizes[i][j],'door was scaled or reshaped during travel');
  }
 }finally{dispose();}
});

test('fully opened sliding doors retract behind the side reveals rather than sharing their exposed face',()=>{
 const {scene,campus,dispose}=campusScene();try{
  for(const closed of [true,false,true,false]){
   for(let i=0;i<120;i++)campus.update({elevator:{doorClosed:closed}},1/60);
   scene.updateMatrixWorld(true);if(closed)continue;
   for(const [x,dir]of [[LIFT.minX+.3,-1],[LIFT.maxX-.3,1]])for(const y of [.20,1.4,2.9])for(const z of [CORRIDOR.maxZ+.08,CORRIDOR.maxZ+.10,CORRIDOR.maxZ+.13]){
    const hits=cast(scene,[x,y,z],[dir,0,0],.5),first=firstObjects(hits);
    assert.equal(first.size,1,`blue door end overlaps plaster at ${x}, ${y}, ${z}`);
    assert.ok(hits[0].object.name.startsWith('lift-entry-'),'plaster reveal must occlude the retracted moving leaf');
    const leaf=hits.find(h=>h.object.parent.name.startsWith('lift-door-'));
    assert.ok(leaf&&leaf.distance-hits[0].distance>.015,'door needs a real pocket setback, not material depth bias');
   }
  }
 }finally{dispose();}
});

test('the same cabin docks at G and seals the closed doorway from an oblique passenger view',async()=>{
 const {BUS,BUS_LIFT_OFFSET}=await import('../dist/bus-layout86.js');
 const {scene,campus,dispose}=campusScene(),lift=campus.lift,home=lift.parent;
 const dock=new T.Group();dock.position.copy(home.position);dock.position.z+=BUS_LIFT_OFFSET;
 dock.quaternion.copy(home.quaternion);scene.add(dock);
 const frame=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3(),ray=new T.Raycaster();
 const normal=campus.liftPanel.getWorldPosition(new T.Vector3());
 try{
  for(const map of ['classroom','bus','classroom']){
   const bus=map==='bus',bounds=bus?BUS.lift:LIFT;
   campus.setMap(map,bus?dock:undefined);
   scene.updateMatrixWorld(true);
   assert.equal(lift.parent,bus?dock:home);
   assert.equal(campus.liftPanel.parent,lift);
   campus.liftPanel.getWorldPosition(frame);assert.ok(Math.abs(frame.z-normal.z-(bus?BUS_LIFT_OFFSET:0))<1e-5);
   const material=lift.getObjectByName('lift-cabin-side-wall').material;
   assert.ok(material.map?.isTexture&&material.metalness>0);
   const plane=bounds.minZ-.10,center=(bounds.minX+bounds.maxX)/2;
   for(let i=0;i<25;i++)campus.update({map,elevator:{doorClosed:false}},1/60);
   // Move the sightline with the leading leaf. Once a leaf covers a point,
   // metal must occlude the landing, including near the floor and ceiling.
   for(let i=0;i<24;i++){
    campus.update({map,elevator:{doorClosed:true}},1/60);scene.updateMatrixWorld(true);
    const open=campus.liftDoors[0].userData.openAmount;
    const innerEdge=((bounds.maxX-bounds.minX)/2+.04)*open*open*(3-2*open);
    for(const x of [bounds.minX+.004,bounds.minX+(bounds.maxX-bounds.minX)/4,center-.006,center+.006,bounds.maxX-(bounds.maxX-bounds.minX)/4,bounds.maxX-.004]){
     if(Math.abs(x-center)<innerEdge+.12&&open>0)continue;
     for(const eyeX of [bounds.minX+.2,bounds.maxX-.2])for(const y of [.007,.023,1.6,3.095,3.117]){
      from.set(eyeX,1.56,bounds.minZ+.50);to.set(x,y,plane);
      ray.set(from,to.clone().sub(from).normalize());
      const hit=ray.intersectObject(lift,true)[0];
      assert.ok(hit&&hit.point.z>=plane-.08,'exposed landing at '+[map,open,eyeX,x,y]);
     }
    }
   }
  }
 }finally{dispose();}
});

test('the lift has one back wall, four inset lights and three prints facing the passenger',()=>{
 const {campus,scene,dispose}=campusScene(),lift=campus.lift;
 try{
  const faces=['thanks','science','welcome'].map(id=>lift.getObjectByName('lift-'+id));
  const lamps=lift.getObjectsByProperty('name','lift-light');
  assert.equal(lamps.length,4);
  const corners=new Set();
  for(const lamp of lamps){
   const b=new T.Box3().setFromObject(lamp);
   assert.ok(b.min.y>3.10&&b.max.y<=3.121);
   assert.ok(b.min.x>LIFT.minX&&b.max.x<LIFT.maxX&&b.min.z>LIFT.minZ&&b.max.z<LIFT.maxZ);
   const p=b.getCenter(new T.Vector3());
   corners.add([Math.sign(p.x-LIFT.x),Math.sign(p.z-LIFT.z)].join());
  }
  assert.equal(corners.size,4);
  const passenger=new T.Vector3(LIFT.x,1.53,LIFT.z);
  assert.equal(lift.getObjectsByProperty('name','lift-cabin-back-wall').length,1);
  for(const face of faces){
   assert.ok(face.material.map.name.endsWith('376.webp'));
   const direction=face.getWorldPosition(new T.Vector3()).sub(passenger).normalize();
   assert.equal(new T.Raycaster(passenger,direction).intersectObject(lift,true)[0]?.object.name,face.name);
  }
  assert.ok(new T.Box3().setFromObject(campus.liftPanel).getSize(new T.Vector3()).y<1);
 }finally{dispose();}
});
