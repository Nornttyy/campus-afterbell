import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {prepareCast300} from '../dist/cast300.js';

async function student(role,t){
 const {scene}=await loadGeometry('student-'+role+'300.glb');
 const mesh=scene.getObjectByName('student-'+role+'300');
 const g=mesh.geometry,unit=mesh.userData.unitScale*.00145;
 const original=g.attributes.position.clone();
 const cast=prepareCast300(scene);
 t.after(()=>cast.dispose());
 const {position:p,normal,castSkin,uv,skinIndex,skinWeight,_garment}=g.attributes;
 const active=Array.from(new Set(g.index.array));
 const point=(i,a=p)=>new Vector3().fromBufferAttribute(a,i).divideScalar(unit);
 return {g,p,original,normal,castSkin,uv,skinIndex,skinWeight,_garment,active,point};
}

for(const role of ['boy','girl']){
 test(role+' upper lids roll out over both whites with a welded, head-weighted edge',async t=>{
  const {g,castSkin,uv,skinIndex,skinWeight,active,point}=await student(role,t);
  const at=i=>point(i).toArray().join(',');
  const skin=new Map(active.filter(i=>castSkin.getX(i)).map(i=>[at(i),i]));
  const neighbors=new Map(active.map(i=>[i,new Set()]));
  const ix=g.index.array;
  for(let k=0;k<ix.length;k+=3){
   for(let j=0;j<3;j++){
    const a=ix[k+j],b=ix[k+(j+1)%3];
    neighbors.get(a).add(b);
    neighbors.get(b).add(a);
   }
  }
  for(const side of [-1,1]){
   const white=active.filter(i=>uv.getY(i)>.5&&side*point(i).x>0);
   const top=white.filter(i=>skin.has(at(i))&&point(i).y>838);
   assert.ok(top.length>=2,'no shared skin along upper edge');
   for(const w of top){
    const seam=skin.get(at(w));
    for(const attr of [skinIndex,skinWeight]){
     for(let k=0;k<4;k++)assert.equal(attr.getComponent(w,k),attr.getComponent(seam,k));
    }
    const a=point(seam);
    const overhang=[...neighbors.get(seam)].map(i=>point(i)).find(b=>
     Math.abs(b.x-a.x)<1.5&&b.y<a.y&&b.z>a.z+4);
    assert.ok(overhang,'lip must extend forward and down over the white');
    assert.ok(white.some(i=>point(i).z>overhang.z+2),'white must stay convex');
   }
  }
 });
}

for(const role of ['boy','girl','glasses','ponytail']){
 test(role+' keeps the collar together and shades the lower eye seam with cheek normals',async t=>{
  const {g,original,normal,castSkin,uv,_garment,active,point}=await student(role,t);
  const cloth=new Set(active.filter(i=>_garment.getW(i)>0));
  const collar=new Set(active.filter(i=>{
   const p=point(i,original);
   return !cloth.has(i)&&!castSkin.getX(i)&&p.y>605&&p.y<646&&i>4000;
  }));
  assert.ok(collar.size>30);
  for(const i of collar){
   const a=point(i,original),b=point(i);
   assert.ok(b.y>a.y+2&&Math.hypot(b.x,b.z)>Math.hypot(a.x,a.z));
   assert.ok(Math.abs(new Vector3().fromBufferAttribute(normal,i).length()-1)<.001);
  }
  const ix=g.index.array;
  for(let k=0;k<ix.length;k+=3){
   const n=[ix[k],ix[k+1],ix[k+2]].filter(i=>collar.has(i)).length;
   assert.ok(n===0||n===3,'collar split across a triangle');
  }
  const whites=new Set(active.filter(i=>uv.getY(i)>.5).map(i=>point(i).toArray().join(',')));
  for(const i of active){
   const p=point(i);
   if(!castSkin.getX(i)||p.y>783||p.z<108||!whites.has(p.toArray().join(',')))continue;
   assert.ok(normal.getY(i)>-.55,'downward-facing cheek fan');
  }
 });
}
