import {DORM_ROOMS} from './dorm-layout70.js?v=campus-299&rev=458';

// Only the round simulates this. Peers see the normal bed pose and look
// angles. Keep decorative choices off the round RNG used by supplies/AI.
const rests=new WeakMap();
const wrap=y=>Math.atan2(Math.sin(y),Math.cos(y));
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function sample(rest){
 rest.seed=(Math.imul(rest.seed,1664525)+1013904223)>>>0;
 return rest.seed/4294967296;
}
function turn(actor,rest,time,yaw,pitch){
 rest.from=actor.yaw;
 rest.delta=wrap(yaw-actor.yaw);
 rest.pitch=actor.pitch;
 rest.nod=pitch-actor.pitch;
 rest.start=time;
 rest.duration=.23+.17*sample(rest)+Math.abs(rest.delta)*.18;
}
function lookAt(actor,bed,rest,time,x,z,pitch){
 const angle=wrap(Math.atan2(x-actor.x,z-actor.z)-bed.yaw);
 turn(actor,rest,time,bed.yaw+clamp(angle,-.92,.92),pitch);
}
function glance(round,actor,bed,rest,time){
 const door=rest.door,teacher=round.teacher;
 const dx=teacher.x-door.x,dz=teacher.z-door.z;
 // Sample a target, then pause. Do not track a teacher through a wall.
 const inside=Math.abs(dz)<3.1&&dx*Math.sin(door.yaw)>0&&dx*Math.sin(door.yaw)<9.62;
 if(inside&&sample(rest)<.73){
  lookAt(actor,bed,rest,time,teacher.x,teacher.z,bed.level?.25:-.08);
 }else if(rest.first){
  lookAt(actor,bed,rest,time,door.x,door.z,.03+.09*sample(rest));
 }else{
  const side=sample(rest)<.49?-1:1;
  turn(actor,rest,time,bed.yaw+side*(.29+.52*sample(rest)),.03+.26*sample(rest));
 }
 rest.first=false;
 rest.next=time+rest.duration+.67+1.17*sample(rest);
}

export function resetDormRest(actor){rests.delete(actor);}
export function advanceDormRest(round,actor){
 if(actor.isPlayer||actor.networkHuman||!round._onBed(actor)||actor._bellTrip||actor.mapActivity||
   actor._returnRoute||actor._stillUntil>round.elapsed||round._seatingRoutes.has(actor.id)||round._restrained(actor))return;
 const bed=round.seats[actor.bedId??actor.seatId],time=round.elapsed;
 const lit=Boolean(round.dormLights&(1<<(bed.roomId-1)));
 let rest=rests.get(actor);
 if(!rest||rest.bed!==bed||rest.time>time){
  rest={bed,time,lit,door:DORM_ROOMS.find(r=>r.id===bed.roomId),
   seed:((round.seed>>>0)^Math.imul(actor.id+1,2654435761)^Math.imul(bed.id+9,2246822519))>>>0};
  rest.wake=time+1.65+sample(rest)*18;
  rests.set(actor,rest);
 }
 rest.time=time;
 if(rest.lit!==lit){
  rest.lit=lit;
  // A few occupants react after a delay. Others keep resting.
  if(lit&&sample(rest)<.42){
   rest.wake=Math.min(rest.wake,time+.44+1.6*sample(rest));
   rest.next=time+.2+.4*sample(rest);rest.first=true;
  }
 }
 actor.studyBookHeld=false;
 const busy=actor.holding||actor._drawnSlot!=null||actor._drawerOpen;
 if(actor.lying){
  if(!busy&&time<rest.wake)return;
  round._setBedPose(actor,false);
  rest.until=time+3.6+sample(rest)*2.9;
  rest.next=time+.46+.25*sample(rest);
  rest.start=null;rest.first=true;rest.busy=false;
 }
 if(busy){
  if(!rest.busy)lookAt(actor,bed,rest,time,bed.deskX,bed.deskZ,.37);
  rest.until=Math.max(rest.until??0,time+1.35);
  rest.next=time+.18;rest.busy=true;
 }else if(time>=rest.until||rest.until==null){
  round._setBedPose(actor,true);
  rest.wake=time+12+18*sample(rest);rest.start=null;
  return;
 }else if(time>=rest.next){
  rest.busy=false;
  glance(round,actor,bed,rest,time);
 }
 if(rest.start!=null){
  const t=clamp((time-rest.start)/rest.duration,0,1),u=t*t*(3-2*t);
  actor.yaw=wrap(rest.from+rest.delta*u);
  actor.pitch=rest.pitch+rest.nod*u;
 }
}
