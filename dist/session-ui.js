import {TEACHER_APPEARANCES,resolveTeacherAppearance} from './teacher-roster304.js?v=campus-300&rev=304';
import {useVerb} from './round-guide287.js?v=campus-300&rev=300';
import {computerControls} from './computer-rules55.js?v=campus-287&rev=287';
import {createRadioUI} from './radio-player93.js?v=campus-300&rev=300';
import {RULE_FIELDS,tuningForm,readTuning} from './round-tuning93.js?v=campus-271&rev=271';
import {readControls,applyTouchStyle,actionForCode,usesTouchControls} from './control-settings64.js?v=campus-249&rev=249';
// Browser input and presentation only; score, inventory and Snake live on the server.
export function createSessionUI({root,commands}){
  const chooseAppearance=TEACHER_APPEARANCES.length>1;
  const appearancePanel=chooseAppearance?`<div class="locker-appearance" role="group" aria-label="老师外观"><span>老师外观</span><button id="locker-male" aria-pressed="true">男老师</button><button id="locker-doubao" aria-pressed="false">豆包老师</button></div>`:'';
  const host=document.createElement('div');host.id='session-ui';host.innerHTML=`<aside class="room-badge"><b id="session-code"></b><span id="session-count"></span><button id="session-mic" aria-label="打开麦克风">麦克风关</button></aside><section id="session-lobby" hidden><b id="session-status"></b><button id="session-bell">开始上课</button></section><dialog id="locker-dialog" class="sheet"><div class="sheet-top"><h2>更衣柜</h2><button id="locker-back">返回</button></div><div class="locker-choices"><button id="locker-student" data-choice="student"><img id="locker-student-image" alt="学生模型" hidden><span>学生</span></button><button id="locker-teacher" data-choice="teacher"><img id="locker-teacher-image" alt="老师模型" hidden><span id="locker-teacher-name">男老师</span></button></div>${appearancePanel}<p id="locker-note"></p></dialog><dialog id="session-settings" class="sheet" aria-label="房间设置" data-page="room"><nav class="book-tabs" aria-label="设置页面"><button id="live-room-tab" aria-pressed="true">房间设置</button><button id="live-rules-tab" aria-pressed="false">规则设置</button></nav><button id="session-settings-close" class="book-close" aria-label="保存并关闭">×</button><header class="book-heading"><input id="session-room-title" maxlength="36" aria-label="房间名称" value="同学的房间"></header><section class="book-room-page"><div class="book-line"><button id="book-rules-link">规则　　自定义规则 ↗</button><label>上课铃权限<select id="session-bell-access"><option value="all">所有玩家</option><option value="host">仅房主</option></select></label></div><section class="book-roster"><h3>房间内玩家</h3><ul id="session-roster"></ul><form id="room-compose" hidden><label><span id="room-recipient"></span><input id="room-note-text" maxlength="160" autocomplete="off" required></label><button type="submit">发送</button><button type="button" id="room-note-cancel">取消</button></form><div id="room-notes" aria-live="polite"></div></section><div class="book-line"><label id="session-capacity-label">玩家上限 <input id="session-capacity" type="range" min="2" max="8" value="8"><output id="book-capacity">8</output></label><label id="visibility-label">公开模式<select id="session-visibility"><option value="private">私人</option><option value="public">公开</option></select></label></div></section><section class="book-rules-page"><div class="round-values"><label>上课时长（分钟）<input id="session-duration" type="number" min="0" step="any" required value="10"></label><label>捣蛋目标<input id="session-target" type="number" min="0" step="any" required value="120"></label><label class="chalk-setting"><input id="session-chalk-stamina" type="checkbox"> 粉笔消耗体力</label></div>${tuningForm('live-rule')}</section></dialog><section id="touch-controls" hidden><div id="touch-stick" aria-label="移动"><i></i></div><div id="touch-look" aria-label="拖动转向"></div><div class="touch-actions"><button id="touch-e">拿取</button><button id="touch-q">返回</button><button id="touch-use">使用</button><button id="touch-crawl">爬行</button><button id="touch-skill" hidden>技能</button><button id="touch-jump">跳跃</button></div></section>`;root.append(host);
  const elements=new Map();
  const $=selector=>{
    if(!elements.has(selector))elements.set(selector,host.querySelector(selector));
    return elements.get(selector);
  };
  const listen=(el,event,fn)=>{el.addEventListener(event,fn);cleanups.push(()=>el.removeEventListener(event,fn));},cleanups=[];
  let radio;
  const ensureRadio=()=>radio??=createRadioUI(document,()=>Boolean(commands.silent?.()));
  listen($('#session-capacity'),'input',()=>{$('#book-capacity').textContent=$('#session-capacity').value;});
  let microphoneError='',computer=false,touchSide=0,touchForward=0,crawl=false,stickId=null,lookId=null,lookPoint=null;
  let settingsOwner=null,settingsStage=null,settingsEditable=true,lockerAllowed=false;const settingsDraft=new Map();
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
  function paintRoster(room,player){
   const members=room?.members||[{id:'solo',name:player?.name||'我',connected:true}];
   const key=JSON.stringify([room?.hostId,members.map(m=>[m.id,m.name,m.connected,m.character,m.friendSent,m.friendReceived]),room?.notes?.at(-1)?.seq,room?.selfId]);
   if(key===rosterKey)return;rosterKey=key;
   const list=$('#session-roster');list.textContent='';
   for(const m of members){
    const row=document.createElement('li'),avatar=document.createElement('img'),name=document.createElement('span');
    const portrait=['boy','girl','ponytail','glasses'].includes(m.character)?m.character:'boy';
    avatar.className='book-avatar';avatar.alt='';avatar.src=new URL('./assets/portraits/'+portrait+'.webp',import.meta.url).href;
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
    if(roomCapacity!==null&&(!Number.isInteger(capacity)||capacity<Number($('#session-capacity').min)||capacity>8)){$('#session-capacity').reportValidity?.();return null;}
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
  let teacherAppearance='male',lockerAppearance='male',portraitRequest=0;
  function paintLocker(appearance){
    lockerAppearance=appearance;
    const request=++portraitRequest;
    const teacherImage=$('#locker-teacher-image');
    teacherImage.hidden=true;
    $('#locker-teacher-name').textContent=appearance==='doubao'?'豆包老师':'男老师';
    $('#locker-note').textContent=!chooseAppearance?'':currentRoom?'点上方身份确认，外观仅在你当老师时生效':'点上方身份确认。选学生也能更换人机老师外观';
    if(chooseAppearance)for(const key of TEACHER_APPEARANCES)$('#locker-'+key).setAttribute('aria-pressed',String(appearance===key));
    const show=previews=>{
      if(request!==portraitRequest||!$('#locker-dialog').open)return;
      if(previews?.student){const pupil=$('#locker-student-image');pupil.src=previews.student;pupil.hidden=false;}
      if(previews?.teacher){teacherImage.src=previews.teacher;teacherImage.hidden=false;}
    };
    const previews=commands.previews?.(appearance);
    if(previews?.then)previews.then(show).catch(()=>{
      if(request===portraitRequest)$('#locker-note').textContent='预览加载失败，重新打开可重试';
    });
    else show(previews);
  }
  if(chooseAppearance)for(const key of TEACHER_APPEARANCES)listen($('#locker-'+key),'click',()=>{if(lockerAllowed)paintLocker(key);});
  function closeLocker(){if($('#locker-dialog').open)$('#locker-dialog').close();commands.resumeLook?.();}
  for(const b of host.querySelectorAll('[data-choice]'))listen(b,'click',()=>{if(!lockerAllowed)return;if(commands.preference(b.dataset.choice,lockerAppearance)!==false)closeLocker();});
  listen($('#locker-dialog'),'cancel',e=>{e.preventDefault();closeLocker();});
  listen($('#locker-back'),'click',closeLocker);
  listen($('#locker-dialog'),'keydown',e=>{if(actionForCode(e.code,readControls())==='return'&&!e.repeat){e.preventDefault();e.stopPropagation();closeLocker();}});
  const settingsButton=document.createElement('button');settingsButton.id='session-settings-open';settingsButton.className='paper-button';settingsButton.textContent='房间设置';settingsButton.hidden=true;
  document.querySelector?.('#pause-dialog')?.append?.(settingsButton);
  function openSettings(){if(!lockerAllowed)return false;bookPage('room');clearTouchInput();commands.unlock?.();$('#session-settings').showModal();return true;}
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
  let touch=null,paused=false;
  const stick=$('#touch-stick'),look=$('#touch-look'),actionPointers=new Map();
  let controlPrefs=readControls();
  function updateMode(){
    const enabled=usesTouchControls(controlPrefs.inputMode,{coarse:coarse.matches,fine:fine.matches,hover:hover.matches,touchPoints:navigator.maxTouchPoints});
    if(touch!==null&&enabled!==touch){clearTouchInput();if(enabled)commands.unlock?.();}
    touch=enabled;
    root.setAttribute('data-input-mode',touch?'mobile':'desktop');
    $('#touch-controls').hidden=!touch||paused;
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
  function clearTouchInput(){
    const oldStick=stickId,oldLook=lookId,actions=[...actionPointers];
    stickId=lookId=null;lookPoint=null;actionPointers.clear();touchSide=touchForward=0;
    crawl=false;$('#touch-crawl').setAttribute('aria-pressed','false');
    stick.firstElementChild.style.transform='';
    releaseCapture(stick,oldStick);releaseCapture(look,oldLook);
    for(const[element,id]of actions)releaseCapture(element,id);
    if(actions.length)commands.cancel?.();
  }
  function updateStick(e){const r=stick.getBoundingClientRect(),dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2,radius=Math.min(r.width,r.height)*.42,d=Math.max(radius,Math.hypot(dx,dy));touchSide=dx/d;touchForward=-dy/d;stick.firstElementChild.style.transform=`translate(${touchSide*radius*.78}px,${-touchForward*radius*.78}px)`;if(computer)commands.computerStick?.(touchSide,touchForward);}
  listen(stick,'pointerdown',e=>{e.preventDefault();if(stickId!==null)return;stickId=e.pointerId;stick.setPointerCapture(e.pointerId);updateStick(e);});
  listen(stick,'pointermove',e=>{if(e.pointerId===stickId)updateStick(e);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(stick,type,e=>{if(e.pointerId!==stickId)return;stickId=null;touchSide=touchForward=0;if(computer)commands.computerStick?.(0,0);stick.firstElementChild.style.transform='';});
  listen(look,'pointerdown',e=>{e.preventDefault();if(lookId!==null)return;lookId=e.pointerId;lookPoint=[e.clientX,e.clientY];look.setPointerCapture(e.pointerId);});
  listen(look,'pointermove',e=>{if(e.pointerId!==lookId)return;commands.look((e.clientX-lookPoint[0])*1.5*controlPrefs.touch.sensitivity,(e.clientY-lookPoint[1])*1.5*controlPrefs.touch.sensitivity);lookPoint=[e.clientX,e.clientY];});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(look,type,e=>{if(e.pointerId!==lookId)return;lookId=null;lookPoint=null;});
  for(const [id,down,up]of [['#touch-e',()=>commands.interact(),()=>commands.interactEnd()],['#touch-q',()=>commands.return(),()=>commands.returnEnd()],['#touch-use',()=>commands.hold(true),()=>commands.hold(false)]]){
    const b=$(id);
    listen(b,'pointerdown',e=>{e.preventDefault();if(actionPointers.has(b))return;actionPointers.set(b,e.pointerId);b.setPointerCapture(e.pointerId);down();});
    listen(b,'pointerup',e=>{if(actionPointers.get(b)!==e.pointerId)return;actionPointers.delete(b);up();});
    for(const type of ['pointercancel','lostpointercapture'])listen(b,type,e=>{if(actionPointers.get(b)!==e.pointerId)return;
      actionPointers.delete(b);releaseCapture(b,e.pointerId);
      if(id==='#touch-use')(commands.cancelUse||commands.cancel)?.();
      else up();
    });
  }
  if(globalThis.window?.addEventListener)listen(window,'blur',clearTouchInput);
  if(document.addEventListener)listen(document,'visibilitychange',()=>{if(document.hidden)clearTouchInput();});
  tap('#touch-skill',()=>{if(touch&&!computer)commands.skill?.();});
  tap('#touch-jump',()=>{if(touch)commands.jump?.();});
  tap('#touch-crawl',()=>{if(commands.bedPosture?.()){crawl=false;return;}crawl=!crawl;$('#touch-crawl').setAttribute('aria-pressed',String(crawl));});
  return{get touch(){return touch;},startBell,openSettings,setActionLabels(open,close){$('#touch-e').textContent=open?.label||'交互';$('#touch-q').textContent=close?.label||'返回';},get modal(){return $('#locker-dialog').open||$('#session-settings').open;},setMicrophoneError(message){microphoneError=String(message||'');$('#session-mic').title=microphoneError;},axes:()=>({side:touchSide,forward:touchForward,crawl}),get computer(){return computer;},openLocker(){if(!lockerAllowed)return false;clearTouchInput();commands.suspend?.();commands.unlock();const dialog=$('#locker-dialog');dialog.showModal();paintLocker(teacherAppearance);return true;},update(s,round){if(s.radio||s.map==='playground'&&['seating','class'].includes(s.stage))ensureRadio().update(s);else radio?.update(s);
  teacherAppearance=resolveTeacherAppearance(s.teacher?.appearance);
  if(s.paused)clearTouchInput();const r=round.room;
  const online=r?.members.filter(m=>m.connected!==false).length||0;
  const status={connecting:'正在重连…',syncing:'正在同步…',failed:'已断开'}[s.connection];
  $('.room-badge').hidden=!r;
  $('#session-code').textContent=r?'房间 '+r.code:'';
  $('#session-count').textContent=r?(status||online+' / '+(r.maxPlayers||8)):'';
  $('#session-mic').textContent=microphoneError?'麦克风不可用':round.voice?.enabled?'麦克风开':'麦克风关';$('#session-mic').setAttribute('aria-label',round.voice?.enabled?'关闭麦克风':'打开麦克风');const lobby=s.stage==='gathering';$('#session-lobby').hidden=!lobby||!r;$('#session-status').textContent=lobby&&r?(status||(online<2?'等待同学加入':'在更衣柜选择身份')):'';const settings=r?.settings||s.settings||{duration:600,target:120},editable=lobby&&s.status==='playing'&&s.elevator?.phase!=='travel'&&(!r||r.hostId===r.selfId);lockerAllowed=lobby&&s.status==='playing'&&s.elevator?.phase!=='travel';currentRoom=r;bellAllowed=editable||Boolean(s.startBellAvailable);settingsButton.hidden=!lockerAllowed;paintRoster(r,s.player);
    for(const id of ['#session-room-title','#session-bell-access','#session-visibility','#session-capacity'])$(id).disabled=!editable;
    $('#visibility-label').hidden=!r;$('#book-capacity').textContent=settingsDraft.get('#session-capacity')||String(r?.maxPlayers||8);for(const role of ['student','teacher'])$('#locker-'+role).setAttribute('aria-pressed',String((s.lobbyRole||s.role)===role));if(!lockerAllowed&&$('#session-settings').open)$('#session-settings').close();if(!lockerAllowed&&$('#locker-dialog').open)closeLocker();if(settingsOwner!==round||!editable||settingsStage!=='gathering'&&lobby)settingsDraft.clear();settingsOwner=round;settingsStage=s.stage;settingsEditable=editable;roomCapacity=r?.maxPlayers??null;hasTuning=Boolean(settings.tuning);
    $('#session-capacity-label').hidden=roomCapacity===null;$('#session-capacity').min=String(Math.max(2,r?.members?.length||2));
    for(const[id,value]of[['#session-room-title',settings.title||(r?.members?.find(m=>m.id===r.hostId)?.name||'同学')+'的房间'],['#session-bell-access',settings.bellAccess||'host'],['#session-visibility',settings.visibility||'private'],...RULE_FIELDS.map(f=>['#live-rule-'+f.key,settings.tuning?.[f.key]??f.initial]),['#session-capacity',roomCapacity??8],['#session-duration',settings.duration/60],['#session-target',settings.target],['#session-chalk-stamina',settings.chalkStamina===true]]){const input=$(id);input.readOnly=!editable;if(id==='#session-chalk-stamina'){input.disabled=!editable;if(!settingsDraft.has(id))input.checked=value;}else if(!settingsDraft.has(id)&&document.activeElement!==input&&String(input.value)!==String(value))input.value=value;}$('#session-bell').hidden=!r||!bellAllowed;$('#session-bell').disabled=!!r&&r.members.length<2;
    computer=!!s.player.computerActive;
    const pc=computer?computerControls(s.player.computer):null;
    $('#touch-e').hidden=computer;
    $('#touch-q').hidden=false;
    if(pc)$('#touch-q').textContent=pc.back;
    $('#touch-use').hidden=!!pc&&!pc.primary;
    $('#touch-use').textContent=pc?.primary||useVerb(s);
    $('#touch-jump').hidden=computer&&!s.player.seated;
    const posture=$('#touch-crawl');
    posture.hidden=computer;
    posture.textContent=s.player.onBed?(s.player.lying?'坐起':'躺下'):s.role==='teacher'?'奔跑':s.player.crouched?'起身':'爬行';
    $('#touch-jump').textContent=computer?'起身':'跳跃';
    const skillButton=$('#touch-skill');skillButton.hidden=computer||s.role!=='teacher'||s.stage!=='class';skillButton.disabled=(s.teacher?.skillCooldown||0)>0;skillButton.textContent=(resolveTeacherAppearance(s.teacher?.variant)==='doubao'?'竖劈':'黑板擦')+(skillButton.disabled?' '+Math.ceil(s.teacher.skillCooldown)+'秒':'');paused=!!s.paused;$('#touch-controls').hidden=!touch||paused;},reset(){radio?.reset();clearTouchInput();settingsDraft.clear();settingsOwner=null;settingsStage=null;settingsEditable=true;lockerAllowed=false;settingsButton.hidden=true;microphoneError='';$('#session-mic').title='';touchSide=touchForward=0;crawl=false;stickId=lookId=null;lookPoint=null;stick.firstElementChild.style.transform='';$('#touch-crawl').setAttribute('aria-pressed','false');computer=false;host.querySelectorAll('dialog[open]').forEach(d=>d.close());},dispose(){radio?.dispose();clearTouchInput();cleanups.forEach(f=>f());settingsButton.remove();host.remove();}};
}
