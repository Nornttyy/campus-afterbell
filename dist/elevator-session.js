import {BUS} from './bus-layout86.js?v=campus-275&rev=275';
import {LIFT,isCampusMap,campusFloor,ELEVATOR_ENABLED,moveInRoom} from './classroom-layout.js?v=campus-282&rev=282';
import {playableCampusMap} from './campus-destinations.js?v=campus-282&rev=282';
import {normalWalkSpeed,movementScale} from './movement55.js?v=campus-274&rev=274';

// Two seconds for closing/settling, plus one second per floor crossed.
export const ELEVATOR_SECONDS=3;
export function liftLeafClosed(trip){
 return !ELEVATOR_ENABLED||trip?.phase==='travel'&&trip.duration-trip.remaining>=.4-1e-8;
}
export function elevatorDuration(fromMap,toMap){
 const from=campusFloor(fromMap),to=campusFloor(toMap);
 return !isCampusMap(fromMap)||!isCampusMap(toMap)?ELEVATOR_SECONDS:2+Math.abs(to-from);
}
// Cabin motion stays live during transit, but no passenger can walk through
// the doors (including the brief visual closing/opening transition).
const cabin=map=>map==='bus'?BUS.lift:LIFT;
export function transferLiftPose(p,from,to){
 const a=cabin(from),b=cabin(to);
 const translate=(v,min,max)=>v+(b[min]+b[max]-a[min]-a[max])/2;
 return {...p,x:Math.max(b.minX+.18,Math.min(b.maxX-.18,translate(p.x,'minX','maxX'))),
  z:Math.max(b.minZ+.18,Math.min(b.maxZ-.18,translate(p.z,'minZ','maxZ')))};
}
export function moveElevatorPassenger(player,movement,dt,layout){
 if(!player||!Number.isFinite(dt)||dt<=0||player.seated||player.caught||player.captivity&&player.captivity!=='free')return;
 const x=Number.isFinite(movement?.x)?movement.x:0,z=Number.isFinite(movement?.z)?movement.z:0,n=Math.max(1,Math.hypot(x,z));
 const speed=normalWalkSpeed(player)*movementScale(player,{x,z}),r=.18;
 const bounds=cabin(layout?.map);let left=Math.min(dt,30);
 while(left>1e-9){const step=Math.min(left,1/60),next=moveInRoom(player,x/n*speed*step,z/n*speed*step,r,layout);player.x=Math.max(bounds.minX+r,Math.min(bounds.maxX-r,next.x));player.z=Math.max(bounds.minZ+r,Math.min(bounds.maxZ-r,next.z));left-=step;}
}
export const createElevator=()=>({phase:'idle',used:false,remaining:0,targetMap:null});
export function inElevator(player,map){
 const bounds=cabin(map),r=.18;
 return !!player&&Number.isFinite(player.x)&&Number.isFinite(player.z)&&!player.seated&&!player.caught&&(!player.captivity||player.captivity==='free')&&!(player.stunLeft>0)&&player.x>=bounds.minX+r&&player.x<=bounds.maxX-r&&player.z>=bounds.minZ+r&&player.z<=bounds.maxZ-r;
}
// Disconnected humans keep their seat for the existing reconnect grace period.
// They must reconnect or leave before departure; AI never enters this list.
export function elevatorSnapshot(trip,people,{stage='gathering',status='playing',host=true,map}={}){
 const state=trip||createElevator(),inside=people.filter(p=>p.connected!==false&&inElevator(p.player,map)).length,total=people.length;
 const canTravel=ELEVATOR_ENABLED&&host&&stage==='gathering'&&status==='playing'&&state.phase==='idle'&&!state.used&&total>0&&inside===total;
 const closed=!ELEVATOR_ENABLED||state.phase==='travel';
 return {...state,inside,total,canTravel,disabled:!ELEVATOR_ENABLED,doorClosed:closed,leafClosed:liftLeafClosed(state),doorAmount:closed?0:1};
}
export function departureError(trip,people,{map,currentMap,stage,status,host=true}){
 if(!ELEVATOR_ENABLED)return '电梯已封闭';
 if(!host)return '只有房主可以选楼层';
 if(!isCampusMap(map))return '楼层不存在';
 const destination=playableCampusMap(map);
 if(!destination)return '该地图暂未开放';
 if(trip.phase==='travel')return '电梯正在运行';
 if(trip.used)return '本局电梯已使用';
 if(stage!=='gathering'||status!=='playing')return '请在课前集合时选楼层';
 if(destination===playableCampusMap(currentMap))return '已经在这一层';
 if(people.some(p=>p.connected===false))return '等待断线同学重连或离开';
 if(!elevatorSnapshot(trip,people,{stage,status,host,map:currentMap}).canTravel)return '所有玩家进入电梯后才能出发';
 return null;
}
export function departElevator(trip,map,currentMap='classroom'){
 const targetMap=playableCampusMap(map);
 if(!ELEVATOR_ENABLED||!targetMap)return false;
 const duration=elevatorDuration(playableCampusMap(currentMap)??currentMap,targetMap);
 Object.assign(trip,{phase:'travel',used:true,remaining:duration,duration,targetMap});
 return true;
}
export function advanceElevator(trip,dt){
 if(!ELEVATOR_ENABLED||trip.phase!=='travel'||!Number.isFinite(dt)||dt<=0)return null;
 trip.remaining=Math.max(0,trip.remaining-dt);
 if(trip.remaining>1e-8)return null;
 const map=trip.targetMap;Object.assign(trip,{phase:'idle',remaining:0,targetMap:null});return map;
}
