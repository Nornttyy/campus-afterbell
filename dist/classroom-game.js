import {showBroomUse} from './cleanup215.js?v=campus-337&rev=465';
import {radarHud,supplyIntent,supplyStatusText} from './supply-hud439.js?v=campus-439&rev=446';
import {createSupplySound} from './supply-sound439.js?v=campus-439&rev=441';
import {SUPPLY_LABELS, isSupply, SUPPLIES} from './supply-list439.js?v=campus-439&rev=454';
import {createGestureWheel} from './gesture-wheel436.js?v=campus-436&rev=461';
import {field,text,attribute} from './hud-write337.js?v=campus-337&rev=337';
import {createWorkshopPicker} from './workshop-pick320.js?v=campus-320&rev=465';
import {createWorkshopHUD} from './workshop-menu309.js?v=campus-312&rev=465';
import {isEnergy,ENERGY_VALUES,ENERGY_LABELS} from './workshop-items309.js?v=campus-309&rev=309';
import {resolveTeacherAppearance,activeTeacherSnapshot} from './teacher-roster304.js?v=campus-337&rev=465';
import {COMPUTER_GAMES,computerControls} from './computer-rules55.js?v=campus-287&rev=465';
import {playableCampusMap,floorLabel} from './campus-destinations.js?v=campus-334&rev=465';
import {campusFloor} from './classroom-layout.js?v=campus-334&rev=465';
import {inElevator} from './elevator-session.js?v=campus-334&rev=465';
import {createLiftSelection} from './lift-selection351.js?v=campus-351&rev=465';
import {DORM_REST_VIEW} from './dorm-layout70.js?v=campus-299&rev=461';
import {dishLabels} from './hotpot-food94.js?v=campus-94&rev=206';
import {soundForEvent,createTeacherFootsteps} from './audio-events69.js?v=campus-271&rev=271';
import {readControls,actionForCode,keyLabel,gestureKey} from './control-settings64.js?v=campus-249&rev=458';
import {canTossDish} from './round-guide287.js?v=campus-334&rev=465';
import {createReferenceHUD,showCrosshair} from './reference-hud54.js?v=campus-334&rev=465';
import {interactionIntent,isCloseIntent} from './interaction-intent54.js?v=campus-334&rev=465';
import {createSessionUI} from './session-ui.js?v=campus-334&rev=465';
import {bindHeldUseInput} from './held-use-input.js?v=campus-83';
import {INTERACTION_SECONDS} from './item-rules50.js?v=campus-117';
import {createVisionEffects} from './vision-effects.js?v=campus-111&rev=337';

import {createSoloRound,switchSoloRole} from './solo-round.js?v=campus-334&rev=465';
import {createNoticeQueue} from './notice-queue199.js?v=campus-199&rev=199';
import {referenceNotice,createHallNotice} from './reference-notices55.js?v=campus-334&rev=465';
const liftKey=target=>target?.kind==='lift'||target?.kind==='lift-confirm';
const liftFloorLabel=map=>floorLabel(campusFloor(map))+' 层';
function liftPrompt(s,target){
  const e=s.elevator,selected=e?.selectedMap;
  if(!liftKey(target)&&!(selected&&!target))return null;
  if(e?.used)return {text:'本局电梯已使用'};
  if(s.network&&s.room.selfId!==s.room.hostId)return {text:'等待房主选楼层'};
  if(!inElevator(s.player,s.map))return {text:'请先进入电梯'};
  if(target?.kind==='lift-confirm'){
    if(!selected)return {text:'请先选择楼层'};
    if(!e.canTravel)return {text:`等待同学 ${e.inside}/${e.total}`};
    return {label:'确认',text:'E 确认前往 '+liftFloorLabel(selected)};
  }
  if(target?.current)return selected?{label:'取消',text:'E 取消选层'}:{text:'当前楼层'};
  if(selected&&(!target||selected===target.map))return {text:'已选 '+liftFloorLabel(selected)+' · 按红色关门键确认'};
  const label=selected?'改选':'选择';
  return {label,text:'E '+label+' '+liftFloorLabel(target.map)};
}
// Input/UI only. Perception, movement and team results live in rules.
export function createClassroomGame({scene,audio,onExit,round:providedRound=null,sessionFactory=createSessionUI}){
  let round=providedRound||createSoloRound(),externalRound=providedRound,options={role:'student',map:'classroom'};
  const $=s=>document.querySelector(s),ui=$('#play-ui'),canvas=$('#classroom');
  const pauseDialog=$('#pause-dialog'),resultDialog=$('#result-dialog');
  let controls=readControls();
  const refreshControls=event=>{release();stopMovement();controls=event?.detail||readControls();};
  window.addEventListener('campus-controls-change',refreshControls);
  const radarTick=radarHud(ui);
  const referenceHUD=createReferenceHUD({document,root:ui,bindings:()=>controls,touchMode:()=>session.touch});
  const labels={...SUPPLY_LABELS,...ENERGY_LABELS,plunger:'马桶搋子',foodWaste:'食物垃圾',hotpotPlate:'食材盘',hotpotBite:'涮菜',snack:'辣条',chips:'没事薯片',noodles:'小困熊干脆面',drink:'饮料',burger:'汉堡',phone:'手机',smoke:'烟雾弹',flash:'闪光弹',ink:'墨水瓶',computer:'电脑',gum:'泡泡堂',banana:'香蕉',bananaPeel:'香蕉皮',lunch:'便当',pen:'笔'},keys=new Set(),inputs=new Set(),physicalKeys=new Map();
  const vision=canvas.parentElement&&document.createElement?createVisionEffects(canvas.parentElement):null;
  let hallNotice=createHallNotice();
  const liftSelection=createLiftSelection();
  const roundNotices=createNoticeQueue($('#round-feedback'),'pop');
  let active=false,finished=false,continued=false,raf=0,last=0,lastHud=0,lastEffect=0;
  let usePressedAt=0,heldInteraction=null,heldKey='E',lastHover='',lastPrompt=null;
  let interactionHint='',hintUntil=0;
  let aiming=false,touchUp=false,touchDown=false,lastLift='level',pilotId=null;
  const inFlight=()=>!!(round.player?._piloting||round.player?.piloting);
  const flightView=()=>round.flightHeading;
  const hasTube=s=>s.selected==='blowpipe'&&s.drawer?.drawnSlot!=null;
  function forScene(s){
    if(!hasTube(s))aiming=false;
    return aiming?{...s,aiming:true}:s;
  }
  function releaseLift(){
    touchUp=touchDown=false;
    if(inFlight()){
      round.controlSupply('level');round.controlSupply('cancel');
    }
    lastLift='level';aiming=false;
  }
  function endInteraction(key){
    if(key&&heldInteraction&&heldKey!==key)return;
    const method=heldInteraction;heldInteraction=null;
    if(method==='flight')round.controlSupply('cancel');
    if(method==='setFixtureUse')round.setFixtureUse(null);
    if(method==='setRescue')round.setRescue(null);
    if(method==='setWriting')round.setWriting(false);
    if(method==='setDoorUse')round.setDoorUse(false);
    if(method==='startMapActivity')round.releaseMapActivity();
  }
  function interactionFailed(method){
    if(method==='unstuck'){
      const s=round.snapshot(),p=s.player;
      const reason=s.elevator?.phase==='travel'?'请等电梯到站':
        p.caught||p.captivity==='bound'||p.captivity==='carried'||p.clampedBy!=null?'被抓住时无法回到出生点':
        p.still||p.captivity==='stunned'?'请等眩晕结束':
        p.id===-1&&s.teacher.carriedId!=null?'请先放下同学':'暂时无法回到出生点';
      feedback(reason,'info');return;
    }
    if(method==='interact')interactionHint='座位暂时不可用';
    else if(method==='takeMeal')interactionHint='这份餐已被取走或移开';
    else if(method==='takeCookedPiece')interactionHint='这份菜已被夹走或不在手边';
    else if(['takeSlot','takeGroundItem','takeCoolerItem'].includes(method))interactionHint='物品暂时无法拿取';
    else if(method==='startBell')interactionHint='请靠近上课铃再试';
    else interactionHint='请重新对准目标';
    hintUntil=performance.now()+850;
  }
  const teacherFootsteps=createTeacherFootsteps(),suppliesAudio=createSupplySound(audio);
  let yaw=0,pitch=0,dragLook=false,dragX=0,dragY=0,lastFriends='',lastTeacher=null,lastSeated=null;
  let lastVideoReport=-Infinity,lastVideoPlaying=false;
  function stopVideoWatching(){round.setComputerPlayback?.({playing:false,visible:false,mediaTime:0});lastVideoPlaying=false;lastVideoReport=-Infinity;}
  function reportVideoWatching(state,now){
    const playback=scene.getComputerPlayback?.(),visible=!!(active&&!finished&&!state.paused&&!document.hidden&&state.role==='student'&&state.player.computerActive&&state.player.computer?.app==='valorant'&&playback?.visible);
    const mediaTime=Number(playback?.mediaTime),playing=visible&&!!playback?.playing&&Number.isFinite(mediaTime)&&mediaTime>=0;
    if(playing!==lastVideoPlaying||playing&&now-lastVideoReport>=250){round.setComputerPlayback?.({playing,visible,mediaTime:Number.isFinite(mediaTime)&&mediaTime>=0?mediaTime:0});lastVideoPlaying=playing;lastVideoReport=now;}
  }
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function release(){releaseLift();suppliesAudio.interrupt();heldInteraction=null;copyingExam=false;audio.eating?.(null);if(sweeping||round.snapshot().fixtureUse)round.setFixtureUse?.(null);sweeping=false;if(round.map==='exam')round.setExamUse?.(null);if(round.player.mapActivity?.kind==='plunge')round.releaseMapActivity();stopVideoWatching();inputs.clear();round.hold(false);round.setRescue(null);round.setWriting?.(false);round.setDoorUse?.(false);}
  function setPosture(value){if(inFlight())return;return round.player.id===-1?round.setSprint?.(value):round.setCrouch(value);}
  function stopMovement(){wheel.cancel();waitForCrawlRelease=false;keys.clear();physicalKeys.clear();round.setMovement(0,0);setPosture(false);dragLook=false;}
  function unlock(){if(document.pointerLockElement===canvas)document.exitPointerLock();}
  function lock(){if(session?.touch||picker?.open)return;if(document.pointerLockElement===canvas||!canvas.requestPointerLock)return;try{canvas.requestPointerLock()?.catch?.(()=>{});}catch{}}
  let stickDirection=null,repeatAfter=0,computerStation=null,focusRetryAt=0;
  // Explicitly leaving the desktop must not re-open it on the next frame
  // just because the crosshair is still over the same monitor.
  let releasedStation=null;
  let keyboardSelection=false,framedApp=null,centerMove=null;
  let openDrawer=null,drawerRestLook=null,drawerMove=null;
  function resetDrawerLook(){openDrawer=null;drawerRestLook=null;drawerMove=null;}
  function updateDrawerLook(state,dt){
    const p=state.player;
    if(state.paused||session.modal)return;
    if(state.flight||state.exam?.mode==='paper'||!p.seated||p.caught||p.captivity&&p.captivity!=='free'||state.status!=='playing'){
      resetDrawerLook();return;
    }
    const id=state.drawer?.open?[state.map,state.role,p.officeDeskId??p.seatId].join('/'):null;
    if(id!==openDrawer){
      const from={yaw:round.player.yaw||0,pitch:round.player.pitch||0};
      const to=id?scene.getDrawerLook?.(state):drawerRestLook;
      drawerRestLook=id&&to?from:null;
      drawerMove=to?{from,to,yawDelta:Math.atan2(Math.sin(to.yaw-from.yaw),Math.cos(to.yaw-from.yaw)),age:0}:null;
      openDrawer=id;
    }
    if(!drawerMove)return;
    const m=drawerMove;
    m.age+=dt;const t=Math.min(1,m.age/.30),blend=t*t*(3-2*t);
    round.setLook(m.from.yaw+m.yawDelta*blend,m.from.pitch+(m.to.pitch-m.from.pitch)*blend);
    if(t===1)drawerMove=null;
  }
  function chooseComputerDirection(direction){keyboardSelection=true;return round.computerSelect?.(direction);}
  function updateComputerFocus(state,now){
    const p=state.player,pc=p.computer;
    const isLab=state.map==='computer'||state.map==='computer7';
    if(!isLab&&computerStation==null&&!framedApp&&!pc?.active)return;
    const enabled=active&&!finished&&state.status==='playing'&&state.stage==='class'&&isLab&&state.role==='student'&&!p.caught&&!state.drawer?.open&&!scene.isDeskSliding?.()&&(!p.captivity||p.captivity==='free')&&state.drawer?.drawnSlot==null&&!state.paused&&!session.modal&&!document.hidden;
    const hit=enabled?(scene.getAimedComputer?scene.getAimedComputer():scene.getInteraction?.()):null;
    const aimed=hit?.kind==='computer'?(hit.id??p.seatId):null;
    if(!isLab||state.stage!=='class'||(enabled&&aimed!==releasedStation))releasedStation=null;
    const id=aimed===releasedStation?null:aimed;
    const changed=id!==computerStation;
    if(changed){
      computerStation=id;keyboardSelection=false;centerMove=null;stickDirection=null;
      if(id!=null)for(const key of ['forward','back','left','right','crawl'])keys.delete(key);
    }
    const activeSeat=pc?.active?(pc.stationId??p.seatId):null;
    if(id!==activeSeat&&(changed||now>=focusRetryAt)){
      if(id==null)round.stopComputer?.();else round.startComputer?.(id);
      focusRetryAt=now+400;
    }
    scene.setComputerHover?.(id,pc?.app==='desktop'&&!keyboardSelection?hit?.app:null);
    const next=id!=null&&id===activeSeat&&COMPUTER_GAMES.includes(pc?.app)?pc.app:null;
    if(next!==framedApp){
      framedApp=next;
      const frame=next&&scene.getComputerFrame?.(id);
      centerMove=frame?{start:now,fromYaw:p.yaw,fromPitch:p.pitch,...frame}:null;
    }
    if(centerMove){
      const m=centerMove,t=Math.min(1,(now-m.start)/190),blend=t*t*(3-2*t);
      const delta=Math.atan2(Math.sin(m.yaw-m.fromYaw),Math.cos(m.yaw-m.fromYaw));
      round.setLook(m.fromYaw+delta*blend,m.fromPitch+(m.pitch-m.fromPitch)*blend);
      if(t===1)centerMove=null;
    }
  }
  function computerClick(fromKey=false,target=scene.getInteraction?.()){
    if(!canInput()||target?.kind!=='computer')return false;
    const p=round.snapshot().player,pc=p.computer,id=target.id??p.seatId;
    if(!pc?.active||pc.stationId!==id){
      releasedStation=null;
      if(!round.startComputer?.(id))return false;
      computerStation=id;keyboardSelection=false;focusRetryAt=performance.now()+400;
      render(round.snapshot());return true;
    }
    if(!computerControls(pc).primary)return false;
    let accepted;
    if(pc.app==='desktop'&&!keyboardSelection&&target.app)accepted=round.computerApp(target.app);
    else if(pc.app!=='desktop'||fromKey||keyboardSelection)accepted=round.computerConfirm?.();
    if(accepted){keyboardSelection=false;processEvents();render(round.snapshot());}
    return accepted;
  }
  function leaveComputer(stand=false){
    if(!canInput())return false;
    const p=round.snapshot().player,pc=p.computer;
    if(!pc?.active||stand&&!p.seated)return false;
    const result=stand?round.interact('stand'):round.computerBack();
    if(result===false)return false;
    if(stand||pc.app==='desktop'){
      releasedStation=pc.stationId??p.seatId;
      computerStation=null;focusRetryAt=performance.now()+400;
    }
    centerMove=null;keyboardSelection=false;stickDirection=null;
    processEvents();render(round.snapshot());return result;
  }
  function jumpOrStand(){
    if(!canInput()||inFlight())return;
    const p=round.player;
    if(p.id!==-1&&(p.crouched||keys.has('crawl')||session.axes().crawl)){
      // A crawl input can arrive before the next movement tick. Only consume
      // it when leaving a seat or bed, never to interrupt a crawl.
      if(!p.seated)return false;
      keys.delete('crawl');session.clearCrawl?.();
    }
    if((computerStation!=null||session.computer)&&round.snapshot().player.computer?.active)return leaveComputer(true);
    if(p.seated)return applyIntent('Space',round.snapshot(),null);
    return round.jump();
  }
  function computerStick(side,forward){
    if(!session.computer||round.paused||Math.max(Math.abs(side),Math.abs(forward))<.42){stickDirection=null;return;}
    const next=Math.abs(side)>Math.abs(forward)?(side>0?'right':'left'):(forward>0?'up':'down');
    const time=performance.now();
    const app=round.player.computer?.app||round.player._computerApp;
    if(next!==stickDirection){
      stickDirection=next;repeatAfter=time+(app==='bricks'?120:330);chooseComputerDirection(next);
    }else if(time>=repeatAfter&&next!=='up'&&(app==='bricks'||app==='tetris')){
      repeatAfter=time+(app==='bricks'?75:115);chooseComputerDirection(next);
    }
  }
  let queuedBell=null;
  function startClassWhenReady(settings){
    const requested=round;
    const ring=()=>{
      if(!active||round!==requested||round.snapshot().stage!=='gathering')return false;
      if(!round.network&&settings&&round.configureRound?.(settings)===false)return false;
      return round.startBell?.(round.network?settings:undefined);
    };
    if(queuedBell?.round===requested)return true;
    if(scene.classAssetsReady!==false)return ring();
    const pending=queuedBell={round:requested};
    scene.prepareClassAssets().then(()=>{
      if(queuedBell!==pending||!active||round!==requested)return;
      if(ring()===false&&requested.snapshot().stage==='gathering')interactionFailed('startBell');
    }).catch(error=>{
      if(queuedBell===pending&&active&&round===requested)feedback('教室加载失败，请再按一次上课铃','info');
      console.error('Unable to prepare classroom',error);
    }).finally(()=>{if(queuedBell===pending)queuedBell=null;});
    return true;
  }
  let waitForCrawlRelease=false;
  function gesturesAvailable(s){
    return canInput()&&s.status==='playing'&&(s.stage==='gathering'?s.lobbyRole||s.role:s.role)==='student'
      &&!s.flight&&s.player.clampedBy==null&&!s.player.computerActive&&computerStation==null&&!session.computer&&!s.player.still&&!s.player.hiddenInShadow;
  }
  const wheel=createGestureWheel({root:ui,canvas,read:()=>round.snapshot(),select(id){
    if(!gesturesAvailable(round.snapshot()))return;
    if(round.playGesture?.(id)===false){
      if(round.player.crouched)feedback('这里无法站起','info');
      return;
    }
    if(id!==null){
      waitForCrawlRelease=keys.has('crawl');
      session.clearCrawl?.();
    }
    render(round.snapshot());
  }});
  function openGestures(code){
    if(!gesturesAvailable(round.snapshot()))return;
    dragLook=false;
    wheel.open(code);
  }
  function toggleTorch(){
    if(!canInput()||inFlight()||computerStation!=null||session.computer)return;
    const s=round.snapshot();
    if(s.role!=='teacher'||s.stage!=='class'||s.teacher?.torchOn==null||s.player.stunLeft>0)return;
    round.toggleTorch?.();
    render(round.snapshot());
  }
  const session=sessionFactory({root:ui,radioContext:()=>audio.context,commands:{
    flightLift:(up,on)=>{if(!canInput()||!inFlight())return;if(up)touchUp=on;else touchDown=on;},
    aimSupply:()=>{if(canInput()&&hasTube(round.snapshot())){aiming=!aiming;render(round.snapshot());}},
    toggleTorch,gesture:()=>openGestures(null),beginLiftTap,roomSocial:(...args)=>round.roomSocial?.(...args),bedPosture:()=>{const p=round.snapshot().player;if(!p.onBed)return false;if(canInput())round.setBedLying(!p.lying);return true;},computerStick,skill:()=>{if(canInput())round.teacherSkill?.();},silent:()=>audio.muted===true,bell:startClassWhenReady,mic:toggleMic,configure:settings=>round.configureRound?.(settings),unlock,stopComputer:()=>round.stopComputer?.(),app:name=>round.computerApp?.(name),direction:dir=>round.computerSelect?.(dir),look:(dx,dy)=>look(dx,dy),jump:jumpOrStand,interact:()=>take(),return:()=>putBack(),returnEnd:()=>endInteraction('Q'),interactEnd:()=>endInteraction('E'),hold:value=>hold('touch',value),cancelUse:cancelTouchUse,cancel:()=>release()}});
  let picker=null,workshopHUD=null,workshopActive=false,still=false,submerged=false;
  function castWorkshop(index){
    if(!workshopActive||!canInput()||computerStation!=null||session.computer)return;
    workshopHUD?.signal?.(index);
    round.castWorkshop?.(index);
    processEvents();
    render(round.snapshot());
  }
  function chooseRole(role){
    if(role!=='student'&&role!=='teacher')return false;
    const teacherAppearance='male';
    if(round.network)return round.setPreference?.(role,undefined,'male',teacherAppearance);
    const next=switchSoloRole(round,role);if(!next)return false;
    next.teacher.appearance=teacherAppearance;
    round=next;resetDrawerLook();if(externalRound)externalRound=next;options={...options,role,teacherAppearance,map:next.map,...next.snapshot().settings};
    yaw=next.player.yaw||0;pitch=next.player.pitch||0;lastSeated=null;lastTeacher=null;
    $('#student-controls').hidden=role==='teacher';$('#teacher-controls').hidden=role!=='teacher';render(next.snapshot());return true;
  }
  async function toggleMic(){try{await round.toggleMicrophone?.();session.setMicrophoneError?.('');}catch(e){session.setMicrophoneError?.(e.message);}}
  function look(dx,dy){
    if(wheel.visible||!canInput()&&!submerged||still||round.paused||session.modal)return;
    if(dx||dy){centerMove=null;keyboardSelection=false;}
    if(dx||dy){drawerMove=null;drawerRestLook=null;}
    const p=flightView()||round.player;
    if(p.seated&&p.lying){
      const c=Math.cos(DORM_REST_VIEW.roll),s=Math.sin(DORM_REST_VIEW.roll);
      [dx,dy]=[dx*c+dy*s,dy*c-dx*s];
    }
    yaw=(p.yaw||0)-dx*.0024;pitch=clamp((p.pitch||0)+dy*.0021,-Math.PI/2,Math.PI/2);round.setLook(yaw,pitch);
  }
  function fx(kind){audio.effect?.(kind);scene.playFeedback?.(kind);}
  const feedback=(text,kind='good')=>roundNotices.show(text,kind);
  function finish(s){
    if(pauseDialog.open){
      const settingsDialog=$('#settings-dialog');
      if(settingsDialog?.open)settingsDialog.close();
      pauseDialog.close();round.pause(false);
    }
    release();stopMovement();unlock();audio.effect?.('school-bell-out');
    scene.playFeedback?.((s.role==='teacher'?s.status==='lost':s.status==='won')?'bell':'caught');
    $('#result-title').textContent=s.status==='won'?'学生获胜':'老师获胜';$('#result-score').textContent=Math.round(s.score);$('#result-goal').textContent='捣乱值';
    $('#result-detail').textContent=s.status==='won'?'这节课，藏住了。':'捣蛋同学都被找出来了。';
    $('#result-actions').textContent=s.role==='teacher'?`找到 ${s.caughtCount} / ${s.teamSize} 位捣蛋同学`:Object.entries(s.completed).filter(([kind,count])=>count>0&&labels[kind]).map(([kind,count])=>`${labels[kind]} ${count}`).join(' · ');
    const retry=$('#retry-game');retry.textContent='继续';retry.disabled=false;referenceHUD.finish(s);if(!resultDialog.open)resultDialog.showModal();
  }
  function processEvents(){const events=round.drainEvents();if(!events.length)return;const role=round.snapshot().role;for(const e of events){
    if(e.recipientId!=null&&e.recipientId!==round.player.id)continue;
    if(e.type==='unstuck'){
      session.clearCrawl?.();centerMove=null;resetDrawerLook();
      if(computerStation!=null)releasedStation=computerStation;
      computerStation=null;keyboardSelection=false;stickDirection=null;
      feedback('已回到出生点');continue;
    }
    suppliesAudio.event(e,round.player);
    if(e.type==='radar-on')feedback('声音雷达已开启','info');
    if(e.type==='supply-hint')feedback(e.message,'info');
    if(e.type==='lab-prize')feedback('抽屉里获得了'+(labels[e.action]||'道具'),'info');
    if(e.type==='workshop-ultimate'){scene.playWorkshopUltimate?.(e);continue;}
    if(e.type==='interaction-rejected'){interactionFailed(e.method);continue;}
    const notice=referenceNotice(e,role);if(notice)feedback(notice.text,notice.kind);
    if(['chalk-hit','dart-shot','dart-hit','hotpot-splash'].includes(e.type))scene.playWorldEffect?.(e);
    if((e.type==='food-complete'||e.type==='drink-complete')&&e.studentId===round.player.id)audio.finishEating?.();
    const sound=soundForEvent(e,round.player);
    if(sound&&e.type!=='use-crunch'&&e.type!=='use-gulp')audio.effect?.(sound.kind,sound.gain);
    if(e.type==='elevator-start'){release();audio.effect?.('lift-depart',.58);}
    if(e.type==='elevator-arrived'){options.map=e.map;audio.effect?.('lift-arrive',.46);}
    if(e.type==='school-bell'){audio.effect?.('school-bell-in');scene.playFeedback?.('bell');}
    if(e.type==='flash-burst'||e.type==='ink-splash')audio.effect?.(e.type,.6);
    if(e.type==='complete'&&e.studentId===round.player.id&&e.points>0)scene.playFeedback?.('complete');
    if(['flash-throw','ink-throw','ingredient-throw'].includes(e.type))audio.effect?.('smoke-throw',.4);
    if(['smoke-throw','smoke-impact','smoke-bloom'].includes(e.type)){const p=round.player,dist=Math.hypot(e.x-p.x,e.z-p.z);if(dist<9)audio.effect?.(e.type,Math.max(.12,1-dist/10));}
    if(e.type==='wrong-grab')audio.effect?.('warning');
    if(['gum-score'].includes(e.type)&&e.studentId===round.player.id&&e.points>0)audio.effect?.('gum-score',.5);
    if(e.type==='bubble-release'&&!e.attached)audio.effect?.('bubble-release',.6);
    if(['bubble-hit','bubble-attached','rear-door'].includes(e.type))audio.effect?.(e.type==='bubble-attached'?'bubble-hit':e.type,.6);
    if(e.type==='peel-slip')audio.effect?.('banana-slip',.65);if(e.type==='peel-thrown')audio.effect?.('bananaPeel-throw',.4);
    if(e.type==='stunned'&&e.studentId===round.player.id){copyingExam=false;centerMove=null;resetDrawerLook();release();stopMovement();}
    if(e.type==='grabbed'){audio.effect?.('caught');if(e.studentId===round.player.id){release();stopMovement();}}
    if(e.type==='bound'){fx('caught');if(e.studentId===round.player.id){release();stopMovement();}}
    if(e.type==='rescued'&&e.rescuerId!=null)audio.effect?.('complete');

  }}
  function playChairSound(seated){
    if(lastSeated!==null&&lastSeated!==seated)audio.effect?.('chair',.6);
    lastSeated=seated;
  }
  function playFootsteps(s){const gain=teacherFootsteps.sample(s);if(gain>.002)audio.effect?.('step',gain);}
  function render(s){
    s=liftSelection.view(activeTeacherSnapshot(s));
    if(s.workshop&&!picker)picker=createWorkshopPicker({
      getRound:()=>round,
      enter(){release();stopMovement();unlock();},
      resume(){canvas.focus({preventScroll:true});lock();},
      reselect(){pause(false);},
      onLocalPick(id){options.character=id;scene.setCharacter?.(id);}
    });
    picker?.update(s,finished||pauseDialog.open||resultDialog.open||session.modal);
    workshopActive=!!s.workshop&&s.stage==='class';
    if(wheel.visible)wheel.refresh(s,gesturesAvailable(s));
    if(workshopActive&&!workshopHUD)workshopHUD=createWorkshopHUD(ui,castWorkshop);
    workshopHUD?.update(s);
    still=Boolean(s.player.still);submerged=Boolean(s.player.hiddenInShadow);
    scene.setGameplay(forScene(s));
    lastHover=canvas.dataset.interaction;
    playChairSound(s.player.seated);
    const p=s.player,teacher=s.role==='teacher';
    field($('#student-controls'),'hidden',teacher);
    field($('#teacher-controls'),'hidden',!teacher);
    const beforeClass=Boolean(s.stage&&s.stage!=='class'),formatTime=n=>`${Math.floor(Math.ceil(n)/60).toString().padStart(2,'0')}:${(Math.ceil(n)%60).toString().padStart(2,'0')}`;
    const data=ui.dataset;
    field(data,'stage',s.stage||'class');
    field(data,'elevatorPhase',s.elevator?.phase||'idle');
    field(data,'elevatorUsed',String(!!s.elevator?.used));
    field(data,'elevatorSelected',s.elevator?.selectedMap||'');
    field(data,'elevatorRemaining',String(s.elevator?.remaining||0));
    field(data,'status',s.status);
    field(data,'phase',s.teacher.phase);
    field(data,'score',String(s.score));
    field(data,'seated',String(p.seated));
    field(data,'crawling',String(Boolean(p.crouched&&!p.seated)));
    field(data,'caught',String(p.caught));
    field(data,'position',`${p.x.toFixed(2)},${p.z.toFixed(2)}`);
    const clock=beforeClass?(s.stage==='seating'?'入座 '+formatTime(s.stageTimeLeft):s.stage==='dismissal'?'课间休息':'课前集合'):'已抓捕 '+s.caughtCount+' / '+s.teamSize;
    text($('#round-clock'),s.elevator?.phase==='travel'?'':clock);
    const lessonTime=$('#lesson-time');
    if(lessonTime){
      field(lessonTime,'hidden',beforeClass);
      text(lessonTime,'距离下课 '+formatTime(s.timeLeft||0));
    }
    const staminaTeacher=(s.stage==='gathering'?(s.lobbyRole||s.role):s.role)==='teacher';
    const stamina=$('#teacher-stamina'),writing=String(Boolean(s.teacher.writing));
    if(stamina){
      field(stamina,'hidden',!staminaTeacher||workshopActive);
      field(stamina.dataset,'low',String(s.teacher.stamina<25));
      text($('#stamina-number'),Math.ceil(s.teacher.stamina??100)+'%');
      field($('#stamina-fill').style,'height',(s.teacher.stamina??100)+'%');
      field(stamina.dataset,'writing',writing);
    }
    field(data,'stamina',String(s.teacher.stamina??''));
    field(data,'writing',writing);
    text($('#round-score'),Math.floor(s.score+1e-8));
    text($('#round-target'),'/ '+s.target);
    field($('#score-fill').style,'width',clamp(s.score/s.target*100,0,100)+'%');
    field(data,'role',s.role);
    field(data,'map',s.map);
    const drawer=s.drawer,carrying=drawer.drawnSlot!==null,target=scene.getInteraction?.(),hover=target?.kind==='item'?target.slot:null;
    const door=s.interaction;
    if(door?.kind&&(door.kind==='rear-door'||door.kind==='dorm-door')&&
       (target?.kind!==door.kind||(target.doorId??target.id??'rear')!==door.doorId))round.setDoorUse(false);
    if(s.rescue?.id!=null&&(target?.kind!=='rescue'||target.id!==s.rescue.id))round.setRescue(null);
    if(s.exam?.using&&(s.exam.copyTarget!=null?(target?.kind!=='exam-copy'||target.id!==s.exam.copyTarget):s.exam.mode==='paper'&&target?.kind!=='exam-question'))round.setExamUse?.(null);
    if(s.fixtureUse&&(s.fixtureUse.id==='radio'?target?.kind!=='radio':s.fixtureUse.id.startsWith('sweep-')?target?.kind!=='ground-item'||'sweep-'+target.id!==s.fixtureUse.id:!['vending','clean-bin'].includes(target?.kind)||target.id!==s.fixtureUse.id))round.setFixtureUse?.(null);
    field(data,'bellPrompt',String(target?.kind==='bell'));
    field(data,'doorPrompt',String(target?.kind==='rear-door'||target?.kind==='dorm-door'||s.flight?.target?.close!=null));
    field(data,'examReading',String(s.exam?.mode==='card'));
    field(data,'drawerOpen',String(drawer.open));
    field(data,'selectedSlot',String(drawer.selectedSlot));
    field(data,'carrying',String(carrying));
    const lockerLabel=target?.kind==='locker'?(target.role==='teacher'?(s.workshop?'变身两面宿傩':'变身男老师'):target.role==='student'?'变身学生':''):'';
    const lift=liftPrompt(s,target);
    const device=supplyIntent(s);
    const openIntent=lockerLabel?{label:lockerLabel}:interactionIntent(s,target,'E'),closeIntent=interactionIntent(s,target,'Q');
    const closeLabel=device?'':isCloseIntent(closeIntent)?closeIntent.label:'';
    const potCooking=target?.kind==='hotpot'&&target.cooking&&!carrying;
    if(device)session.setActionLabels?.({label:device.use||'交互'},{label:device.back});
    else session.setActionLabels?.(target?.kind==='bell'?{label:'打铃'}:lift||openIntent||(potCooking?{label:'正在煮'}:null),s.elevator?.selectedMap?{label:'取消'}:closeIntent);
    let actionText='',potHint='';
    if(target?.kind==='computer'){
      if(!p.computerActive)actionText=session.touch?'使用电脑':'E 使用电脑';
      else if(p.computer?.app==='desktop')actionText=session.touch?'打开应用':'E 打开应用';
    }
    else if(target?.kind==='bell')actionText=queuedBell?.round===round?'正在准备教室…':'E 开始上课';
    else if(lift)actionText=lift.text;
    else if(target?.kind==='radio'&&!openIntent&&!closeIntent)actionText=s.radio?'播音中':'';
    else if(lockerLabel)actionText=session.touch?lockerLabel:keyLabel(controls.keys.interact)+' '+lockerLabel;
    else if(s.surveillance?.viewing!=null)actionText='Q 关闭监控';
    else if(target?.kind==='radar'&&!openIntent){
      actionText=s.radar?.active?'声音雷达运行中':s.radar?.nextPercent!=null?'捣蛋进度达到 '+s.radar.nextPercent+'% 可启用':'本局陷阱次数已用完';
    }
    else if(target?.kind==='surveillance'&&!openIntent){const info=s.surveillance;actionText=info?.nextPercent!=null?'捣蛋进度达到 '+info.nextPercent+'% 可启用':'本局陷阱次数已用完';}
    else if(p.captivity==='stunned'||p.stunLeft>0)actionText='';
    else if(p.captivity==='bound')actionText=p.bubble?.blowing?'松手吹出泡泡':'按住左键吹泡泡';
    else if(target?.kind==='exam-copy')actionText='按住左键 抄一道答案';
    else if(s.exam?.mode==='card'){
      const known=s.exam.hints.some(h=>h.question===s.exam.card);
      actionText=known?'已获得第'+(s.exam.card+1)+'题灵感 · Q 放回':s.exam.hints.length>=4?'灵感已满 · Q 放回':'按住左键 看答案 · Q 放回';
    }
    else if(s.exam?.mode==='paper')actionText=s.exam.hint!=null?'对准试卷 · 按住左键答第'+(s.exam.hint+1)+'题':s.exam.complete?'试卷已完成 · Q 放下红笔':'Q 放下红笔';
    else if(openIntent?.method==='setDoorUse'||closeIntent?.method==='setDoorUse'){
      actionText=openIntent?.method==='setDoorUse'?'按住 E 开门':'按住 Q 关门';
    }
    else if(closeLabel&&!openIntent)actionText='Q '+closeLabel;
    else if(target?.kind==='toilet-bowl'&&target.blocked&&!openIntent)actionText=s.toiletClogs[target.id]?'马桶堵塞':'正在冲水';
    // Pot actions share the bottom-right item controls. An E prompt is
    // enabled only when this frame's interaction would use that same pot.
    else if((target?.kind==='hotpot'&&openIntent?.method==='hold')||openIntent?.method==='takeCookedPiece')potHint=openIntent.label;
    else if(potCooking)potHint='cooking';
    else if(s.map==='hotpot'&&carrying&&s.selected==='hotpotPlate'&&!openIntent)potHint='aim';
    else if(drawer.drawnSlot!=null&&isEnergy(s.selected)&&!openIntent)actionText=(s.workshop?.energy>=100?'咒力已满':(session.touch?'按住使用':'按住左键')+'吸收 '+ENERGY_LABELS[s.selected]+' +'+ENERGY_VALUES[s.selected]);
    else if(s.map==='hotpot'&&carrying&&s.selected==='hotpotBite'&&!openIntent)potHint=canTossDish(s)?'toss':'eat';
    else if(s.fixtureUse?.id.startsWith('sweep-'))actionText='';
    else if(target?.litter&&p.broomHook!=null&&openIntent)actionText='E 拿起 · 按住左键 清扫';
    else if(openIntent)actionText=(openIntent.hold?'按住 ':'')+'E '+openIntent.label+(target?.kind==='item'?' '+(dishLabels[drawer.slots[target.slot]?.dish]||labels[drawer.slots[target.slot]?.action]||''):'');
    else if(closeIntent)actionText=(closeIntent.hold?'按住 ':'')+'Q '+closeIntent.label;
    else if(s.selected==='plunger'&&drawer.drawnSlot!=null)actionText='对准堵塞的马桶';
    else if(s.selected==='foodWaste'&&drawer.drawnSlot!=null)actionText='对准马桶';
    else if(drawer.drawnSlot!=null&&drawer.canReturn===false)actionText=drawer.source?.meal!=null?'低头按住左键食用':'Q 放下物品';
    else if(p.burpReadyLeft>0)actionText='左键 打嗝 · '+Math.ceil(p.burpReadyLeft);
    if(device)actionText=device.text;
    else if(s.holding&&drawer.drawnSlot!=null&&SUPPLIES[s.selected]?.food&&!p.eating){
      actionText=SUPPLIES[s.selected].liquid?'再低头一点就能喝了':'再低头一点就能吃了';
    }
    else if(drawer.drawnSlot!=null&&!openIntent&&s.selected==='tongs'&&s.supply?.clawAim!=null)actionText='左键 夹住同学';
    lastPrompt=device?null:openIntent;
    if(hintUntil>performance.now())actionText=interactionHint;
    // The pads already show the action. Keep the full verb and hold cue at the reticle.
    if(session.touch)actionText=actionText.replace(/按住 [EQ] /g,'按住').replace(/\b[EQ] /g,'').replace(/按住左键 */g,'按住').replace(/左键 */g,'');
    if(!session.touch)actionText=actionText.replace(/左键/g,keyLabel(controls.keys.use));
    text($('#drawer-hint'),supplyStatusText(s));
    renderUseProgress(s);
    field(canvas.dataset,'carriedItem',carrying?drawer.slots[drawer.drawnSlot]?.action||'':'');
    field($('#crosshair'),'hidden',!showCrosshair(s));
    const showSweep=showBroomUse(s,target);
    session.update(s,round,showSweep);referenceHUD.update(s,actionText,closeLabel,showSweep,potHint);
  }
  function renderUseProgress(s){
    const ring=$('#use-progress'),rescuing=s.rescue?.id!=null,bubble=s.player.bubble,blowing=Boolean(bubble?.blowing),plunging=s.player.mapActivity?.kind==='plunge',door=s.interaction?.kind==='rear-door'||s.interaction?.kind==='dorm-door',cycles=Number(bubble?.cycles)||0;
    const writing=s.role==='teacher'&&s.teacher.writing;
    const progress=s.flight?s.flight.progress:s.fixtureUse?s.fixtureUse.progress:writing?s.teacher.writeProgress:s.exam?.using?s.exam.progress:plunging?s.player.mapActivity.progress:blowing?(bubble.kind==='orange'&&cycles>=4?1:cycles-Math.floor(cycles)):door?s.interaction.progress:rescuing?s.rescue.progress:s.actionProgress;
    const visible=!s.paused&&(s.flight?.progress>0||s.fixtureUse||writing||s.exam?.using||plunging||blowing||door||rescuing||s.selected!=='pen'&&s.drawer.drawnSlot!==null&&!s.player.caught&&(s.holding||s.actionProgress>0));
    // The ring is sampled on every frame, including when there is no
    // interaction. Do not invalidate selectors or recreate accessibility
    // attributes unless the corresponding visible state actually changed.
    field(ring,'hidden',!visible);
    field(ring.dataset,'active',String(Boolean(s.fixtureUse)||s.flight?.progress>0||writing||door||s.holding));
    field(ring.dataset,'cycles',String(Math.floor(cycles)));
    attribute(ring,'aria-valuenow',Math.round(clamp(progress,0,1)*100));
    attribute(ring,'aria-label',s.flight?'无人机操作进度':writing?'写板书进度':plunging?'疏通进度':blowing?'吹泡泡':door?(s.interaction.closed?'关门进度':'开门进度'):rescuing?'解救进度':s.fixtureUse?.id.startsWith('sweep-')?'清扫进度':s.fixtureUse?'按住按钮':'物品使用进度');
    field(ring.dataset,'charged','false');
    const size=(blowing?54+Math.min(bubble?.kind==='orange'?4:5,Math.floor(cycles))*13:54)+'px';
    field(ring.style,'width',size);
    field(ring.style,'height',size);
    field($('#use-progress-fill').style,'strokeDashoffset',String(100-clamp(progress,0,1)*100));
    field(ui.dataset,'useProgress',String(progress));
    field(ui.dataset,'holding',String(s.holding));
    field(ui.dataset,'bubbleProgress',String(bubble?.progress||0));
    field(ui.dataset,'bubbleCooldown',String(bubble?.cooldown||0));
  }

  function movement(){
    // Capture/binding can turn the authoritative player without mouse input.
    // Derive movement from that same heading, including the first rescued frame.
    if(still||picker?.open)return;
    const flight=flightView(),heading=flight||round.player;
    yaw=heading.yaw||0;pitch=heading.pitch||0;
    const touch=session.axes();computerStick(touch.side,touch.forward);
    let side=touch.side+(keys.has('right')?1:0)-(keys.has('left')?1:0),forward=touch.forward+(keys.has('forward')?1:0)-(keys.has('back')?1:0);if(computerStation!=null||session.computer||session.modal||resultDialog.open||round.paused)side=forward=0;const len=Math.hypot(side,forward)||1;side/=len;forward/=len;
    round.setMovement(Math.sin(yaw)*forward-Math.cos(yaw)*side,Math.cos(yaw)*forward+Math.sin(yaw)*side);if(!keys.has('crawl'))waitForCrawlRelease=false;
    if(flight){
      const lift=(touchUp||keys.has('jump')?1:0)-(touchDown||keys.has('lowerDrone')?1:0);
      const op=round.paused||session.modal?'level':lift>0?'up':lift<0?'down':'level';
      if(lastLift!==op){lastLift=op;round.controlSupply(op);}
      return;
    }
    setPosture(touch.crawl||!waitForCrawlRelease&&keys.has('crawl'));
  }
  function frame(now){
    // The rules already substep at 60 Hz. Preserve ordinary slow-frame time;
    // only a long foreground stall is bounded to avoid an unbounded catch-up.
    if(!active)return;raf=requestAnimationFrame(frame);const dt=Math.min(.25,Math.max(0,(now-last)/1000||0));last=now;movement();const s=round.step(dt);
    if((s.flight?.id??null)!==pilotId){
      pilotId=s.flight?.id??null;
      touchUp=touchDown=aiming=false;lastLift='level';session.clearCrawl?.();
      keys.delete('jump');keys.delete('crawl');keys.delete('lowerDrone');inputs.clear();resetDrawerLook();
      heldInteraction=null;centerMove=null;lastHud=-Infinity;
    }
    if(s.player.still&&!still){
      keys.clear();inputs.clear();physicalKeys.clear();centerMove=null;resetDrawerLook();copyingExam=sweeping=false;
      audio.eating?.(null);
    }
    if(s.player.still!==still&&s.workshop)render(s);
    if(!still)updateDrawerLook(s,dt);updateComputerFocus(s,now);reportVideoWatching(s,now);processEvents();vision?.update(s);

    const using=inputs.size>0&&s.holding&&!s.paused&&s.status==='playing'&&!isEnergy(s.selected);
    const eatingSeconds=using&&s.player.eating?Math.min(s.actionProgress*INTERACTION_SECONDS,Math.max(0,now-usePressedAt)/1000):null;
    radarTick(s);suppliesAudio.update(s,using);
    // Share the original recording and its pause/resume cursor across all foods.
    audio.eating?.(eatingSeconds,using);
    const hallMessage=hallNotice(s);if(hallMessage)feedback(hallMessage,'info');
    playFootsteps(s);
    if(now-lastHud>80||canvas.dataset.interaction!==lastHover){lastHud=now;render(s);}else{renderUseProgress(s);scene.setGameplay(forScene(liftSelection.view(s)));}
    if(s.stage==='gathering'&&s.status==='playing'&&finished){
      if(!round.network&&s.role==='teacher')chooseRole('student');
      keys.clear();inputs.clear();finished=false;continued=false;if(resultDialog.open)resultDialog.close();session.reset();teacherFootsteps.reset();render(round.snapshot());canvas.focus({preventScroll:true});lock();
    }else if((s.status==='won'||s.status==='lost')&&!finished){
      finished=true;continued=!!s.continued;render(s);if(!continued)finish(s);
    }
  }
  function start(nextOptions){
    suppliesAudio.stop();
    wheel.cancel();waitForCrawlRelease=false;
    liftSelection.clear();
    picker?.reset();
    if(nextOptions?.role)options={soloTeammates:nextOptions.soloTeammates,workshop:nextOptions.workshop==='curse'?'curse':undefined,teacherAppearance:resolveTeacherAppearance(nextOptions.teacherAppearance),role:nextOptions.role==='teacher'?'teacher':'student',map:playableCampusMap(nextOptions.map)??'classroom',duration:nextOptions.duration||600,target:nextOptions.target||120,chalkStamina:nextOptions.chalkStamina===true,tuning:nextOptions.tuning,character:nextOptions.character||options.character};
    else if(active)options={...options,...round.snapshot().settings};
    // The first solo lobby is random. Continue the round sequence for
    // restarts; multiplayer and elevators keep the host's existing seed.
    if(!externalRound){
      const seed=round.network||round.status==='ready'?Date.now()>>>0:(round.seed+1)>>>0;
      round=createSoloRound({...options,seed});
    }
    cancelAnimationFrame(raf);if(pauseDialog.open)pauseDialog.close();if(resultDialog.open)resultDialog.close();release();keys.clear();session.reset();teacherFootsteps.reset();if(externalRound)round.reset(round.seed);if(!round.network&&options.character){round.player.character=options.character;round.player.variant=options.character;}round.start({gathering:!externalRound||nextOptions?.gathering===true});yaw=round.player.yaw||0;pitch=round.player.pitch||0;round.setLook(yaw,pitch);
    computerStation=null;releasedStation=null;focusRetryAt=0;keyboardSelection=false;framedApp=null;centerMove=null;resetDrawerLook();
    queuedBell=null;lastPrompt=null;hintUntil=0;hallNotice=createHallNotice();active=true;finished=false;continued=false;lastFriends='';lastTeacher=null;lastSeated=null;document.body.classList.add('playing');ui.hidden=false;$('#menu').inert=true;$('#menu').setAttribute('aria-hidden','true');
    $('#speech').hidden=true;roundNotices.reset();
    $('#student-controls').hidden=round.snapshot().role==='teacher';$('#teacher-controls').hidden=round.snapshot().role!=='teacher';
    audio.gameplay=true;audio.apply();audio.start();suppliesAudio.warm();render(round.snapshot());last=performance.now();raf=requestAnimationFrame(frame);canvas.focus({preventScroll:true});lock();
  }
  function exit(){
    suppliesAudio.stop();
    liftSelection.clear();
    queuedBell=null;
    workshopHUD?.dispose();workshopHUD=null;workshopActive=still=submerged=false;
    radarTick(null);active=false;picker?.reset();release();stopMovement();unlock();session.reset();if(round.network){round.leave();externalRound=null;}cancelAnimationFrame(raf);roundNotices.reset();if(pauseDialog.open)pauseDialog.close();if(resultDialog.open)resultDialog.close();
    audio.gameplay=false;audio.apply();vision?.update(null);scene.setGameplay(null);ui.hidden=true;document.body.classList.remove('playing');$('#menu').inert=false;$('#menu').removeAttribute('aria-hidden');onExit?.();
  }
  function pause(value=true){if(!active||finished||picker?.open)return;release();stopMovement();round.pause(value);if(value){unlock();if(!pauseDialog.open)pauseDialog.showModal();}else{if(pauseDialog.open)pauseDialog.close();}render(round.snapshot());if(!value)lock();}
  const canInput=()=>active&&!picker?.open&&!still&&!submerged&&!resultDialog.open&&!session.modal&&!round.paused&&(round.status==='playing'||finished&&continued);
  let copyingExam=false,sweeping=false;
  // A cancelled finger is not a normal release (which could fire an item).
  // Keep other pointers, the stick, and long E interactions intact.
  function cancelTouchUse(){
    inputs.delete('touch');
    if(inputs.size||!active||finished)return;
    const state=round.snapshot();
    suppliesAudio.interrupt();audio.eating?.(null);
    if(sweeping||state.fixtureUse?.id.startsWith('sweep-'))round.setFixtureUse(null);
    sweeping=false;
    if(copyingExam||state.exam?.copyTarget!=null)round.setExamCopy?.(null);
    else if(state.exam?.using)round.setExamUse?.(null);
    copyingExam=false;
    round.hold(false);
    render(round.snapshot());
  }
  function beginLiftTap(x,y){
    if(!canInput()||!inElevator(round.player,round.map))return null;
    const key=scene.liftKeyAt?.(x,y);
    if(!key)return null;
    // Require both ends of a tap to hit the same key. Sliding from a
    // number onto the red button must never confirm a pending selection.
    return (upX,upY)=>{
      if(!canInput())return;
      const hit=scene.liftKeyAt(upX,upY);
      if(hit?.kind===key.kind&&hit.map===key.map)pressLift(round.snapshot(),hit);
    };
  }
  function pressLift(s,target){
    hintUntil=0;
    const accepted=liftSelection.press(s,target,map=>round.travelFloor(map));
    processEvents();render(round.snapshot());return accepted;
  }
  function hold(id,value){
    if(!value&&inputs.delete(id)){
      if(!inputs.size){suppliesAudio.interrupt();audio.eating?.(null);round.releaseUse();}
      render(round.snapshot());return;
    }
    if(!canInput())return;
    const state=round.snapshot();
    const copy=scene.getInteraction?.();
    if(state.flight||state.player.clampedBy!=null)return;
    if(state.drawer?.drawnSlot!=null&&isSupply(state.selected)){
      if(!value)return;
      if(round.hold(true)){
        if(!inputs.size)usePressedAt=performance.now();
        inputs.add(id);
      }else if(state.selected==='tongs')feedback('靠近并对准同学，再夹取','info');
      processEvents();render(round.snapshot());return;
    }
    if(value&&liftKey(copy))return pressLift(state,copy);
    if((state.lobbyRole||state.role)==='teacher'){if(value)round.throwChalk();processEvents();render(round.snapshot());return;}
    const monitor=copy?.kind==='computer'?copy:scene.getAimedComputer?.();
    if(computerStation!=null||session.computer||monitor?.kind==='computer'){
      if(value)computerClick(false,monitor);
      return;
    }
    const exam=state.exam;
    if(state.cleanup&&state.player.broomHook!=null&&state.drawer.drawnSlot==null){
      if(value&&copy?.kind==='ground-item'&&copy.litter){sweeping=true;round.setFixtureUse('sweep-'+copy.id);return;}
      if(!value&&(sweeping||state.fixtureUse?.id.startsWith('sweep-'))){sweeping=false;round.setFixtureUse(null);return;}
    }
    if(exam&&((value&&copy?.kind==='exam-copy')||(!value&&(copyingExam||exam.copyTarget!=null)))){copyingExam=value;round.setExamCopy?.(value?copy.id:null);return;}
    if(exam?.mode){
      const target=copy;
      const question=exam.mode==='card'?-1:target?.kind==='exam-question'?target.id:null;
      if(value&&exam.mode==='paper'&&target?.kind==='exam-question'&&question==null&&!exam.complete)feedback('现在还没有什么灵感','info');
      if(!value||question!=null)round.setExamUse(value?question:null);
      render(round.snapshot());return;
    }
    if(value&&round.player.burpReadyLeft>0){round.burp?.();return;}
    if(value&&canTossDish(state)){
      if(round.throwIngredient()===false)interactionFailed('throwIngredient');
      processEvents();render(round.snapshot());return;
    }
    if(value&&round.hold(true)){
      if(!inputs.size)usePressedAt=performance.now();
      inputs.add(id);
    }
    render(round.snapshot());
  }
  function applyIntent(key,s=round.snapshot(),target=scene.getInteraction?.()){
    if(!active||finished||round.paused||round.status!=='playing')return false;
    const intent=interactionIntent(s,target,key);
    hintUntil=0;
    if(!intent){
      if(key==='E'&&lastPrompt){interactionFailed(target?lastPrompt.method:null);render(s);}
      return false;
    }
    // Cancel consumption without releasing a charged throwable. Then perform
    // precisely one semantic command; a false result never falls through.
    if(key==='Q'||key==='Space'&&(inputs.size||heldInteraction||s.holding||s.exam?.using||s.fixtureUse))release();
    const primary=key==='E'||key==='Space'||intent.hold;
    const result=primary&&round.sendInteraction?round.sendInteraction(intent):round[intent.method]?.(...intent.args);
    if(primary){
      if(result===false)interactionFailed(intent.method);
      else if(intent.hold){heldInteraction=intent.method;heldKey=key;}
    }
    processEvents();render(round.snapshot());
    if(result!==false){if(!round.snapshot().player.computerActive)lock();}
    return result;
  }
  function take(){
    if(!canInput())return;
    const s=round.snapshot(),target=scene.getInteraction?.();
    if(s.flight){
      const accepted=round.controlSupply('use');
      if(accepted){heldInteraction='flight';heldKey='E';}
      return accepted;
    }
    if(s.player.clampId!=null)return round.controlSupply('release');
    if(s.player.clampedBy!=null)return false;
    if(target?.kind==='computer')return computerClick(true,target);
    if(computerStation!=null||session.computer)return;
    lock();
    if(target?.kind==='bell'){
      hintUntil=0;
      const result=session.startBell?session.startBell():startClassWhenReady();
      if(result===false)interactionFailed('startBell');
      processEvents();render(round.snapshot());return result;
    }
    if(liftKey(target))return pressLift(s,target);
    if(target?.kind==='locker'){
      if(s.stage!=='gathering'||s.status!=='playing'||s.elevator?.phase==='travel'||s.player.seated)return false;
      return chooseRole(target.role);
    }
    return applyIntent('E',s,target??null);
  }
  function putBack(){
    if(!canInput())return;
    if(inFlight()){
      endInteraction();
      if(!round.snapshot().flight?.target?.close)return round.controlSupply('exit');
      const accepted=round.controlSupply('close');
      if(accepted){heldInteraction='flight';heldKey='Q';}
      return accepted;
    }
    const p=round.player;
    if(p._clampedBy!=null||p.clampedBy!=null||p._clampId!=null||p.clampId!=null)
      return round.controlSupply('release');
    if(computerStation!=null||session.computer)return leaveComputer();
    if(canInput()&&liftSelection.clear()){
      render(round.snapshot());return true;
    }
    return applyIntent('Q');
  }
  const heldInput=bindHeldUseInput({canvas,document,window,canInput:()=>!wheel.visible&&canInput()&&controls.keys.use==='Mouse0',onHold:value=>hold('pointer',value),onRelease:release,onLock:lock});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('pointerdown',e=>{if(e.button===2&&canInput()){const s=round.snapshot();
    if(hasTube(s)){aiming=true;render(s);return;}
if((s.stage==='gathering'?s.lobbyRole||s.role:s.role)==='teacher'&&controls.keys.skill==='Mouse2'){round.teacherSkill?.();processEvents();render(round.snapshot());return;}release();dragLook=true;dragX=e.clientX;dragY=e.clientY;}});window.addEventListener('pointerup',e=>{if(e.button===2){dragLook=false;aiming=false;}});
  canvas.addEventListener('pointercancel',()=>{aiming=false;});
  document.addEventListener('mousemove',e=>{if(wheel.move(e)||!canInput()||(!dragLook&&document.pointerLockElement!==canvas))return;const locked=document.pointerLockElement===canvas,dx=locked?e.movementX:e.clientX-dragX,dy=locked?e.movementY:e.clientY-dragY;dragX=e.clientX;dragY=e.clientY;look(dx,dy);});
  document.addEventListener('pointerlockchange',()=>{document.body.classList.toggle('mouse-locked',document.pointerLockElement===canvas);});
  $('#unstuck-game').addEventListener('click',()=>{
    if(!active||finished||!pauseDialog.open)return;
    pause(false);
    const station=round.snapshot().player.computer?.stationId;
    if(!round.unstuck())interactionFailed('unstuck');
    else if(station!=null)releasedStation=station;
    processEvents();render(round.snapshot());
  });
  $('#pause-game').addEventListener('click',()=>pause());$('#resume-game').addEventListener('click',()=>pause(false));
  $('#restart-game').addEventListener('click',start);$('#retry-game').addEventListener('click',async()=>{const button=$('#retry-game');if(button.disabled)return;button.disabled=true;
    try{const accepted=await round.continueAfterClass();if(accepted){continued=true;resultDialog.close();keys.clear();canvas.focus({preventScroll:true});lock();}}
    catch(e){$('#result-detail').textContent=e.message;}finally{button.disabled=false;}});$('#leave-game').addEventListener('click',exit);$('#result-menu').addEventListener('click',exit);
  pauseDialog.addEventListener('cancel',e=>{e.preventDefault();pause(false);});resultDialog.addEventListener('cancel',e=>{e.preventDefault();exit();});
  document.addEventListener('keydown',e=>{
    if(!active||picker?.open||pauseDialog.open||resultDialog.open||session.modal||document.querySelector('#settings-dialog')?.open)return;
    // Both physical Shift keys descend, independent of crawl bindings.
    const action=inFlight()&&/^Shift(Left|Right)$/.test(e.code)?'lowerDrone':actionForCode(e.code,controls);
    if(wheel.key(e,action)){e.preventDefault();return;}
    if(action!=='lowerDrone'&&e.code===gestureKey(controls.keys,workshopActive)&&!session.computer&&computerStation==null){
      e.preventDefault();if(!e.repeat)openGestures(e.code);return;
    }
    if(workshopActive&&!session.computer&&computerStation==null){
      const index=['Digit1','Digit2','Digit3','KeyG'].indexOf(e.code);
      if(index>=0){e.preventDefault();if(!e.repeat)castWorkshop(index);return;}
      if(still&&action!=='pause'&&action!=='mic')return;
    }
    if(action==='pause'){e.preventDefault();pause();return;}
    if(action==='torch'){
      if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target?.isContentEditable||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName))return;
      if(!e.repeat)toggleTorch();
      return;
    }
    if(action==='mic'&&!e.repeat){e.preventDefault();toggleMic();return;}
    if(computerStation!=null||session.computer){
      if(!canInput())return;
      const direction=({forward:'up',back:'down',left:'left',right:'right'})[action]||
        (!action&&({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'})[e.code]);
      e.preventDefault();
      if(direction){chooseComputerDirection(direction);return;}
      if(e.repeat)return;
      if(action==='return')putBack();
      else if(action==='jump')jumpOrStand();
      else if(e.code==='Enter'||e.code==='NumpadEnter'||action==='use'||action==='interact')computerClick(true);
      return;
    }
    if(action){e.preventDefault();if(e.repeat)return;physicalKeys.set(e.code,action);keys.add(action);if(action==='crawl'&&!inFlight()&&round.snapshot().player.onBed){if(canInput())round.setBedLying(!round.player.lying);}else if(action==='skill'){if(canInput()&&round.snapshot().role==='teacher')round.teacherSkill?.();}else if(action==='jump')jumpOrStand();else if(action==='interact')take();else if(action==='return')putBack();else if(action==='use'){lock();hold('keyboard',true);}}
  });
  document.addEventListener('keyup',e=>{if(wheel.release(e.code)){e.preventDefault();return;}const action=physicalKeys.get(e.code)||actionForCode(e.code,controls);physicalKeys.delete(e.code);if(![...physicalKeys.values()].includes(action))keys.delete(action);if(action==='crawl')setPosture(keys.has('crawl'));if(action==='use')hold('keyboard',false);if((action==='interact'||action==='return')&&!keys.has(action))endInteraction(action==='return'?'Q':'E');});
  window.addEventListener('blur',()=>{
    if(!active||finished)return;
    pause();
  });document.addEventListener('visibilitychange',()=>{if(document.hidden&&active&&!finished)pause();});
  return{start,exit,setRound(value){externalRound=value;if(value)round=value;},get active(){return active;},dispose(){exit();picker?.dispose();window.removeEventListener('campus-controls-change',refreshControls);heldInput.dispose();wheel.dispose();vision?.dispose();session.dispose();referenceHUD.dispose();}};
}
