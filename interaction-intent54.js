import {lockedWaste,lockedBin} from './cleanup215.js?v=campus-337&rev=460';
import {dormSwitch,switchLabel,canSwitchLights} from './dorm-switch439.js?v=campus-439&rev=458';
import {canOpenSchoolDoor} from './school-door-motion65.js?v=campus-92&rev=460';
import {radioAvailable,radioPowerFor,reachesRadio} from './campus-radio93.js?v=campus-337&rev=460';
import {withinSeatReach,withinOfficeReach,OFFICE_CHAIRS,officeChairForDesk} from './classroom-layout.js?v=campus-334&rev=460';
import {reachesSchoolDoor,reachesDormDoor} from './door-interaction54.js?v=campus-334&rev=460';
import {withinPickupReach,coolerPoint,coolerLidPoint} from './field-items116.js?v=campus-337&rev=460';

function canSit(s,id){
 const seat=s.seats?.[id],p=s.player;
 if(!withinSeatReach(p,seat)||s.map==='bus'&&seat.busDeck!==(p.busDeck||0))return false;
 return !s.students?.some(o=>o.id!==p.id&&!o.caught&&(o.seated&&o.seatId===id||o.computer?.active&&o.computer.stationId===id));
}
function canUseOffice(s,chair){
 if(!withinOfficeReach(s.player,chair)||s.role==='teacher'&&s.teacher.carriedId!=null)return false;
 const occupied=o=>o?.id!==s.player.id&&o?.seated&&o.officeChair&&o.officeDeskId===chair.deskId;
 return !s.students?.some(occupied)&&!(s.role!=='teacher'&&occupied(s.teacher));
}
// Keep the crosshair and the held-item hints on the same Q action.
export function isCloseIntent(op){
 if(!op)return false;
 switch(op.method){
  case 'setDoorUse':return op.args[1]===true;
  case 'toggleToiletDoor':return op.args[1]===false;
  case 'setDrawerOpen':case 'setOfficeDrawerOpen':case 'setCoolerOpen':case 'changeRadio':return op.args[0]===false;
  case 'setFixtureUse':return op.args[0]?.startsWith('clean-close-')===true;
  case 'closeSurveillance':return true;
  default:return false;
 }
}
// A key resolves to ONE explicit action. In particular, returning a pen must
// never fall through to opening the drawer underneath the crosshair.
const intent=(method,args,label,hold=false)=>({method,args,label,hold});
function doorIntent(s,target,id,closed){
 if(s.player.seated||s.player.mapActivity||!['seating','class'].includes(s.stage))return null;
 if(target.kind==='dorm-door'){
  if(s.map!=='dorm'||target.open!==closed||!reachesDormDoor(s.player,id,s.dormDoors?.[id],s.doorSwing?.[id]))return null;
 }else if(!canOpenSchoolDoor(s.stage,s,id,closed)||!reachesSchoolDoor(s.player,s,id))return null;
 return intent('setDoorUse',id==='rear'&&!target.doorId?[true,closed]:[true,closed,id],closed?'关门':'开门',true);
}
export function interactionIntent(s,target,key){
 const p=s.player,d=s.drawer||{},carrying=d.drawnSlot!=null,teacher=s.role==='teacher',doorId=target?.doorId||target?.id||'rear';
 const stallSeat=s.map==='toilet'||s.seats?.[p.seatId]?.surface==='toilet';
 const storageDoor=(stallSeat||s.map==='dorm'||s.seats?.[p.seatId]?.surface==='bus-seat')&&!p.officeChair;
 if(s.paused||s.status!=='playing'||s.elevator?.phase==='travel')return null;
 // Stand is independent of the crosshair. A delayed second request must
 // never trigger the nearest-seat lookup used by an unqualified interact.
 if(key==='Space'){
  if(!p.seated||s.stage==='dismissal'||p.caught||p.mapActivity||p.still||p.hiddenInShadow||p.stunLeft>0||['stunned','carried','bound'].includes(p.captivity))return null;
  return intent('interact',['stand'],p.onBed?'下床':'起身');
 }
 if(key==='E'){
  if(s.stage==='dismissal'||p.caught||p.computerActive||p.mapActivity||s.exam?.mode||['stunned','carried','bound'].includes(p.captivity))return null;
  if(target?.kind==='ground-item'&&s.groundItems){
   const item=s.groundItems.find(item=>item.id===target.id);
   if(lockedWaste(s,item)||!withinPickupReach(p,s.map,item))return null;
  }
 }
 if(target?.kind==='dorm-light'){
  const light=dormSwitch(target.id);
  if(!light||key!=='E'||s.map!=='dorm'||!canSwitchLights(s.stage)||p.seated||p.still||p.hiddenInShadow||p.clampId!=null||s.flight)return null;
  return intent('setFixtureUse',[light.id],switchLabel(s.dormLights,light));
 }
 if(s.cleanup&&!teacher&&!p.caught&&(!p.captivity||p.captivity==='free')){
  if(key==='Q'&&target?.id==='hook-'+p.broomHook&&p.broomHook!=null&&!carrying)return intent('setFixtureUse',['return-broom'],'放回扫帚');
  if(target?.kind==='clean-hook'&&key==='E'){
   if(p.broomHook!=null&&target.id!=='hook-'+p.broomHook||s.students?.some(o=>o.id!==p.id&&o.broomHook!=null&&target.id==='hook-'+o.broomHook))return null;
   return intent('setFixtureUse',[target.id],p.broomHook!=null?'放回物品':'拿起扫帚');
  }
  if(target?.kind==='clean-bin'&&key==='E'){
   const index=Number(target.id.split('-').at(-1));
   if(lockedBin(s,index)||s.cleanup.ready?.[index]===false)return null;
   return intent('setFixtureUse',[target.id],'获取物品',true);
  }
  if(target?.kind==='clean-drawer'){
   // Send the desired state. Two players opening the same drawer must
   // never close it on one another when the second request arrives.
   const id=target.id.split('-').at(-1);
   const open=s.cleanup.drawers?.[id]?.open??target.open;
   if(!open&&!carrying&&key==='E')return intent('setFixtureUse',['clean-open-'+id],'打开抽屉');
   if(open&&key==='Q')return intent('setFixtureUse',['clean-close-'+id],'关闭抽屉');
   if(!carrying)return null;
  }
  if(target?.kind==='clean-stock'){
   const id=target.id.split('-').at(-1),drawer=s.cleanup.drawers?.[id];
   if(!drawer?.open)return null;
   if(key==='Q')return intent('setFixtureUse',['clean-close-'+id],'关闭抽屉');
   if(key==='E'&&!carrying&&drawer.stock)return intent('setFixtureUse',[target.id],'拿起');
  }
  if(target?.kind==='ground-item'&&target.litter&&key==='E'&&!carrying)return intent('takeGroundItem',[target.id],'拿起');
 }
 if(target?.kind==='radio'&&radioAvailable(s.map,s.stage)&&reachesRadio(s.map,p,s.radioCorner)){
  const power=radioPowerFor(s.role,s.radio);
  if(power===true&&key==='E')return intent('setFixtureUse',['radio'],s.radio?'换歌':s.cleanup?'打开捣蛋音乐':'打开播音器',true);
  if(power===false&&key==='Q'&&s.teacher?.carriedId==null)return intent('changeRadio',[false],'关闭播音器');
  if(key==='E')return null;
 }
 if((target?.kind==='cooler-lid'||target?.kind==='cooler-item'&&key==='Q')&&!teacher&&!p.caught&&!p.stunLeft&&!p.mapActivity&&!p.hiddenInShadow){
  const id=target.kind==='cooler-item'?Math.floor(target.id/3):target.id??0,open=s.coolerLids?.[id]??s.coolerOpen;
  if(withinPickupReach(p,s.map,coolerLidPoint(id,open,p))){
   if(open&&key==='Q')return intent('setCoolerOpen',id?[false,id]:[false],'关闭');
   if(!open&&!carrying&&key==='E')return intent('setCoolerOpen',id?[true,id]:[true],'打开');
  }
 }
 // Aimed at one's own bunk, Q closes the shutter without returning the
 // held snack. Looking away keeps Q available for returning the snack.
 if(!teacher&&s.stage==='class'&&p.onBed&&target?.kind==='desk'&&!p.caught&&!p.stunLeft){
  const own=!p.lying&&(target.id==null||target.id===p.bedId)&&
    (!carrying||d.canReturn&&d.source?.seatId===p.bedId);
  if(key==='E')return own&&!d.open?intent('setDrawerOpen',[true],'打开柜门'):null;
  if(key==='Q'&&own&&d.open)return intent('setDrawerOpen',[false],'关闭柜门');
 }
 if(key==='Q'){
  if(s.exam?.mode)return intent('setExamMode',['close'],s.exam.mode==='card'?'放回答案卡':'放下红笔');
  if(p.mapActivity)return intent('releaseMapActivity',[],p.mapActivity.kind==='hang'?'松手':'停止疏通');
  if(s.surveillance?.viewing!=null)return intent('closeSurveillance',[],'关闭监控');
  if(p.computerActive||target?.kind==='computer')return null;
  if(p.caught||['stunned','carried','bound'].includes(p.captivity))return null;
  if(teacher&&s.teacher.carriedId!=null)return intent('dropStudent',[s.teacher.carriedId],'放下同学');
  if(target?.kind==='rear-door'&&canOpenSchoolDoor(s.stage,s,doorId,true))return doorIntent(s,target,doorId,true);
  if(target?.open&&s.stage!=='gathering'&&s.stage!=='dismissal'){
   if(target.kind==='dorm-door')return doorIntent(s,target,doorId,true);
   if(target.kind==='toilet-door')return intent('toggleToiletDoor',[target.id,false],'关门');
  }
  if(carrying&&s.selected==='plunger')return intent('dropItem',[],'放回马桶搋子');
  if(carrying&&d.canReturn&&d.source?.meal!=null)return intent('returnItem',[],'放回传送带');
  if(carrying&&d.canReturn&&d.source?.pot!=null)return intent('returnItem',[],'放回锅里');
  if(carrying)return d.canReturn===false||!p.seated?intent('dropItem',[],'放下物品'):intent('returnItem',[],s.selected==='pen'?'放回笔':'放回物品');
  if(teacher&&s.teacher.writing)return intent('setWriting',[false],'停止写字');
  if(target?.kind==='rear-door')return null;
  if(target?.kind==='book'&&p.bookRaised)return intent('setBookRaised',[false],'放下书本');
  if(d.open)return intent(p.officeChair?'setOfficeDrawerOpen':'setDrawerOpen',[false],storageDoor?'关闭柜门':'关闭抽屉');
  if(p.bookRaised)return intent('setBookRaised',[false],'放下书本');
  return null;
 }
 if(key!=='E')return null;
 if(!teacher&&carrying&&s.stage==='class'&&s.map==='hotpot'&&s.selected==='hotpotPlate'&&target?.kind==='hotpot')return intent('hold',[true,target.id],'下锅');
 if(!teacher&&carrying&&s.selected==='plunger'&&target?.kind==='toilet-bowl'&&target.clogged)return !p.seated?intent('startMapActivity',['plunge',target.id],'疏通',true):null;
 if(!teacher&&carrying&&s.stage==='class'&&target?.kind==='toilet-bowl')return target.blocked?null:intent('dropIntoToilet',[target.id],'丢进马桶');
 if(!teacher&&!carrying&&s.stage==='class'){
  if(target?.kind==='cooked-piece')return intent('takeCookedPiece',[target.id,target.piece],'夹起涮菜');
  if(target?.kind==='meal'){
   const {id,lap}=target;
   if(!Number.isSafeInteger(lap)||lap<0||s.mealsTaken?.[id]===lap)return null;
   return intent('takeMeal',[id,lap],'取餐');
  }
  if(target?.kind==='exam-paper')return intent('setExamMode',['paper'],'拿起红笔');
  if(target?.kind==='exam-card')return intent('setExamMode',['card',target.id],'拿起答案卡');
 }
 if(target?.kind==='dorm-door')return doorIntent(s,target,doorId,false);
 if(target?.kind==='toilet-door')return s.stage!=='gathering'&&s.stage!=='dismissal'&&!target.open?intent('toggleToiletDoor',[target.id,true],'开门'):null;
 if(target?.kind==='bed'&&!teacher)return !p.seated&&canSit(s,target.id)?intent('interact',[target.id],'上床'):null;
 if(target?.kind==='vending'&&!teacher&&!carrying&&target.ready){
  return intent('setFixtureUse',[target.id],'获取物品',true);
 }
 if(target?.kind==='ground-item'&&!teacher&&!carrying&&!(p.seated&&target.action==='plunger'))return intent('takeGroundItem',[target.id],s.map==='playground'?'拿起':'拿取');
 if(target?.kind==='cooler-item'&&!teacher&&!carrying){
  const id=target.id,open=s.coolerLids?.[Math.floor(id/3)]??s.coolerOpen;
  return open&&s.coolerSlots?.[id]&&withinPickupReach(p,s.map,coolerPoint(id))?intent('takeCoolerItem',[id],'拿起'):null;
 }
 if(target?.kind==='vending-food'&&!teacher&&!carrying&&target.ready)return intent('collectVendingFood',[target.id],'拿起');
 if(target?.kind==='radar'&&teacher)return s.radar?.ready?intent('enableRadar',[],'启用声音雷达'):null;
 if(target?.kind==='surveillance'&&teacher)return target.installed?intent('viewSurveillance',[target.id],'查看监控'):target.ready?intent('deploySurveillance',[target.id],'启用监控'):null;
 if(carrying&&s.selected==='pen'&&p.seated)return p.officeChair?null:intent('togglePenMode',[],p.penWriting?'转笔':'写字');
 if(target?.kind==='rear-door')return doorIntent(s,target,doorId,false);
 if(target?.kind==='office-chair'){
  const chair=OFFICE_CHAIRS.find(c=>c.id===(target.id||'office-chair'));
  return !p.seated&&canUseOffice(s,chair)?intent('interact',[chair.id],'坐下'):null;
 }
 if(target?.kind==='chair')return !teacher&&!p.seated&&canSit(s,target.id)?intent('interact',[target.id],'坐下'):null;
 if(teacher&&s.stage==='class'){
  if(s.teacher.carriedId!=null)return s.bindPost!=null&&target?.kind==='post'&&target.id===s.bindPost?
   intent('bindStudent',[s.bindPost,s.teacher.carriedId],'绑到木桩'):null;
  if(target?.kind==='release')return intent('releaseBoundStudent',[target.id],'释放同学');
  if(target?.kind==='blackboard')return intent('setWriting',[true],'写板书',true);
  if(target?.kind==='student'&&target.grabReady&&!p.seated)return intent('grabStudent',[target.id],'抓住同学');
 }
 if(!teacher&&target?.kind==='rescue')return intent('setRescue',[target.id],'释放',true);
 if(carrying)return null;
 if(s.stage!=='class')return null;
 if(target?.kind==='office-desk')return !d.open&&canUseOffice(s,officeChairForDesk(target.id))?intent('setOfficeDrawerOpen',[true,target.id],'打开抽屉'):null;
 if(teacher||!p.seated)return null;
 if(target?.kind==='desk')return !d.open&&!(p.onBed&&p.lying)?intent('setDrawerOpen',[true],storageDoor?'打开柜门':'打开抽屉'):null;
 if(target?.kind==='book')return !p.bookRaised?intent('setBookRaised',[true],'竖起书本'):null;
 if(target?.kind==='pen')return intent('takePen',[],'拿起笔');
 if(target?.kind==='computer')return null;
 if(target?.kind==='item')return d.open&&!(p.onBed&&p.lying)&&d.slots?.[target.slot]?.action?intent('takeSlot',[target.slot],'拿取'):null;
 return null;
}
