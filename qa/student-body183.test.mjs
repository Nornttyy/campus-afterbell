import assert from 'node:assert/strict';
import test from 'node:test';
import {Vector3} from '../dist/vendor/three.module.js';
import {fitUniform} from '../dist/uniform-detail102.js';
import {createRiggedStudent} from '../dist/student-assets.js';
import {SOURCE_STUDENTS as STUDENT_ASSETS} from './source-students40.mjs';
import {loadGeometry} from './gltf-geometry.mjs';

for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
  test(variant+' wears a longer, fuller jacket that gathers on sitting',async()=>{
    const source=await loadGeometry(file+'.glb');
    fitUniform(source.scene,variant);
    const fittings=[];
    source.scene.traverse(mesh=>{
      if(mesh.morphTargetDictionary?.SeatedJacket!==undefined)fittings.push({geometry:mesh.geometry,bind:mesh.matrixWorld.clone(),index:mesh.morphTargetDictionary.SeatedJacket});
    });
    const actor=createRiggedStudent(source,{variant,seated:false});
    try{
      const jackets=[];
      actor.group.traverse(mesh=>{if(mesh.morphTargetDictionary?.SeatedJacket!==undefined)jackets.push(mesh);});
      assert.ok(jackets.length>0);
      let drop=0,gather=0,spread=0;
      for(const {geometry,bind,index} of fittings){
        assert.ok(geometry.morphTargetsRelative);
        const from=new Vector3(),standing=new Vector3(),seated=new Vector3();
        const folds=geometry.morphAttributes.position[index];
        for(let i=0;i<folds.count;i++){
          from.fromBufferAttribute(geometry.attributes.campusPaintPosition,i).applyMatrix4(bind);
          standing.fromBufferAttribute(geometry.attributes.position,i).applyMatrix4(bind);
          seated.fromBufferAttribute(geometry.attributes.position,i);
          seated.x+=folds.getX(i);seated.y+=folds.getY(i);seated.z+=folds.getZ(i);seated.applyMatrix4(bind);
          if(from.y>1.22||from.y<.16)assert.ok(from.distanceToSquared(standing)<1e-10);
          if(from.y<.60||from.y>.93||from.z<0)continue;
          drop=Math.max(drop,from.y-standing.y);
          gather=Math.max(gather,seated.y-standing.y);
          spread=Math.max(spread,Math.abs(standing.x)-Math.abs(from.x));
        }
      }
      assert.ok(drop>.075&&gather>.068&&spread>.017,JSON.stringify({drop,gather,spread}));
      let t=0;
      for(const seated of [false,true,false]){
        actor.setMotion({seated});
        for(let i=0;i<100;i++)actor.update(t+=1/60);
        for(const mesh of jackets)assert.ok(Math.abs(mesh.morphTargetInfluences[mesh.morphTargetDictionary.SeatedJacket]-Number(seated))<.001);
      }
    }finally{actor.dispose();}
  });
}
