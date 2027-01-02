import {createRadioAcoustics} from './radio-acoustics453.js?v=campus-453&rev=464';
import {radioAvailable,radioSong,setRadioClock} from './campus-radio93.js?v=campus-337&rev=464';
const fieldMarch={id:'field-march'};
const radioLevel=.25,marchLevel=.23;
// The horn's passband takes more energy out of bass-heavy tracks. These
// small dB trims apply *after* the catalogue gains, only on the filtered path.
const hornTrim={
 'track-window':-1.4,'track-die-for-you':.8,'track-one-shot':.7,
 'track-champions-2026':1.5,'track-paodao':1.25,'track-tears-dj':.7,
 'track-toxic-beat':2.5,'track-mouse-assault':2.65,'track-canal-king':-.6,
 'track-520am-sifeng':2.4,'track-level-run':3
};
const levelFor=track=>(track.id===fieldMarch.id?marchLevel:radioLevel)*(track.gain??1);

// One mono speaker for the entire session. Reuse the game's unlocked context
// but keep the music out of the effects limiter and the voice chat chain.
function connectSpeaker(ctx,audio){
 const nodes=[];
 const own=node=>{nodes.push(node);return node;};
 const disconnect=()=>{for(const node of nodes)node.disconnect();};
 function filter(type,hz,q){
  const node=own(ctx.createBiquadFilter());
  node.type=type;node.frequency.value=hz;node.Q.value=q;
  return node;
 }
 try{
  const bass=filter('highpass',185,-1.94);
  bass.channelCount=1;bass.channelCountMode='explicit';
  const voice=filter('peaking',1450,.92);voice.gain.value=1.8;
  const treble=filter('lowpass',5200,-2.38);
  const level=own(ctx.createGain());level.gain.value=0;
  bass.connect(voice);voice.connect(treble);treble.connect(level);
  // One soft, darker wall reflection. No feedback or extra playback clock.
  const reflection=own(ctx.createDelay(.1)),send=own(ctx.createGain());
  const wall=filter('lowpass',3000,-4);
  reflection.delayTime.value=.042;
  treble.connect(reflection);reflection.connect(wall);wall.connect(send);send.connect(level);
  level.connect(ctx.destination);
  // Bind the media element last so unsupported browsers retain native playback.
  own(ctx.createMediaElementSource(audio)).connect(bass);
  audio.volume=1;
  let playing=null,volume=0,previous=null;
  return {
   set(track,field,mix){
    if(playing===track&&previous===mix)return;
    const time=ctx.currentTime;
    if(playing!==track){
     playing=track;previous=null;
     level.gain.cancelScheduledValues(time);
     level.gain.setValueAtTime(0,time);
     if(!track)return;
     volume=levelFor(track)*10**((hornTrim[track.id]??0)/20);
     send.gain.value=field ? .085 : .055;
     treble.frequency.cancelScheduledValues(time);
     treble.frequency.setValueAtTime(mix.cutoff,time);
    }
    if(!track)return;
    // The filter is upstream of both the direct and reflected paths.
    // Moving only changes their targets. Never retrigger a track or its attack.
    if(previous&&previous.cutoff!==mix.cutoff)treble.frequency.setTargetAtTime(mix.cutoff,time,.065);
    if(previous?.gain!==mix.gain)level.gain.setTargetAtTime(volume*mix.gain,time,previous ? .065 : .014);
    previous=mix;
   },
   disconnect
  };
 }catch{
  disconnect();
  return null;
 }
}
export function createRadioUI(doc,muted,radioContext){
 const audio=doc.createElement('audio');audio.preload='none';audio.loop=true;audio.volume=radioLevel;
 const acoustics=createRadioAcoustics();
 let speaker=null,tried=false,field=false,mix;
 let key='',song=null,age=0,active=false,pending=false,blocked=false,epoch=0;
 function select(track){
  speaker?.set(null);audio.pause();pending=blocked=false;
  const src=new URL('./assets/audio/'+track.id+'.m4a',import.meta.url);
  src.searchParams.set('audio',track.id===fieldMarch.id?'165':'155');
  audio.src=src.href;play();
 }
 function play(){
  if(!song||muted()||!active){
   speaker?.set(null);
   // A pause can reject a pending play(). Ignore that stale rejection
   // when the player resumes or unmutes without another input.
   if(pending){epoch++;pending=false;}
   if(!audio.paused)audio.pause();
   return;
  }
  if(!tried&&radioContext){
   const ctx=radioContext();
   if(ctx?.state==='running'){
    tried=true;speaker=connectSpeaker(ctx,audio);
   }
  }
  if(speaker)speaker.set(song,field,mix);
  else{
   const volume=levelFor(song)*mix.gain;
   if(audio.volume!==volume)audio.volume=volume;
  }
  const duration=audio.duration;
  if(Number.isFinite(duration)&&duration>0&&Math.abs(age%duration-audio.currentTime)>.75)audio.currentTime=age%duration;
  if(!audio.paused||blocked||pending)return;
  pending=true;const run=epoch;
  Promise.resolve(audio.play()).catch(()=>{if(epoch===run)blocked=true;}).finally(()=>{if(epoch===run)pending=false;});
 }
 function retry(){blocked=false;play();}
 function reset(){speaker?.set(null);setRadioClock(null);epoch++;song=null;key='';active=pending=blocked=false;audio.pause();audio.removeAttribute('src');audio.load();}
 doc.addEventListener('pointerdown',retry);doc.addEventListener('keydown',retry);doc.addEventListener('campus-audio-settings',retry);audio.addEventListener('loadedmetadata',play);
 return {update(s){
  const live=s?.status==='playing'&&radioAvailable(s.map,s.stage);
  const r=live?s.radio:null;
  field=live&&s.map==='playground';
  const next=r?radioSong(r.track):field?fieldMarch:null;
  if(!next){if(song)reset();return;}
  mix=acoustics(s);
  const id=next.id+'-'+(r?.activation||0);
  const startedAt=r?.startedAt??s.fieldMarchAt??0;
  age=Math.max(0,s.sceneElapsed-startedAt);active=!s.paused||!!s.network;
  if(key!==id){epoch++;key=id;song=next;select(song);setRadioClock(audio,song.id,startedAt);}else play();
 },reset,dispose(){doc.removeEventListener('pointerdown',retry);doc.removeEventListener('keydown',retry);doc.removeEventListener('campus-audio-settings',retry);audio.removeEventListener('loadedmetadata',play);reset();speaker?.disconnect();speaker=null;}};
}
