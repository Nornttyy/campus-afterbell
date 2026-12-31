// Original, trimmed mono effects. Offsets are seconds within one 24 kHz
// recording. Decode on demand and share across rounds on the same context.
import {isVial} from './supply-list439.js?v=campus-439&rev=439';

export const CLIPS=Object.freeze({
  bell:[0,.914],snap:[.958,.312],release:[1.314,.316],dart:[1.674,.350],
  hit:[2.068,.330],switch:[2.442,.322],paper:[2.808,.458],vial:[3.310,.558],
  ping:[3.912,.465],crisp:[4.421,.834],propeller:[5.299,1.860],
  soft:[7.203,.688],fruit:[7.935,.591],packet:[8.570,.603]
});
const recorded=new WeakMap();
const bites=new Map([
  ['fries','crisp'],['drumstick','crisp'],['friedChicken','crisp'],
  ['coconutPowder','packet'],['dragonFruit','fruit'],['steamedBun','soft'],['cakeSlice','soft']
]);
const biteVolume={crisp:.73,fruit:.82,soft:.35,packet:.66,vial:.4};
const near=(a,b)=>Number.isFinite(a?.x)&&Number.isFinite(a?.z)?Math.hypot(a.x-b.x,a.z-b.z):0;
const attenuation=d=>Math.max(0,1-d/10)**1.6;
function asset(context){
  let result=recorded.get(context);
  if(result)return result;
  result={buffer:null};
  recorded.set(context,result);
  result.ready=fetch(new URL('./assets/audio/supplies439.wav',import.meta.url))
    .then(response=>response.ok?response.arrayBuffer():null)
    .then(data=>data?context.decodeAudioData(data):null)
    .then(buffer=>(result.buffer=buffer)).catch(()=>null);
  return result;
}
export function createSupplySound(audio){
  let ctx=null,clips=null,motor=null,using=null,tick=-1,bite=null,revision=0;
  const voices=new Set(),last=new Map();
  function warm(){
    const c=audio?.context;
    if(!c?.decodeAudioData||!audio?.fx||c.state==='closed'||typeof fetch!=='function')return null;
    if(c!==ctx){stop();ctx=c;clips=asset(c);}
    return clips;
  }
  function play(name,volume,{loop=false,rate=1}={}){
    if(!clips?.buffer||!ctx||ctx.state!=='running'||audio.muted||volume<=0||voices.size>=15)return null;
    const now=ctx.currentTime,prev=last.get(name);
    if(!loop&&prev!=null&&now-prev<.032)return null;
    const [offset,length]=CLIPS[name],source=ctx.createBufferSource(),gain=ctx.createGain();
    const voice={source,gain,off:false};
    last.set(name,now);voices.add(voice);
    source.buffer=clips.buffer;
    source.playbackRate.value=rate;
    if(loop){source.loop=true;source.loopStart=offset;source.loopEnd=offset+length;}
    gain.gain.value=loop?0:volume;
    if(loop)gain.gain.setTargetAtTime(volume,now,.052);
    source.connect(gain);gain.connect(audio.fx);
    source.onended=()=>{voice.off=true;source.disconnect();gain.disconnect();voices.delete(voice);};
    if(loop)source.start(now,offset);
    else source.start(now,offset,length);
    return voice;
  }
  function fade(voice,seconds=.015){
    if(!voice||voice.off)return;
    voice.off=true;
    const time=ctx.currentTime;
    voice.gain.gain.setTargetAtTime(0,time,seconds/4);
    voice.source.stop(time+seconds);
  }
  function interrupt(){
    fade(bite);bite=null;using=null;tick=-1;
  }
  function stop(){
    revision++;interrupt();motor=null;last.clear();
    for(const v of voices)fade(v);
  }
  function event(e,p){
    if(!p||e.recipientId!=null&&e.recipientId!==p.id)return;
    const local=e.studentId===p.id;
    let cue,gain=local?.78:attenuation(near(e,p))*.59;
    switch(e.type){
      case 'clamp-on':cue='snap';break;
      case 'clamp-off':cue='release';break;
      case 'dart-shot':cue='dart';break;
      case 'dart-hit':cue='hit';break;
      case 'dorm-switch':
      case 'drone-launched':cue='switch';break;
      case 'drone-landed':if(!local)return;cue='release';break;
      case 'false-bell':
        // Use the regular end-of-class cue. Do not send a stage event or
        // stop movement. The short original chime is a fallback for tests.
        if(audio?.muted)return;
        if(audio?.effect){audio.effect('school-bell-out');return;}
        cue='bell';gain=.9;break;
      case 'radar-on':cue='ping';gain=.28;break;
      case 'complete':
        if(!local)return;
        if(e.action==='examKey')cue='paper';
        else if(isVial(e.action)){cue='switch';gain=.45;}
        else return;
        break;
      default:return;
    }
    if(!gain||!warm()||audio.muted||ctx.state!=='running')return;
    if(clips.buffer){play(cue,gain);return;}
    // Stale events must not fire after leaving, or a second later on
    // a slow phone. A short delay for the very first decode is OK.
    const start=ctx.currentTime,session=revision;
    clips.ready.then(()=>{if(session===revision&&ctx.currentTime-start<.18)play(cue,gain);});
  }
  function update(state,holding){
    if(!state||state.status!=='playing'||state.paused||audio?.muted||!audio?.context){
      if(voices.size||using||motor)stop();
      return;
    }
    const kind=state.selected,liquid=isVial(kind),sound=liquid?'vial':bites.get(kind);
    const active=holding&&(state.player.eating&&sound||kind==='drone'||kind==='examKey');
    if(!active&&using)interrupt();
    if(!active&&!state.flights?.length&&!motor)return;
    if(!warm()?.buffer||ctx.state!=='running')return;
    if(active){
      if(using!==kind){interrupt();using=kind;}
      const phase=state.actionProgress||0;
      const step=sound?(phase<.07?-1:phase<.56?0:1):0;
      if(step!==tick&&step>=0){
        fade(bite);
        const name=sound||(kind==='drone'?'switch':'paper');
        const rate=liquid?(step?.95:1.04):name==='crisp'?(step?1.32:1.17):step?1.10:1;
        bite=play(name,biteVolume[name]??.49,{rate});
      }
      tick=step;
    }
    // One moving sound bed, using the closest rotor. The pilot hears the
    // vehicle from the chase camera, not from the abandoned student.
    let volume=state.flight?.id!=null?.22:0;
    if(!volume)for(const d of state.flights||[])volume=Math.max(volume,.26*attenuation(near(d,state.player)));
    if(volume<.002){fade(motor,.13);motor=null;return;}
    if(!motor||motor.off)motor=play('propeller',volume,{loop:true});
    if(!motor)return;
    const v=state.flight?.moving?1.05:.95;
    if(motor.rate!==v){motor.rate=v;motor.source.playbackRate.setTargetAtTime(v,ctx.currentTime,.08);}
    if(Math.abs((motor.level??0)-volume)>.004){
      motor.level=volume;motor.gain.gain.setTargetAtTime(volume,ctx.currentTime,.07);
    }
  }
  return {warm,stop,interrupt,event,update,customBite:kind=>!!clips?.buffer&&(isVial(kind)||bites.has(kind))};
}
