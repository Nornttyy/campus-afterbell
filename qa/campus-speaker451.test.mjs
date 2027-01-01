import test from 'node:test';
import assert from 'node:assert/strict';
import {createRadioUI} from '../dist/radio-player93.js';
import {RADIO_SONGS} from '../dist/campus-radio93.js';

const state=(track,map='playground',more={})=>({
 status:'playing',stage:'class',sceneElapsed:17,map,fieldMarchAt:3,
 radio:track?{track,startedAt:11,activation:1}:null,...more
});
function player(t){
 const doc=new EventTarget(),audio=new EventTarget();
 let muted=false;
 Object.assign(audio,{paused:true,currentTime:0,duration:180,play(){this.paused=false;return Promise.resolve();},
  pause(){this.paused=true;},removeAttribute(key){delete this[key];},load(){}});
 doc.createElement=()=>audio;
 const nodes=[];
 const param=()=>({value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;}});
 function node(kind){
  const n={kind,outputs:[],gain:param(),frequency:param(),Q:param(),delayTime:param(),
   connect(target){this.outputs.push(target);},disconnect(){this.outputs.length=0;}};
  nodes.push(n);return n;
 }
 const ctx={state:'running',destination:{},currentTime:1.2,
  createGain:()=>node('gain'),createDelay:()=>node('delay'),createBiquadFilter:()=>node('filter'),
  createMediaElementSource(el){assert.equal(el,audio);return node('media');}};
 const ui=createRadioUI(doc,()=>muted,()=>ctx);
 t.after(()=>ui.dispose());
 return {ui,nodes,ctx,audio,level:()=>nodes.find(n=>n.outputs.includes(ctx.destination))?.gain.value,
  mute(value){muted=value;doc.dispatchEvent(new Event('campus-audio-settings'));}};
}

test('PA: march, outdoor and indoor tracks share one quiet mono path with a single soft wall reflection',t=>{
 const {ui,ctx,nodes,audio,level}=player(t);
 ui.update(state(null,'classroom'));assert.equal(nodes.length,0);
 ui.update(state(null,'playground',{stage:'seating'}));
 assert.equal(level(),.23);assert.equal(audio.currentTime,14);
 const source=nodes.find(n=>n.kind==='media'),bass=source.outputs[0],presence=bass.outputs[0],top=presence.outputs[0];
 assert.equal(source.outputs.length,1);
 assert.equal(bass.channelCount,1);assert.equal(bass.channelCountMode,'explicit');
 assert.equal(bass.type,'highpass');assert.equal(presence.type,'peaking');assert.equal(top.type,'lowpass');
 assert.ok(bass.frequency.value>=150&&bass.frequency.value<=240);
 assert.ok(presence.gain.value>0&&presence.gain.value<3);
 assert.ok(top.frequency.value>=4500&&top.frequency.value<=6000);
 const [out,delay]=top.outputs,wall=delay.outputs[0],send=wall.outputs[0];
 assert.equal(delay.kind,'delay');assert.ok(delay.delayTime.value<.06&&delay.delayTime.value>.01);
 assert.equal(wall.type,'lowpass');assert.ok(wall.frequency.value<top.frequency.value);
 assert.deepEqual(send.outputs,[out]);assert.deepEqual(out.outputs,[ctx.destination]);
 const outside=send.gain.value;
 for(const map of ['playground','classroom','dorm','bus']){
  for(const song of RADIO_SONGS){
   ui.update(state(song.id,map));
   assert.equal(audio.currentTime,6);assert.equal(audio.paused,false);
   assert.ok(level()>0&&level()<.38*(song.gain??1));
   assert.ok(send.gain.value>0&&send.gain.value<.1);
   if(map!=='playground')assert.ok(send.gain.value<outside);
  }
 }
 assert.equal(nodes.filter(n=>n.kind==='media').length,1);
 assert.equal(nodes.filter(n=>n.outputs.includes(ctx.destination)).length,1);
 ui.dispose();
 assert.ok(nodes.every(n=>n.outputs.length===0));assert.ok(audio.paused);
});

test('PA: mute, reset, pause and an interrupted start silence the return without disturbing the room clock',async t=>{
 const {ui,audio,level,mute}=player(t);
 const id=RADIO_SONGS[0].id;
 let reject;
 const original=audio.play;
 audio.play=function(){this.paused=false;return new Promise((_,fail)=>{reject=fail;});};
 ui.update(state(id));
 ui.update(state(id,'playground',{paused:true}));
 assert.equal(level(),0);assert.ok(audio.paused);
 reject(new Error('interrupted by pause'));await new Promise(done=>setImmediate(done));
 audio.play=original;
 ui.update(state(id,'playground',{paused:true,network:true}));
 assert.ok(!audio.paused&&level()>0);
 mute(true);assert.equal(level(),0);assert.ok(audio.paused);
 ui.update(state(id,'playground',{sceneElapsed:28}));
 mute(false);assert.equal(audio.currentTime,17);assert.ok(!audio.paused&&level()>0);
 ui.update(state(null,'playground',{sceneElapsed:30}));assert.equal(level(),.23);assert.equal(audio.currentTime,27);
 ui.reset();assert.equal(level(),0);assert.ok(audio.paused);assert.equal(audio.src,undefined);
});

test('PA: a late audio unlock keeps the quiet native volume until the graph is ready',t=>{
 const {ui,ctx,nodes,audio,level}=player(t);
 ctx.state='suspended';ui.update(state(null));
 assert.equal(nodes.length,0);assert.equal(audio.volume,.23);
 ctx.state='running';ui.update(state(null));
 assert.equal(audio.volume,1);assert.equal(level(),.23);assert.ok(!audio.paused);
});

test('PA: a rejected media binding falls back to quiet native playback once, without leaking filters',t=>{
 const {ui,ctx,nodes,audio}=player(t);let attempts=0;
 ctx.createMediaElementSource=()=>{attempts++;throw new Error('no media sources');};
 ui.update(state(null));assert.equal(audio.volume,.23);
 for(const song of RADIO_SONGS){
  ui.update(state(song.id,'classroom'));
  assert.equal(audio.volume,.25*(song.gain??1));assert.ok(!audio.paused);
 }
 assert.equal(attempts,1);assert.ok(nodes.every(n=>n.outputs.length===0));
});
