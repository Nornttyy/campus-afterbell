// The reduced student heads have different socket edges on the left and
// right. Replace only the UV-tagged whites, using the original boundary as
// the attachment. The shader still projects the pupils from the same anchors.
// Measurements in the GLB's bind coordinates. The rim depth is a quadratic
// across the curved face, and the apex retains the original forward reach.
const eyes={
 boy:     {rim:[65.75,805,43.40],apex:[61.5,149.86],depth:[121.5,15.8,8.7],vertices:4890,faces:627},
 girl:    {rim:[64.50,804,43.40],apex:[60.0,149.37],depth:[121.9,14.9,7.5],vertices:4835,faces:642},
 ponytail:{rim:[64.65,807,43.25],apex:[60.7,150.17],depth:[121.9,15.4,7.9],vertices:4893,faces:604},
 glasses: {rim:[65.70,805,18.16],apex:[63.9,132.78],depth:[119.6, 7.1,1.4],vertices:4575,faces:540}
};
// Vertex count, fraction of the arc, stagger in steps. A dense outer edge
// removes the long flats at the bottom without increasing the mesh budget.
const full=[[6,.18,0],[12,.34,0],[16,.50,.5],[22,.66,.5],[28,.82,.5],[46,1,0]];
const small=[[6,.27,.5],[14,.48,.5],[18,.75,.5],[32,1,0]];
const tau=2*Math.PI;

// Triangulate two rings of unequal sizes by advancing the nearer edge
// midpoint. Angles run from the top of the eye toward the temple.
function connect(a,b,tri){
 const angle=(ring,i)=>i<ring.length?ring[i].t:ring[0].t+tau;
 const midpoint=(ring,i)=>angle(ring,i)+angle(ring,i+1);
 let i=0,j=0;
 while(i<a.length||j<b.length){
  const x=a[i%a.length].id,y=b[j%b.length].id;
  if(j===b.length||(i<a.length&&midpoint(a,i)<midpoint(b,j))){
   i++;
   tri(x,a[i%a.length].id,y);
  }else{
   j++;
   tri(x,b[j%b.length].id,y);
  }
 }
}

// Run once per shared template, after optional lids and before cloning.
// Old UV splits stay separate. No material, skeleton or draw call is added.
export function roundStudentEyes(model,role){
 if(!Object.hasOwn(eyes,role))return;
 const mesh=model.getObjectByName('student-'+role+'300');
 if(mesh?.userData.cast300!==role)return;
 const fit=eyes[role],g=mesh.geometry,unit=mesh.userData.unitScale*.00145;
 if(!g.index||g.attributes.position.count!==fit.vertices||!(unit>0))return;
 const {position:p,normal:n,uv}=g.attributes,idx=g.index.array;
 const used=new Set(idx),socket=new Map(),white=[],free=[],index=[];
 const key=i=>p.getX(i)+','+p.getY(i)+','+p.getZ(i);
 for(let i=0;i<p.count;i++){
  if(uv.getY(i)>.5)white.push(i);
  // Common face range on all four heads. Skip every referenced vertex,
  // including any slots already in use by the upper eyelids.
  if(i>=25&&i<926){
   if(used.has(i))socket.set(key(i),i);
   else free.push(i);
  }
 }
 for(let j=0;j<idx.length;j+=3){
  if(uv.getY(idx[j])<.5)index.push(idx[j],idx[j+1],idx[j+2]);
 }
 const rings=role==='glasses'?small:full;
 if(idx.length-index.length!==fit.faces*3||free.length<2*rings.at(-1)[0]||
    white.length<2*(1+rings.reduce((sum,[count])=>sum+count,0)))return;

 const {rim:[cx,cy,r],apex:[pole,peak],depth:[z0,slope,bend]}=fit;
 const borders=[[],[]];
 for(const i of white){
  if(!used.has(i))continue;
  const id=socket.get(key(i));
  if(id===undefined)continue;
  const t=Math.atan2(Math.abs(p.getX(i))/unit-cx,p.getY(i)/unit-cy);
  borders[Number(p.getX(i)>0)].push({id,t:t<0?t+tau:t});
 }
 if(borders.some(edge=>edge.length<10))return;

 const attrs=[...Object.values(g.attributes),...Object.values(g.morphAttributes).flat()];
 let cursor=0,next=0;
 for(const side of [-1,1]){
  const border=borders[Number(side>0)].sort((a,b)=>a.t-b.t);
  if(tau-border.at(-1).t<border[0].t){
   const last=border.pop();
   last.t-=tau;
   border.unshift(last);
  }
  const tri=side>0?(a,b,c)=>index.push(a,b,c):(a,b,c)=>index.push(a,c,b);
  const center=white[cursor++];
  p.setXYZ(center,side*pole*unit,cy*unit,peak*unit);
  n.setXYZ(center,0,0,1);
  let inner;
  for(const [steps,f,offset] of rings){
   const ring=[];
   for(let j=0;j<steps;j++){
    // The temporal half covers a longer arc. Give it more interior
    // samples, with a uniformly spaced, circular silhouette at the rim.
    const theta=tau*(j+offset)/steps;
    const t=f<1?theta+.13*Math.cos(theta):theta;
    const dx=Math.sin(t),dy=Math.cos(t);
    const x=cx+r*dx-pole,y=r*dy,d=Math.hypot(x,y);
    // Circular section through the pole and the rim point. A common
    // tangent at the pole keeps the centre smooth in profile.
    const h=peak-z0+(slope+bend*dx)*dx;
    const a=2*Math.atan2(h,d)*f,R=(d*d+h*h)/(2*h);
    const nx=Math.sin(a)*x/d,ny=Math.sin(a)*y/d,nz=Math.cos(a);
    const id=white[cursor++];
    p.setXYZ(id,side*(pole+R*nx)*unit,(cy+R*ny)*unit,(peak-R*(1-nz))*unit);
    n.setXYZ(id,side*nx,ny,nz);
    ring.push({id,t});
   }
   if(inner)connect(inner,ring,tri);
   else for(let j=0;j<steps;j++)tri(center,ring[(j+1)%steps].id,ring[j].id);
   inner=ring;
  }
  // Fill the sliver between the round rim and the untouched socket.
  // Duplicate the edge position exactly, with skin UVs and head weights.
  let j=0;
  const bridge=inner.map(({id,t})=>{
   while(j<border.length&&border[j].t<t)j++;
   const lo=border[(j+border.length-1)%border.length],hi=border[j%border.length];
   const start=lo.t-(j===0?tau:0),end=hi.t+(j===border.length?tau:0);
   const f=(t-start)/(end-start),s=free[next++];
   for(const attr of attrs)attr.copyAt(s,attr,lo.id);
   p.copyAt(s,p,id);
   for(const attr of [n,g.attributes.color]){
    for(let k=0;k<3;k++){
     const a=attr.getComponent(lo.id,k),b=attr.getComponent(hi.id,k);
     attr.setComponent(s,k,a+(b-a)*f);
    }
   }
   const len=Math.hypot(n.getX(s),n.getY(s),n.getZ(s));
   n.setXYZ(s,n.getX(s)/len,n.getY(s)/len,n.getZ(s)/len);
   return {id:s,t};
  });
  connect(bridge,border,tri);
 }
 g.setIndex(index);
}
