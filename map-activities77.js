import {putPlungerBack} from './field-items116.js?v=campus-276&rev=276';
import {BUS_RESTROOM,BUS} from './bus-layout86.js?v=campus-275&rev=275';
import {POOL_SEATS} from './pool-layout.js?v=campus-117&rev=180';
import {PLAYGROUND_LAYOUT} from './playground-layout70.js?v=campus-274&rev=274';
import {INTERACTION_SECONDS} from './item-rules50.js?v=campus-117';
import {TOILET_STALLS,stallPoint} from './toilet-layout70.js?v=campus-270&rev=270';
// Plunging shares the requested interaction duration with food and rescue.
export const PLUNGE_SECONDS=INTERACTION_SECONDS;
export const barById=id=>PLAYGROUND_LAYOUT.bars.find(b=>b.id===id);
export const toiletBowl=(id,map='toilet')=>{if(map==='bus'){const seat=BUS_RESTROOM.seats.find(s=>s.id===id);return seat?{x:seat.x,z:seat.z,y:BUS.low+.43}:null;}if(map==='pool'){const s=POOL_SEATS[id];return s?.surface==='toilet'?{x:s.x,z:s.z,y:.43}:null;}const s=TOILET_STALLS.find(s=>s.id===id);return s?{...stallPoint(s,-.18,-.48),y:.43}:null;};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function activitySnapshot(a){return a.mapActivity?{...a.mapActivity}:null;}
export function releaseMapActivity(round,a=round.player){
 if(!a.mapActivity)return false;
 a.mapActivity=null;a.mood='standing';a.holding=false;
 if(a===round.player){round.holding=false;round._movement={x:0,z:0};}return true;
}
export function startMapActivity(round,kind,id,p=round.player){
 if((p===round.player?!round._inputAllowed():round.status!=='playing'||round.paused)||round._restrained(p)||p.id===-1||p.seated||p.crouched||(kind==='plunge'?p._slots?.[p._drawnSlot]?.action!=='plunger':p._drawnSlot!=null)||p.mapActivity||!['gathering','class'].includes(round.stage))return false;
 if(!['hang','plunge'].includes(kind))return false;
 const other=round.students.some(a=>a!==p&&a.mapActivity?.kind===kind&&a.mapActivity.id===id);if(other)return false;
 let target,stand;
 if(kind==='hang'){
  if(round.map!=='playground')return false;const b=barById(id);if(!b)return false;
  target=b;stand={x:b.x-.45,z:b.z};
  if(distance(p,b)>1.55||(!round._clearWallSegment(p,stand)||!round._clearWallSegment(p,target)))return false;
 }else{
  if(!['toilet','pool','bus'].includes(round.map)||round.map==='bus'&&p.busDeck===1||!Number.isInteger(id)||!round.toiletClogs[id])return false;
  target=round.seats[id]?.surface==='toilet'?round.seats[id]:null;if(!target||round.students.some(a=>a!==p&&a.seated&&a.seatId===id))return false;
  if(distance(p,target)>1.45||!round._clearWallSegment(p,target))return false;
 }
 if(kind==='hang'&&(round._blocked(stand.x,stand.z,.18)||round.students.some(a=>a!==p&&a.visible!==false&&!a.seated&&distance(a,stand)<.36)))return false;
 if(kind==='hang'){p.x=stand.x;p.z=stand.z;p.yaw=Math.PI/2;p.pitch=-.35;}
 p.mapActivity={kind,id,...(kind==='plunge'?{bowl:{x:target.x,z:target.z}}:{}),...(round.map==='bus'?{map:'bus',lift:BUS.low}:round.map==='pool'?{map:round.map}:{}),age:0,progress:0,bodyYaw:p.yaw};p.mood=kind==='hang'?'hanging':'plunging';p.holding=false;if(p===round.player){round.holding=false;round._movement={x:0,z:0};}return true;
}
export function advanceMapActivities(round,dt){
 for(const p of round.students){const a=p.mapActivity;if(!a)continue;
  if(round._restrained(p)||p.visible===false||p._networkDeparted){releaseMapActivity(round,p);continue;}
  a.age+=dt;p.mood=a.kind==='hang'?'hanging':'plunging';
  if(a.kind==='plunge'){
   if(!round.toiletClogs[a.id]){releaseMapActivity(round,p);continue;}
   a.progress=Math.min(1,a.age/PLUNGE_SECONDS);
   if(a.progress>=1-1e-8){round.toiletClogs[a.id]=false;round._events.push({type:'toilet-cleared',studentId:p.id,toiletId:a.id,x:a.bowl.x,z:a.bowl.z});releaseMapActivity(round,p);putPlungerBack(round,p);}
  }
 }
}
