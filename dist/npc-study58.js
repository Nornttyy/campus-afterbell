import {BUS_SEATS as coachSeats} from './bus-layout86.js?v=campus-268&rev=268';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// A mouse turn samples a target once, then holds even if that person moves.
function seatedGlance(actor,teacher,classmates,elapsed,offset){
 const slot=Math.floor((elapsed+offset)/(1.30+(offset%1)*.85));
 const seatYaw=actor.seatYaw||0;
 if(actor._studyLookSlot===slot)return {yaw:actor.yaw,pitch:actor.pitch,_studyLookSlot:slot};
 const choice=(slot+actor.id)%5;
 let target=null;
 if(choice===1)target=teacher;
 if(choice===3){
  let nearest=3.2;
  for(const pupil of classmates){
   if(pupil.id===actor.id||!pupil.seated||pupil.visible===false||pupil.busDeck!==actor.busDeck)continue;
   const distance=Math.hypot(pupil.x-actor.x,pupil.z-actor.z);
   if(distance<nearest&&distance>.1){target=pupil;nearest=distance;}
  }
 }
 const yaw=target?seatYaw+clamp(wrap(Math.atan2(target.x-actor.x,target.z-actor.z)-seatYaw),-1.05,1.05):seatYaw;
 return {yaw,pitch:target===teacher&&teacher?-.035:0,_studyLookSlot:slot};
}

// A deterministic, staggered classroom routine. It never owns an inventory,
// presses an item button, or awards score; network peers receive the same mood.
export function ordinaryStudyState(actor,teacher,elapsed,seed=0,map=false,deskPenAvailable=true,classmates=[]){
 const computer=map===true||map==='computer';
 if(['toilet','dorm','playground'].includes(map))return {_drawerOpen:false,mood:map==='dorm'?'resting':map==='toilet'?'sitting':'standing',holding:false,action:null,_computerActive:false,_computerApp:'desktop',yaw:actor.seatYaw||0,pitch:0,studyBookHeld:false};
 const offset=((Math.imul((actor.id+1)>>>0,2654435761)^seed)>>>0)%3700/100;
 const phase=((Math.max(0,elapsed)+offset)%37+37)%37;
 const seatYaw=actor.seatYaw||0;
 if(map==='bus'&&(actor.busDeck!==1||coachSeats[actor.seatId]?.surface==='bus-seat')){
  const watch=phase>=11&&phase<20,down=phase>=26&&phase<33;
  const glance=seatedGlance(actor,teacher?.busDeck!==actor.busDeck?null:teacher,classmates,elapsed,offset);
  const window=(actor.z< -13?1:-1)*.68;
  return {_drawerOpen:false,mood:'riding',holding:false,action:null,_computerActive:false,_computerApp:'desktop',
   ...glance,...(watch||down?{yaw:seatYaw+(watch?window:0),pitch:down?.34:0,_studyLookSlot:null}:{}),studyBookHeld:false};
 }
 if(['classroom','tiered','night','computer'].includes(map)&&phase>=33&&phase<35.4){
  return {_studyLookSlot:null,mood:computer?'computer-idle':'listening',holding:false,action:computer?'computer':null,studyBookHeld:false,_drawerOpen:true,_computerActive:false,_computerApp:computer?'photoshop':'desktop',yaw:seatYaw,pitch:1.18};
 }
 const mood=computer?(phase<23?'computer':'computer-idle'):phase<9?'listening':phase<20?'reading':deskPenAvailable?'writing':'listening';
 const watch=mood==='listening'||mood==='computer-idle';
 return {_drawerOpen:false,mood,holding:false,action:computer?'computer':null,
  _computerActive:mood==='computer',_computerApp:computer?'photoshop':'desktop',
  ...(watch?seatedGlance(actor,teacher,classmates,elapsed,offset):{yaw:seatYaw,pitch:mood==='reading'?.16:mood==='writing'?.48:-.02,_studyLookSlot:null}),
  studyBookHeld:mood==='reading'};
}
