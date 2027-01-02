import {MAX_ROOM_PLAYERS,scaleForPlayers} from './room-size464.js?v=campus-464&rev=464';
import {dormSwitch} from './dorm-switch439.js?v=campus-439&rev=461';
import {clearEquipment,cancelPotions} from './supply-effects439.js?v=campus-439&rev=465';
import {validSupplyArgs} from './supply-list439.js?v=campus-439&rev=454';
import {validGestureArgs} from './gesture-rules436.js?v=campus-436&rev=461';
import {resolveTeacherAppearance} from './teacher-roster304.js?v=campus-337&rev=465';
import {cleanupKey,clearCleanupAisles} from './cleanup215.js?v=campus-337&rev=465';
import {nextStudentAppearance} from './class-dismissal92.js?v=campus-102';
import {MEAL_COUNT,QUESTION_COUNT,validCardSlot} from './upper-floors85.js?v=campus-296&rev=454';
import {validComputerPlayback} from './computer-rules55.js?v=campus-287&rev=465';
import {DEFAULT_ROUND_SETTINGS,validRoundSettings} from './round-settings55.js?v=campus-271&rev=464';
import {movementScale,groundMoveSpeed} from './movement55.js?v=campus-299&rev=464';
const randomToken=()=>Array.from(globalThis.crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
const newMemberId=()=>globalThis.crypto.randomUUID?.()??randomToken();
import {ClassroomRound,CLASSROOM_ACTIONS,AI_WALK_SPEEDS} from './classroom-rules.js?v=campus-337&rev=465';
import {TeacherRound} from './teacher-rules.js?v=campus-337&rev=465';
import * as Layout from './classroom-layout.js?v=campus-334&rev=465';
import {playableCampusMap} from './campus-destinations.js?v=campus-334&rev=465';
import {transferLiftPose,createElevator,elevatorSnapshot,departureError,departElevator,liftLeafClosed,advanceElevator,moveElevatorPassenger} from './elevator-session.js?v=campus-334&rev=465';
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const variants=new Set(['boy','girl','glasses','ponytail']);
const cleanName=value=>String(value||'同学').replace(/[\u0000-\u001f<>]/g,'').slice(0,16)||'同学';
const CONTEXT=['player','selected','holding','_movement','_rescueId','_rescueProgress','completed'];
const doorArgs=args=>Number.isInteger(args[0])&&(args.length===1||args.length===2&&typeof args[1]==='boolean');
const studentCommands=new Set(['unstuck','controlSupply','playGesture','castWorkshop','setBedLying','changeRadio','jump','setMovement','setLook','setCrouch','hold','releaseUse','toggleDrawer','toggleBook','startMapActivity','releaseMapActivity','toggleToiletDoor','toggleDormDoor','setFixtureUse','takeGroundItem','dropItem','setCoolerOpen','takeCoolerItem','pressVendingButton','collectVendingFood','takeMeal','dropIntoToilet','throwIngredient','takeCookedPiece','setExamCopy','setExamMode','setExamUse','takePlaygroundFood','setDrawerOpen','setBookRaised','setOfficeDrawerOpen','takeSlot','returnItem','interact','startComputer','stopComputer','computerApp','computerSelect','computerConfirm','computerBack','setComputerPlayback','snakeDirection','takePen','togglePenMode','openOfficeDrawer','sitOfficeChair','burp','setRescue','selectSlot','selectAction','interactDoor','setInteraction']);
const teacherCommands=new Set(['unstuck','toggleTorch','enableRadar','setFixtureUse','castWorkshop','changeRadio','jump','setSprint','toggleToiletDoor','toggleDormDoor','setMovement','setLook','setCrouch','hold','releaseUse','deploySurveillance','viewSurveillance','closeSurveillance','teacherSkill','throwChalk','grabStudent','bindStudent','dropStudent','releaseBoundStudent','setWriting','interact','setOfficeDrawerOpen','openOfficeDrawer','sitOfficeChair','interactDoor','setInteraction']);
const scoringEvents=new Set(['complete','gum-score','bubble-score','snake-food','valorant-watch','arcade-score','exam-answer']);
const teacherFeedbackEvents=new Set(['wrong-grab','correct-capture','stamina-low']);
function context(actor){return{player:actor,selected:actor.id===-1?'chalk':actor.action||actor._slots?.[0]?.action||'snack',holding:false,_movement:{x:0,z:0},_rescueId:null,_rescueProgress:0,completed:actor.completed||Object.fromEntries(Object.keys(CLASSROOM_ACTIONS).map(k=>[k,0]))};}

class SharedRound extends TeacherRound{
 // Called only on the authoritative bell transition, after final settings and
 // teacher selection. Keep the ongoing lobby, inventories, RNG and door poses.
 lockFootprint(humans,reserved){
  const mapScale=scaleForPlayers(humans,this.map);
  this.roundPlayers=humans;
  const posts=Layout.roundPosts(this.map,humans,reserved);
  if(mapScale===1&&posts.length===this.posts.length)return;
  const prior=this.layout;
  if(Layout.isStudyRoom(this.map)&&mapScale>1){
   const seats=Layout.createSeatLayout(this.seed,null,this.map,mapScale);
   if(seats.length!==this.seats.length){
    for(const pupil of this.students)pupil.homeSeatId=Math.floor(pupil.id*seats.length/this.students.length);
    this.books=seats.map(({id})=>this.books[id]??{id,raised:false,amount:0});
   }
   this.seats=seats;
  }
  this.posts=posts;
  this.layout=Layout.createLayoutContext(this.seats,{
   map:this.map,mapScale,posts,...this._storageState(),
   officeLocked:prior.officeLocked,officeDoorClosed:prior.officeDoorClosed,
   frontDoorClosed:prior.frontDoorClosed,rearDoorClosed:prior.rearDoorClosed,
   elevatorClosed:prior.elevatorClosed,doorMotion:Layout.layoutDoorSnapshot(prior)
  });
  if(this.cleanup&&mapScale>1)clearCleanupAisles(this);
  this._dormNavigation=null;
  // Keep jump, vault and eye height queries on the same platform as the view.
  for(const actor of [this.teacher,this.player,...this.students]){
   actor.mapScale=mapScale;
   if(this.layout.tierPlan)actor.tierPlan=this.layout.tierPlan;
   if(!actor.networkHuman)continue;
   if(actor.seated&&actor.seatId>=0&&this.seats!==prior.seats){
    const seat=this.seats[actor.seatId];
    if(seat)Object.assign(actor,{x:seat.x,z:seat.z,seatYaw:seat.yaw});
   }else if(!actor.seated&&Layout.blocked(actor.x,actor.z,.18/mapScale,this.layout,actor.busDeck)&&
            !Layout.blocked(actor.x,actor.z,.18,prior,actor.busDeck)){
    // Check new posts, desk rows and the larger plan-space radius on a compact field.
    const free=Layout.nearestStandingSpot(actor,this.layout);
    if(free)Object.assign(actor,free);
   }
  }
 }
 _stopActor(actor){
  super._stopActor(actor);
  for(const member of this.room?.members.values()||[]){
   if(member.context.player!==actor)continue;
   Object.assign(member.context,{holding:false,_movement:{x:0,z:0},_rescueId:null,_rescueProgress:0});
  }
 }
 _finishDismissal(){/* CampusRoom restores all member contexts together after the tick. */}
 canStartBell(){return this._inputAllowed()&&this.stage==='gathering';}
 _advanceStudents(dt){
  // Human state is controlled by authenticated room input, never AI decisions.
  for(const member of this.room?.members.values()||[]){if(member.role==='teacher')continue;const actor=member.context.player;actor.networkHuman=true;actor.holding=member.context.holding;actor.action=member.context.selected;actor._decisionAt=Infinity;actor._speed=1;actor._returnRoute=null;}
  super._advanceStudents(dt);
  for(const member of this.room?.members.values()||[]){if(member.role==='teacher')continue;member.context.holding=member.context.player.holding;member.context.selected=member.context.player.action||member.context.selected;}
 }
 _moveGuests(dt){
  for(const member of this.room?.members.values()||[]){
   if(member.role==='teacher'||!member.connected||this.stage==='dismissal'&&!member.continued)continue;
   this.room.withMember(member,()=>{
    const p=this.player;
    if(p._piloting){
     // Keep a missing keyup or interrupted transport from flying on forever.
     this._movement={x:0,z:0};
     const d=this.flights.get(p.id);
     if(d&&Date.now()-member.lastInput>500)Object.assign(d,{dx:0,dz:0,lift:0,task:null,progress:0});
     return;
    }
    if(p.mapActivity?.kind==='plunge'&&Date.now()-member.lastInput>1000)this.releaseMapActivity();if(p.seated||p.mapActivity||this._restrained(p))return;
    if(Date.now()-member.lastInput>500)this._movement={x:0,z:0};
    const speed=groundMoveSpeed(p,this.map,this.radio,this.layout.mapScale)*movementScale(p,this._movement);
    const next=Layout.moveInRoom(p,this._movement.x*speed*dt,this._movement.z*speed*dt,.18,this.layout);
    Object.assign(p,next);
   });
  }
 }
 _advancePreparation(dt){
  this._moveGuests(dt);super._advancePreparation(dt);
  // The selected teacher waits inside the office for the full countdown.
  if(this.stage==='seating'){Object.assign(this.teacher,{x:this.player.x,z:this.player.z,yaw:this.player.yaw,officeLocked:true});}
  else this.teacher.officeLocked=false;
 }
 _advance(dt){this.teacher.officeLocked=false;this._moveGuests(dt);super._advance(dt);}
 _advanceCaptivity(dt){
  super._advanceCaptivity(dt);
  // Global transport/stun runs once. Rescue progress belongs to each human.
  for(const member of this.room?.members.values()||[]){
   if(member.role==='teacher'||!member.connected||member.context._rescueId===null)continue;
   this.room.withMember(member,()=>this._advanceHeldRescue(dt));
  }
 }
 _seatForClass(actor){if(actor.networkHuman)return;return super._seatForClass(actor);}
 _advanceRescuer(actor,dt){
  if(!actor._returnRoute)return super._advanceRescuer(actor,dt);
  // Reassign only the returning AI's destination when a human took its chair.
  // The existing path follower still controls speed, collision and arrival.
  const occupied=new Set(this.students.filter(s=>s!==actor&&s.seated).map(s=>s.seatId));
  const reserved=new Set(this.students.filter(s=>s!==actor&&!s.networkHuman&&(s._returnRoute||this._seatingRoutes.has(s.id))).map(s=>s._targetSeatId??s.id));
  for(const member of this.room?.members.values()||[])if(member.role==='student'&&!member.context.player.seated)reserved.add(member.studentId);
  const available=seat=>!seat.playerOnly&&!occupied.has(seat.id)&&!reserved.has(seat.id),prior=this.seats[actor._targetSeatId??actor.id];
  let seat=prior&&available(prior)?prior:null;
  if(!seat){let best=Infinity;for(const candidate of this.seats){if(!available(candidate))continue;const route=this._walkRoute(actor,this._seatApproach(candidate),.2),distance=Math.hypot(actor.x-this._seatApproach(candidate).x,actor.z-this._seatApproach(candidate).z);if(!route.length&&distance>1e-8)continue;const length=route.reduce((sum,p,i)=>sum+Math.hypot(p.x-(i?route[i-1].x:actor.x),p.z-(i?route[i-1].z:actor.z)),0);if(length<best){best=length;seat=candidate;}}}
  actor.holding=false;actor.mood='walking';if(!seat){actor._returnRoute=[];return true;}
  if(actor._returnSeatId!==seat.id||!actor._returnRoute.length&&Math.hypot(actor.x-this._seatApproach(seat).x,actor.z-this._seatApproach(seat).z)>1e-8){actor._targetSeatId=seat.id;actor._returnSeatId=seat.id;actor._returnRoute=this._walkRoute(actor,this._seatApproach(seat),.2);if(!actor._returnRoute.length&&Math.hypot(actor.x-this._seatApproach(seat).x,actor.z-this._seatApproach(seat).z)>1e-8)return true;}
  if(this._follow(actor,actor._returnRoute,AI_WALK_SPEEDS.student,dt)){actor._returnRoute=null;delete actor._returnSeatId;this._seatForClass(actor);actor._decisionAt=this.elapsed+3;}return true;
 }
}

export {MAX_ROOM_PLAYERS};
export class CampusRoom{
 static forPlay(options={}){
  const map=playableCampusMap(options.map)??'classroom';
  return new CampusRoom({...options,map,floor:Layout.campusFloor(map)});
 }
 constructor({code,seed=Date.now()>>>0,map='classroom',floor,maxPlayers=MAX_ROOM_PLAYERS,settings=DEFAULT_ROUND_SETTINGS}={}){
  if(!Number.isInteger(maxPlayers)||maxPlayers<2||maxPlayers>MAX_ROOM_PLAYERS)throw new RoomError(400,`人数上限须为2–${MAX_ROOM_PLAYERS}人`);
  if(!validRoundSettings(settings))throw new RoomError(400,'房间规则无效，请检查时长、分数与道具数值');this.settings={...settings};
  this.code=code;this.seed=seed;this.map=Layout.isCampusMap(map)?map:'classroom';this.floor=this.map==='bus'?Layout.campusFloor(this.map):Math.max(1,Math.min(Layout.CAMPUS_MAPS.length,Number(floor)||Layout.campusFloor(this.map)||1));this.maxPlayers=maxPlayers;this.members=new Map();this.hostId=null;this.sequence=0;this.events=[];this.createdAt=Date.now();this.updatedAt=this.createdAt;
  this.elevator=createElevator();
  this.sim=new SharedRound({...this.settings,seed,map:this.map});this.sim.room=this;this.teacherActor=this.sim.player;this.teacherContext=context(this.teacherActor);this.sim.start({gathering:true});
  // Only connected humans are the hidden mischievous students. Remaining
  // classmates are visible decoys, not falsely advertised network players.
  this._initializeStudents();
 }
 _syncFieldPopulation(){
  if(this.map==='playground'&&this.sim.stage==='gathering')this.sim.setFieldPopulation([...this.members.values()].filter(m=>m.connected).length);
 }
 _initializeStudents(){this._syncFieldPopulation();this.sim.classSlotsBySeat.clear();this.sim._team=new Set();for(const actor of this.sim.students){actor.isPlayer=false;actor.isTeammate=false;actor.networkHuman=false;actor._profile=null;actor._slots=[];}this._decoyTemplates=this.sim.students.map(actor=>structuredClone(actor));}
 _restoreDecoy(actor){this.sim._endJump(actor);const template=this._decoyTemplates[actor.id];for(const key of Object.keys(actor))delete actor[key];Object.assign(actor,structuredClone(template));}
 withMember(member,fn){
  const sim=this.sim,prior=Object.fromEntries(CONTEXT.map(k=>[k,sim[k]]));
  const ctx=member.context;for(const key of CONTEXT)sim[key]=ctx[key];
  try{return fn(sim);}finally{for(const key of CONTEXT)ctx[key]=sim[key];for(const key of CONTEXT)sim[key]=prior[key];}
 }
 join({name,character='boy',rolePreference='student',teacherAppearance='male'}={}){
  if(this.elevator.phase==='travel')throw new RoomError(409,'电梯正在运行，请稍后加入');
  if(this.sim.stage!=='gathering'||this.sim.status!=='playing')throw new RoomError(409,'本局已开始，请等下一局');
  if(this.members.size>=this.maxPlayers)throw new RoomError(409,`房间已满，最多${this.maxPlayers}人`);
  const used=new Set([...this.members.values()].map(m=>m.studentId)),actor=this.sim.students.find(s=>!used.has(s.id));
  if(!actor)throw new RoomError(409,'没有空位');
  const id=newMemberId(),member={id,token:randomToken(),name:cleanName(name),character:variants.has(character)?character:'boy',rolePreference:rolePreference==='teacher'?'teacher':'student',teacherAppearance:resolveTeacherAppearance(teacherAppearance),role:'student',studentId:actor.id,connected:true,lastInput:Date.now(),lastSeen:Date.now(),lastSequence:0};
  this._prepareHuman(member,actor);member.context=context(actor);this.members.set(id,member);this._syncFieldPopulation();if(!this.hostId)this.hostId=id;this.sim._team.add(actor.id);this.updatedAt=Date.now();this.sequence++;return member;
 }
 _prepareHuman(member,actor,i=actor.id){this._restoreDecoy(actor);Object.assign(actor,{...(this.map==='bus'?{busDeck:0}:{}),visible:true,networkHuman:true,isPlayer:false,isTeammate:false,name:member.name,character:member.character,variant:member.character,_profile:null,_decisionAt:Infinity,_speed:1,seated:false,seatId:null,x:Layout.CORRIDOR.minX+1.86+(i%3)*.66,z:(this.map==='bus'?8.80:Layout.CORRIDOR.maxZ)-2.5-Math.floor(i/3)*.85-(this.map==='exam'&&i>=9?.70:0),yaw:Math.PI,pitch:0,caught:false,captivity:'free',holding:false,_drawnSlot:null,_drawerOpen:false});
  this.sim._recordSpawn(actor);
  actor._slots=Array.from({length:this.sim._deskItemCount()},(_,id)=>this.sim._deskSlot(id));actor._selectedSlot=0;actor.action=actor._slots[0]?.action||'snack';
 }
 findToken(token){return [...this.members.values()].find(m=>m.token===token)||null;}
 preference(member,choice){
  if(!choice||typeof choice!=='object'||Array.isArray(choice))throw new RoomError(400,'无效角色设置');
  const {rolePreference,character,teacherAppearance}=choice;
  const gathering=this.sim.stage==='gathering',workshop=this.sim.workshop==='curse';
  // A teacher volunteer may have been assigned student at the bell. Keep
  // the student kit selectable through seating, never the assigned role.
  const seatingPick=workshop&&this.sim.stage==='seating'&&member.role==='student'&&
   variants.has(character)&&Object.keys(choice).every(key=>key==='character'||choice[key]===undefined);
  if((!gathering&&!seatingPick)||this.sim.status!=='playing'||this.elevator.phase==='travel')throw new RoomError(409,'开始后不能换身份');
  if(workshop&&character!==undefined&&!variants.has(character))throw new RoomError(400,'无效学生角色');
  if(gathering){
   member.teacherVariant='male';
   if(teacherAppearance!==undefined)member.teacherAppearance=resolveTeacherAppearance(teacherAppearance);
   if(rolePreference!==undefined)member.rolePreference=rolePreference==='teacher'?'teacher':'student';
   if(member.rolePreference==='teacher')delete member.context.player._gesture;
  }
  if(variants.has(character)){
   member.character=character;
   Object.assign(member.context.player,{character,variant:character});
  }
  this.sequence++;
 }
 begin(member,settings){
  if(this.elevator.phase==='travel')throw new RoomError(409,'请等电梯到达');
  if(member.id!==this.hostId&&this.settings.bellAccess!=='all')throw new RoomError(403,'上课铃由房主控制');
  if(this.sim.stage!=='gathering')return false;
  const people=[...this.members.values()].filter(m=>m.connected);if(people.length<2)throw new RoomError(409,'至少需要两位玩家');
  // Start carries the host's final form values. Validation and applying them
  // happen in this command before role assignment/countdown, without an ACK race.
  if(member.id===this.hostId&&settings!==undefined&&!this.configureRound(member,settings))return false;
  const candidates=people.filter(m=>m.rolePreference==='teacher'),pool=candidates.length?candidates:people,chosen=pool[Math.floor(this.sim._random()*pool.length)];
  this.sim._team.clear();
  for(const p of this.members.values()){
   p.role=p===chosen?'teacher':'student';
   if(!this.sim.workshop)p.character=nextStudentAppearance(p.character,()=>this.sim._random());
   if(p!==chosen)Object.assign(p.context.player,{character:p.character,variant:p.character});
   if(p===chosen){this._restoreDecoy(this.sim.students[p.studentId]);p.context=this.teacherContext;Object.assign(this.teacherActor,Layout.teacherSpawnFor(this.map),{seated:false,crouched:false});}
   else this.sim._team.add(p.studentId);
  }
  this.teacherMember=chosen;this.sim.teacher.variant='male';this.sim.teacher.appearance=resolveTeacherAppearance(chosen.teacherAppearance);
  for(const key of CONTEXT)this.sim[key]=chosen.context[key];
  this.sim.lockFootprint(people.length,this.members.size);
  const started=ClassroomRound.prototype.startBell.call(this.sim);
  // Human students choose their own chairs and never follow AI arrival routes.
  for(const p of this.members.values())if(p.role==='student'){this.sim._seatingRoutes.delete(p.studentId);this.sim._seatingStarts.delete(p.studentId);}
  this.events.push({type:'roles-assigned',teacherId:chosen.id,networkSequence:++this.sequence});this.sequence++;return started;
 }
 _rebuild(map,seed=this.seed){
  this.map=map;this.seed=seed>>>0;this.floor=Layout.campusFloor(map);
  this.sim=new SharedRound({...this.settings,seed:this.seed,map});this.sim.room=this;this.teacherActor=this.sim.player;this.teacherContext=context(this.teacherActor);this.teacherMember=null;this.sim.start({gathering:true});this.sim._team=new Set();this.events=[];
  this._initializeStudents();
  for(const m of this.members.values()){m.role='student';m.continued=false;m.lobbyNextThrow=0;m.lastInput=Date.now();const actor=this.sim.students[m.studentId];this._prepareHuman(m,actor);m.context=context(actor);this.sim._team.add(actor.id);}
  this.sequence++;return true;
 }
 travelFloor(member,map){
  const people=[...this.members.values()].map(m=>({player:m.context.player,connected:m.connected}));
  const error=departureError(this.elevator,people,{map,currentMap:this.map,stage:this.sim.stage,status:this.sim.status,host:member.id===this.hostId});
  if(error)throw new RoomError(member.id!==this.hostId?403:Layout.isCampusMap(map)?409:400,error);
  for(const m of this.members.values()){m.context._movement={x:0,z:0};m.context.holding=false;m.context.player.holding=false;m.context.player.crouched=false;m.context.player.sprinting=false;m.context._rescueId=null;m.context._rescueProgress=0;}
  this.sim.doorUses.clear();
  for(const {player} of people)this.sim._endJump(player);
  departElevator(this.elevator,map,this.map);Layout.updateLayoutDoors(this.sim.layout,{elevatorClosed:liftLeafClosed(this.elevator)});this.events.push({type:'elevator-start',map:this.elevator.targetMap,networkSequence:++this.sequence});return true;
 }
 rematch(member){
  if(member.id!==this.hostId)throw new RoomError(403,'等待房主开始下一局');
  if(this.sim.status==='playing')throw new RoomError(409,'本局尚未结束');
  return this._returnClassToHall();
 }
 _returnClassToHall(){
  this.elevator=createElevator();
  for(const m of this.members.values())m.rolePreference='student';
  return this._rebuild(this.map,(this.seed+1)>>>0);
 }
 configureRound(member,settings){
  if(member.id!==this.hostId)throw new RoomError(403,'只有房主可以修改设置');
  if(!validRoundSettings(settings))throw new RoomError(400,'房间规则无效，请检查时长、分数与道具数值');
  if(this.sim.stage!=='gathering')throw new RoomError(409,'开局后不能修改设置');
  if(settings.capacity!==undefined&&settings.capacity<this.members.size)throw new RoomError(400,'人数上限低于当前人数');
  if(!this.sim.configureRound(settings))return false;if(settings.capacity!==undefined)this.maxPlayers=settings.capacity;
  const {workshop,...options}=settings;
  this.settings={...options,...(this.sim.workshop?{workshop:this.sim.workshop}:{}),...(this.sim.customTuning?{tuning:{...this.sim.customTuning}}:{})};this.sequence++;return true;
 }
 social(member,action,targetId,text){
  if(this.sim.stage!=='gathering'||!member.connected)return false;
  const other=this.members.get(targetId);
  if(!other||other===member||!other.connected)return false;
  if(action==='remove'){
   if(member.id!==this.hostId)return false;
   this.leave(other);this.onRemoved?.(other);return true;
  }
  if(action==='friend'){
   member.invited??=new Set();member.invited.add(targetId);this.sequence++;return true;
  }
  if(action!=='message'||typeof text!=='string'||!text.trim()||Array.from(text.trim()).length>160)return false;
  const sent=Date.now();if(sent-(member.lastMessage||0)<500)return false;member.lastMessage=sent;
  const note={from:member.id,to:other.id,name:member.name,text:text.trim(),seq:++this.sequence};
  for(const recipient of [member,other])recipient.notes=[...(recipient.notes||[]),note].slice(-16);
  return true;
 }
 command(member,command,args=[],inputSeq=0){
  if(this.members.get(member.id)!==member||!member.connected)return false;
  if(command==='roomSocial')return this.social(member,...args);
  member.lastInput=Date.now();member.lastSeen=Date.now();
  // Focus/pause cleanup is intentionally role-agnostic in the controller.
  if(command==='toggleDormDoor'&&(!doorArgs(args)||!Object.hasOwn(this.sim.dormDoors,args[0])))throw new RoomError(400,'无效宿舍');
  if(command==='toggleToiletDoor'&&(!doorArgs(args)||args[0]<0||args[0]>=this.sim.seats.length))throw new RoomError(400,'无效隔间');
  if(command==='startMapActivity'&&(!['hang','plunge'].includes(args[0])||(args[0]==='hang'?typeof args[1]!=='string':!Number.isInteger(args[1]))))throw new RoomError(400,'无效场景互动');
  if(command==='setFixtureUse'&&(args.length!==1||args[0]!==null&&args[0]!=='radio'&&!dormSwitch(args[0])&&!cleanupKey(args[0])&&!/^playground-vending-[0-2]$/.test(args[0])))throw new RoomError(400,'无效按钮');
  if(['takeGroundItem','takeCoolerItem'].includes(command)&&(args.length!==1||!Number.isSafeInteger(args[0])||args[0]<0))throw new RoomError(400,'无效物品');
  if(['pressVendingButton','collectVendingFood'].includes(command)&&(!Array.isArray(args)||args.length!==1||typeof args[0]!=='string'||!/^playground-vending-[0-2]$/.test(args[0])))throw new RoomError(400,'无效售货机');
  if(command==='takePlaygroundFood'&&args[0]!==undefined&&!['snack','drink','burger'].includes(args[0]))throw new RoomError(400,'无效食品');
  if(command==='setComputerPlayback'&&member.role==='teacher')return false;
  if(command==='setFixtureUse'&&member.role==='teacher'&&
      !dormSwitch(args[0]??this.sim.fixtureUses.get(member.context.player)?.id))return false;
  if(command==='setWriting'&&args[0]===false&&member.role!=='teacher')return false;
  if(command==='setRescue'&&args[0]===null&&member.role==='teacher')return false;
  // Walking/look remain live in the cabin; seating and outside interactions
  // wait for arrival. Repeated floor commands still pass through validation.
  const chalkInput=command==='throwChalk'||command==='hold'&&args[0]===true;
  const lobbyTeacher=this.sim.stage==='gathering'&&member.rolePreference==='teacher';
  if(command==='controlSupply'&&(lobbyTeacher||!member.connected||member.role!=='student'||!validSupplyArgs(args)))return false;
  const pilot=member.context.player;
  if((pilot._piloting||pilot._clampedBy!=null)&&!['setLook','setMovement','controlSupply'].includes(command)
      &&!(command==='hold'&&args[0]===false)&&command!=='releaseUse')return false;
  if(command==='playGesture'&&(lobbyTeacher||!member.connected||member.role!=='student'||
    !validGestureArgs(args)||args[0]!==null&&this.sim.doorUses.has(member.context.player)))return false;
  if(lobbyTeacher&&chalkInput){
   return this.withMember(member,sim=>{
    const next=sim._nextThrow,variant=sim.teacher.variant,lock=sim.attackLockedUntil;sim.attackLockedUntil=member.lobbyLock||0;sim.teacher.variant='male';sim._nextThrow=member.lobbyNextThrow||0;
    try{return TeacherRound.prototype.throwChalk.call(sim);}
    finally{member.lobbyLock=sim.attackLockedUntil;sim.attackLockedUntil=lock;sim.teacher.variant=variant;member.lobbyNextThrow=sim._nextThrow;sim._nextThrow=next;}
   });
  }
  if(this.elevator.phase==='travel'&&!['setMovement','setLook','travelFloor','playGesture'].includes(command))return false;
  if(command==='startBell')return this.begin(member,args[0]);
  if(command==='continueAfterClass'||command==='rematch'){
   if(!member.connected||!this.sim.continueAfterClass())return false;
   member.continued=true;member.context._movement={x:0,z:0};this.sequence++;return true;
  }
  if(this.sim.stage==='dismissal'&&!(member.role==='teacher'&&chalkInput)&&!['setLook','setMovement'].includes(command))return false;
  if(command==='configureRound')return this.configureRound(member,args[0]);
  const workshopActor=member.context.player;
  if(workshopActor._stillUntil>this.sim.elapsed+1e-8||workshopActor._shadow&&!['setCrouch','setLook','setMovement'].includes(command))return false;
  if(command==='castWorkshop'&&(!Array.isArray(args)||args.length!==1||!Number.isInteger(args[0])||args[0]<0||args[0]>3))return false;
  if(command==='setDoorUse'){
   const [held,closed,id='rear']=args;
   if(args.length>3||typeof held!=='boolean'||closed!==undefined&&typeof closed!=='boolean'||
      !['rear','front','office'].includes(id)&&!(Number.isInteger(id)&&Object.hasOwn(this.sim.dormDoors,id)))throw new RoomError(400,'无效交互');
   return this.withMember(member,sim=>sim.setDoorUse(held,closed,id));
  }
  if(command==='travelFloor')return this.travelFloor(member,args[0]);
  if(command==='setPreference'){
   if(!Array.isArray(args)||args.length!==1)throw new RoomError(400,'无效角色设置');
   this.preference(member,args[0]);return true;
  }
  const allowed=member.role==='teacher'?teacherCommands:studentCommands;if(!allowed.has(command))throw new RoomError(400,'不支持的操作');
  if(!Array.isArray(args)||args.length>3)throw new RoomError(400,'操作参数错误');
  if(command==='changeRadio'&&(!member.connected||args.length!==1))return false;
  if(command==='enableRadar'&&(!member.connected||member.role!=='teacher'||args.length!==0))return false;
  if(command==='toggleTorch'&&(!member.connected||args.length!==0))return false;
  if((command==='teacherSkill'||command==='unstuck')&&args.length!==0)return false;
  if(command==='setBedLying'&&(args.length!==1||typeof args[0]!=='boolean'))throw new RoomError(400,'无效床上姿势');
  if(command==='jump'&&args.length!==0)throw new RoomError(400,'跳跃无需参数');
  if(command==='jump'&&inputSeq>0&&inputSeq<=(member.jumpSequence||0))return false;
  if(command==='setComputerPlayback'&&!validComputerPlayback(args[0]))throw new RoomError(400,'无效播放状态');
  if(['setMovement','setLook'].includes(command)&&!args.slice(0,2).every(finite))throw new RoomError(400,'无效坐标');
  if(command==='setMovement'&&args.some(n=>Math.abs(n)>1.001))throw new RoomError(400,'无效移动');
  if(['setCoolerOpen','hold','setCrouch','setSprint','setWriting','setDrawerOpen','setBookRaised','setOfficeDrawerOpen'].includes(command)&&typeof args[0]!=='boolean')throw new RoomError(400,'无效状态');
  if(command==='dropIntoToilet'&&(args.length!==1||!Number.isInteger(args[0])||this.sim.seats[args[0]]?.surface!=='toilet'))throw new RoomError(400,'无效隔间');
  if(command==='hold'&&args.length>1&&(args.length!==2||args[0]!==true||member.role!=='student'||this.sim.map!=='hotpot'||!Number.isSafeInteger(args[1])||!this.sim.hotpots?.[args[1]]))throw new RoomError(400,'无效锅位');
  if(command==='throwIngredient'&&args.length!==0)throw new RoomError(400,'投掷由当前视角决定');
  if(command==='takeCookedPiece'&&(!Number.isInteger(args[0])||!this.sim.hotpots[args[0]]||!Number.isSafeInteger(args[1])||args[1]<0))throw new RoomError(400,'无效涮菜');
  if(command==='takeMeal'&&(args.length!==2||!Number.isInteger(args[0])||args[0]<0||args[0]>=MEAL_COUNT||!Number.isSafeInteger(args[1])||args[1]<0))throw new RoomError(400,'无效餐位');
  if(command==='setExamCopy'&&args[0]!==null&&(!Number.isInteger(args[0])||!this.sim.students[args[0]]))throw new RoomError(400,'无效同学');
  if(command==='setExamMode'&&(!['paper','card','close'].includes(args[0])||args[0]==='card'&&!validCardSlot(args[1])))throw new RoomError(400,'无效试卷操作');
  if(command==='setExamUse'&&args[0]!==null&&(!Number.isInteger(args[0])||args[0]<-1||args[0]>=QUESTION_COUNT))throw new RoomError(400,'无效题号');
  if(['takeSlot','selectSlot'].includes(command)&&(!Number.isInteger(args[0])||args[0]<0||args[0]>3||!member.context.player._slots[args[0]]))throw new RoomError(400,'无效物品位置');
  // The teacher is not in the student array while a pupil's context is active.
  // Check the selected physical chair across every role before any implicit sit.
  let officeChairId=null;
  if(command==='sitOfficeChair'||command==='interact'&&Layout.OFFICE_CHAIRS.some(c=>c.id===args[0]))officeChairId=args[0]||Layout.OFFICE_CHAIR.id;
  if(command==='openOfficeDrawer'||command==='setOfficeDrawerOpen'&&args[0]){
   const deskId=(command==='openOfficeDrawer'?args[0]:args[1])||member.context.player._officeDeskId||Layout.OFFICE_DESK.id;
   officeChairId=Layout.OFFICE_CHAIRS.find(c=>c.deskId===deskId)?.id;
  }
  if(officeChairId&&[this.teacherActor,...this.sim.students].some(p=>p!==member.context.player&&p.seated&&p._officeChair&&p._officeChairId===officeChairId))return false;
  return this.withMember(member,sim=>{
   const prototype=member.role==='teacher'?TeacherRound.prototype:ClassroomRound.prototype,method=prototype[command];
   if(typeof method!=='function')return false;
   const result=method.apply(sim,args);
   if(command==='jump'&&Number.isSafeInteger(inputSeq)&&inputSeq>0)member.jumpSequence=Math.max(member.jumpSequence||0,inputSeq);
   if(result&&Number.isSafeInteger(inputSeq)&&inputSeq>0){if(command==='setLook')member.lookSequence=Math.max(member.lookSequence||0,inputSeq);if(command==='setMovement')member.moveSequence=Math.max(member.moveSequence||0,inputSeq);}return result;
  });
 }
 tick(dt){
  if(this.elevator.phase==='travel'){
   if(!Number.isFinite(dt)||dt<=0)return;
   const step=Math.min(dt,this.elevator.remaining,30);
   for(const m of this.members.values()){if(!m.connected)continue;if(Date.now()-m.lastInput>500)m.context._movement={x:0,z:0};if(!this.sim._restrained(m.context.player))moveElevatorPassenger(m.context.player,m.context._movement,step,this.sim.layout);}
   this.sim._sessionElapsed+=step;this.sim._advanceBreakChalk(step);
   const map=advanceElevator(this.elevator,step);
   Layout.updateLayoutDoors(this.sim.layout,{elevatorClosed:liftLeafClosed(this.elevator)});
   if(map){
    const trip=this.elevator,poses=new Map([...this.members.values()].map(m=>{const p=m.context.player;return[m.id,transferLiftPose({x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch},this.map,map)];}));
    this._rebuild(map);this.elevator=trip;
    for(const m of this.members.values()){
     Object.assign(m.context.player,poses.get(m.id));
     this.sim._recordSpawn(m.context.player);
    }
    Layout.updateLayoutDoors(this.sim.layout,{elevatorClosed:false});this.events.push({type:'elevator-arrived',map,networkSequence:++this.sequence});
   }
   this.sequence++;return;
  }
  // The teacher is always the main simulation context. Student controls and
  // shared item progression are advanced alongside it, exactly once per tick.
  const ctx=this.teacherMember?.context||this.teacherContext;for(const key of CONTEXT)this.sim[key]=ctx[key];
  if(this.teacherMember&&(Date.now()-this.teacherMember.lastInput>500||this.sim.stage==='dismissal'&&!this.teacherMember.continued)){this.sim._movement={x:0,z:0};this.sim.player.sprinting=false;}
  this.sim.step(dt);for(const key of CONTEXT)ctx[key]=this.sim[key];
  if(this.sim._dismissal?.complete){
   this._returnClassToHall();
   return;
  }
  const incoming=this.sim.drainEvents();for(const event of incoming)this.events.push({...event,networkSequence:++this.sequence});
  if(this.events.length>100)this.events.splice(0,this.events.length-100);this.sequence++;
 }
 publicRoom(self){return {notes:self.notes||[],settings:{...this.settings},code:this.code,hostId:this.hostId,selfId:self.id,stage:this.sim.stage,seed:this.seed,floor:this.floor,map:this.map,maxPlayers:this.maxPlayers,members:[...this.members.values()].map(m=>({id:m.id,name:m.name,friendSent:self.invited?.has(m.id)===true,friendReceived:m.invited?.has(self.id)===true,character:m.character,rolePreference:m.rolePreference,role:m.role,connected:m.connected,...(self.role==='teacher'&&m.id!==self.id?{}:{studentId:m.role==='teacher'?-1:m.studentId})}))};}
 snapshot(member){
  const state=this.withMember(member,sim=>TeacherRound.prototype.snapshot.call(sim));
  state.doorUse={holding:!!state.interaction.kind,id:state.interaction.doorId,progress:state.interaction.progress};
  state.roundPlayers=this.sim.roundPlayers??0;
  state.mapScale=this.sim.layout.mapScale;
  if(state.mapScale!==1){
   state.player.mapScale=state.teacher.mapScale=state.mapScale;
   for(const actor of state.students)actor.mapScale=state.mapScale;
  }
  state.continued=!!member.continued;state.teamSize=this.sim._team.size;state.network=true;state.floor=this.floor;state.layoutSeed=this.seed;state.room=this.publicRoom(member);
  state.elevator=elevatorSnapshot(this.elevator,[...this.members.values()].map(m=>({player:m.context.player,connected:m.connected})),{stage:state.stage,status:state.status,map:this.map,host:member.id===this.hostId});
  state.lobbyRole=state.stage==='gathering'?member.rolePreference:null;
  state.teacher.appearance=resolveTeacherAppearance(state.lobbyRole?member.teacherAppearance:state.teacher.appearance);
  if(state.lobbyRole==='teacher')state.teacher.variant='male';
  state.inputAck={jump:member.jumpSequence||0,look:member.lookSequence||0,move:member.moveSequence||0,movement:{...member.context._movement}};state.player.name=member.name;state.player.character=member.character;
  const selfId=member.role==='teacher'?-1:member.studentId;
  state.students=state.students.map(p=>{const actor=this.sim.students[p.id],preview=state.stage==='gathering'?[...this.members.values()].find(m=>m.studentId===p.id):null;return{...p,previewTeacherVariant:preview?.teacherVariant?'male':null,previewTeacherAppearance:preview?resolveTeacherAppearance(preview.teacherAppearance):null,previewRole:preview?.rolePreference??null,drawerOpen:Boolean(actor._drawerOpen&&!actor._usingOfficeStock),penTaken:Boolean(actor._penTaken||actor._examMode==='paper'),isPlayer:p.id===selfId,isTeammate:this.sim._team.has(p.id)&&p.id!==selfId,networkHuman:Boolean(actor.networkHuman),character:actor.character||actor.variant};});

  state.teacher.networkHuman=Boolean(this.teacherMember);state.teacher.name=this.teacherMember?.name||'老师';
  state.teacher.seated=Boolean(this.teacherActor.seated);state.teacher.seatYaw=this.teacherActor.seatYaw;state.teacher.officeChair=Boolean(this.teacherActor._officeChair);state.teacher.officeDeskId=this.teacherActor._officeDeskId||null;
  for(const drawer of state.officeDrawers||[])if(this.teacherActor._officeDeskId===drawer.id&&this.teacherActor.seated&&this.teacherActor._drawerOpen)drawer.open=true;
  state.officeDeskOpen=state.officeDeskOpen||Boolean(this.teacherActor._usingOfficeStock&&this.teacherActor._drawerOpen);
  state.startBellAvailable=this.elevator.phase!=='travel'&&(member.id===this.hostId||this.settings.bellAccess==='all')&&state.stage==='gathering'&&state.room.members.filter(m=>m.connected).length>=2;
  // Do not leak hidden mischievous identities, private drawers or AI evidence
  // to the teacher. Visible props/behaviour remain available for observation.
  for(const p of state.students)if(p.id!==selfId){delete p.drawer;if(!p.carrying&&!p.holding){p.action=null;p.progress=0;}}
  if(member.role==='teacher'){state.leaderboard=state.leaderboard.map(({name,points,caught},i)=>({id:'rank-'+i,name,points,caught,isSelf:false}));for(const p of state.students){p.isTeammate=false;p.name='同学';delete p.networkHuman;delete p.completed;delete p.personality;}state.teacher.memory=[];state.teacher.observedIds=[];}
  state.events=this.events.filter(e=>(e.recipientId==null||e.recipientId===selfId)&&(e.networkSequence||0)>member.lastSequence&&(member.role!=='teacher'||!scoringEvents.has(e.type))&&(member.role==='teacher'||!teacherFeedbackEvents.has(e.type))).map(e=>({...e,...(e.actor!==undefined?{actor:e.studentId===selfId?'player':e.actor==='player'?'peer':e.actor}:{})}));
  member.lastSequence=this.sequence;state.sequence=this.sequence;return state;
 }
 disconnect(member){
  if(member.role==='student'){
   clearEquipment(this.sim,member.context.player);
   cancelPotions(this.sim,member.context.player);
  }
  delete member.context.player._gesture;this.sim.fixtureUses.delete(member.context.player);this.sim.doorUses.delete(member.context.player);if(member.role==='student'&&this.sim.radio?.studentId===member.studentId)this.sim._radioNextAt=Infinity;this.withMember(member,sim=>{sim.setExamUse(null);if(sim.player._examMode)sim.setExamMode('close');ClassroomRound.prototype.hold.call(sim,false);ClassroomRound.prototype.setComputerPlayback.call(sim,{playing:false,visible:false,mediaTime:0});ClassroomRound.prototype.setRescue.call(sim,null);});member.connected=false;this._syncFieldPopulation();member.context._movement={x:0,z:0};member.context.holding=false;member.context.player.holding=false;member.lastSeen=Date.now();}
 reconnect(member){
  if(!member.connected&&member.role==='student'&&this.sim.radio?.studentId===member.studentId)this.sim._radioNextAt=this.sim._sessionElapsed+1;
  member.connected=true;this._syncFieldPopulation();member.lastSeen=Date.now();
 }
 leave(member){
  if(member.context?.player)member.context.player.broomHook=null;
  if(!this.members.has(member.id))return;this.disconnect(member);this.members.delete(member.id);for(const m of this.members.values())m.invited?.delete(member.id);
  if(member.role==='student'){
   this.sim._team.delete(member.studentId);const actor=this.sim.students[member.studentId];
   if(this.sim.stage==='gathering')this._restoreDecoy(actor);
   else{this.sim._stopActor(actor);actor.networkHuman=true;actor._networkDeparted=true;actor.isTeammate=false;actor._slots=[];actor._returnRoute=null;
    // Preserve body/captivity through the class, but not an unreachable win
    // target after the member's reconnect lease or an explicit departure.
    this.sim._pendingAllCaught=[...this.sim._team].every(id=>this.sim.students[id].captivity==='bound');
    if(!this.sim._team.size&&this.sim.stage==='seating')this.sim._finish('lost','all-caught');
   }
  }
  if(this.hostId===member.id)this.hostId=this.members.keys().next().value||null;
  if(member===this.teacherMember&&this.sim.stage!=='gathering')this.sim._finish('won','teacher-left');this.sequence++;
 }
}
export class RoomError extends Error{constructor(status,message){super(message);this.status=status;}}

// Base helpers call other public helpers through this; dispatch those too so
// a student's hold/take flow does not hit TeacherRound's intentional no-ops.
for(const name of ['setBedLying','hold','releaseUse','toggleDrawer','toggleBook','startMapActivity','releaseMapActivity','toggleToiletDoor','toggleDormDoor','setFixtureUse','takeGroundItem','dropItem','setCoolerOpen','takeCoolerItem','pressVendingButton','collectVendingFood','takeMeal','dropIntoToilet','throwIngredient','takeCookedPiece','setExamCopy','setExamMode','setExamUse','takePlaygroundFood','setDrawerOpen','setBookRaised','setOfficeDrawerOpen','takeSlot','returnItem','interact','startComputer','stopComputer']){
 SharedRound.prototype[name]=function(...args){const proto=this.player?.id===-1?TeacherRound.prototype:ClassroomRound.prototype;return proto[name]?.apply(this,args);};
}
