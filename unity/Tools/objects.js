(async()=>{
 await load('classroom',73);await prepareDishes();
 const T=w.THREE,rig=captureRig('objects');
 const {setWasteModel}=await import('/game-actors.js?v=campus-334&rev=395');
 const base=[...w.drawerSlotProps[0].props.keys(),'energySmall','energyMedium','energyLarge','plunger'];
 const dishes=['beef','lotus','shiitake','luncheon','cabbage','meatball'];
 const items=base.flatMap(kind=>[kind,...(kind.startsWith('hotpot')?dishes:kind==='foodWaste'?['chips','snack','burger','banana','noodles','drink','lunch','gum','hotpotBite']:[]).map(k=>kind+':'+k)]);
 const poses=[],fits=[];
 const ident=new T.Matrix4(),seen=new Set();
 const sample=(key,prop,m=prop)=>{
   if(seen.has(key))return;
   seen.add(key);
   prop.visible=true;prop.updateWorldMatrix(true,true);
   prop.traverse(n=>{if(n.userData.rigidInstanceSource)n.visible=true;});
   rig.start(key,1,0,false);rig.frame(prop,m);
 };
 for(const key of items){
    const [action,dish]=key.split(':');
    let obj=w.createDeskItem(action);
    if(action.startsWith('hotpot')&&dish)w.setDish(obj,dish);
    if(action==='foodWaste')setWasteModel(obj,dish);
    sample(key,obj);
    if(['burger','drink','snack','banana'].includes(action)){
        if(action==='drink')obj.rotation.x=-Math.PI/2;
        if(action==='snack')obj.rotation.x=-Math.PI*.45;
        w.restDeskItem(obj,-.012);
        sample('meal:'+key,obj,ident);
    }
    w.looseItems.update([{id:1,action,dish,x:0,y:0,z:0,yaw:0,settled:true}],'classroom');
    sample('loose:'+key,w.looseItems.get(1));
    if(action==='plunger'){
       w.looseItems.update([{id:1,action,x:0,y:0,z:0,yaw:0,settled:true}],'toilet');
       sample('mounted:plunger',w.looseItems.get(1));
    }
 }
 // Carrying and pressing down use the tall in-world model with an origin
 // at the rubber foot. The inventory thumbnail has a midpoint pivot.
 const pump=w.mapActivityView.target('plunger',0).clone();
 pump.position.set(0,0,0);pump.quaternion.identity();
 sample('pump',pump);
 const {createPropGripLayer}=await import('/item-grips.js?v=campus-117&rev=206');
 const adjusted=pump.clone(),support=new T.Group();support.add(adjusted);
 createPropGripLayer().apply('plunger',adjusted);
 sample('pump-view',adjusted,ident);
 // Extra live props keep the same local origins as the browser game.
 const {hotpotFood}=await import('/hotpot-food94.js?v=campus-94&rev=206');
 for(const dish of dishes)for(const style of ['raw','cooked']){
   const mesh=hotpotFood(style,dish);sample('soup:'+style+':'+dish,mesh);
 }
 for(const kind of ['snack','drink','gum','chips','banana','noodles','burger','energySmall','energyMedium','energyLarge','lunch']){
    const obj=w.createDeskItem(kind);
    if(['gum','chips','noodles'].includes(kind))obj.rotation.x=Math.PI/2;
    else if(!['burger','lunch'].includes(kind))obj.rotation.x=-Math.PI/2;
    w.restDeskItem(obj,-.075);sample('cooler:'+kind,obj,ident);
 }
 const {createCameraFixtures}=await import('/camera-trap-view271.js');
 const group=new T.Group(),trap=createCameraFixtures(group,()=>r.layout);
 trap.update(r.snapshot());
 for(let i=0;i<96&&!group.getObjectByName("CameraHead");i++)await new Promise(resolve=>setTimeout(resolve,50));
 const fixture=trap.records[0];
 if(!fixture?.head.getObjectByName("CameraHead"))throw Error("Missing surveillance model");
 fixture.led.visible=false;fixture.indicator.visible=false;
 sample('camera:head',fixture.head);sample('camera:mount',fixture.bracket);sample('camera:panel',fixture.panel);
 trap.update({...r.snapshot(),map:'bus'});
 sample('camera:riser',trap.records[1].bracket);
 trap.dispose();
 w.looseItems.update([]);
 const before=new Set(w.dynamic.children);
 w.updateTeacherProjectiles([{kind:'chalk',x:0,y:0,z:0,vx:0,vy:1,vz:0,age:0},{kind:'eraser',x:0,y:0,z:0,age:0,yaw:0}]);
 const after=w.dynamic.children.filter(c=>!before.has(c));
 sample('chalk',after[0]);sample('eraser',after[1]);w.updateTeacherProjectiles([]);
 const info=(m)=>Array.from(m.elements.slice(0,16),x=>Math.round(x*1e6)*1e-6);
 const stage=(id,prop)=>{if(!prop)return;prop.updateWorldMatrix(true,true);poses.push({key:id,x:info(prop.matrixWorld)})};
 for(const room of ['classroom','hotpot','computer','dorm','bus','toilet','cleanup']){
   if(room!=='classroom')await load(room,73);
   const s=r.snapshot(),p=s.player,has=room==='bus'||room==='toilet'||room==='dorm';
   const inv=s.drawer;
   inv.drawnSlot=null;inv.open=false;
   p.seated=true;p.lying=false;p.visible=true;
   for(const a of s.students)a.drawerOpen=false;
   if(room==='cleanup'){
     const broom=w.scene.getObjectByName('green-classroom-broom');
     if(broom)sample('broom',broom);continue;
   }
   const places=[];
   for(const seat of s.seats){
     const id=seat.id;
     if(!has&&places.length)break;
     if(room==='bus'&&!w.variants.cabinetFor(id))continue;
     places.push({id,seat,host:has?'cab-'+room+'-'+id:room});
   }
   if(room==='classroom')for(const[id,o]of w.campus.officeDrawers||[])places.push({id,seat:s.seats[0],host:'office-'+id,office:true});
   const count=room==='computer'?1:room==='toilet'||room==='dorm'?2:3;
   const cache=new Map();
   const mounts=[];
   for(const {id,host,seat,office}of places){
     Object.assign(p,{seatId:seat.id,x:seat.x,z:seat.z,yaw:seat.yaw,seatYaw:seat.yaw,onBed:room==='dorm',bedId:room==='dorm'?id:null,officeChair:!!office,officeDeskId:office?id:null,busDeck:seat.busDeck});
     const frame=new T.Matrix4();
     if(!has&&!office){frame.makeRotationY(seat.yaw);frame.setPosition(seat.deskX,w.actorFloorHeight(p,room),seat.deskZ);frame.invert();}
     const ns=office?3:count;
     inv.open=false;inv.slots=Array.from({length:ns},(_,i)=>({action:'snack',id:i}));
     for(let i=0;i<6;i++)w.advanceDrawers(s,.18);
     w.updateDrawerItems(s);
     if(!w.drawerItems.parent)continue;
     const table=w.drawerItems.parent;
     const normal=table.position.clone();
     const list=base.filter(x=>x!=='plunger');
     const reference=table;
     reference.updateWorldMatrix(true,true);
     const rel=frame.clone().multiply(reference.matrixWorld);
     const shelf=w.variants.cabinetFor(seat.id)?.shelfSpace;
     const fitKey=(office?'office':room)+(shelf?JSON.stringify(shelf):'');
     const layout=cache.get(fitKey)??cache.size;
     if(!cache.has(fitKey)){
       cache.set(fitKey,layout);let slotPoses=[];
       for(const action of list){
         inv.slots=Array.from({length:ns},(_,i)=>({action,id:i}));
         w.updateDrawerItems(s);
         const inverse=table.matrixWorld.clone().invert();
         for(let i=0;i<ns;i++){
           const prop=w.drawerSlotProps[i].props.get(action);if(!prop)continue;
           prop.updateWorldMatrix(true,true);
           slotPoses.push({key:action,slot:i,x:info(inverse.clone().multiply(prop.matrixWorld))});
         }
       }
       mounts.push({label:room+':'+layout,items:slotPoses});
     }
     inv.open=true;for(let i=0;i<6;i++)w.advanceDrawers(s,.18);
     reference.updateWorldMatrix(true,true);
     const travel=frame.clone().multiply(reference.matrixWorld);
     if(office){travel.copy(rel);travel.multiply(new T.Matrix4().makeTranslation(0,0,-.52));}
     poses.push({id:String(id),key:host,layout:room+':'+layout,x:info(rel),end:info(travel)});
   }
   console.log('BAKE: '+room+' '+places.length+' mounts '+cache.size+' fits');
   fits.push(...mounts);
 }
 await rig.save();
 const f=new TextEncoder().encode(JSON.stringify({poses,fits}));
 let bin='';for(const c of f)bin+=String.fromCharCode(c);
 await writePose('anchors.json',btoa(bin));
})()
