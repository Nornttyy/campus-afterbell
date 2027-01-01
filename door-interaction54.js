import {dormDoorSegments} from './dorm-layout70.js?v=campus-299&rev=454';
import {DOORS,OFFICE} from './classroom-layout.js?v=campus-334&rev=454';
import {schoolDoorSegments,schoolDoorMotionBlocked,SCHOOL_DOOR_IDS} from './school-door-motion65.js?v=campus-92&rev=454';
// During a hold, the panel swings away from the original pick ray.
// Accept either the resting panel or the moving panel, never the entire arc.
export function reachesSchoolDoor(player,layout,id='rear',swing=layout.doorSwing?.[id],eyeY){
 if(!SCHOOL_DOOR_IDS.includes(id))return false;
 const amount=layout.doorMotion?.[id]?.amount??(id==='office'?layout.officeLocked?0:1:layout[id+'DoorClosed']?0:1);
 const hit=t=>aimsAtLeaf(player,schoolDoorSegments(id,t,{doors:DOORS,office:OFFICE}),1.9,eyeY);
 return hit(amount)||(swing!=null&&hit(swing));
}
export function reachesDormDoor(player,id,amount,swing,eyeY){
 if(amount!==0&&amount!==1)return false;
 const hit=t=>aimsAtLeaf(player,dormDoorSegments(id,t),2.4,eyeY);
 return hit(amount)||(swing!=null&&hit(swing));
}
export function heldDoorTarget(state,eyeY){
 const use=state.interaction,id=use?.doorId,swing=state.doorSwing?.[id];
 if(swing==null||!use?.kind)return null;
 if(use.kind==='dorm-door'&&reachesDormDoor(state.player,id,state.dormDoors[id],swing,eyeY))
  return {kind:use.kind,id,open:use.closed};
 if(use.kind==='rear-door'&&reachesSchoolDoor(state.player,state,id,swing,eyeY))
  return {kind:use.kind,id,doorId:id,closed:!use.closed};
 return null;
}
function aimsAtLeaf(player,leaves,range,eyeY){
 return leaves.some(leaf=>{
  let lo=0,hi=1;
  for(const [axis,direction]of [['X',Math.sin(player.yaw)*range],['Z',Math.cos(player.yaw)*range]]){
   const origin=player[axis.toLowerCase()],min=leaf['min'+axis]-.10,max=leaf['max'+axis]+.10;
   if(Math.abs(direction)<1e-8){if(origin<min||origin>max)return false;continue;}
   let a=(min-origin)/direction,b=(max-origin)/direction;if(a>b)[a,b]=[b,a];lo=Math.max(lo,a);hi=Math.min(hi,b);if(lo>hi)return false;
  }
  if(eyeY!=null){
   const dy=-Math.tan(player.pitch||0)*range,y0=eyeY+lo*dy,y1=eyeY+hi*dy;
   if(Math.max(y0,y1)<leaf.minY-.04||Math.min(y0,y1)>leaf.maxY+.04)return false;
  }
  return hi>=0&&lo<=1;
 });
}
export const reachesRearDoor=(player,layout)=>reachesSchoolDoor(player,layout,'rear');
export function schoolDoorSweepBlocked(id,actors){
 if(id==='rear')return rearDoorSweepBlocked(actors);
 if(!SCHOOL_DOOR_IDS.includes(id))return true;
 for(let i=0;i<24;i++)if(schoolDoorMotionBlocked(id,i/24,(i+1)/24,actors,{doors:DOORS,office:OFFICE}))return true;
 return false;
}
// The rear leaf pivots from +X (open) to -Z (closed). Check the entire
// quarter-disc swept by the leaf, not only its final thin collision box.
export function rearDoorSweepBlocked(actors){
 const door=DOORS.find(d=>d.id==='rear'),length=door.maxZ-door.minZ;
 return actors.some(actor=>{
  if(!actor||actor.visible===false||!Number.isFinite(actor.x)||!Number.isFinite(actor.z))return false;
  const x=actor.x-7.30,z=door.maxZ-actor.z;
  let nx=Math.max(0,x),nz=Math.max(0,z);const distance=Math.hypot(nx,nz);
  if(distance>length){nx*=length/distance;nz*=length/distance;}
  // Body radius plus the leaf's half thickness, with a small clearance.
  return Math.hypot(x-nx,z-nz)<.35;
 });
}
