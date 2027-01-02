// Rebuild the classroom index pack with meshoptimizer 0.18.1. Source GLBs and
// their joint weights, UVs, clips and original vertex positions stay editable.
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {loadGeometry} from '../../qa/gltf-geometry.mjs';
import * as T from '../../dist/vendor/three.module.js';

// The varnished desk is an atlas of planar islands. Lock every UV boundary
// and only collapse interior edges whose replacement keeps the surface,
// winding and texture scale. A position-only reduction can fold a panel
// back over itself, especially along the sides of the drawer.
function planarDeskIndices(g){
 const {position,normal,uv}=g.attributes,index=g.index.array,count=position.count;
 const points=Array.from({length:count},(_,v)=>new T.Vector3().fromBufferAttribute(position,v));
 const normals=points.map((_,v)=>new T.Vector3().fromBufferAttribute(normal,v));
 const cross=(v,x,y)=>points[x].clone().sub(points[v]).cross(points[y].clone().sub(points[v]));
 const area=(v,x,y)=>(uv.getX(x)-uv.getX(v))*(uv.getY(y)-uv.getY(v))-(uv.getY(x)-uv.getY(v))*(uv.getX(y)-uv.getX(v));
 const aligned=(n,v,x,y)=>n.dot(normals[v])+n.dot(normals[x])+n.dot(normals[y])>0;
 const root=points.map((_,i)=>i);
 function find(i){while(i!==root[i]){root[i]=root[root[i]];i=root[i];}return i;}
 for(let k=0;k<index.length;k+=3){
  const a=find(index[k]);
  root[find(index[k+1])]=root[find(index[k+2])]=a;
 }
 const islands=new Map();
 for(let k=0;k<index.length;k+=3){
  const id=find(index[k]);
  if(!islands.has(id))islands.set(id,[]);
  islands.get(id).push([index[k],index[k+1],index[k+2]]);
 }
 function reduce(faces){
  if(faces.length<=3||faces.some(([v,x,y])=>!aligned(cross(v,x,y),v,x,y)))return faces;
  const edges=new Set(),fixed=new Set();
  for(const f of faces)for(let j=0;j<3;j++){
   const a=f[j],b=f[(j+1)%3],id=Math.min(a,b)*count+Math.max(a,b);
   if(!edges.delete(id))edges.add(id);
  }
  for(const e of edges){fixed.add(Math.floor(e/count));fixed.add(e%count);}
  for(;;){
   const fan=new Map();
   for(const f of faces)for(const v of f){
    if(!fan.has(v))fan.set(v,{faces:[],adj:new Set()});
    const part=fan.get(v);part.faces.push(f);
    for(const u of f)if(u!==v)part.adj.add(u);
   }
   const candidates=[];
   for(const [v,{faces:patch,adj}] of fan){
    if(fixed.has(v))continue;
    let best=Infinity,target=null;
    edge:for(const u of adj){
     // The common link of an interior edge must contain exactly two vertices.
     if([...adj].filter(w=>fan.get(u).adj.has(w)).length!==2)continue;
     const move=points[u].clone().sub(points[v]);
     let cost=move.length()*.00015,removed=0;
     for(const f of patch){
      const j=f.indexOf(v),x=f[(j+1)%3],y=f[(j+2)%3];
      const old=cross(v,x,y),size=old.length(),offset=Math.abs(old.normalize().dot(move));
      if(offset>1e-6)continue edge;
      cost=Math.max(cost,offset);
      if(x===u||y===u){removed++;continue;}
      const next=cross(u,x,y),tex=area(u,x,y),span=next.length();
      if(span<1e-8||tex>=-1e-11||next.normalize().dot(old)<.985||!aligned(next,u,x,y))continue edge;
      if(Math.abs(tex/span-area(v,x,y)/size)>Math.abs(tex/span)*.08)continue edge;
     }
     if(removed===2&&cost<best){best=cost;target=u;}
    }
    if(target!==null)candidates.push([v,target,best]);
   }
   if(!candidates.length)return faces;
   // Apply disjoint changes together, then recompute adjacency.
   const used=new Set(),collapse=new Map();
   for(const [v,u] of candidates.sort((a,b)=>a[2]-b[2])){
    if(used.has(v)||used.has(u))continue;
    collapse.set(v,u);
    for(const k of [v,u]){used.add(k);for(const w of fan.get(k).adj)used.add(w);}
   }
   faces=faces.map(f=>f.map(v=>collapse.get(v)??v)).filter(([x,y,z])=>x!==y&&x!==z&&y!==z);
  }
 }
 return [...islands.values()].flatMap(part=>reduce(part).flat());
}


// With --office-desk-only, preserve previously baked characters and props
// verbatim. Only the desk needs its authored GLB for this repair.
const deskOnly=process.argv.includes('--office-desk-only');
const require=createRequire(import.meta.url);
const simplifier=deskOnly?null:require(process.argv[2]||'meshoptimizer').MeshoptSimplifier;
if(simplifier)await simplifier.ready;
const base=new URL('../../dist/assets/',import.meta.url);
const output=new URL('models/class-shapes103.bin',base);
const previous=deskOnly?await readFile(output):null;
const offset=previous?.readUInt32LE(0);
const existing=previous?JSON.parse(previous.toString('utf8',4,offset)):null;
const files=Object.keys(existing||JSON.parse(await readFile(new URL('stream93/models.json',base),'utf8')));
const officeDesk='office-desk-v67';
if(deskOnly&&!existing[officeDesk])throw Error('Office desk missing from class mesh pack');
const directory={},chunks=[];let count=0;
for(const file of files){
 if(deskOnly&&file!==officeDesk){
  const parts={};
  for(const [id,[start,size,source,vertices]] of Object.entries(existing[file])){
   const bytes=previous.subarray(offset+start*2,offset+(start+size)*2);
   if(bytes.length!==size*2)throw Error('Truncated mesh pack for '+file);
   parts[id]=[count,size,source,vertices];chunks.push(bytes);count+=size;
  }
  directory[file]=parts;continue;
 }
 if(/hand-|^desk-|^chair-/.test(file))continue;
 const model=await loadGeometry(file+'.glb'),parts={};
 model.scene.updateMatrixWorld(true);
 model.scene.traverse(node=>{
  if(!node.isMesh)return;
  const g=node.geometry,pos=g.attributes.position;if(!g.index||g.index.count<600)return;
  const {meshes,primitives}=model.parser.associations.get(node)||{};
  if(meshes===undefined||primitives===undefined)throw Error('Missing primitive id '+file);
  const old=g.index.array,points=new Float32Array(pos.count*3),fixed=[],body=[],p=new T.Vector3();
  const joints=g.attributes.skinIndex,weights=g.attributes.skinWeight;
  const protect=new Uint8Array(pos.count);
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i);p.toArray(points,i*3);
   if(!joints)continue;
   p.applyMatrix4(node.matrixWorld);
   const teacher=file==='teacher-v2';
   const face=p.z>(teacher ? .08 : .05)&&p.y>(teacher?1.48:1.18)&&p.y<(teacher?2.03:file.includes('ponytail')?1.45:1.52);
   if(face)protect[i]=1;
   // Side-view ears and weighted hinge rings need their original edges.
   // A triangle spanning one of these bends appears as a flat flap in motion.
   const ear=Math.abs(p.x)>(teacher?.195:.18)&&p.y>(teacher?1.65:1.28)&&p.y<(teacher?1.90:1.50)&&p.z>-.115&&p.z<.07;
   if(ear)protect[i]=1;
   let dominant=0,hinge=false;
   for(let j=0;j<4;j++){
    const bone=node.skeleton.bones[joints.getComponent(i,j)];
    const weight=weights.getComponent(i,j);
    if(weight>.05&&/Hand/.test(bone.name))protect[i]=1;
    if(weight>.10&&/Shoulder|Arm|Leg/.test(bone.name))hinge=true;
    dominant=Math.max(dominant,weight);
   }
   if(hinge&&dominant<.80)protect[i]=1;
  }
  for(let i=0;i<old.length;i+=3){
   const target=protect[old[i]]||protect[old[i+1]]||protect[old[i+2]]?fixed:body;
   target.push(old[i],old[i+1],old[i+2]);
  }
  const fraction=joints ? .47 : .45;
  const reduced=file===officeDesk&&node.name==='office-desk-body'?planarDeskIndices(g):
   simplifier.simplify(new Uint32Array(body),points,3,3*Math.floor(body.length*fraction/3),joints ? .008 : .012,['LockBorder'])[0];
  const size=reduced.length+fixed.length;if(size>=old.length*.98)return;
  if(pos.count>65535)throw Error('Primitive too large for short indices');
  const indices=Uint16Array.from([...reduced,...fixed]);
  parts[meshes+'/'+primitives]=[count,indices.length,old.length,pos.count];
  chunks.push(Buffer.from(indices.buffer));count+=indices.length;
 });
 if(Object.keys(parts).length)directory[file]=parts;
}
const meta=Buffer.from(JSON.stringify(directory)),head=Buffer.alloc(4+meta.length+(meta.length%2));
head.writeUInt32LE(head.length,0);meta.copy(head,4);if(meta.length%2)head[head.length-1]=32;
const pack=Buffer.concat([head,...chunks]);
if(deskOnly&&!directory[officeDesk]?.['0/0'])throw Error('Desk shape was not rebuilt');
await writeFile(output,pack);
for(const [file,parts] of Object.entries(directory)){
 const total=k=>Object.values(parts).reduce((n,v)=>n+v[k]/3,0);console.log(file,total(2),'->',total(1));
}
