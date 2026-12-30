(async()=>{
 const {camera,renderer,scene,THREE:T}=w;
 const results={},continuous=!!globalThis.fullPoseTest;
 renderer.setSize(1280,720,false);
 const draw=renderer.render.bind(renderer);let saved=false;
 renderer.render=(...args)=>{if(saved)draw(...args);};
 let ms=performance.now()+300;
 function sample(obj,variant,record){
    const world=(p)=>p.getWorldPosition(new T.Vector3()).toArray();
    let marks={};obj.traverseVisible(c=>{
      if(!c.isSkinnedMesh)return;
      for(const b of c.skeleton.bones)for(const key of ['LeftFoot','RightFoot','LeftHand','RightHand','Head','Neck','Spine'])if(b.name.endsWith(key))marks[key]=world(b);
    });
    let gait;
    obj.traverseVisible(node=>{
      const motion=node.userData.campusGait;
      if(motion)gait={time:motion.action.time,rate:motion.rate,seed:motion.seed,clock:record?.lastUpdate};
    });
    return {variant,origin:world(obj),heading:obj.rotation.y,mood:record?.currentMood||'',marks,gait};
 }
 for(const map of ['night','classroom','dorm','bus','hotpot','toilet','computer','playground','exam','cafeteria','cleanup','tiered']){
   const round=rnd({map,role:'student',seed:73,character:'boy'});round.start({gathering:false});
   let s=round.snapshot();if(!continuous)for(let f=0;f<4;f++)s=round.step(1/60);
   v.setGameplay(null);v.setMap(map);await v.prepareEntry(s);v.setGameplay(s);
   await new Promise(r=>setTimeout(r,140));
   if(continuous){
     w.renderFrame(ms+=1000/60);
     for(let f=0;f<4;f++){
       s=round.step(1/60);v.setGameplay(s);w.renderFrame(ms+=1000/60);
     }
   }
   for(let i=0;i<45;i++){
     ms+=1000/30;s=round.step(1/30);saved=i===44;v.setGameplay(s);w.renderFrame(ms);
   }
   if(!continuous)await writePose('sim51-'+map+'.png',renderer.domElement.toDataURL('image/png').split(',')[1]);saved=false;
   scene.updateMatrixWorld(true);
   const entry=results[map]={};
   for(const pupil of w.pupilRecords)if(pupil.group.visible&&pupil.actor&&pupil.group.children.length)
      entry[pupil.seat.id]=sample(pupil.group,pupil.variant,pupil);
   if(w.teacherRoot.visible)entry[-1]=sample(w.teacherRoot,'teacher');
   console.log('BAKE: '+map+' '+Object.keys(entry).length);
 }
 await writePose(continuous?'continuous.json':'seen51.json',btoa(JSON.stringify(results)));
})()
