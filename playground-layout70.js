import {MAX_ROOM_PLAYERS} from './room-size464.js?v=campus-464&rev=464';
import {CRAWL_TUNING} from './crawl-profile.js?v=campus-83&rev=424';
import {HALL,HALL_DOORS} from './campus-ends.js?v=campus-101&rev=461';
// Observed layout: research70 first-detail 0300/0310/0320/0340/0540/0570.
// Reconstructed from the track/character/stage ratios in 0300, 0310, 0340
// with the central platform and freestanding board placed along the field axis.
// Keep the track anchored to the door closest to the field board.
const volume=(id,minX,maxX,minZ,maxZ,minY=0,maxY=2.2,extra={})=>Object.freeze({id,minX,maxX,minZ,maxZ,minY,maxY,...extra});
// Freestanding corridor board on the lift side of the field entrance.
// Share the same footprint between the renderer and collision code.
export const FIELD_HALL_NOTICE=Object.freeze({
 x:HALL.minX+.205,z:HALL_DOORS[1].maxZ+1.32,width:2.32,height:1.35,bottom:.565,
 depth:.112,legInset:.033
});
function hallNoticeSolids({x,z,width,height,bottom,depth,legInset}){
 const half=width/2;
 return [
  volume('field-hall-board',x-depth/2,x+depth/2,z-half,z+half,bottom,bottom+height),
  ...[-1,1].map(side=>{
   const foot=z+side*(half-legInset);
   return volume('field-hall-post-'+(side<0?'near':'far'),x-.046,x+.046,foot-.046,foot+.046,0,bottom+height+.055);
  })
 ];
}
const finite=(value,fallback)=>Number.isFinite(value)?value:fallback;
export const CART=Object.freeze({half:.70,depth:.912,rim:.937,base:.376,floor:.442,lid:.169,tilt:.454});
export const VEND_WELL=Object.freeze({offset:-.23,half:.229,low:.317,high:.811,depth:.388});
// The west-side machines face +X. Walkers meet the full footprint but
// loose goods can pass through the actual mouth in the front panel.
function vendingCabinet(v){
 const {offset,half,low,high,depth}=VEND_WELL;
 const x=v.x+v.depth/2,back=x-depth,z=v.z-offset,l=v.z-v.width/2,r=v.z+v.width/2;
 const itemVolumes=Object.freeze([
  volume(v.id+'-rear',x-v.depth,back,l,r,0,v.height),
  volume(v.id+'-base',back,x,l,r,0,low+.02),
  volume(v.id+'-shelf',back,x,l,r,high-.018,v.height),
  volume(v.id+'-left',back,x,l,z-half+.012,low+.02,high-.018),
  volume(v.id+'-right',back,x,z+half-.012,r,low+.02,high-.018)
 ]);
 return volume(v.id,x-v.depth,x,l,r,0,v.height,{kind:'vending',itemVolumes});
}
export function createPlaygroundLayout(options={}){
 const [rearDoor,frontDoor]=HALL_DOORS;
 const maxX=finite(options.maxX,7.20),anchorZ=finite(options.entranceZ,frontDoor.center);
 const width=Math.max(12,finite(options.width,options.minX==null?56:maxX-options.minX));
 const length=Math.max(width+2,finite(options.length,options.minZ==null?95.2:finite(options.maxZ,8.80)-options.minZ));
 const maxZ=finite(options.maxZ,anchorZ+length/2);
 const minX=maxX-width,minZ=maxZ-length,cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;
 // Keep both thresholds on the straight wall, including in small preview layouts.
 const entranceZ=Math.min(maxZ-1,Math.max(minZ+3,anchorZ));
 const entrances=Object.freeze(HALL_DOORS.map(door=>{
  const z=door===rearDoor?Math.max(minZ+1,entranceZ+(rearDoor.center-frontDoor.center)):entranceZ;
  return Object.freeze({id:door.id,x:maxX,z,minZ:door.minZ+(z-door.center),maxZ:door.maxZ+(z-door.center),width:door.maxZ-door.minZ,yaw:-Math.PI/2});
 }));
 const connectors=Object.freeze(entrances.map(({id,minZ,maxZ})=>Object.freeze({id,minX:maxX,maxX:maxX+.20,minZ,maxZ})));
 const [rear,entrance]=entrances;
 const laneCount=4,laneWidth=1.00,outerRadius=width/2-2.35,innerRadius=outerRadius-laneCount*laneWidth;
 const straightHalf=length/2-2.35-outerRadius;
 const track=Object.freeze({cx,cz,outerRadius,innerRadius,straightHalf,laneCount,laneWidth,lineWidth:.07,runout:cz-straightHalf-minZ});
 // In first-detail/0360 the near row spans three gaps of roughly half
 // a post height each. 0440, 0490 and 0540 show four separate stair
 // runs, with grass between the ends instead of wraparound corners.
 // Dimensions are estimates in this scene's units. Keep the board anchor.
 const stageZ=cz,postHeight=2.12,tread=.27;
 const deckWidth=Math.min(5.50,Math.max(3.4,innerRadius*1.7-4*tread)),deckDepth=4.02;
 const steps=Array.from({length:3},(_,i)=>{
  const run=(2-i)*tread;
  return Object.freeze({id:'playground-stage-'+i,x:cx,z:stageZ,width:deckWidth+2*run,depth:deckDepth+2*run,bottom:i*.18,top:(i+1)*.18,run});
 });
 // Partition each layer into disjoint rectangles shared by the mesh,
 // ray tests, floor height and physical support for dropped objects.
 const stageParts=Object.freeze(steps.flatMap(step=>[
  Object.freeze({...step,depth:deckDepth}),
  ...(step.run?[-1,1].map(side=>Object.freeze({...step,
    id:step.id+(side<0?'-north':'-south'),
    z:stageZ+side*(deckDepth+step.run)/2,width:deckWidth,depth:step.run
  })):[])
 ]));
 const postCount=Math.min(MAX_ROOM_PLAYERS,Math.max(1,Math.round(finite(options.postCount,8))));
 const rows=[Math.ceil(postCount/2),Math.floor(postCount/2)];
 const spacing=Math.min(postHeight*.53,(deckWidth-1.1)/Math.max(3,rows[0]-1));
 const posts=rows.flatMap((count,row)=>Array.from({length:count},(_,column)=>Object.freeze({
  id:(row?rows[0]:0)+column,x:cx+(column-(count-1)/2)*spacing,
  z:stageZ+(postCount===1?0:(row?1:-1)*1.36),y:steps[2].top,height:postHeight,radius:.103,yaw:Math.PI
 })));
 const boardZ=cz+4.75;
 // Keep the lectern side clear of the stepped platform. The writing surface,
 // teacher, line of sight and the support feet share this one definition.
 const board=Object.freeze({id:'playground-teacher-board',x:cx,z:boardZ,y:1.39,width:5.42,height:1.46,faceOffset:.061,yaw:0,
  writePosition:Object.freeze({x:cx,z:boardZ+.79,y:0,yaw:Math.PI})});
 const vending=Array.from({length:3},(_,i)=>Object.freeze({id:'playground-vending-'+i,x:minX+.52,z:cz-straightHalf*.72+i*straightHalf*.72,yaw:Math.PI/2,width:1.605,height:2.414,depth:.694,control:.468,buttonY:1.394}));
 const cooler=Object.freeze({x:vending[0].x+.285,z:vending[0].z+2.237,yaw:vending[0].yaw,hinge:-1});
 // Keep the single cart to the left of the first machine, with room for
 // the lid to fall towards the next one. The two by the sign open right.
 const stationZ=minZ+4.45;
 const coolers=Object.freeze([cooler,...[-1.42,1.42].map(offset=>Object.freeze({x:maxX-1.18,z:stationZ+offset,yaw:-Math.PI/2,hinge:1}))]);
 const supplySign=Object.freeze({x:maxX-.084,z:stationZ,y:1.57,width:4.05,height:1.18,yaw:-Math.PI/2});
 // The gate is visible beside the inner sign at 05:10 and 09:30.
 // Leave a direct sightline down the full width of the doorway.
 const innerWidth=5.6;
 const notices=[{x:cx+innerRadius-.18,z:entrance.minZ-innerWidth/2-.20,yaw:Math.PI/2},{x:cx-innerRadius+.18,z:cz+1.6,yaw:-Math.PI/2}].map((p,i)=>Object.freeze({...p,id:'playground-notice-'+i,width:innerWidth,height:1.16}));
 // At 05:20 a pupil on the straight can see the machine beside the sign.
 // Keep each sign on the white seam and avoid covering the button or tray.
 for(const [i,v] of vending.entries()){
  const width=4.85,gap=(width+v.width)/2+(i===0?5.76:.40),limit=straightHalf-width/2;
  const z=v.z+gap<=cz+limit?v.z+gap:v.z-gap;
  notices.push(Object.freeze({
   id:'playground-vending-notice-'+i,x:cx-outerRadius,z:cz+Math.max(-limit,Math.min(limit,z-cz)),
   yaw:v.yaw,width,height:1.10
  }));
 }
 notices.push(Object.freeze({id:'playground-supply-cover',x:maxX-2.90,z:stationZ,yaw:-Math.PI/2,width:4.85,height:1.20}));
 // Share the same framed panel dimensions with the renderer and collision.
 for(const [i,notice] of notices.entries()){
  const bottom=CRAWL_TUNING.clearance;
  const centerY=bottom+(notice.height+.12)/2;
  const canopy=Object.freeze({span:notice.width+.40,depth:.64,height:.062});
  notices[i]=Object.freeze({...notice,bottom,centerY,postHeight:bottom+notice.height+.12,canopy});
 }
 // The switch origin sits 10.5 cm in front of the steel shaft. Place the
 // foot on the grass, 1.87 m inside the north kerb at regulation size.
 const kerb=cz-straightHalf-innerRadius;
 const speaker=Object.freeze({x:cx,z:kerb+Math.min(1.87,innerRadius*.4)+.105,y:1.18,poleHeight:5.1,yaw:0,
  panel:Object.freeze({x:.27,z:-.081,width:.428,height:.416,depth:.085,travelEnd:.098})});
 const panel=speaker.panel,px=speaker.x+panel.x,pz=speaker.z+panel.z;
 const bars=[];
 const colliders=[
  volume(board.id,board.x-board.width/2-.05,board.x+board.width/2+.05,board.z-.06,board.z+.06,board.y-board.height/2-.05,board.y+board.height/2+.05),
  ...[-1,1].map(side=>{
   const x=board.x+side*(board.width/2-.28);
   return volume(board.id+'-foot-'+side,x-.08,x+.08,board.z-.27,board.z+.27,0,board.y);
  }),
  volume('field-pa-base',speaker.x-.14,speaker.x+.14,speaker.z-.25,speaker.z+.04,0,speaker.poleHeight),
  volume('field-pa-switch',px-panel.width/2,px+panel.width/2,pz-panel.depth/2,pz+panel.travelEnd,
   speaker.y-panel.height/2,speaker.y+panel.height/2,{crawlUnder:true}),
  volume('playground-west-wall',minX-.15,minX,minZ-.15,maxZ+.15),
  volume('playground-north-wall',minX,maxX+.15,minZ-.15,minZ),
  volume('playground-south-wall',minX,maxX+.15,maxZ,maxZ+.15),
  volume('playground-east-wall-a',maxX,maxX+.15,minZ,rear.minZ),
  volume('playground-east-wall-middle',maxX,maxX+.15,rear.maxZ,entrance.minZ),
  volume('playground-east-wall-b',maxX,maxX+.15,entrance.maxZ,maxZ),
  ...stageParts.map(s=>volume(s.id,s.x-s.width/2,s.x+s.width/2,s.z-s.depth/2,s.z+s.depth/2,s.bottom,s.top,{walkable:true,kind:'step'})),
  ...posts.map(p=>volume('playground-post-'+p.id,p.x-p.radius,p.x+p.radius,p.z-p.radius,p.z+p.radius,p.y,p.y+p.height,{kind:'post'})),
  ...vending.map(vendingCabinet),
  ...coolers.map((c,i)=>volume(i?'station-cart-'+i:'ice-cream-cart',c.x-CART.depth/2,c.x+CART.depth/2,c.z-CART.half,c.z+CART.half,.22,CART.rim)),
  ...notices.flatMap(n=>[
   volume(n.id,n.x-.06,n.x+.06,n.z-n.width/2-.06,n.z+n.width/2+.06,n.bottom,n.postHeight,{kind:'notice',crawlUnder:true}),
   // The rolled roof extends past all four edges of the poster at teacher
   // eye height. Leave the opening below the poster and its two feet alone.
   volume(n.id+'-cap',n.x-n.canopy.depth/2,n.x+n.canopy.depth/2,n.z-n.canopy.span/2,n.z+n.canopy.span/2,
    n.postHeight,n.postHeight+n.canopy.height,{kind:'notice-cap',crawlUnder:true}),
   ...[-1,1].map(side=>{
    const z=n.z+side*(n.width/2-.08);
    return volume(n.id+'-leg-'+side,n.x-.035,n.x+.035,z-.035,z+.035,0,n.postHeight,{kind:'notice-leg'});
   })
  ]),
  ...hallNoticeSolids(FIELD_HALL_NOTICE)
 ];
 return Object.freeze({cooler,coolers,supplySign,speaker,bounds:Object.freeze({minX,maxX,minZ,maxZ,width,length}),track,steps:Object.freeze(steps),stageParts,posts:Object.freeze(posts),board,bars:Object.freeze(bars),vending:Object.freeze(vending),notices:Object.freeze(notices),colliders:Object.freeze(colliders),entrances,connectors,entrance,connector:connectors[1],evidence:'reference-ratio reconstruction from 0300/0310/0340; exact dimensions unmeasured'});
}
// Shared points on the front of the cabinet, in metres. Picking and reach
// checks use the same points for every orientation of the cabinet.
export function vendingPoint(machine,part){
 const button=part==='button',outlet=part==='outlet',side=button?(machine.width-machine.control)/2:VEND_WELL.offset;
 const front=machine.depth/2+(button ? .102 : outlet ? -.055 : .55),sin=Math.sin(machine.yaw),cos=Math.cos(machine.yaw);
 return {x:machine.x+cos*side+sin*front,y:button ? machine.buttonY : outlet ? (VEND_WELL.low+VEND_WELL.high)/2 : .008,z:machine.z-sin*side+cos*front};
}
export function canReachVending(actor,machine,part){
 const point=vendingPoint(machine,part),dx=actor.x-machine.x,dz=actor.z-machine.z;
 const front=dx*Math.sin(machine.yaw)+dz*Math.cos(machine.yaw);
 return front>.12&&Math.hypot(actor.x-point.x,actor.z-point.z)<1.7;
}
export const VENDING_FALL_SECONDS=.34;
export const PLAYGROUND_LAYOUT=createPlaygroundLayout();
const populationLayouts=new Map([[8,PLAYGROUND_LAYOUT]]);
export function playgroundForPlayers(count=8){
 const size=Math.min(MAX_ROOM_PLAYERS,Math.max(1,Math.round(finite(count,8))));
 if(!populationLayouts.has(size))populationLayouts.set(size,createPlaygroundLayout({postCount:size}));
 return populationLayouts.get(size);
}
export const PLAYGROUND_SOLIDS=PLAYGROUND_LAYOUT.colliders;
export const PLAYGROUND_POSTS=PLAYGROUND_LAYOUT.posts;
export const PLAYGROUND_BOARD=PLAYGROUND_LAYOUT.board;
// Spawn markers keep the existing actor roster contract without inventing
// outdoor desks. They have no rendered chair, desktop or seating collider.
// Assemble near the entry at normal walking speed; enlarging the sports field
// must not force the arrival queue to sprint or teleport before class starts.
export const PLAYGROUND_SEATS=Object.freeze([5.8,4.5,3.2,1.9,.6,-.7].flatMap((z,row)=>[-4.3,-1.8,1.45,3.2].map((x,col)=>{
 const id=row*4+col;
 return Object.freeze({id,row,col,x,z,deskX:x,deskZ:z,yaw:0,map:'playground',pattern:'outdoor-standing',standing:true,hideBook:true,hidePen:true});
})));
export function onRunningTrack(x,z,track=PLAYGROUND_LAYOUT.track){
 const r=Math.hypot(x-track.cx,Math.max(0,Math.abs(z-track.cz)-track.straightHalf));
 const west=track.cx-x,along=track.cz-z-track.straightHalf;
 return (r>=track.innerRadius&&r<=track.outerRadius)||(along>=0&&along<=track.runout&&west>=track.innerRadius&&west<=track.outerRadius);
}
export function playgroundFloorHeight(x,z,layout=PLAYGROUND_LAYOUT){let y=0;for(const s of layout.stageParts)if(Math.abs(x-s.x)<=s.width/2&&Math.abs(z-s.z)<=s.depth/2)y=Math.max(y,s.top);return y;}
export function playgroundWalkable(x,z,r=.18,layout=PLAYGROUND_LAYOUT){
 const b=layout.bounds;
 return (x>=b.minX+r&&x<=b.maxX-r&&z>=b.minZ+r&&z<=b.maxZ-r)||
  (x>=b.maxX-r-.01&&layout.connectors.some(c=>x<=c.maxX+r&&z>=c.minZ+r&&z<=c.maxZ-r));
}
