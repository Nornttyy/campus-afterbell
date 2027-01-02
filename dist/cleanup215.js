import {HALL,endBounds,officePlan} from './campus-ends.js?v=campus-101&rev=461';
import {cleaningReward,cleaningFoodStart,refillRoll} from './supply-list439.js?v=campus-439&rev=454';
import {GROUND_ITEM_ANCHOR} from './ground-item-size191.js?v=campus-274&rev=274';
// Board 01, 01:30 and 03:20–03:25. Two hooks under each bank of windows.
// The same normal locates the rack, its front and the return interaction.
export const broomHooks=Object.freeze([1,-1].flatMap(side=>
 [-4.90,-4.10,2.64,3.44].map(z=>Object.freeze({x:side===1?-6.46:7.01,y:.92,z,yaw:side*Math.PI/2}))));
export const broomApproach=b=>({x:b.x+.72*Math.sin(b.yaw),z:b.z});
// Preserve the corridor bin ID. The two classroom bins flank the rear display.
export const cleaningBins=Object.freeze([
 {x:-2.70,y:.66,z:8.24,yaw:Math.PI},
 {x:11.93,y:.66,z:-6.55,yaw:-Math.PI/2},
 {x:2.10,y:.66,z:8.24,yaw:Math.PI}
].map(Object.freeze));
// The two floor signs face both directions along the hall. One shared
// footprint drives the moulded feet, actor clearance and dropped items.
export const cautionSigns=Object.freeze([
 {id:'bell',x:HALL.minX+.405,z:1.99,yaw:-.05},
 {id:'window',x:HALL.maxX-.43,z:3.81,yaw:.08}
].map(s=>Object.freeze({...s,width:.51,depth:.55,height:.87})));
export const cleanupRules=Object.freeze({sweepSeconds:5,binSeconds:2,binCooldown:22,litterRespawn:45,scorePerBag:0});
// The item location decides availability, even when reached through a door.
// Normal food and classroom stations keep their existing rules.
const office=endBounds(officePlan);
const inside=(area,p)=>p.x>=area.minX&&p.x<=area.maxX&&p.z>=area.minZ&&p.z<=area.maxZ;
function cleaningAreaClosed(state,point){
 return state.stage!=='class'&&(inside(HALL,point)||state.map==='cleanup'&&inside(office,point));
}
// The contextual prompt and the persistent controls must agree. A packet
// reached through a doorway can still be on the classroom side.
export function showBroomUse(state,target){
 const p=state.player;
 if(!state.cleanup||p.broomHook==null||!cleaningAreaClosed(state,p))return true;
 if(state.drawer?.drawnSlot!=null||p.burpReadyLeft>0||p.captivity==='bound')return true;
 const item=target?.litter&&state.groundItems?.find(i=>i.id===target.id);
 return !!item&&!lockedWaste(state,item);
}
export function lockedWaste(state,item){
 // The washroom can also leave loose wrappers on the school corridor.
 // The coach has its own decks at overlapping world coordinates.
 return item?.action==='foodWaste'&&state.map!=='bus'&&cleaningAreaClosed(state,item);
}
export function lockedBin(state,index){
 return !cleaningBins[index]||cleaningAreaClosed(state,cleaningBins[index]);
}
const wrappers=['snack','chips','noodles'];
function floorItem(round,point,action,dish,yaw=round._random()*Math.PI*2){
 const id=round.nextGroundId++;
 const item={id,action,dish,x:point.x,z:point.z,y:GROUND_ITEM_ANCHOR,yaw,spinX:0,spinZ:0,settled:true,map:'cleanup'};
 round.groundItems.set(id,item);return item;
}
function placeLitter(round,site,yaw,point=site){
 const item=floorItem(round,point,'foodWaste',site.dish,yaw);
 item.litterSite=site;site.next=Infinity;return item;
}
export function createCleanup(round){
 const sites=round.seats.filter((_,i)=>i%2===0).map(seat=>{
  // Use the aisle in front of a leg. Between paired desks there's often
  // less room than the width of even one packet, let alone a broom head.
  const side=round._random()<.5?-.48:.48;
  return {x:seat.deskX+side*Math.cos(seat.yaw)-.75*Math.sin(seat.yaw),
          z:seat.deskZ-side*Math.sin(seat.yaw)-.75*Math.cos(seat.yaw)};
 });
 sites.push({x:-5.94,z:-4.65},{x:-5.82,z:-4.02},{x:-6.11,z:-.61},{x:-5.97,z:-2.32},{x:.12,z:2.2},{x:7.93,z:4.9},{x:8.34,z:-3.7});
 for(const site of sites){site.dish=wrappers[Math.floor(round._random()*wrappers.length)];placeLitter(round,site);}
 // The two long aisles, the front row and the window return have clear
 // floor space. Keep the hall scatter off the door arcs and bin drop row.
 const scatter=[
  [-1.87,5.07],[-1.53,1.48],[-1.93,-2.86],[2.46,4.20],[2.12,.17],[2.37,-4.49],
  [-3.33,-6.72],[4.31,-6.31],
  [10.83,8.91],[9.78,3.31],[11.55,-1.43],[9.85,-6.14],
  // Append so earlier packets retain their IDs, positions, wrappers and yaw.
  // Cross aisles, outer desk ends and the board-side walk.
  [-4.56,4.51],[3.41,2.06],[4.32,-.50],[-.36,-3.32],[6.25,-4.15],[-.73,-7.55],
  // Corridor, outside classroom and office door sweeps.
  [11.44,5.64],[8.84,.12],[10.10,-3.46],[9.04,-10.59],
  // Staffroom, on the approach sides of the desks and beside the shelves.
  [8.78,-15.09],[10.85,-15.92],[11.54,-18.10],[12.66,-16.80],[12.93,-14.28],[15.52,-13.43]
 ];
 // Give the extra scatter its own seed so it cannot reroll the original
 // wrappers, first tool find, or the classmates' opening decisions.
 let seed=(round.seed^0x715a33f9)>>>0;
 const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
 for(const [x,z] of scatter){
  const site={x:x+(random()-.5)*.44,z:z+(random()-.5)*.62,dish:wrappers[Math.floor(random()*wrappers.length)]};
  sites.push(site);placeLitter(round,site,random()*Math.PI*2);
 }
 return {sites,bins:cleaningBins.map(()=>null),drawers:{},cleaned:0};
}
export function cleanupKey(id){return typeof id==='string'&&/^(sweep-[1-9]\d{0,9}|bin-[0-2]|hook-[0-7]|return-broom|clean-(?:drawer|open|close|stock)-(?:0|[1-9]\d?))$/.test(id);}
export function cleanDuration(id,tuning={}){
 if(id?.startsWith('sweep-'))return tuning.sweepSeconds??cleanupRules.sweepSeconds;
 if(id?.startsWith('bin-'))return tuning.binSeconds??cleanupRules.binSeconds;
 return 2;
}
// Finish the shared attempt in one step, even with immediate replenishment.
function clearAttempts(round,id){
 for(const [actor,use] of round.fixtureUses)if(use.id===id)round.fixtureUses.delete(actor);
}
export function removeLitter(round,item){
 if(!item?.litterSite)return;
 clearAttempts(round,'sweep-'+item.id);
 item.litterSite.next=round._sessionElapsed+(round.tuning?.litterRespawn??cleanupRules.litterRespawn);
}
// Sweeping leaves the prize where the old wrapper was. Never move it, and
// always search from the original site so repeated refills cannot drift.
const directions=[[1,0],[-1,0],[0,1],[0,-1]];
const diagonals=directions.map(([x,z])=>[(x+z)*Math.SQRT1_2,(x-z)*Math.SQRT1_2]);
const alternatives=[...directions,...diagonals];
function refillSpot(round,site,ignore=null){
 function free(point){
  for(const item of round.groundItems.values()){
   if(item!==ignore&&Math.hypot(point.x-item.x,point.z-item.z)<.52)return false;
  }
  return true;
 }
 function reachable(point){
  if(round._blocked(point.x,point.z,.22))return false;
  return directions.some(([x,z])=>{
   const from={x:point.x+x*.82,z:point.z+z*.82};
   return !round._blocked(from.x,from.z,.20)&&round._clearWallSegment(from,point);
  });
 }
 if(free(site)&&reachable(site))return site;
 const area=inside(office,site)?office:inside(HALL,site)?HALL:null;
 for(const radius of (ignore?[.61,.96,1.28,1.61]:[.61,.96])){
  for(const [dx,dz] of alternatives){
   const point={x:site.x+radius*dx,z:site.z+radius*dz};
   if(area ? !inside(area,point) : point.x>=HALL.minX)continue;
   if(!free(point)||!round._clearWallSegment(site,point))continue;
   if(round.cleanup.sites.some(other=>other!==site&&Math.hypot(other.x-point.x,other.z-point.z)<.53))continue;
   if(reachable(point))return point;
  }
 }
}
// At the bell, desks can move across an existing packet. Keep its ID,
// wrapper and refill timer, and relocate its site once without rerolling.
export function clearCleanupAisles(round){
 for(const item of round.groundItems.values()){
  const site=item.litterSite;
  if(!site||site.x>=HALL.minX||!round._blocked(site.x,site.z,.22))continue;
  const point=refillSpot(round,site,item);
  if(!point)continue;
  item.x=site.x=point.x;
  item.z=site.z=point.z;
 }
}
export function restockLitter(round){
 for(const site of round.cleanup.sites){
  if(site.next>round._sessionElapsed)continue;
  const point=refillSpot(round,site);
  if(!point){site.next=round._sessionElapsed+1;continue;}
  site.dish=wrappers[(wrappers.indexOf(site.dish)+1)%wrappers.length];
  placeLitter(round,site,undefined,point);
 }
}
const fixtureReach=2.55;
// Local dimensions of the mounted GLBs in cleanup-view215. Keep the narrow
// handle separate from the bristles so a ray beside the shaft still misses.
const rackParts=[
 {minX:-.034,maxX:.034,minY:.29,maxY:1.403,minZ:-.034,maxZ:.034},
 {minX:-.281,maxX:.281,minY:.023,maxY:.30,minZ:-.063,maxZ:.063}
];
const binParts=[{minX:-.372,maxX:.372,minY:0,maxY:1.052,minZ:-.32,maxZ:.32}];
function hitsFixture(p,point,eye,parts,segmentBox){
 const x=eye.x-point.x,z=eye.z-point.z,c=Math.cos(point.yaw),s=Math.sin(point.yaw);
 const from={x:x*c-z*s,y:eye.y,z:x*s+z*c};
 const yaw=p.yaw-point.yaw,pitch=p.pitch||0,h=fixtureReach*Math.cos(pitch);
 const to={x:from.x+h*Math.sin(yaw),y:from.y-fixtureReach*Math.sin(pitch),z:from.z+h*Math.cos(yaw)};
 return parts.some(box=>segmentBox(from,to,box)!==null);
}
function lookingAt(p,point,eye,slack,reachable){
 const x=point.x-eye.x,y=point.y-eye.y,z=point.z-eye.z,d=Math.hypot(x,y,z);
 const pitch=p.pitch||0,c=Math.cos(pitch);
 return (reachable??d<=fixtureReach)&&(x*Math.sin(p.yaw)*c-y*Math.sin(pitch)+z*Math.cos(p.yaw)*c)/Math.max(d,.001)>slack;
}
function binReady(round,i){
 if(lockedBin(round,i))return false;
 const last=round.cleanup.bins[i];
 return last==null||round._sessionElapsed>=last+(round.tuning?.binCooldown??cleanupRules.binCooldown);
}
export function cleanupSnapshot(round){
 const {bins,cleaned,drawers}=round.cleanup;
 const inUse=new Set(Array.from(round.fixtureUses.values(),use=>use.id));
 return {bins:[...bins],cleaned,
  searching:bins.map((_,i)=>inUse.has('bin-'+i)),
  ready:bins.map((_,i)=>binReady(round,i)),
  drawers:Object.fromEntries(Object.entries(drawers).map(([k,v])=>[k,{...v}]))};
}
export function cleanupTarget(round,p,id,eye,segmentBox,withinPickupReach){
 if(!round.cleanup||p.id<0||!round._inputAllowed()||round.stage==='dismissal'||p.seated||round._restrained(p))return null;
 if(id==='return-broom'){if(p.broomHook==null)return null;id='hook-'+p.broomHook;}
 const index=Number(id.split('-').at(-1));
 let point,parts,reachable,slack=.88;
 if(id.startsWith('sweep-')){
  point=round.groundItems.get(index);if(p.broomHook==null||p._drawnSlot!=null||!point?.litterSite||lockedWaste(round,point))return null;
  // The on-screen pickup and sweep actions target the same packet surface.
  reachable=withinPickupReach(p,round.map,point);
  slack=.975;
 }else if(id.startsWith('bin-')){
  if(!binReady(round,index))return null;
  point=cleaningBins[index];parts=binParts;
 }else if(id.startsWith('hook-')){
  point=broomHooks[index];if(round.students.some(s=>s!==p&&s.broomHook===index)||p.broomHook!=null&&p.broomHook!==index)return null;
  if(p.broomHook==null)parts=rackParts;
 }else if(id.startsWith('clean-')){
  const seat=round.seats[index];if(!seat||p._drawnSlot!=null&&!id.startsWith('clean-close-'))return null;
  const drawer=round.cleanup.drawers[index],d=(id.startsWith('clean-stock-')?.60:drawer?.open?.8:.40)*(seat.unit??1);
  if(id.startsWith('clean-stock-')&&(!drawer?.open||!drawer.stock))return null;
  point={x:seat.deskX-Math.sin(seat.yaw)*d,z:seat.deskZ-Math.cos(seat.yaw)*d,y:.71};
 }else return null;
 // Preserve aim tolerance at the anchor. Also accept a direct hit on a
 // visible end of the tool or near face of the bin, using the same reach.
 if(!point||!(lookingAt(p,point,eye,slack,reachable)||parts&&hitsFixture(p,point,eye,parts,segmentBox)))return null;
 return round._clearWallSegment(p,point)?point:null;
}
export function setCleanupTool(p,id){
 if(id==='return-broom'||p.broomHook!=null){p.broomHook=null;return true;}
 p.broomHook=Number(id.slice(5));return true;
}
function binFind(round,bin,reward){
 const s=Math.sin(bin.yaw),c=Math.cos(bin.yaw);
 const front={x:bin.x+.55*s,z:bin.z+.55*c};
 // Leave the original pickup spot first in line. A full packet spans up
 // to 39 cm diagonally, and replenishment must not bury an earlier find.
 for(const side of [0,-.41,.41]){
  const pt={x:front.x+side*c,z:front.z-side*s};
  if(round._blocked(pt.x,pt.z,.2))continue;
  if([...round.groundItems.values()].some(i=>i.y<.4&&Math.hypot(i.x-pt.x,i.z-pt.z)<.4))continue;
  return floorItem(round,pt,reward);
 }
 // Full row: let normal loose-item physics settle the next drop.
 return Object.assign(floorItem(round,front,reward),{age:0,y:.72,vx:s*.9,vy:0,vz:c*.9,settled:false});
}
export function finishCleaning(round,p,id,point){
 const bin=id.startsWith('bin-');
 if(cleaningAreaClosed(round,point))return;
 if(bin){clearAttempts(round,id);round.cleanup.bins[Number(id.slice(4))]=round._sessionElapsed;}
 else{if(!round.groundItems.delete(point.id))return;removeLitter(round,point);round.cleanup.cleaned++;}
 const points=round.tuning?.scorePerBag??cleanupRules.scorePerBag;
 if(!bin&&points>0&&round.stage==='class'&&round._team.has(p.id)){
  round._creditScore(p,points);
  if(round.score>=round.target)round._finish('won','mischief');
 }
 // Among the ordinary finds keep the one-in-four drink chance. A new packet should be visibly
 // different from the wrapper that was just removed at the same position.
 const packets=bin?wrappers:wrappers.filter(kind=>kind!==point.dish);
 // A cleaner's successful searches share a streak, independent of the bots.
 const roll=refillRoll(round,p,round._random()),supply=cleaningReward(bin,roll);
 const left=cleaningFoodStart(bin),other=(roll-left)/(1-left);
 const reward=supply||(other<.25?'drink':packets[Math.floor((other-.25)/.75*packets.length)]);
 const find=bin?binFind(round,point,reward):floorItem(round,point,reward);
 if(!p.isPlayer&&!p.networkHuman&&!p.isTeammate)find.sharedDiscovery=true;
 if(p.isPlayer||p.networkHuman)round._events.push({type:bin?'cleanup-bin':'cleanup-find',recipientId:p.id});
 return find;
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function walkTo(round,p,point,task){
 if(round._blocked(point.x,point.z,.20))return false;
 const route=round._walkRoute(p,point,.20);
 if(!route.length&&distance(p,point)>.04)return false;
 p._cleanJob={...task,route,deadline:round._sessionElapsed+16};
 p.pitch=0;
 return true;
}
function waitingAtRack(round,p,hook){
 return round.students.some(o=>o!==p&&(o.broomHook===hook||o._cleanJob?.hook===hook));
}
function canLeaveDiscovery(round){
 // In student games, ordinary classmates can uncover a snack for the players.
 // Count work already in progress too, so the first group cannot clear the room.
 let count=0;
 for(const item of round.groundItems.values())if(item.sharedDiscovery)count++;
 for(const o of round.students){
  if(o.isTeammate&&!o.networkHuman&&!o.isPlayer)return false;
  if(!o.networkHuman&&!o.isPlayer&&(o._cleanJob?.kind==='packet'||round.fixtureUses.get(o)?.id.startsWith('sweep-')))count++;
 }
 return count<2;
}
function chooseJob(round,p){
 const now=round._sessionElapsed;
 // Keep the rack usable at the start of class instead of sending everyone
 // through the same narrow aisle on the first frame.
 if(p.broomHook==null&&now>=(p._borrowAfter||0)&&
    !round.students.some(o=>o!==p&&o._cleanJob?.kind==='borrow'&&now-o._cleanJob.started<.7)){
  // Leave two hooks for players. Walking towards a tool never locks it.
  const free=broomHooks.map((b,hook)=>({...broomApproach(b),hook}))
   .filter(point=>!waitingAtRack(round,p,point.hook))
   .sort((a,b)=>distance(p,a)-distance(p,b));
  // Reserve space for pupils who can discover food even if their turn
  // comes after the rest of the class in the simulation loop.
  const waiting=p.isTeammate?0:round.students.filter(o=>o.isTeammate&&!o.networkHuman&&!o.isPlayer&&
   !round._restrained(o)&&o.broomHook==null&&o._cleanJob?.kind!=='borrow'&&now>=(o._borrowAfter||0)).length;
  if(free.length>2+waiting){
   for(const b of free)if(walkTo(round,p,b,{kind:'borrow',hook:b.hook,started:now}))return;
  }
 }
 if(p.broomHook!=null){
  if(!(p._sweepsLeft>0)){
   const hook=p.broomHook,b=broomHooks[hook];
   if(walkTo(round,p,broomApproach(b),{kind:'return',hook}))return;
  }else if(p.isTeammate||canLeaveDiscovery(round)){
   // Leave the human's current work untouched when selecting a new job.
   const items=[...round.groundItems.values()].filter(i=>i.litterSite&&!lockedWaste(round,i)&&
    !round.students.some(o=>o!==p&&(o._cleanJob?.packet===i.id||round.fixtureUses.get(o)?.id==='sweep-'+i.id||
     (o.isPlayer||o.networkHuman)&&distance(o,i)<1.45)))
    .sort((a,b)=>distance(p,a)-distance(p,b));
   for(const item of items.slice(0,4)){
    const angle=Math.atan2(p.x-item.x,p.z-item.z);
    for(const turn of [0,Math.PI/2,-Math.PI/2,Math.PI]){
     const point={x:item.x+.78*Math.sin(angle+turn),z:item.z+.78*Math.cos(angle+turn)};
     if(round._clearWallSegment(point,item)&&walkTo(round,p,point,{kind:'packet',packet:item.id}))return;
    }
   }
  }
 }
 const seat=round.seats[Math.floor(round._random()*round.seats.length)];
 if(!walkTo(round,p,seat,{kind:'aisle'}))p._cleanWait=now+1;
}
function faceWork(p,target,eye){
 p.yaw=Math.atan2(target.x-p.x,target.z-p.z);
 p.pitch=Math.atan2(eye.y-target.y,distance(p,target));
}
export function advanceJanitor(round,p,dt,eye){
 if(p.isPlayer||p.networkHuman||p.seated)return false;
 const now=round._sessionElapsed,job=p._cleanJob;
 p.mood='standing';
 if(p._drawnSlot!=null||round.fixtureUses.has(p)||now<(p._cleanWait||0))return true;
 if(!job){p._cleanAt=null;chooseJob(round,p);return true;}
 if(job.kind==='collect'){
  if(now<job.at)return true;
  // The same reach, inventory and single-owner checks as manual pickup.
  if(round._localRisk(p)<.52)round.collectCleanupFind(p,job.item);
  p.pitch=0;p._cleanJob=null;return true;
 }
 if(now>job.deadline||(job.kind==='borrow'&&waitingAtRack(round,p,job.hook))||
    (job.kind==='packet'&&!round.groundItems.has(job.packet))){
  p._cleanJob=null;p._cleanWait=now+.3;p.pitch=0;return true;
 }
 if(!round._follow(p,job.route,1.16,dt)){p.mood='walking';return true;}
 p._cleanJob=null;
 if(job.hook!=null){
  faceWork(p,broomHooks[job.hook],eye);
  const id='hook-'+job.hook;
  if(round._fixtureInReach(p,id)){
   setCleanupTool(p,id);
   p._sweepsLeft=job.kind==='borrow'?2:0;
   if(job.kind==='return')p._borrowAfter=now+round._range(7,13);
  }
  p._cleanWait=now+.4;
 }else if(job.kind==='packet'){
  const id='sweep-'+job.packet;
  faceWork(p,round.groundItems.get(job.packet),eye);
  if(round._fixtureInReach(p,id)){
   round.fixtureUses.set(p,{id,elapsed:0});
   p._sweepsLeft--;
  }else p._cleanWait=now+.5;
 }else{
  p._cleanWait=now+round._range(2.2,4);
  if(p.broomHook!=null&&p._sweepsLeft>0){
   for(const side of [Math.sign(-p.x)||1,Math.sign(p.x)||-1]){
    const target={x:p.x+.62*side,y:GROUND_ITEM_ANCHOR,z:p.z};
    if(round._blocked(target.x,target.z,.18)||!round._clearWallSegment(p,target))continue;
    p._sweepsLeft--;p._cleanAt=target;faceWork(p,target,eye);break;
   }
  }
 }
 return true;
}
export function cleaningHands(round,p){
 if(!round.cleanup||p.broomHook==null||p.caught||round._restrained(p)||p.seated)return null;
 const npc=!p.isPlayer&&!p.networkHuman&&p!==round.player;
 const use=round.fixtureUses.get(p),target=use?.id.startsWith('sweep-')?round.groundItems.get(Number(use.id.slice(6))):npc&&round._sessionElapsed<p._cleanWait?p._cleanAt:null;
 return {kind:'broom',bodyYaw:p.yaw||0,x:p.x,z:p.z,base:p.jumpHeight||0,occupied:p._drawnSlot!=null,
  target:target?{x:target.x,z:target.z}:null,age:target?(use?.elapsed??(round._sessionElapsed+p.id*.37)):0};
}
