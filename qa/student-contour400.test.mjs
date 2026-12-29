import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {prepareCast300} from '../dist/cast300.js';

// Sample after the same shared-geometry transformations used in the classroom.
// Distances are in the unscaled head space of the student meshes.
async function head(t,role){
 const {scene}=await loadGeometry('student-'+role+'300.glb');
 const cast=prepareCast300(scene);
 t.after(()=>cast.dispose());
 const mesh=scene.getObjectByName('student-'+role+'300');
 const {attributes,index}=mesh.geometry;
 const unit=mesh.userData.unitScale*.00145;
 const point=i=>new Vector3().fromBufferAttribute(attributes.position,i).divideScalar(unit);
 const ids=[...new Set(index.array)];
 const face=ids.filter(i=>attributes.castSkin.getX(i)>.5).map(point);
 const [first,end]={boy:[1735,2197],girl:[1734,2185],ponytail:[1706,2346],glasses:[1554,1965]}[role];
 const hair=ids.filter(i=>i>=first&&i<end).map(point);
 return {face,hair,point};
}

test('boy nape tucks under a curved rear silhouette',async t=>{
 const {point}=await head(t,'boy');
 // Back meridian of the nine rings, excluding the inner hem.
 const depth=Array.from({length:8},(_,i)=>-point(1735+(i+1)*36+18).z);
 assert.ok(depth[2]-depth[0]>26&&depth[2]-depth[1]>9,'lower arc');
 assert.ok(depth[3]-depth[4]>6&&depth[4]-depth[5]>13,'upper arc');
 assert.ok(depth[5]>depth[6]&&depth[6]>depth[7]);
});

test('bob frames a shallow chin that rounds into the cheeks',async t=>{
 const {point}=await head(t,'girl');
 const pad=point(91),edge=point(93),cheek=point(114);
 assert.ok(pad.y>667&&edge.x>63);
 assert.ok(edge.y>pad.y&&edge.y-pad.y<10);
 assert.ok(cheek.y>edge.y+20&&cheek.x>edge.x+10);
 assert.ok(point(1844).y<cheek.y&&point(1844).x>cheek.x+30);
});

test('ponytail fringe fans out over the temples without losing the centre overhang',async t=>{
 const {hair}=await head(t,'ponytail');
 const fringe=hair.filter(p=>p.z>100&&p.y>850&&p.y<912);
 assert.ok(fringe.some(p=>Math.abs(p.x)<30&&p.z>165));
 for(const sign of [-1,1])assert.ok(fringe.some(p=>sign*p.x>138));
});

test('spectacles student has a short nape and receding lower chin',async t=>{
 const {face,hair}=await head(t,'glasses');
 const depth=(low,high)=>Math.max(...hair.filter(p=>p.y>low&&p.y<high).map(p=>-p.z));
 const chin=face.filter(p=>p.y>650&&p.y<680);
 assert.ok(depth(772,864)-depth(700,750)>25);
 assert.ok(chin.length>0&&Math.max(...chin.map(p=>p.z))<112);
});
