import test from 'node:test';
import assert from 'node:assert/strict';
import {createRadioAcoustics,radioEmitter} from '../dist/radio-acoustics453.js';
import {createRadioUI} from '../dist/radio-player93.js';
import {RADIO_SONGS,radioAnchor} from '../dist/campus-radio93.js';
import {CAMPUS_MAPS,createSeatLayout,DOORS,actorEyePosition} from '../dist/classroom-layout.js';
import {DORM_ROOMS,dormPoint} from '../dist/dorm-layout70.js';
import {BUS_RESTROOM} from '../dist/bus-layout86.js';

const position=(map,x,z,extra={})=>({map,player:{id:0,x,z},...extra});
const hear=createRadioAcoustics();
const down=(a,b)=>assert.ok(a>b&&b>0,a+' should exceed '+b);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
const clear=m=>assert.ok(m.cutoff>=4500&&m.gain<=1&&m.gain>0,JSON.stringify(m));
const through=m=>assert.ok(m.cutoff<1200&&m.gain<.5&&m.gain>0,JSON.stringify(m));

test('acoustics: quieter at each distance in clear air, independent of aim, smoke and people',()=>{
 for(const [map,steps] of [['classroom',[1,3,6,10,16]],['playground',[1,5,15,35,65,84]],['bus',[.6,2.7,5,9]]]){
  const a=radioEmitter(map);
  let last=1;
  for(const d of steps){
   const s=map==='bus'?position(map,a.x+d,-13):position(map,a.x,a.z+d);
   const v=hear(s);
   clear(v);down(last,v.gain);last=v.gain;
   const turned={...s,player:{...s.player,yaw:Math.PI,pitch:-.9},smokes:[{...a,radius:100}],students:[a]};
   assert.deepEqual(hear(turned),v);
  }
 }
 const a=radioEmitter('playground');
 assert.ok(a.y>radioAnchor('playground').y+3);
 const standing=position('playground',a.x+1,a.z);
 down(hear(standing).gain,hear({...standing,player:{...standing.player,crouched:true}}).gain);
});

test('acoustics: the actual mount stays clear on every floor, including under the changing room ceiling',()=>{
 for(const map of CAMPUS_MAPS){
  const seats=createSeatLayout(73,null,map);
  for(let radioCorner=0;radioCorner<4;radioCorner++){
   const a=radioAnchor(map,radioCorner),p={x:a.x+Math.sin(a.yaw)*1.05,z:a.z+Math.cos(a.yaw)*1.05};
   clear(hear({map,player:p,seats,radioCorner}));
  }
 }
 const s=position('classroom',-5,-8);
 down(hear(s).gain,hear({...s,radioCorner:3}).gain);
 assert.deepEqual(hear(s),hear({...s,map:'classroom3'}));
});

test('acoustics: solid walls muffle at equal range even with both doors open, indoors and on the field',()=>{
 for(const map of ['playground','classroom']){
  const a=radioEmitter(map);
  const inside=position(map,7.92,0);
  const radius=Math.hypot(inside.player.x-a.x,inside.player.z-a.z);
  const open=position(map,a.x,a.z+radius);
  close(actorEyePosition(inside.player,map).y,actorEyePosition(open.player,map).y);
  const v=hear(open),w=hear(inside);
  clear(v);through(w);
  assert.ok(w.gain<v.gain*.5);
 }
});

test('acoustics: both held and automatic doors affect a stationary listener during the swing',()=>{
 for(const map of ['playground','classroom','night','computer','tiered','exam','cafeteria']){
  for(const {id,center} of DOORS){
   const s=position(map,7.70,center,{radioCorner:id==='rear'?0:2,[id+'DoorClosed']:true});
   const shut=hear(s);through(shut);
   const partial=hear({...s,doorSwing:{[id]:.5}});
   const open=hear({...s,doorMotion:{[id]:{amount:1,target:0}}});
   down(open.gain,partial.gain);down(partial.gain,shut.gain);
   down(open.cutoff,partial.cutoff);down(partial.cutoff,shut.cutoff);
   assert.deepEqual(hear({...s,doorMotion:{[id]:{amount:1}},doorSwing:{[id]:0}}),shut);
  }
 }
});

test('acoustics: each dorm door follows its own pose, with extra attenuation in a second room',()=>{
 DORM_ROOMS.forEach((room,radioCorner)=>{
  const s={map:'dorm',radioCorner,dormDoors:{1:0,2:0,3:0,4:0}};
  const near={...s,player:dormPoint(room,0,-.55)};
  const shut=hear(near);through(shut);
  const open=hear({...near,dormDoors:{...s.dormDoors,[room.id]:1}});
  down(open.gain,shut.gain);down(open.cutoff,shut.cutoff);
  assert.deepEqual(hear({...near,doorSwing:{[room.id]:1}}),open);
  const far=hear({...s,player:dormPoint(DORM_ROOMS[(radioCorner+1)%4],0,5)});
  down(shut.cutoff,far.cutoff);
 });
});

test('acoustics: coach slab, real stall leaves and the hotpot screens block the three-dimensional path',()=>{
 const s=position('bus',0,-13.2);
 clear(hear(s));through(hear({...s,player:{...s.player,busDeck:1}}));
 for(const map of ['bus','toilet']){
  const seats=createSeatLayout(73,null,map);
  const {id,x,z}=map==='bus'?BUS_RESTROOM.seats[1]:seats[13];
  const v={map,seats,radioCorner:2,player:{id:0,x,z,seated:true,seatId:id}};
  through(hear(v));clear(hear({...v,toiletDoors:{[id]:1}}));through(hear(v));
 }
 const dining={map:'hotpot',seats:createSeatLayout(73,null,'hotpot')};
 through(hear({...dining,player:{x:-1,z:3}}));
 clear(hear({...dining,player:{x:-4,z:3}}));
});

function fixture(t,native=false){
 const doc=new EventTarget(),audio=new EventTarget(),nodes=[];
 let muted=false;
 Object.assign(audio,{paused:true,currentTime:0,duration:200,starts:0,play(){this.starts++;this.paused=false;},
  pause(){this.paused=true;},removeAttribute(k){delete this[k];},load(){}});
 doc.createElement=()=>audio;
 const param=()=>({value:0,targets:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},
  setTargetAtTime(v,time,tau){this.value=v;this.time=time;this.tau=tau;this.targets++;}});
 function node(kind){
  const n={kind,connections:[],frequency:param(),Q:param(),gain:param(),delayTime:param(),
   connect(target){this.connections.push(target);},disconnect(){this.connections=[];}};
  nodes.push(n);return n;
 }
 const ctx={currentTime:1,state:native?'suspended':'running',destination:{},createGain:()=>node('gain'),
  createDelay:()=>node('delay'),createBiquadFilter:()=>node('filter'),createMediaElementSource:()=>node('source')};
 const ui=createRadioUI(doc,()=>muted,()=>ctx);
 t.after(()=>ui.dispose());
 return {audio,ctx,nodes,update(s){ctx.currentTime+=.1;ui.update({status:'playing',stage:'class',sceneElapsed:14,fieldMarchAt:3,...s});},
  mute(value){muted=value;doc.dispatchEvent(new Event('campus-audio-settings'));},reset:ui.reset,
  out:()=>nodes.find(n=>n.connections.includes(ctx.destination)).gain,
  filter:()=>nodes.find(n=>n.type==='lowpass'&&n.connections.length===2).frequency};
}
const music={track:RADIO_SONGS[0].id,activation:1,startedAt:3};
test('acoustics: march and requested songs change gain and filter mid-play without changing the clock',t=>{
 const f=fixture(t);
 for(const [map,radio] of [['playground',null],['playground',music],['classroom',music]]){
  const a=radioEmitter(map),s={radio,map,network:true};
  const update=(x,z,closed=false)=>f.update({...s,player:{x,z},rearDoorClosed:closed});
  update(a.x,a.z+1);
  const count=f.audio.starts,near=f.out().value;
  assert.equal(f.audio.currentTime,11);
  update(7.70,-8);
  const open=f.out().value;down(near,open);
  assert.ok(f.filter().value>4500);
  const targets=f.out().targets;
  for(let i=0;i<20;i++)update(7.70,-8);
  assert.equal(f.out().targets,targets);
  update(7.70,-8,true);
  down(open*.5,f.out().value);assert.ok(f.filter().value<1200);
  assert.ok(f.filter().tau>.02&&f.out().tau>.02);
  update(7.70,-8);close(f.out().value,open);
  assert.equal(f.audio.starts,count);
  assert.equal(f.audio.currentTime,11);
  f.mute(true);update(7.70,-8,true);assert.equal(f.out().value,0);
  f.mute(false);assert.ok(f.filter().value<1200);down(open,f.out().value);
 }
 assert.equal(f.nodes.filter(n=>n.kind==='source').length,1);
 f.reset();assert.equal(f.out().value,0);assert.ok(f.audio.paused);
});
test('acoustics: native playback attenuates before unlock, and the new graph starts in the current room',t=>{
 const f=fixture(t,true),a=radioEmitter('playground');
 f.update(position('playground',a.x,a.z+2,{stage:'seating'}));
 const near=f.audio.volume;
 f.update(position('playground',a.x,a.z+40));down(near,f.audio.volume);
 const hidden=position('playground',7.7,-8,{rearDoorClosed:true});
 f.update(hidden);const quiet=f.audio.volume;
 assert.ok(quiet>0&&quiet<near*.25);
 f.ctx.state='running';f.update(hidden);
 close(f.out().value,quiet);assert.ok(f.filter().value<1200);
 assert.equal(f.audio.volume,1);assert.equal(f.audio.starts,1);
});
