import {lockedWaste} from './cleanup215.js?v=campus-337&rev=454';
import {outdoorReward,TOOL_CHANCE,refillRoll} from './supply-list439.js?v=campus-439&rev=454';
import {drawEnergy} from './workshop-items309.js?v=campus-309&rev=309';
import {simulateLooseItems,distanceToItem,launchIngredient} from './loose-rigid-body200.js?v=campus-334&rev=454';
import {createSmokeProjectile} from './smoke-physics.js?v=campus-334&rev=454';
import {actorEyePosition} from './classroom-layout.js?v=campus-334&rev=454';
import {PLAYGROUND_LAYOUT,vendingPoint,CART} from './playground-layout70.js?v=campus-299&rev=449';

const foods=['snack','drink','burger','noodles','chips','gum'];
export const COOLER=PLAYGROUND_LAYOUT.cooler;
// The same transforms drive the visible supply stock, AI aim and reach.
const coolerSlots=[[.252,-.044,-.020],[-.148,-.131,1.561],[-.390,.217,1.694]];
function cartPoint(cart,side,y,front){
 const sin=Math.sin(cart.yaw),cos=Math.cos(cart.yaw);
 return {x:cart.x+cos*side+sin*front,y,z:cart.z-sin*side+cos*front};
}
export function coolerPoint(i){
 const cart=PLAYGROUND_LAYOUT.coolers[Math.floor(i/3)],[x,z,angle]=coolerSlots[i%3];
 return {...cartPoint(cart,x,CART.floor+GROUND_ITEM_ANCHOR,z),yaw:cart.yaw+angle+(i===1?Math.PI:0)};
}
export function coolerLidPoint(id,open,p){
 const cart=PLAYGROUND_LAYOUT.coolers[id],s=cart.hinge;
 const dx=p.x-cart.x,dz=p.z-cart.z;
 const along=s*(dx*Math.cos(cart.yaw)-dz*Math.sin(cart.yaw));
 // Reach the middle half to lift a closed cover. Measuring from its
 // nearest corner would allow opening the next cart from this one.
 if(!open){
  const grip=Math.min(CART.half/2,Math.max(-CART.half/2,along));
  return cartPoint(cart,s*grip,CART.rim+CART.lid/2,0);
 }
 // The chest itself and its folded cover both work for closing.
 if(along<CART.half)return cartPoint(cart,s*Math.max(-CART.half,along),CART.rim,0);
 const tilt=CART.tilt;
 const reach=Math.min(2*CART.half,Math.max(0,(along-CART.half)/Math.cos(tilt)));
 return cartPoint(cart,s*(CART.half+reach*Math.cos(tilt)),CART.rim+CART.lid/2-reach*Math.sin(tilt),0);
}
export function nextSnack(round,occupied,source){
 const draw=round._random(),roll=source?refillRoll(round,source,draw):draw;
 const supply=outdoorReward(roll,occupied);
 if(supply)return supply;
 const r=(roll-TOOL_CHANCE)/(1-TOOL_CHANCE);
 const banana=.09/.95;
 if(r<banana)return 'banana';
 return foods[Math.min(foods.length-1,Math.floor((r-banana)/(1-banana)*foods.length))];
}
// Resting extents of the game meshes, measured in their ground orientation (mm).
import {GROUND_ITEM_ANCHOR,GROUND_ITEM_SCALE} from './ground-item-size191.js?v=campus-274&rev=274';
export {GROUND_ITEM_SCALE};
const footprints={
 dragonFruit:[127,132,161],coconutPowder:[95,95,107],steamedBun:[126,83,125],
 cakeSlice:[100,100,129],drumstick:[92,86,170],fries:[162,70,175],
 friedChicken:[149,104,149],invisibility:[72,72,188],shrink:[72,72,188],
 blowpipe:[38,38,291],fakeBell:[146,33,164],drone:[71,50,219],
 tongs:[176,32,218],examKey:[115,3,184],jar:[90,91,94],
 energySmall:[114,114,114],energyMedium:[114,114,114],energyLarge:[114,114,114],
 snack:[119,25,209],chips:[126,72,174],noodles:[124,41,169],drink:[88,88,132],
 burger:[155,141,155],banana:[130,55,121],garlic:[61,60,68],gum:[130,17,55],
 lunch:[220,54,160],hotpotPlate:[220,92,142],hotpotBite:[53,48,105],foodWaste:[128,30,145],
 pen:[20,24,175],phone:[112,19,208],smoke:[91,88,201],flash:[105,94,211],
 plunger:[280,830,280],ink:[86,98,125],bananaPeel:[153,145,116]
};
const wasteFootprints={dragonFruit:[133,43,147],coconutPowder:[90,91,94],snack:[119,25,163],chips:[126,72,138],noodles:[124,41,134],drink:[88,88,121],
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
const schoolPlunger=footprints.plunger.map(v=>v/GROUND_ITEM_SCALE);
function extent(item,map){
 if(map==='toilet'&&item.action==='plunger')return schoolPlunger;
 return item.action==='foodWaste'?(wasteFootprints[item.dish]||wasteFootprints.chips):(dishFootprints[item.action+'-'+item.dish]||footprints[item.action]||footprints.snack);}
export function canPick(round,p,point){
 return p._drawnSlot==null&&!point?.tossed&&!lockedWaste(round,point)&&canReach(round,p,point);
}
function canReach(round,p,point){
 if(p._shadow||!point||round.status!=='playing'||round.paused||p.id<0||round._restrained(p)||p.mapActivity)return false;
 return withinPickupReach(p,round.map,point)&&round._clearWallSegment(p,point);
}
export function withinPickupReach(p,map,point){
 if(!point||p.seated&&point.action==='plunger')return false;
 const eye=actorEyePosition(p,map);
 const distance=point.action?distanceToItem(eye,point,extent(point,map)):Math.hypot(eye.x-point.x,eye.y-point.y,eye.z-point.z);
 return distance<2.50;
}
export function equipLoose(round,p,action,dish){
 p._slots=[{id:0,action,dish,readyAt:Infinity,progress:0,temporary:true,heldBy:p.id}];
 p._selectedSlot=p._drawnSlot=0;p._heldSource={loose:true,...(dish?{dish}:{})};p._drawerOpen=false;
 p.action=action;p.progress=0;p.holding=false;p._usingOfficeStock=false;
 if(p===round.player){round.selected=action;round.holding=false;}
}
export function takeLoose(round,id,p=round.player){
 const body=round.groundItems.get(id);
 if(!body||!canPick(round,p,body))return false;
 round.groundItems.delete(id);
 equipLoose(round,p,body.action,body.dish);
 if(body.action==='examKey')p._slots[0].question=body.question;
 if(body.action==='tongs'&&body.grabs)p._slots[0].grabs=body.grabs;
 if(round.map==='bus'&&body.restroomSeatId!=null)p._heldSource.restroomSeatId=body.restroomSeatId;
 if(body.action==='plunger')p._heldSource.toolHome=body;
 if(body.action==='pen'){
  p._penTaken=true;p._penMode='twirling';p._penSeatId=body.penSeatId;
  if(Number.isInteger(body.penSeatId)){
   round.penOwners.set(body.penSeatId,p.id);p._heldSource={office:false,seatId:body.penSeatId,deskId:null};
  }
 }
 return true;
}
export function setCoolerOpen(round,open,id=0,p=round.player){
 if(typeof open!=='boolean'||round.map!=='playground'||!Number.isInteger(id)||id<0||id>=round.coolerLids.length||open&&p._drawnSlot!=null||!canReach(round,p,coolerLidPoint(id,round.coolerLids[id],p)))return false;
 round.coolerLids[id]=open;return true;
}
export function takeCooler(round,id,p=round.player){
 if(round.map!=='playground'||!Number.isInteger(id)||id<0||id>=round.coolerSlots.length||!round.coolerLids[Math.floor(id/3)]||!canPick(round,p,coolerPoint(id)))return false;
 const slot=round.coolerSlots[id];if(!slot.action)return false;
 equipLoose(round,p,slot.action,null);slot.action=null;slot.readyAt=round._sessionElapsed+3;return true;
}
// Ground props use the same support anchor as the loose rigid bodies.
export function stockBusLunch(round){
 for(const [x,z,yaw] of [[11.27,-15.28,.18],[11.82,-15.19,-.23]]){
  const id=round.nextGroundId++;
  round.groundItems.set(id,{id,action:'lunch',x,y:.70+GROUND_ITEM_ANCHOR,z,yaw,busDeck:0,
    spinX:0,spinZ:0,settled:true});
 }
}
export function spawnLoose(round,p,action,dish,dispenser=null){
 const id=round.nextGroundId++,body=createSmokeProjectile(p,id,0,round.map,round.layout);
 if(dispenser){
  // Align the long edge with the slot so even a snack packet clears
  // the side walls before it tumbles onto the pavement.
  const mouth=vendingPoint(dispenser,'outlet'),yaw=dispenser.yaw+(round._random()-.5)*.16;
  const speed=1.87+round._random()*.14;
  Object.assign(body,{...mouth,vx:Math.sin(yaw)*speed,vy:.43,vz:Math.cos(yaw)*speed});
  if(action==='banana')body.spinX=1.16;
 }else{body.vx=Math.sin(p.yaw||0)*1.1;body.vz=Math.cos(p.yaw||0)*1.1;body.vy=.1;}
 if(round.map==='bus')body.busDeck=p.busDeck??0;
 const yaw=dispenser?dispenser.yaw+(round._random()-.5)*.15:(p.yaw||0)+round._random()*Math.PI*2;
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
export function dropLoose(round,toss=false){
 const p=round.player,slot=p._slots[p._drawnSlot];if(p._shadow||!slot?.action||round._restrained(p)||!round._inputAllowed())return false;
 if(slot.action==='plunger'&&putPlungerBack(round,p))return true;
 const body=spawnLoose(round,p,slot.action,slot.dish);
 if(toss)launchIngredient(round,p,body);
 if(slot.action==='examKey')body.question=slot.question;
 if(slot.action==='tongs'&&slot.grabs)body.grabs=slot.grabs;
 if(round.map==='bus'){
  const source=p._heldSource,stockId=source?.seatId??source?.restroomSeatId;
  if(round.seats[stockId]?.surface==='toilet')body.restroomSeatId=stockId;
 }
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
  if(round.workshop==='curse'&&i%3===2){slot.action=drawEnergy(round);continue;}
  const base=i-i%3,occupied=round.coolerSlots.slice(base,base+3).map(s=>s.action),result=nextSnack(round,occupied,PLAYGROUND_LAYOUT.coolers[base/3]);
  const choices=foods.filter(k=>!occupied.includes(k));
  slot.action=occupied.includes(result)?choices[Math.floor(round._random()*choices.length)]:result;
 }
 simulateLooseItems(round,dt,extent);
}
