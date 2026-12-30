import {interactionIntent} from 'web/interaction-intent54.js';
import {computerControls,withinComputerReach} from 'web/computer-rules55.js';
import {inElevator} from 'web/elevator-session.js';
import {canOpenSchoolDoor} from 'web/school-door-motion65.js';
import {reachesSchoolDoor} from 'web/door-interaction54.js';
import {radioAvailable,reachesRadio} from 'web/campus-radio93.js';
import {withinPickupReach} from 'web/field-items116.js';
import {seatTarget,worldTarget,meals} from './targeting.mjs';
import {pointingAtPot} from 'web/hotpot-rules94.js';
import {diningPlanForSeats} from 'web/hotpot-layout70.js';
import {actorEyePosition,clearWallSegment,createLayoutContext} from 'web/classroom-layout.js';

export function aim(round,s,hit){
 const p=s.player,stage=s.stage,d=s.drawer;
 if(s.paused||s.status!=='playing'||p.caught||p.still||p.hiddenInShadow||s.elevator.phase==='travel'||s.surveillance.viewing!=null)return null;
 const teacher=(s.lobbyRole||s.role)==='teacher';
 let {kind,id}=hit||{};
 if(typeof id==='string'&&/^-?\d+$/.test(id))id=Number(id);
 if(stage==='gathering'){
  if(kind==='bell'&&s.startBellAvailable)return {kind};
  if((kind==='lift'||kind==='lift-confirm')&&!p.seated&&inElevator(p,s.map))return {kind,map:id,current:id===s.map};
  if(kind==='locker'&&!p.seated)return {kind,role:id};
 }
 if(s.exam&&p.seated&&!p.officeChair&&s.exam.mode!=='card'&&d.drawnSlot==null){
  if(kind==='exam-copy'&&s.exam.copies<2&&s.students.find(a=>a.id===id&&a.seated&&!a.officeChair&&(a.examWritten&~s.exam.answered)))return {kind,id};
  if(s.exam.mode==='paper')return kind==='exam-paper'?{kind:'exam-question',id:s.exam.hint}:null;
  if(kind==='exam-paper'&&!d.open)return {kind};
  if(kind==='exam-card'&&d.open&&!s.exam.complete&&s.exam.cards[id]!=null)return {kind,id};
 }
 if(s.exam?.mode==='card')return null;
 if(kind==='door'||kind==='doors'){
  if((id==='front'||id==='rear')&&!p.seated&&canOpenSchoolDoor(stage,s,id)&&reachesSchoolDoor(p,s,id))return {kind:'rear-door',doorId:id};
 }
 if(kind==='dormDoors')return {kind:'dorm-door',id,open:s.dormDoors[id]>.5};
 if(kind==='toiletDoors')return {kind:'toilet-door',id,open:s.toiletDoors[id]>.5};
 if(kind==='radio'&&radioAvailable(s.map,stage)&&reachesRadio(s.map,p,s.radioCorner))return {kind};
 if(kind==='officeDesk')return {kind:'office-desk',id};
 if(kind==='officeChair')return {kind:'office-chair',id};
 if(!teacher&&(kind==='cooler'||kind==='cooler-item')&&s.map==='playground'&&id>=0&&id<(kind==='cooler'?s.coolerLids.length:s.coolerSlots.length)){
  const c={kind:kind==='cooler'?'cooler-lid':kind,id};
  if(interactionIntent(s,c,'E')||interactionIntent(s,c,'Q'))return c;
 }
 if(!teacher&&kind==='ground-item'){
  const item=s.groundItems.find(x=>String(x.id)===String(id));
  if(item&&withinPickupReach(p,s.map,item)&&!(p.seated&&item.action==='plunger'))return {...item,kind};
 }
 if(kind==='computer'&&s.map==='computer'&&!teacher&&!d.open&&d.drawnSlot==null&&stage==='class'&&!p.officeChair&&!p.mapActivity&&withinComputerReach(p,s.seats[id])&&(p.seated||!s.students.some(a=>a.id!==p.id&&(a.seated&&a.seatId===id||a.computer?.active&&a.computer.stationId===id))))return {kind,id,app:hit.app||undefined};
 if(!teacher&&kind==='bed'&&interactionIntent(s,{kind,id},'E'))return {kind,id};
 if(!teacher&&kind==='chair'&&s.seats[id]?.surface==='toilet'&&d.drawnSlot!=null&&s.selected==='plunger'&&s.toiletClogs[id])kind='toilet-bowl';
 if(!teacher&&kind==='toilet-bowl'&&d.drawnSlot!=null&&(!p.seated||p.seatId===id)){
  const clogged=!!s.toiletClogs[id];
  return {kind,id,clogged,blocked:clogged};
 }
 if(!teacher&&kind==='chair'&&!p.seated&&interactionIntent(s,{kind,id},'E'))return {kind,id};
 if(!teacher&&kind==='vending')return {kind,id,ready:true};
 if(!teacher&&kind==='sports-bar')return {kind,id};
 if(kind==='drawer'&&s.cleanup&&!teacher)return {kind:'clean-drawer',id:'clean-drawer-'+id,open:!!s.cleanup.drawers[id]?.open};
 if(kind?.startsWith('clean-')&&s.cleanup&&!teacher)return {kind,id};
 if(teacher&&s.teacherAim?.grabReady)return {kind:'student',...s.teacherAim};
 if(teacher&&s.bindPost!=null)return {kind:'post',id:s.bindPost};
 if(teacher&&s.releaseStudent!=null)return {kind:'release',id:s.releaseStudent};
 if(!teacher&&s.rescueAim!=null)return {kind:'rescue',id:s.rescueAim};
 if(!teacher&&p.seated&&d.drawnSlot==null){
  if(kind==='item'&&d.open)return s.exam&&!s.exam.complete?{kind:'exam-card',id}:{kind,slot:id};
  if(!d.open&&id===p.seatId&&stage==='class'&&(kind==='book'||kind==='pen'))return {kind,id};
  if((kind==='desk'||kind==='drawer')&&id===p.seatId&&!d.open&&stage==='class'&&!p.lying&&!(s.exam&&!s.exam.complete&&kind==='desk'))return {kind:'desk',id};
  if(s.exam&&kind==='student'&&s.students[id]?.examWritten)return {kind:'exam-copy',id};
 }
 if(kind==='pour')kind='hotpot';
 if(kind==='hotpot'&&!teacher&&s.hotpots){
  const table=diningPlanForSeats(s.seats).tables[id];
  if(!pointingAtPot(p,table,d.drawnSlot!=null&&s.selected==='hotpotPlate'))return null;
  const pot=s.hotpots.find(q=>q.id===id);
  const ready=pot?.pieces.find(q=>q.readyAt<=s.elapsed+.00001);
  if(pot)return {kind:d.drawnSlot==null&&ready?'cooked-piece':kind,id,piece:ready?.id,cooking:!!pot.pieces.length};
 }
 if(kind==='meal'&&s.map==='cafeteria'){
  const meal=meals(s).find(q=>q.id===id);if(meal)return {kind,id,lap:meal.lap};
 }
 // When a thin handle falls between two pixels, use the same physical
 // seat, obstruction and reach tests as the desktop rules.
 let proxy=round;
 if(round.network){
  if(!round._predictionLayout)round._predictionLayout=createLayoutContext(s.seats,s);
  // A client predicts aim from the last authoritative geometry. The host
  // validates each interaction again. Never alter its snapshot for prediction.
  const layout=round._predictionLayout,player={...p,_drawnSlot:d.drawnSlot,_slots:d.slots};
  const canAct=()=>s.status==='playing'&&!s.paused&&!p.caught&&!p.still&&!p.hiddenInShadow;
  proxy={network:true,layout,player,map:s.map,seats:s.seats,teacher:s.teacher,stage:s.stage,
    _inputAllowed:canAct,_classInputAllowed:()=>canAct()&&s.stage==='class',
    _restrained:a=>a.caught||a.still||a.hiddenInShadow||!!(a.captivity&&a.captivity!=='free'),
    _clearWallSegment:(a,b)=>clearWallSegment(a,b,layout)};
  if(s.cleanup)Object.assign(proxy,{cleanup:s.cleanup,tuning:round.room?.settings?.tuning,
    _sessionElapsed:s.sceneElapsed,students:s.students.map(a=>a.id===player.id?player:a),
    groundItems:new Map(s.groundItems.map(a=>[a.id,{...a,litterSite:a.litter}]))});
  if(s.hotpots){
   const tables=diningPlanForSeats(s.seats).tables;
   proxy.hotpots=s.hotpots.map(a=>({...tables[a.id],...a}));
  }
 }
 if(p.lying)return null;
 // A real mesh query takes precedence over angular proximity. Preserve
 // simulation-only targets (e.g. surveillance zones and gym equipment).
 if(hit?.kind){
  if(teacher&&s.writeBoardAvailable)return {kind:'blackboard'};
  if(teacher||s.map==='playground'){
   const t=worldTarget(proxy,s);
   if(t&&['blackboard','surveillance','sports-bar'].includes(t.kind))return t;
  }
  return null;
 }
 if(p.seated&&d.open&&d.drawnSlot==null)return seatTarget(s);
 return worldTarget(proxy,s)??seatTarget(s)??(s.startBellAvailable?{kind:'bell'}:null);
}
export function prompts(s,t,liftPrompt){
 if(s.status!=='playing'||s.paused)return {};
 const p=s.player;
 let use='',key='',back='',info='';
 const lift=liftPrompt(s,t);
 if(lift){if(lift.label){key='E';use=lift.text.replace(/^E /,'')}else info=lift.text;return {key,use,info};}
 if(p.computerActive){const c=computerControls(p.computer);return {key:'E',use:c.primary||'操作',back:c.back};}
 const a=interactionIntent(s,t,'E'),q=interactionIntent(s,t,'Q');
 if(q)back=q.label;
 if(t?.kind==='bell'){key='E';use='开始上课'}
 else if(t?.kind==='locker'){key='E';use=t.role==='teacher'?'成为老师':'成为学生'}
 else if(t?.kind==='computer'){key='E';use='使用电脑'}
 else if(a){key='E';use=a.label}
 else if(p.captivity==='bound'){key='LMB';use='吹泡泡'}
 else if(p.captivity==='carried')info='被老师抓住了';
 else if(s.stage==='gathering'&&!s.elevator?.used&&!inElevator(p,s.map))info='靠近上课铃开始上课';
 if(t?.kind==='surveillance'&&!a)info=s.surveillance.nextPercent!=null?'捣蛋进度达到 '+s.surveillance.nextPercent+'% 可启用':'本局陷阱已用完';
 if(t?.litter&&p.broomHook!=null){key='LMB';use='清扫'}
 if(t?.kind==='exam-copy'){key='LMB';use='抄答案';return {key,use,back,held:true}}
 if(s.exam?.mode){
  const e=s.exam;
  if(e.mode==='paper'){
    if(e.hint==null)info=e.complete?'试卷已完成':'等待灵感';
    else if(t?.kind==='exam-question'){key='LMB';use='答第 '+(e.hint+1)+' 题'}
    else info='对准试卷';
  }else if(e.hints.some(h=>h.question===e.card))info='已获得第'+(e.card+1)+'题灵感';
  else if(e.hints.length>=4)info='灵感已满';
  else{key='LMB';use='看答案'}
  return {key,use,back,info,held:true};
 }
 return {key,use,back,info,held:!!a?.hold};
}
