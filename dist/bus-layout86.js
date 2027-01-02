import {CRAWL_TUNING,fitsCrawlHeight} from './crawl-profile.js?v=campus-83&rev=424';
import {buildPlan,toiletDynamicSolids,stallFrontZ,stallPoint} from './toilet-layout70.js?v=campus-299&rev=452';
// The station stays in lift coordinates. The two saloons occupy the same x/z
// footprint, so a position on the coach includes its deck.
import {HALL,endBounds,liftPlan} from './campus-ends.js?v=campus-101&rev=461';
const stationEndZ=8.8;
export const BUS_LIFT_OFFSET=stationEndZ-(HALL.maxZ+.10);
const schoolCabin=endBounds(liftPlan);
const rect=(minX,maxX,minZ,maxZ)=>({minX,maxX,minZ,maxZ});
const volume=(id,minX,maxX,minZ,maxZ,minY,maxY)=>({id,minX,maxX,minZ,maxZ,minY,maxY});
// Passenger doorway, camera facing -Z (00:56.5). Keep the writing
// surface beside the cab entrance and the sliding leaf behind the board.
const cab=Object.freeze({minX:9.12,maxX:12.77,z:-13.22,doorX:10.05,half:.62});
const boardX=(cab.maxX+cab.doorX+cab.half)/2;
export const BUS=Object.freeze({
 // A sloping windshield leads to a short bonnet, entirely outside the
 // walkable driver compartment. The roof deck keeps its two real landings.
 nose:Object.freeze({tip:14.62,glassBase:14.09,glassTop:12.975,sill:1.82,brow:2.978,axle:12.52}),
 body:rect(-6.7,13.4,-15.85,-10.75), station:rect(7.2,12.44,-6.9,stationEndZ),
 lift:rect(schoolCabin.minX,schoolCabin.maxX,schoolCabin.minZ+BUS_LIFT_OFFSET,schoolCabin.maxZ+BUS_LIFT_OFFSET), apron:rect(-8.6,15.5,-18.1,-6.9), forecourt:rect(-8.6,7.18,-7.45,3.2),
 entry:rect(9.15,10.95,-11.20,-9.72), flights:[
  // 00:59–01:03: the front flight meets the end of the cab. The rear
  // landing extends over the end compartment, beyond the stairwell.
  {...rect(5.21,cab.minX,-15.62,-14.45),rise:1,treads:9},
  {...rect(-4.61,-1.60,-12.15,-10.99),rise:-1,treads:9}
 ],
 table:{x:3.06,z:-13.28,size:1.78,top:.875,thickness:.875-CRAWL_TUNING.clearance,chairDistance:1.23},
 // The cabinet and cone must clear the ceiling cove even at full beat.
 speaker:{x:-1.80,y:2.61,z:-15.71,yaw:0},
 low:.70, high:3.28, stationDoor:Object.freeze({x:7.18,minZ:-6.04,maxZ:-4.44}), driver:{x:12.18,z:-13.83,yaw:-Math.PI/2,pitch:0},
 driverSeat:Object.freeze({x:12.26,z:-14.69,width:.66,depth:.64,arm:.365,armWidth:.105}),
 cab,board:{x:boardX,z:cab.z+.84,faceZ:cab.z+.13,yaw:Math.PI}, lockerZ:-5.355
});
const {low,high,body}=BUS;
export const BUS_CAMERA_MOUNTS=Object.freeze([
 Object.freeze({x:6.55,z:body.maxZ-.115,y:2.12}),
 Object.freeze({x:-5.85,z:body.maxZ-.154,y:1.66})
]);
export const CAMERA_ARM=.30475;
// Clearance for the rotating housing, excluding the open space below.
const housings=BUS_CAMERA_MOUNTS.map(({x,z})=>({
 minX:x-.30,maxX:x+.30,minZ:z-CAMERA_ARM-.30,maxZ:z
}));
// The boarding-side run ends in a short quarter light at the front
// staircase (00:52). The opposite bank runs through to the cab.
export function coachWindowBays(boardingSide){
 const start=body.minX,end=boardingSide?BUS.entry.minX:BUS.entry.maxX;
 const quarter=boardingSide?(BUS.entry.maxX-BUS.entry.minX)*.62:0;
 const count=boardingSide?7:Math.ceil((end-start)/2.8);
 const horizontal=Array.from({length:count+1},(_,i)=>start+(end-quarter-start)*i/count);
 if(boardingSide)horizontal.push(end);
 return horizontal.slice(1).map((to,i)=>({from:horizontal[i],to}));
}
// Heights are above each deck. The lip ends behind the passenger's shins.
export const COACH_CUSHION=Object.freeze({
 'bus-seat':Object.freeze({top:.387,width:.828,depth:.66,centerZ:-.109,headTop:1.29,thickness:.155,backExtent:.445}),
 'bus-table':Object.freeze({top:.421,width:.548,depth:.481,centerZ:.024})
});
const within=(r,x,z,p=0)=>x>=r.minX+p&&x<=r.maxX-p&&z>=r.minZ+p&&z<=r.maxZ-p;
const wall=(id,x1,x2,z1,z2,d=0,h=2.59)=>volume(id,x1,x2,z1,z2,d?high:low,(d?high:low)+h);
// 01:09.5–01:14: the side rails flank the four-seat table. 00:56–01:00
// and 01:44–01:48 locate the lower posts relative to the stairs and exit.
// Leave an unlocated fifth lower mount out of the playable route.
export const BUS_POSTS=Object.freeze([
 ...[-1.7,1.7].flatMap(dx=>[
  {x:BUS.table.x+dx,z:body.minZ+.30,busDeck:1,yaw:0},
  {x:BUS.table.x+dx,z:body.maxZ-.30,busDeck:1,yaw:Math.PI}
 ]),
 ...[5.92,BUS.entry.minX-.56].map(x=>({x,z:body.maxZ-.30,busDeck:0,yaw:Math.PI})),
 {x:cab.minX-.21,z:cab.z-.55,busDeck:0,yaw:-Math.PI/2},
 {x:12.33,z:-11.75,busDeck:0,yaw:-Math.PI/2}
].map((post,id)=>Object.freeze({...post,id})));
const seats=[];
function seat(x,z,yaw,deck,surface,reach){
 const id=seats.length,dx=Math.sin(yaw),dz=Math.cos(yaw),table=surface==='bus-table';
 seats.push(Object.freeze({id,x,z,yaw,busDeck:deck,supportHeight:deck?high:low,
  exitX:x+dx*(table?-.61:.48),exitZ:z+dz*(table?-.61:.48),
  deskX:x+dx*reach,deskZ:z+dz*reach,row:Math.floor(id/4),col:id%4,pattern:'coach',map:'bus',surface,hideBook:!table,hidePen:!table}));
}
// Centre the aisle on the shell. Allow room for the upholstered back and
// the storage box on the next row without reducing the knee space.
const middle=(body.minZ+body.maxZ)/2;
// The paired seats line up with the side windows. Leave the open centre
// lane in full view from the boarding steps through to the rear flight.
const outer=1.965,inner=1.125;
const leftPair=[middle-outer,middle-inner],rightPair=[middle+inner,middle+outer];
// From the entry (00:57.5–00:58.5) the near bulkhead comes first.
// On the reverse view (01:02.5–01:03) the window-side bank reaches
// almost to the side cubicle. In the 01:02.5 side view the centre pair
// of pedestals is about one backrest height apart in projection.
// Keep the two stair landings clear. Both banks use the same pitch,
// with the centre of each locker .49 behind the next chair.
const rowPitch=1.514,reach=rowPitch-.49;
for(let row=0;row<4;row++){
 const pitch=row*rowPitch;
 for(const z of leftPair)seat(BUS.speaker.x+pitch,z,Math.PI/2,0,'bus-seat',reach);
 for(const z of rightPair)seat(-.108+pitch,z,Math.PI/2,0,'bus-seat',reach);
}
for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
 const {x,z}=BUS.table;
 seat(x-Math.sin(yaw)*BUS.table.chairDistance,z-Math.cos(yaw)*BUS.table.chairDistance,yaw,1,'bus-table',.78);
}
for(const [x,zs] of [[-4.63,leftPair],[-3.04,leftPair],[-1.45,leftPair],[-.78,rightPair],
 [6.74,rightPair],[8.33,rightPair],[9.92,rightPair],[11.51,[...leftPair,...rightPair]]]){
 for(const z of zs)seat(x,z,Math.PI/2,1,'bus-seat',1.078);
}
export const BUS_SEATS=Object.freeze(seats);
// The same two complete cubicles used by the toilet floor, with passenger
// and fixture IDs kept separate. All geometry is in deck-local coordinates.
// From the lower aisle (01:01) the two end panels frame the rear
// window. From the rear stairs (01:03.5) the side door opens along
// the window beside the last pair of seats. Each has its own back.
const coachStall={col:0,groupSize:1,front:.59,panelHeight:1.56,hingeAtEnd:true};
export const BUS_RESTROOM=buildPlan('coach-washroom',[
 {...coachStall,row:0,x:-5.59,z:-12.22,yaw:Math.PI},
 {...coachStall,row:1,x:-3.95,z:-14.78,yaw:Math.PI/2}
],1,seats.length);
export const BUS_ALL_SEATS=Object.freeze([...seats,...BUS_RESTROOM.seats.map(s=>Object.freeze({...s,map:'bus',busDeck:0,supportHeight:low,playerOnly:true}))]);
const onLowerDeck=s=>({...s,minY:s.minY+low,maxY:s.maxY+low});
const fixtureWall=s=>/^toilet-(left|right|rear|pier)-/.test(s.id);
export const coachDoorSolids=(state={})=>toiletDynamicSolids(state.toiletDoors,state.toiletCabinets,BUS_RESTROOM.stalls).map(onLowerDeck);
const closedRestroom=coachDoorSolids();
function insideRestroom(x,z,r=0){
 return BUS_RESTROOM.stalls.some(s=>{
  const p=stallPoint({x:0,z:0,yaw:-s.yaw},x-s.x,z-s.z);
  return Math.abs(p.x)<.84+r&&p.z>-1.19-r&&p.z<stallFrontZ(s)+r;
 });
}
// The two cubicles are perpendicular and share their footprint with the
// roof deck. Use the same door planes as navigation, without a body radius.
export function inCoachRestroom(actor){
 return actor.busDeck!==1&&insideRestroom(actor.x,actor.z);
}
export const BUS_WALLS=Object.freeze([
 volume('station-west-rear',7.13,7.23,-6.95,BUS.stationDoor.minZ,0,3.68),
 volume('station-west-front',7.13,7.23,BUS.stationDoor.maxZ,8.85,0,3.68),
 volume('station-east',12.40,12.5,-6.95,8.85,0,3.68),
 volume('station-end',7.13,12.50,-6.95,-6.85,0,3.68),
 volume('lift-front-west',7.17,BUS.lift.minX,stationEndZ-.10,stationEndZ+.10,0,3.68),volume('lift-front-east',BUS.lift.maxX,12.45,stationEndZ-.10,stationEndZ+.10,0,3.68),
 ...[0,1].flatMap(d=>[wall('bus-far-side-'+d,body.minX,body.maxX,body.minZ,body.minZ+.10,d,d?.99:2.58),wall('tail-'+d,body.minX,body.minX+.12,body.minZ,body.maxZ,d,d?.99:2.58),wall('nose-'+d,body.maxX-.12,body.maxX,body.minZ,body.maxZ,d,d?.99:2.58)]),
 wall('coach-side-back',body.minX,9.15,body.maxZ-.10,body.maxZ),wall('coach-side-front',10.95,body.maxX,body.maxZ-.10,body.maxZ),
 wall('upper-rail',body.minX,body.maxX,body.maxZ-.10,body.maxZ,1,.99),
 ...BUS_RESTROOM.solids.filter(fixtureWall).map(onLowerDeck),
 volume('coach-bonnet',body.maxX,BUS.nose.tip,body.minZ+.04,body.maxZ-.04,.19,BUS.nose.sill),
 ...Array.from({length:4},(_,i)=>{
  const n=BUS.nose;
  return volume('coach-rake-'+i,body.maxX-.045,Math.max(body.maxX,n.glassBase-(n.glassBase-n.glassTop)*i/4),
   body.minZ,body.maxZ,n.sill+(n.brow-n.sill)*i/4,n.sill+(n.brow-n.sill)*(i+1)/4);
 }),
 wall('driver-divider',cab.minX-.055,cab.minX+.055,BUS.flights[0].maxZ,cab.z),
 wall('driver-jamb',cab.minX,cab.doorX-cab.half,cab.z-.055,cab.z+.055),
 wall('driver-board',cab.doorX+cab.half,cab.maxX,cab.z-.055,cab.z+.055),
 wall('driver-dash',cab.maxX-.12,body.maxX,body.minZ,body.maxZ,0,1.17),
 // Keep the gear lever clear of the driver's start and the cab entrance.
 wall('driver-controls',12.475,cab.maxX,BUS.driverSeat.z-.58,BUS.driverSeat.z+.687,0,1.29),
 ...BUS.flights.flatMap((s,i)=>[0,1].flatMap(d=>[s.minZ,s.maxZ].map((z,j)=>
  wall('stair-rail-'+i+'-'+d+'-'+j,s.minX,s.maxX,z-.035,z+.035,d,d?.99:1.05))))
]);
const lowerCabin=within.bind(null,body);
export function onBus(x,z){return lowerCabin(x,z);}
const flightAt=(x,z)=>BUS.flights.find(s=>within(s,x,z));
export function onBusStair(x,z){return Boolean(flightAt(x,z));}
// A passenger can be halfway up either flight when the bus leaves. Project
// along the stairs to the landing for their deck, never sideways across a rail.
export function boardingLanding({x,z},deck){
 const flight=flightAt(x,z);
 if(!flight)return {x,z};
 const right=(flight.rise===1)===(deck===1);
 return {x:right?flight.maxX+.29:flight.minX-.29,z:(flight.minZ+flight.maxZ)/2};
}
const progress=(s,x)=>s.rise===1?(x-s.minX)/(s.maxX-s.minX):(s.maxX-x)/(s.maxX-s.minX);
// Dynamic props have a world-space centre, including between landings.
// Use the same half-flight transition as walking and the actual slab elsewhere.
export function busPropDeck({x,y,z}){
 const flight=flightAt(x,z);
 return Number(flight?progress(flight,x)>.5:y>=high-.085);
}
export function busFloorHeight(x,z,deck=0){
 const flight=flightAt(x,z);
 if(flight)return low+(high-low)*progress(flight,x);
 if(deck===1)return high;
 if(onBus(x,z))return low;
 if(within(BUS.entry,x,z))return low*Math.max(0,Math.min(1,(BUS.entry.maxZ-z)/(BUS.entry.maxZ-body.maxZ)));
 return 0;
}
export function busFootprint(x,z,r=0,deck=0){
 if(deck===1)return within(body,x,z,r);
 return within(body,x,z,r)||within(BUS.apron,x,z,r)||within(BUS.forecourt,x,z,r)||within(BUS.station,x,z,r)||within(BUS.lift,x,z,r)||
  (z>BUS.stationDoor.minZ+r&&z<BUS.stationDoor.maxZ-r&&Math.abs(x-BUS.stationDoor.x)<r+.10)||
  (x>=BUS.lift.minX+r&&x<=BUS.lift.maxX-r&&z>stationEndZ-.2-r&&z<BUS.lift.minZ+r+.01);
}
// The passenger lockers have a low pull and a stationary shelf. Only the
// shallow trays under the four-seat table still fold out towards the sitter.
export const COACH_STORAGE=Object.freeze({width:.67,depth:.254,bottom:.432,shelf:.517,top:.987,inset:0,
 endWidth:outer-inner,endDepth:.048,faceDepth:.012,faceInset:.002});
// 02:05 and 06:20 in the coach sequence show the pull facing the passenger
// in both states. Guide the panel out of its reveal before moving it down.
export const COACH_PANEL=Object.freeze({height:COACH_STORAGE.top-COACH_STORAGE.shelf-.008,
 gripFraction:.34,gripDepth:.034,clearance:.017});
export function coachPanelPose(open){
 const t=Math.max(0,Math.min(1,open));
 const y=COACH_STORAGE.shelf-(COACH_PANEL.height+.012)*Math.max(0,(t-.12)/.88);
 const z=-COACH_STORAGE.depth/2-COACH_PANEL.clearance*Math.min(1,t/.12);
 return {y,z,gripY:y+COACH_PANEL.height*COACH_PANEL.gripFraction,gripZ:z-COACH_PANEL.gripDepth};
}
// The underside of the solid tabletop also closes all four trays.
const tableTray=Object.freeze({width:.81,depth:.34,bottom:.588,shelf:.588,top:BUS.table.top-BUS.table.thickness,inset:.218});
// Choose by furniture type: the upper deck has both kinds of storage.
export const coachStorageFor=seat=>seat.surface==='bus-table'?tableTray:seat.surface==='bus-seat'?COACH_STORAGE:null;
// Reach to the leading edge of a tray or just outside the cabinet mouth.
// Locker contents stay behind that point until the player takes an item.
export const coachItemOffset=open=>-.208*Math.max(0,Math.min(1,(open-.24)/.76));
// Only the leading seats of each uninterrupted bank have a full bulkhead.
// Keep the rendered panels, item contact and the walking clearance in sync.
export function coachSeatAhead(s){
 return BUS_SEATS.find(next=>next.busDeck===s.busDeck&&next.surface==='bus-seat'&&
  Math.abs(next.z-s.z)<.01&&next.x>s.x&&next.x-s.x<1.85);
}
export function hasCoachBulkhead(s){
 return s.surface==='bus-seat'&&!coachSeatAhead(s);
}
const fixedFurniture=BUS_SEATS.map(s=>{
 const cushion=COACH_CUSHION[s.surface],half=cushion.width/2,table=s.surface==='bus-table';
 const a=table?.35:cushion.backExtent,b=table?.265:cushion.centerZ+cushion.depth/2;
 const id=(s.busDeck?'upper-chair-':'coach-chair-')+s.id;
 // Item contacts use the full cushion. The walking hull only rounds off
 // its soft edge, keeping the footwell in front of each pair accessible.
 const dx=Math.round(Math.sin(s.yaw)),dz=Math.round(Math.cos(s.yaw));
 const cx=s.x+dx*(b-a)/2,cz=s.z+dz*(b-a)/2;
 const hx=dx?(a+b)/2:half,hz=dz?(a+b)/2:half;
 return wall(id,cx-hx,cx+hx,cz-hz,cz+hz,s.busDeck,table?.99:cushion.headTop);
});
const chairs=fixedFurniture.slice(); // indexed by passenger seat ID
for(const s of BUS_SEATS.filter(s=>s.surface==='bus-seat')){
 const {width,depth,bottom,top}=COACH_STORAGE;
 const y=s.busDeck?high:low;
 fixedFurniture.push(volume('seat-cabinet-'+s.id,s.deskX-depth/2,s.deskX+depth/2,s.z-width/2,s.z+width/2,y+bottom,y+top));
 if(hasCoachBulkhead(s)){
  const {endWidth,endDepth,faceDepth,faceInset}=COACH_STORAGE,x=s.deskX+depth/2;
  fixedFurniture.push(wall('coach-bulkhead-'+s.id,x-endDepth,x+faceDepth-faceInset,s.z-endWidth/2,s.z+endWidth/2,s.busDeck,top+.077));
 }
}
const {x:tx,z:tz,size}=BUS.table;
fixedFurniture.push(wall('upper-table-center',tx-size/2,tx+size/2,tz-size/2,tz+size/2,1,BUS.table.top));
for(const p of BUS_POSTS)fixedFurniture.push(wall((p.busDeck?'upper-post-':'lower-post-')+p.id,p.x-.10,p.x+.10,p.z-.10,p.z+.10,p.busDeck,2.06));
fixedFurniture.push(volume('station-role-locker',11.675,12.42,BUS.lockerZ-1.40,BUS.lockerZ+1.40,0,2.26));
// The driver's seat faces +X. Include its backrest and arms on the lower
// deck only. It has no passenger seat ID and belongs in the fixed set.
const helm=BUS.driverSeat,armSpan=helm.arm+helm.armWidth/2;
fixedFurniture.push(wall('driver-seat',helm.x-.395,helm.x+helm.depth/2,helm.z-armSpan,helm.z+armSpan,0,1.44));
fixedFurniture.push(...BUS_RESTROOM.solids.filter(s=>!fixtureWall(s)).map(onLowerDeck));
export const BUS_FURNITURE=Object.freeze(fixedFurniture);
// Build the upper floor and its underside from the same two stair openings.
const slabs=[];
const cuts=[body.minX,...BUS.flights.flatMap(s=>[s.minX,s.maxX]),body.maxX].sort((a,b)=>a-b);
for(let i=1;i<cuts.length;i++){
 const a=cuts[i-1],b=cuts[i],s=BUS.flights.find(s=>s.minX===a);
 const spans=s?[[body.minZ,s.minZ],[s.maxZ,body.maxZ]]:[[body.minZ,body.maxZ]];
 for(const [lo,hi] of spans)slabs.push(volume('upper-floor-'+slabs.length,a,b,lo,hi,high-.17,high));
}
export const BUS_DECK_SLABS=Object.freeze(slabs);
const isCoachSeat=s=>/^(coach-chair-|upper-chair-)/.test(s.id);
const decks=[0,1].map(deck=>[...BUS_WALLS,...BUS_FURNITURE].filter(s=>!isCoachSeat(s)&&(deck?s.minY>=high:s.minY<high)));
// Grid-aligned steps may land a few ulps to either side of the stair rail.
const touches=(s,x,z,r)=>x>s.minX-r+1e-9&&x<s.maxX+r-1e-9&&z>s.minZ-r+1e-9&&z<s.maxZ+r-1e-9;
const chairDecks=[0,1].map(d=>chairs.filter(f=>f.minY===(d?high:low)));
// A brief stun or a dropped carrier may leave someone overlapping their
// original chair. Permit walking off that chair, never entering another.
const chairPadding=r=>Math.max(0,r-.055);
export const busWalkPadding=(solid,r)=>isCoachSeat(solid)?chairPadding(r):r;
function chairBlocks(x,z,r,deck,ox,oz){
 const padding=chairPadding(r);
 return chairDecks[deck===1?1:0].some(f=>touches(f,x,z,padding)&&(ox===undefined||!touches(f,ox,oz,padding)));
}
function stationDoorClosed(ctx){return (ctx.doorMotion?.rear?.amount??(ctx.rearDoorClosed?0:1))<.64;}
function atShutStationDoor(x,z,r,ctx){
 const door=BUS.stationDoor;
 return stationDoorClosed(ctx)&&Math.abs(x-door.x)<r+.06&&z>door.minZ-r&&z<door.maxZ+r;
}
function passengerDoorBlocks(context){return !!context.busDeparted||(context.doorMotion?.front?.amount??(context.frontDoorClosed?0:1))<.64;}
const cabGate=wall('driver-door',cab.doorX-cab.half,cab.doorX+cab.half,cab.z-.21,cab.z-.065);
const cabClosed=ctx=>ctx.officeLocked||ctx.officeDoorClosed;
export function busDoorState(ctx){
 return Number(passengerDoorBlocks(ctx))+2*Number(stationDoorClosed(ctx))+4*Number(!!cabClosed(ctx));
}
export function coachDoorVolumes(ctx={}){
 const doors=cabClosed(ctx)?[cabGate]:[];
 if(passengerDoorBlocks(ctx))doors.push(wall('passenger-door',BUS.entry.minX,BUS.entry.maxX,body.maxZ-.10,body.maxZ,0,high-low));
 if(stationDoorClosed(ctx))doors.push(volume('station-door',7.13,7.23,BUS.stationDoor.minZ,BUS.stationDoor.maxZ,0,3.68));
 return doors;
}
export function busBlocked(x,z,r=.18,deck=0,ctx={},crawling=false,ox,oz){
 if(ctx.busDeparted&&!within(body,x,z,r))return true;
 if(!busFootprint(x,z,r,deck))return true;
 if(ctx.postVolumes?.some(post=>post.busDeck===deck&&touches(post,x,z,r)))return true;
 if(!deck&&atShutStationDoor(x,z,r,ctx))return true;
 if(!deck&&ctx.elevatorClosed&&x>BUS.lift.minX-r&&x<BUS.lift.maxX+r&&Math.abs(z-stationEndZ)<r+.10)return true;
 if(!deck&&cabClosed(ctx)&&touches(cabGate,x,z,r))return true;
 if(!deck&&passengerDoorBlocks(ctx)&&x>9.12-r&&x<10.99+r&&Math.abs(z-body.maxZ)<r+.06)return true;
 if(!deck&&(ctx.furnitureDynamicSolids??closedRestroom).some(s=>touches(s,x,z,r)))return true;
 if(chairBlocks(x,z,r,deck,ox,oz))return true;
 if(ctx.busCameras&&!crawling){
  const head=housings[deck===1?1:0];
  // A trap can become visible while someone is already against the wall.
  if(touches(head,x,z,r)&&!touches(head,ox,oz,r))return true;
 }
 return decks[deck===1?1:0].some(s=>!(crawling&&s.id==='upper-table-center'&&fitsCrawlHeight(BUS.table.top-BUS.table.thickness))&&touches(s,x,z,r));
}
// Restrict the original sight samples to the section of the segment inside
// each wall's bounds. Keep the exact i / n lattice: narrow gaps and door
// edges must give the same answers for players, NPCs and network hosts.
const sightWalls=[BUS_WALLS.filter(s=>s.minY<high),BUS_WALLS.filter(s=>s.minY>=high)];
function blocksSight(s,x,z,dx,dz,n){
 let first=1,last=n-1;
 if(dx===0){if(x<=s.minX||x>=s.maxX)return false;}
 else{
  first=Math.max(first,Math.floor(((dx>0?s.minX:s.maxX)-x)/dx*n));
  last=Math.min(last,Math.ceil(((dx>0?s.maxX:s.minX)-x)/dx*n));
  if(first>last)return false;
 }
 if(dz===0){if(z<=s.minZ||z>=s.maxZ)return false;}
 else{
  first=Math.max(first,Math.floor(((dz>0?s.minZ:s.maxZ)-z)/dz*n));
  last=Math.min(last,Math.ceil(((dz>0?s.maxZ:s.minZ)-z)/dz*n));
 }
 // Both ends are deliberately rounded outwards. Re-test actual samples
 // with strict bounds so touching a wall face does not block the ray.
 for(let i=first;i<=last;i++){
  const t=i/n;
  if(touches(s,x+dx*t,z+dz*t,0))return true;
 }
 return false;
}
export function busSight(a,b,ctx={}){
 const da=a.busDeck??0,db=b.busDeck??0;
 if(da!==db&&(!flightAt(a.x,a.z)||flightAt(a.x,a.z)!==flightAt(b.x,b.z)))return false;
 if(!da&&passengerDoorBlocks(ctx)&&onBus(a.x,a.z)!==onBus(b.x,b.z))return false;
 const {x,z}=a,dx=b.x-x,dz=b.z-z,n=Math.ceil(Math.hypot(dx,dz)/.11);
 if(n<=1)return true;
 if(!da){
  if(stationDoorClosed(ctx)&&Math.min(x,b.x)<=BUS.stationDoor.x+.06&&Math.max(x,b.x)>=BUS.stationDoor.x-.06){
   for(let i=1;i<n;i++){
    const t=i/n;
    if(atShutStationDoor(x+dx*t,z+dz*t,0,ctx))return false;
   }
  }
  if(cabClosed(ctx)&&blocksSight(cabGate,x,z,dx,dz,n))return false;
  for(const s of ctx.furnitureDynamicSolids??closedRestroom){
   if(s.id.startsWith('toilet-door-')&&blocksSight(s,x,z,dx,dz,n))return false;
  }
 }
 for(const s of sightWalls[da?1:0])if(blocksSight(s,x,z,dx,dz,n))return false;
 return true;
}
function transition(x,z,nx,nz,deck){
 const was=flightAt(x,z),next=flightAt(nx,nz);
 if(was&&!next){if(nx>was.minX&&nx<was.maxX)return -1;return Number(progress(was,nx)>.5);}
 if(!was&&next&&(x>next.minX&&x<next.maxX||deck!==Number(progress(next,x)>.5)))return -1;
 return next?Number(progress(next,nx)>.5):deck;
}
export function moveOnBus(pos,dx,dz,r=.18,ctx={},requireFullStep=false){
 let {x,z}=pos,deck=pos.busDeck===1?1:0;
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.075));
 for(let i=0;i<n;i++)for(const [a,b]of [[dx/n,0],[0,dz/n]]){
  if(!a&&!b)continue;
  const nx=x+a,nz=z+b,d=transition(x,z,nx,nz,deck);
  if(d<0||d===0&&pos.isPlayer===false&&!pos.networkHuman&&insideRestroom(nx,nz,r)||
     busBlocked(nx,nz,r,d,ctx,(pos.crouched||pos.small&&!pos.seated)&&pos.id!==-1,x,z)){
   // Walking can slide along a wall. A size-restoration sweep cannot
   // reach its exact endpoint after losing even one axis substep.
   if(requireFullStep)return null;
   continue;
  }
  x=nx;z=nz;deck=d;
 }
 return{x,z,busDeck:deck};
}
// A small two-level grid is shared by all arrivals at this door state. The
// only graph edge between decks lies inside the flight of stairs.
const cache=new Map(),step=.28,x0=-8.56,z0=-18.08,W=87,H=110,N=W*H;
function grid(radius,ctx){
 const key=[radius,Number(!!ctx.officeLocked),Number(!!ctx.elevatorClosed),Number(!!ctx.busDeparted),Number(!!ctx.busCameras),busDoorState(ctx)].join('/');
 if(cache.has(key))return cache.get(key);
 const pass=new Uint8Array(N*2),edges=new Int32Array(N*8);edges.fill(-1);
 const point=i=>({x:x0+(i%W)*step,z:z0+Math.floor((i%N)/W)*step,busDeck:i>=N?1:0});
 for(let i=0;i<pass.length;i++){const p=point(i);pass[i]=Number((p.busDeck!==0||!insideRestroom(p.x,p.z,radius))&&!busBlocked(p.x,p.z,radius,p.busDeck,ctx)&&(!onBusStair(p.x,p.z)||p.busDeck===Number(progress(flightAt(p.x,p.z),p.x)>.5)));}
 const offsets=[1,-1,W,-W];
 for(let i=0;i<pass.length;i++)if(pass[i]){const a=point(i);for(const [k,off]of offsets.entries()){const j=(i%N)+off;if(j<0||j>=N||Math.abs(j%W-i%W)>1)continue;const b=point(j),d=transition(a.x,a.z,b.x,b.z,a.busDeck);if(d<0||!pass[j+d*N])continue;const end=moveOnBus(a,b.x-a.x,b.z-a.z,radius,ctx);if(end.busDeck===d&&Math.hypot(end.x-b.x,end.z-b.z)<.001)edges[i*4+k]=j+d*N;}}
 const g={pass,edges,point};if(cache.size>14)cache.clear();cache.set(key,g);return g;
}
// Cross the open apron diagonally and step onto the boarding ramp at its
// foot. Two perpendicular grid detours left the last arrivals in the aisle
// when the departure timer moved them to their seats automatically.
function boardingPath(a,b,r,ctx){
 if(a.busDeck||a.z<BUS.lift.minZ||!onBus(b.x,b.z))return [];
 const d=BUS.stationDoor,apronX=d.x-r-.12,stepX=BUS.entry.minX+r+.08;
 const route=[
  {x:d.x+r+.12,z:d.maxZ-r-.12,busDeck:0},
  {x:apronX,z:d.minZ+r+.12,busDeck:0},
  {x:apronX,z:BUS.apron.maxZ-r-.08,busDeck:0},
  {x:stepX,z:BUS.entry.maxZ,busDeck:0},
  {x:stepX,z:BUS.body.maxZ-r-.12,busDeck:0}
 ];
 return route.every((q,i)=>straight(i?route[i-1]:a,q,r,ctx))?route:[];
}
export function busRoute(a,b,r=.18,ctx={}){
 if(!b.busDeck&&!a.isPlayer&&!a.networkHuman&&insideRestroom(b.x,b.z,r))return [];
 const g=grid(r,ctx);
 // An occupied cushion can be a target, but a teacher must approach it from
 // the footwell rather than aim their walking route into the seat itself.
 const target=BUS_SEATS.find(s=>s.busDeck===(b.busDeck??0)&&touches(chairs[s.id],b.x,b.z,chairPadding(r)));
 if(target)b={x:target.exitX,z:target.exitZ,busDeck:target.busDeck};
 // A 28 cm navigation cell does not always fit between two seat rows.
 // Bring window-side destinations through their own footwell from the aisle.
 const sidePoint=p=>{
  const s=BUS_SEATS.find(q=>q.surface==='bus-seat'&&q.busDeck===(p.busDeck??0)&&Math.abs(q.exitX-p.x)<.001&&Math.abs(q.exitZ-p.z)<.001);
  if(!s)return null;
  const q={x:s.exitX,z:middle+Math.sign(s.z-middle)*.34,busDeck:s.busDeck};
  return straight(p,q,r,ctx)?q:null;
 };
 const entry=boardingPath(a,b,r,ctx),origin=entry.at(-1)??a;
 const from=sidePoint(origin),to=sidePoint(b);
 function nearest(p){const col=Math.round((p.x-x0)/step),row=Math.round((p.z-z0)/step);let id=-1,best=Infinity;
 for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const x=col+i,z=row+j;if(x<0||x>=W||z<0||z>=H)continue;const q=x+z*W+(p.busDeck===1?N:0);if(!g.pass[q])continue;const t=g.point(q),d=Math.hypot(t.x-p.x,t.z-p.z);if(d<best){const v=moveOnBus(p,t.x-p.x,t.z-p.z,r,ctx);if(Math.hypot(v.x-t.x,v.z-t.z)<.003){id=q;best=d;}}}return id;}
 const start=nearest(from??origin),end=nearest(to??b);if(start<0||end<0)return[];
 const prev=new Int32Array(2*N);prev.fill(-1);prev[start]=start;const queue=new Int32Array(2*N);queue[0]=start;let tail=1;
 for(let h=0;h<tail&&prev[end]<0;h++){const q=queue[h];for(let k=0;k<4;k++){const v=g.edges[q*4+k];if(v>=0&&prev[v]<0){prev[v]=q;queue[tail++]=v;}}}
 if(prev[end]<0)return[];const path=[];for(let q=end;q!==start;q=prev[q])path.push(g.point(q));path.push(g.point(start));path.reverse();
 const out=[];for(let i=0;i<path.length;i++){const p=path[i],l=path[i-1],n=path[i+1];if(!l||!n||l.busDeck!==n.busDeck||(l.x!==p.x||p.x!==n.x)&&(l.z!==p.z||p.z!==n.z))out.push(p);}
 if(from)out.unshift(from);
 if(to)out.push(to);
 out.push({...b});
 // Remove grid corners only when a swept actor can follow the diagonal
 // without sliding. This keeps a normal-speed procession inside the bell.
 const smooth=entry;let prevPoint=origin;
 for(let j=0;j<out.length;j++){while(j+1<out.length&&out[j].busDeck===out[j+1].busDeck&&out[j].busDeck===prevPoint.busDeck&&straight(prevPoint,out[j+1],r,ctx))j++;smooth.push(out[j]);prevPoint=out[j];}
 return smooth;
}

function straight(a,b,r,ctx){
 const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.14)),dx=(b.x-a.x)/n,dz=(b.z-a.z)/n;
 let p=a;for(let i=1;i<=n;i++){p=moveOnBus(p,dx,dz,r,ctx);if(Math.hypot(p.x-a.x-i*dx,p.z-a.z-i*dz)>.002||p.busDeck!==b.busDeck)return false;}return true;
}

// Lateral variations are confined to level ground and the passenger aisles.
export function busArrivalClear(a,b,ctx){
 if(a.busDeck!==b.busDeck||onBusStair(a.x,a.z)||onBusStair(b.x,b.z))return false;
 if(a.z<BUS.station.minZ&&(a.z>BUS.body.maxZ||b.z>BUS.body.maxZ))return false;
 return straight(a,b,.21,ctx);
}
