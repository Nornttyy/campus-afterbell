import {MAX_ROOM_PLAYERS,scaleForPlayers} from './room-size464.js?v=campus-464&rev=464';
import {watchPadLayout} from './pad-layout337.js?v=campus-337&rev=458';
import {text,field,attribute} from './hud-write337.js?v=campus-337&rev=337';
import {touchIcon,setTouchFace,stickAxes} from './touch-pad336.js?v=campus-336&rev=458';
import {studentPortrait,teacherPortrait} from './workshop-menu309.js?v=campus-312&rev=465';
import {resolveTeacherAppearance} from './teacher-roster304.js?v=campus-337&rev=465';
import {useVerb} from './round-guide287.js?v=campus-334&rev=465';
import {computerControls} from './computer-rules55.js?v=campus-287&rev=465';
import {createRadioUI} from './radio-player93.js?v=campus-334&rev=465';
import {RULE_FIELDS,tuningForm,readTuning} from './round-tuning93.js?v=campus-271&rev=271';
import {readControls,applyTouchStyle,actionForCode,usesTouchControls} from './control-settings64.js?v=campus-249&rev=458';
// Browser input and presentation only; score, inventory and Snake live on the server.
export function createSessionUI({root,commands,radioContext}){
  const host=document.createElement('div');host.id='session-ui';host.innerHTML=`<aside class="room-badge"><b id="session-code"></b><span id="session-count"></span><button id="session-mic" aria-label="打开麦克风">麦克风关</button></aside><section id="session-lobby" hidden><b id="session-status"></b><button id="session-bell">开始上课</button></section><dialog id="session-settings" class="sheet" aria-label="房间设置" data-page="room"><nav class="book-tabs" aria-label="设置页面"><button id="live-room-tab" aria-pressed="true">房间设置</button><button id="live-rules-tab" aria-pressed="false">规则设置</button></nav><button id="session-settings-close" class="book-close" aria-label="保存并关闭">×</button><header class="book-heading"><input id="session-room-title" maxlength="36" aria-label="房间名称" value="同学的房间"></header><section class="book-room-page"><div class="book-line"><button id="book-rules-link">规则　　自定义规则 ↗</button><label>上课铃权限<select id="session-bell-access"><option value="all">所有玩家</option><option value="host">仅房主</option></select></label></div><section class="book-roster"><h3>房间内玩家</h3><ul id="session-roster"></ul><form id="room-compose" hidden><label><span id="room-recipient"></span><input id="room-note-text" maxlength="160" autocomplete="off" required></label><button type="submit">发送</button><button type="button" id="room-note-cancel">取消</button></form><div id="room-notes" aria-live="polite"></div></section><div class="book-line"><label id="session-capacity-label">玩家上限 <input id="session-capacity" type="range" min="2" max="${MAX_ROOM_PLAYERS}" value="${MAX_ROOM_PLAYERS}"><output id="book-capacity">${MAX_ROOM_PLAYERS}</output></label><label id="visibility-label">公开模式<select id="session-visibility"><option value="private">私人</option><option value="public">公开</option></select></label></div></section><section class="book-rules-page"><div class="round-values"><label>上课时长（分钟）<input id="session-duration" type="number" min="0" step="any" required value="10"></label><label>捣蛋目标<input id="session-target" type="number" min="0" step="any" required value="120"></label><label class="chalk-setting"><input id="session-chalk-stamina" type="checkbox"> 粉笔消耗体力</label></div>${tuningForm('live-rule')}</section></dialog><section id="touch-controls" hidden><div id="touch-stick" aria-label="移动"><i></i><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M44 14 50 8l6 6M86 44l6 6-6 6M56 86l-6 6-6-6M14 56l-6-6 6-6"/></svg></div><div id="touch-look" aria-label="拖动转向"></div><div class="touch-actions"><button id="touch-e">${touchIcon('hand')}<span>拿取</span></button><button id="touch-q">${touchIcon('back')}<span>返回</span></button><button id="touch-use">${touchIcon('use')}<span>使用</span></button><button id="touch-crawl">${touchIcon('crawl')}<span>爬行</span></button><button id="touch-torch" aria-label="手电筒" hidden>${touchIcon('torch')}<span>开灯</span></button><button id="touch-skill" hidden>${touchIcon('eraser')}<span>技能</span></button><button id="touch-jump">${touchIcon('jump')}<span>跳跃</span></button></div></section>`;root.append(host);
  const elements=new Map();
  const $=selector=>{
    if(!elements.has(selector))elements.set(selector,host.querySelector(selector));
    return elements.get(selector);
  };
  const listen=(el,event,fn)=>{el.addEventListener(event,fn);cleanups.push(()=>el.removeEventListener(event,fn));},cleanups=[];
  let radio;
  const ensureRadio=()=>radio??=createRadioUI(document,()=>Boolean(commands.silent?.()),radioContext);
  listen($('#session-capacity'),'input',()=>{$('#book-capacity').textContent=$('#session-capacity').value;});
  let microphoneError='',computer=false,touchSide=0,touchForward=0,crawl=false,stickId=null,lookId=null,lookPoint=null;
  let settingsOwner=null,settingsStage=null,settingsEditable=true,settingsAllowed=false;const settingsDraft=new Map();
  function tap(selector,action){
    const button=$(selector);
    listen(button,'pointerdown',e=>{
      if(e.button>0||button.disabled)return;
      e.preventDefault();action();
    });
    listen(button,'click',e=>{if(!e.detail&&!e.pointerType)action();});
  }
  let roomCapacity=null,hasTuning=false,bellAllowed=false,currentRoom=null,rosterKey=null;
  function bookPage(page){
   $('#session-settings').setAttribute('data-page',page);
   $('#live-room-tab').setAttribute('aria-pressed',String(page==='room'));
   $('#live-rules-tab').setAttribute('aria-pressed',String(page==='rules'));
  }
  listen($('#live-room-tab'),'click',()=>bookPage('room'));
  for(const id of ['#live-rules-tab','#book-rules-link'])listen($(id),'click',()=>bookPage('rules'));
  let recipient=null;
  listen($('#room-note-cancel'),'click',()=>{recipient=null;$('#room-compose').hidden=true;});
  listen($('#room-compose'),'submit',event=>{
   event.preventDefault();const text=$('#room-note-text').value.trim();
   if(!text||!recipient)return;commands.roomSocial?.('message',recipient,text);
   $('#room-note-text').value='';$('#room-compose').hidden=true;recipient=null;
  });
  const socialIconPaths={
   friend:'M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM1 21v-2c0-4 3.6-6.5 8-6.5 4.2 0 7.8 2.5 7.8 6.5v2ZM18.5 5h2v3h3v2h-3v3h-2v-3h-3V8h3Z',
   accepted:'m3 12 3-3 4 4 8-9 3 3-11 12Z',
   message:'M4 3h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9l-6 4v-4H2V5a2 2 0 0 1 2-2Zm2.2 6.2a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Zm5.7 0a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Zm5.7 0a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z',
   remove:'M15 2h5a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2h-5v-3h4V5h-4ZM9 5l8 7-8 7v-4.8H2V9.8h7Z'
  };
  function paintRoster(room,player,workshop){
   const members=room?.members||[{id:'solo',name:player?.name||'我',connected:true,character:workshop?.kit}];
   const key=JSON.stringify([!!workshop,room?.hostId,members.map(m=>[m.id,m.name,m.connected,m.character,m.rolePreference,m.role,m.friendSent,m.friendReceived]),room?.notes?.at(-1)?.seq,room?.selfId]);
   if(key===rosterKey)return;rosterKey=key;
   const list=$('#session-roster');list.textContent='';
   for(const m of members){
    const row=document.createElement('li'),avatar=document.createElement('img'),name=document.createElement('span');
    const student=m.character!=='teacher'&&m.role!=='teacher'&&m.rolePreference!=='teacher';
    avatar.className='book-avatar';avatar.alt='';avatar.src=new URL(workshop&&!student?teacherPortrait(true):studentPortrait(m.character,workshop),import.meta.url).href;
    name.textContent=m.name+(m.id===(room?.hostId||'solo')?'（房主）':'')+(m.connected===false?'（离线）':'');
    row.append(avatar);row.append(name);list.append(row);
    if(!room)continue;
    const self=m.id===room.selfId,tools=document.createElement('span');tools.className='roster-tools';row.append(tools);
    function button(icon,label,run,disabled=false){
     const b=document.createElement('button');b.type='button';
     b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+socialIconPaths[icon]+'"/></svg>';b.title=label;b.setAttribute('aria-label',label+' · '+m.name);b.disabled=self||!m.connected||disabled;b.onclick=run;tools.append(b);
    }
    const friend=m.friendSent&&m.friendReceived;
    button(friend?'accepted':'friend',friend?'已是房间好友':m.friendReceived?'接受好友请求':m.friendSent?'好友请求已发送':'添加房间好友',()=>commands.roomSocial?.('friend',m.id),m.friendSent);
    button('message','发私信',()=>{recipient=m.id;$('#room-recipient').textContent='给 '+m.name;$('#room-compose').hidden=false;$('#room-note-text').focus();});
    if(room.selfId===room.hostId)button('remove','移出房间',()=>{if(window.confirm('将'+m.name+'移出房间？'))commands.roomSocial?.('remove',m.id);});
   }
   const notes=$('#room-notes');notes.textContent='';
   for(const msg of room?.notes||[]){const line=document.createElement('div');line.textContent=msg.from===room.selfId?'我 → '+(members.find(m=>m.id===msg.to)?.name||'同学')+'：'+msg.text:msg.name+'：'+msg.text;notes.append(line);}
   if(recipient&&!members.some(m=>m.id===recipient&&m.connected)){recipient=null;$('#room-compose').hidden=true;}
  }
  const settingInputs=['#session-duration','#session-target','#session-chalk-stamina','#session-capacity','#session-room-title','#session-bell-access','#session-visibility',...RULE_FIELDS.map(f=>'#live-rule-'+f.key)];
  function readSettings(){
    const duration=Number($('#session-duration').value),target=Number($('#session-target').value);
    if(!Number.isFinite(duration*60)||duration<=0){$('#session-duration').reportValidity?.();return null;}
    if(!Number.isFinite(target)||target<=0){$('#session-target').reportValidity?.();return null;}
    const tuning=readTuning($,'live-rule');if(!tuning)return null;
    const capacity=Number($('#session-capacity').value);
    if(roomCapacity!==null&&(!Number.isInteger(capacity)||capacity<Number($('#session-capacity').min)||capacity>MAX_ROOM_PLAYERS)){$('#session-capacity').reportValidity?.();return null;}
    const settings={duration:duration*60,target,chalkStamina:Boolean($('#session-chalk-stamina').checked)};
    if(hasTuning||Object.keys(tuning).length)settings.tuning=tuning;
    if(roomCapacity!==null&&capacity!==roomCapacity)settings.capacity=capacity;
    if(currentRoom){
      const fields=[['title','#session-room-title','同学的房间'],['bellAccess','#session-bell-access','host'],['visibility','#session-visibility','private']];
      for(const [key,id,fallback] of fields){
        if(currentRoom.settings?.[key]!==undefined||settingsDraft.has(id))settings[key]=$(id).value.trim()||fallback;
      }
    }
    return settings;
  }
  function startBell(){if(!bellAllowed)return false;if(!settingsEditable)return commands.bell();const settings=readSettings();return settings?commands.bell(settings):false;}
  listen($('#session-bell'),'click',startBell);listen($('#session-mic'),'click',()=>commands.mic());
  const settingsButton=document.createElement('button');settingsButton.id='session-settings-open';settingsButton.className='paper-button';settingsButton.textContent='房间设置';settingsButton.hidden=true;
  document.querySelector?.('#pause-dialog')?.append?.(settingsButton);
  function openSettings(){if(!settingsAllowed)return false;bookPage('room');clearTouchInput();commands.unlock?.();$('#session-settings').showModal();return true;}
  listen(settingsButton,'click',openSettings);
  function closeSettings(){if(settingsEditable){const settings=readSettings();if(!settings)return;commands.configure?.(settings);}$('#session-settings').close();}
  listen($('#session-settings-close'),'click',closeSettings);
  listen($('#session-settings'),'keydown',e=>{if(actionForCode(e.code,readControls())==='return'&&!e.repeat){e.preventDefault();e.stopPropagation();closeSettings();}});
  // A delayed room snapshot must not erase a value between Tab and Start.
  // Keep locally edited fields until this lobby ends; Start sends the final
  // validated pair atomically rather than depending on a prior change ACK.
  for(const id of settingInputs){
    listen($(id),'input',()=>{if(settingsEditable)settingsDraft.set(id,$(id).value);});
    listen($(id),'change',()=>{if(!settingsEditable)return;settingsDraft.set(id,$(id).value);const settings=readSettings();if(settings)commands.configure?.(settings);});
  }
  const coarse=matchMedia('(pointer: coarse)'),fine=matchMedia('(pointer: fine)'),hover=matchMedia('(hover: hover)');
  let touch=null,paused=false,stickRect=null,aim=null,liftTap=null;
  const stick=$('#touch-stick'),look=$('#touch-look'),actionPointers=new Map();
  let controlPrefs=readControls();
  const padLayout=watchPadLayout(root);
  function updateMode(){
    const enabled=usesTouchControls(controlPrefs.inputMode,{coarse:coarse.matches,fine:fine.matches,hover:hover.matches,touchPoints:navigator.maxTouchPoints});
    if(touch!==null&&enabled!==touch){clearTouchInput();if(enabled)commands.unlock?.();}
    touch=enabled;
    root.setAttribute('data-input-mode',touch?'mobile':'desktop');
    $('#touch-controls').hidden=!touch||paused;
    padLayout.set(controlPrefs,enabled);
  }
  function updateControls(event){
    controlPrefs=event?.detail||readControls();applyTouchStyle($('#touch-controls'),controlPrefs);updateMode();
  }
  updateControls();
  if(globalThis.window?.addEventListener)listen(window,'campus-controls-change',updateControls);
  for(const query of [coarse,fine,hover])if(query.addEventListener)listen(query,'change',updateMode);
  function releaseCapture(element,id){if(id!==null&&element.hasPointerCapture?.(id))element.releasePointerCapture(id);}
  // Clear ownership before releasing capture: browsers emit lostpointercapture
  // after a normal pointerup too. That notification must not cancel another hand.
  function clearCrawl(){crawl=false;$('#touch-crawl').setAttribute('aria-pressed','false');}
  function clearTouchInput(){
    const oldStick=stickId,oldLook=lookId,actions=[...actionPointers];
    stickId=lookId=null;lookPoint=stickRect=aim=liftTap=null;
    for(const [element] of actions)element.removeAttribute?.('data-held');
    stick.removeAttribute?.('data-held');actionPointers.clear();touchSide=touchForward=0;
    clearCrawl();
    stick.firstElementChild.style.transform='';
    releaseCapture(stick,oldStick);releaseCapture(look,oldLook);
    for(const[element,id]of actions)releaseCapture(element,id);
    if(actions.length)commands.cancel?.();
  }
  // Read the pad bounds once at touch-down, away from the move hot path.
  function updateStick(e){
    const r=stickRect,radius=Math.min(r.width,r.height)*.39;
    if(!radius)return;
    const axes=stickAxes(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2,radius);
    touchSide=axes.side;touchForward=axes.forward;
    stick.firstElementChild.style.transform=`translate3d(${touchSide*radius*.79}px,${-touchForward*radius*.79}px,0)`;
    if(computer)commands.computerStick?.(touchSide,touchForward);
  }
  listen(stick,'pointerdown',e=>{
    e.preventDefault();if(stickId!==null)return;
    stickId=e.pointerId;stickRect=stick.getBoundingClientRect();
    stick.setPointerCapture(e.pointerId);stick.setAttribute('data-held','');updateStick(e);
  });
  listen(stick,'pointermove',e=>{if(e.pointerId===stickId)updateStick(e);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(stick,type,e=>{
    if(e.pointerId!==stickId)return;
    stickId=stickRect=null;touchSide=touchForward=0;
    if(computer)commands.computerStick?.(0,0);
    stick.removeAttribute?.('data-held');stick.firstElementChild.style.transform='';
  });
  listen(look,'pointerdown',e=>{
    e.preventDefault();if(lookId!==null)return;
    lookId=e.pointerId;lookPoint=[e.clientX,e.clientY];look.setPointerCapture(e.pointerId);
    const finish=touch&&!paused&&commands.beginLiftTap?.(...lookPoint);
    liftTap=finish?{finish,start:e.timeStamp}:null;
  });
  listen(look,'pointermove',e=>{
    if(e.pointerId!==lookId)return;
    const dx=e.clientX-lookPoint[0],dy=e.clientY-lookPoint[1];
    if(liftTap&&Math.hypot(dx,dy)<8)return;
    liftTap=null;
    const gain=1.5*controlPrefs.touch.sensitivity;
    commands.look(dx*gain,dy*gain);lookPoint=[e.clientX,e.clientY];
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(look,type,e=>{
    if(e.pointerId!==lookId)return;
    const tap=liftTap,point=lookPoint;
    lookId=null;lookPoint=liftTap=null;
    if(tap&&type==='pointerup'&&e.timeStamp-tap.start<450&&Math.hypot(e.clientX-point[0],e.clientY-point[1])<8)
      tap.finish(e.clientX,e.clientY);
  });
  for(const [id,down,up]of [['#touch-e',()=>commands.interact(),()=>commands.interactEnd()],['#touch-q',()=>commands.return(),()=>commands.returnEnd()],['#touch-use',()=>commands.hold(true),()=>commands.hold(false)]]){
    const b=$(id);
    listen(b,'pointerdown',e=>{
      e.preventDefault();if(actionPointers.has(b)||!touch||paused)return;
      actionPointers.set(b,e.pointerId);b.setPointerCapture(e.pointerId);b.setAttribute('data-held','');
      if(id==='#touch-use'&&!computer)aim={x:e.clientX,y:e.clientY,moving:false};
      down();
    });
    // Keep hold-to-use active while aiming with the same thumb. Ignore
    // tap jitter and always give an independent look finger priority.
    if(id==='#touch-use')listen(b,'pointermove',e=>{
      if(actionPointers.get(b)!==e.pointerId||!aim||computer)return;
      const dx=e.clientX-aim.x,dy=e.clientY-aim.y;
      if(!aim.moving&&Math.hypot(dx,dy)<6)return;
      aim.x=e.clientX;aim.y=e.clientY;aim.moving=true;
      if(lookId===null){const gain=1.5*controlPrefs.touch.sensitivity;commands.look(dx*gain,dy*gain);}
    });
    function endPress(){
      if(id==='#touch-use')aim=null;
      b.removeAttribute?.('data-held');actionPointers.delete(b);
    }
    listen(b,'pointerup',e=>{if(actionPointers.get(b)!==e.pointerId)return;endPress();up();});
    for(const type of ['pointercancel','lostpointercapture'])listen(b,type,e=>{if(actionPointers.get(b)!==e.pointerId)return;
      endPress();releaseCapture(b,e.pointerId);
      if(id==='#touch-use')(commands.cancelUse||commands.cancel)?.();
      else up();
    });
  }
  if(globalThis.window?.addEventListener)listen(window,'blur',clearTouchInput);
  if(document.addEventListener)listen(document,'visibilitychange',()=>{if(document.hidden)clearTouchInput();});
  let studentWheel=false,inFlight=false,canAim=false;
  for(const [id,up] of [['#touch-jump',true],['#touch-crawl',false]]){
    const button=$(id);
    listen(button,'pointerdown',event=>{
      if(!touch||!inFlight||actionPointers.has(button)||paused)return;
      event.preventDefault();actionPointers.set(button,event.pointerId);
      button.setPointerCapture(event.pointerId);button.setAttribute('data-held','');
      commands.flightLift?.(up,true);
    });
    for(const eventName of ['pointerup','pointercancel','lostpointercapture']){
      listen(button,eventName,event=>{
        if(actionPointers.get(button)!==event.pointerId)return;
        button.removeAttribute?.('data-held');actionPointers.delete(button);
        commands.flightLift?.(up,false);
      });
    }
  }
  tap('#touch-torch',()=>{if(touch&&!computer&&!inFlight)commands.toggleTorch?.();});
  tap('#touch-skill',()=>{if(touch&&!computer&&!inFlight)(canAim?commands.aimSupply:studentWheel?commands.gesture:commands.skill)?.();});
  tap('#touch-jump',()=>{if(touch&&!inFlight)commands.jump?.();});
  tap('#touch-crawl',()=>{if(inFlight)return;if(commands.bedPosture?.()){clearCrawl();return;}crawl=!crawl;$('#touch-crawl').setAttribute('aria-pressed',String(crawl));});
  return{get touch(){return touch;},clearCrawl,startBell,openSettings,setActionLabels(open,close){setTouchFace($('#touch-e'),'e',open?.label||'交互');if(!computer)setTouchFace($('#touch-q'),'q',close?.label||'返回');},get modal(){return $('#session-settings').open;},setMicrophoneError(message){microphoneError=String(message||'');$('#session-mic').title=microphoneError;},axes:()=>({side:touchSide,forward:touchForward,crawl}),get computer(){return computer;},update(s,round,showSweep=true){
  padLayout.workshop(!!s.workshop&&s.stage==='class');
  if(s.radio||s.map==='playground'&&['seating','class'].includes(s.stage))ensureRadio().update(s);else radio?.update(s);
  if(s.paused&&!paused)clearTouchInput();const r=round.room;
  const online=r?.members.filter(m=>m.connected!==false).length||0;
  const scale=scaleForPlayers(online,s.map);
  const nextSize=scale<1?'开局使用小操场':scale>1?'开局使用大地图':'';
  const status={connecting:'正在重连…',syncing:'正在同步…',failed:'已断开'}[s.connection];
  field($('.room-badge'),'hidden',!r);
  text($('#session-code'),r?'房间 '+r.code:'');
  text($('#session-count'),r?(status||online+' / '+(r.maxPlayers||MAX_ROOM_PLAYERS)):'');
  const mic=$('#session-mic'),lobby=s.stage==='gathering';
  text(mic,microphoneError?'麦克风不可用':round.voice?.enabled?'麦克风开':'麦克风关');
  attribute(mic,'aria-label',round.voice?.enabled?'关闭麦克风':'打开麦克风');
  field($('#session-lobby'),'hidden',!lobby||!r);
  text($('#session-status'),lobby&&r?(status||(online<2?'等待同学加入':nextSize?nextSize+' · 对准更衣柜切换身份':'对准更衣柜互动切换身份')):'');
  const settings=r?.settings||s.settings||{duration:600,target:120},editable=lobby&&s.status==='playing'&&s.elevator?.phase!=='travel'&&(!r||r.hostId===r.selfId);settingsAllowed=lobby&&s.status==='playing'&&s.elevator?.phase!=='travel';currentRoom=r;bellAllowed=editable||Boolean(s.startBellAvailable);field(settingsButton,'hidden',!settingsAllowed);
    // During a lesson the closed lobby cannot be edited. Reconcile it
    // on entry/exit, without walking every rules input on each HUD tick.
    if(lobby||settingsOwner!==round||settingsStage!==s.stage||$('#session-settings').open){
    paintRoster(r,s.player,s.workshop);
    for(const id of ['#session-room-title','#session-bell-access','#session-visibility','#session-capacity'])field($(id),'disabled',!editable);
    field($('#visibility-label'),'hidden',!r);text($('#book-capacity'),settingsDraft.get('#session-capacity')||String(r?.maxPlayers||MAX_ROOM_PLAYERS));if(!settingsAllowed&&$('#session-settings').open)$('#session-settings').close();if(settingsOwner!==round||!editable||settingsStage!=='gathering'&&lobby)settingsDraft.clear();settingsOwner=round;settingsStage=s.stage;settingsEditable=editable;roomCapacity=r?.maxPlayers??null;hasTuning=Boolean(settings.tuning);
    field($('#session-capacity-label'),'hidden',roomCapacity===null);field($('#session-capacity'),'min',String(Math.max(2,r?.members?.length||2)));
    for(const[id,value]of[['#session-room-title',settings.title||(r?.members?.find(m=>m.id===r.hostId)?.name||'同学')+'的房间'],['#session-bell-access',settings.bellAccess||'host'],['#session-visibility',settings.visibility||'private'],...RULE_FIELDS.map(f=>['#live-rule-'+f.key,settings.tuning?.[f.key]??f.initial]),['#session-capacity',roomCapacity??MAX_ROOM_PLAYERS],['#session-duration',settings.duration/60],['#session-target',settings.target],['#session-chalk-stamina',settings.chalkStamina===true]]){const input=$(id);field(input,'readOnly',!editable);if(id==='#session-chalk-stamina'){field(input,'disabled',!editable);if(!settingsDraft.has(id))field(input,'checked',value);}else if(!settingsDraft.has(id)&&document.activeElement!==input&&String(input.value)!==String(value))input.value=value;}field($('#session-bell'),'hidden',!r||!bellAllowed);field($('#session-bell'),'disabled',!!r&&r.members.length<2);
    }
    inFlight=!!s.flight;canAim=s.selected==='blowpipe'&&s.drawer?.drawnSlot!=null;
    const clamped=s.player.clampedBy!=null;
    computer=!!s.player.computerActive;
    const pc=computer?computerControls(s.player.computer):null;
    field($('#touch-e'),'hidden',computer||clamped);
    field($('#touch-q'),'hidden',false);
    if(pc)setTouchFace($('#touch-q'),'q',pc.back);
    const primary=pc?.primary||useVerb(s);
    field($('#touch-use'),'hidden',inFlight||clamped||s.player.clampId!=null||!!pc&&!pc.primary||!showSweep);
    setTouchFace($('#touch-use'),'use',primary);
    const jump=$('#touch-jump'),posture=$('#touch-crawl');
    field(jump,'hidden',clamped||computer&&!s.player.seated);
    field(jump,'disabled',!inFlight&&!!s.player.crouched&&!s.player.seated);
    field(posture,'hidden',computer||clamped);
    setTouchFace(posture,'crawl',inFlight?'下降':s.player.onBed?(s.player.lying?'坐起':'躺下'):s.role==='teacher'?'奔跑':s.player.crouched?'起身':'爬行');
    setTouchFace(jump,'jump',inFlight?'上升':s.player.seated?(s.player.onBed?'下床':'起身'):'跳跃');
    const lamp=$('#touch-torch');
    field(lamp,'hidden',s.role!=='teacher'||s.stage!=='class'||s.teacher?.torchOn==null||computer||inFlight);
    if(!lamp.hidden){
     field(lamp,'disabled',!!(s.player.still||s.player.stunLeft>0));
     text(lamp.querySelector('span'),s.teacher.torchOn?'关手电':'开手电');
     lamp.setAttribute('aria-pressed',String(s.teacher.torchOn));
    }
    const skillButton=$('#touch-skill');
    studentWheel=(s.stage==='gathering'?s.lobbyRole||s.role:s.role)==='student';
    skillButton.toggleAttribute?.('data-gesture',studentWheel&&!canAim);
    field(skillButton,'hidden',inFlight||clamped||computer||(studentWheel?s.status!=='playing':s.role!=='teacher'||s.stage!=='class'));
    field(skillButton,'disabled',studentWheel?!!(s.player.still||s.player.hiddenInShadow||s.player.stunLeft>0):(s.teacher?.skillCooldown||0)>0);
    if(canAim)setTouchFace(skillButton,'skill','瞄准');
    else if(studentWheel)setTouchFace(skillButton,'gesture','动作');
    else setTouchFace(skillButton,'skill',(resolveTeacherAppearance(s.teacher?.variant)==='doubao'?'竖劈':'黑板擦')+(skillButton.disabled?' '+Math.ceil(s.teacher.skillCooldown)+'秒':''));paused=!!s.paused;field($('#touch-controls'),'hidden',!touch||paused);},reset(){radio?.reset();clearTouchInput();settingsDraft.clear();settingsOwner=null;settingsStage=null;settingsEditable=true;settingsAllowed=false;settingsButton.hidden=true;microphoneError='';$('#session-mic').title='';touchSide=touchForward=0;crawl=false;stickId=lookId=null;lookPoint=null;stick.firstElementChild.style.transform='';$('#touch-crawl').setAttribute('aria-pressed','false');computer=false;host.querySelectorAll('dialog[open]').forEach(d=>d.close());},dispose(){padLayout.dispose();radio?.dispose();clearTouchInput();cleanups.forEach(f=>f());settingsButton.remove();host.remove();}};
}
