// Measure all rigs in the same unarmed standing pose. Do not attach
// any props or sample hand animation keys from other students.
import {resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadGeometry} from '../qa/gltf-geometry.mjs';
import {createRiggedStudent} from '../dist/student-assets.js';

const source=resolve(process.argv[2]);
const models=fileURLToPath(new URL('../dist/assets/models',import.meta.url));
const result={};
for(const variant of ['boy','glasses','girl','ponytail']){
 const name='student-'+variant+'300';
 const sourceModel=await loadGeometry(relative(models,resolve(source,name+'.glb')));
 const actor=createRiggedStudent(sourceModel,{variant,seated:false,seed:3});
 actor.setMood('resting');
 actor.setMotion({seated:false,speed:0,using:false,carrying:false});
 for(let i=1;i<=15;i++){
  actor.update(i/60);
  actor.group.updateMatrixWorld(true);
 }
 const mesh=actor.group.getObjectByName(name);
 const world=mesh.matrixWorld.clone().multiply(mesh.bindMatrixInverse);
 result[variant]=mesh.skeleton.bones.map((b,i)=>({
  name:b.name.replace(/^mixamorig[:_]?/,''),
  pose:world.clone().multiply(b.matrixWorld).multiply(mesh.skeleton.boneInverses[i]).multiply(mesh.bindMatrix).toArray()
 }));
 actor.dispose();
}
console.log(JSON.stringify(result));

