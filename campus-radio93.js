import {CLASSROOM,floorHeight} from './classroom-layout.js?v=campus-117&rev=191';
import {DORM_ROOMS,dormPoint} from './dorm-layout70.js?v=campus-95&rev=189';
import {POOL_HALL} from './pool-layout.js?v=campus-117&rev=180';
import {radioBeats} from './radio-beats156.js?v=campus-117&rev=156';
import {BUS,onBus} from './bus-layout86.js?v=campus-94&rev=154';
import {PLAYGROUND_LAYOUT} from './playground-layout70.js?v=campus-117&rev=191';

export const RADIO_SONGS=Object.freeze([
 {id:'track-window',title:'雨爱（司凤版）',bpm:162,bars:32},
 {id:'track-weekend',title:'朋友的酒（DJ 版）',bpm:130,bars:32}
].map(Object.freeze));
export const radioSong=id=>RADIO_SONGS.find(s=>s.id===id);
export function radioAvailable(map,stage){
 return stage==='class'||(map==='playground'&&stage==='seating');
}
export function radioPowerFor(role,radio){
 if(role==='student'&&!radio)return true;
 if(role==='teacher'&&radio)return false;
 return null;
}
let activeAudio;
export function setRadioClock(audio,track,start){activeAudio=audio?{audio,track,start}:null;}
export function broadcastBeat(state){
 const r=state?.radio,grid=radioBeats[r?.track];if(!grid)return 0;
 const local=activeAudio?.track===r.track&&activeAudio.start===r.startedAt?activeAudio.audio:null;
 const age=local&&!local.paused&&local.readyState>=2?local.currentTime:Math.max(0,state.sceneElapsed-r.startedAt);
 const ms=(age%grid.duration)*1000,beats=grid.beats;
 let lo=0,hi=beats.length;
 while(lo<hi){const mid=(lo+hi)>>>1;if(beats[mid]<=ms)lo=mid+1;else hi=mid;}
 // Land on each recorded beat, reaching full extension halfway to the next.
 // Ease through neutral at both ends so looping and initial playback join cleanly.
 if(lo===0)return .5-.5*Math.cos(Math.PI*ms/beats[0]);
 if(lo===beats.length)return .5+.5*Math.cos(Math.PI*(ms-beats[lo-1])/(grid.duration*1000-beats[lo-1]));
 const phase=(ms-beats[lo-1])/(beats[lo]-beats[lo-1]);
 return Math.cos(2*Math.PI*phase);
}
export function broadcastLift(state){return .015*broadcastBeat(state);}
export function broadcastScale(beat){
 const height=1-.15*beat;
 return {height,width:1-.025*Math.max(0,-beat)};
}
// The round owns the corner index, including for players who join mid-song.
export function radioAnchor(map,corner=0){
 if(map==='playground')return PLAYGROUND_LAYOUT.speaker;
 const index=corner&3,east=(index&1)!==0,back=(index&2)!==0;
 if(map==='dorm'){
  const room=DORM_ROOMS[index],p=dormPoint(room,back?2.38:-2.38,9.51);
  return {...p,y:2.02,yaw:room.yaw+Math.PI};
 }
 if(map==='bus'){
  const b=BUS.body;return {x:east?b.maxX-.18:b.minX+.18,y:BUS.low+1.84,z:back?b.maxZ-.84:b.minZ+.84,yaw:east?-Math.PI/2:Math.PI/2};
 }
 const b=map==='pool'?POOL_HALL:CLASSROOM;
 const x=east?b.maxX-.9:b.minX+.9,z=back?b.maxZ-.095:b.minZ+.095;
 return {x,z,y:floorHeight(x,z,map)+1.96,yaw:back?Math.PI:0};
}
export function reachesRadio(map,p,corner=0){
 const a=radioAnchor(map,corner);
 if(!a||!p||p.seated||p.caught||p.mapActivity||p.captivity&&p.captivity!=='free')return false;
 if(map==='bus'&&(p.busDeck||!onBus(p.x,p.z)))return false;
 const dx=p.x-a.x,dz=p.z-a.z;
 return Math.hypot(dx,dz)<=2.18&&dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw)>-.04;
}
