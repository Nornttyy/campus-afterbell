import {DORM_ROOMS,dormPoint} from './dorm-layout70.js?v=campus-299&rev=446';

// Both rockers drive a single circuit. Name the side so a drone, a student
// and a teacher can use the same target without reaching through a wall.
export const SWITCH_TIME=1;
export const DORM_SWITCHES=Object.freeze(DORM_ROOMS.flatMap(room=>[true,false].map(inside=>{
  // The hall's number plaque is on the opposite jamb at the second door.
  const side=inside?1:-1;
  const dx=!inside&&room.id===2?1.12:-1.12;
  const at=dormPoint(room,dx,inside?.046:-.246);
  return Object.freeze({id:'dorm-light-'+room.id+(inside?'-in':'-out'),
    roomId:room.id,mask:1<<(room.id-1),inside,...at,y:1.61,
    nx:side*Math.sin(room.yaw),yaw:room.yaw+(inside?0:Math.PI)});
})));
const switches=new Map(DORM_SWITCHES.map(s=>[s.id,s]));
export const dormSwitch=id=>switches.get(id);
export const switchLabel=(lights,point)=>(lights&point.mask)?'关灯':'开灯';
export function facesSwitch(actor,point){
  return (actor.x-point.x)*point.nx>.025;
}
export function pressDormSwitch(r,id,wasOn,actor){
  const pt=dormSwitch(id);
  if(!pt||r.map!=='dorm'||r.stage!=='class'||Boolean(r.dormLights&pt.mask)!==wasOn)return false;
  r.dormLights^=pt.mask;
  r._events.push({type:'dorm-switch',roomId:pt.roomId,on:!wasOn,studentId:actor.id,x:pt.x,z:pt.z});
  return true;
}
