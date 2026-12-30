// Both dining arrangements are shared by rendering, drawer placement and physics.
export const HOTPOT_TABLE_SIZE=3.18,HOTPOT_TABLE_HEIGHT=.875;
// Under the rim, the braces sit between neighbouring drawers. Dimensions
// are local to each dining surface and measured above its supporting floor.
export const HOTPOT_BRACE=Object.freeze({bottom:.71,top:.819,width:.085,depth:.34});
export function diningBrace(size,sides,side){
 const angle=(sides===8?Math.PI/4:0)-(side+.5)*Math.PI*2/sides;
 const distance=size*.5/Math.cos(Math.PI/sides)-.085-HOTPOT_BRACE.depth/2;
 return {x:Math.sin(angle)*distance,z:Math.cos(angle)*distance,angle};
}
const volume=(id,minX,maxX,minZ,maxZ,minY,maxY)=>Object.freeze({id,minX,maxX,minZ,maxZ,minY,maxY});
function diningLayout(rows,pattern,screenZ){
 const tables=[],seats=[],solids=[],walk=[];
 for(const [row,[z,places]] of rows.entries())for(const [col,[x,perSide]] of places.entries()){
  const id=tables.length,size=perSide===2?HOTPOT_TABLE_SIZE:2.48,half=size/2;
  const sides=perSide*4,cut=sides===8?half*(2-Math.SQRT2):.022;
  // 26:10, 28:20. Keep the bowl at about half the tabletop width,
  // including the small square plan. The pedestal follows the same ratio.
  const centreScale=Math.min(1,size/3);
  tables.push(Object.freeze({id,x,z,row,col,size,perSide,sides,cut,centreScale}));
  function part(name,cx,cz,w,d,low,high){solids.push(volume('hotpot-'+name+'-'+id,cx-w/2,cx+w/2,cz-d/2,cz+d/2,low,high));}
  // Share the clipped tabletop footprint with walking and dropped items.
  // Axis-aligned strips follow the diagonal edges to within 3 cm.
  function top(name,cz,w,d){
   part(name,x,cz,w,d,.819,HOTPOT_TABLE_HEIGHT);
   walk.push({...solids.at(-1),minY:0,crawlUnder:true,crawlClearance:HOTPOT_BRACE.bottom});
  }
  if(sides===4)top('table',z,size,size);
  else {
   top('table',z,size,size-cut*2);
   const bands=16,depth=cut/bands;
   for(const sign of [-1,1])for(let i=0;i<bands;i++){
    const offset=(i+.5)*depth;
    top('table-'+sign+'-'+i,z+sign*(half-cut+offset),size-2*offset,depth+.00001);
   }
  }
  for(const [name,width,low,high] of [
   ['pot',1.55,.875,1.16],['foot',1.416,.003,.119],['pedestal',1.28,.10,.64],
   ['cap',.996,.622,.778],['support',.84,.775,.827]
  ])part(name,x,z,width*centreScale,width*centreScale,low,high);
  walk.push(solids.find(s=>s.id==='hotpot-foot-'+id));
  for(let side=0;side<sides;side++){
   const brace=diningBrace(size,sides,side),c=Math.abs(Math.cos(brace.angle)),s=Math.abs(Math.sin(brace.angle));
   const {width,depth,bottom,top:rim}=HOTPOT_BRACE;
   part('brace-'+side,x+brace.x,z+brace.z,c*width+s*depth,s*width+c*depth,bottom,rim);
   const yaw=(sides===8?Math.PI/4:0)-side*2*Math.PI/sides;
   const sin=Math.sin(yaw),cos=Math.cos(yaw),drawerScale=sides===8?.78:1;
   const deskX=x-sin*(half-.385),deskZ=z-cos*(half-.385);
   seats.push(Object.freeze({id:seats.length,tableId:id,side,row,col,deskX,deskZ,x:deskX-sin*.78,z:deskZ-cos*.78,yaw,drawerScale,map:'hotpot',pattern}));
  }
 }
 const screens=[];
 for(const x of [-3.1,3.20])for(const [i,off] of [-1.5,-.5,.5,1.5].entries()){
  const p=Object.freeze({id:screens.length,x:x+off*.84*Math.cos(.52),z:screenZ,yaw:(i%2?1:-1)*.52,width:.84,height:2.36,depth:.065});
  screens.push(p);
  // Follow the folds across the two banks. A single bounding box per
  // leaf closed the triangular pockets next to the rear table seats.
  const bands=8,width=p.width/bands,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const dx=(Math.abs(c)*width+Math.abs(s)*p.depth)/2,dz=(Math.abs(s)*width+Math.abs(c)*p.depth)/2;
  for(let band=0;band<bands;band++){
   const offset=(band+.5)*width-p.width/2,cx=p.x+c*offset,cz=p.z-s*offset;
   const id='hotpot-screen-'+p.id+(band?'-'+band:'');
   const bound=volume(id,cx-dx,cx+dx,cz-dz,cz+dz,0,p.height);
   walk.push(bound);solids.push(bound);
  }
 }
 return Object.freeze({pattern,tables:Object.freeze(tables),seats:Object.freeze(seats),screens:Object.freeze(screens),solids:Object.freeze(solids),walk:Object.freeze(walk)});
}
const pairs=[[-3.10,2],[3.20,2]],small=[[-3.10,1],[3.20,1]];
const four=diningLayout([[-6.4,pairs],[1.5,pairs]],'hotpot-four',-2.5);
const seven=diningLayout([[-6.90,pairs],[-1.97,[[-4.32,1],[4.77,1]]],[-.69,[[.22,1]]],[3.20,small]],'hotpot-seven',-4.25);
// Dining furniture, seats and collision volumes turn together with the other
// classroom fixtures. These values mirror CLASS_TURN in classroom-layout.js.
const CLASS_TURN=Object.freeze({x:.55,z:-1.20});
const turnPoint=p=>({...p,x:CLASS_TURN.x-p.x,z:CLASS_TURN.z-p.z});
const turnBox=v=>({...v,minX:CLASS_TURN.x-v.maxX,maxX:CLASS_TURN.x-v.minX,minZ:CLASS_TURN.z-v.maxZ,maxZ:CLASS_TURN.z-v.minZ});
function turnPlan(plan){
 const seats=plan.seats.map(s=>Object.freeze({...s,...turnPoint({x:s.x,z:s.z}),deskX:CLASS_TURN.x-s.deskX,deskZ:CLASS_TURN.z-s.deskZ,yaw:(s.yaw+Math.PI)%(Math.PI*2),direction:'ordinary'}));
 const turned={
  pattern:plan.pattern,
  tables:Object.freeze(plan.tables.map(t=>Object.freeze({...t,...turnPoint(t)}))),
  seats:Object.freeze(seats),
  screens:Object.freeze(plan.screens.map(s=>Object.freeze({...s,...turnPoint(s),yaw:(s.yaw+Math.PI)%(Math.PI*2)}))),
  solids:Object.freeze(plan.solids.map(v=>Object.freeze(turnBox(v)))),
  walk:Object.freeze(plan.walk.map(v=>Object.freeze(turnBox(v))))
 };
 return Object.freeze(turned);
}
const fourTurned=turnPlan(four),sevenTurned=turnPlan(seven);
export function hotpotLayout(seed=73,turn=false){
 const plan=(Number(seed)>>>0)%2===0?seven:four;
 return turn?(plan===seven?sevenTurned:fourTurned):plan;
}
export function diningPlanForSeats(seats){
 const isSeven=seats?.[0]?.pattern===seven.pattern,turn=seats?.[0]?.direction==='ordinary';
 return turn?(isSeven?sevenTurned:fourTurned):(isSeven?seven:four);
}
export const {tables:HOTPOT_TABLES,seats:HOTPOT_SEATS,screens:HOTPOT_SCREENS,solids:HOTPOT_SOLIDS,walk:HOTPOT_WALK_SOLIDS}=four;
