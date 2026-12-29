// Optional student fitting. Each rail is traced on the unmodified classroom
// head, from the inner corner to the temple. Each station stores the radius
// in the slanted eye plane, the depth at the white and the depth on the brow.
// Both sides use the same continuous arch, even on the low-poly eye boundary.
const fittings={
 boy:{cx:64.5,cy:805,width:44,skin:347,vertices:4890,faces:3486,
  color:[1,.61,.45],rail:[
   [45.3,127.6,127.6],[44.6,132.4,127.5],[42.4,133.6,126.9],[41.7,132.4,125.9],
   [41.8,129.9,123.5],[42.4,127.0,119.8],[44.0,123.2,115.3],[46.3,118.0,109.9],
   [48.3,113.0,105.1],[50.7,106.8,101.4],[51.9,98.2,98.2],
  ]},
 girl:{cx:63,cy:804,width:36.1,skin:323,vertices:4835,faces:3724,
  color:[.84,.45,.27],rail:[
   [45.7,128.3,128.3],[44.8,132.1,128.3],[43.6,130.7,127.1],[42.9,129.4,125.3],
   [42.8,127.1,123.0],[43.2,124.1,119.8],[44.3,120.6,115.7],[45.7,116.1,110.7],
   [47.7,111.1,106.3],[50.3,105.9,102.9],[53.7,99.0,99.0],
  ]},
 ponytail:{cx:64,cy:807,width:41.8,skin:309,vertices:4893,faces:3856,
  color:[.90,.47,.275],rail:[
   [45.6,128.2,128.2],[44.45,131.4,127.6],[43.7,131.6,126.1],[43.5,130.4,123.5],
   [43.6,128.0,120.6],[44.1,124.8,118.1],[45.1,121.0,114.1],[46.5,116.4,109.6],
   [48.0,111.9,105.4],[49.15,106.2,102.1],[51.4,98.6,98.6],
  ]},
 glasses:{cx:65.7,cy:805,width:18.6,skin:355,vertices:4575,faces:3778,
  color:[0.73,0.392,0.28],rail:[
   [19,124.6,124.6],[18.53,124.3,122.5],[18.6,121.0,118.8],[19.75,116.45,114.3],[21.32,111.3,111.3],
  ]},
};

// A closed section rolls over the white, picks up the light, then returns
// under the forehead. The narrow underside provides the warm contact shade.
//     span    rise   normal tilt   skin tint
const fold=[
 [     0,   -.160,     -.78,       .26],
 [     0,    .024,     -.74,       .30],
 [  .100,    .041,     -.49,       .56],
 [  .365,    .053,      .08,      1.03],
 [  .815,    .029,      .51,      1.00],
 [ 1.030,   -.158,      .35,       .80]
];

// Split each span once with a Catmull-Rom midpoint.
function arch(rail){
 const path=[rail[0]];
 for(let j=1;j<rail.length;j++){
  const a=rail[j-1],b=rail[j];
  const mid=a.map((v,k)=>{
   const prev=rail[j-2]?.[k]??2*v-b[k];
   const next=rail[j+1]?.[k]??2*b[k]-v;
   return (9*(v+b[k])-prev-next)/16;
  });
  path.push(mid,b);
 }
 return path;
}

// Fit the shared loading template once, before the ordinary rig is cloned.
// Keep all existing triangles, vertices in use, UV seams and joint IDs intact.
export function fitStudentLids(model,role){
 if(!Object.hasOwn(fittings,role))return;
 const {cx,cy,width,vertices,faces,skin,color,rail}=fittings[role];
 const mesh=model.getObjectByName('student-'+role+'300');
 if(mesh?.userData.cast300!==role)return;
 const source=mesh.geometry,unit=mesh.userData.unitScale*.00145;
 if(source.index?.count!==faces*3||source.attributes.position.count!==vertices||!(unit>0))return;
 // The original decimation left empty slots in the skin range. Stay inside
 // that range to reuse the face shader, ink mask, shadow pass and head joint.
 const used=new Set(source.index.array),free=[];
 for(let i=25;i<926;i++)if(!used.has(i))free.push(i);
 // The smaller eyes under the opaque glasses need only four cross-section points.
 const profile=role==='glasses'?[fold[0],fold[1],fold[3],fold[5]]:fold;
 const path=arch(rail),last=path.length-1;
 if(free.length<2*((last-1)*profile.length+2))return;
 const g=source.clone(),attrs=g.attributes,index=Array.from(source.index.array);
 let cursor=0;
 function vertex(side,x,y,z,nx,ny,shade){
  const i=free[cursor++];
  for(const attr of Object.values(attrs))attr.copyAt(i,attr,skin);
  for(const list of Object.values(g.morphAttributes))for(const attr of list)attr.copyAt(i,attr,skin);
  // The outer corner wraps around the cheek. The eye plane is turned
  // 0.35 units sideways per unit of forward depth in the head's bind pose.
  attrs.position.setXYZ(i,side*(x+.35*(z-121))*unit,y*unit,z*unit);
  const length=Math.hypot(nx,ny,1);
  attrs.normal.setXYZ(i,side*nx/length,ny/length,1/length);
  attrs.color.setXYZ(i,color[0]*shade,color[1]*shade,color[2]*shade);
  return i;
 }
 for(const side of [-1,1]){
  let previous;
  for(let j=0;j<=last;j++){
   // Reverse traversal on the mirrored half to keep front faces outward.
   const station=side<0?last-j:j,t=station/last;
   const [radius,lip,brow]=path[station];
   const a=(t-.5)*2.64,dx=Math.sin(a),dy=Math.cos(a);
   const w=width*Math.sin(t*Math.PI)**.8;
   const row=new Array(profile.length);
   if(j===0||j===last){
    const tip=vertex(side,cx+dx*radius,cy+dy*radius,lip-.004*width,.38,.15,.82);
    row.fill(tip);
   }else{
    for(const [i,[span,rise,tilt,shade]] of profile.entries()){
     const d=radius+(.145*span-.034)*w;
     const z=lip+(brow-lip)*span+rise*w;
     row[i]=vertex(side,cx+dx*d,cy+dy*d,z,.28+dx*(.19+tilt),.08+dy*tilt,shade);
    }
   }
   if(previous)for(let i=0;i<row.length;i++){
    const k=(i+1)%row.length;
    if(j!==last)index.push(previous[i],row[i],row[k]);
    if(j!==1)index.push(previous[i],row[k],previous[k]);
   }
   previous=row;
  }
 }
 g.setIndex(index);
 mesh.geometry=g;
}
