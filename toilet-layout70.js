export const TOILET_BOUNDS=Object.freeze({minX:-6.65,maxX:7.2,minZ:-10,maxZ:8.8});
// The jamb rises above the door. Keep the leaf tall enough to occlude
// seated pupils from the teacher's eye line; coach panels have their own height.
export const TOILET_STALL_SIZE=Object.freeze({width:1.78,depth:1.88,height:2.10,bottom:.18});
const COACH_DOOR=Object.freeze({width:1.04,depth:.045,bottom:.24,hingeX:-.25,handleX:.91});
export const stallDoor=s=>s.panelHeight!=null?COACH_DOOR:TOILET_DOOR;
export const stallWidth=s=>s.panelHeight!=null?1.68:TOILET_STALL_SIZE.width;
export const TOILET_DOOR=Object.freeze({width:1.24,depth:.045,height:1.53,bottom:.425,hingeX:-.4,hingeZ:.69,handleX:1.134,angle:-Math.PI*.475});
// At 00:15–16 the entire school cupboard is two bays. Its leaf rises
// above the top board, with the lower edge still in the side guides.
// The coach retains its taller, enclosed sliding mechanism.
function cabinetProfile(spec){
 const {width,depth,height,doorHeight,shelfThickness:t}=spec;
 return Object.freeze({...spec,yaw:Math.PI,doorThickness:.014,
  shelves:Object.freeze([0,(doorHeight-t)/2,height-t]),
  track:Object.freeze({z:depth/2-.028,width:width-2*t-.004,shelfFront:depth/2-(height===doorHeight ? .039 : .054)})});
}
export const TOILET_CABINET=cabinetProfile({x:-.625,z:.4875,width:.43,depth:.36,height:.56,bottom:.35,doorHeight:.56,travel:.548,shelfThickness:.012});
const coachCabinet=cabinetProfile({x:-.55,z:.4925,width:.43,depth:.35,height:.94,bottom:.46,doorHeight:.45,travel:.45,shelfThickness:.026});
const cabinetFor=s=>s.panelHeight==null?TOILET_CABINET:coachCabinet;
export const {shelves:TOILET_SHELVES,track:TOILET_TRACK}=TOILET_CABINET;
// All placement, ray targets and collision bounds share this local stall frame.
export function stallPoint(s,x,z){
 const c=Math.round(Math.cos(s.yaw)),t=Math.round(Math.sin(s.yaw));
 return {x:s.x+c*x+t*z,z:s.z-t*x+c*z};
}
// The red cup rests just inside the door, clear of its sweep and the side wall.
export const plungerHome=seat=>stallPoint(seat,.695,.97);
// The front view at 00:37 shows the bowl centred between the two returns.
// Keep the offset on the coach, where the side panel is closer.
export const bowlX=s=>s.panelHeight==null?0:-.18;
// Each uninterrupted bank owns one back. The reverse bank shares that
// panel. Never bridge a cross-aisle with a hidden wall or a contact shadow.
export const hasLeftPanel=s=>s.col===0||!!s.runLength;
export const hasRightPanel=s=>s.lastInGroup??((s.col+1)%s.groupSize===0);
export const STALL_PIERS=Object.freeze([[-.89,TOILET_DOOR.hingeX],[TOILET_DOOR.hingeX+TOILET_DOOR.width,.89]]);
const coachPiers=[[-.84,COACH_DOOR.hingeX],[COACH_DOOR.hingeX+COACH_DOOR.width,.84]];
export const stallPiers=s=>s.panelHeight==null?STALL_PIERS:coachPiers;
const cabinetX=s=>cabinetFor(s).x;
// A coach cubicle uses the same back wall, bowl and fittings. Only the
// front assembly moves inward so the rear glazing stays visible from the aisle.
export const stallFrontZ=s=>s.front??TOILET_DOOR.hingeZ;
export const stallHeight=s=>s.panelHeight??TOILET_STALL_SIZE.height;
export const stallDoorHeight=s=>s.panelHeight==null?TOILET_DOOR.height:s.panelHeight-.18;
const cabinetZ=s=>cabinetFor(s).z+(stallFrontZ(s)-TOILET_DOOR.hingeZ);
function seatFor(s,pattern){
 const bowl=stallPoint(s,bowlX(s),-.48),cab=stallPoint(s,cabinetX(s),cabinetZ(s));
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
 const c=cabinetFor(s);
 return localBox(s,'cabinet-'+part,cabinetX(s)-x2,cabinetX(s)-x1,cabinetZ(s)-z2,cabinetZ(s)-z1,c.bottom+y1,c.bottom+y2);
}
// The porcelain projects from the locker wall into the 6F corridor only.
export const HALL_BASIN=Object.freeze(volume('washstand',11.72,12.44,-7.14,-6.06,.025,1.21));
// The mirror leans back from the floor. Anchor its near edge to the basin
// so the frame and collision footprint keep the same clearance as it widens.
const tilt=6*Math.PI/180,mirrorHeight=2.14,mirrorWidth=0.62,rim=.023;
export const WASHSTAND_MIRROR=Object.freeze({
 x:HALL_BASIN.maxX-.061-Math.sin(tilt)*mirrorHeight/2,
 y:.057+Math.cos(tilt)*mirrorHeight/2,z:HALL_BASIN.maxZ+.025+rim+mirrorWidth/2,
 width:mirrorWidth,height:mirrorHeight,tilt,rim
});
const {x:mx,y:my,z:mz}=WASHSTAND_MIRROR;
const mirrorFootprint=Object.freeze(volume('washstand-mirror',
 mx-(mirrorHeight/2+rim)*Math.sin(tilt)-.036,HALL_BASIN.maxX,
 mz-mirrorWidth/2-rim,mz+mirrorWidth/2+rim,0,my+(mirrorHeight/2+rim)*Math.cos(tilt)+.005));
export const SHOWER_OFFSET=3.10;
const showerZ=(HALL_BASIN.minZ+HALL_BASIN.maxZ)/2+SHOWER_OFFSET;
const waterPart=(part,depth,width,lo,hi,offset=0)=>Object.freeze(volume('washroom-shower-'+part,
 HALL_BASIN.maxX-depth,HALL_BASIN.maxX-offset,showerZ-width/2,showerZ+width/2,lo,hi));
const showerPipe=waterPart('pipe',.154,.058,.56,3.24,.094);
const showerValve=waterPart('valve',.293,.204,1.37,1.49,.094);
// The elbow and spray plate can stop a thrown item, but are above the walk path.
const showerOverhead=[waterPart('head',1.072,.562,3.128,3.236,.51),waterPart('elbow',.822,.058,3.20,3.37,.094)];
export function buildPlan(pattern,positions,columns=8,firstId=0){
 const stalls=Object.freeze(positions.map((s,id)=>Object.freeze({...s,id:firstId+id})));
 const seats=Object.freeze(stalls.map(s=>seatFor(s,pattern)));
 const fixed=stalls.flatMap(s=>{
  const w=stallWidth(s),half=w/2,front=stallFrontZ(s),top=TOILET_STALL_SIZE.bottom+stallHeight(s);
  return [...(hasLeftPanel(s)?[localBox(s,'left',-half-.03,-half+.03,-1.22,front+.03,.18,top)]:[]),
   ...(hasRightPanel(s)?[localBox(s,'right',half-.03,half+.03,-1.22,front+.03,.18,top)]:[]),
   ...(hasLeftPanel(s)&&!s.sharedBack?[localBox(s,'rear',-half,w*((s.runLength||columns)-.5),-1.22,-1.16,.18,top)]:[]),
   ...stallPiers(s).map(([a,b],i)=>localBox(s,'pier-'+i,a,b,front-.0225,front+.0225,.18,top)),
   localBox(s,'bowl',bowlX(s)-.257,bowlX(s)+.257,-.822,-.174,0,.365),localBox(s,'tank',bowlX(s)-.257,bowlX(s)+.257,-1.073,-.687,0,.75)];
 });
 const c=cabinetFor(stalls[0]),half=c.width/2,depth=c.depth/2,inner=half-c.shelfThickness;
 const coach=c===coachCabinet,front=c.track.shelfFront;
 if(!coach)fixed.push(HALL_BASIN,mirrorFootprint,showerPipe,showerValve);
 const solids=Object.freeze([...fixed,...(coach?[]:showerOverhead),...stalls.flatMap(s=>[
  cabinetBox(s,'back',-half,half,coach?-.174:-depth,coach?-.146:-depth+c.shelfThickness,0,c.height),
  cabinetBox(s,'left',-half,-inner,-depth,depth,0,c.height),cabinetBox(s,'right',inner,half,-depth,depth,0,c.height),
  ...(coach?[cabinetBox(s,'slide-back',-inner,inner,front-.014,front,c.doorHeight,c.height-c.shelfThickness)]:[]),
  ...c.shelves.map((y,i)=>cabinetBox(s,'shelf-'+i,coach?-.2025:-inner,coach?.2025:inner,-depth,coach&&i===2?depth:front,y,y+c.shelfThickness))])]);
 return {pattern,columns,stalls,seats,solids,cabinet:c,walk:Object.freeze([...fixed,...stalls.map(s=>cabinetBox(s,'footprint',-half,half,-depth,depth,0,c.height))])};
}
// Two banks against the walls, two on the island. The transverse walk
// (23:00 / 00:53) runs all the way through the island. Locally +X always
// goes to the next unit, including the pair facing the board at 00:54.
const columns=7, pitch=TOILET_STALL_SIZE.width;
const midX=(TOILET_BOUNDS.minX+TOILET_BOUNDS.maxX)/2;
// Keep the transverse walk centred on the original route. Expand both
// ends equally so the end corridors remain open even at full door travel.
const crossCentre=.84,crossHalf=pitch*.60;
const crossStart=crossCentre-crossHalf,crossEnd=crossCentre+crossHalf;
export const toiletCrossing=Object.freeze({minZ:crossStart,maxZ:crossEnd});
function sharedRows(pattern,groups){
 const positions=[];
 function run(row,x,z,yaw,clusters,sharedBack=false){
  const start=positions.length,count=clusters.reduce((sum,n)=>sum+n,0);
  for(const groupSize of clusters){
   const groupStart=positions.length;
   for(let i=0;i<groupSize;i++){
    const k=positions.length-start;
    positions.push({row,col:positions.length%columns,...stallPoint({x,z,yaw},k*pitch,0),yaw,
     runLength:k===0?count:0,groupStart,groupSize,lastInGroup:i===groupSize-1,
     shared:groupSize>1,sharedBack,hingeAtEnd:true,openAngle:-Math.PI*.5});
   }
  }
 }
 const left=TOILET_BOUNDS.minX+1.29,right=TOILET_BOUNDS.maxX-1.29;
 const a=midX-1.198,b=midX+1.198;
 // Keep each enclosure intact at the split after the fourth bay.
 let split=0;
 for(let n=0;n<4;)n+=groups[split++];
 const near=groups.slice(0,split),far=groups.slice(split);
 run(0,left,3*pitch-.33,Math.PI/2,groups);
 run(1,a,crossStart-3.5*pitch,-Math.PI/2,near);
 run(1,a,crossEnd+.5*pitch,-Math.PI/2,far);
 run(2,b,crossEnd+2.5*pitch,Math.PI/2,[...far].reverse(),true);
 run(2,b,crossStart-.5*pitch,Math.PI/2,[...near].reverse(),true);
 if(pattern==='toilet-two-rows'){
  run(3,right,-6.63+.5*pitch,-Math.PI/2,[2,2,1]);
  run(3,TOILET_BOUNDS.maxX-.10-.5*pitch,5.13,Math.PI,[2]);
 }else run(3,right,-3*pitch-.77,-Math.PI/2,groups);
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
 const door=stallDoor(s),pivot=door.hingeX+(s.hingeAtEnd?door.width:0);
 return {...stallPoint(s,pivot,stallFrontZ(s)),angle:s.yaw+(s.hingeAtEnd?Math.PI-swing:swing),openness:amount};
}
export function toiletDoorSolids(id,openness=0){
 const p=toiletDoorPose(id,openness);if(!p||p.openness>0&&p.openness<1)return[];
 const s=stallFor(id),door=stallDoor(s);
 return leafVolumes('toilet-door-'+s.id,p.x,p.z,door.width,door.depth,p.angle,door.bottom,door.bottom+stallDoorHeight(s));
}
export function toiletCabinetDoorPose(id,openness=0){
 const s=stallFor(id);if(!s)return null;const c=cabinetFor(s);
 const amount=clamp(openness);
 return {...stallPoint(s,cabinetX(s),cabinetZ(s)-c.track.z),y:c.bottom+c.doorHeight+c.travel*amount,
  yaw:s.yaw+c.yaw,openness:amount};
}
export function toiletCabinetDoorSolids(id,openness=0){
 const s=stallFor(id),p=toiletCabinetDoorPose(s,openness);if(!p||p.openness>0&&p.openness<1)return[];
 const c=cabinetFor(s),lift=c.travel*p.openness,t=c.track;
 return [cabinetBox(s,'door',-t.width/2,t.width/2,t.z-c.doorThickness/2,t.z+c.doorThickness/2,lift,c.doorHeight+lift)];
}
export function toiletDynamicSolids(doorStates={},cabinetStates={},stalls=TOILET_STALLS){
 const value=(states,id)=>{const v=states instanceof Map?states.get(id):states?.[id];return typeof v==='object'&&v?Number(v.openness??v.open):Number(v??0);};
 return stalls.flatMap(s=>[...toiletDoorSolids(s,value(doorStates,s.id)),...toiletCabinetDoorSolids(s,value(cabinetStates,s.id))]);
}
