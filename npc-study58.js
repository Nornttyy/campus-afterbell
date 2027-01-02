import {BUS_SEATS as coachSeats} from './bus-layout86.js?v=campus-299&rev=461';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// A pupil keeps their own tempo. Vary the lengths and order of the tasks
// each time without consuming the round's item, seat or decision RNG.
export function variation(seed,id,part){
 let h=seed^Math.imul(id+1,0x9e3779b1)^Math.imul(part+1,0x85ebca6b);
 h=Math.imul(h^(h>>>16),0x7feb352d);
 h=Math.imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296;
}
const routines=new WeakMap();
function routine(actor,seed,t){
 let r=routines.get(actor);
 if(!r||r.seed!==seed||r.id!==actor.id){
  const length=30+5.2*variation(seed,actor.id,0);
  r={seed,id:actor.id,length,offset:length*variation(seed,actor.id,1)};
  routines.set(actor,r);
 }
 const clock=Math.max(0,t)+r.offset,cycle=Math.floor(clock/r.length);
 if(cycle!==r.cycle){
  const roll=i=>variation(seed,actor.id,cycle*9+i+2);
  r.cycle=cycle;
  r.listen=5.2+roll(0)*2.2;
  r.break=2.5+roll(1)*2.2;
  r.drawer=r.length-1.35-roll(2)*1.2;
  r.first=r.listen+(r.drawer-r.listen-r.break)*(.38+.22*roll(3));
  r.readFirst=roll(4)<.60;
  r.glance=1.36+roll(5)*.91;
  r.screen=r.length*(.54+.16*roll(6));
 }
 r.time=clock-cycle*r.length;
 return r;
}

// Sample once. Do not follow someone walking by with a permanently locked gaze.
function seatedGlance(actor,teacher,classmates,r,round){
 const slot=r.cycle*40+Math.floor(r.time/r.glance);
 const seatYaw=actor.seatYaw||0;
 if(actor._studyLookSlot===slot)return {yaw:actor._studyYaw,pitch:actor._studyPitch,_studyLookSlot:slot,_studyYaw:actor._studyYaw,_studyPitch:actor._studyPitch};
 const choice=(slot+actor.id+3*r.cycle)%5;
 let target=null;
 if(choice===1)target=teacher;
 if(choice===3){
  let nearest=3.2;
  for(const pupil of classmates){
   if(pupil.id===actor.id||!pupil.seated||pupil.visible===false||pupil.busDeck!==actor.busDeck||pupil.invisible||pupil._shadow)continue;
   const distance=Math.hypot(pupil.x-actor.x,pupil.z-actor.z);
   if(distance<nearest&&distance>.1){target=pupil;nearest=distance;}
  }
 }
 if(target&&round&&!round._canSee({...actor,yaw:seatYaw,fov:163},target,round.smokes))target=null;
 const yaw=target?seatYaw+clamp(wrap(Math.atan2(target.x-actor.x,target.z-actor.z)-seatYaw),-1.05,1.05):seatYaw;
 const pitch=target===teacher&&teacher?-.035:0;
 return {yaw,pitch,_studyLookSlot:slot,_studyYaw:yaw,_studyPitch:pitch};
}

// Study routines have no inventory and never award points.
export function ordinaryStudyState(actor,teacher,elapsed,seed=0,map=false,deskPenAvailable=true,classmates=[],round=null){
 const computer=map===true||map==='computer';
 if(['toilet','dorm','playground'].includes(map))return {_drawerOpen:false,mood:map==='dorm'?'resting':map==='toilet'?'sitting':'standing',holding:false,action:null,_computerActive:false,_computerApp:'desktop',yaw:actor.seatYaw||0,pitch:0,studyBookHeld:false};
 const r=routine(actor,seed,elapsed),phase=r.time,seatYaw=actor.seatYaw||0;
 if(map==='bus'&&(actor.busDeck!==1||coachSeats[actor.seatId]?.surface==='bus-seat')){
  const watch=phase>=r.listen&&phase<r.first,down=phase>=r.first+r.break&&phase<r.drawer;
  const window=(actor.z< -13?1:-1)*.68;
  return {_drawerOpen:false,mood:'riding',holding:false,action:null,_computerActive:false,_computerApp:'desktop',
   ...(watch||down?{yaw:seatYaw+(watch?window:0),pitch:down?.34:0,_studyLookSlot:null}:seatedGlance(actor,teacher?.busDeck!==actor.busDeck?null:teacher,classmates,r,round)),studyBookHeld:false};
 }
 if(phase>=r.drawer&&['classroom','tiered','night','computer'].includes(map)){
  return {_studyLookSlot:null,mood:computer?'computer-idle':'listening',holding:false,action:computer?'computer':null,studyBookHeld:false,_drawerOpen:true,_computerActive:false,_computerApp:computer?'photoshop':'desktop',yaw:seatYaw,pitch:1.18};
 }
 const listening=phase<r.listen||(phase>=r.first&&phase<r.first+r.break);
 const reading=(phase<r.first)===r.readFirst;
 const mood=computer?(phase<r.screen?'computer':'computer-idle'):listening?'listening':reading?'reading':deskPenAvailable?'writing':'listening';
 const watch=mood==='listening'||mood==='computer-idle';
 // Leave time for a reaction AND its return to the desk. A gesture must
 // never delay a book, keyboard, pencil or drawer transition.
 const end=computer?r.drawer:phase<r.listen?r.listen:phase<r.first?r.first:
  phase<r.first+r.break?r.first+r.break:r.drawer;
 return {_drawerOpen:false,mood,holding:false,
  ...(round?{_studyFreeUntil:round._sessionElapsed+(watch?end-phase:0)}:{}),action:computer?'computer':null,
  _computerActive:mood==='computer',_computerApp:computer?'photoshop':'desktop',
  ...(watch?seatedGlance(actor,teacher,classmates,r,round):{yaw:seatYaw,pitch:mood==='reading'?.16:mood==='writing'?.48:-.02,_studyLookSlot:null}),
  studyBookHeld:mood==='reading'};
}
