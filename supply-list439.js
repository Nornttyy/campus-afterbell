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
const fullGear = [...GADGETS,'fakeBell'];
const rareFood = ['dragonFruit','coconutPowder'];
const shelf = Object.freeze({
  classroom:fullGear, night:fullGear, tiered:fullGear, dorm:fullGear,
  hotpot:fullGear, toilet:fullGear, exam:fullGear, bus:fullGear
});
// A rare roll is separate from the ordinary drawer stream. A miss means
// the existing pick for this desk / lap is retained without remapping.
const foodRefills={classroom:.018,night:.019,tiered:.020,cleanup:.028};
export function supplyRoll(map,roll,refill,index=0) {
  const choices=shelf[map];
  const rare=map==='toilet'?(refill ? .007 : .010):
    foodRefills[map]?(refill ? foodRefills[map] : index===2 ? .030 : .028):0;
  const tools=refill&&choices ? (map==='night' ? .013 : map==='hotpot'||map==='classroom' ? .014 : .0125) : 0;
  const end=rare*2+tools*(choices?.length||0);
  if(roll<rare*2)return rareFood[Math.floor(roll/rare)];
  if(roll<end)return choices[Math.min(choices.length-1,Math.floor((roll-rare*2)/tools))];
  return null;
}
// The trolley, vending outlet and cleanup bins never dispense the indoor bell.
export function outdoorReward(roll) {
  return roll<.075?GADGETS[Math.min(4,Math.floor(roll/.015))]:null;
}
export function cleaningReward(bin,roll) {
  const gear=outdoorReward(bin?roll:roll*5);
  if(gear||bin)return gear;
  if(roll<.023)return rareFood[roll<.019?0:1];
  return null;
}
// The same belt slot and lap must resolve to the same pickup on all peers.
// Distribute the five buffet dishes over both belts in the starting circuit.
// The two starter runs keep the established slots, including the cola on
// the right. Later draws are indexed by physical slot AND circuit so that
// the renderer, room, guests and a delayed click always agree.
const initial=['steamedBun','cakeSlice','fries','banana','burger','drink','drumstick','friedChicken','chips','snack'];
const buffetWeight={snack:750,chips:750,burger:380,steamedBun:750,cakeSlice:750,drumstick:750,fries:750,
  friedChicken:750,dragonFruit:220,coconutPowder:220,drink:130,gum:250,phone:670,smoke:350,flash:330,ink:300,
  banana:400,invisibility:125,shrink:125,blowpipe:125,drone:125,tongs:125,fakeBell:125};
const computerWeight={drink:67,invisibility:67,shrink:67,blowpipe:67,fakeBell:67,drone:67,
  tongs:92,smoke:164,flash:164,banana:180};
export const BUFFET_MENU=Object.freeze(Object.keys(buffetWeight));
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
export function mealAt(id,lap) {
  if(!lap)return initial[id];
  let hash=(Math.imul(lap,0x9e3779b9)+Math.imul(id+1,0x27d4eb2d))>>>0;
  hash=Math.imul(hash^(hash>>>16),0x7feb352d);
  hash=Math.imul(hash^(hash>>>15),0x846ca68b);
  return beltPick(((hash^(hash>>>16))>>>0)/4294967296);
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
const inputOps=new Set(['up','down','level','cancel','use','exit','release']);
export function validSupplyArgs(args){
  return Array.isArray(args)&&args.length===1&&inputOps.has(args[0]);
}
