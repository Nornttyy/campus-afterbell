// Offline tool only. Read the user's own web scenes without changing the web build.

import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {homedir} from 'node:os';
const { chromium }=await import(process.env.PLAYWRIGHT_PATH||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs');
const root=fileURLToPath(new URL('../',import.meta.url)),base=root+'../campus-afterbell/dist/';
const out=root+'BuildCache/maps/';
await mkdir(root+'BuildCache/qa/',{recursive:true});
await mkdir(out+'images',{recursive:true});
const url='http://localhost:45679';
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--mute-audio']});
 const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1,serviceWorkers:'block'});
 page.on('pageerror',e=>console.error('page error:',e.message));
 page.on('console',e=>{if(e.text().startsWith('BAKE:'))console.log(e.text())});
 const html=await readFile(base+'index.html','utf8');
 const version=html.match(/app\.js\?(v=campus-[a-z0-9]+&amp;rev=\d+)/)[1].replace('&amp;','&');
 await page.route('**/*',async route=>{
  const u=route.request().url();
  if(!u.startsWith(url+'/'))return route.abort();
  if(u===url+'/bake')return route.fulfill({contentType:'text/html',body:html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'')});
  if((process.env.CAST||process.env.GAIT)&&['/imported-actors.js','/student-assets.js'].includes(new URL(u).pathname)){
   const name=new URL(u).pathname.slice(1),teacher=name==='imported-actors.js';
   const source=await readFile(base+name,'utf8');
   const hook=`if(actions.Walk){
       if(globalThis.captureStride!=null){
        for(const n of ['Walk','WalkCarry'])if(actions[n]){
          actions[n].time=globalThis.captureStride*actions[n].getClip().duration;
          actions[n].setEffectiveTimeScale(0);
        }
       }
       group.userData.campusGait={action:actions.Walk,rate:walkRate,seed:${teacher?'0':'seed'}};
       if(globalThis.logGait)globalThis.logGait(group,actions,nominalWalkSpeed,${teacher?'0':'seed'},walkRate,${teacher?"'teacher'":'variant'});
   }
   mixer.update(dt);`;
   const body=source.replace('mixer.update(dt);',hook);
   if(body===source)throw Error('Missing movement sample point '+name);
   return route.fulfill({contentType:'application/javascript',body});
  }
  if(process.env.CAST&&new URL(u).pathname==='/coach-passenger87.js'){
   // Offline-only pose sampling. Use the web solver on each side of
   // the cushion at the requested lean instead of freezing its first key.
   const source=await readFile(base+'coach-passenger87.js','utf8');
   const body=source.replaceAll('seed%2','(globalThis.capturePassenger?.side??(seed%2))')
     .replace('const phase=(1-Math.cos','const phase=globalThis.capturePassenger?.amount??(1-Math.cos');
   if(!body.includes('capturePassenger?.amount')||!body.includes('capturePassenger?.side'))throw Error('Missing coach solver hook');
   return route.fulfill({contentType:'application/javascript',body});
  }
  if(new URL(u).pathname==='/workshop-teacher-face312.js'){
   const source=await readFile(base+'workshop-teacher-face312.js','utf8');
   return route.fulfill({contentType:'application/javascript',body:source+'\nexport {teacherPaint};'});
  }
  if(new URL(u).pathname==='/rigid-instances.js'){
   // Picking and rendering share transforms, but the classroom lab deliberately
   // gives the hit proxy a different material after the GPU batch is built.
   const source=await readFile(base+'rigid-instances.js','utf8');
   const body=source.replace('source.userData.rigidInstanceSource=true;','source.campusVisualMaterial=source.material;source.userData.rigidInstanceSource=true;');
   if(source===body)throw Error('Missing visual proxy hook');
   return route.fulfill({contentType:'application/javascript',body});
  }
  if(new URL(u).pathname==='/fluorescent-lighting262.js'){
   const source=await readFile(base+'fluorescent-lighting262.js','utf8');
   const body=source.replace('return {activate,bind,setClassroomDesks,','return {uniforms,activate,bind,setClassroomDesks,');
   if(source===body)throw Error('Missing light volume');
   return route.fulfill({contentType:'application/javascript',body});
  }
  if(new URL(u).pathname==='/bus-room86.js'){
   let source=await readFile(base+'bus-room86.js','utf8');
   source=source.replace('return {group,setActive,update,dispose,chairs,cabinets','return {get motion(){return{leaves,driverGate,stationLeaf,stop,world,vehicle,wheels}},group,setActive,update,dispose,chairs,cabinets');
   return route.fulfill({contentType:'application/javascript',body:source});
  }
  if(new URL(u).pathname==='/snack-crumbs314.js'){
   const source=await readFile(base+'snack-crumbs314.js','utf8');
   return route.fulfill({contentType:'application/javascript',body:source+'\nexport {outlet};'});
  }
  if(new URL(u).pathname==='/classroom.js'){
   let source=await readFile(base+'classroom.js','utf8');
   // Instrumented pose comparison only. Keep the off-screen mixer clocks
   // running, as the Unity clip sampler does. Never used for art capture.
   if(process.env.ALL_POSES)source=source.replace('record.inView=record.distance<2.8','record.inView=true||record.distance<2.8');
   const hook='globalThis.extractWorld={boardSurface,interactionAt,seatDrawerTarget,room,teachingEnd,mapActivityView,furnitureRows,screenContent,scene,THREE,camera,createDeskItem,restDeskItem,looseItems,updateTeacherProjectiles,dynamic,setDish,teacherRoot,chairTargets,startBellModel,studentView,drawerSlotProps,drawerItems,updateDrawerItems,advanceDrawers,renderFrame:(ms)=>{const tmp=renderActive;renderActive=true;render(ms);renderActive=tmp;cancelAnimationFrame(frame);frame=0;},drawerRecords,contacts,handShadows,pupilRecords,variants,campus,deskBooks,deskPens,seatFurniture,renderer,rigidProps,firstPersonView,hands,teacherHands,poseFrame:(state,dt,room)=>{const old=mapVariant,oldSeats=currentSeats;mapVariant=room||old;currentSeats=state.seats;gameTime=state.sceneElapsed; updateTeacher(state,dt);updatePupils(state,gameTime,dt);updateTeacherFeedback(state,dt);mapVariant=old;currentSeats=oldSeats;},actorFloorHeight,updateState:(state,dt)=>{gameTime=state.sceneElapsed; updateTeacher(state,dt);updatePupils(state,gameTime,dt);updateTeacherFeedback(state,dt);campus.update(state,dt);variants.update(state,dt);rigidProps.sync();}};';
   // A pose sheet can include more than one classroom. Pin the plane measured
   // with that room visible. The runtime tracker otherwise sees the currently
   // mounted board when the sampler changes only the layout key.
   source=source.replace('const board=writing?boardSurface(mapVariant):null;',
      'const board=writing?(state.sampledBoard??boardSurface(mapVariant)):null;');
   source=source.replace('setGameplay,setMap,setSeats,setActive,','get exportWorld(){'+hook+'return globalThis.extractWorld;},setGameplay,setMap,setSeats,setActive,');
   source=source.replace("if(gameplay)itemEffects50.update(","globalThis.presentHands?.({fpChalk,fpTorch,rightPalm,seatedHandsInWorld,viewHands,firstPersonView,firstPersonMotion,player,gameplay,gripBook,mapActivityView,carryView});if(gameplay)itemEffects50.update(");
   if(!source.includes(hook))throw Error('Update scene hook');
   return route.fulfill({contentType:'application/javascript',body:source});
  }
  const file=decodeURIComponent(new URL(u).pathname).slice(1);
  if(!file||file.includes('..')||/\.(mp3|wav|mp4|webm|ogg|m4a)$/i.test(file))return route.fulfill({status:204,body:''});
  const type={js:'text/javascript',mjs:'text/javascript',glb:'model/gltf-binary',wasm:'application/wasm',png:'image/png',jpg:'image/jpeg',webp:'image/webp',woff2:'font/woff2',css:'text/css',json:'application/json'}[file.split('.').pop()];
  try{await access(base+file);return route.fulfill({path:base+file,contentType:type});}catch{return route.abort()}

 });
 let chunks=[];
 await page.exposeFunction('storeImage',async(data)=>{
  const buf=Buffer.from(data.split(',')[1],'base64');
  const key=createHash('sha256').update(buf).digest('hex').slice(0,24)+(data.includes('image/webp')?'.webp':'.png');
  await writeFile(out+'images/'+key,buf,{flag:'wx'}).catch(err=>{if(err.code!=='EEXIST')throw err});
  return key;
 });
 await page.exposeFunction('storeChunk',s=>chunks.push(Buffer.from(s,'base64')));
 await page.goto(url+'/bake');
 await page.evaluate(async version=>{
  const [s,solo]=await Promise.all([import('/classroom.js?'+version),import('/solo-round.js?'+version)]);
  document.body.classList.add('menu-ready','scene-ready');
  const canvas=document.querySelector('#classroom');canvas.hidden=false;document.querySelector('#menu').hidden=true;canvas.requestPointerLock=()=>{};
  globalThis.v=await s.createClassroom(canvas,{snapEntry:false,active:false});
  globalThis.w=v.exportWorld;
  globalThis.rnd=solo.createSoloRound;globalThis.load=async (map,seed,role='student')=>{
   globalThis.r=solo.createSoloRound({map,role,seed});
   r.start({gathering:false});
   Object.assign(r.player,{x:1.15,z:-6.88,yaw:-.1,pitch:.16,seated:false});
   for(const student of r.students)student._decisionAt=Infinity;
   v.setMap(map);await v.prepareEntry(r.snapshot());v.setGameplay(r.snapshot());
   const s=r.snapshot();
   for(let i=0;i<4;i++)w.updateState(s,.05);
   await new Promise(resolve=>setTimeout(resolve,140));
   w.updateState(s,.05);
   w.renderer.setPixelRatio(1);w.renderer.setSize(790,460,false);
   w.camera.position.set(1.15,1.54,-6.88);w.camera.lookAt(0,1.2,5);
   w.renderer.render(w.scene,w.camera);
   globalThis.comparison=w.renderer.domElement.toDataURL('image/png').split(',')[1];
   w.scene.updateMatrixWorld(true);
  };
 },version);
 if(process.env.TAKE){
  const script=await readFile(process.env.TAKE,'utf8');
  if(process.env.TAKE.endsWith('furniture-source.js')){
    const {views}=JSON.parse(await readFile(root+'Tools/QA/furniture.json','utf8'));
    await page.evaluate(values=>{globalThis.furnitureViews=values;},views);
  }
  const started=new Set();await page.exposeFunction('writePose',async(name,data)=>{
   if(!/^[a-zA-Z0-9_.-]+$/.test(name))throw Error('Bad bake path');
   const dir=root+'BuildCache/actors/';await mkdir(dir,{recursive:true});
   await writeFile(dir+name,Buffer.from(data,'base64'),{flag:started.has(name)?'a':'w'});started.add(name);
  });
  if(process.env.ALL_POSES)await page.evaluate(()=>{globalThis.fullPoseTest=true;});
  if(process.env.CLUB)await page.evaluate(()=>{globalThis.clubBake=true;});
  if(process.env.CAST)await page.evaluate(await readFile(root+'Tools/capture.js','utf8'));
  if(process.env.PALM_QA)await page.evaluate(()=>{globalThis.palmReview=true;});
  if(process.env.ONLY)await page.evaluate(n=>globalThis.sampleCast=n.split(','),process.env.ONLY);
  if(process.env.CLIPS)await page.evaluate(n=>globalThis.sampleClips=n.split(','),process.env.CLIPS);
  await page.evaluate(script);
 }else{
 const maps=process.argv.slice(2);
 for(const name of maps.length?maps:['classroom','night','tiered','computer','toilet','hotpot','dorm','cafeteria','exam','cleanup','playground','bus']){
  const [key,s='73']=name.split('-');
  const map=key==='probe'?'classroom':key;
  console.log('loading',name);
  await page.evaluate(([m,seed])=>load(m,seed),[map,Number(s)]);
  if(s==='73') await writeFile(root+'BuildCache/qa/web-'+name+'.png',Buffer.from(await page.evaluate(()=>globalThis.comparison),'base64'));
  if(key==='probe'){
   const res=await page.evaluate(()=>{
    const obj={m:0,t:0,geos:new Set,mats:new Set,img:new Map,types:{},names:[],camera:w.camera.position.toArray(),fov:w.camera.fov};
    w.scene.traverseVisible(o=>{
     if(!o.isMesh||o.isSkinnedMesh)return;
     for(let p=o;p;p=p.parent)if(p===w.teacherRoot||p===w.camera||p.name.startsWith('student-seat-'))return;
     obj.m++;obj.geos.add(o.geometry.uuid);
     obj.t+=((o.geometry.index||o.geometry.attributes.position).count/3)*(o.count||1);
     for(let m of [o.material].flat()){
      obj.mats.add(m.uuid);if(m.map?.image)obj.img.set(m.map.image,m.map.image.width*m.map.image.height);
      obj.types[m.type]=(obj.types[m.type]||0)+1;
     }
     if(o.name&&/door|sky|drawer|floor|lights|shadow|night/i.test(o.name))obj.names.push(o.name);
    });
    return {...obj,names:[...new Set(obj.names)].slice(0,60),geos:obj.geos.size,mats:obj.mats.size,img:[obj.img.size,[...obj.img.values()].reduce((a,b)=>a+b,0)],keys:Object.keys(w.variants)};
   });console.log(res);continue;
  }
  chunks=[];
  const meta=await page.evaluate(await readFile(root+'Tools/extract.js','utf8'));
  const bin=Buffer.concat(chunks);
  if(bin.length!==meta.size)throw Error('truncated '+bin.length+' / '+meta.size);
  await writeFile(out+name+'.json',JSON.stringify({...meta,seed:Number(s),map}));
  await writeFile(out+name+'.gz',gzipSync(bin,{level:4}));
  console.log(name,meta.nodes.length,meta.geometry.length,meta.materials.length,bin.length,'bytes');
 }
}} finally {await browser?.close();}
