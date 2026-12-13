import * as T from './vendor/three.module.js';

// Hair vertices selected on student-girl-v4's authored UV atlas, little-endian
// bit order. Vertex IDs survive both the original and classroom index buffers.
// Mixed triangles (skin at the hairline) remain connected to the original face.
const bobSelection='AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgNkAAAAAAEDz////fwEA+P//////TwQAAHgAABYAAAAAAAAAAAAAgP//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9//////5//////7////////////3/sP//////////////y8AQAAAAAAAAAAAAAAAAAAAAAAAAAAA/////////////98PAID///////8Hj/T//////////3////////////////////////////8DAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOD/////fwH//+/p///////////v9//fAPt/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAID////////3+/7//////////////////////9//////+w8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==';

function bobSurface(){
 const points=[],tones=[],occlusion=[],indices=[];
 const uvHair=[.2280826,.0921907],uvEar=[.8317871,.17456055];
 const smooth=T.MathUtils.smoothstep;
 const add=(p,uv,ao)=>{points.push(...p);tones.push(...uv);occlusion.push(ao);return points.length/3-1;};
 // Keep all notch and ear controls. The old uniform ring also inserted
 // redundant points just 1–3 degrees away, all the way up the crown.
 const angles=new Set();
 const parts=[-31,-8,22];
 for(const cut of parts)for(const offset of [-3,0,3])angles.add(cut+offset);
 for(const edge of [-57,-50,-47,47,50,57])angles.add(edge);
 for(let d=65;d<=105;d+=10){angles.add(d);angles.add(-d);}
 const controls=[...angles];
 for(let a=-180;a<180;a+=12){
  if(Math.abs(a)>=65&&Math.abs(a)<=105)continue;
  if(controls.every(c=>Math.abs(c-a)>3))angles.add(a);
 }
 const ringAngles=[...angles].sort((a,b)=>a-b);
 const rings=[];
 // A single continuous cap, with thickness around its straight hem. At the
 // temples the hem turns down from the bangs to the side panels.
 for(let row=0;row<11;row++){
  const ring=[];
  for(const deg of ringAngles){
   const a=deg*Math.PI/180,side=smooth(Math.abs(deg),47,57);
   const notch=parts.reduce((h,cut)=>Math.max(h,.009*(1-smooth(Math.abs(deg-cut),0,3))),0);
   // The bob wraps forward at the cheeks and turns under the nape.
   // Keep the temple opening in the same angular sector as the ear.
   const nape=smooth(Math.abs(deg),96,166);
   const hem=T.MathUtils.lerp(1.553+notch-.009*Math.sin(a),1.206+.023*smooth(Math.abs(deg),57,105)+.009*nape,side);
   const topRadius=.298-.008*Math.cos(a);
   const edgeRadius=.297-.035*side-.021*nape;
   // Turn the back edge inward to meet the neck. The old upward hem
   // exposed the open boundary left by the original hair triangles.
   const underTurn=.042*smooth(Math.abs(deg),96,134);
   const profile=[
    [hem+.022-underTurn,edgeRadius-.071,.50],[hem+.002,edgeRadius-.017,.38],
    [hem+.003,edgeRadius,.17],[hem+Math.min(.018,(1.616-hem)*.095),edgeRadius+.004,.06],
    [T.MathUtils.lerp(hem,1.616,.20),T.MathUtils.lerp(edgeRadius,topRadius,.36)+.011*side,.065],
    [T.MathUtils.lerp(hem,1.616,.435),T.MathUtils.lerp(edgeRadius,topRadius,.59)+.014*side,.018],
    [T.MathUtils.lerp(hem,1.616,.70),T.MathUtils.lerp(edgeRadius,topRadius,.78)+.009*side,.005],
    [1.616,topRadius,0],[1.678,.273,0],[1.725,.221,0],[1.754,.136,0]
   ];
   const [y,radius,ao]=profile[row];
   const cheek=side*(1-nape)*(1-smooth(y,1.31,1.62));
   const r=radius+.003*cheek*Math.cos(3*a+.5);
   const x=Math.sin(a)*r*(1+.005*Math.cos(4*a));
   const z=-.046+Math.cos(a)*r*(1+.005*Math.cos(4*a))+.018*smooth(y,1.62,1.78);
   ring.push(add([x,y,z],uvHair,ao));
  }
  if(rings.length){
   const below=rings.at(-1);
   for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length;
    const left=ringAngles[i],right=ringAngles[j];
    const aperture=(left>=65&&right<=105||left>=-105&&right<=-65)&&right>left;
    if((row===5||row===6)&&aperture)continue;
    indices.push(below[i],below[j],ring[i],below[j],ring[j],ring[i]);
   }
  }
  rings.push(ring);
 }
 const underneath=add([0,1.295,-.048],uvHair,.58),first=rings[0];
 for(let i=0;i<first.length;i++)indices.push(first[i],underneath,first[(i+1)%first.length]);
 const crown=add([0,1.770,-.027],uvHair,0),last=rings.at(-1);
 for(let i=0;i<last.length;i++)indices.push(last[i],last[(i+1)%last.length],crown);
 // The old locks shared triangles with the forehead. Removing them left
 // openings down to the inside of the cap. Roll the skin back into the brow
 // above the sockets and under both temples, using the same head binding.
 const forehead=[
  [1.491,.179],[1.503,.191],[1.514,.195],[1.533,.198],
  [1.555,.201],[1.578,.193],[1.599,.167]
 ];
 // Keep tighter spacing over the bridge and where the brow rolls back.
 const brow=[0,.018,.036,.057,.082,.105,.129,.15,.168];
 const halfColumns=brow.length-1,stride=halfColumns*2+1;
 for(const [y,front] of forehead){
  for(let column=-halfColumns;column<=halfColumns;column++){
   const x=Math.sign(column)*brow[Math.abs(column)];
   const bridge=.004*(1-smooth(Math.abs(x),.012,.055))*(1-smooth(y,1.510,1.535));
   const z=front+bridge-1.84*x*x-.058*smooth(Math.abs(x),.133,.168);
   // The brow and the original bridge share one shade under the fringe.
   const i=add([x,y,z],uvEar,.043);
   if(column>-halfColumns&&y>forehead[0][0])indices.push(i-stride-1,i-stride,i-1,i-stride,i,i-1);
  }
 }
 // Rebuild the side panel around the ear. Each perimeter point is shared
 // with the surrounding hair. The helix rolls out in front of the opening
 // and shades a shallow concha, with a narrower, hanging lobe below.
 for(const sign of [-1,1]){
  const firstDegree=sign<0?-105:65;
  const start=ringAngles.indexOf(firstDegree),segments=4;
  const around=[];
  for(let u=0;u<=segments;u++)around.push([u,0]);
  around.push([segments,1]);
  for(let u=segments;u>=0;u--)around.push([u,2]);
  around.push([0,1]);
  const boundary=around.map(([u,v])=>rings[4+v][start+u]);
  const outline=around.map(([u,v])=>{
   const a=Math.atan2(v-1,2*u/segments-1);
   return [Math.cos(a),Math.sin(a)];
  });
  const patch=(u,v,depth,uv,ao)=>{
   const col=Math.min(Math.floor(u*segments),segments-1),row=Math.min(Math.floor(2*v),1);
   const fu=u*segments-col,fv=2*v-row,left=start+col;
   const lo=rings[4+row],hi=rings[5+row];
   const pos=[0,1,2].map(k=>T.MathUtils.lerp(
    T.MathUtils.lerp(points[3*lo[left]+k],points[3*lo[left+1]+k],fu),
    T.MathUtils.lerp(points[3*hi[left]+k],points[3*hi[left+1]+k],fu),fv));
   const a=(firstDegree+40*u)*Math.PI/180;
   pos[0]+=Math.sin(a)*depth;pos[2]+=Math.cos(a)*depth;
   return add(pos,uv,ao);
  };
  const loop=(scale,depth,uv,shade,forward=0,up=0)=>outline.map(([dx,dy])=>{
   const lobe=Math.max(0,-dy),front=-sign*dx;
   const u=.50+sign*.075+scale*(.192*(1-.21*lobe)*dx-sign*.065*dy)-sign*forward;
   const v=.54+scale*(.340*dy)+up;
   return patch(u,v,depth(dx,dy,front),uv,shade(dx,dy,front));
  });
  const join=(outer,inner)=>{
   for(let i=0;i<outer.length;i++){
    const j=(i+1)%outer.length;
    indices.push(outer[i],outer[j],inner[i],outer[j],inner[j],inner[i]);
   }
  };
  const wall=loop(.985,()=>-.009,uvHair,()=>.40);
  join(boundary,wall);
  const root=loop(.985,()=>-.009,uvEar,()=>.34);
  const helix=loop(.91,(x,y,front)=>.027+.006*Math.max(0,y)+.012*front,uvEar,()=>.045);
  const fold=loop(.60,(x,y,front)=>.023+.012*front,uvEar,()=>.055,-.011,-.011);
  const basin=loop(.32,(x,y)=>.013-.004*y,uvEar,()=>.26,-.021,.016);
  join(root,helix);join(helix,fold);join(fold,basin);
  const center=patch(.50+sign*.094,.548,.011,uvEar,.23);
  for(let i=0;i<basin.length;i++)indices.push(basin[i],basin[(i+1)%basin.length],center);
 }
 const surface=new T.BufferGeometry();
 surface.setAttribute('position',new T.Float32BufferAttribute(points,3));
 surface.setIndex(indices);surface.computeVertexNormals();
 // The tight fringe cuts and the broad panels meet at very unequal triangles.
 // Use the radial profile for the outer cloth-like sweep instead of letting
 // the larger triangle on one side tilt the highlight along each seam.
 const normals=surface.attributes.normal,positions=surface.attributes.position;
 const prev=new T.Vector3(),next=new T.Vector3(),direction=new T.Vector3(),n=new T.Vector3();
 for(let row=3;row<rings.length;row++)for(let j=0;j<ringAngles.length;j++){
  const a=ringAngles[j]*Math.PI/180,k=rings[row][j];
  prev.fromBufferAttribute(positions,rings[row-1][j]);
  next.fromBufferAttribute(positions,row+1<rings.length?rings[row+1][j]:crown);
  direction.subVectors(next,prev);
  const slope=-(direction.x*Math.sin(a)+direction.z*Math.cos(a))/Math.max(.008,direction.y);
  n.set(Math.sin(a),slope,Math.cos(a)).normalize();
  normals.setXYZ(k,n.x,n.y,n.z);
 }
 return {surface,tones,occlusion};
}

export function refitSchoolBob(mesh){
 const g=mesh.geometry;
 if(g.userData.schoolBob||g.attributes.position.count!==5977)return;
 const head=mesh.skeleton.bones.findIndex(b=>b.name.endsWith('Head'));
 if(head<0)return;
 const mask=Uint8Array.from(atob(bobSelection),c=>c.charCodeAt(0));
 const isHair=id=>Boolean(mask[id>>3]&(1<<(id&7)));
 const {surface,tones,occlusion}=bobSurface(),index=g.index.array,kept=[];
 for(let i=0;i<index.length;i+=3){
  if(!isHair(index[i])||!isHair(index[i+1])||!isHair(index[i+2]))kept.push(index[i],index[i+1],index[i+2]);
 }
 const original=g.attributes.position.count,inverse=mesh.matrixWorld.clone().invert();
 const p=new T.Vector3(),pos=g.attributes.position;
 // At the brow a single vertex can belong to two UV islands. If the
 // haircut selected just the hair copy, both copies must stay on the skin.
 // Otherwise the split opens a pinhole through to the inside of the head.
 const skinEdges=new Set();
 const key=i=>pos.getX(i)+','+pos.getY(i)+','+pos.getZ(i);
 for(let i=0;i<original;i++)if(!isHair(i)){
  p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
  if(p.y>1.39&&p.z>.10&&Math.abs(p.x)<.18)skinEdges.add(key(i));
 }
 // Tuck remnants of the old pointed side locks under the new hem. Their
 // mixed skin triangles seal the inside rim when seen from below.
 for(let i=0;i<original;i++)if(isHair(i)&&!skinEdges.has(key(i))){
  p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
  p.x*=.89;p.z=-.046+(p.z+.046)*.89;
  p.y=1.48+(p.y-1.48)*.85;p.applyMatrix4(inverse);
  pos.setXYZ(i,p.x,p.y,p.z);
 }
 // Keep the upper bridge inside the rebuilt forehead. Shared UV
 // copies are adjusted together, above the visible part of either eye.
 for(let i=0;i<original;i++){
  p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
  if(p.y<1.467||p.y>1.556||Math.abs(p.x)>.040||p.z<.186)continue;
  const edge=1-T.MathUtils.smoothstep(Math.abs(p.x),.012,.040);
  const brow=T.MathUtils.smoothstep(p.y,1.467,1.496)*edge;
  p.z-=brow*Math.max(0,p.z-.196);
  pos.setXYZ(i,...p.applyMatrix4(inverse).toArray());
 }
 surface.applyMatrix4(inverse);
 const count=surface.attributes.position.count;
 for(const [name,attr] of Object.entries(g.attributes)){
  const values=new T.BufferAttribute(new (attr.array??attr.data.array).constructor((original+count)*attr.itemSize),attr.itemSize,attr.normalized);
  for(let i=0;i<original;i++)for(let k=0;k<attr.itemSize;k++)values.setComponent(i,k,attr.getComponent(i,k));
  for(let i=0;i<count;i++)for(let k=0;k<attr.itemSize;k++){
   let value=0;
   if(surface.attributes[name])value=surface.attributes[name].getComponent(i,k);
   else if(name==='uv')value=tones[i*2+k];
   else if(name==='skinIndex'&&k===0)value=head;
   else if(name==='skinWeight'&&k===0)value=1;
   else if(name==='campusOcclusion')value=occlusion[i];
   values.setComponent(original+i,k,value);
  }
  g.setAttribute(name,values);
 }
 for(const id of surface.index.array)kept.push(original+id);
 g.setIndex(kept);g.computeBoundingBox();g.computeBoundingSphere();surface.dispose();g.userData.schoolBob=true;g.userData.bobVertexRange=[original,original+count];
}
