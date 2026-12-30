// First-person sampling is done during the last render pass. Seat/desk
// alignment is temporary in the source scene, so sampling before it gives
// the wrong contact points on pens, meals and open drawers.
(async()=>{
 await load('classroom',73);await prepareDishes();
 const {camera,renderer,firstPersonView,THREE:T}=w;
 const {FOOD_ITEM_KINDS:edible,THROWABLE_ITEM_KINDS:thrown,DESK_ITEM_KINDS:items}=await import('/game-actors.js');
 const {outlet}=await import('/snack-crumbs314.js');
 const review=!!globalThis.palmReview,render=renderer.render.bind(renderer);
 let draw=false;
 renderer.render=(...args)=>{if(draw)render(...args);};
 if(review){renderer.setPixelRatio(1);renderer.setSize(1280,720,false);}
 let elapsed=2,ms=performance.now()+70;
 const dt=1/30;
 const club=!!globalThis.clubBake;
 const active=globalThis.sampleCast||['student','teacher'];
 for(const role of active){
  const adult=role==='teacher';
  const capture=captureRig((club?'club-':'')+role+'View',true);
  const jobs=[];
  const add=(key,n,extra={})=>jobs.push({key,n,...extra});
  add('idle',31);add('walk',65,{speed:1.59});add('run',46,{speed:3.35});
  add('low',20,{low:true});add('crawl',51,{speed:.78,low:true});
  add('stunned',25);add('sit',24,{seated:true,office:adult});
  add('office',26,{seated:true,office:true});add('officePc',28,{seated:true,office:true,typing:true});
  if(adult){
    add('board',73);add('carry',48);add('carryWalk',60,{speed:1.59});
    for(const key of ['throw','eraser'])add(key,20,{loop:false});
    add('torch',33,{map:'night'});add('torchWalk',57,{map:'night',speed:1.59});
    add('torchThrow',20,{map:'night',loop:false});add('torchEraser',20,{map:'night',loop:false});
    add('torchBoard',73,{map:'night'});
  }else{
    add('carried',49);add('drawer',14,{seated:true,drawer:true});add('open',14,{seated:true,drawer:true,loop:false});
    add('write',60,{seated:true,held:'pen',using:true});add('twirl',49,{seated:true,held:'pen',using:true});
    add('read',28,{seated:true});add('turnPage',13,{seated:true,loop:false});
    add('bubble',32);add('release',12,{held:'flash',loop:false});
    for(const item of items){
      for(const seated of [false,true]){
       add((seated?'seat-':'hold-')+item,3,{seated,held:item});
       if(!seated){
        add('walk-'+item,35,{speed:1.59,held:item});
        add('low-'+item,3,{low:true,held:item});
        add('crawl-'+item,32,{low:true,speed:.78,held:item});
        if(edible.includes(item))add('lowuse-'+item,28,{low:true,held:item,using:true});
       }
       if(item!=='pen'&&!['hotpotPlate','foodWaste'].includes(item)){
        add((seated?'eat-':'use-')+item,thrown.includes(item)?14:28,{seated,held:item,using:true,loop:!thrown.includes(item)});
       }
       if(seated)add('tray-'+item,3,{seated,held:item,drawer:true});
      }
    }
    if(club)for(const j of [...jobs])if(j.held==='drink'){
      for(const held of ['energySmall','energyMedium','energyLarge'])jobs.push({...j,held,key:j.key.replace('drink',held),loop:!j.using&&j.loop!==false});
    }
    for(const j of [...jobs])if(j.held?.startsWith('hotpot')||j.held==='foodWaste'){
     for(const dish of (j.held==='foodWaste'?wasteKinds:dishNames))jobs.push({...j,dish,key:j.key+':'+dish});
    }
    add('coach',16,{map:'bus',seated:true});
    add('toilet',17,{map:'toilet',seated:true});add('plunger',10,{map:'toilet',held:'plunger'});
    add('plunge',31,{map:'toilet',held:'plunger',using:true});
    add('bed',20,{map:'dorm',seated:true});
    add('lab',15,{map:'computer',seated:true});
    add('keys',42,{map:'computer',seated:true,typing:true});
    add('broom',19,{map:'cleanup'});add('sweep',37,{map:'cleanup'});
    add('paper',37,{map:'exam',seated:true,held:'pen',using:true});add('card',22,{map:'exam',seated:true});
  }
  let room=null,s,base,baseT,baseD,baseExam,actor,baseActor,p,t;
  let sample=false,current;
  const checks=[],prefix='palm-'+(club?'club-':'')+role;
  let point;
  const anchor=new T.Matrix4(),pos=new T.Vector3();
  globalThis.presentHands=({fpChalk,rightPalm,viewHands,player,seatedHandsInWorld,firstPersonMotion,mapActivityView})=>{
   if(!sample)return;
   const h=firstPersonView.anchor;
   h.updateWorldMatrix(true,true);
   // Horizontal body coordinates retain free head pitch and restrained yaw.
   anchor.makeRotationY(firstPersonMotion.bodyYaw+Math.PI);
   anchor.setPosition(camera.position);
   if(draw)point={body:firstPersonMotion.bodyYaw};
   current.world=!!seatedHandsInWorld;
   let item=viewHands.getProp(s.selected);
   const signals={};
   // Preserve the view uniforms in local metres. The character's hand and
   // props do not necessarily have the same scale after desk alignment.
   const poseRoot=anchor.clone().invert();
   h.traverseVisible(part=>{
     if(!part.isSkinnedMesh||!['LeftPalmAndForearm','RightPalmAndForearm'].includes(part.name))return;
     signals[part.name.startsWith('Left')?'LeftBasis':'RightBasis']=new T.Matrix4().multiplyMatrices(poseRoot,part.matrixWorld).toArray();
   });
   const grip=({smoke:[.043,.079,.043,1],flash:[.045,.085,.045,1],drink:[.033,.053,.033,1],burger:[.059,.034,.059,1],lunch:[.106,.025,.076,0]})[s.selected];
   if(!adult&&grip&&item?.visible){
      signals.Grip=grip;
      signals.ToGrip=item.matrixWorld.clone().invert().multiply(anchor).toArray();
   }
   if(current.synchronized&&adult){
      const chalk=w.teacherRoot.getObjectByName('teacher-writing-chalk');
      if(!chalk?.visible||!fpChalk.visible)throw Error('Missing chalk while writing');
      rightPalm.traverseVisible(o=>{if(o.isMesh)o.userData.chalkGrip=true;});
      // Store both endpoints before projecting to the player's live eye.
      signals.Nib=fpChalk.localToWorld(pos.set(0,.5,0)).applyMatrix4(anchor.clone().invert()).toArray();
      const root=new T.Matrix4().makeRotationY(w.teacherRoot.rotation.y).setPosition(w.teacherRoot.position);
      signals.ChalkTarget=chalk.localToWorld(pos.set(0,.055,0)).applyMatrix4(root.invert()).toArray();
   }
   if(item?.visible){
     const tip=outlet(item,s.selected);
     if(tip)signals.Bite=item.localToWorld(pos.copy(tip)).applyMatrix4(new T.Matrix4().copy(anchor).invert()).toArray();
   }
   capture.frame(h,anchor,[],{tips:signals});
  };
  for(const job of jobs){
    const {key,n,held=null,map='classroom',seated=false,office=false,typing=false,using=false,speed=0,low=false,drawer=false,loop=true}=job;
    const chosen=!globalThis.sampleClips||sampleClips.includes(key);
    if(!chosen&&!review)continue;
    if(room!==map){
      room=map;v.setGameplay(null);
      const round=rnd({map,role,seed:73,workshop:club?'curse':undefined});round.start({gathering:false});s=round.snapshot();
      p=s.player;t=s.teacher;
      actor=s.students.find(a=>a.id===p.id);
      for(const a of s.students)if(a!==actor)a.visible=false;
      base={...p};baseT={...t};baseD={...s.drawer};baseActor={...actor};baseExam=s.exam&&{...s.exam};
      v.setMap(map);v.setGameplay(s);
    }
    const seat=(map==='bus'?s.seats.find(s=>s.surface==='bus-seat'):s.seats[base.seatId])||s.seats[0]||{x:0,z:0,yaw:0,id:0};
    const board=key==='board'||key==='torchBoard',captureStudent=adult&&key.startsWith('carry');
    const throwing=['throw','eraser','torchThrow','torchEraser'].includes(key);
    const writing=key==='write'||key==='paper',twirl=key==='twirl';
    const yaw=board?Math.PI:seated?seat.yaw||0:0;
    const x=board?-.7:seated?seat.x:-1,z=board?-8.65:seated?seat.z:0;
    const grabbed=key==='carried'||key==='stunned';
    Object.assign(t,baseT,{x:adult?x:1,z:adult?z:-8.65,yaw:adult?yaw:Math.PI,phase:board?'board':'watching',writing:board,intent:board?'write':'watch',seated,markingBoard:false,writeProgress:0,visible:false,variant:'male',carriedId:captureStudent?0:null,attackAge:999,attackKind:null});
    if(captureStudent)Object.assign(s.students[0],{visible:true,x:x+.3,z:z+.49,caught:true,captivity:'carried',seated:false,seatId:null,yaw:Math.PI});
    else if(adult)s.students[0].visible=false;
    Object.assign(p,base,{seatId:seated?seat.id:null,x,z,yaw,pitch:board?.08:drawer?1.18:review?1.22:.74,seatYaw:yaw,seated,crouched:low,sprinting:speed>2.4,officeChair:office,
      caught:grabbed,captivity:grabbed?key:'free',stunLeft:key==='stunned'?1:0,computerActive:typing,drawerOpen:drawer,
      penTwirling:twirl,penWriting:writing,penTaken:held==='pen',carrying:!!held,heldAction:held,heldDish:job.dish,character:'boy',onBed:key==='bed',lying:false,
      holding:using,eating:using&&edible.includes(held),bubble:key==='bubble'?{kind:'pink',blowing:true,progress:.5}:{...base.bubble},
      bookRaised:key==='read',broomPose:null,mapActivity:null,itemThrowAge:999});
    if(actor)Object.assign(actor,baseActor,p,{visible:true,mood:writing?'writing':twirl?'pen-twirling':typing?'computer':p.bookRaised?'reading':held||'resting'});
    s.holding=using;s.actionProgress=0;s.selected=held||'snack';s.throwAge=999;
    Object.assign(s.drawer,baseD,{open:drawer,drawnSlot:held?0:null,selectedSlot:0,slots:[{id:0,action:s.selected,dish:job.dish,readyIn:0},{id:1,action:'gum',readyIn:0},{id:2,action:'drink',readyIn:0}]});
    if(held)s.drawer.source=s.drawer.slots[0];
    if(baseExam)s.exam={...baseExam,card:0,mode:key,using:writing};
    const book=s.books?.find(b=>b.id===seat.id);
    if(book)book.amount=key==='read'?1:0;
    const step=board?1/50:dt;
    capture.start(key,1/step,speed,loop,board?{world:false,synchronized:true}:{world:false});
    current=capture.clips[capture.clips.length-1];
    const warm=n===3?16:24,resume=elapsed+(warm+63)*dt;
    if(board)elapsed=-(warm+1)*step;
    for(let j=-warm;j<n;j++){
      const a=Math.max(0,j)*dt;
      p.x=x+speed*Math.sin(yaw)*j*dt;p.z=z+speed*Math.cos(yaw)*j*dt;
      if(adult){t.x=p.x;t.z=p.z;}
      if(captureStudent){s.students[0].x=t.x+.3;s.students[0].z=t.z+.49;}
      if(throwing){s.throwAge=t.attackAge=j<0?999:a;t.attackKind=key.toLowerCase().includes('eraser')?'eraser':'chalk';}
      if(board)t.writeProgress=0;
      if(key==='turnPage'&&book)book.amount=Math.min(1,a*3.5);
      if(key==='open'){s.drawer.open=j>=0;p.drawerOpen=j>=0;}
      if(key==='release'){p.itemThrowAge=j<0?999:a;s.holding=j<0;s.drawer.drawnSlot=j<0?0:null;}
      if(held?.startsWith('energy'))s.actionProgress=using?Math.min(.99,a/.9):0;
      if(thrown.includes(held)&&using)s.actionProgress=Math.min(1,a/.4);
      else if(using)s.actionProgress=.22+Math.max(j,0)/n*.60;
      if(key==='plunge')p.mapActivity={kind:'plunge',id:0,age:a,bowl:{x:p.x,z:p.z+.43},bodyYaw:yaw};
      if(key==='broom'||key==='sweep')p.broomPose={kind:'broom',x:p.x,z:p.z,age:a,bodyYaw:yaw,target:key==='sweep'?{x:p.x,z:p.z+.84}:null};
      if(actor)Object.assign(actor,{x:p.x,z:p.z,holding:p.holding,drawerOpen:p.drawerOpen,itemThrowAge:p.itemThrowAge,mapActivity:p.mapActivity,broomPose:p.broomPose});
      elapsed+=step;ms+=step*1000;s.sceneElapsed=s.elapsed=elapsed;s.suspicion=0;
      draw=review&&chosen&&(speed>0?[1,6,12]:[0,Math.floor(n*.44),Math.floor(n*.72)]).includes(j);
      v.setGameplay(s);sample=j>=0;w.renderFrame(ms);sample=false;
      if(draw){
        const up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);
        const front=camera.getWorldDirection(new T.Vector3());
        checks.push({...point,clip:key,j,time:a,eating:!!p.eating,books:s.books.map(b=>b.amount),fov:camera.fov,eye:camera.position.toArray(),up:up.toArray(),front:front.toArray(),held,using,speed});
        await writePose(prefix+'-'+key+'-'+j+'.png',renderer.domElement.toDataURL('image/png').split(',')[1]);
        draw=false;
      }
    }
    if(board)elapsed=resume;
    if(current.n!==n)throw Error('Missing '+key+': '+current.n+'/'+n);
    if(capture.clips.length%20===0)console.log('BAKE: '+role+' view '+key+' '+capture.nodes.length);
  }
  if(review)await writePose(prefix+'.json',btoa(JSON.stringify({checks})));
  else await capture.save();
 }
})()
