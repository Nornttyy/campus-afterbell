// Bake short-range cosine weighted visibility in bind space after tailoring.
// node tools/bake-cast366.mjs from the repository root. No DCC dependencies.
import {readFile,writeFile} from 'node:fs/promises';
import {Box3,Vector3,Ray} from '../dist/vendor/three.module.js';
import {GLTFLoader} from '../dist/vendor/addons/loaders/GLTFLoader.js';
import {shapeBody366} from '../dist/cast-body366.js';
import {shapeHair366} from '../dist/cast-hair366.js';

function tree(tris) {
 const bounds=new Box3();
 for(const tri of tris) bounds.expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c);
 if(tris.length<=8)return {bounds,tris};
 const s=bounds.getSize(new Vector3()),axis=s.x>s.y&&s.x>s.z?'x':s.y>s.z?'y':'z';
 tris.sort((a,b)=>a.center[axis]-b.center[axis]);
 const mid=tris.length>>1;
 return {bounds,l:tree(tris.slice(0,mid)),r:tree(tris.slice(mid))};
}
const hit=new Vector3(),ray=new Ray();
function nearest(node,limit){
 if(!node.bounds.containsPoint(ray.origin) && (!ray.intersectBox(node.bounds,hit)||ray.origin.distanceToSquared(hit)>limit*limit))return limit;
 if(!node.tris)return nearest(node.r,nearest(node.l,limit));
 for(const {a,b,c} of node.tris){
  if(ray.intersectTriangle(a,b,c,false,hit))limit=Math.min(limit,ray.origin.distanceTo(hit));
 }
 return limit;
}
const samples=96;
const directions=Array.from({length:samples},(_,i)=>{
 const r=Math.sqrt((i+.5)/samples),a=i*2.399963229728653;
 return [r*Math.cos(a),r*Math.sin(a),Math.sqrt(1-r*r)];
});
const axisY=new Vector3(0,1,0),axisX=new Vector3(1,0,0);
function bake(mesh,role,palm=false){
 const geo=mesh.geometry,unit=palm?.001:mesh.userData.unitScale*(role==='male'?.00182:.00145);
 if(!palm){shapeBody366(geo,role,unit);shapeHair366(geo,role,unit);}
 const {position,normal,uv}=geo.attributes,ids=geo.index.array;
 const pts=Array.from({length:position.count},(_,i)=>new Vector3().fromBufferAttribute(position,i).divideScalar(unit));
 // In the rest pose the sleeves hang beside the torso. Visibility across
 // those two moving islands would leave a sleeve print as the arm lifts.
 const pattern=geo.attributes._garment;
 const sleeves=pts.map((p,i)=>pattern&&pattern.getW(i)>0&&Math.abs(640*pattern.getX(i)-320)>148);
 const tris=[],neighbors=pts.map(()=>new Set());
 for(let k=0;k<ids.length;k+=3){
  const i=ids[k],j=ids[k+1],m=ids[k+2],a=pts[i],b=pts[j],c=pts[m];
  tris.push({a,b,c,sleeve:sleeves[i]||sleeves[j]||sleeves[m],center:a.clone().add(b).add(c).multiplyScalar(1/3)});
  neighbors[i].add(j).add(m);neighbors[j].add(i).add(m);neighbors[m].add(i).add(j);
 }
 const core=tree(tris.filter(t=>!t.sleeve)),arms=pattern?tree(tris.filter(t=>t.sleeve)):null;
 const values=pts.map((p,i)=>{
  if(!neighbors[i].size||uv?.getY(i)>.5)return 0;
  const root=sleeves[i]?arms:core;
  const n=new Vector3().fromBufferAttribute(normal,i).normalize();
  const tx=new Vector3().crossVectors(Math.abs(n.y)<.95?axisY:axisX,n).normalize(),ty=new Vector3().crossVectors(n,tx);
  ray.origin.copy(p).addScaledVector(n,palm?.72:1.8);
  // Do not bake distant arm or leg shadows into the fabric when it moves.
  // Hands are separate meshes in metres. Limit the bake to the nearby
  // creases between fingers. Moving them must not reveal an old sleeve.
  const reach=palm?38:role==='male'?(p.y>685?76:43):p.y>599?94:67;
  let blocked=0;
  for(const [u,v,z] of directions){
   ray.direction.copy(n).multiplyScalar(z).addScaledVector(tx,u).addScaledVector(ty,v);
   const t=nearest(root,reach)/reach;
   blocked+=(1-t)*(1-t)*(1+2*t);
  }
  // Fine fabric self-intersections under the pocket and cuff should
  // not be as deep as the space between the neck and the chin.
  const weight=palm?1:role==='male'?(p.y>684?1:.57):(p.y>600?1:.75);
  return weight*blocked/samples;
 });
 const filtered=values.map((v,i)=>{
  let sum=0,w=0;
  for(const j of neighbors[i]){
   const weight=1/(1+pts[j].distanceToSquared(pts[i])/324);
   sum+=weight*values[j];w+=weight;
  }
  return w ? .72*v+.28*sum/w:v;
 });
 // On the school uniforms, bridge duplicate vertices along colour cuts.
 // Dampen isolated occlusion peaks that reach across large shoulder faces.
 // This is done once at export. Retain the original hand, shoe and head bakes.
 if(pattern&&!palm&&role!=='male'){
  const groups=new Map(),at=[];
  for(let i=0;i<pts.length;i++){
   if(!neighbors[i].size||pattern.getW(i)<=0||pts[i].y<140)continue;
   const key=pts[i].toArray().join(',');
   if(!groups.has(key))groups.set(key,{ids:[],near:new Set(),n:new Vector3(),value:0});
   const g=groups.get(key);
   at[i]=g;
   g.ids.push(i);
   g.n.add(new Vector3().fromBufferAttribute(normal,i));
   g.value+=Math.min(filtered[i],.45);
  }
  for(const g of groups.values()){
   g.n.normalize();
   g.value/=g.ids.length;
   for(const i of g.ids)for(const k of neighbors[i])if(at[k]&&at[k]!==g)g.near.add(at[k]);
  }
  for(let pass=0;pass<4;pass++){
   for(const g of groups.values()){
    let sum=0,total=0;
    for(const b of g.near){
     const d2=pts[g.ids[0]].distanceToSquared(pts[b.ids[0]]);
     const w=(.22+.78*Math.max(0,g.n.dot(b.n)))/(1+d2/1764);
     sum+=w*b.value;total+=w;
    }
    g.next=(.68*g.value+sum)/(.68+total);
   }
   for(const g of groups.values())g.value=g.next;
  }
  for(const g of groups.values())for(const i of g.ids)filtered[i]=g.value;
 }
 // Split seams must keep identical visibility on both sides.
 const same=new Map();
 return filtered.map((v,i)=>{
  const p=pts[i],key=[p.x,p.y,p.z,uv?.getY(i)>.5].map(Number).map(n=>n.toFixed(3)).join(',');
  if(!same.has(key))same.set(key,v);
  return Math.round(Math.min(1,same.get(key))*63);
 });
}
let output='// Generated by tools/bake-cast366.mjs. One 6-bit visibility loss per vertex.\nexport const castCavities={\n';
for(const role of ['boy','glasses','girl','ponytail','male']){
 const file=role==='male'?'teacher-male':'student-'+role;
 const bin=await readFile(new URL('../dist/assets/models/'+file+'300.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength),'');
 const mesh=scene.getObjectsByProperty('isSkinnedMesh',true).find(m=>m.userData.cast300===role);
 function emit(name,values){
  console.log(name,values.length,Math.max(...values));
  output+=' '+name+":"+JSON.stringify(values.map(n=>String.fromCharCode(48+n)).join(''))+",\n";
 }
 emit(role,bake(mesh,role));
 if(role!=='male')emit(role+'Palm',bake(scene.getObjectByName('Hands'),role,true));
}
await writeFile(new URL('../dist/cast-cavities366.js',import.meta.url),output+'};\n');
