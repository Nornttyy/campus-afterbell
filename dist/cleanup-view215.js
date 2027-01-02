import {heldBroomGeometry} from './held-tools439.js?v=campus-439&rev=464';
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {broomHooks,cleaningBins,lockedBin} from './cleanup215.js?v=campus-337&rev=464';
import {broomFrame} from './map-activity-pose77.js?v=campus-334&rev=464';

// Clone a posed inventory item, sharing its geometry and materials. Measure
// once, in tray coordinates, before adding it to the moving drawer. The
// front wall starts at z=-.375 and the top runner is at y=.81.
const REFILL_SECONDS=.18;
export function syncCleanupStock(tray,state,templateFor,floor=.659,dt=REFILL_SECONDS){
 const kind=state?.stock;
 if(!kind||tray.stockItem?.userData.stockAction!==kind){
  tray.stockItem?.removeFromParent();
  tray.stockItem=null;
  tray.stockReveal=null;
  if(!kind)return;
  const model=templateFor(kind)?.clone(true);
  if(!model)return;
  model.position.set(0,0,0);
  model.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(model,true);
  const size=bounds.getSize(new T.Vector3()),centre=bounds.getCenter(new T.Vector3());
  if(bounds.isEmpty())return;
  const scale=Math.min(1,.86/size.x,(.803-floor)/size.y,.31/size.z);
  model.scale.multiplyScalar(scale);
  model.position.set(-centre.x*scale,floor+.002-bounds.min.y*scale,-.20-centre.z*scale);
  model.userData.stockAction=kind;
  model.name='cleanup-drawer-item';
  tray.group.add(model);
  tray.stockItem=model;
  // A timed workshop refill can arrive while the drawer is already open.
  // Grow around the contact point so the base stays on the tray throughout.
  if(tray.open>.9&&state.open)tray.stockReveal={
   elapsed:0,origin:new T.Vector3(0,floor+.002,-.20),
   position:model.position.clone(),scale:model.scale.clone()
  };
 }
 const reveal=tray.stockReveal;
 if(reveal){
  reveal.elapsed+=dt;
  const t=Math.min(1,reveal.elapsed/REFILL_SECONDS),amount=t*t*(3-2*t);
  tray.stockItem.position.lerpVectors(reveal.origin,reveal.position,amount);
  tray.stockItem.scale.copy(reveal.scale).multiplyScalar(amount);
  if(t===1)tray.stockReveal=null;
 }
 // The tray, not the requested state, determines when the model is visible.
 // A reversal halfway through closing must keep the same model on the rail.
 tray.stockItem.visible=tray.open>0&&tray.stockReveal?.elapsed!==0;
}

let broomAsset,binAsset;
function loadBroom(){
 return broomAsset??=new GLTFLoader().loadAsync(new URL('./assets/models/cleanup-broom215.glb',import.meta.url).href).then(({scene})=>{
  scene.scale.setScalar(1.38);
  scene.traverse(mesh=>{if(mesh.isMesh)mesh.castShadow=mesh.receiveShadow=true;});
  return scene;
 }).catch(error=>{broomAsset=null;throw error;});
}
function loadCleaningBin(){
 return binAsset??=new GLTFLoader().loadAsync(new URL('./assets/models/cleanup-bin218.glb?v=243',import.meta.url).href).then(({scene})=>{
  // The export includes an upright lid. Fit the body and hinge to the same
  // footprint as the proxy, without scaling the pivot separately from the bag.
  scene.scale.set(.744/.550,.98/.712,.64/.585);
  scene.traverse(mesh=>{if(mesh.isMesh)mesh.castShadow=mesh.receiveShadow=true;});
  return scene;
 }).catch(error=>{binAsset=null;throw error;});
}

// One rigid brush template for the rack, the user's hands and every other student.
export function createCleanupView(parent){
 const group=new T.Group();parent.add(group);group.name='class-cleaning-equipment';
 const geometry=new Set(),materials=new Set(),textures=new Set();
 const shape=g=>(geometry.add(g),g);
 function mat(color,roughness=.62,extra={}){const m=new T.MeshStandardMaterial({color,roughness,...extra});materials.add(m);return m;}
 const enamel=mat(0x15845a,.42),rim=mat(0x267d4c),plastic=mat(0x253634,.53),rubber=mat(0x1c2121,.83);
 const bag=mat(0x323437,.40,{side:T.DoubleSide,flatShading:true}),darkGreen=mat(0x225d3e),binGreen=mat(0x347c48,.46);
 const cube=shape(new T.BoxGeometry());
 function attach(root,g,m,x,y,z){const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh;}
 function box(root,m,x,y,z,w,h,d){const mesh=attach(root,cube,m,x,y,z);mesh.scale.set(w,h,d);return mesh;}
 let disposed=false,template;
 const mounts=[],fitted=new Map();
 function fitBroom(mount,held){
  const copy=template.clone();
  copy.updateMatrixWorld(true);
  if(held)copy.traverse(mesh=>{
   if(!mesh.isMesh)return;
   mesh.raycast=()=>{};
   if(held==='local'){
    if(!fitted.has(mesh.geometry)){
     const shape=heldBroomGeometry(mesh);
     fitted.set(mesh.geometry,shape);geometry.add(shape);
    }
    mesh.geometry=fitted.get(mesh.geometry);
   }
  });
  mount.add(copy);
 }
 function newBroom(held=false){
  const mount=new T.Group();mount.name='green-classroom-broom';mounts.push({mount,held});
  if(template)fitBroom(mount,held);return mount;
 }
 loadBroom().then(source=>{if(disposed)return;template=source;for(const {mount,held} of mounts)fitBroom(mount,held);})
  .catch(error=>console.warn('Classroom broom could not load',error));
 const hooks=broomHooks.map(p=>{
  const holder=new T.Group();holder.position.set(p.x,0,p.z);holder.rotation.y=p.yaw;group.add(holder);
  box(holder,rim,0,.95,-.103,.12,.074,.21);
  for(const side of [-1,1])box(holder,enamel,side*.03,.97,.008,.025,.062,.056);
  const tool=newBroom();tool.position.y=.023;holder.add(tool);return {holder,tool};
 });
 // Thin polyethylene folds gathered over a rectangular mouth. The lower edge dips into the bucket.
 const n=64,vertices=[],indices=[];
 for(let row=0;row<4;row++)for(let i=0;i<n;i++){
  const angle=i/n*Math.PI*2,c=Math.cos(angle),s=Math.sin(angle),norm=Math.max(Math.abs(c),Math.abs(s));
  const fold=.5+.5*Math.sin(13*angle+1.2*Math.sin(3*angle)),r=[1.015,1.025,.92,.66][row]+.016*Math.sin(17*angle+row*.45);
  vertices.push(.373*r*c/norm,[.893,.992,.950,.74][row]+(row===0?-.075:.014)*fold,.292*r*s/norm);
  if(row<3){const a=row*n+i,b=row*n+(i+1)%n;indices.push(a,b,b+n,a,b+n,a+n);}
 }
 const liner=shape(new T.BufferGeometry());liner.setAttribute('position',new T.Float32BufferAttribute(vertices,3));liner.setIndex(indices);liner.computeVertexNormals();
 function icon(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const c=canvas.getContext('2d');c.strokeStyle=c.fillStyle='#f2f0d8';c.lineWidth=6;c.lineCap='round';
  c.beginPath();c.arc(46,23,8,0,Math.PI*2);c.fill();
  for(const coords of [[48,39,39,68,32,102],[45,65,57,101],[49,40,67,50,81,48],[71,67,77,99,103,99,110,67,71,67]]){c.beginPath();c.moveTo(...coords.slice(0,2));for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);c.stroke();}
  c.fillRect(87,54,7,7);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;textures.add(tex);return mat(0xffffff,.88,{map:tex,transparent:true,depthWrite:false});
 }
 const pictogram=icon(),sign=shape(new T.PlaneGeometry(.25,.25)),bagContents=shape(new T.IcosahedronGeometry(.15,0));
 const bins=cleaningBins.map(p=>{
  const body=new T.Group();body.position.set(p.x,0,p.z);body.rotation.y=p.yaw;group.add(body);
  const fallback=new T.Group();fallback.name='cleanup-bin-fallback';body.add(fallback);
  box(fallback,darkGreen,0,.095,0,.64,.10,.5);
  for(const side of [-1,1]){
   box(fallback,binGreen,0,.533,side*.272,.72,.89,.038);
   box(fallback,binGreen,side*.351,.533,0,.042,.89,.55);
   const wheel=attach(fallback,shape(new T.CylinderGeometry(.087,.087,.05,12)),rubber,side*.325,.093,-.235);wheel.rotation.z=Math.PI/2;
  }
  attach(fallback,liner,bag,0,0,0);box(fallback,plastic,0,.725,0,.63,.05,.47);
  for(const [i,m]of [mat(0xa78c61),plastic,mat(0xb0a8a0)].entries()){
   const wad=attach(fallback,bagContents,m,(i-1)*.16,.80,.055-i%2*.14);wad.scale.set(1,.71,.95);wad.rotation.z=i*.7;
  }
  attach(fallback,sign,pictogram,0,.59,.295);
  const lid=new T.Group();lid.position.set(0,1.008,-.31);fallback.add(lid);
  box(lid,rim,0,0,.31,.79,.053,.65);box(lid,binGreen,0,.037,.31,.72,.052,.58);box(lid,darkGreen,0,.071,.51,.20,.022,.05);
  return {body,fallback,lid,importedLid:null};
 });
 loadCleaningBin().then(source=>{
  if(disposed)return;
  for(const bin of bins){
   const model=source.clone(true);
   model.name='cleanup-green-bin-import';
   bin.importedLid=model.getObjectByName('bin-hinge');
   bin.importedLid.rotation.x=Math.PI/2+bin.lid.rotation.x;
   const foldedBag=attach(model,liner,bag,0,.012,.014);
   // Keep the widest folds inside the tapered shell below the rim.
   foldedBag.scale.set(.54,.687,.69);
   const contents=attach(model,bagContents,plastic,0,.646,.045);
   contents.scale.set(1.05,.38,.87);
   bin.body.add(model);
   // The imported front slopes forward as it rises. Keep the mark on the
   // bin body, a few millimetres clear of the shell as the lid swings.
   const badge=attach(bin.body,sign,pictogram,0,.56,.264);
   badge.name='cleanup-sort-mark';badge.rotation.x=.02644;
   badge.scale.setScalar(1.26);badge.castShadow=false;
   bin.fallback.visible=false;
  }
 }).catch(error=>console.warn('Classroom cleanup bin could not load',error));
 const held=new Map();
 function update(state,dt){
  const users=state.students||[],owned=new Set(users.map(p=>p.broomHook).filter(i=>i!=null));
  hooks.forEach((h,i)=>h.tool.visible=!owned.has(i));
  bins.forEach(({lid,importedLid},i)=>{
   const opened=state.cleanup?.bins[i],age=opened==null?Infinity:state.sceneElapsed-opened;
   const open=state.cleanup?.searching?.[i]||(age>=0&&age<3);
   const angle=open?-1.74:0;
   lid.rotation.x=T.MathUtils.damp(lid.rotation.x,angle,12,dt);
   if(importedLid)importedLid.rotation.x=Math.PI/2+lid.rotation.x;
  });
  for(const tool of held.values())tool.visible=false;
  for(const actor of users){
   const pose=actor.broomPose;if(!pose||pose.occupied||actor.visible===false)continue;
   let tool=held.get(actor.id);if(!tool){tool=newBroom(actor.id===state.player?.id?'local':true);group.add(tool);held.set(actor.id,tool);}
   const frame=broomFrame(pose);tool.visible=true;tool.position.copy(frame.origin);tool.quaternion.copy(frame.rotation);
  }
 }
 function targets(state){
  const p=state.player,list=[];
  hooks.forEach((h,i)=>{if(h.tool.visible&&p.broomHook==null||p.broomHook===i)list.push({object:h.holder,kind:'clean-hook',id:'hook-'+i});});
  bins.forEach(({body},i)=>{
   if(!lockedBin(state,i)&&state.cleanup?.ready?.[i]!==false)list.push({object:body,kind:'clean-bin',id:'bin-'+i});
  });
  return list;
 }
 return {group,update,targets,dispose(){disposed=true;mounts.length=0;group.removeFromParent();for(const g of geometry)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();}};
}
