// A work belongs to its desk. The host alone advances colour and issues a reward.
export const ART_SECONDS=4;
export const SUBJECTS=Object.freeze(['drink','burger','banana','chips']);
export const ART_NAMES={drink:'气泡饮料',burger:'汉堡',banana:'香蕉',chips:'薯片'};
export const ART_BOARD=Object.freeze({width:.81,height:.54,tilt:.46,y:1.038,z:.012});
export function artSubject(seed,seat,serial){return SUBJECTS[((seed>>>0)+seat+serial)%SUBJECTS.length];}
export function newStudio(seats){return seats.map(()=>({serial:0,seconds:0}));}
export function leavePainting(p){
 p._artSeat=null;p._painting=false;p._artFinished=null;
}
function seated(round,p){
 return round.map==='art'&&round._classInputAllowed()&&p.id>=0&&p.seated&&
 !p._drawerOpen&&!p._officeChair&&p._drawnSlot==null&&!round._restrained(p)&&!p.mapActivity&&!!round.studio?.[p.seatId];
}
function freeSlot(p){return p._slots.find(slot=>slot.action==null&&slot.heldBy==null&&!slot.temporary);}
export function facingCanvas(p,seat){
 if(!seat)return false;
 const dx=seat.deskX-p.x,dz=seat.deskZ-p.z;
 const yaw=p.yaw||0,along=dx*Math.sin(yaw)+dz*Math.cos(yaw);
 if(along<.05||along>1.12||Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))>.48)return false;
 const y=1.43-Math.tan(p.pitch||0)*along;
 return y>.53&&y<1.31;
}
export function artInput(round,action,seat,serial){
 const p=round.player;
 if(round.map!=='art'||p.id<0)return false;
 if(action==='stop'){p._painting=false;return true;}
 if(action==='put'){leavePainting(p);return true;}
 if(!seated(round,p)||seat!==p.seatId||serial!==round.studio[seat].serial||
    !facingCanvas(p,round.seats[seat])||!freeSlot(p))return false;
 if(action==='take'&&p._artSeat==null){
  p._artSeat=seat;p._painting=false;p._artFinished=null;
  return true;
 }
 if(action!=='paint'||p._artSeat!==seat||p._artFinished!=null)return false;
 p._painting=true;return true;
}
export function artSnapshot(round,p){
 const works=round.studio.map(w=>[w.serial,Math.floor(48*w.seconds/ART_SECONDS)]);
 for(const a of round.students)if(a._artFinished&&a._artSeat!=null)works[a._artSeat]=[round.studio[a._artSeat].serial-1,48];
 const here=p.id>=0&&p.seated&&!p._officeChair?round.studio[p.seatId]:null;
 const active=!!here&&p._artSeat===p.seatId;
 return {works,active,using:active&&!!p._painting,full:!!here&&!freeSlot(p),
  serial:here?.serial??0,progress:active&&p._artFinished?1:here?here.seconds/ART_SECONDS:0,
  subject:here?(p._artFinished||artSubject(round.seed,p.seatId,here.serial)):null,
  finished:active?p._artFinished:null};
}
export function advanceArt(round,dt){
 if(!round.studio)return;
 for(const p of round.students){
  if(!seated(round,p)){if(p._artSeat!=null)leavePainting(p);continue;}
  const bot=!p.isPlayer&&!p.networkHuman,work=round.studio[p.seatId];
  if(bot){
   // Ordinary background pupils have no inventory until they use a desk.
   // Attach the desk's actual tray, just as for a human sitting here.
   if(!p._slots.length)round._switchDeskStock(p,false,p.seatId);
   if(p._artFinished!=null){leavePainting(p);p._artNext=round.elapsed+3+p.id%8;continue;}
   if(round.elapsed<(p._artNext??(2+p.id%9))||!freeSlot(p))continue;
   p._artSeat=p.seatId;p._painting=true;
  }
  if(p._artSeat!==p.seatId||!p._painting||p._artFinished!=null)continue;
  const slot=freeSlot(p);
  if(!slot||(!bot&&!facingCanvas(p,round.seats[p.seatId]))){p._painting=false;continue;}
  work.seconds+=dt;
  if(work.seconds+1e-8<ART_SECONDS)continue;
  const action=artSubject(round.seed,p.seatId,work.serial);
  Object.assign(slot,{action,readyAt:0,progress:0});
  work.seconds=0;work.serial++;p._painting=false;p._artFinished=action;
  if(!bot)round._events.push({type:'art-complete',action,studentId:p.id,recipientId:p.id,seatId:p.seatId,slotId:slot.id});
 }
}
