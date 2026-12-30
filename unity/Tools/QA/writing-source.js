// Compare POV contact and off-hand visibility across boards. Keep original
// camera motion and use the layout's own legal starting place.
(async()=>{
 const {renderer,camera,THREE:T}=w;
 const draw=renderer.render.bind(renderer),world=new T.Vector3(),projected=new T.Vector3();
 let ms=performance.now()+250,drawNow=false;
 renderer.render=(...a)=>{if(drawNow)draw(...a)};
 const output={};
 for(const map of ['classroom','bus','night','playground']){
   const game=rnd({role:'teacher',map,seed:73,workshop:globalThis.clubBake?'curse':undefined});
   game.start({gathering:false});
   const b=game.board,p=game.player;
   const s=game.snapshot();
   v.setGameplay(null);v.setMap(map);await v.prepareEntry(s);v.setGameplay(s);
   await new Promise(k=>setTimeout(k,130));
   renderer.setPixelRatio(1);renderer.setSize(1280,720,false);
   const frames=[];
   Object.assign(p,{x:b.x,z:b.z,yaw:b.yaw||0,pitch:map==='playground'?.23:map==='bus'?.54:-.4,seated:false});
   // Finish the menu camera blend at the same simulation tick.
   for(let i=0;i<28;i++)w.renderFrame(ms+=1000/30);
   for(let i=0;i<6;i++){v.setGameplay(game.step(1/30));w.renderFrame(ms+=1000/30)}
   console.log('BAKE: entry '+map+' '+JSON.stringify(b)+' '+JSON.stringify([p.x,p.z,p.yaw,game.canWriteBoard()]));
   if(!game.setWriting(true))throw Error('Not in range '+map);
   let data;
   globalThis.presentHands=({fpChalk,fpTorch,rightPalm,firstPersonMotion})=>{
     if(!fpChalk.visible||!data.teacher.writing)throw Error('Not writing '+map+' '+data.sceneElapsed);
     fpChalk.updateWorldMatrix(true,false);w.teacherRoot.updateWorldMatrix(true,true);
     const pos=fpChalk.localToWorld(world.set(0,.5,0)).toArray();
     const screen=projected.copy(world).project(camera).toArray();
     const axis=world.setFromMatrixColumn(fpChalk.matrixWorld,1).normalize().toArray();
     const tc=w.teacherRoot.getObjectByName('teacher-writing-chalk');
     frames.push({t:data.sceneElapsed,progress:data.teacher.writeProgress,yaw:p.yaw,floor:w.teacherRoot.position.y,body:firstPersonMotion.bodyYaw,
       pos,screen,axis,torch:fpTorch.visible,palm:rightPalm.getWorldPosition(world).toArray(),eye:camera.position.toArray(),
       actor:tc?.visible?tc.localToWorld(world.set(0,.055,0)).toArray():null});
   };
   for(let i=1;i<=300;i++){
     drawNow=[24,80,148,228,295].includes(i);
     data=game.step(1/30);v.setGameplay(data);w.renderFrame(ms+=1000/30);
     if(drawNow)await writePose('write-'+(data.workshop?'club-':'')+map+'-'+i+'.png',renderer.domElement.toDataURL('image/png').split(',')[1]);
   }
   globalThis.presentHands=null;drawNow=false;
   console.log('BAKE: written '+map+' '+frames.length+' times '+frames[0].t+' .. '+frames.at(-1).t+' world '+frames.filter(f=>!!f.actor).length+' '+frames[40].pos);
   console.log('BAKE: lesson '+map+' '+data.teacher.boardLesson);
   output[map]={frames,plane:w.boardSurface(map),board:b};
 }
 await writePose((globalThis.clubBake?'club-':'')+'writing.json',btoa(JSON.stringify(output)));
})()
