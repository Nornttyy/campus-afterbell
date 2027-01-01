import {CLASSROOM,floorHeight,teachingRoomHeight} from './classroom-layout.js?v=campus-334&rev=447';
import {DORM_ROOMS,DORM_ROOM_BOUNDS,dormPoint} from './dorm-layout70.js?v=campus-299&rev=446';
import {POOL_HALL} from './pool-layout.js?v=campus-117&rev=180';
import {radioBeats} from './radio-beats156.js?v=campus-117&rev=194';
import {BUS,onBus} from './bus-layout86.js?v=campus-299&rev=424';
import {PLAYGROUND_LAYOUT} from './playground-layout70.js?v=campus-299&rev=429';

export const RADIO_SONGS=Object.freeze([
 {id:'track-window',title:'雨爱（司凤版）',bpm:162,bars:32},
 {id:'track-weekend',title:'朋友的酒（DJ 版）',bpm:130,bars:32},
 {id:'track-die-for-you',studentSpeedBoost:true,title:'Die For You',bpm:94.9,gain:0.589,video:'BV1SP4y1G7x3'},
 {id:'track-ticking-away',studentSpeedBoost:true,title:'Ticking Away（流光似箭）',bpm:94.9,gain:0.49,video:'BV1514y1B7bz'},
 {id:'track-one-shot',studentSpeedBoost:true,title:'一发千钧',bpm:144.0,gain:0.569,video:'BV1zsHyz8E5G'},
 {id:'track-champions-2026',studentSpeedBoost:true,title:'炽日将烬',bpm:100.0,gain:1.0,video:'BV1rtew6hEnF'},
 {id:'track-paodao',title:'跑刀小曲（哈基米）',bpm:137.3,gain:0.851,video:'BV11NGZ6MEMi'},
 {id:'track-industrial-hero',title:'Industrial Hero',bpm:120.0,gain:0.813,video:'BV1nYs5zWEoC'},
 {id:'track-tears-dj',title:'落泪 DJ',bpm:120.7,gain:0.759,video:'BV1YGEn68ELZ'},
 {id:'track-toxic-beat',title:'Toxic Beat',bpm:109.0,gain:0.646,video:'BV1fwZKBtEJz'},
 {id:'track-mouse-assault',title:'鼠鼠战歌（鼠鼠要猛攻了）',bpm:125.1,gain:1.0,video:'BV1H3Y9znEcE'},
 {id:'track-canal-king',title:'鼠鼠战歌（水渠王の小曲）',bpm:174.0,gain:1.0,video:'BV1Ym42137YP'},
 {id:'track-menu-funk',title:'报菜名（巴西 Funk 原版）',bpm:140.0,gain:0.861,video:'BV11NHL66EBV'},
 {id:'track-520am-sifeng',title:'520AM（司凤版）',bpm:128.0,gain:1.0,video:'BV1vQybzKEhr'},
 {id:'track-level-run',studentSpeedBoost:true,title:'Level !',bpm:155.0,gain:1.0,video:'BV1744y1d7Ng'}
].map(Object.freeze));
export const radioSong=id=>RADIO_SONGS.find(s=>s.id===id);
export function radioAvailable(map,stage){
 return stage==='class'||(map==='playground'&&stage==='seating');
}
export function radioPowerFor(role,radio){
 if(role==='student')return true;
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
export function broadcastScale(beat){
 const height=1-.15*beat;
 return {height,width:1-.025*Math.max(0,-beat)};
}
// The round owns the corner index, including for players who join mid-song.
export function radioAnchor(map,corner=0){
 if(map==='playground')return PLAYGROUND_LAYOUT.speaker;
 const index=corner&3,east=(index&1)!==0,back=(index&2)!==0;
 if(map==='dorm'){
  // The window curtains cover the old end-wall mount. Keep the bracket
  // flush against the adjoining side wall, facing the open foot of the bunks.
  const room=DORM_ROOMS[index],side=back?1:-1;
  const p=dormPoint(room,side*(DORM_ROOM_BOUNDS.maxX-.095),DORM_ROOM_BOUNDS.maxZ-.96);
  return {...p,y:DORM_ROOM_BOUNDS.height-.54,yaw:room.yaw-side*Math.PI/2};
 }
 if(map==='cleanup')return {x:CLASSROOM.maxX-.11,y:3.06,z:CLASSROOM.maxZ-.50,yaw:-Math.PI/2};
 if(map==='bus')return BUS.speaker;
 const b=map==='pool'?POOL_HALL:CLASSROOM;
 const x=east?b.maxX-.43:b.minX+.43,z=back?b.maxZ-.095:b.minZ+.095;
 // Keep the cabinet above the posters and below the cornice, including on raised tiers.
 const y=Math.min(floorHeight(x,z,map)+3.46,teachingRoomHeight(map)-.61);
 return {x,z,y,yaw:back?Math.PI:0};
}
export function reachesRadio(map,p,corner=0){
 const a=radioAnchor(map,corner);
 if(!a||!p||p.seated||p.caught||p.mapActivity||p.captivity&&p.captivity!=='free')return false;
 if(map==='bus'&&(p.busDeck||!onBus(p.x,p.z)))return false;
 const dx=p.x-a.x,dz=p.z-a.z;
 return Math.hypot(dx,dz)<=2.18&&dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw)>-.04;
}
