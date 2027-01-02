import {MAX_ROOM_PLAYERS} from './room-size464.js?v=campus-464&rev=464';
import {createNoticeQueue} from './notice-queue199.js?v=campus-199&rev=199';
import {RULE_FIELDS,validTuning,tuningForm,readTuning} from './round-tuning93.js?v=campus-271&rev=271';
import {setupControlSettings} from './control-settings64.js?v=campus-249&rev=458';
import {prefersMobileRendering,initialQuality} from './render-budget67.js?v=campus-83&rev=458';
import {playCampusFoley,warmCampusFoley,syncEatingFoley,finishEatingFoley} from './foley-audio54.js?v=campus-271&rev=271';
import {setupWorkshop} from './workshop-menu309.js?v=campus-312&rev=464';
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const KEY = 'campus-afterbell-settings-v1';
const characterNames={boy:'男同学',girl:'女同学',glasses:'眼镜同学',ponytail:'马尾同学'};
const mobileRendering=prefersMobileRendering({coarse:matchMedia('(pointer: coarse)').matches,hover:matchMedia('(hover: hover)').matches,touchPoints:navigator.maxTouchPoints});
const defaults = { sfx:55, muted:false, quality:initialQuality(null,mobileRendering), motion:!matchMedia('(prefers-reduced-motion: reduce)').matches };
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch {}
const volume = (value, fallback) => Number.isFinite(+value) ? Math.min(100,Math.max(0,+value)) : fallback;
const settings = { ...defaults,crosshairSize:Number.isInteger(saved.crosshairSize)?Math.max(2,Math.min(20,saved.crosshairSize)):5,sfx:volume(saved.sfx,55), muted:typeof saved.muted==='boolean'?saved.muted:false, quality:initialQuality(saved.quality,mobileRendering), motion:typeof saved.motion==='boolean'?saved.motion:defaults.motion };
const soloTeamSelect=$('#solo-teammates');
settings.soloTeammates=Number.isInteger(saved.soloTeammates)&&saved.soloTeammates>=0&&saved.soloTeammates<=4?saved.soloTeammates:0;
soloTeamSelect.value=String(settings.soloTeammates);
soloTeamSelect.addEventListener('change',()=>{
  settings.soloTeammates=Number(soloTeamSelect.value);persist();
});
const pictureLimits={brightness:[50,150],saturation:[0,180],shadowStrength:[0,150]};
for(const [name,[min,max]] of Object.entries(pictureLimits)){
  settings[name]=Number.isFinite(saved[name])?Math.round(Math.min(max,Math.max(min,saved[name]))):100;
}
let scene, game, sceneReady=false, worldPromise=null, disposed=false, openingButton=null, entryCharacter='boy',entryMode='online',entryRequest=0,roomConnecting=null;
let roundOptions={duration:Number.isFinite(saved.duration)&&saved.duration>0?saved.duration:600,target:Number.isFinite(saved.target)&&saved.target>0?saved.target:120,role:'student',map:'classroom',chalkStamina:saved.chalkStamina===true,maxPlayers:Number.isInteger(saved.maxPlayers)&&saved.maxPlayers>=2&&saved.maxPlayers<=MAX_ROOM_PLAYERS?saved.maxPlayers:MAX_ROOM_PLAYERS};
Object.assign(settings,{duration:roundOptions.duration,target:roundOptions.target,chalkStamina:roundOptions.chalkStamina,maxPlayers:roundOptions.maxPlayers});
$('#room-settings').insertAdjacentHTML?.('beforeend',tuningForm('room-rule'));
roundOptions.tuning=validTuning(saved.tuning)&&saved.tuning?{...saved.tuning}:{};
function syncRoundOptions(){
  for(const f of RULE_FIELDS){const input=$('#room-rule-'+f.key);if(input)input.value=roundOptions.tuning[f.key]??f.initial;}
  $('#round-players').value=String(roundOptions.maxPlayers);$('#round-minutes').value=roundOptions.duration/60;$('#round-goal').value=roundOptions.target;$('#round-chalk-stamina').checked=roundOptions.chalkStamina;
}
const menuNotices=createNoticeQueue($('#toast'),'show');
function toast(text){menuNotices.show(text);}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(settings));}catch{toast('当前浏览器无法保存设置');}}

class MenuAudio {
  constructor(){this.context=null;this.started=false;}
  async start(){
    try{
      if(!this.context){
        const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
        this.context=new AC();this.fx=this.context.createGain();
        this.cut=this.context.createBiquadFilter();this.cut.type='highpass';this.cut.frequency.value=34;
        this.limiter=this.context.createDynamicsCompressor();this.limiter.threshold.value=-16;this.limiter.knee.value=12;this.limiter.ratio.value=4;this.limiter.attack.value=.004;this.limiter.release.value=.12;
        this.fx.connect(this.cut);this.cut.connect(this.limiter);this.limiter.connect(this.context.destination);this.apply();
      }
      if(this.context.state==='suspended')await this.context.resume();
      this.started=true;if(game?.active&&typeof warmCampusFoley==='function')warmCampusFoley(this);
    }catch{}
  }
  get muted(){return settings.muted||settings.sfx===0;}
  apply(){if(!this.context)return;this.fx.gain.setTargetAtTime(settings.muted?0:settings.sfx/100*.55,this.context.currentTime,.025);}
  click(){if(this.context&&!settings.muted)playCampusFoley(this,'tap');}
  effect(kind,volume=1){if(this.context&&!settings.muted)playCampusFoley(this,kind,volume);}
  eating(seconds,holding){syncEatingFoley(this,seconds,holding);}
  finishEating(){finishEatingFoley(this);}
  async pause(){if(this.context?.state==='running')try{await this.context.suspend();}catch{}}
  dispose(){this.context?.close();}
}
const audio = new MenuAudio();
function notifyRadioSound(){document.dispatchEvent(new Event('campus-audio-settings'));}
function syncSound(){const button=$('#sound-toggle');button.querySelector('use').setAttribute('href',settings.muted?'#i-muted':'#i-audio');button.setAttribute('aria-label',settings.muted?'开启声音':'关闭声音');button.setAttribute('aria-pressed',String(!settings.muted));audio.apply();notifyRadioSound();}
function applyCrosshairSize(){
  const size=settings.crosshairSize;
  $('#crosshair-size').value=size;$('#crosshair-output').textContent=size+' px';
  for(const dot of [$('#crosshair'),$('#crosshair-preview')]){dot.style.width=size+'px';dot.style.height=size+'px';}
}
function applyPicture(){
  for(const name of Object.keys(pictureLimits)){
    const value=settings[name];
    $('#'+name).value=value;
    $('#'+name+'-output').textContent=value+'%';
    $('#'+name).setAttribute('aria-valuetext',value+'%');
  }
  // Apply the saved daytime controls inside the scene. A CSS filter on the
  // canvas would grade unlit areas and nighttime maps too.
  scene?.setPicture?.(settings.brightness/100,settings.shadowStrength/100,settings.saturation/100);
}
for(const name of Object.keys(pictureLimits))$('#'+name).addEventListener('input',event=>{
  settings[name]=Number(event.target.value);
  applyPicture();persist();
});
$('#picture-reset').addEventListener('click',()=>{
  for(const name of Object.keys(pictureLimits))settings[name]=100;
  applyPicture();persist();
});
function applySettings(){
  applyPicture();
  applyCrosshairSize();
  $('#sfx-volume').value=settings.sfx;$('#sfx-output').textContent=settings.sfx+'%';$('#motion-toggle').checked=settings.motion;
  $$('[data-quality]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.quality===settings.quality)));
  document.body.classList.toggle('reduce-motion',!settings.motion);scene?.setQuality(settings.quality);scene?.setMotion(settings.motion);syncSound();
}
settings.workshop=saved.workshop==='curse'?'curse':'';
settings.workshopStudent=Object.hasOwn(characterNames,saved.workshopStudent)?saved.workshopStudent:'';
function syncWorkshop(){
  $('#workshop-badge').hidden=!settings.workshop;
  $('#open-workshop').setAttribute('aria-label',settings.workshop?'创意工坊，已启用咒力课堂':'创意工坊');
}
syncWorkshop();
function randomStudent(){
  if(settings.workshop&&settings.workshopStudent)return settings.workshopStudent;
  const names=Object.keys(characterNames);return names[Math.floor(Math.random()*names.length)];}
const controlSettings=setupControlSettings();
const preferenceTabs=$$('#settings-dialog .preference-tabs button');
for(const button of preferenceTabs)button.addEventListener('click',()=>{
  for(const tab of preferenceTabs){
    tab.setAttribute('aria-pressed',String(tab===button));
    $('#'+tab.getAttribute('aria-controls')).hidden=tab!==button;
  }
  $('#picture-reset').hidden=$('#settings-image').hidden;
  $('#settings-dialog .settings-content').scrollTop=0;
});
function openSheet(id,button){
  if(game?.active)return;for(const open of $$('dialog[open]'))open.close();openingButton=button;const dialog=$(id);
  dialog.showModal();
}
for(const [button,id] of [['#start-menu','#play-entry-dialog'],['#open-settings','#settings-dialog'],['#open-credits','#credits-dialog']])$(button).addEventListener('click',()=>openSheet(id,$(button)));
let workshopMenu;
$('#open-workshop').addEventListener('click',()=>{
  workshopMenu??=setupWorkshop($('#workshop-dialog'),settings,()=>{syncWorkshop();persist();});
  openSheet('#workshop-dialog',$('#open-workshop'));
});
for(const dialog of $$('#settings-dialog, #room-dialog, #play-entry-dialog, #credits-dialog, #workshop-dialog')){
  dialog.querySelectorAll('.close').forEach(button=>button.addEventListener('click',()=>dialog.close()));
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  dialog.addEventListener('close',()=>{if(!game?.active&&!$('dialog[open]'))openingButton?.focus({preventScroll:true});});
}
syncRoundOptions();
$$('[data-quality]').forEach(button=>button.addEventListener('click',()=>{settings.quality=button.dataset.quality;applySettings();persist();}));
for(const type of ['sfx'])$('#'+type+'-volume').addEventListener('input',e=>{settings[type]=Number(e.target.value);$('#'+type+'-output').textContent=settings[type]+'%';audio.apply();notifyRadioSound();persist();});
$('#crosshair-size').addEventListener('input',e=>{settings.crosshairSize=Number(e.target.value);applyCrosshairSize();persist();});
function commitRoomSettings(){
  const tuning=readTuning($,'room-rule');if(!tuning)return false;
  const duration=Number($('#round-minutes').value)*60,target=Number($('#round-goal').value);
  if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(target)||target<=0)return false;
  roundOptions.tuning=tuning;settings.tuning={...tuning};
  roundOptions.maxPlayers=Math.round(Math.max(2,Math.min(MAX_ROOM_PLAYERS,Number($('#round-players').value)||MAX_ROOM_PLAYERS)));settings.maxPlayers=roundOptions.maxPlayers;
  roundOptions.duration=duration;
  roundOptions.target=target;
  roundOptions.chalkStamina=$('#round-chalk-stamina').checked;settings.chalkStamina=roundOptions.chalkStamina;settings.duration=roundOptions.duration;settings.target=roundOptions.target;syncRoundOptions();persist();return true;
}
for(const id of ['#round-minutes','#round-goal','#round-chalk-stamina','#round-players',...RULE_FIELDS.map(f=>'#room-rule-'+f.key)])$(id)?.addEventListener('change',commitRoomSettings);
$('#motion-toggle').addEventListener('change',e=>{settings.motion=e.target.checked;applySettings();persist();});
$('#sound-toggle').addEventListener('click',()=>{settings.muted=!settings.muted;syncSound();persist();});
$('#fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('当前浏览器暂不支持全屏');}catch{toast('当前窗口无法全屏，请在浏览器中打开');}});
document.addEventListener('fullscreenchange',()=>{$('#fullscreen').setAttribute('aria-label',document.fullscreenElement?'退出全屏':'全屏');});
function warmWorldImports(){
  const hints=$('#world-imports')?.content;
  if(hints?.childElementCount)document.head.append(hints);
}
const playButton=$('#start-menu');
playButton.addEventListener('click',ensureWorld);
for(const event of ['pointerenter','pointerdown','focus','click'])playButton.addEventListener(event,warmWorldImports,{once:true});
function prepareEntry(mode){
  if(disposed||game?.active)return;
  cancelRoomConnection();entryMode=mode;entryRequest++;
  setEntryPage('room');roomEntryKind='create';$('#room-code').value='';
  syncRoundOptions();syncRoomCreation();$('#room-character').textContent=(settings.workshop&&settings.workshopStudent&&$('#workshop-student option[value="'+settings.workshopStudent+'"]')?.textContent)||'入场随机';
  $('.room-connect').hidden=mode==='solo';$('#room-title').textContent=mode==='solo'?'单人游戏':'多人教室';
  $('#room-error').hidden=true;$('#room-solo').hidden=mode==='solo';syncServerNotice();
  $('#room-enter').textContent=sceneReady?(mode==='solo'?'进入教室':'创建 / 加入房间'):'准备中…';
  $('#room-enter').disabled=!sceneReady;syncServerNotice();
  openSheet('#room-dialog',$('#start-menu'));
}
function startGame(){
  if(disposed||game?.active)return;
  prepareEntry('online');
  const hints=$('#peer-imports')?.content;if(hints?.childElementCount)document.head.append(hints);
  ensureWorld();
}
async function startSolo(){
  if(disposed||game?.active)return;
  prepareEntry('solo');const request=entryRequest;
  await ensureWorld();
  if(disposed||request!==entryRequest||entryMode!=='solo'||!$('#room-dialog').open||!sceneReady||!game)return;
  game.setRound(null);$('#room-dialog').close();$('#classroom').hidden=false;
  entryCharacter=randomStudent();scene.setMap(roundOptions.map);scene.setCharacter(entryCharacter);scene.setActive(true);game.start({...roundOptions,character:entryCharacter,solo:true,soloTeammates:settings.soloTeammates,...(settings.workshop?{workshop:settings.workshop}:{})});
}
$('#exit-menu').addEventListener('click',()=>location.assign('./exit.html'));
$('#enter-classroom').addEventListener('click',startGame);
$('#enter-solo').addEventListener('click',startSolo);
let roomEntryKind='create';
function setEntryPage(page){
 const dialog=$('#room-dialog');dialog.dataset.page=page;
 for(const b of dialog.querySelectorAll('[data-page]'))b.setAttribute('aria-pressed',String(b.dataset.page===page));
}
for(const b of $$('#room-dialog [data-page]'))b.addEventListener('click',()=>{setEntryPage(b.dataset.page);syncRoomCreation();});
let browseRequest=null;
$('#public-refresh').addEventListener('click',async()=>{
 browseRequest?.abort();const request=new AbortController();browseRequest=request;
 const list=$('#public-list');list.textContent='正在查找…';
 try{
  const {browsePublicRooms}=await import('./public-rooms243.js?v=campus-285&rev=285');
  const entries=await browsePublicRooms(request.signal);
  if(request.signal.aborted)return;
  list.textContent=entries.length?'':'目前没有可见的公开房间';
  for(const room of entries){const b=document.createElement('button');b.textContent=room.title+' · '+room.code;b.onclick=()=>{$('#room-code').value=room.code;$('#room-enter').click();};list.append(b);}
 }catch{if(!request.signal.aborted)list.textContent='公开房间服务暂时无法连接';}
});
function cancelRoomConnection(){
  browseRequest?.abort();roomConnecting?.abort();roomConnecting=null;
}
$('#room-dialog').addEventListener('close',()=>{
 if($('#room-dialog').open)return;
 cancelRoomConnection();if($('#classroom').hidden&&!game?.active)restoreMenuArt();
});
function syncRoomCreation(){
  const joining=entryMode==='online'&&roomEntryKind==='join';
  $('#room-title').textContent=(entryMode==='solo'?'单人游戏':'多人教室')+(settings.workshop&&!joining?' · 咒力课堂':'');
  $('.chalk-setting').hidden=!!settings.workshop&&!joining;
  const isRules=$('#room-dialog').dataset.page==='rules';
  $('#room-settings').hidden=entryMode!=='online'||joining||!isRules;
  $('.room-connect').hidden=entryMode!=='online'||isRules;
  $('#create-book-options').hidden=joining;
  $('#public-browser').hidden=!joining;
  $('#room-dialog [data-page="rules"]').disabled=joining||entryMode!=='online';
  $('#room-code-label').hidden=roomEntryKind!=='join';
  $('#room-create-tab').setAttribute('aria-pressed',String(roomEntryKind==='create'));
  $('#room-join-tab').setAttribute('aria-pressed',String(roomEntryKind==='join'));
  for(const id of ['#round-minutes','#round-goal','#round-chalk-stamina','#round-players'])$(id).disabled=joining;
}
function syncServerNotice(){
  syncRoomCreation();
  if(entryMode==='online'){
    const button=$('#room-enter');
    if(roomConnecting){button.disabled=true;}
    else if($('#room-load').dataset.state==='error'){button.disabled=false;button.textContent='重新准备';}
    else{button.disabled=false;button.textContent=roomEntryKind==='join'?'加入房间':'创建房间';}
  }
}
$('#room-code').addEventListener('input',()=>{$('#room-error').hidden=true;});
for(const [id,kind]of [['#room-create-tab','create'],['#room-join-tab','join']])$(id).addEventListener('click',()=>{
 if(roomConnecting)return;roomEntryKind=kind;if(kind==='create')$('#room-code').value='';$('#room-error').hidden=true;syncServerNotice();
});
$('#room-solo').addEventListener('click',startSolo);
$('#room-enter').addEventListener('click',async()=>{
  if(entryMode==='solo'){startSolo();return;}
  if(roomConnecting)return;
  const joining=roomEntryKind==='join',code=joining?$('#room-code').value.trim():'';
  if(joining&&!/^\d{6}$/.test(code)){$('#room-error').hidden=false;$('#room-error').textContent='请输入六位房间号';return;}
  if($('#room-load').dataset.state==='error'){ensureWorld();return;}
  // Read the final visible values at submission, including an input that has
  // not blurred yet. Joining an existing room never changes its host settings.
  const button=$('#room-enter'),error=$('#room-error'),request=entryRequest;
  if(!joining&&!commitRoomSettings()){
    const rules=$('#room-settings').querySelector('.room-advanced');
    if(rules)rules.open=true;setEntryPage('rules');syncRoomCreation();
    error.textContent='请检查更多规则中的数值，再创建房间。';error.hidden=false;return;
  }
  const connection=new AbortController();roomConnecting=connection;button.disabled=true;button.textContent='连接中…';error.hidden=true;
  try{
    const prepared=ensureWorld();
    prepared.then(world=>{if(!world)connection.abort();});
    entryCharacter=randomStudent();
    const {connectPeerRoom:connectCampusRoom}=await import('./peer-room79.js?v=campus-337&rev=464');
    const online=await connectCampusRoom({code,name:$('#room-name').value.trim()||'同学',character:entryCharacter,rolePreference:roundOptions.role,map:roundOptions.map,maxPlayers:roundOptions.maxPlayers,settings:{...(!joining&&settings.workshop?{workshop:settings.workshop}:{}),title:$('#create-room-title').value.trim()||($('#room-name').value.trim()||'同学')+'的房间',bellAccess:$('#create-bell-access').value,visibility:$('#create-visibility').value,duration:roundOptions.duration,target:roundOptions.target,chalkStamina:roundOptions.chalkStamina,tuning:roundOptions.tuning},signal:connection.signal,onRetry:()=>{if(roomConnecting===connection)button.textContent='正在重连…';},onError:e=>toast(typeof e==='string'?e:e.message)});
    let released=false;
    const release=()=>{if(!released){released=true;online.leave();}};
    if(connection.signal.aborted){release();return;}
    connection.signal.addEventListener('abort',release,{once:true});
    if(!sceneReady)button.textContent='已连接，正在准备场景…';
    const world=await prepared;
    if(world&&!connection.signal.aborted){
      try{await world.prepareEntry?.(online.snapshot());}catch(error){release();throw error;}
    }
    connection.signal.removeEventListener('abort',release);
    if(!world||disposed||connection.signal.aborted||request!==entryRequest||entryMode!=='online'||!$('#room-dialog').open){release();return;}
    roomConnecting=null;game.setRound(online);$('#room-dialog').close();$('#classroom').hidden=false;
    scene.setMap(online.snapshot().map);scene.setCharacter(online.player?.character||entryCharacter);scene.setActive(true);game.start({...roundOptions});
  }catch(e){if(!connection.signal.aborted&&request===entryRequest&&entryMode==='online'&&$('#room-dialog').open){error.hidden=false;error.textContent=e.message==='Failed to fetch'?'连接失败，请检查网络后重试。':e.message;}}
  finally{if(roomConnecting===connection)roomConnecting=null;if(request===entryRequest&&entryMode==='online')syncServerNotice();}
});
document.addEventListener('keydown',e=>{if(e.repeat)return;if(e.key==='Enter'&&!$('dialog[open]')&&!game?.active&&!["BUTTON","INPUT","SELECT"].includes(document.activeElement?.tagName)){e.preventDefault();openSheet('#play-entry-dialog',$('#start-menu'));}});
document.addEventListener('pointerdown',()=>audio.start(),{passive:true});
document.addEventListener('keydown',()=>audio.start());
document.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('#touch-controls'))audio.click();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.pause();else if(audio.started)audio.start();});
applySettings();

const loadStep=(width,label)=>{$('#room-load-fill').style.width=width+'%';$('#room-load-status').textContent=label;};
function restoreMenuArt(){
  const art=$('#menu-art');
  if(art?.dataset.source&&!art.getAttribute('src'))art.src=art.dataset.source;
}
function showMenu(){
  restoreMenuArt();
  scene?.setActive(false);$('#classroom').hidden=true;
  $('#start-menu').focus({preventScroll:true});
}
function ensureWorld(){
  if(disposed)return Promise.resolve(null);
  if(sceneReady)return Promise.resolve(scene);
  if(worldPromise)return worldPromise;
  warmWorldImports();
  $('#room-enter').disabled=true;$('#room-enter').textContent='准备中…';$('#room-load').dataset.state='loading';loadStep(12,'正在准备教室');syncServerNotice();
  worldPromise=(async()=>{
    let prepared=null;
    try{
      const [module,controller]=await Promise.all([import('./classroom.js?v=campus-337&rev=464'),import('./classroom-game.js?v=campus-334&rev=464')]);
      if(disposed)return null;
      loadStep(38,'正在加载场景与同学');prepared=await module.createClassroom($('#classroom'),{active:false,snapEntry:true,onProgress:(fraction,label)=>loadStep(38+Math.round(55*fraction),label)});
      if(disposed){prepared.dispose();return null;}
      scene=prepared;scene.setActive(false);
      game=controller.createClassroomGame({scene,audio,settings,onExit:showMenu});
      applySettings();sceneReady=true;document.body.classList.add('scene-ready');
      loadStep(100,'准备好了');$('#room-load').dataset.state='ready';$('#room-enter').disabled=false;if(!roomConnecting)$('#room-enter').textContent=entryMode==='solo'?'进入教室':'创建 / 加入房间';syncServerNotice();
      return scene;
    }catch(error){
      prepared?.dispose();scene=null;game=null;sceneReady=false;worldPromise=null;
      if(disposed)return null;
      console.error('Classroom unavailable:',error);$('#classroom').hidden=true;
      $('#room-load').dataset.state='error';loadStep(0,'教室加载失败，请重试');$('#room-enter').disabled=false;$('#room-enter').textContent='重新准备';syncServerNotice();return null;
    }
  })();
  return worldPromise;
}
// On the game site the menu is already a chance to prepare the real corridor.
function warmAtMenu(){
  if(disposed||document.hidden||navigator.connection?.saveData)return;
  ensureWorld().then(world=>{
    if(!world||disposed||game?.active)return;
    const prime=()=>{if(!disposed&&!document.hidden&&!game?.active&&$('#classroom').hidden)world.primeEntryGraphics();};
    if(typeof requestIdleCallback==='function')requestIdleCallback(prime);
    else requestAnimationFrame(prime);
  });
}
function scheduleMenuWarmup(){
  if(typeof requestIdleCallback==='function')requestIdleCallback(warmAtMenu,{timeout:900});
  else requestAnimationFrame(()=>setTimeout(warmAtMenu,120));
}
if(window.location?.hash==='#play')startSolo();
else if(document.readyState==='complete')scheduleMenuWarmup();
else window.addEventListener('load',scheduleMenuWarmup,{once:true});
document.body.classList.add('menu-ready');
window.addEventListener('pagehide',e=>{if(!e.persisted){disposed=true;menuNotices.reset();cancelRoomConnection();controlSettings?.dispose();game?.dispose();scene?.dispose();audio.dispose();}});
