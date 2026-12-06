import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {BUILDING_FLOORS,CAMPUS_SITES,CAMPUS_ELEVATION,createCampusWorld} from '../dist/campus-world267.js';
import {OPEN_CAMPUS_MAPS} from '../dist/campus-destinations.js';
import {CORRIDOR_RETURN,DOOR_INFILL,returnEnd} from '../dist/authored-classroom267.js';
import {ALCOVE_ENTRY,CLASSROOM,LIFT,blocked,moveInRoom} from '../dist/classroom-layout.js';
import {createWindowField} from '../dist/athletics-surface267.js';
import {PLAYGROUND_LAYOUT} from '../dist/playground-layout70.js';
import {createSoloRound} from '../dist/solo-round.js';
import {elevatorDuration} from '../dist/elevator-session.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

const project=JSON.parse(readFileSync(new URL('../tools/map-editor/studio/templates/普通教室.campusmap',import.meta.url),'utf8'));
test('the shared classroom keeps the saved plaster faces, material and passable end of the return',()=>{
  const changes=Object.values(project.edits).filter(edit=>edit.s&&!edit.hidden);
  assert.deepEqual(changes.map(e=>e.p),[CORRIDOR_RETURN.center,DOOR_INFILL.center]);
  assert.deepEqual(changes.map(e=>e.s.map(Math.abs)),[CORRIDOR_RETURN.size,DOOR_INFILL.size]);
  assert.equal(ALCOVE_ENTRY.minZ,returnEnd);
  for(const id of ['classroom','tiered','computer','cleanup','exam','hotpot','toilet','cafeteria','night']){
    const round=createSoloRound({role:'student',map:id,seed:6});round.start();
    assert.ok(blocked(7.30,returnEnd-.22,.18,round.layout),id);
    assert.equal(blocked(7.30,(returnEnd+ALCOVE_ENTRY.maxZ)/2,.18,round.layout),false,id);
  }
});
test('every destination uses the same elevation and teaching rooms occupy separate plots beside one courtyard',()=>{
  const f=campusScene(),assets=new Set(),materials=[],room=new T.Group();
  const field=new T.Group(),bus=new T.Group();
  const variants={floorRoots:{playground:field,bus},group:new T.Group(),upper:{root:new T.Group()}};
  const world=createCampusWorld({scene:f.scene,campus:f.campus,room,variants,assets,bakeStatic(){},mat:(color,options)=>{
    const material=new T.MeshStandardMaterial({color,...options});materials.push(material);return material;
  }});
  const visible=object=>object.visible&&(!object.parent||visible(object.parent));
  try{
    assert.deepEqual([...world.levels.keys()],OPEN_CAMPUS_MAPS);
    assert.equal(f.campus.windowField.parent,world.foundation);
    f.campus.windowField.geometry.computeBoundingBox();assert.ok(f.campus.windowField.geometry.boundingBox.max.x<CLASSROOM.minX);
    assert.ok(Math.abs(CAMPUS_SITES.bus[0]-CAMPUS_SITES.playground[0])>600);
    const addresses=Object.values(CAMPUS_SITES);
    assert.deepEqual([...new Set(addresses.map(p=>p[1]))],[CAMPUS_ELEVATION]);
    assert.equal(CAMPUS_ELEVATION,6.2);
    assert.equal(new Set(addresses.map(([x,,z])=>[x,z].join(','))).size,OPEN_CAMPUS_MAPS.length);
    const shellBounds=BUILDING_FLOORS.map(id=>new T.Box3().setFromObject(world.envelopes.get(id)));
    for(const [i,box] of shellBounds.entries()){
      for(const other of shellBounds.slice(0,i))assert.equal(box.clone().expandByScalar(1.5).intersectsBox(other),false,BUILDING_FLOORS[i]);
    }
    const plinths=world.foundation.children.filter(o=>o.name.startsWith('campus-envelope-'));
    assert.equal(plinths.length,BUILDING_FLOORS.length);
    for(const id of OPEN_CAMPUS_MAPS){
      world.enter(id);
      const level=world.levels.get(id),indoor=BUILDING_FLOORS.includes(id),y=CAMPUS_SITES[id][1];
      assert.deepEqual(level.getWorldPosition(new T.Vector3()).toArray(),[0,0,0],id);
      assert.equal(visible(f.campus.windowField),indoor,id);
      assert.equal(visible(field),id==='playground',id);
      assert.equal(visible(bus),id==='bus',id);
      assert.equal(world.root.getObjectsByProperty('name','occupied-floor-interior').length,1);
      if(indoor){
        const base=plinths[BUILDING_FLOORS.indexOf(id)];
        assert.deepEqual(base.getWorldPosition(new T.Vector3()).toArray(),[0,-CAMPUS_ELEVATION,0]);
        const ray=new T.Raycaster(new T.Vector3(-28-CAMPUS_SITES[id][0],2,-3),new T.Vector3(0,-1,0));
        const grass=ray.intersectObject(f.campus.windowField).find(hit=>hit.face.materialIndex===0);
        assert.ok(grass,'no turf beyond the west window of '+id);
        assert.ok(Math.abs(grass.point.y+CAMPUS_ELEVATION+.1)<1e-6,id);
        ray.ray.origin.x=CLASSROOM.minX-3.25-1.5-CAMPUS_SITES[id][0];
        assert.ok(ray.intersectObject(f.campus.windowField).some(hit=>hit.face.materialIndex===1),'no running lanes at '+id);
        assert.ok(Math.abs(f.campus.windowField.getWorldPosition(new T.Vector3()).y-(-y-.10))<1e-8);
        const obstacles=[...world.envelopes].filter(([name])=>name!==id).map(([,model])=>model).concat(plinths);
        for(const z of [-6,0,5]){
          const eye=new T.Vector3(CLASSROOM.minX+.12,1.58,z),target=new T.Vector3(-30-CAMPUS_SITES[id][0],-CAMPUS_ELEVATION-.10,z);
          const sight=new T.Raycaster(eye,target.clone().sub(eye).normalize(),0,eye.distanceTo(target));
          assert.equal(sight.intersectObjects(obstacles,true).length,0,'the path from the west window to the grass is blocked at '+id);
        }
        assert.equal(level.parent,world.teaching);assert.equal(world.envelopes.get(id).visible,false);
      }else assert.equal(level.parent,world.root);
    }
    world.reset();assert.equal(visible(f.campus.windowField),true);assert.equal(visible(field),false);assert.equal(visible(bus),false);
  }finally{for(const g of assets)g.dispose();for(const m of materials)m.dispose();f.dispose();}
});
test('only the original turf, rubber and painted markings appear on the flat four-lane courtyard surface',()=>{
  const track=PLAYGROUND_LAYOUT.track,turf=new T.Texture(),rubber=new T.Texture(),assets=new Set();
  const field=createWindowField(track,(color,options)=>new T.MeshStandardMaterial({color,...options}),{turf,track:rubber},assets);
  try{
    assert.equal(field.children.length,0);assert.equal(field.material[0].map,turf);assert.equal(field.material[1].map,rubber);
    assert.equal(field.geometry.groups.length,3);field.geometry.computeBoundingBox();
    const bounds=field.geometry.boundingBox;assert.ok(Math.max(Math.abs(bounds.max.y),Math.abs(bounds.min.y))<1e-6);
    function surfaceAt(x){
      const ray=new T.Raycaster(new T.Vector3(x,2,track.cz+.4),new T.Vector3(0,-1,0));
      return ray.intersectObject(field).map(hit=>hit.face.materialIndex);
    }
    assert.deepEqual(surfaceAt(track.cx+3),[0]);assert.equal(track.laneCount,4);
    for(let lane=0;lane<4;lane++){
      assert.ok(surfaceAt(track.cx+track.innerRadius+(lane+.5)*track.laneWidth).includes(1));
      assert.ok(surfaceAt(track.cx+track.innerRadius+lane*track.laneWidth).includes(2));
    }
    assert.deepEqual(surfaceAt(track.cx+track.outerRadius+.2),[]);
  }finally{for(const g of assets)g.dispose();for(const m of field.material)m.dispose();turf.dispose();rubber.dispose();}
});
for(const role of ['student','teacher']){
test(role+' can walk from the track gate to the lift after the bell opens the school entrance',()=>{
  const round=createSoloRound({role,map:'playground',seed:6});round.start({gathering:true});
  assert.equal(round.startBell(),true);round.step(.6);
  const gate=PLAYGROUND_LAYOUT.entrance,actor=round.player,radius=role==='teacher'?.23:.18;
  Object.assign(actor,{x:gate.x-.6,z:gate.z});
  for(const [x,z] of [[LIFT.x,gate.z],[LIFT.x,LIFT.z]]){
    const result=moveInRoom(actor,x-actor.x,z-actor.z,radius,round.layout);
    assert.ok(Math.hypot(result.x-x,result.z-z)<.001);Object.assign(actor,result);
  }
});
test(role+' can take the playground lift to the upstairs classroom between classes',()=>{
  const round=createSoloRound({role,map:'playground',seed:6});round.start({gathering:true});
  Object.assign(round.player,{x:LIFT.x,z:LIFT.z});
  assert.equal(round.travelFloor('classroom'),true);round.step(elevatorDuration('playground','classroom'));
  assert.equal(round.map,'classroom');assert.equal(round.snapshot().floor,2);
  assert.ok(round.seats.length>0&&round.seats.every(s=>s.map==='classroom'));
});
}
