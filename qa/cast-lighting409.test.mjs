import {fitStudentWrists} from '../dist/student-wrists409.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadGeometry} from './gltf-geometry.mjs';
import {roundStudentEyes} from '../dist/student-eyes408.js';
import {fitStudentLids} from '../dist/student-lids407.js';
import {prepareCast300} from '../dist/cast300.js';
import {finishCastSurface} from '../dist/cast-lighting409.js';
import {setCharacterNight,setCharacterClassroomDay} from '../dist/character-materials.js';
import * as T from '../dist/vendor/three.module.js';

const xyz=(p,i)=>[p.getX(i),p.getY(i),p.getZ(i)];

// The palm export splits identical positions across UV islands. Verify
// both half-edges in bind space, including the skinning at the wrist.
function checkPalms(g){
 const {position:p,skinIndex,skinWeight,normal,color,campusOcclusion}=g.attributes;
 const ids=new Map(),index=[],sides=new Map();
 for(const i of new Set(g.index.array)){
  const key=xyz(p,i).join();
  const j=ids.get(key)??i;
  index[i]=j;
  if(i!==j){
   for(const a of [skinIndex,skinWeight,normal,color,campusOcclusion]){
    for(let k=0;k<a.itemSize;k++)assert.equal(a.getComponent(i,k),a.getComponent(j,k));
   }
  }
  ids.set(key,j);
 }
 for(let k=0;k<g.index.count;k++){
  const a=index[g.index.getX(k)],b=index[g.index.getX(k%3===2?k-2:k+1)];
  assert.notEqual(a,b);
  const rev=a>b,key=rev?b+','+a:a+','+b;
  const list=sides.get(key)??[0,0];
  list[+rev]++;
  sides.set(key,list);
 }
 for(const pair of sides.values())assert.deepEqual(pair,[1,1]);
}

for(const role of ['boy','girl','glasses','ponytail','male']){
 const adult=role==='male';
 for(const lids of adult?[false]:[false,true]){
  test(role+' continuous shading, protected optics and closed cuffs, lids '+lids,async t=>{
   const name=(adult?'teacher-':'student-')+role+'300';
   const {scene}=await loadGeometry(name+'.glb');
   const mesh=scene.getObjectByName(name);
   const original=new Set(mesh.geometry.index.array);
   if(lids)fitStudentLids(scene,role);
   const rim=new Set([...mesh.geometry.index.array].filter(i=>!original.has(i)));
   if(lids)assert.ok(rim.size>0);
   if(!adult)roundStudentEyes(scene,role);
   const g=mesh.geometry,src=g.clone(),hands=scene.getObjectByName('Hands')?.geometry;
   const oldHand=hands?.clone();
   if(!adult){
    fitStudentWrists(scene,role);
    const closed=hands.index;
    fitStudentWrists(scene,role);
    assert.equal(hands.index,closed);
   }
   const before=hands?.index;
   const cast=prepareCast300(scene);
   assert.equal(hands?.index,before);
   t.after(()=>cast.dispose());
   for(const [k,a] of Object.entries(src.attributes)){
    if(['position','normal','color','_garment'].includes(k))continue;
    assert.deepEqual(g.getAttribute(k).array,a.array,k);
   }
   assert.deepEqual(g.index.array,src.index.array);
   const {position,normal,uv,color,campusOcclusion,castSkin,_garment}=g.attributes;
   const seen=new Map();
   let splits=0,eyes=0,processed=0;
   for(const i of new Set(g.index.array)){
    const len=Math.hypot(...xyz(normal,i));
    assert.ok(Math.abs(len-1)<.015,'bad shading normal '+i);
    if(uv.getY(i)>.5||rim.has(i)){
     eyes++;
     for(const a of ['position','normal','color'])assert.deepEqual(xyz(g.attributes[a],i),xyz(src.attributes[a],i));
    }
    if(castSkin.getX(i)&&!rim.has(i)&&Math.abs(color.getX(i)-src.attributes.color.getX(i))>.003)processed++;
    if(_garment?.getW(i)>0){
     const key=xyz(position,i).join(),j=seen.get(key);
     for(let a=0;a<3;a++)assert.equal(_garment.getComponent(i,a),src.attributes._garment.getComponent(i,a));
     if(j!==undefined){
      assert.deepEqual(xyz(normal,i),xyz(normal,j));
      assert.equal(campusOcclusion.getX(i),campusOcclusion.getX(j));
      assert.equal(_garment.getW(i),_garment.getW(j));
      splits++;
     }
     seen.set(key,i);
    }
   }
   assert.ok(eyes>100&&processed>90);
   if(!adult){
    assert.ok(splits>180);
    checkPalms(hands);
    for(const key of ['position','skinIndex','skinWeight'])assert.deepEqual(hands.attributes[key].array,oldHand.attributes[key].array);
    assert.deepEqual(hands.index.array.subarray(0,oldHand.index.count),oldHand.index.array);
    assert.ok(hands.index.count>oldHand.index.count&&hands.index.count<=oldHand.index.count+3*40);
   }
   // Reusing a character must not progressively wash out the colours.
   const data=[normal,color,campusOcclusion,_garment,hands?.index,hands?.attributes.normal].filter(Boolean);
   const saved=data.map(a=>a.array.slice());
   const clone=prepareCast300(scene.clone());
   t.after(()=>clone.dispose());
   for(let i=0;i<data.length;i++)assert.deepEqual(data[i].array,saved[i]);
  });
 }
}

test('the actor shadow comparison follows quality switches and leaves the world, view hands and night shader alone',async t=>{
 const {scene}=await loadGeometry('student-boy300.glb');
 const main=scene.getObjectByName('student-boy300');
 roundStudentEyes(scene,'boy');
 fitStudentWrists(scene,'boy');
 const cast=prepareCast300(scene);
 t.after(()=>{setCharacterClassroomDay(false);cast.dispose();});
 const sun=new T.DirectionalLight();
 Object.assign(sun.shadow.camera,{left:-19,right:19,near:1,far:65});
 const source=T.ShaderChunk.shadowmap_pars_fragment;
 const view=new T.Mesh(main.geometry,main.material.clone());
 view.material.userData.sceneDaylight=true;
 delete view.material.userData.smoothCastShadow;
 view.userData.characterSurface=true;
 scene.add(view);
 function shader(mesh){
  const s={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader};
  mesh.material.onBeforeCompile(s);
  return s;
 }
 setCharacterClassroomDay(true,sun);
 setCharacterNight(scene,false,true);
 const day=shader(main);
 // The tube pass reads diffuseColor and normal *after* daylight. Cover
 // both halves of the neckline, including the painted area on the shirt.
 assert.equal(day.fragmentShader.match(/shadeThroat\([^;]*outgoingLight,diffuseColor\.rgb,normal\);/g)?.length,2);
 assert.match(day.fragmentShader,/smoothstep\(-actorDepthSpan,actorDepthSpan,depth-compare\)/);
 assert.match(day.fragmentShader,/smoothstep\(-actorDepthSpan,actorDepthSpan,compare-depth\)/);
 sun.shadow.mapSize.set(2048,2048);
 const high=day.uniforms.actorDepthSpan.value;
 sun.shadow.mapSize.set(1024,1024);
 assert.ok(high>0&&high<day.uniforms.actorDepthSpan.value);
 assert.doesNotMatch(shader(view).fragmentShader,/smoothstep\(-actorDepthSpan/);
 setCharacterNight(scene,true);
 assert.doesNotMatch(shader(main).fragmentShader,/actorDepthSpan/);
 assert.equal(T.ShaderChunk.shadowmap_pars_fragment,source);
});

test('an unsupported or incomplete cast geometry is left alone',()=>{
 const g=new T.BufferGeometry();
 finishCastSurface(g,'boy',1);
 finishCastSurface(g,'other',1);
 assert.equal(g.index,null);
 assert.deepEqual(g.attributes,{});
});
