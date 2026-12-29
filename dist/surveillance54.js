import {teacherViewHeight} from './camera-height58.js?v=campus-83&rev=372';
import {actorEyePosition,blocked,clearWallSegment,floorHeight,mapKind,segmentBox,teachingRoomHeight,CLASSROOM} from './classroom-layout.js?v=campus-334&rev=399';
import {BUS} from './bus-layout86.js?v=campus-299&rev=390';
import {DORM_ROOMS,DORM_ROOM_BOUNDS,dormPoint} from './dorm-layout70.js?v=campus-299&rev=393';
import {COMPUTER_GAMES} from './computer-rules55.js?v=campus-287&rev=390';
import {ITEM50_TUNING} from './item-rules50.js?v=campus-117';
import {projectileVolumes} from './smoke-physics.js?v=campus-334&rev=399';

const rad=Math.PI/180,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const CAMERA_TRAP=Object.freeze({sweep:75*rad,speed:20*rad,rest:5,trackSpeed:120*rad,alarm:5,check:.5,halfAngle:15*rad,range:12});
const bracketDepth=.30475;
function wallMount(id,wallX,wallZ,wallYaw,y,target,panelOffset=0,busDeck,panelHeight=1.65){
 const nx=Math.sin(wallYaw),nz=Math.cos(wallYaw);
 return Object.freeze({id,x:wallX+nx*bracketDepth,z:wallZ+nz*bracketDepth,y,wallYaw,target:Object.freeze(target),
  panel:Object.freeze({x:wallX+nx*.04+nz*panelOffset,y:panelHeight,z:wallZ+nz*.04-nx*panelOffset}),...(busDeck==null?{}:{busDeck})});
}
const C=CLASSROOM;
function classroomSideMounts(map){
 const z=(C.minZ+C.maxZ)/2,x=(C.minX+C.maxX)/2;
 const height=Math.min(3.9,teachingRoomHeight(map)-.33);
 const targetY=floorHeight(x,z,map)+1.23;
 // Keep the existing device IDs in room snapshots. The brackets face inward
 // from the central exterior window pier and the opposite corridor wall.
 function onWall(id,wallX,yaw,panelOffset=0){
  const base=floorHeight(wallX+Math.sin(yaw)*bracketDepth,z,map);
  return wallMount(id,wallX,z,yaw,height-base,{x,y:targetY-base,z},panelOffset);
 }
 // The light switches are on the centre of the corridor-side pier.
 return Object.freeze([onWall('front',C.minX,Math.PI/2),onWall('back',C.maxX,-Math.PI/2,.76)]);
}
export const SURVEILLANCE_MOUNTS=classroomSideMounts('classroom');
const mountsByMap={
 ...Object.fromEntries(['night','tiered','computer','hotpot','cafeteria','exam','cleanup'].map(map=>[map,classroomSideMounts(map)])),
 dorm:DORM_ROOMS.map(room=>{
  // BV1LsWj6eEEU 31:20: the lens scans from the end window towards
  // the aisle. Keep the existing controls by the entrance, facing in.
  const end=DORM_ROOM_BOUNDS.maxZ,wall=dormPoint(room,0,end-.253),target=dormPoint(room,0,end-7.3);
  const camera=wallMount('dorm-'+room.id,wall.x,wall.z,room.yaw+Math.PI,3.13,{...target,y:1.3});
  return Object.freeze({...camera,panel:Object.freeze({...dormPoint(room,1.02,.04),y:1.65}),panelYaw:room.yaw});
 }),
 bus:[wallMount('front',6.55,BUS.body.maxZ-.115,Math.PI,2.12,{x:-1,y:1.1,z:-14.4},0,0),
      wallMount('back',-5.85,BUS.body.maxZ-.154,Math.PI,1.66,{x:3.1,y:.98,z:-13.9},0,1,1.20)],
 playground:Object.freeze([]),
 toilet:[wallMount('front',.28,C.minZ,0,2.68,{x:.28,y:1.15,z:.3}),
         wallMount('back',4.0,C.maxZ,Math.PI,2.68,{x:.28,y:1.15,z:-1.4})]
};
export const surveillanceMounts=map=>mountsByMap[mapKind(map)]||SURVEILLANCE_MOUNTS;
export function cameraControlApproach(m,layout){
 const yaw=m.panelYaw??m.wallYaw,nx=Math.sin(yaw),nz=Math.cos(yaw);
 for(const [inward,along] of [[1.05,0],[.62,0],[.72,.72],[.72,-.72]]){
  const at={x:m.panel.x+nx*inward+nz*along,z:m.panel.z+nz*inward-nx*along,busDeck:m.busDeck};
  if(!blocked(at.x,at.z,.23,layout,m.busDeck)&&clearWallSegment(at,{...m.panel,busDeck:m.busDeck},layout))return at;
 }
 return null;
}
export const mountFloor=(m,map)=>m.busDeck!=null?(m.busDeck?BUS.high:BUS.low):floorHeight(m.x,m.z,map);
export function restAngles(mount){
 const {x,y,z}=mount.target;
 return {yaw:Math.atan2(x-mount.x,z-mount.z),pitch:Math.atan2(mount.y-y,Math.hypot(x-mount.x,z-mount.z))};
}
export function cameraOptics(mount,map,yaw,pitch){
 const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
 const forward=.23465*cp+.10*sp;
 return {x:mount.x+sy*forward,y:mountFloor(mount,map)+mount.y+.10*cp-.23465*sp,z:mount.z+cy*forward,dx:sy*cp,dy:-sp,dz:cy*cp};
}
export function createSurveillance(){return {devices:[],earned:0,nextCheck:0,viewing:null,aiTrip:null,nextAi:0};}
function allowance(round){
 const step=round.tuning?.trapUnlockPercent??25;
 if(!surveillanceMounts(round.map).length||round.tuning?.trapsEnabled===0||round.status!=='playing'||round.stage!=='class')return {earned:0,nextPercent:null};
 const percent=round.target>0?100*round.score/round.target:0;
 const max=step>0?Math.min(3,Math.floor((100+1e-8)/step)):3;
 const reached=step>0?Math.min(max,Math.floor((percent+1e-8)/step)):3;
 const earned=Math.max(round.surveillance.earned,reached);
 return {earned,nextPercent:earned<max?(earned+1)*step:null};
}
export function surveillanceSnapshot(round,teacher=round.player?.id===-1){
 const store=round.surveillance,live=round.status==='playing'&&round.stage==='class';
 const {earned,nextPercent}=allowance(round),remaining=surveillanceMounts(round.map).length-store.devices.length;
 const charges=live?Math.max(0,earned-store.devices.length):0;
 return {devices:live?store.devices.map(({id,target,x,y,z,installedAt,yaw,pitch,alarmId})=>({id,x,y,z,target:{...target},installedAt,yaw,pitch,alarm:alarmId!=null})):[],
  viewing:live&&teacher?store.viewing:null,remaining,charges:teacher?charges:0,nextPercent:teacher?nextPercent:null,
  enabled:surveillanceMounts(round.map).length>0&&round.tuning?.trapsEnabled!==0,available:!!(teacher&&live&&!round.paused&&charges&&remaining)};
}
export function reachesSurveillance(round,id){
 const m=surveillanceMounts(round.map).find(v=>v.id===id),p=round.player;
 if(!m||m.busDeck!=null&&m.busDeck!==(p.busDeck||0)||p.id!==-1||p.seated||round._restrained(p)||!round._classInputAllowed()||round.teacher.carriedId!=null)return false;
 const base=mountFloor(m,round.map),eye=actorEyePosition(p,round.map),cp=Math.cos(p.pitch||0);
 eye.y=floorHeight(p.x,p.z,round.map,p.busDeck,round.layout??p)+teacherViewHeight(p);
 return [{...m.panel,y:base+m.panel.y}, {...m,y:base+m.y}].some(point=>{
  const dx=point.x-eye.x,dy=point.y-eye.y,dz=point.z-eye.z,d=Math.hypot(dx,dy,dz);
  return d<=2.5&&d>.001&&(dx*Math.sin(p.yaw)*cp-dy*Math.sin(p.pitch||0)+dz*Math.cos(p.yaw)*cp)/d>.90&&clearWallSegment(p,{...point,busDeck:m.busDeck},round.layout);
 });
}
function enable(round,m){
 const store=round.surveillance,{earned}=allowance(round);
 if(!m||store.devices.length>=earned||store.devices.some(d=>d.id===m.id))return false;
 store.earned=earned;
 store.devices.push({...m,...restAngles(m),installedAt:round.elapsed,dir:1,pauseUntil:0,alarmId:null,alarmUntil:0,latched:null});
 round._events.push({type:'surveillance-deployed',id:m.id,charges:earned-store.devices.length});return true;
}
export function deploySurveillance(round,id){return reachesSurveillance(round,id)&&enable(round,surveillanceMounts(round.map).find(m=>m.id===id));}
export function viewSurveillance(round,id){
 if(!reachesSurveillance(round,id)||!round.surveillance.devices.some(m=>m.id===id))return false;
 round.surveillance.viewing=id;round._movement={x:0,z:0};return true;
}
export function closeSurveillance(round){if(!round.surveillance?.viewing)return false;round.surveillance.viewing=null;return true;}
export function suspiciousStudent(p){
 if(p.visible===false||p.caught||p.captivity&&p.captivity!=='free')return false;
 const item=p._drawnSlot==null?null:p._slots?.[p._drawnSlot]?.action;
 if(item==='gum'&&p.holding)return (p._bubbleElapsed||0)<ITEM50_TUNING.gumSeconds;
 return !!(item&&!['pen','book','plunger'].includes(item)||p._computerActive&&COMPUTER_GAMES.includes(p._computerApp)||p._examMode==='card'||p.broomHook!=null);
}
export function rayFraction(from,to,volumes,floor){
 let hit=1;
 if(to.y<floor&&from.y>floor)hit=(from.y-floor)/(from.y-to.y);
 for(const box of volumes){const t=segmentBox(from,to,box);if(t!=null&&t<hit)hit=t;}
 return hit;
}
function sees(round,m,p,volumes){
 if(m.busDeck!=null&&m.busDeck!==(p.busDeck||0))return false;
 const eye=cameraOptics(m,round.map,m.yaw,m.pitch),to=actorEyePosition(p,round.map);
 const x=to.x-eye.x,y=to.y-eye.y,z=to.z-eye.z,d=Math.hypot(x,y,z);
 if(d<.01||d>CAMERA_TRAP.range||(x*eye.dx+y*eye.dy+z*eye.dz)<d*Math.cos(CAMERA_TRAP.halfAngle))return false;
 if(rayFraction(eye,to,volumes,-Infinity)<.999)return false;
 for(const cloud of round.smokes){
  if(cloud.remaining<=0||(cloud.density??1)<=.3)continue;
  const cx=cloud.x-eye.x,cy=(cloud.y??0)+.8-eye.y,cz=cloud.z-eye.z;
  const t=Math.max(0,Math.min(1,(cx*x+cy*y+cz*z)/(d*d)));
  if(Math.hypot(cx-t*x,cy-t*y,cz-t*z)<cloud.radius)return false;
 }
 return true;
}
const approach=(a,b,step)=>a+Math.sign(b-a)*Math.min(step,Math.abs(b-a));
export function advanceSurveillance(round,dt){
 if(round.stage!=='class'||round.status!=='playing'||round.paused)return;
 const store=round.surveillance,{earned}=allowance(round);
 if(earned>store.earned){store.earned=earned;round._events.push({type:'surveillance-ready',charges:earned-store.devices.length});}
 if(!store.devices.length)return;
 const check=round.elapsed+1e-8>=store.nextCheck;
 if(check)store.nextCheck=round.elapsed+CAMERA_TRAP.check;
 const volumes=check?projectileVolumes(round.map,round.layout):null;
 for(const m of store.devices){
  const rest=restAngles(m),p=m.alarmId==null?null:round.students[m.alarmId];
  if(p){
   if(round.elapsed>=m.alarmUntil||(check&&(!suspiciousStudent(p)||!sees(round,m,p,volumes))))m.alarmId=null;
   else{
    const to=actorEyePosition(p,round.map),lens=cameraOptics(m,round.map,m.yaw,m.pitch),step=dt*CAMERA_TRAP.trackSpeed;
    m.yaw+=approach(0,wrap(Math.atan2(to.x-lens.x,to.z-lens.z)-m.yaw),step);
    m.pitch=approach(m.pitch,Math.atan2(lens.y-to.y,Math.hypot(to.x-lens.x,to.z-lens.z)),step);
    continue;
   }
  }
  if(round.elapsed>=m.pauseUntil){
   const limit=rest.yaw+m.dir*CAMERA_TRAP.sweep;
   m.yaw+=approach(0,wrap(limit-m.yaw),dt*CAMERA_TRAP.speed);
   if(Math.abs(wrap(limit-m.yaw))<1e-6){m.dir*=-1;m.pauseUntil=round.elapsed+CAMERA_TRAP.rest;}
  }
  m.pitch=approach(m.pitch,rest.pitch,dt*CAMERA_TRAP.speed);
  if(!check)continue;
  let found=null,latchedVisible=false;
  for(const id of round._team){
   const pupil=round.students[id];
   if(!pupil||!suspiciousStudent(pupil)||!sees(round,m,pupil,volumes))continue;
   if(id===m.latched)latchedVisible=true;else if(!found)found=pupil;
  }
  if(!latchedVisible)m.latched=null;
  if(found){m.alarmId=m.latched=found.id;m.alarmUntil=round.elapsed+CAMERA_TRAP.alarm;round._events.push({type:'surveillance-alarm',id:m.id,x:m.x,z:m.z});}
 }
}
// The solo teacher uses the same wall controls while patrolling.
export function visitCameraControl(round,dt,speed){
 const store=round.surveillance,t=round.teacher;
 if(round.elapsed<store.nextAi||store.earned<=store.devices.length)return false;
 let trip=store.aiTrip;
 if(!trip){
  const candidates=surveillanceMounts(round.map).filter(m=>!store.devices.some(d=>d.id===m.id)&&
   (m.busDeck==null||m.busDeck===(t.busDeck||0))).sort((a,b)=>Math.hypot(a.x-t.x,a.z-t.z)-Math.hypot(b.x-t.x,b.z-t.z));
  for(const m of candidates){
   const at=cameraControlApproach(m,round.layout);if(!at)continue;
   const route=round._walkRoute(t,at,.23);
   if(route.length||Math.hypot(t.x-at.x,t.z-at.z)<1){trip=store.aiTrip={m,route,until:round.elapsed+18};break;}
  }
  if(!trip){store.nextAi=round.elapsed+3;return false;}
 }
 const m=trip.m;
 if(Math.hypot(t.x-m.panel.x,t.z-m.panel.z)<1.55&&clearWallSegment(t,{...m.panel,busDeck:m.busDeck},round.layout)){
  t.yaw=Math.atan2(m.panel.x-t.x,m.panel.z-t.z);enable(round,m);store.aiTrip=null;store.nextAi=round.elapsed+2;return true;
 }
 if(!trip.route.length||round.elapsed>=trip.until){store.aiTrip=null;store.nextAi=round.elapsed+3;return false;}
 t.phase='patrol';t.intent='inspect';t.yaw=Math.atan2(trip.route[0].x-t.x,trip.route[0].z-t.z);round._follow(t,trip.route,speed,dt,.23);return true;
}
