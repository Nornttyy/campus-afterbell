import {CRAWL_TUNING} from './crawl-profile.js?v=campus-83&rev=424';
import {HALL} from './campus-ends.js?v=campus-101&rev=461';
// Eight beds per room. Keep established seat IDs stable when adding the fourth room.
export const DORM_ROOM_BOUNDS=Object.freeze({minX:-3.1,maxX:3.1,minZ:0,maxZ:9.62,height:3.45});
export const DORM_ROOMS=Object.freeze([
 {id:4,x:7.2,z:-8,yaw:-Math.PI/2},
 {id:3,x:7.2,z:2.8,yaw:-Math.PI/2},
 {id:2,x:12.64,z:2.8,yaw:Math.PI/2},
 {id:1,x:12.64,z:-8,yaw:Math.PI/2}
].map(Object.freeze));
export function dormPoint(b,x,z){const c=Math.cos(b.yaw),s=Math.sin(b.yaw);return{x:b.x+c*x+s*z,z:b.z-s*x+c*z};}
export function dormRoomPoint(id,x,z){const room=DORM_ROOMS.find(r=>r.id===Number(id));return room?dormPoint(room,x,z):null;}
export const DORM_BOUNDS=Object.freeze({minX:7.2-DORM_ROOM_BOUNDS.maxZ,maxX:12.64+DORM_ROOM_BOUNDS.maxZ,minZ:-11.1,maxZ:5.9,height:3.45});
export const DORM_BED_SIZE=Object.freeze({length:2.46,width:1.32,lower:CRAWL_TUNING.clearance+.27,upper:2.46,frameTop:3.01});
export const DORM_PILLOW=Object.freeze({x:-.84,z:0,width:.49,depth:.94,height:.135,aboveMattress:.028});
// The head rests on its side facing across the aisle and slightly towards the feet.
export const DORM_REST_VIEW=Object.freeze({yawOffset:Math.PI/6,pitch:.055,roll:-75*Math.PI/180});
// Sitting is anchored at the pillow, with knees towards the foot. The
// top bunk has 99 cm of headroom. Its hips scoot further forward so the
// back can recline without shrinking the pupil or changing limb lengths.
export const BED_REST=Object.freeze([
 Object.freeze({lean:.74,hips:.27,eye:.84,height:1.20,pillowX:-.84,pillowY:.237,angle:-1.06}),
 Object.freeze({lean:1.47,hips:.595,eye:.60,height:.98,pillowX:-.66,pillowY:.143,angle:-.39})
]);
// 29:09 and 30:30, BV1LsWj6eEEU. Independent wall cupboards over
// each mattress; keep the hinge away from the seated occupant's shoulder.
export const DORM_CABINET=Object.freeze({x:0,z:-.72,width:.48,depth:.38,height:.58,bottom:DORM_BED_SIZE.lower+.04,levelStep:DORM_BED_SIZE.upper-DORM_BED_SIZE.lower,yaw:0,doorDepth:.028,trackHeight:.94});
export const DORM_SHELVES=Object.freeze([0,(DORM_CABINET.height-.034)/2,DORM_CABINET.height-.034]);
export const DORM_RUNGS=Object.freeze([.33,.85,1.37,1.89,2.41]);
export const DORM_TABLE_Z=2.42;
export const DORM_TABLES=Object.freeze(DORM_ROOMS.map(r=>Object.freeze({id:r.id,...dormPoint(r,0,DORM_TABLE_Z),yaw:r.yaw,width:1.02,depth:1.44,height:.78})));
export const DORM_TABLE=DORM_TABLES[0];
export const DORM_WATCH=Object.freeze({x:10.3,z:5.8});
// Looking from the lift towards the office, 3/4 are on the left,
// 2/1 on the right. Preserve bed indices and switch by room number.
export const dormNumberOffset=id=>id===1||id===3?1.22:-1.22;
export const DORM_LOCKER=Object.freeze({x:HALL.minX+.36,z:10.86,yaw:Math.PI/2});
// The board ends to the left of room 1, above the end of the skirting.
// The writing surface, crosshair test and AI stand point use the same face.
const slateX=HALL.maxX-.085,slateZ=-10.84;
export const DORM_BOARD=Object.freeze({
 x:slateX,y:1.94,z:slateZ,width:2.26,height:1.26,
 writePosition:Object.freeze({x:slateX-.78,z:slateZ,yaw:Math.PI/2})
});
export function facesDormBoard(actor,eyeY){
 const b=DORM_BOARD,dx=b.x-actor.x,forward=Math.sin(actor.yaw);
 if(dx<=0||dx>1.88||forward<.60||Math.abs(actor.z-b.z)>b.width/2+.12)return false;
 const reach=dx/forward;
 const z=actor.z+Math.cos(actor.yaw)*reach;
 const y=eyeY-Math.tan(actor.pitch||0)*reach;
 return reach<=2.1&&Math.abs(z-b.z)<=b.width/2&&Math.abs(y-b.y)<=b.height/2;
}
// The end-window post faces the room entrance (BV1KPCyzhEmT 06:41).
const hallPosts=[[12.02,-4.85],[12.02,-1.95],[7.82,-4.85],[7.82,-1.95],[12.02,6.35]];
export const DORM_POSTS=Object.freeze([
 ...hallPosts.map(([x,z],id)=>Object.freeze({id,x,z,yaw:x<10?Math.PI/2:-Math.PI/2})),
 ...DORM_ROOMS.map((r,i)=>Object.freeze({id:hallPosts.length+i,...dormPoint(r,0,DORM_ROOM_BOUNDS.maxZ-.58),yaw:r.yaw+Math.PI})),
 // Append rather than renumber the four in-room detention points.
 Object.freeze({id:hallPosts.length+DORM_ROOMS.length,x:7.82,z:6.52,yaw:Math.PI/2})
]);
// 30:30 — the two end frames form a narrow break, not a second aisle.
// Keep their common midpoint and derive all access, light and AI anchors
// from the same row centres in each mirrored room.
export const DORM_BUNK_ROWS=Object.freeze([3.20,6.08]);
export const DORM_BUNKS=Object.freeze(DORM_ROOMS.flatMap((room,ri)=>DORM_BUNK_ROWS.flatMap((z,row)=>[-2.19,2.19].map((x,col)=>Object.freeze({id:ri*4+row*2+col,roomId:room.id,row,col,...dormPoint(room,x,z),yaw:room.yaw+(col?-Math.PI/2:Math.PI/2)})))));
export const DORM_BEDS=Object.freeze(DORM_BUNKS.flatMap(b=>[0,1].map(level=>{
 const id=b.id*2+level,supportHeight=level?DORM_BED_SIZE.upper:DORM_BED_SIZE.lower;
 const sit=dormPoint(b,DORM_PILLOW.x+.14,.105),head=dormPoint(b,DORM_PILLOW.x,DORM_PILLOW.z),desk=dormPoint(b,DORM_CABINET.x,DORM_CABINET.z+.075),cab=dormPoint(b,DORM_CABINET.x,DORM_CABINET.z),exit=dormPoint(b,.20,1.12),ladder=dormPoint(b,.92,.79);
 return Object.freeze({id,bedId:id,seatId:id,bunkId:b.id,roomId:b.roomId,row:b.row,col:b.col,level,...sit,y:supportHeight,supportHeight,yaw:b.yaw+Math.PI/2,bunkYaw:b.yaw,
 lieX:b.x,lieZ:b.z,lieYaw:b.yaw,headX:head.x,headZ:head.z,
 deskX:desk.x,deskZ:desk.z,cabinetYaw:b.yaw+DORM_CABINET.yaw,cabinetId:id,cabinetX:cab.x,cabinetZ:cab.z,cabinetY:DORM_CABINET.bottom+level*DORM_CABINET.levelStep,
 foodY:DORM_CABINET.bottom+level*DORM_CABINET.levelStep+.034,
 exitX:exit.x,exitZ:exit.z,ladderX:ladder.x,ladderZ:ladder.z,
 map:'dorm',pattern:'wall-side-bunks',surface:'bed',hideBook:true,hidePen:true});
})));
export const DORM_SEATS=DORM_BEDS;
const volume=(id,minX,maxX,minZ,maxZ,minY,maxY)=>Object.freeze({id,minX,maxX,minZ,maxZ,minY,maxY});
function rotateVolume(v,b){const points=[[v.minX,v.minZ],[v.maxX,v.minZ],[v.minX,v.maxZ],[v.maxX,v.maxZ]].map(([x,z])=>dormPoint(b,x,z));return volume(v.id,Math.min(...points.map(p=>p.x)),Math.max(...points.map(p=>p.x)),Math.min(...points.map(p=>p.z)),Math.max(...points.map(p=>p.z)),v.minY,v.maxY);}
const b=DORM_ROOM_BOUNDS;
export const DORM_ROOM_RECTS=Object.freeze(DORM_ROOMS.map(r=>rotateVolume(volume('dorm-floor-'+r.id,b.minX,b.maxX,-.8,b.maxZ,0,b.height),r)));
// Room walls leave a 1.6 m portal at local Z=0. Corridor infill is disjoint.
export const DORM_SHELL_SOLIDS=Object.freeze(DORM_ROOMS.flatMap(r=>[
 volume('west',b.minX-.2,b.minX,-.2,b.maxZ+.2,0,b.height),
 volume('east',b.maxX,b.maxX+.2,-.2,b.maxZ+.2,0,b.height),
 volume('end',b.minX,b.maxX,b.maxZ,b.maxZ+.2,0,b.height),
 volume('entry-left',b.minX,-.8,-.2,0,0,b.height),volume('entry-right',.8,b.maxX,-.2,0,0,b.height),
 volume('entry-header',-.8,.8,-.2,0,3.08,b.height)
].map(v=>rotateVolume({...v,id:'dorm-room-'+r.id+'-'+v.id},r))));
export const DORM_CEILINGS=Object.freeze(DORM_ROOMS.map(r=>rotateVolume(volume('dorm-ceiling-'+r.id,b.minX-.2,b.maxX+.2,-.2,b.maxZ+.2,b.height,b.height+.16),r)));
export const DORM_CEILING=DORM_CEILINGS[0];
// Fill between actual room shells so changing a door never leaves a false wall.
export const DORM_CORRIDOR_SOLIDS=Object.freeze(['left','right'].flatMap(side=>{
 const left=side==='left',minX=left?7.2:12.44,maxX=left?7.4:12.64;
 const rooms=DORM_ROOMS.filter(room=>(room.yaw<0)===left).sort((a,b)=>a.z-b.z);
 // The staffroom side wall already reaches the hallway joint.
 const panels=[];let cursor=HALL.minZ;
 for(const room of rooms){
  const start=room.z+b.minX-.2,end=room.z+b.maxX+.2;
  panels.push(volume('dorm-hall-'+side+'-'+room.id,minX,maxX,cursor,start,0,4.51));
  panels.push(volume('dorm-hall-'+side+'-cap-'+room.id,minX,maxX,start,end,b.height,4.51));
  cursor=end;
 }
 panels.push(volume('dorm-hall-'+side+'-end',minX,maxX,cursor,HALL.maxZ,0,4.51));
 return panels;
}));
export const DORM_HALL_CABINETS=Object.freeze([
 // Looking towards the lift, the low cabinets by 3 project across the hall.
 // The cabinet beyond 2 follows the wall (05:53 and 07:53, BV1KPCyzhEmT).
 volume('dorm-hall-cabinet-west',7.45,8.92,.92,1.48,0,.98),
 volume('dorm-hall-cabinet-east',10.92,12.39,-6.48,-5.92,0,.98),
 volume('dorm-hall-cabinet-3',7.45,8.92,4.18,4.74,0,.98),
 volume('dorm-hall-cabinet-2',11.88,12.39,4.06,5.53,0,.98)
]);
// On the side of room 2 beyond its post, facing into the aisle. The low
// drip tray projects farther into the corridor than the upright water tank.
function fountainAt(id,z){
 return Object.freeze([
  volume(id+'-base',HALL.maxX-.78,HALL.maxX,z-.42,z+.42,0,.64),
  volume(id+'-back',HALL.maxX-.44,HALL.maxX,z-.42,z+.42,.64,1.68)
 ]);
}
export const DORM_FOUNTAIN=fountainAt('dorm-fountain',8.50);
// The second unit is under the ratings sheet, between doors 1 and 2.
export const DORM_RATING_FOUNTAIN=fountainAt('dorm-ratings-fountain',-3.40);
// A low seat along the wall adjoining the projecting cabinet by door 3.
// A single walking envelope, separate seat and supports for loose goods.
export const DORM_CHAIR=volume('dorm-side-chair',HALL.maxX-.536,HALL.maxX-.058,-9.555,-9.035,0,.886);
const chair=DORM_CHAIR;
export const DORM_CHAIR_PARTS=Object.freeze([
 volume('dorm-chair-seat',chair.minX,chair.maxX,chair.minZ,chair.maxZ,.43,.491),
 volume('dorm-chair-back',chair.maxX-.045,chair.maxX,chair.minZ,chair.maxZ,.65,chair.maxY),
 ...[chair.minX+.042,chair.maxX-.035].flatMap((x,i)=>[chair.minZ+.035,chair.maxZ-.035].map((z,j)=>
  volume('dorm-chair-leg-'+i+'-'+j,x-.014,x+.014,z-.014,z+.014,0,i?.68:.43)))
]);
export const DORM_HALL_BENCH=volume('dorm-hall-bench',HALL.minX+.05,HALL.minX+.515,-.88,.905,0,.50);
const {minX:bx,maxX:ex,minZ:bz,maxZ:ez,maxY:by}=DORM_HALL_BENCH;
export const DORM_BENCH_PARTS=Object.freeze([
 volume('dorm-bench-seat',bx,ex,bz,ez,by-.08,by),
 ...[bz+.105,ez-.105].map((z,i)=>volume('dorm-bench-support-'+i,bx+.015,ex-.015,z-.033,z+.033,0,by-.08))
]);
const tableSolids=DORM_TABLES.flatMap(t=>[
 volume('dorm-table-top-'+t.id,-.51,.51,-.72,.72,.735,.78),
 ...[-1,1].flatMap(x=>[-1,1].map(z=>volume('dorm-table-leg-'+t.id+'-'+x+'-'+z,x*.445-.022,x*.445+.022,z*.65-.022,z*.65+.022,0,.735)))
].map(v=>rotateVolume(v,t)));
// The window extends into the room from the plaster at maxZ. Use the
// projecting sill for navigation, keeping the floor below it clear.
export const DORM_WINDOW=Object.freeze({inset:.13,centre:1.99,sillDepth:.28,sillWidth:4.70,sillOffset:.03,sillY:-1.126,sillHeight:.07,
 curtain:Object.freeze({x:2.34,y:-.05,z:-.21,width:.61,height:2.42,wave:.048,flare:1.07,drop:.013})});
const win=DORM_WINDOW,ledge=win.centre+win.sillY-win.sillHeight/2;
const cloth=win.curtain,half=cloth.width*cloth.flare/2;
const endWindows=DORM_ROOMS.flatMap(r=>{
 const under=v=>Object.freeze({...rotateVolume(v,r),crawlUnder:true});
 return [
  under(volume('dorm-sill-'+r.id,-win.sillWidth/2,win.sillWidth/2,
   b.maxZ-win.inset-win.sillOffset-win.sillDepth/2,b.maxZ,ledge,win.centre+1.105)),
  ...[-cloth.x,cloth.x].map(x=>under(volume('dorm-curtain-'+r.id+'-'+(x<0?'l':'r'),x-half,x+half,
   b.maxZ-win.inset+cloth.z-cloth.wave,b.maxZ,win.centre+cloth.y-cloth.height/2-cloth.drop,win.centre+cloth.y+cloth.height/2)))
 ];
});
export const DORM_WALK_SOLIDS=Object.freeze([...endWindows,DORM_CHAIR,...DORM_HALL_CABINETS,DORM_FOUNTAIN[0],DORM_RATING_FOUNTAIN[0],DORM_HALL_BENCH,...DORM_BUNKS.flatMap(b=>[
 Object.freeze({...rotateVolume(volume('dorm-bunk-footprint-'+b.id,-1.28,1.28,-.70,.70,0,3.01),b),crawlUnder:true,crawlClearance:DORM_BED_SIZE.lower-.27}),
 ...[-1,1].flatMap(x=>[-1,1].map(z=>rotateVolume(volume('dorm-leg-'+b.id,x*1.22-.06,x*1.22+.06,z*.65-.05,z*.65+.05,0,3.01),b))),
 rotateVolume(volume('dorm-ladder-foot-'+b.id,.595,1.175,.685,.805,0,2.86),b)
]),...DORM_TABLES.map(t=>({...rotateVolume(volume('dorm-table-footprint-'+t.id,-.51,.51,-.72,.72,0,.78),t),smallUnder:true}))]);
export const DORM_SOLIDS=Object.freeze([...endWindows,...DORM_CHAIR_PARTS,...DORM_HALL_CABINETS,...DORM_FOUNTAIN,...DORM_RATING_FOUNTAIN,...DORM_BENCH_PARTS,...DORM_BUNKS.flatMap(world=>{
 const b={id:world.id,x:0,z:0};
 const volumes=[];
 for(const sx of[-1,1])for(const sz of[-1,1])volumes.push(volume(`dorm-post-${b.id}-${sx}-${sz}`,b.x+sx*1.22-.06,b.x+sx*1.22+.06,b.z+sz*.65-.05,b.z+sz*.65+.05,.025,3.01));
 for(const level of[0,1]){
  const y=(level?DORM_BED_SIZE.upper:DORM_BED_SIZE.lower)-.64;
  volumes.push(volume(`dorm-platform-${b.id}-${level}`,b.x-1.23,b.x+1.23,b.z-.66,b.z+.66,.37+y,.64+y));
  for(const sx of[-1,1]){volumes.push(volume(`dorm-endrail-${b.id}-${level}-${sx}`,b.x+sx*1.22-.05,b.x+sx*1.22+.05,b.z-.65,b.z+.65,.90+y,1.01+y));}
  const p=DORM_PILLOW,centerY=.64+y+p.aboveMattress;
  volumes.push(volume(`dorm-pillow-${b.id}-${level}`,p.x-p.width/2,p.x+p.width/2,p.z-p.depth/2,p.z+p.depth/2,centerY-p.height/2,centerY+p.height/2));
 }
 for(const x of[.63,1.14])volumes.push(volume(`dorm-ladder-${b.id}-${x}`,x-.035,x+.035,.70,.79,0,2.86));
 for(const [n,y] of DORM_RUNGS.entries())volumes.push(volume(`dorm-rung-${b.id}-${n}`,.635,1.135,.685,.805,y-.035,y+.035));
 const c=DORM_CABINET,localCabinet={x:c.x,z:c.z,yaw:c.yaw};
 const cv=(id,x0,x1,z0,z1,y0,y1)=>volumes.push(rotateVolume(volume(id,x0,x1,z0,z1,y0,y1),localCabinet));
 const w=c.width/2,d=c.depth/2;
 for(const level of[0,1]){const id=b.id*2+level,y=c.bottom+level*c.levelStep;
  cv('dorm-cabinet-back-'+id,-w,w,-d,-d+.034,y,y+c.height);
  cv('dorm-cabinet-left-'+id,-w,-w+.034,-d,d,y,y+c.height);
  cv('dorm-cabinet-right-'+id,w-.034,w,-d,d,y,y+c.height);
  for(const [shelf,dy] of DORM_SHELVES.entries())cv(`dorm-cabinet-shelf-${id}-${shelf}`,-w,w,-d,d,y+dy,y+dy+.034);
 }
 return volumes.map(v=>rotateVolume(v,world));
}),...tableSolids]);
const clamp=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;
// 30:20–30:21, BV1LsWj6eEEU. The shutter uncovers the lower shelf first.
// Its upper end retracts into the track before reaching the bunk above.
// Use the same exposed length for drawing, sight lines and item collision.
export function dormCabinetDoorPose(id,openness=0){
 const bed=DORM_BEDS[Number(id)];if(!bed)return null;
 const c=DORM_CABINET,amount=clamp(openness),lift=(c.height-.012)*amount;
 // Lowering the bottom bunk moves its track with it. The extra headroom
 // above the cupboard does not lengthen the sliding panel.
 const ceiling=bed.level?DORM_ROOM_BOUNDS.height:DORM_BED_SIZE.upper-.27;
 const top=Math.min(ceiling,bed.cabinetY+c.trackHeight);
 const pos=dormPoint({x:bed.cabinetX,z:bed.cabinetZ,yaw:bed.cabinetYaw},0,(c.depth+c.doorDepth)/2+.002);
 const y=bed.cabinetY+lift;
 return {...pos,y,angle:bed.cabinetYaw,height:Math.min(c.height,top-y-.014),openness:amount};
}
export function dormCabinetDoorSolids(id,openness=0){
 const p=dormCabinetDoorPose(id,openness);if(!p)return [];
 const w=DORM_CABINET.width/2,d=DORM_CABINET.doorDepth/2;
 return [rotateVolume(volume('dorm-cabinet-door-'+id+'-panel',-w,w,-d,d,p.y,p.y+p.height),{...p,yaw:p.angle})];
}

// Align feet-to-head along the bed length, even when opposite wall bunks turn.
export function dormBodyOffset(yaw,lying,variant='boy',level=0){
 if(lying)return{x:Math.cos(yaw)*.65,y:variant==='girl'?.25:.23,z:-Math.sin(yaw)*.65,pitch:0,roll:Math.PI/2};
 const along=BED_REST[level].hips;
 return{x:Math.sin(yaw)*along,y:-({boy:.46,girl:.45,glasses:.44,ponytail:.465}[variant]??.46),z:Math.cos(yaw)*along,pitch:0,roll:0};
}

// Inward opening leaves use the same pose for rendering, collision and picking.
export function dormDoorPose(id,openness=1){
 const room=DORM_ROOMS.find(r=>r.id===Number(id));if(!room)return null;
 const p=dormPoint(room,-.8,-.1),angle=room.yaw-Math.PI/2*clamp(openness);
 // Centre of the corridor door's printed pull on the 1.60 × 3.04 m leaf.
 const reach=1.60*.929;
 return {...p,y:.02,angle,openness:clamp(openness),handle:{x:p.x+Math.cos(angle)*reach,z:p.z-Math.sin(angle)*reach,y:.02+3.04*(1-.542)}};
}
export function dormDoorSolids(id,openness=1){
 return openness>0&&openness<1?[]:dormDoorSegments(id,openness);
}
export function dormDoorSegments(id,openness){
 const p=dormDoorPose(id,openness);if(!p)return[];
 const step=1.6/12,c=Math.cos(p.angle),s=Math.sin(p.angle),rx=Math.abs(c)*step/2+Math.abs(s)*.025,rz=Math.abs(s)*step/2+Math.abs(c)*.025;
 return Array.from({length:12},(_,i)=>{const q=(i+.5)*step,x=p.x+c*q,z=p.z-s*q;return volume('dorm-room-door-'+id+'-'+i,x-rx,x+rx,z-rz,z+rz,.02,3.06);});
}
