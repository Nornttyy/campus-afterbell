import {actorEyePosition} from './classroom-layout.js?v=campus-334&rev=461';
import {gestureById,LOWER_TIME} from './gesture-rules436.js?v=campus-436&rev=461';
import {variation} from './npc-study58.js?v=campus-299&rev=461';

// Decisions live on the round host. The renderer receives ordinary yaw, pitch
// and gesture timestamps. Neither clients nor snapshots roll for a reaction.
const human=p=>p.isPlayer||p.networkHuman;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const heading=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const facing=a=>a.seated?a.seatYaw||0:a.yaw;
const freeMoods=new Set(['listening','computer-idle','riding','standing','walking','sitting']);
const looks=new WeakMap(),classes=new WeakMap(),rest=new WeakMap();
const timeLeft=(p,t)=>p.seated&&Number.isFinite(p._studyFreeUntil)?p._studyFreeUntil-t:Infinity;

function available(round,p){
 return !human(p)&&p.visible!==false&&!p.caught&&!p.crouched&&!p._shadow&&!p.invisible&&
  !p._bellTrip&&!p._returnRoute&&p._rescueTarget==null&&!round._seatingRoutes.has(p.id)&&
  !p.mapActivity&&!p._drawerOpen&&!p.studyBookHeld&&!p._penTaken&&!p._computerActive&&
  !p.holding&&!p._eating&&p._drawnSlot==null&&!p._bubbleHolding&&p.broomHook==null&&
  !round._restrained(p)&&!round._onBed(p)&&freeMoods.has(p.mood);
}
function attention(round,p,target){
 if(target.visible===false||target.invisible||target._shadow||target.lying||
    distance(p,target)>5.6||round.map==='bus'&&p.busDeck!==target.busDeck)return false;
 if(Math.abs(wrap(heading(p,target)-facing(p)))>1.40)return false;
 return round._canSee({...p,yaw:facing(p),fov:164},target,round.smokes);
}

// A real eye ray, including height differences on steps, selects ONE face.
// A child behind someone already under the crosshair does not answer first.
function lookingAt(round,viewer){
 const eye=actorEyePosition(viewer,round.map),x=Math.sin(viewer.yaw),z=Math.cos(viewer.yaw);
 const down=Math.sin(viewer.pitch||0),flat=Math.cos(viewer.pitch||0);
 let best=null,depth=5.6;
 for(const p of round.students){
  if(p===viewer||p.visible===false||p.invisible||p._shadow||p.lying||
     round.map==='bus'&&p.busDeck!==viewer.busDeck)continue;
  const dx=p.x-eye.x,dz=p.z-eye.z,d=dx*x+dz*z;
  if(d<.22||d>depth+.3)continue;
  const side=dx*z-dz*x;
  if(Math.abs(side)>.245+.024*d)continue;
  const dy=eye.y-actorEyePosition(p,round.map).y;
  const along=d*flat+dy*down,vertical=d*down-dy*flat;
  if(along<.22||along>=depth||Math.abs(vertical)>.296+.026*along)continue;
  depth=along;best=p;
 }
 return best;
}

function newLook(p){
 const state={yaw:p.yaw,pitch:p.pitch||0,seat:p.seatId,until:0,signal:0};
 looks.set(p,state);
 return state;
}
function address(round,p,target,time,kind){
 const l=looks.get(p)||newLook(p);
 const a=actorEyePosition(p,round.map),b=actorEyePosition(target,round.map);
 l.at=time;
 l.turn=clamp(.18+Math.abs(wrap(heading(p,target)-l.yaw))*.19,.18,.5);
 l.fromYaw=l.yaw;l.fromPitch=l.pitch;
 l.toYaw=facing(p)+clamp(wrap(heading(p,target)-facing(p)),-1.04,1.04);
 l.toPitch=clamp(Math.atan2(a.y-b.y,Math.max(.28,distance(p,target))),-.48,.42);
 l.kind=kind;
 l.sign=variation(round.seed,p.id,l.signal++)<.5?-1:1;
 l.until=time+l.turn+(kind==='look'?.56:1.15);
 rest.set(p,time+8+variation(round.seed,p.id,l.signal+141)*8);
 return l;
}

// One deliberate downstroke with a smaller settling stroke, or a short
// left/right refusal. End each stroke on the person rather than on the desk.
function updateLook(p,l,t,dt){
 if(t<l.until){
  const age=t-l.at;
  const u=ease(age/l.turn),beat=age-l.turn-.09;
  l.yaw=l.fromYaw+wrap(l.toYaw-l.fromYaw)*u;
  l.pitch=l.fromPitch+(l.toPitch-l.fromPitch)*u;
  if(beat>0&&beat<.83){
   if(l.kind==='nod'){
    const pulse=(start,span)=>Math.sin(Math.PI*clamp((beat-start)/span,0,1))**2;
    l.pitch+=.255*pulse(0,.39)+.13*pulse(.40,.35);
   }
   if(l.kind==='shake'){
    const a=beat/.83;
    l.yaw+=l.sign*.30*Math.sin(a*Math.PI*3)*Math.sin(a*Math.PI);
   }
  }
 }else{
  const turn=wrap(p.yaw-l.yaw),nod=(p.pitch||0)-l.pitch;
  // Approach with a finite last step. Stable looks incur no network updates.
  const span=Math.max(Math.abs(turn),Math.abs(nod));
  const step=Math.min(3.8,1.05+span*6)*dt;
  if(span<=step){l.yaw=p.yaw;l.pitch=p.pitch||0;}
  else{l.yaw+=turn*step/span;l.pitch+=nod*step/span;}
 }
}
export function pupilLook(p){
 return !human(p)&&looks.get(p)||p;
}

function watcher(round,s,viewer,t){
 if(viewer.invisible||viewer._shadow||viewer.visible===false||viewer.lying||
    viewer._piloting||round._restrained(viewer)||viewer._computerActive){
  s.views.delete(viewer);return;
 }
 const target=lookingAt(round,viewer),v=s.views.get(viewer);
 if(!target||human(target)){
  s.views.delete(viewer);return;
 }
 if(v?.p!==target){
  s.views.set(viewer,{p:target,since:t,noticed:false});
  return;
 }
 if(v.noticed)return;
 // Busy pupils do not roll the dice again just because they changed task.
 // Start measuring dwell only after the other person can actually be seen.
 if(!available(round,target)||target._gesture||timeLeft(target,t)<1.96){
  v.since=t;return;
 }
 if(t-v.since<.43+.35*variation(round.seed,target.id,91))return;
 if(!attention(round,target,viewer)||!round._canSee(viewer,target,round.smokes)){
  v.since=t;return;
 }
 v.noticed=true;
 if(rest.get(target)>t)return;
 const roll=variation(round.seed,target.id,311+s.stares++);
 if(roll>.79)return;
 address(round,target,viewer,t,roll<.38?'nod':roll<.64?'shake':'look');
}

function handsFree(round,a,t){
 return available(round,a)&&!a._gesture&&timeLeft(a,t)>=2.83&&!(a._socialRest>t)&&
  !(looks.get(a)?.until>t)&&round._canGesture(a,gestureById('like'));
}
function noticedByTeacher(round,p){
 const teacher=round.teacher;
 return teacher.phase!=='board'&&teacher.phase!=='stunned'&&distance(p,teacher)<3.25&&
  round._canSee(teacher,p,round.smokes);
}
function schedule(round,s,p,target,id,t){
 const cue=address(round,p,target,t,'look');
 const wait=cue.turn+.13+.23*variation(round.seed,p.id,++s.count+841);
 const full=gestureById(id).full;
 const duration=full?2.42:1.05+.71*variation(round.seed,p.id,s.count+959);
 cue.until=t+wait+duration;
 s.next=t+wait+duration+5.8+6.5*variation(round.seed,p.id,s.count+53);
 s.active={p,target,id,start:t+wait,duration,cue};
}

function answer(round,s,player,t){
 const signal=player._gesture;
 if(!signal||s.replies.has(signal)||t-signal.at<.16||t-signal.at>1.3||
    player.invisible||player._shadow||round._restrained(player))return;
 s.replies.add(signal);
 let partner=null,score=Infinity;
 for(const a of round.students){
  if(!handsFree(round,a,t)||!attention(round,a,player))continue;
  const off=Math.abs(wrap(heading(player,a)-player.yaw));
  const cost=distance(player,a)+2.2*off;
  if(off>1.44||cost>=score||noticedByTeacher(round,a))continue;
  score=cost;partner=a;
 }
 if(!partner)return;
 const reply={like:'like',shrug:'shrug',down:'shrug',defy:'cross',point:'like',sign:'cross',cross:'cross'};
 schedule(round,s,partner,player,reply[signal.id]||'like',t);
 s.active.signal=signal;
}

// Only one background gesture at a time. A nearby classmate is the focus;
// short dance steps are reserved for the open field, never an excuse to stand.
function spontaneous(round,s,t){
 const group=round.students,n=group.length;
 const attempt=s.attempt++,random=k=>variation(round.seed,attempt,k);
 const first=Math.floor(random(12)*n);
 s.next=t+1.6+random(13)*1.8;
 for(let i=0;i<n;i++){
  const p=group[(first+i)%n];
  if(!handsFree(round,p,t)||noticedByTeacher(round,p))continue;
  let target=null,best=4.35;
  for(const other of group){
   const d=distance(p,other);
   if(p===other||other.caught||d>=best||d<.35||!attention(round,p,other))continue;
   best=d;target=other;
  }
  if(!target)continue;
  const dance=round.map==='playground'&&!p.seated&&random(3)<.27;
  const id=dance?(random(4)<.5?'sway':'rex'):['like','point','shrug','cross'][Math.floor(random(5)*4)];
  schedule(round,s,p,target,id,t);return;
 }
}

function advanceSignal(round,s,t){
 const {p,target,id,start,duration,cue,signal}=s.active;
 const done=t>=start+duration+LOWER_TIME;
 const blocked=!available(round,p)||!round._canGesture(p,gestureById(id))||
  ((s.check||t>=start&&!p._gesture)&&(!attention(round,p,target)||noticedByTeacher(round,p)))||
  (signal&&t<start&&target._gesture!==signal);
 if(done||blocked){
  if(!human(p)){
   delete p._gesture;
   p._socialRest=t+(done?22:4)+variation(round.seed,p.id,408+s.count)*10;
  }
  cue.until=0;s.active=null;
  if(!done)s.next=Math.min(s.next,t+2.45);
 }else if(t>=start&&!p._gesture){
  p._gesture={id,at:start,duration};
 }
}

export function advanceClassLife(round,dt){
 if(round.stage!=='class'||round.status!=='playing'||dt<=0)return;
 const t=round._sessionElapsed;
 let s=classes.get(round.students);
 if(!s){
  s={views:new WeakMap(),replies:new WeakSet(),at:t,replyAt:0,next:t+3.6+3*variation(round.seed,31,1),stares:0,count:0,attempt:0};
  classes.set(round.students,s);
 }
 s.check=t>=s.at;
 if(s.check){
  s.at=t+.10;
  const observe=viewer=>{
   if(!s.active&&t>=s.replyAt&&viewer._gesture){
    answer(round,s,viewer,t);
    if(s.active)s.replyAt=t+4.5;
   }
   watcher(round,s,viewer,t);
  };
  if(round.room){
   for(const m of round.room.members.values())if(m.connected)observe(m.context.player);
  }else observe(round.player);
  if(!s.active&&t>=s.next)spontaneous(round,s,t);
 }
 if(s.active)advanceSignal(round,s,t);
 for(const p of round.students){
  if(human(p))continue;
  let l=looks.get(p);
  if((!p.seated&&!l)||!available(round,p)){
   if(l)looks.delete(p);
   continue;
  }
  if(!l||p.seatId!==l.seat)l=newLook(p);
  updateLook(p,l,t,dt);
  if(!p.seated&&t>=l.until&&l.yaw===p.yaw&&l.pitch===p.pitch)looks.delete(p);
 }
}

// Small stops during a sweep feel more like checking rows than a pendulum.
// Leave pursuing, writing, the actual line of sight and the turn cap alone.
export function patrolLook(round,plan,centre,span){
 const t=round.elapsed-(plan.arrivedAt??plan.since);
 const window=1.14+.25*variation(round.seed,Math.floor(plan.since*60),7);
 const index=Math.floor(t/window);
 const stop=i=>(i%2===0?-1:1)*(.28+.65*variation(round.seed,Math.floor(plan.since*60),i+11));
 const a=index===0?0:stop(index-1);
 return centre+span*(a+(stop(index)-a)*ease((t-index*window)/.53));
}
