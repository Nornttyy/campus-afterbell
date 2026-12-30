(async()=>{
 // Warm the actual workstation and the coach before sampling the common rig.
 // Their support planes are constructed lazily and change the IK targets.
 await load('computer',73);
 const keyRow=w.variants.keyRow;
 if(!keyRow||!Number.isFinite(keyRow.reach))throw Error('No workstation anchor');
 await load('bus',73);
 const coachTeacher=r.snapshot().teacher,coachBoard=w.boardSurface('bus');
 if(!coachBoard||coachBoard.left>coachTeacher.x||coachBoard.right<coachTeacher.x)throw Error('Coach board outside writing area');
 console.log('BAKE: coach board '+JSON.stringify(coachBoard));
 console.log('BAKE: keyboard '+JSON.stringify(keyRow)+' bus '+[coachTeacher.x,coachTeacher.z,coachTeacher.yaw,coachTeacher.busDeck]);
 await load('classroom',73);await prepareDishes();
 const {camera,pupilRecords,teacherRoot,THREE:T}=w;
 const club=!!globalThis.clubBake;
 if(club){
   const workshop=rnd({map:'classroom',role:'student',seed:73,workshop:'curse'});
   workshop.start({gathering:false});globalThis.r=workshop;v.setGameplay(null);v.setGameplay(workshop.snapshot());
 }
 const s=r.snapshot(),a=s.students[0],t=s.teacher,seat=s.seats[0],rec=pupilRecords[0];
 const {outlet}=await import('/snack-crumbs314.js');
 const bar=(await import('/playground-layout70.js')).PLAYGROUND_LAYOUT.bars[0];
 const baseT={...t},baseA={...a},dt=1/30;
 let time=3;
 s.player.seated=false;
 for(const actor of s.students)actor.visible=false;
 s.suspicion=0;
 const test=globalThis.sampleCast||['boy','girl','glasses','ponytail','teacher'];
 for(const role of test){
  const adult=role==='teacher',rig=captureRig((club?'club-':'')+role);
  if(club){
   globalThis.clubPaint=adult?(await import('/workshop-teacher-face312.js')).teacherPaint():(await import('/workshop-face310.js')).workshopFace(role);
  }
  const plans=[
    ['idle',42],['walk',32,adult?2.2:1.8],['slow',32,adult?1.32:1.16],['run',32,adult?3.35:3.10],['crawl',56,.82],['low',20],
    ['jump',22,0,false],['stunned',30],['sit',36],
    ...(adult?[
      ['board',73],['bus.board',73],['carry',42],['carryWalk',32,2.2],['throw',22,0,false],['eraser',18,0,false]
    ]:[
      ['bound',42],['carried',42],['rescue',34],['write',72],['read',42],['think',26],['lab',20],['keys',256],['office',22],...(bar?[['hang',42]]:[]),['drawer',24],
      ['coach',19,0,false],['right.coach',19,0,false],['reach.coach',3,0,false],['reachRight.coach',3,0,false],['busTable',24],['toilet',24],['bed',29],['lying',32],
      ['broom',30],['sweep',36],['plunger',24],['plunge',30],['throw',24,0,false],
      ['holdWalk',32,1.8],['bubble',28],
      ...['snack','chips','drink','burger','noodles','garlic','gum','banana','phone','flash','smoke','ink','pen','hotpotPlate','hotpotBite','foodWaste','lunch','bananaPeel'].flatMap(key=>
        [['hold-'+key,3],['seat-'+key,3],...(['snack','chips','drink','burger','noodles','garlic','gum','banana','phone','hotpotBite','lunch','pen'].includes(key)?[['use-'+key,26],['eat-'+key,26]]:[])])
    ])
  ];
  if(club&&!adult)for(const key of ['energySmall','energyMedium','energyLarge'])plans.push(
     ['hold-'+key,18],['seat-'+key,18],['use-'+key,28,0,false],['eat-'+key,28,0,false]);
  for(const j of [...plans])if(/-(hotpotBite|hotpotPlate|foodWaste)$/.test(j[0])){
   for(const dish of (j[0].endsWith('foodWaste')?wasteKinds:dishNames))plans.push([j[0],j[1],j[2],j[3],dish]);
  }
  // The study solver has three supports. A normal classroom tilts the spine
  // above the hips. Other rooms use a desk support. The upper-deck seats
  // use the coach-table rail and resolve hip and heel IK independently.
  if(!adult)for(const support of ['desk','table']){
   for(const [name,len] of [['sit',36],['write',72],['read',42],['think',26],['drawer',24]]){
     plans.push([support+'.'+name,len]);
   }
  }
  for(const [track,n,speed=0,loop=true,dish]of plans){
   if(globalThis.sampleClips&&!sampleClips.includes(track))continue;
   const [support,clip]=track.includes('.')?track.split('.'):['',track];
   const coach=clip==='coach',reaching=coach&&support.startsWith('reach');
   if(coach)globalThis.capturePassenger={side:+(support==='right'||support==='reachRight'),amount:0};
   else globalThis.capturePassenger=null;
   const bench=['sit','write','read','think','keys','lab','office','drawer','coach','busTable','toilet','bed','lying'].includes(clip)||/^(seat-|eat-)/.test(clip);
   const trapped=['carried','bound','stunned'].includes(clip);
   const walking=speed>0;
   const held=clip==='holdWalk'?'snack':clip==='throw'?'flash':clip==='plunger'?'plunger':clip.includes('-')?clip.split('-')[1]:null;
   const use=/^(use-|eat-)/.test(clip);
   const carrying=adult&&clip.startsWith('carry');
   const writing=clip==='write';
   const acting={write:'writing',read:'reading',keys:'computer',lab:'computer-idle',think:'thinking',rescue:'rescuing',coach:'riding',stunned:'stunned'}[clip];
   const mood=acting||held|| (bench?'listening':walking?'walking':'resting');
   const board=clip==='board',throwing=adult&&clip==='throw';
   const room=support==='bus'?'bus':support==='table'?'bus':support==='desk'?'night':({lab:'computer',keys:'computer',coach:'bus',busTable:'bus',toilet:'toilet',bed:'dorm',lying:'dorm',broom:'cleanup',sweep:'cleanup',plunge:'toilet',hang:'playground'})[clip]||'classroom';
   let x=clip==='hang'?bar.x-.45:bench?seat.x:board?-.7:-1,z=clip==='hang'?bar.z:bench?seat.z:board?-9.25:0,yaw=clip==='hang'?Math.PI/2:bench?seat.yaw||0:board?Math.PI:0;
   if(support==='bus'){x=coachTeacher.x;z=coachTeacher.z;yaw=coachTeacher.yaw;}
   const ref=new T.Matrix4();
   Object.assign(t,baseT,{busDeck:support==='bus'?coachTeacher.busDeck:baseT.busDeck,x:adult?x:4,z:adult?z:4,visible:adult,variant:'male',appearance:'male',seated:adult&&bench,yaw,
     pitch:0,crouched:clip==='crawl'||clip==='low',sprinting:clip==='run',carriedId:carrying?0:null,castProgress:0,
     phase:board?'board':clip==='stunned'?'stunned':walking?'patrol':'watching',intent:board?'write':'watch',attackKind:null,attackAge:null,writing:board,markingBoard:false});
   Object.assign(a,baseA,{id:0,x,z,yaw,pitch:0,seatYaw:yaw,character:adult?'boy':role,visible:!adult||carrying,seated:bench&&!adult,seatId:bench?0:null,
     caught:trapped||carrying,captivity:carrying?'carried':trapped?clip:'free',sprinting:clip==='run',
     action:held||'',penWriting:writing,penTaken:writing||held==='pen',penTwirling:held==='pen'&&!bench,
     drawerOpen:clip==='drawer'||reaching,crouched:clip==='crawl'||clip==='low',carrying:!!held,heldAction:held,heldDish:dish,
     holding:use,eating:use,mood,stunLeft:clip==='stunned'?1:0,onBed:clip==='bed'||clip==='lying',
     officeChair:clip==='office',lying:clip==='lying',mapActivity:null,itemThrowAge:999,reading:clip==='read',bookRaised:clip==='read'});
   s.books[0].amount=clip==='read'?1:0;
   const old=seat.surface,oldMap=seat.map;seat.map=room;
   seat.surface=support==='table'?'bus-table':({toilet:'toilet',coach:'bus-seat',busTable:'bus-table',bed:'bed',lying:'bed'})[clip]||old;
   // Use all 15 stroke keys including the return to the left margin.
   // 72 samples at 32 Hz form an exact 2.25 s cycle with no fractional row.
   const gait=walking&&clip!=='crawl';
   // One 1.46 s chalk path. The two typing hands run at different frequencies.
   // A 17.1 s loop gives 21 taps with closely matched endpoint poses.
   const synced=board||clip==='keys';
   const period=board?1.46:clip==='keys'?17.1:writing?2.25:0;
   const sampleDt=period?period/n:gait?.8/n:dt;
   rig.start(dish?track+':'+dish:track,1/sampleDt,speed,loop,synced?{synchronized:true}:writing?{study:true}:gait?{gait:true}:coach&&!reaching?{passenger:true}:{});
   rec.captureLift=trapped?clip==='carried'?.79:.20:0;
   rec.worldMotion=null;rec.worldHeading=null;rec.lastUpdate=-Infinity;
   const warm=coach?35:clip.startsWith('hold-')||clip.startsWith('seat-')?6:18;
   const resume=time+(support==='bus'?0:(board?63:39)+warm)*dt;
   if(synced)time=-(warm+1)*sampleDt;
   if(writing)time=Math.ceil((time+(warm+1)*sampleDt)/2.25)*2.25-(warm+1)*sampleDt;
   for(let j=-warm;j<n;j++){
    if(coach)capturePassenger.amount=Math.max(0,j)/(n-1);
    globalThis.captureStride=gait?((j+n)%n)/n:null;
    const u=Math.max(0,j)*sampleDt;
    const X=x+speed*Math.sin(yaw)*j*sampleDt,Z=z+speed*Math.cos(yaw)*j*sampleDt;
    const actor=adult?t:a;actor.x=X;actor.z=Z;
    if(carrying){a.x=t.x+.35;a.z=t.z+.53;a.yaw=Math.PI}
    if(clip==='throw'&&!adult){a.itemThrowAge=u;a.progress=j<0?.88:0;}
    if(throwing)t.castProgress=Math.max(.0001,Math.min(1,u/.48));
    if(clip==='eraser'){t.attackKind='eraser';t.attackAge=u;}
    if(held?.startsWith('energy'))actor.progress=use?Math.min(.99,u/.9):0;
    if(clip==='jump')actor.jumpHeight=.5*Math.sin(Math.PI*Math.min(1,u/.7));
    if(clip==='broom'||clip==='sweep')a.broomPose={kind:'broom',x:X,z:Z,age:u,bodyYaw:yaw,target:clip==='sweep'?{x:X,z:Z+.84}:null};else a.broomPose=null;
    if(clip==='hang')a.mapActivity={kind:'hang',age:u,bodyYaw:yaw,id:bar.id};
    if(clip==='plunge')a.mapActivity={kind:'plunge',age:u,bodyYaw:yaw,bowl:{x:X,z:Z+.43}};
    time+=sampleDt;s.sceneElapsed=s.elapsed=time;
    camera.position.set(X+1.2,1.45,Z+1.2);camera.lookAt(X,.9,Z);camera.updateMatrixWorld();
    s.sampledBoard=support==='bus'?coachBoard:null;
    v.setGameplay(s);w.poseFrame(s,sampleDt,room);
    if(j<0)continue;
    const root=adult?teacherRoot:rec.group;
    if(!root.visible||!adult&&(!rec.actor||rec.variant!==role))throw Error('Actor not visible '+role+' '+clip);
    if(club&&j===0&&clip==='idle'&&!root.getObjectByName(adult?'Workshop lower arms':'workshop-head-'+role))throw Error('Workshop mesh did not mount: '+role);
    root.updateWorldMatrix(true,true);
    ref.makeRotationY(a.onBed?yaw:root.rotation.y);
    ref.setPosition(a.onBed?X:root.position.x,a.onBed&&!adult?w.actorFloorHeight(a,room):root.position.y,a.onBed?Z:root.position.z);
    const tips={};
    const food=held&&!adult?rec.actor.getHeldFood?.(held):null;
    if(food?.visible){
      const origin=outlet(food,held);
      if(origin)tips.Bite=food.localToWorld(origin.clone()).applyMatrix4(ref.clone().invert()).toArray();
    }
    rig.frame(root,ref,[],{tips});
   }
   if(synced)time=resume;
   seat.surface=old;seat.map=oldMap;
  }
  await rig.save();
 }
})()
