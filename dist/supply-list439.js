// Portable supplies for the current floors. Data only: shared with the room
// worker. Art work, the school entrance and their exclusive loot are absent.
function food(name, points, grip, noise = .65) {
  return Object.freeze({name, label:'吃'+name, points, grip, duration:1.6, risk:1, noise, food:true});
}
function vial(name) {
  return Object.freeze({...food(name,1,'drink',.5), label:'喝'+name, liquid:true});
}
function tool(name,label,duration,grip) {
  return Object.freeze({name,label,duration,grip,points:0,risk:1.15,noise:.15,tool:true});
}
export const SUPPLIES = Object.freeze({
  dragonFruit:food('火龙果',3,'burger'),
  coconutPowder:food('椰子壳粉',3,'drink'),
  steamedBun:food('包子',1,'burger'),
  cakeSlice:food('蛋糕',1,'burger'),
  drumstick:food('鸡腿',1,'drink'),
  fries:food('薯条',1,'drink'),
  friedChicken:food('炸鸡桶',2,'burger'),
  invisibility:vial('隐身药水'),
  shrink:vial('缩小药水'),
  blowpipe:tool('吹箭','发射吹箭',0,'drink'),
  fakeBell:tool('假下课铃','按下假下课铃',1.6,'snack'),
  drone:tool('无人机遥控器','放飞无人机',1,'drink'),
  tongs:tool('钳子','夹住同学',0,'drink'),
  examKey:tool('老师的答案卡','阅读答案卡',1.6,'snack')
});
export const SUPPLY_IDS = Object.freeze(Object.keys(SUPPLIES));
export const EXTRA_FOODS = Object.freeze(SUPPLY_IDS.filter(k=>SUPPLIES[k].food));
export const SUPPLY_LABELS = Object.freeze(Object.fromEntries(SUPPLY_IDS.map(k=>[k,SUPPLIES[k].name])));
export const isSupply = id=>Object.hasOwn(SUPPLIES,id);
export const isVial = id=>id==='invisibility'||id==='shrink';
export const isDrink = id=>id==='drink'||isVial(id);
export const isStaining = id=>id==='dragonFruit'||id==='coconutPowder';
export const GADGETS = Object.freeze(['invisibility','shrink','blowpipe','drone','tongs']);
// A single draw partitions the unit interval. A miss must only yield
// food, never a second opportunity to roll an older gadget.
export const TOOL_CHANCE=.10;
export const TOOL_GUARANTEE=15;

// Reuse the original die. On a guaranteed drop, map its food interval
// uniformly onto the tool interval without consuming an extra random draw.
function guaranteedRoll(roll){
  return roll<TOOL_CHANCE?roll:(roll-TOOL_CHANCE)/(1-TOOL_CHANCE)*TOOL_CHANCE;
}
// Called once per actual mixed refill. The source is the physical drawer,
// cart, machine or other stock owner, shared by every client of this round.
export function refillRoll(round,source,roll){
  const streaks=round._toolMisses;
  const count=(streaks.get(source)||0)+1;
  if(roll<TOOL_CHANCE||count>=TOOL_GUARANTEE){
    streaks.delete(source);
    return guaranteedRoll(roll);
  }
  streaks.set(source,count);
  return roll;
}
export const DRAWER_TOOLS=Object.freeze(['phone','smoke','flash','ink']);
const indoor=[...GADGETS,'fakeBell'];
const fullGear=[...DRAWER_TOOLS,...indoor];
const fieldGear=[...GADGETS,'smoke','flash'];
const rareFood=['dragonFruit','coconutPowder'];
const shelf={
  classroom:fullGear,night:fullGear,tiered:fullGear,hotpot:fullGear,exam:fullGear,bus:fullGear,
  dorm:indoor,toilet:indoor,cleanup:DRAWER_TOOLS
};
export const hasDrawerTools=map=>!!shelf[map]?.length;
const foodRefills={classroom:.018,night:.019,tiered:.020,cleanup:.028};
function toolAt(roll,pool,pick=roll/TOOL_CHANCE){
  if(roll>=TOOL_CHANCE||!pool?.length)return null;
  return pool[Math.min(pool.length-1,Math.floor(pick*pool.length))];
}
export function supplyRoll(map,roll,refill,index=0,pick){
  // Opening stock uses the established food and basic tool lists. New
  // equipment enters the same pool on refill. Lockers start with food.
  const pool=refill?shelf[map]:null;
  const tool=toolAt(roll,pool,pick);
  if(tool)return tool;
  const rare=map==='toilet'?(refill ? .007 : .010):
    foodRefills[map]?(refill?foodRefills[map]:index===2 ? .030 : .028):0;
  const at=roll-(pool?TOOL_CHANCE:0);
  return at<rare*2?rareFood[Math.floor(at/rare)]:null;
}
// Never replace a winning tool roll with food when one compartment of
// the same cart already contains that tool.
export function outdoorReward(roll,occupied){
  const pool=occupied?.length?fieldGear.filter(k=>!occupied.includes(k)):fieldGear;
  return toolAt(roll,pool);
}
export function cleaningReward(bin,roll){
  const tool=toolAt(roll,GADGETS);
  if(tool||bin)return tool;
  if(roll<TOOL_CHANCE+.008)return rareFood[roll<TOOL_CHANCE+.004?0:1];
  return null;
}
export function cleaningFoodStart(bin){return TOOL_CHANCE+(bin?0:.008);}
// The same belt slot and lap must resolve to the same pickup on all peers.
// Distribute the five buffet dishes over both belts in the starting circuit.
// The two starter runs keep the established slots, including the cola on
// the right. Later draws are indexed by physical slot AND circuit so that
// the renderer, room, guests and a delayed click always agree.
const initial=['steamedBun','cakeSlice','fries','banana','burger','drink','drumstick','friedChicken','chips','snack'];
const buffetWeight={snack:750,chips:750,burger:380,steamedBun:750,cakeSlice:750,drumstick:750,fries:750,
  friedChicken:750,dragonFruit:220,coconutPowder:220,drink:130,gum:250,banana:400};
const computerWeight={drink:67,invisibility:67,shrink:67,blowpipe:67,fakeBell:67,drone:67,
  tongs:92,smoke:164,flash:164,banana:180};
export const BUFFET_MENU=Object.freeze([...Object.keys(buffetWeight),...fullGear]);
export const LAB_REWARDS=Object.freeze(Object.keys(computerWeight));
function picker(weights){
  const items=Object.entries(weights);
  const total=items.reduce((n,[,weight])=>n+weight,0);
  return roll=>{
    let at=total*roll;
    for(const [kind,weight] of items)if((at-=weight)<0)return kind;
    return items.at(-1)[0];
  };
}
const beltPick=picker(buffetWeight),labPick=picker(computerWeight);
function mealRoll(id,lap){
  let hash=(Math.imul(lap,0x9e3779b9)+Math.imul(id+1,0x27d4eb2d))>>>0;
  hash=Math.imul(hash^(hash>>>16),0x7feb352d);
  hash=Math.imul(hash^(hash>>>15),0x846ca68b);
  return ((hash^(hash>>>16))>>>0)/4294967296;
}
// Each belt wraps its five positions in descending order. Reconstruct the
// run since the last natural hit, including the current miss. Each complete
// group of 15 had a guaranteed tool. Reads and late joins never advance it.
const beltSize=initial.length/2;
function beltGuarantee(id,lap){
  const slot=id%beltSize,base=id-slot,ordinal=lap*beltSize-slot;
  if(ordinal<TOOL_GUARANTEE)return false;
  let misses=1;
  for(;misses<ordinal;misses++){
    const prev=slot+misses;
    if(mealRoll(base+prev%beltSize,lap-Math.floor(prev/beltSize))<TOOL_CHANCE)break;
  }
  return misses%TOOL_GUARANTEE===0;
}
export function mealAt(id,lap) {
  if(!lap)return initial[id];
  if(!Number.isSafeInteger(lap)||lap<0)return null;
  let roll=mealRoll(id,lap);
  if(roll>=TOOL_CHANCE&&beltGuarantee(id,lap))
    roll=guaranteedRoll(roll);
  return toolAt(roll,fullGear)??beltPick((roll-TOOL_CHANCE)/(1-TOOL_CHANCE));
}
export function earnLabReward(round,p,game,row=null) {
  if(round.map!=='computer'||p._officeChair||!p.seated||(!p.isPlayer&&!p.networkHuman))return;
  const slot=p._slots?.[0];
  if(!slot||slot.temporary||slot.prize||slot.heldBy!=null||round.workshop==='curse')return;
  const chance=game==='snake'?.179:game==='tetris'?.15:.10;
  const bricks=game==='bricks'&&p._arcades?.bricks;
  if(bricks&&(!Number.isInteger(row)||(bricks.rewarded?.[row]||0)>=2))return;
  if(round._supplyRoll()>=chance)return;
  const prize=labPick(round._supplyRoll());
  if(bricks){
    bricks.rewarded??=[];
    bricks.rewarded[row]=(bricks.rewarded[row]||0)+1;
  }
  // Keep one physical compartment. Save untouched ordinary food to return
  // after the prize, and never replace a held item or a pending reward.
  if(slot.action)slot.underPrize=slot.action;
  slot.prize=true;slot.action=prize;slot.progress=0;slot.readyAt=0;
  round._events.push({type:'lab-prize',recipientId:p.id,studentId:p.id,action:prize});
}
export function restoreLabFood(slot) {
  delete slot.prize;
  const action=slot.underPrize;
  delete slot.underPrize;
  return action?{id:slot.id,action,progress:0,readyAt:0}:null;
}
export const EFFECT_TIME=Object.freeze({stain:8,potion:30,drone:30,dart:5});
export const SMALL_SCALE=.38;
export const CLAW_USES=3;
export const DRONE_REACH=1.5;
export const MAX_DART_RANGE=40;
const inputOps=new Set(['up','down','level','cancel','use','close','exit','release']);
export function validSupplyArgs(args){
  return Array.isArray(args)&&args.length===1&&inputOps.has(args[0]);
}
