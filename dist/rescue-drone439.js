import {dormSwitch,DORM_SWITCHES,switchLabel,facesSwitch,pressDormSwitch,SWITCH_TIME} from './dorm-switch439.js?v=campus-439&rev=439';
import {actorEyePosition,actorBodyVolume,segmentBox,walkableFootprint,DOORS,queueLayoutDoors,teachingRoomHeight,floorHeight} from './classroom-layout.js?v=campus-334&rev=441';
import {projectileVolumes} from './smoke-physics.js?v=campus-334&rev=441';
import {toiletPlanForSeats,stallDoor,toiletDoorPose} from './toilet-layout70.js?v=campus-299&rev=390';
import {dormDoorPose,DORM_ROOMS} from './dorm-layout70.js?v=campus-299&rev=424';
import {BUS_RESTROOM,BUS} from './bus-layout86.js?v=campus-299&rev=424';
import {INTERACTION_SECONDS} from './item-rules50.js?v=campus-117';
import {radioAnchor} from './campus-radio93.js?v=campus-337&rev=441';
import {DRONE_REACH,EFFECT_TIME} from './supply-list439.js?v=campus-439&rev=441';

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
    yaw:p.yaw||0,pitch:clamp(p.pitch||0,-.6,.6),dx:0,dz:0,lift:0,task:null,progress:0};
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
  function consider(type,id,p,label,skip=null){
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
      const angle=node.amount*Math.PI/2,radius=door.maxZ-door.minZ-.23;
      const point={x:7.30+radius*Math.sin(angle),y:1.22,z:door.maxZ-radius*Math.cos(angle)};
      consider('door',door.id,point,node.target?'关门':'开门',b=>b.doorId===door.id);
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
    const pose=dormDoorPose(room.id,r.dormDoors[room.id]);
    if(pose)consider('dorm',room.id,{y:1.1,...pose.handle},r._dormDoorTargets[room.id]?'关宿舍门':'开宿舍门',b=>String(b.id||'').startsWith('dorm-room-door-'+room.id+'-'));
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
  if(op!=='use'||d.task!=null)return false;
  const target=objective(r,d);
  if(!target)return false;
  const {type,id}=target;
  if(type==='rescue'||type==='light'){
    d.task=id;d.progress=0;
    if(type==='light')d.wasOn=!!(r.dormLights&dormSwitch(id).mask);
    return true;
  }
  if(type==='door'){
    if(!r.layout.doorMotion[id].target)return r.setSchoolDoor(id,false);
    // The drone has a powered pull. Ordinary player controls stay one-way.
    // Use the normal swept motion so an occupant still blocks the leaf.
    queueLayoutDoors(r.layout,{[id+'DoorClosed']:true});
    r._events.push({type:'rear-door',doorId:id,closed:true});
    return true;
  }
  if(type==='dorm'){r._dormDoorTargets[id]=!r._dormDoorTargets[id];return true;}
  if(type==='stall'){r._setStallDoor(id,!r._toiletDoorTargets[id]);return true;}
  if(type==='radio')return r._switchRadio(true,p,d);
  return false;
}
export function advanceDrones(r,dt){
  for(const [owner,d] of r.flights){
    const p=r.students[owner];
    if(!p||!p._piloting||p.visible===false||p.captivity!=='free'||p._stillUntil>r.elapsed||r.elapsed+1e-8>=d.until){
      if(p)stopDrone(r,p);r.flights.delete(owner);continue;
    }
    // Leave the player's body at the controls. Integrate only bounded input
    // and collide one axis at a time to slide alongside the real furnishings.
    const sub=Math.max(1,Math.ceil(dt*4.2/.055));
    for(let i=0;i<sub;i++){
      for(const [axis,amount] of [['x',d.dx*4.2],['z',d.dz*4.2],['y',d.lift*2.75]]){
        if(!amount)continue;
        const previous=d[axis];d[axis]+=dt*amount/sub;
        if(!clear(r,d))d[axis]=previous;
      }
    }
    if(d.task==null)continue;
    const target=objective(r,d);
    const light=!!dormSwitch(d.task);
    if(target?.type!==(light?'light':'rescue')||target.id!==d.task){d.task=null;d.progress=0;continue;}
    d.progress+=dt/(light?SWITCH_TIME:INTERACTION_SECONDS);
    if(d.progress>=1-1e-8){
      if(light)pressDormSwitch(r,d.task,d.wasOn,p);
      else r._release(r.students[d.task],p);
      d.progress=0;d.task=null;
    }
  }
}
export function flightSnapshot(r,p){
  if(!r.flights?.size)return {};
  const flights=[];
  for(const d of r.flights.values()){
    const {id,x,y,z,yaw,pitch,owner}=d;
    const info={id,x,y,z,yaw,pitch,owner};
    flights.push(info);
  }
  const d=r.flights.get(p.id);
  if(!d)return {flights};
  const view=flights.find(f=>f.owner===p.id);
  const {camera,near}=droneCamera(d,r.map,r.layout);
  return {flights,flight:{...view,camera,near,moving:!!(d.dx||d.dz||d.lift),remaining:Math.ceil(d.until-r.elapsed),target:objective(r,d),progress:d.progress}};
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
