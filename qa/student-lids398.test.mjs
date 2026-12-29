import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {prepareCast300} from '../dist/cast300.js';

const roles=['boy','girl','glasses','ponytail'];
async function inspectStudent(role,t){
 const {scene}=await loadGeometry('student-'+role+'300.glb');
 const cast=prepareCast300(scene);
 t.after(()=>cast.dispose());
 const mesh=scene.getObjectByName('student-'+role+'300');
 const {attributes:a,index}=mesh.geometry;
 const point=i=>new Vector3().fromBufferAttribute(a.position,i).divideScalar(mesh.userData.unitScale*.00145);
 return {a,point,ids:Array.from(new Set(index.array)),ix:index.array,bones:mesh.skeleton.bones};
}

for(const role of roles){
 test(role+' has two forward rolled upper lids bound to the head, including behind lenses',async t=>{
  const {a,ids,ix,point,bones}=await inspectStudent(role,t);
  const {uv,castSkin,skinIndex,skinWeight,normal}=a;
  const key=i=>point(i).toArray().join(',');
  const skin=new Map(ids.filter(i=>castSkin.getX(i)).map(i=>[key(i),i]));
  for(const i of ids){
   if(!(castSkin.getX(i)||uv.getY(i)>.5))continue;
   const v=point(i);
   if(v.y<742||v.y>875)continue;
   assert.match(bones[skinIndex.getX(i)].name,/Head$/);
   assert.ok(skinWeight.getX(i)>.999);
  }
  const adjacent=new Map();
  for(let k=0;k<ix.length;k+=3){
   const tri=Array.from(ix.subarray(k,k+3));
   if(!tri.every(i=>castSkin.getX(i)))continue;
   const [p,q,r]=tri.map(point);
   if((p.y+q.y+r.y)/3<742||Math.min(p.z,q.z,r.z)<60)continue;
   const avg=tri.reduce((n,i)=>n.add(new Vector3().fromBufferAttribute(normal,i)),new Vector3());
   assert.ok(q.sub(p).cross(r.sub(p)).dot(avg)>0,'folded lid or brow '+tri);
   for(const i of tri){
    if(!adjacent.has(i))adjacent.set(i,new Set());
    for(const j of tri)adjacent.get(i).add(j);
   }
  }
  for(const side of [-1,1]){
   const white=ids.filter(i=>uv.getY(i)>.5&&side*point(i).x>0);
   const seam=white.map(i=>skin.get(key(i))).filter(i=>i!==undefined);
   assert.ok(seam.length>=16,'missing shared eye contour');
   const high=Math.max(...seam.map(i=>point(i).y));
   const front=Math.max(...white.map(i=>point(i).z));
   for(const i of seam.filter(i=>point(i).y>high-1.5)){
    const p=point(i);
    const lip=Array.from(adjacent.get(i)||[],point).find(q=>
     Math.abs(q.x-p.x)<1.5&&q.y<p.y-1&&q.z>p.z+4);
    assert.ok(lip,'upper lid must turn down and forward at '+i);
    assert.ok(front>lip.z+2,'eye dome must remain visible in profile');
   }
  }
 });
}

test('boy hair sweeps forward with the tip below the crown',async t=>{
 const {ids,point}=await inspectStudent('boy',t);
 const hair=ids.filter(i=>i>=1735&&i<2197).map(point);
 const tip=hair.reduce((a,b)=>a.z>b.z?a:b);
 const height=Math.max(...hair.map(v=>v.y));
 assert.ok(tip.z>178&&tip.y>945&&height-tip.y>15);
});

test('school uniform colour cuts share baked occlusion on both sides',async t=>{
 for(const role of roles){
  const {a,ids,point}=await inspectStudent(role,t);
  const samples=new Map();
  let shared=0;
  for(const i of ids){
   if(a._garment.getW(i)<=0||point(i).y<158)continue;
   const k=point(i).toArray().join(',');
   const ao=a.campusOcclusion.getX(i);
   if(samples.has(k)){
    assert.equal(ao,samples.get(k),role+' lighting split at '+k);
    shared++;
   }
   samples.set(k,ao);
  }
  assert.ok(shared>90);
  assert.ok(new Set(samples.values()).size>4,'retain soft folds on '+role);
 }
});
