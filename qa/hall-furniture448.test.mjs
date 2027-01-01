import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {createSoloRound} from '../dist/solo-round.js';
import {blocked,DOORS,START_BELL_POSITION} from '../dist/classroom-layout.js';
import {FIELD_HALL_NOTICE} from '../dist/playground-layout70.js';
import {createPlaygroundRoom} from '../dist/playground-room70.js';
import {createDormRoom,DORM_BENCH_PARTS,DORM_FOUNTAIN,DORM_RATING_FOUNTAIN,DORM_ROOMS} from '../dist/dorm-room70.js';
import {DORM_SWITCHES} from '../dist/dorm-switch439.js';
import {createHotpotRoom} from '../dist/hotpot-room70.js';
import {createUpperFloorView} from '../dist/upper-floor-view85.js';
import {createHallPrints} from '../dist/hall-signs448.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

const sceneFor=map=>{
 const sim=createSoloRound({map,seed:73,role:'student'});
 sim.start({gathering:true});
 return sim;
};
const centre=b=>[(b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2];
function checkUV(mesh,top,bottom,height){
 const uv=mesh.geometry.attributes.uv;
 const v=Array.from({length:uv.count},(_,i)=>1-uv.getY(i));
 assert.ok(Math.abs(Math.min(...v)*height-top)<.01);
 assert.ok(Math.abs(Math.max(...v)*height-bottom)<.01);
}
function checkFile(map){
 const raw=readFileSync(new URL('../dist/assets/posters/'+map.name,import.meta.url));
 assert.equal(raw.toString('ascii',8,12),'WEBP');assert.equal(map.colorSpace,T.SRGBColorSpace);
}

test('1F: the two-legged notice faces the corridor beyond the open front door',t=>{
 const room=createPlaygroundRoom({includeBackground:false,includeSky:false});
 t.after(()=>room.dispose());
 const {x,z,width,bottom,height}=FIELD_HALL_NOTICE;
 const {layout}=sceneFor('playground');
 const door=DOORS.find(d=>d.id==='front');
 assert.ok(z-width/2>door.maxZ+.1);
 assert.ok(blocked(x,z,.20,layout));
 assert.ok(!blocked(x+.43,z,.20,layout));
 assert.ok(!blocked(x+.43,door.center,.20,layout));
 assert.equal(layout.furnitureVolumes.filter(p=>p.id.startsWith('field-hall-post-')).length,2);
 room.group.updateMatrixWorld(true);
 const ray=new T.Raycaster(new T.Vector3(x+1,bottom+height/2,z),new T.Vector3(-1,0,0),0,1.03);
 const hit=ray.intersectObject(room.group,true)[0];
 assert.equal(hit?.object.material.name,'field-hall-sports');
 assert.equal(hit.object.material.map.name,'campus449.webp');checkUV(hit.object,18,677,1024);checkFile(hit.object.material.map);
});

test('8F: two water units and a wall bench fit without blocking doors, switches, chalkboard or the bell',t=>{
 const helpers=hotpotHelpers(new T.Group()),prints=createHallPrints(),map=prints.hall;
 let frees=0;map.addEventListener('dispose',()=>frees++);
 const room=createDormRoom({...helpers,hallPrint:map,schoolPrint:prints.school});
 t.after(()=>{room.dispose();helpers.dispose();prints.dispose();});
 const {layout}=sceneFor('dorm');
 const sign=room.group.getObjectByName('dorm-hall-ratings'),quiet=room.group.getObjectByName('dorm-hall-quiet');
 assert.equal(sign.material.map,prints.school);assert.equal(quiet.material.map,map);
 checkUV(sign,565,1014,1024);checkUV(quiet,977,1249,1254);
 assert.ok(sign.position.y-sign.geometry.parameters.height/2>DORM_RATING_FOUNTAIN[1].maxY);
 assert.equal(sign.position.z,centre(DORM_RATING_FOUNTAIN[0])[1]);
 assert.ok(room.group.getObjectByName('dorm-hall-bench'));
 assert.ok(room.group.getObjectByName('dorm-board-face'));
 for(const part of [DORM_FOUNTAIN[0],DORM_RATING_FOUNTAIN[0],DORM_BENCH_PARTS[0]]){
  assert.ok(blocked(...centre(part),.20,layout));
  assert.ok(layout.furnitureVolumes.some(v=>v.id===part.id));
 }
 for(const door of DORM_ROOMS)assert.ok(!blocked(door.x<10?8.4:11.55,door.z,.21,layout),door.id);
 for(const sw of DORM_SWITCHES.filter(s=>!s.inside)){
  assert.ok(!blocked(sw.x+sw.nx*.84,sw.z,.18,layout),sw.id);
 }
 for(let z=-10;z<13;z+=.1)assert.ok(!blocked(9.94,z,.22,layout),z);
 assert.ok(!blocked(START_BELL_POSITION.x+1.35,START_BELL_POSITION.z,.22,layout));
 room.dispose();assert.equal(frees,0);prints.dispose();assert.equal(frees,1);
});

test('7F and 9F use separate rows of one shared print, with a single greens poster above the bell',t=>{
 const h=hotpotHelpers(new T.Group()),sheet=createHallPrints(),veg=new T.Texture();
 const food=sheet.dining;let frees=0;food.addEventListener('dispose',()=>frees++);
 const pot=createHotpotRoom({...h,dining:food,vegetables:veg});
 const upper=createUpperFloorView({...h,scene:h.parent,hallPrints:sheet});
 t.after(()=>{upper.dispose();pot.dispose();h.dispose();sheet.dispose();veg.dispose();});
 checkFile(food);
 const single=pot.group.getObjectByName('hotpot-window-menu-print');
 assert.equal(single.material.map,veg);
 assert.ok(new T.Box3().setFromObject(single.parent).min.y>2);
 const red=pot.group.getObjectByName('hotpot-corridor-menu-print');
 checkUV(red,3,757,1341);assert.equal(red.material.map,food);
 upper.setMap('cafeteria');
 const sign=h.parent.getObjectByName('cafeteria-hall-sign');
 assert.equal(sign.material.map,food);checkUV(sign,770,1337,1341);
 assert.ok(new T.Box3().setFromObject(sign).min.y>1.15);
 pot.dispose();upper.setMap('classroom');assert.equal(frees,0);
 sheet.dispose();assert.equal(frees,1);
});
