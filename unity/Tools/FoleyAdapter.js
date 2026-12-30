// Shares Unity's AudioContext and sample rate. No additional context and no
// automatic playback on page load. Each bite is owned by a single button hold.
let audio=null,volume=.3025;
function attach(context){
 if(!context||context.state==='closed')return;
 if(audio?.context===context)return;
 const fx=context.createGain();
 fx.gain.value=volume;fx.connect(context.destination);
 audio={context,fx,muted:volume<=0};
 warmCampusFoley(audio);
}
function restart(){
 if(audio&&audio.context.state!=='running')audio.context.resume().catch(()=>{});
}
document.addEventListener('pointerdown',restart,true);
document.addEventListener('keydown',restart,true);
document.addEventListener('touchend',restart,true);
globalThis.CampusFoley={
 attach,
 volume(value){
  volume=value;
  if(!audio)return;
  audio.fx.gain.value=value;audio.muted=value<=0;
 },
 effect(id,gain){if(audio&&!audio.muted)playCampusFoley(audio,id,gain);},
 bite(hold,t,complete){
  if(!audio)return 0;
  if(complete)finishEatingFoley(audio);
  const state=contextState(audio.context),previous=state.eating;
  syncEatingFoley(audio,t,!!hold);
  if(!state.eating?.source)return 0;
  return previous===state.eating?1:2;
 },
 clear(){
  if(!audio)return;
  syncEatingFoley(audio,null,false);
  const context=audio.context,state=contextState(context);
  // A late callback for a previous round cannot play through the next bus.
  audio.muted=true;
  const old=audio.fx;
  old.gain.setTargetAtTime(0,context.currentTime,.003);
  setTimeout(()=>old.disconnect(),28);
  state.counts.clear();state.last.clear();
  audio=null;
  attach(context);
 }
};
