import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {fittedStudent} from './fitted-student199.mjs';
import {createRiggedStudent} from '../dist/student-assets.js';

test('the short haircut has continuous coverage across the brow and nape in the classroom mesh',async()=>{
 const source=await fittedStudent('student-girl-v4','girl');
 const actor=createRiggedStudent(source,{variant:'girl',seated:false,metric:true});
 const front=new T.MeshBasicMaterial({side:T.FrontSide});
 try{
  const skin=actor.group.getObjectByProperty('isSkinnedMesh',true);
  const shell=actor.group.getObjectByName('student-sclera-shell');
  const shader={uniforms:{},vertexShader:'',fragmentShader:''};
  skin.material.onBeforeCompile(shader);
  const parts=[skin,shell].map(m=>{
   const shape=new T.Mesh(m.geometry,front);
   shape.matrixWorld.copy(shader.uniforms.faceRestFromLocal.value);
   return shape;
  });
  const ray=new T.Raycaster();
  for(const [side,sign,start,end] of [['brow',1,1.511,1.543],['nape',-1,1.226,1.303]]){
   ray.ray.direction.set(0,0,-sign);
   for(let row=0;row<=8;row++)for(let col=-10;col<=10;col++){
    const x=col*.01,y=start+(end-start)*row/8;
    ray.ray.origin.set(x,y,sign*.5);
    const hit=ray.intersectObjects(parts,false)[0];
    assert.ok(hit&&hit.point.z*sign>.13,side+' is open at '+x+', '+y);
   }
  }
 }finally{front.dispose();actor.dispose();}
});
