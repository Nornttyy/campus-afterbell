import {DOOR_HOLD_SECONDS} from './school-door-motion65.js?v=campus-92&rev=458';
import {dormSwitch,DORM_SWITCHES,switchLabel,facesSwitch,pressDormSwitch,SWITCH_TIME} from './dorm-switch439.js?v=campus-439&rev=458';
import {actorEyePosition,actorBodyVolume,segmentBox,walkableFootprint,DOORS,teachingRoomHeight,floorHeight} from './classroom-layout.js?v=campus-334&rev=458';
import {projectileVolumes} from './smoke-physics.js?v=campus-334&rev=458';
import {toiletPlanForSeats,stallDoor,toiletDoorPose} from './toilet-layout70.js?v=campus-299&rev=452';
import {dormDoorPose,DORM_ROOMS} from './dorm-layout70.js?v=campus-299&rev=458';
import {BUS_RESTROOM,BUS} from './bus-layout86.js?v=campus-299&rev=454';
import {INTERACTION_SECONDS} from './item-rules50.js?v=campus-117';
import {radioAnchor} from './campus-radio93.js?v=campus-337&rev=458';
import {DRONE_REACH,EFFECT_TIME} from './supply-list439.js?v=campus-439&rev=454';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const inside=(box,p)=>p.x>box.minX&&p.x<box.maxX&&p.z>box.minZ&&p.z<box.maxZ;
function clear(r,p){
  const map=r.map,deck=map==='bus'&&p.y>=BUS.high?1:0;
  if(!walkableFootprint(p.x,p.z,.09,r.layout))return false;
  const ceiling=map==='playground'?7.8:map==='bus'?BUS.high+2.48:teachingRoomHeight(map);
  if(p.y>ceiling-.15||p.y<floorHeight(p.x,p.z,map,deck,r.layout)+.12)return false;
  return !projectileVolumes(map,r.layout).some(b=>p.x>b.minX-.13&&p.x<b.maxX+.13&&
    p.z>b.minZ-.13&&p.z<b.maxZ+.13&&p.y>b.minY-.088&&p.y<b.maxY+.088);
}
function spawnPoint(r,p){
  if(p._piloting||p._clampedBy!=null||p.id<0||p.captivity!=='free'||p._shadow||p.mapActivity)return null;
  const eye=actorEyePosition(p,r.map);
  for(const up of [.25,.08,0]){
    const point={...eye,y:eye.y+up};
    if(!clear(r,point))continue;
    const dir={x:Math.sin(p.yaw||0),z:Math.cos(p.yaw||0)};
    // Never jump across a wall (particularly when standing at a closed door).
    for(let n=0;n<7;n++){
      const next={...point,x:point.x+dir.x*.067,z:point.z+dir.z*.067};
      if(!clear(r,next))break;
      Object.assign(point,next);
    }
    return point;
  }
  return null;
}
export function canLaunch(r,p){return Boolean(spawnPoint(r,p));}
export function launchDrone(r,p){
  const start=spawnPoint(r,p);if(!start)return false;
  const d={...start,id:++r._supplySeq,owner:p.id,until:r.elapsed+EFFECT_TIME.drone,
    yaw:p.yaw||0,pitch:clamp(p.pitch||0,-.6,.6),dx:0,dz:0,lift:0,
    vx:0,vy:0,vz:0,bodyYaw:p.yaw||0,lean:0,bank:0,task:null,progress:0};
  p._piloting=true;p._drawerOpen=false;
  if(r.player===p){r._movement={x:0,z:0};r.setRescue(null);}
  r.flights.set(p.id,d);
  r._events.push({type:'drone-launched',studentId:p.id,...start});
  return true;
}
export function stopDrone(r,p){
  if(!p?._piloting)return false;
  delete p._piloting;r.flights.delete(p.id);
  if(r.player===p)r._movement={x:0,z:0};
  r._events.push({type:'drone-landed',recipientId:p.id,studentId:p.id});
  return true;
}
export function steerDrone(r,p,kind,a,b){
  const d=r.flights.get(p.id);
  if(!d||!r._inputAllowed()||r.stage!=='class'||!Number.isFinite(a)||!Number.isFinite(b))return false;
  if(kind==='look'){
    d.yaw=Math.atan2(Math.sin(a),Math.cos(a));d.pitch=clamp(b,-1.32,1.32);
  }else{
    const n=Math.max(1,Math.hypot(a,b));d.dx=a/n;d.dz=b/n;
  }
  return true;
}
function objective(r,d){
  let best=null,priority=Infinity;
  const cp=Math.cos(d.pitch),fx=Math.sin(d.yaw)*cp,fy=-Math.sin(d.pitch),fz=Math.cos(d.yaw)*cp;
  function consider(type,id,p,label,skip=null,close=null){
    const len=distance(d,p);
    if(!Number.isFinite(len)||len>DRONE_REACH)return;
    const dot=((p.x-d.x)*fx+(p.y-d.y)*fy+(p.z-d.z)*fz)/Math.max(.01,len);
    if(dot<.12&&len>.54)return;
    const score=len*.38-dot-(type==='rescue'?.78:0);
    if(score>=priority)return;
    for(const box of projectileVolumes(r.map,r.layout)){
      if(skip?.(box))continue;
      const t=segmentBox(d,p,box);
      if(t!=null&&t*len<len-.16)return;
    }
    priority=score;best={type,id,label};
    if(close!==null)best.close=close;
  }
  // A moving handle can be followed in flight. During the same hold the
  // original aim point stays valid too, just like the player's pick ray.
  function angles(id,rest){
    const swing=r._doorSwings?.get(id)?.amount;
    if(swing==null)return [rest];
    return d.task?.id===id?[swing,rest]:[swing];
  }
  for(const s of r.students){
    if(s.captivity!=='bound'||s.visible===false||!r._team.has(s.id))continue;
    const box=actorBodyVolume(s,r.map);
    consider('rescue',s.id,{x:s.x,y:clamp(d.y,box.minY+.33,box.maxY-.13),z:s.z},'解救同学');
  }
  if(r.map!=='bus'&&r.map!=='dorm'){
    for(const door of DOORS){
      const node=r.layout.doorMotion?.[door.id];
      if(!node||Math.abs(node.target-node.amount)>.001)continue;
      // The handle turns with the leaf. Ignore only this leaf in the
      // visibility ray. A wall between the drone and the handle still wins.
      for(const amount of angles(door.id,node.amount)){
        const angle=amount*Math.PI/2,radius=door.maxZ-door.minZ-.23;
        const point={x:7.30+radius*Math.sin(angle),y:1.22,z:door.maxZ-radius*Math.cos(angle)};
        consider('door',door.id,point,node.target?'关门':'开门',b=>b.doorId===door.id,!!node.target);
      }
    }
  }
  if(r.map==='toilet'||r.map==='bus'){
    const stalls=r.map==='bus'?BUS_RESTROOM.stalls:toiletPlanForSeats(r.seats).stalls;
    for(const stall of stalls){
      const id=stall.id,pose=toiletDoorPose(stall,r.toiletDoors[id]),handle=stallDoor(stall).handleX;
      const point={x:pose.x+Math.cos(pose.angle)*handle,y:1.05+(r.seats[id]?.supportHeight||0),z:pose.z-Math.sin(pose.angle)*handle};
      consider('stall',id,point,r._toiletDoorTargets[id]?'关闭隔间':'打开隔间',b=>String(b.id||'').startsWith('toilet-door-'+id+'-'));
    }
  }
  if(r.map==='dorm')for(const pt of DORM_SWITCHES){
    if(facesSwitch(d,pt))consider('light',pt.id,pt,switchLabel(r.dormLights,pt));
  }
  if(r.map==='dorm')for(const room of DORM_ROOMS){
    for(const amount of angles(room.id,r.dormDoors[room.id])){
      const pose=dormDoorPose(room.id,amount);
      if(pose)consider('dorm',room.id,{y:1.1,...pose.handle},r._dormDoorTargets[room.id]?'关宿舍门':'开宿舍门',b=>String(b.id||'').startsWith('dorm-room-door-'+room.id+'-'),!!r._dormDoorTargets[room.id]);
    }
  }
  if(r.map==='playground'||r.map==='bus'){
    const point=radioAnchor(r.map,r.radioCorner);
    consider('radio',0,point,r.radio?'切换广播':'打开广播',b=>inside(b,point));
  }
  return best;
}
export function droneInput(r,p,op){
  const d=r.flights.get(p.id);
  if(!d||!r._inputAllowed()||r.stage!=='class')return false;
  if(op==='exit')return stopDrone(r,p);
  if(op==='up'||op==='down'||op==='level'){
    d.lift=op==='up'?1:op==='down'?-1:0;return true;
  }
  if(op==='cancel'){d.task=null;d.progress=0;return true;}
  if((op!=='use'&&op!=='close')||d.task!=null)return false;
  const target=objective(r,d);
  if(!target)return false;
  const {type,id}=target;
  if(target.close!=null){
    if(target.close!==(op==='close'))return false;
    d.task=target;d.progress=0;return true;
  }
  if(op==='close')return false;
  if(type==='rescue'||type==='light'){
    d.task=id;d.progress=0;
    if(type==='light')d.wasOn=!!(r.dormLights&dormSwitch(id).mask);
    return true;
  }
  if(type==='stall'){r._setStallDoor(id,!r._toiletDoorTargets[id]);return true;}
  if(type==='radio')return r._switchRadio(true,p,d);
  return false;
}
// Velocity stays in world space. Looking around while coasting changes
// the camera and next input, never the travel already in progress.
const CRUISE=2.5,CLIMB=1.5;
function flyAxis(r,d,axis,velocity,target,tau,step,blend){
  const speed=d[velocity]??0;
  if(!target&&!speed){d[velocity]=0;return;}
  // Exact integral of exponential speed response over one collision step.
  const start=d[axis];
  d[axis]+=target*step+(speed-target)*tau*blend;
  if(!clear(r,d)){
    d[axis]=start;
    d[velocity]=0;
    return;
  }
  const next=speed+(target-speed)*blend;
  d[velocity]=!target&&Math.abs(next)<.005?0:next;
}
function fly(r,d,dt){
  // Keep every sweep below 5 cm even at full speed. A blocked axis sheds
  // its momentum without cancelling a slide along the wall or ceiling.
  const steps=Math.max(1,Math.ceil(dt*CRUISE/.05)),step=dt/steps;
  const horizontal=(d.dx||d.dz) ? .17 : .135,vertical=d.lift ? .14 : .115;
  const h=-Math.expm1(-step/horizontal),v=-Math.expm1(-step/vertical);
  const turn=-Math.expm1(-step*10),rightX=Math.cos(d.yaw),rightZ=-Math.sin(d.yaw);
  d.bodyYaw??=d.yaw;
  for(let i=0;i<steps;i++){
    const x=d.vx||0,z=d.vz||0;
    flyAxis(r,d,'x','vx',d.dx*CRUISE,horizontal,step,h);
    flyAxis(r,d,'z','vz',d.dz*CRUISE,horizontal,step,h);
    flyAxis(r,d,'y','vy',d.lift*CLIMB,vertical,step,v);
    // Turn with the mean sideways speed during this step, on the shortest
    // arc. A slow frame and a host tick then trace the same banking turn.
    const lateral=((x+d.vx)*rightX+(z+d.vz)*rightZ)/(2*CRUISE);
    const offset=d.yaw+lateral*.32-d.bodyYaw;
    d.bodyYaw+=Math.atan2(Math.sin(offset),Math.cos(offset))*turn;
  }
  // Bank with actual velocity so a release or wall contact unwinds the tilt.
  if(Math.abs(d.bodyYaw)>Math.PI)d.bodyYaw-=Math.sign(d.bodyYaw)*2*Math.PI;
  const sin=Math.sin(d.bodyYaw),cos=Math.cos(d.bodyYaw);
  d.lean=(d.vx*sin+d.vz*cos)*.245/CRUISE;
  d.bank=(d.vz*sin-d.vx*cos)*.30/CRUISE;
}
export function advanceDrones(r,dt){
  for(const [owner,d] of r.flights){
    const p=r.students[owner];
    if(!p||!p._piloting||p.visible===false||p.captivity!=='free'||p._stillUntil>r.elapsed||r.elapsed+1e-8>=d.until){
      if(p)stopDrone(r,p);r.flights.delete(owner);continue;
    }
    fly(r,d,dt);
    if(d.task==null)continue;
    const target=objective(r,d);
    const door=typeof d.task==='object',light=!door&&!!dormSwitch(d.task);
    const valid=door?target?.type===d.task.type&&target.id===d.task.id&&target.close===d.task.close:
      target?.type===(light?'light':'rescue')&&target.id===d.task;
    if(!valid){d.task=null;d.progress=0;continue;}
    d.progress+=dt/(door?DOOR_HOLD_SECONDS:light?SWITCH_TIME:INTERACTION_SECONDS);
    if(d.progress>=1-1e-8){
      if(door)r._finishDoorUse(target.id,target.close);
      else if(light)pressDormSwitch(r,d.task,d.wasOn,p);
      else r._release(r.students[d.task],p);
      d.progress=0;d.task=null;
    }
  }
}
export function flightSnapshot(r,p){
  if(!r.flights?.size)return {};
  const flights=[];
  for(const d of r.flights.values()){
    const {id,x,y,z,yaw,pitch,owner,bodyYaw,bank,lean}=d;
    flights.push({id,x,y,z,yaw,pitch,owner,bodyYaw,bank,lean});
  }
  const d=r.flights.get(p.id);
  if(!d)return {flights};
  const view=flights.find(f=>f.owner===p.id);
  const {camera,near}=droneCamera(d,r.map,r.layout);
  return {flights,flight:{...view,camera,near,moving:!!(d.vx||d.vz||d.vy),remaining:Math.ceil(d.until-r.elapsed),target:objective(r,d),progress:d.progress}};
}

// Apply the very same swept camera to a new local heading while an
// authoritative position is in transit. Prevents a one-packet orbit kick.
export function droneCamera(d,map,layout){
  const back={x:d.x-.59*Math.sin(d.yaw)*Math.cos(d.pitch),y:d.y+.20+.59*Math.sin(d.pitch),z:d.z-.59*Math.cos(d.yaw)*Math.cos(d.pitch)};
  let fraction=1;
  for(const b of projectileVolumes(map,layout)){
    const t=segmentBox(d,back,b);
    if(t!==null)fraction=Math.min(fraction,Math.max(0,t-.075));
  }
  const camera={x:d.x+(back.x-d.x)*fraction,y:d.y+(back.y-d.y)*fraction,z:d.z+(back.z-d.z)*fraction};
  return {camera,near:fraction<.32};
}
