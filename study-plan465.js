// Layout coordinates follow the floor plan. Top sizes, workstation joints,
// chair reach and clear aisle widths are in metres. The view expands X/Z
// once, so only a local piece of furniture needs the reciprocal factor.
export const deskUnit=seat=>seat?.unit??1;

const topPitch=1.208,halfDepth=.428;
const examPatterns=['exam-rows','exam-columns','exam-pairs','exam-staggered'];

// The same packet drives the renderer, walk graph, desk selection and books.
// Each ID indexes exactly one place. Retain the small plan's row order.
export function studySeats(raw,map,pattern,scale,reach,extra={}){
 const unit=1/scale;
 return Object.freeze(raw.map(({deskX,deskZ,yaw,row,col},id)=>Object.freeze({
  deskX,deskZ,yaw,row,col,id,pattern,map,unit,...extra,...(id===0?{mapScale:scale}:{}),
  x:deskX-Math.sin(yaw)*reach*unit,z:deskZ-Math.cos(yaw)*reach*unit
 })));
}

// In the front-to-back views of BV1TH28zYESm 00:06–00:09, adjoining
// desks meet and the window rows start later. The 00:25 seated view
// constrains the next row. Use the spare depth for another row.
// Capacity is a gameplay choice, not a count inferred behind occluders.
export function largeStudyPlan(map,pattern,seed,scale,mid,divider){
 const unit=1/scale,raw=[];
 let row=-1,col=0;
 function next(){row++;col=0;}
 function place(x,z,yaw=Math.PI){raw.push({deskX:x,deskZ:z,yaw,row,col:col++});}
 function pair(x,z,yaw=Math.PI,pitch=topPitch){
  for(const side of [1,-1])place(x+side*pitch*.5*unit,z,yaw);
 }
 function island(x,z,across){
  for(const side of [-1,1]){
   if(across){
    for(const end of [-1,1])place(x+side*halfDepth*unit,z+end*topPitch*.5*unit,-side*Math.PI/2);
   }else pair(x,z+side*halfDepth*unit,side<0?0:Math.PI);
  }
 }
 if(map==='exam'){
  const mode=(seed>>>0)%4;
  const columns=mode===1;
  const zs=columns?[6.23,4.47,2.71,.95,-.81,-2.57,-4.33,-6.09]:[5.86,2.94,.02,-2.9,-5.82];
  for(const z of zs){
   next();
   if(mode===2){
    for(const x of [5.58,1.86,-1.86,-5.58])pair(mid+x*unit,z);
   }else{
    const count=columns?5:8,pitch=columns?2.98:1.76;
    for(let i=0;i<count;i++)place(mid+((count-1-2*i)*pitch*.5+(mode===3?(row%2 ? .24 : -.24):0))*unit,z);
   }
  }
  return studySeats(raw,map,examPatterns[mode],scale,.78,{hideBook:true,hidePen:true});
 }
 if(map==='computer'){
  const pitch=divider.width+divider.joint,depth=divider.depth+divider.joint;
  if(pattern==='lab-islands'){
   // Four rows of end-capped clusters. Keep a continuous central path.
   for(const z of [5.62,2.06,-1.50,-5.06]){
    next();
    for(const side of [1,-1]){
     const x=mid+side*(pitch+.86)*unit;
     pair(x,z+depth*.5*unit,Math.PI,pitch);
     pair(x,z-depth*.5*unit,0,pitch);
     place(x+side*(pitch+depth*.5)*unit,z,-side*Math.PI/2);
    }
   }
  }else if(pattern==='lab-cross'){
   for(const x of [mid+4.05,mid,mid-4.05]){
    for(const z of [3.2,-3.05]){
     next();
     for(const dz of [pitch,0,-pitch])for(const side of [-1,1])
      place(x+side*depth*.5*unit,z+dz*unit,-side*Math.PI/2);
    }
   }
  }else if(pattern==='pairs'){
   for(const z of [5.69,3.45,1.21,-1.03,-3.27,-5.51]){
    next();
    for(const bank of [1,0,-1])pair(mid+bank*4.38*unit,z,Math.PI,pitch);
   }
  }else return null;
  return studySeats(raw,map,pattern,scale,.78);
 }
 if(map==='cleanup'){
  // With the seats up the two aisles are bounded by desk edges.
  for(const z of [5.65,3.44,1.23,-.98,-3.19,-5.40]){
   next();
   for(const bank of [1,0,-1])pair(mid+bank*3.91*unit,z);
  }
  return studySeats(raw,map,pattern,scale,.78,{standing:true,hideBook:true,hidePen:true});
 }
 if(map!=='classroom'&&map!=='night')return null;
 if(pattern==='pairs'){
  const outer=[5.24,3.39,1.62,.12,-2.39,-5.10];
  const centre=[4.62,2.29,.51,-1.27,-3.54,-5.86];
  for(const z of outer){
   next();
   const front=row===outer.length-1;
   const span=(front?4.01:3.38)*unit;
   pair(mid+span,z);
   pair(mid,centre[row],Math.PI,front?2.26:topPitch);
   pair(mid-span,z);
  }
 }else if(pattern==='cross-rows'){
  // Both files on each side look inward. Leave room for a chair
  // behind the inside file and a second passage on the window side.
  for(const z of [5.77,2.98,.19,-2.60,-5.39]){
   next();
   for(const x of [-5.19,5.19,1.33,-1.33])for(const end of [-1,1])
    place(mid+x*unit,z+end*topPitch*.5*unit,-Math.sign(x)*Math.PI/2);
  }
 }else if(pattern==='facing-aisle'){
  // A three-island end row, then three pairs of transverse islands.
  // Group by the actual island instead of relying on seat ID ranges.
  for(const dx of [3.72,0,-3.72]){
   next();
   island(mid+dx*unit,5.32,false);
  }
  for(const z of [1.69,-1.56,-4.81])for(const side of [1,-1]){
   next();
   island(mid+side*2.61*unit,z,true);
  }
 }else if(pattern==='quads'||pattern==='mixed'){
  const short=pattern==='mixed'?((seed>>>3)%9):-1;
  for(const z of [5.02,.10,-4.82])for(const side of [1,0,-1]){
   next();
   const x=mid+side*4.65*unit;
   if(row===short)pair(x,z);
   else island(x,z,pattern==='quads'&&(row>=6||row===3));
  }
 }else return null;
 return studySeats(raw,map,pattern,scale,pattern==='pairs'||pattern==='mixed'||pattern==='quads' ? .78 : .744);
}
