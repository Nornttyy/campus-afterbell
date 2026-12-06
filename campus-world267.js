import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import {CLASSROOM,CORRIDOR,OFFICE,LIFT,DOORS,CEILING_HEIGHT,teachingRoomHeight} from './classroom-layout.js?v=campus-269&rev=269';
import {OPEN_CAMPUS_MAPS} from './campus-destinations.js?v=campus-269&rev=269';
import {DORM_CEILINGS,DORM_SHELL_SOLIDS,DORM_ROOM_BOUNDS} from './dorm-layout70.js?v=campus-269&rev=269';
import {CORRIDOR_RETURN,DOOR_INFILL} from './authored-classroom267.js?v=campus-269&rev=269';

export const BUILDING_FLOORS=Object.freeze(OPEN_CAMPUS_MAPS.filter(id=>id!=='bus'&&id!=='playground'));
// Elevator labels are gameplay destinations. Their world-space addresses all
// use the ordinary classroom's entrance height, including the two remote maps.
export const CAMPUS_ELEVATION=6.20;
// Stable plan coordinates keep saved projects, the elevator and multiplayer
// in agreement. Each cluster has its own setback and gap to the next one.
const plots={
 classroom:[0,0],computer:[36,-13],cleanup:[78,4],
 night:[59,-54],tiered:[12,-72],dorm:[22,-125],
 toilet:[9,53],cafeteria:[45,40],hotpot:[69,86],exam:[3,114],
 playground:[-480,0],bus:[480,0]
};
export const CAMPUS_SITES=Object.freeze(Object.fromEntries(Object.entries(plots).map(
 ([id,[x,z]])=>[id,Object.freeze([x,CAMPUS_ELEVATION,z])]
)));
const teachingPlots=BUILDING_FLOORS.map(id=>plots[id]);
export const TEACHING_BOUNDS=Object.freeze({
 minX:Math.min(...teachingPlots.map(p=>p[0])),maxX:Math.max(...teachingPlots.map(p=>p[0])),
 minZ:Math.min(...teachingPlots.map(p=>p[1])),maxZ:Math.max(...teachingPlots.map(p=>p[1]))
});

// The editor overview uses the exterior openings. The occupied room supplies
// its own detailed walls, in front of the ground-level foundation.
function storeyShell(map,openings,paint,own){
 const group=new T.Group(),surfaceParts=new Map(),frameParts=new Map();let parts=surfaceParts;
 group.name='campus-envelope-'+map;
 function box(material,x,y,z,w,h,d){
  if(Math.min(w,h,d)<.001)return;
  const g=new T.BoxGeometry(w,h,d).translate(x,y,z);
  if(material.map){
   const {position:p,normal:n,uv}=g.attributes;
   for(let i=0;i<p.count;i++)uv.setXY(i,Math.abs(n.getX(i))>.5?p.getZ(i):p.getX(i),Math.abs(n.getY(i))>.5?p.getZ(i):p.getY(i));
  }
  if(!parts.has(material))parts.set(material,[]);
  parts.get(material).push(g);
 }
 function volume(m,b){box(m,(b.minX+b.maxX)/2,(b.minY+b.maxY)/2,(b.minZ+b.maxZ)/2,b.maxX-b.minX,b.maxY-b.minY,b.maxZ-b.minZ);}
 const c=CLASSROOM,hall=CORRIDOR,office=OFFICE,ground=map==='foundation'||map==='dorm-foundation',high=ground?CAMPUS_ELEVATION:teachingRoomHeight(map);
 const rise=ground?high:Math.max(high,CEILING_HEIGHT)+.34;
 const w=c.maxX-c.minX,length=c.maxZ-c.minZ,mx=(c.maxX+c.minX)/2,mz=(c.maxZ+c.minZ)/2;
 const facade=map==='tiered'?1:map==='toilet'?2:map==='hotpot'?3:0;
 const bay=map==='classroom'?'poster':'standard';
 const panes=openings.filter(o=>o.facade===facade&&(!o.bay||o.bay===bay));
 function sideWall(x,lo,hi,windows,doors=[],wallTop=high){
  let edge=lo;
  const spans=[...windows,...doors.map(door=>({...door,door:true}))].sort((a,b)=>a.minZ-b.minZ);
  for(const span of spans){
   box(paint.wall,x,wallTop/2,(edge+span.minZ)/2,.20,wallTop,span.minZ-edge);
   const z=(span.minZ+span.maxZ)/2,width=span.maxZ-span.minZ;
   if(span.door){
    if(span.id==='front')box(paint.wall,...DOOR_INFILL.center,...DOOR_INFILL.size);
    else box(paint.glass,x,3.65,z,.04,1.10,width);
    box(paint.wall,x,(wallTop+4.24)/2,z,.20,wallTop-4.24,width);
   }else{
    box(paint.wall,x,span.bottom/2,z,.20,span.bottom,width);
    box(paint.wall,x,(wallTop+span.top)/2,z,.20,wallTop-span.top,width);
    const height=span.top-span.bottom,y=(span.top+span.bottom)/2;
    box(paint.glass,x,y,z,.026,height,width);
    for(const zz of [span.minZ,z,span.maxZ])box(paint.frame,x,y,zz,.14,height,.072);
    for(const yy of [span.bottom,span.transom,span.top])box(paint.frame,x,yy,z,.15,.075,width);
    box(paint.sill,x,span.bottom-.046,z,.33,.066,width+.08);
   }
   edge=span.maxZ;
  }
  box(paint.wall,x,wallTop/2,(edge+hi)/2,.20,wallTop,hi-edge);
 }
 if(ground){
  if(map==='dorm-foundation'){
   for(const b of DORM_CEILINGS)box(paint.wall,(b.minX+b.maxX)/2,high/2,(b.minZ+b.maxZ)/2,b.maxX-b.minX,high,b.maxZ-b.minZ);
  }else{
   const bays=panes.filter(o=>o.side===-1).map(o=>({...o,bottom:1.4,top:4.48,transom:3.76}));
   sideWall(c.minX-.10,c.minZ-.20,c.maxZ+.20,bays);
   sideWall(c.maxX+.10,c.minZ-.20,c.maxZ+.20,[]);
   for(const z of [c.minZ-.10,c.maxZ+.10])box(paint.wall,mx,high/2,z,w,high,.20);
  }
  for(const rect of [hall,office,LIFT]){
   box(paint.wall,(rect.minX+rect.maxX)/2,rise/2,(rect.minZ+rect.maxZ)/2,rect.maxX-rect.minX+.18,rise,rect.maxZ-rect.minZ+.18);
  }
 }else if(map==='dorm'){
  for(const b of [...DORM_CEILINGS,...DORM_SHELL_SOLIDS]){
   if(!b.id.endsWith('-end')){volume(paint.wall,b);continue;}
   const center=(b.minZ+b.maxZ)/2,window={minZ:center-1.69,maxZ:center+1.69,bottom:.93,top:3.05,transom:1.99};
   sideWall((b.minX+b.maxX)/2,b.minZ,b.maxZ,[window],[],DORM_ROOM_BOUNDS.height);
  }
  // The west windows face the track. Continue the floor slab between the
  // bedroom volumes without laying a balcony in front of the glazing.
  parts=frameParts;
  box(paint.sill,mx,-.16,mz,w+.24,.09,length+.20);
  for(const b of DORM_CEILINGS){
   const h=rise-b.maxY;
   box(paint.wall,(b.minX+b.maxX)/2,b.maxY+h/2,(b.minZ+b.maxZ)/2,b.maxX-b.minX,h,b.maxZ-b.minZ);
  }
  parts=surfaceParts;
  for(const b of DORM_CEILINGS)box(paint.floor,(b.minX+b.maxX)/2,-.09,(b.minZ+b.maxZ)/2,b.maxX-b.minX,.18,b.maxZ-b.minZ);
 }else{
  box(paint.floor,mx,-.11,mz,w+.20,.22,length+.20);
  box(paint.sill,mx,high+.10,mz,w+.30,.20,length+.32);
  for(const z of [c.minZ-.10,c.maxZ+.10])box(paint.wall,mx,high/2,z,w,high,.20);
  sideWall(c.minX-.10,c.minZ-.20,c.maxZ+.20,panes.filter(o=>o.side===-1));
  sideWall(c.maxX+.10,c.minZ-.20,DOORS[1].maxZ,panes.filter(o=>o.side===1),DOORS);
  box(paint.wall,...CORRIDOR_RETURN.center,...CORRIDOR_RETURN.size);
 }
 if(!ground&&map!=='dorm'){
  parts=frameParts;
  box(paint.sill,mx,(rise+high)/2,mz,w+.29,rise-high,length+.31);
 }
 // The hall, office and lift shell follow their classroom to the same plot.
 if(!ground){
 parts=surfaceParts;
 const hallW=hall.maxX-hall.minX,hallL=hall.maxZ-hall.minZ,hallX=(hall.maxX+hall.minX)/2,hallZ=(hall.maxZ+hall.minZ)/2;
 box(paint.floor,hallX,-.11,hallZ,hallW+.25,.22,hallL+.20);
 box(paint.sill,hallX,CEILING_HEIGHT+.07,hallZ,hallW+.24,.14,hallL+.16);
 sideWall(hall.maxX+.10,hall.minZ-.20,hall.maxZ+.20,openings.filter(o=>o.side===2),[],CEILING_HEIGHT);
 for(const [lo,hi] of [[hall.minZ-.10,c.minZ-.20],[c.maxZ+.20,hall.maxZ+.10]]){
  box(paint.wall,hall.minX-.10,CEILING_HEIGHT/2,(lo+hi)/2,.20,CEILING_HEIGHT,hi-lo);
 }
 const hallGap=rise-CEILING_HEIGHT;
 parts=frameParts;
 box(paint.sill,hallX,CEILING_HEIGHT+hallGap/2,hallZ,hallW+.25,hallGap,hallL+.21);
 parts=surfaceParts;
 for(const [lo,hi] of [[hall.minX,LIFT.minX],[LIFT.maxX,hall.maxX]])box(paint.wall,(lo+hi)/2,CEILING_HEIGHT/2,hall.maxZ+.10,hi-lo,CEILING_HEIGHT,.20);
 for(const b of [office,LIFT]){
  const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2,w=b.maxX-b.minX,d=b.maxZ-b.minZ;
  box(paint.floor,x,-.11,z,w+.20,.22,d+.20);box(paint.sill,x,CEILING_HEIGHT+.06,z,w+.20,.12,d+.20);
  for(const xx of [b.minX-.09,b.maxX+.09])box(paint.wall,xx,CEILING_HEIGHT/2,z,.18,CEILING_HEIGHT,d+.16);
  const end=b===office?b.minZ:b.maxZ;box(paint.wall,x,CEILING_HEIGHT/2,end,w,CEILING_HEIGHT,.18);
  if(b===office)box(paint.wall,(hall.maxX+b.maxX)/2,CEILING_HEIGHT/2,b.maxZ,b.maxX-hall.maxX,CEILING_HEIGHT,.19);
  parts=frameParts;
  box(paint.sill,x,CEILING_HEIGHT+hallGap/2,z,w+.23,hallGap,d+.22);parts=surfaceParts;
 }

 }
 const structure=new T.Group();structure.name='campus-structure-'+map;
 for(const [target,collection] of [[group,surfaceParts],[structure,frameParts]])for(const [material,geometries] of collection){
  const g=mergeGeometries(geometries);own(g);
  for(const piece of geometries)piece.dispose();
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;target.add(mesh);
 }
 return {envelope:group,structure};
}

export function createCampusWorld({scene,campus,room,variants,mat,surfaces,assets,bakeStatic}){
 const root=new T.Group();root.name='shared-school-campus';scene.add(root);
 const levels=new Map(),envelopes=new Map(),plinths=new Map();
 const paint={wall:mat('#e1d9c4',{map:surfaces?.wall,roughness:.91}),frame:mat('#526b64',{roughness:.64}),
  sill:mat('#bcc2b7',{roughness:.78}),floor:mat('#a5a498',{map:surfaces?.dayTerrazzo,roughness:.86}),
  glass:mat('#597d84',{roughness:.34,metalness:.16})};
 const teaching=new T.Group();teaching.name='teaching-building';root.add(teaching);
 const foundation=new T.Group();foundation.name='teaching-building-grounds';teaching.add(foundation);
 const base=storeyShell('foundation',campus.openings,paint,g=>assets.add(g)).envelope;
 for(const [i,id] of BUILDING_FLOORS.entries()){
  const [x,,z]=CAMPUS_SITES[id];
  let plinth=i===0?base:base.clone();
  if(id==='dorm')plinth=storeyShell('dorm-foundation',campus.openings,paint,g=>assets.add(g)).envelope;
  plinth.position.set(x,0,z);foundation.add(plinth);plinths.set(id,plinth);
 }
 bakeStatic(campus.grounds);foundation.add(campus.grounds,campus.windowField);
 for(const map of OPEN_CAMPUS_MAPS){
  const level=new T.Group();level.name='campus-site-'+map;level.position.fromArray(CAMPUS_SITES[map]);
  if(BUILDING_FLOORS.includes(map)){
   teaching.add(level);
   const {envelope,structure}=storeyShell(map,campus.openings,paint,g=>assets.add(g));
   envelope.visible=false;level.add(envelope,structure);envelopes.set(map,envelope);
  }else root.add(level);
  levels.set(map,level);
 }
 for(const [key,detail] of Object.entries(variants.floorRoots))levels.get(key)?.add(detail);
 levels.get('computer').add(variants.group);
 const current=new T.Group();current.name='occupied-floor-interior';
 current.add(room,campus.enclosure,campus.tiered,...campus.facades,variants.upper.root);
 // Keep local physics coordinates as the player changes sites. Only the
 // occupied building (including its base) participates in rendering and shadows.
 function enter(map){
  const level=levels.get(map);if(!level)return;
  level.add(current);root.position.copy(level.position).negate();
  teaching.visible=BUILDING_FLOORS.includes(map);
  for(const [id,site] of levels)site.visible=id===map;
  for(const [id,plinth] of plinths)plinth.visible=id===map;
  root.updateMatrixWorld(true);
 }
 enter('classroom');
 return {root,teaching,foundation,levels,envelopes,plinths,enter,reset(){enter('classroom');}};
}
