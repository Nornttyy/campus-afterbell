import {Color,DodecahedronGeometry,DynamicDrawUsage,InstancedMesh,MeshLambertMaterial,Object3D,Vector3} from './vendor/three.module.js';

// Only consumable food. A gum bubble, a plate being tipped into the pot,
// an energy orb and an empty wrapper each have their own behaviour.
const palette={
 drink:[0x411e0c,0x633016,0x32190f],
 chips:[0xf9bc43,0xe3962a,0xffdc79],
 snack:[0xab4218,0xe57626,0xf29a39],
 noodles:[0xf4bd60,0xffdd8a,0xca8130],
 banana:[0xffe097,0xf6c350,0xffecbc],
 burger:[0xc57630,0xf4b950,0x834424],
 lunch:[0xeeb36b,0xffedcb,0xa85226],
 hotpotBite:[0xa33414,0xda601d,0xed8c38]
};
const capacity=320,period=.062,lifetime=.30;
export function createSnackCrumbs(scene,camera,getActor){
 const mesh=new InstancedMesh(new DodecahedronGeometry(1,0),new MeshLambertMaterial({flatShading:true}),capacity);
 mesh.name='snack-crumbs';
 mesh.visible=mesh.frustumCulled=false;
 mesh.count=0;
 mesh.instanceMatrix.setUsage(DynamicDrawUsage);
 mesh.setColorAt(0,new Color());
 mesh.instanceColor.setUsage(DynamicDrawUsage);
 scene.add(mesh);
 const pieces=[],streams=new Map(),mouths=new WeakMap(),model=new Object3D();
 const point=new Vector3(),right=new Vector3(),up=new Vector3(),toward=new Vector3();
 let count=0,time=null,map=null,seed=1;
 function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 }
 function clear(){
  streams.clear();time=null;count=mesh.count=0;mesh.visible=false;
 }
 // Static lip position in the skinned model's bind pose. Transform once
 // into bone space so it follows a nod, a head turn or a moving bus.
 function mouth(actor,head){
  let offset=mouths.get(head);
  if(!offset){
   offset=new Vector3(.13,.046,-.014);
   actor.group?.traverse(mesh=>{
    if(!mesh.isSkinnedMesh||!mesh.userData.cast300||!mesh.userData.unitScale)return;
    const index=mesh.skeleton.bones.indexOf(head);
    if(index<0)return;
    offset.set(0,712,132).multiplyScalar(mesh.userData.unitScale*.00145)
     .applyMatrix4(mesh.bindMatrix).applyMatrix4(mesh.skeleton.boneInverses[index]);
   });
   mouths.set(head,offset);
  }
  head.localToWorld(point.copy(offset));
 }
 function scatter(stream,local,birth){
  if(count>=capacity)return;
  const p=pieces[count]??={start:new Vector3(),v:new Vector3(),size:new Vector3(),color:new Color()};
  count++;
  const kind=stream.kind,drink=kind==='drink';
  const radius=(local?.0031:.006)*(1+random()*.76);
  // Spread successive pieces around the mouth. Change the phase per
  // student and jitter the angles to avoid a visible rotating pattern.
  stream.angle+=2.4+(random()-.5)*.94;
  p.v.copy(right).multiplyScalar(Math.cos(stream.angle)).addScaledVector(up,Math.sin(stream.angle));
  p.start.copy(point).addScaledVector(p.v,local?.013:.025);
  p.v.multiplyScalar((local?.15:.42)*(.82+.5*random()))
   .addScaledVector(toward,(random()-.5)*(local?.10:.28));
  p.birth=birth;p.phase=random()*6.28;p.spin=(random()-.5)*26;
  p.color.setHex(palette[kind][Math.floor(random()*3)]);
  if(drink)p.size.set(.88,1.19,.93);
  else p.size.set(1.3,.48+random()*.36,.89);
  p.size.multiplyScalar(radius);
 }
 function emit(id,kind,local,now){
  if(!Object.hasOwn(palette,kind))return;
  let stream=streams.get(id);
  if(!stream||stream.kind!==kind){
   stream={kind,next:now,angle:random()*Math.PI*2};streams.set(id,stream);
  }
  stream.active=true;
  if(now<stream.next)return;
  if(local){
   point.set(.009,-.014,-.255).applyMatrix4(camera.matrixWorld);
  }else{
   const actor=getActor(id),head=actor?.bones?.Head;
   if(!head||actor.group?.visible===false||actor.group?.parent?.visible===false){
    stream.next=now+period;return;
   }
   mouth(actor,head);
  }
  // Don't replay missed mouthfuls after an inactive tab or a late packet.
  if(now-stream.next>.18)stream.next=now;
  while(stream.next<=now){
   scatter(stream,local,stream.next);
   stream.next+=period*(.78+.44*random());
  }
 }
 const eating=s=>s?.eating&&!s.caught&&!s.still&&!s.hiddenInShadow&&!(s.stunLeft>0)&&(!s.captivity||s.captivity==='free');
 function update(state){
  if(!state||state.status!=='playing'||state.stage!=='class'){clear();return;}
  const now=state.sceneElapsed??state.elapsed;
  if(!Number.isFinite(now)){clear();return;}
  if(state.map!==map||now<time){clear();map=state.map;}
  if(state.paused)return;
  time=now;
  if(camera)camera.updateWorldMatrix(true,false);
  right.set(1,0,0);up.set(0,1,0);toward.set(0,0,1);
  if(camera){
   right.transformDirection(camera.matrixWorld);
   up.transformDirection(camera.matrixWorld);
   toward.transformDirection(camera.matrixWorld);
  }
  for(const stream of streams.values())stream.active=false;
  const player=state.player;
  if(state.role==='student'&&camera&&eating(player)&&state.drawer?.drawnSlot!=null)
   emit(player.id,state.selected,true,now);
  for(const s of state.students||[]){
   if(s.id===player?.id||s.visible===false||!s.carrying||!eating(s))continue;
   emit(s.id,s.heldAction,false,now);
  }
  for(const [id,stream] of streams)if(!stream.active)streams.delete(id);
  for(let i=0;i<count;){
   const p=pieces[i],age=now-p.birth;
   if(age>=lifetime-1e-7){
    pieces[i]=pieces[--count];pieces[count]=p;
    continue;
   }
   model.position.copy(p.start).addScaledVector(p.v,age);
   model.rotation.set(p.phase+age*p.spin,p.phase*.7,age*p.spin*.81);
   model.scale.copy(p.size).multiplyScalar(Math.min(1,(lifetime-age)/.135));
   model.updateMatrix();
   mesh.setMatrixAt(i,model.matrix);mesh.setColorAt(i,p.color);
   i++;
  }
  mesh.count=count;mesh.visible=count>0;
  if(count)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
 }
 return {update,dispose(){
  clear();mesh.removeFromParent();mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();
 }};
}
