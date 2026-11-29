// The reference has 28 adjoining cubicles. Bay spacing and aisle widths are
// reconstructed from the seated view and the teacher's walk past the row.
export const TOILET_BOUNDS=Object.freeze({minX:-6.65,maxX:7.2,minZ:-10,maxZ:8.8});
export const TOILET_STALL_SIZE=Object.freeze({width:1.68,depth:2.38,height:1.83,bottom:.18});
export const TOILET_DOOR=Object.freeze({width:1.44,depth:.045,height:1.65,bottom:.24,hingeX:-.72,hingeZ:1.19,handleX:1.31,angle:-Math.PI*.475});
export const TOILET_CABINET=Object.freeze({x:.6425,z:-.49,width:.43,depth:.35,height:1.12,bottom:.55,yaw:-Math.PI/2,doorAngle:-Math.PI/2,doorThickness:.028});
// All placement, ray targets and collision bounds share this local stall frame.
export function stallPoint(s,x,z){
 const c=Math.round(Math.cos(s.yaw)),t=Math.round(Math.sin(s.yaw));
 return {x:s.x+c*x+t*z,z:s.z-t*x+c*z};
}
const cabinetZ=s=>s.shared?-.92:TOILET_CABINET.z;
function seatFor(s,pattern){
 const bowl=stallPoint(s,-.18,-.48),cab=stallPoint(s,TOILET_CABINET.x,cabinetZ(s));
 const exit=stallPoint(s,-.18,s.shared ? .99 : 1.68);
 return Object.freeze({...bowl,id:s.id,row:s.row,col:s.col,y:.36,yaw:s.yaw,
  deskX:cab.x,deskZ:cab.z,cabinetX:cab.x,cabinetZ:cab.z,cabinetYaw:s.yaw+TOILET_CABINET.yaw,
  exitX:exit.x,exitZ:exit.z,map:'toilet',pattern,surface:'toilet',hideBook:true,hidePen:true});
}
const volume=(id,minX,maxX,minZ,maxZ,minY,maxY)=>({id,minX,maxX,minZ,maxZ,minY,maxY});
function localBox(s,part,x1,x2,z1,z2,y1,y2){
 const a=stallPoint(s,x1,z1),b=stallPoint(s,x2,z2);
 return volume('toilet-'+part+'-'+s.id,Math.min(a.x,b.x),Math.max(a.x,b.x),Math.min(a.z,b.z),Math.max(a.z,b.z),y1,y2);
}
function cabinetBox(s,part,x1,x2,z1,z2,y1,y2){
 const c=TOILET_CABINET;
 return localBox(s,'cabinet-'+part,c.x-z2,c.x-z1,cabinetZ(s)+x1,cabinetZ(s)+x2,c.bottom+y1,c.bottom+y2);
}
function buildPlan(pattern,positions){
 const stalls=Object.freeze(positions.map((s,id)=>Object.freeze({...s,id})));
 const seats=Object.freeze(stalls.map(s=>seatFor(s,pattern)));
 const fixed=stalls.flatMap(s=>{
  const end=s.shared?-.67:1.22;
  return [...(s.col===0?[localBox(s,'left',-.87,-.81,-1.22,end,.18,2.01)]:[]),
   localBox(s,'right',.81,.87,-1.22,end,.18,2.01),localBox(s,'rear',-.81,.81,-1.22,-1.16,.18,2.01),
   ...(!s.shared?[localBox(s,'hinge',-.84,-.72,1.15,1.23,.18,1.89),localBox(s,'latch',.72,.84,1.15,1.23,.18,1.89)]:[]),
   localBox(s,'bowl',-.437,.077,-.822,-.174,0,.365),localBox(s,'tank',-.437,.077,-1.073,-.687,0,.75)];
 });
 const solids=Object.freeze([...fixed,...stalls.flatMap(s=>[
  cabinetBox(s,'back',-.215,.215,-.174,-.146,0,1.12),cabinetBox(s,'left',-.215,-.189,-.175,.175,0,1.12),
  cabinetBox(s,'right',.189,.215,-.175,.175,0,1.12),
  ...[0,.537,1.094].map((y,i)=>cabinetBox(s,'shelf-'+i,-.2025,.2025,-.175,.175,y,y+.026))])]);
 return {pattern,stalls,seats,solids,walk:Object.freeze([...fixed,...stalls.map(s=>cabinetBox(s,'footprint',-.215,.215,-.175,.175,0,1.12))])};
}
const cubicles=buildPlan('toilet-cubicle',[-8.50,-4.06,.38,4.82].flatMap((z,row)=>
 Array.from({length:7},(_,col)=>({row,col,x:-5.72+col*1.68,z,yaw:0}))));
const doubleRow=buildPlan('toilet-two-rows',[1,-1].flatMap((side,row)=>
 Array.from({length:10},(_,col)=>({row,col,x:-side*3.6,z:side*(7.56-col*1.68)-.65,yaw:side*Math.PI/2}))));
const groups=buildPlan('toilet-facing-four',[-6.55,-.85,4.85].flatMap((z,row)=>
 [-3.45,1.35].flatMap(x=>[1,-1].flatMap(side=>[0,1].map(col=>({
  row,col,x:x+side*(col-.5)*1.68,z:z-side*1.19,yaw:side>0?0:Math.PI,shared:true}))))));
const plans=[cubicles,doubleRow,groups];
export const toiletPlan=(seed=0)=>plans[((Number(seed)>>>0)+2)%3];
export const toiletPlanForSeats=seats=>plans.find(p=>p.pattern===seats?.[0]?.pattern)||cubicles;
export const {stalls:TOILET_STALLS,seats:TOILET_SEATS,solids:TOILET_SOLIDS,walk:TOILET_WALK_SOLIDS}=cubicles;
const clamp=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;
const stallFor=value=>typeof value==='object'&&value?value:TOILET_STALLS.find(s=>s.id===Number(value));
// Hinged leaves are segmented rather than one huge diagonal AABB. The same
// angle and pivot are used by rendered geometry and movement/projectile tests.
function leafVolumes(id,x,z,width,depth,angle,minY,maxY){
 const count=12,length=width/count,cos=Math.cos(angle),sin=Math.sin(angle),rx=Math.abs(cos)*length/2+Math.abs(sin)*depth/2,rz=Math.abs(sin)*length/2+Math.abs(cos)*depth/2;
 return Array.from({length:count},(_,i)=>{const t=(i+.5)*length,cx=x+cos*t,cz=z-sin*t;return volume(id+'-'+i,cx-rx,cx+rx,cz-rz,cz+rz,minY,maxY);});
}
export function toiletDoorReach(actor,id){
 return actor.seated&&actor.seatId===id ? 3.65 : 2.45;
}
export function toiletDoorPose(id,openness=0){
 const s=stallFor(id);if(!s)return null;
 return{...stallPoint(s,TOILET_DOOR.hingeX,TOILET_DOOR.hingeZ),angle:s.yaw+TOILET_DOOR.angle*clamp(openness),openness:clamp(openness)};
}
export function toiletDoorSolids(id,openness=0){
 const p=toiletDoorPose(id,openness);if(!p||p.openness>0&&p.openness<1||stallFor(id).shared)return[];
 return leafVolumes('toilet-door-'+stallFor(id).id,p.x,p.z,TOILET_DOOR.width,TOILET_DOOR.depth,p.angle,TOILET_DOOR.bottom,TOILET_DOOR.bottom+TOILET_DOOR.height);
}
export function toiletCabinetDoorPose(id,openness=0){
 const s=stallFor(id);if(!s)return null;const c=TOILET_CABINET;
 const amount=clamp(openness);
 return {...stallPoint(s,c.x-c.depth/2-c.doorThickness/2,cabinetZ(s)),y:c.bottom+c.height,
  yaw:s.yaw+c.yaw,tilt:c.doorAngle*amount,openness:amount};
}
export function toiletCabinetDoorSolids(id,openness=0){
 const s=stallFor(id),p=toiletCabinetDoorPose(s,openness);if(!p||p.openness>0&&p.openness<1)return[];
 // At its two resting positions the top-hinged panel is axis-aligned in the stall frame.
 const c=TOILET_CABINET,front=c.depth/2,half=c.doorThickness/2;
 const bounds=p.openness===0?[front,front+c.doorThickness,0,c.height]:
  [front+half,front+half+c.height,c.height-half,c.height+half];
 return [cabinetBox(s,'door',-c.width/2,c.width/2,...bounds)];
}
export function toiletDynamicSolids(doorStates={},cabinetStates={},stalls=TOILET_STALLS){
 const value=(states,id)=>{const v=states instanceof Map?states.get(id):states?.[id];return typeof v==='object'&&v?Number(v.openness??v.open):Number(v??0);};
 return stalls.flatMap(s=>[...toiletDoorSolids(s,value(doorStates,s.id)),...toiletCabinetDoorSolids(s,value(cabinetStates,s.id))]);
}
