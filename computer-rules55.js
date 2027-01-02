export const COMPUTER_APPS=Object.freeze(['photoshop','unity','snake','valorant','miner','tetris','bricks']);
export const COMPUTER_GAMES=Object.freeze(['snake','valorant','miner','tetris','bricks']);
// Keyboard, on-screen hints and touch actions follow the application on
// the local monitor. A busy claw cannot be fired a second time.
export function computerControls(pc){
 const app=pc?.app||'desktop';
 const finished=app==='snake'?pc?.snake?.alive===false:pc?.arcade?.alive===false;
 const primary=app==='desktop'?'打开':finished?'重玩':app==='miner'?
  (!pc.arcade?.phase||pc.arcade.phase==='swing'?'发射':null):app==='bricks'?(pc.arcade?.phase==='ready'?'发射':null):app==='tetris'?'落底':null;
 return {primary,back:app==='desktop'?'退出电脑':'返回桌面'};
}
// Keep the numeric app IDs stable for room snapshots. Navigation and
// hit testing use the same two columns as the display (11:58 and 13:39).
const columns=[['photoshop','unity','valorant','snake','tetris'],['bricks','miner']];
export function desktopPosition(index){
 const app=COMPUTER_APPS[index],column=columns[1].includes(app)?1:0;
 return {column,row:columns[column].indexOf(app)};
}
export function nextComputerApp(index,direction){
 const i=Number.isInteger(index)?Math.max(0,Math.min(COMPUTER_APPS.length-1,index)):0;
 let {column,row}=desktopPosition(i);
 if(direction==='up')row--;
 if(direction==='down')row++;
 if(direction==='left')column--;
 if(direction==='right')column++;
 const app=columns[column]?.[row];
 return app?COMPUTER_APPS.indexOf(app):i;
}
// The pupil uses the display from the keyboard side of the workstation.
export function withinComputerReach(player,seat){
 if(!seat||player.officeChair||player._officeChair)return false;
 if(player.seated)return player.seatId===seat.id;
 const k=seat.unit??1,dx=(player.x-seat.deskX)/k,dz=(player.z-seat.deskZ)/k,yaw=seat.yaw||0;
 const front=-(dx*Math.sin(yaw)+dz*Math.cos(yaw));
 return front>.12&&Math.hypot(dx,dz)<1.55&&Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))<.83;
}
export function canonicalComputerApp(app){return app==='learning'||app==='study'?'photoshop':app;}

export const VIDEO_WATCH_SECONDS=3;
const PLAYBACK_LEASE=.65;
export function validComputerPlayback(value){return value!==null&&typeof value==='object'&&!Array.isArray(value)&&typeof value.playing==='boolean'&&typeof value.visible==='boolean'&&Number.isFinite(value.mediaTime)&&value.mediaTime>=0&&value.mediaTime<=864000;}
export function resetComputerPlayback(actor,{progress=true}={}){actor._videoPlayback=null;if(progress)actor._computerProgress=0;}
// Reports prove local playback is advancing; they never supply points or dt.
// A compromised client can imitate them, but cannot score faster than the
// server clock. A stopped stream has no unlimited true/playing latch.
export function reportComputerPlayback(actor,value,now,allowed){
 if(!validComputerPlayback(value))return false;
 if(!allowed||!value.playing||!value.visible){resetComputerPlayback(actor,{progress:false});return !value.playing||!value.visible;}
 const previous=actor._videoPlayback;
 const next={mediaTime:value.mediaTime,at:now,credit:0};
 if(previous){const wall=Math.max(0,now-previous.at),media=value.mediaTime-previous.mediaTime;
  // Repeated frames, seeking and loop wraps establish a fresh baseline. A
  // normal progressing frame earns at most the elapsed authoritative time.
  if(media>0&&media<=wall*2+.1&&wall<=PLAYBACK_LEASE)next.credit=Math.min(PLAYBACK_LEASE,(previous.credit||0)+Math.min(media,wall));
 }
 actor._videoPlayback=next;return true;
}
export function advanceComputerPlayback(actor,now){
 const playback=actor._videoPlayback;if(!playback||now-playback.at>PLAYBACK_LEASE||!(playback.credit>0))return 0;
 // Credit describes time already observed between two server-timed reports,
 // so consume it once instead of charging another playback interval for it.
 const watched=playback.credit;playback.credit=0;
 actor._computerProgress=(actor._computerProgress||0)+watched;
 const earned=Math.floor((actor._computerProgress+1e-8)/VIDEO_WATCH_SECONDS);
 if(earned)actor._computerProgress=Math.max(0,actor._computerProgress-earned*VIDEO_WATCH_SECONDS);
 return earned;
}
