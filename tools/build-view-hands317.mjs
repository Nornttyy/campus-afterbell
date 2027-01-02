// node tools/build-view-hands317.mjs
// Original four-digit view meshes. Reuse only the skeleton, bind matrices
// and coordinate conventions of the existing gameplay rigs. Units here: mm.
import {readFileSync,writeFileSync} from 'node:fs';
import {Vector3,BufferGeometry,Float32BufferAttribute,Color,SRGBColorSpace} from '../dist/vendor/three.module.js';
const model=name=>new URL('../dist/assets/models/'+name+'.glb',import.meta.url);
const vector=(...v)=>new Vector3(...v);
const fade=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

// Wrist to knuckles: height, half breadth, half thickness, corner rounding.
const student={
 palm:[[-70,36,30,.29],[-67,39,33,.28],[-61,39,33,.28],[-48,34,28,.28],[-37,35,29,.25],
       [-20,53,36,.20],[1,67,40,.16],[24,73,41,.14],[46,74,42,.14],[72,74,35,.10]],
 // Long digit sections are [x,y,z,r]. Last point is the end, not a section.
 digits:[
 [[-49,87,-12,24],[-50,104,-25,24],[-50,128,-40,23],[-50,143,-45,21],[-50,151,-47,15],[-50,155,-48]],
 [[1,94,-8,25],[2,115,-19,25],[3,141,-33,24],[4,158,-41,23],[4,168,-44,15],[4,172,-45]],
 [[47,84,-16,24],[51,103,-31,25],[54,121,-48,26],[56,137,-58,24],[56,145,-62,15],[56,149,-63]],
 [[77,11,-16,27],[87,21,-28,26],[98,32,-38,23],[104,38,-42,16],[109,42,-45]]],
 bends:[[66,92,112],[76,103,129],[62,81,103],[55,72,91]],
 tint:[244,194,171]
};
const teacher={
 palm:[[-60,40,34,.29],[-57,43,37,.28],[-51,43,37,.28],[-34,37,32,.29],[-16,43,35,.25],
       [12,70,43,.20],[40,82,47,.16],[69,87,48,.14],[96,88,46,.14],[121,83,36,.10]],
 digits:[
 [[-56,138,-17,24],[-57,157,-27,23],[-58,177,-37,22],[-58,193,-42,19],[-58,202,-43,11],[-58,205,-43]],
 [[0,144,-3,25],[-2,166,-8,24],[-2,195,-21,24],[-2,224,-27,22],[-2,237,-29,13],[-2,241,-30]],
 [[52,139,-14,24],[53,160,-23,24],[56,186,-36,23],[57,210,-46,21],[58,222,-48,12],[58,226,-48]],
 [[92,55,-19,30],[106,64,-32,28],[124,73,-40,23],[134,77,-42,14],[139,79,-43]]],
 bends:[[114,142,164],[125,162,189],[117,152,178],[67,87,110]],
 tint:[251,227,173]
};

// The same edge belongs to two patches. In particular there are no closed
// tubes pushed into the palm and no duplicate edges at the thumb saddle.
function buildCage(profile){
 const points=[],faces=[],sections=[];
 function add(x,y,z){return points.push(vector(x,y,z))-1;}
 function bridge(a,b,skip=[]){
  a.forEach((p,i)=>{const j=(i+1)%a.length;if(!skip.includes(i))faces.push([p,b[i],b[j],a[j]]);});
 }
 function cap(loop,center,top){
  loop.forEach((p,i)=>{const q=loop[(i+1)%loop.length];faces.push(top?[center,q,p]:[center,p,q]);});
 }
 const perimeter=[...[-1,-.68,-.34,0,.34,.68,1].map(u=>[u,-1]),[1,0],
                  ...[1,.68,.34,0,-.34,-.68,-1].map(u=>[u,1]),[-1,0]];
 const rings=profile.palm.map(([y,w,d,c],row)=>perimeter.map(([u,v],col)=>row===6&&col===7?null:add(
  w*u*(1-c*v*v),y,d*v*(1-c*u*u)-fade(0,profile.palm.at(-1)[0],y)*(4+6*u*u)
 )));
 cap(rings[0],add(0,profile.palm[0][0],0),false);
 for(let i=1;i<rings.length;i++)bridge(rings[i-1],rings[i],i===6||i===7?[6,7]:[]);
 const knuckle=rings.at(-1),[height,width]=profile.palm.at(-1);
 const middle=[knuckle[15],add(-width*.34,height,-5),add(width*.34,height,-5),knuckle[7]];
 const roots=[0,2,4].map((i,k)=>[knuckle[i],knuckle[i+1],knuckle[i+2],middle[k+1],
     knuckle[12-i],knuckle[13-i],knuckle[14-i],middle[k]]);
 roots.push([rings[7][6],rings[6][6],rings[5][6],rings[5][7],rings[5][8],rings[6][8],rings[7][8],rings[7][7]]);
 profile.digits.forEach((digit,k)=>{
  let loop=roots[k];
  sections[k]=[loop];
  for(const [x,y,z,r] of digit.slice(0,-1)){
   const next=loop.map((_,i)=>{
    const angle=(i-3)*Math.PI/4,u=r*Math.cos(angle),v=r*Math.sin(angle);
    return k===3?add(x+.36*u+.44*v,y-.933*u+.17*v,z+.88*v):add(x+u,y+.36*v,z+.95*v);
   });
   bridge(loop,next);loop=next;sections[k].push(loop);
  }
  const tip=add(...digit.at(-1));
  sections[k].push([tip]);cap(loop,tip,true);
 });
 // Assign each cross-section as a unit. The top of a flexing thumb
 // can overlap the base of the index in bind coordinates.
 const binding=points.map(({y})=>{
  const w=Array(17).fill(0);w[1]=fade(-32,4,y);w[0]=1-w[1];return w;
 });
 for(const [k,rings] of sections.entries()){
  const first=[8,5,2,14][k],thumb=k===3;
  for(const [j,loop] of rings.entries()){
   const [a,b,c]=profile.bends[k];
   const center=profile.digits[k][j-1];
   const s=j?center[thumb?0:1]:a;
   const f=j?1:thumb?.39:.42;
   const m=j?fade(b-16,b+16,s):0,t=j?fade(c-18,c+18,s):0;
   for(const [l,i] of loop.entries()){
    // Shared interdigital edges stay with the palm.
    if(!j&&!thumb&&((k<2&&l>=2&&l<=4)||(k>0&&(l===0||l>=6))))continue;
    const w=binding[i];
    w.fill(0);w[1]=1-f;w[first]=f*(1-m);w[first+1]=f*m*(1-t);w[first+2]=f*m*t;
   }
  }
 }
 return {points,faces,binding};
}

// One Catmull-Clark pass. Smooth the shared web and the rounded wrist bevel
// before skinning, so neither smoothing nor topology work runs in the game.
function subdivide({points,faces,binding}){
 const mean=list=>list.reduce((v,i)=>v.add(points[i]),vector()).divideScalar(list.length);
 const edges=new Map(),neighbors=points.map(()=>[]),incident=points.map(()=>[]);
 const centers=faces.map(mean),out=[],quads=[];
 const edge=(a,b)=>a<b?a+':'+b:b+':'+a;
 faces.forEach((face,i)=>face.forEach((a,j)=>{
  const b=face[(j+1)%face.length],id=edge(a,b);
  if(!edges.has(id))edges.set(id,{a,b,adj:[]});
  edges.get(id).adj.push(i);neighbors[a].push(b);incident[a].push(i);
 }));
 points.forEach((p,i)=>{
  const n=neighbors[i].length,avg=vector();
  for(const f of incident[i])avg.add(centers[f]);
  out.push(avg.divideScalar(n).add(mean(neighbors[i])).addScaledVector(p,n-2).divideScalar(n));
 });
 for(const e of edges.values()){
  if(e.adj.length!==2)throw Error('Unpaired edge '+e.a+','+e.b);
  e.id=out.push(points[e.a].clone().add(points[e.b]).add(centers[e.adj[0]]).add(centers[e.adj[1]]).multiplyScalar(.25))-1;
 }
 faces.forEach((face,i)=>{
  const center=out.push(centers[i])-1;
  const loop=face.map((p,j)=>edges.get(edge(p,face[(j+1)%face.length])).id);
  face.forEach((p,j)=>quads.push([p,loop[j],center,loop[(j+face.length-1)%face.length]]));
 });
 const weights=[...binding];
 for(const {a,b,id} of edges.values())weights[id]=binding[a].map((v,k)=>(v+binding[b][k])*.5);
 for(const f of faces)weights.push(binding[f[0]].map((_,k)=>f.reduce((sum,i)=>sum+binding[i][k],0)/f.length));
 // Soften the weight boundary across the thenar pad and knuckles. Do
 // this on the surface, never between fingers that are close in space.
 const adjacent=out.map(()=>[]);
 for(const face of quads)face.forEach((v,k)=>adjacent[v].push(face[(k+1)%4]));
 const soft=weights.map((row,v)=>row.map((w,b)=>{
  const neighbors=adjacent[v],sum=neighbors.reduce((a,j)=>a+weights[j][b],0);
  return .48*w+.52*sum/neighbors.length;
 }));
 // Tiny edges at the thumb web need nearly identical joint influences.
 // Diffuse over the actual triangulation in rest space, never across gaps
 // between curled fingers. Keep the four-influence limit for the final bake.
 const links=out.map(()=>new Map());
 for(const [a,b,c,d] of quads){
  for(const [i,j] of [[a,b],[b,c],[c,d],[d,a],[a,c]]){
   const weight=1/Math.max(1,out[i].distanceToSquared(out[j])); // mm²
   links[i].set(j,weight);links[j].set(i,weight);
  }
 }
 let relaxed=soft;
 for(let pass=0;pass<4;pass++){
  relaxed=relaxed.map((row,i)=>{
   const sum=row.map(()=>0);
   let total=0;
   for(const [j,weight] of links[i]){
    total+=weight;
    for(let k=0;k<row.length;k++)sum[k]+=weight*relaxed[j][k];
   }
   return row.map((w,k)=>.36*w+.64*sum[k]/total);
  });
 }
 return {points:out,faces:quads,weights:relaxed};
}

function skin(influence){
 const pairs=influence.map((weight,index)=>[index,weight]);
 pairs.sort((a,b)=>b[1]-a[1]);
 const top=pairs.slice(0,4),total=top.reduce((sum,pair)=>sum+pair[1],0);
 return {ids:top.map(pair=>pair[0]),weights:top.map(pair=>pair[1]/total)};
}
function meshData(profile,mirror){
 const {points,faces,weights:bindings}=subdivide(buildCage(profile));
 const positions=[],indices=[],joints=[],weights=[],colors=[];
 for(const [a,b,c,d] of faces)indices.push(...(mirror?[a,c,b,a,d,c]:[a,b,c,a,c,d]));
 for(const [i,p] of points.entries()){
  if(!Number.isFinite(p.x+p.y+p.z))throw Error("Invalid vertex");
  positions.push(p.x*(mirror?-.001:.001),p.y*.001,p.z*.001);
  const binding=skin(bindings[i]);
  joints.push(...binding.ids);weights.push(...binding.weights);
 }
 const geometry=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(positions,3)).setIndex(indices);
 geometry.computeVertexNormals();geometry.computeBoundingBox();
 const normals=geometry.attributes.normal;
 points.forEach(({x,y,z},i)=>{
  const web=Math.exp(-(((Math.abs(x)-profile.palm.at(-1)[1]/3)/13)**2+((y-profile.palm.at(-1)[0])/22)**2));
  const n=vector().fromBufferAttribute(normals,i);
  const cap=fade(-.5,-1,n.y)*(1-fade(-59,-46,y));
  const rim=1-Math.abs(n.z);
  const underside=fade(0,-.93,n.z);
  const finger=fade(profile.palm.at(-1)[0]-21,profile.palm.at(-1)[0]+6,y);
  const crease=fade(45,78,x)*fade(profile.palm[7][0]+35,profile.palm[6][0],y)*fade(-25,-10,z);
  const warmth=(.43*rim+.58*underside+.34*(1-fade(-55,-27,y))+.54*web+
    .70*rim*finger+.40*crease)*(1-.90*cap);
  const [r,g,b]=profile.tint;
  const tone=new Color().setRGB((r-31*warmth)/255,(g-43*warmth)/255,(b-36*warmth)/255,SRGBColorSpace);
  colors.push(...tone.toArray().map(v=>Math.round(v*255)),255);
 });
 return {positions,indices,normals:normals.array,joints,weights,colors,box:geometry.boundingBox};
}
function exportHand(role,side,profile){
 const source=(role==='teacher'?'teacher-hand-'+side+'-v1':'ponytail-hand-'+side+'-v2');
 const bytes=readFileSync(model(source)),size=bytes.readUInt32LE(12);
 const {asset,scene,scenes,nodes,skins,accessors,bufferViews}=JSON.parse(bytes.subarray(20,20+size));
 const ibm=accessors[skins[0].inverseBindMatrices],view=bufferViews[ibm.bufferView];
 const offset=28+size+(view.byteOffset||0)+(ibm.byteOffset||0);
 const matrices=bytes.subarray(offset,offset+ibm.count*64);
 const data=meshData(profile,side==='right'),bin=[],views=[],attrs=[];
 let length=0;
 function append(array,componentType,type,num,options={}){
  const buffer=Buffer.from(array.buffer,array.byteOffset,array.byteLength);
  const bufferView=views.push({buffer:0,byteOffset:length,byteLength:buffer.length})-1;
  const pad=Buffer.alloc((4-buffer.length%4)%4);
  bin.push(buffer,pad);length+=buffer.length+pad.length;
  return attrs.push({bufferView,componentType,type,count:array.length/num,...options})-1;
 }
 const attributes={
  POSITION:append(new Float32Array(data.positions),5126,'VEC3',3,{min:data.box.min.toArray(),max:data.box.max.toArray()}),
  NORMAL:append(data.normals,5126,'VEC3',3),
  COLOR_0:append(new Uint8Array(data.colors),5121,'VEC4',4,{normalized:true}),
  JOINTS_0:append(new Uint8Array(data.joints),5121,'VEC4',4),
  WEIGHTS_0:append(new Float32Array(data.weights),5126,'VEC4',4)
 };
 const indices=append(new Uint16Array(data.indices),5123,'SCALAR',1);
 skins[0].inverseBindMatrices=append(matrices,5126,'MAT4',64);
 const name=role+'-hand-'+side+'-317',cut=profile.palm[0][0]*.001;
 const meta=asset.extras.characters40;
 Object.assign(meta,{viewHand:317,parts:'Four-digit palm with integrated short wrist',proximalCutY:cut,forearmLength:-cut,capDepth:.003,rigSource:source});
 delete meta.sourceSHA256;
 asset.generator='Campus view hands 317';
 const gltf={asset,scene,scenes,nodes,skins,accessors:attrs,bufferViews:views,buffers:[{byteLength:length}],
   meshes:[{name,primitives:[{attributes,indices,material:0}]}],
   materials:[{name:role+'-view-skin',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:1}}]};
 // Corrective shape for the teacher's closed left hand. The input is in
 // bind space and follows the vertex order above. Keep the neutral hand,
 // weights and bone transforms identical for all other actions.
 if(name==='teacher-hand-left-317'){
  const source=JSON.parse(readFileSync(new URL('./torch-wrap460.json',import.meta.url),'utf8'));
  if(source.length*3!==data.positions.length)throw Error('Refit TorchWrap after changing the view hand topology');
  const offsets=new Float32Array(source.length*3),normals=new Float32Array(source.length*3);
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const [i,row] of source.entries())for(let k=0;k<3;k++){
   // Three position deltas in hundredths of a millimetre and three
   // normal deltas in ten-thousandths of a unit per vertex.
   const d=offsets[i*3+k]=row[k]/100000;
   normals[i*3+k]=row[3+k]/10000;
   min[k]=Math.min(min[k],d);max[k]=Math.max(max[k],d);
  }
  const mesh=gltf.meshes[0];
  mesh.extras={targetNames:['TorchWrap']};
  mesh.weights=[0];
  mesh.primitives[0].targets=[{
   POSITION:append(offsets,5126,'VEC3',3,{min,max}),
   NORMAL:append(normals,5126,'VEC3',3)
  }];
  gltf.buffers[0].byteLength=length;
 }
 const json=Buffer.from(JSON.stringify(gltf)),pad=Buffer.alloc((4-json.length%4)%4,32);
 const jsonLength=json.length+pad.length;
 const header=ints=>Buffer.from(new Uint32Array(ints).buffer);
 const result=Buffer.concat([header([0x46546c67,2,28+jsonLength+length,jsonLength,0x4e4f534a]),json,pad,header([length,0x004e4942]),...bin]);
 writeFileSync(model(name),result);
 console.log(name,result.length+' bytes',data.indices.length/3+' triangles');
}
for(const side of ['left','right']){
 exportHand('student',side,student);
 exportHand('teacher',side,teacher);
}
