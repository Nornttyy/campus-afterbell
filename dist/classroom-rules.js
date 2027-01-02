import {scaleForPlayers} from './room-size464.js?v=campus-464&rev=464';
import {recoverySpot,rememberSpawn} from './unstuck459.js?v=campus-459&rev=465';
import {advanceDormRest,resetDormRest} from './dorm-routine458.js?v=campus-458&rev=461';
import {dormSwitch,facesSwitch,pressDormSwitch,canSwitchLights} from './dorm-switch439.js?v=campus-439&rev=461';
import {teacherSlips,resetSupplies,stepSupplies,canUseSupply,useSupply,cancelPotions,clearEquipment,endSupplies,supplySnapshot,supplyStatus,hasPliers,clampPupil,releaseClamp,bellStep} from './supply-effects439.js?v=campus-439&rev=465';
import {steerDrone,droneInput} from './rescue-drone439.js?v=campus-439&rev=465';
import {SUPPLIES, EXTRA_FOODS, TOOL_CHANCE, DRAWER_TOOLS, hasDrawerTools, refillRoll, supplyRoll, earnLabReward, restoreLabFood, isDrink, isVial, isSupply} from './supply-list439.js?v=campus-439&rev=454';
import {advanceClassLife,pupilLook,patrolLook} from './class-life461.js?v=campus-461&rev=465';
import {gestureById,gestureBlock,gestureDuration,LOWER_TIME} from './gesture-rules436.js?v=campus-436&rev=461';
import {startBellPosition,facesBellLabel} from './start-bell431.js?v=campus-431&rev=465';
import {WorkshopRound} from './workshop-rules309.js?v=campus-337&rev=465';
import {ENERGY_ITEMS,ENERGY_LABELS,drawEnergy,energyStock,absorbEnergy,isEnergy} from './workshop-items309.js?v=campus-309&rev=309';
import {createSurveillance,radarSnapshot,surveillanceSnapshot,advanceSurveillance,visitCameraControl} from './surveillance54.js?v=campus-334&rev=465';
import {createCleanup,cleanupSnapshot,cleanDuration,cleanupKey,cleanupTarget,setCleanupTool,finishCleaning,restockLitter,removeLitter,advanceJanitor,cleaningHands} from './cleanup215.js?v=campus-337&rev=465';
import {BUS_RESTROOM,BUS_SEATS as coachSeats,inCoachRestroom} from './bus-layout86.js?v=campus-299&rev=464';
import {startPoolStock,advancePoolStock} from './pool-stock.js?v=campus-117&rev=454';
import {GROUND_ITEM_SCALE,stockBusLunch,equipLoose,putPlungerBack,advanceLoose,dropLoose,takeLoose,takeCooler,setCoolerOpen,nextSnack,spawnLoose,withinPickupReach} from './field-items116.js?v=campus-337&rev=465';
import {HOTPOT_RECIPES,drawIngredient,makeCookingRound,aimedPot,pourPlate,takeCookedPiece,canReplacePiece} from './hotpot-rules94.js?v=campus-334&rev=465';
import {RADIO_SONGS,radioSong,radioAvailable,radioPowerFor,reachesRadio} from './campus-radio93.js?v=campus-337&rev=465';
import {expandTuning} from './round-tuning93.js?v=campus-271&rev=271';
import {RESULT_SECONDS,nextStudentAppearance} from './class-dismissal92.js?v=campus-102';
import {advanceManualDoor,canOpenSchoolDoor,schoolDoorSegments,DOOR_HOLD_SECONDS} from './school-door-motion65.js?v=campus-92&rev=465';
import {freeToJump,JUMP_SPEED,jumpBounds,stepJump} from './actor-jump90.js?v=campus-334&rev=465';
import {takeMeal,canReturnMeal,examMode,examUse,copyExam,examSnapshot,advanceExams,cancelExamAction} from './upper-floor-rules85.js?v=campus-296&rev=454';
import {advancePoolPupil,advancePlaygroundPupil,inspectionPoints,startFieldWalkers,walkFieldBeforeClass} from './new-map-ai83.js?v=campus-334&rev=465';
import {DORM_ROOMS,DORM_REST_VIEW,DORM_WATCH,facesDormBoard,dormDoorPose,dormRoomPoint} from './dorm-layout70.js?v=campus-299&rev=461';
import {activitySnapshot,startMapActivity,releaseMapActivity,advanceMapActivities} from './map-activities77.js?v=campus-334&rev=465';
import {toiletPlanForSeats,stallPoint,stallDoor,plungerHome,toiletDoorPose,toiletDoorReach} from './toilet-layout70.js?v=campus-299&rev=452';
import {playgroundForPlayers,PLAYGROUND_LAYOUT,vendingPoint,canReachVending,VENDING_FALL_SECONDS} from './playground-layout70.js?v=campus-299&rev=464';
import {floatingBubblePosition,bubbleTouchesHead} from './bubble-flight69.js?v=campus-83';
import {syncDrawerCollisions} from './drawer-collision58.js?v=campus-334&rev=465';
import {ordinaryStudyState} from './npc-study58.js?v=campus-299&rev=464';
import {movementScale,spendTeacherMovement,NORMAL_WALK_SPEEDS,groundMoveSpeed,musicPace} from './movement55.js?v=campus-299&rev=464';
import {reachesSchoolDoor,reachesDormDoor} from './door-interaction54.js?v=campus-334&rev=465';
import {INTERACTION_SECONDS,ITEM50_TUNING,COMPUTER_DRAWER_FOODS,createSnake,turnSnake,stepSnake,snakeSnapshot} from './item-rules50.js?v=campus-117';
import {validRoundSettings,chalkStaminaCost,canThrowWithStamina} from './round-settings55.js?v=campus-271&rev=464';
import {advanceBoard} from './board-lesson93.js?v=campus-93&rev=196';
import {createArcade,advanceArcade,arcadeInput,arcadeSnapshot} from './classroom-arcade93.js?v=campus-93&rev=439';
import {COMPUTER_APPS,COMPUTER_GAMES,nextComputerApp,canonicalComputerApp,withinComputerReach,reportComputerPlayback,resetComputerPlayback,advanceComputerPlayback} from './computer-rules55.js?v=campus-287&rev=465';
import {smokeBounds,smokeBlocks,SMOKE_RADIUS,smokeEnvelope,projectileVolumes} from './smoke-physics.js?v=campus-334&rev=465';
import {CRAWL_TUNING} from './crawl-profile.js?v=campus-83&rev=424';
import {createThrowableProjectile,stepThrowableProjectile,effectEye,flashExposure,inkExposure,PROJECTILE_EFFECT_TUNING} from './projectile-effects-rules.js?v=campus-334&rev=465';
import {BUS} from './bus-layout86.js?v=campus-299&rev=464';
import {coachDistanceAt,COACH_BRAKE_SECONDS} from './excursion-journey91.js?v=campus-93';
import {isStudyRoom, studyStops, studyWalk, seatArrival, fanOutArrival, CLASSROOM, vaultSupport, segmentBox, seatInteractionPoint, withinSeatReach, officeChairForDesk, withinOfficeReach, LAB_MONITOR, schoolSeatPitch, ROOM, CORRIDOR, SEATS, createSeatLayout, createLayoutContext, updateLayoutDoors, queueLayoutDoors, advanceLayoutDoors, layoutDoorSnapshot, mapKind, OFFICE_DESK, OFFICE_CHAIR, OFFICE_DESKS, OFFICE_CHAIRS, LIFT, STUDENT_ENTRY, START_BELL_POSITION, PLAYER_SEAT, FRIEND_SEATS, COVERED_SEATS, AISLES, lecternForMap, turnedClass, BOARD, DETENTION, TEACHER_SPAWN, moveInRoom, walkRoute, arrivalPath, blocked, chairExit, clearWallSegment, isCampusMap, teacherSpawnFor, TEACHER_EYE_HEIGHT, enclosureVolumes, LECTERN, officeSolidsForMap, floorTiles, floorHeight, actorFloorHeight, actorEyeHeight, actorEyePosition, actorBodyVolume, boardForMap, DOORS, detentionForMap, postApproach, orientedVolume, updateSpecialFurnitureCollisions } from './classroom-layout.js?v=campus-334&rev=465';
/** 120 is the goal visible in the supplied video; remaining values are local prototype tuning. */
export const DEVELOPMENT_TUNING = Object.freeze({ target:120, fov:110, viewRange:9, evidenceRate:38, evidenceDecay:.45, chalkWindup:.7, smokeDuration:7, smokeRadius:SMOKE_RADIUS, walkSpeed:NORMAL_WALK_SPEEDS.student, teacherWalkSpeed:NORMAL_WALK_SPEEDS.teacher, crouchSpeed:CRAWL_TUNING.speed, teammateRestMin:3, teammateRestMax:7, drawerRefill:3 });
// Metres per second. Urgent rescue/chase and human movement have separate rules.
export const AI_WALK_SPEEDS=Object.freeze({student:NORMAL_WALK_SPEEDS.student,teacherPatrol:NORMAL_WALK_SPEEDS.teacher,teacherPursuit:NORMAL_WALK_SPEEDS.teacher,teacherEntry:NORMAL_WALK_SPEEDS.teacher,teacherEscort:NORMAL_WALK_SPEEDS.teacherCarrying});
// At a busy bell the head of the class is already lined up in the hall.
// Positions come from the real entry paths, never from a line through furniture.
// Only the tail still leaves the lift. Neither group needs faster walking.
function stageEntryLine(trips,layout,students,pace,reserve){
 const scale=layout.mapScale;
 if(!(scale>1)||!trips.length)return 0;
 const {seating,firstArrival,arrivalSpacing}=CLASS_START_TIMING;
 const extra=Math.max(...trips.map((trip,i)=>trip.length-(seating-firstArrival-reserve-arrivalSpacing*i)*pace/scale));
 if(extra<-.5)return 0;
 const gap=.66,queue=Math.min(trips.length,Math.ceil((Math.max(0,extra)+2.2)/gap));
 const taken=students.filter(s=>s.networkHuman&&s.visible!==false&&!s.seated);
 let advance=gap;
 for(let i=queue-1;i>=0;i--){
  const {actor,route}=trips[i];let done=0,from=actor;
  for(let j=0;j<route.length;j++){
   const to=route[j],part=distance(from,to);
   while(part>1e-7&&advance<=done+part){
    const t=(advance-done)/part;
    const p={x:from.x+t*(to.x-from.x),z:from.z+t*(to.z-from.z)};
    if(blocked(p.x,p.z,.20,layout,actor.busDeck)||taken.some(a=>distance(a,p)<.54)){
     advance+=.13;continue;
    }
    Object.assign(actor,p,{visible:true,yaw:heading(from,to)});
    taken.push(actor);
    route.splice(0,j);
    trips[i].length=routeLength(actor,route);
    advance+=gap;
    break;
   }
   if(actor.visible)break;
   done+=part;from=to;
  }
 }
 return queue;
}

export const RESCUE_DURATION=INTERACTION_SECONDS;
// Bound pupils visibly hold to blow, then wait through a 10-second cooldown.
// The approximate fill/lifetime are local tuning. The video's score changes
// belong to another pupil, so this action awards no points without more evidence.
export const BUBBLE_TUNING=Object.freeze({duration:6,cycle:ITEM50_TUNING.gumCycleSeconds,cooldown:10,pointsPerSecond:0,maxPoints:10,lifetime:6});
export const FOOD_ACTIONS=Object.freeze(['snack','noodles','chips','drink','burger','banana','lunch','hotpotBite',...EXTRA_FOODS]);
import {DRAWER_LOOK_PITCH} from './drawer-hand-target58.js?v=campus-334&rev=465';
// Scale both thresholds together. Keep the drawer sightline and the
// player's camera untouched when a bite starts, pauses, or resumes.
const eatingAngleScale=.85;
export const EATING_PITCH=Object.freeze({
 enter:DRAWER_LOOK_PITCH*eatingAngleScale,
 leave:(DRAWER_LOOK_PITCH-.035)*eatingAngleScale
});
export const START_BELL=START_BELL_POSITION;
export const CLASS_START_TIMING=Object.freeze({seating:30,classDuration:600,firstArrival:.15,arrivalSpacing:.36});
export const CLASSROOM_ACTIONS = Object.freeze({
  ...SUPPLIES,
  plunger:Object.freeze({duration:2,points:0,risk:0,noise:0,label:'马桶搋子'}),
  foodWaste:Object.freeze({duration:INTERACTION_SECONDS,points:0,risk:0,noise:0,label:'食物垃圾'}),
  hotpotPlate:Object.freeze({duration:INTERACTION_SECONDS,points:0,risk:.8,noise:.18,label:'下锅'}),
  hotpotBite:Object.freeze({duration:INTERACTION_SECONDS,points:1,risk:1,noise:.7,label:'吃涮菜'}),
  snack:Object.freeze({duration:INTERACTION_SECONDS,points:1,risk:1,noise:.85,label:'偷吃零食'}),
  noodles:Object.freeze({duration:INTERACTION_SECONDS,points:1,risk:1,noise:.85,label:'吃干脆面'}),
  chips:Object.freeze({duration:INTERACTION_SECONDS,points:1,risk:1,noise:.85,label:'吃薯片'}),
  phone:Object.freeze({duration:INTERACTION_SECONDS,points:1.8,maxPoints:2.5,risk:1.3,noise:.12,label:'玩手机'}),
  drink:Object.freeze({duration:INTERACTION_SECONDS,points:1,risk:1,noise:.55,label:'喝饮料'}),
  burger:Object.freeze({duration:INTERACTION_SECONDS,points:1,risk:1.1,noise:.75,label:'吃汉堡'}),
  computer:Object.freeze({duration:INTERACTION_SECONDS,points:1,risk:1.15,noise:.35,label:'玩贪吃蛇'}),
  gum:Object.freeze({duration:ITEM50_TUNING.gumSeconds,points:0,risk:1.2,noise:.45,label:'吹泡泡糖'}),
  banana:Object.freeze({duration:INTERACTION_SECONDS,points:1,risk:1,noise:.4,label:'吃香蕉'}),
  bananaPeel:Object.freeze({duration:0,instantThrow:true,points:0,risk:1,noise:.2,label:'香蕉皮'}),
  lunch:Object.freeze({duration:INTERACTION_SECONDS,points:3,risk:1.3,noise:.7,label:'吃便当'}),
  pen:Object.freeze({duration:INTERACTION_SECONDS,points:0,risk:0,noise:0,label:'写字'}),
  smoke:Object.freeze({duration:INTERACTION_SECONDS,instantThrow:true,points:0,risk:1,noise:.2,label:'烟雾弹'}),
  // Throw controls and timings reconstruct the observed effects; they are not measured source values.
  flash:Object.freeze({duration:INTERACTION_SECONDS,instantThrow:true,points:0,risk:1,noise:.2,label:'闪光弹'}),
  ink:Object.freeze({duration:INTERACTION_SECONDS,instantThrow:true,points:0,risk:1,noise:.2,label:'墨水瓶'}),
});
const workshopActions=Object.freeze({...CLASSROOM_ACTIONS,...Object.fromEntries(ENERGY_ITEMS.map(kind=>
 [kind,Object.freeze({duration:INTERACTION_SECONDS,points:0,risk:.8,noise:0,label:ENERGY_LABELS[kind]})]))});
const STEP=1/60, EPS=1e-9, TAU=Math.PI*2, ACTION_KEYS=['snack','phone','smoke','drink','burger','flash','ink','gum','banana','noodles','chips'];
const emptyActionCounts=()=>Object.fromEntries(Object.keys(CLASSROOM_ACTIONS).map(key=>[key,0]));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const clean=n=>Math.round(n*1e6)/1e6;
const angle=n=>Math.atan2(Math.sin(n),Math.cos(n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const heading=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const valid=n=>typeof n==='number'&&Number.isFinite(n);
function poseDeskBook(book,raised){
  if(book){book.raised=raised;book.amount=Number(raised);}
}
function atSourceDesk(actor,source){
  return actor.seated&&(!source||(source.office?
    actor._officeChair&&actor._officeDeskId===source.deskId:
    !actor._officeChair&&actor.seatId===source.seatId));
}
const reservedByOther=(slot,actor)=>slot?.heldBy!==undefined&&slot.heldBy!==actor.id;
const drawerSnacks=ACTION_KEYS.filter(a=>!DRAWER_TOOLS.includes(a));
const lockerFoods=['snack','noodles','chips','drink','burger','banana'];
const nonStudyMaps=new Set(['toilet','dorm','playground','pool']);
function idleMood(map,actor){
  if(!actor.seated||mapKind(map)==='playground')return 'standing';
  if(actor._officeChair)return 'resting';
  if(map==='bus'&&BUS_RESTROOM.stalls.some(s=>s.id===actor.seatId))return 'sitting';
  if(map==='bus'&&(actor.busDeck!==1||coachSeats[actor.seatId]?.surface==='bus-seat'))return 'riding';
  if(mapKind(map)==='dorm')return 'resting';
  if(mapKind(map)==='toilet')return 'sitting';
  return mapKind(map)==='computer'?'computer-idle':'listening';
}
const passengerWithoutDesk=(map,actor)=>map==='bus'&&actor.seated&&!actor._officeChair&&(actor.busDeck!==1||coachSeats[actor.seatId]?.surface==='bus-seat');
// Durations here are local playability tuning; the cut source clips do not
// establish door travel, cupboard refill or vending cooldown seconds.
export const ROOM_INTERACTION_TUNING=Object.freeze({doorRate:8,cabinetRate:10,vendingCooldown:3});
const classroomDoorState=map=>{
 if(!turnedClass(map)&&mapKind(map)!=='playground')return null;
 const board=boardForMap(map),entry=DOORS.reduce((nearest,door)=>Math.abs(door.center-board.z)<Math.abs(nearest.center-board.z)?door:nearest);
 return{rearDoorClosed:entry.id!=='rear',frontDoorClosed:entry.id!=='front'};
};
export function seatPropVolume(seat,base=0,computer=false){
 const m=LAB_MONITOR,yaw=seat.yaw||0,k=seat.unit??1,forward=(computer?m.forward:-.28)*k;
 return orientedVolume(seat.deskX+Math.sin(yaw)*forward,seat.deskZ+Math.cos(yaw)*forward,yaw,(computer?.66*m.scale:.68)*k,(computer?.096*m.scale:.04)*k,base+(computer?m.deskTop+(m.screenY-.20)*m.scale:.88),base+(computer?m.deskTop+(m.screenY+.20)*m.scale:1.35));
}
// Keep each bank's population, but rotate its vacant places on the bell.
// No shared gameplay RNG: choosing a seat must not reroll items or roles.
function seatingRandom(seed){
 let n=seed>>>0;
 return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};
}
const routeLength=(a,path)=>path.reduce((sum,p,i)=>sum+distance(i?path[i-1]:a,p),0);
function classAssignments(seats,students,seed){
 const targets=new Map();
 const groups=new Map();
 const pattern=seats[0]?.pattern;
 const random=seatingRandom(seed^0x9813be73);
 for(const seat of seats){
   const key=seat.unit?seat.row:pattern==='facing-aisle'&&seat.map==='classroom'
     ? (seat.id>=24?'end':Math.floor(seat.id/8)+'/'+Math.sign(seat.deskX-(CLASSROOM.minX+CLASSROOM.maxX)/2))
     : pattern==='pairs'&&seat.map==='classroom'?seat.row:seat.deskZ.toFixed(3);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(seat);
 }
 for(const seatsInRow of groups.values()){
   const ids=seatsInRow.map(s=>s.id);
   const pupils=students.filter(a=>ids.includes(a.homeSeatId));
   // In a paired bank, fill one of each pair before assigning neighbours.
   const candidates=[];
   if(pattern==='pairs'&&ids.length===6){
     const other=[];
     for(let i=0;i<6;i+=2){
       const j=random()<.5?0:1;candidates.push(ids[i+j]);other.push(ids[i+1-j]);
     }
     const split=seatsInRow[3].deskX-seatsInRow[2].deskX;
     if(seatsInRow[0].map==='classroom'&&Math.abs(split)>1.5){
       // Fill the side pairs first, leaving the two desks by the
       // lectern available when the class has spare chairs.
       const center=candidates.splice(1,1)[0];
       candidates.push(other[0],other[2],center,other[1]);
     }else{
       const first=Math.abs(split)>1.5?1:Math.floor(random()*3);
       candidates.push(other[first],other[(first+1)%3],other[(first+2)%3]);
     }
   }else candidates.push(...ids);
   const shuffle=list=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}};
   if(candidates.length===ids.length&&pattern!=='pairs')shuffle(candidates);
   // Split cross-facing tablemates across the tabletop first. With
   // three occupants, put the extra chair on the aisle. Use the
   // existing shuffle for both the far seat and the pupil order.
   if(pattern==='facing-aisle'&&seatsInRow[0].map==='classroom'
     &&seatsInRow.length===4&&Math.abs(Math.sin(seatsInRow[0].yaw))>.99&&pupils.length>=2){
     const middle=(CLASSROOM.minX+CLASSROOM.maxX)/2;
     const inner=id=>Math.abs(seats[id].x-middle)<Math.abs(seats[id].deskX-middle);
     const aisle=candidates.filter(inner),outer=candidates.filter(id=>!inner(id));
     // Keep a seated silhouette in the second chair as one walks in
     // from the board. The opposite chair still varies between rounds.
     if(pupils.length===2)aisle.sort((a,b)=>seats[b].z-seats[a].z);
     candidates.splice(0,candidates.length,aisle[0],outer[0],aisle[1],outer[1]);
   }
   const assigned=candidates.slice(0,pupils.length);
   shuffle(assigned);
   pupils.forEach((a,i)=>targets.set(a.id,assigned[i]));
 }
 return targets;
}
function seedNumber(value){if(valid(value))return value>>>0;let h=2166136261;for(const c of String(value??73))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
/** Geometry only: +Z is yaw 0. Smoke blocks the actual observer-to-target segment. */
export function canSee(observer,target,smokes=[],layout=null){
  if(distance(observer,target)>(observer.viewRange??DEVELOPMENT_TUNING.viewRange))return false;
  if(Math.abs(angle(heading(observer,target)-observer.yaw))>(observer.fov??DEVELOPMENT_TUNING.fov)*Math.PI/360)return false;
  if(layout?.map==='bus'&&!clearWallSegment(observer,target,layout))return false;
  // Test the same physical surfaces as the room camera. A 2D test
  // let the teacher see through desks and the edges of raised platforms.
  const classroom=layout&&isStudyRoom(layout.map);
  if(classroom){
    const map=layout.map,from=actorEyePosition(observer,map),to=actorEyePosition(target,map);
    const low=Math.min(from.y,to.y),high=Math.max(from.y,to.y);
    const left=Math.min(from.x,to.x),right=Math.max(from.x,to.x);
    const near=Math.min(from.z,to.z),far=Math.max(from.z,to.z);
    const ownPost=target.captivity==='bound'?'detention-post-'+target.postId:null;
    for(const box of projectileVolumes(map,layout)){
      if(box.maxY<low||box.minY>high||box.maxX<left||box.minX>right||box.maxZ<near||box.minZ>far)continue;
      if(ownPost&&box.id===ownPost)continue; // allow helping from behind the occupied post
      const hit=segmentBox(from,to,box);
      if(hit!==null&&hit>.001&&hit<.999)return false;
    }
  }
  const solidVision=layout&&['dorm','toilet','hotpot','cafeteria','playground'].includes(mapKind(layout.map));
  if(solidVision){
    const map=layout.map,from=actorEyePosition(observer,map),to=actorEyePosition(target,map);
    // A teacher next to a closed school stall can see the hair above
    // the leaf. Only acquire a seated target through a real opening.
    if(map==='toilet'&&target.seated&&!clearWallSegment(observer,target,layout))return false;
    if(enclosureVolumes(map,layout).some(box=>{const hit=segmentBox(from,to,box);return hit!==null&&hit>.001&&hit<.999;}))return false;
  }
  return (classroom||solidVision||clearWallSegment(observer,target,layout))&&!smokes.some(s=>s.remaining>0&&(s.density??1)>.3&&(layout?.map!=='bus'||Math.abs((s.y??0)-actorFloorHeight(target,'bus'))<2.2)&&smokeBlocks(s,observer,target,layout));
}
/** Upright desk books reduce distant frontal prop visibility, not all visibility. */
export function propVisibility(observer,target,smokes=[],layout=null){
  if(!canSee(observer,target,smokes,layout))return 0;
  const d=distance(observer,target);
  if(!target.seated)return target.crouched?.72:1;
  const front=Math.cos(heading(target,observer)-(target.seatYaw||0)); // Desks/books face +Z, independently of head look.
  const book=front>.52&&d>2.35?.22:front>.2&&d>2.35?.55:1;
  const cover=target.bookCover??(target.bookRaised===false?0:1);
  return (1-(1-book)*cover)*(target.crouched&&d>2.1?.45:1);
}

// Segment tests share real desk/book/monitor positions with the renderer.
// Chalk speed, cooldown and stagger are local tuning, not measured original values.
export {segmentBox} from './classroom-layout.js?v=campus-334&rev=465';
export function chalkHit(a,b,students,books,map,layout=null,throwerId=null){
  let nearest=null;
  const test=(box,kind,id)=>{const t=segmentBox(a,b,box);if(t!==null&&(!nearest||t<nearest.t))nearest={t,kind,id};};
  for(const [id,wall] of enclosureVolumes(map,layout).entries())test(wall,'wall',id);
  if(map!=='bus')for(const solid of officeSolidsForMap(map))test(solid,'wall',-1);
  for(const tile of floorTiles(map,layout))test({...tile,minY:0,maxY:tile.height},'wall',-1);
  if(map!=='bus'&&!nonStudyMaps.has(mapKind(map)))test(lecternForMap(map,layout),'desk',-1);
  const kind=mapKind(map);
  for(const s of layout?.seats||(kind==='classroom'?SEATS:createSeatLayout(73,null,map))){
    if((s.hideBook||s.standing)&&kind!=='cleanup')continue;
    const base=floorHeight(s.x,s.z,map,s.busDeck,layout||s),computer=kind==='computer';
    if(kind!=='hotpot'&&kind!=='bus')test(orientedVolume(s.deskX,s.deskZ,s.yaw,(computer?1.22:1.20)*(s.unit??1),(computer&&s.unit ? .80 : .85)*(s.unit??1),base+.58,base+.875),'desk',s.id);
    if(computer||(books[s.id]?.amount??0)>.5)test(seatPropVolume(s,base,computer),'desk',s.id);
  }
  for(const s of students){
    if(s.id===throwerId||s.visible===false||(s.caught&&s.captivity!=='bound')||s.captivity==='carried')continue;
    const base=actorFloorHeight(s,map),onBed=kind==='dorm'&&s.seated&&!s._officeChair&&!s.officeChair,crawling=s.crouched&&!s.seated;
    if(onBed||s.small||s._clampedBy!=null){test(actorBodyVolume(s,map),'student',s.id);continue;}
    test({minX:s.x-.24,maxX:s.x+.24,minY:base+(crawling?CRAWL_TUNING.bodyMinY:onBed?.18:s.seated?.82:.65),maxY:base+(crawling?CRAWL_TUNING.bodyMaxY:onBed?1.15:s.seated?1.64:1.88),minZ:s.z-.23,maxZ:s.z+.23},'student',s.id);
  }
  return nearest;
}

import {attacks,castTeacherAttack,advanceWave,eraserImpact} from './teacher-attacks129.js?v=campus-334&rev=465';
const fixtureDuration=(id,tuning)=>id.startsWith('playground-vending-')?1:cleanDuration(id,tuning);
export class ClassroomRound{
  constructor({seed=73,duration=600,target=DEVELOPMENT_TUNING.target,map='classroom',chalkStamina=false,tuning,workshop,soloTeammates}={}){
    // reset() dispatches to the solo subclass even during construction.
    this.soloTeammates=Number.isInteger(soloTeammates)&&soloTeammates>=0&&soloTeammates<=FRIEND_SEATS.length?soloTeammates:0;
    this.workshop=workshop==='curse'?'curse':null;
    this.tuning=expandTuning(tuning);this.customTuning=tuning?{...tuning}:null;
    this.map=isCampusMap(map)?map:'classroom';
    this.seed=seedNumber(seed);this._defaultDuration=valid(duration)&&duration>0?duration:Infinity;this.duration=this._defaultDuration;
    this.chalkStamina=chalkStamina===true;this.target=valid(target)&&target>0?target:DEVELOPMENT_TUNING.target;this.reset();
  }
  reset(seed){
    if(seed!==undefined)this.seed=seedNumber(seed);this._rng=this.seed;this._drawerRng=(this.seed^0xA341316C)>>>0;this._supplyRng=(this.seed^0x78C97929)>>>0;this.seats=createSeatLayout(this.seed,null,this.map);this.layout=createLayoutContext(this.seats,classroomDoorState(this.map)||{});this.board=boardForMap(this.map);this.posts=detentionForMap(this.map);this.toiletDoors=Object.fromEntries(this.seats.filter(s=>s.surface==='toilet').map(s=>[s.id,0]));this._toiletDoorTargets={...this.toiletDoors};this._stallCloseAt=new Map();this.toiletCabinets={};this.dormCabinets={};this.dormDoors=Object.fromEntries(mapKind(this.map)==='dorm'?DORM_ROOMS.map(r=>[r.id,1]):[]);this._dormDoorTargets={...this.dormDoors};this._dormVisits={};this._inspectionVisits={};this._dormNavigation=null;this.toiletClogs={};this.toiletFlushes={};this.officeSlotsByDesk=new Map(OFFICE_DESKS.map(d=>[d.id,
      this.map==='exam'?(d.id===OFFICE_DESK.id?teacherSlips(this.seed):[]):
      [{id:0,action:'lunch',readyAt:0,progress:0}]]));this.officeSlots=this.officeSlotsByDesk.get(OFFICE_DESK.id);
    this.status='ready';this.paused=false;this.elapsed=0;this.duration=this._defaultDuration;this.stage='class';this._stageElapsed=0;this._sessionElapsed=0;this.fieldMarchAt=0;this.busDepartureAt=null;this.busBrakeAt=null;this._dismissal=null;this._finalCaught=null;this._finishSceneTime=null;this._preparationLeft=0;this._seatingRoutes=new Map();this._seatingStarts=new Map();this._teacherEntryRoute=null;this._teacherEntryLength=0;this.score=0;this.strikes=0;this.wrongGrabs=0;this.resultReason=null;
    this.surveillance=createSurveillance();
    this._workshop=this.workshop?new WorkshopRound(this):null;
    this.skillReadyAt=0;this.attackLockedUntil=0;this.radioCorner=(Math.imul(this.seed^0x5bd1e995,0x85ebca6b)>>>16)&3;this.radio=null;this.radioAtFinish=null;this._radioActivation=0;this._radioNextAt=0;this._jumpers=new Map();
    this._toolMisses=new WeakMap();
    resetSupplies(this);this.dormLights=0;this._rockers={};this.groundItems=new Map();this.fixtureUses=new Map();this.nextGroundId=1;this.coolerLids=PLAYGROUND_LAYOUT.coolers.map(()=>false);this.coolerSlots=this.coolerLids.flatMap(()=>(this.map==='playground'?['snack','chips','noodles']:['drink','chips','burger']).map(action=>({action})));this.vendingStock={};
    if(this.workshop==='curse'&&this.map==='playground')for(let i=2;i<this.coolerSlots.length;i+=3)this.coolerSlots[i].action=drawEnergy(this);
    if(['toilet','pool','bus'].includes(this.map))for(const seat of this.seats.filter(s=>s.surface==='toilet')){const id=this.nextGroundId++,point=this.map==='toilet'?plungerHome(seat):stallPoint({...seat,yaw:seat.yaw||0},.4,.18);this.groundItems.set(id,{id,action:'plunger',...point,...(this.map==='bus'?{busDeck:0}:{}),y:(seat.supportHeight||0)+.075,yaw:seat.yaw||0,spinX:0,spinZ:0,settled:true,map:this.map});}
    if(this.map==='bus')stockBusLunch(this);
    this.cleanup=this.map==='cleanup'?createCleanup(this):null;
    this.poolTimers=null;if(this.map==='pool')startPoolStock(this);this.mealsTaken={};this.mealCharges={};this.hotpots=this.map==='hotpot'?makeCookingRound(this.seats):[];
    this.selected='snack';this.holding=false;this.completed=emptyActionCounts();this.doorUses=new Map();this._doorApproaches=new Map();this._doorSwings=new Map();
    this.smokes=[];this.projectiles=[];this.chalks=[];this.bubbles=[];this.peels=[];this.burps=[];this._novelId=0;this._bubbleId=0;this._pendingAllCaught=false;this._chalkId=0;this._nextCastAt=0;this.aiLastChalkAt=null;this._events=[];this._accumulator=0;this._movement={x:0,z:0};this._lastObservation=-Infinity;this._smokeId=0;
    const fixedRoster=['classroom','night','hotpot','exam','cleanup','dorm','toilet','computer','tiered'].includes(mapKind(this.map));
    const passengerSeats=this.map==='bus'?coachSeats:this.seats;
    const pupilCount=this.map==='pool'?this.seats.filter(s=>s.standing).length:fixedRoster?Math.min(20,this.seats.length):passengerSeats.length;
    this._team=new Set([PLAYER_SEAT,...FRIEND_SEATS].filter(id=>id<pupilCount));
    this.books=this.seats.map(s=>({id:s.id,raised:!s.hideBook&&COVERED_SEATS.includes(s.id),amount:!s.hideBook&&COVERED_SEATS.includes(s.id)?1:0}));
    const personalities=['cautious','bold','helpful','distractible'];
    const profiles=[{caution:.96,helpful:.65,distraction:.10},{caution:.28,helpful:.35,distraction:.18},{caution:.68,helpful:.98,distraction:.12},{caution:.48,helpful:.55,distraction:.75}];
    // In the facing-aisle plan, seat three at each of the four middle
    // and rear islands, two at each front island and four at the end.
    // Only relocate decoys. Keep the student team on their usual sides.
    const classroomHomes=mapKind(this.map)==='classroom'&&this.seats[0]?.pattern==='facing-aisle'
      ? new Map([[0,6],[15,10],[18,24],[19,27]]) : null;
    this.students=Array.from({length:pupilCount},(_,id)=>{
      const home=this.map==='pool'?id:Math.floor(id*passengerSeats.length/pupilCount);
      const seat=passengerSeats[classroomHomes?.get(home)??home];
      const friend=FRIEND_SEATS.indexOf(id), profile=friend>=0?profiles[friend]:null;
      return {...(this.workshop?{_energy:0}:{}),...(this.map==='bus'?{busDeck:seat.busDeck}:{}),id,homeSeatId:seat.id,seatId:seat.id,x:seat.x,z:seat.z,yaw:seat.yaw,seatYaw:seat.yaw,pitch:schoolSeatPitch(seat),seated:!seat.standing,bedId:seat.surface==='bed'?seat.id:null,lying:false,sleeping:false,crouched:false,caught:false,captivity:'free',postId:null,_chalkUntil:0,_struggleAt:-100,isPlayer:id===PLAYER_SEAT,isTeammate:friend>=0,
        name:id===PLAYER_SEAT?'你':friend>=0?['小满','阿杰','小雨','乐乐'][friend]:`${seat.row+1}排同学${seat.col+1}`,
        mood:idleMood(this.map,{seated:!seat.standing,busDeck:seat.busDeck,seatId:seat.id}),action:null,holding:false,progress:0,_earnedPoints:0,personality:friend>=0?personalities[friend]:'ordinary',completed:emptyActionCounts(),_computerActive:false,_computerApp:'desktop',_snake:null,_computerProgress:0,_burpUntil:0,_bubbleElapsed:0,_bubbleAwarded:0,_bubbleHolding:false,_bubbleCooldownUntil:0,_bubbleNextAt:Infinity,
        _profile:profile,_slots:this._team.has(id)&&!seat.standing?Array.from({length:this._deskItemCount()},(_,id)=>this._deskSlot(id)):[],_selectedSlot:0,_drawerOpen:false,_drawnSlot:null,_noise:0,_decisionAt:this._range(.15,1.8),_idleAt:this._range(1,7),_speed:this._range(.65,.9),_preference:this._random(),_exposure:0,_restUntil:0};
    });
    for(const a of this.students)if(this._onBed(a))this._setBedPose(a);
    this.classSlotsBySeat=new Map(this.students.filter(a=>a._slots.length).map(a=>[a.seatId,a._slots]));this.penOwners=new Map();
    for(const a of this.students)a._stockSeatId=a.seatId;
    // Cover presets refer to seats, but a class has fewer pupils than
    // desks. Don't leave an upright book (and a chalk collider) at a
    // vacant desk. A book a player deliberately props up stays there.
    if(isStudyRoom(this.map)){
      const occupied=new Set(this.students.filter(s=>s.seated).map(s=>s.seatId));
      for(const b of this.books)if(mapKind(this.map)==='computer'||!occupied.has(b.id))poseDeskBook(b,false);
    }
    this.player=this.students[PLAYER_SEAT];this.selected=this.player._slots[0]?.action||'snack';this.player.action=this.selected;
    this.teacher={id:-1,...(['night','dorm'].includes(mapKind(this.map))?{torchOn:true}:{}),boardLesson:this.seed%12,stamina:100,captivity:'free',_chalkUntil:0,fov:['night','dorm'].includes(mapKind(this.map))?49:DEVELOPMENT_TUNING.fov,viewRange:['night','dorm'].includes(mapKind(this.map))?12:DEVELOPMENT_TUNING.viewRange,x:this.board.x,z:this.board.z,yaw:this.board.yaw||0,phase:'board',phaseTime:0,phaseDuration:1,intent:'write',targetId:null,looking:false,warning:false,attention:0,walkProgress:0,castProgress:0,carriedId:null};
    if(this.layout.tierPlan)for(const rider of [...this.students,this.teacher])rider.tierPlan=this.layout.tierPlan;
    this._memory=new Map();this._plan={intent:mapKind(this.map)==='dorm'?'scan':'write',targetId:null,since:0,until:mapKind(this.map)==='dorm'?0:3,route:[],routeLength:0,arrivedAt:null,utility:0};
    if(mapKind(this.map)==='dorm')Object.assign(this.teacher,DORM_WATCH,{phase:'watching',intent:'scan',yaw:0,pitch:0});
    this._turnLeft=0;this._thinkAt=0;this._lastScan=0;this._writingNeed=.8;this._cast=null;this._rescueId=null;this._rescueProgress=0;this._escortRoute=null;this._escortPost=null;
    return this.snapshot();
  }
  _startField(){
    // Solo students and solo teachers count as one. The host already locked
    // the multiplayer plan, even when most people in view are decoys.
    if(!this.room)this.layout.mapScale=scaleForPlayers(1,this.map);
    startFieldWalkers(this);
  }
  setFieldPopulation(count){
    if(this.map!=='playground')return;
    this.posts=playgroundForPlayers(count).posts;
    updateSpecialFurnitureCollisions(this.layout,{posts:this.posts});
  }
  _seatApproach(seat){return Number.isFinite(seat?.exitX)?{...(seat.busDeck!=null?{busDeck:seat.busDeck}:{}),x:seat.exitX,z:seat.exitZ}:seat;}
  // The arrival waypoint keeps the shared cross-aisle clear of the door swing.
  _seatInteractionPoint(seat){return seatInteractionPoint(seat);}
  _setBedPose(actor,lying=true){
    const seat=this.seats[actor.bedId??actor.seatId];
    if(!seat||!this._onBed(actor))return;
    if(!lying){
      const dx=seat.deskX-seat.x,dz=seat.deskZ-seat.z,heading=Math.atan2(dx,dz);
      const pitch=Math.atan2(seat.supportHeight+actorEyeHeight({...actor,lying:false},this.map)-seat.cabinetY-.36,Math.hypot(dx,dz));
      Object.assign(actor,{lying:false,sleeping:false,x:seat.x,z:seat.z,seatYaw:seat.yaw,yaw:heading,pitch});return;
    }
    if(!actor.lying){
      actor.yaw=angle(seat.lieYaw+DORM_REST_VIEW.yawOffset);
      actor.pitch=DORM_REST_VIEW.pitch;
    }
    actor.lying=true;actor.sleeping=false;
    actor.x=seat.lieX;actor.z=seat.lieZ;actor.seatYaw=seat.lieYaw;
  }
  setBedLying(lying){
    const p=this.player;
    if(typeof lying!=='boolean'||p.id===-1||!this._inputAllowed()||this._restrained(p)||!this._onBed(p)||lying===p.lying)return false;
    if(lying)p._drawerOpen=false;
    this._setBedPose(p,lying);return true;
  }
  _onBed(actor=this.player){return mapKind(this.map)==='dorm'&&actor.seated&&!actor._officeChair&&this.seats[actor.bedId??actor.seatId]?.surface==='bed';}
  _storageState(){return{toiletDoors:this.toiletDoors,toiletCabinets:this.toiletCabinets,dormCabinets:this.dormCabinets,dormDoors:this.dormDoors};}
  _advanceFurniture(dt){
    const actors=[...new Set([...this.students,this.player,this.teacher])],move=(from,to,rate)=>{const next=from+(to-from)*(1-Math.exp(-rate*dt));return Math.abs(next-to)<.0005?to:next;};
    for(const [id,at] of this._stallCloseAt){
      if(!this._toiletDoorTargets[id] || !this._seatedBotInStall(id))this._stallCloseAt.delete(id);
      else if(this._sessionElapsed+EPS>=at){this._toiletDoorTargets[id]=false;this._stallCloseAt.delete(id);}
    }
    for(const id of Object.keys(this.toiletDoors))this.toiletDoors[id]=move(this.toiletDoors[id],this._toiletDoorTargets[id]?1:0,ROOM_INTERACTION_TUNING.doorRate);
    for(const id of Object.keys(this.dormDoors)){
      const swing=this._doorSwings.get(+id);
      this.dormDoors[id]=swing?advanceManualDoor(swing,dt):move(this.dormDoors[id],this._dormDoorTargets[id]?1:0,ROOM_INTERACTION_TUNING.doorRate);
    }
    // The school leaves have already moved in advanceLayoutDoors. Forget
    // completed animations before this tick can accept a new request.
    for(const [id,leaf] of this._doorSwings)if(leaf.amount===leaf.target)this._doorSwings.delete(id);
    const kind=mapKind(this.map),cabinets=kind==='bus'||kind==='toilet'?this.toiletCabinets:kind==='dorm'?this.dormCabinets:null;
    if(cabinets)for(const seat of this.seats){if(kind==='bus'&&seat.surface!=='toilet')continue;const target=actors.some(a=>a.seated&&!a._officeChair&&a.seatId===seat.id&&a._drawerOpen&&!a.caught)?1:0;cabinets[seat.id]=move(cabinets[seat.id]||0,target,ROOM_INTERACTION_TUNING.cabinetRate);}
    updateSpecialFurnitureCollisions(this.layout,this._storageState());
  }
  _seatedBotInStall(id){
    return this.students.some(a=>!a.isPlayer&&!a.networkHuman&&a.visible!==false&&!a.caught&&a.seated&&!a._officeChair&&a.seatId===id);
  }
  _setStallDoor(id,open){
    if(open&&!this._toiletDoorTargets[id]&&this._seatedBotInStall(id))this._stallCloseAt.set(id,this._sessionElapsed+5);
    if(!open)this._stallCloseAt.delete(id);
    this._toiletDoorTargets[id]=open;
  }
  // The optional state keeps legacy one-argument commands working. New
  // clients never invert a door while its animation is catching up.
  toggleToiletDoor(id,open=!this._toiletDoorTargets[id]){
    if(!this._inputAllowed()||this.stage==='gathering'||this.stage==='dismissal'||this._restrained()||!['toilet','bus'].includes(mapKind(this.map))||this.map==='bus'&&this.player.busDeck===1||!Number.isInteger(id))return false;
    const stall=this.map==='bus'?BUS_RESTROOM.stalls.find(s=>s.id===id):toiletPlanForSeats(this.seats).stalls[id],p=this.player;if(!stall)return false;
    const pose=toiletDoorPose(stall,this.toiletDoors[id]),handle={x:pose.x+Math.cos(pose.angle)*stallDoor(stall).handleX,z:pose.z-Math.sin(pose.angle)*stallDoor(stall).handleX,y:1.05+(this.seats[id].supportHeight||0)};
    if(distance(p,handle)>toiletDoorReach(p,id))return false;
    const eye={x:p.x,z:p.z,y:actorFloorHeight(p,this.map)+actorEyeHeight(p,this.map)};
    if(enclosureVolumes(this.map,this.layout).some(b=>!String(b.id||'').startsWith('toilet-door-'+id+'-')&&segmentBox(eye,handle,b)!==null))return false;
    if(typeof open!=='boolean'||open===!!this._toiletDoorTargets[id])return false;
    this._setStallDoor(id,open);return true;
  }
  // Old callers can request the same hold but cannot bypass its timer.
  toggleDormDoor(id,open=!this._dormDoorTargets[id]){
    return Number.isInteger(id)&&typeof open==='boolean'&&this.setDoorUse(true,!open,id);
  }
  _canUseDoor(p,id,closed){
    if(!this._inputAllowed()||this._restrained(p)||p._shadow||p.seated||p.mapActivity)return false;
    if(this.stage!=='class'||this._doorSwings.has(id))return false;
    if(!Number.isInteger(id))return canOpenSchoolDoor(this.stage,this.layout,id,closed)&&reachesSchoolDoor(p,this.layout,id);
    if(this.map!=='dorm'||closed!==!!this._dormDoorTargets[id])return false;
    const amount=this.dormDoors[id];
    if(!reachesDormDoor(p,id,amount))return false;
    const {handle}=dormDoorPose(id,amount);
    const eye={x:p.x,z:p.z,y:actorFloorHeight(p,this.map)+actorEyeHeight(p,this.map)};
    return !enclosureVolumes(this.map,this.layout).some(b=>!String(b.id||'').startsWith('dorm-room-door-'+id+'-')&&segmentBox(eye,handle,b)!==null);
  }
  _approachRouteDoor(actor,route){
    if(!route?.length||actor===this.player||actor.networkHuman||this.stage!=='class'||this.map==='bus')return;
    // A grid waypoint can be closer to a shut leaf than the actor radius.
    // Look through it for a real crossing, never open for hall traffic.
    const dorm=this.map==='dorm';
    for(const door of dorm?DORM_ROOMS:DOORS){
      const {id}=door;
      if(this._doorSwings.has(id)||(dorm?this._dormDoorTargets[id]:!this.layout[id+'DoorClosed']))continue;
      const x=dorm?door.x-Math.sin(door.yaw)*.1:7.30,z=dorm?door.z:door.center;
      if(Math.hypot(actor.x-x,actor.z-z)>1.45)continue;
      let from=actor,remaining=1.45,crossing=false;
      for(const to of route){
        const dx=to.x-from.x,len=distance(from,to);
        if(Math.abs(dx)>EPS){
          const u=(x-from.x)/dx;
          if(u>=0&&u<=1&&u*len<=remaining&&Math.abs(from.z+(to.z-from.z)*u-z)<=(dorm?.8:(door.maxZ-door.minZ)/2)){
            crossing=true;break;
          }
        }
        remaining-=len;if(remaining<=0)break;
        from=to;
      }
      if(!crossing)continue;
      const now=this._sessionElapsed,wait=this._doorApproaches.get(actor);
      if(wait?.id!==id||now-wait.last>STEP*1.5)this._doorApproaches.set(actor,{id,since:now,last:now});
      else{
        wait.last=now;
        if(now-wait.since+EPS>=DOOR_HOLD_SECONDS){
          this._doorApproaches.delete(actor);
          this._finishDoorUse(id,false);
        }
      }
      return;
    }
    this._doorApproaches.delete(actor);
  }
  startMapActivity(kind,id){return startMapActivity(this,kind,id);}
  releaseMapActivity(){return releaseMapActivity(this);}
  _vendingInReach(actor,id,part){
    if(mapKind(this.map)!=='playground'||this.status!=='playing'||this.paused||!['gathering','class'].includes(this.stage)||this._restrained(actor)||actor.mapActivity||actor.seated||actor.id===-1)return false;
    const machine=PLAYGROUND_LAYOUT.vending.find(v=>v.id===id);
    return Boolean(machine&&canReachVending(actor,machine,part)&&this._clearWallSegment(actor,vendingPoint(machine,part)));
  }
  setFixtureUse(id){
    const p=this.player;
    if(id===null){this.fixtureUses.delete(p);return true;}
    if(cleanupKey(id)&&(id==='return-broom'||id.startsWith('hook-')||id.startsWith('clean-'))){
      if(!this._fixtureInReach(p,id))return false;
      this.fixtureUses.delete(p);
      if(id.startsWith('clean-stock-')){
        const index=Number(id.split('-').at(-1)),stock=this.cleanup.drawers[index];
        equipLoose(this,p,stock.stock);stock.stock=null;
        if(this.workshop==='curse')stock.readyAt=this.elapsed+this.tuning.deskRefill;
        return true;
      }
      if(id.startsWith('clean-')){
        const index=Number(id.split('-').at(-1));
        const current=this.cleanup.drawers[index];
        // Older clients sent a toggle. New clients always request one state.
        const open=id.startsWith('clean-drawer-')?!current?.open:id.startsWith('clean-open-');
        if(open===!!current?.open)return false;
        if(current)current.open=open;
        else this.cleanup.drawers[index]={open,stock:this._deskSlot(0).action};
        return true;
      }
      return setCleanupTool(p,id);
    }
    if(this.fixtureUses.has(p))return this.fixtureUses.get(p).id===id;
    if(!this._fixtureInReach(p,id))return false;
    const light=dormSwitch(id);
    if(light)return pressDormSwitch(this,id,!!(this.dormLights&light.mask),p);
    this.fixtureUses.set(p,{id,elapsed:0});return true;
  }
  _fixtureInReach(p,id){
    const light=dormSwitch(id);
    if(light){
      if(this.map!=='dorm'||!canSwitchLights(this.stage)||!this._inputAllowed()||p.seated||p.visible===false||p._piloting||p._stillUntil>this.elapsed||
          this._restrained(p)||p.mapActivity||p._shadow||p._clampId!=null||!facesSwitch(p,light))return false;
      const eye=actorEyePosition(p,this.map);
      return Math.hypot(eye.x-light.x,eye.y-light.y,eye.z-light.z)<=2.0&&
        !enclosureVolumes(this.map,this.layout).some(b=>segmentBox(eye,light,b)!==null);
    }
    if(cleanupKey(id))return cleanupTarget(this,p,id,actorEyePosition(p,this.map),segmentBox,withinPickupReach);
    if(id==='radio')return this._inputAllowed()&&radioAvailable(this.map,this.stage)&&p.id>=0&&this._team.has(p.id)&&radioPowerFor('student',this.radio)===true&&reachesRadio(this.map,p,this.radioCorner);
    return p._drawnSlot==null&&this._vendingInReach(p,id,'button');
  }
  _advanceFixtures(dt){
    for(const [p,use] of this.fixtureUses){
      const target=this._fixtureInReach(p,use.id);if(!target){this.fixtureUses.delete(p);continue;}
      use.elapsed+=dt;if(use.elapsed+EPS<fixtureDuration(use.id,this.tuning))continue;
      this.fixtureUses.delete(p);
      if(cleanupKey(use.id)){
        const found=finishCleaning(this,p,use.id,target);
        if(found&&!p.networkHuman&&!p.isPlayer){
          p.pitch=0;
          if(p.isTeammate)p._cleanJob={kind:'collect',item:found.id,at:this._sessionElapsed+.85};
          else p._cleanWait=this._sessionElapsed+.85;
        }
      }
      else if(use.id==='radio')this._switchRadio(true,p);
      else{
        const machine=PLAYGROUND_LAYOUT.vending.find(m=>m.id===use.id);
        spawnLoose(this,p,nextSnack(this,null,machine),null,machine);
        this.vendingStock[machine.id]={pressedAt:this._sessionElapsed};
      }
    }
    if(this.cleanup)restockLitter(this);
    if(this.map==='pool')advancePoolStock(this);
    advanceLoose(this,dt);
  }
  _pressVendingButton(actor,id){
    if(!this._fixtureInReach(actor,id))return false;
    if(!this.fixtureUses.has(actor))this.fixtureUses.set(actor,{id,elapsed:0});
    return true;
  }
  _collectVendingFood(actor,id){
    for(const item of this.groundItems.values())if(item.origin===id&&takeLoose(this,item.id,actor))return true;
    return false;
  }
  pressVendingButton(id){return this.setFixtureUse(id);}
  collectCleanupFind(actor,id){return this.cleanup&&takeLoose(this,id,actor);}
  takeGroundItem(id){
    if(!Number.isSafeInteger(id))return false;
    const item=this.groundItems.get(id);if(!takeLoose(this,id))return false;
    if(this.cleanup)removeLitter(this,item);
    if(this.player._penTaken)this.player.mood='pen-twirling';
    return true;
  }
  dropItem(){
    if(this.player._clampId!=null&&this._classInputAllowed())return releaseClamp(this,this.player);
    const pen=this.player._penTaken;
    if(!dropLoose(this))return false;
    if(pen)this._updateStudentMood(this.player);
    return true;
  }
  setCoolerOpen(open,id=0){return setCoolerOpen(this,open,id);}
  takeCoolerItem(id){return takeCooler(this,id);}
  collectVendingFood(id){
    const item=[...this.groundItems.values()].find(i=>i.origin===id&&Math.hypot(i.x-this.player.x,i.z-this.player.z)<1.8);
    return !!item&&this.takeGroundItem(item.id);
  }
  takePlaygroundFood(){
    const machine=PLAYGROUND_LAYOUT.vending.find(v=>this._vendingInReach(this.player,v.id,'button'));
    return !!machine&&(this.collectVendingFood(machine.id)||this.setFixtureUse(machine.id));
  }
  _canSee(observer,target,smokes=[]){return !target?._shadow&&!target?.invisible&&canSee(observer,target,smokes,this.layout);}
  _propVisibility(observer,target,smokes=[]){return propVisibility(observer,target,smokes,this.layout);}
  _blocked(x,z,r=.18){return blocked(x,z,r,this.layout);}
  _moveInRoom(pos,dx,dz,r=.18){const next=moveInRoom(pos,dx,dz,r,this.layout);if(next.busDeck!=null)pos.busDeck=next.busDeck;return next;}
  _walkRoute(a,b,r=.2){syncDrawerCollisions(this.layout,this.map,[...this.students,this.player]);const navigation=mapKind(this.map)==='dorm'?(this._dormNavigation??=createLayoutContext(this.seats,{posts:this.posts,mapScale:this.layout.mapScale})):this.layout;if(r===.2&&isStudyRoom(this.map)&&b?.id!=null&&this.seats[b.id]===b)return seatArrival(a,b,navigation);return walkRoute(a,b,r,navigation);}
  _clearWallSegment(a,b){return clearWallSegment(a,b,this.layout);}
  setRearDoor(closed){return this.setSchoolDoor('rear',closed);}
  setSchoolDoor(id,closed){
    const key=id==='office'?'officeDoorClosed':id+'DoorClosed';
    if(this.player._shadow||!this._inputAllowed()||!canOpenSchoolDoor(this.stage,this.layout,id,closed))return false;
    queueLayoutDoors(this.layout,{[key]:Boolean(closed)});this._events.push({type:'rear-door',doorId:id,closed:Boolean(closed)});return true;
  }
  setDoorUse(value,closed,id='rear'){
    if(typeof value!=='boolean')return false;
    const p=this.player;
    if(!value){this.doorUses.delete(p);return true;}
    if(closed===undefined)closed=Number.isInteger(id)?!!this._dormDoorTargets[id]:!this.layout[id+'DoorClosed'];
    if(typeof closed!=='boolean'||!this._canUseDoor(p,id,closed))return false;
    const current=this.doorUses.get(p);
    if(current?.id!==id||current.closed!==closed)this.doorUses.set(p,{id,closed,elapsed:0});
    delete p._gesture;
    return true;
  }
  _doorInteraction(p){
    const use=this.doorUses.get(p);
    return use?{kind:Number.isInteger(use.id)?'dorm-door':'rear-door',doorId:use.id,closed:use.closed,progress:use.elapsed/DOOR_HOLD_SECONDS}:
      {kind:null,doorId:'rear',progress:0};
  }
  _advanceDoorUse(dt){
    if(!this.doorUses.size)return;
    for(const [p,use] of this.doorUses){
      const {id,closed}=use;
      if(!this._canUseDoor(p,id,closed)){this.doorUses.delete(p);continue;}
      use.elapsed+=dt;
      if(use.elapsed+EPS<DOOR_HOLD_SECONDS)continue;
      this._finishDoorUse(id,closed);
    }
  }
  _doorSwingSnapshot(){
    // The automatic bell still shuts the four dorm entrances together at zero.
    // Manual holds are private until they commit, including drone/AI holds.
    const bell=this.map==='dorm'&&this.stage==='seating'&&this._preparationLeft<.6;
    if(!bell&&!this._doorSwings.size)return {};
    const doorSwing={};
    if(bell){
      const t=this._preparationLeft/.6;
      for(const {id} of DORM_ROOMS)doorSwing[id]=clean(t*t*(3-2*t));
    }
    for(const [id,leaf] of this._doorSwings)doorSwing[id]=clean(leaf.amount);
    return {doorSwing};
  }
  _finishDoorUse(id,closed){
    if(this.stage!=='class'||this._doorSwings.has(id))return;
    // Consume all outstanding requests for this leaf atomically. Releasing
    // a key after this point cannot reverse the turn or cancel the sound.
    for(const d of this.flights.values())if(d.task?.close!=null&&d.task.id===id){d.task=null;d.progress=0;}
    for(const [actor,wait] of this._doorApproaches)if(wait.id===id)this._doorApproaches.delete(actor);
    for(const [p,pending] of this.doorUses)if(pending.id===id)this.doorUses.delete(p);
    if(Number.isInteger(id)){
      this._dormDoorTargets[id]=!closed;
      this._doorSwings.set(id,{amount:this.dormDoors[id],target:closed?0:1,swingTime:0});
    }else{
      queueLayoutDoors(this.layout,{[id+'DoorClosed']:closed});
      const leaf=this.layout.doorMotion[id];
      leaf.swingTime=0;
      this._doorSwings.set(id,leaf);
    }
    this._events.push({type:'rear-door',doorId:id,closed});
  }
  _recordSpawn(actor=this.player,previous=null){rememberSpawn(this,actor,previous);}
  start(options={}){if(this.status==='ready'){this.status='playing';if(options?.gathering)this._enterGathering();else{if(this.map==='playground')this._startField();if(this.map==='bus')this._departBus();
    for(const id of Object.keys(this._toiletDoorTargets))this._toiletDoorTargets[id]=false;this._observe('round-start',null,'课堂开始，捣乱值由实际行动积累。');}this._recordSpawn();}return this.snapshot();}
  configureRound(settings){if(!validRoundSettings(settings)||this.stage!=='gathering'||this.status!=='playing'||this.elevator?.phase==='travel')return false;this._defaultDuration=this.duration=settings.duration;this.target=settings.target;this.chalkStamina=settings.chalkStamina===true;if(settings.tuning!==undefined){this.tuning=expandTuning(settings.tuning);this.customTuning={...settings.tuning};}return true;}
  returnToGathering(){if(this.status==='playing')return this.snapshot();this.reset((this.seed+1)>>>0);return this.start({gathering:true});}
  _inputAllowed(){return this.status==='playing'&&!this.paused;}
  continueAfterClass(){
    if(!this._dismissal)return false;
    this._dismissal.acknowledged=true;return true;
  }
  _finishDismissal(){
    const appearance=this.player.character;
    this.reset((this.seed+1)>>>0);this.start({gathering:true});
    if(appearance)this.player.character=appearance;
  }
  _allowsWalking(){return this._inputAllowed();}
  _classInputAllowed(){return !this.player._shadow&&this._inputAllowed()&&this.stage==='class';}
  _enterGathering(){
    if(isStudyRoom(this.map))for(const b of this.books)poseDeskBook(b,false);
    this.doorUses.clear();this._doorApproaches.clear();this._doorSwings.clear();
    this.stage='gathering';this.duration=this._defaultDuration;this._stageElapsed=0;
    const bell=startBellPosition(this.map);
    const p=this.player;Object.assign(p,{...(this.map==='bus'?{busDeck:0}:{}),x:bell.x+1.17,z:bell.z+.35,yaw:Math.atan2(-1.17,-.35),pitch:0,seated:false,seatId:null,crouched:false,holding:false,_drawerOpen:false,_drawnSlot:null,visible:true});
    // Hidden queue positions avoid putting twenty-nine meshes inside one another.
    // On the bell, the longest journeys depart first at normal walking pace.
    for(const actor of this.students)if(!actor.isPlayer&&!actor.networkHuman)Object.assign(actor,{...(this.map==='bus'?{busDeck:0}:{}),x:this.map==='bus'?(BUS.lift.minX+BUS.lift.maxX)/2:STUDENT_ENTRY.x,z:this.map==='bus'?(BUS.lift.minZ+BUS.lift.maxZ)/2:STUDENT_ENTRY.z,yaw:Math.PI,seated:false,seatId:null,holding:false,mood:'standing',_drawerOpen:false,_drawnSlot:null,visible:false});
    Object.assign(this.teacher,teacherSpawnFor(this.map),{phase:'watching',intent:'wait'});
    updateLayoutDoors(this.layout,{officeLocked:false,officeDoorClosed:true,rearDoorClosed:true,frontDoorClosed:true});
    for(const id of Object.keys(this.dormDoors))this.dormDoors[id]=this._dormDoorTargets[id]=0;
    for(const id of Object.keys(this.toiletDoors))this.toiletDoors[id]=this._toiletDoorTargets[id]=0;
    updateSpecialFurnitureCollisions(this.layout,this._storageState());
    this._events.push({type:'stage-changed',stage:this.stage});
  }
  canStartBell(){
    const p=this.player,bell=startBellPosition(this.map);
    return this._inputAllowed()&&this.stage==='gathering'&&distance(p,bell)<1.65&&this._clearWallSegment(p,bell)&&
      (Math.abs(angle(heading(p,bell)-p.yaw))<.75||facesBellLabel(p,bell,mapKind(this.map)));
  }
  startBell(){
    if(!this.canStartBell())return false;
    if(!this.workshop&&!this.room&&this.player.id!==-1)this.player.character=nextStudentAppearance(this.player.character,()=>this._random());
    this.stage='seating';this._stageElapsed=0;this._preparationLeft=CLASS_START_TIMING.seating;
    Object.assign(this.teacher,teacherSpawnFor(this.map),{phase:'watching',intent:'wait',looking:false});
    if(this.player.id===-1){this._endJump(this.player);Object.assign(this.player,teacherSpawnFor(this.map));this._recordSpawn();}
    const classroomDoors=classroomDoorState(this.map)||{rearDoorClosed:false,frontDoorClosed:false};
    queueLayoutDoors(this.layout,{officeLocked:true,officeDoorClosed:true,...classroomDoors});this._movement={x:0,z:0};
    const arrivals=this.students.filter(actor=>!actor.isPlayer&&!actor.networkHuman&&!actor.seated);
    if(mapKind(this.map)==='dorm')for(const r of DORM_ROOMS)this._dormDoorTargets[r.id]=true;
    const entryLayout=createLayoutContext(this.seats,{posts:this.posts,mapScale:this.layout.mapScale,officeLocked:true,toiletDoors:this.toiletDoors,...(classroomDoorState(this.map)||{})});
    if(this.map==='playground'){this.fieldMarchAt=this._sessionElapsed;this._startField();}
    const assigned=isStudyRoom(this.map)&&this.map!=='cleanup'?classAssignments(this.seats,this.students,this.seed):null;
    const scheduled=(this.map==='playground'?[]:arrivals).map(actor=>{
      actor._targetSeatId=assigned?.get(actor.id)??actor.homeSeatId??actor.id;
      const target=this._seatApproach(this.seats[actor._targetSeatId]);
      const route=seatArrival(actor,target,entryLayout);
      return {actor,route,length:routeLength(actor,route)};
    }).sort((a,b)=>b.length-a.length||a.actor.id-b.actor.id);
    const pace=AI_WALK_SPEEDS.student,clock=CLASS_START_TIMING,scale=this.layout.mapScale;
    const motion=seatingRandom(this.seed^0x9c8dc04b);
    for(const [order,trip] of scheduled.entries()){
      const allowance=(clock.seating-clock.firstArrival-clock.arrivalSpacing*order-.55)*pace/scale-trip.length;
      trip.route=fanOutArrival(trip.actor,trip.route,entryLayout,motion,Math.min(1.25,allowance*.42));
      trip.length=routeLength(trip.actor,trip.route);
    }
    scheduled.sort((a,b)=>b.length-a.length||a.actor.id-b.actor.id);
    // Work back from the departure deadline. A fast pupil behind a slow
    // one would otherwise spend the entire doorway crossing inside them.
    const reserve=mapKind(this.map)==='toilet'?2.8:.46;
    const queued=stageEntryLine(scheduled,entryLayout,this.students,pace,reserve);
    let following=0;
    for(let i=scheduled.length-1;i>=0;i--){
      const {actor,length}=scheduled[i];
      const available=clock.seating-clock.firstArrival-clock.arrivalSpacing*Math.max(0,i-queued)-reserve;
      const preferred=pace*(1-Math.min(.155,i*.009)*(.76+.24*motion()));
      actor._arrivalSpeed=Math.min(pace,Math.max(length*scale/available,preferred,following-.002));
      following=actor._arrivalSpeed;
    }
    for(const [order,{actor,route}] of scheduled.entries()){
      const start=clock.firstArrival+Math.max(0,order-queued)*clock.arrivalSpacing;
      this._seatingRoutes.set(actor.id,route);
      this._seatingStarts.set(actor.id,this._sessionElapsed+start);
    }
    this._events.push({type:'teacher-office',locked:true});
    this._events.push({type:'school-bell',...startBellPosition(this.map)},{type:'stage-changed',stage:this.stage,map:this.map,duration:CLASS_START_TIMING.seating});return true;
  }
  _seatForClass(actor){this._placeAtClassSeat(actor,this.seats[actor._targetSeatId??actor.homeSeatId??actor.id]);}
  _placeAtClassSeat(actor,seat){
    Object.assign(actor,{...(this.map==='bus'?{busDeck:seat.busDeck}:{}),x:seat.x,z:seat.z,yaw:seat.yaw,seatYaw:seat.yaw,pitch:schoolSeatPitch(seat),seated:!seat.standing,seatId:seat.standing?null:seat.id,bedId:seat.surface==='bed'?seat.id:null,lying:false,crouched:false,holding:false,mood:idleMood(this.map,{seated:!seat.standing,busDeck:seat.busDeck}),visible:true});
    if(this._onBed(actor)){resetDormRest(actor);this._setBedPose(actor);}
    if(actor._slots.length&&!seat.standing)this._switchDeskStock(actor,false,seat.id);
    if(this._hasStallDoor(seat)&&!actor.isPlayer&&!actor.networkHuman)this._toiletDoorTargets[seat.id]=false;
  }
  _hasStallDoor(seat){return seat.surface==='toilet'&&mapKind(this.map)==='toilet';}
  _enterStall(actor,seat,dt){
    if(!this._hasStallDoor(seat))return true;
    if(actor._enteringStall!==seat.id){actor._enteringStall=seat.id;actor._stallSteps=[stallPoint(seat,.43,1.30),stallPoint(seat,.12,.68)];}
    this._toiletDoorTargets[seat.id]=true;
    if(this.toiletDoors[seat.id]<.90){actor.mood='standing';return false;}
    if(!this._follow(actor,actor._stallSteps,AI_WALK_SPEEDS.student,dt))return false;
    delete actor._enteringStall;delete actor._stallSteps;return true;
  }
  _departBus(){
    if(this.busDepartureAt!=null)return;
    const {minX,maxX,minZ,maxZ}=BUS.body;
    const inside=a=>a.x>=minX+.18&&a.x<=maxX-.18&&a.z>=minZ+.18&&a.z<=maxZ-.18;
    const assigned=new Set(this.students.filter(s=>s.seated&&inside(s)).map(s=>s.seatId));
    for(const pupil of this.students){
      if(inside(pupil)&&(pupil.seated||pupil.isPlayer||pupil.networkHuman))continue;
      const preferred=this.seats[pupil._targetSeatId??pupil.id];
      const seat=preferred&&!preferred.playerOnly&&!assigned.has(preferred.id)?preferred:coachSeats.find(s=>!assigned.has(s.id));
      if(!seat)continue;
      assigned.add(seat.id);
      this._endJump(pupil);
      Object.assign(pupil,{_targetSeatId:seat.id,_drawerOpen:false,_officeChair:false,_officeDeskId:null,_returnRoute:null});
      this._placeAtClassSeat(pupil,seat);
    }
    const driver=this.player.id===-1?this.player:this.teacher;
    if(!inside(driver)){
      this._endJump(driver);
      Object.assign(driver,BUS.driver,{busDeck:0,seated:false,seatId:null,crouched:false,_officeChair:false,_drawerOpen:false});
    }
    if(driver===this.player)Object.assign(this.teacher,{x:driver.x,z:driver.z,yaw:driver.yaw,busDeck:driver.busDeck||0});
    this._seatingRoutes.clear();
    this._seatingStarts.clear();
    this.busDepartureAt=this._sessionElapsed;
    updateLayoutDoors(this.layout,{busDeparted:true,stage:'class',surveillance:{enabled:this.tuning.trapsEnabled!==0}});
    // The station is no longer accessible. Save the boarding position (or
    // assigned seat exit) of each passenger, independently of the driver.
    for(const pupil of this.students)if(pupil.isPlayer||pupil.networkHuman)this._recordSpawn(pupil);
  }
  _beginClass(){
    const autoSeatedPlayer=false;
    if(this.radio&&Number.isFinite(this._radioNextAt))this._radioNextAt=this._sessionElapsed+1;
    queueLayoutDoors(this.layout,{officeLocked:false,officeDoorClosed:false});this._events.push({type:'teacher-office',locked:false});
    if(this.map==='bus')this._departBus();
    for(const id of Object.keys(this._toiletDoorTargets))this._toiletDoorTargets[id]=false;
    if(this.map==='dorm'){
      this.doorUses.clear();this._doorApproaches.clear();this._doorSwings.clear();
      for(const {id} of DORM_ROOMS){this._dormDoorTargets[id]=false;this.dormDoors[id]=0;}
      updateSpecialFurnitureCollisions(this.layout,this._storageState());
    }
    this.stage='class';this._stageElapsed=0;this._preparationLeft=0;this.elapsed=0;this._movement={x:0,z:0};this.teacher._movementFatigue=0;
    if(this.player.id!==-1){
      const entryLayout=createLayoutContext(this.seats,{posts:this.posts,mapScale:this.layout.mapScale,...(this.map==='playground'||isStudyRoom(this.map)?classroomDoorState(this.map):{})});
      // Plan past the rear opening even when a pupil swings its leaf into the
      // hall after the teacher has already left the office. Only reserve this
      // area for the entry route; players can still pass through either door.
      if(this.map==='playground')entryLayout.walkSolids.push(...schoolDoorSegments('rear',1,{doors:DOORS}));
      this._teacherEntryRoute=isStudyRoom(this.map)?studyWalk(this.teacher,this.board,entryLayout):walkRoute(this.teacher,this.map==='dorm'?DORM_WATCH:this.board,.23,entryLayout);
      this._teacherEntryLength=this._teacherEntryRoute.reduce((n,p,i)=>n+distance(i?this._teacherEntryRoute[i-1]:this.teacher,p),0);
      Object.assign(this.teacher,{phase:'patrol',intent:'enter',phaseTime:0,phaseDuration:this._teacherEntryLength*this.layout.mapScale/AI_WALK_SPEEDS.teacherEntry,targetId:null,looking:false,warning:false,attention:0,walkProgress:0});
      this._cast=null;this._thinkAt=Infinity;
    }
    this._events.push({type:'stage-changed',stage:this.stage},{type:'class-started',duration:this.duration,autoSeatedPlayer});
  }
  _advancePreparation(dt){
    this._sessionElapsed+=dt;this._stageElapsed+=dt;
    if(!this.player.seated&&!this.player.mapActivity&&!this._restrained()){const speed=groundMoveSpeed(this.player,this.map,this.radio,this.layout.mapScale),pos=this._moveInRoom(this.player,this._movement.x*speed*dt*movementScale(this.player,this._movement),this._movement.z*speed*dt*movementScale(this.player,this._movement));this.player.x=pos.x;this.player.z=pos.z;}
    if(this.player.id===-1)Object.assign(this.teacher,{...(this.map==='bus'?{busDeck:this.player.busDeck||0}:{}),x:this.player.x,z:this.player.z,yaw:this.player.yaw});
    this._advanceBreakChalk(dt);
    if(this.stage!=='seating')return;
    if(this.map==='playground')for(const a of this.students)walkFieldBeforeClass(this,a,dt);
    else this._advanceArrivals(dt);
    this._preparationLeft=Math.max(0,this._preparationLeft-dt);if(this._preparationLeft<=EPS)this._beginClass();
  }
  _balanceHallQueue(turn){
    // Only students still heading for the same corridor turn can exchange
    // destinations. Preserve their individual approaches and departure times.
    const queue=[];
    for(const [id,route] of this._seatingRoutes){
      const actor=this.students[id];
      const at=route.findIndex(p=>distance(p,turn)<=EPS);
      if(at<0||actor.networkHuman||actor.isPlayer||actor.seated||this._restrained(actor))continue;
      const delay=Math.max(0,(this._seatingStarts.get(id)||0)-this._sessionElapsed);
      const prefix=route.slice(0,at+1);
      const approach=delay*AI_WALK_SPEEDS.student+routeLength(actor,prefix);
      const tail=route.slice(at+1);
      queue.push({actor,prefix,approach,remaining:routeLength(turn,tail),route:tail,seat:actor._targetSeatId});
    }
    const destinations=queue.slice().sort((a,b)=>b.remaining-a.remaining);
    queue.sort((a,b)=>a.approach-b.approach).forEach(({actor,prefix},i)=>{
      actor._targetSeatId=destinations[i].seat;
      actor._arrivalSpeed=AI_WALK_SPEEDS.student;
      this._seatingRoutes.set(actor.id,prefix.concat(destinations[i].route));
    });
  }
  _advanceArrivals(dt){
    let hallTurn=null;
    const leading=this.stage==='seating'&&isStudyRoom(this.map)?[]:null;
    for(const [id,route] of this._seatingRoutes){
      const actor=this.students[id];
      if(actor._returnRoute){this._seatingRoutes.delete(id);this._seatingStarts.delete(id);continue;}
      if(actor.networkHuman||actor.seated){this._seatingRoutes.delete(id);this._seatingStarts.delete(id);continue;}
      if(this._restrained(actor))continue;
      actor.holding=false;
      if(this._sessionElapsed+EPS<(this._seatingStarts.get(id)||0)){actor.mood='standing';continue;}
      if(actor.visible===false&&this.students.some(other=>other!==actor&&other.visible!==false&&!other.seated&&distance(actor,other)<.48))continue;
      actor.visible=true;actor.mood='walking';
      const target=actor._targetSeatId??actor.homeSeatId??id;
      if(this.students.some(other=>other!==actor&&other.seated&&other.seatId===target)){
        const reserved=new Set([...this._seatingRoutes.keys()].filter(k=>k!==id).map(k=>this.students[k]._targetSeatId??this.students[k].homeSeatId??k));
        const turn=actor.x>=CORRIDOR.minX&&turnedClass(this.map)?route.findIndex(p=>p.x<CORRIDOR.minX)-1:-1;
        const from=turn>=0?route[turn]:actor;
        let best=null;
        for(const seat of this.seats){
          if(reserved.has(seat.id)||this.students.some(other=>other!==actor&&other.seated&&other.seatId===seat.id))continue;
          const replacement=isStudyRoom(this.map)?seatArrival(from,seat,this.layout):arrivalPath(from,this._walkRoute(from,this._seatApproach(seat),.2),this.layout);
          if(!replacement.length&&distance(from,seat)>1e-8)continue;
          const length=routeLength(from,replacement);
          if(!best||length<best.length)best={seat,route:replacement,length};
        }
        if(!best)continue;
        actor._targetSeatId=best.seat.id;
        actor._arrivalSpeed=AI_WALK_SPEEDS.student;
        if(turn>=0){hallTurn=from;best.route.unshift(...route.slice(0,turn+1));}
        route.splice(0,route.length,...best.route);
      }
      if(actor._enteringStall==null&&!route.length&&distance(actor,this._seatApproach(this.seats[actor._targetSeatId??actor.homeSeatId??id]))>1e-8){const replacement=this._walkRoute(actor,this._seatApproach(this.seats[actor._targetSeatId??actor.homeSeatId??id]),.2);route.push(...replacement);if(!route.length)continue;}
      const before={x:actor.x,z:actor.z};
      let pace=actor._arrivalSpeed??AI_WALK_SPEEDS.student;
      if(leading&&route.length&&dt>0){
        // Earlier departures have priority where two paths join. Yield only
        // to a walker ahead, never to someone beside or behind this pupil.
        const dx=route[0].x-actor.x,dz=route[0].z-actor.z;
        for(const other of leading){
          const x=other.x-actor.x,z=other.z-actor.z;
          if(x*x+z*z>=.68*.68||x*dx+z*dz<=0)continue;
          pace=Math.min(pace,Math.max(0,Math.hypot(x,z)*this.layout.mapScale-.54)/dt);
        }
        if(pace<actor._arrivalSpeed){
          // Budget the time we can yield against the actual remaining
          // path. A narrow merge should never require sprinting later.
          const left=routeLength(actor,route)*this.layout.mapScale;
          const remaining=Math.max(.001,CLASS_START_TIMING.seating-this._stageElapsed-.14);
          const limit=AI_WALK_SPEEDS.student;
          pace=Math.min(limit,Math.max(pace,(left-remaining*limit)/dt));
          actor._arrivalSpeed=Math.min(limit,Math.max(actor._arrivalSpeed,(left-pace*dt)/remaining));
        }
      }
      const arrived=this._follow(actor,route,pace,dt);
      if(leading&&!arrived)leading.push(actor);
      if(!arrived&&nonStudyMaps.has(mapKind(this.map))&&distance(before,actor)<1e-8&&this._sessionElapsed>=(actor._arrivalRetryAt||0)){actor._arrivalRetryAt=this._sessionElapsed+.5;const replacement=this._walkRoute(actor,this._seatApproach(this.seats[actor._targetSeatId??actor.homeSeatId??id]),.2);if(replacement.length)route.splice(0,route.length,...replacement);}
      if(arrived){
        // Class-time movement can occupy a late pupil's reserved chair. Wait
        // rather than placing two people on the same seat.
        if(this.students.some(other=>other!==actor&&other.seated&&other.seatId===(actor._targetSeatId??actor.homeSeatId??id)))continue;
        if(!this._enterStall(actor,this.seats[actor._targetSeatId??actor.homeSeatId??id],dt))continue;
        this._seatForClass(actor);this._seatingRoutes.delete(id);this._seatingStarts.delete(id);
        this._events.push({type:'student-seated',studentId:id});
      }
    }
    if(hallTurn)this._balanceHallQueue(hallTurn);
  }
  castWorkshop(index){return this._workshop?.cast(this.player,index)??false;}
  _restrained(actor=this.player){return !!actor._piloting||actor._clampedBy!=null||actor._stillUntil>this.elapsed+EPS||actor.caught||['stunned','carried','bound'].includes(actor.captivity);}
  _penActive(actor=this.player){return this.status==='playing'&&this.stage==='class'&&!this.paused&&!actor._computerActive&&!this._restrained(actor)&&actor._drawnSlot!==null&&actor._slots[actor._drawnSlot]?.action==='pen';}
  _penWriting(actor=this.player){return this._penActive(actor)&&actor.seated&&!actor._officeChair&&!this.seats[actor.seatId]?.hidePen&&actor._penMode==='writing';}
  _penTwirling(actor=this.player){return this._penActive(actor)&&!this._penWriting(actor);}
  _updateStudentMood(s){
    const read=s.seated&&!s._officeChair&&s._drawnSlot==null&&this.books[s.seatId]?.raised&&!this.seats[s.seatId]?.hideBook;
    s.mood=s._computerActive&&s.seated?'computer':s.holding?s.action:read?'reading':s.seated||mapKind(this.map)==='playground'?idleMood(this.map,s):'walking';
  }
  togglePenMode(){
    const p=this.player;if(!p.seated||p._officeChair||this.seats[p.seatId]?.hidePen||!this._penActive(p))return false;
    p._penMode=p._penMode==='writing'?'twirling':'writing';
    if(p._penMode==='writing')poseDeskBook(this.books[p.seatId],false);
    p.mood=p._penMode==='writing'?'writing':'pen-twirling';this.holding=p.holding=false;return true;
  }
  setDrawerOpen(open){
    if(typeof open!=='boolean'||!this._classInputAllowed()||this._restrained()||!this.player.seated||this.player._drawerOpen===open)return false;
    // Opening/closing storage never takes or returns the held object.
    const p=this.player;
    if(this._onBed(p)){
      // A carried snack still belongs to the cupboard it came from.
      // Never open a second bunk with the first bunk's slots attached.
      if(p.lying||p._drawnSlot!==null&&(p._heldSource?.seatId!==p.seatId||!this._canReturnItem(p)))return false;
    }else if(p._drawnSlot!==null)return false;
    p._drawerOpen=open;return true;
  }
  setBookRaised(raised){
    const p=this.player;if(typeof raised!=='boolean'||!this._classInputAllowed()||this._restrained(p)||!p.seated||p._drawnSlot!==null)return false;
    const book=this.books[p.seatId];if(this.seats[p.seatId]?.hideBook||!book||book.raised===raised)return false;
    poseDeskBook(book,raised);this._updateStudentMood(p);return true;
  }
  toggleDrawer(){
    if(!this._classInputAllowed()||this._restrained()||!this.player.seated)return false;
    const p=this.player;if(this._onBed(p)&&p.lying)return false;if(!p._drawerOpen&&!atSourceDesk(p,p._heldSource))return false;
    p._drawerOpen=!p._drawerOpen;return true;
  }
  toggleBook(){
    const p=this.player;if(!this._classInputAllowed()||this._restrained(p)||!p.seated)return false;
    const book=this.books[p.seatId];if(!book||this.seats[p.seatId]?.hideBook||this._penWriting(p))return false;
    poseDeskBook(book,!book.raised);
    if(p._drawnSlot==null)this._updateStudentMood(p);
    return true;
  }
  selectSlot(index){
    this._sanitizeActorItems(this.player);
    const p=this.player,slot=p._slots[index];
    if(!Number.isInteger(index)||!slot?.action||this.stage!=='class'||this.paused||this._restrained(p)||!p.seated||!['ready','playing'].includes(this.status))return false;
    if(p._drawnSlot!==null&&index!==p._drawnSlot||reservedByOther(slot,p))return false;
    p._selectedSlot=index;this.selected=slot.action;p.action=slot.action;p.progress=slot.progress;return true;
  }
  selectAction(action){
    if(!Object.hasOwn(this._itemRules,action))return false;
    const p=this.player,matches=slot=>slot?.action===action&&!reservedByOther(slot,p);
    return this.selectSlot(matches(p._slots[p._selectedSlot])?p._selectedSlot:p._slots.findIndex(matches));
  }
  takeSlot(index){
    const p=this.player;
    if(!this._classInputAllowed()||this._restrained(p)||!p.seated||!p._drawerOpen||p._drawnSlot!==null||this._onBed(p)&&p.lying)return false;
    if(!this.selectSlot(index))return false;
    this.stopComputer();
    const slot=p._slots[index];
    slot.heldBy=p.id;this._claimItemSource(p);if(slot.dish)p._heldSource.dish=slot.dish;
    p._drawnSlot=index;this.hold(false);this._updateStudentMood(p);return true;
  }
  _claimItemSource(actor){
    delete actor._gesture;
    actor._heldSource={office:Boolean(actor._usingOfficeStock),seatId:actor._usingOfficeStock?null:actor.seatId,deskId:actor._usingOfficeStock?actor._officeDeskId:null};
    if(!actor._usingOfficeStock&&Number.isInteger(actor.seatId)&&actor.seatId>=0){actor._stockSeatId=actor.seatId;this.classSlotsBySeat.set(actor.seatId,actor._slots);}
  }
  dropIntoToilet(id,actor=this.player){
    if(!['toilet','pool','bus'].includes(this.map)||!this._classInputAllowed()||actor.id<0||this._restrained(actor)||this.toiletClogs[id]||this.toiletFlushes[id]?.end>this.elapsed)return false;
    const seat=Number.isInteger(id)?this.seats[id]:null,slot=actor._slots[actor._drawnSlot];
    if(seat?.surface!=='toilet'||this.map==='bus'&&actor.busDeck===1||!slot?.action||slot.heldBy!==actor.id)return false;
    const ownsSeat=actor.seated&&actor.seatId===id&&!actor._officeChair;
    const c=Math.cos(seat.yaw||0),t=Math.sin(seat.yaw||0),dx=actor.x-seat.x,dz=actor.z-seat.z;
    const lateral=dx*c-dz*t,forward=dx*t+dz*c;
    if(!ownsSeat&&(actor.seated||Math.abs(lateral)>.82||forward<-.38||forward>1.43||!this._clearWallSegment(actor,seat)))return false;
    if(actor.pitch<.32)return false;
    this.toiletFlushes[id]={end:this.elapsed+1,item:slot.action,...(slot.dish?{dish:slot.dish}:{})};
    this.toiletClogs[id]=this._drawerRoll()<.05;
    this._events.push({type:'toilet-flush',studentId:actor.id,toiletId:id,x:seat.x,z:seat.z});
    if(slot.action==='plunger'&&putPlungerBack(this,actor))return true;
    if(slot.action==='pen'){
      this.penOwners.delete(actor._penSeatId);
      actor._penTaken=false;actor._penMode=null;actor._penSeatId=null;
      actor._slots.splice(actor._drawnSlot,1);actor._selectedSlot=0;
    }
    delete slot.heldBy;delete slot.dish;slot.action=null;slot.progress=0;slot.readyAt=this.elapsed+this.tuning.deskRefill;
    actor._drawnSlot=null;actor.holding=false;actor._eating=false;actor.progress=0;actor.action=null;
    if(slot.temporary)actor._slots=[];
    this._finishHeldItem(actor);
    if(actor===this.player){this.holding=false;this.selected=actor._slots[actor._selectedSlot]?.action||'snack';}
    actor._drawerOpen=false;return true;
  }
  throwIngredient(){
    const p=this.player,slot=p._slots?.[p._drawnSlot];
    if(this.map!=='hotpot'||!this._classInputAllowed()||p.id<0||p.mapActivity||p._shadow||
      this._restrained(p)||p._eating||!slot||slot.heldBy!==p.id||
      !['hotpotPlate','hotpotBite'].includes(slot.action)||!Object.hasOwn(HOTPOT_RECIPES,slot.dish))return false;
    delete p._gesture;
    return dropLoose(this,true);
  }
  takeCookedPiece(id,pieceId){return takeCookedPiece(this,id,pieceId);}
  takeMeal(id,lap){return takeMeal(this,id,lap);}
  setExamCopy(id){return copyExam(this,id);}
  setExamMode(mode,slot){return examMode(this,mode,slot);}
  setExamUse(question){return examUse(this,question);}
  _canReturnItem(actor=this.player){
    if(actor._drawnSlot===null)return false;
    const source=actor._heldSource;
    if(source?.leftover||source?.loose)return false;
    if(!source)return actor.seated; // Compatibility for an already-held legacy state.
    if(source.pot!=null)return canReplacePiece(this,actor);
    if(source.meal!=null)return canReturnMeal(this,actor);
    if(source.vending)return !this.vendingStock[source.machineId]?.action&&this._vendingInReach(actor,source.machineId,'pickup');
    const place=source.office?OFFICE_CHAIRS.find(c=>c.deskId===source.deskId||(source.deskId===OFFICE_DESK.id&&c.id===OFFICE_CHAIR.id)):this.seats[source.seatId];
    // The two bunks overlap in plan view but have separate cupboards.
    if(place?.surface==='bed')return this._onBed(actor)&&!actor.lying&&atSourceDesk(actor,source);
    return Boolean(place&&distance(actor,place)<1.35&&this._clearWallSegment(actor,place));
  }
  _replaceCookedPiece(actor){
    const source=actor._heldSource;
    if(source?.pot==null||!canReplacePiece(this,actor))return false;
    this.hotpots[source.pot].pieces.push({id:source.pieceId,dish:source.dish,readyAt:this.elapsed});
    actor._slots=[];actor._selectedSlot=0;actor.action=null;
    if(actor===this.player)this.selected='snack';
    return true;
  }
  _finishHeldItem(actor){
    if(actor._clampId!=null)releaseClamp(this,actor);
    if(!actor._heldSource)return;
    actor._heldSource=null;
    if(actor.seated)this._switchDeskStock(actor,Boolean(actor._officeChair),actor._officeChair?actor._officeDeskId:actor.seatId);
  }
  returnItem(){
    const p=this.player;
    if(p._clampId!=null&&this._classInputAllowed())return releaseClamp(this,p);
    const machineId=p._heldSource?.machineId,meal=p._heldSource?.meal;
    if(!(machineId?this._inputAllowed():this._classInputAllowed())||this._restrained(p)||!this._canReturnItem(p))return false;
    this.hold(false);const slot=p._slots[p._drawnSlot];if(slot?.heldBy===p.id)delete slot.heldBy;
    const food=p._heldSource;
    if(food?.pot!=null)this._replaceCookedPiece(p);
    if(meal!=null){
      if(slot?.action==='tongs'&&slot.grabs)this.mealCharges[meal]={lap:food.lap,grabs:slot.grabs};
      delete this.mealsTaken[meal];p._slots=[];p._selectedSlot=0;p.action=null;this.selected='snack';}
    if(machineId&&slot){
      this.vendingStock[machineId]={...this.vendingStock[machineId],action:slot.action,droppedAt:this._sessionElapsed-VENDING_FALL_SECONDS};
      p._slots=[];p._selectedSlot=0;p.action=null;this.selected='snack';
    }
    if(slot?.action==='pen'){p._slots.splice(p._drawnSlot,1);this.penOwners.delete(p._penSeatId);p._penSeatId=null;p._penTaken=false;p._penMode=null;p._selectedSlot=0;this.selected=p.action=p._slots[0]?.action||'snack';}
    // A neighbouring drawer may still be within reach. Returning the item
    // does not pull out the new desk's tray or turn the view towards it.
    p._drawnSlot=null;this._finishHeldItem(p);
    p._drawerOpen=Boolean(atSourceDesk(p,food)&&slot?.action!=='pen');
    this._updateStudentMood(p);
    return true;
  }
  startComputer(seatId=this.player.seatId){
    const p=this.player,seat=this.seats[seatId];
    if(!Number.isInteger(seatId)||!this._classInputAllowed()||mapKind(this.map)!=='computer'||this._restrained(p)||p._drawnSlot!==null||!withinComputerReach(p,seat))return false;
    if(this.students.some(s=>s!==p&&(s.seated&&s.seatId===seatId||s._computerActive&&s._computerSeatId===seatId)))return false;
    if(p._computerActive&&p._computerSeatId===seatId)return true;
    resetComputerPlayback(p);p._computerSeatId=seatId;p._computerActive=true;p._computerApp='desktop';p._computerSelection=0;p.action='computer';p._drawerOpen=false;this.selected='computer';this.holding=p.holding=false;return true;
  }
  computerApp(app){app=canonicalComputerApp(app);const p=this.player;if(!this._classInputAllowed()||!p._computerActive||!['desktop',...COMPUTER_APPS].includes(app))return false;p._computerApp=app;if(app!=='desktop')p._computerSelection=COMPUTER_APPS.indexOf(app);resetComputerPlayback(p);
    if(app==='miner'||app==='tetris'||app==='bricks'){
      p._arcades??={};if(!p._arcades[app])p._arcades[app]=createArcade(app,this.seed+31*p.id);
    }
    if(app==='snake'&&(!p._snake||!p._snake.alive))p._snake=createSnake((this.seed+p.id)>>>0);return true;}
  setComputerPlayback(value){const p=this.player;return reportComputerPlayback(p,value,this.elapsed,this._classInputAllowed()&&mapKind(this.map)==='computer'&&p._computerActive&&p._computerApp==='valorant'&&withinComputerReach(p,this.seats[p._computerSeatId??p.seatId])&&!this._restrained(p)&&this._team.has(p.id));}
  computerSelect(direction){const p=this.player;if(!this._classInputAllowed()||!p._computerActive||!['up','down','left','right'].includes(direction))return false;
    if(p._computerApp==='snake')return this.snakeDirection(direction);
    if(p._computerApp!=='desktop')return arcadeInput(p._arcades?.[p._computerApp],direction);
    p._computerSelection=nextComputerApp(p._computerSelection,direction);return true;}
  computerConfirm(){
    const p=this.player;if(!p._computerActive||!this._classInputAllowed())return false;
    if(p._computerApp==='desktop')return this.computerApp(COMPUTER_APPS[p._computerSelection||0]);
    if(p._computerApp==='snake'&&p._snake?.alive===false)return this.computerApp('snake');
    const game=p._arcades?.[p._computerApp];if(!game)return false;
    if(!game.alive){p._arcades[p._computerApp]=createArcade(p._computerApp,(game.seed+1)>>>0);return true;}
    return arcadeInput(game,'confirm');
  }
  computerBack(){return this.player._computerActive&&this.player._computerApp!=='desktop'?this.computerApp('desktop'):this.stopComputer();}
  _computerSnapshot(actor){return{active:!!actor._computerActive,stationId:actor._computerActive?(actor._computerSeatId??actor.seatId):null,app:canonicalComputerApp(actor._computerApp||'desktop'),selectedApp:actor._computerSelection||0,snake:snakeSnapshot(actor._snake),...(actor._computerActive&&actor._arcades?.[actor._computerApp]?{arcade:arcadeSnapshot(actor._arcades[actor._computerApp])}:{}),valorant:{elapsed:actor._computerProgress||0}};}
  snakeDirection(direction){return this._classInputAllowed()&&this.player._computerActive&&this.player._computerApp==='snake'&&turnSnake(this.player._snake,direction);}
  _leaveComputer(p){
    resetComputerPlayback(p);p._computerActive=false;p._computerApp='desktop';p._computerSeatId=null;
    p.holding=false;p.action=p._slots[p._selectedSlot]?.action||'snack';
    if(p===this.player){this.holding=false;this.selected=p.action;}
  }
  stopComputer(){
    if(!this.player._computerActive)return false;
    this._leaveComputer(this.player);return true;
  }
  hold(value,potId){
    if(value===false&&this.player._examMode)this.setExamUse(null);
    if(typeof value!=='boolean')return false;
    this._sanitizeActorItems(this.player);
    if(value&&(this.stage!=='class'||this.player.mapActivity))return false;
    const p=this.player;
    if(value&&(p._shadow||this._isStunned(p)))return false;
    if(potId!==undefined&&(!value||p._slots[p._drawnSlot]?.action!=='hotpotPlate'))return false;
    if(value)delete p._gesture;
    if(value&&this._classInputAllowed()&&!this._restrained(p)&&p._burpUntil>this.elapsed)return this.burp();
    if(!value){p._bubbleHolding=false;if(p.action==='gum'&&p.captivity!=='bound')this._cancelBubble(p,true);}
    if(value&&this._inputAllowed()&&p.captivity==='bound'&&this._team.has(p.id)){
      if(this.elapsed+EPS<(p._bubbleCooldownUntil||0))return false;
      p._bubbleHolding=true;this.holding=true;return true;
    }
    if(value&&this._inputAllowed()&&this._restrained(p)){p._struggleAt=this.elapsed;return false;}
    if(!value){this.holding=false;p.holding=false;p._eating=false;const slot=p._slots[p._selectedSlot];if(p._drawnSlot===p._selectedSlot&&(slot?.heldBy===undefined||slot.heldBy===p.id)&&(CLASSROOM_ACTIONS[slot?.action]?.releaseToUse||isSupply(slot?.action)||slot?.action==='hotpotPlate'||FOOD_ACTIONS.includes(slot?.action)||isEnergy(slot?.action))){slot.progress=0;p.progress=0;p._useElapsed=0;p._nextUseSound=0;}return false;}
    if(this._inputAllowed()&&!this._restrained(p)&&p.seated&&p._computerActive){this.selected=p.action='computer';this.holding=p.holding=true;return true;}
    const slot=p._slots[p._selectedSlot];
    if(!this._inputAllowed()||this._restrained(p)||!slot?.action||p._drawnSlot!==p._selectedSlot)return false;
    if(reservedByOther(slot,p))return false;
    if(isSupply(slot.action)){
      if(!canUseSupply(this,p,slot.action))return false;
      if(slot.action==='tongs')return clampPupil(this,p);
      if(slot.action==='blowpipe'){this._completeAction(p,slot);return true;}
    }
    if(slot.action==='hotpotPlate'){
      const pot=aimedPot(this,p);
      if(!pot||potId!==undefined&&pot.id!==potId)return false;
      this._completeAction(p,slot);return slot.action===null;
    }
    if(isEnergy(slot.action)&&(this.workshop!=='curse'||this.stage!=='class'||p.id<0||p._energy>=100))return false;
    if(this._itemRules[slot.action].instantThrow){this._completeAction(p,slot);return true;}
    // The desktop pen is a continuous disguise, never a timed use/score action.
    if(slot.action==='pen'||slot.action==='foodWaste'||slot.action==='plunger'){this.holding=p.holding=false;return false;}
    this.selected=slot.action;p.action=slot.action;this.holding=true;p.holding=true;return true;
  }
  // Release pops the held bubble. Thrown items leave the hand on press.
  releaseUse(){
    const p=this.player,slot=p._slots[p._selectedSlot];
    if(!this._isStunned(p)&&this._classInputAllowed()&&p.captivity==='bound'&&this._team.has(p.id)&&p._bubbleHolding)return this._releaseBubble(p);
    if(this._classInputAllowed()&&!this._restrained(p)&&this.holding&&slot?.action==='gum'&&p._drawnSlot===p._selectedSlot){if(p._bubbleElapsed>0){this._touchMouthBubble(p);this._events.push({type:'gum-pop',studentId:p.id,x:p.x,y:this._bubbleHeadHeight(p),z:p.z});this._completeAction(p,slot);return true;}}
    if(this._classInputAllowed()&&!this._restrained(p)&&this.holding&&CLASSROOM_ACTIONS[slot?.action]?.releaseToUse&&p._drawnSlot===p._selectedSlot){
      this._completeAction(p,slot);return true;
    }
    this.hold(false);return false;
  }
  jump(){
    const p=this.player;if(p._stillUntil>this.elapsed+EPS||p._shadow)return false;
    if(!this._inputAllowed()||!freeToJump(p)||this._jumpers.has(p)||
      (p.id===-1&&(this._writing||this.surveillance?.viewing!=null)))return false;
    const {ground,limit}=jumpBounds(p,this.map);
    if(limit-ground<.02)return false;
    if(this._workshop&&p.id>=0&&p._haste>this.elapsed)p._vault=true;
    const speed=p._vault?JUMP_SPEED*Math.SQRT2:JUMP_SPEED;
    this._jumpers.set(p,{y:ground,speed});
    p.jumpHeight=0;p.jumpSpeed=speed;return true;
  }
  _endJump(p){
    this._jumpers.delete(p);delete p.jumpHeight;delete p.jumpSpeed;delete p._vault;
    if(p.id===-1){delete this.teacher.jumpHeight;delete this.teacher.jumpSpeed;}
  }
  _advanceJumps(dt){
    for(const p of this.students){
      if(p._standWhenClear&&(p.small||!p.crouched||!blocked(p.x,p.z,.18,this.layout,p.busDeck))){
        p._standWhenClear=false;p.crouched=false;
      }
    }
    for(const [p,flight] of this._jumpers){
      const {ground,limit}=jumpBounds(p,this.map);
      const support=vaultSupport(p,this.layout);
      if(!freeToJump(p)||!stepJump(flight,dt,ground+support,limit)){
        if(!support||p.seated||p.caught||p.captivity==='carried'){this._endJump(p);continue;}
        // Keep the feet on the desktop. Walking off either edge resumes gravity.
        flight.y=ground+support;flight.speed=0;
      }
      p.jumpHeight=flight.y-ground;p.jumpSpeed=flight.speed;
      if(p.id===-1){this.teacher.jumpHeight=p.jumpHeight;this.teacher.jumpSpeed=p.jumpSpeed;}
    }
  }
  changeRadio(power){
    if(power===true||typeof power==='string'&&radioSong(power))return this.setFixtureUse('radio');
    return this._switchRadio(power,this.player);
  }
  _switchRadio(power,actor,flight=null){
    const remote=!!flight&&this.flights.get(actor.id)===flight&&['playground','bus'].includes(this.map);
    if(!this._inputAllowed()||!radioAvailable(this.map,this.stage)||!remote&&(this._restrained(actor)||!reachesRadio(this.map,actor,this.radioCorner)))return false;
    // Earlier clients sent a catalogue ID for power-on and null for power-off.
    // The host always draws the track after it accepts a new activation.
    if(power===null)power=false;
    else if(typeof power==='string'&&radioSong(power))power=true;
    const role=actor.id===-1?'teacher':'student';
    if(typeof power!=='boolean'||!remote&&power!==radioPowerFor(role,this.radio))return false;
    if(power&&!this._team.has(actor.id))return false;
    // Resolve simultaneous holds once. A pending press cannot revive a
    // station after the teacher has switched it off.
    for(const [p,use] of this.fixtureUses)if(use.id==='radio')this.fixtureUses.delete(p);
    if(!power){this.radio=null;return true;}
    const current=this.radio;
    const pool=current?RADIO_SONGS.filter(song=>song.id!==current.track):RADIO_SONGS;
    const song=pool[Math.floor(this._random()*pool.length)];
    // Changing the song keeps the running score timer and its owner.
    if(!current)this._radioNextAt=this._sessionElapsed+1;
    this.radio={track:song.id,studentId:current?.studentId??actor.id,startedAt:this._sessionElapsed,activation:++this._radioActivation};
    if(song.studentSpeedBoost){
      this.radio.studentSpeedBoost=true;
      this._events.push({type:'music-speed-boost'});
    }
    return true;
  }
  _advanceRadio(){
    if(!this.radio||this._sessionElapsed+EPS<this._radioNextAt)return;
    const student=this.students[this.radio.studentId];
    if(!student){this._radioNextAt=Infinity;return;}
    const seconds=1+Math.floor(this._sessionElapsed+EPS-this._radioNextAt);
    this._radioNextAt+=seconds;
    this._creditScore(student,seconds/10);
    if(this.score>=this.target)this._finish('won','mischief');
  }
  controlSupply(op){
    if(!this._classInputAllowed()||this.player.id<0)return false;
    if(op==='release'){
      const p=this.player;
      if(p._clampedBy!=null)return releaseClamp(this,this.students[p._clampedBy]);
      return releaseClamp(this,p);
    }
    return droneInput(this,this.player,op);
  }
  setMovement(x,z){if(this.player._piloting)return steerDrone(this,this.player,'move',x,z);if(!valid(x)||!valid(z)||!this._allowsWalking()||this._restrained())return false;const n=Math.max(1,Math.hypot(x,z));this._movement={x:clamp(x/n,-1,1),z:clamp(z/n,-1,1)};return true;}
  get flightHeading(){
    const drone=this.flights?.get(this.player.id);
    return drone?{yaw:drone.yaw,pitch:drone.pitch}:null;
  }
  setLook(yaw,pitch){if(this.player._piloting)return steerDrone(this,this.player,'look',yaw,pitch);if(this.player._stillUntil>this.elapsed+EPS||!valid(yaw)||!valid(pitch)||!this._allowsWalking())return false;this.player.yaw=angle(yaw);this.player.pitch=clamp(pitch,-Math.PI/2,Math.PI/2);return true;}
  setSprint(value){
    const p=this.player;if(typeof value!=='boolean'||p.id!==-1)return false;
    if(!value){p.sprinting=false;return true;}
    if(p._shadow||!this._inputAllowed()||this._restrained(p)||p.seated||p._computerActive)return false;
    if(this._workshop&&this.stage==='class'&&this.teacher.stamina<.05)return false;
    p.sprinting=true;p.crouched=false;return true;
  }
  _canGesture(p,g){
    return this.status==='playing'&&p.id>=0&&!p._piloting&&p._clampedBy==null&&!this._isStunned(p)&&!p._shadow&&!(p._stillUntil>this.elapsed+EPS)
      &&!this._onBed(p)&&!p._drawerOpen&&p._drawnSlot==null&&!p._examMode&&!p._penTaken&&!p._computerActive
      &&!p._bubbleHolding&&!p.holding&&!this.fixtureUses.has(p)&&!(p.seated&&this.books[p.seatId]?.raised)
      &&!gestureBlock(g,p);
  }
  playGesture(id){
    const p=this.player;
    // Passengers may use the wheel while the lift moves. It does not
    // grant access to any of the lift's item or floor controls.
    if(arguments.length!==1||this.status!=='playing'||this.paused||p.id<0)return false;
    if(id===null){delete p._gesture;return true;}
    const g=gestureById(id);
    if(!g||!this._canGesture(p,g)||this._rescueId!=null||this.doorUses.has(p))return false;
    // A crawl can end only where standing collision permits it.
    if(p.crouched){
      const previous=p._standWhenClear;
      this.setCrouch(false);
      if(p.crouched){p._standWhenClear=previous;return false;}
    }
    p._gesture={id,at:this._sessionElapsed};
    return true;
  }
  _checkGesture(s){
    if(!s._gesture)return;
    const g=gestureById(s._gesture.id);
    if(!g||s.crouched||!this._canGesture(s,g)||this._sessionElapsed-s._gesture.at>=gestureDuration(s._gesture,g)+LOWER_TIME)delete s._gesture;
  }
  setCrouch(value){
    if(typeof value!=='boolean')return false;
    // Releasing a held posture must work even after focus loss or restraint.
    if(!value){
      const p=this.player;
      p._standWhenClear=Boolean(p.crouched&&!p.small&&!p.seated&&!this._restrained(p)&&blocked(p.x,p.z,.18,this.layout,p.busDeck));
      p.crouched=p._standWhenClear;
      return true;
    }
    if(this.player.id===-1){this.player.crouched=false;return false;}
    if(!this._inputAllowed()||this._restrained()||this.player.seated||this.player.mapActivity||this._jumpers.has(this.player))return false;
    delete this.player._gesture;this.player._standWhenClear=false;this.player.crouched=true;return true;
  }
  _seatExit(p){
    const seat=p._officeChair?(OFFICE_CHAIRS.find(c=>c.id===p._officeChairId)||OFFICE_CHAIR):this.seats[p.seatId]||{...p,yaw:p.seatYaw};
    // On the coach the shorter cubicle places a cabinet directly ahead
    // of the bowl. Stand on the clear side, still inside the closed door.
    return seat.surface==='toilet'?[.80,1,.68].map(z=>stallPoint(seat,this.map==='bus'?.25:0,z)).find(q=>!blocked(q.x,q.z,.18,this.layout)):
      Number.isFinite(seat.exitX)?(!blocked(seat.exitX,seat.exitZ,.18,this.layout,seat.busDeck)?{x:seat.exitX,z:seat.exitZ}:null):chairExit(seat,.18,this.layout);
  }
  _leaveSeat(p,exit){
    if(p._examMode)cancelExamAction(p);
    if(p._penTaken)p._penMode='twirling';this.hold(false);this.stopComputer();Object.assign(p,{x:exit.x,z:exit.z,_drawerOpen:false,seated:false,seatId:null,bedId:null,lying:false,sleeping:false,_officeChair:false});this._observe('stand',p.id,'已离开座位。');return 'stood';
  }
  unstuck(){
    const p=this.player,teacher=p.id===-1;
    if(arguments.length||!this._inputAllowed()||this.stage==='dismissal'||this._restrained(p)||
       p._shadow||p._clampId!=null||p.mapActivity||this._isStunned(teacher?this.teacher:p)||
       teacher&&(this.teacher.carriedId!=null||this.surveillance?.viewing!=null)||
       this._sessionElapsed-(p._unstuckAt??-Infinity)<1)return false;
    const spot=recoverySpot(this);
    if(!spot)return false;

    // Leave the usual seat/bed/computer state without resetting inventory,
    // score, timers or the occupants of any other seats.
    if(p.seated)this._leaveSeat(p,spot);
    else if(p._computerActive)this.stopComputer();
    p._drawerOpen=false;
    if(teacher)this.setWriting(false);
    this._endJump(p);
    this.doorUses.delete(p);this.fixtureUses.delete(p);
    this._movement={x:0,z:0};this._rescueId=null;this._rescueProgress=0;
    delete p._gesture;
    Object.assign(p,{...spot,crouched:false,_standWhenClear:false,sprinting:false,
      _unstuckAt:this._sessionElapsed,relocation:(p.relocation||0)+1});
    if(teacher)Object.assign(this.teacher,{...spot,sprinting:false,relocation:p.relocation});
    this._events.push({type:'unstuck',recipientId:p.id});
    return true;
  }
  interact(seatId=null){
    if(this.player._shadow)return false;
    if(!this._inputAllowed()||this._restrained()||this.player.mapActivity)return false;
    const p=this.player;
    // Explicit seat targets are sit-only. A delayed second E must not
    // reverse a completed sit. Keep the legacy no-argument toggle.
    if(p.seated&&seatId!==null&&seatId!=='stand')return false;
    if(seatId==='stand'&&!p.seated)return false;
    if(OFFICE_CHAIRS.some(c=>c.id===seatId)&&!p.seated)return this.sitOfficeChair(seatId);
    if(p.seated){
      const exit=this._seatExit(p);
      return exit?this._leaveSeat(p,exit):false;
    }
    const occupied=new Set();
    for(const other of this.students){
      if(other===p||other.caught)continue;
      if(other.seated)occupied.add(other.seatId);
      if(other._computerActive)occupied.add(other._computerSeatId);
    }
    const seat=this.seats.filter(s=>!s.standing&&(this.map!=='bus'||s.busDeck===(p.busDeck||0))&&(seatId===null||seatId===s.id)&&!occupied.has(s.id)&&withinSeatReach(p,s)).sort((a,b)=>distance(p,this._seatInteractionPoint(a))-distance(p,this._seatInteractionPoint(b)))[0];
    if(!seat)return false;
    if(!this._clearWallSegment(p,this._seatInteractionPoint(seat))||(seat.surface==='toilet'&&!this._clearWallSegment(p,seat))||!this._switchDeskStock(p,false,seat.id))return false;
    Object.assign(p,{...(this.map==='bus'?{busDeck:seat.busDeck}:{}),x:seat.x,z:seat.z,yaw:seat.yaw,seatYaw:seat.yaw,pitch:seat.surface==='toilet'?p.pitch:schoolSeatPitch(seat),seated:true,seatId:seat.id,bedId:seat.surface==='bed'?seat.id:null,lying:false,sleeping:false,_officeChair:false,_officeDeskId:null,crouched:false});if(this._onBed(p))this._setBedPose(p);this._movement={x:0,z:0};this._observe('sit',p.id,seat.surface==='bed'?'已上床。':'已坐下。');return 'seated';
  }
  pause(value=true){if(typeof value!=='boolean'||this.status!=='playing')return this.snapshot();if(value!==this.paused){this.fixtureUses.delete(this.player);if(this.player._examMode)this.setExamUse(null);if(this.player.mapActivity?.kind==='plunge')this.releaseMapActivity();resetComputerPlayback(this.player,{progress:false});this.hold(false);this.setDoorUse(false);this.setCrouch(false);this.player.sprinting=false;this._movement={x:0,z:0};this._accumulator=0;}this.paused=value;return this.snapshot();}
  /** Fixed-step simulation; a single caller delta is bounded to 30s for safety. */
  step(dt){
    if(!valid(dt)||dt<=0||this.paused)return this.snapshot();
    if(this.status==='won'||this.status==='lost'){
      this._accumulator+=Math.min(dt,30);
      while(this._accumulator+EPS>=STEP){
        this._accumulator=Math.max(0,this._accumulator-STEP);
        advanceLayoutDoors(this.layout,STEP,[...this.students,this.player,this.teacher]);this._advanceFurniture(STEP);
        this._sessionElapsed+=STEP;
        this._advanceBreakChalk(STEP);
        this._dismissal.remaining-=STEP;
        if(this._dismissal.remaining<EPS){
          this._dismissal.complete=true;this._finishDismissal();break;
        }
        this._advanceSmoke(STEP,this._effectTime());
        if(this.map==='bus'&&this.layout.busDeparted&&this.busBrakeAt!=null&&this._sessionElapsed>=this.busBrakeAt+COACH_BRAKE_SECONDS)updateLayoutDoors(this.layout,{busDeparted:false});
      }
      return this.snapshot();
    }
    if(!this._inputAllowed())return this.snapshot();
    this._accumulator+=Math.min(dt,30,Math.max(0,this.duration-this.elapsed));
    while(this.status==='playing'){
      const tick=Math.min(STEP,this.stage==='class'?this.duration-this.elapsed:Infinity);if(this._accumulator+EPS<tick)break;
      this._accumulator=Math.max(0,this._accumulator-tick);advanceLayoutDoors(this.layout,tick,[...this.students,this.player,this.teacher]);syncDrawerCollisions(this.layout,this.map,[...this.students,this.player]);this._advanceFurniture(tick);advanceMapActivities(this,tick);this._advanceFixtures(tick);if(this.status!=='playing')break;if(this.stage==='class')this._advance(tick);else this._advancePreparation(tick);
      this._advanceJumps(tick);
      for(const [actor,wait] of this._doorApproaches)if(this._sessionElapsed-wait.last>STEP*1.5)this._doorApproaches.delete(actor);
    }
    if(this.status!=='playing')this._accumulator=0;return this.snapshot();
  }
  snapshot(){
    for(const actor of new Set([...this.students,this.player]))this._sanitizeActorItems(actor);
    for(const key of Object.keys(this.completed))if(!Object.hasOwn(CLASSROOM_ACTIONS,key))delete this.completed[key];
    const p=this.player,t=this.teacher,m=this._memory.get(p.id),selectedSlot=p._slots[p._selectedSlot];
    const actionProgress=p._computerActive?p._computerProgress:selectedSlot?.heldBy!==undefined&&selectedSlot.heldBy!==p.id?0:selectedSlot?.progress||0;
    for(const s of this.students)if(s._gesture)this._checkGesture(s);
    const capture=s=>({...supplyStatus(this,s),...(s.relocation?{relocation:s.relocation}:{}),...(s._gesture?{gesture:{...s._gesture}}:{}),...(this._workshop?{_energySpeed:s._energySpeed||1,_boostJump:s._haste>this.elapsed,_vault:!!s._vault,hiddenInShadow:!!s._shadow,still:s._stillUntil>this.elapsed+EPS}:{}),...(s.tierPlan?{tierPlan:s.tierPlan}:{}),...(this.cleanup?{broomHook:s.broomHook??null,broomPose:cleaningHands(this,s)}:{}),...(this.map==='exam'?{examWritten:s._examAnswers||0}:{}),...(s.character?{character:s.character}:{}),...(s.jumpSpeed!=null?{jumpHeight:clean(s.jumpHeight),jumpSpeed:clean(s.jumpSpeed)}:{}),...(this.map==='bus'?{busDeck:s.busDeck||0}:{}),...((this.map==='exam'&&s._examMode==='card')?{readingAnswer:true}:{}),heldDish:s._drawnSlot!=null?s._slots[s._drawnSlot]?.dish:null,sprinting:Boolean(s.id===-1&&s.sprinting&&!s.seated&&!this._restrained(s)),mapActivity:activitySnapshot(s),onBed:this._onBed(s),lying:this._onBed(s)&&Boolean(s.lying),sleeping:false,bedId:this._onBed(s)?s.bedId??s.seatId:null,supportHeight:actorFloorHeight(s,this.map,this.teacher),eyeHeight:actorEyeHeight(s,this.map),...this._visionSnapshot(s.id===-1?t:s),penTaken:Boolean(s._penTaken||s._examMode==='paper'),penSeatId:s._penSeatId??null,penWriting:this._penWriting(s)||s._examMode==='paper'&&s._examUse!=null,penTwirling:this._penTwirling(s),eating:Boolean(s._eating&&s.holding),itemThrowAge:valid(s._lastItemThrowAt)?clean(Math.max(0,this.elapsed-s._lastItemThrowAt)):999,captivity:s.captivity||'free',postId:s.postId??null,stunLeft:clean(Math.max(0,(s._chalkUntil||0)-this.elapsed)),struggleAge:this.elapsed-(s._struggleAt??-100),bubble:this._bubbleSnapshot(s)});
    return {role:'student',mapScale:this.layout.mapScale,...supplySnapshot(this,p),...radarSnapshot(this),...(this._workshop?{workshop:this._workshop.snapshot(p)}:{}),surveillance:surveillanceSnapshot(this),...(this.cleanup?{cleanup:cleanupSnapshot(this)}:{}),radioCorner:this.radioCorner,fixtureUse:this.fixtureUses.has(p)?{id:this.fixtureUses.get(p).id,progress:this.fixtureUses.get(p).elapsed/Math.max(.001,fixtureDuration(this.fixtureUses.get(p).id,this.tuning))}:null,groundItems:Array.from(this.groundItems.values(),i=>({id:i.id,...(i.looseServing?{looseServing:true}:{}),...(i.tossed?{tossed:true,tossPhase:clean(Math.min(1,i.age/(i.tossDuration||.76)))}:{}),...(this.map==='bus'?{busDeck:i.busDeck??0}:{}),...(i.litterSite?{litter:true}:{}),action:i.action,dish:i.dish,...(i.action==='examKey'?{question:i.question}:{}),x:i.x,y:i.y,z:i.z,yaw:i.yaw,spinX:i.spinX,spinZ:i.spinZ,...(i.rotation?{rotation:[...i.rotation]}:{}),settled:i.settled,...(i.penSeatId!=null?{penSeatId:i.penSeatId}:{})})),...(this.map==='playground'?{fieldMarchAt:this.fieldMarchAt,coolerOpen:this.coolerLids[0],coolerLids:[...this.coolerLids],coolerSlots:this.coolerSlots.map(v=>v.action)}:{}),...(this.radio?{radio:{...this.radio}}:{}),...(this.radioAtFinish?{radioAtFinish:{...this.radioAtFinish}}:{}),continued:!!this._dismissal?.acknowledged,...(this._dismissal?{actorsFrozenAt:this._finishSceneTime}:{}),...(this.map==='bus'?{busDeparted:!!this.layout.busDeparted,busDepartureAt:this.busDepartureAt,busBrakeAt:this.busBrakeAt,busDistance:clean(coachDistanceAt(this._sessionElapsed,this.busDepartureAt,this.busBrakeAt)),busRouteSeed:this.seed}:{}),...(this.map==='hotpot'?{hotpots:this.hotpots.map(p=>({id:p.id,pieces:p.pieces.map(v=>({...v}))}))}:{}),...(this.map==='cafeteria'?{mealsTaken:{...this.mealsTaken}}:{}),...(this.map==='exam'&&p.id>=0?{exam:examSnapshot(p,this.elapsed)}:{}),...(mapKind(this.map)==='playground'?{vendingStock:{...this.vendingStock}}:{}),toiletClogs:{...this.toiletClogs},...(['toilet','pool','bus'].includes(this.map)?{toiletFlushes:{...this.toiletFlushes}}:{}),toiletDoors:{...this.toiletDoors},toiletCabinets:{...this.toiletCabinets},dormCabinets:{...this.dormCabinets},dormDoors:{...this.dormDoors},...(this.map==='dorm'?{dormLights:this.dormLights}:{}),seats:this.seats.map(s=>({...s})),layoutPattern:this.seats[0]?.pattern,officeDrawers:OFFICE_DESKS.map(d=>({id:d.id,open:[...this.students,this.player].some(a=>a._officeDeskId===d.id&&a._drawerOpen&&a.seated)})),officeDeskOpen:this.students.some(s=>s._usingOfficeStock&&s._drawerOpen)||Boolean(this.player._usingOfficeStock&&this.player._drawerOpen),officeLocked:this.layout.officeLocked,officeDoorClosed:this.layout.officeDoorClosed,frontDoorClosed:this.layout.frontDoorClosed,rearDoorClosed:this.layout.rearDoorClosed,doorMotion:layoutDoorSnapshot(this.layout),...this._doorSwingSnapshot(),map:this.map,status:this.status,paused:this.paused,seed:this.seed,stage:this.stage,stageElapsed:clean(this._stageElapsed),sceneElapsed:clean(this._sessionElapsed),stageTimeLeft:clean(this._preparationLeft),startBell:{...startBellPosition(this.map)},startBellAvailable:this.canStartBell(),elapsed:clean(this.elapsed),timeLeft:Number.isFinite(this.duration)?clean(Math.max(0,this.duration-this.elapsed)):0,timed:Number.isFinite(this.duration),score:this.score,target:this.target,strikes:this.strikes,resultReason:this.resultReason,
      interaction:this._doorInteraction(p),leaderboard:this.students.filter(s=>this._team.has(s.id)).map(s=>({id:s.id,name:s.name,points:s._earnedPoints||0,caught:this._finalCaught?this._finalCaught.has(s.id):Boolean(s.caught),isSelf:s===p})).sort((a,b)=>b.points-a.points||a.id-b.id),suspicion:clean(m?.evidence||0),holding:this.holding,selected:this.selected,actionProgress:clean(actionProgress),completed:{...this.completed},drawer:this._drawerSnapshot(p),caughtCount:this._finalCaught?.size??this.students.filter(s=>this._team.has(s.id)&&s.caught).length,teamSize:this._team.size,settings:{...(this.workshop?{workshop:this.workshop}:{}),duration:this._defaultDuration,target:this.target,chalkStamina:this.chalkStamina,...(this.customTuning?{tuning:this.customTuning}:{})},computerGamingCount:this.students.filter(s=>s._computerActive&&COMPUTER_GAMES.includes(s._computerApp)&&!this._restrained(s)&&withinComputerReach(s,this.seats[s._computerSeatId??s.seatId])).length,
      posts:this.posts.map(post=>({...post,studentId:this.students.find(s=>s.captivity==='bound'&&s.postId===post.id)?.id??null})),rescue:{id:this._rescueId,progress:this._rescueProgress},rescueAim:this.rescueTarget()?.id??null,
      books:this.books.map(b=>({...b,amount:clean(b.amount)})),
      player:{...capture(p),officeChair:Boolean(p._officeChair),officeDeskId:p._officeDeskId||null,penTaken:Boolean(p._penTaken||p._examMode==='paper'),computerActive:Boolean(p._computerActive),computer:this._computerSnapshot(p),burpReadyLeft:clean(Math.max(0,(p._burpUntil||0)-this.elapsed)),bookRaised:p.seated?Boolean(this.books[p.seatId]?.raised):false,id:p.id,x:clean(p.x),z:clean(p.z),yaw:clean(p.yaw),pitch:clean(p.pitch),seated:p.seated,crouched:p.crouched,caught:p.caught,seatId:p.seatId,seatYaw:p.seatYaw||0},
      teacher:{...t,...(this._workshop?{still:t._stillUntil>this.elapsed+EPS}:{}),attackAge:t.attackAt==null?null:Math.max(0,this._sessionElapsed-t.attackAt),skillCooldown:clean(Math.max(0,this.skillReadyAt-this._sessionElapsed)),stunLeft:clean(Math.max(0,(t._chalkUntil||0)-this.elapsed)),...this._visionSnapshot(t),x:clean(t.x),z:clean(t.z),yaw:clean(t.yaw),phaseTime:clean(t.phaseTime),phaseDuration:clean(t.phaseDuration),castProgress:clean(t.castProgress),attention:clean(t.attention),walkProgress:clean(t.walkProgress),observedIds:[...this._memory.keys()],memory:[...this._memory.values()].map(m=>({id:m.id,evidence:clean(m.evidence),suspicion:clean(m.evidence),noise:clean(m.noise),confirmed:m.confirmed,detained:m.detained,lastSeen:m.lastSeen,lastHeard:m.lastHeard,lastVisit:m.lastVisit,visits:m.visits,x:clean(m.x),z:clean(m.z)}))},
      students:this.students.map(s=>{
        const look=pupilLook(s);
        const slot=s._drawnSlot==null||this._restrained(s)?null:s._slots[s._drawnSlot];
        return {...capture(s),carrying:Boolean(slot),heldAction:slot?.action??null,computerActive:Boolean(s._computerActive),computer:this._computerSnapshot(s),bookRaised:s.seated?Boolean(this.books[s.seatId]?.raised):false,id:s.id,officeChair:Boolean(s._officeChair),officeDeskId:s._officeDeskId||null,visible:s.visible!==false,seatYaw:s.seatYaw||0,seatId:s.seatId,x:clean(s.x),z:clean(s.z),yaw:clean(s.seated?look.yaw:s.yaw),...(!s.seated&&look.yaw!==s.yaw?{gazeYaw:clean(look.yaw)}:{}),pitch:clean(look.pitch),seated:s.seated,crouched:s.crouched,isPlayer:s.isPlayer,isTeammate:s.isTeammate,caught:s.caught,mood:s.mood,action:s.action,holding:s.holding,drawerOpen:Boolean(s._drawerOpen),studyBookHeld:Boolean(s.studyBookHeld&&s.seated&&!this._restrained(s)),progress:clean(s.progress),name:s.name,personality:s.personality,completed:{...s.completed},...(this._team.has(s.id)?{drawer:this._drawerSnapshot(s)}:{})};
      }),
      peels:this.peels.map(p=>({...p})),burps:this.burps.map(p=>({...p})),chalks:this.chalks.map(c=>({...c})),projectiles:this.projectiles.map(p=>({...p})),bubbles:this.bubbles.map(b=>({...b})),smokes:this.smokes.map(s=>({...s,clip:smokeBounds(s,this.layout),remaining:clean(s.remaining)}))};
  }
  _visionSnapshot(actor){
    const flashLeft=Math.max(0,(actor._flashUntil||0)-this._effectTime()),inkLeft=Math.max(0,(actor._inkUntil||0)-this._effectTime());
    return{bubbleKind:actor._bubbleKind||'pink',bubbleLeft:clean(Math.max(0,(actor._bubbleUntil||0)-this._effectTime())),bubbleSize:actor._bubbleSize||0,flashLeft:clean(flashLeft),flashDuration:flashLeft?clean(actor._flashDuration||0):0,flashBack:flashLeft>0&&Boolean(actor._flashBack),flashStrength:flashLeft?clean(actor._flashStrength||0):0,inkLeft:clean(inkLeft),inkDuration:inkLeft?this.tuning.inkSeconds:0};
  }
  _teacherVisionObscured(){return (this.teacher._flashUntil||0)>this.elapsed||(this.teacher._inkUntil||0)>this.elapsed||(this.teacher._bubbleUntil||0)>this.elapsed||(this.teacher._chalkUntil||0)>this.elapsed;}
  _applyProjectileEffect(p,effect,now=this.elapsed){
    const affected=[];
    for(const actor of [...this.students,this.teacher]){
      const id=actor.id??-1;
      if(effect.kind==='flash'){
        const strength=flashExposure(effect,actor,this.map,this.layout);if(strength<=0)continue;
        const duration=(PROJECTILE_EFFECT_TUNING.flashWhite+PROJECTILE_EFFECT_TUNING.flashFade)*strength,until=now+duration;
        // The strongest outstanding exposure wins; weaker repeats do not shorten it.
        if(until>(actor._flashUntil||0)){const eye=effectEye(actor,this.map),forward=Math.cos(actor.pitch||0);actor._flashBack=(effect.x-eye.x)*Math.sin(actor.yaw||0)*forward+(effect.z-eye.z)*Math.cos(actor.yaw||0)*forward-(effect.y-eye.y)*Math.sin(actor.pitch||0)<0;actor._flashUntil=until;actor._flashDuration=duration;actor._flashStrength=strength;}
      }else{
        if(effect.hitActorId!==id&&!inkExposure(effect,actor,this.map,this.layout))continue;
        actor._inkUntil=now+this.tuning.inkSeconds;
      }
      affected.push(id);
    }
    this._events.push({type:effect.kind==='flash'?'flash-burst':'ink-splash',id:p.id,ownerId:p.ownerId,x:effect.x,y:effect.y,z:effect.z,affected,hitActorId:effect.hitActorId??null});
  }
  _bubbleSnapshot(actor){
    const eligible=!this._isStunned(actor)&&((actor.captivity==='bound'&&this._team.has(actor.id))||actor._drawnSlot!=null&&actor.action==='gum'),cooldown=Math.max(0,(actor._bubbleCooldownUntil||0)-this.elapsed);
    return{kind:actor.captivity==='bound'?'orange':'pink',cycles:eligible?clean((actor._bubbleElapsed||0)/BUBBLE_TUNING.cycle):0,radius:eligible?this._mouthBubbleGeometry(actor).radius:0,available:eligible&&this._classInputAllowed()&&cooldown<=EPS,progress:eligible?Math.min(1,clean((actor._bubbleElapsed||0)/(actor.captivity==='bound'?BUBBLE_TUNING.duration:ITEM50_TUNING.gumSeconds))):0,cooldown:clean(cooldown),blowing:eligible&&Boolean(actor._bubbleHolding||actor.holding&&actor.action==='gum')&&this._classInputAllowed()};
  }
  _cancelBubble(actor,clear=false){
    actor._bubbleHolding=false;if(actor.isPlayer)this.holding=false;
    if(clear){actor._bubbleElapsed=0;actor._bubbleAwarded=0;}
  }
  _bubbleHeadHeight(actor){if(this._onBed(actor))return actorFloorHeight(actor,this.map)+actorEyeHeight(actor,this.map)-.1;return actorFloorHeight(actor,this.map,this.teacher)+((actor._chalkUntil||0)>this.elapsed?1.08:actor.seated?1.42:actorEyeHeight(actor,this.map));}
  _bubbleVolumes(){
    if(this.map==='bus')return enclosureVolumes(this.map,this.layout);
    const volumes=[...enclosureVolumes(this.map,this.layout),...officeSolidsForMap(this.map),...this.layout.desks];
    for(const seat of this.seats){
      if(seat.hideBook||seat.standing)continue;
      const base=floorHeight(seat.x,seat.z,this.map,seat.busDeck,this.layout),computer=mapKind(this.map)==='computer';
      if(!computer&&(this.books[seat.id]?.amount||0)<=.5)continue;
      volumes.push(seatPropVolume(seat,base,computer));
    }
    return volumes;
  }
  _mouthBubbleGeometry(actor){
    const charge=clamp((actor._bubbleElapsed||0)/(actor.captivity==='bound'?BUBBLE_TUNING.duration:ITEM50_TUNING.gumSeconds),0,1),size=actor.captivity==='bound'?charge:Math.min(1,Math.floor(((actor._bubbleElapsed||0)+EPS)/BUBBLE_TUNING.cycle)/5),desired=charge>0?.035+.88*size*size*(3-2*size):0;
    const mouth={x:actor.x,y:this._bubbleHeadHeight(actor),z:actor.z};
    const center=radius=>({...(this.map==='bus'?{busDeck:actor.busDeck??0}:{}),x:mouth.x+Math.sin(actor.yaw)*(.28+radius*1.08),y:mouth.y,z:mouth.z+Math.cos(actor.yaw)*(.28+radius*1.08)});
    if(!desired)return{charge,radius:0,center:center(0)};
    const volumes=this._bubbleVolumes();
    const clear=radius=>{const c=center(radius);return!volumes.some(box=>{
      if(segmentBox(mouth,c,box)!==null)return true;
      const dx=c.x-clamp(c.x,box.minX,box.maxX),dy=c.y-clamp(c.y,box.minY??0,box.maxY??4.51),dz=c.z-clamp(c.z,box.minZ,box.maxZ);
      return dx*dx+dy*dy+dz*dz<(radius+.008)**2;
    });};
    let radius=desired;
    // Inflation is constrained by the actual book, monitor, desks and walls.
    // Charge still advances normally; only available physical space changes.
    if(!clear(desired)){let low=0,high=desired;for(let i=0;i<14;i++){const mid=(low+high)/2;if(clear(mid))low=mid;else high=mid;}radius=low;}
    return{charge,radius,center:center(radius)};
  }
  _touchMouthBubble(actor){
    const {charge,radius,center}=this._mouthBubbleGeometry(actor);if(charge<=0||radius<.01)return false;
    if(!this._clearWallSegment(actor,center))return false;
    const target=[...this.students,this.teacher].filter(a=>(a.id??-1)!==actor.id&&a.visible!==false&&this._clearWallSegment(center,a)&&!chalkHit(center,{x:a.x,y:this._bubbleHeadHeight(a),z:a.z},[],this.books,this.map,this.layout)).map(a=>({actor:a,d:Math.hypot(a.x-center.x,this._bubbleHeadHeight(a)-center.y,a.z-center.z)})).filter(a=>a.d<=radius+.22).sort((a,b)=>a.d-b.d)[0]?.actor;
    if(!target)return false;
    return this._attachBubble(actor.id,target,charge,actor.captivity==='bound'?'orange':'pink');
  }
  _attachBubble(studentId,target,charge,kind){
    const targetId=target.id??-1,duration=Math.max(2+8*charge,(target._bubbleUntil||0)-this.elapsed);
    this.bubbles=this.bubbles.filter(b=>b.attachedId!==targetId);
    const bubble={id:this._bubbleId++,kind,studentId,attachedId:targetId,charge:1,sourceCharge:clean(charge),age:0,lifetime:duration,x:target.x,y:this._bubbleHeadHeight(target),z:target.z,yaw:target.yaw};
    this.bubbles.push(bubble);target._bubbleUntil=this.elapsed+duration;target._bubbleSize=1;target._bubbleKind=kind;
    this._events.push({type:'bubble-attached',id:bubble.id,kind,studentId,targetId,size:1,duration:clean(duration)});return true;
  }
  _endMouthBubble(actor){
    this._cancelBubble(actor,true);actor._bubbleCooldownUntil=this.elapsed+BUBBLE_TUNING.cooldown;
    actor._bubbleNextAt=actor._bubbleCooldownUntil+(actor.isPlayer?0:this._range(.6,2));
  }
  _releaseBubble(actor){
    const {charge,radius,center}=this._mouthBubbleGeometry(actor);if(charge<=0)return false;
    if(actor.captivity!=='bound'){this._events.push({type:'gum-pop',studentId:actor.id,x:actor.x,y:center.y,z:actor.z});this._endMouthBubble(actor);return true;}
    const attached=this._touchMouthBubble(actor);
    if(!attached&&radius>.01)this.bubbles.push({id:this._bubbleId++,kind:'orange',studentId:actor.id,attachedId:null,charge,sourceCharge:charge,radius,...center,origin:{...center},vx:Math.sin(actor.yaw)*4.08,vz:Math.cos(actor.yaw)*4.08,age:0,lifetime:6});
    this._endMouthBubble(actor);this._events.push({type:'bubble-release',studentId:actor.id,charge,attached,x:actor.x,y:center.y,z:actor.z});return true;
  }
  _advanceBoundBubble(actor,dt){
    if(this._isStunned(actor)||!this._team.has(actor.id))return;
    if(!actor.isPlayer&&!actor.networkHuman&&!actor._bubbleHolding&&actor._decisionAt!==Infinity&&this.elapsed+EPS>=actor._bubbleNextAt&&this.elapsed+EPS>=actor._bubbleCooldownUntil)actor._bubbleHolding=true;
    if(!actor._bubbleHolding)return;
    const previous=Math.floor((actor._bubbleElapsed+EPS)/BUBBLE_TUNING.cycle);actor.mood='bubblegum';actor._bubbleElapsed=Math.min(BUBBLE_TUNING.duration,actor._bubbleElapsed+dt);
    const current=Math.floor((actor._bubbleElapsed+EPS)/BUBBLE_TUNING.cycle);if(current>previous)this._events.push({type:'gum-inflate',studentId:actor.id,recipientId:actor.id,cycle:current});
    const earned=Math.min(BUBBLE_TUNING.maxPoints,Math.floor((actor._bubbleElapsed+EPS)*BUBBLE_TUNING.pointsPerSecond)),delta=earned-actor._bubbleAwarded;
    if(delta>0){
      actor._bubbleAwarded=earned;const points=this._creditScore(actor,delta);
      this._events.push({type:'bubble-score',studentId:actor.id,actor:actor.isPlayer||actor.networkHuman?'player':'ai',points,score:this.score});
    }
    if(this._touchMouthBubble(actor))this._endMouthBubble(actor);
    else if(!actor.isPlayer&&!actor.networkHuman&&actor._bubbleElapsed+EPS>=BUBBLE_TUNING.duration)this._releaseBubble(actor);
    if(this.score>=this.target)this._finish('won','mischief');
  }
  _advanceBubbles(dt){
    for(const b of [...this.bubbles]){
      const previousAge=b.age;b.age+=dt;
      if(b.attachedId!=null){const target=b.attachedId===-1?this.teacher:this.students.find(s=>s.id===b.attachedId);if(target){b.x=target.x;b.z=target.z;b.y=this._bubbleHeadHeight(target);}else b.age=b.lifetime;continue;}
      if(b.kind!=='orange'){b.age=b.lifetime;continue;}
      const endAge=Math.min(b.age,b.lifetime),steps=Math.max(1,Math.ceil((endAge-previousAge)/STEP)),r=b.radius||.1;
      const volumes=this._bubbleVolumes();
      for(let i=1;i<=steps;i++){
        const next=floatingBubblePosition(b,previousAge+(endAge-previousAge)*i/steps);
        const blocked=volumes.some(box=>segmentBox(b,next,{minX:box.minX-r,maxX:box.maxX+r,minY:(box.minY||0)-r,maxY:box.maxY+r,minZ:box.minZ-r,maxZ:box.maxZ+r})!==null);
        if(blocked){b.age=b.lifetime;break;}
        const target=[...this.students,this.teacher].find(a=>(a.id??-1)!==b.studentId&&a.visible!==false&&this._clearWallSegment(b,a)&&bubbleTouchesHead(b,next,{x:a.x,y:this._bubbleHeadHeight(a),z:a.z},r+.22));
        if(target){this._attachBubble(b.studentId,target,b.sourceCharge,'orange');b.age=b.lifetime;break;}
        Object.assign(b,next);
      }
    }
    this.bubbles=this.bubbles.filter(b=>b.age<b.lifetime);
  }
  _throwPeel(actor,charge=0){
    const p=createThrowableProjectile(actor,this._novelId++,'bananaPeel',charge,this.map,this.layout);this.peels.push({...p,age:0,lifetime:ITEM50_TUNING.peelLifetime,armed:false});actor._lastItemThrowAt=this.elapsed;this._events.push({type:'peel-thrown',studentId:actor.id,id:p.id});
  }
  burp(){
    const p=this.player;if(!this._classInputAllowed()||this._restrained(p)||!(p._burpUntil>this.elapsed))return false;
    p._burpUntil=0;this.holding=p.holding=false;this.burps.push({id:this._novelId++,ownerId:p.id,...(this.map==='bus'?{busDeck:p.busDeck||0}:{}),x:p.x+Math.sin(p.yaw)*.45,y:this._bubbleHeadHeight(p),z:p.z+Math.cos(p.yaw)*.45,yaw:p.yaw,age:0,lifetime:ITEM50_TUNING.burpLifetime});this._events.push({type:'burp',studentId:p.id,x:p.x,y:this._bubbleHeadHeight(p),z:p.z});return true;
  }
  _stunAny(actor,seconds=4,source='item'){
    if(actor._stillUntil>this.elapsed+EPS)return false;
    if(actor.id===-1&&this._workshop)this._workshop.stop(actor);
    if((actor.id??-1)===-1){
      const teacherPlayer=this.player.id===-1?this.player:this.room?.teacherActor;
      if(teacherPlayer){this._stopActor(teacherPlayer);teacherPlayer.captivity='stunned';teacherPlayer._chalkUntil=this.elapsed+seconds;}
      this.closeSurveillance?.();this.setWriting?.(false);this._writeTime=0;
      this.teacher.markingBoard=false;this.teacher.sprinting=false;
      this.teacher.castProgress=0;this.teacher.attackKind=null;
      this.chalks=this.chalks.filter(c=>!(c.windup>0&&c.throwerId===(actor.id??-1)));
      this.teacher._chalkUntil=Math.max(this.teacher._chalkUntil||0,this.elapsed+seconds);this.teacher.captivity='stunned';this.teacher.phase='stunned';this._cast=null;if(this.teacher.carriedId!==null)this._release(this.students[this.teacher.carriedId]);if(this.player.id===-1){this.player.captivity='stunned';this.player._chalkUntil=this.teacher._chalkUntil;this._movement={x:0,z:0};}this._events.push({type:'stunned',studentId:-1,source});return true;}
    if(!this._stun(actor,seconds))return false;this._events.push({type:'item-stun',studentId:actor.id,source});return true;
  }
  _advanceNovelItems(dt){
    const actors=[...this.students,this.teacher];
    for(const peel of this.peels){
      if(!peel.armed){stepThrowableProjectile(peel,dt,[],this.layout);if(peel.settled){peel.armed=true;peel.age=0;}}
      else{peel.age+=dt;const hit=actors.find(a=>Math.hypot(a.x-peel.x,a.z-peel.z)<.18+.24*GROUND_ITEM_SCALE&&Math.abs((peel.y??floorHeight(peel.x,peel.z,this.map,peel.busDeck,this.layout))-actorFloorHeight(a,this.map))<.45&&(!this._restrained(a)||a.captivity==='bound'&&!this._isStunned(a)));if(hit){this._stunAny(hit,this.tuning.peelSeconds,'bananaPeel');peel.dead=true;this._events.push({type:'peel-slip',id:peel.id,actorId:hit.id??-1});}}
    }
    this.peels=this.peels.filter(p=>!p.dead&&p.age<p.lifetime);
    for(const cloud of this.burps){const before={x:cloud.x,z:cloud.z,busDeck:cloud.busDeck};cloud.age+=dt;cloud.x+=Math.sin(cloud.yaw)*ITEM50_TUNING.burpSpeed*dt;cloud.z+=Math.cos(cloud.yaw)*ITEM50_TUNING.burpSpeed*dt;if(!this._clearWallSegment(before,cloud)){cloud.dead=true;continue;}const hit=actors.find(a=>(a.id??-1)!==cloud.ownerId&&Math.hypot(a.x-cloud.x,a.z-cloud.z)<.55&&(this.map!=='bus'||this._clearWallSegment(cloud,a))&&(!this._restrained(a)||a.captivity==='bound'&&!this._isStunned(a)));if(hit){this._stunAny(hit,ITEM50_TUNING.burpStun);cloud.dead=true;}}
    this.burps=this.burps.filter(p=>!p.dead&&p.age<p.lifetime);
  }
  _switchDeskStock(actor,office,deskId=office?OFFICE_DESK.id:actor.seatId){
    // A held object keeps its original slot until return/use. Sitting elsewhere
    // changes posture immediately, but never teleports or duplicates that stock.
    if(actor._drawnSlot!==null)return true;
    let slots;
    if(office){slots=this.officeSlotsByDesk.get(deskId);if(!slots)return false;}
    else{
      if(!Number.isInteger(deskId)||deskId<0)return false;
      slots=this.classSlotsBySeat.get(deskId);
      if(!slots){slots=Array.from({length:this._deskItemCount(deskId)},(_,id)=>this._deskSlot(id));this.classSlotsBySeat.set(deskId,slots);}
    }
    if(actor._slots===slots){actor._usingOfficeStock=office;return true;}
    actor._slots=slots;actor._classSlots=null;actor._stockSeatId=office?null:deskId;actor._usingOfficeStock=office;
    const available=slots.findIndex(slot=>slot.action&&!reservedByOther(slot,actor));
    actor._selectedSlot=Math.max(0,available);actor.action=slots[available]?.action||'snack';actor.progress=0;
    if(actor===this.player)this.selected=actor.action;return true;
  }
  sitOfficeChair(id=OFFICE_CHAIR.id){
    const chair=OFFICE_CHAIRS.find(c=>c.id===id),p=this.player;if(!chair||!this._inputAllowed()||this._restrained(p)||(p.id===-1&&this.teacher.carriedId!==null)||!withinOfficeReach(p,chair)||!this._clearWallSegment(p,chair))return false;
    if([...this.students,...(this.player.id===-1?[this.player]:[])].some(s=>s!==p&&s.seated&&s._officeChair&&s._officeChairId===id))return false;
    const deskId=chair.deskId||(id===OFFICE_CHAIR.id?OFFICE_DESK.id:id.replace(/-chair$/,''));if(!this._switchDeskStock(p,true,deskId))return false;
    Object.assign(p,{x:chair.x,z:chair.z,yaw:chair.yaw||0,seatYaw:chair.yaw||0,pitch:0,seated:true,seatId:-1,_officeChair:true,_officeChairId:id,_officeDeskId:deskId,crouched:false,_drawerOpen:false});this._movement={x:0,z:0};return 'seated';
  }
  openOfficeDrawer(id=this.player._officeDeskId||OFFICE_DESK.id){
    const desk=OFFICE_DESKS.find(d=>d.id===id),chair=officeChairForDesk(id),p=this.player;
    if(!desk||!chair||!this._classInputAllowed()||this._restrained(p)||p._drawnSlot!==null||distance(p,chair)>1.65||!this._clearWallSegment(p,{x:desk.drawerX-Math.sin(desk.yaw)*.15,z:desk.drawerZ-Math.cos(desk.yaw)*.15}))return false;
    if((!p._officeChair||p._officeDeskId!==id)&&!this.sitOfficeChair(chair.id))return false;
    p._drawerOpen=!p._drawerOpen;return true;
  }
  setOfficeDrawerOpen(open,id=this.player._officeDeskId||OFFICE_DESK.id){
    const p=this.player;if(typeof open!=='boolean'||!this._classInputAllowed()||this._restrained(p)||p._drawnSlot!==null)return false;
    if(!open){if(!p._officeChair||!p._drawerOpen)return false;p._drawerOpen=false;return true;}
    if(p._officeChair&&p._officeDeskId===id&&p._drawerOpen)return false;
    return this.openOfficeDrawer(id);
  }
  takePen(){
    const p=this.player;if(!this._classInputAllowed()||!p.seated||this._restrained(p)||p._drawnSlot!==null||p._officeChair||this.seats[p.seatId]?.hidePen||mapKind(this.map)==='computer')return false;
    if(p._penTaken||this.penOwners.has(p.seatId))return false;this.stopComputer();this._claimItemSource(p);p._penSeatId=p.seatId;this.penOwners.set(p.seatId,p.id);const slot={id:p._slots.length,action:'pen',readyAt:Infinity,progress:0,temporary:true,heldBy:p.id};p._slots.push(slot);p._selectedSlot=slot.id;p._drawnSlot=slot.id;p._penTaken=true;p._penMode='twirling';this.selected=p.action='pen';this.holding=p.holding=false;p.mood='pen-twirling';poseDeskBook(this.books[p.seatId],false);return true;
  }
  drainEvents(){const events=this._events;this._events=[];return events;}
  _random(){let t=this._rng=(this._rng+0x6D2B79F5)>>>0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;}
  _range(a,b){return a+(b-a)*this._random();}
  _supplyRoll(){
    // Independent stock stream. A missed rare roll neither reorders the legacy
    // drawer nor consumes the generator used by maps, AI and score rolls.
    let n=this._supplyRng=(this._supplyRng+0x9e3779b9)>>>0;
    n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97);
    return ((n^(n>>>15))>>>0)/4294967296;
  }
  _drawerRoll(){
    let t=this._drawerRng=(this._drawerRng+0x6D2B79F5)>>>0;
    t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);
    return ((t^t>>>14)>>>0)/4294967296;
  }
  _deskItemCount(id){
    const kind=mapKind(this.map);
    if(kind==='exam'||kind==='pool')return 0;
    if(kind==='computer')return 1;
    return kind==='dorm'||kind==='toilet'||this.seats[id]?.surface==='toilet'?2:3;
  }
  get _itemRules(){return this.workshop==='curse'?workshopActions:CLASSROOM_ACTIONS;}
  _deskSlot(id,refill=false,source){
    const energy=energyStock(this,id);if(energy)return energy;
    // Only stock that can contain a tool advances the drawer's streak.
    // Mixed hotpot plates count, but the dedicated first slot never does.
    const plateOnly=this.map==='hotpot'&&id===0;
    let roll=plateOnly?0:this._drawerRoll();
    if(refill&&source&&!plateOnly&&hasDrawerTools(mapKind(this.map)))
      roll=refillRoll(this,source,roll);
    if(this.map==='hotpot'){
      const start=refill?TOOL_CHANCE:0;
      if(plateOnly||roll>=start&&roll<start+.60)
        return {id,action:'hotpotPlate',dish:drawIngredient(this._drawerRoll()),readyAt:0,progress:0};
    }
    return {id,action:this._drawItem(refill,id,roll),readyAt:0,progress:0};
  }
  _drawItem(refill=true,index=0,drawer=this._drawerRoll()){
    // A separate seeded stream keeps opening the drawer from changing AI choices.
    // Sampling with replacement permits two or three copies of the same object.
    const kind=mapKind(this.map);
    const stock=this._supplyRoll();
    // On refill the drawer die chooses the category, then the independent
    // stock die chooses exactly one item in it. Opening seeds stay intact.
    const roll=refill&&kind!=='computer'?stock:drawer;
    const action=supplyRoll(kind,refill?drawer:stock,refill,index,stock);
    if(action)return action;
    if(kind==='computer')return COMPUTER_DRAWER_FOODS[Math.floor(roll*COMPUTER_DRAWER_FOODS.length)];
    if(kind==='toilet'||kind==='dorm')return lockerFoods[Math.floor(roll*lockerFoods.length)];
    // Preserve the seeded opening inventory. Only replenished slots use
    // the shared category draw above, with no second roll on a miss.
    if(!refill){
      if(roll<.16)return DRAWER_TOOLS[Math.floor(roll/.16*DRAWER_TOOLS.length)];
      return drawerSnacks[Math.min(drawerSnacks.length-1,Math.floor((roll-.16)/.84*drawerSnacks.length))];
    }
    return drawerSnacks[Math.floor(roll*drawerSnacks.length)];
  }
  _sanitizeActorItems(actor){
    if(!actor?._slots)return;
    const invalid=action=>action!=null&&!Object.hasOwn(this._itemRules,action),oldAction=actor.action;
    const drawn=actor._drawnSlot!=null?actor._slots[actor._drawnSlot]:null,discardHeld=drawn&&invalid(drawn.action);
    // Removed/unknown items in old local or server state become safe stock.
    // A previously held item is put away, never silently used as its replacement.
    for(const slot of new Set([...actor._slots,...(actor._classSlots||[])]))if(invalid(slot.action)){
      slot.action=[...this.officeSlotsByDesk.values()].some(slots=>slots.includes(slot))?'lunch':'snack';slot.progress=0;slot.readyAt=0;delete slot.heldBy;
    }
    for(const key of Object.keys(actor.completed||{}))if(invalid(key))delete actor.completed[key];
    if(discardHeld){actor._drawnSlot=null;actor.holding=false;actor.progress=0;if(actor===this.player)this.holding=false;}
    if(invalid(oldAction)&&oldAction!=='chalk'){
      actor.action=actor._slots[actor._selectedSlot]?.action||'snack';actor.progress=0;actor.holding=false;
      if(actor.mood===oldAction)actor.mood=actor.seated?(mapKind(this.map)==='computer'?'computer-idle':'writing'):'idle';
    }
    if(actor===this.player&&invalid(this.selected)&&this.selected!=='chalk'){this.selected=actor.action||'snack';this.holding=false;}
  }
  _drawerSnapshot(actor){this._sanitizeActorItems(actor);return{open:actor._drawerOpen,office:Boolean(actor._usingOfficeStock),source:actor._heldSource?{...actor._heldSource}:null,canReturn:this._canReturnItem(actor),slots:actor._slots.map(slot=>({id:slot.id,action:slot.heldBy!==undefined&&slot.heldBy!==actor.id?null:slot.action,...(slot.dish?{dish:slot.dish}:{}),...(slot.action==='examKey'&&!reservedByOther(slot,actor)?{question:slot.question}:{}),...(slot.temporary?{temporary:true}:{}),readyIn:slot.action?0:clean(Math.max(0,slot.readyAt-this.elapsed))})),selectedSlot:actor._selectedSlot,drawnSlot:actor._drawnSlot};}
  _refillDrawers(){
    if(this.workshop==='curse'&&this.cleanup)for(const drawer of Object.values(this.cleanup.drawers)){
      if(!drawer.stock&&drawer.readyAt<=this.elapsed+EPS){drawer.stock=this._deskSlot(0,true,drawer).action;delete drawer.readyAt;}
    }
    const refill=(slots,office)=>{
      for(const slot of slots){
        if(slot.temporary||slot.action||slot.readyAt>this.elapsed+EPS||office&&this.map==='exam')continue;
        delete slot.dish;delete slot.grabs;
        Object.assign(slot,office?{action:'lunch',readyAt:0,progress:0}:
          restoreLabFood(slot)||this._deskSlot(slot.id,true,slots));
      }
    };
    for(const slots of this.officeSlotsByDesk.values())refill(slots,true);
    for(const slots of this.classSlotsBySeat.values())refill(slots,false);
    for(const s of this.students){
      this._sanitizeActorItems(s);
      if(!s._usingOfficeStock)refill(s._slots,false);else if(s._classSlots)refill(s._classSlots,false);
      const slot=s._slots[s._selectedSlot];if(slot?.action&&s._drawnSlot===null&&!s._computerActive&&!reservedByOther(slot,s)){s.action=slot.action;s.progress=slot.progress;if(s.isPlayer)this.selected=slot.action;}
    }
  }
  _observe(fact,id,text){if(this.elapsed-this._lastObservation<2.4)return;this._lastObservation=this.elapsed;this._events.push({type:'observation',fact,studentId:id,text});}
  _remember(actor){let m=this._memory.get(actor.id);if(!m){m={id:actor.id,x:actor.x,z:actor.z,evidence:0,noise:0,confirmed:false,detained:false,lastSeen:null,lastHeard:null,lastVisit:null,visits:0};this._memory.set(actor.id,m);}return m;}
  _hear(actor,strength,source='object'){
    if(this._teacherEntryRoute)return;
    const d=distance(this.teacher,actor);if(d>11)return;
    const m=this._remember(actor);m.noise=Math.min(5,m.noise+strength*(1-d/15));m.lastHeard=clean(this.elapsed);m.searched=false;m.lastEyeY=null;m.x=actor.x;m.z=actor.z;if(this.map==='bus')m.busDeck=actor.busDeck||0;
    this._observe('noise-heard',actor.id,`${actor.name}所在位置传来声响。`);
  }
  _throwProjectile(actor,kind,charge){
    const projectile=createThrowableProjectile(actor,this._smokeId++,kind,charge,this.map,this.layout);this.projectiles.push(projectile);actor._lastItemThrowAt=this.elapsed;
    this._hear(actor,.35,'throw');this._events.push({type:kind+'-throw',kind,studentId:actor.id,x:projectile.x,y:projectile.y,z:projectile.z});
  }
  _throwSmoke(actor,charge){this._throwProjectile(actor,'smoke',charge);}
  _creditScore(actor,points){
    // The target ends the round. The winning action still pays its full value.
    if(this.status!=='playing'||this.score>=this.target||!Number.isFinite(points)||points<=0)return 0;
    const awarded=points;
    const rounded=value=>value>=Number.MAX_SAFE_INTEGER/1e6?value:Math.round(value*1e6)/1e6;
    this.score=rounded(this.score+awarded);
    actor._earnedPoints=rounded((actor._earnedPoints||0)+awarded);
    return awarded;
  }
  _foodAward(kind){
    if(this.tuning.foodPoints!==1)return this.tuning.foodPoints;
    if(SUPPLIES[kind]?.food)return SUPPLIES[kind].points;
    if(kind==='drink')return this._awardBetween(1.5,2);
    return this._awardBetween(1,['snack','chips','noodles'].includes(kind)?1.8:1.5);
  }
  _awardBetween(min,max){
    return (Math.round(min*100)+Math.floor(this._random()*(Math.round((max-min)*100)+1)))/100;
  }
  _leavesFoodWaste(actor){
    if(this.map!=='bus')return this.map==='toilet'||this.map==='pool';
    if(!inCoachRestroom(actor))return false;
    // Sitting down elsewhere does not transfer the item to that seat.
    // A dropped and picked up item is still loose, even if its source was a stall.
    const source=actor._heldSource;
    const stockId=source?(source.seatId??source.restroomSeatId):actor.seatId;
    return this.seats[stockId]?.surface==='toilet';
  }
  _completeAction(actor,slot){
    const kind=slot.action,action=this._itemRules[kind],charge=slot.progress;
    if(!action){this._sanitizeActorItems(actor);return;}
    if(isEnergy(kind))return absorbEnergy(this,actor,slot);
    if(isSupply(kind)&&!useSupply(this,actor,kind)){
      slot.progress=actor.progress=0;actor.holding=actor._eating=false;
      if(actor===this.player)this.holding=false;
      return;
    }
    if(kind==='hotpotPlate'&&!pourPlate(this,actor,slot,aimedPot(this,actor))){slot.progress=actor.progress=0;return;}
    if(kind==='pen'){slot.progress=actor.progress=0;actor.holding=false;if(actor.isPlayer)this.holding=false;return;}
    delete slot.heldBy;slot.progress=0;slot.action=null;slot.readyAt=this.elapsed+(!actor._usingOfficeStock&&mapKind(this.map)==='computer'?this.tuning.labRefill:this.tuning.deskRefill);
    actor.progress=0;actor.completed[kind]++;actor.holding=false;actor._drawnSlot=null;
    if(actor.isPlayer){this.completed[kind]++;this.holding=false;}
    if(kind==='bananaPeel')this._throwPeel(actor,charge);else if(action.instantThrow)this._throwProjectile(actor,kind,1);
    if(kind!=='burger'&&FOOD_ACTIONS.includes(kind)&&!isVial(kind)&&this._leavesFoodWaste(actor)){
      const trash=spawnLoose(this,actor,'foodWaste',kind);
      const seat=actor.seated&&!actor._officeChair&&this.seats[actor.seatId];
      if(seat){
        const yaw=seat.yaw||0;
        Object.assign(trash,{...stallPoint(seat,0,.51),y:(seat.supportHeight??0)+.65,vx:.25*Math.sin(yaw),vy:0,vz:.25*Math.cos(yaw)});
      }
      actor.action=null;this._finishHeldItem(actor);
    }else if(kind==='banana'){slot.action='bananaPeel';slot.readyAt=0;slot.heldBy=actor.id;actor._drawnSlot=slot.id;actor.action='bananaPeel';if(actor.isPlayer)this.selected='bananaPeel';}
    else this._finishHeldItem(actor);
    const value=kind==='gum'?actor._bubbleAwarded||0:kind==='lunch'?this.tuning.lunchPoints:FOOD_ACTIONS.includes(kind)?this._foodAward(kind):action.maxPoints?this._awardBetween(action.points,action.maxPoints):action.points;
    if(kind==='gum')this._cancelBubble(actor,true);
    const points=this._creditScore(actor,value);
    this._events.push({type:'complete',actor:actor.isPlayer||actor.networkHuman?'player':'ai',studentId:actor.id,speaker:actor.name,action:kind,slotId:slot.id,points,score:this.score});
    if(FOOD_ACTIONS.includes(kind))this._events.push({type:isDrink(kind)?'drink-complete':'food-complete',studentId:actor.id,x:actor.x,y:this._bubbleHeadHeight(actor),z:actor.z});
    if(kind==='phone')this._events.push({type:'phone-notification',studentId:actor.id,x:actor.x,y:this._bubbleHeadHeight(actor),z:actor.z});
    actor._eating=false;actor._useElapsed=0;actor._nextUseSound=0;
    if(actor.isTeammate&&!actor.networkHuman)actor._restUntil=this.elapsed+this._range(DEVELOPMENT_TUNING.teammateRestMin,DEVELOPMENT_TUNING.teammateRestMax)+actor._profile.caution*3+this._localRisk(actor)*2;
    if(this.score>=this.target)this._finish('won','mischief');
  }
  _effectTime(){return this.elapsed+(this._finishSceneTime==null?0:Math.max(0,this._sessionElapsed-this._finishSceneTime));}
  _advanceSmoke(dt,now=this.elapsed){
    for(const smoke of this.smokes){smoke.remaining-=dt;smoke.age+=dt;Object.assign(smoke,smokeEnvelope(smoke.age,smoke.remaining));}
    this.smokes=this.smokes.filter(s=>s.remaining>EPS);
    if(this.player.id===-1){const p=this.player;Object.assign(this.teacher,{...(this.map==='bus'?{busDeck:p.busDeck||0}:{}),x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch,crouched:p.crouched});}
    const actors=[...this.students,this.teacher];
    for(const p of this.projectiles){
      const {impacts,effect}=stepThrowableProjectile(p,dt,actors,this.layout);
      if(effect)this._applyProjectileEffect(p,effect,now);
      if((p.kind||'smoke')!=='smoke')continue;
      for(const impact of impacts)this._events.push({type:'smoke-impact',...impact,studentId:p.ownerId});
      if(!p.emitting&&p.settled&&p.restTime+EPS>=this.tuning.smokeDelayMs/1000){
        p.emitting=true;p.expiresAt=now+this.tuning.smokeSeconds;
        this.smokes.push({id:p.id,ownerId:p.ownerId,x:p.x,y:p.y,z:p.z,age:0,...smokeEnvelope(0,this.tuning.smokeSeconds),remaining:this.tuning.smokeSeconds});
        this._events.push({type:'smoke-bloom',studentId:p.ownerId,x:p.x,y:p.y,z:p.z});
      }
    }
    this.projectiles=this.projectiles.filter(p=>!p.retired&&(!p.emitting||p.expiresAt>now));
  }
  _localRisk(actor){
    if(this._teacherVisionObscured())return 0;
    if(!this._canSee(this.teacher,actor,this.smokes)){
      const delta=Math.abs(angle(heading(this.teacher,actor)-this.teacher.yaw));
      return this.teacher.warning&&distance(this.teacher,actor)<7&&delta<2?.35:0;
    }
    return clamp(this._propVisibility(this.teacher,actor,this.smokes)*(.6+2.6/Math.max(1,distance(this.teacher,actor))),0,1);
  }
  _studyAtDesk(s,kind){
    const study=ordinaryStudyState(s,this.teacher,this.elapsed,this.seed,kind,!this.penOwners.has(s.seatId),this.students,this);
    // The study pose must not erase a teammate's partially used item.
    if(s.isTeammate){
      study.action=s.action;
      // A genuine open tray has its own interaction and collision state.
      if(s._drawerOpen&&s._studyDrawer!==true){
        study._drawerOpen=true;study.studyBookHeld=false;study.mood='listening';study.pitch=1.18;
      }else s._studyDrawer=study._drawerOpen;
    }
    Object.assign(s,study);
    s._drawnSlot=null;
    poseDeskBook(this.books[s.seatId],s.studyBookHeld&&!this.seats[s.seatId]?.hideBook&&!s._officeChair);
  }
  _advanceStudents(dt){
    const kind=mapKind(this.map),lesson=kind==='classroom'||kind==='night'||kind==='tiered';
    advanceExams(this,dt);if(this.status!=='playing')return;
    for(const s of this.students){
      if(s._stillUntil>this.elapsed+EPS)continue;
      if(this._restrained(s)){s.holding=false;s.mood=this._isStunned(s)?'stunned':s.captivity;if(s.captivity==='bound')this._advanceBoundBubble(s,dt);if(this.status!=='playing')return;continue;}
      if(bellStep(this,s,dt))continue;
      if(this._seatingRoutes.has(s.id)){s.holding=false;continue;}
      if(this.map==='pool'&&advancePoolPupil(this,s,dt))continue;
      if(s.mapActivity){s.holding=false;continue;}
      if(!s.isPlayer&&!s.networkHuman&&(s.isTeammate||s._returnRoute)&&this._advanceRescuer(s,dt))continue;
      if(advancePlaygroundPupil(this,s,dt))continue;
      if(this.cleanup&&advanceJanitor(this,s,dt,actorEyePosition(s,this.map))){
        if(s.isTeammate&&s._drawnSlot!=null){s.holding=this._localRisk(s)<.52;s.mood=s.holding?s.action:'standing';}
        continue;
      }
      if(this.map==='exam'&&s.seated&&!s._officeChair&&!s._slots[s._drawnSlot]?.action){s.holding=false;s.studyBookHeld=false;s.mood=s._examMode==='card'?'reading':s._examUse!=null||!s.isPlayer&&!s.networkHuman?'writing':'listening';continue;}
      if(this._penActive(s)){s.holding=false;s.mood=this._penWriting(s)?'writing':'pen-twirling';if(s.isPlayer)this.holding=false;continue;}
      if(s.isPlayer||s.networkHuman){
        if(s.isPlayer){s.holding=this.holding;s.action=this.selected;}
        this._updateStudentMood(s);
        continue;
      }
      if(!s.isTeammate){
        if(kind==='dorm'&&this._onBed(s)){
          s.holding=false;s.studyBookHeld=false;s.mood='resting';
        }else if(s.seated)this._studyAtDesk(s,kind);
        else {s.holding=false;s.studyBookHeld=false;s._computerActive=false;s.mood='standing';}
        continue;
      }
      if(s._heldSource?.leftover){
        s.mood=idleMood(this.map,s);s.holding=false;
        if(s.seated&&this.elapsed>=s._restUntil){s.pitch=.80;this.dropIntoToilet(s.seatId,s);}
        continue;
      }
      if(s._heldSource?.pot!=null){
        s.holding=this._localRisk(s)<.55;
        s.mood=s.holding?'hotpotBite':idleMood(this.map,s);
        continue;
      }
      // After a real action, each classmate watches the room and prepares again.
      // These personality/risk-dependent breaks pace play, without fake scoring.
      if(s._restUntil>this.elapsed){s.holding=false;s._drawnSlot=null;s._drawerOpen=false;s._computerActive=false;s.mood=nonStudyMaps.has(mapKind(this.map))||passengerWithoutDesk(this.map,s)?idleMood(this.map,s):mapKind(this.map)==='computer'?'computer-idle':this.elapsed<(s._chalkUntil||0)?'thinking':'reading';continue;}
      const risk=this._localRisk(s);s._exposure=Math.max(0,s._exposure+(s.holding&&risk>.4?dt:-dt*.6));
      if(this.elapsed<s._decisionAt)continue;
      s._decisionAt=this.elapsed+this._range(.16,.42);
      const profile=s._profile,near=distance(this.teacher,s),current=s._slots[s._selectedSlot],finishRisk=current?.action&&current.progress>.83;
      const threshold=.24+(1-profile.caution)*.55+(finishRisk&&!this.teacher.warning?.16:0);
      const smoke=s._slots.find(slot=>(slot.heldBy===undefined||slot.heldBy===s.id)&&CLASSROOM_ACTIONS[slot.action]?.instantThrow);
      if(risk>.3&&smoke){s._computerActive=false;s._selectedSlot=smoke.id;s.action=smoke.action;s.progress=smoke.progress;s._drawnSlot=smoke.id;s._drawerOpen=true;s.holding=true;s.mood=s.action;continue;}
      if(risk>threshold||(this.teacher.warning&&profile.caution>.8)){s._computerActive=false;s.holding=false;s._drawnSlot=null;s._drawerOpen=false;s.mood=idleMood(this.map,s);continue;}
      if(this.map==='hotpot'&&s.seated&&!s._officeChair){
        const pot=this.hotpots[this.seats[s.seatId]?.tableId];
        if(pot){
          s.yaw=heading(s,pot);s.pitch=Math.atan2(actorEyeHeight(s,this.map)-1.10,distance(s,pot));
          const piece=s._drawnSlot==null&&pot.pieces.find(v=>v.readyAt<=this.elapsed);
          if(piece&&takeCookedPiece(this,pot.id,piece.id,s)){s.holding=true;s.mood=s.action;continue;}
        }
      }
      if(mapKind(this.map)==='computer'&&s.seated){if(!s._snake||!s._snake.alive)s._snake=createSnake((this.seed+s.id)>>>0);s._computerApp='snake';const h=s._snake.body[0];if(h.x>=14)turnSnake(s._snake,'down');if(h.y>=10)turnSnake(s._snake,'left');if(h.x<=1)turnSnake(s._snake,'up');if(h.y<=1)turnSnake(s._snake,'right');s._computerActive=true;s._drawnSlot=null;s._drawerOpen=false;s.action='computer';s.holding=true;s.mood='computer';continue;}
      if(profile.distraction>.5&&this._random()<.08){s.holding=false;s._drawnSlot=null;s._drawerOpen=false;s.mood='scratch';s._decisionAt+=1.2;continue;}
      if(!current?.action||current.progress<EPS||current.heldBy!==undefined&&current.heldBy!==s.id){
        const choice=s._slots.filter(slot=>slot.action&&!SUPPLIES[slot.action]?.tool&&(!isEnergy(slot.action)||!(s._energy>=100))&&(slot.heldBy===undefined||slot.heldBy===s.id)).map(slot=>({slot,utility:(this._itemRules[slot.action].instantThrow?risk*.8-.35:1/this._itemRules[slot.action].duration)-this._itemRules[slot.action].noise*profile.caution/(near+1)*.7+(ACTION_KEYS.indexOf(slot.action)===Math.floor(s._preference*ACTION_KEYS.length)?.11:0)-(s.completed[slot.action]||0)*.025})).sort((a,b)=>b.utility-a.utility)[0];
        if(!choice){s.holding=false;s.mood=nonStudyMaps.has(mapKind(this.map))||passengerWithoutDesk(this.map,s)?idleMood(this.map,s):'reading';continue;}
        s._selectedSlot=choice.slot.id;s.action=choice.slot.action;s.progress=choice.slot.progress;
      }
      s._drawnSlot=s._selectedSlot;s._drawerOpen=Boolean(s.seated);s.holding=true;s.mood=s.action;
    }
    for(const s of this.students){
      if(kind==='dorm')advanceDormRest(this,s);
      // Between real actions, a seated bot follows the same routine and
      // uses the same physical book as its neighbours. A meal or a throw
      // takes both hands off the book and ends a glance at another desk.
      if(lesson&&s.isTeammate&&!s.isPlayer&&!s.networkHuman&&s.seated&&!s._officeChair&&!s.mapActivity&&!this._restrained(s)&&!this._seatingRoutes.has(s.id)){
        if(!s.holding&&s._drawnSlot==null&&s.mood!=='scratch'&&s.mood!=='thinking'){
          this._studyAtDesk(s,kind);
        }else{
          s.studyBookHeld=false;s._studyLookSlot=null;s.yaw=s.seatYaw||0;
          if(!s._eating)s.pitch=0;
          poseDeskBook(this.books[s.seatId],false);
        }
        s.bookCover=this.books[s.seatId]?.amount||0;
      }
      const slot=s._slots[s._selectedSlot];
      if(s._computerActive&&!withinComputerReach(s,this.seats[s._computerSeatId??s.seatId]))this._leaveComputer(s);
      if(s._computerActive&&!s.caught){
        const game=s._arcades?.[s._computerApp];
        if(game&&!this._restrained(s)&&this._team.has(s.id)){
          const earned=advanceArcade(game,dt);
          if(game.app==='tetris'&&game.lockedPieces){
            for(let i=0;i<game.lockedPieces;i++)earnLabReward(this,s,'tetris');
            game.lockedPieces=0;
          }else if(game.app==='bricks'&&game.rewardRows?.length){
            for(const row of game.rewardRows)earnLabReward(this,s,'bricks',row);
            game.rewardRows.length=0;
          }else if(game.app==='miner'&&earned)earnLabReward(this,s,'miner');
          if(earned){
            const points=this._creditScore(s,earned);s.completed.computer+=points;
            if(s.isPlayer||s.networkHuman)this.completed.computer+=points;
            this._events.push({type:'arcade-score',game:s._computerApp,studentId:s.id,actor:s.isPlayer||s.networkHuman?'player':'ai',points,score:this.score});
            if(this.score>=this.target){this._finish('won','mischief');return;}
          }
        }
        if(s._computerApp==='valorant'&&!this._restrained(s)&&this._team.has(s.id)){
          const earned=advanceComputerPlayback(s,this.elapsed);if(earned){const points=this._creditScore(s,earned);s.completed.computer+=points;if(s.isPlayer||s.networkHuman)this.completed.computer+=points;s._valorantFeedback=(s._valorantFeedback||0)%5+1;this._events.push({type:'valorant-watch',studentId:s.id,actor:s.isPlayer||s.networkHuman?'player':'ai',points,score:this.score,killIndex:s._valorantFeedback});if(this.score>=this.target){this._finish('won','mischief');return;}}
        }
        if(s._computerApp==='snake'&&!this._restrained(s)){
          const alive=s._snake?.alive,earned=stepSnake(s._snake,dt);if(alive&&!s._snake.alive)this._events.push({type:'snake-failed',studentId:s.id,recipientId:s.id});if(earned){earnLabReward(this,s,'snake');const points=this._creditScore(s,earned);s.completed.computer+=points;if(s.isPlayer||s.networkHuman)this.completed.computer+=points;this._events.push({type:'snake-food',studentId:s.id,actor:s.isPlayer||s.networkHuman?'player':'ai',points,score:this.score});if(this.score>=this.target){this._finish('won','mischief');return;}}
        }
        continue;
      }
      if(this._restrained(s)||!s.holding||!s.action){s._eating=false;continue;}
      if(!slot?.action||slot.action!==s.action||slot.heldBy!==undefined&&slot.heldBy!==s.id){s.holding=false;if(s.isPlayer)this.holding=false;continue;}
      const action=this._itemRules[s.action];
      if(action?.tool&&!s.isPlayer&&!s.networkHuman){s.holding=false;s._drawnSlot=null;s._drawerOpen=false;continue;}
      if(!action){s.holding=false;s._eating=false;continue;}
      if(s.action==='pen'){s.progress=slot.progress=0;s.holding=false;if(s.isPlayer)this.holding=false;continue;}
      if(s.action==='hotpotPlate'&&!aimedPot(this,s)){slot.progress=s.progress=0;continue;}
      if(FOOD_ACTIONS.includes(s.action)){
        if(!s.isPlayer&&!s.networkHuman)s.pitch=EATING_PITCH.enter;
        s._eating=(s.pitch||0)>=(s._eating?EATING_PITCH.leave:EATING_PITCH.enter);
        if(!s._eating)continue;
        s._useElapsed=(s._useElapsed||0)+dt;
        const drinking=isDrink(s.action),nextSound=s._nextUseSound||.04;
        if(s._useElapsed+EPS>=nextSound){
          this._events.push({type:drinking?'use-gulp':'use-crunch',studentId:s.id,recipientId:s.id,x:s.x,z:s.z});
          s._nextUseSound=Infinity;
        }
      }else s._eating=isEnergy(s.action);
      s._noise+=dt*action.noise;if(s._noise>=1){s._noise-=1;this._hear(s,1);}
      // Walking with an item stays quiet; actively eating still requires head down.
      if(action.instantThrow){this._completeAction(s,slot);continue;}

      if(s.action==='gum'){
        const prior=Math.floor(((s._bubbleElapsed||0)+EPS)/BUBBLE_TUNING.cycle);
        s._bubbleElapsed=(s._bubbleElapsed||0)+dt;
        const cycles=Math.floor((s._bubbleElapsed+EPS)/BUBBLE_TUNING.cycle);
        s.progress=slot.progress=Math.min(1,s._bubbleElapsed/ITEM50_TUNING.gumSeconds);
        if(cycles>prior){
          this._events.push({type:'gum-inflate',studentId:s.id,recipientId:s.id,cycle:cycles});
          if(cycles>5&&this._random()<.20){
            this._events.push({type:'gum-pop',studentId:s.id,x:s.x,y:this._bubbleHeadHeight(s),z:s.z});
            this._touchMouthBubble(s);this._completeAction(s,slot);if(this.status!=='playing')return;
          }else s._bubbleAwarded=clean((s._bubbleAwarded||0)+(cycles<=5?1:.2));
        }
        continue;
      }
      slot.progress=Math.min(1,slot.progress+dt/action.duration*(s.isPlayer||s.networkHuman?1:s._speed));s.progress=slot.progress;
      if((s.isPlayer||s.networkHuman)&&action.releaseToUse)continue;
      if(s.progress+EPS>=1){
        this._completeAction(s,slot);if(this.status!=='playing')return;
      }
    }
  }
  _perceive(dt){
    const t=this.teacher;
    if(this._teacherEntryRoute||this._teacherVisionObscured()){t.looking=false;t.attention=0;return;}
    t.looking=!t.warning&&this._canSee(t,this.player,this.smokes);t.attention=t.looking?this._propVisibility(t,this.player,this.smokes):0;
    for(const s of this.students){
      if(s.visible===false||s._shadow||this._restrained(s))continue;
      const seen=!t.warning&&this._canSee(t,s,this.smokes);
      let m=this._memory.get(s.id);
      if(seen){m=this._remember(s);m.lastSeen=clean(this.elapsed);m.searched=false;m.lastEyeY=actorFloorHeight(s,this.map)+actorEyeHeight(s,this.map);m.x=s.x;m.z=s.z;if(this.map==='bus')m.busDeck=s.busDeck||0;}
      if(!m)continue;
      m.noise=Math.max(0,m.noise-dt*.10);
      if(m.confirmed||m.detained)continue;
      const readingAnswer=s._examMode==='card';
      const suspicious=s._computerActive?COMPUTER_GAMES.includes(s._computerApp):readingAnswer||s.holding||((s.isPlayer||s.networkHuman)&&s._drawnSlot!==null);
      if(seen&&suspicious&&s.action&&s.action!=='pen'){
        const visibility=this._propVisibility(t,s,this.smokes),rate=DEVELOPMENT_TUNING.evidenceRate*(readingAnswer?1:this._itemRules[s.action].risk)*visibility;
        const before=m.evidence;m.evidence=Math.min(100,m.evidence+rate*dt);
        if(before<20&&m.evidence>=20)this._observe('prop-seen',s.id,`老师看见了${s.name}的手部动作。`);
        if(m.evidence+EPS>=100){m.confirmed=true;m.evidence=100;this._observe('identified',s.id,`老师已认出${s.name}，正在靠近。`);this._thinkAt=0;}
      }else m.evidence=Math.max(0,m.evidence-dt*DEVELOPMENT_TUNING.evidenceDecay);
    }
  }
  _routeTo(point){
    const t=this.teacher;return this._walkRoute(t,point,.23).filter(p=>distance(t,p)>.06);
  }
  _setPlan(intent,targetId,point,utility){
    const aisleSeat=point?.aisleSeat??null;
    const useAisle=aisleSeat!=null||intent==='write'&&isStudyRoom(this.map);
    const route=!point?[]:useAisle?studyWalk(this.teacher,point,this.layout):this._routeTo(point);
    if((useAisle||intent==='inspect'||intent==='write'&&this.map==='dorm')&&point&&distance(this.teacher,point)>.15&&!route.length)return false;
    const routeLength=route.reduce((sum,p,i)=>sum+distance(i?route[i-1]:this.teacher,p),0);
    this._plan={intent,targetId,since:this.elapsed,until:this.elapsed+(intent==='investigate'||intent==='revisit'||intent==='catch'||intent==='inspect'?Math.min(intent==='inspect'?24:18,routeLength/(intent==='catch'?AI_WALK_SPEEDS.teacherPursuit:AI_WALK_SPEEDS.teacherPatrol)+1.7):3),route,routeLength,arrivedAt:null,utility,aisleSeat,roomId:point?.roomId??null,stallId:point?.stallId??null,checkpointId:point?.checkpointId??null,row:point?.row??null};
    this.teacher.intent=intent;this.teacher.targetId=targetId;this._turnLeft=.7;this.teacher.warning=true;
    if(intent==='scan')this._lastScan=this.elapsed;
    this._events.push({type:'warning',studentId:targetId,intent,duration:.7});return true;
  }
  _think(){
    const t=this.teacher,plan=this._plan;
    // A known suspect must not keep an exhausted AI permanently on watch.
    // It uses the same board recovery as a human teacher, then resumes memory.
    if(t.stamina<15)t._recoveringStamina=true;
    if(t._recoveringStamina){
      if(t.stamina<100){if(plan.intent!=='write')this._setPlan('write',null,this.board,1200);return;}
      t._recoveringStamina=false;plan.until=0;
    }
    // The teacher remembers an identified pupil, not their hidden location.
    // End a fruitless search after checking the last sighting (or after a
    // blocked route times out). A fresh sighting or sound reopens the trail.
    const trail=plan.intent==='catch'&&this._memory.get(plan.targetId);
    if(trail?.confirmed&&!trail.detained){
      const clue=Math.max(trail.lastSeen??-Infinity,trail.lastHeard??-Infinity);
      const checked=plan.route.length?plan.until:plan.arrivedAt;
      if(checked!=null&&this.elapsed-Math.max(clue,checked)>2.2){
        trail.searched=true;plan.until=0;
      }
    }
    // Only observed memories enter target selection. No role/team checks here.
    const confirmed=[...this._memory.values()].filter(m=>m.confirmed&&!m.detained&&!m.searched).sort((a,b)=>distance(t,a)-distance(t,b));
    if(confirmed.length){const m=confirmed[0];if(plan.intent!=='catch'||plan.targetId!==m.id)this._setPlan('catch',m.id,m,1000);return;}
    if(this.elapsed<plan.until)return;
    const options=[...(mapKind(this.map)==='dorm'?[]:[{intent:'write',id:null,point:this.board,utility:17+this._writingNeed*52}]),{intent:'scan',id:null,point:null,utility:12+Math.min(22,this.elapsed-this._lastScan)*2}];
    for(const m of this._memory.values()){
      if(m.detained||m.searched)continue;
      const recent=m.lastHeard===null?0:Math.exp(-(this.elapsed-m.lastHeard)/12),visited=m.lastVisit===null?100:this.elapsed-m.lastVisit;
      const noiseUtility=m.noise*43*recent+m.evidence*.7-distance(t,m)*.8-(visited<3?20:0);
      if(m.noise>.15)options.push({intent:'investigate',id:m.id,point:m,utility:noiseUtility});
      if(m.evidence>15&&visited>5)options.push({intent:'revisit',id:m.id,point:m,utility:15+m.evidence*.95+Math.min(10,visited)*.5});
    }
    for(const point of inspectionPoints(mapKind(this.map),this.seats)){const age=this.elapsed-(this._inspectionVisits[point.checkpointId]??-40);options.push({intent:'inspect',id:null,point,utility:30+Math.min(180,age)*.5-distance(t,point)*.1});}
    // An otherwise quiet classroom used to leave the teacher pinned to
    // the board. Let writing, scanning and actual clues compete with a
    // short trip down one of the open aisles in this particular round.
    for(const point of studyStops(this.layout)){
      const age=this.elapsed-(this._inspectionVisits[point.checkpointId]??0);
      if(age>=12)options.push({intent:'inspect',id:null,point,utility:23+Math.min(35,age*.75)-distance(t,point)*.18});
    }
    options.sort((a,b)=>b.utility-a.utility);
    for(const best of options){
      const nextStop=best.intent==='inspect'&&(best.point.checkpointId!==plan.checkpointId||plan.arrivedAt==null);
      if(nextStop||best.intent!==plan.intent||best.id!==plan.targetId){
        if(!this._setPlan(best.intent,best.id,best.point,best.utility))continue;
      }else if(plan.intent==='scan'&&this.elapsed-plan.since>4){this._lastScan=this.elapsed;plan.until=0;}
      break;
    }
  }
  _advanceTeacher(dt){
    const t=this.teacher;
    if((t._chalkUntil||0)>this.elapsed+EPS){t.phase='stunned';t.castProgress=0;this._cast=null;return;}if(t.captivity==='stunned')t.captivity='free';
    if(!this._workshop)t.stamina=Math.min(100,(t.stamina??100)+dt*(t.phase==='board'?this.tuning.writingRegen:0));
    if(this._teacherEntryRoute){
      t.phase='patrol';t.intent='enter';t.phaseTime+=dt;t.looking=false;t.warning=false;t.attention=0;t.castProgress=0;
      const arrived=this._follow(t,this._teacherEntryRoute,AI_WALK_SPEEDS.teacherEntry,dt,.23);
      const remaining=this._teacherEntryRoute.reduce((n,p,i)=>n+distance(i?this._teacherEntryRoute[i-1]:t,p),0);
      t.walkProgress=this._teacherEntryLength?clamp(1-remaining/this._teacherEntryLength,0,1):1;
      if(arrived){
        this._teacherEntryRoute=null;t.phase=mapKind(this.map)==='dorm'?'watching':'board';t.intent=mapKind(this.map)==='dorm'?'scan':'write';t.yaw=this.map==='bus'?Math.PI:this.map==='dorm'?0:this.board.yaw||0;t.phaseTime=0;t.phaseDuration=3;
        this._plan={intent:t.intent,targetId:null,since:this.elapsed,until:this.elapsed+(mapKind(this.map)==='dorm'?0:3),route:[],routeLength:0,arrivedAt:this.elapsed,utility:0};this._thinkAt=this.elapsed+.3;
        this._events.push({type:'teacher-entered'});
      }
      return;
    }
    const obscured=this._teacherVisionObscured();
    if(obscured){this._cast=null;t.castProgress=0;}
    if(!canThrowWithStamina(this)){this._cast=null;t.castProgress=0;}
    if(t.carriedId!==null){this._advanceEscort(dt);return;}
    if(this._advanceStunChase(dt))return;
    if(!this._cast&&this._plan.intent!=='catch'&&visitCameraControl(this,dt,AI_WALK_SPEEDS.teacherPatrol))return;
    this._writingNeed=clamp(this._writingNeed+(t.phase==='board'?-.085:.026)*dt,0,1);
    if(this.elapsed>=this._thinkAt&&!this._cast){this._thinkAt=this.elapsed+.3;this._think();}
    const p=this._plan,m=p.targetId===null?null:this._memory.get(p.targetId),target=m?{x:m.x,z:m.z,busDeck:m.busDeck}:null;
    if(p.intent==='catch'&&m&&!this._cast&&distance(t,m)>3.1&&!p.route.length){p.route=this._routeTo(m);p.routeLength=p.route.reduce((sum,v,i)=>sum+distance(i?p.route[i-1]:t,v),0);}
    let look=target;
    if(p.aisleSeat!=null&&!p.route.length){
      const seat=this.seats[p.aisleSeat];
      look={x:seat.x,z:seat.z,y:floorHeight(seat.x,seat.z,this.map,0,this.layout)+1.32};
    }else if(mapKind(this.map)==='dorm'&&p.intent==='inspect'&&!p.route.length){
      const beds=this.seats.filter(s=>s.roomId===p.roomId&&s.row===p.row).sort((a,b)=>a.col-b.col||a.level-b.level);
      const bed=beds[Math.floor(Math.max(0,this.elapsed-(p.arrivedAt??this.elapsed))/1.5)%Math.max(1,beds.length)];
      if(bed)look={x:bed.headX,z:bed.headZ,y:bed.supportHeight+.23};
    }else if(p.stallId!=null&&!p.route.length){const seat=this.seats[p.stallId];look={x:seat.x,z:seat.z,y:1.43};}
    if(target&&m.lastEyeY!=null)look={...target,y:m.lastEyeY};
    const desiredPitch=look?.y!=null?Math.atan2(TEACHER_EYE_HEIGHT+floorHeight(t.x,t.z,this.map,t.busDeck,this.layout)-look.y,distance(t,look)):0;
    t.pitch=(t.pitch||0)+(desiredPitch-(t.pitch||0))*(1-Math.exp(-5*dt));
    let desired=p.intent==='write'?(this.map==='bus'?Math.PI:this.board.yaw||0):0;
    if(look)desired=heading(t,look);
    else if(target)desired=heading(t,target);
    else if(p.route.length)desired=heading(t,p.route[0]);
    else if(p.intent==='inspect')desired=patrolLook(this,p,Math.PI/2,1.2);
    else if(p.intent==='scan')desired=patrolLook(this,p,Math.PI+(this.map==='dorm'?0:this.board.yaw||0),.72);
    t.yaw=angle(t.yaw+clamp(angle(desired-t.yaw),-2.2*dt,2.2*dt));
    this._turnLeft=Math.max(0,this._turnLeft-dt);
    this._approachRouteDoor(t,p.route);
    if(!this._cast&&this._turnLeft<=EPS&&p.route.length){
      const next=p.route[0],d=distance(t,next),step=Math.min(d,(p.intent==='catch'?AI_WALK_SPEEDS.teacherPursuit:AI_WALK_SPEEDS.teacherPatrol)*dt),pos=this._moveInRoom(t,(next.x-t.x)/Math.max(d,EPS)*step,(next.z-t.z)/Math.max(d,EPS)*step,.23);t.x=pos.x;t.z=pos.z;
      // Touch the actual corner before turning out of a narrow aisle.
      const insideAisle=p.aisleSeat!=null||p.intent==='write'&&isStudyRoom(this.map);
      if(distance(t,next)<(insideAisle?.001:.055))p.route.shift();
    }
    if(!p.route.length&&p.arrivedAt===null){p.arrivedAt=this.elapsed;if(p.intent==='inspect'){this._inspectionVisits[p.checkpointId]=this.elapsed;if(p.roomId)this._dormVisits[p.roomId]=this.elapsed;p.until=this.elapsed+(mapKind(this.map)==='dorm'?6:2.2);if(p.stallId!=null)this._setStallDoor(p.stallId,true);}if(m){m.lastVisit=clean(this.elapsed);m.visits++;}}
    if(m&&p.arrivedAt!==null&&this.elapsed-p.arrivedAt>2&&p.intent!=='catch'){m.noise=Math.max(0,m.noise-dt*.9);p.until=Math.min(p.until,this.elapsed);}
    if(!obscured&&p.intent==='catch'&&m&&!m.detained&&!this._cast&&this._turnLeft<=EPS&&this.elapsed>=this._nextCastAt&&(t.variant==='doubao'||canThrowWithStamina(this))){
      const castRange=t.variant==='doubao'?(this._sessionElapsed>=this.skillReadyAt?attacks.vertical.range:attacks.horizontal.range):3.25;
      const actor=this.students[m.id];if(distance(t,actor)<castRange&&this._canSee(t,actor,this.smokes)){this._cast={id:actor.id,time:0,aim:{x:actor.x,y:actorFloorHeight(actor,this.map)+(this._onBed(actor)?actorEyeHeight(actor,this.map)-.06:actor.crouched&&!actor.seated?CRAWL_TUNING.aimHeight:actor.seated?1.45:1.55),z:actor.z}};}
    }
    if(this._cast){
      const female=t.variant==='doubao', reaching=target&&distance(t,target)<2.6;
      if(this._sessionElapsed>=this.skillReadyAt&&(female||this.aiLastChalkAt!=null&&this.elapsed-this.aiLastChalkAt<8)){
        const kind=female?'vertical':'eraser';
        if(castTeacherAttack(this,t,kind,this._cast.aim)){this._cast=null;this._nextCastAt=this.elapsed+attacks[kind].duration;}
        else if(female)this._cast=null;
      }else if(female){
        if(reaching)castTeacherAttack(this,t,'horizontal');
        this._cast=null;this._nextCastAt=this.elapsed+(reaching?attacks.horizontal.cooldown:.2);
      }
    }
    if(this._cast){this._cast.time+=dt;t.castProgress=clamp(this._cast.time/DEVELOPMENT_TUNING.chalkWindup,0,1);if(this._cast.time+EPS>=DEVELOPMENT_TUNING.chalkWindup){const id=this._cast.id,origin={x:t.x,y:floorHeight(t.x,t.z,this.map,t.busDeck,this.layout)+TEACHER_EYE_HEIGHT,z:t.z},aim=this._cast.aim,dx=aim.x-origin.x,dy=aim.y-origin.y,dz=aim.z-origin.z,length=Math.hypot(dx,dy,dz)||1;this.chalks.push({id:this._chalkId++,...origin,vx:dx/length*28.8,vy:dy/length*28.8,vz:dz/length*28.8,age:0});this.aiLastChalkAt=this.elapsed;t.stamina=Math.max(0,t.stamina-chalkStaminaCost(this));this._events.push({type:'chalk',studentId:id,targetId:id,x:t.x,z:t.z});this._cast=null;this._nextCastAt=this.elapsed+.9;t.castProgress=0;p.until=0;this._thinkAt=0;}}
    const phase=this._turnLeft>EPS?'turning':this._cast?'watching':p.route.length?'patrol':p.intent==='write'&&(this.map!=='dorm'||facesDormBoard(t,TEACHER_EYE_HEIGHT))?'board':'watching';
    if(t.phase!==phase){t.phase=phase;t.phaseTime=0;}else t.phaseTime+=dt;
    t.warning=phase==='turning';t.phaseDuration=phase==='turning'?.7:this._cast?.7:Math.max(1,p.until-p.since);t.walkProgress=p.routeLength?clamp(1-p.route.reduce((sum,v,i)=>sum+distance(i?p.route[i-1]:t,v),0)/p.routeLength,0,1):0;
  }
  _advanceBreakChalk(dt){
    // Lesson time is stopped here. Keep stun deadlines relative to it so
    // the remaining duration carries over when the bell starts the clock.
    for(const s of this.students)if(s.captivity==='stunned'||s.captivity==='bound'&&this._isStunned(s)){
      s._chalkUntil-=dt;s._restUntil=s._chalkUntil;
      if(s._chalkUntil<=this.elapsed+EPS){if(s.captivity==='bound')s.mood='bound';else this._recoverStunnedStudent(s);}
    }
    this._advanceChalk(dt);
  }
  _interceptChalk(c,next,obstacle){
    // Segment vs the same ellipsoid used for the visible shield. Compare
    // contact times with solid cover and unshielded students along the ray.
    const dx=(next.x-c.x)/.79,dy=(next.y-c.y)/.986,dz=(next.z-c.z)/.79;
    const a=dx*dx+dy*dy+dz*dz;
    let first=Infinity;
    for(const s of this.students){
      if(!s._shield||s.id===c.throwerId||s.visible===false)continue;
      const x=(c.x-s.x)/.79,y=(c.y-actorFloorHeight(s,this.map)-.93)/.986,z=(c.z-s.z)/.79;
      const b=x*dx+y*dy+z*dz,q=x*x+y*y+z*z-1,disc=b*b-a*q;
      if(q>0&&(b>=0||disc<0))continue;
      const t=q<=0?0:(-b-Math.sqrt(disc))/a;
      if(t<=1&&t<first&&t<(obstacle?.t??Infinity)&&this._clearWallSegment(c,s))first=t;
    }
    if(first===Infinity)return false;
    c.x+=(next.x-c.x)*first;c.y+=(next.y-c.y)*first;c.z+=(next.z-c.z)*first;
    c.suspended=.38;c.vx=c.vy=c.vz=0;
    return true;
  }
  _dropInterceptedChalk(c,dt){
    // Suspended shots never reacquire a target, even after switching off.
    const wait=Math.min(c.suspended,dt);c.suspended-=wait;dt-=wait;
    c.vx=c.vz=0;
    if(dt<=0){c.vy=0;return;}
    const next={x:c.x,z:c.z,y:c.y+c.vy*dt-4.9*dt*dt};
    c.vy-=9.8*dt;
    const hit=chalkHit(c,next,[],this.books,this.map,this.layout);
    const floor=floorHeight(c.x,c.z,this.map,c.busDeck,this.layout)+.02;
    c.y=Math.max(floor,c.y+(next.y-c.y)*(hit?.t??1));
    if(hit||c.y<=floor)c.dead=true;
  }
  _advanceChalk(dt){
    for(const c of this.chalks){
      let step=dt;
      if(c.windup>0){const delay=Math.min(c.windup,step);c.windup-=delay;step-=delay;if(step<=0)continue;}
      if(c.kind==='horizontal'||c.kind==='vertical'){c.age+=step;advanceWave(this,c,step);continue;}
      if(c.kind==='eraser'){
        this._advanceEraser(c,step);
        continue;
      }
      if(c.suspended!=null){this._dropInterceptedChalk(c,step);continue;}
      const next={x:c.x+c.vx*step,y:c.y+c.vy*step,z:c.z+c.vz*step};c.age+=step;c.vy-=.48*step;
      const hit=chalkHit(c,next,this.students,this.books,this.map,this.layout,c.throwerId);
      if(this._workshop&&this._interceptChalk(c,next,hit))continue;
      if(hit){
        c.x+=(next.x-c.x)*hit.t;c.y+=(next.y-c.y)*hit.t;c.z+=(next.z-c.z)*hit.t;c.dead=true;
        if(hit.kind==='student'){
          const s=this.students[hit.id];if(!s._shield)this._stun(s);
        }
        this._events.push({type:'chalk-hit',kind:hit.kind,x:c.x,y:c.y,z:c.z});
      }else Object.assign(c,next);
      if(c.age>1.3||c.y<floorHeight(c.x,c.z,this.map,0,this.layout)+.02||Math.abs(c.x)>50||Math.abs(c.z)>50)c.dead=true;
    }
    if(this._workshop&&this.stage==='class')for(const c of this.chalks)if(c.dead)this._workshop.mark(c);
    this.chalks=this.chalks.filter(c=>!c.dead);
  }
  _advanceEraser(c,dt){
    const spec=attacks.eraser,step=Math.min(dt,(spec.range-c.travelled)/spec.speed);
    const next={x:c.x+c.vx*step,y:c.y+c.vy*step,z:c.z+c.vz*step};
    let hit=chalkHit(c,next,this.students,this.books,this.map,this.layout,c.throwerId);
    const floor=floorHeight(next.x,next.z,this.map,c.busDeck,this.layout);
    if(c.vy<0&&next.y<=floor){
      const t=clamp((c.y-floor)/(c.y-next.y),0,1);
      if(!hit||t<hit.t)hit={kind:'floor',t};
    }
    const flight=step*(hit?.t??1);
    c.age+=flight;c.travelled+=spec.speed*flight;
    c.x+=c.vx*flight;c.y+=c.vy*flight;c.z+=c.vz*flight;
    if(hit&&!(hit.kind==='student'&&this.students[hit.id]?._shield))eraserImpact(this,c,hit);
    c.dead=!!hit||c.travelled>=spec.range-1e-8;
  }
  _stopActor(actor){
    clearEquipment(this,actor);
    delete actor._gesture;
    if(this._workshop&&this._restrained(actor))this._workshop.stop(actor);
    if(this.map==='playground'&&actor._outdoorGoal){actor._outdoorGoal=null;actor.pitch=0;}
    releaseMapActivity(this,actor);
    this._cancelBubble(actor,true);
    if(!vaultSupport(actor,this.layout))this._endJump(actor);
    this.fixtureUses.delete(actor);cancelExamAction(actor);
    if(this.cleanup&&!actor.networkHuman&&!actor.isPlayer){
      actor._cleanJob=null;actor._cleanAt=null;actor._cleanWait=0;actor.pitch=0;
    }
    actor._rescueTarget=null;actor._rescueRoute=null;actor._helpProgress=0;
    delete actor._leavingStall;
    actor._useElapsed=0;actor._nextUseSound=0;actor.sprinting=false;
    if(actor.seated&&!actor._officeChair)poseDeskBook(this.books[actor.seatId],false);
    actor.studyBookHeld=false;
    this.doorUses.delete(actor);
    const held=actor._slots[actor._drawnSlot];
    if(this.workshop==='curse'&&held?.temporary&&isEnergy(held.action)){
      spawnLoose(this,actor,held.action);actor._slots=[];actor.action=null;
    }
    if(held&&(held.heldBy===undefined||held.heldBy===actor.id)){if(held.heldBy===actor.id)delete held.heldBy;held.progress=0;}actor._eating=false;
    // A rescue can interrupt a bite. Restore that exact serving while
    // the pupil is still at the pot and leave the desk inventory intact.
    if(held?.action==='hotpotBite')this._replaceCookedPiece(actor);
    // The pen belongs to the desktop. A forced release returns it there;
    // leaving its temporary inventory entry stranded made it unrecoverable.
    const pen=actor._slots.findIndex(slot=>slot.temporary&&slot.action==='pen');
    if(pen>=0&&actor._penTaken){actor._slots.splice(pen,1);this.penOwners.delete(actor._penSeatId);actor._penSeatId=null;actor._penTaken=false;actor._penMode=null;actor._selectedSlot=0;actor.action=actor._slots[0]?.action||'snack';if(actor.isPlayer)this.selected=actor.action;}
    if(actor._computerActive)this._leaveComputer(actor);else resetComputerPlayback(actor);
    actor.holding=false;actor._drawerOpen=false;actor._drawnSlot=null;actor.progress=0;this._finishHeldItem(actor);
    if(actor===this.player){this.holding=false;this._movement={x:0,z:0};this.setRescue(null);}
  }
  _isStunned(actor){return (actor._chalkUntil||0)>this.elapsed+EPS;}
  _stun(actor,seconds=this.tuning.chalkStun){
    if(actor&&!(actor._stillUntil>this.elapsed+EPS)&&!actor._shadow){
      if(actor._clampedBy!=null||actor._piloting)clearEquipment(this,actor);
      cancelPotions(this,actor);
    }
    if(this._workshop&&actor?.captivity==='stunned'&&!(actor._stillUntil>this.elapsed+EPS)){
      actor._chalkUntil=Math.max(actor._chalkUntil||0,this.elapsed+seconds);
      actor._restUntil=actor._chalkUntil;
      return true;
    }
    if(!actor||actor._shadow||actor._stillUntil>this.elapsed+EPS||(actor.captivity!=='bound'&&this._restrained(actor)))return false;
    if(actor._heldSource?.toolHome)putPlungerBack(this,actor);
    this._workshop?.stop(actor);
    const bound=actor.captivity==='bound';
    if(actor.seated&&!actor.isPlayer&&!actor.networkHuman&&!actor._officeChair)actor._stunSeat=actor.seatId;
    const supported=this._onBed(actor)||actor.seated&&this.seats[actor.seatId]?.surface==='toilet';this._stopActor(actor);if(!supported){actor.seated=false;actor.seatId=null;actor.bedId=null;actor.lying=false;}actor.captivity=bound?'bound':'stunned';actor.crouched=false;actor._chalkUntil=Math.max(actor._chalkUntil||0,this.elapsed+seconds);actor._restUntil=actor._chalkUntil;actor.mood='stunned';
    this._events.push({type:'stunned',studentId:actor.id});return true;
  }
  _grab(actor){
    if(!actor||actor._shield||actor._shadow||actor._stillUntil>this.elapsed+EPS||this.teacher.carriedId!==null||actor.captivity!=='stunned'||this.elapsed>=actor._chalkUntil||distance(this.teacher,actor)>1.55||!this._clearWallSegment(this.teacher,actor))return false;
    if(this.cleanup&&!actor.isPlayer&&!actor.networkHuman)actor.broomHook=null;
    delete actor._stunSeat;this._stopActor(actor);actor.captivity='carried';actor.seated=false;actor.seatId=null;actor.bedId=null;actor.lying=false;actor.crouched=false;actor._grabAt=this.elapsed;actor._grabStart={x:actor.x,z:actor.z};
    if(this._workshop)this.teacher.stamina=Math.min(100,this.teacher.stamina+15);
    this.teacher.carriedId=actor.id;this._escortRetryAt=0;this._escortRoute=null;this._escortPost=null;
    this._events.push({type:'grabbed',studentId:actor.id});return true;
  }
  _bind(postId){
    const actor=this.students[this.teacher.carriedId],post=this.posts.find(p=>p.id===postId);
    if(!actor||!post||distance(this.teacher,post)>1.55||!this._clearWallSegment(this.teacher,post)||this.students.some(s=>s.captivity==='bound'&&s.postId===post.id))return false;
    actor.captivity='bound';actor.caught=true;actor.postId=post.id;Object.assign(actor,postApproach(post,this.map,.39));actor.yaw=post.yaw??(turnedClass(this.map)?0:Math.PI);actor._boundAt=this.elapsed;actor._chalkUntil=0;actor.mood='bound';
    this._cancelBubble(actor,true);actor._bubbleNextAt=this.elapsed+(actor.isPlayer||actor.networkHuman||!this._team.has(actor.id)?Infinity:this._range(.8,2.4));
    this.teacher.carriedId=null;this._escortRoute=null;this._escortPost=null;this._plan.until=0;this._thinkAt=0;
    const memory=this._memory.get(actor.id);if(memory){memory.detained=true;memory.x=actor.x;memory.z=actor.z;}
    this._events.push({type:'bound',studentId:actor.id});
    if(this._team.has(actor.id)){
      this.teacher.stamina=Math.min(100,(this.teacher.stamina??100)+(this._workshop?20:this.tuning.correctGrabGain));
      this._events.push({type:'correct-capture',studentId:actor.id,recovery:this.tuning.correctGrabGain});
    }else{
      this.teacher.stamina=Math.max(0,(this.teacher.stamina??100)-this.tuning.wrongGrabCost);this.wrongGrabs=(this.wrongGrabs||0)+1;
      this._events.push({type:'wrong-grab',studentId:actor.id,penalty:this.tuning.wrongGrabCost});
    }
    // Resolve at the fixed tick boundary, after that tick's scoring. This is
    // not a grace period: five captures still lose unless the goal is reached.
    this._pendingAllCaught=[...this._team].every(id=>this.students[id].captivity==='bound');return true;
  }
  _release(actor,rescuer=null){
    if(!actor)return false;
    this._cancelBubble(actor,true);this._pendingAllCaught=false;
    const stunned=actor.captivity==='bound'&&this._isStunned(actor);
    actor.captivity=stunned?'stunned':'free';actor.caught=false;actor.postId=null;
    if(!stunned)actor._chalkUntil=0;
    actor._restUntil=stunned?actor._chalkUntil:this.elapsed+2;actor.mood=stunned?'stunned':'walking';
    if(this.teacher.carriedId===actor.id)this.teacher.carriedId=null;
    this._memory.delete(actor.id);this._plan.until=0;this._thinkAt=0;
    // Releasing a carried pupil also invalidates the old pursuit. A stunned
    // teacher cannot run its planner immediately to clear these stale targets.
    if(this.teacher.targetId===actor.id)this.teacher.targetId=null;
    if(this._plan.targetId===actor.id){this._plan.targetId=null;this._plan.route=[];}
    if(this._cast?.id===actor.id)this._cast=null;
    this._escortRoute=null;this._escortPost=null;
    if(!actor.isPlayer&&!actor.networkHuman&&this.map!=='playground')this._planSeatReturn(actor);
    this._events.push({type:'rescued',studentId:actor.id,rescuerId:rescuer?.id??null});return true;
  }
  rescueTarget(actor=this.player){
    if(actor.id<0||this.stage!=='class'||this._restrained(actor)||actor.seated)return null;
    // Use the same ray for the prompt and the whole hold. A closer neighbour
    // off the ray must never replace the person under the crosshair.
    const origin=actorEyePosition(actor,this.map),pitch=actor.pitch||0,reach=1.65;
    const horizontal=Math.cos(pitch)*2.5;
    const end={x:origin.x+Math.sin(actor.yaw)*horizontal,y:origin.y-Math.sin(pitch)*2.5,z:origin.z+Math.cos(actor.yaw)*horizontal};
    let best=null,first=Infinity;
    for(const s of this.students){
      if(s.captivity!=='bound'||s.visible===false||distance(actor,s)>=reach)continue;
      const t=segmentBox(origin,end,actorBodyVolume(s,this.map));
      if(t===null||t>=first||!this._canSee({...actor,viewRange:reach,fov:75},s,this.smokes))continue;
      best=s;first=t;
    }
    return best&&this._team.has(best.id)?best:null;
  }
  setRescue(id){
    if(id===null){this._rescueId=null;this._rescueProgress=0;return false;}
    if(!this._classInputAllowed()||this.rescueTarget()?.id!==id){this._rescueId=null;this._rescueProgress=0;return false;}
    if(this._rescueId===id)return true;
    if(hasPliers(this.player))this.hold(false);
    else this._stopActor(this.player);
    this._rescueId=id;this._rescueProgress=0;return true;
  }
  _recoverStunnedStudent(s){
    s.captivity='free';s.mood=idleMood(this.map,s);
    const id=s._stunSeat;delete s._stunSeat;
    if(id==null||s.seated||s.isPlayer||s.networkHuman||this._seatingRoutes.has(s.id))return;
    const seat=this._availableReturnSeat(s,id);
    if(seat&&distance(s,seat)<.35){s._targetSeatId=seat.id;this._placeAtClassSeat(s,seat);return;}
    s._targetSeatId=seat?.id??id;
    s._returnRoute=seat?this._walkRoute(s,this._seatApproach(seat)):[];
  }
  _planSeatReturn(pupil){
    // Another pupil may have taken the seat while this one was helping.
    // Reserve the same destination that the walking route actually uses.
    const preferred=pupil._targetSeatId??pupil.homeSeatId??pupil.id;
    const seat=this._availableReturnSeat(pupil,preferred);
    pupil._targetSeatId=seat?.id??preferred;
    pupil._returnRoute=seat?this._walkRoute(pupil,this._seatApproach(seat)):[];
  }
  _availableReturnSeat(pupil,preferred){
    const available=seat=>!seat.playerOnly&&!this.students.some(s=>s!==pupil&&(
      s.seated&&!s._officeChair&&s.seatId===seat.id||
      (s._returnRoute||s._bellTrip)&&s._targetSeatId===seat.id
    ));
    const seat=this.seats[preferred];
    return seat&&available(seat)?seat:this.seats.find(available);
  }
  _advanceCaptivity(dt){
    for(const s of this.students)if(s.captivity==='stunned'&&this.elapsed+EPS>=s._chalkUntil)this._recoverStunnedStudent(s);
    const s=this.students[this.teacher.carriedId];
    if(s){const t=this.teacher,forward=.53,left=.35,target={x:t.x+Math.sin(t.yaw)*forward+Math.cos(t.yaw)*left,z:t.z+Math.cos(t.yaw)*forward-Math.sin(t.yaw)*left};
      const blend=clamp((this.elapsed-s._grabAt)/.32,0,1),ease=blend*blend*(3-2*blend);if(this.map==='bus')s.busDeck=t.busDeck||0;s.x=s._grabStart.x+(target.x-s._grabStart.x)*ease;s.z=s._grabStart.z+(target.z-s._grabStart.z)*ease;s.yaw+=angle(t.yaw+Math.PI-s.yaw)*(1-Math.exp(-dt*14));
    }
    this._advanceHeldRescue(dt);
  }
  _advanceHeldRescue(dt){
    if(this._rescueId===null)return;
    const target=this.rescueTarget();
    if(!target||target.id!==this._rescueId){this.setRescue(null);return;}
    const fast=hasPliers(this.player);
    this._rescueProgress=clamp(this._rescueProgress+dt/(RESCUE_DURATION*(fast?.7:1)),0,1);
    if(this._rescueProgress>=1-EPS){
      if(this._release(target,this.player)&&fast)clampPupil(this,this.player,target);
      this.setRescue(null);
    }
  }
  _follow(actor,route,speed,dt,radius=.20){
    if(!route?.length)return true;
    this._approachRouteDoor(actor,route);
    let budget=Math.max(0,musicPace(actor,speed,this.radio)*dt*(actor._energySpeed||1)/this.layout.mapScale);
    while(route.length&&budget>EPS){
      const p=route[0],d=distance(actor,p);if(d<EPS){route.shift();continue;}
      const step=Math.min(d,budget),pos=this._moveInRoom(actor,(p.x-actor.x)/d*step,(p.z-actor.z)/d*step,radius);
      actor.yaw=heading(actor,p);actor.x=pos.x;actor.z=pos.z;budget-=step;
      // Consume waypoints only on arrival. The previous 7 cm shortcut also
      // snapped the last step into the chair, exceeding the advertised speed.
      if(distance(actor,p)<1e-8)route.shift();else break;
    }
    return !route.length;
  }
  _advanceStunChase(dt){
    if(this._teacherVisionObscured())return false;
    const s=this.students.find(s=>s.captivity==='stunned'&&this._memory.get(s.id)?.confirmed);if(!s)return false;
    const t=this.teacher;t.phase='patrol';t.warning=false;t.intent='grab';t.targetId=s.id;t.castProgress=0;
    if(distance(t,s)<1.5&&this._canSee({...t,fov:360},s,this.smokes)){t.yaw=heading(t,s);this._grab(s);return true;}
    if(!s._approachRoute?.length)s._approachRoute=this._walkRoute(t,s);
    this._follow(t,s._approachRoute,AI_WALK_SPEEDS.teacherPursuit,dt);return true;
  }
  _planEscort(useAisles=true){
    const t=this.teacher,occupied=new Set(this.students.filter(s=>s.captivity==='bound').map(s=>s.postId));
    const candidates=this.posts.filter(p=>!occupied.has(p.id)).map(post=>{
      const end=postApproach(post,this.map),otherDeck=this.map==='bus'&&post.busDeck!==(t.busDeck??0);
      return {post,end,otherDeck,lower:distance(t,end)};
    });
    // Already beside an empty post? Apply the same wall and reach checks as binding.
    const nearby=candidates.filter(c=>!c.otherDeck&&distance(t,c.post)<=1.55&&this._clearWallSegment(t,c.post))
      .sort((a,b)=>distance(t,a.post)-distance(t,b.post))[0];
    if(nearby)return {post:nearby.post,route:[]};
    // Prefer this deck. The straight-line distance to each approach is a
    // lower bound, so stop searching as soon as no route can improve the best.
    candidates.sort((a,b)=>a.otherDeck-b.otherDeck||a.lower-b.lower);
    const aisle=useAisles&&isStudyRoom(this.map)&&!this._blocked(t.x,t.z,.23);
    let best=null;
    for(const c of candidates){
      if(best&&(best.otherDeck!==c.otherDeck||c.lower>=best.length))break;
      if(!this._clearWallSegment(c.end,c.post))continue;
      const route=aisle?studyWalk(t,c.end,this.layout):this._walkRoute(t,c.end);
      if(!route.length)continue;
      const length=route.reduce((sum,p,i)=>sum+distance(i?route[i-1]:t,p),0);
      if(!best||length<best.length)best={post:c.post,otherDeck:c.otherDeck,route,length};
    }
    // A catch can leave the teacher between chairs. Only when no aisle connects
    // to any post, retry with the normal escort footprint, still testing solids.
    return !best&&aisle&&candidates.length?this._planEscort(false):best;
  }
  _advanceEscort(dt){
    const t=this.teacher;t.phase='patrol';t.intent='escort';t.warning=false;t.castProgress=0;
    if(this._escortPost&&this.students.some(s=>s.captivity==='bound'&&s.postId===this._escortPost.id))this._escortRoute=null;
    if(!this._escortRoute){
      if(this.elapsed<this._escortRetryAt)return;
      const trip=this._planEscort();
      if(!trip){this._escortRetryAt=this.elapsed+.5;return;}
      this._escortPost=trip.post;this._escortRoute=trip.route;this._escortStall=0;
    }
    const before={x:t.x,z:t.z};
    if(this._follow(t,this._escortRoute,AI_WALK_SPEEDS.teacherEscort,dt)){
      t.yaw=heading(t,this._escortPost);
      if(this._bind(this._escortPost.id))return;
    }else{
      // A door or an open drawer may block a previously clear path.
      this._escortStall=distance(t,before)<EPS?this._escortStall+dt:0;
      if(this._escortStall<.5)return;
    }
    this._escortPost=this._escortRoute=null;this._escortRetryAt=this.elapsed+.2;
  }
  _leaveSupportForRescue(s,dt){
    // The seat itself is inside a solid. Use the same local stand-up
    // points as a pupil and walk the stall entry route in reverse.
    const seat=this.seats[s.seatId];
    if(s.seated&&seat&&(this._onBed(s)||this._hasStallDoor(seat))){
      const stall=this._hasStallDoor(seat);
      const feet=stall?stallPoint(seat,.12,.68):this._seatApproach(seat);
      if(this._blocked(feet.x,feet.z,.2))return false;
      Object.assign(s,{x:feet.x,z:feet.z,seated:false,seatId:null,bedId:null,lying:false,sleeping:false,pitch:0});
      if(stall)s._leavingStall={id:seat.id,steps:[stallPoint(seat,.43,1.30),this._seatApproach(seat)]};
    }
    const exit=s._leavingStall;
    if(!exit)return true;
    this._setStallDoor(exit.id,true);
    if(this.toiletDoors[exit.id]<.90){s.mood='standing';return false;}
    if(!this._follow(s,exit.steps,AI_WALK_SPEEDS.student,dt))return false;
    this._setStallDoor(exit.id,false);
    delete s._leavingStall;
    return false;
  }
  _advanceRescuer(s,dt){
    if(s.isPlayer||s.networkHuman)return false;
    if(s._returnRoute){
      s.holding=false;s.mood='walking';
      const preferred=s._targetSeatId??s.homeSeatId??s.id,seat=this._availableReturnSeat(s,preferred);
      if(!seat){s.mood='standing';return true;}
      const approach=this._seatApproach(seat);
      if(seat.id!==preferred||s._enteringStall==null&&!s._returnRoute.length&&distance(s,approach)>1e-8){
        s._targetSeatId=seat.id;s._returnRoute=this._walkRoute(s,approach);
        if(!s._returnRoute.length&&distance(s,approach)>1e-8)return true;
      }
      if(this._follow(s,s._returnRoute,AI_WALK_SPEEDS.student,dt)){
        if(!this._enterStall(s,seat,dt))return true;
        s._returnRoute=null;this._placeAtClassSeat(s,seat);s._decisionAt=this.elapsed+3;
      }
      return true;
    }
    let target=this.students[s._rescueTarget];
    if(!target||target.captivity!=='bound'){
      const returning=s._rescueTarget!=null&&!s.seated&&this.map!=='playground';
      s._rescueRoute=null;s._helpProgress=0;target=null;
      if(returning&&s._leavingStall&&!this._leaveSupportForRescue(s,dt))return true;
      s._rescueTarget=null;
      if(returning){s._returnRoute=[];return true;}
    }
    if(!target&&s.isTeammate&&s._decisionAt!==Infinity){
      target=this.students.find(a=>a.captivity==='bound'&&this._team.has(a.id)&&this.elapsed-a._boundAt>3&&distance(this.teacher,a)>2.8&&!this.students.some(b=>b!==s&&b._rescueTarget===a.id));
      if(target){
        const post=this.posts.find(p=>p.id===target.postId);
        if(!post)return false;
        this._stopActor(s);s._rescueTarget=target.id;
      }
    }
    if(!target)return false;
    s.mood='walking';s.holding=false;
    if(!this._leaveSupportForRescue(s,dt))return true;
    s.seated=false;s.seatId=null;
    if(distance(s,target)>.95||this.map==='bus'&&(s.busDeck??0)!==(target.busDeck??0)||!this._clearWallSegment(s,target)){
      s._helpProgress=0;
      if(!s._rescueRoute?.length){
        const post=this.posts.find(p=>p.id===target.postId);
        if(!post)return false;
        s._rescueRoute=this._walkRoute(s,postApproach(post,this.map,1.09));
      }
      this._follow(s,s._rescueRoute,AI_WALK_SPEEDS.student,dt);return true;
    }
    s.yaw=heading(s,target);s.mood='rescuing';s._helpProgress=(s._helpProgress||0)+dt;
    if(s._helpProgress+EPS>=RESCUE_DURATION){
      this._release(target,s);s._rescueTarget=null;s._rescueRoute=null;s._helpProgress=0;
      if(this.map!=='playground')this._planSeatReturn(s);
    }
    return true;
  }
  _advance(dt){
    const teacherBefore={x:this.teacher.x,z:this.teacher.z};
    this.elapsed+=dt;this._stageElapsed+=dt;this._sessionElapsed+=dt;this._workshop?.step(dt);this._advanceDoorUse(dt);this._advanceArrivals(dt);this._refillDrawers();
    for(const b of this.books)b.amount=Number(b.raised);
    for(const s of this.students)s.bookCover=s.seated?(this.books[s.seatId]?.amount||0):0;
    this._advanceSmoke(dt);
    this._advanceBubbles(dt);this._advanceNovelItems(dt);
    stepSupplies(this,dt);
    if(!this.player.seated&&!this.player.mapActivity&&!this._restrained()){const speed=groundMoveSpeed(this.player,this.map,this.radio,this.layout.mapScale),pos=this._moveInRoom(this.player,this._movement.x*speed*dt*movementScale(this.player,this._movement),this._movement.z*speed*dt*movementScale(this.player,this._movement));this.player.x=pos.x;this.player.z=pos.z;}
    if(!(this.teacher._stillUntil>this.elapsed+EPS))this._advanceTeacher(dt);
    advanceBoard(this.teacher,dt,this.player.id===-1?this.teacher.writing:this.teacher.phase==='board'&&this.teacher.intent==='write');
    if(this._workshop)this._workshop.recharge(dt,teacherBefore);else spendTeacherMovement(this.teacher,teacherBefore,dt,this.tuning);
    this._advanceChalk(dt);this._advanceCaptivity(dt);if(this.status!=='playing')return;
    this._advanceRadio();if(this.status!=='playing')return;
    this._perceive(dt);this._advanceStudents(dt);advanceClassLife(this,dt);advanceSurveillance(this,dt);
    if(this.status==='playing'&&this._pendingAllCaught){this._pendingAllCaught=false;if(this.score>=this.target)this._finish('won','mischief');else if([...this._team].every(id=>this.students[id].captivity==='bound'))this._finish('lost','all-caught');}
    if(this.status==='playing'&&this.elapsed+EPS>=this.duration)this._finish('lost','timeout');
  }
  _finish(status,reason){if(this.status!=='playing')return;endSupplies(this);this._workshop?.finish();this.surveillance=createSurveillance();this.radioAtFinish=this.radio;this.radio=null;this._finishSceneTime=this._sessionElapsed;this.fixtureUses.clear();this.doorUses.clear();this._doorApproaches.clear();this._doorSwings.clear();this._finalCaught=new Set(this.students.filter(a=>this._team.has(a.id)&&a.caught).map(a=>a.id));if(this.map==='bus'&&this.busDepartureAt!=null)this.busBrakeAt=this._sessionElapsed;this.status=status;this.stage='dismissal';this._dismissal={remaining:RESULT_SECONDS,acknowledged:false,complete:false};this.resultReason=reason;this.paused=false;this.holding=false;this.player.holding=false;this._movement={x:0,z:0};this._pendingAllCaught=false;for(const s of this.students){releaseMapActivity(this,s);s.holding=false;this._cancelBubble(s,true);}this._events.push({type:'finish',status,reason,score:this.score});}
}
