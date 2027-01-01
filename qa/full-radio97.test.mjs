import {radioBeats} from '../dist/radio-beats156.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRadioUI} from '../dist/radio-player93.js';
import {interactionIntent} from '../dist/interaction-intent54.js';
import {radioAnchor,broadcastBeat,broadcastScale,RADIO_SONGS} from '../dist/campus-radio93.js';
import {readFile} from 'node:fs/promises';

const state=(radio=null,time=19)=>({radio,status:'playing',stage:'class',map:'playground',sceneElapsed:time,elapsed:time-3});
const station={track:RADIO_SONGS[0].id,activation:1,startedAt:10};
function fixture(){
 const doc=new EventTarget();let muted=false;const audio=new EventTarget();
 Object.assign(audio,{paused:true,duration:60,currentTime:0,play(){this.paused=false;return Promise.resolve();},pause(){this.paused=true;},removeAttribute(k){delete this[k];},load(){}});
 doc.createElement=tag=>{assert.equal(tag,'audio');return audio;};
 return {audio,ui:createRadioUI(doc,()=>muted),mute(v){muted=v;doc.dispatchEvent(new Event('campus-audio-settings'));}};
}
test('the change button offers the complete set of unique bundled music tracks',async()=>{
 assert.equal(RADIO_SONGS.length,15);
 assert.equal(new Set(RADIO_SONGS.map(s=>s.id)).size,RADIO_SONGS.length);
 const videos=RADIO_SONGS.filter(s=>s.video).map(s=>s.video);
 assert.equal(new Set(videos).size,videos.length);
 for(const id of ['BV1H3Y9znEcE','BV1Ym42137YP','BV11NHL66EBV','BV1vQybzKEhr','BV1744y1d7Ng'])assert.ok(videos.includes(id),id);
 for(const song of RADIO_SONGS){
  const data=await readFile(new URL('../dist/assets/audio/'+song.id+'.m4a',import.meta.url));
  assert.ok(data.length>300000);assert.ok(data.subarray(0,40).includes(Buffer.from('ftyp')));
 }
 const a=radioAnchor('playground'),target={kind:'radio'},s={...state(),player:{x:a.x,z:a.z+.9},role:'student'};
 assert.deepEqual(interactionIntent(s,target,'E'),{method:'setFixtureUse',args:['radio'],label:'打开播音器',hold:true});
 assert.deepEqual(interactionIntent({...s,radio:station},target,'E'),{method:'setFixtureUse',args:['radio'],label:'换歌',hold:true});
 assert.equal(interactionIntent({...s,role:'teacher',radio:station},target,'E'),null);
 assert.equal(interactionIntent({...s,role:'teacher',radio:station},target,'Q').method,'changeRadio');
});
test('late joins, local mute, restoring the march and the shared beat follow the room clock',()=>{
 const a=fixture(),b=fixture();
 for(const f of [a,b]){
  f.ui.update({...state(),stage:'gathering'});assert.equal(f.audio.src,undefined);
  f.ui.update({...state(),stage:'seating',fieldMarchAt:3});assert.equal(f.audio.paused,false);assert.equal(f.audio.volume,.23);
  const march=f.audio.src;assert.ok(new URL(march).pathname.endsWith('/field-march.m4a'));assert.equal(f.audio.currentTime,16);
  f.ui.update({...state(null,36),fieldMarchAt:3});assert.equal(f.audio.src,march);assert.equal(f.audio.currentTime,33);
  f.ui.update(state(station,19));assert.ok(new URL(f.audio.src).pathname.endsWith(station.track+'.m4a'));assert.equal(f.audio.currentTime,9);
  f.mute(true);assert.equal(f.audio.paused,true);f.ui.update(state(station,42));f.mute(false);assert.equal(f.audio.currentTime,32);
  f.ui.update({...state(null,46),fieldMarchAt:3});assert.equal(f.audio.src,march);assert.equal(f.audio.currentTime,43);
  f.ui.update({...state(),map:'bus'});assert.equal(f.audio.src,undefined);f.ui.dispose();
 }
 assert.equal(broadcastBeat(state()),0);assert.equal(broadcastBeat(state(station,10)),0);for(const track of RADIO_SONGS){
  const beats=radioBeats[track.id].beats;
  for(const index of [1,2,Math.floor(beats.length/2),beats.length-2]){
   const actual=phase=>state({...station,track:track.id},10+(beats[index]+(beats[index+1]-beats[index])*phase)/1000);
   for(let i=0;i<=40;i++){
    const scale=broadcastScale(broadcastBeat(actual(i/40)));
    assert.ok(scale.width<=1&&scale.width>=.975);
    if(scale.height<=1)assert.equal(scale.width,1);
   }
   assert.ok(Math.abs(broadcastBeat(actual(0))-1)<1e-8);
   assert.ok(Math.abs(broadcastBeat(actual(.5))+1)<1e-8);
   assert.ok(Math.abs(broadcastBeat(actual(1))-1)<1e-8);
  }
 }
});

test('all maps directly play the complete broadcast catalogue on a fresh client',async()=>{
 const settings=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.doesNotMatch(settings,/radio-import|radio-library118/);
 for(const map of ['playground','bus','dorm','classroom','computer','tiered','night','exam','cafeteria','toilet','hotpot','pool']){
  const f=fixture();
  for(const stage of ['gathering','seating','class','dismissal']){
   f.ui.update({...state(null,36),fieldMarchAt:3,map,stage});
   if(map==='playground'&&(stage==='seating'||stage==='class'))assert.match(f.audio.src,/field-march\.m4a/);
   else assert.equal(f.audio.src,undefined,map+' '+stage);
  }
  for(const song of RADIO_SONGS){
   f.ui.update({...state({...station,track:song.id}),map});
   const src=new URL(f.audio.src);
   assert.ok(src.pathname.endsWith('/assets/audio/'+song.id+'.m4a'));
   assert.equal(f.audio.paused,false);
   assert.equal(f.audio.volume,.25*(song.gain??1));
   assert.equal(f.audio.loop,true);
  }
  f.ui.dispose();
 }
});

test('indoor rooms have a single wall speaker whose scale follows the same beat as the players',async()=>{
 const T=await import('../dist/vendor/three.module.js');
 const {mountSchoolRadio}=await import('../dist/radio-model93.js');
 const {hotpotHelpers}=await import('./hotpot70-helpers.mjs');
 const root=new T.Group(),helpers=hotpotHelpers(root),radio=mountSchoolRadio(root,helpers);
 try{
  for(const map of ['classroom','night','computer','tiered','toilet','exam','cafeteria','bus','dorm','pool','hotpot','cleanup']){
   const positions=new Set();
   for(let corner=0;corner<4;corner++){
    for(const time of [10,10.5,10.8]){
     const s={...state(station,time),radioCorner:corner,map};radio.update(s,map);
     const a=radioAnchor(map,corner),box=root.getObjectByName('wall-radio');
     assert.deepEqual(radio.target.position.toArray(),[a.x,a.y,a.z]);positions.add([a.x,a.z].join(','));
     assert.equal(radio.target.rotation.y,a.yaw);assert.equal(root.children.filter(o=>o.visible).length,1);
     assert.equal(box.scale.x,broadcastScale(broadcastBeat(s)).height);
     assert.equal(box.scale.z,box.scale.x);
     const scale=box.getWorldScale(new T.Vector3());
     assert.ok(Math.abs(scale.x-1.30*box.scale.x)<1e-6);
     assert.ok(Math.abs(scale.y-scale.x)<1e-6&&Math.abs(scale.z-scale.x)<1e-6);
     const center=box.getWorldPosition(new T.Vector3());
     assert.ok(Math.abs(center.y-a.y+(map==='bus'?.108:0))<1e-6);
    }
   }
   assert.equal(positions.size,map==='bus'||map==='cleanup'?1:4);
  }
 }finally{radio.dispose();helpers.dispose();}
});

test('the field retains its central pole horn and accessible switch in every round',async()=>{
 const T=await import('../dist/vendor/three.module.js');
 const {mountFieldRadio,mountSchoolRadio}=await import('../dist/radio-model93.js');
 const {hotpotHelpers}=await import('./hotpot70-helpers.mjs');
 const root=new T.Group(),helpers=hotpotHelpers(root),wall=mountSchoolRadio(root,helpers);
 try{
  const target=mountFieldRadio(root,{...helpers,bakeStatic:()=>{}});
  for(let corner=0;corner<4;corner++){
   const a=radioAnchor('playground',corner);
   assert.deepEqual(a,radioAnchor('playground',0));
   wall.update({...state(station),radioCorner:corner},'playground');
   assert.equal(wall.target.visible,false);
   assert.equal(target.name,'pa-button');
   assert.deepEqual(target.parent.position.toArray(),[a.x,a.y,a.z]);
   assert.ok(a.poleHeight>5&&a.y<1.3);
   const bounds=new T.Box3().setFromObject(target.parent);
   assert.ok(bounds.max.y>=a.poleHeight-.1);
  }
 }finally{wall.dispose();helpers.dispose();}
});

test('the bell starts the field march and only two uninterrupted seconds at the pole replace it',async()=>{
 const {createSoloRound}=await import('../dist/solo-round.js');
 const round=createSoloRound({map:'playground',seed:765}),f=fixture();
 try{
  round.start({gathering:true});round.step(2);f.ui.update(round.snapshot());assert.equal(f.audio.src,undefined);
  assert.ok(round.startBell());f.ui.update(round.snapshot());const march=f.audio.src;
  assert.match(march,/field-march\.m4a/);assert.equal(f.audio.currentTime,0);assert.equal(f.audio.paused,false);
  const a=radioAnchor('playground');Object.assign(round.player,{x:a.x,z:a.z+.9});
  assert.equal(interactionIntent(round.snapshot(),{kind:'radio'},'E').hold,true);
  assert.ok(round.setFixtureUse('radio'));round.step(1.90);round.setFixtureUse(null);round.step(.25);
  f.ui.update(round.snapshot());assert.equal(f.audio.src,march);assert.equal(round.radio,null);
  assert.ok(round.setFixtureUse('radio'));round.step(1.95);assert.equal(round.radio,null);
  round.step(.05);f.ui.update(round.snapshot());
  assert.ok(RADIO_SONGS.some(song=>song.id===round.radio?.track));
  assert.ok(new URL(f.audio.src).pathname.endsWith('/'+round.radio.track+'.m4a'));
  assert.equal(round.score,0);
  round._finish('lost','test');f.ui.update(round.snapshot());assert.equal(f.audio.src,undefined);
 }finally{f.ui.dispose();}
});
