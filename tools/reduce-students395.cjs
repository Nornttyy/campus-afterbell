// Offline authoring step. Run with meshoptimizer 0.18.1, the previous
// assets/models directory and a separate output directory. Then run
// tools/bake-cast366.mjs on the resulting shipping assets.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const opt=require('meshoptimizer/meshopt_simplifier.js');
const [src,dst]=process.argv.slice(2);
assert.ok(src&&dst,'Expected v394 input directory and a separate output directory');
const roles={
 boy:[1735,2197,2251],girl:[1734,2185,2295],ponytail:[1706,2346,2346],glasses:[1554,1965,2045]
};
function topology(ids,keys){
 const edges=new Map(),faces=new Set();
 for(let i=0;i<ids.length;i+=3){
  const [a,b,c]=[keys[ids[i]],keys[ids[i+1]],keys[ids[i+2]]].sort((a,b)=>a-b);
  const face=a+','+b+','+c;
  if(a===b||b===c||faces.has(face))return null;
  faces.add(face);
  for(const edge of [65536*a+b,65536*b+c,65536*a+c])edges.set(edge,(edges.get(edge)||0)+1);
 }
 const open=[];
 for(const [edge,count] of edges){
  if(count>2)return null;
  if(count===1)open.push(edge);
 }
 return open.sort((a,b)=>a-b).join(',');
}
function reduce(role,positions,indices,uv,unit,correctives){
 const [start,end,jacket]=roles[role],parts={detail:[],head:[],cap:[],collar:[],cloth:[]};
 const ids=new Map(),keys=Array.from({length:positions.length/3},(_,i)=>{
  const id=positions.subarray(i*3,i*3+3).join(',');
  if(!ids.has(id))ids.set(id,i);
  return ids.get(id);
 });
 const skin=new Set(keys.filter((_,i)=>uv[i*2+1]<.5));
 function part(i){
  const x=Math.abs(positions[3*i])/unit,y=positions[i*3+1]/unit,z=positions[i*3+2]/unit;
  if(i>=start&&i<end)return 'cap';
  if((i>=end&&i<jacket)||i<24)return 'detail';
  // The outside of the bob-haired student's cuffs and hem set the
  // hand-to-fabric distance at rest. Preserve the contact band.
  if(role==='girl'&&i>=jacket&&y>=345&&y<=425&&x>102)return 'detail';
  if(i>=jacket)return y>=660||correctives.has(i)?'detail':y>604&&x<74?'collar':'cloth';
  // Preserve the eyelid and pupil centres, lip opening and teeth.
  if(z>96&&x<61&&y>687&&y<738)return 'detail';
  if(uv[i*2+1]>.5&&(role==='glasses'||!skin.has(keys[i])))return 'detail';
  return 'head';
 }
 for(let i=0;i<indices.length;i+=3){
  const t=[indices[i],indices[i+1],indices[i+2]];
  const region=t.map(part);
  // Keep the upper lid tight beneath the two low fringes. Thin
  // lid triangles would otherwise collapse into the surrounding cheek.
  const brow=(role==='girl'||role==='ponytail')&&t.some(i=>uv[i*2+1]>.5&&positions[i*3+1]/unit>842);
  const group=brow?'detail':region.includes('head')?'head':region.every(s=>s===region[0])?region[0]:'detail';
  parts[group].push(...t);
 }
 const out=[...parts.detail],summary={detail:out.length/3};
 // Retain original endpoints. Vertex numbers are also the rig's material
 // masks, garment templates and seated correction keys. Lock cut borders
 // and check every welded edge, including seams split by material.
 for(const [key,keep,tolerance] of [['head',.43,.0032],['cap',.43,.006],['collar',.63,.0013],['cloth',.395,.003]]){
  const before=new Uint32Array(parts[key]),boundary=topology(before,keys);
  assert.notEqual(boundary,null);
  let after=before;
  for(let rate=keep;rate<1;rate+=.035){
   const [candidate]=opt.simplify(before,positions,3,3*Math.ceil(rate*before.length/3),tolerance,['LockBorder']);
   if(topology(candidate,keys)===boundary){after=candidate;break;}
  }
  out.push(...after);
  summary[key]=before.length/3+'->'+after.length/3;
 }
 assert.equal(topology(out,keys),topology(indices,keys));
 const eyes=[0,0];
 for(const i of new Set(out))if(uv[2*i+1]>.5)eyes[Number(positions[3*i]>0)]++;
 console.log(role,indices.length/3,'->',out.length/3,eyes.join('/'),JSON.stringify(summary));
 return new indices.constructor(out);
}
// Work in the author's head coordinates. Use a continuous falloff over
// the face and its split UV edges so the shell stays joined at the socket.
function shape(role,positions,unit){
 const [start,end,jacket]=roles[role];
 const ramp=(lo,hi,x)=>{const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));return t*t*(3-2*t)};
 for(let i=24;i<jacket;i++){
  if(i>=start&&(i<end||role!=='boy'))continue;
  const k=i*3,x=positions[k]/unit,y=positions[k+1]/unit,z=positions[k+2]/unit,a=Math.abs(x);
  const front=ramp(65,108,z);
  const chin=(1-ramp(685,762,y))*ramp(618,661,y)*ramp(34,95,z);
  let X=x,Y=y,Z=z;
  if(role==='boy'){
   // Carry the tooth row and the neighboring skin with the upper lip.
   const lip=front*(1-ramp(32,61,a))*(1-ramp(9,35,Math.abs(y-712)));
   Y+=lip*(3.3+.56*(y-712))+chin*6;
   Z+=lip*1.4;
   X+=x*(.025*lip-.013*chin);
  }else if(role==='girl'){
   const eye=ramp(711,759,y)*(1-ramp(850,892,y))*ramp(52,92,z);
   X+=Math.sign(x)*(a-62)*.048*ramp(0,16,a)*(1-ramp(108,134,a))*eye;
   // Flatten the oval slightly without moving the iris centre. Spread
   // the outside cheek into the bob, fading to zero above the bangs.
   Y-=(.038+.086*ramp(10,44,Math.abs(a-62)))*(y-804)*eye;
   const outer=ramp(102,131,a)*ramp(642,726,y)*(1-ramp(835,872,y));
   X+=Math.sign(x)*9*outer*ramp(32,79,z);
   Y+=chin*3.0+5.7*front*(1-ramp(15,42,a))*(1-ramp(4,24,Math.abs(y-713)));
   Z+=front*(1-ramp(21,36,a))*(1-ramp(4,18,Math.abs(y-713)));
   X+=x*.116*ramp(624,689,y)*(1-ramp(721,774,y))*ramp(5,86,z);
  }else if(role==='ponytail'){
   X+=x*.037*chin;
   Y+=chin*4;
  }else{
   X-=x*.032*chin;
  }
  positions[k]=X*unit;positions[k+1]=Y*unit;positions[k+2]=Z*unit;
 }
}
function build(role){
 const name='student-'+role+'300.glb',buffer=fs.readFileSync(path.join(src,name)),size=buffer.readUInt32LE(12);
 const gltf=JSON.parse(buffer.subarray(20,20+size)),binary=buffer.subarray(28+size);
 const prim=gltf.meshes[0].primitives[0];
 const original={boy:6696,girl:6666,ponytail:6808,glasses:6272};
 assert.equal(gltf.accessors[prim.indices].count,3*original[role],'Use the v394 source GLBs, before reduction');
 const unit=gltf.nodes.find(n=>n.extras?.cast300===role).extras.unitScale*.00145;
 function attr(i){
  const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView];
  const Type={5121:Uint8Array,5123:Uint16Array,5126:Float32Array}[a.componentType];
  assert.ok(!v.byteStride&&!a.byteOffset);
  return new Type(binary.buffer,binary.byteOffset+v.byteOffset,a.count*({VEC3:3,VEC4:4,VEC2:2,SCALAR:1})[a.type]);
 }
 const pos=attr(prim.attributes.POSITION),uv=attr(prim.attributes.TEXCOORD_0);
 const index=gltf.accessors[prim.indices];
 // A straight shin has very little quadric error. Lock the support
 // ring explicitly. It bears weight when the knee bends to sit down.
 const joints=attr(prim.attributes.JOINTS_0),weights=attr(prim.attributes.WEIGHTS_0);
 const knees=gltf.skins[0].joints.map(j=>gltf.nodes[j].name.endsWith('KneeSupport'));
 const correctives=new Set();
 for(let i=0;i<joints.length;i++)if(knees[joints[i]]&&weights[i]>.01)correctives.add(i>>2);
 assert.ok(correctives.size>0);
 const faces=reduce(role,pos,attr(prim.indices),uv,unit,correctives);
 shape(role,pos,unit);
 const box=gltf.accessors[prim.attributes.POSITION];
 for(let i=0;i<3;i++){
  const axis=pos.filter((_,j)=>j%3===i);
  box.min[i]=Math.min(...axis);box.max[i]=Math.max(...axis);
 }
 index.count=faces.length;
 const chunks=[];
 let off=0;
 gltf.bufferViews.forEach((view,i)=>{
  const data=i===index.bufferView?Buffer.from(faces.buffer):binary.subarray(view.byteOffset,view.byteOffset+view.byteLength);
  const padding=(4-off%4)%4;
  chunks.push(Buffer.alloc(padding),data);off+=padding;
  view.byteOffset=off;view.byteLength=data.length;off+=data.length;
 });
 gltf.buffers[0].byteLength=off;
 chunks.push(Buffer.alloc((4-off%4)%4));
 const raw=Buffer.concat(chunks),text=Buffer.from(JSON.stringify(gltf)),n=Math.ceil(text.length/4)*4;
 const head=Buffer.alloc(28+n,32);
 buffer.copy(head,0,0,20);
 head.writeUInt32LE(head.length+raw.length,8);head.writeUInt32LE(n,12);
 text.copy(head,20);head.writeUInt32LE(raw.length,20+n);head.writeUInt32LE(0x004e4942,24+n);
 fs.writeFileSync(path.join(dst,name),Buffer.concat([head,raw]));
}
opt.ready.then(()=>{
 assert.notEqual(path.resolve(src),path.resolve(dst));
 fs.mkdirSync(dst,{recursive:true});
 for(const role of Object.keys(roles))build(role);
});
