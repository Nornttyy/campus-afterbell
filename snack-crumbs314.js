import {isDrink} from './supply-list439.js?v=campus-439&rev=439';
import {Box3,Color,Matrix4,DodecahedronGeometry,DynamicDrawUsage,InstancedMesh,MeshLambertMaterial,Object3D,Vector3} from './vendor/three.module.js';

// Only consumable food. A gum bubble, a plate being tipped into the pot,
// an energy orb and an empty wrapper each have their own behaviour.
const palette={
 dragonFruit:[0xe61568,0xf75696,0xffcedf],
 coconutPowder:[0x251a12,0x644133,0x322326],
 steamedBun:[0xf6dab8,0xe9c9a6,0xfff1df],
 cakeSlice:[0xf9d481,0xfee3d3,0xda3847],
 drumstick:[0xb1541d,0xfabe62,0xe88730],
 fries:[0xf5b133,0xfde38f,0xdb8c21],
 friedChicken:[0xe78323,0x923e19,0xffba56],
 invisibility:[0x56c3e4,0x7df5fa,0xd1faff],
 shrink:[0x9760ef,0xdba3ff,0xe2c6fc],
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
// The root is a grip pivot. Its children include any character-specific
// fitting, e.g. a shorter can or a rotated serving. Measure it once per
// mounted model, in its own space, never from a world-aligned box.
const outlets=new WeakMap();
function outlet(prop,kind){
 if(prop.userData.biteOrigin)return prop.userData.biteOrigin;
 const part=prop.children[0]||prop;
 const previous=outlets.get(prop);
 if(previous?.part===part&&previous.kind===kind)return previous.position;
 prop.updateWorldMatrix(true,true);
 const inverse=new Matrix4().copy(prop.matrixWorld).invert();
 const transform=new Matrix4(),bounds=new Box3(),vertex=new Vector3(),tip=new Vector3(0,-Infinity,0);
 prop.traverse(node=>{
  const positions=node.geometry?.attributes?.position;
  if(!positions)return;
  transform.multiplyMatrices(inverse,node.matrixWorld);
  for(let i=0;i<positions.count;i++){
   vertex.fromBufferAttribute(positions,i).applyMatrix4(transform);
   bounds.expandByPoint(vertex);
   if(vertex.y>tip.y)tip.copy(vertex);
  }
 });
 if(bounds.isEmpty())return null;
 const position=bounds.getCenter(new Vector3());
 position.y=bounds.max.y;
 if(isDrink(kind)){
  // Lid opening opposite the lifted pull tab, slightly below the rim.
  position.z-=(bounds.max.z-bounds.min.z)*.18;
  position.y-=(bounds.max.y-bounds.min.y)*.021;
 }else if(kind==='lunch'){
  // Food comes from the lip of the box, clear of the design on the lid.
  position.z-=(bounds.max.z-bounds.min.z)*.47;
 }else if(kind==='banana'||kind==='hotpotBite'){
  // The high point of a curved or irregular piece isn't over its centre.
  position.copy(tip);
 }
 outlets.set(prop,{part,kind,position});
 return position;
}
export function createSnackCrumbs(scene,camera,getActor,viewAnchor){
 const geometry=new DodecahedronGeometry(1,0),material=new MeshLambertMaterial({flatShading:true});
 function batch(parent,name,limit){
  const mesh=new InstancedMesh(geometry,material,limit);
  mesh.name=name;
  mesh.visible=mesh.frustumCulled=false;
  mesh.count=0;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.setColorAt(0,new Color());
  mesh.instanceColor.setUsage(DynamicDrawUsage);
  parent.add(mesh);
  return mesh;
 }
 const mesh=batch(scene,'snack-crumbs',capacity);
 // Follow the same depth pass as the hands, even as the view anchor
 // switches between the desk scene and the first-person overlay.
 const localMesh=viewAnchor?batch(viewAnchor,'held-food-crumbs',12):mesh;
 const pieces=[],streams=new Map(),model=new Object3D(),inverseAnchor=new Matrix4();
 const point=new Vector3(),right=new Vector3(),up=new Vector3(),toward=new Vector3();
 let count=0,time=null,map=null,seed=1;
 function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 }
 function clear(){
  streams.clear();time=null;count=mesh.count=localMesh.count=0;mesh.visible=localMesh.visible=false;
 }
 function scatter(stream,local,birth){
  if(count>=capacity)return;
  const p=pieces[count]??={start:new Vector3(),v:new Vector3(),size:new Vector3(),color:new Color()};
  count++;
  const kind=stream.kind,drink=isDrink(kind);
  p.local=local;
  const radius=(local?.0039:.006)*(1+random()*.76);
  // Spread successive pieces around the food. Change the phase per
  // student and jitter the angles to avoid a visible rotating pattern.
  stream.angle+=2.4+(random()-.5)*.94;
  p.v.copy(right).multiplyScalar(Math.cos(stream.angle)).addScaledVector(up,Math.sin(stream.angle));
  p.start.copy(point);
  p.v.multiplyScalar((local?.218:.42)*(.82+.5*random()))
   .addScaledVector(toward,(local?.14:.17)*(.7+random()*.6));
  if(local&&viewAnchor){
   p.start.applyMatrix4(inverseAnchor);
   const speed=p.v.length();
   p.v.transformDirection(inverseAnchor).multiplyScalar(speed);
  }
  p.birth=birth;p.phase=random()*6.28;p.spin=(random()-.5)*26;
  p.color.setHex(palette[kind][Math.floor(random()*3)]);
  if(drink)p.size.set(.88,1.19,.93);
  else p.size.set(1.3,.48+random()*.36,.89);
  p.size.multiplyScalar(radius);
 }
 function emit(id,kind,local,now,prop){
  if(!Object.hasOwn(palette,kind)||!prop)return;
  for(let node=prop;node;node=node.parent)if(!node.visible)return;
  let stream=streams.get(id);
  if(!stream||stream.kind!==kind){
   stream={kind,next:now,angle:random()*Math.PI*2};streams.set(id,stream);
  }
  stream.active=true;
  if(now<stream.next)return;
  const origin=outlet(prop,kind);
  if(!origin)return;
  prop.localToWorld(point.copy(origin));
  if(local&&viewAnchor)inverseAnchor.copy(viewAnchor.matrixWorld).invert();
  // Don't replay missed mouthfuls after an inactive tab or a late packet.
  if(now-stream.next>.18)stream.next=now;
  while(stream.next<=now){
   scatter(stream,local,stream.next);
   stream.next+=period*(.78+.44*random());
  }
 }
 const eating=s=>s?.eating&&!s.caught&&!s.still&&!s.hiddenInShadow&&!(s.stunLeft>0)&&(!s.captivity||s.captivity==='free');
 function update(state,localFood){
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
   emit(player.id,state.selected,true,now,localFood);
  for(const s of state.students||[]){
   if(s.id===player?.id||s.visible===false||!s.carrying||!eating(s))continue;
   emit(s.id,s.heldAction,false,now,getActor(s.id)?.getHeldFood?.(s.heldAction));
  }
  for(const [id,stream] of streams)if(!stream.active)streams.delete(id);
  mesh.count=localMesh.count=0;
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
   const target=p.local?localMesh:mesh,index=target.count++;
   target.setMatrixAt(index,model.matrix);target.setColorAt(index,p.color);
   i++;
  }
  finish(mesh);
  if(localMesh!==mesh)finish(localMesh);
 }
 function finish(batch){
  batch.visible=batch.count>0;
  if(batch.visible)batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true;
 }
 return {update,dispose(){
  clear();mesh.removeFromParent();mesh.dispose();
  if(localMesh!==mesh){localMesh.removeFromParent();localMesh.dispose();}
  geometry.dispose();material.dispose();
 }};
}
