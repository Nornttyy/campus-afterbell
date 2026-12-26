export const TOILET_BOUNDS=Object.freeze({minX:-6.65,maxX:7.2,minZ:-10,maxZ:8.8});
// The jamb rises above the door. Keep the leaf tall enough to occlude
// seated pupils from the teacher's eye line; coach panels have their own height.
export const TOILET_STALL_SIZE=Object.freeze({width:1.68,depth:2.38,height:1.96,bottom:.18});
export const TOILET_DOOR=Object.freeze({width:1.04,depth:.045,height:1.65,bottom:.24,hingeX:-.25,hingeZ:1.19,handleX:.91,angle:-Math.PI*.475});
export const TOILET_CABINET=Object.freeze({x:-.55,z:.9925,width:.43,depth:.35,height:.94,bottom:.46,yaw:Math.PI,doorHeight:.45,doorThickness:.014,shelfThickness:.026});
const cabinet=TOILET_CABINET;
export const TOILET_SHELVES=Object.freeze([0,(cabinet.doorHeight-cabinet.shelfThickness)/2,cabinet.height-cabinet.shelfThickness]);
// The single leaf runs between the side cheeks, ahead of the fixed upper backing and under the cap.
export const TOILET_TRACK=Object.freeze({z:cabinet.depth/2-.028,width:cabinet.width-2*cabinet.shelfThickness-.004,
 shelfFront:cabinet.depth/2-.054});
// All placement, ray targets and collision bounds share this local stall frame.
export function stallPoint(s,x,z){
 const c=Math.round(Math.cos(s.yaw)),t=Math.round(Math.sin(s.yaw));
 return {x:s.x+c*x+t*z,z:s.z-t*x+c*z};
}
export const hasLeftPanel=s=>s.col===0;
export const hasRightPanel=s=>s.lastInGroup??((s.col+1)%s.groupSize===0);
export const STALL_PIERS=Object.freeze([[-.84,TOILET_DOOR.hingeX],[TOILET_DOOR.hingeX+TOILET_DOOR.width,.84]]);
// A coach cubicle uses the same back wall, bowl and fittings. Only the
// front assembly moves inward so the rear glazing stays visible from the aisle.
export const stallFrontZ=s=>s.front??TOILET_DOOR.hingeZ;
export const stallHeight=s=>s.panelHeight??TOILET_STALL_SIZE.height;
export const stallDoorHeight=s=>s.panelHeight==null?TOILET_DOOR.height:s.panelHeight-.18;
const cabinetZ=s=>TOILET_CABINET.z+(stallFrontZ(s)-TOILET_DOOR.hingeZ);
function seatFor(s,pattern){
 const bowl=stallPoint(s,-.18,-.48),cab=stallPoint(s,TOILET_CABINET.x,cabinetZ(s));
 const exit=stallPoint(s,.25,stallFrontZ(s)+.56);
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
 return localBox(s,'cabinet-'+part,c.x-x2,c.x-x1,cabinetZ(s)-z2,cabinetZ(s)-z1,c.bottom+y1,c.bottom+y2);
}
export function buildPlan(pattern,positions,columns=8,firstId=0){
 const stalls=Object.freeze(positions.map((s,id)=>Object.freeze({...s,id:firstId+id})));
 const seats=Object.freeze(stalls.map(s=>seatFor(s,pattern)));
 const fixed=stalls.flatMap(s=>{
  const front=stallFrontZ(s),top=TOILET_STALL_SIZE.bottom+stallHeight(s);
  return [...(hasLeftPanel(s)?[localBox(s,'left',-.87,-.81,-1.22,front+.03,.18,top)]:[]),
   ...(hasRightPanel(s)?[localBox(s,'right',.81,.87,-1.22,front+.03,.18,top)]:[]),
   ...(s.col===0&&!s.sharedBack?[localBox(s,'rear',-.84,TOILET_STALL_SIZE.width*(columns-.5),-1.22,-1.16,.18,top)]:[]),
   ...STALL_PIERS.map(([a,b],i)=>localBox(s,'pier-'+i,a,b,front-.0225,front+.0225,.18,top)),
   localBox(s,'bowl',-.437,.077,-.822,-.174,0,.365),localBox(s,'tank',-.437,.077,-1.073,-.687,0,.75)];
 });
 const c=TOILET_CABINET;
 const solids=Object.freeze([...fixed,...stalls.flatMap(s=>[
  cabinetBox(s,'back',-.215,.215,-.174,-.146,0,c.height),cabinetBox(s,'left',-.215,-.189,-.175,.175,0,c.height),
  cabinetBox(s,'right',.189,.215,-.175,.175,0,c.height),
  cabinetBox(s,'slide-back',-.189,.189,TOILET_TRACK.shelfFront-.014,TOILET_TRACK.shelfFront,c.doorHeight,c.height-c.shelfThickness),
  ...TOILET_SHELVES.map((y,i)=>cabinetBox(s,'shelf-'+i,-.2025,.2025,-.175,i===2?.175:TOILET_TRACK.shelfFront,y,y+c.shelfThickness))])]);
 return {pattern,columns,stalls,seats,solids,walk:Object.freeze([...fixed,...stalls.map(s=>cabinetBox(s,'footprint',-.215,.215,-.175,.175,0,c.height))])};
}
// Two outer banks face the central, back-to-back island. Share its spine so
// the two rows cannot flicker through one another. Each bay keeps its own ID.
const columns=7,midX=(TOILET_BOUNDS.minX+TOILET_BOUNDS.maxX)/2;
const banks=[
 [TOILET_BOUNDS.minX+1.29,1],[midX-1.198,-1],
 [midX+1.198,1],[TOILET_BOUNDS.maxX-1.29,-1]
];
function sharedRows(pattern,groups){
 const positions=[];
 for(const [row,[x,side]] of banks.entries()){
  let col=0;
  for(const groupSize of groups){
   const groupStart=positions.length;
   for(let i=0;i<groupSize;i++,col++)positions.push({
    row,col,x,z:side*((columns-1)/2-col)*TOILET_STALL_SIZE.width-.55+(row===0||row===3?side*.22:0),yaw:side*Math.PI/2,
    groupStart,groupSize,lastInGroup:i===groupSize-1,shared:groupSize>1,sharedBack:row===2,
    // Offset opposing hinges and keep the opened handle visible from inside.
    openAngle:-Math.PI*.504
   });
  }
 }
 return buildPlan(pattern,positions,columns);
}
const cubicles=sharedRows('toilet-cubicle',[1,1,1,1,1,1,1]);
const doubleRow=sharedRows('toilet-two-rows',[2,2,2,1]);
const groups=sharedRows('toilet-facing-four',[4,2,1]);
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
 const amount=clamp(openness),swing=(s.openAngle??TOILET_DOOR.angle)*amount;
 const pivot=TOILET_DOOR.hingeX+(s.hingeAtEnd?TOILET_DOOR.width:0);
 return {...stallPoint(s,pivot,stallFrontZ(s)),angle:s.yaw+(s.hingeAtEnd?Math.PI-swing:swing),openness:amount};
}
export function toiletDoorSolids(id,openness=0){
 const p=toiletDoorPose(id,openness);if(!p||p.openness>0&&p.openness<1)return[];
 return leafVolumes('toilet-door-'+stallFor(id).id,p.x,p.z,TOILET_DOOR.width,TOILET_DOOR.depth,p.angle,TOILET_DOOR.bottom,TOILET_DOOR.bottom+stallDoorHeight(stallFor(id)));
}
export function toiletCabinetDoorPose(id,openness=0){
 const s=stallFor(id);if(!s)return null;const c=TOILET_CABINET;
 const amount=clamp(openness);
 return {...stallPoint(s,c.x,cabinetZ(s)-TOILET_TRACK.z),y:c.bottom+c.doorHeight*(1+amount),
  yaw:s.yaw+c.yaw,openness:amount};
}
export function toiletCabinetDoorSolids(id,openness=0){
 const s=stallFor(id),p=toiletCabinetDoorPose(s,openness);if(!p||p.openness>0&&p.openness<1)return[];
 const c=TOILET_CABINET,lift=c.doorHeight*p.openness;
 return [cabinetBox(s,'door',-TOILET_TRACK.width/2,TOILET_TRACK.width/2,TOILET_TRACK.z-c.doorThickness/2,TOILET_TRACK.z+c.doorThickness/2,lift,c.doorHeight+lift)];
}
export function toiletDynamicSolids(doorStates={},cabinetStates={},stalls=TOILET_STALLS){
 const value=(states,id)=>{const v=states instanceof Map?states.get(id):states?.[id];return typeof v==='object'&&v?Number(v.openness??v.open):Number(v??0);};
 return stalls.flatMap(s=>[...toiletDoorSolids(s,value(doorStates,s.id)),...toiletCabinetDoorSolids(s,value(cabinetStates,s.id))]);
}
