import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createFluorescentLighting} from '../dist/fluorescent-lighting262.js';

// Small, separate rooms make it possible to check every voxel, including
// those in the adjacent office and the landing above the movable ceiling.
function volumes(desks){
 const rooms=[-8,-4,0].map(x=>({minX:x-2,maxX:x+2,minZ:-2,maxZ:2,height:4.5,
  lamps:[{x,y:4,z:0}],power:6.9}));
 rooms[1].desks=[{x:-4,z:0,width:1.4,depth:.7,yaw:0}];
 rooms[2].maxLift=1.4;
 const assets=new Set(),light=createFluorescentLighting(rooms,assets);
 light.setClassroomDesks(desks);
 light.activate(true,'classroom');
 const texture=Array.from(assets).find(t=>t.isData3DTexture);
 return {assets,texture,light,values:texture.image.data};
}

const centre={deskX:0,deskZ:0,yaw:0};
test('classroom desk occlusion tracks rotation and movement without replacing the tube volume',()=>{
 const {light,texture,values,assets}=volumes([]);
 const empty=values.slice();
 light.setClassroomDesks([centre]);
 assert.ok(values.some((v,i)=>i%4===3&&v<empty[i]));
 const fixed=values.slice(),version=texture.version;
 light.setClassroomDesks([{...centre}]);
 assert.equal(texture.version,version);
 for(const changes of [{yaw:Math.PI/2},{deskX:1.1,deskZ:-.7}]){
  const next=[{...centre,...changes}];
  light.setClassroomDesks(next);
  assert.notDeepEqual(values,fixed);
  assert.deepEqual(values,volumes(next).values);
 }
 light.setClassroomDesks([]);
 assert.deepEqual(values,empty);
 assert.equal(assets.size,1);
 assert.equal(texture.image.data,values);
});

test('two back-to-back desk groups can cast overlapping shadows then return to the original single desk',()=>{
 const {light,values}=volumes([centre]);
 const single=values.slice(),group=[centre,{...centre,deskZ:.85,yaw:Math.PI},{...centre,deskX:1.2}];
 light.setClassroomDesks(group);
 assert.deepEqual(values,volumes(group).values);
 assert.deepEqual(values,volumes([...group].reverse()).values);
 assert.ok(values.some((v,i)=>i%4===3&&v<single[i]));
 light.setClassroomDesks([centre]);
 assert.deepEqual(values,single);
});
