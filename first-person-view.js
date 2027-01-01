import {CARRY_LIFT} from './teacher-hand-pose278.js?v=campus-281&rev=445';
import {teacherViewHeight,STUDENT_VIEW_HEIGHT} from './camera-height58.js?v=campus-83&rev=372';
import {TEACHER_RUN_SPEED} from './movement55.js?v=campus-299&rev=449';
import {CRAWL_TUNING,CRAWL_CYCLE} from './crawl-profile.js?v=campus-83&rev=424';
import {HALL} from './campus-ends.js?v=campus-101&rev=449';
import * as T from './vendor/three.module.js';
import {setCharacterNight} from './character-materials.js?v=campus-334&rev=449';
// Hands follow horizontal body turns, never camera pitch. Seated/restrained
// hands keep their body heading while the player looks around.
export function sampleFirstPersonMotion(previous,player,time,cutAfterStop=false){
 const seated=player?.seated!==false,restricted=Boolean(player?.caught||['carried','bound','stunned'].includes(player?.captivity));
 const locked=seated||restricted,yaw=Number.isFinite(player?.yaw)?player.yaw:0;
 const reset=!previous||!Number.isFinite(time)||time<previous.time;
 const dt=reset?0:Math.max(0,Math.min(.25,time-previous.time));
 const distance=reset?0:Math.hypot((player.x||0)-previous.x,(player.z||0)-previous.z);
 // A legitimate 250 ms sprint step covers 0.84 m. Reject relocations
 // against the normal speed envelope while allowing batched network updates.
 const limit=Math.max(.5,TEACHER_RUN_SPEED*dt+.02);
 const travelled=!locked&&dt>0&&distance<=limit?distance:0;
 // Physics snapshots arrive at a fixed rate. Smooth measured speed so the
 // intervening render frames do not falsely alternate walking and stopping.
 const rawSpeed=dt>0?Math.min(6,travelled/dt):0;
 const speed=reset||locked?0:dt>0?T.MathUtils.damp(previous.speed||0,rawSpeed,12,dt):previous.speed||0;
 // Position samples can repeat between network ticks. Give a step a
 // short grace period without letting the speed filter play another swing
 // in place. The clip, gait phase and camera are left alone.
 const stationary=(reset||locked||distance>limit) ? .1 : travelled>1e-5 ? 0 : (previous.stationary??0)+dt;
 const crawl=Boolean(!locked&&player.crouched);
 const amount=reset||(cutAfterStop&&stationary>=.1-1e-6)?0:T.MathUtils.damp(previous.amount,speed>.015?Math.min(1,speed/1.4):0,10,dt);
 // Ignore time spent pressing against a leg or wall. A reverse step
 // runs the same support cycle in reverse instead of paddling forward.
 const goal=Number(crawl),prior=reset||locked?goal:previous.crawlBlend;
 const step=dt/CRAWL_TUNING.transition;
 const crawlBlend=Math.abs(prior-goal)<=step+1e-7?goal:prior+(crawl?step:-step);
 const crawlTransition=prior>0||crawl;
 const forward=travelled?Math.sin(yaw)*(player.x-previous.x)+Math.cos(yaw)*(player.z-previous.z):0;
 const crawlPhase=reset||!crawl?0:(previous.crawlPhase??0)+(forward<-.20*travelled?-travelled:travelled)/CRAWL_CYCLE;
 const bodyYaw=locked?(seated?(player.seatYaw||0):previous?.locked?previous.bodyYaw:previous?.yaw??yaw):yaw;
 return{x:player?.x||0,z:player?.z||0,time,yaw,locked,bodyYaw,speed,stationary,amount,crawlBlend,crawlTransition,crawlPhase,phase:(previous?.phase||0)+(travelled*(crawl?11:4.1))};
}
export function firstPersonEyeHeight(player,role='student'){
 if(player?.small&&!player.seated&&Number.isFinite(player.eyeHeight))return player.eyeHeight;
 if(player?.onBed)return Number.isFinite(player.eyeHeight)?player.eyeHeight:.23;
 if(player?.stunLeft>0||player?.captivity==='stunned')return role==='teacher'?1.12:1.05;
 const height=role==='teacher'?teacherViewHeight(player):player?.seated!==false?1.43:player.crouched?CRAWL_TUNING.eyeHeight:STUDENT_VIEW_HEIGHT;
 return height+(player?.captivity==='carried'?CARRY_LIFT:player?.captivity==='bound'?.20:0);
}
// The foreground draw has its own depth buffer, but its coordinates are
// already in world space. Mirror the campus lights without reparenting them.
// All fixtures, including the initially hidden night lights, exist at setup.
function shareLights(world,scene){
 const fixtures=[];
 world.traverse(source=>{
  if(!source.isLight)return;
  const view=source.clone(false);
  view.matrixAutoUpdate=view.matrixWorldAutoUpdate=false;
  if(source.target)view.target=source.target;
  if(source.shadow)view.shadow=source.shadow;
  scene.add(view);
  fixtures.push({source,view});
 });
 // The dorm's walls, blankets and timber reflect light up close. Blend
 // that return into the foreground copy only, so fingers and props share
 // a light field and the night sky still drives their brightness.
 const linen=new T.Color('#efb4a9'),timber=new T.Color('#9d604b');
 const beamReturn=new T.Color('#ffbe83'),hallSky=new T.Color('#ffe3c4'),hallFloor=new T.Color('#e7b48a');
 return (excluded,dorm,x)=>{
  const hall=dorm?T.MathUtils.smoothstep(Math.min(x-HALL.minX,HALL.maxX-x),-.90,.66):0;
  const torch=dorm&&excluded?.isSpotLight&&excluded.visible&&excluded.intensity>0;
  for(const {source,view} of fixtures){
   // Respect whole fixtures being hidden, e.g. the blackout window group.
   let node=source;
   while(node&&node!==world&&node.visible)node=node.parent;
   view.visible=node===world&&source!==excluded&&source.intensity>0;
   if(!view.visible)continue;
   view.matrixWorld.copy(source.matrixWorld);
   view.intensity=source.intensity;
   view.color.copy(source.color);
   if(source.groundColor)view.groundColor.copy(source.groundColor);
   if(dorm&&source.isHemisphereLight){
    // The teacher's own beam points away from the hand. Keep excluding
    // direct light and allow only a warmer return on upward-facing skin.
    view.color.lerp(torch?beamReturn:linen,.91).lerp(hallSky,hall*.85);
    view.groundColor.lerp(timber,.92).lerp(hallFloor,hall*.85);
    view.intensity*=torch?1.21+.92*hall:.74+.46*hall;
   }
   if(source.isSpotLight||source.isPointLight){
    view.distance=source.distance;view.decay=source.decay;
    if(source.isSpotLight){view.angle=source.angle;view.penumbra=source.penumbra;}
   }
   view.castShadow=source.castShadow;
  }
 };
}

export function createFirstPersonView(renderer,camera,groups,world=null){
 const scene=new T.Scene(),anchor=new T.Group();scene.add(anchor);for(const group of groups){anchor.add(group);group.userData.viewCamera=camera;}
 const syncLights=world?shareLights(world,scene):null;
 // Standalone pose previews have no campus scene.
 let previewNight,dorm=false;
 if(!world){
  const ambient=new T.HemisphereLight('#edf5ff','#dce3e3',2.5);
  const light=new T.DirectionalLight('#fff8ed',4);light.position.set(-10,6,6);
  const fill=new T.DirectionalLight('#e5eef4',.85);fill.position.set(5,4,6);
  scene.add(ambient,light,fill);
  previewNight=night=>{
   ambient.intensity=night?.30:2.5;ambient.color.set(night?'#7890c5':'#edf5ff');ambient.groundColor.set(night?'#9ca5b5':'#dce3e3');
   light.intensity=night?.035:4;light.color.set(night?'#7084ac':'#fff8ed');fill.intensity=night?.055:.85;
  };
 }
 // Only the student's own book contributes world depth in the hand pass.
 // Reuse the paper mesh, including the classroom's batched two-leaf version.
 const bookDepth=new T.MeshBasicMaterial({colorWrite:false}),leaves=[];
 let activeBook=null;
 return{scene,anchor,
  occludeWithBook(book){
   if(book!==activeBook){
    activeBook=book;
    const blocks=[];
    book?.traverse(o=>{if(o.material?.name==='textbook-page-block')blocks.push(o);});
    for(let i=0;i<Math.max(leaves.length,blocks.length);i++){
     if(!leaves[i]){
      const mask=new T.Mesh(blocks[i].geometry,bookDepth);
      mask.matrixAutoUpdate=false;mask.renderOrder=-10000;scene.add(mask);leaves.push({mask});
     }
     const entry=leaves[i];entry.source=blocks[i];entry.mask.visible=Boolean(entry.source);
     if(entry.source)entry.mask.geometry=entry.source.geometry;
    }
   }
   for(const {mask,source} of leaves)if(source){
    source.updateWorldMatrix(true,false);mask.matrix.copy(source.matrixWorld);mask.matrixWorldNeedsUpdate=true;
   }
  },
  setNight(night,daylight=Boolean(world)&&!night,map=''){
   dorm=night&&map==='dorm';
   previewNight?.(night);
   for(const group of groups)setCharacterNight(group,night,daylight);
  },
  align(player,motion,position,bodyRoll=0){
   anchor.position.copy(position);
   anchor.position.y-=CRAWL_TUNING.handDrop*(motion.crawlBlend||0);
   // Head pitch changes how the hands are seen, not where the arms point.
   // Looking up can therefore take the low hands naturally out of view.
   anchor.rotation.set(0,motion.bodyYaw+Math.PI,bodyRoll,'YXZ');
   anchor.updateMatrixWorld(true);
  },
  render(excludedLight=null){
   if(!anchor.children.some(group=>group.visible))return;
   // Own depth buffer: walls/desks cannot hide the viewmodel; fingers and
   // held objects still occlude one another correctly within this last pass.
   syncLights?.(excludedLight,dorm,anchor.position.x);
   const clear=renderer.autoClear,map=renderer.shadowMap;
   const {enabled,autoUpdate,needsUpdate}=map;
   try{
    renderer.autoClear=false;
    // Sample the map the world just rendered. Never overwrite it with
    // a second shadow pass containing only hands and carried objects.
    if(syncLights)map.autoUpdate=map.needsUpdate=false;
    else map.enabled=false;
    renderer.clearDepth();
    renderer.render(scene,camera);
   }finally{
    renderer.autoClear=clear;
    map.enabled=enabled;
    if(syncLights){map.autoUpdate=autoUpdate;map.needsUpdate=needsUpdate;}
   }
  }
 };
}
