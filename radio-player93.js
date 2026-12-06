import {radioAvailable,radioSong,setRadioClock} from './campus-radio93.js?v=campus-261&rev=261';
const fieldMarch={id:'field-march'};
export function createRadioUI(doc,muted){
 const audio=doc.createElement('audio');audio.preload='none';audio.loop=true;audio.volume=.38;
 let key='',song=null,age=0,active=false,pending=false,blocked=false,epoch=0;
 function select(track){
  audio.pause();pending=blocked=false;
  const src=new URL('./assets/audio/'+track.id+'.m4a',import.meta.url);
  src.searchParams.set('audio',track.id===fieldMarch.id?'165':'155');
  audio.volume=.38*(track.gain??1);
  audio.src=src.href;play();
 }
 function play(){
  if(!song||muted()||!active){if(!audio.paused)audio.pause();return;}
  const duration=audio.duration;
  if(Number.isFinite(duration)&&duration>0&&Math.abs(age%duration-audio.currentTime)>.75)audio.currentTime=age%duration;
  if(!audio.paused||blocked||pending)return;
  pending=true;const run=epoch;
  Promise.resolve(audio.play()).catch(()=>{if(epoch===run)blocked=true;}).finally(()=>{if(epoch===run)pending=false;});
 }
 function retry(){blocked=false;play();}
 function reset(){setRadioClock(null);epoch++;song=null;key='';active=pending=blocked=false;audio.pause();audio.removeAttribute('src');audio.load();}
 doc.addEventListener('pointerdown',retry);doc.addEventListener('keydown',retry);doc.addEventListener('campus-audio-settings',retry);audio.addEventListener('loadedmetadata',play);
 return {update(s){
  const live=s?.status==='playing'&&radioAvailable(s.map,s.stage);
  const r=live?s.radio:null;
  const next=r?radioSong(r.track):live&&s.map==='playground'?fieldMarch:null;
  if(!next){if(song)reset();return;}
  const id=next.id+'-'+(r?.activation||0);
  const startedAt=r?.startedAt??s.fieldMarchAt??0;
  age=Math.max(0,s.sceneElapsed-startedAt);active=!s.paused||!!s.network;
  if(key!==id){epoch++;key=id;song=next;select(song);setRadioClock(audio,song.id,startedAt);}else play();
 },reset,dispose(){doc.removeEventListener('pointerdown',retry);doc.removeEventListener('keydown',retry);doc.removeEventListener('campus-audio-settings',retry);audio.removeEventListener('loadedmetadata',play);reset();}};
}
