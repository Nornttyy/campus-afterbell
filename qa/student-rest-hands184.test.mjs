import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {Ray,Vector3} from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {applyClassShape} from '../dist/model-delivery93.js';
import {fitUniform} from '../dist/uniform-detail102.js';
import {createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';

const pack=await readFile(new URL('../dist/assets/models/class-shapes103.bin',import.meta.url));
const start=pack.readUInt32LE(0),table=JSON.parse(pack.toString('utf8',4,start));
const indices=new Uint16Array(pack.buffer,pack.byteOffset+start,(pack.length-start)/2);

function visibleSkin(actor){
  const cloth=[],hands=[[],[]];
  actor.group.updateMatrixWorld(true);
  actor.group.traverse(mesh=>{
    // The re-bound cast stores the original hand skin separately from the uniform.
    if(mesh.morphTargetDictionary?.SeatedJacket===undefined&&mesh.name!=='Hands')return;
    mesh.skeleton.update();
    const {index,attributes:{skinWeight,skinIndex}}=mesh.geometry;
    const points=[],trunk=[];
    for(const i of new Set(index.array)){
      const point=mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld);
      let strongest=0;
      for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,strongest))strongest=j;
      const bone=mesh.skeleton.bones[skinIndex.getComponent(i,strongest)].name;
      points[i]=point;
      trunk[i]=!/(Hand|Arm|Shoulder|Head|Neck)/.test(bone);
      if(bone.includes('Hand'))hands[Number(bone.includes('Left'))].push(point);
    }
    for(let i=0;i<index.count;i+=3){
      const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)];
      if(ids.every(k=>trunk[k]))cloth.push(ids.map(k=>points[k]));
    }
  });
  return {cloth,hands};
}

for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
  test(variant+' keeps both relaxed hands outside the fitted jacket and trousers',async()=>{
    const source=await loadGeometry(file+'.glb');
    applyClassShape(source,table[file],indices);
    fitUniform(source.scene,variant);
    const actor=createRiggedStudent(source,{variant,seated:false});
    try{
      actor.setMood('resting');
      for(let i=0;i<90;i++)actor.update(i/60);
      const {cloth,hands}=visibleSkin(actor),ray=new Ray(),hit=new Vector3();
      for(const [side,vertices] of hands.entries()){
        let closest=Infinity;const sign=side?1:-1;
        ray.direction.set(-sign,0,0);
        for(const p of vertices){
          ray.origin.set(sign,p.y,p.z);
          for(const triangle of cloth)if(ray.intersectTriangle(...triangle,false,hit))
            closest=Math.min(closest,sign*(p.x-hit.x));
        }
        assert.ok(closest>=0&&closest<.025,'hand-to-clothing gap '+closest+' m');
      }
    }finally{actor.dispose();}
  });
}
