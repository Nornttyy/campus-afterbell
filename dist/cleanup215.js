// Classroom coordinates. The corridor bin sits outside the rear classroom door.
export const broomHooks=Array.from({length:8},(_,i)=>({x:-6.46,y:.92,z:-4.9+i*1.27}));
export const cleaningBins=[{x:-2.7,y:.66,z:8.24,yaw:Math.PI},{x:7.94,y:.66,z:-2.70,yaw:Math.PI/2}];
export const cleanupRules=Object.freeze({sweepSeconds:5,binSeconds:2,binCooldown:22,litterRespawn:45,scorePerBag:0});
const wrappers=['snack','chips','noodles'];
const finds=['snack','drink','chips','noodles'];
function floorItem(round,point,action,dish){
 const id=round.nextGroundId++;
 const item={id,action,dish,x:point.x,z:point.z,y:action==='drink'?.070:.048,yaw:round._random()*Math.PI*2,spinX:0,spinZ:0,settled:true,map:'cleanup'};
 round.groundItems.set(id,item);return item;
}
function placeLitter(round,site){
 const item=floorItem(round,site,'foodWaste',site.dish);
 item.litterSite=site;site.next=Infinity;return item;
}
export function createCleanup(round){
 const sites=round.seats.filter((_,i)=>i%2===0).map(seat=>{
  const side=round._random()<.5?-.73:.73;
  return {x:seat.deskX+side*Math.cos(seat.yaw),z:seat.deskZ-side*Math.sin(seat.yaw)};
 });
 sites.push({x:-5.94,z:-4.65},{x:-5.82,z:-4.02},{x:-6.11,z:-.61},{x:-5.97,z:-2.32},{x:.12,z:2.2},{x:7.93,z:4.9},{x:8.34,z:-3.7});
 for(const site of sites){site.dish=wrappers[Math.floor(round._random()*wrappers.length)];placeLitter(round,site);}
 return {sites,bins:[null,null],drawers:{},cleaned:0};
}
export function cleanupKey(id){return typeof id==='string'&&/^(sweep-[1-9]\d{0,9}|bin-[01]|hook-[0-7]|return-broom|clean-(?:drawer|stock)-\d{1,2})$/.test(id);}
export function cleanDuration(id,tuning={}){
 if(id?.startsWith('sweep-'))return tuning.sweepSeconds??cleanupRules.sweepSeconds;
 if(id?.startsWith('bin-'))return tuning.binSeconds??cleanupRules.binSeconds;
 return 2;
}
export function removeLitter(round,item){
 if(item?.litterSite)item.litterSite.next=round._sessionElapsed+(round.tuning?.litterRespawn??cleanupRules.litterRespawn);
}
export function restockLitter(round){
 for(const site of round.cleanup.sites)if(site.next<=round._sessionElapsed)placeLitter(round,site);
}
function lookingAt(p,point,eye,slack){
 const x=point.x-eye.x,y=point.y-eye.y,z=point.z-eye.z,d=Math.hypot(x,y,z);
 const pitch=p.pitch||0,c=Math.cos(pitch);
 return d<=2.55&&(x*Math.sin(p.yaw)*c-y*Math.sin(pitch)+z*Math.cos(p.yaw)*c)/Math.max(d,.001)>slack;
}
export function cleanupTarget(round,p,id,eye){
 if(!round.cleanup||p.id<0||!round._inputAllowed()||round.stage==='dismissal'||p.seated||round._restrained(p))return null;
 if(id==='return-broom'){if(p.broomHook==null)return null;id='hook-'+p.broomHook;}
 const index=Number(id.split('-').at(-1));
 let point,slack=.88;
 if(id.startsWith('sweep-')){
  point=round.groundItems.get(index);if(p.broomHook==null||p._drawnSlot!=null||!point?.litterSite)return null;
  slack=.975;
 }else if(id.startsWith('bin-')){
  point=cleaningBins[index];if(round.cleanup.bins[index]!=null&&round._sessionElapsed<round.cleanup.bins[index]+(round.tuning?.binCooldown??cleanupRules.binCooldown))return null;
 }else if(id.startsWith('hook-')){
  point=broomHooks[index];if(round.students.some(s=>s!==p&&s.broomHook===index)||p.broomHook!=null&&p.broomHook!==index)return null;
 }else if(id.startsWith('clean-drawer-')||id.startsWith('clean-stock-')){
  const seat=round.seats[index];if(!seat||p._drawnSlot!=null)return null;
  const drawer=round.cleanup.drawers[index],d=id.startsWith('clean-stock-')?.65:drawer?.open?.8:.40;
  if(id.startsWith('clean-stock-')&&(!drawer?.open||!drawer.stock))return null;
  point={x:seat.deskX-Math.sin(seat.yaw)*d,z:seat.deskZ-Math.cos(seat.yaw)*d,y:.71};
 }else return null;
 return point&&lookingAt(p,point,eye,slack)&&round._clearWallSegment(p,point)?point:null;
}
export function setCleanupTool(p,id){
 if(id==='return-broom'||p.broomHook!=null){p.broomHook=null;return true;}
 p.broomHook=Number(id.slice(5));return true;
}
export function finishCleaning(round,p,id,point){
 const bin=id.startsWith('bin-');
 if(bin){round.cleanup.bins[Number(id.slice(4))]=round._sessionElapsed;}
 else{if(!round.groundItems.delete(point.id))return;removeLitter(round,point);round.cleanup.cleaned++;}
 const points=round.tuning?.scorePerBag??cleanupRules.scorePerBag;
 if(!bin&&points>0&&round.stage==='class'&&round._team.has(p.id)){
  round._creditScore(p,points);
  if(round.score>=round.target)round._finish('won','mischief');
 }
 const where=bin?{x:point.x+.55*Math.sin(point.yaw),z:point.z+.55*Math.cos(point.yaw)}:point;
 floorItem(round,where,finds[Math.floor(round._random()*finds.length)]);
 round._events.push({type:bin?'cleanup-bin':'cleanup-find',recipientId:p.id});
}
// Ambient pupils sweep independently. They leave the finite supply of playable pickups for the participants.
export function advanceJanitor(round,p,dt){
 if(p.isPlayer||p.networkHuman||p.seated)return false;
 const now=round._sessionElapsed;
 if(p._cleanUntil==null){p._cleanUntil=now+1+(p.id%7)*.67;p._cleanAt={x:p.x+.25,z:p.z+.51};}
 if(now<p._cleanUntil){p.mood='standing';return true;}
 if(p.isTeammate&&p._drawnSlot==null&&p._cleanAt&&round._localRisk(p)<.52){
  // Classmates can discover food in the same finite wrappers as human pupils.
  const item=[...round.groundItems.values()].find(i=>i.litterSite&&Math.hypot(i.x-p.x,i.z-p.z)<1.15);
  if(item){finishCleaning(round,p,'sweep-'+item.id,item);const found=round.nextGroundId-1;round.collectCleanupFind(p,found);}
 }
 if(!p._cleanRoute){
  const seat=round.seats[Math.floor(round._random()*round.seats.length)];
  p._cleanRoute=round._walkRoute(p,seat);p._cleanAt=null;p._cleanDeadline=now+12;
 }
 if(round._follow(p,p._cleanRoute,1.16,dt)||now>p._cleanDeadline){
  p._cleanRoute=null;p._cleanUntil=now+2.2+round._random()*3.5;
  p._cleanAt={x:p.x+.62*Math.sin(p.yaw),z:p.z+.62*Math.cos(p.yaw)};
 }
 return true;
}
export function cleaningHands(round,p){
 if(!round.cleanup||p.caught||round._restrained(p)||p.seated)return null;
 const npc=!p.isPlayer&&!p.networkHuman&&p!==round.player;
 if(p.broomHook==null&&(!npc||!p._cleanUntil))return null;
 const use=round.fixtureUses.get(p),target=use?.id.startsWith('sweep-')?round.groundItems.get(Number(use.id.slice(6))):npc?p._cleanAt:null;
 return {kind:'broom',bodyYaw:p.yaw||0,x:p.x,z:p.z,base:p.jumpHeight||0,occupied:p._drawnSlot!=null,
  target:target?{x:target.x,z:target.z}:null,age:target?(use?.elapsed??(round._sessionElapsed+p.id*.37)):0};
}
