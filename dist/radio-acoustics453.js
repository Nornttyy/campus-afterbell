import {radioAnchor} from './campus-radio93.js?v=campus-337&rev=456';
import {actorEyePosition,ceilingVolumes,createLayoutContext,DOORS,LIFT,mapKind,OFFICE,segmentBox} from './classroom-layout.js?v=campus-334&rev=456';
import {schoolDoorSegments} from './school-door-motion65.js?v=campus-92&rev=456';
import {DORM_ROOMS,dormDoorSegments} from './dorm-layout70.js?v=campus-299&rev=454';
import {BUS,BUS_DECK_SLABS,BUS_RESTROOM,BUS_WALLS,busDoorState,coachDoorVolumes} from './bus-layout86.js?v=campus-299&rev=454';
import {stallDoor,stallDoorHeight,toiletDoorPose,toiletPlanForSeats} from './toilet-layout70.js?v=campus-299&rev=452';

// radioAnchor is the interaction target. Listen at the horn throat / the
// cabinet cone instead, clear of their wall brackets, independent of the beat.
export function radioEmitter(map,corner){
 const a=radioAnchor(map,corner),field=map==='playground';
 const offset=field ? .325-.105 : .187*1.30;
 const x=a.x+offset*Math.sin(a.yaw),z=a.z+offset*Math.cos(a.yaw);
 let y=field?a.poleHeight-.06:a.y+.014*1.30-(map==='bus' ? .108 : 0);
 // The changing room has a dropped ceiling across the upper cone. Use
 // its exposed lower edge so the fixture does not occlude itself.
 if(map==='pool')for(const c of ceilingVolumes(map)){
  if(x>=c.minX&&x<=c.maxX&&z>=c.minZ&&z<=c.maxZ)y=Math.min(y,c.minY-.04);
 }
 return {x,y,z};
}

const school={doors:DOORS,office:OFFICE};
function schoolLeaf(id,x,z){
 return {x,z,y:1.6,axis:id==='office'?'z':'x',
  read:s=>s.doorSwing?.[id]??s.doorMotion?.[id]?.amount??
    ((s[id+'DoorClosed']??(id==='office'&&s.officeLocked))?0:1),
  boxes:amount=>schoolDoorSegments(id,amount,school)};
}

// Keep just the building shell, not chairs, actors, signs, smoke or the
// camera's visibility test. A trace through a closed window hits its wall.
function acousticRoom(map,seats){
 const bus=map==='bus',dorm=map==='dorm';
 const portals=[],moving=[];
 let fixed;
 if(bus){
  fixed=BUS_WALLS.filter(w=>!w.id.includes('rail')).concat(BUS_DECK_SLABS);
  moving.push({read:busDoorState,boxes:(_,s)=>coachDoorVolumes(s)});
 }else{
  // Extract the immutable part once per floor plan. Collision can omit a
  // swinging door, so the audible leaves follow the visible pose separately.
  const layout=createLayoutContext(seats,{map});
  fixed=layout.wallVolumes.filter(w=>!w.doorId).concat(ceilingVolumes(map));
  if(map==='toilet'||map==='hotpot'){
   fixed.push(...layout.walls.filter(w=>/^(hotpot-screen|toilet-(left|right|rear|pier))-/.test(w.id)));
  }
  if(dorm){
   for(const {id,x,z} of DORM_ROOMS)portals.push({x,z,y:1.6,axis:'x',
    read:s=>s.doorSwing?.[id]??s.dormDoors?.[id]??1,boxes:amount=>dormDoorSegments(id,amount)});
  }else{
   for(const d of DOORS)portals.push(schoolLeaf(d.id,7.30,d.center));
  }
  portals.push(schoolLeaf('office',OFFICE.doorX,OFFICE.doorZ));
  moving.push(...portals);
 }
 const lift=bus?BUS.lift:LIFT;
 moving.push({read:s=>s.elevator?.leafClosed??s.elevator?.doorClosed??false,
  boxes:closed=>closed?[{minX:lift.minX,maxX:lift.maxX,minY:0,maxY:3.12,minZ:lift.minZ-.20,maxZ:lift.minZ}]:[]});
 // Use the current hinge angle including mid-swing, not the target latch.
 const stalls=bus?BUS_RESTROOM.stalls:map==='toilet'?toiletPlanForSeats(seats).stalls:[];
 for(const stall of stalls){
  const d=stallDoor(stall),minY=d.bottom+(bus?BUS.low:0);
  moving.push({read:s=>s.toiletDoors?.[stall.id]??0,boxes:amount=>{
   const {x,z,angle}=toiletDoorPose(stall,amount);
   const dx=Math.cos(angle)*d.width/8,dz=-Math.sin(angle)*d.width/8;
   const rx=(Math.abs(dx)+d.depth)/2,rz=(Math.abs(dz)+d.depth)/2;
   return Array.from({length:8},(_,i)=>{
    const cx=x+(i+.5)*dx,cz=z+(i+.5)*dz;
    return {minX:cx-rx,maxX:cx+rx,minZ:cz-rz,maxZ:cz+rz,minY,maxY:minY+stallDoorHeight(stall)};
   });
  }});
 }
 let walls=fixed;
 function sync(state){
  let changed=false;
  for(const part of moving){
   const value=part.read(state);
   if(value===part.value)continue;
   part.value=value;part.solids=part.boxes(value,state);changed=true;
  }
  if(changed)walls=fixed.concat(...moving.map(part=>part.solids));
  return changed;
 }
 function crossings(a,b,skip){
  const left=Math.min(a.x,b.x),right=Math.max(a.x,b.x),top=Math.max(a.y,b.y),bottom=Math.min(a.y,b.y);
  const near=Math.min(a.z,b.z),far=Math.max(a.z,b.z);
  let first=Infinity,last=-Infinity;
  for(const w of walls){
   if(w.minX>right||w.maxX<left||w.minZ>far||w.maxZ<near||w.minY>top||w.maxY<bottom)continue;
   if(skip?.includes(w))continue;
   const t=segmentBox(a,b,w);
   if(t===null)continue;
   first=Math.min(first,t);last=Math.max(last,t);
  }
  if(first===Infinity)return 0;
  // A door is many collision boxes. Count nearby hits only once.
  return (last-first)*Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>.75?2:1;
 }
 function obstruction(from,ear){
  // A narrow fan softens the edge of a jamb. It is independent of look yaw.
  const dx=ear.x-from.x,dz=ear.z-from.z,scale=.14/Math.max(.5,Math.hypot(dx,dz));
  const side=k=>crossings(from,{x:ear.x+k*dz*scale,y:ear.y,z:ear.z-k*dx*scale});
  let amount=(2*crossings(from,ear)+side(-1)+side(1))*.25;
  // Sound can also bend through a partly open doorway beside the listener.
  // Trace both legs past this aperture, ignoring only its own moving leaf.
  for(const door of portals){
   const {axis,value}=door;
   if(!value||(from[axis]-door[axis])*(ear[axis]-door[axis])>=0)continue;
   const distance=Math.hypot(ear.x-door.x,ear.z-door.z);
   if(distance>=3.6)continue;
   if(amount&&!crossings(from,door,door.solids)&&!crossings(door,ear,door.solids)){
    amount=Math.min(amount,1-.68*value*(1-distance/3.6));
   }
   // A sliver of direct sight through an opening is not a full open door.
   if(value<1){
    const t=(door[axis]-from[axis])/(ear[axis]-from[axis]);
    const offset=axis==='x'?from.z+t*dz-door.z:from.x+t*dx-door.x;
    if(Math.abs(offset)<(axis==='x' ? .8:(OFFICE.doorMaxX-OFFICE.doorMinX)/2)){
     amount=Math.max(amount,.85*(1-value));
    }
   }
  }
  return amount;
 }
 return {sync,obstruction};
}

const neutral=Object.freeze({gain:1,cutoff:5200});
export function createRadioAcoustics(){
 let room,map,pattern,source,corner,last,mix;
 return state=>{
  const p=state.player;
  if(!Number.isFinite(p?.x)||!Number.isFinite(p?.z))return neutral;
  const kind=mapKind(state.map),plan=state.seats?.[0]?.pattern??state.layoutPattern;
  if(kind!==map||plan!==pattern){
   map=kind;pattern=plan;
   room=acousticRoom(map,state.seats??[]);
   source=null;
  }
  if(!source||corner!==state.radioCorner){
   corner=state.radioCorner;source=radioEmitter(map,corner);last=null;
  }
  const ear=actorEyePosition(p,map);
  // Held students can be above their own floor or on the other coach deck.
  if(p.captivity==='carried'&&Number.isFinite(p.supportHeight)&&Number.isFinite(p.eyeHeight)){
   ear.y=p.supportHeight+p.eyeHeight;
  }
  if(!Number.isFinite(ear.y))return neutral;
  if(!room.sync(state)&&last&&ear.x===last.x&&ear.y===last.y&&ear.z===last.z)return mix;
  last=ear;
  const distance=Math.hypot(source.x-ear.x,source.y-ear.y,source.z-ear.z);
  // A larger throw outdoors keeps the march audible at the far bend. The
  // near end never exceeds the existing per-track PA level.
  const reach=map==='playground'?13:5;
  const walls=room.obstruction(source,ear),first=Math.min(1,walls),extra=walls-first;
  const gain=(.40**first)*(.56**extra)/Math.hypot(1,distance/reach);
  const cutoff=5200*(.18**first)*(.62**extra);
  return mix={gain,cutoff};
 };
}
