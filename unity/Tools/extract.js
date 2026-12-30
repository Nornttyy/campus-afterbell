(async()=>{
 const {scene,THREE:T,drawerRecords,deskBooks,variants}=w;
 const {toiletPlanForSeats,toiletDoorPose,toiletCabinetDoorPose}=await import('/toilet-layout70.js');
 const {coachPanelPose,BUS,BUS_RESTROOM}=await import('/bus-layout86.js');
 const {dormDoorPose,dormCabinetDoorPose}=await import('/dorm-layout70.js');
 // Snapshot the visible *environment* only. Actors and view models are drawn separately in Unity.
 const skip=new Set([w.teacherRoot,w.camera,w.contacts?.mesh,w.handShadows?.mesh,...w.pupilRecords.map(q=>q.group)]);
 // Unbatch the authored groups when baking the level. The Unity packer
 // will regroup solids by material without freezing moving drawer fronts.
 scene.traverse(o=>{
  // An inactive map-activity view still owns a full pool of plungers at
  // the origin. These and the live bowl contents belong to Inventory.
  if(o.parent?.name==='map-activities77'&&o.isGroup)skip.add(o);
  if(o.name.startsWith('serving-portion-')||o.name==='classroom-surveillance'||o.name==='tabletop-hand-shadows')skip.add(o);
  if(o.name==='instanced-classroom-props')o.visible=false;
  if(o.userData.rigidInstanceSource)o.visible=true;
 });
 const geometry=[],materials=[],nodes=[],rigs=[],rigged=new Map,matIds=new Map,geomIds=new Map,images=new Map,bytes=[];
 let size=0,office=0;
 function append(buffer){
  const offset=size;size+=buffer.byteLength;bytes.push(new Uint8Array(buffer.buffer,buffer.byteOffset,buffer.byteLength));return offset;
 }
 function xf(m){const a=m.elements;return [a[0],a[1],a[2],a[4],a[5],a[6],a[8],a[9],a[10],a[12],a[13],a[14]];}
 function register(obj,data){
  if(!obj?.isObject3D||rigged.has(obj))return;
  obj.updateWorldMatrix(true,false);
  rigged.set(obj,rigs.length);rigs.push({...data,x:xf(obj.matrixWorld)});
 }
 const st=r.snapshot();
 const targets=new Map;
 const barriers=new Set([w.room,w.teachingEnd,variants.group,...variants.specialRoots,...w.furnitureRows.values()]);
 const keyFaces=new Map();
 // The face and metal rim are siblings, and the stop panel is itself on a moving parent.
 scene.traverseVisible(o=>{
  if(!o.userData.floorMap)return;
  const panel=o.parent.children.find(q=>q.isMesh&&q!==o&&q.material.map&&q.position.y===o.position.y&&q.position.z===o.position.z&&Math.abs(q.position.x-o.position.x)<.03);
  if(!panel)throw Error('Missing floor label '+o.userData.floorMap);
  keyFaces.set(panel,o.userData.floorMap);
 });
 const target=(o,kind,id,extra={})=>{if(o?.isObject3D)targets.set(o,{type:kind,id,...extra})};
 const visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
 for(const [id,f] of w.seatFurniture)if(visible(f.group)){
  register(f.group,{k:'desk',id});target(f.chair,'chair',id);target(f.body,'desk',id);
 }
 for(const [id,chair] of w.chairTargets)target(chair,'chair',id);
 for(const [id,d]of drawerRecords)target(d.group,'drawer',id);
 for(const [id,b]of deskBooks)target(b,'book',id);
 for(const [id,b]of w.deskPens)target(b,'pen',id);
 for(const [id,d]of variants.drawers||[])target(d.group,'drawer',id);
 // Monitor hit tests use the actual display plane, never the tower or desk.
 for(const [id,q]of variants.chairs||[])target(q,'chair',id);
 const bus=r.map==='bus'?variants.bus:null;
 target(bus?.bell||w.startBellModel,'bell',0);
 const radio=variants.radioTarget?.(r.map);
 target(radio,'radio',0);
 if(r.map!=='playground'&&radio){
   register(radio,{k:'bracket',id:'speaker'});
   register(radio.getObjectByName('wall-radio'),{k:'speaker',id:'speaker',parent:rigged.get(radio)});
 }
 for(const seat of st.seats){
  const id=seat.id;
  if(['toilet','dorm','bus'].includes(r.map)){
   target(variants.seatTarget(id),seat.surface==='bed'?'bed':'chair',id);
   const d=variants.cabinetFor(id);
   target(d?.bodyTarget,'drawer',id);
   target(d?.target,'drawer',id);
   if(seat.surface==='toilet'){
    target(variants.toilet.seats.get(id)?.mouth,'toilet-bowl',id);
   }
   target(d?.door,'drawer',id);
  }
 }
 if(r.map==='hotpot')for(const [i,q]of variants.hotpot.targets.entries()){
    target(q,'hotpot',i);target(variants.hotpot.pourTargets[i],'pour',i);
 }
 if(r.map==='cleanup')for(const entry of variants.cleanTargets(st)){
  target(entry.object,entry.kind,entry.id);
  const id=Number(entry.id.split('-').pop());
  if(entry.kind==='clean-hook')register(entry.object.getObjectByName('green-classroom-broom'),{k:'hook',id});
  if(entry.kind==='clean-bin'){
   const lid=entry.object.getObjectByName('bin-hinge');
   if(!lid)throw Error('Missing loaded bin for '+id);
   register(lid,{k:'bin',id,angle:-1.74});
  }
 }
 if(r.map==='playground'){
  for (const entry of w.mapActivityView.targets(st))target(entry.object,entry.kind,entry.id);
  for (const [id,v] of variants.vendingTargets)target(v.button,'vending',id);
  for(let i=0;i<24;i++){
    const lid=variants.coolerLid(i);if(!lid)break;
    register(lid,{k:'cooler',id:i,angle:-1.36});target(lid,'cooler',i);
  }
 }
 if(bus){
  for(const [id,rec]of bus.cabinets){
   const a=coachPanelPose(0),b=coachPanelPose(1);
   register(rec.drawer,rec.foodAnchors?{k:'busSlide',id,local:[0,b.y-a.y,b.z-a.z]}:{k:'busFold',id,angle:-Math.PI*.49});
   target(rec.drawer,'drawer',id);target(rec.target,'drawer',id);
  }
  for(const [id,chair]of bus.chairs)target(chair,'chair',id);
  const {leaves,driverGate,stationLeaf,stop,world,vehicle,wheels}=bus.motion;
  wheels.forEach((wheel,id)=>register(wheel,{k:'wheel',id}));
  register(driverGate,{k:'cab',id:'office',base:driverGate.position.x-BUS.cab.doorX,delta:[BUS.cab.half*2+.05,0,0]});
  register(stop,{k:'station',id:'stop'});
  register(stationLeaf,{k:'doors',id:'rear',base:stationLeaf.rotation.y,angle:-Math.PI/2,parent:rigged.get(stop)});
  for(const q of world.children)if(q!==stop&&q!==vehicle)register(q,{k:'route',id:q.name});
  for(const {o,side,knuckle}of leaves){
   register(o,{k:'doors',id:'front',base:o.rotation.y,angle:-side*1.48});
   register(knuckle,{k:'knuckle',id:'front',base:knuckle.rotation.y,angle:side*2*1.48,parent:rigged.get(o)});
  }
 }
 for(const [id,d]of drawerRecords)if(d.group.visible)register(d.group,{k:'drawer',id,delta:[-.4*Math.sin(d.yaw||0),0,-.4*Math.cos(d.yaw||0)]});
 for(const [id,b]of deskBooks)if(b.visible)register(b,{k:'book',id,base:b.rotation.x});
 for(const [id,d]of variants.drawers||[])if(d.group?.visible&&r.map==='computer')register(d.group,{k:'drawer',id,local:[0,0,-.36]});
 for(const [id,d]of w.campus.officeDrawers??[])if(visible(d)){
  register(d,{k:'officeDrawer',id,local:[0,0,-.52]});target(d,'officeDesk',id);
 }
 for(const [id,d] of w.campus.doors)if(visible(d))register(d,{k:'doors',id,base:d.rotation.y,angle:-Math.PI/2});
 w.campus.officeDoors.forEach((o,i)=>{if(visible(o))register(o,{k:'doors',id:'office',base:o.rotation.y,angle:i===0?-Math.PI/2:Math.PI/2})});
 for(const l of w.campus.liftDoors){
  const side=l.name.endsWith('left')?-1:1;
  const quarter=Math.abs(l.position.x-(w.campus.liftDoors[0].position.x+w.campus.liftDoors[1].position.x)*.5);
  for(const o of l.children){
   const dx=o.name.includes('outer')?quarter+.045:quarter*2+.04;
   register(o,{k:'lift',id:side,delta:[dx*side,0,0],base:l.userData.openAmount??1,parent:bus?rigged.get(bus.motion.stop):-1});
  }
 }
 for(const [id,b]of w.deskPens)if(visible(b))register(b,{k:'pen',id});

 const val=(a,id)=>Number(a?.[id]?.open??a?.[id]??0);
 scene.traverseVisible(o=>{
  const n=o.name||'',id=Number(n.split('-').at(-1));
  if(o.userData.floorMap)target(o,'lift',o.userData.floorMap);
  if(o.userData.liftConfirm)target(o,'lift-confirm',0);
  if(o.userData.lockerRole)target(o,'locker',o.userData.lockerRole);
  if(n.startsWith('dorm-cabinet-slide-')){
    const p=dormCabinetDoorPose(id,0),q=dormCabinetDoorPose(id,1);
    if(p&&q)register(o,{k:'dormCabinets',id,delta:[0,q.y-p.y,0],height:p.height,limit:q.height+q.y-p.y});
  }
  if(/^classroom-(front|rear)-door$/.test(n))register(o,{k:'doors',id:n.split('-')[1],base:o.rotation.y,angle:-Math.PI/2});
  else if(n==='office-countdown-door')register(o,{k:'doors',id:'office',base:o.rotation.y,angle:office++%2?Math.PI/2:-Math.PI/2});
  else if(n.startsWith('toilet-door-hinge-')){
   const plan=st.map==='bus'?BUS_RESTROOM:toiletPlanForSeats(st.seats);
   const s=plan.stalls.find(s=>s.id===id)||id;
   const p=toiletDoorPose(s,0),q=toiletDoorPose(s,1);
   if(p&&q)register(o,{k:'toiletDoors',id,base:o.rotation.y-p.angle,angle:q.angle-p.angle});
  }else if(n.startsWith('toilet-cabinet-door-')){
   const plan=st.map==='bus'?BUS_RESTROOM:toiletPlanForSeats(st.seats);
   const s=plan.stalls.find(s=>s.id===id)||id;
   const p=toiletCabinetDoorPose(s,0),q=toiletCabinetDoorPose(s,1);
   if(q&&p)register(o.parent,{k:'toiletCabinets',id,delta:[0,q.y-p.y,0]});
  }else if(n.startsWith('dorm-room-door-hinge-')||n.startsWith('dorm-cabinet-hinge-')){
   const room=n.includes('room'),pose=room?dormDoorPose:dormCabinetDoorPose;
   const p=pose(id,0),q=pose(id,1);
   if(p&&q)register(o,{k:room?'dormDoors':'dormCabinets',id,base:o.rotation.y-p.angle,angle:q.angle-p.angle});
  }
 });
 async function saveTexture(t){
  const im=t?.image;if(!im?.width||!im?.height||im instanceof HTMLVideoElement||t.isRenderTargetTexture)return '';
  if(images.has(im))return images.get(im);
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
  const ctx=c.getContext('2d');
  if(im.data){
   if(im.data.length!==im.width*im.height*4||im.data.BYTES_PER_ELEMENT!==1)return '';
   ctx.putImageData(new ImageData(new Uint8ClampedArray(im.data),im.width,im.height),0,0);
  }else ctx.drawImage(im,0,0);
  const key=await storeImage(c.toDataURL('image/webp',.972));images.set(im,key);
  c.width=c.height=1;return key;
 }
 function material(m){
  if(matIds.has(m))return matIds.get(m);
  const tex=m.map||m.emissiveMap;
  if(m.map&&m.emissiveMap&&m.map!==m.emissiveMap)throw Error('Separate emission UVs: '+m.name);
  if(tex?.matrixAutoUpdate)tex.updateMatrix();
  const id=materials.length;matIds.set(m,id);
  const uv=tex?.matrix?.elements.slice();
  materials.push({name:m.name||'',program:m.customProgramCacheKey?.()||'',physical:!!m.isMeshStandardMaterial,fog:m.fog!==false,lum:!!m.emissiveMap,onlyLum:!!m.emissiveMap&&!m.map,panel:m.customProgramCacheKey?.()==='lift-diffuse-377',broth:r.map==='hotpot'&&m.customProgramCacheKey?.()==='hotpot-broth70',color:m.color?.toArray()||[1,1,1],alpha:m.transparent?m.opacity:1,
   cut:m.alphaTest||0,rough:m.roughness??.85,metal:m.metalness||0,em:m.emissive?.toArray().map(v=>v*m.emissiveIntensity)||[0,0,0],
   unlit:!!m.isMeshBasicMaterial,uv,flip:tex?.flipY??false,repeat:tex&&(tex.wrapS!==T.ClampToEdgeWrapping||tex.wrapT!==T.ClampToEdgeWrapping),
   double:m.side===T.DoubleSide,back:m.side===T.BackSide,depth:m.depthWrite,blend:m.blending===T.AdditiveBlending,transparent:!!m.transparent,source:tex,poly:m.polygonOffset?m.polygonOffsetUnits:0});
  return id;
 }
 function part(g,m,range){
  const attrs=g.attributes;
  const key=[g.uuid,m.vertexColors,m.map?.uuid||'-',range.start,range.count,m.side].join(':');
  if(geomIds.has(key))return geomIds.get(key);
  const count=attrs.position.count;
  function attribute(name,n){
   const source=attrs[name];if(!source)return -1;
   const data=new Float32Array(count*n);
   for(let i=0;i<count;i++){
    const j=i*n;data[j]=source.getX(i);data[j+1]=source.getY(i);
    if(n>2)data[j+2]=source.getZ(i);
    if(n>3)data[j+3]=source.itemSize>3?source.getW(i):1;
   }
   return append(data);
  }
  const index=new Int32Array(range.count);
  for(let i=0;i<index.length;i+=3){
   const a=i+range.start;
   // Three is CCW and Unity uses clockwise front faces.
   index[i]=g.index?g.index.getX(a):a;index[i+1]=g.index?g.index.getX(a+2):a+2;index[i+2]=g.index?g.index.getX(a+1):a+1;
  }
  const item={n:count,i:range.count,ix:append(index),p:attribute('position',3),norm:attribute('normal',3),uv:attribute('uv',2),c:m.vertexColors?attribute('color',4):-1};
  const id=geometry.length;geometry.push(item);geomIds.set(key,id);return id;
 }
 scene.updateMatrixWorld(true);
 scene.traverseVisible(o=>{
  if(!o.isMesh||o.isSkinnedMesh||o.name==='player-drawer-items')return;
  let rig=-1,tag=null,block=false;
  for(let p=o;p;p=p.parent){
   if(skip.has(p)||p.name==='player-drawer-items'||p.name==='tabletop-hand-shadows')return;
   if(barriers.has(p))block=true;
   if(!tag)tag=targets.get(p);
   if(rig===-1&&rigged.has(p))rig=rigged.get(p);
  }
  const g=o.geometry;
  const max=(g.index||g.attributes.position)?.count||0;
  if(!max)return;
  const transforms=[];
  const colours=o.isInstancedMesh&&o.instanceColor?[]:undefined;
  const bays=o.isInstancedMesh&&g.attributes.elevation?[]:undefined;
  if(o.isInstancedMesh){
   for(let i=0;i<o.count;i++){
    if(colours)colours.push(new T.Color().fromBufferAttribute(o.instanceColor,i).toArray());
    if(bays)bays.push(g.attributes.elevation.getX(i));
    const local=new T.Matrix4();o.getMatrixAt(i,local);transforms.push(xf(local.premultiply(o.matrixWorld)));
   }
  }else transforms.push(xf(o.matrixWorld));
  if(!transforms.length)return;
  for(const group of Array.isArray(o.material)?g.groups:[{start:0,count:max}]){
   const proxy=Array.isArray(o.material)?o.material[group.materialIndex]:o.material;
   const m=o.campusVisualMaterial||proxy;
   if(!m)continue;
   const pickOnly=m.visible===false||m.opacity<.015||m.isShaderMaterial&&!m.map;
   if(pickOnly&&!tag)continue;
   const start=Math.max(group.start,g.drawRange.start),end=Math.min(max,group.start+group.count,g.drawRange.start+g.drawRange.count);
   if(end-start<3)continue;
   const mat=material(m),geo=part(g,m,{start,count:Math.floor((end-start)/3)*3});
   const link=o.userData.campusTarget;if(!tag&&link)tag={type:link.type,id:link.id??link.map??null};
   if(!tag&&rig>=0){const rr=rigs[rig];tag={type:rr.k,id:rr.id};}
   nodes.push({geo,mat,rig,order:o.renderOrder,transforms,colours,bays,shadow:o.castShadow,receive:o.receiveShadow,tag,pickOnly,block:block&&!pickOnly&&!proxy.transparent,label:keyFaces.has(o)?'select-floor:'+keyFaces.get(o):o.name||''});
  }
 });
 for(const m of materials){m.tex=await saveTexture(m.source);delete m.source;}
 // AO uses the same original UVs as the coach floor, with its own
 // matrix. Keep it linear and lossless, including the feet of each seat.
 const occlusion=new Map();
 for(const [m,id] of matIds){
   const ao=m.aoMap;if(!ao?.image)continue;
   if(!occlusion.has(ao)){
     const im=ao.image,ctx=im.getContext('2d');
     const pixels=ctx.getImageData(0,0,im.width,im.height).data;
     const gray=Uint8Array.from({length:im.width*im.height},(_,i)=>pixels[i*4]);
     const raw=await new Promise(resolve=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result.split(',')[1]);fr.readAsDataURL(new Blob([gray]));});
     ao.updateMatrix();
     const a=ao.matrix.elements;
     occlusion.set(ao,{key:'coach'+occlusion.size,width:im.width,height:im.height,raw,uv:[a[0],a[4],a[6],a[7]],flip:ao.flipY});
   }
   materials[id].occlusion=occlusion.get(ao).key;
 }
 const blob=new Blob(bytes);
 for(let off=0;off<size;off+=1200000){
  const data=await new Promise(resolve=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.readAsDataURL(blob.slice(off,off+1200000));});
  await storeChunk(data.split(',')[1]);
 }
 const lights=[];
 const fields=[...occlusion.values()];
 const dl=w.campus.daylight;
 for(const [k,t]of [['bounce',dl?.map],['panes',dl?.windowMask]]){
   if(['bus','playground','dorm'].includes(st.map))continue;
   if(!t?.image?.data)continue;
   const {width,height,data}=t.image;
   const raw=data.length===width*height*4?data:Uint8Array.from({length:width*height*4},(_,i)=>data[i>>2]);
   const view=await new Promise(resolve=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.readAsDataURL(new Blob([raw]));});
   fields.push({key:k,width,height,raw:view.split(',')[1]});
 }
 const transform=dl?.worldToUV?.toArray();
 scene.traverseVisible(o=>{if(o.isLight)lights.push({name:o.name,type:o.type,pos:o.getWorldPosition(new T.Vector3()).toArray(),target:o.target?.getWorldPosition(new T.Vector3()).toArray(),color:o.color.toArray(),ground:o.groundColor?.toArray(),power:o.intensity,d:o.distance,decay:o.decay,casts:o.castShadow});});
 const fu=w.campus.fluorescents.uniforms;
 const lamp=name=>fu['school'+name].value;
 let tubes=null;
 if(lamp('TubeField')&&(lamp('TubesOn')||fu.staffTubesOnly.value)){
   const image=lamp('TubeField').image;
   const url=await new Promise(resolve=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.readAsDataURL(new Blob([image.data]));});
   tubes={raw:url.split(',')[1],width:image.width,height:image.height,depth:image.depth,
     hall:lamp('TubeRoomA').toArray(),staff:lamp('TubeRoomB').toArray(),room:lamp('ClassBounds').toArray(),
     step:lamp('TubeStep').toArray(),bias:lamp('TubeBias').toArray(),heights:lamp('TubeHeights').toArray(),
     state:[lamp('ClassLift'),lamp('ClassOutput'),lamp('StationOffset'),fu.staffTubesOnly.value?2:1]};
 }
 const mist=scene.fog?[scene.fog.near,scene.fog.far,...scene.fog.color.toArray()]:null;
 return {size,geometry,materials,nodes,rigs,fields,transform,tubes,mist,seats:st.seats,boxes:st.doorMotion,lights,sky:scene.background?.toArray?.()};
})()
