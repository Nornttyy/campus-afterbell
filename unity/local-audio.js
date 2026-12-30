// Only files explicitly selected in this tab. No upload and no remote audio.
(()=>{
 const db=new Map(),speaker=new Audio();
 speaker.loop=true;speaker.preload='none';
 let track='',wanted=false,lastTime=0,attempt=0,blocked=false;
 function reset(){
  track='';wanted=blocked=false;attempt++;
  speaker.pause();speaker.removeAttribute('src');speaker.load();
 }
 function clear(){
  if(track)reset();
  for(const source of db.values())URL.revokeObjectURL(source);
  db.clear();
 }
 function seek(reset){
  if(speaker.duration>0&&Number.isFinite(speaker.duration)){
    const t=lastTime%speaker.duration;
    if(reset||Math.abs(t-speaker.currentTime)>.75)speaker.currentTime=t;
  }
 }
 function play(){
   if(!wanted||blocked||!speaker.paused||!track)return;
   const ticket=++attempt;
   blocked=true;
   speaker.play().then(()=>{if(ticket===attempt)blocked=false;},()=>{});
 }
 function gesture(){blocked=false;play();}
 document.addEventListener('pointerdown',gesture,true);
 document.addEventListener('keydown',gesture,true);
 speaker.addEventListener('loadedmetadata',()=>{seek(true);play();});
 const picker=document.createElement('input');
 picker.type='file';picker.multiple=true;picker.accept='.m4a,.aac,.mp3,.wav,.ogg,.flac';
 let known=new Set();
 picker.addEventListener('change',()=>{
  for(const file of picker.files||[]){
    const key=file.name.toLowerCase().replace(/\.(m4a|mp3|wav|ogg|aac|flac)$/,'');
    if(!known.has(key))continue;
    if(track===key)reset();
    if(db.has(key))URL.revokeObjectURL(db.get(key));
    db.set(key,URL.createObjectURL(file));
  }
  picker.value='';
 });
 globalThis.CampusLibrary={
  count:()=>db.size,
  clear,reset,
  open(keys){
    known=new Set(keys.split('|'));picker.click();
  },
  apply(id,clock,volume,run,restart){
    if(!db.has(id)){if(track)reset();return -1;}
    if(id!==track){
      reset();track=id;
      speaker.src=db.get(id);
    }
    lastTime=Math.max(0,clock);
    wanted=!!(run&&volume>0);
    speaker.volume=Math.max(0,Math.min(1,volume));
    if(!wanted){
       blocked=false;attempt++;if(!speaker.paused)speaker.pause();
    }else{seek(restart);play();}
    return speaker.currentTime;
  }
 };
 window.addEventListener('pagehide',()=>{if(track)speaker.pause();});
})();
