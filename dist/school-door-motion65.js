import {separation,contactClear,pushOutside,crawlProbes} from './body-contacts432.js?v=campus-432&rev=432';
// Shared door poses: 0 = shut, 1 = open. School doors are independent of the lift.
export const SCHOOL_DOOR_IDS=Object.freeze(['rear','front','office']);
// The office and bell animations are driven by the round, never a player's key.
export function canOpenSchoolDoor(stage,state,id,close=false){
 return (stage==='seating'||stage==='class') && (id==='front'||id==='rear') && close===false && state[id+'DoorClosed']===true;
}
const clamp=n=>Math.max(0,Math.min(1,Number(n)||0));
export function createSchoolDoorMotion(closed={}){return Object.fromEntries(SCHOOL_DOOR_IDS.map(id=>[id,{amount:closed[id]?0:1,target:closed[id]?0:1}]));}
export function schoolDoorSnapshot(motion){return Object.fromEntries(SCHOOL_DOOR_IDS.map(id=>[id,{amount:motion[id].amount,target:motion[id].target,blocked:!!motion[id].blocked}]));}
export function setSchoolDoorTargets(motion,closed){for(const id of SCHOOL_DOOR_IDS)if(typeof closed[id]==='boolean')motion[id].target=closed[id]?0:1;return motion;}
export function copySchoolDoorMotion(motion,snapshot){for(const id of SCHOOL_DOOR_IDS){if(!snapshot?.[id])continue;motion[id].amount=clamp(snapshot[id].amount);motion[id].target=clamp(snapshot[id].target);motion[id].blocked=!!snapshot[id].blocked;}return motion;}
export function schoolDoorLeaves(id,amount,geometry){
 const angle=clamp(amount)*Math.PI/2,s=Math.sin(angle),c=Math.cos(angle),leaves=[];
 if(id==='office'){
  const {doorMinX,doorMaxX,doorZ,opensZ}=geometry.office;
  const span=(doorMaxX-doorMinX)/2;
  for(const [i,x] of [doorMinX,doorMaxX].entries())leaves.push({x,z:doorZ,dx:(i===0?1:-1)*span*c,dz:opensZ*span*s,thickness:.09});
 }
 else{const d=geometry.doors.find(d=>d.id===id);if(!d)return[];leaves.push({x:7.30,z:d.maxZ,dx:(d.maxZ-d.minZ)*s,dz:-(d.maxZ-d.minZ)*c,thickness:.085});}
 return leaves;
}
export function schoolDoorSegments(id,amount,geometry){
 const angle=clamp(amount)*Math.PI/2,s=Math.sin(angle),c=Math.cos(angle);
 const leaves=schoolDoorLeaves(id,amount,geometry);
 // Short conservative boxes follow the rotating panel; a single whole-leaf
 // bounding box would block the empty triangle beside a half-open door.
 return leaves.flatMap(leaf=>Array.from({length:8},(_,i)=>{const a=i/8,b=(i+1)/8,x0=leaf.x+leaf.dx*a,x1=leaf.x+leaf.dx*b,z0=leaf.z+leaf.dz*a,z1=leaf.z+leaf.dz*b,tx=Math.abs(c)*leaf.thickness,tz=Math.abs(s)*leaf.thickness;const xPad=id==='office'?tz:tx,zPad=id==='office'?tx:tz;return{minX:Math.min(x0,x1)-xPad,maxX:Math.max(x0,x1)+xPad,minZ:Math.min(z0,z1)-zPad,maxZ:Math.max(z0,z1)+zPad,minY:0,maxY:3.02,doorId:id};}));
}
function intersectsActor(box,actor){if(!actor||actor.visible===false||!Number.isFinite(actor.x)||!Number.isFinite(actor.z))return false;const x=Math.max(box.minX,Math.min(box.maxX,actor.x)),z=Math.max(box.minZ,Math.min(box.maxZ,actor.z));return Math.hypot(actor.x-x,actor.z-z)<(actor.radius??.20)+.015;}
export function schoolDoorMotionBlocked(id,from,to,actors,geometry){
 const old=schoolDoorSegments(id,from,geometry),next=schoolDoorSegments(id,to,geometry);
 return next.some((b,i)=>{const a=old[i],swept={minX:Math.min(a.minX,b.minX),maxX:Math.max(a.maxX,b.maxX),minZ:Math.min(a.minZ,b.minZ),maxZ:Math.max(a.maxZ,b.maxZ)};return actors.some(actor=>intersectsActor(swept,actor));});
}
// Limit the tip travel even on a long frame. Move all contacts of a
// substep together, or leave the door and everyone at the last safe pose.
function safeAmount(panels,id,from,to,actors,canPush){
 // A prone body can extend past both sides of its centre. Stop the
 // leaf at the first head, shoulder or foot contact until it moves away.
 const bodies=[];
 for(const actor of actors){
  if(!actor||actor.visible===false||actor.busDeck===1||!Number.isFinite(actor.x)||!Number.isFinite(actor.z))continue;
  bodies.push(actor);
  const probes=crawlProbes(actor,0,0);
  if(probes)for(const p of probes)bodies.push({x:actor.x+p.dx,z:actor.z+p.dz,radius:p.r,crouched:true});
 }
 if(!bodies.length)return to;
 const steps=Math.ceil(Math.abs(to-from)*48);
 let old=panels(id,from),last=from;
 for(let i=1;i<=steps;i++){
  const amount=i===steps?to:from+(to-from)*i/steps,next=panels(id,amount);
  let pushes;
  for(let j=0;j<next.length;j++){
   const box=next[j];
   for(const actor of bodies){
    const {x,z}=actor,r=actor.radius??.18;
    if(Math.abs(x-box.x)>box.boundX+r||Math.abs(z-box.z)>box.boundZ+r)continue;
    const gap=separation(box,x,z);
    if(gap>=r-1e-8)continue;
    const before=separation(old[j],x,z);
    if(gap>=before-1e-8)continue;
    if(!canPush||before<r-1e-8||actor.crouched||actor.seated||actor.lying||actor.caught||actor.mapActivity)return last;
    const dest=pushOutside(box,x,z,r);
    if(!dest||!contactClear(next,dest.x,dest.z,r)||!canPush(actor,dest,r))return last;
    (pushes??=new Map()).set(actor,dest);
   }
  }
  if(pushes)for(const [actor,point] of pushes)Object.assign(actor,point);
  old=next;last=amount;
 }
 return to;
}
export function advanceSchoolDoors(motion,dt,actors=[],panels,canPush){
 if(!Number.isFinite(dt)||dt<=0)return false;let changed=false;
 for(const id of SCHOOL_DOOR_IDS){const door=motion[id];if(door.amount===door.target)continue;const next=door.target+(door.amount-door.target)*Math.exp(-8*dt),amount=Math.abs(next-door.target)<.0001?door.target:next;
  const safe=actors.length&&typeof panels==='function'?safeAmount(panels,id,door.amount,amount,actors,canPush):amount;
  door.blocked=safe!==amount;
  if(safe!==door.amount){door.amount=safe;changed=true;}
 }
 return changed;
}
