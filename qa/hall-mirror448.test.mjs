import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {HALL_BASIN,SHOWER_OFFSET,createToiletRoom} from '../dist/toilet-room70.js';
import {BUS_RESTROOM} from '../dist/bus-layout86.js';
import {blocked,createLayoutContext,createSeatLayout,HALL_WINDOW,CORRIDOR,OFFICE} from '../dist/classroom-layout.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

const bounds=mesh=>new T.Box3().setFromObject(mesh,true);
const centre=(HALL_BASIN.minZ+HALL_BASIN.maxZ)/2;
function build(t,coach=false){
 const scene=new T.Scene(),tools=hotpotHelpers(scene);
 const room=createToiletRoom({...tools,...(coach?{plan:BUS_RESTROOM,standaloneFloor:false}:{})});
 t.after(()=>{room.dispose();tools.dispose();});
 scene.updateMatrixWorld(true);
 return {scene,room,get:name=>scene.getObjectByName(name)};
}

test('6F: sink, framed flush reminder and valve are on the solid pier before the long exterior window',t=>{
 const {get,room}=build(t);
 assert.ok(!get('washroom-hall-mirror')&&!get('washroom-mirror-frame')&&!get('washroom-mirror-rail'));
 assert.ok(room.mirror&&get('washstand-mirror'));
 assert.equal(room.solids.filter(o=>o.id?.includes('mirror')).length,1);
 const wash=get('corridor-washstand'),notice=bounds(get('washroom-flush-notice')),shower=bounds(get('washroom-shower'));
 assert.equal(wash.position.x,HALL_BASIN.maxX);assert.equal(wash.position.z,centre);
 assert.ok(HALL_BASIN.maxZ<notice.min.z&&notice.max.z<shower.min.z&&shower.max.z<HALL_WINDOW.start);
 assert.ok(notice.min.y>1.266&&notice.max.y<3.83);
 const print=get('washroom-hall-wash');
 assert.ok(print.material.map.isTexture);assert.equal(print.material.map.name,'campus449.webp');
 const hit=new T.Raycaster(new T.Vector3(9.4,2.55,(notice.min.z+notice.max.z)/2),new T.Vector3(1,0,0));
 assert.equal(hit.intersectObject(get('washroom-flush-notice'),true)[0].object,print);
 const signs=['women','men'].map(key=>bounds(get('washroom-hall-'+key)));
 assert.ok(signs[0].min.x>CORRIDOR.minX&&signs[0].max.x<signs[1].min.x&&signs[1].max.x<OFFICE.doorMinX);
});

test('6F: the tap and overhead spray head connect to the pipe, only the lower fittings obstruct walking',t=>{
 const {get,room}=build(t);
 const ctx=createLayoutContext(createSeatLayout(73,null,'toilet'));
 for(const key of ['pipe','head','valve']){
  const id='washroom-shower-'+key,mesh=bounds(get(id)),s=room.solids.find(o=>o.id===id);
  assert.ok(s&&ctx.furnitureVolumes.some(v=>v.id===id));
  for(const axis of ['X','Y','Z']){
   assert.ok(mesh.min[axis.toLowerCase()]>=s['min'+axis]-.001,id);
   assert.ok(mesh.max[axis.toLowerCase()]<=s['max'+axis]+.001,id);
  }
 }
 const shower=get('washroom-shower');
 assert.equal(shower.position.z,SHOWER_OFFSET);
 assert.ok(bounds(get('washroom-shower-head')).min.y>3.10);
 const parts=shower.children.map(bounds),connected=new Set([0]);
 for(const i of connected)parts.forEach((part,j)=>{
  if(parts[i].clone().expandByScalar(.002).intersectsBox(part))connected.add(j);
 });
 assert.equal(connected.size,parts.length,'no detached valve, cap or spray head');
 const valve=room.solids.find(o=>o.id==='washroom-shower-valve');
 for(const radius of [.18,.23]){
  for(const s of [valve,HALL_BASIN]){
   const z=(s.minZ+s.maxZ)/2;
   assert.ok(blocked(s.minX-radius+.003,z,radius,ctx));
   assert.ok(!blocked(s.minX-radius-.003,z,radius,ctx));
  }
  assert.ok(!blocked(11.65,centre+SHOWER_OFFSET,radius,ctx));
  for(let z=HALL_WINDOW.start;z<HALL_WINDOW.end;z+=.18)assert.ok(!blocked(CORRIDOR.maxX-radius-.05,z,radius,ctx));
 }
});

test('the coach stalls never import the washroom corridor, and the hall sheet is released once',t=>{
 const {get,room}=build(t),coach=build(t,true);
 assert.ok(!coach.room.mirror&&!coach.get('washstand-mirror'));
 assert.ok(!coach.get('corridor-washstand')&&!coach.get('washroom-shower')&&!coach.get('washroom-hall-men'));
 assert.ok(!BUS_RESTROOM.solids.some(v=>v.id?.startsWith('washroom-')||v.id==='washstand'));
 let freed=0;
 get('washroom-hall-wash').material.map.addEventListener('dispose',()=>freed++);
 room.dispose();room.dispose();assert.equal(freed,1);assert.ok(!room.group.parent);
});
