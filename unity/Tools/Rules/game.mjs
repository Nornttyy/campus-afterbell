import {createSoloRound,switchSoloRole} from 'web/solo-round.js';
import {actorFloorHeight,campusFloor,floorHeight,createSeatLayout,OFFICE_DESKS} from 'web/classroom-layout.js';
import {OPEN_CAMPUS_MAPS,floorLabel} from 'web/campus-destinations.js';
import {interactionIntent} from 'web/interaction-intent54.js';
import {createLiftSelection} from 'web/lift-selection351.js';
import {inElevator} from 'web/elevator-session.js';
import {advanceDeskDrawer,drawerHandTarget} from 'web/drawer-hand-target58.js';
import {sampleFirstPersonMotion,firstPersonEyeHeight} from 'web/first-person-view.js';
import {gameplayFov,deskViewFov} from 'web/view-tuning55.js';
import {DORM_REST_VIEW} from 'web/dorm-layout70.js';
import {COMPUTER_APPS,desktopPosition,COMPUTER_GAMES,computerControls} from 'web/computer-rules55.js';
import {isEnergy} from 'web/workshop-items309.js';
import {INTERACTION_SECONDS} from 'web/item-rules50.js';
import {audibleCue,relativeSoundBearing} from 'web/sound-cue55.js';
import {createTeacherFootsteps,soundForEvent} from 'web/audio-events69.js';
import {createHallNotice,referenceNotice,destinations} from 'web/reference-notices55.js';
import {visionEffectState} from 'web/vision-effects.js';
import {broadcastBeat,broadcastScale,radioAnchor,radioAvailable,radioSong,RADIO_SONGS} from 'web/campus-radio93.js';
import {KITS} from 'web/workshop-kits309.js';
import {RULE_FIELDS} from 'web/round-tuning93.js';
import {NetworkRound,readEvent,validSession} from 'web/network-client.js';
import {actorRecord,meter} from './pose.mjs';
import {aim,prompts} from './pickup.mjs';
import {meals} from './targeting.mjs';
import {contacts} from './contacts.mjs';
import {courseInfo,useVerb} from 'web/round-guide287.js';
import {padPositions,padKeys,extras} from 'web/pad-layout337.js';
import {actionGlyph,stickAxes} from 'web/touch-pad336.js';
import {EXAM_QUESTIONS} from 'web/upper-floors85.js';
import {cameraState} from './cameras.mjs';
import {extraState} from './props.mjs';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const roles=['boy','girl','glasses','ponytail'];
const numberOr=(x,d=0)=>Number.isFinite(x)?x:d;
let clock=0;
const performance={now:()=>clock};
if(!globalThis.performance)globalThis.performance=performance;
if(!globalThis.console)globalThis.console={log(){},info(){},warn(){},error(){}};
if(!globalThis.structuredClone)globalThis.structuredClone=obj=>JSON.parse(JSON.stringify(obj));
/*IMPORT_LIFT*/
/*IMPORT_DESKTOP*/
/*IMPORT_EXAM*/
function addressPA(s){
 const a=radioAnchor(s.map,s.radioCorner);
 const powered=s.status==='playing'&&radioAvailable(s.map,s.stage);
 const radio=powered?s.radio:null;
 const song=radio?radioSong(radio.track):powered&&s.map==='playground'?{id:'field-march',title:'操场广播'}:null;
 const tone=broadcastScale(broadcastBeat(s));
 return {...a,...tone,track:song?.id||'',title:song?.title||'',gain:song?.gain??1,
   run:powered&&(!s.paused||!!s.network),activation:radio?.activation||0,
   age:Math.max(0,s.sceneElapsed-(radio?.startedAt??s.fieldMarchAt??0))};
}
const counts={classroom:4,night:4,tiered:3,computer:3,exam:4,toilet:3,hotpot:2,playground:6};
const layoutKey=(map,seed)=>{
 const k=counts[map];if(!k)return map;
 const i=(seed>>>0)%k;return i===73%k?map:map+'-'+(72+i)
};
const noop=()=>{};
function commandOptions(c){
 const tuning={};
 for(const f of RULE_FIELDS){const value=c.tuning?.find(v=>v.key===f.key)?.value;
  if(Number.isFinite(value)&&value>=0)tuning[f.key]=value;}
 return {role:c.role==='teacher'?'teacher':'student',map:OPEN_CAMPUS_MAPS.includes(c.map)?c.map:'classroom',
 seed:c.seed>=0?c.seed>>>0:73,character:roles.includes(c.character)?c.character:'boy',
 duration:c.duration>0?c.duration:600,target:c.target>0?c.target:120,soloTeammates:clamp(c.soloTeammates|0,0,7),
 chalkStamina:!!c.chalkStamina,workshop:c.workshop?'curse':undefined,tuning};
}
function roomRequest(c){
 const {role,character,map,duration,target,workshop,tuning, chalkStamina}=commandOptions(c);
 const capacity=clamp(c.capacity|0,2,8),name=(c.nickname||'同学').trim().slice(0,16)||'同学';
 return {name,rolePreference:role,character,map,code:c.code||'',maxPlayers:capacity,
   settings:{duration,target,tuning,chalkStamina,workshop,capacity,visibility:c.privateRoom?'private':'public',
   title:(c.roomTitle||name+'的房间').trim().slice(0,36)||name+'的房间',bellAccess:c.hostBell?'host':'all'}};
}
export function createGame(cfg={},peer=null){
 let options=commandOptions(cfg);
 let round=peer||(cfg.connect?new NetworkRound({endpoint:cfg.endpoint||'',result:JSON.parse(cfg.connect)}):createSoloRound(options));
 if(!round.network){
  if(options.role==='student')Object.assign(round.player,{character:options.character,variant:options.character});
  round.start({gathering:!cfg.quick});
 }else if(!peer){round._connected=true;round._receiveState(round._state);}
 const game={positions:new Map(),drawer:new Map(),get round(){return round}};
 /*TEST_SESSION*/
 let externalRound=null,lastSeated=null,lastTeacher=null,finished=false,active=true,picker=null,workshopHUD=null,workshopActive=!!round.workshop;
 let still=false,submerged=false,dragLook=false,yaw=round.player.yaw,pitch=round.player.pitch;
 let heldInteraction=null,sweeping=false,copyingExam=false,hintUntil=0,usePressedAt=0,lastPrompt=null;
 let prev={},packet={},target=null,simulation=0,notice='',until=0,frameNo=0,map='',intro=0,lookMotion=null;
 const noticeHall=createHallNotice(),liftSelection=createLiftSelection();
 const keys=new Set,inputs=new Set,physicalKeys=new Map;
 const resultDialog={open:false},document={hidden:false},$=()=>({});
 const teacherFootsteps=createTeacherFootsteps();
 let sounds=[],finishBite=false,wasPlaying=false,cues=[];
 const audio={effect(kind,gain=1){sounds.push({kind,gain});},finishEating(){finishBite=true;}};
 const fx=kind=>audio.effect(kind);
 const canInput=()=>active&&!still&&!round.paused&&round.status==='playing';
 const lock=noop,unlock=noop,processEvents=noop,render=noop;
 function feedback(text){notice=text;until=clock+3000;}
 function interactionFailed(){feedback('请靠近并对准目标');}
 const session={
  get computer(){return computerStation!=null},modal:false,
  // Unity already commits changes through configureRound. Forward no settings
  // when ringing. JSON encodes [undefined] as [null], rejected by validCommand.
  startBell(){return round.network?round.startBell():startClassWhenReady();},
  axes(){return {side:clamp(packet.x||0,-1,1),forward:clamp(packet.z||0,-1,1),crawl:!!packet.crouch}},
  clearCrawl(){packet.crouch=false}
 };
 const scene={classAssetsReady:true,getInteraction:()=>target,getAimedComputer:()=>target?.kind==='computer'?target:null,
  isDeskSliding:()=>{const d=game.drawer.get(round.player.seatId);return d?.slide>0&&d.slide<1;},
  getDrawerLook(s){
   const p=s.player;
   if(!p.officeChair&&(p.onBed||['toilet','dorm','bus','pool','playground'].includes(s.map)))return null;
   const d=drawerHandTarget({player:p,drawer:s.drawer,seats:s.seats,map:s.map,amount:1});if(!d)return null;
   const f=Math.max(.04,-d.centerZ-d.depth*.16);
   return {yaw:(p.seatYaw||0)+Math.atan2(-d.centerX,f),pitch:Math.atan2(firstPersonEyeHeight(p,s.role)-d.floor-.045,Math.hypot(d.centerX,f))};
  },
  getComputerPlayback:()=>packet.playback,
  getComputerFrame:id=>packet.monitor?.valid&&packet.monitor.id===id?packet.monitor:null
 };
 /*IMPORT_CONTROLS*/
 function updateInput(q){
  if(!canInput())return;
  if(q.hit?.kind==='computer'&&q.monitor?.valid)q.hit.app=desktopAppAtUV(q.monitor.u,q.monitor.v);
  if(q.dx||q.dy)look(numberOr(q.dx),numberOr(q.dy));
  if(q.aim&&round.surveillance?.viewing==null)round.setLook(q.yaw,q.pitch);
  const s=round.snapshot();
  target=aim(round,s,q.hit);
  const press=k=>q[k]&&!prev[k],up=k=>!q[k]&&prev[k];
  if(up('e'))endInteraction();
  if(up('primary'))hold('mouse',false);
  if(q.select&&roles.includes(q.select)&&s.workshop&&s.role==='student'&&(['seating','gathering'].includes(s.stage)||(!round.network&&s.elapsed<2))){
   if(round.network)round.setPreference(undefined,q.select);
   else Object.assign(round.player,{character:q.select,variant:q.select});
  }
  if(q.command==='continue'){
   if(round.network&&!peer)round.command('continueAfterClass');else round.continueAfterClass?.();
  }
  if(q.command==='role'&&s.stage==='gathering')chooseRole(q.role);
  if(q.command==='bell'&&s.startBellAvailable)session.startBell();
  if(press('q'))putBack();
  if(press('jump'))jumpOrStand();
  if(press('crouch')&&s.player.onBed)round.setBedLying(!s.player.lying);
  if(press('e')&&!q.q)take();
  if(press('primary')&&!q.q)hold('mouse',true);
  if(press('secondary')&&s.role==='teacher')round.teacherSkill?.();
  if(q.skill>=1&&q.skill<=4&&s.workshop&&prev.skill!==q.skill)castWorkshop(q.skill-1);
  if(q.direction)chooseComputerDirection(q.direction);
  if(q.app&&s.player.computerActive)round.computerApp?.(q.app);
  if(q.command==='mic'&&peer)peer.toggleMicrophone?.().catch(error=>feedback(error.message));
  if(q.command==='slot'&&s.drawer.open)applyIntent('E',s,s.exam&&!s.exam.complete?{kind:'exam-card',id:q.slot|0}:{kind:'item',slot:q.slot|0});
  if(q.command==='floor'&&inElevator(s.player,s.map))pressLift(s,q.confirm?{kind:'lift-confirm'}:{kind:'lift',map:q.map});
 }
 function camera(s,dt){
  const p=s.player,role=s.lobbyRole||s.role,aspect=packet.aspect||16/9;
  const floor=actorFloorHeight(p,s.map,s.teacher)-(p.jumpHeight||0);
  const height=firstPersonEyeHeight(p,role);
  const bed=p.onBed&&p.lying&&s.seats[p.seatId]?.surface==='bed'?s.seats[p.seatId]:null;
  if(map!==s.map){game.eye=null;game.floor=floor;lookMotion=null;game.drawer.clear();map=s.map;game.bed=null;}
  lookMotion=sampleFirstPersonMotion(lookMotion,p,s.sceneElapsed,!s.workshop&&!packet.reducedMotion);
  const change=bed||game.bed!=null||p.still;
  const damp=(a,b,f)=>a+(b-a)*(1-Math.exp(-dt*f));
  game.eye=game.eye==null||change?height:damp(game.eye,height,13);
  game.floor=change?floor:damp(game.floor,floor,18);
  const seat=p.seated&&!p.officeChair?s.seats[p.seatId]:null;
  let x=bed?.headX??p.x,z=bed?.headZ??p.z,y=game.eye+game.floor+(p.jumpHeight||0);
  const isTable=seat?.surface==='bus-table';
  if(isTable&&!p.caught){x-=.11*Math.sin(seat.yaw);z-=.11*Math.cos(seat.yaw)}
  if(p.captivity==='carried'&&s.teacher.carriedId===p.id){
   const c=Math.cos(s.teacher.yaw),b=Math.sin(s.teacher.yaw);x+=-.115*c+.18*b;z+=.115*b+.18*c;
  }
  let fov=gameplayFov(role,aspect)+(aspect>=.9?(s.map==='bus'?6:s.map==='classroom'&&role==='student'?-6:0):0);
  if(isTable)fov=deskViewFov(Math.max(fov,74),aspect);
  else if(seat&&role==='student'&&['classroom','night','tiered','cafeteria','hotpot'].includes(s.map))fov=deskViewFov(fov,aspect);
  if(p.seated&&s.exam?.mode==='paper'){
   x+=.2*Math.sin(p.seatYaw||0);z+=.2*Math.cos(p.seatYaw||0);y+=.025;
   fov=Math.min(fov,Math.max(46,360/Math.PI*Math.atan(.78/Math.min(2.18,aspect))));
  }
  const framed=packet.monitor;
  const focus=p.computer?.active&&COMPUTER_GAMES.includes(p.computer.app)&&framed?.valid&&framed.id===(p.computer.stationId??p.seatId);
  game.zoom=damp(game.zoom||0,focus?Math.max(0,fov-Math.max(12,framed.fov)):0,12);
  fov-=game.zoom;
  game.bed=bed?.id??null;
  const cam={x,y,z,yaw:p.yaw,pitch:p.pitch,roll:bed?DORM_REST_VIEW.roll:0,fov,body:lookMotion.bodyYaw,phase:lookMotion.phase,walk:lookMotion.amount};
  return cam;
 }
 function step(q){
  sounds=[];finishBite=false;
  packet=q;const dt=clamp(numberOr(q.dt),0,.25);clock+=dt*1000;
  let resync=false;
  if(round.network){
   if(q.command==='social'&&q.member)round.roomSocial(q.operation,q.member,q.message);
   if(q.command==='configure')round.command('configureRound',roomRequest(q).settings);
   if(q.command==='switch'&&round._state.stage==='gathering')round.setPreference(q.role,q.select);
  }
  if(!peer&&round.network){
   if(q.reply){
    const response=JSON.parse(q.reply);
    if(response.error)feedback(String(response.error).slice(0,100));
    if(game.sent){const deny=game.sent.find((c,i)=>response.results?.[i]===false&&round._interactionPresses?.has(c));if(deny)round._events.push({type:'interaction-rejected',method:deny.name});
     round._rtt=round._rtt*.8+Math.min(500,clock-game.sentAt)*.2;game.sent=null;}
   }
   if(q.disconnect)round._disconnected();
   try{for(const data of q.packets||[]){
    const type=data[0]==='P'?'patch':'state';
    const m=readEvent(data.slice(1),type,round.room,round._state);
    if(m.sequence>=round._sequence)round._receiveState(m);
   }}catch{round._disconnected();resync=true;}
  }
  if(q.command==='pause'||q.command==='resume'){
   if(q.command==='pause'){release();stopMovement();prev={};}
   round.pause(q.command==='pause');
  }
  if(q.command==='continue'&&round.status!=='playing'){
   if(round.network&&!peer)round.command('continueAfterClass');else round.continueAfterClass?.();
  }
  still=!!round.player.still;submerged=!!round.player.hiddenInShadow;
  if(!round.paused&&round.status==='playing'){
   updateInput(q);movement();
  }
  prev=q;
  const s=liftSelection.view(round.step(dt));
  if(!s.paused){
   if(!still)updateDrawerLook(s,dt);
   updateComputerFocus(s,clock);
   simulation+=dt;
  }
  still=!!s.player.still;workshopActive=!!s.workshop;
  if(still){inputs.clear();resetDrawerLook();copyingExam=sweeping=false;}
  reportVideoWatching(s,clock);
  const cam=camera(s,s.paused?0:dt);
  // Send the deck under each moving summon once, using the authoritative
  // floor solver. This also follows the different stair and bus layouts.
  const workshopEffect=e=>{
   const ground=(x,z)=>floorHeight(x,z,s.map,e.busDeck,round.layout);
   const item={...e,owner:e.owner??-99,floor:ground(e.x,e.z)};
   if(e.kind==='flock'){
    const t=e.duration-e.left;
    item.hops=Array.from({length:30},(_,i)=>{
     const yaw=i*2.39996+e.id*.619+.37*Math.sin(t*1.47+i*.73);
     const d=Math.min(1,.08+t*.85)*e.r*(.26+.72*((i*17)%30)/30+.06*Math.sin(i+3*t));
     return ground(e.x+d*Math.sin(yaw),e.z+d*Math.cos(yaw));
    });
   }
   return item;
  };
  const events=round.drainEvents().filter(e=>e.recipientId==null||e.recipientId===round.player.id);
  present(events);playChairSound(s.player.seated);playFootsteps(s);
  if(wasPlaying&&s.status!=='playing')audio.effect('school-bell-out');
  wasPlaying=s.status==='playing';
  if(s.role==='teacher'&&wasPlaying){
   for(const e of events)if(audibleCue(e,s.player))cues.push({e,since:simulation});
   cues=cues.slice(-3).filter(v=>simulation-v.since<1.2);
  }else cues=[];
  for(const e of events)if(e.type==='elevator-denied')feedback(e.message);
  const using=inputs.size>0&&s.holding&&!s.paused&&wasPlaying&&!isEnergy(s.selected);
  const biteTime=using&&s.player.eating?Math.min(s.actionProgress*INTERACTION_SECONDS,Math.max(0,clock-usePressedAt)/1000):-1;
  const hall=noticeHall(s);if(hall)feedback(hall);
  const p=s.player,d=s.drawer;
  const records=s.students.filter(a=>a.id!==p.id&&a.visible!==false&&!a.hiddenInShadow).map(a=>actorRecord(game,s,a));
  if(s.role==='student'&&s.teacher.visible!==false)records.push(actorRecord(game,s,s.teacher));
  const player=actorRecord(game,s,p,true);
  const doors=Object.entries(s.doorMotion||{}).map(([id,v])=>({id,value:v.amount}));
  for(const k of ['dormDoors','dormCabinets','toiletDoors','toiletCabinets']){
   if(!s[k])continue;
   for(const [id,v]of Object.entries(s[k]))doors.push({id:k+id,value:numberOr(v,+!!v)});
  }
  for(const v of s.officeDrawers||[])doors.push({id:v.id,value:+!!v.open});
  const drawers=[];
  for(const a of [p,...s.students]){
   if(!a.seated||a.officeChair||a.seatId==null||a!==p&&a.id===p.id)continue;
   const id=a.seatId,drawer=game.drawer.get(id)||{};
   const open=a===p?d.open:!!a.drawerOpen;
   advanceDeskDrawer(drawer,open,s.paused?0:dt);game.drawer.set(id,drawer);
   if(open||drawer.open>0)drawers.push({id:String(id),value:drawer.open,slide:drawer.slide,open});
  }
  if(s.cleanup?.drawers)for(const [k,d] of Object.entries(s.cleanup.drawers)){
   const id=+k,drawer=game.drawer.get(id)||{};
   advanceDeskDrawer(drawer,d.open,s.paused?0:dt);game.drawer.set(id,drawer);
   drawers.push({id:k,value:drawer.open,slide:drawer.slide,open:d.open});
  }
  for(const [id,v] of game.drawer)if(!drawers.some(a=>a.id==id)&&v.slide>0){advanceDeskDrawer(v,false,dt);drawers.push({id:String(id),value:v.open,slide:v.slide});}
  const key=layoutKey(s.map,s.layoutSeed??s.room?.seed??s.seed);
  const t=aim(round,s,q.hit);
  const hint=prompts(s,t,liftPrompt),verb=useVerb(s);
  let exam;
  if(s.exam){
   const x=s.exam;
   exam={...x,hint:x.hint??-1,card:x.card??-1,cardSlot:x.cardSlot??-1,
     cards:x.cards.map(c=>c??-1),known:x.hints.some(h=>h.question===x.card),tip:penContact(s)};
  }
  const screens=[];
  if(s.map==='computer')for(const a of [...s.students.filter(a=>a.id!==p.id),p]){
   const pc=a.computer;if(!pc?.active)continue;
   const id=pc.stationId??a.seatId,hover=a===p&&!keyboardSelection&&id===t?.id&&t.app?COMPUTER_APPS.indexOf(t.app):-1;
   screens.push({...pc,stationId:id,game:COMPUTER_GAMES.includes(pc.app),selectedApp:hover>=0?hover:pc.selectedApp,
     arcade:pc.arcade?{...pc.arcade,rows:pc.app==='bricks'?undefined:pc.arcade.rows,bits:pc.app==='bricks'?pc.arcade.rows:undefined}:undefined});
  }
  const result={
   screens,guide:courseInfo(s),verb,useIcon:actionGlyph('use',verb),interactIcon:actionGlyph('e',hint.use||''),onLift:inElevator(p,s.map),canStart:!!s.startBellAvailable,
   boardLesson:s.teacher.boardLesson||0,boardAmount:s.teacher.boardAmount||0,boardOpacity:s.teacher.boardOpacity||0,
   frame:frameNo++,sceneElapsed:s.sceneElapsed,elapsed:s.elapsed,stage:s.stage,status:s.status,role:s.role,lobby:s.lobbyRole||s.role,
   time:s.timeLeft,countdown:s.stageTimeLeft,score:s.score,goal:s.target,team:s.teamSize,caught:s.caughtCount,stamina:s.teacher.stamina,progress:meter(s),
   leaderboard:s.leaderboard,notice:until+700>clock?notice:'',noticeAlpha:clamp((until+700-clock)/700,0,1),cam,paused:s.paused,
   map:s.map,title:destinations[s.map],level:key,seed:s.seed,pattern:s.layoutPattern,floor:floorLabel(campusFloor(s.map)),
   player,continued:!!s.continued,actors:records,targetKind:t?.kind||'',targetId:String(t?.slot??t?.doorId??t?.role??t?.map??t?.id??''),grabReady:!!t?.grabReady,intent:hint,
   doors,drawers,books:s.books.map(b=>({...b,id:String(b.id)})),drawer:d.open,slide:game.drawer.get(p.seatId)?.slide??0,
   selected:d.drawnSlot!=null?s.selected:'',slot:d.drawnSlot??-1,items:d.slots.map(a=>a?.action||''),eating:!!p.eating,holding:!!s.holding,
   battery:p._energy??p.energy??0,burp:p.burpReadyLeft||0,penTaken:p.penTaken,twirling:p.penTwirling,
   office:p.officeChair,officeId:p.officeDeskId||'',still,hidden:submerged,heldFor:inputs.size?Math.max(0,clock-usePressedAt)/1000:0,
   actionProgress:s.actionProgress,reason:s.resultReason||'',lift:s.elevator,vision:visionEffectState(s),effects:events,sounds,finishBite,biteTime,usingBite:!!using,cues:cues.map(c=>({age:simulation-c.since,bearing:relativeSoundBearing(c.e,s.player)})),
   workshop:s.workshop?{...s.workshop,fx:(s.workshop.fx||[]).map(workshopEffect)}:null,surveillance:s.surveillance,cameras:cameraState(game,s),meals:meals(s),pa:addressPA(s),room:round.network?{...round.room,settings:{...round.room.settings,fields:RULE_FIELDS.map(f=>({key:f.key,value:round.room.settings?.tuning?.[f.key]??f.initial}))}}:null,linked:!!round._connected,resync,
   ...extraState(game,s,q),exam
  };
  if(q.layout||q.boot||game.key!==key||q.reload){
   if(q.shade!==false)result.contacts=contacts(s);result.seats=s.seats;game.key=key;result.posts=s.posts;
  }
  if(!peer&&round.network){
   result.sequence=round._sequence;
   if(q.send&&round._queued.length){game.sent=round._queued.splice(0,12);game.sentAt=clock;result.outbox=JSON.stringify({commands:game.sent});}
  }
  return result;
 }
 return {step, get round(){return round}};
}
import {streetSection} from './road.mjs';
let session;
globalThis.campusStep=raw=>{
 const q=JSON.parse(raw);
 if(q.route)return JSON.stringify(streetSection(q));
 if(q.makeRoom)return JSON.stringify(roomRequest(q));
 if(q.sessionTest)return JSON.stringify({valid:validSession(JSON.parse(q.connect))});
 if(q.pad?.width>0){
  const t=q.pad,keys=t.workshop?[...padKeys,...extras]:padKeys;
  const edits={};
  for(const p of t.layout||[])if(p.set===t.profile&&keys[p.button])edits[keys[p.button]]=p;
  const placed=padPositions(t,t,t.workshop,edits);
  return JSON.stringify({items:keys.map(k=>placed[k])});
 }
 if(q.stick?.radius>0){
  const move=stickAxes(q.stick.x,q.stick.y,q.stick.radius);
  q.x=move.side;q.z=move.forward;
 }
 if(q.catalog)return JSON.stringify({tracks:['field-march',...RADIO_SONGS.map(s=>s.id)],maps:OPEN_CAMPUS_MAPS.map(id=>({id,title:destinations[id],floor:floorLabel(campusFloor(id)),plans:counts[id]||1})),tuning:RULE_FIELDS,kits:Object.entries(KITS).map(([id,k])=>({id,...k}))});
 if(q.boot)session=createGame(q,globalThis.CampusPeers?.round);
 if(!session)throw Error('Start a round before sending inputs');
 return JSON.stringify(session.step(q));
};
globalThis.campusDispose=()=>{session=null;};
