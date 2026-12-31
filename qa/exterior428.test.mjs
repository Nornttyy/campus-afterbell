import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {createPanoramaBinding,fieldBlocks} from '../dist/campus-skyline284.js';
import {createPlaygroundLayout} from '../dist/playground-layout70.js';
import {createPlaygroundRoom} from '../dist/playground-room70.js';
import {createExcursionRoad} from '../dist/excursion-road91.js';
import {ROAD_SECTION_LENGTH} from '../dist/excursion-journey91.js';

function campusView(t){
 const {scene,campus,dispose}=campusScene();
 t.after(dispose);
 const yard=scene.getObjectByName('courtyard-exterior');
 function enter(map){
  const day=!['night','dorm'].includes(map);
  campus.setMap(map);campus.setNight(!day);
  campus.daylight.setOrdinary(day&&['classroom','cleanup','computer','tiered'].includes(map),map==='classroom');
  campus.setDaylight(day);
  scene.updateMatrixWorld(true);
 }
 enter('classroom');
 return {scene,yard,enter};
}

test('the low window shows the infield, straight and court through the same sash, with another view down the hall',t=>{
 const {scene,yard}=campusView(t);
 const glass=[];
 scene.traverseVisible(o=>{
  if(o.isMesh&&(o.name==='clear-exterior-pane'||o.material.name==='staffroom-window-glass'))glass.push(o);
 });
 function sight(eye,target,pane,subject){
  const at=new T.Vector3(...eye);
  const ray=new T.Raycaster(at,new T.Vector3(...target).sub(at).normalize(),0,70);
  const step=ray.intersectObjects(glass,false)[0],hit=ray.intersectObject(yard)[0];
  assert.equal(step?.object.material.name,pane);
  assert.equal(hit?.object.name,subject);
  assert.ok(step.distance<hit.distance);
  return hit;
 }
 const teacher=[-4.49,2.07,5.38];
 for(const x of [-21,-24,-29]){
  const target=[x,yard.position.y,7.1];
  const {point}=sight(teacher,target,'classroom-clear-sash','courtyard-sports-ground');
  assert.ok(point.distanceTo(new T.Vector3(...target))<1e-5);
 }
 const left=sight(teacher,[-38,8,14],'classroom-clear-sash','school-wing');
 const middle=sight(teacher,[-39,8,-.25],'classroom-clear-sash','school-wing');
 assert.notEqual(left.object,middle.object);
 const east=sight([11.62,1.53,8.25],[34,4,11.6],'courtyard-clear-pane','school-wing');
 const office=sight([12.58,1.53,-17.91],[21.35,3,-38.6],'staffroom-window-glass','school-wing');
 assert.notEqual(east.object,office.object);
});

test('the same exterior moves down as a unit with increasing storeys and returns exactly to the first sightline',t=>{
 const {yard,enter}=campusView(t);
 const items=[],subtree=yard.getObjectByName('courtyard-school-wings');
 const walls=subtree.children.map(o=>new T.Box3().setFromObject(o));
 walls.forEach((b,i)=>{for(const other of walls.slice(0,i))assert.equal(b.intersectsBox(other),false);});
 let triangles=0;
 yard.traverse(o=>{
  if(!o.isMesh)return;
  items.push(o);
  assert.equal(o.castShadow||o.receiveShadow,false);
  assert.equal(o.userData.animated,true,'room batching must preserve custom attributes and transforms');
  for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
  triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
 });
 assert.ok(triangles<15000);
 const begin=items.map(o=>o.matrixWorld.clone()),origin=yard.position.y;
 let last=origin;
 for(const map of ['tiered','computer','toilet','hotpot','cafeteria','exam','cleanup']){
  enter(map);assert.ok(yard.position.y<last,map);
  last=yard.position.y;
  const offset=new T.Matrix4().makeTranslation(0,last-origin,0);
  items.forEach((o,i)=>{
   const expected=offset.clone().multiply(begin[i]).elements;
   assert.ok(o.matrixWorld.elements.every((v,n)=>Math.abs(v-expected[n])<1e-8));
  });
 }
 const roofs=subtree.children.map(o=>new T.Box3().setFromObject(o).max.y);
 assert.ok(roofs.some(y=>y<0)&&roofs.every(y=>y<1.43));
 enter('classroom');items.forEach((o,i)=>assert.ok(o.matrixWorld.equals(begin[i])));
});

test('live exterior materials, clouds and distant silhouettes switch to night and recover without recompiling',t=>{
 const {yard,enter}=campusView(t);
 const clouds=yard.getObjectByName('courtyard-clouds'),towers=yard.getObjectByName('courtyard-residences');
 const uniforms=[];
 for(const id of ['school-wing','courtyard-branched-tree','courtyard-sports-ground','courtyard-residences']){
  const shader={...T.ShaderLib.lambert,uniforms:{}};
  yard.getObjectByName(id).material.onBeforeCompile(shader);
  uniforms.push(shader.uniforms);
 }
 const horizon=uniforms[0].campusHorizon428.value.clone();
 for(const map of ['night','classroom','cleanup','night','computer','dorm','classroom']){
  enter(map);
  const day=map!=='night'&&map!=='dorm';
  assert.equal(clouds.visible,day);
  assert.equal(towers.visible,day);
  for(const {campusSun428, campusHorizon428} of uniforms){
   assert.equal(campusSun428.value,Number(day));
   const color=campusHorizon428.value;
   if(map==='cleanup')assert.ok(color.r>color.g&&color.g>color.b);
   if(map==='classroom')assert.ok(color.equals(horizon));
  }
 }
});

test('the sky loads once for the three views, and a later bind recovers after an unavailable image',t=>{
 const seen=[],pending=[],materials=[];
 const bind=createPanoramaBinding(texture=>seen.push(texture),{
  load(url,done,progress,fail){
   assert.match(url,/playground-sky249\.webp$/);
   const texture=new T.Texture();pending.push({done,fail});return texture;
  }
 });
 function sky(){
  const m=new T.MeshBasicMaterial();
  materials.push(m);bind(m);return m;
 }
 t.after(()=>[...materials,...seen].forEach(o=>o.dispose()));
 const first=sky();assert.equal(first.visible,false);pending[0].fail();
 const field=sky(),bus=sky();
 assert.equal(seen.length,2);
 assert.equal(field.visible||bus.visible||first.visible,false);
 pending[1].done();const back=sky();
 assert.equal(back.visible,true);assert.equal(seen.length,2);
 for(const m of materials){
  assert.equal(m.visible,true);assert.equal(m.map,seen[1]);
  assert.equal(m.map.colorSpace,T.SRGBColorSpace);
 }
});

test('the paired tower and lower return stay apart, with planting beyond the field office, clear of the track',t=>{
 for(const opts of [{},{width:66,length:118,entranceZ:4}]){
  const layout=createPlaygroundLayout(opts),{bounds:b,track}=layout;
  const blocks=fieldBlocks(layout);
  const [[x,z,,,height],[u,v,,,low]]=blocks;
  assert.ok(x<track.cx&&x<u&&z>b.maxZ&&v>z&&height>low*1.6);
  for(const [i,[x,z,w,d]] of blocks.entries()){
   for(const [u,v,a,c] of blocks.slice(0,i)){
    assert.ok(Math.abs(x-u)>(w+a)/2+.16||Math.abs(z-v)>(d+c)/2+.16,'parapets must not intersect');
   }
  }
  const field=createPlaygroundRoom({layout});
  t.after(()=>field.dispose());
  const planting=field.group.getObjectByName('field-window-planting');
  const box=new T.Box3().setFromObject(planting);
  assert.ok(box.min.x>b.maxX&&box.max.z< -21);
  const sky=field.group.getObjectByName('playground-outdoor-sky');
  assert.equal(sky.frustumCulled,false);
  assert.equal(sky.material.depthWrite,false);
  const shader={...T.ShaderLib.basic,uniforms:{}};
  sky.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/mat3\(viewMatrix\)\*transformed/);
 }
});

test('the coach verge stays off the carriageway and platform and reuses instance memory across section boundaries',t=>{
 const parent=new T.Group(),route=createExcursionRoad(parent);
 t.after(()=>route.dispose());
 const m=new T.Matrix4(),buffers=new Map(),vec=new T.Vector3();
 let nearby=0,far=0;
 const sections=parent.children;
 for(const step of [0,1,2,3,7,12,42,77,118,321,2048]){
  const stop=step*ROAD_SECTION_LENGTH+3;
  route.update(stop,step+49,stop);
  for(const section of sections){
   for(const obj of section.children){
    assert.ok(obj.count<=obj.instanceMatrix.count,obj.name);
    if(!buffers.has(obj))buffers.set(obj,obj.instanceMatrix);
    assert.equal(buffers.get(obj),obj.instanceMatrix);
    if(obj.name!=='road-foliage'&&obj.name!=='road-windows')continue;
    for(let i=0;i<obj.count;i++){
     obj.getMatrixAt(i,m);vec.setFromMatrixPosition(m);
     const roadDistance=Math.abs(vec.z+13.3);
     if(obj.name==='road-windows'){
      assert.ok(roadDistance>27);
      if(roadDistance>55)far++;
     }else{
      // Each crossed leaf card lies inside a unit disc in local XZ.
      const radius=Math.hypot(m.elements[2],m.elements[10]);
      assert.ok(roadDistance-radius>10.76,'the full crown must clear the curb');
      if(roadDistance<17)nearby++;
      const x=vec.x+section.position.x-stop;
      assert.ok(x< -8.8||x>15.7||vec.z< -8||vec.z>12.55);
     }
    }
   }
  }
 }
 assert.ok(nearby>100&&far>100);
});
