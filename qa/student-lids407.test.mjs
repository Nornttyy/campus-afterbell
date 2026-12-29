import test from 'node:test';
import assert from 'node:assert/strict';
import {loadGeometry} from './gltf-geometry.mjs';
import {prepareCast300} from '../dist/cast300.js';
import {modelTriangles} from '../dist/model-budget64.js';
import {fitStudentLids} from '../dist/student-lids407.js';
import {workshopBody} from '../dist/workshop-head310.js';

for(const [role,budget] of Object.entries({boy:8000,girl:7991,ponytail:7965,glasses:7666})){
 test(role+' preview fits only two closed upper lids to the existing head',async t=>{
  const name='student-'+role+'300';
  const {scene}=await loadGeometry(name+'.glb');
  const mesh=scene.getObjectByName(name),source=mesh.geometry;
  const unit=mesh.userData.unitScale*.00145;
  const old=source.index.array,visible=new Set(old);
  const hands=scene.getObjectByName('Hands'),lens=scene.getObjectByName('Lenses');
  const palm=hands.geometry,glass=lens?.geometry;
  fitStudentLids(scene,role);
  const g=mesh.geometry;
  assert.notEqual(g,source);
  fitStudentLids(scene,role);
  assert.equal(mesh.geometry,g);
  assert.equal(hands.geometry,palm);
  assert.equal(lens?.geometry,glass);
  assert.ok(modelTriangles(scene)<=budget*.69);
  assert.deepEqual(g.index.array.subarray(0,old.length),old);
  function sameVisible(a,b){
   assert.equal(a.count,b.count);
   for(const id of visible)for(let j=0;j<a.itemSize;j++){
    const k=id*a.itemSize+j;
    assert.equal(a.array[k],b.array[k]);
   }
  }
  for(const [k,a] of Object.entries(source.attributes))sameVisible(a,g.attributes[k]);
  for(const [k,list] of Object.entries(source.morphAttributes))
   list.forEach((a,i)=>sameVisible(a,g.morphAttributes[k][i]));
  const extra=g.index.array.subarray(old.length),added=new Set(extra);
  const {position:p,normal,uv,skinIndex,skinWeight,_garment}=g.attributes;
  const counts=[0,0],edges=new Map();
  for(const i of added){
   assert.ok(!visible.has(i));
   assert.match(mesh.skeleton.bones[skinIndex.getX(i)].name,/Head$/);
   assert.equal(skinWeight.getX(i),1);
   assert.equal(uv.getX(i),1);
   assert.equal(uv.getY(i),0);
   assert.equal(_garment.getW(i),0);
   assert.ok(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<1e-5);
   const x=Math.abs(p.getX(i)/unit),y=p.getY(i)/unit,z=p.getZ(i)/unit;
   assert.ok(x>12&&x<117&&y>805&&y<862&&z>85&&z<144);
   counts[Number(p.getX(i)>0)]++;
  }
  assert.ok(counts[0]>0&&counts[0]===counts[1]);
  for(let k=0;k<extra.length;k+=3){
   for(let j=0;j<3;j++){
    const a=extra[k+j],b=extra[k+(j+1)%3];
    assert.notEqual(a,b);
    assert.ok(p.getX(a)*p.getX(b)>0);
    const key=Math.min(a,b)+','+Math.max(a,b);
    const dirs=edges.get(key)??[];
    dirs.push(a<b);
    edges.set(key,dirs);
   }
  }
  for(const dirs of edges.values()){
   assert.equal(dirs.length,2);
   assert.notEqual(dirs[0],dirs[1]);
  }
  assert.equal(added.size-edges.size+extra.length/3,4);
  const effects=prepareCast300(scene);
  t.after(()=>effects.dispose());
  for(const i of added)assert.equal(g.attributes.castSkin.getX(i),1);
  effects.update({stunned:true,inkLeft:2},1,true);
  assert.deepEqual(effects.diagnostics(),{closed:1,ink:1});
  effects.update({},1,true);
  assert.deepEqual(effects.diagnostics(),{closed:0,ink:0});
  assert.deepEqual(effects.eyes.diagnostics().gaze,[0,0]);
  assert.deepEqual(workshopBody(g,role,unit).index.array,workshopBody(source,role,unit).index.array);
 });
}
