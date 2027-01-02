import {largeStudyPlan,studySeats,deskUnit} from './study-plan465.js?v=campus-465&rev=465';
import {STANDARD_MAX,LARGE_MAP_SCALE} from './room-size464.js?v=campus-464&rev=464';
import {EXAM_HALL_SOLIDS,EXAM_PORTALS} from './exam-hall449.js?v=campus-449&rev=461';
import {SMALL_SCALE} from './supply-list439.js?v=campus-439&rev=454';
import {broomHooks,cleaningBins,cautionSigns} from './cleanup215.js?v=campus-337&rev=465';
import {POOL_HALL,POOL_SEATS,POOL_BOARD,POOL_POSTS,POOL_WALLS,POOL_FIXTURES,poolFloor} from './pool-layout.js?v=campus-117&rev=180';
import {BUS,BUS_ALL_SEATS,BUS_RESTROOM,coachDoorSolids,coachDoorVolumes,busDoorState,BUS_POSTS,BUS_WALLS,BUS_FURNITURE,BUS_DECK_SLABS,onBus,onBusStair,busPropDeck,busSight,busBlocked,busWalkPadding,busFootprint,busFloorHeight,busRoute,busArrivalClear,moveOnBus} from './bus-layout86.js?v=campus-299&rev=464';
import {SERVING_SOLIDS,CAFETERIA_SEATS} from './upper-floors85.js?v=campus-296&rev=454';
import {STUDENT_PROPORTIONS} from './student-proportions73.js?v=campus-83';
import {hotpotLayout,diningPlanForSeats} from './hotpot-layout70.js?v=campus-298&rev=424';
import {toiletPlan,toiletPlanForSeats,toiletDynamicSolids,stallPoint} from './toilet-layout70.js?v=campus-299&rev=452';
import {BED_REST,DORM_SEATS,DORM_SOLIDS,DORM_WALK_SOLIDS,DORM_BOUNDS,DORM_ROOMS,DORM_ROOM_RECTS,DORM_SHELL_SOLIDS,DORM_CORRIDOR_SOLIDS,DORM_CEILINGS,dormDoorSolids,DORM_BOARD,DORM_LOCKER,DORM_POSTS,dormCabinetDoorSolids} from './dorm-layout70.js?v=campus-299&rev=461';
import {playgroundForPlayers,PLAYGROUND_SEATS,PLAYGROUND_LAYOUT,PLAYGROUND_SOLIDS,PLAYGROUND_BOARD,PLAYGROUND_POSTS,playgroundFloorHeight,playgroundWalkable} from './playground-layout70.js?v=campus-299&rev=464';
import {createSchoolDoorMotion,copySchoolDoorMotion,setSchoolDoorTargets,advanceSchoolDoors,schoolDoorSegments,schoolDoorSnapshot,SCHOOL_DOOR_IDS} from './school-door-motion65.js?v=campus-92&rev=465';
import {CRAWL_TUNING,fitsCrawlHeight} from './crawl-profile.js?v=campus-83&rev=424';
// Elevator operation is enabled; boarding and per-round limits are authoritative.
export const ELEVATOR_ENABLED=true;
import {TEACHER_PROPORTIONS} from './teacher-proportions73.js?v=campus-83&rev=372';
export const TEACHER_EYE_HEIGHT=TEACHER_PROPORTIONS.eyeHeight;
import {HALL,HALL_DOORS,END_ORIGIN,endPoint,endBounds,officePlan,officeWindow,liftPlan,officeDeskPlans,officeChairPlans,officeBoardPlan,officeBinPlan,officeShelfCenters,officeOffset} from './campus-ends.js?v=campus-101&rev=461';
 // In the walkthrough a player leaving the lift for the office has the classroom on the left.
export const CLASSROOM=Object.freeze({minX:-6.65,maxX:7.20,minZ:-10.00,maxZ:8.80});
export const CORRIDOR=HALL;
export const OFFICE=Object.freeze({...endBounds(officePlan),doorX:END_ORIGIN.x-officePlan.doorX,doorMinX:END_ORIGIN.x-officePlan.doorMaxX,doorMaxX:END_ORIGIN.x-officePlan.doorMinX,doorZ:HALL.minZ-.11,opensZ:-1});
export const LIFT=Object.freeze({...endBounds(liftPlan),...endPoint(liftPlan.x,liftPlan.z)});
// Local classroom plans have their board at +Z. Turn both desks and end-wall
// fittings about the room centre so a seated pupil has the hall on the right.
export const CLASS_TURN=Object.freeze({x:CLASSROOM.minX+CLASSROOM.maxX,z:CLASSROOM.minZ+CLASSROOM.maxZ});

// World coordinates. The desk rows rise away from the board, while the
// second flight must always meet the corridor at +X, even in a turned room.
// Each successive footprint is nested inside the one below it.
export const TIER_STEPS=Object.freeze([-2.71,.89,4.49].flatMap((front,row)=>
 [0,1,2,3].map(step=>{
  const level=row*4+step+1;
  return Object.freeze({minZ:+(front+step*.07).toFixed(2),maxX:+(CLASSROOM.maxX-level*.10).toFixed(2),height:level*.105});
 })));
function tierHeight(x,z){
 if(x<CLASSROOM.minX||z>CLASSROOM.maxZ)return 0;
 for(let i=TIER_STEPS.length-1;i>=0;i--){
  const step=TIER_STEPS[i];
  if(x<=step.maxX&&z>=step.minZ)return step.height;
 }
 return 0;
}
// Split each L-shaped tread into non-overlapping top faces. Rendering,
// loose bodies and sight traces all use these exact same rectangles.
const tierTiles=Object.freeze(TIER_STEPS.flatMap(({minZ,maxX,height},i)=>{
 const next=TIER_STEPS[i+1];
 const front={minX:CLASSROOM.minX,maxX,minZ,maxZ:next?.minZ??CLASSROOM.maxZ,height};
 if(!next)return [Object.freeze(front)];
 const side={minX:next.maxX,maxX,minZ:next.minZ,maxZ:CLASSROOM.maxZ,height};
 return [Object.freeze(front),Object.freeze(side)];
}));

// Split a platform side at each adjoining tread. The exposed part is shared
// by the mesh and navigation, including the T-junctions of short flights.
const riserCache=new WeakMap();
export function lectureRisers(tiles){
 if(riserCache.has(tiles))return riserCache.get(tiles);
 const faces=[];
 for(const tile of tiles){
  const {minX:l,maxX:r,minZ:f,maxZ:b,height:top}=tile;
  const corners=[[l,f],[l,b],[r,b],[r,f]];
  for(let i=0;i<4;i++){
   const [x,z]=corners[i],[u,v]=corners[(i+1)%4];
   const alongX=x!==u,start=alongX?x:z,stop=alongX?u:v;
   const lo=Math.min(start,stop),hi=Math.max(start,stop);
   const joins=[],cuts=new Set([lo,hi]);
   for(const other of tiles){
    if(other===tile)continue;
    const touching=i===0?other.maxX===l:i===1?other.minZ===b:i===2?other.minX===r:other.maxZ===f;
    if(!touching)continue;
    const a=Math.max(lo,alongX?other.minX:other.minZ);
    const end=Math.min(hi,alongX?other.maxX:other.maxZ);
    if(a<end){cuts.add(a);cuts.add(end);joins.push({a,end,h:other.height});}
   }
   const edges=[...cuts].sort((a,b)=>start<stop?a-b:b-a);
   for(let j=1;j<edges.length;j++){
    const a=edges[j-1],end=edges[j],mid=(a+end)/2;
    const bottom=joins.find(t=>t.a<=mid&&mid<t.end)?.h??0;
    if(bottom>=top)continue;
    faces.push(Object.freeze({x:alongX?a:x,z:alongX?z:a,u:alongX?end:u,v:alongX?v:end,top,bottom}));
   }
  }
 }
 riserCache.set(tiles,Object.freeze(faces));
 return faces;
}

// BV1Knnk6HEic 16:56/46:44 (split platforms), 26:34 (angled
// wings), 50:18 (straight rows). Dimensions are local to this classroom.
// Keep the old stepped surface available for saved pre-expansion seats.
// Each round carries its own plan, including two rooms on the same host.
const lectureKeys=Object.freeze({quads:'islands',pairs:'banks',single:'wings'});
function makeLectureFloor(key,scale=1){
 const expanded=scale>1;
 const pattern=Object.keys(lectureKeys).find(k=>lectureKeys[k]===key);
 const layers=[],raw=[],rise=.105;
 const {minX,maxX,maxZ}=CLASSROOM;
 function layer(x1,x2,z1,z2,n){
  layers.push([x1,x2,z1,z2,n].map(a=>Math.round(a*1000)/1000));
 }
 let bankRow=0,bankColumn=0;
 function bank(x,z,n,angle=0,backward=false){
  for(let i=0;i<n;i++){
   const along=(i-(n-1)*.5)*(expanded?1.208/scale:angle?1.37:1.26);
   raw.push({row:bankRow,col:bankColumn++,deskX:x+Math.cos(angle)*along,deskZ:z-Math.sin(angle)*along,yaw:(backward?0:Math.PI)+angle});
  }
 }
 // Each new level also stops short of the corridor wall. This turns the
 // last steps through 90 degrees and leaves a low landing at the rear door.
 function flight(z,base,steps,run,fan=false){
  for(let i=1;i<=steps;i++){
   const level=base+i,front=z+(i-1)*run,end=maxX-.12-level*.106;
   if(!fan)layer(minX,end,front,maxZ,level);
   else{
    // Shorter side flights meet the broad centre stair on a square landing.
    layer(minX,end,front,maxZ,level);
    for(const side of [-1,1]){
     const inside=2.30+i*.132,outside=4.00+i*.132;
     const left=side<0?minX:inside,right=side<0?-inside:end;
     layer(left,right,front-.36,maxZ,level);
     layer(side<0?left:outside,side<0?-outside:right,front-.61,maxZ,level);
    }
   }
  }
 }
 // A desk island is a flat, square-edged plinth. The stair attaches only
 // to the side facing the aisle (16:56–16:58), leaving the passage level.
 function island(x,z,top,hz,base=0){
  const side=x>0?-1:1,edge=x+side*1.52;
  layer(x-1.52,x+1.52,z-hz,z+hz,top);
  for(let n=base+1;n<top;n++){
   const toe=edge+side*(top-n)*.18;
   layer(Math.min(edge,toe),Math.max(edge,toe),z-hz+.08,z+hz-.08,n);
  }
 }
 if(key==='banks'){
  // Singles on both outside aisles, paired desks in the middle.
  for(const [row,z] of [-5.1,-2.30,.50,3.30,6.10].entries()){
   if(row)flight(z-1.04,(row-1)*3,3,.18);
   if(expanded){
    // A pair on the door side, three across the middle, and the
    // window pair. Each stair stays clear on every landing (02:42–02:46).
    bankRow=row;bankColumn=0;
    // BV1m32vzyEhM 02:44. The near opening is a little under one
    // desktop across. The next opening is a little wider. Measure
    // the passage edge to edge, accounting for the extra middle desk.
    const gap=row===0?1.08:1.34;
    const offset=(1.20+1.5*1.208+gap)/scale;
    const line=row===1?z-.18:z;
    bank(-.08+offset,line,2);bank(-.08,line,3);bank(-.08-offset,line,2);
   }else{
    for(const x of [-5.10,4.94])bank(x,z,1);
    for(const x of [-1.91,1.75])bank(x,z,2);
   }
  }
 }else if(key==='wings'){
  for(const [row,z] of [-4.5,-.90,2.70,6.30].entries()){
   if(row)flight(z-1.4,(row-1)*4,4,.16,true);
   bankRow=row;bankColumn=0;
   bank(-.08,z,expanded||row<2?3:4);
   for(const side of [-1,1])bank(-.08+side*(expanded?4.02:4.19),z-.51,expanded?3:2,side*.17);
  }
 }else{
  // Recessed first row, short independent side steps, then an elevated
  // rear landing. The central floor continues between the first platforms.
  const xs=[-4.26,-.05,4.16];
  // Short flights between the desk groups and by the windows meet a
  // continuous back landing. The return to the rear door stays at +X.
  const front=3.46;
  for(let n=1;n<=6;n++){
   const edge=maxX-.12-n*.106;
   layer(minX,edge,front,maxZ,n);
   if(n===6)continue;
   for(const [l,r] of [[minX+.05,-5.39],[-2.79,-1.62],[1.51,2.63],[5.51,edge]]){
    layer(l,r,front-(6-n)*.21,front,n);
   }
  }
  for(const [i,x] of xs.entries()){
   for(const [j,z] of [-4.03,.07,5.49].entries()){
    bankRow=i*3+j;bankColumn=0;
    const count=expanded?4:[[2,4,2],[4,4,4],[2,4,4]][j][i];
    const level=[[0,0,3],[3,0,4],[9,6,6]][j][i];
    // Extend both short landings and their side treads together. Keep
    // a flat path behind the occupied seats at the back and front.
    if(level) island(x,z,level,expanded?1.98:count===4?2.30:(j===2?1.48:1.29),j===2?6:0);
    if(count===4){const h=expanded?.428/scale:.444;bank(x,z-h,2,0,true);bank(x,z+h,2);}
    else bank(x,z-.34,2);
   }
  }
 }
 // Decompose the union once. Support, the ray target, rigid bodies and the
 // visible surface use identical non-overlapping rectangles.
 const cuts=axis=>[...new Set(layers.flatMap(r=>r.slice(axis,axis+2)))].sort((a,b)=>a-b);
 const xs=cuts(0),zs=cuts(2),tiles=[];
 const contains=(v,a,b)=>v>=a&&v<b;
 const sample=(x,z)=>layers.reduce((n,[l,r,t,b,k])=>contains(x,l,r)&&contains(z,t,b)?Math.max(n,k):n,0);
 let last=new Map();
 for(let i=1;i<zs.length;i++){
  const minZ=zs[i-1],maxZ=zs[i],pending=new Map();
  for(let j=1;j<xs.length;){
   const minX=xs[j-1],n=sample(minX,minZ);
   while(j<xs.length-1&&sample(xs[j],minZ)===n)j++;
   const maxX=xs[j++];if(!n)continue;
   const id=[minX,maxX,n].join(':'),part=last.get(id)??{minX,maxX,minZ,maxZ,height:n*rise};
   if(!last.has(id))tiles.push(part);
   part.maxZ=maxZ;pending.set(id,part);
  }
  last=pending;
 }
 const seats=expanded?studySeats(raw,'tiered',pattern,scale,.78,{tierPlan:key==='islands'?'islands-wide':key}):raw.map(({deskX,deskZ,yaw},id)=>Object.freeze({deskX,deskZ,yaw,id,x:deskX-.78*Math.sin(yaw),z:deskZ-.78*Math.cos(yaw),
  row:Math.floor(id/6),col:id%6,pattern,map:'tiered',tierPlan:key}));
 // More than one riser is a wall, even when the adjacent walk grid
 // happens to put a node on each side. Keep these out of sight occlusion.
 const surface=Object.freeze(tiles.map(Object.freeze));
 const edges=lectureRisers(surface).filter(face=>face.top-face.bottom>rise+.001)
  .map(({x,z,u,v})=>Object.freeze({minX:Math.min(x,u),maxX:Math.max(x,u),minZ:Math.min(z,v),maxZ:Math.max(z,v)}));
 return Object.freeze({seats:Object.freeze(seats),tiles:surface,edges:Object.freeze(edges)});
}
const lectureFloors=new Map();
function lecturePlan(key,scale=1){
 if(key==='islands-wide')return lecturePlan('islands',LARGE_MAP_SCALE);
 if(!Object.values(lectureKeys).includes(key))return null;
 const cacheKey=scale>1?key+'@'+scale:key;
 if(!lectureFloors.has(cacheKey))lectureFloors.set(cacheKey,makeLectureFloor(key,scale));
 return lectureFloors.get(cacheKey);
}
function tierFor(context){return lecturePlan(context?.tierPlan??context?.seats?.[0]?.tierPlan??context?.[0]?.tierPlan);}

// All indoor teaching maps share the ordinary classroom's direction: the board
// is at the same end of the room and the board-side/rear door is the entry.
// The dorm and outdoor spaces retain their own axes.
export const turnedClass=map=>['classroom','night','cleanup','tiered','computer','hotpot','exam','cafeteria','toilet'].includes(mapKind(map));
// Two wide banks meet at a single pier in first-detail 0060, 1970 and 2340.
// The outside window shared by several classrooms is
// farther from the landing. Its wall and window-light mask must agree.
export const hasLongHallWindow=map=>['classroom','night','tiered','computer','toilet','cleanup','exam','hotpot','cafeteria'].includes(mapKind(map));
export const HALL_WINDOW=Object.freeze({start:-2.85,end:5.31,sill:1.41,top:3.83});
export const hasWideCourtyard=map=>['classroom','exam','cafeteria','cleanup','computer','hotpot'].includes(mapKind(map));
// The unused inner bay starts after the classroom ends, on the way to the lift.
export const ALCOVE_ENTRY=Object.freeze({wallX:CORRIDOR.minX,stopX:CORRIDOR.minX-1.25,
 minZ:CLASSROOM.maxZ+.68,maxZ:CORRIDOR.maxZ-.80,height:3.42,
 // Seen from the hall, +Z is left. Only the front edge turns into the opening.
 rightWidth:.80,rightDepth:.12});
export const LIFT_ALCOVE=Object.freeze({minX:ALCOVE_ENTRY.wallX-3.40,maxX:ALCOVE_ENTRY.wallX,
 minZ:ALCOVE_ENTRY.minZ,maxZ:ALCOVE_ENTRY.maxZ});
// The panel, feet, castor shadows and collision shapes share this pose.
export const ALCOVE_STORAGE=Object.freeze({
 // From the hall, -33° puts the left caster nearer the opening.
 x:LIFT_ALCOVE.minX+1.10,z:LIFT_ALCOVE.maxZ-1.09,yaw:123*Math.PI/180,
 width:1.84,height:1.10,bottom:.84,post:.98,baseDepth:.70,roller:.285
});
function turnPoint(p){return {...p,x:CLASS_TURN.x-p.x,z:CLASS_TURN.z-p.z};}
function turnBox(b){return {...b,minX:CLASS_TURN.x-b.maxX,maxX:CLASS_TURN.x-b.minX,minZ:CLASS_TURN.z-b.maxZ,maxZ:CLASS_TURN.z-b.minZ};}
export const STUDENT_ENTRY=Object.freeze({x:LIFT.x,z:ELEVATOR_ENABLED?LIFT.z:CORRIDOR.maxZ-.65});
export const ROOM=Object.freeze({minX:CLASSROOM.minX,maxX:OFFICE.maxX,minZ:OFFICE.minZ,maxZ:LIFT.maxZ});
export function mapBounds(map='classroom'){
 if(map==='bus')return {minX:BUS.apron.minX,maxX:BUS.apron.maxX,minZ:BUS.apron.minZ,maxZ:BUS.lift.maxZ};
 if(map==='pool')return {...ROOM,minX:POOL_HALL.minX};
 if(mapKind(map)==='dorm')return{...ROOM,maxX:DORM_BOUNDS.maxX,minX:Math.min(ROOM.minX,DORM_BOUNDS.minX)};
 if(mapKind(map)!=='playground')return ROOM;
 const b=PLAYGROUND_LAYOUT.bounds;
 return {minX:Math.min(ROOM.minX,b.minX),maxX:Math.max(ROOM.maxX,b.maxX),minZ:Math.min(ROOM.minZ,b.minZ),maxZ:Math.max(ROOM.maxZ,b.maxZ)};
}
export const CEILING_HEIGHT=4.51,TIERED_CEILING_HEIGHT=5.36;
export const TEACHER_SPAWN=Object.freeze({...endPoint(9.20,12.00),yaw:0,pitch:.025});
export const OFFICE_DESKS=Object.freeze(officeDeskPlans.map(d=>{
 const drawer=endPoint(d.drawerX,d.drawerZ);
 return Object.freeze({...d,...endPoint(d.x,d.z),yaw:d.yaw+Math.PI,drawerX:drawer.x,drawerZ:drawer.z});
}));
export const OFFICE_CHAIRS=Object.freeze(officeChairPlans.map(c=>Object.freeze({...c,...endPoint(c.x,c.z),yaw:c.yaw+Math.PI})));
export const OFFICE_DESK=OFFICE_DESKS[0],OFFICE_CHAIR=OFFICE_CHAIRS[0];
// Ray hits are measured from the camera to a mesh. Sitting is measured on
// the floor, from the actor to the seat (or to a special seat's approach).
export function seatInteractionPoint(seat){
  if(seat?.surface==='toilet')return stallPoint(seat,0,.62);
  return Number.isFinite(seat?.exitX)?{...(seat.busDeck!=null?{busDeck:seat.busDeck}:{}),x:seat.exitX,z:seat.exitZ}:seat;
}
export function withinSeatReach(player,seat){
  if(!seat||seat.standing)return false;
  const point=seat.surface?seatInteractionPoint(seat):seat;
  return Math.hypot(player.x-point.x,player.z-point.z)<(seat.surface==='toilet'?1.65:seat.surface?1.35:1.05);
}
export function officeChairForDesk(id){
  return OFFICE_CHAIRS.find(c=>c.deskId===id||(id===OFFICE_DESK.id&&c.id===OFFICE_CHAIR.id)||c.id===id+'-chair');
}
export function withinOfficeReach(player,chair){
  return !!chair&&Math.hypot(player.x-chair.x,player.z-chair.z)<=1.25;
}
export const OFFICE_BOARD=Object.freeze(endPoint(officeBoardPlan.x,officeBoardPlan.z));
export const ROLE_LOCKER=Object.freeze({x:CORRIDOR.maxX-.36,z:CORRIDOR.minZ+1.90,yaw:-Math.PI/2});
export const START_BELL_POSITION=Object.freeze({x:7.43,z:-.50});
export const CAMPUS_MAPS=Object.freeze(['playground','classroom','night','tiered','computer','toilet','hotpot','dorm','cafeteria','exam','cleanup','bus','pool']);
export function mapKind(map='classroom'){const kind=String(map).replace(/[0-9]+$/,'');return kind;}
// Saved pre-expansion sessions used names such as computer7 and tiered8.
// Preserve those names and their floor number, while new lobbies use the
// canonical names above. Invalid suffixes cannot create extra floors.
export function isCampusMap(map){return typeof map==='string'&&(map==='bus'||CAMPUS_MAPS.includes(map)||/^(classroom|night|tiered|computer)[1-8]$/.test(map));}
export function campusFloor(map){if(map==='bus'||!isCampusMap(map))return 0;const legacy=String(map).match(/([1-8])$/);return legacy?Number(legacy[1]):CAMPUS_MAPS.indexOf(map)+1;}
export const LAYOUT_PATTERNS=Object.freeze(['single','pairs','quads','mixed','rows-wide','rows-long']);
function layoutRandom(seed){let n=Number(seed)>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
// One layout choice per round. Never roll inside the renderer or on elevator
// entry: every peer must be able to rebuild the floor from the same seed.
// Preserve the old named templates for replays and explicit previews.
const roomPatterns=Object.freeze({
 // Use the second mixed slot in the cycle for the transverse double
 // rows. The old aisle, pairs and four-tops keep their existing seeds.
 classroom:['mixed','pairs','facing-aisle','quads','cross-rows','pairs','facing-aisle','quads'],
 night:['mixed','pairs','facing-aisle','quads'],
 tiered:['quads','pairs','single'],
 computer:['pairs','lab-islands','lab-cross'],
 cleanup:['cleanup-aisle']
});
export const LAB_DIVIDER=Object.freeze({width:1.22,joint:.004,side:.593,depth:.80,thickness:.026,bottom:.864,top:1.59});
// Distance between chair and desk centres, in metres. At .744 the
// front feet still have clearance from the drawer and both table legs.
const chairReach=(map,pattern)=>map==='classroom'&&(pattern==='facing-aisle'||pattern==='pairs'||pattern==='cross-rows') ? .744 : .78;

// Use the position from the actual round, including seats received
// over the network. Never infer a different chair from a local seed.
export function deskReach(seat){
 const reach=(seat?.map==='classroom'||seat?.unit)?Math.hypot(seat.x-seat.deskX,seat.z-seat.deskZ)/deskUnit(seat):.78;
 return Number.isFinite(reach)&&reach>0?reach:.78;
}

// Pure per-room data. Never replace the exported default array: a server can
// run rooms with different layouts in the same JavaScript process safely.
export function createSeatLayout(seed=73,arrangement=null,map='classroom',mapScale=1){
 if(map==='pool')return POOL_SEATS;
 if(map==='bus')return BUS_ALL_SEATS;
 if(mapKind(map)==='cafeteria')return CAFETERIA_SEATS;
 if(mapKind(map)==='exam'&&!(mapScale>1))return examSeats(seed,turnedClass(map));
 if(mapKind(map)==='hotpot')return hotpotLayout(seed,turnedClass(map)).seats;
 if(mapKind(map)==='toilet')return toiletPlan(seed).seats;
 if(mapKind(map)==='dorm')return DORM_SEATS;
 if(mapKind(map)==='playground')return PLAYGROUND_SEATS.map(s=>({...s,fieldVariant:(Number(seed)>>>0)%6}));
 const kind=mapKind(map),large=kind==='classroom'&&mapScale>1;
 const patterns=kind==='classroom'&&!large?roomPatterns.classroom.slice(0,4):roomPatterns[kind]||LAYOUT_PATTERNS;
 const index=Number(seed)>>>0;
 const explicit=patterns.includes(arrangement)||LAYOUT_PATTERNS.includes(arrangement);
 const pattern=kind!=='cleanup'&&explicit?arrangement:patterns[index%patterns.length];
 if(map==='tiered'&&Object.hasOwn(lectureKeys,pattern))return lecturePlan(lectureKeys[pattern],mapScale).seats;
 if(mapScale>1&&isStudyRoom(kind)){
  const seats=largeStudyPlan(kind,pattern,index,mapScale,CLASS_TURN.x/2,LAB_DIVIDER);
  if(seats)return seats;
 }
 const random=layoutRandom(seed),raw=[];
 // A paired desktop is 1.20m across. Centre pairs as a unit so a lateral
 // correction to an outer bank cannot pull adjoining edges apart.
 const halfPair=.625,midX=CLASS_TURN.x/2;
 const regularDay=kind==='classroom',standard=regularDay||kind==='night';
 const pair=(x,z,yaw=0,halfWidth=halfPair)=>{
  for(const side of [-1,1])raw.push({deskX:x+side*halfWidth,deskZ:z,yaw});
 };
 const add=(x,z,yaw=0)=>raw.push({deskX:mapKind(map)==='tiered'?(x< -3?x+.15:x):x< -3?x+.45:x,deskZ:z,yaw});
 // Workstations at right angles, face to face and side by side all
 // share one joint. Keep bank centrelines and through-aisles fixed.
 const labPitch=LAB_DIVIDER.width+LAB_DIVIDER.joint;
 const labBack=(LAB_DIVIDER.depth+LAB_DIVIDER.joint)/2;
 if(pattern==='lab-islands'){
  // End-facing terminal beside a back-to-back pair, with a continuous
  // passage at the windows (BV1LsWj6eEEU 22:30, 22:40).
  // 18:00, looking down the centre of the lab. Pair each inner edge
  // with its opposite across a narrower passage. The outside terminals,
  // chairs, dividers and drawer targets all follow their island.
  const halfPassage=.91;
  for(const z of [-6.36,-1.56,3.24])for(const side of [-1,1]){
   const x=midX+side*(labPitch/2+LAB_DIVIDER.width/2+halfPassage);
   pair(x,z-labBack,0,labPitch/2);
   pair(x,z+labBack,Math.PI,labPitch/2);
   raw.push({deskX:x+side*(labPitch+labBack),deskZ:z,yaw:-side*Math.PI/2});
  }
 }else if(pattern==='lab-cross'){
  // Side-facing runs. Leave an uninterrupted transverse gap between the
  // groups and space behind the window seats (BV1bU1SzXEBm 11:53).
  for(const x of [midX-3.93,midX,midX+3.93]){
   for(const z of [-4.835-labPitch/2,-4.835+labPitch/2,1.23-labPitch,1.23,1.23+labPitch])for(const side of [-1,1]){
    raw.push({deskX:x+side*labBack,deskZ:z,yaw:-side*Math.PI/2});
   }
  }
 }else if(pattern==='cleanup-aisle'){
  // 11F, board 01 at 01:30: two walkways between three double banks.
  for(const z of [-7,-4.35,-1.70,.95,3.60])for(const x of [midX-4.05,midX,midX+4.05])pair(x,z);
 }else if(pattern==='facing-aisle'&&kind==='classroom'){
  // The rear wall has three islands facing along the length of the
  // room. The middle one is the end of the aisle. Keep its seat IDs
  // (24..27), and leave room at both sides for the two post approaches.
  const halfDepth=.428,halfWidth=.604,back=-5.932,front=2.476;
  // Leave a two-way turn at the end of the aisle. Offset the flanking
  // tables slightly behind the centre table, with .77 m side passages.
  for(const side of [-1,1])for(const bank of [-1,1]){
   pair(midX+bank*3.185,back-.26+side*halfDepth,side<0?0:Math.PI,halfWidth);
  }
  // The entrance is slightly wider than the passage between the next two tables.
  // Move each four-desk island as one, including its chairs and drawers.
  for(const [row,spread] of [[(back+front)/2+.141,2.51],[front,2.572]]){
   for(const end of [1,-1])for(const bank of [-1,1])for(const side of (row<0?[-bank,bank]:[-1,1])){
    raw.push({deskX:midX+bank*spread+side*halfDepth,deskZ:row+end*halfWidth,yaw:-side*Math.PI/2});
   }
  }
  pair(midX,back-halfDepth,0,halfWidth);
  pair(midX,back+halfDepth,Math.PI,halfWidth);
 }else if(pattern==='facing-aisle'){
  // Blackout room: retain the three transverse rows and their IDs. Use
  // the rear four-top as the axis of the aisle instead of the old x=0.
  // The 1.20 x .849 tops meet with the same joints as the day classroom.
  for(const row of [-3.44,.21,3.97])for(const end of [-1,1]){
   for(const bank of [-1,1])for(const side of [-1,1]){
    raw.push({deskX:midX+bank*2.49+side*.428,deskZ:row+end*.604,yaw:-side*Math.PI/2});
   }
  }
  pair(midX,-6.45-.428,0,.604);
  pair(midX,-6.45+.428,Math.PI,.604);
 }else if(pattern==='rows-wide'||pattern==='rows-long'){
  const wide=pattern==='rows-wide',xs=wide?[-5,-2.5,0,2.5,5]:[-4.8,-1.6,1.6,4.8];
  // Four rows of five or five rows of four. On terraces the front two rows
  // share the deeper zero-height platform; no desktop straddles a riser.
  const zs=mapKind(map)==='tiered'?(wide?[-7.67,-4.07,-.47,3.13]:[-7.67,-4.07,-.47,2.75,4.65]):kind==='exam'?(wide?[-7.32,-3.60,.12,3.84]:[-7.42,-4.55,-1.68,1.19,4.06]):kind==='computer'?(wide?[-7.40,-3.64,.12,3.88]:[-7.44,-4.49,-1.54,1.41,4.36]):wide?[-7.05,-3.50,.05,3.60]:[-7.10,-4.42,-1.74,.94,3.62];
  for(const z of zs)for(const x of xs)add(x,z);
 }else if(mapKind(map)==='tiered'){
  // Four full-depth terraces leave enough space for the real desk AND its
  // chair in both directions. A four-desk island must never straddle a riser.
  for(const [row,z]of [-7.67,-4.07,-.47,3.13].entries()){
   const count=row===3?6:8;
   if(pattern==='single')for(const x of (count===8?[-5.65,-4.10,-2.55,-1,.55,2.10,3.65,5.20]:[-5.3,-3.2,-1.1,1.0,3.1,5.2]))add(x,z);
   else if(pattern==='pairs'||pattern==='mixed'&&random()<.5){for(const x of (count===8?[-5.65,-4.37,-2.43,-1.15,.79,2.07,4.01,5.29]:[-5.3,-4.02,-.64,.64,4.02,5.3]))add(x,z);}
   else {for(const x of [-3.75,1.1])for(const dz of [-.44,.44])for(const dx of [-.625,.625]){if(count===6&&x===1.1&&dz>.0)continue;add(x+dx,z+dz,dz>0?Math.PI:0);}}
  }
 }else if(pattern==='single'||pattern==='pairs'){
  const xs=pattern==='single'?[-5.90,-3.55,-1.20,1.20,3.55,5.90]:[-5.80,-4.52,-.64,.64,4.07,5.35];
  const rowDepths=regularDay&&pattern==='pairs'?[-6.67,-4.02,-1.445,1.19,3.47]:regularDay?[-6.74,-3.93,-1.12,1.69,4.50]:
   kind==='computer'?[-7.44,-4.49,-1.54,1.41,4.36]:
   kind==='night'?[-7.10,-4.22,-1.34,1.54,4.42]:[-7.10,-4.42,-1.74,.94,3.62];
  const spacing=regularDay?3.82:4.45,centreLead=[0,.12,.46,1.14,1.29];
  for(const [row,z] of rowDepths.entries()){
   if(standard&&pattern==='pairs'){
    // Joined desks in the double rows, two separate desks opposite
    // the podium with a clear approach between them (seating clip 00:57).
    const front=regularDay&&z===rowDepths.at(-1);
    // The centre bank steps towards the platform at the front. The
    // outer banks stop early, leaving a cross aisle at both doors.
    const lead=regularDay?centreLead[row]:0;
    for(const bank of [-1,0,1]){
     const split=front&&bank===0;
     // Keep the split desks on the centre bank's axis. The
     // teacher can walk between them from the lectern.
     const offset=regularDay&&bank===0 ? -.54 : 0;
     pair(midX+bank*(front?4.11:spacing)+offset,bank===0?z+lead:z,0,split ? .96 : .604);
    }
   }
   else if(kind==='computer'&&pattern==='pairs'){
    // Balance the two window-side passages. A station is 1.22 m wide,
    // including the aluminium strips on either side of the terminal.
    for(const bank of [-1,0,1])pair(midX+bank*4.71,z,0,labPitch/2);
   }
   else for(const x of xs)add(x,z);
  }
 }else{
  // In the standard room leave a cross aisle at the stage and an
  // approach to the rear display. Place islands by centre, like pairs.
  const blockRows=regularDay?[-6.32,-1.35,3.62]:
   kind==='computer'?[-6.50,-1.65,3.20]:
   kind==='night'?[-6.22,-1.10,4.02]:[-6.22,-1.65,2.92];
  const spread=regularDay?4.06:4.45;
  const banks=standard?[midX-spread,midX,midX+spread]:[-4.75,0,4.75];
  const blocks=blockRows.flatMap(z=>banks.map(x=>({x,z})));
  // 7 four-seat islands + one pair, or 6 islands + three pairs = 30 places.
  const counts=pattern==='quads'?(standard?[4,0,4,4,4,4,4,4,2]:[4,4,4,4,4,4,4,2,0]):[4,2,4,2,4,4,4,2,4];
  if(pattern==='mixed')for(let i=counts.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[counts[i],counts[j]]=[counts[j],counts[i]];}
  // The imported top is .8486m deep; .83m centre spacing interpenetrated it.
  // Give facing desks a real seam without resizing their authored geometry.
  blocks.forEach(({x,z},i)=>{
   const n=counts[i];
   if(n===4){
    // The four tops read as a single island at 01:40 (BV1LsWj6eEEU).
    // Leave a narrow joint in both directions and keep the centre fixed.
    const joined=kind==='classroom'&&pattern==='quads';
    const halfRow=standard?.428:.44,halfTop=standard?.604:halfPair;
    // At 01:30–02:20 the two front groups and the middle group by the
    // corridor sit across the room. The back row faces along its length.
    if(joined&&(i>=6||i===3)){
     for(const side of [-1,1])for(const end of [-1,1]){
      raw.push({deskX:x+side*halfRow,deskZ:z+end*halfTop,yaw:-side*Math.PI/2});
     }
     return;
    }
    for(const dz of [-halfRow,halfRow]){
     const yaw=dz>0?Math.PI:0;
     if(standard)pair(x,z+dz,yaw,halfTop);
     else for(const dx of [-halfPair,halfPair])add(x+dx,z+dz,yaw);
    }
   }else if(n===2){
    const loose=pattern==='mixed'&&random()>.5;
    if(standard&&!loose)pair(x,z,0,.604);
    else for(const dx of loose?[-1.05,1.05]:[-.64,.64]){
     if(standard)raw.push({deskX:x+dx,deskZ:z,yaw:0});
     else add(x+dx,z,0);
    }
   }
  });
 }
 if(turnedClass(map))for(const desk of raw){desk.deskX=CLASS_TURN.x-desk.deskX;desk.deskZ=CLASS_TURN.z-desk.deskZ;desk.yaw=(desk.yaw+Math.PI)%(Math.PI*2);}
 // Keep the desk pattern intact. Only shift an overhanging bank enough
 // to leave a 5 cm lip between the widest top and the corridor steps.
 if(kind==='tiered'){
  const lip=TIER_STEPS.at(-1).maxX-.65;
  const shift=Math.max(0,...raw.map(s=>s.deskX-lip));
  if(shift>0)for(const desk of raw)desk.deskX-=shift;
 }
 const reach=chairReach(kind,pattern),columns=6;
 const seats=raw.map((s,id)=>Object.freeze({...s,...(kind==='cleanup'?{standing:true,hideBook:true,hidePen:true}:{}),
  ...(large&&id===0?{mapScale}:{}),id,row:Math.floor(id/columns),col:id%columns,x:s.deskX-Math.sin(s.yaw)*reach,z:s.deskZ-Math.cos(s.yaw)*reach,pattern,map:kind}));
 return Object.freeze(seats);
}
function examSeats(seed,turn=false){
 const variant=(Number(seed)>>>0)%4,seats=[];
 const wide=variant!==1;
 const xs=wide?(variant===2?[-4.87,-1.79,1.68,4.87].flatMap(x=>[x-.61,x+.61]):[-5.50,-3.98,-2.46,-.94,.94,2.46,3.98,5.5]):[-4.83,-1.65,1.65,4.83];
 const zs=wide?[-7.50,-3.72,.06,3.84]:[-7.70,-5.91,-4.12,-2.33,-.54,1.25,3.04,4.83];
 for(const [row,z] of zs.entries())for(const [col,baseX] of xs.entries()){
  const x=baseX+(variant===3?(row%2?.36:-.24):0);
  const seat={id:seats.length,deskX:x,deskZ:z,x,z:z-.78,yaw:0,row,col,pattern:['exam-rows','exam-columns','exam-pairs','exam-staggered'][variant],map:'exam',hideBook:true,hidePen:true};
  if(turn){seat.deskX=CLASS_TURN.x-seat.deskX;seat.deskZ=CLASS_TURN.z-seat.deskZ;seat.x=CLASS_TURN.x-seat.x;seat.z=CLASS_TURN.z-seat.z;seat.yaw=Math.PI;}
  seats.push(Object.freeze(seat));
 }
 return Object.freeze(seats);
}
export const MAX_CAMPUS_SEATS=BUS_ALL_SEATS.length;
export const SEATS=createSeatLayout(73);
export const PLAYER_SEAT=9;
export const FRIEND_SEATS=Object.freeze([2,6,16,19]);
export const COVERED_SEATS=Object.freeze([PLAYER_SEAT,...FRIEND_SEATS,0,5,10,15,20,25]);
export const AISLES=Object.freeze([CLASSROOM.minX+.27,-3.35,1.14,6.84]);
const prefabBoard=Object.freeze({x:1.25,z:7.45});
const prefabPosts=Object.freeze([-5.85,-5.00,-4.15,4.60,5.45,6.30].map((x,id)=>Object.freeze({id,x,z:8.08})));
export const BOARD=Object.freeze({...turnPoint(prefabBoard),yaw:Math.PI});
const frontPosts=Object.freeze(prefabPosts.map(p=>Object.freeze(turnPoint(p))));
// Wall normals determine the occupied position and the approach lane. The
// IDs are still the original slots, so remote clients can keep using postId.
const wallPost=(id,x,z,yaw)=>Object.freeze({id,x,z,yaw});
const nearDoor=wallPost(1,CLASSROOM.maxX-.36,-6.80,-Math.PI/2);
const cornerPost=wallPost(2,CLASSROOM.minX+.36,frontPosts[3].z,0);
const nearWindow=wallPost(4,CLASSROOM.minX+.36,-7.77,Math.PI/2);
const rearPost=(id,x)=>wallPost(id,x,CLASSROOM.maxZ-.34,Math.PI);
// Classroom 01:40, 02:20 and 03:10, looking in opposite directions.
// Keep the corner pair and split the two posts straddling the board-side door.
const commonFront=[frontPosts[0],nearDoor,cornerPost,frontPosts[3],nearWindow];
const computerPosts=Object.freeze([...commonFront,rearPost(5,3.10)]);
// Two uprights flanking the gratitude board, clear of the rear table.
// Preserve the other post IDs for ongoing rounds and rescue prompts.
const displayPost=(id,x)=>Object.freeze({...rearPost(id,x),height:2.34});
export const DETENTION=Object.freeze([...commonFront,displayPost(5,2.46),displayPost(6,-1.38)]);
// 15:50–17:00 shows two posts on the upper landing against a bare wall.
const tieredPosts=Object.freeze([frontPosts[0],nearDoor,rearPost(2,1.95),
 frontPosts[3],nearWindow,rearPost(5,-2.18)]);
// 39:00–39:10 shows the same window corner and the post beside the entrance.
const examPosts=Object.freeze([frontPosts[0],nearDoor,frontPosts[2],frontPosts[3],nearWindow,frontPosts[5]]);
// 32:53 and 33:10 show the end posts beyond the serving belts.
const diningPosts=Object.freeze([frontPosts[0],frontPosts[1],rearPost(2,3.10),
 frontPosts[3],nearWindow,rearPost(5,-4.95)]);
// 04:07 and 05:00 show two window-corner posts and a separate hall post.
// Keep the passage from the door to the office open.
const cleanupPosts=Object.freeze([frontPosts[0],nearDoor,cornerPost,
 frontPosts[3],nearWindow,rearPost(5,3.10),wallPost(6,CORRIDOR.minX+1.08,-8.99,0)]);
// Front corners and a single post by the rear display, clear of both aisles.
const endDisplayPosts=Object.freeze([frontPosts[0],nearDoor,cornerPost,
 frontPosts[3],nearWindow,rearPost(5,.28)]);
// Stall 21 occupies the side-wall mounting point. Keep the post on the
// front wall beside post 0, leaving the corridor entrance clear.
const washroomPosts=Object.freeze(endDisplayPosts.map(post=>post===nearDoor
 ?wallPost(post.id,4.05,frontPosts[0].z,0):post));
export function postApproach(post,map,distance=1.10){
 const yaw=post.yaw??(map==='bus'||turnedClass(map)?0:Math.PI);
 return {x:post.x+Math.round(Math.sin(yaw))*distance,z:post.z+Math.round(Math.cos(yaw))*distance,
  ...(post.busDeck!=null?{busDeck:post.busDeck}:{})};
}
export const teacherSpawnFor=map=>map==='bus'?{...BUS.driver,busDeck:0}:TEACHER_SPAWN;
export function boardForMap(map='classroom'){if(map==='pool')return POOL_BOARD;if(map==='bus')return BUS.board;return mapKind(map)==='playground'?PLAYGROUND_BOARD.writePosition:mapKind(map)==='dorm'?DORM_BOARD.writePosition:turnedClass(map)?BOARD:prefabBoard;}
// Overflow mounts follow the existing end walls. Keep the original IDs and
// only install as many additional targets as the playing roster can occupy.
// Reserved reconnect slots need an anchor even if offline at the bell.
const frontMount=x=>({x,z:frontPosts[0].z,yaw:0});
const backMount=x=>({x,z:CLASSROOM.maxZ-.34,yaw:Math.PI});
const rearPairs=[-3.26,4.94,-4.47,3.93,-5.58].map(backMount);
const extraMounts={
 classroom:rearPairs,night:rearPairs,tiered:rearPairs,toilet:[-3.54,...rearPairs.slice(1).map(p=>p.x)].map(backMount),cleanup:[-3.84,4.94,-4.9,3.99].map(backMount),
 computer:[-3.05,5.02,-4.42,6.1,-5.65].map(backMount),
 cafeteria:[-3.88,5.26,-2.68,6.22].map(backMount).concat(frontMount(-5.33)),
 exam:[backMount(-2.63),backMount(3.86),backMount(-5.49),frontMount(-4.91),frontMount(5.55)],
 hotpot:[backMount(-4.82),backMount(5.78),backMount(-5.76),frontMount(-5.1),frontMount(5.32)],
 dorm:[{x:12.02,z:7.48,yaw:-Math.PI/2}],
 // The upstairs end wall has no seat, door, stair opening or driver gate.
 bus:[-14.94,-13.89,-12.84].map(z=>({x:BUS.body.minX+.32,z,busDeck:1,yaw:Math.PI/2})),
 pool:[-22.8,-23.6,-24.4].map(x=>({x,z:POOL_POSTS[0].z,yaw:0}))
};
export function roundPosts(map,players,reserved=players){
 const kind=mapKind(map);
 if(kind==='playground')return playgroundForPlayers(Math.max(players,reserved-1)).posts;
 const base=detentionForMap(map);
 const needed=reserved-1-base.length;
 if(needed<=0&&!(players>STANDARD_MAX&&(kind==='pool'||kind==='toilet')))return base;
 // The pool row is on the negative-Z wall. The deck is on its +Z side.
 // Leave a person-sized approach between the last cubicle and the new row.
 const fixed=kind==='pool'?base.map(p=>Object.freeze({...p,yaw:0})):
             kind==='toilet'?base.map(p=>p.id===5?Object.freeze({...p,...backMount(-2.5)}):p):base;
 const added=extraMounts[kind].slice(0,Math.max(0,needed));
 return Object.freeze([...fixed,...added.map((p,i)=>Object.freeze({...p,id:base.length+i}))]);
}
export function detentionForMap(map='classroom'){
 switch(mapKind(map)){
  case 'classroom':return DETENTION;
  case 'computer':return computerPosts;
  case 'hotpot':return endDisplayPosts;
  case 'toilet':return washroomPosts;
  case 'tiered':return tieredPosts;
  case 'exam':return examPosts;
  case 'cafeteria':return diningPosts;
  case 'cleanup':return cleanupPosts;
  case 'pool':return POOL_POSTS;
  case 'bus':return BUS_POSTS;
  case 'playground':return PLAYGROUND_POSTS;
  case 'dorm':return DORM_POSTS;
  default:return turnedClass(map)?frontPosts:prefabPosts;
 }
}
export const DOORS=HALL_DOORS;
export const PARTITIONS=Object.freeze([{minX:7.20,maxX:7.40,minZ:-10.20,maxZ:DOORS[0].minZ},{minX:7.20,maxX:7.40,minZ:DOORS[0].maxZ,maxZ:DOORS[1].minZ},{minX:7.20,maxX:7.40,minZ:DOORS[1].maxZ,maxZ:9.02}]);
export const PODIUM=Object.freeze({halfWidth:3.15,front:6.50,back:CLASSROOM.maxZ,height:.16,tread:.17});
// The daylight room has one continuous riser under the full board.
// All other floors retain the two-level approach. Coordinates in this
// block are local to the teaching wall, before the CLASS_TURN rotation.
export const DAY_PODIUM=Object.freeze({halfWidth:3.79,front:6.54,back:CLASSROOM.maxZ,height:.33,tread:0});
export function podiumForMap(map,layout){
 const scale=layout?.mapScale??layout?.seats?.[0]?.mapScale??layout?.[0]?.mapScale??1;
 return mapKind(map)==='classroom'&&scale>1?DAY_PODIUM:PODIUM;
}
export const LECTERN=Object.freeze({minX:-1.240,maxX:-.450,minZ:PODIUM.front,maxZ:PODIUM.front+.577,minY:PODIUM.height,maxY:1.15});
export const DAY_LECTERN=Object.freeze({minX:-1.36,maxX:-.33,minZ:DAY_PODIUM.front+.035,maxZ:DAY_PODIUM.front+.715,
 minY:DAY_PODIUM.height,maxY:DAY_PODIUM.height+1.115});
const turnedLectern=Object.freeze(turnBox(LECTERN)),dayLectern=Object.freeze(turnBox(DAY_LECTERN));
export function lecternForMap(map,layout){
 return podiumForMap(map,layout)===DAY_PODIUM?dayLectern:turnedClass(map)?turnedLectern:LECTERN;
}
const V=(minX,maxX,minZ,maxZ,minY=0,maxY=CEILING_HEIGHT)=>Object.freeze({minX,maxX,minZ,maxZ,minY,maxY});
export const DOOR_LEAVES=Object.freeze(DOORS.map(d=>V(7.30,8.88,d.maxZ-.07,d.maxZ+.07,.04,3.02)));
// Continuous shell: classroom proportions are independent of the longer corridor.
// The lift portal/cabin use the corridor's end, never the classroom's rear wall.
const portalZ=CORRIDOR.maxZ,west=CLASSROOM.minX;
const endWalls=Object.freeze([
 V(CORRIDOR.minX,LIFT.minX,portalZ,portalZ+.20),V(LIFT.maxX,CORRIDOR.maxX+.20,portalZ,portalZ+.20),
 V(OFFICE.minX-.20,OFFICE.doorMinX,OFFICE.maxZ,CORRIDOR.minZ),V(OFFICE.doorMaxX,OFFICE.maxX+.20,OFFICE.maxZ,CORRIDOR.minZ),
 V(OFFICE.minX-.20,OFFICE.minX,OFFICE.minZ-.20,OFFICE.maxZ),V(OFFICE.maxX,OFFICE.maxX+.20,OFFICE.minZ-.20,OFFICE.maxZ),
 V(OFFICE.minX,OFFICE.maxX,OFFICE.minZ-.20,OFFICE.minZ),
 V(LIFT.minX-.20,LIFT.minX,portalZ,LIFT.maxZ+.20),V(LIFT.maxX,LIFT.maxX+.20,portalZ,LIFT.maxZ+.20),V(LIFT.minX,LIFT.maxX,LIFT.maxZ,LIFT.maxZ+.20)
]);
const commonCorridorEdges=[
 V(CORRIDOR.maxX,CORRIDOR.maxX+.20,CORRIDOR.minZ,CORRIDOR.maxZ),
 V(CLASSROOM.maxX,CORRIDOR.minX,CORRIDOR.minZ,CLASSROOM.minZ-.20),
 V(CLASSROOM.maxX,CORRIDOR.minX,CLASSROOM.maxZ+.22,ALCOVE_ENTRY.minZ),
 V(CLASSROOM.maxX,CORRIDOR.minX,ALCOVE_ENTRY.maxZ,CORRIDOR.maxZ),
];
// The lift-side storage recess is behind the classroom. On the field floor
// its footprint lies on the outer two lanes and the track-side apron.
function alcoveBoardVolumes({x,z,yaw,width,height,bottom,post,baseDepth}){
 // Slice the slanted parts like the school doors. A single box would
 // catch chalk in the empty space in front of and behind the board.
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const part=(u,v,w,d,low,high)=>orientedVolume(x+c*u+s*v,z-s*u+c*v,yaw,w,d,low,high);
 const strip=(w,d,v,low,high)=>Array.from({length:8},(_,i)=>
  part(w*((i+.5)/8-.5),v,w/8,d,low,high));
 return [
  ...strip(width,.070,0,bottom,bottom+height),
  ...strip(width-.16,.16,.08,bottom-.024,bottom+.019),
  ...strip(post*2,.036,0,.395,.445),
  ...[-post,post].flatMap(u=>[
   part(u,0,.052,.064,.13,bottom+height/2+.076),
   ...[-1,0,1].map(i=>part(u,i*baseDepth/3,.08,baseDepth/3,0,.18))
  ])
 ];
}
// The board sits behind the walkable limit. Only 3D item and sight
// queries need its individual parts, never the walking/AI route grid.
const alcoveStand=Object.freeze(alcoveBoardVolumes(ALCOVE_STORAGE));
const corridorEdges=[...commonCorridorEdges,
 V(ALCOVE_ENTRY.wallX-ALCOVE_ENTRY.rightDepth,ALCOVE_ENTRY.wallX,ALCOVE_ENTRY.minZ,
  ALCOVE_ENTRY.minZ+ALCOVE_ENTRY.rightWidth,0,ALCOVE_ENTRY.height),
 V(LIFT_ALCOVE.minX-.20,LIFT_ALCOVE.maxX,LIFT_ALCOVE.minZ-.20,LIFT_ALCOVE.minZ),
 V(LIFT_ALCOVE.minX-.20,LIFT_ALCOVE.maxX,LIFT_ALCOVE.maxZ,LIFT_ALCOVE.maxZ+.20),
 V(LIFT_ALCOVE.minX-.20,LIFT_ALCOVE.minX,LIFT_ALCOVE.minZ,LIFT_ALCOVE.maxZ)
];
const classEdges=[
 V(west-.20,west,CLASSROOM.minZ-.20,CLASSROOM.maxZ+.22),
 V(west,CORRIDOR.minX,CLASSROOM.minZ-.20,CLASSROOM.minZ),
 V(west,CORRIDOR.minX,CLASSROOM.maxZ,CLASSROOM.maxZ+.22)
];
const dormCommonWalls=endWalls;
const headers=[...DOORS.map(d=>V(7.20,7.40,d.minZ,d.maxZ,3.08)),V(OFFICE.doorMinX,OFFICE.doorMaxX,OFFICE.maxZ,CORRIDOR.minZ,3.08),V(LIFT.minX,LIFT.maxX,portalZ,portalZ+.20,3.12),V(ALCOVE_ENTRY.wallX-.20,ALCOVE_ENTRY.wallX,ALCOVE_ENTRY.minZ,ALCOVE_ENTRY.maxZ,ALCOVE_ENTRY.height)];
const baseWalls=Object.freeze([...PARTITIONS,...classEdges,...corridorEdges,...endWalls]);
const liftThreshold=()=>V(LIFT.minX,LIFT.maxX,portalZ-.02,portalZ+.22,.02,3.12);
const sealedLift=ELEVATOR_ENABLED?[]:[liftThreshold()];
export const WALLS=Object.freeze([...baseWalls,...DOOR_LEAVES,...sealedLift]);
export const WALL_VOLUMES=Object.freeze([...baseWalls.map(d=>V(d.minX,d.maxX,d.minZ,d.maxZ,d.minY??0,d.maxY??CEILING_HEIGHT)),...DOOR_LEAVES,...sealedLift,...headers]);
const hallCeilings=Object.freeze([V(CORRIDOR.minX-.20,CORRIDOR.maxX+.20,CORRIDOR.minZ-.22,portalZ+.20,CEILING_HEIGHT,CEILING_HEIGHT+.16),V(OFFICE.minX-.20,OFFICE.maxX+.20,OFFICE.minZ-.20,OFFICE.maxZ,OFFICE.height,OFFICE.height+.16),V(LIFT.minX-.20,LIFT.maxX+.20,portalZ+.20,LIFT.maxZ+.20,3.12,3.28)]);
// Floor finish extent on the lift side. No dropped slab above either entrance.
export const FIELD_LANDING=V(CORRIDOR.minX,CORRIDOR.maxX,PLAYGROUND_LAYOUT.entrance.maxZ+.006,portalZ,CEILING_HEIGHT,CEILING_HEIGHT+.16);
const fixedCeilings=Object.freeze([V(LIFT_ALCOVE.minX-.20,LIFT_ALCOVE.maxX,LIFT_ALCOVE.minZ-.20,LIFT_ALCOVE.maxZ+.20,ALCOVE_ENTRY.height,ALCOVE_ENTRY.height+.16),...hallCeilings]);
// Height to underside of each room ceiling. The hallway and office have their own slabs.
const teachingHeights=Object.freeze({classroom:4.72,cleanup:4.10,night:4.10,computer:4.08,hotpot:4.18,toilet:4.04,cafeteria:4.25,exam:4.72,tiered:TIERED_CEILING_HEIGHT});
export function teachingRoomHeight(map){return mapKind(map)==='pool'?POOL_HALL.height:teachingHeights[mapKind(map)]??CEILING_HEIGHT;}
const roomCeilings=Object.fromEntries(Object.entries(teachingHeights).map(([map,h])=>[map,Object.freeze([V(west-.20,7.40,-10.20,9.02,h,h+.16),...fixedCeilings])]));
const poolCeilings=Object.freeze([V(-26,1,-10,8.8,5.2,5.36),V(1,7.2,-10,8.8,3.29,3.41),...fixedCeilings]);
const dormCeilings=Object.freeze([...DORM_CEILINGS,...fixedCeilings]);
const upperWallsByMap=Object.fromEntries(Object.entries(teachingHeights).filter(([,h])=>h>CEILING_HEIGHT).map(([map,h])=>[map,Object.freeze([
 V(west-.20,west,-10.20,9.02,CEILING_HEIGHT,h),V(7.20,7.40,-10.20,9.02,CEILING_HEIGHT,h),
 V(west,7.20,-10.20,-10.00,CEILING_HEIGHT,h),V(west,7.20,8.80,9.02,CEILING_HEIGHT,h)
])]));
export function ceilingVolumes(map='classroom'){const kind=mapKind(map);return kind==='playground'?hallCeilings:kind==='pool'?poolCeilings:kind==='dorm'?dormCeilings:roomCeilings[kind]||fixedCeilings;}
// The teacher laptop is only present on computer floors. Separate base and
// lid bounds avoid treating the air above its keyboard as a solid monitor.
const labDesk=lecternForMap('computer');
export const LAB_LAPTOP=Object.freeze({
 x:(labDesk.minX+labDesk.maxX)/2,y:1.1475,z:(labDesk.minZ+labDesk.maxZ)/2,
 yaw:turnedClass('computer')?0:Math.PI
});
function laptopVolume(front,back,bottom,top){
 const {x,y,z,yaw}=LAB_LAPTOP,sign=Math.cos(yaw);
 const a=z+sign*front,b=z+sign*back;
 return V(x-.33,x+.33,Math.min(a,b),Math.max(a,b),y+bottom,y+top);
}
const laptopVolumes=Object.freeze([
 laptopVolume(-.215,.215,0,.052),laptopVolume(.181,.256,.034,.422)
]);
export const REAR_CLASS_CABINET=Object.freeze({...V(-6.16,-4.98,-9.94,-9.46,0,1.47),id:'rear-class-cabinet'});
// Positions in the same unturned space as the meshes. A rail is a shelf at
// chest height, not a floor-to-ceiling wall. Keep the crawl route underneath.
export const frontTray=Object.freeze({z:8.610,width:7.55,depth:.20});
export const rearTray=Object.freeze({z:-9.82,width:5.56,depth:.20});
export const displayPose=map=>mapKind(map)==='classroom'?{x:.48,scale:.854}:{x:.16,scale:.95};
function boardShelves(map){
 if(!turnedClass(map))return [];
 const tray=(id,b,x,scale,low,high,lip)=>Object.freeze({
  ...turnBox(V(x-b.width*scale/2,x+b.width*scale/2,b.z-b.depth/2-lip,b.z+b.depth/2,low,high)),
  id,crawlUnder:true
 });
 const front=tray('front-board-tray',frontTray,0,1.001,1.292,1.348,.003);
 if(mapKind(map)==='tiered')return [front];
 const {x,scale}=displayPose(map);
 return [front,tray('rear-board-tray',rearTray,x,scale,.02+scale*1.265,.02+scale*1.319,0)];
}
const ordinaryFurniture=Object.freeze([Object.freeze(turnBox(REAR_CLASS_CABINET))]);
export function specialFurnitureVolumes(map='classroom',seats){
 const kind=mapKind(map);return kind==='exam'?EXAM_HALL_SOLIDS:kind==='pool'?POOL_FIXTURES:kind==='cleanup'?[...ordinaryFurniture,...cleaningBins.map(b=>orientedVolume(b.x,b.z,b.yaw,.76,.64,0,1.05)),
  ...cautionSigns.map(s=>orientedVolume(s.x,s.z,s.yaw,s.width,s.depth,0,s.height))]:kind==='classroom'?ordinaryFurniture:kind==='cafeteria'?SERVING_SOLIDS:kind==='hotpot'?diningPlanForSeats(seats).solids:kind==='toilet'?toiletPlanForSeats(seats).solids:kind==='dorm'?DORM_SOLIDS:kind==='playground'?PLAYGROUND_SOLIDS.filter(s=>!s.id.includes('-wall')):[];
}
function specialWalkSolids(map,seats){const kind=mapKind(map);return kind==='dorm'?DORM_WALK_SOLIDS:kind==='hotpot'?diningPlanForSeats(seats).walk:kind==='toilet'?toiletPlanForSeats(seats).walk:specialFurnitureVolumes(map).filter(s=>!s.walkable);}
// Full-height glazed partitions and two operable doors replace the fence along
// the hall. The alcove stays sealed on this floor to leave all four lanes free.
const outdoorFixedWalls=Object.freeze([...PARTITIONS.map(p=>V(p.minX,p.maxX,p.minZ,p.maxZ)),...commonCorridorEdges,...endWalls,
 V(CLASSROOM.maxX,CORRIDOR.minX,ALCOVE_ENTRY.minZ,ALCOVE_ENTRY.maxZ)]);
const poolWalls=Object.freeze([...PARTITIONS,...corridorEdges,...endWalls,...POOL_WALLS]);
const outdoorWalls=Object.freeze([...outdoorFixedWalls,...PLAYGROUND_SOLIDS.filter(s=>s.id.includes('-wall')).flatMap(s=>{
 if(!s.id.startsWith('playground-east-wall-'))return [s];
 if(s.minZ<CORRIDOR.minZ)return [Object.freeze({...s,maxZ:CORRIDOR.minZ})];
 if(s.maxZ>CORRIDOR.maxZ)return [Object.freeze({...s,minZ:CORRIDOR.maxZ})];
 return [];
})]);
const outdoorHeaders=Object.freeze(headers.slice(0,-1)); // No alcove lintel.
// The physical shaft is separate from the bind/rescue target at its centre.
function postVolumes(map,seats,posts=detentionForMap(map)){
 const kind=mapKind(map);
 if(kind==='playground')return [];
 // The original coach mounts are already present in BUS_FURNITURE.
 const active=kind==='bus'?posts.slice(BUS_POSTS.length):posts;
 return active.map(p=>{
  const base=floorHeight(p.x,p.z,map,p.busDeck??0,seats);
  return {...V(p.x-.10,p.x+.10,p.z-.10,p.z+.10,base,base+(p.height??2.06)),...(p.busDeck!=null?{busDeck:p.busDeck}:{}),id:'detention-post-'+p.id};
 });
}
export function enclosureVolumes(map='classroom',context=null){
 if(map==='bus')return [...BUS_WALLS,...BUS_FURNITURE,...(context?.postVolumes??[]),...BUS_DECK_SLABS,...coachDoorVolumes(context??{}),...(context?.furnitureDynamicSolids??coachDoorSolids())];
 const kind=mapKind(map),shell=context?.wallVolumes||(kind==='pool'?[...poolWalls,...headers]:kind==='playground'?[...outdoorWalls,...outdoorHeaders]:kind==='dorm'?[...dormCommonWalls,...DORM_SHELL_SOLIDS,...DORM_CORRIDOR_SOLIDS,...sealedLift,...headers.slice(2)]:WALL_VOLUMES);
 const furniture=context?.furnitureVolumes||[...specialFurnitureVolumes(map),...specialFurnitureDoors(map),...(kind==='computer'?labDividers(createSeatLayout(73,null,map)):[])];
 return [...shell,...furniture,...(context?.boardShelves??boardShelves(map)),...(context?.postVolumes||postVolumes(map)),...(upperWallsByMap[kind]||[]),...ceilingVolumes(map),...(kind==='computer'?laptopVolumes:[]),...(context?.dynamicSolids||[]),...(kind==='dorm'||kind==='playground'?[]:alcoveStand)];
}
function roleLockerBounds({x,z,yaw}){
 const front=x+.405*Math.sign(yaw),back=x-.34*Math.sign(yaw);
 return V(Math.min(front,back),Math.max(front,back),z-1.40,z+1.40,0,2.28);
}
export const hallPhone=map=>mapKind(map)==='dorm'
 ?{x:CORRIDOR.minX+.02,y:1.43,z:8.414,yaw:Math.PI/2,scale:1.34}
 :{x:CORRIDOR.maxX-.02,y:1.43,z:ROLE_LOCKER.z+1.98,yaw:-Math.PI/2,scale:1};
function wallFittings(map){
 if(map==='bus')return [];
 const {x,y,z,yaw,scale:k}=hallPhone(map),nx=Math.sin(yaw);
 // The receiver sits on one side of the case. Do not extend its extra
 // depth along the whole wall. Only the hook remains after pickup.
 const part=(id,u,w,depth,half)=>({
  ...orientedVolume(x+nx*depth*k/2,z-nx*u*k,yaw,w*k,depth*k,y-half*k,y+half*k),
  id,crawlUnder:true
 });
 const boxes=[part('phone-case',0,.34,.121,.23),part('phone-receiver',-.094,.098,.172,.184)];
 if(mapKind(map)==='cleanup')broomHooks.forEach((p,i)=>{
  boxes.push({...orientedVolume(p.x-.086*Math.sin(p.yaw),p.z,p.yaw,.12,.246,.913,1.001),id:'broom-rack-'+i,crawlUnder:true});
 });
 return boxes;
}
const officeLedges=()=>{
 const w=officeWindow,{minX,maxX,maxZ}=officePlan,mid=(minX+maxX)/2,half=(maxX-minX)*w.span/2;
 const part=(id,x,r,depth,lo,hi)=>({...V(x-r,x+r,maxZ-depth,maxZ,lo,hi),id,crawlUnder:true});
 return [
  part('office-window-sill',mid,half+w.edge,w.offset+w.depth/2,w.sill-.082,w.sill-.018),
  ...[-1,1].map(side=>part('office-curtain-'+side,mid+side*(half-w.curtainInset),
   w.curtainWidth*.52+.06,w.curtainOffset+w.fold,.929,3.49))
 ];
};
const fixedOfficeSolids=Object.freeze([
  ...officeLedges(),
  V(officePlan.minX+.04,officePlan.minX+.71,officeShelfCenters[0]-1.16,officeShelfCenters.at(-1)+1.16,0,2.79),
  ...officeDeskPlans.map(d=>({...orientedVolume(d.x,d.z,d.yaw,d.width,d.depth,0,.985),crawlUnder:true,crawlClearance:CRAWL_TUNING.clearance})),
  ...officeDeskPlans.map(d=>{const p=officeOffset(d,-.42,.19);return {...orientedVolume(p.x,p.z,d.yaw,.66,.08,1.105,1.482),crawlUnder:true};}),
  V(officePlan.maxX-.68,officePlan.maxX-.02,11.075,14.925,0,1.291),
  V(officePlan.maxX-officePlan.corner,officePlan.maxX,officePlan.minZ,officePlan.minZ+officePlan.corner,0,officePlan.height),
  V(officeBinPlan.x-officeBinPlan.width/2,officeBinPlan.x+officeBinPlan.width/2,officeBinPlan.z-officeBinPlan.depth/2,officeBinPlan.z+officeBinPlan.depth/2,0,officeBinPlan.height),
  V(officeBoardPlan.x-1.35,officeBoardPlan.x+1.35,officeBoardPlan.z-.37,officeBoardPlan.z+.37,0,2.48)
].map(endBounds));
export const OFFICE_SOLIDS=Object.freeze([...fixedOfficeSolids,roleLockerBounds(ROLE_LOCKER)]);
const dormOfficeSolids=Object.freeze([...fixedOfficeSolids,roleLockerBounds(DORM_LOCKER)]);
export const officeSolidsForMap=map=>mapKind(map)==='dorm'?dormOfficeSolids:OFFICE_SOLIDS;
export function floorHeight(x,z,map='classroom',deck=0,context=null){
 if(map==='pool')return poolFloor(x,z);
 if(map==='bus')return busFloorHeight(x,z,deck);
 if(mapKind(map)==='playground')return playgroundFloorHeight(x,z);
 if(mapKind(map)==='dorm')return 0;
 if(mapKind(map)==='tiered'&&z>-7.4){
  const plan=tierFor(context);
  if(!plan)return tierHeight(x,z);
  for(const t of plan.tiles)if(x>=t.minX&&x<t.maxX&&z>=t.minZ&&z<t.maxZ)return t.height;
  return 0;
 }
 if(turnedClass(map)){x=CLASS_TURN.x-x;z=CLASS_TURN.z-z;}
 const platform=podiumForMap(map,context);
 if(z<=platform.back&&z>=platform.front-platform.tread&&Math.abs(x)<=platform.halfWidth+platform.tread){
  return Math.abs(x)<=platform.halfWidth&&z>=platform.front?platform.height:platform.height/2;
 }
 return 0;
}
export function jumpHeadroom(actor,map,ground){
 const head=actor.id===-1?TEACHER_PROPORTIONS.bodyHeight:STUDENT_PROPORTIONS.bodyHeight;
 const kind=mapKind(map),slabs=kind==='bus'?BUS_DECK_SLABS:ceilingVolumes(map);
 let limit=Infinity;
 function check(volumes){
  for(const v of volumes)if(v.minY>ground+.04&&actor.x>=v.minX-.15&&actor.x<=v.maxX+.15&&actor.z>=v.minZ-.15&&actor.z<=v.maxZ+.15)limit=Math.min(limit,v.minY);
 }
 check(slabs);
 if(kind==='playground')check(outdoorHeaders);
 else if(kind==='dorm'){check(headers.slice(DOORS.length));check(DORM_SHELL_SOLIDS);check(DORM_CORRIDOR_SOLIDS);}
 else if(kind!=='bus')check(headers);
 return Math.max(0,limit-ground-head);
}
export function actorFloorHeight(actor,map='classroom',carrier=null){if(actor.mapActivity?.kind==='hang'&&mapKind(map)==='playground'){const bar=PLAYGROUND_LAYOUT.bars.find(b=>b.id===actor.mapActivity.id);if(bar)return Math.max(0,bar.height-1.65);}const carried=actor.captivity==='carried'&&carrier,support=carried?carrier:actor;if(!carried&&mapKind(map)==='dorm'&&actor.seated&&!actor._officeChair&&!actor.officeChair){const bed=DORM_SEATS.find(s=>s.id===(actor.bedId??actor.seatId));if(bed)return bed.supportHeight;}return floorHeight(support.x,support.z,map,support.busDeck,support)+(support.jumpHeight||0)+(support._clampLift??support.clampLift??0);}
// Heights are relative to the actor's support surface. A bunk's mattress
// replaces the floor origin; using the school-chair height adds it twice.
export function actorEyeHeight(actor,map='classroom'){
 if(mapKind(map)==='dorm'&&actor.seated&&!actor._officeChair&&!actor.officeChair)return actor.lying===false?BED_REST[DORM_SEATS[actor.bedId??actor.seatId]?.level??0].eye:.23;
 if(actor.small&&!actor.seated)return (actor.crouched?CRAWL_TUNING.eyeHeight:STUDENT_PROPORTIONS.eyeHeight)*SMALL_SCALE;
 if(actor.crouched&&!actor.seated)return CRAWL_TUNING.eyeHeight;
 return actor.id===-1?TEACHER_EYE_HEIGHT:actor.seated?1.43:STUDENT_PROPORTIONS.eyeHeight;
}
export function actorEyePosition(actor,map='classroom'){
 const bed=mapKind(map)==='dorm'&&actor.seated&&!actor.officeChair&&!actor._officeChair?DORM_SEATS[actor.bedId??actor.seatId]:null;
 return {x:bed&&actor.lying!==false?bed.headX:actor.x,y:actorFloorHeight(actor,map)+actorEyeHeight(actor,map),z:bed&&actor.lying!==false?bed.headZ:actor.z};
}
export function actorBodyVolume(actor,map='classroom'){
 const base=actorFloorHeight(actor,map),bed=mapKind(map)==='dorm'&&actor.seated&&!actor._officeChair&&!actor.officeChair;
 if(bed&&actor.lying!==false){
  const heading=DORM_SEATS[actor.bedId??actor.seatId]?.lieYaw??actor.seatYaw??actor.yaw??0;
  return orientedVolume(actor.x-Math.cos(heading)*.12,actor.z+Math.sin(heading)*.12,heading,1.90,.72,base+.01,base+.76);
 }
 const prone=actor.crouched&&!actor.seated;
 const height=bed?BED_REST[DORM_SEATS[actor.bedId??actor.seatId]?.level??0].height:prone?CRAWL_TUNING.bodyMaxY:actor.id===-1?TEACHER_PROPORTIONS.bodyHeight:actor.seated?1.64:STUDENT_PROPORTIONS.bodyHeight;
 const scale=actor.small?SMALL_SCALE:1;
 const origin=base+(actor.seated?actorEyeHeight(actor,map)*(1-scale):0);
 return{minX:actor.x-.32*scale,maxX:actor.x+.32*scale,minZ:actor.z-.29*scale,maxZ:actor.z+.29*scale,
   minY:origin+(prone?CRAWL_TUNING.bodyMinY:.08)*scale,maxY:origin+height*scale};
}
export function floorTiles(map='tiered',context=null){
 if(mapKind(map)==='playground')return PLAYGROUND_LAYOUT.stageParts.map(s=>({minX:s.x-s.width/2,maxX:s.x+s.width/2,minZ:s.z-s.depth/2,maxZ:s.z+s.depth/2,height:s.top}));
 if(mapKind(map)!=='tiered')return [];
 return tierFor(context)?.tiles??tierTiles;
}
export function walkableFootprint(x,z,r=.18,context=null){
 if(context?.map==='bus')return busFootprint(x,z,r);
 const kind=mapKind(context?.map);if(kind==='playground'&&playgroundWalkable(x,z,r))return true;
 const room=kind==='dorm'?DORM_ROOM_RECTS.some(b=>x>=b.minX+r&&x<=b.maxX-r&&z>=b.minZ+r&&z<=b.maxZ-r):kind!=='playground'&&(x>=(kind==='pool'?POOL_HALL.minX:CLASSROOM.minX)+r&&x<=CORRIDOR.maxX-r&&z>=CLASSROOM.minZ+r&&z<=CLASSROOM.maxZ-r);
 const mouth=ALCOVE_ENTRY;
 const entry=kind!=='dorm'&&kind!=='playground'&&x<=mouth.wallX+r&&x>=mouth.stopX+r&&z>=mouth.minZ+r&&z<=mouth.maxZ-r;
 return entry||room||(x>=CORRIDOR.minX+r&&x<=CORRIDOR.maxX-r&&z>=CORRIDOR.minZ+r&&z<=CORRIDOR.maxZ-r)||(x>=OFFICE.minX+r&&x<=OFFICE.maxX-r&&z>=OFFICE.minZ+r&&z<=CORRIDOR.minZ+r)||(x>=LIFT.minX+r&&x<=LIFT.maxX-r&&z>=CORRIDOR.maxZ-r&&z<=LIFT.maxZ-r);
}
export function segmentBox(a,b,box){
  let lo=0,hi=1;
  for(const axis of ['x','y','z']){
    const d=b[axis]-a[axis],min=box['min'+axis.toUpperCase()],max=box['max'+axis.toUpperCase()];
    if(Math.abs(d)<1e-9){if(a[axis]<min||a[axis]>max)return null;continue;}
    const u=(min-a[axis])/d,v=(max-a[axis])/d;
    lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>hi)return null;
  }
  return lo;
}
export function clearWallSegment(a,b,context=null){
 if(context?.map==='bus')return busSight(a,b,context);
 for(const w of context?.walls||WALLS){let lo=0,hi=1;for(const axis of ['X','Z']){const k=axis.toLowerCase(),d=b[k]-a[k];if(Math.abs(d)<1e-8){if(a[k]<w['min'+axis]||a[k]>w['max'+axis]){lo=2;break;}}else{let u=(w['min'+axis]-a[k])/d,v=(w['max'+axis]-a[k])/d;if(u>v)[u,v]=[v,u];lo=Math.max(lo,u);hi=Math.min(hi,v);}}if(lo<=hi&&hi>=0&&lo<=1)return false;}return true;
}
// The shipped Tripo top is 1.200 × .849m, with its top at .875m.
// All four seating directions share the same physical rectangle transform.
export function orientedVolume(x,z,yaw,width,depth,minY=0,maxY=.875){
 const c=Math.abs(Math.cos(yaw||0)),s=Math.abs(Math.sin(yaw||0)),hx=(width*c+depth*s)/2,hz=(width*s+depth*c)/2;
 return V(x-hx,x+hx,z-hz,z+hz,minY,maxY);
}
// Shared by the visible lab screens, thrown objects and camera sight lines.
export const LAB_MONITOR=Object.freeze({scale:1.25,deskTop:.8625,forward:.05,screenY:.305,screenZ:-.037});
export function schoolSeatPitch(seat){
 if(seat.map!=='computer')return 0;
 const m=LAB_MONITOR,distance=Math.hypot(seat.deskX-seat.x,seat.deskZ-seat.z)+m.forward+m.screenZ*m.scale;
 return Math.atan2(1.43-m.deskTop-m.screenY*m.scale,distance)-.105;
}
function labDividers(seats){
 if(mapKind(seats[0]?.map)!=='computer')return [];
 const d=LAB_DIVIDER;
 return seats.flatMap(s=>{
  const yaw=s.yaw||0,k=deskUnit(s);
  const panel=(x,z,width,depth,key)=>({...orientedVolume(s.deskX+Math.cos(yaw)*x*k+Math.sin(yaw)*z*k,s.deskZ-Math.sin(yaw)*x*k+Math.cos(yaw)*z*k,yaw,width*k,depth*k,d.bottom,d.top),id:'lab-divider-'+s.id+'-'+key});
  const ends=[-1,1].map(side=>panel(side*d.side,0,d.thickness,d.depth,side));
  return [...ends,panel(0,(d.depth-d.thickness)/2,2*d.side-d.thickness,d.thickness,'rear'),
   ...ends.map(end=>({...end,id:end.id+'-base',minY:.035,maxY:.815}))];
 });
}
export function deskSolids(seats=SEATS){
 if(seats[0]?.map==='bus')return [];
 if(['hotpot','toilet','dorm','playground','pool'].includes(mapKind(seats[0]?.map)))return [];
 return seats.map(s=>{
  const lab=mapKind(s.map)==='computer',k=deskUnit(s);
  return {...orientedVolume(s.deskX,s.deskZ,s.yaw,(lab?LAB_DIVIDER.width:1.20)*k,(lab?LAB_DIVIDER.depth:.85)*k,0,.875),crawlUnder:true,crawlClearance:CRAWL_TUNING.clearance};
 });
}
export function chairBackSolids(seats=SEATS){if(seats[0]?.map==='bus')return [];const noChairs=['cleanup','toilet','dorm','playground','pool'].includes(mapKind(seats[0]?.map));return [...(noChairs?[]:seats.map(s=>{const k=deskUnit(s);return orientedVolume(s.x-Math.sin(s.yaw||0)*.325*k,s.z-Math.cos(s.yaw||0)*.325*k,s.yaw,.562*k,.114*k,.42,.99);})),...OFFICE_CHAIRS.map(c=>{const back=officeOffset(c,0,-.30);return orientedVolume(back.x,back.z,c.yaw,.70,.12,.45,1.13);})];}
export const DESKS=Object.freeze(deskSolids());
export function createLayoutContext(seats=SEATS,doorState={}){
 const map=doorState.map||seats[0]?.map||'classroom',context={map,seats,mapScale:doorState.mapScale??seats[0]?.mapScale??1,tierPlan:seats[0]?.tierPlan,boardShelves:boardShelves(map),wallFittings:wallFittings(map),postVolumes:postVolumes(map,seats,doorState.posts),desks:deskSolids(seats),chairBacks:chairBackSolids(seats),furnitureVolumes:specialFurnitureVolumes(map,seats),furnitureWalkSolids:specialWalkSolids(map,seats),routeGrids:new Map(),officeLocked:undefined,rearDoorClosed:undefined,elevatorClosed:undefined};updateLayoutDoors(context,doorState);updateSpecialFurnitureCollisions(context,doorState);return context;
}
function furnitureAmount(source,id){
 const entry=source instanceof Map?source.get(id):source?.[id],raw=typeof entry==='object'&&entry?entry.openness??entry.amount??entry.open:entry;
 return Number.isFinite(Number(raw))?Math.max(0,Math.min(1,Number(raw))):0;
}
function specialFurnitureDoors(map,state={},seats){
 const kind=mapKind(map);
 if(kind==='bus')return coachDoorSolids(state);
 if(kind==='toilet')return toiletDynamicSolids(state.toiletDoors,state.toiletCabinets,toiletPlanForSeats(seats).stalls);
 if(kind==='dorm')return [...DORM_SEATS.flatMap(s=>dormCabinetDoorSolids(s.id,furnitureAmount(state.dormCabinets,s.id))),...DORM_ROOMS.flatMap(r=>dormDoorSolids(r.id,state.dormDoors?.[r.id]??1))];
 return[];
}
function rebuildWalkCollisions(context){
 if(context.map==='bus'){context.walls=BUS_WALLS;context.walkSolids=[...BUS_WALLS,...BUS_FURNITURE,...context.postVolumes];context.routeGrids.clear();context.projectileColliderCache?.clear();return context;}
 const kind=mapKind(context.map),sightFurniture=context.furnitureVolumes.filter(s=>/^exam-hall-(jamb|board)-?|^dorm-room-door-|^hotpot-screen-|^toilet-(left|right|rear|pier|hinge|latch|door)-/.test(s.id||''));
 context.walls=[...(context._buildingWalls||[]),...sightFurniture];
 context.walkSolids=[...context.desks,...context.boardShelves,...context.wallFittings,...(tierFor(context)?.edges??[]),...(context._buildingWalls||[]),...context.furnitureWalkSolids,
  ...(kind==='computer'?context.furnitureVolumes.filter(v=>v.id?.endsWith('-base')):[]),...context.postVolumes,...(['dorm','playground','pool'].includes(kind)?[]:[lecternForMap(context.map,context)]),...officeSolidsForMap(context.map),...(context.dynamicSolids||[])];
 context.routeGrids.clear();context.projectileColliderCache?.clear();return context;
}
// The simulation and renderer share CURRENT numeric openness. This function
// never advances animation independently or snaps a moving leaf to its target.
export function updateSpecialFurnitureCollisions(context,state={}){
 const kind=mapKind(context.map);
 if(kind==='playground'){
  const plan=playgroundForPlayers(state.posts?.length??context.fieldPostCount);
  const variant=context.seats?.[0]?.fieldVariant??0;
  if(context.fieldPostCount===plan.posts.length&&context.fieldVariant===variant)return false;
  context.fieldVariant=variant;
  context.fieldPostCount=plan.posts.length;
  context.furnitureVolumes=plan.colliders.filter(s=>!s.id.includes('-wall'));
  context.furnitureWalkSolids=context.furnitureVolumes.filter(s=>!s.walkable);
  rebuildWalkCollisions(context);return true;
 }
 const doorKeys=kind==='toilet'||kind==='bus'?['toiletDoors','toiletCabinets']:kind==='dorm'?['dormCabinets','dormDoors']:[];
 context._specialFurnitureState??={};for(const key of doorKeys)if(Object.hasOwn(state,key))context._specialFurnitureState[key]=state[key];
 const current=context._specialFurnitureState,ids=kind==='bus'?BUS_RESTROOM.stalls:kind==='toilet'?context.seats:DORM_SEATS;
 const signature=JSON.stringify([kind,...doorKeys.map(key=>(key==='dormDoors'?DORM_ROOMS:ids).map(s=>key==='dormDoors'?(current[key]?.[s.id]??1):furnitureAmount(current[key],s.id)))]);
 if(context._furnitureCollisionSignature===signature)return false;
 context._furnitureCollisionSignature=signature;context.furnitureDynamicSolids=specialFurnitureDoors(context.map,current,context.seats);
 context.furnitureVolumes=[...specialFurnitureVolumes(context.map,context.seats),...labDividers(context.seats),...context.furnitureDynamicSolids];
 context.furnitureWalkSolids=[...specialWalkSolids(context.map,context.seats),...context.furnitureDynamicSolids];
 rebuildWalkCollisions(context);return true;
}
export function updateLayoutDoors(context,state={}){
 if(context.map==='bus'){
  if(Object.hasOwn(state,'busDeparted'))context.busDeparted=!!state.busDeparted;
  if(state.surveillance)context.busCameras=state.stage==='class'&&state.surveillance.enabled!==false;
 }
 const {officeLocked=context.officeLocked??false,rearDoorClosed=context.rearDoorClosed??false,frontDoorClosed=context.frontDoorClosed??false,officeDoorClosed=Object.hasOwn(state,'officeLocked')?officeLocked:context.officeDoorClosed??officeLocked,elevatorClosed=context.elevatorClosed??false}=state;
 context.officeLocked=!!officeLocked;context.rearDoorClosed=!!rearDoorClosed;context.frontDoorClosed=!!frontDoorClosed;context.officeDoorClosed=!!officeDoorClosed;context.elevatorClosed=!ELEVATOR_ENABLED||!!elevatorClosed;
 const closed={rear:context.rearDoorClosed,front:context.frontDoorClosed,office:context.officeDoorClosed};
 if(!context.doorMotion)context.doorMotion=createSchoolDoorMotion(closed);
 if(state.doorMotion)copySchoolDoorMotion(context.doorMotion,state.doorMotion);
 else for(const [id,key]of [['rear','rearDoorClosed'],['front','frontDoorClosed'],['office','officeDoorClosed']])if(Object.hasOwn(state,key)||id==='office'&&Object.hasOwn(state,'officeLocked'))context.doorMotion[id]={amount:closed[id]?0:1,target:closed[id]?0:1};
 return rebuildDoorCollisions(context);
}
export function queueLayoutDoors(context,state={}){
 if(Object.hasOwn(state,'officeLocked'))context.officeLocked=!!state.officeLocked;
 const changes={};for(const [id,key]of [['rear','rearDoorClosed'],['front','frontDoorClosed'],['office','officeDoorClosed']])if(Object.hasOwn(state,key)){context[key]=!!state[key];changes[id]=context[key];}
 if(!Object.hasOwn(state,'officeDoorClosed')&&Object.hasOwn(state,'officeLocked')){context.officeDoorClosed=!!state.officeLocked;changes.office=context.officeDoorClosed;}
 setSchoolDoorTargets(context.doorMotion,changes);return rebuildDoorCollisions(context);
}
export function advanceLayoutDoors(context,dt,actors=[]){if(advanceSchoolDoors(context.doorMotion,dt,actors,{doors:DOORS,office:OFFICE}))rebuildDoorCollisions(context);return context;}
export function layoutDoorSnapshot(context){return schoolDoorSnapshot(context.doorMotion);}
function rebuildDoorCollisions(context){
 const kind=mapKind(context.map),outdoor=kind==='playground';
 const signature=JSON.stringify([kind,context.elevatorClosed,kind==='bus'?busDoorState(context):null,...SCHOOL_DOOR_IDS.map(id=>{const d=context.doorMotion[id];return d.amount===d.target?d.amount:null;})]);if(context._doorCollisionSignature===signature)return context;context._doorCollisionSignature=signature;
 const leaves=SCHOOL_DOOR_IDS.filter(id=>kind!=='dorm'||id==='office').flatMap(id=>{const {amount,target}=context.doorMotion[id];return amount===target?schoolDoorSegments(id,amount,{doors:DOORS,office:OFFICE}):[];});
 if(context.elevatorClosed)leaves.push(liftThreshold());
 const walls=kind==='pool'?poolWalls:outdoor?outdoorWalls:kind==='dorm'?[...dormCommonWalls,...DORM_CORRIDOR_SOLIDS.filter(s=>s.minY===0),...DORM_SHELL_SOLIDS.filter(s=>s.minY===0)]:baseWalls;
 context._buildingWalls=[...walls,...leaves];
 context.classroomLeaves=leaves.filter(b=>b.doorId==='front'||b.doorId==='rear');
 context.wallVolumes=[...walls.map(d=>V(d.minX,d.maxX,d.minZ,d.maxZ,d.minY??0,d.maxY??CEILING_HEIGHT)),...leaves,...(outdoor?outdoorHeaders:kind==='dorm'?headers.slice(2):headers),...(kind==='dorm'?[...DORM_SHELL_SOLIDS,...DORM_CORRIDOR_SOLIDS].filter(s=>s.minY>0):[])];
 return rebuildWalkCollisions(context);
}
const defaultLayout=createLayoutContext();
export function blocked(x,z,radius=.18,context=defaultLayout,deck=0){if(context?.map==='bus')return busBlocked(x,z,radius,deck,context);return !walkableFootprint(x,z,radius,context)||(context?.walkSolids||defaultLayout.walkSolids).some(d=>x>d.minX-radius+1e-9&&x<d.maxX+radius-1e-9&&z>d.minZ-radius+1e-9&&z<d.maxZ+radius-1e-9);}
export function chairExit(seat,radius=.18,context=defaultLayout){
  // Stand beside the chair, not inside the seat/backrest. Facing islands use
  // their own chair axes; never move a player across a wall to find a free spot.
  const yaw=seat.yaw||0,c=Math.cos(yaw),s=Math.sin(yaw);
  const exits=[[.57,0],[-.57,0],[.78,-.12],[-.78,-.12]];
  // With an office drawer fully extended the clear space is behind the chair.
  if(seat.deskId)exits.push([0,-.55],[.57,-.55],[-.57,-.55]);
  for(const [side,forward] of exits){
    const p={x:seat.x+c*side+s*forward,z:seat.z-s*side+c*forward};
    if(!blocked(p.x,p.z,radius,context)&&clearWallSegment(seat,p,context))return p;
  }
  return null;
}
function movementStepClear(x,z,nextX,nextZ,radius,context){
  const dynamic=[...(context.dynamicSolids||[]),...(context.furnitureDynamicSolids||[])],inside=(d,px,pz)=>px>d.minX-radius+1e-9&&px<d.maxX+radius-1e-9&&pz>d.minZ-radius+1e-9&&pz<d.maxZ+radius-1e-9;
  if(!dynamic.some(d=>inside(d,x,z))){
    if(!blocked(nextX,nextZ,radius,context))return true;
    if(!context.classroomLeaves?.some(d=>inside(d,x,z)))return false;
    // A leaf can finish across an occupied threshold. As with dorm doors,
    // allow only the nearest way out. Static walls and desks stay solid.
    dynamic.push(...context.classroomLeaves);
  }
  // Merge touching intervals so adjacent drawers cannot demand opposite exits.
  const at={x,z},spans={};
  for(const axis of ['x','z']){
    const other=axis==='x'?'z':'x',key=axis.toUpperCase(),cross=other.toUpperCase();let min=at[axis],max=min,changed=true;
    const ranges=dynamic.filter(d=>at[other]>d['min'+cross]-radius&&at[other]<d['max'+cross]+radius);
    while(changed){changed=false;for(const d of ranges){const lo=d['min'+key]-radius,hi=d['max'+key]+radius;if(lo<=max+1e-9&&hi>=min-1e-9&&(lo<min||hi>max)){min=Math.min(min,lo);max=Math.max(max,hi);changed=true;}}}
    spans[axis]={min,max};
  }
  const statics=context.walkSolids.filter(d=>!dynamic.includes(d)),exits=[];
  for(const axis of ['x','z'])for(const sign of [-1,1]){
    const other=axis==='x'?'z':'x',key=axis.toUpperCase(),cross=other.toUpperCase(),edge=spans[axis][sign<0?'min':'max']+sign*1e-8;
    const target={...at,[axis]:edge},lo=Math.min(at[axis],edge),hi=Math.max(at[axis],edge);
    if(!walkableFootprint(target.x,target.z,radius,context)||statics.some(d=>at[other]>d['min'+cross]-radius&&at[other]<d['max'+cross]+radius&&hi>d['min'+key]-radius&&lo<d['max'+key]+radius))continue;
    exits.push({axis,sign,distance:Math.abs(edge-at[axis])});
  }
  const nearest=Math.min(...exits.map(e=>e.distance)),axis=nextX!==x?'x':'z',sign=Math.sign(axis==='x'?nextX-x:nextZ-z);
  if(!exits.some(e=>e.axis===axis&&e.sign===sign&&e.distance<=nearest+1e-9))return false;
  if(!walkableFootprint(nextX,nextZ,radius,context))return false;
  const coordinate=axis==='x'?nextX:nextZ,span=spans[axis];
  return !context.walkSolids.some(d=>inside(d,nextX,nextZ)&&(!dynamic.includes(d)||coordinate<span.min||coordinate>span.max));
}
const crawlContexts=new WeakMap(),vaultContexts=new WeakMap(),smallContexts=new WeakMap();
function crawlContext(layout,vault,small){
 const cache=vault?vaultContexts:small?smallContexts:crawlContexts;
 let result=cache.get(layout.walkSolids);
 if(!result){
  result=Object.create(layout);
  // Desk drawers slide within their parent's passage. Their separate
  // hit boxes still stop projectiles and actors trying to stand up.
  result.walkSolids=layout.walkSolids.filter(s=>{
   if(layout.dynamicSolids?.includes(s)||small&&s.smallUnder)return false;
   return !s.crawlUnder||(!vault&&!fitsCrawlHeight(s.crawlClearance??s.minY));
  });
  result.dynamicSolids=[];
  cache.set(layout.walkSolids,result);
 }
 return result;
}
// Only a workshop boost launched from the ground grants desktop clearance.
// Use the same footprint as walking so descending near a desk cannot trap feet.
const clearsDesktop=p=>p._vault&&p.jumpHeight>=.875-1e-8;
export function vaultSupport(p,context,radius=.18){
 if(!clearsDesktop(p)||!context.desks.length)return 0;
 const over=d=>p.x>d.minX-radius+1e-9&&p.x<d.maxX+radius-1e-9&&p.z>d.minZ-radius+1e-9&&p.z<d.maxZ+radius-1e-9;
 return context.desks.some(over)||context.dynamicSolids?.some(over) ? .875 : 0;
}
export function moveInRoom(pos,dx,dz,radius=.18,context=defaultLayout){
  // Swept substeps prevent crossing a thin desk when a frame arrives late.
  context??=defaultLayout;
  radius/=context.mapScale||1;
  const small=!!pos.small&&pos.id!==-1&&!pos.seated;
  if(small)radius*=SMALL_SCALE;
  if(context.map==='bus')return moveOnBus(pos,dx,dz,radius,context);
  const vault=clearsDesktop(pos)&&context.desks.length>0;
  // A standing miniature fits every opening a full-size crawling student fits.
  // Keep the real posture for controls, camera, hand poses and movement speed.
  if(small||(pos.crouched&&pos.id!==-1)||vault)context=crawlContext(context,vault,small);
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.08));
  let x=pos.x,z=pos.z;
  for(let i=0;i<steps;i++){if(dx&&movementStepClear(x,z,x+dx/steps,z,radius,context))x+=dx/steps;if(dz&&movementStepClear(x,z,x,z+dz/steps,radius,context))z+=dz/steps;}
  return{x,z};
}

// Resolve the size change against the same live doors, drawers and deck as
// walking. The nearest free point of an axis-aligned obstacle union is an
// edge projection or an intersection of edges. Keep a millimetre of slack
// for network rounding, and sweep *before* growing to reject wall shortcuts.
export function nearestStandingSpot(pos,context=defaultLayout,metres=.18){
 const r=metres/(context.mapScale||1);
 const {x,z}=pos,deck=pos.busDeck??0,bus=context.map==='bus';
 if(!blocked(x,z,r,context,deck))return {x,z};
 // Chairs normally let players get close enough to sit. Don't materialize
 // in the middle of a seat when resolving an obstruction under the desk.
 const range=2.8,margin=range+r+.002;
 const near=s=>s.minX<x+margin&&s.maxX>x-margin&&s.minZ<z+margin&&s.maxZ>z-margin;
 const seats=context.desks?.length&&context.seats?.length&&context.map!=='cleanup'?studyChairs(context).filter(near):[];
 // Sweep only against the fixtures inside the search box. A washroom
 // can have hundreds of partitions and open doors outside this area.
 const local=bus?context:Object.assign(Object.create(context),{
  walkSolids:context.walkSolids.filter(near),
  dynamicSolids:context.dynamicSolids?.filter(near),
  furnitureDynamicSolids:context.furnitureDynamicSolids?.filter(near)
 });
 let layout=local;
 const free=(a,b)=>!blocked(a,b,r,layout,deck)&&Number.isFinite(floorHeight(a,b,context.map,deck,context))&&
  (!bus||!onBusStair(a,b)||busPropDeck({x:a,z:b})===deck);
 const onSeat=(a,b)=>seats.some(s=>a>s.minX-r&&a<s.maxX+r&&b>s.minZ-r&&b<s.maxZ+r);
 const body={...pos,small:true,seated:false,_vault:false};
 const reached=(at,a,b)=>{
  const q=bus?moveOnBus(at,a-at.x,b-at.z,r*SMALL_SCALE,context,true):moveInRoom(at,a-at.x,b-at.z,metres,layout);
  return q&&(q.busDeck??deck)===deck&&Math.abs(q.x-a)<1e-6&&Math.abs(q.z-b)<1e-6;
 };
 const xs=new Set([x]),zs=new Set([z]),pad=r+.001;
 const edges=(s,d)=>{
  xs.add(s.minX-d);xs.add(s.maxX+d);zs.add(s.minZ-d);zs.add(s.maxZ+d);
 };
 for(const s of local.walkSolids){
  if(bus&&(!near(s)||Number(s.minY>=BUS.high)!==deck))continue;
  edges(s,bus?busWalkPadding(s,r)+.001:pad);
 }
 for(const s of seats)edges(s,pad);
 if(bus&&!deck)for(const s of [...coachDoorVolumes(context),...(context.furnitureDynamicSolids??coachDoorSolids())])edges(s,pad);
 const bounds=bus?[BUS.body,BUS.apron,BUS.forecourt,BUS.station,BUS.lift]:
  [CORRIDOR,OFFICE,LIFT,{...ALCOVE_ENTRY,minX:ALCOVE_ENTRY.stopX,maxX:ALCOVE_ENTRY.wallX}];
 if(!bus){
  const kind=mapKind(context.map);
  if(kind==='dorm')bounds.push(...DORM_ROOM_RECTS);
  else if(kind==='playground')bounds.push(PLAYGROUND_LAYOUT.bounds,...PLAYGROUND_LAYOUT.connectors);
  else bounds.push(kind==='pool'?POOL_HALL:CLASSROOM);
 }
 for(const s of bounds)edges(s,-pad);
 const offsets=(values,v)=>[...values].filter(Number.isFinite).sort((a,b)=>Math.abs(a-v)-Math.abs(b-v));
 const ax=offsets(xs,x),az=offsets(zs,z);
 let best=null,best2=range*range,backup=null,backup2=Infinity;
 for(const a of ax){
  const dx2=(a-x)**2;
  if(dx2>=best2)break;
  for(const b of az){
   const dist2=dx2+(b-z)**2;
   if(dist2>=best2)break;
   if(dist2<=0||!free(a,b))continue;
   if(!onSeat(a,b)&&reached(body,a,b)){best={x:a,z:b};best2=dist2;break;}
   // Only used if there is no walkable way out, e.g. sealed in the
   // 15 cm strip behind the coach lavatory. Never jump off the coach.
   if(dist2<backup2&&(!bus||onBus(x,z)===onBus(a,b))){backup={x:a,z:b};backup2=dist2;}
  }
 }
 if(best)return best;

 layout=context;
 // A bent passage can have no direct exit. Search connected miniature
 // positions only, retaining the deck even on a coach staircase.
 const queue=[body],seen=new Set([0]),step=.08;
 let first=Infinity;
 for(let i=0;i<queue.length&&i<4096;i++){
  const from=queue[i],ix=Math.round((from.x-x)/step),iz=Math.round((from.z-z)/step);
  if(Math.abs(ix)+Math.abs(iz)>first+2)break;
  for(const [u,v] of [[ix-1,iz],[ix+1,iz],[ix,iz-1],[ix,iz+1]]){
   const key=u*16384+v;
   if(seen.has(key))continue;
   const a=x+step*u,b=z+step*v;
   if(!reached(from,a,b))continue;
   seen.add(key);
   if(free(a,b)&&!onSeat(a,b)){
    if(!best||u*u+v*v<best2){best={x:a,z:b};best2=u*u+v*v;}
    first=Math.min(first,Math.abs(u)+Math.abs(v));
   }else queue.push({...body,x:a,z:b});
  }
 }
 return best??backup;
}


// Plan from the current furniture, never from student IDs or team membership.
// A student can approach a chair to sit. A patrolling teacher should go round it.
const studyRooms=new Set(['classroom','night','computer','tiered','exam','cleanup']);
export function isStudyRoom(map){return studyRooms.has(mapKind(map));}
function studyChairs(ctx){
 return ctx.studyChairs??=ctx.seats.filter(s=>!s.standing).map(s=>{
  const k=deskUnit(s);
  return orientedVolume(s.x-.06*k*Math.sin(s.yaw),s.z-.06*k*Math.cos(s.yaw),s.yaw,.58*k,.67*k,0,1);
 });
}
export function studyStops(ctx){
 if(!isStudyRoom(ctx.map)||!ctx.desks.length)return [];
 if(ctx.studyStops)return ctx.studyStops;
 const solids=ctx.desks.concat(studyChairs(ctx)),desks=ctx.seats;
 const rows=[...new Set(desks.map(s=>s.deskZ))].sort((a,b)=>a-b);
 const span=rows.at(-1)-rows[0],mid=(CLASSROOM.minX+CLASSROOM.maxX)/2;
 // Measure the free strips through each bank. Include the end chairs of
 // transverse islands and the solid edges of each lecture platform.
 const stops=[];
 for(const [n,depth] of [.32,.80].entries()){
  const preferred=rows[0]+depth*span,side=n?1:-1;
  let best=Infinity,point;
  for(const z of rows){
   if(Math.abs(z-preferred)>span*.26)continue;
   const cut=solids.filter(b=>b.minZ<=z+.32&&b.maxZ>=z-.32).sort((a,b)=>a.minX-b.minX);
   let left=CLASSROOM.minX;
   for(const b of [...cut,{minX:CLASSROOM.maxX,maxX:CLASSROOM.maxX}]){
    const gap=b.minX-left,x=left+gap/2;
    if(gap>.86&&!blocked(x,z,.30,ctx)){
     const score=Math.abs(z-preferred)+.38*Math.abs(x-mid-side*1.65)-.32*Math.min(gap,2.6);
     if(score<best){
      const nearby=desks.filter(s=>Math.abs(s.z-z)<2.5);
      const nearest=nearby.sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
      if(nearest){
       best=score;
       point={x,z,checkpointId:'aisle-'+n,aisleSeat:nearest.id};
      }
     }
    }
    left=Math.max(left,b.maxX);
   }
  }
  if(point)stops.push(point);
 }
 return ctx.studyStops=stops;
}
function studyNavigation(ctx){
 // Door and drawer changes replace walkSolids. Never reuse the old grid
 // after a door closes, or share the teacher grid with a returning pupil.
 let nav=ctx.studyNavigation;
 if(nav?.source!==ctx.walkSolids){
  const chairs=studyChairs(ctx);
  nav=ctx.studyNavigation={map:ctx.map,tierPlan:ctx.tierPlan,source:ctx.walkSolids,
   routeGrids:new Map(),walkSolids:ctx.walkSolids.concat(chairs)};
 }
 return nav;
}
// The bell uses one chair-aware grid for the whole class. Only the final
// step may enter a seat, and only through that pupil's own chair.
export function seatArrival(start,seat,ctx){
 if(!isStudyRoom(ctx.map)||seat.standing)return arrivalPath(start,walkRoute(start,seat,.2,ctx),ctx);
 const nav=studyNavigation(ctx),chairs=studyChairs(ctx),own=chairs[seat.id];
 const occupied=chairs.filter(b=>b!==own&&!(start.x>b.minX-.20&&start.x<b.maxX+.20&&start.z>b.minZ-.20&&start.z<b.maxZ+.20));
 const landing={...nav,walkSolids:ctx.walkSolids.concat(occupied)};
 if(Math.hypot(start.x-seat.x,start.z-seat.z)<1&&walkSegmentClear(start,seat,.2,landing))return [{x:seat.x,z:seat.z}];
 const aisle=occupied.length===chairs.length-1?nav:{...landing,routeGrids:new Map()};
 const c=Math.cos(seat.yaw),s=Math.sin(seat.yaw);
 let best=null,cost=Infinity;
 for(const [side,back] of [[-.58,0],[.58,0],[0,.66]]){
  const entry={x:seat.x+side*c-back*s,z:seat.z-side*s-back*c};
  if(blocked(entry.x,entry.z,.2,aisle)||!walkSegmentClear(entry,seat,.2,landing))continue;
  const path=arrivalPath(start,walkRoute(start,entry,.2,aisle),aisle);
  if(!path.length)continue;
  path.push({x:seat.x,z:seat.z});
  const length=path.reduce((n,p,i)=>{const a=i?path[i-1]:start;return n+Math.hypot(p.x-a.x,p.z-a.z);},0);
  if(length<cost){best=path;cost=length;}
 }
 return best||[];
}
export function studyWalk(start,end,ctx){
 let nav=studyNavigation(ctx);
 // A prior catch may have left the teacher beside a seat. Allow exiting
 // that footprint without removing all the other chairs from the route.
 if(blocked(start.x,start.z,.23,nav)){
  // Several candidate posts may be evaluated from a single catch. Cache
  // just the most recent exit grid and invalidate it with its parent nav.
  const exit=nav.exit;
  if(!exit||exit.x!==start.x||exit.z!==start.z){
   const keep=studyChairs(ctx).filter(b=>!(start.x>b.minX-.23&&start.x<b.maxX+.23&&start.z>b.minZ-.23&&start.z<b.maxZ+.23));
   nav.exit={x:start.x,z:start.z,map:ctx.map,tierPlan:ctx.tierPlan,routeGrids:new Map(),walkSolids:ctx.walkSolids.concat(keep)};
  }
  nav=nav.exit;
 }
 return arrivalPath(start,walkRoute(start,end,.23,nav),nav);
}

// Pick a line through each open space once per pupil. Retain all the
// navigation turn points, including the landings, door approach and chair.
export function fanOutArrival(start,route,ctx,random,extra){
 if(extra<.04||!route.length||start.x<CORRIDOR.minX)return route;
 const coach=ctx.map==='bus',across=coach?1:route.findIndex(p=>p.x<CORRIDOR.minX);
 if(across<1)return route;
 const turn=route[across-1],span=start.z-turn.z;
 if(span<8||turn.x>CORRIDOR.maxX)return route;
 const nav=isStudyRoom(ctx.map)?studyNavigation(ctx):ctx;
 const clear=(a,b)=>coach?busArrivalClear(a,b,ctx):walkSegmentClear(a,b,.21,nav);
 const len=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 let direct=0,previous=start;
 for(let i=0;i<across;i++){direct+=len(previous,route[i]);previous=route[i];}
 const lateral=3.2*(random()-.5),drift=1.1*(random()-.5);
 const enter=.18+random()*.1,leave=.64+random()*.15;
 let path=route.slice(0,across);
 for(const scale of [1,.55,.23]){
  const at=(t,dx)=>({x:start.x+(turn.x-start.x)*t+dx*scale,z:start.z-span*t,...(coach?{busDeck:0}:{})});
  const bends=[at(enter,lateral*.76),at((enter+leave)/2,lateral+drift*.55),at(leave,lateral*.75+drift),turn];
  let a=start,length=0;
  for(const b of bends){
   if(!clear(a,b)){length=Infinity;break;}
   length+=len(a,b);a=b;
  }
  if(length<=direct+Math.min(extra,coach?.13:.20)){path=bends;extra-=length-direct;break;}
 }
 // Spread across the width of the doorway, then let each pupil favour
 // one side of a long aisle. Never perturb the last approach to a seat.
 const side=random()-.5;
 for(let i=across;i<route.length;i++){
  const a=route[i-1],b=route[i],length=len(a,b);
  if(length>2.65&&i<route.length-1&&extra>.01&&(!coach||a.busDeck===b.busDeck)){
   const gate=i===across&&!coach;
   const t=gate?Math.min(.86,(a.x-CLASSROOM.maxX+.16)/(a.x-b.x)):.48;
   const offset=gate?.39+side*.86:side*.75;
   for(const scale of [1,.48]){
    const p={x:a.x+(b.x-a.x)*t-(b.z-a.z)/length*offset*scale,
     z:a.z+(b.z-a.z)*t+(b.x-a.x)/length*offset*scale,...(coach?{busDeck:a.busDeck}:{})};
    const cost=len(a,p)+len(p,b)-length;
    if(cost<=extra&&clear(a,p)&&clear(p,b)){path.push(p);extra-=cost;break;}
   }
  }
  path.push(b);
 }
 return path;
}
function walkSegmentClear(a,b,radius,context){
  // Exact swept point against expanded solids. Sampling alone missed short
  // diagonal corner crossings between an actor and its nearest grid cell.
  for(const d of context.walkSolids){
    let enter=0,leave=1;
    for(const axis of ['X','Z']){const key=axis.toLowerCase(),delta=b[key]-a[key],min=d['min'+axis]-radius+1e-9,max=d['max'+axis]+radius-1e-9;
      if(Math.abs(delta)<1e-12){if(a[key]<=min||a[key]>=max){enter=2;break;}}
      else{const u=(min-a[key])/delta,v=(max-a[key])/delta;enter=Math.max(enter,Math.min(u,v));leave=Math.min(leave,Math.max(u,v));}
    }
    if(enter<=leave&&leave>=0&&enter<=1)return false;
  }
  const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.06));
  for(let i=0;i<=steps;i++)if(blocked(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps,radius,context))return false;
  return true;
}

function walkGridEdgeClear(a,b,radius,context){
  // Grid edges are axis aligned. One interval test per solid replaces several
  // sampled collision scans and still catches leaves thinner than a grid cell.
  const minX=Math.min(a.x,b.x),maxX=Math.max(a.x,b.x),minZ=Math.min(a.z,b.z),maxZ=Math.max(a.z,b.z);
  for(const d of context.walkSolids)if(maxX>d.minX-radius+1e-9&&minX<d.maxX+radius-1e-9&&maxZ>d.minZ-radius+1e-9&&minZ<d.maxZ+radius-1e-9)return false;
  const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.06));
  for(let i=1;i<steps;i++)if(!walkableFootprint(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps,radius,context))return false;
  return true;
}

// Each room owns its navigation cache; door state invalidates only that room.
// Teachers and pupils retain separate grids for their collision radii.
const ROUTE_CELL=.24,ROUTE_DIRECTIONS=[[1,0],[-1,0],[0,1],[0,-1]];
function routeGrid(radius,context){
  const routeGrids=context.routeGrids;
  let grid=routeGrids.get(radius);if(grid)return grid;
  // Keep the navigation lattice anchored in world space. Expanding a corridor
  // must not shift every row and erase the narrow valid gap between a chair
  // and its desktop. Bounds may add cells; they do not move existing cells.
  const cell=ROUTE_CELL,anchorX=-7.20+radius,anchorZ=-13.00+radius;
  const bounds=mapBounds(context.map);
  const x0=anchorX+Math.floor((bounds.minX+radius-anchorX)/cell)*cell,z0=anchorZ+Math.floor((bounds.minZ+radius-anchorZ)/cell)*cell;
  const w=Math.floor((bounds.maxX-radius-x0)/cell)+1,h=Math.floor((bounds.maxZ-radius-z0)/cell)+1;
  if(w<1||h<1)return null;
  const points=Array.from({length:w*h},(_,i)=>({x:x0+i%w*cell,z:z0+Math.floor(i/w)*cell}));
  const free=new Uint8Array(w*h),edges=new Uint8Array(w*h);
  for(let i=0;i<points.length;i++)free[i]=Number(!blocked(points[i].x,points[i].z,radius,context));
  // Shared cardinal edge masks also protect thin door leaves for small radii.
  for(let i=0;i<points.length;i++)if(free[i]){
    const x=i%w,z=Math.floor(i/w);
    for(const [direction,dx,dz,reverse] of [[0,1,0,1],[2,0,1,3]]){
      if(x+dx>=w||z+dz>=h)continue;const next=i+dx+dz*w;
      if(free[next]&&walkGridEdgeClear(points[i],points[next],radius,context)){edges[i]|=1<<direction;edges[next]|=1<<reverse;}
    }
  }
  grid={radius,context,x0,z0,cell,w,h,points,free,edges};
  // Typical callers use only .18/.20/.23; avoid unbounded custom-radius caches.
  if(routeGrids.size>=8)routeGrids.delete(routeGrids.keys().next().value);
  routeGrids.set(radius,grid);return grid;
}
function nearestRouteCell(p,g){
  const {x0,z0,cell,w,h,points,free,radius,context}=g;
  const cx=Math.max(0,Math.min(w-1,Math.round((p.x-x0)/cell))),cz=Math.max(0,Math.min(h-1,Math.round((p.z-z0)/cell)));
  let best=-1,bestDistance=Infinity;
  const visit=(x,z)=>{
    if(x<0||x>=w||z<0||z>=h)return;const id=z*w+x;if(!free[id])return;
    const q=points[id],d=(p.x-q.x)**2+(p.z-q.z)**2;
    if((d<bestDistance||(d===bestDistance&&id<best))&&walkSegmentClear(p,q,radius,context)){best=id;bestDistance=d;}
  };
  // Start near the actual actor. The former full-grid scan repeatedly traced
  // long segments from the actor to the far corner before reaching nearby cells.
  for(let r=0;r<Math.max(w,h);r++){
    if(!r)visit(cx,cz);else{
      for(let x=cx-r;x<=cx+r;x++){visit(x,cz-r);visit(x,cz+r);}
      for(let z=cz-r+1;z<cz+r;z++){visit(cx-r,z);visit(cx+r,z);}
    }
    if(best<0)continue;
    let outside=Infinity;
    if(cx-r>0)outside=Math.min(outside,Math.abs(p.x-(x0+(cx-r-1)*cell)));
    if(cx+r+1<w)outside=Math.min(outside,Math.abs(p.x-(x0+(cx+r+1)*cell)));
    if(cz-r>0)outside=Math.min(outside,Math.abs(p.z-(z0+(cz-r-1)*cell)));
    if(cz+r+1<h)outside=Math.min(outside,Math.abs(p.z-(z0+(cz+r+1)*cell)));
    if(bestDistance<outside*outside)return best;
  }
  return best;
}
// Stable f-score/insertion-order heap: deterministic choices without scanning
// every open A* node on each expansion. Stale cost entries are discarded on pop.
class RouteHeap{
  constructor(){this.items=[];}
  before(a,b){return a.f<b.f||(a.f===b.f&&a.order<b.order);}
  push(value){const a=this.items;a.push(value);let i=a.length-1;while(i){const parent=(i-1)>>1;if(!this.before(value,a[parent]))break;a[i]=a[parent];i=parent;}a[i]=value;}
  pop(){const a=this.items,first=a[0],last=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let child=i*2+1;if(child+1<a.length&&this.before(a[child+1],a[child]))child++;if(!this.before(a[child],last))break;a[i]=a[child];i=child;}a[i]=last;}return first;}
  get size(){return this.items.length;}
}
// The grid is cardinal. During the bell rush its right angles can turn
// a diagonal aisle crossing into two long detours. Shorten only clear spans
// on regular desk maps, using the same doors and furniture as the search.
export function arrivalPath(start,path,context){
  // The dorm grid can put the first waypoint behind the pupil, sending
  // them back through the lift queue before they clear the spawn point.
  if(path.length>1&&mapKind(context.map)==='dorm'){
    const [a,b]=path;
    if((a.x-start.x)*(b.x-a.x)+(a.z-start.z)*(b.z-a.z)<0&&walkSegmentClear(start,b,.23,context))return path.slice(1);
  }
  if(path.length<3||!['classroom','night','tiered','computer','exam','cleanup','cafeteria'].includes(mapKind(context.map)))return path;
  // Keep a waypoint at the exam gate even on a straight grid run. Otherwise
  // simplifying the path leaves a sideways step inside the lift and a long
  // run along a jamb. Approach the clear lane diagonally from the lift.
  const gate=context.map==='exam'&&start.z>EXAM_PORTALS[0].z?EXAM_PORTALS[0]:null;
  const turns=path.filter((b,i)=>{
    if(i===0||i===path.length-1)return true;
    const a=path[i-1],c=path[i+1];
    if(gate&&a.z>gate.z&&b.z<=gate.z)return true;
    return Math.abs((b.x-a.x)*(c.z-b.z)-(b.z-a.z)*(c.x-b.x))>1e-8||
      (b.x-a.x)*(c.x-b.x)+(b.z-a.z)*(c.z-b.z)<0;
  });
  const out=[];
  let from=start;
  for(let i=0;i<turns.length;){
    let next=turns.length-1;
    // Leave a frame of clearance for the separate X and Z movement steps.
    while(next>i&&!walkSegmentClear(from,turns[next],.23,context))next--;
    from=turns[next];out.push(from);i=next+1;
  }
  return out;
}
export function walkRoute(start,end,radius=.2,context=defaultLayout){
  // Never plan a body closer to the doorframe than moveInRoom permits.
  // Keep extra margin around chairs on the large study-room grids.
  if(context?.mapScale<1)radius/=context.mapScale;
  if(context?.map==='bus')return busRoute(start,end,radius,context);
  if(!Number.isFinite(radius)||radius<0||![start?.x,start?.z,end?.x,end?.z].every(Number.isFinite)||blocked(start.x,start.z,radius,context)||blocked(end.x,end.z,radius,context))return [];
  const grid=routeGrid(radius,context);if(!grid)return [];
  const {w,points,edges}=grid,a=nearestRouteCell(start,grid),b=nearestRouteCell(end,grid);if(a<0||b<0)return [];
  const size=points.length,cost=new Float64Array(size),came=new Int32Array(size),closed=new Uint8Array(size),orders=new Uint32Array(size),open=new RouteHeap();cost.fill(Infinity);came.fill(-1);
  const bx=b%w,bz=Math.floor(b/w),heuristic=i=>Math.abs(i%w-bx)+Math.abs(Math.floor(i/w)-bz);
  let sequence=1;cost[a]=0;orders[a]=sequence++;open.push({id:a,g:0,f:heuristic(a),order:orders[a]});
  while(open.size){
    const current=open.pop(),cur=current.id;if(closed[cur]||current.g!==cost[cur])continue;
    if(cur===b){const path=[];for(let i=b;i!==a;i=came[i])path.push({...points[i]});path.push({...points[a]});path.reverse();path.push({...end});return path;}
    closed[cur]=1;
    for(let direction=0;direction<4;direction++){
      if(!(edges[cur]&(1<<direction)))continue;
      const [dx,dz]=ROUTE_DIRECTIONS[direction],next=cur+dx+dz*w;if(closed[next])continue;
      const g=cost[cur]+1;if(g>=cost[next])continue;
      cost[next]=g;came[next]=cur;if(!orders[next])orders[next]=sequence++;
      open.push({id:next,g,f:g+heuristic(next),order:orders[next]});
    }
  }
  return [];
}
