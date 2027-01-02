import {resolveTeacherAppearance} from './teacher-roster304.js?v=campus-337&rev=461';
import {ClassroomRound} from './classroom-rules.js?v=campus-337&rev=461';
import {TeacherRound} from './teacher-rules.js?v=campus-337&rev=461';
import {playableCampusMap} from './campus-destinations.js?v=campus-334&rev=461';
import {updateLayoutDoors,campusFloor} from './classroom-layout.js?v=campus-334&rev=461';
import {transferLiftPose,createElevator,elevatorSnapshot,departureError,departElevator,liftLeafClosed,advanceElevator,moveElevatorPassenger} from './elevator-session.js?v=campus-334&rev=461';
const elevatorRound=Base=>class extends Base{
 reset(seed){
  const appearance=this.teacher?.appearance;
  this.elevator=createElevator();super.reset(seed);this._soloStudents();
  this.teacher.variant='male';this.teacher.appearance=resolveTeacherAppearance(appearance);
  return this.snapshot();
 }
 _soloStudents(){
  // Keep the existing pupils, personalities and desk stock. Only the
  // selected teammates can score or rescue, even after a floor change.
  if(this.player.id!==-1){
   this._team=new Set([...this._team].slice(0,1+this.soloTeammates));
   for(const actor of this.students)if(!this._team.has(actor.id)){
    actor.isTeammate=false;actor._profile=null;actor._slots=[];actor.holding=false;actor._drawnSlot=null;
   }
  }
  this.setFieldPopulation(this._team.size);
 }
 _inputAllowed(){return this.elevator?.phase!=='travel'&&super._inputAllowed();}
 setMovement(x,z){
  if(this.elevator?.phase!=='travel')return super.setMovement(x,z);
  if(!super._inputAllowed()||!Number.isFinite(x)||!Number.isFinite(z))return false;
  const n=Math.max(1,Math.hypot(x,z));this._movement={x:x/n,z:z/n};return true;
 }
 setLook(yaw,pitch){
  if(this.elevator?.phase!=='travel')return super.setLook(yaw,pitch);
  if(!super._inputAllowed()||!Number.isFinite(yaw)||!Number.isFinite(pitch))return false;
  this.player.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));this.player.pitch=Math.max(-1.3,Math.min(1.3,pitch));return true;
 }
 snapshot(){const s=super.snapshot();
  if(this.soloTeammates&&s.role==='student')s.soloTeammates=this.soloTeammates;
  s.floor=campusFloor(this.map);s.elevator=elevatorSnapshot(this.elevator,[{player:this.player}],this);if(s.elevator.phase==='travel')s.startBellAvailable=false;return s;}
 travelFloor(map){
  const error=departureError(this.elevator,[{player:this.player}],{map,currentMap:this.map,stage:this.stage,status:this.status});
  if(error||this.paused){if(error)this._events.push({type:'elevator-denied',message:error});return false;}
  this.hold(false);this._movement={x:0,z:0};this.setDoorUse(false);this.player.crouched=false;
  this._endJump(this.player);departElevator(this.elevator,map,this.map);updateLayoutDoors(this.layout,{elevatorClosed:liftLeafClosed(this.elevator)});this._events.push({type:'elevator-start',map:this.elevator.targetMap});return true;
 }
 step(dt){
  if(this.elevator?.phase!=='travel')return super.step(dt);
  if(this.paused||this.status!=='playing')return this.snapshot();
  if(!Number.isFinite(dt)||dt<=0)return this.snapshot();
  const step=Math.min(dt,this.elevator.remaining,30);
  if(!this._restrained(this.player))moveElevatorPassenger(this.player,this._movement,step,this.layout);
  this._sessionElapsed+=step;this._advanceBreakChalk(step);
  if(this.player.id===-1)Object.assign(this.teacher,{x:this.player.x,z:this.player.z,yaw:this.player.yaw});
  const map=advanceElevator(this.elevator,step);
   updateLayoutDoors(this.layout,{elevatorClosed:liftLeafClosed(this.elevator)});
  if(map){
   const trip=this.elevator,p=this.player,pose=transferLiftPose({x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch,character:p.character,variant:p.variant},this.map,map),seed=this.seed;
   const appearance=resolveTeacherAppearance(this.teacher.appearance);this.map=map;super.reset(seed);Object.assign(this.teacher,{variant:'male',appearance});this._soloStudents();super.start({gathering:true});Object.assign(this.player,pose);this._recordSpawn();this.elevator=trip;
   if(this.player.id===-1)Object.assign(this.teacher,{x:pose.x,z:pose.z,yaw:pose.yaw});
   updateLayoutDoors(this.layout,{elevatorClosed:false});this._events.push({type:'elevator-arrived',map});
  }
  return this.snapshot();
 }
};
export const SoloStudentRound=elevatorRound(ClassroomRound);
export const SoloTeacherRound=elevatorRound(TeacherRound);
export function createSoloRound(options={}){
 const Round=options.role==='teacher'?SoloTeacherRound:SoloStudentRound;
 const round=new Round(playableCampusMap(options.map)?options:{...options,map:'classroom'});
 round.teacher.appearance=resolveTeacherAppearance(options.teacherAppearance);
 return round;
}

// Rebuild only the local actor role while retaining this lobby's world and trip.
export function switchSoloRole(round,role){
 if(!['student','teacher'].includes(role)||round.network||round.status!=='playing'||round.stage!=='gathering'||round.elevator?.phase==='travel')return null;
 if(round.snapshot().role===role)return round;
 const next=createSoloRound({role,soloTeammates:round.soloTeammates,workshop:round.workshop,teacherAppearance:round.teacher.appearance,seed:round.seed,map:round.map,duration:round._defaultDuration,target:round.target,chalkStamina:round.chalkStamina,tuning:round.customTuning});
 next.start({gathering:true});
 const p=round.player;next._recordSpawn(next.player,p);
 Object.assign(next.player,{...(round.map==='bus'?{busDeck:p.busDeck??0}:{}),x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch,character:p.character,variant:p.variant});
 if(role==='teacher')Object.assign(next.teacher,{...(round.map==='bus'?{busDeck:p.busDeck??0}:{}),x:p.x,z:p.z,yaw:p.yaw});
 next.elevator=round.elevator;next.paused=round.paused;next._sessionElapsed=round._sessionElapsed;next._stageElapsed=round._stageElapsed;
 updateLayoutDoors(next.layout,{officeLocked:round.layout.officeLocked,officeDoorClosed:round.layout.officeDoorClosed,frontDoorClosed:round.layout.frontDoorClosed,rearDoorClosed:round.layout.rearDoorClosed,doorMotion:round.snapshot().doorMotion,elevatorClosed:false});
 next._events=[];return next;
}
