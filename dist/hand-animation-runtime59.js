import {crawlWrist} from './crawl-profile.js?v=campus-83&rev=424';
import {Euler,Quaternion} from './vendor/three.module.js';
import {STUDENT_VIEW_HEIGHT,TEACHER_VIEW_HEIGHT} from './camera-height58.js?v=campus-83&rev=372';
import {HAND_ANIMATION_MAX_BYTES,validateHandAnimationDocument,sampleHandAnimationClip} from './hand-animation-data59.js?v=campus-111';
export const HAND_ANIMATION_STORAGE_KEY='campus.handAnimations.v1';
export const HAND_ANIMATION_CHANGE_EVENT='campus:hand-animations-changed';
function defaultStorage(){try{return globalThis.localStorage||null;}catch{return null;}}
function defaultEvents(){return typeof window==='object'?window:null;}
function signal(){const target=defaultEvents();if(target&&typeof Event==='function')target.dispatchEvent(new Event(HAND_ANIMATION_CHANGE_EVENT));}
export function loadHandAnimations(storage=defaultStorage()){
 try{const text=storage?.getItem(HAND_ANIMATION_STORAGE_KEY);if(!text||text.length>HAND_ANIMATION_MAX_BYTES)return null;const result=validateHandAnimationDocument(JSON.parse(text));return result.ok?result.value:null;}catch{return null;}
}
export function saveHandAnimations(value,storage=defaultStorage()){
 const result=validateHandAnimationDocument(value);if(!result.ok)throw new Error(result.errors[0]);const text=JSON.stringify(result.value);if(text.length>HAND_ANIMATION_MAX_BYTES)throw new Error('动画文件过大');if(!storage?.setItem)throw new Error('浏览器无法保存，请先导出动画文件');
 try{storage.setItem(HAND_ANIMATION_STORAGE_KEY,text);}catch{throw new Error('浏览器存储空间不足，请先导出动画文件');}signal();return result.value;
}
export async function saveCurrentHandAnimation(id,clip,storage=defaultStorage()){
 // Load the published base only for a first single-clip save. Keep a prior
 // explicit partial import authoritative and read the latest edits after await.
 const initial=loadHandAnimations(storage);
 const base=initial||(await import('./published-hand-animations61.js?v=campus-83')).PUBLISHED_HAND_ANIMATIONS;
 const latest=loadHandAnimations(storage)||base;
 return saveHandAnimations({...latest,clips:{...latest.clips,[id]:clip}},storage);
}
export function clearHandAnimations(storage=defaultStorage()){try{storage?.removeItem(HAND_ANIMATION_STORAGE_KEY);}catch{throw new Error('无法清除已保存动画');}signal();}
function blocked(s){return Boolean(s.freeLook===false||s.seated||s.carrying||s.holding||s.eating||s.penWriting||s.penTwirling||s.caught||s.computer||s.computerActive||s.bookAmount>0||s.bookRaised||s.drawerOpen||s.surveillance||s.writing||s.carryingStudent||s.throwing||s.teacherPhase&& !['patrolling','watching','idle','moving','chasing'].includes(s.teacherPhase)||s.captivity&&s.captivity!=='free');}
export function selectHandAnimationClip(state={}){
 if(state.role==='student'&&state.carrying&&!state.seated&&(!state.holding&&!state.eating||state.foodItem)&&!state.caught&&!state.computer&&(!state.captivity||state.captivity==='free')){
  // The working hand layers its bite onto locomotion. Keep the stride clock
  // running for the empty hand, including while a bite is held or cancelled.
  return selectHandAnimationClip({...state,carrying:false,holding:false,eating:false,penTwirling:false,drawerOpen:false});
 }
 if(state.foodItem&&state.role==='student'&&state.carrying&&!state.caught&&(!state.captivity||state.captivity==='free')&&!state.computer&&!state.bookAmount)return state.eating?'student-eat-food':'student-carry-food';
 if(blocked(state))return null;
 const teacher=state.role==='teacher',moving=state.movement>.01,crawling=state.crawlBlend>.5||state.crouched||state.crawling;
 if(crawling)return teacher?null:moving?'student-crawl':'student-crawl-idle';
 // Keep the prone pose while the body rises; a
 // standing idle must never pull the hands up during that transition.
 if(!moving)return state.crawlBlend>.01?null:teacher?'teacher-idle':'student-idle';
 return teacher?'teacher-walk':'student-walk';
}
// Rig-measured standing mounts in eye space, shared by idle and the first step.
const walkHeight={boy:.691,girl:.702,glasses:.709,ponytail:.699,teacher:1.075};
const idleMounts={
 boy:{
  left:{position:[-0.28353, -0.85527, -0.02033],rotation:[0.68445, -0.02486, 0.0345, -0.72782]},
  right:{position:[0.28438, -0.85917, -0.02162],rotation:[0.68444, 0.02486, -0.0345, -0.72782]},
 },
 girl:{
  left:{position:[-0.28149, -0.85801, -0.02894],rotation:[0.68464, -0.0187, 0.02795, -0.7281]},
  right:{position:[0.28259, -0.86346, -0.03074],rotation:[0.68464, 0.0187, -0.02795, -0.7281]},
 },
 glasses:{
  left:{position:[-0.28082, -0.85387, -0.03126],rotation:[0.68377, -0.03923, 0.04978, -0.72694]},
  right:{position:[0.28061, -0.85293, -0.03094],rotation:[0.68377, 0.03923, -0.04978, -0.72694]},
 },
 ponytail:{
  left:{position:[-0.26925, -0.86449, -0.02085],rotation:[0.68405, -0.0341, 0.04433, -0.72729]},
  right:{position:[0.27038, -0.86907, -0.02238],rotation:[0.68405, 0.0341, -0.04432, -0.72729]},
 },
 // Keep teacher wrists anchored to the rig above the floor, even if
 // the view origin changes. These are the same offsets used in motion.
 teacher:{
  left:{position:[-0.23086, 1.03718-TEACHER_VIEW_HEIGHT, -0.0633],rotation:[0.47258, 0.05908, -0.02799, -0.87886]},
  right:{position:[0.23096, 1.03492-TEACHER_VIEW_HEIGHT, -0.06403],rotation:[-0.47258, 0.05908, -0.02799, 0.87886]},
 },
};
const idleEuler=new Euler(),idleRotation=new Quaternion(),mountRotation=new Quaternion();
function placeStandingWrists(pose,id,character){
 const teacher=id.startsWith('teacher'),walking=id.endsWith('-walk');
 if(!walking&&!id.endsWith('-idle')||id.includes('crawl'))return;
 const rig=teacher?'teacher':Object.hasOwn(walkHeight,character)&&character!=='teacher'?character:'boy';
 const eye=teacher?TEACHER_VIEW_HEIGHT:STUDENT_VIEW_HEIGHT;
 // Convert the authored viewmodel sweep to the distance travelled at the hip.
 // Keep the authored walk rotation and timing.
 for(const [key,sign] of [['left',-1],['right',1]]){
  const p=pose[key].position,mount=idleMounts[rig][key];
  if(walking){
   // Subtract the authored first key, keeping its lateral swing about the same wrist.
   const firstX=teacher?(sign<0?-.290152094056615:.29050062635309726):(sign<0?-.33425064223351725:.3212457361468349);
   p[0]+=mount.position[0]-firstX;
   p[1]=walkHeight[rig]-eye+(p[1]+(teacher?.603:.81))*(teacher?.83:.22);
   p[2]=(teacher?-.09:-.035)+(p[2]+(teacher?.263:.151))*(teacher?.327:.28);
  }else{
   const authoredX=teacher?.2750647281234655:.2586505367912693;
   p[0]+=mount.position[0]-sign*authoredX;
   p[1]+=mount.position[1]+(teacher?.4682491411488502:.4890046217712004);
   p[2]+=mount.position[2]+.62;
   idleRotation.setFromEuler(idleEuler.fromArray(pose[key].rotation));
   idleRotation.premultiply(mountRotation.fromArray(mount.rotation).normalize());
   idleEuler.setFromQuaternion(idleRotation);
   pose[key].rotation=[idleEuler.x,idleEuler.y,idleEuler.z];
  }
 }
}
// Mount the published hands at the new floor plane in gameplay only.
// Retain authored finger overrides, lateral offsets and wrist splay.
// Local animation documents and editor previews stay in their own space.
function placeCrawlingWrists(pose,id,state){
 const moving=id==='student-crawl';
 for(const [key,sign] of [['left',-1],['right',1]]){
  const h=pose[key],w=crawlWrist(sign,state.crawlPhase,moving?state.movement:0);
  h.position[0]+=w.x-sign*.26;
  h.position[1]=w.y;h.position[2]=w.z;
  h.rotation[0]=w.pitch;h.rotation[1]=w.roll;h.curl=w.curl;h.flat=w.flat;
  h.quaternion=idleRotation.setFromEuler(idleEuler.fromArray(h.rotation)).toArray();
 }
}
export function createHandAnimationRuntime({storage=defaultStorage(),eventTarget=defaultEvents(),fadeDuration=.14,fallbackDocument=null,bodyRelativeStanding=false}={}){
 // Published clips are a read-only game default. An explicitly saved local
 // document still owns its entire clip selection; never overwrite drafts.
 const checkedFallback=validateHandAnimationDocument(fallbackDocument),fallback=checkedFallback.ok?checkedFallback.value:null;
 const readDocument=()=>loadHandAnimations(storage)||fallback;
 let document=readDocument(),activeId=null,activeClip=null,clipTime=0,lastTime=null,weight=0,disposed=false,lastPose=null,transitionPose=null,transitionAge=0;
 const reset=()=>{activeId=activeClip=null;clipTime=weight=0;lastTime=null;lastPose=transitionPose=null;transitionAge=0;};
 // A saved edit transitions from the pose actually on screen. Clearing or
 // rejecting a corrupt file restores the published default, if present.
 const reload=()=>{document=readDocument();return document;};
 const onStorage=e=>{if(!e||e.key==null||e.key===HAND_ANIMATION_STORAGE_KEY)reload();};eventTarget?.addEventListener?.('storage',onStorage);eventTarget?.addEventListener?.(HAND_ANIMATION_CHANGE_EVENT,reload);
 return{
  reload,getDocument:()=>document?JSON.parse(JSON.stringify(document)):null,
  sample(state={},time=0){if(disposed)return null;const now=Number.isFinite(time)?time:0,elapsed=lastTime===null?0:Math.max(0,now-lastTime),dt=Math.min(.1,elapsed);if(lastTime!==null&&now<lastTime)reset();lastTime=now;const requested=selectHandAnimationClip(state),clip=requested&&document?.clips[requested];
   if(blocked(state)&&!clip){reset();lastTime=now;return null;}
   if(clip){if(activeId!==requested||activeClip!==clip){transitionPose=fadeDuration>0?lastPose:null;transitionAge=0;activeId=requested;activeClip=clip;clipTime=0;}else clipTime+=elapsed;weight=fadeDuration<=0?1:Math.min(1,weight+dt/Math.max(.001,fadeDuration));}
   else weight=fadeDuration<=0?0:Math.max(0,weight-dt/Math.max(.001,fadeDuration));
   if(!activeClip||weight<=0){if(!clip)reset();lastTime=now;return null;}
   const sampleTime=activeClip.loop?clipTime%activeClip.duration:Math.min(clipTime,activeClip.duration);
   let sampled=sampleHandAnimationClip(activeClip,sampleTime);
   if(bodyRelativeStanding){
    if(document===fallback&&activeId.startsWith('student-crawl')&&Number.isFinite(state.crawlPhase))
     placeCrawlingWrists(sampled,activeId,state);
    else placeStandingWrists(sampled,activeId,state.character);
   }
   if(transitionPose){const duration=Math.max(.001,fadeDuration);sampled=sampleHandAnimationClip({duration,easing:'smoothstep',keyframes:[{time:0,...transitionPose},{time:duration,...sampled}]},transitionAge);transitionAge+=dt;if(transitionAge>=duration)transitionPose=null;}
   lastPose=sampled;return{...sampled,weight,source:'runtime',clipId:activeId};
  },
  dispose(){disposed=true;eventTarget?.removeEventListener?.('storage',onStorage);eventTarget?.removeEventListener?.(HAND_ANIMATION_CHANGE_EVENT,reload);reset();}
 };
}
