import {isEnergy} from './workshop-items309.js?v=campus-309&rev=309';
import {World, SAPBroadphase, ObjectCollisionMatrix, Body, Vec3, Box, Sphere, Cylinder, Quaternion, Plane} from './vendor/cannon-es-0.20.0.min.js';
import {POT_MOUTH,ingredientAim,catchIngredient} from './hotpot-rules94.js?v=campus-334&rev=465';
import {projectileVolumes} from './smoke-physics.js?v=campus-334&rev=465';
import {mapBounds, mapKind, podiumForMap, CLASS_TURN, turnedClass, floorTiles} from './classroom-layout.js?v=campus-334&rev=465';
import {BUS,busPropDeck} from './bus-layout86.js?v=campus-299&rev=464';
import {BASIN} from './pool-layout.js?v=campus-117&rev=180';

import {GROUND_ITEM_ANCHOR as anchorHeight} from './ground-item-size191.js?v=campus-274&rev=274';
const worlds=new WeakMap(), step=1/120,gravity=9.81,drag=.18;
// Launch the food as a single serving. Solve the initial velocity once, using
// the same drag and gravity as the loose-item world. Screens, walls, other
// throws and the table itself can all interrupt the arc after release.
export function launchIngredient(round,p,item){
 const pot=ingredientAim(round,p);
 item.tossed=true;item.yaw=p.yaw||0;
 if(item.action==='hotpotPlate')item.looseServing=true;
 if(pot){
  const dx=pot.x-item.x,dz=pot.z-item.z,seconds=.33+Math.hypot(dx,dz)*.074;
  item.tossDuration=seconds;
  const k=-Math.log(1-drag),travel=-Math.expm1(-k*seconds)/k;
  item.vx=dx/travel;item.vz=dz/travel;
  item.vy=(POT_MOUTH.height+anchorHeight+.045-item.y+gravity*(seconds-travel)/k)/travel+gravity*step*.5;
 }else{
  const angle=Math.min(1.17,.45-(p.pitch||0)),speed=7.9;
  item.vx=Math.sin(item.yaw)*Math.cos(angle)*speed;
  item.vz=Math.cos(item.yaw)*Math.cos(angle)*speed;
  item.vy=Math.sin(angle)*speed;
 }
 round._events.push({type:'ingredient-throw',studentId:p.id,x:item.x,y:item.y,z:item.z});
}
const weights={drink:.33,burger:.145,phone:.175,lunch:.27,snack:.035,noodles:.045,chips:.04,gum:.013,foodWaste:.008,hotpotPlate:.20,hotpotBite:.025};
const sideways=new Quaternion().setFromAxisAngle(new Vec3(1,0,0),Math.PI/2);
const centerOffset=new Vec3(),offset=new Vec3();
function solid(world,x,y,z,w,h,d){
 const body=new Body({mass:0,position:new Vec3(x,y,z),shape:new Box(new Vec3(w/2,h/2,d/2))});
 world.addBody(body);return body;
}
function block(world,b,lo,hi){
 return solid(world,(b.minX+b.maxX)/2,(lo+hi)/2,(b.minZ+b.maxZ)/2,b.maxX-b.minX,hi-lo,b.maxZ-b.minZ);
}
function terrain(world,map,layout=null){
 const b=mapBounds(map),kind=mapKind(map),floor=new Body({mass:0,shape:new Plane()});
 floor.quaternion.setFromEuler(-Math.PI/2,0,0);floor.position.y=kind==='pool'?-BASIN.depth:0;world.addBody(floor);
 for(const x of [b.minX-.25,b.maxX+.25])solid(world,x,4,(b.minZ+b.maxZ)/2,.5,12,b.maxZ-b.minZ+1);
 for(const z of [b.minZ-.25,b.maxZ+.25])solid(world,(b.minX+b.maxX)/2,4,z,b.maxX-b.minX+1,12,.5);
 if(kind==='pool'){
  const v=BASIN;
  for(const part of [{...b,maxX:v.minX},{...b,minX:v.maxX},{minX:v.minX,maxX:v.maxX,minZ:b.minZ,maxZ:v.minZ},{minX:v.minX,maxX:v.maxX,minZ:v.maxZ,maxZ:b.maxZ}])block(world,part,-v.depth,0);
 }else if(kind==='bus'){
  block(world,BUS.body,0,BUS.low);
  const ramp=(r,low,high,alongX)=>{
   const run=alongX?r.maxX-r.minX:r.maxZ-r.minZ,diff=high-low,length=Math.hypot(run,diff),thick=.10,angle=Math.atan2(diff,run);
   const body=solid(world,(r.minX+r.maxX)/2,(low+high)/2-thick/(2*Math.cos(angle)),(r.minZ+r.maxZ)/2,alongX?length:r.maxX-r.minX,thick,alongX?r.maxZ-r.minZ:length);
   body.quaternion.setFromEuler(alongX?0:angle,0,alongX?-angle:0);body.aabbNeedsUpdate=true;
  };
  for(const s of BUS.flights)ramp(s,s.rise>0?BUS.high:BUS.low,s.rise>0?BUS.low:BUS.high,true);
  ramp({...BUS.entry,minZ:BUS.body.maxZ},0,BUS.low,false);
 }else if(!['toilet','dorm','playground'].includes(kind)){
  const turn=turnedClass(map),stage=podiumForMap(map,layout);
  function slab(extra,top){
   const z=(stage.front+stage.back-extra)/2;
   solid(world,turn?CLASS_TURN.x:0,top/2,turn?CLASS_TURN.z-z:z,(stage.halfWidth+extra)*2,top,stage.back-stage.front+extra);
  }
  if(stage.tread)slab(stage.tread,stage.height/2);
  slab(0,stage.height);
 }else if(kind==='playground')for(const tile of floorTiles(map,layout))if(tile.height>0)block(world,tile,0,tile.height);
}
// On the coach there are hundreds of fixed surfaces but usually only
// one moving drop. Skip static/static pairs before running Cannon's
// sweep. Keep the axis order, bounds checks and contact ordering intact.
class LooseBroadphase extends SAPBroadphase {
 collisionPairs(world,first,second){
  const list=this.axisList,n=list.length;
  if(this.dirty){this.sortList();this.dirty=false;}
  const moving=this.moving??=[];
  moving.length=0;
  for(let i=0;i<n;i++)if(list[i].type!==Body.STATIC)moving.push(i);
  let cursor=0;
  for(let i=0;i<n;i++){
   const a=list[i],fixed=a.type===Body.STATIC;
   if(!fixed)cursor++;
   const end=fixed?moving.length:n;
   for(let j=fixed?cursor:i+1;j<end;j++){
    const b=list[fixed?moving[j]:j];
    if(!this.needBroadphaseCollision(a,b))continue;
    if(!SAPBroadphase.checkBounds(a,b,this.axisIndex))break;
    this.intersectionTest(a,b,first,second);
   }
  }
 }
}
function createWorld(round){
 const world=new World({gravity:new Vec3(0,-gravity,0),allowSleep:true});
 world.broadphase=new LooseBroadphase(world);
 // Sparse contacts avoid clearing a triangle of N² entries at 120 Hz.
 world.collisionMatrix=new ObjectCollisionMatrix();
 world.collisionMatrixPrevious=new ObjectCollisionMatrix();
 world.solver.iterations=18;world.solver.tolerance=1e-6;
 Object.assign(world.defaultContactMaterial,{friction:.52,restitution:.10,contactEquationStiffness:2e7});
 terrain(world,round.map,round.layout);
 const state={world,items:new Map(),tosses:new Map(),statics:new Map(),volumes:null,time:0};
 worlds.set(round.groundItems,state);return state;
}
function wakeNear(state,body){
 if(body.aabbNeedsUpdate)body.updateAABB();
 const {lowerBound:a,upperBound:b}=body.aabb;
 for(const other of state.items.values()){
  if(other.mass===0||other.sleepState!==Body.SLEEPING)continue;
  if(other.position.x>a.x-.4&&other.position.x<b.x+.4&&other.position.z>a.z-.4&&other.position.z<b.z+.4)other.wakeUp();
 }
}
function syncMap(state,volumes){
 if(state.volumes===volumes)return;
 const next=new Set();
 for(const b of volumes){
  if(!(b.maxX>b.minX&&b.maxY>b.minY&&b.maxZ>b.minZ))continue;
  const key=[b.minX,b.maxX,b.minY,b.maxY,b.minZ,b.maxZ].join('/');
  next.add(key);
  if(!state.statics.has(key)){const body=block(state.world,b,b.minY,b.maxY);state.statics.set(key,body);wakeNear(state,body);}
 }
 for(const [key,body] of state.statics)if(!next.has(key)){wakeNear(state,body);state.world.removeBody(body);state.statics.delete(key);}
 state.volumes=volumes;
}
function attachShape(body,item,w,h,d){
 const kind=item.action==='foodWaste'&&item.dish==='drink'?'drink':item.action;
 if(isEnergy(kind)||kind==='hotpotBite'&&item.dish==='meatball'){body.addShape(new Sphere(Math.min(w,h,d)/2));return;}
 if(['drink','smoke','flash','pen'].includes(kind)){
  body.addShape(new Cylinder(Math.min(w,h)/2,Math.min(w,h)/2,d,16),undefined,sideways);return;
 }
 if(kind==='burger'||kind==='hotpotBite'&&item.dish==='lotus'){
  body.addShape(new Cylinder(Math.min(w,d)*.46,Math.min(w,d)*.49,h,14));return;
 }
 if(kind==='banana'||kind==='bananaPeel'){
  const r=Math.min(w*.21,d*.24,h/2);
  for(const sign of [-1,0,1])body.addShape(new Sphere(r),new Vec3(sign*(w/2-r),sign===0?-(h/2-r):h/2-r,(sign===0?-1:1)*(d/2-r)*.65));
  return;
 }
 body.addShape(new Box(new Vec3(w/2,h/2,d/2)));
}
function addItem(state,item,extent){
 const [w,h,d]=extent(item).map(mm=>mm/1000);
 const fixture=!Number.isFinite(item.age)&&item.settled;
 const body=new Body({mass:fixture?0:weights[item.action]??.065,allowSleep:true,sleepSpeedLimit:.095,sleepTimeLimit:.48,
  linearDamping:drag,angularDamping:.35});
 attachShape(body,item,w,h,d);
 body.quaternion.setFromEuler(item.spinX||0,item.yaw||0,item.spinZ||0,'YXZ');
 body.anchorOffset=new Vec3(0,h/2-anchorHeight,0);
 body.quaternion.vmult(body.anchorOffset,offset);body.position.set(item.x+offset.x,item.y+offset.y,item.z+offset.z);
 body.velocity.set(item.vx||0,item.vy||0,item.vz||0);
 const speed=Math.hypot(body.velocity.x,body.velocity.z);
 // The dispenser slides goods off a shelf with very little spin. A
 // hand throw here would flip the longest packets into the lower lip.
 const dispensing=item.origin?.startsWith('playground-vending-');
 const spin=dispensing?speed*.14:speed;
 // Curved fruit tips off the shelf and uncurls towards the ground.
 if(item.tossed){
  body.angularVelocity.set(0,item.looseServing ? .85 : 3.2,0);
  state.tosses.set(item,{body,rim:POT_MOUTH.height+h/2+.05});
 }else if(dispensing&&item.action==='banana'&&spin)body.angularVelocity.set(-Math.cos(item.yaw)*3.54,0,Math.sin(item.yaw)*3.54);
 else if(spin)body.angularVelocity.set(Math.cos(item.yaw)*spin*3,spin*.7,Math.sin(item.yaw)*spin*2.4);
 state.world.addBody(body);state.items.set(item,body);
}
function checkPots(round,state){
 for(const [item,{body,rim}] of state.tosses){
  const a=body.previousPosition,b=body.position;
  if(a.y>=rim&&b.y<rim){
   const t=(a.y-rim)/(a.y-b.y);
   if(catchIngredient(round,item,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)){
    round.groundItems.delete(item.id);
    state.world.removeBody(body);state.items.delete(item);
   }
  }else if(body.sleepState!==Body.SLEEPING&&item.age<3)continue;
  // Misses remain ordinary loose food with their original serving size.
  delete item.tossed;delete item.tossDuration;state.tosses.delete(item);
 }
}
export function simulateLooseItems(round,delta,extent){
 let state=worlds.get(round.groundItems);
 if(!state){if(!round.groundItems.size||[...round.groundItems.values()].every(i=>i.settled))return;state=createWorld(round);}
 syncMap(state,projectileVolumes(round.map,round.layout));
 for(const [item,body] of state.items)if(round.groundItems.get(item.id)!==item){wakeNear(state,body);state.world.removeBody(body);state.items.delete(item);state.tosses.delete(item);}
 for(const item of round.groundItems.values())if(!state.items.has(item))addItem(state,item,extent);
 let active=false;
 for(const body of state.items.values())if(body.mass&&body.sleepState!==Body.SLEEPING){active=true;break;}
 if(!active){state.time=0;return;}
 state.time+=delta;
 while(state.time+1e-9>=step){state.world.step(step);if(state.tosses.size)checkPots(round,state);state.time-=step;}
 for(const [item,body] of state.items){
  if(!body.mass)continue;
  body.quaternion.vmult(body.anchorOffset,centerOffset);
  item.x=body.position.x-centerOffset.x;item.y=body.position.y-centerOffset.y;item.z=body.position.z-centerOffset.z;
  if(round.map==='bus')item.busDeck=busPropDeck(body.position);
  item.vx=body.velocity.x;item.vy=body.velocity.y;item.vz=body.velocity.z;
  item.rotation??=[0,0,0,1];
  const q=body.quaternion;item.rotation[0]=q.x;item.rotation[1]=q.y;item.rotation[2]=q.z;item.rotation[3]=q.w;
  item.age+=delta;item.settled=body.sleepState===Body.SLEEPING;
 }
}
export function distanceToItem(eye,item,dimensions){
 const [w,h,d]=dimensions,point=new Vec3(eye.x-item.x,eye.y-item.y,eye.z-item.z);
 const q=item.rotation?new Quaternion(...item.rotation):new Quaternion().setFromEuler(0,item.yaw||0,0);
 q.conjugate().vmult(point,point);point.y-=h/2000-anchorHeight;
 return Math.hypot(Math.max(0,Math.abs(point.x)-w/2000),Math.max(0,Math.abs(point.y)-h/2000),Math.max(0,Math.abs(point.z)-d/2000));
}

// A workshop force must reach the live rigid body, including settled items.
export function driveLoose(round,item,x,y,z){
 if(item.action==='plunger'||item.litterSite)return;
 const body=worlds.get(round.groundItems)?.items.get(item);
 if(body&&!body.mass)return;
 Object.assign(item,{vx:x,vy:y,vz:z,settled:false});
 if(body){body.wakeUp();body.velocity.set(x,y,z);}
}
