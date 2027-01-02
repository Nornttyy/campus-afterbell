import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {createNoticeQueue} from '../dist/notice-queue199.js';
import {prefersMobileRendering,initialQuality} from '../dist/render-budget67.js';

import {MAX_ROOM_PLAYERS} from '../dist/room-size464.js';
import * as roomTuning from '../dist/round-tuning93.js';

const source=await readFile(new URL('../dist/app.js',import.meta.url),'utf8');
const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
const flush=async()=>{for(let i=0;i<4;i++)await new Promise(resolve=>setImmediate(resolve));};
function fixture(saved={},options={}){
  class Element extends EventTarget{
    constructor(id='',dataset={}){super();this.id=id;this.dataset=dataset;this.style={};this.open=false;this.hidden=false;this.disabled=false;this.attrs={};this.nodes=new Map();this.tagName='BUTTON';this.value='';const values=new Set();this.classList={add:(...v)=>v.forEach(n=>values.add(n)),remove:(...v)=>v.forEach(n=>values.delete(n)),toggle:(n,v)=>v?values.add(n):values.delete(n),contains:n=>values.has(n)};}
    querySelector(s){if(!this.nodes.has(s))this.nodes.set(s,new Element());return this.nodes.get(s);}
    querySelectorAll(s){return s==='.close'?[this.querySelector('.close')]:[];}
    setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}
    focus(){}closest(s){return s==='button'?this:null;}getBoundingClientRect(){return{left:0,top:0,right:800,bottom:500};}
    showModal(){this.open=true;}close(){this.open=false;this.dispatchEvent(new Event('close'));}
  }
  const nodes=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>['#'+m[1],new Element(m[1])]));
  nodes.get('#classroom').hidden=true;
  const data={role:['student','teacher'],map:['classroom','night','tiered','computer'],character:[...html.matchAll(/data-character="([^"]+)"/g)].map(match=>match[1]),quality:['high','low']};
  const dataNodes=Object.fromEntries(Object.entries(data).map(([k,values])=>[k,values.map(v=>new Element('',{[k]:v}))]));
  const doc=new EventTarget(),win=new EventTarget();doc.body=new Element();doc.documentElement=new Element();win.location={hash:options.directPlay?'#play':''};
  doc.querySelector=s=>{if(s==='dialog[open]')return[...nodes.values()].find(n=>n.open&&n.id.endsWith('-dialog'))||null;if(!nodes.has(s))nodes.set(s,new Element(s));return nodes.get(s);};
  doc.querySelectorAll=s=>{if(s==='dialog[open]')return[...nodes.values()].filter(n=>n.open&&n.id.endsWith('-dialog'));const data=s.match(/^\[data-(\w+)\]$/);if(data)return dataNodes[data[1]];return s.split(',').map(v=>doc.querySelector(v.trim()));};
  const calls={imports:[],creates:[],controllers:0,starts:[],active:[],characters:[],soundCues:[],saved:[],disposed:0,errors:[],connections:0,leaves:0},pending=[];
  const scene={setPicture:(brightness,shadow,colour)=>calls.picture=[brightness,shadow,colour],setMap:v=>calls.map=v,setCharacter:v=>calls.characters.push(v),setQuality(){},setMotion(){},setSoundCues:v=>calls.soundCues.push(v),setActive:v=>calls.active.push(v),dispose:()=>calls.disposed++};
  let game;
  const loadModule=async spec=>{
    calls.imports.push(spec);
    if(spec.includes('peer-room79'))return {connectPeerRoom:context.connectCampusRoom};
    if(spec.includes('classroom-game'))return{createClassroomGame:({onExit})=>{calls.controllers++;game={active:false,setRound(r){this.round=r;},start(options){calls.starts.push(options);this.active=true;doc.body.classList.add('playing');},exit(){this.active=false;doc.body.classList.remove('playing');onExit();},dispose(){this.exit();}};return game;}};
    return{createClassroom:(canvas,options)=>{calls.creates.push(options);return new Promise((resolve,reject)=>pending.push({resolve:()=>resolve(scene),reject}));}};
  };
  let randomIndex=0;const math=Object.create(Math);math.random=()=>options.randomValues?.[randomIndex++]??.25;
  const context={MAX_ROOM_PLAYERS,createNoticeQueue,...roomTuning,Event,AbortController,Math:math,prefersMobileRendering,initialQuality,navigator:{maxTouchPoints:0},setupControlSettings:()=>null,connectCampusRoom:async args=>{calls.connectionOptions=args;calls.connections++;await options.connection;return{snapshot:()=>({map:'classroom'}),leave(){calls.leaves++;}};},defaultCampusEndpoint:()=>options.endpoint??'http://localhost:8931',playCampusFoley:()=>false,document:doc,window:win,matchMedia:()=>({matches:false}),localStorage:{getItem:()=>JSON.stringify(saved),setItem:(key,value)=>calls.saved.push(JSON.parse(value))},console:{error:(...args)=>calls.errors.push(args)},setTimeout,clearTimeout,setInterval,clearInterval,loadModule};
  // Substitute only dynamic imports, leaving the production lifecycle and DOM
  // event handlers intact. This is an event-only test, not a browser renderer.
  vm.runInNewContext(source.replace(/^import .*;\n/gm,'').replace(/\bimport\(/g,'loadModule('),context,{filename:'app.js'});
  const click=id=>{const el=doc.querySelector(id);if(!el.disabled)el.dispatchEvent(new Event('click'));};
  return{calls,pending,scene,doc,win,get game(){return game;},el:doc.querySelector,click,chooseCharacter(value){const button=dataNodes.character.find(b=>b.dataset.character===value);assert.ok(button,'character must exist in the actual menu');button.dispatchEvent(new Event('click'));}};
}

test('opening the illustrated menu performs no 3D imports or classroom construction',()=>{
  const f=fixture();assert.deepEqual(f.calls.imports,[]);assert.equal(f.calls.controllers,0);assert.equal(f.el('#classroom').hidden,true);
  assert.match(html,/class="menu-illustration"[\s\S]*assets\/menu-reference-33\.jpg/);
});

test('the mode picker opens immediately while the room warms; credits and settings stay independent',async()=>{
 const f=fixture();
 for(const [button,dialog] of [['#open-credits','#credits-dialog'],['#open-settings','#settings-dialog'],['#start-menu','#play-entry-dialog']]){
  f.click(button);assert.equal(f.el(dialog).open,true);
  if(button==='#start-menu')assert.deepEqual(f.calls.imports.map(v=>v.split('?')[0]),['./classroom.js','./classroom-game.js']);
  else assert.deepEqual(f.calls.imports,[]);
  assert.equal(f.calls.starts.length,0);f.el(dialog).close();
 }
 f.click('#start-menu');f.click('#enter-classroom');await flush();
 assert.equal(f.el('#play-entry-dialog').open,false);assert.equal(f.el('#room-dialog').open,true);
});

test('a direct play link enters the real solo round without a second click or a room connection',async()=>{
 const f=fixture({},{directPlay:true});
 await flush();assert.equal(f.calls.creates.length,1);assert.equal(f.calls.starts.length,0);
 f.pending[0].resolve();await flush();
 assert.equal(f.calls.starts.length,1);assert.equal(f.calls.connections,0);
 assert.equal(f.el('#classroom').hidden,false);assert.equal(f.el('#room-dialog').open,false);
});

test('sound cue preference is retired even with an old stored preference',async()=>{
  assert.doesNotMatch(html,/sound-cues-toggle/);
  const f=fixture({soundCues:true});f.click('#enter-solo');await flush();
  f.pending[0].resolve();await flush();assert.deepEqual(f.calls.soundCues,[]);f.game.exit();
});

test('single-player entry loads once and starts without connecting to any room server',async()=>{
  const f=fixture({role:'teacher',character:'girl'});f.click('#enter-solo');await flush();
  assert.equal(f.el('#room-dialog').open,true);assert.equal(f.el('.room-connect').hidden,true);
  f.pending[0].resolve();await flush();assert.equal(f.calls.connections,0);assert.equal(f.calls.starts.length,1);
  assert.equal(f.calls.starts[0].solo,true);assert.equal(f.calls.starts[0].role,'student');assert.equal(f.calls.starts[0].map,'classroom');assert.equal(f.calls.characters.at(-1),'girl');
  assert.equal(f.el('#room-dialog').open,false);assert.equal(f.el('#classroom').hidden,false);assert.equal(f.game.round,null);
  f.game.exit();f.click('#enter-classroom');f.click('#room-enter');await flush();assert.equal(f.calls.connections,1);
  f.game.exit();f.click('#enter-solo');await flush();assert.equal(f.calls.connections,1);assert.equal(f.game.round,null);assert.equal(f.calls.creates.length,1);
});
test('closing single-player loading cancels entry, and a failed load can be retried',async()=>{
  const f=fixture();f.click('#enter-solo');await flush();f.el('#room-dialog').close();f.pending[0].resolve();await flush();assert.equal(f.calls.starts.length,0);
  f.click('#enter-solo');await flush();assert.equal(f.calls.starts.length,1);
  const failed=fixture();failed.click('#enter-solo');await flush();failed.pending[0].reject(new Error('load failure'));await flush();assert.equal(failed.calls.starts.length,0);
  failed.click('#room-enter');await flush();failed.pending[1].resolve();await flush();assert.equal(failed.calls.starts.length,1);assert.equal(failed.calls.connections,0);
});
test('room preparation is deduplicated and never starts automatically; reentry reuses one controller',async()=>{
  const f=fixture();f.click('#enter-classroom');await flush();
  assert.equal(f.el('#room-dialog').open,true);assert.equal(f.el('#room-enter').disabled,false);assert.equal(f.calls.creates.length,1);
  assert.equal(f.calls.creates[0].active,false);assert.equal(f.calls.creates[0].snapEntry,true);
  f.el('#room-dialog').close();f.click('#enter-classroom');await flush();assert.equal(f.calls.creates.length,1);
  f.el('#room-dialog').close();f.pending[0].resolve();await flush();assert.equal(f.calls.starts.length,0);assert.equal(f.el('#classroom').hidden,true);
  for(let i=0;i<3;i++){
    f.click('#enter-classroom');f.click('#room-enter');await flush();assert.equal(f.game.active,true);assert.equal(f.el('#classroom').hidden,false);assert.equal(f.calls.active.at(-1),true);
    f.game.exit();assert.equal(f.el('#classroom').hidden,true);assert.equal(f.calls.active.at(-1),false);
  }
  assert.equal(f.calls.controllers,1);assert.equal(f.calls.creates.length,1);assert.equal(f.calls.starts.length,3);
});
test('failed preparation exposes a retry and does not permanently disable the main menu',async()=>{
  const f=fixture();f.click('#enter-classroom');await flush();f.pending[0].reject(new Error('model download failed'));await flush();
  assert.equal(f.el('#room-enter').disabled,false);assert.equal(f.el('#room-enter').textContent,'重新准备');assert.equal(f.el('#enter-classroom').disabled,false);
  f.click('#room-enter');await flush();assert.equal(f.calls.creates.length,2);f.pending[1].resolve();await flush();
  assert.equal(f.calls.controllers,1);assert.equal(f.el('#room-enter').textContent,'创建房间');assert.equal(f.calls.starts.length,0);
});
test('a world finishing after page disposal is disposed without binding a controller',async()=>{
  const f=fixture();f.click('#enter-classroom');await flush();f.win.dispatchEvent(new Event('pagehide'));f.pending[0].resolve();await flush();
  assert.equal(f.calls.disposed,1);assert.equal(f.calls.controllers,0);assert.equal(f.calls.starts.length,0);
});

test('menu has no student selection and every new entry gets a random student, stable through rendering',async()=>{
  assert.doesNotMatch(html,/id="choose-character"|id="character-dialog"|data-character=/);
  const f=fixture({character:'girl'},{randomValues:[0,.3,.6,.9]});
  for(const variant of ['boy','girl','glasses','ponytail']){
    f.click('#enter-classroom');await flush();
    assert.equal(f.el('#room-character').textContent,'入场随机');
    if(!f.game){f.pending[0].resolve();await flush();}
    f.click('#room-enter');await flush();
    assert.equal(f.calls.connectionOptions.character,variant);assert.equal(f.calls.characters.at(-1),variant);
    const count=f.calls.characters.length;f.click('#sound-toggle');assert.equal(f.calls.characters.length,count,'settings rerolled the skin');f.game.exit();
  }
  assert.equal(f.calls.controllers,1);assert.equal(f.calls.creates.length,1);
});

test('static hosting creates through the fixed peer transport without any server URL field',async()=>{
 assert.doesNotMatch(html,/id="room-server"|id="room-server-options"/);
 const f=fixture({}, {endpoint:''});f.click('#enter-classroom');await flush();
 assert.equal(f.el('#room-player-fields').hidden,false);assert.equal(f.el('#room-settings').hidden,true);
 f.pending[0].resolve();await flush();f.click('#room-enter');await flush();
 assert.equal(f.calls.connections,1);assert.equal(f.calls.connectionOptions.endpoint,undefined);
 assert.equal(f.calls.starts.length,1);assert.notEqual(f.calls.starts[0].solo,true);
});
test('join mode requires a six-digit code and never creates an accidental room',async()=>{
 const f=fixture();f.click('#enter-classroom');await flush();f.pending[0].resolve();await flush();
 f.click('#room-join-tab');assert.equal(f.el('#room-settings').hidden,true);assert.equal(f.el('#room-code-label').hidden,false);
 f.click('#room-enter');await flush();assert.equal(f.calls.connections,0);assert.equal(f.el('#room-error').hidden,false);
 f.el('#room-code').value='123456';f.click('#room-enter');await flush();assert.equal(f.calls.connections,1);assert.equal(f.calls.connectionOptions.code,'123456');
});
test('switching to solo while a room request is pending cannot reopen or replace the solo game',async()=>{
  let resolve;const connection=new Promise(r=>resolve=r),f=fixture({}, {connection});
  f.click('#enter-classroom');await flush();f.pending[0].resolve();await flush();f.click('#room-enter');await flush();
  assert.equal(f.calls.connections,1);f.click('#room-solo');await flush();assert.equal(f.calls.starts.length,1);assert.equal(f.game.round,null);
  resolve();await flush();assert.equal(f.calls.leaves,1);assert.equal(f.calls.starts.length,1);assert.equal(f.game.round,null);
  f.game.exit();f.click('#enter-classroom');await flush();assert.equal(f.el('#room-enter').disabled,false);
});


test('room creation owns duration and target, while joining cannot configure another room',async()=>{
  assert.doesNotMatch(html,/id="choose-mode"|id="mode-dialog"|data-map=/);
  assert.match(html,/<dialog id="room-dialog"[\s\S]*id="room-settings"[\s\S]*id="round-minutes"[\s\S]*id="round-goal"/);
  const f=fixture({role:'teacher',map:'night',duration:900,target:80});
  f.click('#enter-classroom');await flush();
  assert.equal(f.el('#room-settings').hidden,true);
  assert.equal(Number(f.el('#round-minutes').value),15);assert.equal(Number(f.el('#round-goal').value),80);
  // Submit directly while the final field is still focused (no change/blur).
  f.el('#round-minutes').value='20';f.el('#round-goal').value='45';
  f.pending[0].resolve();await flush();f.click('#room-enter');await flush();
  assert.equal(f.calls.connectionOptions.settings.duration,1200);assert.equal(f.calls.connectionOptions.settings.target,45);
  assert.equal(f.calls.connectionOptions.rolePreference,'student');assert.equal(f.calls.connectionOptions.map,'classroom');
  f.game.exit();f.click('#enter-classroom');
  f.el('#room-code').value='123456';f.el('#room-code').dispatchEvent(new Event('input'));
  assert.equal(f.el('#room-settings').hidden,true);assert.equal(f.el('#round-minutes').disabled,false);
  f.click('#room-enter');await flush();assert.equal(f.calls.connectionOptions.code,'','hidden autofill cannot change a create request into a join');
  f.game.exit();f.click('#enter-classroom');f.click('#room-join-tab');
  assert.equal(f.el('#room-settings').hidden,true);assert.equal(f.el('#round-minutes').disabled,true);
  f.el('#room-code').value='123456';f.el('#room-dialog').close();f.click('#enter-classroom');
  assert.equal(f.el('#room-code').value,'');assert.equal(f.el('#room-create-tab').attrs['aria-pressed'],'true');
  assert.equal(f.el('#room-settings').hidden,true);assert.equal(f.el('#round-goal').disabled,false);
});


test('changing audio after reloading retains the saved room duration and target',()=>{
 const f=fixture({duration:900,target:80});f.click('#sound-toggle');
 assert.equal(f.calls.saved.at(-1).duration,900);assert.equal(f.calls.saved.at(-1).target,80);
 const reloaded=fixture(f.calls.saved.at(-1));
 assert.equal(Number(reloaded.el('#round-minutes').value),15);assert.equal(Number(reloaded.el('#round-goal').value),80);
});


test('changing room mode during a pending connection cannot submit a second room',async()=>{
 let resolve;const connection=new Promise(r=>resolve=r),f=fixture({}, {connection});
 f.click('#enter-classroom');await flush();f.pending[0].resolve();await flush();f.click('#room-enter');await flush();
 f.click('#room-join-tab');f.click('#room-enter');await flush();
 assert.equal(f.el('#room-enter').disabled,true);assert.equal(f.calls.connections,1);resolve();await flush();assert.equal(f.calls.starts.length,1);
});

test('closing a retry cancels that connection; a late response cannot take over a new entry',async()=>{
 let resolve;const connection=new Promise(r=>resolve=r),f=fixture({}, {connection});
 f.click('#enter-classroom');await flush();f.pending[0].resolve();await flush();f.click('#room-enter');await flush();
 const first=f.calls.connectionOptions;first.onRetry(1);assert.equal(f.el('#room-enter').textContent,'正在重连…');
 f.el('#room-dialog').close();assert.equal(first.signal.aborted,true);
 f.click('#enter-classroom');f.click('#room-enter');await flush();
 assert.equal(f.calls.connections,2);assert.equal(f.calls.connectionOptions.signal.aborted,false);
 resolve();await flush();assert.equal(f.calls.starts.length,1);assert.equal(f.calls.leaves,1);
});
test('an invalid advanced rule explains why no room opened and can be corrected in place',async()=>{
 const f=fixture();f.click('#enter-classroom');await flush();f.pending[0].resolve();await flush();
 f.el('#room-rule-chalkCost').value='-1';f.click('#room-enter');await flush();
 assert.equal(f.calls.connections,0);assert.equal(f.el('#room-error').hidden,false);
 assert.equal(f.el('#room-settings').querySelector('.room-advanced').open,true);
 f.el('#room-rule-chalkCost').value='9';f.click('#room-enter');await flush();
 assert.equal(f.calls.connectionOptions.settings.tuning.chalkCost,9);assert.equal(f.calls.starts.length,1);
});

test('creating a room overlaps world loading and closing before entry leaves it once',async()=>{
 const f=fixture();f.click('#enter-classroom');f.click('#room-enter');await flush();
 assert.equal(f.calls.connections,1);assert.equal(f.calls.starts.length,0);
 f.el('#room-dialog').close();await flush();assert.equal(f.calls.leaves,1);
 f.pending[0].resolve();await flush();assert.equal(f.calls.leaves,1);assert.equal(f.calls.starts.length,0);
});

test('crosshair diameter is previewed, applied and restored independently for each player',()=>{
  const f=fixture();assert.equal(f.el('#crosshair').style.width,'5px');
  const slider=f.el('#crosshair-size');slider.value='14';slider.dispatchEvent(new Event('input'));
  for(const key of ['#crosshair','#crosshair-preview'])assert.equal(f.el(key).style.height,'14px');
  const saved=f.calls.saved.at(-1);assert.equal(saved.crosshairSize,14);
  assert.equal(fixture(saved).el('#crosshair').style.width,'14px');
  assert.equal(fixture({crosshairSize:70}).el('#crosshair').style.width,'20px');
});


test('picture preferences load before the scene, apply live, persist separately and reset without changing quality or sound',async()=>{
 const f=fixture({quality:'low',sfx:31,saturation:0,brightness:111,shadowStrength:129});
 assert.ok(!f.el('#classroom').style.filter);
 assert.equal(f.el('#shadowStrength-output').textContent,'129%');
 assert.equal(f.calls.imports.length,0);
 f.click('#enter-solo');await flush();f.pending[0].resolve();await flush();
 assert.deepEqual(f.calls.picture,[1.11,1.29,0]);
 const set=(id,v)=>{const input=f.el('#'+id);input.value=String(v);input.dispatchEvent(new Event('input'));};
 set('shadowStrength',0);set('brightness',70);set('saturation',126);
 assert.deepEqual(f.calls.picture,[.7,0,1.26]);assert.ok(!f.el('#classroom').style.filter);
 const restored=fixture(f.calls.saved.at(-1));
 for(const [id,value] of [['brightness',70],['saturation',126],['shadowStrength',0]])
  assert.equal(restored.el('#'+id+'-output').textContent,value+'%');
 f.click('#picture-reset');assert.deepEqual(f.calls.picture,[1,1,1]);
 assert.ok(!f.el('#classroom').style.filter);
 const next=f.calls.saved.at(-1);assert.equal(next.quality,'low');assert.equal(next.sfx,31);
 assert.equal(next.brightness,100);assert.equal(next.saturation,100);assert.equal(next.shadowStrength,100);
 const invalid=fixture({brightness:-4,saturation:1000,shadowStrength:'oops'});
 assert.equal(invalid.el('#brightness-output').textContent,'50%');
 assert.equal(invalid.el('#saturation-output').textContent,'180%');
 assert.equal(invalid.el('#shadowStrength-output').textContent,'100%');
});

test('the solo team selector restores valid preferences and starts locally with the new choice',async()=>{
  const f=fixture({soloTeammates:2}),select=f.el('#solo-teammates');
  assert.equal(select.value,'2');
  select.value='3';select.dispatchEvent(new Event('change'));
  f.click('#enter-solo');await flush();f.pending[0].resolve();await flush();
  assert.equal(f.calls.starts[0].soloTeammates,3);
  assert.equal(f.calls.connections,0);
  assert.equal(fixture({soloTeammates:9}).el('#solo-teammates').value,'0');
});
