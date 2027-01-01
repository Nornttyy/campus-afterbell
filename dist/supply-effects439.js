import {BUS} from './bus-layout86.js?v=campus-299&rev=424';
import {DORM_ROOMS,DORM_ROOM_BOUNDS} from './dorm-layout70.js?v=campus-299&rev=446';
// Server-authoritative consumables, physical tools and short-lived status.
// No Three.js, DOM, timers or input frames here. The lesson clock pauses with
// the room and one desk item can be spent by only one participant.
import {actorEyePosition,actorBodyVolume,segmentBox,CLASSROOM,blocked,mapKind,teachingRoomHeight} from './classroom-layout.js?v=campus-334&rev=446';
import {projectileVolumes} from './smoke-physics.js?v=campus-334&rev=446';
import {QUESTION_COUNT} from './upper-floors85.js?v=campus-296&rev=445';
import {EFFECT_TIME,SMALL_SCALE,CLAW_USES,MAX_DART_RANGE,isStaining,isVial} from './supply-list439.js?v=campus-439&rev=445';
import {launchDrone,canLaunch,stopDrone,advanceDrones,flightSnapshot} from './rescue-drone439.js?v=campus-439&rev=446';

const eps=1e-8;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const held=p=>p?._drawnSlot!=null?p._slots[p._drawnSlot]:null;
const human=p=>p.isPlayer||p.networkHuman;
const sec=t=>Math.max(0,Math.ceil(t-eps));
export function resetSupplies(r){
  r.darts=[];r.flights=new Map();r._supplySeq=0;
}
export function supplyStatus(r,p){
  const state={};
  const heldSlot=held(p);
  if(heldSlot?.action==='examKey')state.cardQuestion=heldSlot.question;
  if(p._markUntil>r.elapsed){
    const red=p._redUntil>r.elapsed;
    state.faceMark=red?(p._powderUntil>r.elapsed?'mixed':'dragonFruit'):'coconutPowder';
  }
  if(p.small)state.small=true;
  if(p.invisible)state.invisible=true;
  if(p._clampedBy!=null){state.clampedBy=p._clampedBy;state.clampLift=p._clampLift||0;}
  if(p._clampId!=null)state.clampId=p._clampId;
  if(p._piloting)state.piloting=true;
  return state;
}
export function supplySnapshot(r,p){
  const status={};
  if(p.small)status.small=sec(p._smallUntil-r.elapsed);
  if(p.invisible)status.invisible=sec(p._invisibleUntil-r.elapsed);
  if(p._markUntil>r.elapsed)status.mark=sec(p._markUntil-r.elapsed);
  const slot=held(p);
  if(slot?.action==='tongs'){
    status.grabs=Math.max(0,CLAW_USES-(slot.grabs||0));
    status.clawAim=p._clampId??clawAim(r,p)?.id??null;
  }
  if(slot?.action==='fakeBell')status.indoors=canRing(r,p);
  return {
    ...(Object.keys(status).length?{supply:status}:{}),
    ...(r.darts?.length?{darts:r.darts.map(({id,x,y,z,yaw,pitch})=>({id,x,y,z,yaw,pitch}))}:{}),
    ...flightSnapshot(r,p)
  };
}
export function cancelPotions(r,p){
  if(p.small&&!p.seated&&blocked(p.x,p.z,.18,r.layout,p.busDeck||0)){
    // Under a desk, stay low. In a narrow side gap, back out to the most
    // recent full-width position before restoring the ordinary silhouette.
    const back=p._fullSizeAt;
    if(back&&dist(p,back)<.5&&!blocked(back.x,back.z,.18,r.layout,back.busDeck||0))Object.assign(p,back);
    else p.crouched=true;
  }
  delete p._fullSizeAt;
  delete p._smallUntil;delete p.small;
  delete p._invisibleUntil;delete p.invisible;
}
export function clearEquipment(r,p){
  if(p._clampId!=null)releaseClamp(r,p);
  if(p._clampedBy!=null)releaseClamp(r,r.students[p._clampedBy]);
  if(p._piloting)stopDrone(r,p);
  delete p._bellTrip;
}
export function endSupplies(r){
  for(const p of r.students){
    clearEquipment(r,p);cancelPotions(r,p);
    delete p._markUntil;delete p._redUntil;delete p._powderUntil;
  }
  r.darts.length=0;
}
function bellZone(r,p){
  const map=mapKind(r.map);
  if(p._officeChair||p.id<0||map==='playground')return null;
  if(map==='dorm'){
    for(const room of DORM_ROOMS){
      const depth=(p.x-room.x)*Math.sin(room.yaw);
      if(Math.abs(p.z-room.z)<=DORM_ROOM_BOUNDS.maxX&&depth>=0&&depth<=DORM_ROOM_BOUNDS.maxZ)return room.id;
    }
    return null;
  }
  const bounds=map==='bus'?BUS.body:CLASSROOM;
  if(p.x<bounds.minX||p.x>bounds.maxX||p.z<bounds.minZ||p.z>bounds.maxZ)return null;
  return map==='bus'?(p.busDeck||0):0;
}
const canRing=(r,p)=>bellZone(r,p)!=null;
// These are physical numbered slips, not a wildcard. Draw the pair from a
// separate deterministic stream. Changing a layout must not reroll a card.
export function teacherSlips(seed){
  const a=Math.imul(seed^0x6a09e667,0x9e3779b1)>>>0;
  const q=(a>>>12)%QUESTION_COUNT;
  const other=(q+1+(a&0xfff)%(QUESTION_COUNT-1))%QUESTION_COUNT;
  return [q,other].map((question,id)=>({id,question,action:'examKey',readyAt:0,progress:0}));
}
function lessonHint(r,p){
  const q=held(p)?.question;
  if(!Number.isInteger(q)||q<0||q>=QUESTION_COUNT||((p._examAnswers||0)&(1<<q)))return null;
  const hints=(p._examHints||[]).filter(h=>h.until>r.elapsed&&!((p._examAnswers||0)&(1<<h.question)));
  const current=hints.find(h=>h.question===q);
  if(!current&&hints.length>=4)return null;
  // A short student hint may be upgraded. Never evict another answer.
  return [...hints.filter(h=>h.question!==q),{question:q,until:r.elapsed+120}];
}
export function canUseSupply(r,p,action,notify=true){
  let message=null;
  if(p.id<0||r.stage!=='class'||p._clampedBy!=null||p._piloting)return false;
  if(action==='fakeBell'&&!canRing(r,p))message='回到教室内才能按铃';
  if(action==='examKey'&&(r.map!=='exam'||!lessonHint(r,p))){
    const q=held(p)?.question;
    message=Number.isInteger(q)&&((p._examAnswers||0)&(1<<q))?'第 '+(q+1)+' 题已经答过了':'先把已记住的答案写到试卷上';
  }
  if(action==='drone'&&!canLaunch(r,p))message='上方空间不足，换个地方放飞';
  if(message&&notify)r._events.push({type:'supply-hint',recipientId:p.id,studentId:p.id,message});
  return !message;
}
export function useSupply(r,p,kind){
  if(!canUseSupply(r,p,kind))return false;
  if(isStaining(kind)){
    p._markUntil=r.elapsed+EFFECT_TIME.stain;
    p[kind==='dragonFruit'?'_redUntil':'_powderUntil']=p._markUntil;
  }
  if(isVial(kind)){
    if(kind==='invisibility'){p.invisible=true;p._invisibleUntil=r.elapsed+EFFECT_TIME.potion;}
    else {p.small=true;p._smallUntil=r.elapsed+EFFECT_TIME.potion;}
  }
  if(kind==='examKey')p._examHints=lessonHint(r,p);
  if(kind==='fakeBell')ringBell(r,p);
  if(kind==='blowpipe')fire(r,p);
  if(kind==='drone')return launchDrone(r,p);
  return kind!=='tongs';
}
function ray(p,from,length){
  const yaw=p.yaw||0,a=p.pitch||0,d=length*Math.cos(a);
  return {x:from.x+Math.sin(yaw)*d,y:from.y-Math.sin(a)*length,z:from.z+Math.cos(yaw)*d};
}
function obstruction(r,a,b){
  let first=Infinity;
  for(const box of projectileVolumes(r.map,r.layout)){
    const t=segmentBox(a,b,box);
    if(t!==null&&t<first)first=t;
  }
  return first;
}
function fire(r,p){
  const a=actorEyePosition(p,r.map);
  r.darts.push({...a,id:++r._supplySeq,owner:p.id,remaining:MAX_DART_RANGE,yaw:p.yaw||0,pitch:p.pitch||0});
  r._events.push({type:'dart-shot',studentId:p.id,...a});
  r._hear(p,.35,'throw');
}
function stepDarts(r,dt){
  for(let i=r.darts.length-1;i>=0;i--){
    const dart=r.darts[i],d=Math.min(dart.remaining,26*dt),end=ray(dart,dart,d);
    let first=obstruction(r,dart,end),hit=null;
    for(const actor of [r.teacher,...r.students]){
      if(actor===r.students[dart.owner]||actor.visible===false||actor._shadow||actor.captivity==='bound'||actor._stillUntil>r.elapsed)continue;
      const volume=actorBodyVolume(actor===r.teacher?{...actor,id:-1}:actor,r.map);
      const t=segmentBox(dart,end,volume);
      if(t!=null&&t<first){first=t;hit=actor;}
    }
    if(first<=1)r._events.push({type:'dart-hit',studentId:dart.owner,x:dart.x+(end.x-dart.x)*first,z:dart.z+(end.z-dart.z)*first});
    if(hit)r._stunAny(hit,EFFECT_TIME.dart,'blowpipe');
    if(first<=1||dart.remaining<=d+eps){r.darts.splice(i,1);continue;}
    Object.assign(dart,end);dart.remaining-=d;
  }
}
function ringBell(r,p){
  r._events.push({type:'false-bell',studentId:p.id,x:p.x,z:p.z});
  // Roll once per classmate and reserve destinations before moving anybody.
  // Preserve pupil data, desk contents and all participants' occupied seats.
  const zone=bellZone(r,p);
  const candidates=r.students.filter(s=>s!==p&&!human(s)&&s.visible!==false&&!r._restrained(s)&&
    !s.mapActivity&&!s._officeChair&&!s._bellTrip&&!r._seatingRoutes.has(s.id)&&!s._leavingStall&&
    (s._stillUntil||0)<=r.elapsed+eps&&bellZone(r,s)===zone&&r._random()<.6);
  // A cyclic permutation within each support group cannot allocate two
  // occupants to one chair or send someone to a different bus deck/bunk.
  const groups=new Map(),nextSeat=new Map();
  const support=seat=>[seat.surface,seat.busDeck,seat.supportHeight,seat.roomId].join('/');
  const reserved=new Set();
  for(const s of r.students){
    if(s.seated)reserved.add(s.seatId);
    if(s._bellTrip||s._returnRoute||r._seatingRoutes.has(s.id))reserved.add(s._targetSeatId);
  }
  for(const pupil of candidates){
    const seat=pupil.seated&&r.seats[pupil.seatId];
    if(!seat||seat.playerOnly||seat.standing)continue;
    const key=support(seat);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(pupil);
  }
  for(const [key,group] of groups){
    if(group.length===1){
      // A lone listener must not always walk straight back to the same
      // desk. Reserve a genuinely vacant seat on the same floor/support.
      const s=group[0];
      const to=r.seats.find(seat=>!seat.playerOnly&&!seat.standing&&support(seat)===key&&!reserved.has(seat.id));
      if(to){reserved.add(to.id);nextSeat.set(s,to);}
      continue;
    }
    for(let i=0;i<group.length;i++){
      nextSeat.set(group[i],r.seats[group[(i+1)%group.length].seatId]);
    }
  }
  for(const s of candidates){
    const seat=s.seated&&r.seats[s.seatId],goal=nextSeat.get(s)||seat;
    r._stopActor(s);
    const supported=seat&&(r._onBed(s)||r._hasStallDoor(seat));
    if(seat&&!supported){
      const start=r._seatApproach(seat);
      Object.assign(s,{x:start.x,z:start.z,seatId:null,seated:false,lying:false,bedId:null});
    }
    const step=goal&&goal!==seat?r._seatApproach(goal):null;
    let route=step?r._walkRoute(s,step):[];
    if(!route.length){
      const yaw=(s.yaw||0)+Math.PI*.5;
      for(const sign of [1,-1]){
        const to={x:s.x+sign*Math.sin(yaw)*.95,z:s.z+sign*Math.cos(yaw)*.95};
        if(!blocked(to.x,to.z,.2,r.layout,s.busDeck||0)&&r._clearWallSegment(s,to)){route=[to];break;}
      }
    }
    s._targetSeatId=goal?.id??s._targetSeatId;
    s._returnRoute=null;
    s._bellTrip={until:r.elapsed+2.8,route,leaving:!!supported,returning:!!seat};
    s.holding=false;s.mood='walking';
  }
}
export function bellStep(r,p,dt){
  const trip=p._bellTrip;
  if(!trip)return false;
  if(trip.leaving){
    if(!r._leaveSupportForRescue(p,dt)){
      if(r.elapsed>trip.until&&p.seated)delete p._bellTrip;
      return true;
    }
    trip.leaving=false;
    const to=r.seats[p._targetSeatId];
    trip.route=to?r._walkRoute(p,r._seatApproach(to)):[];
    trip.until=r.elapsed+2.8;
  }
  if(r.elapsed>=trip.until||r._follow(p,trip.route,1.26,dt)){
    if(trip.returning)p._returnRoute=[];
    delete p._bellTrip;
  }
  return true;
}
export function hasPliers(p){
  const slot=held(p);
  return slot?.action==='tongs'&&(slot.grabs||0)<CLAW_USES&&p._clampId==null;
}
export function clawAim(r,p){
  if(!hasPliers(p)||p.seated||r._restrained(p))return null;
  const origin=actorEyePosition(p,r.map),to=ray(p,origin,1.65);
  let first=obstruction(r,origin,to),target=null;
  for(const s of r.students){
    if(s===p||s.visible===false||s._shadow||s.invisible||s._clampId!=null||
      s.captivity!=='free'||r._restrained(s)||s._piloting||s.mapActivity||s._officeChair||
      s._bellTrip||s._clampSafe>r.elapsed||s._clampedBy!=null||s._stillUntil>r.elapsed||
      r.map==='bus'&&(s.busDeck||0)!==(p.busDeck||0))continue;
    const t=segmentBox(origin,to,actorBodyVolume(s,r.map));
    if(t!=null&&t<first&&r._clearWallSegment(p,s)){first=t;target=s;}
  }
  // A desk can block the shoulder even when its clear upper half
  // intersects the aim ray. Never flash the latch hint for an invalid grip.
  return target&&clampSpot(r,p,target)?target:null;
}
// Face the same way as the carrier and keep the grip at the shoulder
// blades. The physical height is shared by cameras, shots and observers.
function carryPupil(r,p,s,spot){
  const eye=actorEyePosition(p,r.map);
  const origin=actorBodyVolume({...s,...spot,_clampLift:0,jumpHeight:0},r.map);
  const scale=s.small?SMALL_SCALE:1;
  const root=origin.minY-.08*scale;
  const rise=eye.y-root-scale*1.12-.58*Math.sin(p.pitch||0);
  const lid=r.map==='bus'?(spot.busDeck?BUS.high+2.48:BUS.high-.10)
    :r.map==='playground'?Infinity:teachingRoomHeight(r.map);
  const lift=Math.max(0,Math.min(lid-origin.maxY-.045,s.small?1.2:.62,rise));
  Object.assign(s,spot,{yaw:p.yaw,_clampLift:lift,jumpHeight:0});
}
function clampSpot(r,p,s){
  const target=r._moveInRoom({...p,small:!!s?.small,crouched:false,jumpHeight:0},.78*Math.sin(p.yaw),.78*Math.cos(p.yaw),.17);
  if(dist(target,p)<.40||!r._clearWallSegment(p,target))return null;
  return {x:target.x,z:target.z,...(r.map==='bus'?{busDeck:target.busDeck??p.busDeck??0}:{})};
}
export function clampPupil(r,p,s=clawAim(r,p)){
  if(p._clampId!=null)return releaseClamp(r,p);
  if(!hasPliers(p)||!s||s===p||p.seated||r._restrained(p)||r._restrained(s))return false;
  const spot=clampSpot(r,p,s);
  if(!spot)return false;
  const old=s.seatId;
  r._stopActor(s);
  Object.assign(s,spot,{_clampedBy:p.id,seatId:null,bedId:null,seated:false,lying:false,crouched:false,
    _targetSeatId:old??s._targetSeatId,_returnRoute:null,mood:'standing'});
  carryPupil(r,p,s,spot);
  r._seatingRoutes.delete(s.id);r._seatingStarts.delete(s.id);
  p._clampId=s.id;
  const slot=held(p);slot.grabs=(slot.grabs||0)+1;
  r._events.push({type:'clamp-on',studentId:p.id,targetId:s.id,x:p.x,z:p.z});
  return true;
}
export function releaseClamp(r,p){
  if(p?._clampId==null)return false;
  const s=r.students[p._clampId],slot=held(p);
  delete p._clampId;
  if(s?._clampedBy===p.id){
    delete s._clampedBy;delete s._clampLift;s._clampSafe=r.elapsed+1;
    if(!human(s)&&s.captivity==='free')s._returnRoute=[];
  }
  if(slot?.action==='tongs'&&slot.grabs>=CLAW_USES){
    delete slot.grabs;delete slot.heldBy;
    slot.action=null;slot.progress=0;slot.readyAt=r.elapsed+r.tuning.deskRefill;
    p._drawnSlot=null;p.holding=false;p.action=null;p.progress=0;
    if(p===r.player){r.holding=false;r.selected='snack';}
    r._finishHeldItem(p);
  }
  r._events.push({type:'clamp-off',studentId:p.id,x:p.x,z:p.z});
  return true;
}
export function stepSupplies(r,dt){
  for(const s of r.students){
    if(s._clampId!=null){
      const victim=r.students[s._clampId],spot=clampSpot(r,s,victim);
      if(!spot||!victim||victim._clampedBy!==s.id||s.seated||held(s)?.action!=='tongs'||
         victim.captivity!=='free'||s.captivity!=='free'||s.visible===false||victim.visible===false)releaseClamp(r,s);
      else carryPupil(r,s,victim,spot);
    }
    if(s._markUntil<=r.elapsed+eps){delete s._redUntil;delete s._powderUntil;delete s._markUntil;}
    if(s.invisible&&s._invisibleUntil<=r.elapsed+eps){delete s.invisible;delete s._invisibleUntil;}
    if(s.small){
      if(s._smallUntil<=r.elapsed+eps){
        const until=s._invisibleUntil;
        cancelPotions(r,s);
        if(until>r.elapsed){s.invisible=true;s._invisibleUntil=until;}
      }else if(!s.seated&&!blocked(s.x,s.z,.18,r.layout,s.busDeck||0)){
        s._fullSizeAt={x:s.x,z:s.z,...(r.map==='bus'?{busDeck:s.busDeck||0}:{})};
      }
    }
  }
  if(r.darts.length)stepDarts(r,dt);
  if(r.flights.size)advanceDrones(r,dt);
}
