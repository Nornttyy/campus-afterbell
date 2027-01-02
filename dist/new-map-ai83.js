import {takeLoose,takeCooler,setCoolerOpen,coolerPoint} from './field-items116.js?v=campus-337&rev=464';
import {PLAYGROUND_LAYOUT} from './playground-layout70.js?v=campus-299&rev=464';
import {DORM_ROOMS,DORM_BUNK_ROWS,dormRoomPoint} from './dorm-layout70.js?v=campus-299&rev=461';
import {diningPlanForSeats} from './hotpot-layout70.js?v=campus-298&rev=424';
import {toiletPlanForSeats,stallPoint} from './toilet-layout70.js?v=campus-299&rev=452';
import {normalWalkSpeed} from './movement55.js?v=campus-299&rev=464';
import {releaseMapActivity} from './map-activities77.js?v=campus-334&rev=464';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const vendingApproach=v=>({x:v.x+Math.sin(v.yaw)*.94+Math.cos(v.yaw)*.51,z:v.z+Math.cos(v.yaw)*.94-Math.sin(v.yaw)*.51});
// Locations come from the existing reference-based furnishings. Delays and
// decision weights are local AI tuning, not measured original-game constants.
export function inspectionPoints(map,seats){
 if(map==='pool')return [{x:3,z:-7,checkpointId:'pool-changing-south'},{x:2.5,z:6.8,checkpointId:'pool-changing-north'},{x:-2,z:0,checkpointId:'pool-shallow-end'},{x:-24.3,z:0,checkpointId:'pool-far-deck'}];
 if(map==='bus')return [{x:5.62,z:-13.31,busDeck:0,checkpointId:'coach-aisle'},{x:-4.38,z:-12.77,busDeck:0,checkpointId:'coach-washroom'},{x:6.03,z:-12.91,busDeck:1,checkpointId:'coach-study-deck'}];
 if(map==='dorm')return DORM_ROOMS.flatMap(r=>DORM_BUNK_ROWS.map((z,i)=>({...dormRoomPoint(r.id,0,i===0?z+.78:z),roomId:r.id,row:i,checkpointId:`bed-${r.id}-${i}`})));
 if(map==='toilet')return toiletPlanForSeats(seats).stalls.map(s=>({...stallPoint(s,.25,2.24),stallId:s.id,checkpointId:`stall-${s.id}`}));
 if(map==='hotpot')return diningPlanForSeats(seats).tables.map(t=>({x:t.x+t.size/2+.51,z:t.z+t.size/2+.51,tableId:t.id,checkpointId:`table-${t.id}`}));
 if(map==='playground')return PLAYGROUND_LAYOUT.vending.map(v=>({...vendingApproach(v),checkpointId:v.id}));
 return [];
}
function roam(round,a){
 const t=PLAYGROUND_LAYOUT.track;
 // Follow the stadium oval in short chords. The random entry and lane keep
 // pupils independent without sending them across the infield between turns.
 const r=a._laneRadius??=round._range(t.innerRadius+.36,t.outerRadius-.36);
 const straight=t.straightHalf*2,arc=Math.PI*r,lap=2*(straight+arc);
 const d=a._trackDistance??round._range(0,lap);
 const direction=a._trackDirection??=(round._range(0,1)<.5?-1:1);
 let x,z;
 if(d<straight){x=r;z=-t.straightHalf+d;}
 else if(d<straight+arc){const angle=(d-straight)/r;x=r*Math.cos(angle);z=t.straightHalf+r*Math.sin(angle);}
 else if(d<2*straight+arc){x=-r;z=t.straightHalf-(d-straight-arc);}
 else{const angle=(d-2*straight-arc)/r;x=-r*Math.cos(angle);z=-t.straightHalf-r*Math.sin(angle);}
 a._trackDistance=(d+direction*3.4+lap)%lap;
 const point={x:t.cx+x,z:t.cz+z};
 // Grid routing to a point three metres ahead can briefly turn the runner
 // back toward the nearest grid cell. Use the actual lane chord when clear.
 const length=distance(a,point),steps=Math.ceil(length/.15);
 if(length<4.5){
  let clear=true;
  for(let i=1;i<=steps;i++)if(round._blocked(a.x+(point.x-a.x)*i/steps,a.z+(point.z-a.z)*i/steps,.2)){clear=false;break;}
  if(clear){a._outdoorGoal={track:true,point,route:[point]};return true;}
 }
 return goal(round,a,point,{track:true});
}
// Move between the grass and the lanes. A pupil takes several continuous
// running strides before choosing another activity, independently of the class.
function fieldVisit(round,a){
 const t=PLAYGROUND_LAYOUT.track;
 // Alternate ordinary grass breaks with a look at one of the two signs.
 // Stand on the grass side so a resting group never blocks a lane.
 if(a._fieldVisits>0&&a._fieldVisits%2===1){
  const sign=PLAYGROUND_LAYOUT.notices[a.x>t.cx?0:1];
  const point={x:sign.x-Math.sin(sign.yaw)*1.65,z:sign.z+round._range(-2,2)};
  if(goal(round,a,point,{grass:true,face:sign}))return true;
 }
 for(let i=0;i<4;i++){
  const point={x:t.cx+round._range(-.78,.78)*t.innerRadius,z:t.cz+round._range(-1,1)*(t.straightHalf+t.innerRadius*.46)};
  if(!round._blocked(point.x,point.z,.23)&&goal(round,a,point,{grass:true}))return true;
 }
 return false;
}
function chooseExercise(round,a){
 if(a._laneLegs>0){a._laneLegs--;return roam(round,a);}
 a._laneLegs=Math.floor(round._range(7,18));
 if(fieldVisit(round,a)){a._fieldVisits=(a._fieldVisits||0)+1;return true;}
 return roam(round,a);
}
export function startFieldWalkers(round){
 const occupied=round.students.filter(a=>a.isPlayer||a.networkHuman);
 for(const a of round.students){
  if(a.isPlayer||a.networkHuman)continue;
  const t=PLAYGROUND_LAYOUT.track;
  for(let tries=0;tries<80;tries++){
   const x=t.cx+round._range(-13,13),z=t.cz+round._range(-22,22);
   if(round._blocked(x,z,.24)||occupied.some(o=>Math.hypot(o.x-x,o.z-z)<.9))continue;
   Object.assign(a,{x,z});break;
  }
  Object.assign(a,{seated:false,seatId:null,visible:true,mood:'walking'});occupied.push(a);
  a._laneLegs=round._random()<.5?Math.floor(round._range(7,18)):0;
  if(a.isTeammate)roam(round,a);else chooseExercise(round,a);
 }
}
export function walkFieldBeforeClass(round,a,dt){
 if(a.isPlayer||a.networkHuman||round._restrained(a))return;
 if(!a._outdoorGoal)chooseExercise(round,a);
 if(a._outdoorGoal&&round._follow(a,a._outdoorGoal.route,normalWalkSpeed(a,round.map),dt,.2))a._outdoorGoal=null;
 a.mood='walking';
}
function stop(a){a.holding=false;a._drawerOpen=false;a._computerActive=false;a.studyBookHeld=false;}
function goal(round,a,point,extra){
 const route=round._walkRoute(a,point,.2);
 if(!route.length&&distance(a,point)>.12)return false;
 a._outdoorGoal={...extra,point,route};return true;
}
function chooseSupply(round,a){
 const choices=PLAYGROUND_LAYOUT.vending.map(v=>({
  point:vendingApproach(v),visit:{vendingId:v.id},
  cost:distance(a,v)+round.students.filter(o=>o!==a&&(o._outdoorGoal?.vendingId===v.id||distance(o,v)<2)).length*12
 }));
 for(const [cartId,c] of PLAYGROUND_LAYOUT.coolers.entries()){
  if(!cartHasFood(round,cartId)||round.students.some(o=>o!==a&&(o._outdoorGoal?.cartId===cartId||distance(o,c)<1.6)))continue;
  const point={x:c.x+.90*Math.sin(c.yaw),z:c.z+.90*Math.cos(c.yaw)};
  choices.push({point,visit:{cartId},cost:distance(a,point)+(a._lastCart===cartId?12:0)});
 }
 for(const choice of choices.sort((x,y)=>x.cost-y.cost))if(goal(round,a,choice.point,choice.visit))return true;
 return false;
}
function cartHasFood(round,id){
 return round.coolerSlots.slice(id*3,id*3+3).some(s=>s.action);
}
function leaveSupply(round,a,source){
 const side=a.id%2?1:-1;
 for(const offset of [side*4,-side*4,side*7,-side*7]){
  const point={x:source.x+Math.sin(source.yaw)*(3+a.id%3),z:source.z+offset};
  if(goal(round,a,point,{leaveVending:true}))break;
 }
 a.pitch=0;a._decisionAt=round.elapsed;
}
function visitCart(round,a,g){
 const id=g.cartId,cart=PLAYGROUND_LAYOUT.coolers[id];
 const free=[0,1,2].map(i=>3*id+i).filter(i=>round.coolerSlots[i].action);
 // Human players can still take the item or shut the lid during this pause.
 if(g.pickAt==null&&free.length){
  if(!round.coolerLids[id]&&!setCoolerOpen(round,true,id,a))return;
  g.pickAt=round.elapsed+.65;g.slot=free[Math.floor(round._random()*free.length)];
 }
 if(round.coolerLids[id]&&free.includes(g.slot)){
  const point=coolerPoint(g.slot);
  a.yaw=Math.atan2(point.x-a.x,point.z-a.z);a.pitch=.56;
  if(round.elapsed<g.pickAt){a._outdoorGoal=g;a.mood='standing';return;}
  if(takeCooler(round,g.slot,a)){a._lastCart=id;leaveSupply(round,a,cart);return;}
 }
 a.pitch=0;a._outdoorAt=round.elapsed+1;
}
export function advancePlaygroundPupil(round,a,dt){
 if(round.map!=='playground'||a.isPlayer||a.networkHuman)return false;
 // Keep a held action alive between the shared AI decision ticks.
 if(a.isTeammate&&!a._outdoorGoal&&!a.mapActivity&&round.elapsed>=(a._restUntil||0)&&a._slots.some(s=>s.action))return false;
 stop(a);
 if(a._outdoorGoal){
  const g=a._outdoorGoal;
  if(round._follow(a,g.route,normalWalkSpeed(a,round.map),dt,.2)){
   a._outdoorGoal=null;
   if(g.grass&&!a.isTeammate){
    a._outdoorAt=round.elapsed+round._range(1.3,4.5);
    if(g.face)a.yaw=Math.atan2(g.face.x-a.x,g.face.z-a.z);
   }
   if(g.cartId!=null){visitCart(round,a,g);return true;}
   if(g.vendingId){
    if(round._collectVendingFood(a,g.vendingId)){
     leaveSupply(round,a,PLAYGROUND_LAYOUT.vending.find(v=>v.id===g.vendingId));
    }else if(round._pressVendingButton(a,g.vendingId)){
     a._outdoorGoal=g;a.mood='standing';return true;
    }a._decisionAt=round.elapsed;
   }
  }
  a.mood=a.mapActivity?'hanging':'walking';return true;
 }
 if(a.mapActivity){
  if(!a.isTeammate||round.elapsed<(a._restUntil||0)||round.elapsed<(a._outdoorAt??(a.id%5+2)))return true;
  releaseMapActivity(round,a);
 }
 if(a.isTeammate&&round.elapsed>=(a._restUntil||0)){
  if(a._slots.some(s=>s.action))return false; // Shared consumption/evidence/scoring, never free points.
  if(round.elapsed<(a._outdoorAt||0))return true;
  a._outdoorAt=round.elapsed+2;
  if(chooseSupply(round,a))return true;
 }else{
  if(round.elapsed>=(a._outdoorAt||0))a._outdoorAt=chooseExercise(round,a)?0:round.elapsed+1;
 }
 a.mood='standing';return true;
}

// Stable per match, independent of the stream used to pick activities.
export function poolWalkSpeed(round,a){
 const mix=Math.imul((round.seed||0)+a.id*37,0x9e3779b1)>>>0;
 return normalWalkSpeed(a,round.map)*(.85+.14*(mix/4294967296));
}
export function advancePoolPupil(round,p,dt){
 if(p.isPlayer||p.networkHuman||p.seated||p._returnRoute||p._heldSource||p.mapActivity)return false;
 if(round.stage!=='class')return true;
 const trip=p._poolTrip;
 if(trip){
  if(round._follow(p,trip.route,poolWalkSpeed(round,p),dt,.2)){
   p._poolTrip=null;
   if(trip.item!=null)takeLoose(round,trip.item,p);
   p._poolWalkAt=round.elapsed+round._range(3,9);
  }
  p.mood='walking';
  return true;
 }
 p.mood='standing';
 if(round.elapsed<(p._poolWalkAt??(3+p.id*.55)))return true;
 p._poolWalkAt=round.elapsed+round._range(3,9);
 const food=p.isTeammate&&[...round.groundItems.values()].filter(i=>i.poolSource==='snack'&&i.action!=='gum').sort((a,b)=>distance(a,p)-distance(b,p))[0];
 const target=food||{x:round._range(-20,-3.7),z:p.z<0?round._range(-8.5,-7.25):round._range(6.3,7.75)};
 const route=round._walkRoute(p,target,.2);
 if(route.length)p._poolTrip={route,item:food?.id};
 return true;
}
