import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {FOLEY_KINDS,createFoleySamples,playCampusFoley,warmCampusFoley,syncEatingFoley,finishEatingFoley} from '../dist/foley-audio54.js';

class Parameter{constructor(){this.value=0;this.targets=[];}setTargetAtTime(v,t,d){this.value=v;this.targets.push([v,t,d]);}}
class Node{constructor(){this.gain=new Parameter();this.frequency=new Parameter();this.connections=[];}connect(n){this.connections.push(n);return n;}disconnect(){this.disconnected=true;}}
class AudioContextFake{
 constructor(){this.state='suspended';this.sampleRate=24000;this.currentTime=0;this.destination=new Node();this.sources=[];this.gains=[];this.resumeCount=0;}
 createGain(){const n=new Node();this.gains.push(n);return n;}createBiquadFilter(){return new Node();}
 createDynamicsCompressor(){const n=new Node();for(const k of ['threshold','knee','ratio','attack','release'])n[k]=new Parameter();return n;}
 createBuffer(channels,length,rate){const data=new Float32Array(length);return{getChannelData:()=>data,length,sampleRate:rate};}
 createBufferSource(){const n=new Node();n.playbackRate={value:1};n.start=(t,offset=0)=>{n.started=t;n.offset=offset;};n.stop=()=>n.stopped=true;this.sources.push(n);return n;}
 async resume(){this.state='running';this.resumeCount++;}async suspend(){this.state='suspended';}async close(){this.state='closed';}
}

test('every Foley event generates bounded finite audio with a silent release, and unknown events stay silent',()=>{
 assert.equal(createFoleySamples('background-music'),null);
 for(const kind of FOLEY_KINDS)for(const variant of[0,3]){const data=createFoleySamples(kind,{variant});let peak=0,sum=0,energy=0;for(const sample of data){assert.equal(Number.isFinite(sample),true,kind);peak=Math.max(peak,Math.abs(sample));sum+=sample;energy+=sample*sample;}assert.ok(peak>.015&&peak<=.90001,`${kind} peak ${peak}`);assert.ok(Math.sqrt(energy/data.length)>.002,`${kind} is inaudible`);assert.ok(Math.abs(sum/data.length)<.03,`${kind} has DC offset`);assert.ok(Math.abs(data.at(-1))<.002,`${kind} ends with a click`);}
});

test('repeated foot, paper and food contacts have multiple distinct deterministic takes',()=>{
 for(const kind of ['step','pen-write','snack','burger','drink','drawer-open']){const a=createFoleySamples(kind,{variant:0}),b=createFoleySamples(kind,{variant:1});assert.deepEqual(a,createFoleySamples(kind,{variant:0}));assert.notDeepEqual(a,b);let difference=0;for(let i=0;i<a.length;i++)difference+=Math.abs(a[i]-b[i]);assert.ok(difference/a.length>(kind==='pen-write'?.001:.005),kind);}
});

test('Foley overlaps sounds without stopping earlier voices and reuses bounded per-context samples',()=>{
 const context=new AudioContextFake(),audio={context,fx:context.createGain()};context.state='running';
 assert.equal(playCampusFoley(audio,'drawer-open'),true);context.currentTime=.1;playCampusFoley(audio,'step',.4);context.currentTime=.2;playCampusFoley(audio,'book-open');assert.equal(context.sources.length,3);assert.ok(context.sources.every(n=>!n.stopped));assert.equal(context.gains.at(-2).gain.value,.4);
 const first=context.sources[0],buffer=first.buffer;first.onended();assert.equal(first.disconnected,true);
 for(let i=0;i<6;i++){context.currentTime+=.2;playCampusFoley(audio,'drawer-open');context.sources.at(-1).onended();}assert.equal(context.sources.at(-1).buffer,buffer);
 const count=context.sources.length;playCampusFoley(audio,'drawer-open');assert.equal(context.sources.length,count,'duplicate same-frame event is coalesced');playCampusFoley(audio,'step',0);assert.equal(context.sources.length,count);
 assert.equal(playCampusFoley(audio,'unknown'),false);
});

test('opening or resuming audio never schedules music, while sound volume and mute still work',async()=>{
 const source=await readFile(new URL('../dist/app.js',import.meta.url),'utf8'),body=source.slice(source.indexOf('class MenuAudio {'),source.indexOf('\nconst audio = new MenuAudio();'));
 const settings={sfx:55,muted:false},sandbox={window:{AudioContext:AudioContextFake},settings,playCampusFoley,setInterval(){throw Error('no periodic audio scheduler allowed');}};
 vm.runInNewContext(body+';globalThis.audio=new MenuAudio();',sandbox);const audio=sandbox.audio;await audio.start();assert.equal(audio.context.sources.length,0);assert.equal(audio.started,true);assert.equal(audio.music,undefined);assert.equal(audio.timer,undefined);
 audio.click('tap');assert.equal(audio.context.sources.length,1);assert.ok(Math.abs(audio.fx.gain.value-.55*.55)<1e-9);settings.muted=true;audio.apply();audio.effect('step');assert.equal(audio.context.sources.length,1);assert.equal(audio.fx.gain.value,0);
 settings.muted=false;settings.sfx=20;audio.apply();assert.ok(Math.abs(audio.fx.gain.value-.11)<1e-9);await audio.pause();await audio.start();assert.equal(audio.context.sources.length,1);audio.dispose();assert.equal(audio.context.state,'closed');
 const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');assert.doesNotMatch(html,/music-volume|music-output/);assert.doesNotMatch(source,/settings\.music|saved\.music|melody|this\.schedule\(/);assert.match(html,/sfx-volume/);
});

test('bells and the five confirmations use real, distinct files even if the first event arrives during decoding',async t=>{
 const origin=new URL('../dist/assets/audio/',import.meta.url),manifest=JSON.parse(await readFile(new URL('sources96.json',origin)));
 const kinds=['school-bell-in','school-bell-out',...Array.from({length:5},(_,i)=>'game-kill-'+(i+1))];
 const files=[...manifest.schoolBells.files,...manifest.computerStreak.files],lengths=new Map(),calls=new Map();
 assert.equal(files.length,7);
 for(const file of files){
  const wav=await readFile(new URL(file,origin));
  assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.readUInt32LE(24),22050);
  let energy=0,peak=0;for(let i=44;i<wav.length;i+=2){const s=wav.readInt16LE(i)/32768;energy+=s*s;peak=Math.max(peak,Math.abs(s));}
  assert.ok(Math.sqrt(energy/((wav.length-44)/2))>.02,file);assert.ok(peak<.85,file);
  if(manifest.computerStreak.files.includes(file)){
   const duration=(wav.length-44)/(2*22050);
   if(file===manifest.computerStreak.files.at(-1))assert.ok(duration>4&&duration<4.8,file);
   else assert.ok(duration>1&&duration<1.4,file);
  }
  lengths.set(file,wav.length);
 }
 const ctx=new AudioContextFake();ctx.state='running';
 ctx.decodeAudioData=async b=>({recordedBytes:b.byteLength,duration:1.645});
 const bus={context:ctx,fx:ctx.createGain()};
 t.mock.method(globalThis,'fetch',async url=>{
  const name=new URL(url).pathname.split('/').at(-1);calls.set(name,(calls.get(name)||0)+1);
  const wav=await readFile(url);return {ok:true,arrayBuffer:async()=>wav.buffer.slice(wav.byteOffset,wav.byteOffset+wav.byteLength)};
 });
 playCampusFoley(bus,kinds[0]);const ready=warmCampusFoley(bus);
 assert.equal(ctx.sources.length,0);assert.equal(await ready,true);
 assert.equal(ctx.sources.length,1);
 for(const kind of kinds.slice(1)){ctx.currentTime+=.2;assert.ok(playCampusFoley(bus,kind));}
 assert.equal(ctx.sources.length,kinds.length);
 assert.deepEqual(ctx.sources.map(s=>s.buffer.recordedBytes),files.map(file=>lengths.get(file)));
 assert.equal(new Set(ctx.sources.map(s=>s.buffer)).size,7);
 playCampusFoley(bus,'food-complete',.8);
 playCampusFoley(bus,'drink-complete',.8);
 const [food,drink]=ctx.sources.slice(-2);
 assert.equal(food.buffer,drink.buffer);
 syncEatingFoley(bus,.10);
 const chew=ctx.sources.at(-1);
 syncEatingFoley(bus,.65);assert.equal(ctx.sources.at(-1),chew);
 assert.notEqual(chew.buffer,food.buffer);
 assert.equal(chew.buffer.recordedBytes,(await readFile(new URL('eating-clip216.wav',origin))).length);
 assert.equal(ctx.gains.at(-1).gain.value,.38*1.15);assert.equal(chew.playbackRate.value,1);
 syncEatingFoley(bus,null);assert.ok(chew.stopped);assert.ok(!drink.stopped);
 assert.equal(drink.buffer.recordedBytes,(await readFile(new URL('food-finish148.wav',origin))).length);
 playCampusFoley(bus,'phone-notification',.8);assert.equal(ctx.sources.at(-1).buffer.recordedBytes,(await readFile(new URL('phone-finish157.wav',origin))).length);
 playCampusFoley(bus,'toilet-flush',.8);
 const flushFile=await readFile(new URL(manifest.toiletFlush.files[0],origin));
 assert.ok(flushFile.length>40000);assert.equal(ctx.sources.at(-1).buffer.recordedBytes,flushFile.length);
 assert.equal(ctx.gains.at(-1).gain.value,.8);
 await warmCampusFoley(bus);assert.ok([...calls.values()].every(n=>n===1));
});

test('a tap, a late decode and rapid re-grips cannot leave a private eating voice playing',async t=>{
 const ctx=new AudioContextFake();ctx.state='running';
 const bus={context:ctx,fx:ctx.createGain()},buffer={duration:1.645};
 let decode;
 ctx.decodeAudioData=()=>new Promise(resolve=>{decode=resolve;});
 t.mock.method(globalThis,'fetch',async url=>{
  assert.match(url.pathname,/eating-clip216\.wav$/);
  return new Response(new Uint8Array([1,2]));
 });
 syncEatingFoley(bus,.06);syncEatingFoley(bus,null);
 assert.equal(ctx.sources.length,0);
 syncEatingFoley(bus,.12);await new Promise(resolve=>setImmediate(resolve));
 syncEatingFoley(bus,null);decode(buffer);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(ctx.sources.length,0,'releasing while decoding cancels the start');
 syncEatingFoley(bus,.25);const first=ctx.sources.at(-1);
 syncEatingFoley(bus,.37);assert.equal(ctx.sources.length,1);assert.equal(first.offset,0);
 ctx.currentTime+=.27;syncEatingFoley(bus,null,true);assert.ok(first.stopped);
 syncEatingFoley(bus,.76);const resumed=ctx.sources.at(-1);
 assert.ok(Math.abs(resumed.offset-.27)<.00001,'looking down continues at the last audible sample');
 first.onended();syncEatingFoley(bus,.95);assert.equal(ctx.sources.at(-1),resumed);
 resumed.onended();syncEatingFoley(bus,1.9);assert.equal(ctx.sources.length,2);
 syncEatingFoley(bus,null,true);syncEatingFoley(bus,1.95);assert.equal(ctx.sources.length,2);
 syncEatingFoley(bus,null);syncEatingFoley(bus,.30);
 assert.equal(ctx.sources.length,3);assert.equal(ctx.sources.at(-1).offset,0);
 const completed=ctx.sources.at(-1);finishEatingFoley(bus);syncEatingFoley(bus,null);
 assert.ok(!completed.stopped,'successful completion lets the last samples finish under a slow frame');
});

test('menu click decodes the supplied recording and reuses it for subsequent clicks',async t=>{
 const ctx=new AudioContextFake();ctx.state='running';const audio={context:ctx,fx:ctx.createGain()};
 const wav=await readFile(new URL('../dist/assets/audio/menu-click179.wav',import.meta.url));
 const decoded={duration:(wav.length-44)/48000};
 ctx.decodeAudioData=async bytes=>{assert.deepEqual(Buffer.from(bytes),wav);return decoded;};
 let requests=0;t.mock.method(globalThis,'fetch',async url=>{assert.equal(new URL(url).pathname.split('/').at(-1),'menu-click179.wav');requests++;return new Response(wav);});
 playCampusFoley(audio,'tap');await new Promise(resolve=>setImmediate(resolve));ctx.currentTime+=.3;playCampusFoley(audio,'tap');
 assert.equal(requests,1);assert.deepEqual(ctx.sources.map(source=>source.buffer),[decoded,decoded]);
});
