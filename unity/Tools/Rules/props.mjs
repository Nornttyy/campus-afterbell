import {coachDistanceAt,COACH_BRAKE_SECONDS} from 'web/excursion-journey91.js';
import {coolerPoint} from 'web/field-items116.js';
import {diningPlanForSeats} from 'web/hotpot-layout70.js';

function potFood(s){
 const tables=diningPlanForSeats(s.seats).tables,food=[];
 for(const pot of s.hotpots){
  const table=tables[pot.id];if(!table)continue;
  const spread=Math.min(.44,.10+.055*Math.sqrt(pot.pieces.length))*table.centreScale;
  for(const {id,dish,readyAt} of pot.pieces){
   const yaw=id*2.39996+pot.id*.62,rad=spread*Math.sqrt(((id*13+7)%47)/47);
   food.push({id,dish,slot:pot.id,yaw,x:table.x+rad*Math.cos(yaw),z:table.z+rad*Math.sin(yaw),
    y:1.081+.003*Math.sin(s.elapsed*2+id),kind:readyAt<=s.elapsed+1e-6?'cooked':'raw'});
  }
 }
 return food;
}
// Bowl contents are visual-only. Keep them out of pickup targeting while the
// item spirals away, or rests in a clogged toilet until cleared.
function bowlContents(s){
 if(!s.toiletFlushes&&!s.toiletClogs)return;
 let visible;
 for(const seat of s.seats){
  if(seat.surface!=='toilet')continue;
  const id=seat.id,flush=s.toiletFlushes?.[id],blocked=s.toiletClogs?.[id];
  const left=flush?Math.max(0,flush.end-s.elapsed):0;
  if(!left&&!blocked)continue;
  const progress=1-Math.min(1,left);
  const plunging=p=>p?.mapActivity?.kind==='plunge'&&p.mapActivity.id===id;
  const actor=plunging(s.player)?s.player:s.students.find(plunging);
  (visible??=[]).push({id,x:seat.x,z:seat.z,
   y:(seat.supportHeight||0)+.31+(1-progress)*.17-(blocked?0:.19*progress)-(actor?.mapActivity?.progress||0)*.035,
   yaw:id*.9+progress*5.2,action:flush?.item||'foodWaste',dish:flush?.dish||''});
 }
 return visible;
}
export function extraState(game,s,q){
 const busDistance=coachDistanceAt(s.sceneElapsed,s.busDepartureAt,s.busBrakeAt);
 const stationDistance=Number.isFinite(s.busBrakeAt)?coachDistanceAt(s.busBrakeAt+COACH_BRAKE_SECONDS,s.busDepartureAt,s.busBrakeAt):0;
 const tools=[];
 let hookBits=0;
 if(s.cleanup)for(const student of [s.player,...s.students])if(student.broomHook!=null)hookBits|=1<<student.broomHook;
 const binLids=s.cleanup?.bins.map((last,i)=>Number(s.cleanup.searching[i]||(last!=null&&s.sceneElapsed>=last&&s.sceneElapsed-last<3)));
 const chilled=s.coolerSlots?.flatMap((action,id)=>action&&s.coolerLids[Math.floor(id/3)]?[{...coolerPoint(id),id,action}]:[]);
 for(const p of [s.player,...s.students.filter(a=>a.id!==s.player.id&&a.visible!==false)]){
  if(p.broomPose&&!p.broomPose.occupied){
   const b=p.broomPose;
   tools.push({id:p.id,action:'broom',slot:p.broomHook??-1,x:b.x,y:b.base||0,z:b.z,yaw:b.bodyYaw,age:b.age,sweeping:!!b.target,tx:b.target?.x,tz:b.target?.z});
  }
  const local=p===s.player;
  const equipped=local?s.selected==='plunger'&&s.drawer?.drawnSlot!=null:p.carrying&&p.heldAction==='plunger';
  if(p.mapActivity?.kind==='plunge'||equipped&&!p.caught&&(!p.captivity||p.captivity==='free')){
   const a=p.mapActivity,active=a?.kind==='plunge',yaw=active?a.bodyYaw:p.yaw||0;
   const lift=active?a.lift||0:(p.supportHeight||0)+(p.jumpHeight||0)+(p.crouched?-.40:p.seated?-.13:0)+.12;
   const target=(active?a.bowl:null)??{x:p.x+.43*Math.sin(yaw),z:p.z+.43*Math.cos(yaw)};
   tools.push({id:p.id,action:'plunger',own:local,x:target.x+.05*Math.sin(yaw),z:target.z+.05*Math.cos(yaw),y:.22+lift+(active?.065*Math.sin(a.age*Math.PI*4):0),yaw});
  }
 }
 const contents=(s.drawer?.slots??[]).map((a,i)=>({id:i,action:a?.action||'',dish:a?.dish||''}));
 const stock=Object.entries(s.cleanup?.drawers||{}).filter(([i,a])=>a.open&&a.stock).map(([id,a])=>({id:+id,action:a.stock}));
 return {tools,contents,stock,bowls:bowlContents(s),ground:s.groundItems,peels:s.peels,burps:s.burps,smokes:s.smokes,bubbles:s.bubbles?.map(b=>({...b,attached:b.attachedId!=null,own:b.attachedId===s.player.id,
 yaw:b.attachedId===-1?s.teacher.yaw:s.students.find(a=>a.id===b.attachedId)?.yaw||0})),chalks:s.chalks,projectiles:s.projectiles,
 busDistance,stationDistance,routeSeed:(s.busRouteSeed??s.layoutSeed??0)|0,departed:!!s.busDeparted,pc:s.player.computer,hookBits,binLids,servings:s.hotpots?potFood(s):undefined,coolerLids:s.coolerLids?.map(Number),chilled,fixture:s.fixtureUse};
}
