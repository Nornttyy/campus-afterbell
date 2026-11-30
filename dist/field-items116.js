import {createSmokeProjectile,stepSmokeProjectile} from './smoke-physics.js?v=campus-117&rev=199';
import {actorEyePosition} from './classroom-layout.js?v=campus-117&rev=199';
import {PLAYGROUND_LAYOUT,vendingPoint} from './playground-layout70.js?v=campus-117&rev=196';

const foods=['snack','drink','burger','noodles','chips','gum'];
export const COOLER=PLAYGROUND_LAYOUT.cooler;
export function coolerPoint(i){
 const cart=PLAYGROUND_LAYOUT.coolers[Math.floor(i/3)],side=(1-i%3)*.39;
 return {x:cart.x+Math.cos(cart.yaw)*side+Math.sin(cart.yaw)*.10,y:.87,z:cart.z-Math.sin(cart.yaw)*side+Math.cos(cart.yaw)*.10};
}
export function nextSnack(round){
 const r=round._random();
 if(r<.025)return 'flash';
 if(r<.05)return 'smoke';
 if(r<.14)return 'banana';
 return foods[Math.min(foods.length-1,Math.floor((r-.14)/.86*foods.length))];
}
// Resting extents of the game meshes, measured in their ground orientation (mm).
import {GROUND_ITEM_SCALE} from './ground-item-size191.js?v=campus-117&rev=199';
export {GROUND_ITEM_SCALE};
const footprints={
 snack:[119,25,209],chips:[126,72,174],noodles:[124,41,169],drink:[88,88,132],
 burger:[155,141,155],banana:[130,55,121],garlic:[61,60,68],gum:[130,17,55],
 lunch:[220,54,160],hotpotPlate:[220,92,142],hotpotBite:[53,48,105],foodWaste:[128,30,145],
 pen:[20,24,175],phone:[112,19,208],smoke:[91,88,201],flash:[105,94,211],
 plunger:[280,830,280],ink:[86,98,125],bananaPeel:[153,145,116]
};
const wasteFootprints={snack:[119,25,163],chips:[126,72,138],noodles:[124,41,134],drink:[88,88,121],
 burger:[155,20,155],banana:footprints.bananaPeel,lunch:[220,19,160],hotpotBite:[220,9,142]};
const dishFootprints={
 'hotpotBite-beef':[53, 48, 105],
 'hotpotBite-cabbage':[79, 14, 150],
 'hotpotBite-meatball':[66, 67, 66],
 'hotpotBite-lotus':[93, 9, 93],
 'hotpotBite-luncheon':[181, 19, 105],
 'hotpotBite-shiitake':[71, 60, 68],
 'hotpotPlate-beef':[220, 92, 142],
 'hotpotPlate-cabbage':[220, 28, 142],
 'hotpotPlate-meatball':[220, 73, 142],
 'hotpotPlate-lotus':[220, 24, 142],
 'hotpotPlate-luncheon':[220, 24, 142],
 'hotpotPlate-shiitake':[220, 65, 142],
};
// Cache scaled millimetre measurements once, outside the collision loop.
for(const shape of new Set([...Object.values(footprints),...Object.values(wasteFootprints),...Object.values(dishFootprints)])){
 for(let axis=0;axis<3;axis++)shape[axis]*=GROUND_ITEM_SCALE;
}
function extent(item){return item.action==='foodWaste'?(wasteFootprints[item.dish]||wasteFootprints.chips):(dishFootprints[item.action+'-'+item.dish]||footprints[item.action]||footprints.snack);}
function overlap(a,b){
 const [aw,,ad]=extent(a),[bw,,bd]=extent(b),ay=a.yaw||0,by=b.yaw||0;
 const dx=b.x-a.x,dz=b.z-a.z,cs=Math.abs(Math.cos(ay-by)),sn=Math.abs(Math.sin(ay-by));
 // Separating axes of both rotated rectangular footprints.
 for(const [yaw,w,d,ow,od] of [[ay,aw,ad,bw,bd],[by,bw,bd,aw,ad]]){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  if(Math.abs(c*dx-s*dz)*2000>=w+ow*cs+od*sn ||
     Math.abs(s*dx+c*dz)*2000>=d+ow*sn+od*cs)return false;
 }
 return true;
}
// A pile is stable while the combined centre of mass of each supported
// branch falls within the contact patch underneath it.
const topFraction={lunch:.94,phone:.94,gum:.9,hotpotPlate:.83,snack:.68,noodles:.74,chips:.60,burger:.48,foodWaste:.58};
const mass={drink:330,burger:145,phone:175,lunch:270,snack:35,noodles:45,chips:40,gum:13,foodWaste:5};
function insideFace(x,z,body,fraction){
 const [w,,d]=extent(body),a=body.yaw||0,dx=x-body.x,dz=z-body.z;
 return Math.abs(dx*Math.cos(a)-dz*Math.sin(a))*2000<w*fraction&&
  Math.abs(dx*Math.sin(a)+dz*Math.cos(a))*2000<d*fraction;
}
function stableOn(x,z,item,base){
 const flat=topFraction[base.action];
 return flat&&insideFace(x,z,base,flat)&&insideFace(x,z,item,.98);
}
function releaseLoad(bodies,id){
 const queue=[id];
 for(let i=0;i<queue.length;i++)for(const child of bodies.values())if(child.supportId===queue[i]){
  child.settled=false;delete child.supportId;queue.push(child.id);
 }
}
function checkPile(bodies,newTop){
 let child=newTop,total=0,mx=0,mz=0;
 // Walk toward ground, including sibling loads on broad trays.
 function weigh(body,skip){
  const m=mass[body.action]||50;total+=m;mx+=m*body.x;mz+=m*body.z;
  for(const other of bodies.values())if(other.supportId===body.id&&other!==skip)weigh(other,null);
 }
 for(let previous=null;child?.supportId!=null;){
  const base=bodies.get(child.supportId);if(!base)break;
  weigh(child,previous);
  if(!stableOn(mx/total,mz/total,child,base)){
   releaseLoad(bodies,child.id);delete child.supportId;
   child.slideAngle=Math.atan2(mz/total-base.z,mx/total-base.x);slideOff(child,base);return;
  }
  previous=child;child=base;
 }
}
function slideOff(item,base){
 const dx=item.x-base.x,dz=item.z-base.z,length=Math.hypot(dx,dz);
 // Keep lateral momentum across contacts with adjacent packages.
 // Recomputing the direction at every edge can trap items between two cans.
 if(item.slideAngle==null)item.slideAngle=length>.005?Math.atan2(dz,dx):(item.id*2.39996+base.id*1.618);
 item.vx=Math.cos(item.slideAngle)*.82;item.vz=Math.sin(item.slideAngle)*.82;item.vy=0;item.settled=false;
}
export function canPick(round,p,point){
 if(!point||round.status!=='playing'||round.paused||p.id<0||p._drawnSlot!=null||round._restrained(p)||p.mapActivity)return false;
 const eye=actorEyePosition(p,round.map);
 let dx=eye.x-point.x,dy=eye.y-point.y,dz=eye.z-point.z;
 if(point.action){
  const [w,h,d]=extent(point),angle=point.yaw||0,c=Math.cos(angle),s=Math.sin(angle);
  const x=Math.abs(dx*c-dz*s),z=Math.abs(dx*s+dz*c);
  dx=Math.max(0,x-w/2000);dz=Math.max(0,z-d/2000);
  dy=Math.max(0,Math.abs(dy+.075-h/2000)-h/2000);
 }
 return Math.hypot(dx,dy,dz)<2.50&&round._clearWallSegment(p,point);
}
function equip(round,p,action,dish){
 p._slots=[{id:0,action,dish,readyAt:Infinity,progress:0,temporary:true,heldBy:p.id}];
 p._selectedSlot=p._drawnSlot=0;p._heldSource={loose:true,...(dish?{dish}:{})};p._drawerOpen=false;
 p.action=action;p.progress=0;p.holding=false;p._usingOfficeStock=false;
 if(p===round.player){round.selected=action;round.holding=false;}
}
export function takeLoose(round,id,p=round.player){
 const body=round.groundItems.get(id);
 if(!body||!canPick(round,p,body))return false;
 round.groundItems.delete(id);
 releaseLoad(round.groundItems,id);
 equip(round,p,body.action,body.dish);
 if(body.action==='plunger')p._heldSource.toolHome=body;
 if(body.action==='pen'){
  p._penTaken=true;p._penMode='twirling';p._penSeatId=body.penSeatId;
  if(Number.isInteger(body.penSeatId)){
   round.penOwners.set(body.penSeatId,p.id);p._heldSource={office:false,seatId:body.penSeatId,deskId:null};
  }
 }
 return true;
}
export function setCoolerOpen(round,open,id=0){
 if(typeof open!=='boolean'||round.map!=='playground'||!Number.isInteger(id)||id<0||id>=round.coolerLids.length||!canPick(round,round.player,coolerPoint(id*3+1)))return false;
 round.coolerLids[id]=open;return true;
}
export function takeCooler(round,id){
 if(round.map!=='playground'||!Number.isInteger(id)||id<0||id>=round.coolerSlots.length||!round.coolerLids[Math.floor(id/3)]||!canPick(round,round.player,coolerPoint(id)))return false;
 const slot=round.coolerSlots[id];if(!slot.action)return false;
 equip(round,round.player,slot.action,null);slot.action=null;slot.readyAt=round._sessionElapsed+3;return true;
}
export function spawnLoose(round,p,action,dish,dispenser=null){
 const id=round.nextGroundId++,body=createSmokeProjectile(p,id,0,round.map,round.layout);
 if(dispenser){
  const mouth=vendingPoint(dispenser,'pickup'),yaw=dispenser.yaw+(round._random()-.5)*1.1;
  Object.assign(body,{x:mouth.x,y:.39,z:mouth.z,vx:Math.sin(yaw)*(1.1+round._random()),vy:1.3,vz:Math.cos(yaw)*1.7});
 }else{body.vx=Math.sin(p.yaw||0)*1.1;body.vz=Math.cos(p.yaw||0)*1.1;body.vy=.1;}
 const yaw=(p.yaw||0)+round._random()*Math.PI*2;
 Object.assign(body,{action,dish,yaw,origin:dispenser?.id});round.groundItems.set(id,body);return body;
}
export function putPlungerBack(round,p=round.player){
 const home=p._heldSource?.toolHome,slot=p._slots?.[p._drawnSlot];
 if(!home||slot?.action!=='plunger')return false;
 round.groundItems.set(home.id,home);
 p._slots=[];p._drawnSlot=null;p._selectedSlot=0;p.holding=false;p.progress=0;p.action=null;
 round._finishHeldItem(p);
 if(p===round.player){round.selected=p._slots[0]?.action||'snack';round.holding=false;}
 return true;
}
export function dropLoose(round){
 const p=round.player,slot=p._slots[p._drawnSlot];if(!slot?.action||round._restrained(p)||!round._inputAllowed())return false;
 if(slot.action==='plunger'&&putPlungerBack(round,p))return true;
 const body=spawnLoose(round,p,slot.action,slot.dish);
 if(slot.action==='pen'){
  body.penSeatId=p._penSeatId;p._slots.splice(p._drawnSlot,1);
  if(Number.isInteger(body.penSeatId))round.penOwners.set(body.penSeatId,null);
  p._penTaken=false;p._penSeatId=null;p._penMode=null;p._selectedSlot=0;
 }
 delete slot.heldBy;slot.action=null;slot.progress=0;slot.readyAt=round.elapsed+(round.map==='computer'&&!p._usingOfficeStock?round.tuning.labRefill:round.tuning.deskRefill);
 p._drawnSlot=null;p.holding=false;p._eating=false;p.progress=0;round.holding=false;round._finishHeldItem(p);
 if(!p.seated){p._slots=[];p._selectedSlot=0;}p.action=null;round.selected=p._slots[p._selectedSlot]?.action||'snack';return true;
}
export function advanceLoose(round,dt){
 if(round.map==='playground')for(const [i,slot] of round.coolerSlots.entries())if(!slot.action&&round._sessionElapsed>=slot.readyAt){
  const base=i-i%3,occupied=round.coolerSlots.slice(base,base+3).map(s=>s.action),result=nextSnack(round);
  const choices=foods.filter(k=>!occupied.includes(k));
  slot.action=occupied.includes(result)?choices[Math.floor(round._random()*choices.length)]:result;
 }
 if(!round.groundItems.size)return;
 const moving=[];for(const item of round.groundItems.values())if(!item.settled)moving.push(item);
 if(!moving.length)return;
 // The sleeping bodies form a spatial index for the few items still falling.
 const bins=new Map(),key=(x,z)=>x+','+z;
 function index(item){const k=key(Math.floor(item.x/.35),Math.floor(item.z/.35));if(!bins.has(k))bins.set(k,[]);bins.get(k).push(item);}
 for(const item of round.groundItems.values())if(item.settled)index(item);
 for(const item of moving){
  const from=item.y,[w,h,d]=extent(item),angle=item.yaw||0,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
  const half={x:(c*w+s*d)/2000,y:h/2000,z:(s*w+c*d)/2000};
  // The render anchor is 75 mm above the base. Sweep the actual package
  // through walls and floors about its physical centre instead.
  item.y+=half.y-.075;stepSmokeProjectile(item,dt,round.layout,half);item.y-=half.y-.075;
  if(from>=item.y){
   const x=Math.floor(item.x/.35),z=Math.floor(item.z/.35);let support=null,highest=-Infinity;
   for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const b of bins.get(key(x+dx,z+dz))||[]){
    if(!b.settled||!overlap(item,b))continue;
    const top=b.y+extent(b)[1]/1000;
    if(top>highest&&item.y<=top&&from+extent(item)[1]/1000>=b.y+.001){
     support=b;highest=top;
    }
   }
   if(support){
    if(from>=highest-.009){
     item.y=highest;
     if(stableOn(item.x,item.z,item,support)){
      item.supportId=support.id;item.vx=item.vy=item.vz=0;item.settled=true;checkPile(round.groundItems,item);
     }else slideOff(item,support);
    }else slideOff(item,support);
   }
  }
  if(item.settled){delete item.slideAngle;index(item);}
 }
}
