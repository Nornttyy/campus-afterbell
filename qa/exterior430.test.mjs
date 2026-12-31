import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {anchorPanorama,createPanoramaBinding,fieldBlocks,createCampusSkyline} from '../dist/campus-skyline284.js';
import {createPlaygroundLayout} from '../dist/playground-layout70.js';
import {createExcursionRoad} from '../dist/excursion-road91.js';
import {ROAD_SECTION_LENGTH} from '../dist/excursion-journey91.js';

test('the selected outing image exists, wraps once and is stable across a camera translation',t=>{
 let finish,url;
 const sky=new T.MeshBasicMaterial();
 const loader={load(name,done){url=name;finish=done;return new T.Texture();}};
 createPanoramaBinding(m=>t.after(()=>m.dispose()),loader)(sky);
 t.after(()=>sky.dispose());
 assert.equal(sky.visible,false);
 const file=readFileSync(new URL(url));
 assert.equal(file.toString('ascii',8,12),'WEBP');
 assert.ok(url.endsWith('/materials/outing-sky119.webp'));
 finish();
 assert.equal(sky.visible,true);
 assert.equal(sky.map.wrapS,T.RepeatWrapping);
 assert.equal(sky.map.wrapT,T.ClampToEdgeWrapping);
 const shader={...T.ShaderLib.basic};
 anchorPanorama(shader);
 assert.match(shader.vertexShader,/mat3\(viewMatrix\)\*transformed/);
 assert.match(shader.vertexShader,/vMapUv=vec2\(uv.x\+/);
 assert.match(shader.fragmentShader,/textureSize\(map,0\)/);
 assert.doesNotMatch(shader.fragmentShader,/#include <map_fragment>/);
});

test('field skyline has an open interval on each side of the track and separate capped returns',t=>{
 for(const [width,length] of [[12,19],[42,61],[56,95.2],[66,118],[83,90]]){
  const layout=createPlaygroundLayout({width,length});
  const {bounds}=layout;
  const blocks=fieldBlocks(layout);
  const boxes=blocks.map(b=>{
   const mesh=createCampusSkyline([b]);
   const box=mesh.geometry.boundingBox.clone();
   mesh.geometry.dispose();mesh.material.dispose();
   return box;
  });
  for(const [i,box] of boxes.entries()){
   assert.ok(box.max.x<bounds.minX||box.min.x>bounds.maxX||box.max.z<bounds.minZ||box.min.z>bounds.maxZ);
   for(const adjacent of boxes.slice(i+1))assert.ok(!box.intersectsBox(adjacent),'including eaves');
  }
  if(width!==56)continue;
  const [tall,wing,ribbon,,narrow,,arcades,,vertical]=boxes;
  assert.ok(tall.max.y>2*wing.max.y && tall.max.z<wing.min.z);
  assert.ok(ribbon.min.z>narrow.max.z+5 && ribbon.max.y<narrow.max.y);
  assert.ok(arcades.min.x-vertical.max.x>15 && arcades.max.y>1.65*vertical.max.y);
  const facade=createCampusSkyline([blocks[6]]);
  t.after(()=>{facade.geometry.dispose();facade.material.dispose()});
  const {normal,facade:style}=facade.geometry.attributes;
  let arches=0;
  for(let i=0;i<style.count;i++)if(style.getX(i)===9&&normal.getZ(i)>.99)arches++;
  assert.equal(arches/4,7);
 }
});

function drive(t){
 const root=new T.Group();
 const road=createExcursionRoad(root,{leaves:new T.Texture(),cityAtlas:new T.Texture()});
 t.after(()=>road.dispose());
 return {root,road};
}
function sample(group,id){
 const mesh=group.getObjectByName('road-'+id);
 assert.ok(mesh.count<=mesh.instanceMatrix.count);
 return Array.from({length:mesh.count},(_,i)=>{
  const mat=new T.Matrix4();
  mesh.getMatrixAt(i,mat);
  assert.ok(mat.elements.every(Number.isFinite));
  const e=mat.elements;
  return {x:e[12],y:e[13],side:e[14]+13.3,width:Math.hypot(e[0],e[2]),depth:Math.hypot(e[8],e[10]),
   style:mesh.geometry.attributes.elevation?.getX(i),angle:Math.atan2(e[8],e[10])};
 });
}

test('paired lamps and the paved return have a clear view past the median on the open road',t=>{
 const {road,root}=drive(t);
 road.update(0,73,5000);
 for(const section of root.children){
  const lamps=sample(section,'lamps');
  const pairs=lamps.filter(m=>m.side>5&&m.side<6.2).sort((a,b)=>a.x-b.x);
  assert.equal(pairs.length,6);
  for(let i=0;i<pairs.length;i+=2)assert.ok(Math.abs(pairs[i+1].x-pairs[i].x-.52)<.001);
  assert.ok(lamps.some(m=>m.side>19)&&lamps.some(m=>m.side< -10));
  const grass=sample(section,'ground').filter(g=>g.depth>3&&g.width>40);
  assert.ok(grass.some(g=>g.side>12&&g.side<20&&g.depth>8));
  for(const g of grass.filter(g=>g.y>-.12&&g.depth>10&&g.side>0))assert.ok(g.side-g.depth/2>20);
  const geometry=section.getObjectByName('road-lamps').geometry;
  assert.ok(geometry.index.count*lamps.length<=22*7*6*6,'no additional tube triangles');
 }
});

test('layered coach streets retain the open bank, continuous rounded glass and different setbacks per bank',t=>{
 const {road,root}=drive(t);
 let green=0,open=0,gap=0,curved=0;
 for(const seed of [3,73,117,8302])for(const key of [-3,5,14,23,40]){
  road.update(ROAD_SECTION_LENGTH*key,seed,1e5);
  for(const group of root.children){
   const tree=sample(group,'foliage');
   assert.ok(tree.every(m=>m.side<0||m.side>26));
   assert.ok(tree.some(m=>m.side< -12&&m.side> -18));
   const panels=sample(group,'windows');
   green+=Number(panels.some(m=>m.side< -27&&m.side> -33&&m.style===0));
   open+=Number(panels.some(m=>m.side>36&&m.side<50));
   gap+=Number(panels.every(m=>m.side<0||m.side>55));
   const glass=panels.filter(m=>m.style===4);
   if(glass.length){
    curved++;
    assert.equal(glass.length,16);
    assert.equal(new Set(glass.map(m=>m.angle.toFixed(2))).size,16);
    assert.equal(new Set(glass.map(m=>m.y)).size,1);
    assert.ok(glass.every(m=>m.side>36));
   }
   for(const id of ['shell','ground','contact','lamps','asphalt'])sample(group,id);
  }
 }
 assert.ok(curved>0&&gap>0&&open>0&&green>0);
});

test('foliage, painted road, glass and structure all use radial distance for the horizon',t=>{
 const {road,root}=drive(t);
 road.update(0,2);
 for(const mesh of root.children[0].children){
  const m=mesh.material;
  const shader={...T.ShaderLib[m.isMeshLambertMaterial?'lambert':m.isMeshBasicMaterial?'basic':'standard']};
  m.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/streetView=mvPosition.xyz/);
  assert.match(shader.fragmentShader,/length\(streetView\)/);
  assert.doesNotMatch(shader.fragmentShader,/smoothstep\([^)]*vFogDepth/);
 }
});
