import {lockedWaste} from './cleanup215.js?v=campus-337&rev=461';
import {applyAnswer} from './answer-card439.js?v=campus-439&rev=454';
import {mountBell} from './bell-hardware439.js?v=campus-439&rev=461';
import {droneCamera} from './rescue-drone439.js?v=campus-439&rev=461';
import {createSupplyView} from './supply-view439.js?v=campus-439&rev=461';
import {isSupply, SUPPLIES, SMALL_SCALE} from './supply-list439.js?v=campus-439&rev=454';
import {createGestureView} from './gesture-hands436.js?v=campus-436&rev=461';
import {CRAWL_TUNING} from './crawl-profile.js?v=campus-83&rev=424';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import {POST_RADIUS,postGeometry,postTexture} from './post-timber328.js?v=campus-328&rev=328';
import {setWorkshopTeacher} from './workshop-teacher312.js?v=campus-312&rev=312';
import {createWorkshopCut} from './workshop-cut312.js?v=campus-334&rev=461';
import {setWorkshopHead} from './workshop-head310.js?v=campus-310&rev=461';
import {setWorkshopUniform} from './workshop-uniform309.js?v=campus-334&rev=461';
import {createPatrolFX} from './workshop-patrol309.js?v=campus-309&rev=309';
import {createWorkshopFX} from './workshop-fx309.js?v=campus-309&rev=461';
import {isEnergy} from './workshop-items309.js?v=campus-309&rev=309';
import {TEACHER_APPEARANCES,resolveTeacherAppearance,activeTeacherSnapshot} from './teacher-roster304.js?v=campus-337&rev=461';
import {CARRY_LIFT,placeCarriedStudent,collarPoint,createBoardTracker,faceBoard,alignChalkInView,frameCarry,stageCarry,createCarryCuff} from './teacher-hand-pose278.js?v=campus-281&rev=445';
import {BUS,busSight} from './bus-layout86.js?v=campus-299&rev=461';
import {GROUND_ITEM_SCALE,GROUND_ITEM_ANCHOR} from './ground-item-size191.js?v=campus-274&rev=274';
import {deskRestSurface} from './desk-rest189.js?v=campus-281&rev=281';
import {applyTeacherThrow} from './teacher-throw313.js?v=campus-313&rev=317';
import {createStudentViewPose} from './student-view279.js?v=campus-300&rev=439';
import {createSeatedHandAlignment,createSeatedMusicPose} from './seated-hands188.js?v=campus-334&rev=444';
import {prepareDeskProps} from './prepare-desk-props.js?v=campus-117&rev=191';
import {createPropGripLayer} from './item-grips.js?v=campus-117&rev=454';
import {teacherGripProps,seatChalkInHand,gripTeacherTool,aimHandTorch} from './grip-tools.js?v=campus-117&rev=460';
import {VisibleGroup} from './visible-group158.js?v=campus-117&rev=158';
import {createPointerView} from './pointer-view130.js?v=campus-334&rev=461';
import {mountDoubao,teacherProjectiles} from './teacher-effects129.js?v=campus-334&rev=461';
import {createPlayerNames} from './player-names119.js?v=campus-117&rev=384';
import {createSurfaceContacts} from './surface-contact281.js?v=campus-294&rev=424';
import {createDeskHandShadows,createPageContact} from './desk-hand-shadows108.js?v=campus-285&rev=412';
import {makeSchoolChair} from './school-furniture91.js?v=campus-283&rev=371';
import {TEXTBOOK,bookAngle,bookSpineHeight,setDeskBookReach,placeDeskPen,BOOK_PAPER_FACE,BOOK_COVER_FACE} from './study-book58.js?v=campus-281&rev=412';
import {pointingAtPot,POT_MOUTH} from './hotpot-rules94.js?v=campus-334&rev=461';
import {setDish} from './hotpot-food94.js?v=campus-94&rev=206';
import {CampusModelLoader} from './model-delivery93.js?v=campus-270&rev=270';
import {looseItemView} from './field-fixtures116.js?v=campus-334&rev=461';
import {broadcastBeat,broadcastScale,radioAvailable,reachesRadio} from './campus-radio93.js?v=campus-337&rev=461';
import {heldDoorTarget} from './door-interaction54.js?v=campus-334&rev=461';
import {canOpenSchoolDoor} from './school-door-motion65.js?v=campus-92&rev=461';

import {toiletDoorReach} from './toilet-layout70.js?v=campus-299&rev=452';
import {canReachVending,VENDING_FALL_SECONDS} from './playground-layout70.js?v=campus-299&rev=461';
import {FURNITURE_SOURCES67,loadFurniture67} from './furniture-assets67.js?v=campus-99';
import {assetsForOpenMaps,playableCampusMap} from './campus-destinations.js?v=campus-334&rev=461';
import {createHandAnimationRuntime} from './hand-animation-runtime59.js?v=campus-300&rev=424';
import {PUBLISHED_HAND_ANIMATIONS} from './published-hand-animations61.js?v=campus-83';
import {syncCleanupStock} from './cleanup-view215.js?v=campus-334&rev=461';
import {advanceDeskDrawer,drawerHandTarget,deskDrawerInset,DESK_DRAWER_TRAVEL} from './drawer-hand-target58.js?v=campus-334&rev=461';
import {ROOM_LIGHTING,applyRoomLighting,applyDayMapLighting,placeCampusSun} from './room-lighting58.js?v=campus-297&rev=458';
import {createRolePortraits,teacherLobbyActor} from './role-figures57.js?v=campus-300&rev=300';
import {gameplayFov,deskViewFov} from './view-tuning55.js?v=campus-281&rev=411';
import {setCharacterNight,setCharacterClassroomDay,setCharacterDormLights} from './character-materials.js?v=campus-334&rev=461';
import {createStaminaVision} from './stamina-vision55.js?v=campus-281&rev=456';
import {createChalkPowder} from './chalk-powder55.js?v=campus-83&rev=166';
import {createSurveillanceView} from './surveillance-view54.js?v=campus-334&rev=461';
import {STUDENT_VIEW_HEIGHT} from './camera-height58.js?v=campus-83&rev=372';
import {createFirstPersonView,sampleFirstPersonMotion,firstPersonEyeHeight} from './first-person-view.js?v=campus-334&rev=461';
import {shareBakedVertices} from './mobile-geometry337.js?v=campus-337&rev=337';
import {instanceRigidProps} from './rigid-instances.js?v=campus-83';
import {prefersMobileRendering,initialQuality,renderPixelRatio,createRenderBudget} from './render-budget67.js?v=campus-83&rev=458';
import {createItemEffects50} from './item-effects50.js?v=campus-274&rev=454';
import {createBubbleEffects} from './bubble-effects.js?v=campus-111';
import {CAMPUS_ARTWORK_SOURCES,loadCampusArtwork,prepareEntryArtwork} from './campus-artwork.js?v=campus-249&rev=456';
import {buildReferenceCampus} from './reference-campus.js?v=campus-334&rev=461';
import {TEACHER_EYE_HEIGHT} from './classroom-layout.js?v=campus-334&rev=461';
import {createRoomVariants} from './room-variants.js?v=campus-334&rev=461';
import {COMPUTER_GAMES,withinComputerReach} from './computer-rules55.js?v=campus-287&rev=390';
import {createComputerScreenContent,desktopAppAtUV} from './computer-screen55.js?v=campus-287&rev=439';
import * as THREE from './vendor/three.module.js';
import {CAMPUS_SURFACE_SOURCES,restoreOfficeBoardGrain,loadCampusSurfaces,surfaceHeight,addTerrazzoGrout} from './surface-materials.js?v=campus-270&rev=456';
import {createDayPicture} from './daylight-picture415.js?v=campus-415&rev=421';
import {createSmokeEffects} from './smoke-effects.js?v=campus-294&rev=461';
import {studentRims} from './student-rim458.js?v=campus-458&rev=458';
import {createItemOutline} from './item-outline.js?v=campus-280&rev=458';
import {plungerPose} from './map-activity-pose77.js?v=campus-334&rev=461';
import {createMapActivityView} from './map-activity-view77.js?v=campus-334&rev=461';
import {canSwitchLights,facesSwitch} from './dorm-switch439.js?v=campus-439&rev=461';
import {createSleeperPlacement} from './bed-pose78.js?v=campus-334&rev=461';
import {DORM_REST_VIEW} from './dorm-layout70.js?v=campus-299&rev=461';
import {createSchoolMaterialFinish} from './school-material-finish77.js?v=campus-93&rev=212';
import {createDeskHands,createDeskItem,FOOD_ITEM_KINDS,DESK_ITEM_KINDS,THROWABLE_ITEM_KINDS} from './game-actors.js?v=campus-334&rev=461';
import {loadStudentAssets} from './student-assets.js?v=campus-337&rev=461';
import {CLASSROOM_PROP_SOURCES,restDeskItem} from './prop-assets.js?v=campus-83';
import {createDrawerPickTarget,pickDrawerItem} from './drawer-picking.js?v=campus-83&rev=391';
import {loadDeskModel,loadTeacherModel} from './imported-actors.js?v=campus-337&rev=461';
import {BELL_FACE,bellLabelPlan} from './start-bell431.js?v=campus-431&rev=461';
import {CLASSROOM,SEATS,deskReach,MAX_CAMPUS_SEATS,PLAYER_SEAT,FRIEND_SEATS,COVERED_SEATS,STUDENT_ENTRY,BOARD,DETENTION,detentionForMap,floorHeight,actorFloorHeight,LIFT,START_BELL_POSITION,OFFICE_CHAIR,OFFICE_DESK,updateSpecialFurnitureCollisions,createLayoutContext,updateLayoutDoors,mapKind,walkRoute,blocked} from './classroom-layout.js?v=campus-334&rev=461';
export const STUDENT_VARIANTS=Object.freeze(['boy','girl','glasses','ponytail']);

// Tongs keep captivity='free' in the room snapshot. The carrier's
// movement must not feed a walk clip into the suspended student's pose.
export function captureMotionKind(actor){
  return actor?.clampedBy!=null?'carried':actor?.captivity||'free';
}
// Animation receives metres per simulation second, not a mood-derived constant.
// Sample even culled actors so re-entering the camera cannot invent a stride.
export function sampleActorMotion(previous,actor,time,active=true){
  const valid=actor&&Number.isFinite(actor.x)&&Number.isFinite(actor.z)&&Number.isFinite(time);
  const free=valid&&actor.seated!==true&&captureMotionKind(actor)==='free';
  const sample={x:valid?actor.x:0,z:valid?actor.z:0,time,free,speed:0,backwards:false};
  if(!valid||!active||!free||!previous?.free||!Number.isFinite(previous.time)||time<previous.time)return sample;
  if(time===previous.time){
    if(actor.x===previous.x&&actor.z===previous.z){sample.speed=previous.speed;sample.backwards=Boolean(previous.backwards);}
    return sample;
  }
  const dt=time-previous.time,dx=actor.x-previous.x,dz=actor.z-previous.z,distance=Math.hypot(dx,dz);
  // Ignore discontinuous relocations; a normal teacher sprint reaches 3.35 m/s.
  const speed=distance/dt;
  if(dt>.25||speed>3.6||speed<1e-4)return sample;
  sample.speed=previous.speed>0?THREE.MathUtils.lerp(previous.speed,speed,1-Math.exp(-dt*14)):speed;
  if(Number.isFinite(actor.yaw)){
    const forward=(Math.sin(actor.yaw)*dx+Math.cos(actor.yaw)*dz)/distance;
    // Pure strafing keeps a forward cycle; a small dead band keeps slight
    // changes of heading from reversing the feet twice on the same step.
    sample.backwards=forward<(previous.backwards?-.10:-.28);
  }
  return sample;
}

// Navigation follows a collision-safe grid, whose corners can change heading
// by 90 degrees in one tick. Turn only the free pupil's visible body through
// that angle; seating, captivity and action alignment remain authoritative.
export function captureBodyYaw(actor,state){
  if(actor?.clampedBy!=null)return actor.yaw;
  if(actor?.captivity==='bound'){
    const post=state?.posts?.find(p=>p.id===actor.postId);
    return post?Math.atan2(actor.x-post.x,actor.z-post.z):Math.PI;
  }
  return actor?.captivity==='carried'&&Number.isFinite(state?.teacher?.yaw)?state.teacher.yaw+Math.PI:null;
}
export function captureHeadLook(actor,bodyYaw){
  const gaze=actor?.gazeYaw??actor?.yaw;
  const yaw=Number.isFinite(gaze)?Math.atan2(Math.sin(gaze-bodyYaw),Math.cos(gaze-bodyYaw)):null,pitch=actor?.pitch||0;
  // Looking around does not turn a restrained head through the wooden post.
  // Keep camera freedom while the visible neck respects its contact limits.
  return actor?.captivity==='bound'?{yaw:THREE.MathUtils.clamp(yaw??0,-.45,.45),pitch:THREE.MathUtils.clamp(pitch,0,.45)}:{yaw,pitch};
}
export function sampleActorHeading(previous,actor,time,captureYaw=null){
  const yaw=Number.isFinite(actor?.yaw)?actor.yaw:0;
  const kind=captureMotionKind(actor);
  const bodyLocked=Boolean(actor?.seated||actor?.caught||['carried','bound','stunned'].includes(kind));
  if(bodyLocked){
    const lock=actor?.seated?'seated':actor?.clampedBy!=null?'carried':actor?.captivity||'caught';
    const entered=!previous||time<previous.time||previous.lock!==lock;
    // Enter capture in its authoritative frame. Keeping the old seat heading
    // turned only the head 180 degrees and put the bound hands at the chest.
    const aligned=Number.isFinite(captureYaw)?captureYaw:entered?yaw:previous.yaw;
    return{yaw:actor?.seated&&Number.isFinite(actor.seatYaw)?actor.seatYaw:aligned,time,free:false,lock};
  }
  const free=actor?.seated===false&&(!actor.captivity||actor.captivity==='free')&&actor.mood!=='rescuing'&&!(actor.itemThrowAge>=0&&actor.itemThrowAge<.58)&&!(actor.holding&&THROWABLE_ITEM_KINDS.includes(actor.action));
  const sample={yaw,time,free};
  if(!free||!previous?.free||!Number.isFinite(previous.time)||!Number.isFinite(time)||time<previous.time||time-previous.time>.25)return sample;
  if(time===previous.time){sample.yaw=previous.yaw;return sample;}
  const dt=time-previous.time,delta=Math.atan2(Math.sin(yaw-previous.yaw),Math.cos(yaw-previous.yaw));
  sample.yaw=previous.yaw+THREE.MathUtils.clamp(delta*(1-Math.exp(-dt*16)),-5.5*dt,5.5*dt);
  return sample;
}

// A writing pupil holds the desk's one pen; it must not also remain on the desk.
// Check the whole visible chain because cached actors and off-camera pupils can
// keep their local pencil flag while no longer contributing to the scene.
export function syncDeskPenVisibility(records,deskPens,state){
  for(const pen of deskPens.values())pen.visible=true;
  const hide=id=>{const pen=deskPens.get(id);if(pen)pen.visible=false;};
  for(const item of state?.groundItems||[])if(item.action==='pen')hide(item.penSeatId);
  if(state?.player?.penTaken)hide(state.player.penSeatId??state.player.seatId);
  for(const student of state?.students||[]){
    if(student.penTaken||(student.action==='pen'&&(student.carrying??(student.drawer?.drawnSlot!=null))))hide(student.penSeatId??student.seatId);
  }
  for(const record of records){
    const pencil=record.actor?.group.getObjectByName('held-writing-pencil');
    if(!pencil)continue;
    let held=true;for(let node=pencil;node;node=node.parent)if(!node.visible){held=false;break;}
    if(held)hide(record.penSeatId??record.currentSeatId??record.seat.id);
  }
}

// Rigid batches keep a fixed slot per seat for picking and moving drawers.
// On phones submit a dense prefix instead of shading zero-scale spare slots
// or every desk behind the camera. Leave the source transforms in seat order.
export function createMobileBatches(scene,sun,torch){
  const box=new THREE.Box3(),point=new THREE.Vector3(),candidates=[],culled=[],hidden=[];
  const batches=[],view=new THREE.Frustum(),matrix=new THREE.Matrix4(),bounds=new THREE.Sphere();
  const lightRay=new THREE.Vector3(),planeRate=new Float64Array(6);
  function collect(){
    batches.length=0;candidates.length=0;
    scene.traverse(object=>{
      if(object.isMesh&&object.frustumCulled&&!object.isInstancedMesh&&!object.isSkinnedMesh&&
         !object.morphTargetInfluences&&!object.userData.rigidInstanceSource&&
         (object.castShadow||object.geometry.userData.bakedSurface)){
        if(!object.geometry.boundingSphere)object.geometry.computeBoundingSphere();
        candidates.push(object);
      }
      if(!object.isInstancedMesh||object.name!=='instanced-classroom-props'||object.instanceColor)return;
      const count=object.count;
      if(!object.geometry.boundingSphere)object.geometry.computeBoundingSphere();
      const batch={object,count,source:null,packed:new Float32Array(count*16),order:new Int32Array(count),slots:new Int32Array(count).fill(-1),visible:0};
      batches.push(batch);
      // Three submits shadow passes before the camera pass. The tail is
      // only for off-screen casters; the visible prefix stays in source order.
      object.onBeforeRender=()=>{if(batch.source)object.count=batch.visible;};
    });
  }
  // Sweep the entire bound down the sun direction. Each plane gives an
  // interval along that ray. Only an empty intersection proves a caster
  // cannot reach any visible surface. Keep a margin for the PCF taps.
  function inShadowRange(useBox=false){
    let start=0,end=Infinity;
    for(let k=0;k<6;k++){
      const plane=view.planes[k],n=plane.normal,r=planeRate[k];
      if(useBox)point.set(n.x<0?box.min.x:box.max.x,n.y<0?box.min.y:box.max.y,n.z<0?box.min.z:box.max.z);
      const d=(useBox?plane.distanceToPoint(point):plane.distanceToPoint(bounds.center)+bounds.radius)+.20;
      if(r>0)start=Math.max(start,-d/r);
      else if(r<0)end=Math.min(end,-d/r);
      else if(d<0)return false;
      if(end<start)return false;
    }
    return true;
  }
  scene.onBeforeRender=(renderer,world,eye)=>{
    view.setFromProjectionMatrix(matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
    lightRay.subVectors(sun.target.position,sun.position).normalize();
    for(let i=0;i<6;i++)planeRate[i]=view.planes[i].normal.dot(lightRay);
    // Do not apply the parallel-light test to the player's spot light.
    if(!torch.visible){
      for(const object of candidates){
        if(!object.visible)continue;
        let root=object.parent;
        while(root&&root.visible&&root!==scene)root=root.parent;
        if(root!==scene)continue;
        // Only baked leaf geometry has fixed local bounds. Never hide a
        // moving parent: a child might extend well outside its bounds.
        const baked=object.geometry.userData.bakedSurface&&!object.children.length;
        if(baked)box.copy(object.geometry.boundingBox).applyMatrix4(object.matrixWorld);
        else if(object.geometry.boundingSphere)bounds.copy(object.geometry.boundingSphere).applyMatrix4(object.matrixWorld);
        else continue;
        if(object.castShadow&&renderer.shadowMap.enabled&&inShadowRange(baked))continue;
        if(baked&&!view.intersectsBox(box)){
          object.visible=false;
          hidden.push(object);
        }else if(object.castShadow&&!baked){
          object.castShadow=false;
          culled.push(object);
        }
      }
    }
    for(const batch of batches){
      const {object,count,packed,order}=batch;
      let root=object;
      while(root&&root.visible&&root!==scene)root=root.parent;
      if(root!==scene)continue;
      const buffer=object.instanceMatrix,source=buffer.array;
      const shadows=object.castShadow&&renderer.shadowMap.enabled;
      let visible=0,tail=count;
      for(let i=0;i<count;i++){
        const j=i*16;
        if(!source[j]&&!source[j+1]&&!source[j+2])continue;
        matrix.fromArray(source,j).premultiply(object.matrixWorld);
        bounds.copy(object.geometry.boundingSphere).applyMatrix4(matrix);
        if(view.intersectsSphere(bounds)){order[visible++]=j;continue;}
        if(!shadows)continue;
        if(!torch.visible&&!inShadowRange())continue;
        order[--tail]=j;
      }
      const length=visible+count-tail;
      // Skip matrix copies and GPU uploads when neither the source
      // transforms nor the list of submitted slots changed.
      const moved=batch.version!==buffer.version;
      let changed=false;
      for(let i=0;i<length;i++){
        const j=order[i<visible?i:count-1-(i-visible)],offset=i*16;
        if(!moved&&batch.slots[i]===j)continue;
        batch.slots[i]=j;
        for(let k=0;k<16;k++)packed[offset+k]=source[j+k];
        changed=true;
      }
      batch.source=source;batch.visible=visible;object.count=length;
      buffer.array=packed;
      if(moved)batch.slots.fill(-1,length);
      if(changed)buffer.needsUpdate=true;
      batch.version=buffer.version;
    }
  };
  // Also runs after each live surveillance view. A second camera must
  // always start with every source slot and calculate its own visibility.
  scene.onAfterRender=()=>{
    for(const object of culled)object.castShadow=true;
    for(const object of hidden)object.visible=true;
    culled.length=hidden.length=0;
    for(const batch of batches)if(batch.source){
      batch.object.instanceMatrix.array=batch.source;
      batch.object.count=batch.count;batch.source=null;
    }
  };
  return collect;
}

// Editable classroom geometry with generated surfaces and imported game assets.
export async function createClassroom(canvas, {onReady,onProgress,active=true,snapEntry=false,renderDevice='auto',profile=false}={}) {
  const mobileRendering=renderDevice==='mobile'||prefersMobileRendering({coarse:matchMedia('(pointer: coarse)').matches,hover:matchMedia('(hover: hover)').matches,touchPoints:navigator.maxTouchPoints});
  const renderBudget=createRenderBudget({mobile:mobileRendering});
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(renderPixelRatio({width:canvas.clientWidth,height:canvas.clientHeight,dpr:devicePixelRatio,quality:initialQuality(null,mobileRendering),mobile:mobileRendering}));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.04;
  renderer.info.autoReset=false;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const staminaVision=createStaminaVision(renderer);
  const scene=new THREE.Scene(),baseBackground=new THREE.Color('#d2e7e9');scene.background=baseBackground;
  const poolMist=new THREE.Color('#278998'),dryMist=new THREE.Color('#e3edf1');
  scene.fog=new THREE.Fog('#e3edf1',28,55);
  const camera=new THREE.PerspectiveCamera(40,1,.08,70);
  const chalkPowder=createChalkPowder(scene);
  // Resolve this on use so effects switch landing with the current room.
  let workshopFX,patrolFX,workshopCut;
  const effectFloor=(x,z,map,deck)=>floorHeight(x,z,map,deck,renderLayout);
  const bubbleEffects=createBubbleEffects(scene,camera,{floorAt:effectFloor});
  const glassInView=cam=>campus.daylight.glassInView(cam);
  const surveillanceView=createSurveillanceView(scene,renderer,{glassInView,layout:()=>renderLayout,torch:()=>variants.light,beforeRender(){
    const cameraVisible=camera.visible,teacherVisible=teacherRoot.visible;
    // Camera-attached feedback/bubble masks belong only to the local view.
    camera.visible=false;if(gameplay?.role==='teacher'&&gameplay.teacher?.visible!==false)teacherRoot.visible=true;
    return()=>{camera.visible=cameraVisible;teacherRoot.visible=teacherVisible;};
  }});
  const itemOutline=createItemOutline(renderer,{mobile:mobileRendering}),itemRay=new THREE.Raycaster(),itemPointer=new THREE.Vector2(0,0);let hoveredSlot=null,pointerPresent=false,aimedComputer=null;
  const room=new THREE.Group();scene.add(room);
  const dynamic=new THREE.Group();scene.add(dynamic);
  const corridorEntry=!active&&snapEntry;
  const surfacesReady=loadCampusSurfaces(assetsForOpenMaps(CAMPUS_SURFACE_SOURCES),{corridorEntry});
  const assetLoader={loader:new CampusModelLoader(undefined,{gameMaterials:true,stageInventory:corridorEntry})};
  const printSources=assetsForOpenMaps(CAMPUS_ARTWORK_SOURCES);
  const entryPrints=!active&&snapEntry?prepareEntryArtwork(printSources):null;
  const jobs=[
    loadDeskModel(surfacesReady.then(s=>s.veneer,()=>null)),loadStudentAssets({corridorEntry}),surfacesReady,
    prepareDeskProps(Object.fromEntries(Object.entries(CLASSROOM_PROP_SOURCES).filter(([kind])=>kind!=='garlic')),assetLoader),corridorEntry?null:loadTeacherModel(),
    entryPrints?.ready??loadCampusArtwork(printSources),
    loadFurniture67({...assetLoader,sources:assetsForOpenMaps(FURNITURE_SOURCES67)})
  ];
  let completed=0;
  const [deskAsset,studentAsset,surfaceAsset,propAsset,teacherAsset,artworkAsset]=await Promise.allSettled(jobs.map(job=>Promise.resolve(job).finally(()=>{
    completed++;
    onProgress?.(completed/jobs.length,completed===jobs.length?'正在布置教室':`正在加载教室素材（${completed}/${jobs.length}）`);
  })));
  // Do not silently replace a failed new character with an obsolete generated model.
  if(studentAsset.status==='rejected'||teacherAsset.status==='rejected'||propAsset.status==='rejected'){
    staminaVision.dispose();chalkPowder.dispose();surveillanceView.dispose();bubbleEffects.dispose();itemOutline.dispose();renderer.dispose();
    if(propAsset.status==='rejected')throw propAsset.reason;
    throw new Error('人物模型加载失败',{cause:studentAsset.reason||teacherAsset.reason});
  }
  canvas.dataset.propAssets=JSON.stringify(propAsset.status==='fulfilled'?propAsset.value.loaded:[]);
  if(propAsset.status==='rejected'||propAsset.value.failed.length)console.error('Prop asset failed to load',propAsset.reason||propAsset.value.failed);
  // Build navigation grids during loading, before the first teacher decision.
  walkRoute(BOARD,SEATS[0],.20);walkRoute(BOARD,SEATS[0],.23);
  const importedStudents=studentAsset.value;
  let classAssetsReady=!corridorEntry;
  function prepareClassAssets(state=gameplay){
    const actor=prepareTeacher().then(()=>{
      if(alive&&updateDoubao&&state?.teacher?.appearance==='doubao')return updateDoubao.prepare().catch(error=>console.warn('豆包老师预加载失败',error));
    });
    return Promise.all([actor,importedStudents.prepareAll(),assetLoader.loader.finishInventory()]).then(()=>{classAssetsReady=true;});
  }
  async function prepareEntry(state){
    if(state.stage!=='gathering'||(state.map&&state.map!=='classroom'))return prepareClassAssets(state);
    const appearances=(state.students||[]).filter(s=>s.visible!==false&&s.id!==state.player?.id)
      .map(s=>s.character).filter(v=>STUDENT_VARIANTS.includes(v));
    const members=state.room?.members||[];
    await Promise.all([...new Set(appearances)].map(importedStudents.prepare).concat(
      members.some(m=>m.id!==state.room?.selfId&&m.rolePreference==='teacher')?[prepareTeacher()]:[]));
  }
  canvas.dataset.studentAsset='campus-cast300';
  const importedDesk=deskAsset.status==='fulfilled'?deskAsset.value:null;
  if(!importedDesk)console.error('Desk model failed to load',deskAsset.reason);
  canvas.dataset.deskAsset=importedDesk?.source||'fallback';
  const assets=new Set(), materials=new Set();
  const artwork=artworkAsset.status==='fulfilled'?artworkAsset.value:{};for(const image of Object.values(artwork))assets.add(image);canvas.dataset.campusArtwork=JSON.stringify(Object.keys(artwork));
  const surfaces=surfaceAsset.status==='fulfilled'?surfaceAsset.value:null;
  if(surfaces)for(const map of Object.values(surfaces))assets.add(map);
  else console.error('Generated classroom surfaces failed to load',surfaceAsset.reason);
  canvas.dataset.surfaceAssets=surfaces?'generated-72':'fallback';
  const mat=(color,more={})=>{const m=new THREE.MeshStandardMaterial({color,roughness:.82,...more});materials.add(m);return m;};
  const M={wall:mat('#f0efe7'),trim:mat('#6caaa6'),blue:mat('#387487'),wood:mat('#de9c24'),edge:mat('#ac6c25'),steel:mat('#d0d4cc',{metalness:.22,roughness:.38}),dark:mat('#444f54'),paper:mat('#fff8e5'),red:mat('#ca6a55'),green:mat('#7b9f75'),bookBlue:mat('#7b9ebc'),yellow:mat('#e9c861'),leaf:mat('#69ad3e',{emissive:'#86b934',emissiveIntensity:.12}),soil:mat('#544334'),pot:mat('#c77757'),curtain:mat('#b9dce0',{side:THREE.DoubleSide}),white:mat('#f5f2e7'),black:mat('#303d3b')};
  const boxGeo=new THREE.BoxGeometry(1,1,1), sphereGeo=new THREE.SphereGeometry(1,14,10), cylGeo=new THREE.CylinderGeometry(1,1,1,12);assets.add(boxGeo);assets.add(sphereGeo);assets.add(cylGeo);
  function mesh(g,m,p,s=[1,1,1],r=null,parent=room){const o=new THREE.Mesh(g,m);o.position.set(...p);o.scale.set(...s);if(r)o.rotation.set(...r);o.castShadow=!(m.transparent&&m.opacity<.8);o.receiveShadow=true;parent.add(o);return o;}
  const box=(m,p,s,r=null,parent=room)=>mesh(boxGeo,m,p,s,r,parent);
  const ball=(m,p,s,parent=room)=>mesh(sphereGeo,m,p,s,null,parent);
  const cylinder=(m,p,s,r=null,parent=room)=>mesh(cylGeo,m,p,s,r,parent);
  function texture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=mobileRendering?4:8;assets.add(t);return t;}
  function boardTexture(){return texture(1600,800,(c,w,h)=>{
    c.fillStyle='#275b50';c.fillRect(0,0,w,h);let seed=20;const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    for(let i=0;i<9000;i++){c.fillStyle=`rgba(216,234,211,${rand()*.05})`;c.fillRect(rand()*w,rand()*h,rand()*22,rand()*3);}
    c.fillStyle='#e7ebd8';c.font='38px "PingFang SC","Microsoft YaHei",sans-serif';c.fillText('数学',100,90);
    c.font='italic 58px Georgia,serif';c.fillText('y = ax² + bx + c',110,225);
    c.font='italic 45px Georgia,serif';c.fillText('a² + b² = c²',110,330);c.fillText('(a + b)² = a² + 2ab + b²',110,440);
    c.font='32px "PingFang SC","Microsoft YaHei",sans-serif';c.fillText('练习 3 · P.48',110,630);
    c.strokeStyle='#dbe3d0';c.lineWidth=4;c.beginPath();c.moveTo(970,480);c.lineTo(1340,480);c.lineTo(1340,205);c.closePath();c.stroke();c.beginPath();c.moveTo(1312,480);c.lineTo(1312,452);c.lineTo(1340,452);c.stroke();
    c.font='italic 35px Georgia,serif';c.fillText('a',1140,525);c.fillText('b',1370,360);c.fillText('c',1110,315);
    c.strokeStyle='#e6dba7';c.lineWidth=3;c.beginPath();c.moveTo(930,700);c.lineTo(1440,700);c.moveTo(1180,750);c.lineTo(1180,565);c.stroke();c.beginPath();c.moveTo(990,585);c.quadraticCurveTo(1180,810,1370,585);c.stroke();

  });}
  // Rounded edges catch narrow highlights, as on everyday laminated school furniture.
  const roundedCache=new Map();
  function roundedGeometry(w,h,d,r=.015){const key=[w,h,d,r].join(',');if(roundedCache.has(key))return roundedCache.get(key);r=Math.min(r,h*.24,w*.24,d*.24);const a=w-2*r,b=h-2*r,q=Math.min(r,b*.35),x=-a/2,y=-b/2,shape=new THREE.Shape();shape.moveTo(x+q,y);shape.lineTo(x+a-q,y);shape.quadraticCurveTo(x+a,y,x+a,y+q);shape.lineTo(x+a,y+b-q);shape.quadraticCurveTo(x+a,y+b,x+a-q,y+b);shape.lineTo(x+q,y+b);shape.quadraticCurveTo(x,y+b,x,y+b-q);shape.lineTo(x,y+q);shape.quadraticCurveTo(x,y,x+q,y);const g=new THREE.ExtrudeGeometry(shape,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:1,steps:1,curveSegments:2});g.translate(0,0,-(d-2*r)/2);assets.add(g);roundedCache.set(key,g);return g;}
  function rounded(m,p,s,r=.015,rotation=null,parent=room){return mesh(roundedGeometry(...s,r),m,p,[1,1,1],rotation,parent);}
  const pipeCache=new Map();
  function pipe(m,points,radius=.022,parent=room){const key=radius+'|'+JSON.stringify(points);let g=pipeCache.get(key);if(!g){g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),false,'centripetal'),Math.max(10,points.length*4),radius,6,false);pipeCache.set(key,g);assets.add(g);}return mesh(g,m,[0,0,0],[1,1,1],null,parent);}
  const grain=texture(1024,512,(c,w,h)=>{c.fillStyle='#efa323';c.fillRect(0,0,w,h);let seed=71;const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647;};for(let i=0;i<650;i++){const yy=rand()*h;c.strokeStyle=`rgba(${rand()>.45?'129,74,22':'255,217,132'},${.035+rand()*.10})`;c.lineWidth=.3+rand()*1.5;c.beginPath();c.moveTo(0,yy);c.bezierCurveTo(w*.3,yy+Math.sin(i)*7,w*.7,yy-Math.sin(i)*6,w,yy+Math.cos(i)*4);c.stroke();}for(let i=0;i<3;i++){const x=rand()*w,y=rand()*h;for(let j=0;j<5;j++){c.strokeStyle='rgba(145,83,25,.06)';c.lineWidth=1;c.beginPath();c.ellipse(x,y,20+j*11,2+j*2,0,0,Math.PI*2);c.stroke();}}});
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;M.wood.color.set('#ffffff');M.wood.map=grain;M.wood.roughness=.43;M.wood.needsUpdate=true;M.edge.color.set('#c77e24');
  const pageTexture=texture(256,128,(c,w,h)=>{c.fillStyle='#eee9d8';c.fillRect(0,0,w,h);for(let y=2;y<h;y+=4){c.strokeStyle=y%8?'#d4d0c1':'#c7c4b8';c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}});
  const pageMat=mat('#ffffff',{map:pageTexture,roughness:.93});
  function bookLandscape(c,x,y,w,h){
    c.save();c.translate(x,y);c.scale(w/300,h/100);
    c.beginPath();c.rect(0,0,300,100);c.clip();
    // Two ink washes with a strip of paper left for the river.
    for(const [colour,ridge] of [
      ['#a6a491',[[0,69],[29,56],[41,60],[67,39],[82,43],[112,25],[129,37],[148,24],[172,40],[198,32],[225,46],[252,30],[283,44],[300,36]]],
      ['#626757',[[0,75],[24,61],[47,65],[71,53],[97,59],[112,55],[138,68],[167,61],[196,66],[223,52],[251,59],[273,47],[300,55]]]
    ]){
      c.fillStyle=colour;c.beginPath();c.moveTo(0,100);
      for(const [px,py] of ridge)c.lineTo(px,py);
      c.lineTo(300,100);c.fill();
    }
    c.fillStyle='#dbd1b2';c.beginPath();c.moveTo(244,69);c.bezierCurveTo(188,74,189,76,166,79);
    c.bezierCurveTo(130,83,86,83,55,100);c.lineTo(106,100);c.bezierCurveTo(141,83,199,83,213,76);c.fill();c.restore();
  }
  // Back and front share one atlas and material for every desk and held copy.
  const coverTexture=surfaces?.bookCover||texture(1536,960,(c,w,h)=>{
    c.scale(w/1024,h/640);
    c.fillStyle='#a6453e';c.fillRect(0,0,512,640);c.fillStyle='#d99a88';c.fillRect(0,278,512,135);
    c.fillStyle='#8b302c';c.fillRect(0,587,512,53);
    c.fillStyle='#d9c7a4';c.fillRect(512,0,512,640);c.fillStyle='#a7352e';c.fillRect(512,0,512,126);
    c.save();c.beginPath();c.rect(512,0,512,126);c.clip();c.strokeStyle='rgba(230,149,119,.31)';c.lineWidth=1.5;
    for(let y=-240;y<136;y+=8){c.beginPath();c.moveTo(536,y);c.bezierCurveTo(690,y+155,866,y+177,1024,y+219);c.stroke();}
    c.restore();
    c.fillStyle='#557a65';c.fillRect(491,0,40,111);c.fillRect(491,494,40,146);
    c.fillStyle='#f0e4ca';c.fillRect(758,166,236,180);c.fillStyle='#282a25';c.textAlign='center';
    c.font='bold 69px "Kaiti SC","STKaiti","Songti SC",serif';c.fillText('语文',875,255);
    c.font='29px "Songti SC",serif';c.fillText('七年级上册',875,308);
    bookLandscape(c,532,398,492,242);
  });
  // The daylight classroom uses pale paper workbooks. Use a shared wrap
  // with the same atlas halves as the bound textbook and keep the print
  // and hinge on the reading side; all desk copies can still be instanced.
  let workbookWrap;
  function workbookTexture(){
    return workbookWrap??=texture(1024,640,(c,w,h)=>{
      c.fillStyle='#f8f6ed';c.fillRect(0,0,w,h);
      c.fillStyle='#72b8c7';c.fillRect(0,48,w,49);
      c.fillStyle='#c8e4de';c.fillRect(0,97,w,8);
      c.fillStyle='#f9fffc';c.font='bold 31px sans-serif';c.fillText('语文',558,84);
      c.font='23px sans-serif';c.fillText('七年级',896,83);
      c.fillStyle='#5d7878';c.font='44px serif';c.fillText('阅读与写作',653,212);
      c.fillStyle='#957e67';c.font='21px sans-serif';c.fillText('课堂练习册',710,257);
      c.fillStyle='#ccd7c8';c.fillRect(632,285,280,2);
      c.fillStyle='#94aaa8';
      for(let row=0;row<9;row++)c.fillRect(65,190+row*19,370-(row%3)*28,4);
      bookLandscape(c,532,350,492,244);
      c.fillStyle='#d9dcd1';c.fillRect(501,0,22,h);
    });
  }
  const coverMat=mat('#ffffff',{map:coverTexture,roughness:.81});
  const printMat=mat('#faf7ef',{map:surfaces?.bookLeft||null,roughness:.94});
  const printRightMat=mat('#faf7ef',{map:surfaces?.bookRight||null,roughness:.94});
  // Terrazzo is a warm cement field with sparse irregular aggregates, not white confetti.
  const floorTexture=surfaces?.floor||texture(1024,1024,(c,w,h)=>{
    let seed=123;const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
    const pixels=c.createImageData(w,h);
    for(let i=0;i<pixels.data.length;i+=4){const v=(rand()-.5)*7;pixels.data[i]=182+v;pixels.data[i+1]=184+v;pixels.data[i+2]=176+v;pixels.data[i+3]=255;}
    c.putImageData(pixels,0,0);
    const colors=['#ddded5','#cbd0c7','#939a90','#727b73','#b8b3a2','#eeeee5'];
    for(let i=0;i<4000;i++){
      const x=rand()*w,y=rand()*h,r=(i<2200?.6+rand()*2.2:3+rand()*8),n=4+Math.floor(rand()*3),col=colors[Math.floor(rand()*colors.length)];
      c.fillStyle=col;c.beginPath();for(let j=0;j<n;j++){const a=j/n*Math.PI*2,rr=r*(.65+rand()*.35);const xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr*.75;j?c.lineTo(xx,yy):c.moveTo(xx,yy);}c.closePath();c.fill();
    }
  });
  const aggregateRepeat=surfaces ? .72 : 1;
  floorTexture.wrapS=floorTexture.wrapT=THREE.RepeatWrapping;floorTexture.repeat.set(aggregateRepeat,aggregateRepeat);
  const floorBump=surfaceHeight(floorTexture,assets,aggregateRepeat,aggregateRepeat);
  const floorMat=mat('#ffffff',{map:floorTexture,bumpMap:floorBump,bumpScale:surfaces?.00025:.004,roughness:.72});
  const grout=addTerrazzoGrout(floorMat);
  const contactTexture=texture(128,128,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,5,w/2,h/2,w/2);g.addColorStop(0,'rgba(49,54,48,.48)');g.addColorStop(.45,'rgba(49,54,48,.24)');g.addColorStop(1,'rgba(49,54,48,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});
  const contactMat=new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,depthWrite:false,opacity:.62});materials.add(contactMat);
  function contact(x,z,w=1.7,d=1.2,parent=room){const g=new THREE.PlaneGeometry(w,d);assets.add(g);const o=mesh(g,contactMat,[x,.004,z],[1,1,1],[-Math.PI/2,0,0],parent);o.castShadow=false;}

  const campus=buildReferenceCampus({room,scene,M,mat,box,rounded,cylinder,mesh,texture,assets,materials,floorMat,surfaces,artwork,bakeStatic});
  const {enclosure:teachingEnd,ceilingMaterial,curtains,setNight:setCampusNight}=campus;
  for(const root of [importedDesk?.body,importedDesk?.drawer,importedDesk?.chair]){
    root?.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat())campus.daylight.bind(m,'furniture');});
  }
  // A physical wall button, selected through the same centre ray as desks.
  const startBellModel=new THREE.Group();startBellModel.name='school-start-bell';teachingEnd.add(startBellModel);startBellModel.position.set(START_BELL_POSITION.x,0,START_BELL_POSITION.z);
  const startBellCap=mountBell(startBellModel,BELL_FACE.y,assets,materials);
  const drawBellLabel=(c,w,h)=>{
    c.clearRect(0,0,w,h);
    c.fillStyle='#252b29';c.font='152px "ZCOOLHUD242",sans-serif';c.textAlign='center';c.textBaseline='middle';c.save();c.translate(320,155);c.rotate(-.055);c.fillText('上课啦！',0,0);c.restore();
    c.strokeStyle='#252b29';c.lineWidth=17;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(418,245);c.quadraticCurveTo(295,321,48,306);c.lineTo(118,264);c.moveTo(48,306);c.lineTo(118,350);c.stroke();
  };
  const drawLectureLabel=(c,w,h)=>{
    c.clearRect(0,0,w,h);c.fillStyle=c.strokeStyle='#252b29';
    c.font='152px "ZCOOLHUD242",sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillText('上课啦！',718,308);
    c.lineWidth=16;c.lineCap='round';c.lineJoin='round';
    c.beginPath();c.moveTo(402,303);c.quadraticCurveTo(174,267,27,57);
    c.lineTo(42,146);c.moveTo(27,57);c.lineTo(119,79);c.stroke();
  };
  function labelFinish(w,draw){
    const map=texture(w,480,draw);
    document.fonts?.load('152px "ZCOOLHUD242"','上课啦！').then(()=>{
      if(alive){const c=map.image;draw(c.getContext('2d'),c.width,c.height);map.needsUpdate=true;}
    });
    return mat('#ffffff',{map,transparent:true,depthWrite:false});
  }
  const ordinaryLabel=labelFinish(640,drawBellLabel);
  let lectureLabel;
  // The arrow tip at row 306 of the 480px canvas lines up with the cap.
  const labelY=BELL_FACE.y+BELL_FACE.labelHeight*(306/480-.5);
  const bellLabelGeo=new THREE.PlaneGeometry(BELL_FACE.labelWidth,BELL_FACE.labelHeight);assets.add(bellLabelGeo);
  const labelMesh=mesh(bellLabelGeo,ordinaryLabel,[BELL_FACE.labelX,labelY,BELL_FACE.labelZ],[1,1,1],[0,Math.PI/2,0],startBellModel);
  labelMesh.name='hall-bell-lettering';labelMesh.castShadow=false;
  function setBellLettering(map){
    const label=bellLabelPlan(map);
    labelMesh.material=label===BELL_FACE?ordinaryLabel:(lectureLabel??=labelFinish(1032,drawLectureLabel));
    labelMesh.position.set(BELL_FACE.labelX,label.labelY??labelY,label.labelZ);
    labelMesh.scale.set(label.labelWidth/BELL_FACE.labelWidth,label.labelHeight/BELL_FACE.labelHeight,1);
  }
  // Honey-yellow laminate desks on grey tubular steel legs.
  function book(parent,x,y,z,color,angle=0){const b=new THREE.Group();b.position.set(x,y,z);b.rotation.y=angle;parent.add(b);rounded(color,[0,.002,0],[.35,.004,.26],.002,null,b);box(pageMat,[.004,.009,.001],[.335,.010,.249],null,b);rounded(color,[0,.016,0],[.35,.003,.26],.001,null,b);box(M.paper,[.015,.018,0],[.21,.001,.025],null,b);return b;}
  function openBook(parent,x,y,z,angle=0,standing=false){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=angle+Math.PI;parent.add(g);for(const side of [-1,1]){const pg=new THREE.Group();pg.position.x=side*.008;pg.rotation.z=side*.025;g.add(pg);rounded(M.bookBlue,[side*.155,.002,0],[.31,.004,.42],.001,null,pg);box(pageMat,[side*.155,.007,0],[.30,.006,.40],null,pg);const face=new THREE.PlaneGeometry(.29,.39);assets.add(face);mesh(face,side<0?printMat:printRightMat,[side*.155,.011,0],[1,1,1],[-Math.PI/2,0,0],pg);}return g;}
  const updatePageContact=createPageContact(printMat,printRightMat);
  for(const sheet of [pageMat,coverMat,printMat,printRightMat])surfaceDetail(sheet,'paper',.94);
  const deskBooks=new Map(),deskPens=new Map(),drawerRecords=new Map();
  const coveredSeats=new Set(COVERED_SEATS);
  const uprightPageGeometry=new THREE.PlaneGeometry(TEXTBOOK.leafWidth-.012,TEXTBOOK.leafHeight-.014);assets.add(uprightPageGeometry);
  const paperEdges=mat('#e4d8be',{roughness:.92});
  paperEdges.name='textbook-page-block';
  paperEdges.onBeforeCompile=shader=>{
    shader.vertexShader='varying float sheetDepth;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsheetDepth=position.z*cos(.14)+abs(position.x)*sin(.14);');
    shader.fragmentShader='varying float sheetDepth;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float sheets=sheetDepth*460.0;
      float visibility=1.0-smoothstep(.10,.48,fwidth(sheets));
      float binding=1.0-smoothstep(.0,.009,abs(sheetDepth));
      diffuseColor.rgb*=1.-.20*visibility*(.5+.5*cos(sheets*6.283185))-.14*binding;`);
  };
  const binding=mat('#a3463c',{roughness:.84});
  const coverLeaves=[0,1].map(half=>{
    const leaf=new THREE.PlaneGeometry(TEXTBOOK.leafWidth+.002,TEXTBOOK.leafHeight+.002),uv=leaf.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,(uv.getX(i)+half)*.5);
    assets.add(leaf);return leaf;
  });
  function uprightBook(parent){
    const {leafWidth:w,leafHeight:h,leafYaw}=TEXTBOOK;
    const book=new THREE.Group();book.position.set(0,.88,.12);parent.add(book);
    for(const side of [-1,1]){
      const leaf=new THREE.Group();leaf.rotation.y=side*leafYaw;book.add(leaf);
      rounded(paperEdges,[side*w/2,h/2,0],[w,h,.018],.0015,null,leaf);
      rounded(binding,[side*(w+.002)/2,(h+.002)/2,.010],[w+.002,h+.002,.002],.0008,null,leaf);
      mesh(uprightPageGeometry,side>0?printMat:printRightMat,[side*w/2,h/2,-BOOK_PAPER_FACE],[1,1,1],[0,Math.PI,0],leaf);
      mesh(coverLeaves[side<0?0:1],coverMat,[side*w/2,(h+.002)/2,BOOK_COVER_FACE],[1,1,1],null,leaf);
    }
    return book;
  }
  function pen(parent){const g=placeDeskPen(createDeskItem('pen'));parent.add(g);g.traverse(o=>{if(o.isMesh)o.userData.animated=true;});return g;}
  const deskTray=mat('#d2d6cc',{metalness:.12,roughness:.52}),drawerFront=mat('#e6e7d9',{metalness:.06,roughness:.48});
  surfaceDetail(deskTray,'enamel');surfaceDetail(drawerFront,'enamel');
  surfaceDetail(M.wood,'oak',.57);surfaceDetail(M.steel,'steel');
  // Clone and tune the imported material once; every desk keeps its UV atlas and batching.
  if(importedDesk&&!importedDesk.source?.startsWith('tripo')){const woodMaterials=new Map();importedDesk.body.traverse(o=>{
    if(!o.isMesh||!/wood|top|table/i.test(o.material?.name||''))return;
    const original=o.material;let laminate=woodMaterials.get(original);
    if(!laminate){laminate=original.clone();laminate.color.setRGB(3.85,2.55,.86);laminate.roughness=.34;laminate.normalScale?.set(.45,.45);woodMaterials.set(original,laminate);materials.add(laminate);}
    o.material=laminate;
  });}
  const deskTemplate=importedDesk?new THREE.Group():null;
  if(deskTemplate){
    deskTemplate.add(importedDesk.body.clone(true));contact(0,0,1.55,1.4,deskTemplate);bakeStatic(deskTemplate);
  }
  function desk(x,z,seed=0,rot=0,hero=false,parent=room){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;parent.add(g);
    if(deskTemplate){g.add(deskTemplate.clone(true));}else{
    contact(0,0,1.55,1.4,g);
    rounded(M.edge,[0,.842,0],[1.19,.038,.78],.012,null,g);rounded(M.wood,[0,.866,0],[1.20,.010,.79],.003,null,g);
    // Tubular side frames bend around the lower stretchers and upper desk rail.
    for(const a of [-.49,.49]){pipe(M.steel,[[a,.035,-.29],[a,.12,-.29],[a,.74,-.27],[a,.817,-.23],[a,.817,.23],[a,.74,.27],[a,.12,.29],[a,.035,.29]],.025,g);pipe(M.steel,[[a,.24,-.28],[a,.22,-.19],[a,.22,.19],[a,.24,.28]],.019,g);for(const b of [-.29,.29])rounded(M.dark,[a,.035,b],[.067,.055,.073],.008,null,g);}
    pipe(M.steel,[[-.49,.27,-.27],[-.42,.24,-.27],[.42,.24,-.27],[.49,.27,-.27]],.018,g);
    }
    // The official desk is a sliding metal drawer, with a closed cream front.
    const drawer=new THREE.Group();drawer.position.set(x,0,z);drawer.rotation.y=rot;dynamic.add(drawer);
    if(importedDesk)drawer.add(importedDesk.drawer.clone(true));else{
    rounded(deskTray,[0,.644,-.08],[.96,.012,.65],.003,null,drawer);
    for(const side of [-1,1])rounded(deskTray,[side*.474,.733,-.08],[.012,.174,.65],.003,null,drawer);
    rounded(deskTray,[0,.733,.239],[.96,.174,.012],.003,null,drawer);
    rounded(drawerFront,[0,.733,-.405],[.99,.18,.024],.006,null,drawer);
    pipe(M.black,[[-.13,.756,-.427],[-.13,.714,-.453],[.13,.714,-.453],[.13,.756,-.427]],.012,drawer);
    }
    drawerRecords.set(seed,{group:drawer,x,z,yaw:rot,open:0,
      drawerBlockers:[g],stockBlockers:[drawer,g]});
    if(!importedDesk)for(const a of [-.47,.47])for(const b of [-.23,.23]){box(M.steel,[a,.814,b],[.09,.026,.10],null,g);cylinder(M.dark,[a,.832,b],[.009,.012,.009],null,g);}

    // Exactly one foldable book and one pen on every student desktop.
    const cover=uprightBook(dynamic);cover.name='desk-book-'+seed;cover.position.set(x,.88,z-TEXTBOOK.deskInset);cover.rotation.set(bookAngle(Number(coveredSeats.has(seed))),rot,0,'YXZ');deskBooks.set(seed,cover);
    const writingPen=pen(g);writingPen.name='desk-pen-'+seed;deskPens.set(seed,writingPen);
    return g;
  }
  const schoolChair=importedDesk?.chair??makeSchoolChair(M.wood,M.steel,M.dark);
  if(!importedDesk?.chair)schoolChair.traverse(o=>{if(o.isMesh){assets.add(o.geometry);o.castShadow=o.receiveShadow=true;}});
  // The lacquered dining chairs share the stationary school chair batches.
  // Start from the maple finish on every floor change to prevent tint drift.
  const maple=schoolChair.getObjectByName('school-plywood-seat')?.material;
  const mapleTone=maple?.color.clone(),diningLacquer=new THREE.Color('#f49567');
  const chairTemplate=schoolChair.clone(true);
  contact(0,0,.80,.9,chairTemplate);bakeStatic(chairTemplate);
  function chair(x,z,rot=0,parent=room){
    const g=chairTemplate.clone(true);g.position.set(x,0,z);g.rotation.y=rot;parent.add(g);
    return g;
  }
  // Every playable seat uses the exact collision-layout coordinates.
  const seatFurniture=new Map(),furnitureRows=new Map(),chairTargets=new Map();
  let currentSeats=SEATS,layoutSignature='',renderLayout=createLayoutContext(currentSeats);
  const furnitureSeats=Array.from({length:MAX_CAMPUS_SEATS},(_,id)=>SEATS[id]||{...SEATS[0],id});
  for(const seat of furnitureSeats){
    const group=new THREE.Group();group.name='seat-furniture-'+seat.id;scene.add(group);furnitureRows.set(seat.id,group);
    const body=desk(0,0,seat.id,0,false,group),seatChair=chair(0,-deskReach(seat),0,group);seatFurniture.set(seat.id,{group,body,chair:seatChair});chairTargets.set(seat.id,seatChair);
  }
  const fans=[];
  const lampMat=mat('#fffdf2',{emissive:'#fff9e8',emissiveIntensity:.85});
  const fixtureMetal=mat('#829391',{metalness:.26,roughness:.43}),fixtureInside=mat('#d6d9d2',{metalness:.12,roughness:.46});
  // Keep all six fittings in a single batch per finish. The rods share a
  // ceiling pivot so only their length changes in the taller day room.
  const tubeBank=new THREE.Group(),hangers=new THREE.Group();
  const socketY=4.52,rodLength=socketY-(campus.classroomLamps[0].y+.07);
  hangers.position.y=socketY;
  for(const {x,y,z,halfLength} of campus.classroomLamps){
    const fitting=new THREE.Group();fitting.name='longitudinal-fluorescent';fitting.position.set(x,0,z);tubeBank.add(fitting);
    for(const dz of [-.63,.63]){
      cylinder(fixtureMetal,[x,-rodLength/2,z+dz],[.007,rodLength,.007],null,hangers);
      box(fixtureInside,[x,4.505,z+dz],[.075,.018,.095],null,campus.ceilingRig);
    }
    rounded(fixtureMetal,[0,y+.059,0],[.255,.068,1.65],.011,null,fitting);
    for(const dx of [-.119,.119])box(fixtureInside,[dx,y+.024,0],[.016,.049,1.62],null,fitting);
    box(fixtureInside,[0,y+.025,0],[.23,.012,1.57],null,fitting);
    for(const dx of [-.057,.057])cylinder(lampMat,[dx,y,0],[.014,halfLength*2,.014],[Math.PI/2,0,0],fitting);
  }
  const intake=mat('#767c79',{roughness:.76}),slat=mat('#c0c3bc',{roughness:.68});
  for(const z of [-4.15,2.02])for(const x of [-1.45,1.45]){
    const cassette=new THREE.Group();cassette.name='recessed-ceiling-cassette';cassette.position.set(x,4.51,z);campus.ceilingRig.add(cassette);
    rounded(fixtureInside,[0,-.016,0],[1.11,.048,1.11],.024,null,cassette);
    box(intake,[0,-.043,0],[.94,.011,.94],null,cassette);
    for(const side of [-1,1]){
      box(fixtureInside,[side*.427,-.058,0],[.052,.028,.88],null,cassette);
      box(fixtureInside,[0,-.058,side*.427],[.82,.028,.052],null,cassette);
    }
    box(slat,[0,-.056,0],[.655,.025,.655],null,cassette);
    for(let i=0;i<12;i++)box(fixtureInside,[0,-.073,(i-5.5)*.051],[.64,.013,.024],null,cassette);
  }
  // Near pupils are articulated. Shared instanced poses keep all thirty seats responsive.
  const contacts=createSurfaceContacts(furnitureSeats.length,detentionForMap('dorm').length);dynamic.add(contacts.mesh);
  const handShadows=createDeskHandShadows(furnitureSeats.length);dynamic.add(handShadows.mesh);
  const pupilRecords=furnitureSeats.map(seat=>{
    const group=new VisibleGroup();group.name='student-seat-'+seat.id;group.position.set(seat.x,0,seat.z);dynamic.add(group);
    const variant=seat.id===PLAYER_SEAT?'boy':STUDENT_VARIANTS[seat.id%STUDENT_VARIANTS.length];
    return{seat,group,variant,glasses:variant==='glasses',seed:seat.id===PLAYER_SEAT?4:3+(seat.id*7+Math.floor(seat.id/6))%6,menuMood:seat.id===27?'snack':seat.id===26?'chat':coveredSeats.has(seat.id)?'reading':'writing',actors:new Map(),actor:null,lastUpdate:-Infinity,lastMood:'',caught:false};
  });
  function rememberActor(actor){actor.group.traverse(o=>{if(o.geometry)assets.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});return actor;}
  const playerNames=createPlayerNames(scene),rims=studentRims(scene);
  const placeSleeper=createSleeperPlacement();
  function actorFor(record,standing){
    const key=['teacher','doubao'].includes(record.previewRole)?record.previewRole:record.variant;let actor=record.actors.get(key);
    if(!actor){actor=rememberActor(['teacher','doubao'].includes(key)?teacherLobbyActor(teacher.createClone()):importedStudents.createStudent({variant:record.variant,glasses:record.glasses,seated:!standing,seed:record.seed,passengerSeed:record.seat.id}));
      if(key==='doubao'){const update=actor.update,skin=attachTeacherAppearance(actor.group);actor.update=(...args)=>{update(...args);skin({teacher:{appearance:'doubao'}});};}
      actor.group.visible=false;actor.group.traverse(o=>{if(o.isMesh){if(o.isSkinnedMesh)o.castShadow=true;o.receiveShadow=!o.userData.characterSurface;}});record.group.add(actor.group);record.actors.set(key,actor);}
    const night=Boolean(gameplay)&&isNightFloor(),daylight=Boolean(gameplay)&&!night,lighting=night?'night':daylight?'window':'base';
    if(key==='teacher')setWorkshopTeacher(actor,Boolean(gameplay?.workshop));
    setWorkshopUniform(actor,Boolean(gameplay?.workshop));
    setWorkshopHead(actor,Boolean(gameplay?.workshop));
    if(actor.characterLighting!==lighting){
      setCharacterNight(actor.group,night,daylight);
      if(daylight||night)campus.fluorescents.bind(actor.group);
      actor.characterLighting=lighting;
    }
    return actor;
  }
  function materialParts(object){
    const geometry=object.geometry.index?object.geometry.toNonIndexed():object.geometry.clone();
    if(!Array.isArray(object.material))return[{material:object.material,geometry}];
    const groups=geometry.groups.length?geometry.groups:[{start:0,count:geometry.attributes.position.count,materialIndex:0}],parts=[];
    for(const group of groups){const material=object.material[group.materialIndex];if(!material)continue;const part=new THREE.BufferGeometry();
      for(const [name,attribute]of Object.entries(geometry.attributes)){const array=new Float32Array(group.count*attribute.itemSize);for(let i=0;i<group.count;i++)for(let c=0;c<attribute.itemSize;c++)array[i*attribute.itemSize+c]=attribute[['getX','getY','getZ','getW'][c]](group.start+i);part.setAttribute(name,new THREE.BufferAttribute(array,attribute.itemSize));}
      parts.push({material,geometry:part});
    }
    geometry.dispose();return parts;
  }
  function mergeParts(parts){
    const count=parts.reduce((n,g)=>n+g.attributes.position.count,0),geometry=new THREE.BufferGeometry();
    for(const name of ['position','normal','uv','color']){
      const size=name==='uv'?2:name==='color'?Math.max(3,...parts.map(p=>p.attributes.color?.itemSize||3)):3,array=new Float32Array(count*size);if(name==='color')array.fill(1);let offset=0;
      for(const part of parts){const attribute=part.attributes[name];if(attribute){
        if(!attribute.normalized&&!attribute.isInterleavedBufferAttribute&&attribute.itemSize===size)array.set(attribute.array,offset);
        else for(let i=0;i<attribute.count;i++)for(let c=0;c<Math.min(size,attribute.itemSize);c++)array[offset+i*size+c]=attribute[['getX','getY','getZ','getW'][c]](i);
      }offset+=part.attributes.position.count*size;}
      geometry.setAttribute(name,new THREE.BufferAttribute(array,size));
    }
    if(mobileRendering){
      shareBakedVertices(geometry);
      geometry.userData.bakedSurface=true;
      geometry.computeBoundingBox();
    }
    assets.add(geometry);return geometry;
  }
  // The windows admit directional sunlight; broad fill only keeps the shaded faces readable.
  const ambient=new THREE.HemisphereLight(ROOM_LIGHTING.day.sky,ROOM_LIGHTING.day.ground,ROOM_LIGHTING.day.ambient);scene.add(ambient);
  const sun=new THREE.DirectionalLight('#fff2d7',4.2);sun.position.set(-17,7.4,7);sun.target.position.set(0,.65,-2);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-19,right:19,top:16,bottom:-16,near:1,far:65});sun.shadow.bias=-.00008;sun.shadow.normalBias=.006;sun.shadow.radius=2.1;sun.shadow.intensity=.96;
  const fill=new THREE.DirectionalLight('#f4edda',ROOM_LIGHTING.day.fill);fill.position.set(5,4,6);scene.add(fill);
  canvas.dataset.lighting='bright-interior-80';
  // No flat additive rectangles: window mullions now create real sun/shadow shapes.
  // Batch fixed props by material. Animated pupils, curtain cloth and fans stay separate.
  function bakeStatic(group){
    group.updateMatrixWorld(true);const local=new THREE.Matrix4().copy(group.matrixWorld).invert(),buckets=new Map(),originals=[];
    group.traverse(o=>{if(!o.isMesh||o.userData.animated)return;const transform=new THREE.Matrix4().multiplyMatrices(local,o.matrixWorld);for(const {material,geometry}of materialParts(o)){geometry.applyMatrix4(transform);const key=material.uuid+'_'+o.castShadow;let bucket=buckets.get(key);if(!bucket){bucket={material,cast:o.castShadow,parts:[]};buckets.set(key,bucket);}bucket.parts.push(geometry);}originals.push(o);});
    for(const object of originals)object.removeFromParent();for(const bucket of buckets.values()){const geometry=mergeParts(bucket.parts),object=new THREE.Mesh(geometry,bucket.material);object.castShadow=bucket.cast;object.receiveShadow=true;group.add(object);bucket.parts.forEach(g=>g.dispose());}
  }
  // Keep a single movable cabin when the surrounding architecture is batched.
  // Its doors and interactive buttons are already excluded from static baking.
  bakeStatic(campus.lift);
  campus.lift.traverse(o=>{if(o.isMesh)o.userData.animated=true;});
  // Preserve the physical bell's own meshes for picking and its pressed pose.
  startBellModel.traverse(o=>{if(o.isMesh)o.userData.animated=true;});
  bakeStatic(room);bakeStatic(teachingEnd);for(const facade of campus.facades||[])bakeStatic(facade);if(!deskTemplate)for(const furniture of seatFurniture.values())bakeStatic(furniture.body);
  const screenContent=createComputerScreenContent();
  const looseItems=looseItemView(scene,campus.fluorescents.bind,()=>variants.fieldPackets);
  const boardSurface=createBoardTracker(scene,campus.boardInk.material);
  const uprightGrain=postTexture();assets.add(uprightGrain);
  const variants=createRoomVariants({daylight:campus.daylight,scene,box,rounded,mat,texture,bakeStatic,batchHardware:instanceRigidProps,finishes:{...surfaces,uprightGrain,bindSky:campus.bindSky},vegetables:artwork.hotpotVegetables,boardInk:campus.boardInk.material,drawerRecords,screenContent,officeScreens:campus.officeScreens,coachFixtures:{fluorescents:campus.fluorescents,stationDoorModel:campus.doors.get('front'),roleLocker:campus.roleLocker,hallPhone:campus.hallPhone,hallLamp:campus.hallLamp,schoolBell:startBellModel,stationFloor:floorMat}});let mapVariant='classroom',mapInstalled=false;
  const collectBatches=mobileRendering?createMobileBatches(scene,sun,variants.light):null;
  for(const drawer of drawerRecords.values())bakeStatic(drawer.group);
  for(const book of deskBooks.values())bakeStatic(book);
  const rigidProps=instanceRigidProps([...drawerRecords.values()].map(d=>d.group).concat([...deskBooks.values(),...deskPens.values()], [...seatFurniture.values()].flatMap(f=>[f.body,f.chair])),scene);
  canvas.dataset.deskSurface=JSON.stringify({seats:SEATS.length,books:deskBooks.size,pens:deskPens.size,extraDesktopProps:0});
  // Add the inventory after baking: each slot reuses its three real prop models.
  const drawerItems=mobileRendering?new VisibleGroup():new THREE.Group();drawerItems.name='player-drawer-items';drawerItems.visible=false;
  // Fit the stored prop in shelf coordinates. Only the slot moves, leaving
  // the view hand and the model used by thrown items at their authored scale.
  const shelfFits=new WeakMap();
  function fitShelfItem(slot,action,space,level){
    const prop=slot.props.get(action);
    if(!prop)return;
    let fit=shelfFits.get(prop);
    if(fit?.space!==space){
      const pick=slot.pickTargets.find(t=>t.object===prop);
      prop.updateMatrix();
      const box=pick.bounds.clone().applyMatrix4(prop.matrix);
      const size=box.getSize(new THREE.Vector3()),centre=box.getCenter(new THREE.Vector3());
      const across=size.z>size.x;
      const scale=Math.min(space.maxScale??1.45,(space.width-.018)/Math.max(size.x,size.z),
        (space.depth-.008)/Math.min(size.x,size.z),(space.height-.022)/size.y);
      fit={space,scale,angle:across?Math.PI/2:0,x:-(across?centre.z:centre.x)*scale,
        z:(across?centre.x:-centre.z)*scale,y:.002-box.min.y*scale};
      shelfFits.set(prop,fit);
    }
    slot.group.scale.setScalar(fit.scale);
    slot.group.rotation.y=fit.angle;
    slot.group.position.set(level.x+fit.x,level.y+fit.y,level.z+fit.z);
  }
  const drawerSlotProps=Array.from({length:3},(_,index)=>{
    const slot=new THREE.Group();slot.name='drawer-slot-'+index;slot.position.set((index-1)*.28,.680,-.16);drawerItems.add(slot);
    function mountItem(action){
      const prop=createDeskItem(action);prop.userData.deskAction=action;prop.rotation.set(['burger','lunch','hotpotPlate','hotpotBite'].includes(action)?0:-Math.PI/2,0,(index===1?.04:index===0?-.07:.08)+(isSupply(action)||prop.userData.propAsset&&!['burger','lunch','hotpotPlate','hotpotBite'].includes(action)?Math.PI:0));if(['gum','chips','noodles'].includes(action))prop.rotation.x=Math.PI/2;restDeskItem(prop,(importedDesk?.drawerFloor??.65)-slot.position.y);prop.visible=false;slot.add(prop);
      prop.traverse(o=>{if(o.geometry)assets.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});
      return prop;
    }
    const props=new Map(DESK_ITEM_KINDS.filter(action=>!isSupply(action)).map(action=>[action,mountItem(action)]));
    return{group:slot,props,mountItem,index,pickTargets:[...props.values()].map(prop=>createDrawerPickTarget(prop,index))};
  });
  drawerRecords.get(PLAYER_SEAT).group.add(drawerItems);
  let drawerItemSignature='',raisedSlot=null,transferSlot=null,drawerFocus=0;
  bakeStatic(teachingEnd);
  bakeStatic(campus.corridorSkin);bakeStatic(campus.indoorEnclosure);bakeStatic(campus.ceilingRig);bakeStatic(campus.upperWalls);campus.attachUpperArchitecture();
  bakeStatic(tubeBank);bakeStatic(hangers);campus.ceilingRig.add(tubeBank,hangers);
  // Light from the seated side illuminates faces and chalk without washing the floor.
  const teachingFill=new THREE.DirectionalLight('#e7eff3',ROOM_LIGHTING.day.teaching);
  teachingFill.position.set(0,3.0,-3.0);teachingFill.target.position.set(0,2.25,5.3);
  teachingEnd.add(teachingFill,teachingFill.target);
  const teacherRoot=mobileRendering?new VisibleGroup():new THREE.Group(),teacherHand=new THREE.Group();
  teacherRoot.position.set(BOARD.x,0,BOARD.z);teacherRoot.visible=false;dynamic.add(teacherRoot);
  let teacher=null,teacherPending=null,updateDoubao=null;
  function attachTeacherAppearance(group,alignAppearance){
    return mountDoubao(group,body=>{
      if(!alive)return;
      rememberActor({group:body});
      const night=Boolean(gameplay)&&isNightFloor(),day=Boolean(gameplay)&&!night;
      setCharacterNight(body,night,day);
      if(day||night)campus.fluorescents.bind(body);
    },alignAppearance);
  }
  function installTeacher(actor){
    teacher=rememberActor(actor);teacherRoot.add(teacher.group);
    teacher.getHand('right').add(teacherHand);
    teacher.group.userData.teacherAppearance='male';
    if(TEACHER_APPEARANCES.includes('doubao'))updateDoubao=attachTeacherAppearance(teacher.group,teacher.alignAppearance);
    canvas.dataset.teacherAsset=teacher.group.userData.asset||'teacher-v2';
  }
  function prepareTeacher(){
    if(teacher)return Promise.resolve(teacher);
    teacherPending??=loadTeacherModel().then(actor=>{
      if(alive){
        installTeacher(actor);setWorkshopTeacher(actor,!!gameplay?.workshop);const day=Boolean(gameplay)&&!isNightFloor();
        setCharacterNight(actor.group,Boolean(gameplay)&&isNightFloor(),day);
        if(gameplay)campus.fluorescents.bind(actor.group);
      }
      else actor.dispose?.();
      return actor;
    }).finally(()=>{teacherPending=null;});
    return teacherPending;
  }
  if(teacherAsset.value)installTeacher(teacherAsset.value);
  let rolePortraits=null;
  function getRolePreviews(){
    if(!teacher||!importedStudents.has('boy'))return Promise.all([prepareTeacher(),importedStudents.prepare('boy')]).then(()=>alive?getRolePreviews():null);
    if(!rolePortraits){
      const student=rememberActor(importedStudents.createStudent({variant:'boy',seated:false,seed:4}));student.setMood('resting');student.setMotion({seated:false,speed:0,carrying:false});student.update(0,0);
      rolePortraits=createRolePortraits({student,teacher:rememberActor(teacher.createClone()),prepareDoubao:async actor=>{
        const skin=mountDoubao(actor.group,body=>{if(alive)rememberActor({group:body});});
        await skin.prepare();
        if(alive)skin({teacher:{appearance:'doubao'}});
      }});
    }
    return rolePortraits.previews(renderer);
  }
  async function getDoubaoPreviews(){
    const normal=await getRolePreviews();
    return alive&&normal?rolePortraits.doubao(renderer):null;
  }
  const studentView=createStudentViewPose();
  const hands=createDeskHands({createHand:importedStudents?.createHand,studentView});
  const gestureView=createGestureView(hands);hands.group.visible=false;scene.add(camera);
  // The teacher uses its own original skin, forearms and skeleton.
  const teacherHands=createDeskHands({createHand:importedStudents?.createTeacherHand});teacherHands.group.visible=false;
  const studentSeatHands=createSeatedHandAlignment(hands),teacherSeatHands=createSeatedHandAlignment(teacherHands);
  const firstPersonView=createFirstPersonView(renderer,camera,[hands.group,teacherHands.group],scene);
  const supplyView=createSupplyView(scene,firstPersonView.anchor);
  const itemEffects50=createItemEffects50(scene,{camera,viewAnchor:firstPersonView.anchor,floorAt:effectFloor,getActor:id=>id===-1?teacher:pupilRecords[id]?.actor});
  const sceneGrip=createPropGripLayer();let gripBook=null;
  const mapActivityView=createMapActivityView(scene);
  const schoolFinish=createSchoolMaterialFinish(renderer,[...variants.specialRoots,variants.group],campus.lift);
  const customHandAnimation=createHandAnimationRuntime({fadeDuration:0,fallbackDocument:PUBLISHED_HAND_ANIMATIONS,bodyRelativeStanding:true});
  const drawerPickup=new THREE.Vector3();
  let firstPersonMotion=null,eyeHeight=null,firstPersonDrawer=null;
  const rightPalm=teacherHands.group.getObjectByName('right-desk-hand');
  const leftPalm=teacherHands.group.getObjectByName('left-desk-hand');
  const {chalk:fpChalk,torch:fpTorch,eraser:fpEraser}=teacherGripProps({
    box,cylinder,rightPalm,leftPalm,materials:{
      ...M,torchBody:mat('#1e2326',{roughness:.81,metalness:.08}),
      torchCap:mat('#20282b',{roughness:.68,metalness:.12,emissive:'#071215'}),
      torchRing:mat('#af2024',{emissive:'#521019'})
    }
  });
  // A little bounced light on the grip in the foreground pass only.
  // Keep the source in place while switching so the shaders stay warm.
  const gripBounce=new THREE.PointLight(0xffe8d1,0,.34,2);
  leftPalm.parent.add(gripBounce);
  let torchLift=0;
  const chalkCastRotation=fpChalk.quaternion.clone();
  const updateTeacherProjectiles=teacherProjectiles(dynamic);
  const updatePointerView=createPointerView(firstPersonView.anchor);
  const carryCuff=createCarryCuff(leftPalm),writingCuff=createCarryCuff(rightPalm,true);
  let carryView=null;
  function updateTeacherTools(state,dt){
    carryView=null;
    const isTeacher=(state?.stage==='gathering'?state.lobbyRole||state.role:state?.role)==='teacher';teacherHands.group.visible=isTeacher;hands.group.visible=Boolean(state&&!state.flight&&!isTeacher&&!(state.player.onBed&&state.player.lying)&&(state.player.captivity!=='bound'||state.player.gesture));
    if(isTeacher){
      const stunned=state.player.stunLeft>0||state.player.captivity==='stunned';
      teacherHands.update(gameTime,{animationPose:customHandAnimation.sample({role:'teacher',freeLook:true,seated:state.player.seated,holding:Boolean(state.holding),drawerOpen:Boolean(state.drawer?.open),captivity:state.player.captivity,carrying:Boolean(state.teacher.writing)||(!!state.workshop&&state.throwAge>=0&&state.throwAge<.58),caught:stunned,computer:state.player.computerActive,movement:firstPersonMotion?.amount||0,walkPhase:firstPersonMotion?.phase,crawlBlend:0},gameTime),drawer:firstPersonDrawer,eyeHeight:firstPersonEyeHeight(state.player,'teacher'),seated:Boolean(state.player.seated),carrying:false,freeLook:true,office:Boolean(state.player.officeChair),computer:Boolean(state.player.computerActive),typing:Boolean(state.player.computerActive),movement:firstPersonMotion?.amount||0,walkPhase:firstPersonMotion?.phase||0,crawlBlend:firstPersonMotion?.crawlBlend||0});
      const carrying=state.teacher.carriedId!=null;
      const writing=!stunned&&!carrying&&Boolean(state.teacher.writing);
      const age=state.throwAge,throwing=!writing&&!carrying&&state.teacher.variant!=='doubao'&&!stunned&&age>=0&&age<.58,wind=throwing?THREE.MathUtils.smoothstep(age,0,.11):0,release=throwing?THREE.MathUtils.smoothstep(age,.11,.20):0,recover=throwing?THREE.MathUtils.smoothstep(age,.25,.58):0;
      const extension=release*(1-recover);
      const grip=teacherHands.getHand('right');
      const cast=applyTeacherThrow(state,grip);
      if(!cast&&(throwing||writing)){
        const reach=throwing?extension:0;
        rightPalm.rotation.set(-.65-.28*wind*(1-release)+.92*reach,.1-.23*reach,.11-.36*reach);
        grip.setCurl(.80-.67*reach);
        grip.opposeThumb(.80-.58*reach);
        if(writing&&teacher)grip.matchPalmFrame?.(teacher.getHand('right'));
        else rightPalm.position.set(.22-.07*reach,-.24+.08*wind*(1-recover),-.51-.22*reach);
      }
      const female=state.teacher.variant==='doubao',attackAge=state.teacher.attackAge??Infinity;
      const wielding=female&&!stunned&&!writing&&state.teacher.carriedId==null;
      const hasPointer=updatePointerView(wielding,state.teacher,firstPersonMotion,camera.aspect,dt,!['night','dorm'].includes(mapKind(state.map)));
      rightPalm.visible=!hasPointer;
      leftPalm.visible=(!hasPointer&&(!writing||Boolean(state.workshop)))||['night','dorm'].includes(mapKind(state.map));
      fpEraser.visible=cast?cast.held&&cast.kind==='eraser':!female&&!stunned&&!writing&&!carrying&&state.teacher.attackKind==='eraser'&&attackAge<.16;
      if(fpEraser.visible&&!gripTeacherTool(teacherHands,'eraser',fpEraser)){grip.setCurl(.75);fpEraser.position.copy(grip.indexTip());}
      if(stunned){rightPalm.position.set(.22,-.40,-.48);rightPalm.rotation.set(-.25,.12,.1);grip.setCurl(.25);grip.opposeThumb(.3);}

      fpTorch.visible=!stunned&&state.teacher.carriedId==null&&['night','dorm'].includes(mapKind(state.map));
      if(!fpTorch.visible)teacherHands.getHand('left').setTorchWrap?.(false);
      torchLift=fpTorch.visible?THREE.MathUtils.clamp(torchLift+(variants.light.visible?1:-1)*dt/.19,0,1):0;
      gripBounce.visible=fpTorch.visible;
      gripBounce.intensity=variants.light.visible ? .054*torchLift : 0;
      if(fpTorch.visible){
        if(gripTeacherTool(teacherHands,'torch',fpTorch)){
          fpTorch.children[2].material=variants.light.visible?M.paper:M.dark;
          aimHandTorch(fpTorch,variants.light,THREE.MathUtils.smoothstep(torchLift,0,1),camera.aspect,state.player.pitch);
          // Keep the soft fill with the grip as it tilts. A fixed world
          // offset leaves the thumb and wrist black when looking down.
          gripBounce.position.set(-.012,-.115,-.136).divideScalar(leftPalm.scale.x)
            .applyQuaternion(fpTorch.quaternion).add(fpTorch.position)
            .multiply(leftPalm.scale).applyQuaternion(leftPalm.quaternion).add(leftPalm.position);
        }
        else{
          const l=teacherHands.getHand('left');
          l.setCurl(.8);l.opposeThumb(.8);
          fpTorch.position.copy(l.indexTip()).add(new THREE.Vector3(0,-.01,0));fpTorch.rotation.x=-.5;
        }
      }
      fpChalk.visible=cast?cast.held&&cast.kind==='chalk':!stunned&&state.teacher.carriedId==null&&(writing||throwing&&age<.20);
      if(fpChalk.visible){
        if(!gripTeacherTool(teacherHands,'chalk',fpChalk)){
          fpChalk.quaternion.copy(chalkCastRotation);
          seatChalkInHand(fpChalk,grip);
        }
        teacherHands.applyItemGrip('chalk','right',fpChalk);
        if(writing&&teacher?.chalk?.visible)alignChalkInView(rightPalm,fpChalk,teacher.chalk,camera,
          state.workshop?null:boardSurface(mapVariant),state.teacher.writeProgress);
      }
      if(fpEraser.visible)teacherHands.applyItemGrip('eraser','right',fpEraser);
      if(fpTorch.visible)teacherHands.applyItemGrip('torch','left',fpTorch);
      if(!stunned&&state.teacher.carriedId!=null){
        const grip=teacherHands.getHand('left');
        const record=pupilRecords[state.teacher.carriedId],neck=record?.actor?.bones?.Neck;
        if(neck&&grip.matchPalmFrame&&teacher?.bones?.LeftHand){
          const ordinary=!state.workshop;
          grip.setCurl(ordinary?.77:.81);
          grip.setFingerCurl('Index',ordinary?.51:.65);
          grip.setFingerCurl('Pinky',ordinary?.86:.88);
          grip.opposeThumb(ordinary?.33:.73);
          grip.matchPalmFrame(teacher.getHand('left'));
          carryView=frameCarry(record,leftPalm,teacher.getHand('left'),camera,state.teacher.yaw,ordinary);
        }else if(neck){
          const contact=collarPoint(neck,record.group.rotation.y);
          leftPalm.parent.updateWorldMatrix(true,false);leftPalm.position.copy(leftPalm.parent.worldToLocal(contact));
          leftPalm.rotation.set(-.65,0,.15);grip.setCurl(.70);grip.opposeThumb(.70);
          leftPalm.position.sub(grip.indexTip().multiplyScalar(leftPalm.scale.x).applyQuaternion(leftPalm.quaternion).multiplyScalar(.55));
        }
      }
    }
    carryCuff.set(Boolean(carryView));
    writingCuff.set(Boolean(isTeacher&&state.workshop&&state.teacher.writing&&fpChalk.visible));
    if(!isTeacher)updatePointerView(false);
    updateTeacherProjectiles(state?.chalks||[]);
  }
  const examWriters=new Set();
  function setSeats(seats=currentSeats,force=false){
    if(!Array.isArray(seats)||!seats.length||seats.length>MAX_CAMPUS_SEATS)return;
    const signature=(seats[0].tierPlan||'')+'|'+(seats[0].pattern||mapVariant)+'|'+seats.map(p=>`${p.id},${p.deskX},${p.deskZ},${p.x},${p.z},${p.yaw||0}`).join('|');if(!force&&signature===layoutSignature)return;
    layoutSignature=signature;currentSeats=seats;renderLayout=createLayoutContext(seats,{map:mapVariant,officeLocked:gameplay?.officeLocked,officeDoorClosed:gameplay?.officeDoorClosed,frontDoorClosed:gameplay?.frontDoorClosed,rearDoorClosed:gameplay?.rearDoorClosed,doorMotion:gameplay?.doorMotion});
    if(mapKind(mapVariant)==='tiered'){
      campus.setLectureSurface(seats);
      for(const post of detentionForMap(mapVariant)){
        const g=postModels[post.id];
        if(g)g.position.y=floorHeight(post.x,post.z,mapVariant,0,seats);
      }
    }
    if(['classroom','night','computer','tiered','exam','cafeteria','cleanup','toilet','hotpot'].includes(mapKind(mapVariant)))campus.daylight.setSeats(seats);
    const workbooks=mapKind(mapVariant)==='classroom'||mapVariant==='tiered';
    coverMat.map=workbooks?workbookTexture():coverTexture;
    binding.color.set(workbooks?'#98bac4':'#a3463c');
    // The fluorescent volume moves with the ceiling. Use the same
    // support point as the rendered desk, in that volume's coordinates.
    const sameFloor=mapVariant===seats[0].map;
    let blockers=[];
    if(sameFloor&&mapVariant==='classroom')blockers=seats;
    if(sameFloor&&mapVariant==='tiered'){
      const offset=.875-campus.ceilingRig.position.y;
      blockers=seats.map(s=>({deskX:s.deskX,deskZ:s.deskZ,yaw:s.yaw,
        deskTop:offset+floorHeight(s.x,s.z,mapVariant,0,renderLayout)}));
    }
    campus.fluorescents.setClassroomDesks(blockers);
    const activeSeats=new Set(seats.map(seat=>seat.id));
    for(const[id,furniture]of seatFurniture)furniture.group.visible=activeSeats.has(id)&&!['toilet','dorm','playground','pool','bus'].includes(mapKind(mapVariant));
    for(const[id,drawer]of drawerRecords)drawer.group.visible=activeSeats.has(id)&&mapVariant!=='bus'&&!['computer','toilet','dorm','playground','pool'].includes(mapKind(mapVariant));
    for(const[id,book]of deskBooks)book.visible=activeSeats.has(id)&&(mapVariant!=='bus'||seats[id]?.surface==='bus-table')&&!['computer','toilet','dorm','playground','pool','exam','cleanup'].includes(mapKind(mapVariant));
    for(const record of pupilRecords)record.layoutActive=activeSeats.has(record.seat.id);
    for(const seat of seats){const furniture=seatFurniture.get(seat.id);if(!furniture)continue;const yaw=seat.yaw||0,h=floorHeight(seat.x,seat.z,mapVariant,seat.busDeck,renderLayout),sin=Math.sin(yaw),cos=Math.cos(yaw);
      const upturned=mapVariant==='cleanup',reach=deskReach(seat);
      furniture.chair.visible=mapKind(mapVariant)!=='computer';
      // Rest the pressed seat rim on the desktop. Put the hanging backrest
      // beyond the far edge so the drawer can open towards the aisle.
      furniture.chair.position.set(0,upturned ? .875+.4335 : 0,upturned ? .265 : -reach);
      furniture.chair.rotation.x=upturned?Math.PI:0;
      const shadow=furniture.chair.children.find(part=>part.material===contactMat);
      if(shadow){
        shadow.position.set(0,upturned ? .4335-.002 : .004,upturned ? .110 : 0);
        shadow.rotation.x=upturned?Math.PI:0;
        shadow.scale.set(upturned ? .89 : 1,1,upturned ? .58 : 1);
        shadow.updateMatrix();
      }
      furniture.chair.updateMatrix();
      furniture.group.position.set(seat.deskX,h,seat.deskZ);furniture.group.rotation.y=yaw;furniture.body.visible=!['computer','hotpot'].includes(mapKind(mapVariant));
      const drawer=drawerRecords.get(seat.id),scale=seat.drawerScale??1;
      drawer.group.scale.set(scale,1,scale);
      const railInset=deskDrawerInset(seat);
      Object.assign(drawer,{x:seat.deskX+sin*railInset,z:seat.deskZ+cos*railInset,yaw});
      drawer.group.position.set(drawer.x-sin*drawer.open*DESK_DRAWER_TRAVEL,h,drawer.z-cos*drawer.open*DESK_DRAWER_TRAVEL);drawer.group.rotation.y=yaw;
      // Keep the page at the same distance from the seated reader.
      // The pen and its contact shadow follow the far edge of the page.
      const inset=reach-TEXTBOOK.seatDistance;
      const book=deskBooks.get(seat.id);book.userData.floorY=h;book.position.set(seat.deskX-sin*inset,.88+h,seat.deskZ-cos*inset);book.rotation.order='YXZ';book.rotation.y=yaw;book.userData.studyReachOffset=0;setDeskBookReach(book,Boolean(book.userData.raised));
      const deskPen=deskPens.get(seat.id);
      if(seat.surface==='bus-table'){
        dynamic.add(deskPen);
        // The pen rests beyond the reader's right fist for every seat yaw.
        const side=-.403;
        deskPen.position.set(seat.x+cos*side+sin*.76,h+.888,seat.z-sin*side+cos*.76);
        deskPen.rotation.set(Math.PI/2,yaw+.17,0,'YXZ');
      }else{
        if(deskPen.parent!==furniture.body)furniture.body.add(deskPen);
        placeDeskPen(deskPen,reach);
        if(mapVariant==='exam')deskPen.position.z=.338;
      }
      if(pupilRecords[seat.id])pupilRecords[seat.id].seat=seat;
    }
    variants.setSeats(seats);collectBatches?.();schoolFinish.invalidate();canvas.dataset.seatLayout=JSON.stringify({pattern:seats[0]?.pattern||'',seats:seats.map(({id,deskX,deskZ,yaw})=>({id,deskX,deskZ,yaw}))});
  }
  function isNightFloor(){return mapVariant==='night'||mapVariant==='dorm';}
  // Picture controls operate on the rendered light. The scene, the torch
  // and surveillance feeds must always use the actual per-floor lighting.
  const dayPicture=createDayPicture();
  function setNightShadows(night){
    // Even on low, walls and bunks must block the teacher's torch.
    // Only the small 256px spot map is needed on either dark floor.
    const localOnly=night&&quality==='low';
    renderer.shadowMap.enabled=true;
    sun.castShadow=!localOnly;
    const shadow=variants.light.shadow,size=localOnly?256:512;
    if(shadow.mapSize.x!==size){
      shadow.map?.dispose();shadow.map=null;
      shadow.mapSize.set(size,size);shadow.needsUpdate=true;
    }
  }
  function setFloorLighting(playing){
    const night=playing&&isNightFloor(),active=playing&&!night;
    setNightShadows(night);
    sun.shadow.intensity=active?1:.96;
    scene.background=baseBackground;
    applyRoomLighting(night,{ambient,sun,fill,teachingFill,lampMat,ceilingMaterial,scene});
    setCampusNight(night);firstPersonView.setNight(night,active,mapVariant);
    campus.daylight.setOrdinary(active&&['classroom','computer','tiered','cleanup'].includes(mapVariant),active&&['classroom','cleanup'].includes(mapKind(mapVariant)),active&&['exam','cafeteria','hotpot'].includes(mapVariant));
    campus.setDaylight(active);
    if(active)scene.background=mapVariant==='cleanup'?campus.daylight.afternoonSky:mapVariant==='playground'?campus.daylight.fieldSky:mapVariant==='bus'?campus.daylight.coachSky:['computer','toilet'].includes(mapVariant)?campus.daylight.coolSky:campus.daylight.sky;
    if(grout)grout.moonlight.value=night&&mapVariant==='night'?1:0;
    // The daylight floor shader receives the actual feet. The cleanup
    // chair still needs its small contact on top of the writing surface.
    contactMat.visible=!active||!['classroom','tiered','cafeteria','exam','hotpot'].includes(mapVariant);
    contactMat.opacity=active?.37:.62;
    const dayProfile=active?applyDayMapLighting(mapKind(mapVariant),{ambient,sun,fill,teachingFill,ceilingMaterial}):null;
    if(active)campus.daylight.setSun(sun);
    setCharacterClassroomDay(active,sun,ambient,campus.ceilingRig.visible?campus.daylight:null,mapVariant==='bus'?BUS:null);setCharacterNight(scene,night,active);
    const drop=active&&mapVariant==='classroom'?campus.ceilingRig.position.y:0;
    tubeBank.position.y=-drop;hangers.scale.y=1+drop/rodLength;
    campus.fluorescents.activate(active,mapVariant,campus.ceilingRig.visible?campus.ceilingRig.position.y:null,drop);
    if(active||night){
      campus.fluorescents.bind(campus.enclosure);
      campus.fluorescents.bind(dynamic);
      for(const rig of [hands,teacherHands])campus.fluorescents.bind(rig.group);
    }
    if(active){
      if(campus.ceilingRig.visible){
        campus.fluorescents.bind(room);
        for(const {group} of seatFurniture.values())campus.fluorescents.bind(group);
        for(const root of [...campus.facades,variants.group,...variants.specialRoots])if(root.visible)campus.fluorescents.bind(root);
      }
    }
    if(dayProfile)scene.fog.color.set(dayProfile.fog??dryMist);
    const field=mapVariant==='playground',coach=mapVariant==='bus';
    scene.fog.near=field?37:coach?12:dayProfile?.mistStart??28;
    scene.fog.far=field?145:coach?98:dayProfile?.mistEnd??55;
    renderer.toneMappingExposure=active?(dayProfile?.exposure??1.10):1.04;
    campus.setAlcoveLight(sun,ambient,night);
    dayPicture.setNight(night);
    if(active){
      dayPicture.bind(firstPersonView.scene);
      if(quality==='low')dayPicture.bind(scene);
    }
    if(grout)grout.value=!active ? .22 : mapVariant==='classroom' ? .36 : .69;
  }
  function setMap(value){
    mapVariant=playableCampusMap(value)??'classroom';
    // Set this first: the station clones the ordinary bell on its first visit.
    setBellLettering(mapKind(mapVariant));
    variants.setMap(mapVariant);campus.setMap(mapVariant,mapVariant==='bus'?variants.bus.liftDock:undefined);teachingEnd.visible=mapVariant!=='bus'&&(Boolean(gameplay)||canvas.dataset.gameplay==='true');setSeats(currentSeats,true);stakes.visible=mapKind(mapVariant)!=='playground';const activePosts=detentionForMap(mapVariant);
    hands.setSupplyPackets(variants.fieldPackets,assets);
    postModels.forEach((model,id)=>{const p=activePosts[id];model.visible=Boolean(p);if(p){model.timber.scale.y=p.height??2.06;model.timber.position.y=model.timber.scale.y/2;model.timber.material=mapVariant==='bus'?coachPostWood:postWood;model.position.set(p.x,floorHeight(p.x,p.z,mapVariant,p.busDeck,renderLayout),p.z);model.rotation.y=p.yaw??0;}});
    if(maple){
      maple.color.copy(mapleTone);
      if(mapVariant==='hotpot')maple.color.multiply(diningLacquer);
    }
    const outdoor=['playground','bus'].includes(mapVariant);
    placeCampusSun(mapVariant,sun,mapVariant==='playground'?variants.playground.layout.track:null);
    setFloorLighting(Boolean(gameplay));
    if(!gameplay||isNightFloor())scene.fog.color.copy(dryMist);
    camera.far=outdoor?160:70;camera.updateProjectionMatrix();
    canvas.dataset.map=mapVariant;mapInstalled=true;
  }
  // Gestures come from the imported rig; its real hand anchor carries the chalk.
  const chalkGeometry=new THREE.CylinderGeometry(.012,.012,.11,8);assets.add(chalkGeometry);
  const chalkMaterial=mat('#fff7df',{emissive:'#fff5d3',emissiveIntensity:.15});

  const heldEraser=box(M.dark,[0,.03,.02],[.20,.07,.105],null,teacherHand);
  box(M.wood,[0,.57,0],[1,.26,1],null,heldEraser);heldEraser.visible=false;
  const flyingChalk=new THREE.Mesh(chalkGeometry,chalkMaterial);flyingChalk.visible=false;scene.add(flyingChalk);
  const castOrigin=new THREE.Vector3(),castTarget=new THREE.Vector3(),wristPosition=new THREE.Vector3();
  let lastFeedbackElapsed=-Infinity,activeCastTarget=null,previousCastProgress=0;
  const stakes=new THREE.Group();stakes.name='capture-posts';dynamic.add(stakes);
  const timberFinish={map:uprightGrain,roughness:.79,vertexColors:true};
  const postWood=mat('#e3eeff',timberFinish),coachPostWood=mat('#f4f4ff',timberFinish);
  const postGeo=postGeometry();assets.add(postGeo);
  const postModels=detentionForMap('dorm').map((_,id)=>{
    const p=DETENTION[id]||{id,x:0,z:0};
    const g=new THREE.Group();g.name='wooden-post-'+p.id;g.visible=id<DETENTION.length;g.position.set(p.x,floorHeight(p.x,p.z,mapVariant,p.busDeck),p.z);stakes.add(g);
    g.timber=mesh(postGeo,postWood,[0,1.03,0],[POST_RADIUS,2.06,POST_RADIUS],[0,id*2.39996,0],g);
    return g;
  });
  // The restrained pose bends both arms behind the real post; no rope meshes
  // are shown. Rescue outlines the student's current skinned silhouette.
  function clearTeacherFeedback(state=null){heldEraser.visible=false;flyingChalk.visible=false;activeCastTarget=null;previousCastProgress=0;lastFeedbackElapsed=state?.elapsed??-Infinity;}
  function updateTeacherFeedback(state,dt){
    if(!teacher)return;
    const elapsed=state.elapsed||0;if(elapsed<lastFeedbackElapsed)clearTeacherFeedback(state);lastFeedbackElapsed=elapsed;
    const students=state.students||[],t=state.teacher||{},progress=THREE.MathUtils.clamp(t.castProgress||0,0,1),target=students.find(student=>student.id===t.targetId);
    const erasing=isErasing(t);
    heldEraser.visible=erasing&&t.attackAge<.16;
    const carried=t.carriedId!==null&&t.carriedId!==undefined?pupilRecords[t.carriedId]:null,neck=carried?.actor?.bones?.Neck;
    if(neck&&t.phase!=='stunned')teacher.gripNeck?.(collarPoint(neck,carried.group.rotation.y),true);
    // Retarget only after the hand has found this frame's collar.
    updateDoubao?.(state,dt);
    if(canvas.dataset.teacherAppearance!==teacher.group.userData.teacherAppearance){
      canvas.dataset.teacherAppearance=teacher.group.userData.teacherAppearance;
      canvas.dataset.teacherAsset=canvas.dataset.teacherAppearance==='doubao'?'teacher-homeroom300':teacher.group.userData.asset;
    }
    teacher.group.updateMatrixWorld(true);
    if(teacherHand)teacherHand.getWorldPosition(wristPosition);else wristPosition.set(.27,1.75,.35).applyMatrix4(teacher.group.matrixWorld);

    if(t.variant!=='doubao'&&!erasing&&progress>.68&&target&&!target.caught){
      if(activeCastTarget!==target.id||previousCastProgress<=.68){castOrigin.copy(wristPosition);activeCastTarget=target.id;}
      const flight=THREE.MathUtils.clamp((progress-.68)/.32,0,1);castTarget.set(target.x,floorHeight(target.x,target.z,mapVariant,target.busDeck,renderLayout)+(target.seated===false?1.45:1.29),target.z);
      flyingChalk.visible=true;flyingChalk.position.lerpVectors(castOrigin,castTarget,flight);flyingChalk.position.y+=Math.sin(flight*Math.PI)*.10;flyingChalk.quaternion.setFromUnitVectors(upAxis,castTarget.clone().sub(castOrigin).normalize());
    }else{flyingChalk.visible=false;if(progress===0)activeCastTarget=null;}
    previousCastProgress=progress;
    canvas.dataset.teacherFeedback=JSON.stringify({castProgress:progress,targetId:t.targetId??null,chalking:flyingChalk.visible,carriedId:t.carriedId,bound:students.filter(s=>s.captivity==='bound').map(s=>s.id)});
  }
  // Teacher rounds randomize the five active seats, so any pupil can hold a prop.
  const friendProps=new Map(SEATS.map(({id})=>{
    const group=new THREE.Group();group.visible=false;pupilRecords[id].group.add(group);
    const phone=createDeskItem('phone');group.add(phone);
    return[id,{group,phone}];
  }));
  const smokeEffects=createSmokeEffects(renderer,{glassInView,dayPicture,mobile:mobileRendering}),thrownCanisters=[];
  const throwableTemplates=new Map(THROWABLE_ITEM_KINDS.map(kind=>[kind,createDeskItem(kind)]));
  function updateSmoke(state){
    if(!state)smokeEffects.update();
    const projectiles=state?.projectiles||[];
    while(thrownCanisters.length<projectiles.length){const model=new THREE.Group();for(const [kind,template]of throwableTemplates){const child=template.clone(true);child.userData.throwKind=kind;model.add(child);}scene.add(model);thrownCanisters.push(model);}
    for(let i=0;i<thrownCanisters.length;i++){
      const model=thrownCanisters[i],p=projectiles[i];model.visible=Boolean(p);if(!p)continue;
      const kind=p.kind||'smoke';
      for(const child of model.children)child.visible=child.userData.throwKind===kind;
      // Physics reports the sphere centre. The resting mesh lies on its side.
      const radius=throwableTemplates.get(kind)?.userData.restRadius??GROUND_ITEM_ANCHOR;
      model.scale.setScalar(p.settled?GROUND_ITEM_SCALE:1);
      model.position.set(p.x,p.y+(p.settled?radius*GROUND_ITEM_SCALE-GROUND_ITEM_ANCHOR:0),p.z);
      model.rotation.set(p.settled?Math.PI/2:p.spinX||0,0,p.spinZ||0);
    }
    canvas.dataset.smokeDebug=JSON.stringify({projectiles:projectiles.map(p=>({id:p.id,kind:p.kind||'smoke',x:p.x,y:p.y,z:p.z,age:p.age,charge:p.charge,bounces:p.bounces,settled:p.settled,restTime:p.restTime})),clouds:(state?.smokes||[]).map(s=>({x:s.x,y:s.y,z:s.z,age:s.age,radius:s.radius,density:s.density}))});
  }
  const flashMat=new THREE.MeshBasicMaterial({color:'#ffd4a1',transparent:true,opacity:0,depthWrite:false,depthTest:false,toneMapped:false});materials.add(flashMat);
  const flashGeometry=new THREE.PlaneGeometry(2,2);assets.add(flashGeometry);
  const flash=new THREE.Mesh(flashGeometry,flashMat);flash.position.z=-.1;flash.renderOrder=1000;flash.frustumCulled=false;flash.visible=false;camera.add(flash);
  let alive=true,renderActive=Boolean(active),motion=true,quality=initialQuality(null,mobileRendering),mode='classroom',tourEnabled=false,dragging=false,lastX=0,dragYaw=0,dragPitch=0;
  let viewFloor=0,viewBedId=null,bedTransition=1;
  const bedFrom=new THREE.Vector3(),bedFromRotation=new THREE.Quaternion(),bedHandEuler=new THREE.Euler();
  let gameplay=null,gameTime=0,entryTime=0,feedbackTime=0,feedbackKind='',lastTeacherPhase='board',teacherWorldSample=null,teacherWorldHeading=null,teacherWorldSpeed=0;
  const pointer=new THREE.Vector2(),smoothPointer=new THREE.Vector2(),neutralPointer=new THREE.Vector2();
  const basePosition=new THREE.Vector3(.30,2.70,6.65),look=new THREE.Vector3(-2.05,.93,1.60);
  const playerPosition=new THREE.Vector3(SEATS[PLAYER_SEAT].x,1.43,SEATS[PLAYER_SEAT].z),teacherTarget=new THREE.Vector3(BOARD.x,0,BOARD.z);
  const entryPosition=new THREE.Vector3(),entryQuaternion=new THREE.Quaternion(),targetQuaternion=new THREE.Quaternion(),menuOffset=new THREE.Vector3(),targetLook=new THREE.Vector3(),upAxis=new THREE.Vector3(0,1,0);
  const playerEuler=new THREE.Euler(0,Math.PI,0,'YXZ');let entryFov=40;
  camera.position.copy(basePosition);camera.lookAt(look);
  const menuFov=()=>camera.aspect<.9?52:48;
  const viewRole=()=>gameplay?.stage==='gathering'?gameplay.lobbyRole||gameplay.role:gameplay?.role;
  const gameFov=()=>{
    const depth=mapVariant==='classroom'&&gameplay?.player?CLASSROOM.maxX-gameplay.player.x:0;
    const base=gameplayFov(viewRole(),camera.aspect,depth);
    if(mapVariant==='bus'&&camera.aspect>=.9)return base+6;
    // Keep one student lens for both postures. Teachers need the full
    // aisle in frame when looking toward the back wall from the lectern.
    return base-(mapKind(mapVariant)==='classroom'&&viewRole()==='student'&&camera.aspect>=.9?6:0);
  };
  const monitorDirection=new THREE.Vector3(),monitorScale=new THREE.Vector3();
  let computerZoom=0;
  function monitorFrame(id){
    const screen=variants.screens.get(id);
    if(!screen||!isObjectVisible(screen))return null;
    screen.getWorldPosition(monitorDirection).sub(camera.position);
    const {width,height}=screen.geometry.parameters;
    screen.getWorldScale(monitorScale);
    const extent=Math.max(height*monitorScale.y/.73,width*monitorScale.x/(camera.aspect*.76));
    return {yaw:Math.atan2(monitorDirection.x,monitorDirection.z),
      pitch:Math.atan2(-monitorDirection.y,Math.hypot(monitorDirection.x,monitorDirection.z)),
      fov:THREE.MathUtils.radToDeg(2*Math.atan2(extent/2,monitorDirection.length()))};
  }
  function resize(){const rect=canvas.getBoundingClientRect();const w=Math.max(1,rect.width),h=Math.max(1,rect.height);renderer.setPixelRatio(renderPixelRatio({width:w,height:h,dpr:devicePixelRatio,quality,mobile:mobileRendering,scale:renderBudget.scale}));renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=gameplay?THREE.MathUtils.lerp(entryFov,gameFov(),THREE.MathUtils.smoothstep(entryTime/.7,0,1)):menuFov();camera.updateProjectionMatrix();}
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  function move(e){if(gameplay){const r=canvas.getBoundingClientRect();itemPointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);pointerPresent=e.target===canvas;return;}const r=canvas.getBoundingClientRect();pointer.set(THREE.MathUtils.clamp((e.clientX-r.left)/r.width-.5,-.5,.5),THREE.MathUtils.clamp((e.clientY-r.top)/r.height-.5,-.5,.5));if(dragging&&!gameplay){dragYaw+=(e.clientX-lastX)*.004;lastX=e.clientX;dragYaw=THREE.MathUtils.clamp(dragYaw,-.55,.55);}}
  function down(e){if(!tourEnabled||gameplay)return;dragging=true;lastX=e.clientX;canvas.setPointerCapture?.(e.pointerId);}
  function up(){dragging=false;}
  window.addEventListener('pointermove',move,{passive:true});canvas.addEventListener('pointerdown',down);window.addEventListener('pointerup',up);
  function heroMood(){return mode==='chase'?'hero':mode==='search'?'thinking':'snack';}
  function restorePupils(){for(const record of pupilRecords){record.group.position.set(record.seat.x,0,record.seat.z);record.group.rotation.y=record.seat.yaw||0;record.group.visible=true;record.caught=false;record.lastUpdate=-Infinity;const prop=friendProps.get(record.seat.id);if(prop)prop.group.visible=false;}}
  function setGameplay(state){
    state=activeTeacherSnapshot(state);
    if(setWorkshopTeacher(teacher,!!state?.workshop)&&state?.workshop){
      const night=isNightFloor();
      setCharacterNight(teacher.group,night,!night);
      campus.fluorescents.bind(teacher.group);
    }
    if(workshopCut&&(!state?.workshop||state.stage!=='class')){
      workshopCut.dispose();workshopCut=null;
    }
    if(!state){
      if(!gameplay)return;gameplay=null;setCharacterDormLights(0);teachingEnd.visible=false;teacherRoot.visible=false;hands.group.visible=false;flash.visible=false;flashMat.opacity=0;feedbackTime=0;teacherWorldSample=null;teacherWorldSpeed=0;drawerItems.visible=false;raisedSlot=null;drawerFocus=0;drawerItemSignature='';
      setFloorLighting(false);staminaVision.reset();chalkPowder.clear();supplyView.update(null,0);surveillanceView.update(null);updateSmoke(null);workshopFX?.update(null);patrolFX?.update(null);bubbleEffects.update(null);itemEffects50.update(null);updateTeacherTools(null,0);clearTeacherFeedback();
      setSeats(SEATS,true);restorePupils();camera.fov=menuFov();camera.updateProjectionMatrix();canvas.style.cursor=tourEnabled?'grab':'';canvas.dataset.gameplay='false';canvas.dataset.itemReady='false';return;
    }
    if(!gameplay){
      studentView.clearSeat();
      viewFloor=actorFloorHeight(state.player,state.map,state.teacher)-(state.player.jumpHeight||0);
      computerZoom=0;aimedComputer=null;screenContent.setHover(null,null);
      viewBedId=state.player.onBed?state.player.bedId:null;bedTransition=1;
      entryPosition.copy(camera.position);entryQuaternion.copy(camera.quaternion);entryFov=snapEntry?gameFov():camera.fov;entryTime=snapEntry?.7:0;gameTime=0;feedbackTime=0;teacherWorldSample=null;teacherWorldSpeed=0;firstPersonMotion=null;eyeHeight=null;drawerFocus=0;raisedSlot=null;transferSlot=null;drawerItemSignature='';
      pointer.set(0,0);dragging=false;teacherRoot.position.set(BOARD.x,0,BOARD.z);teacherRoot.rotation.y=0;lastTeacherPhase='board';
      teachingEnd.visible=mapKind(state.map)!=='bus';teacherRoot.visible=true;hands.group.visible=true;canvas.style.cursor='';canvas.dataset.gameplay='true';
      for(const record of pupilRecords){record.lastUpdate=-Infinity;record.worldMotion=null;record.worldHeading=null;}clearTeacherFeedback(state);
    }
    setSeats(state.seats||currentSeats);if(!mapInstalled||mapKind(state.map)!==mapVariant)setMap(state.map);if(['toilet','dorm','bus'].includes(mapVariant)||mapVariant==='playground'&&state.posts?.length!==renderLayout.fieldPostCount)updateSpecialFurnitureCollisions(renderLayout,state);updateLayoutDoors(renderLayout,{busDeparted:state.busDeparted,officeLocked:state.officeLocked,officeDoorClosed:state.officeDoorClosed,frontDoorClosed:state.frontDoorClosed,rearDoorClosed:state.rearDoorClosed,doorMotion:state.doorMotion,elevatorClosed:state.elevator?.leafClosed??state.elevator?.doorClosed});campus.setDoors(state);
    teacherRoot.visible=state.stage!=='gathering'&&state.role!=='teacher'&&state.teacher?.visible!==false;
    if(!gameplay)setFloorLighting(true);
    setCharacterDormLights(mapVariant==='dorm'?state.dormLights:0);
    gameplay=state;
  }
  const moodMap={foodWaste:'foodWaste',hotpotPlate:'hotpotPlate',hotpotBite:'hotpotBite',riding:'riding',sitting:'resting','pen-twirling':'pen',standing:'resting',walking:'resting',carried:'resting',bound:'resting',stunned:'thinking',rescuing:'resting',listening:'listening','computer-idle':'computer-idle',reading:'reading',writing:'writing',thinking:'thinking',chips:'snack',noodles:'snack',snack:'snack',drink:'drink',burger:'burger',phone:'phone',computer:'computer',smoke:'smoke',flash:'flash',ink:'ink',banana:'banana',bananaPeel:'bananaPeel',garlic:'garlic',gum:'gum',lunch:'lunch',pen:'pen',caught:'resting',resting:'resting',alert:'thinking'};
  const pupilFrustum=new THREE.Frustum(),pupilView=new THREE.Matrix4(),pupilBounds=new THREE.Sphere(new THREE.Vector3(),1.15);
  const fieldShadowBounds=new THREE.Box3(),fieldShadowSlope=new THREE.Vector2();
  const seatedMusic=createSeatedMusicPose();
  // A local student is normally hidden in first person. On the track the
  // shadow should show the same alternating arms and legs as a spectator sees.
  const shadowOnly=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthFunc:THREE.NeverDepth});
  shadowOnly.allowOverride=false;materials.add(shadowOnly);
  let gestureCaster=null;
  const casterParts=[];
  function stageGestureShadow(){
    if(!gestureCaster)return;
    gestureCaster.visible=true;
    gestureCaster.traverseVisible(o=>{
      if(!o.isMesh)return;
      casterParts.push([o,o.material]);
      o.material=shadowOnly;
    });
  }
  function restoreGestureShadow(){
    if(!gestureCaster)return;
    gestureCaster.visible=false;
    for(const [o,m] of casterParts)o.material=m;
    casterParts.length=0;gestureCaster=null;
  }
  function updatePupils(state,animationTime,dt,mirror){
    let reflectedSelf=null;
    const beat=broadcastScale(broadcastBeat(state));
    handShadows.begin();contacts.begin();rims.begin();
    const daylightContacts=state&&!isNightFloor();
    const field=mapVariant==='playground';
    if(daylightContacts){
      if(field){for(const p of state.posts??[])contacts.post(p);}
      else{for(const model of postModels)if(model.visible)contacts.post(model.position);}
    }
    if(daylightContacts&&state.player?.crouched&&hands.group.visible&&firstPersonMotion?.crawlBlend===1){
      const p=state.player,floor=floorHeight(p.x,p.z,mapVariant,p.busDeck,renderLayout);
      contacts.palm(hands.getHand('left').group,floor,p.yaw,field,true);
      contacts.palm(hands.getHand('right').group,floor,p.yaw,field,true);
    }
    if(daylightContacts&&teacherRoot.visible&&teacher?.bones){
      const p=teacherRoot.position;
      contacts.actor(teacher.bones,floorHeight(p.x,p.z,mapVariant,state.teacher?.busDeck,renderLayout),teacherRoot.rotation.y,true,field);
    }
    camera.updateMatrixWorld();pupilFrustum.setFromProjectionMatrix(pupilView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const fieldShadows=mapVariant==='playground'&&renderer.shadowMap.enabled;
    if(fieldShadows){
      const height=sun.position.y-sun.target.position.y;
      fieldShadowSlope.set((sun.target.position.x-sun.position.x)/height,(sun.target.position.z-sun.position.z)/height);
    }
    const snapshots=new Map((state?.students||[]).map(s=>[s.id??s.seatId,s])),playerId=state?.player?.id??PLAYER_SEAT,playerSeat=state?.player?.seatId??null;
    const bookAmounts=new Map((state?.books||[]).map(b=>[b.id,b.amount]));
    // On the transition frame the occupant and their desk must show one pose,
    // including when an older room snapshot still has the previous book angle.
    for(const student of snapshots.values()){
      if(student.seated&&!student.officeChair&&(student.mood==='writing'||student.penWriting)){
        bookAmounts.set(student.seatId,0);
      }
    }
    for(const [id,book] of deskBooks){const a=state?(bookAmounts.get(id)??(coveredSeats.has(id)?1:0)):(coveredSeats.has(id)?1:0);book.visible=pupilRecords[id]?.layoutActive!==false&&(mapVariant!=='bus'||currentSeats[id]?.surface==='bus-table')&&!['computer','toilet','dorm','playground','pool','exam','cleanup'].includes(mapKind(mapVariant));book.rotation.x=bookAngle(a);book.position.y=(book.userData.floorY??0)+bookSpineHeight(book.rotation.x);book.userData.raised=a>.5;setDeskBookReach(book,book.userData.raised);}
    const candidates=[];let detentionIndex=0;
    for(const record of pupilRecords){
      const id=record.seat.id,snapshot=snapshots.get(id),caught=Boolean(snapshot?.caught);record.caught=caught;
      const preview=state?.stage==='gathering'?snapshot?.previewRole:null;
      if(preview==='teacher'||preview==='doubao'){
        const skin=resolveTeacherAppearance(snapshot.previewTeacherAppearance??snapshot.previewTeacherVariant??preview);
        record.previewRole=skin==='doubao'?'doubao':'teacher';
      }else record.previewRole=preview;
      const appearance=snapshot?.character||(state&&snapshot&&!snapshot.isPlayer?STUDENT_VARIANTS[id%STUDENT_VARIANTS.length]:null);
      if(STUDENT_VARIANTS.includes(appearance)&&record.variant!==appearance){record.variant=appearance;record.glasses=record.variant==='glasses';record.lastUpdate=-Infinity;record.lastMood='';}
      record.worldMotion=sampleActorMotion(record.worldMotion,snapshot,animationTime,Boolean(state&&!state.paused));
      const motionKind=captureMotionKind(snapshot);
      if(record.motionKind!==motionKind||animationTime<record.motionAt){record.motionKind=motionKind;record.motionAt=animationTime;}
      record.group.visible=record.layoutActive!==false&&!(state&&id===playerId&&!state.flight)&&snapshot?.visible!==false&&!snapshot?.invisible&&(!state||Boolean(snapshot));
      const fallback=caught?DETENTION[detentionIndex++%DETENTION.length]:record.seat;
      const carried=snapshot?.captivity==='carried'&&state?.teacher?.carriedId===id;
      record.captureLift=THREE.MathUtils.damp(record.captureLift||0,carried?CARRY_LIFT:snapshot?.captivity==='bound'?.20:0,12,dt);
      if(motionKind==='carried'||snapshot?.still||snapshot?.seated||id===playerId)record.group.scale.setScalar(1);
      else record.group.scale.set(beat.width,beat.height,beat.width);
      record.group.position.set(Number.isFinite(snapshot?.x)?snapshot.x:fallback.x,record.captureLift+actorFloorHeight(snapshot||fallback,mapVariant,state?.teacher),Number.isFinite(snapshot?.z)?snapshot.z:fallback.z);
      if(snapshot?.small){
        record.group.scale.multiplyScalar(SMALL_SCALE);
        if(snapshot.seated)record.group.position.y+=(snapshot.eyeHeight||0)*(1-SMALL_SCALE);
      }
      if(carried)placeCarriedStudent(record.group.position,state.teacher.yaw);
      record.worldHeading=sampleActorHeading(record.worldHeading,snapshot,animationTime,captureBodyYaw(snapshot,state));
      record.group.rotation.x=0;record.group.rotation.z=0;
      record.group.rotation.y=snapshot?.mapActivity?snapshot.mapActivity.bodyYaw:snapshot?record.worldHeading.yaw:caught?Math.PI:record.seat.yaw||0;
      record.bunk=snapshot?.onBed?variants.dorm.beds.get(snapshot.bedId??snapshot.seatId):null;
      if(record.bunk)placeSleeper(record,record.bunk);
      record.currentMood=snapshot?.bubble?.kind==='pink'&&snapshot.bubble.blowing?'resting':state?(snapshot?.mood||snapshot?.currentAction||(snapshot?.holding?snapshot.action:null)||'resting'):id===27?heroMood():record.menuMood;
      record.distance=record.group.position.distanceTo(camera.position);
      pupilBounds.center.copy(record.group.position);pupilBounds.center.y+=1.03;
      record.inView=record.distance<2.8||pupilFrustum.intersectsSphere(pupilBounds)||surveillanceView.intersectsSphere(pupilBounds)||Boolean(mirror?.intersectsSphere(pupilBounds));
      // A classmate outside the camera can still cast into a visible stretch of track.
      if(fieldShadows&&record.group.visible&&!record.inView){
        const {x,y,z}=record.group.position,height=2.18+(snapshot?.jumpHeight||0);
        const tipX=x+fieldShadowSlope.x*height,tipZ=z+fieldShadowSlope.y*height;
        fieldShadowBounds.min.set(Math.min(x,tipX)-.48,y-.12,Math.min(z,tipZ)-.48);
        fieldShadowBounds.max.set(Math.max(x,tipX)+.48,y+.16,Math.max(z,tipZ)+.48);
        record.inView=pupilFrustum.intersectsBox(fieldShadowBounds);
      }
      record.group.visible=record.group.visible&&record.inView&&!snapshot?.hiddenInShadow;
      // Keep a cloaked student's pose alive, without exposing the solid
      // body to targeting, name tags or shadow casting. The local body
      // can appear in a mirror, but never in its own first-person view.
      const self=state&&id===playerId&&!state.flight;
      record.rim=Boolean(snapshot?.invisible&&record.layoutActive!==false&&record.inView&&
        snapshot.visible!==false&&!snapshot.hiddenInShadow&&(!self||mirror));
      if(record.group.visible)candidates.push(record);
    }
    candidates.sort((a,b)=>a.distance-b.distance);
    const detailed=new Set(candidates.filter(r=>r.distance<4.8).slice(0,quality==='low'?4:6).map(r=>r.seat.id));
    if(!state){detailed.add(26);detailed.add(27);}
    for(const record of candidates)if(FRIEND_SEATS.includes(record.seat.id)&&!['writing','reading','resting'].includes(record.currentMood)&&record.distance<8)detailed.add(record.seat.id);
    for(const record of pupilRecords){
      const id=record.seat.id,student=snapshots.get(id),standing=record.caught||student?.seated===false||Boolean(student?.lying),near=record.group.visible&&(detailed.has(id)||importedStudents),prop=friendProps.get(id);
      // Animate the seated local rig with the observer's pose even though its body is hidden.
      const localSeat=Boolean(state&&!state.flight&&id===playerId&&viewRole()!=='teacher'&&student?.seated&&!student.onBed&&!student.caught&&student.visible!==false);
      for(const actor of record.actors.values())actor.group.visible=false;
      const held=student?.captivity==='carried'&&state?.teacher?.carriedId===id;
      const localDance=fieldShadows&&id===playerId&&student?.gesture&&student.visible!==false&&
        !student.caught&&!student.seated&&!student.invisible&&!student.hiddenInShadow&&viewRole()==='student';
      const localMirror=mirror&&id===playerId&&!state.flight&&record.layoutActive!==false&&student&&
        student.visible!==false&&!student.invisible&&!student.hiddenInShadow;
      if(localSeat||held||localDance||localMirror||record.rim)record.group.updateWorldMatrix(true,false);
      if((near||localSeat||held||localDance||localMirror||record.rim)&&(['teacher','doubao'].includes(record.previewRole)?Boolean(teacher):importedStudents.has(record.variant))){
        const actor=actorFor(record,standing),headLook=captureHeadLook(student,record.bunk?.yaw??record.group.rotation.y);
        const support=student&&!student.officeChair&&Number.isInteger(student.seatId)?currentSeats.find(seat=>seat.id===student.seatId):null;
        const restDesk=student?.officeChair?deskRestSurface(null,true):
          support?deskRestSurface(support.surface==='bus-table'?'classroom':mapKind(mapVariant)):null;
        record.actor=actor;actor.setStudyBook?.(support?.hideBook||['computer','toilet','dorm','playground','pool','exam','cleanup'].includes(mapKind(mapVariant))?null:deskBooks.get(student?.seatId??record.seat.id));actor.group.visible=true;actor.setMood(SUPPLIES[record.currentMood]?.grip||moodMap[record.currentMood]||'resting');actor.setMotion?.({gesture:student?.gesture,gestureTime:state?.sceneElapsed??animationTime,observerFood:!localSeat,classroomDesk:!localSeat&&support?.map==='classroom',restDesk,keyRow:mapVariant==='computer'&&support?variants.keyRow:null,dish:student?.heldDish,cardQuestion:student?.cardQuestion,jumpHeight:student?.jumpHeight||0,seatSurface:support?.surface,drawerOpen:student?.drawerOpen??student?.drawer?.open,onBed:Boolean(student?.onBed),lying:Boolean(student?.lying),bedLevel:record.bunk?.level,bedRise:record.bunk?.rise,mapActivity:student?.mapActivity||student?.broomPose||plungerPose(student),inkLeft:student?.inkLeft||0,faceMark:student?.faceMark,stunLeft:student?.stunLeft||0,crawling:Boolean(student?.crouched&&standing),seated:!standing,speed:record.worldMotion.speed,trackRun:mapVariant==='playground'||Boolean(state?.radio?.studentSpeedBoost),backwards:record.worldMotion.backwards,sprinting:Boolean(student?.sprinting),carrying:student?.heldAction!=='plunger'&&!(student?.bubble?.kind==='pink'&&student.bubble.blowing)&&(student?.carrying??(student?.drawer?.drawnSlot!=null)),clamping:student?.clampId!=null,clampTarget:student?.clampId!=null?pupilRecords[student.clampId]?.group:null,heldAction:student?.bubble?.blowing||student?.heldAction==='plunger'||student?.mapActivity?.kind==='plunge'?null:student?.heldAction,using:Boolean(Object.hasOwn(student||{},'eating')&&(SUPPLIES[student?.heldAction]?.food||['chips','noodles','snack','drink','burger','banana','garlic','lunch','hotpotBite'].includes(student?.heldAction||student?.action))?student.eating:student?.holding),penWriting:Boolean(student?.penWriting),penTwirling:Boolean(student?.penTwirling),lookYaw:headLook.yaw,lookPitch:headLook.pitch,restraint:record.motionKind,restraintStartedAt:record.motionAt,throwProgress:student?.progress||0,throwAge:student?.itemThrowAge??Infinity});
        if(localDance)gestureCaster=record.group;
        if(localMirror)reflectedSelf=record.group;
        const articulating=student?.gesture||student?.clampedBy!=null||['carried','bound','stunned'].includes(student?.captivity);
        // Every visible pupil animates continuously; off-camera actors are culled above.
        const interval=quality==='low'&&!articulating&&record.distance>7?1/30:0;
        if(animationTime<record.lastUpdate||animationTime-record.lastUpdate>=interval||record.lastMood!==record.currentMood){const poseDt=Number.isFinite(record.lastUpdate)&&animationTime>=record.lastUpdate?Math.min(.08,animationTime-record.lastUpdate):dt;actor.update(student?.still?0:animationTime,student?.still?0:poseDt);record.lastUpdate=animationTime;record.lastMood=record.currentMood;}
        if(student?.seated&&!localSeat&&!student.gesture&&(record.group.visible||record.rim))seatedMusic.apply(actor,beat);
        if(record.rim)rims.add(actor.group,id===playerId&&!state.flight?camera:null);
        // Drawer hands are below/in front of the desk. The local spectator
        // skeleton would leave two false contact patches on the desktop.
        const inDrawer=localSeat&&studentView.left&&studentView.right;
        if(!standing&&support&&!inDrawer&&gameplay&&!student?.invisible&&
          (support.surface==='bus-table'||['classroom','computer','tiered','exam'].includes(mapVariant))){
          const peerBook=localSeat||actor.studyBookVisible?.()?null:deskBooks.get(support.id);
          handShadows.add(actor,support,(mapVariant==='computer'?.8625:.875)+floorHeight(support.deskX,support.deskZ,mapVariant,support.busDeck,renderLayout),peerBook,localSeat);
        }
        if(daylightContacts&&!localSeat&&!held&&record.group.visible&&!student?.onBed){
          const p=record.group.position;
          contacts.actor(actor.bones,floorHeight(p.x,p.z,mapVariant,student?.busDeck,renderLayout),record.group.rotation.y,false,field,student?.crouched&&standing);
        }
        if(!localSeat&&!record.rim&&mapVariant==='exam'&&student?.readingAnswer)variants.upper.setReaderHand(student.seatId,actor.getHand?.('left'));
        if(!localSeat&&!record.rim&&actor.studyBookVisible?.()){const source=deskBooks.get(student?.seatId??record.seat.id);if(source)source.visible=false;}
      }
      record.currentSeatId=student?.seatId??record.seat.id;
      record.penSeatId=student?.penSeatId;
      if(prop){
        const phone=record.currentMood==='phone'||student?.carrying&&student.heldAction==='phone',kind='phone';
        const hand=near?record.actor?.getHand?.('left'):null,attachment=hand?.userData.attachments?.[kind];
        prop.group.visible=Boolean(record.group.visible&&!record.caught&&phone&&attachment&&(hand.userData.gripWeight??1)>.65);
        prop.phone.visible=phone;
        if(attachment){
          if(prop.group.parent!==hand)hand.add(prop.group);
          prop.group.position.fromArray(attachment.position);prop.group.rotation.fromArray(attachment.rotation);
        }
      }
    }
    playerNames.update(state,pupilRecords,camera);
    syncDeskPenVisibility(pupilRecords,deskPens,state);
    if(mapVariant==='exam'){
      examWriters.clear();
      for(const s of state.students||[])if(s.seated&&!s.officeChair)examWriters.add(s.seatId);
      if(state.player?.seated&&!state.player.officeChair)examWriters.add(state.player.seatId);
    }
    for(const [id,pen]of deskPens){
      if(mapVariant==='bus'&&currentSeats[id]?.surface!=='bus-table'||['computer','toilet','dorm','playground','pool','cleanup'].includes(mapKind(mapVariant)))pen.visible=false;
      if(mapVariant==='exam'&&examWriters.has(id))pen.visible=false;
      const book=deskBooks.get(id);
      const coachTable=mapVariant==='bus'&&currentSeats[id]?.surface==='bus-table';
      if(daylightContacts&&book&&pupilRecords[id]?.layoutActive&&(coachTable||seatFurniture.get(id)?.body.visible)){
        contacts.desk(book,pen,coachTable?pen.rotation.y+Math.PI/2:undefined);
      }
    }
    contacts.end();
    return reflectedSelf;
  }
  function drawerTemplate(slot,kind){
    if((isEnergy(kind)||isSupply(kind))&&!slot.props.has(kind)){
      const orb=slot.mountItem(kind);
      slot.props.set(kind,orb);slot.pickTargets.push(createDrawerPickTarget(orb,slot.index));
    }
    return slot.props.get(kind);
  }
  const cleanupTemplate=kind=>drawerTemplate(drawerSlotProps[1],kind);
  function advanceDrawers(state,dt){
    variants.updateDrawers(state,dt);
    const seat=state?.player?.seated&&!state.player.caught?state.player.seatId:null;
    const otherOpen=new Set((state?.students||[]).filter(s=>s.id!==state.player?.id&&s.seated&&!s.officeChair&&!s.caught&&(s.drawerOpen??s.drawer?.open)).map(s=>s.seatId));
    for(const [id,drawer] of drawerRecords){
      const cleaning=state?.cleanup?.drawers?.[id];
      const target=cleaning?.open||id===seat&&!state.player.officeChair&&state.drawer?.open||otherOpen.has(id)?1:0;
      advanceDeskDrawer(drawer,target,dt);
      if(cleaning||drawer.stockItem)syncCleanupStock(drawer,cleaning,cleanupTemplate,importedDesk?.drawerFloor??.65,dt);
      drawer.group.position.x=drawer.x-Math.sin(drawer.yaw||0)*drawer.open*DESK_DRAWER_TRAVEL;drawer.group.position.z=drawer.z-Math.cos(drawer.yaw||0)*drawer.open*DESK_DRAWER_TRAVEL;
    }
  }
  function updateDrawerItems(state,handState=null){
    const seat=state?.player?.seated&&!state.player.caught?state.player.seatId:null;
    // Track the model that is actually in the hand through its retraction, even
    // after the selected slot changes. The same object must not appear twice.
    if(state?.player?.bubble?.kind==='pink'&&state.player.bubble.blowing)raisedSlot=state.drawer?.drawnSlot;
    else if(!handState?.visible)raisedSlot=null;
    else{
      const slot=transferSlot??state?.drawer?.drawnSlot;
      if(slot!=null&&handState.active===state?.drawer?.slots[slot]?.action)raisedSlot=slot;
    }
    const cabinet=variants.cabinetFor(state?.player?.bedId??seat);
    const inventory=state?.drawer,officeSeat=Boolean(state?.player?.officeChair),computerDrawer=!officeSeat&&mapKind(mapVariant)==='computer'?variants.drawers.get(seat):null,host=officeSeat?(campus.officeDrawers.get(state?.player?.officeDeskId)||campus.officeDrawer):seat===null?null:cabinet?.foodAnchor||computerDrawer?.group||drawerRecords.get(seat)?.group;
    drawerItems.visible=Boolean(inventory&&host);
    const itemScale=mapKind(mapVariant)==='hotpot'&&!officeSeat?(host?.scale.x??1):1;
    for(const slot of drawerSlotProps){slot.group.scale.set(1,itemScale,1);slot.group.rotation.y=0;}
    if(host&&drawerItems.parent!==host)host.add(drawerItems);drawerItems.position.y=cabinet?-(importedDesk?.drawerFloor??.65):officeSeat?(host?.userData.itemFloor!=null?host.userData.itemFloor-host.position.y-(importedDesk?.drawerFloor??.65):-.77):computerDrawer?computerDrawer.floor-(importedDesk?.drawerFloor??.65):0;drawerSlotProps.forEach((slot,index)=>{slot.group.position.x=(inventory?.slots?.length===1?0:officeSeat&&inventory?.slots?.length===2?index-.5:index-1)*.28+(officeSeat?(host?.userData.itemX||0):0);slot.group.position.y=.680;slot.group.position.z=computerDrawer?.itemZ??-.16;if(cabinet&&mapVariant==='bus'&&!cabinet.foodAnchors){slot.group.position.x=(index-1)*.158;slot.group.position.z=index===1?-.047:.021;}else if(cabinet?.foodAnchors&&!officeSeat){
      const shelf=cabinet.foodAnchors[index];slot.group.position.x=0;slot.group.position.z=0;
      if(shelf)slot.group.position.y+=shelf.position.y;
    }else if(cabinet){slot.group.position.x=inventory?.slots?.length===1?0:(index===0?-.09:index===1?.09:0);slot.group.position.z=index===1?-.065:.045;}});
    // The office tray sits off-centre. Keep its printed sheets under
    // the open part of the drawer, clear of the arm rest.
    if(officeSeat&&inventory?.slots?.some(slot=>slot.action==='examKey')){
      drawerSlotProps.forEach(({group},i)=>{
        group.position.x=(host?.userData.itemX||0)+i*.199;
        group.position.z=-.108;
      });
    }
    const signature=inventory?inventory.slots.map((slot,index)=>`${slot.action||''}:${slot.dish||slot.question||''}:${index===raisedSlot}`).join('|'):'';
    if(signature!==drawerItemSignature){drawerItemSignature=signature;drawerSlotProps.forEach((slot,index)=>{
      const kind=inventory?.slots[index]?.action;
      drawerTemplate(slot,kind);
      for(const [action,prop]of slot.props){prop.visible=Boolean(inventory?.slots[index]?.action===action&&index!==raisedSlot);if(prop.visible&&action==='examKey')applyAnswer(prop,inventory.slots[index].question);
       if(prop.visible&&prop.userData.foodStyle)setDish(prop,inventory.slots[index].dish);}
    });}
    if(cabinet?.shelfSpace&&!officeSeat&&inventory){
      drawerItems.position.y=0;
      for(const [i,level] of cabinet.foodAnchors.entries())
        fitShelfItem(drawerSlotProps[i],inventory.slots[i]?.action,cabinet.shelfSpace,level.position);
    }
    canvas.dataset.drawerOpen=String(seat===null?0:Number((cabinet||computerDrawer||drawerRecords.get(seat))?.open.toFixed(3)||0));
    canvas.dataset.drawerItems=JSON.stringify(inventory?inventory.slots.map((slot,index)=>({id:index,action:slot.action,visible:Boolean(host&&slot.action&&index!==raisedSlot)})):[]);
  }
  function pickDrawerSlot(){
    if(!gameplay||gameplay.paused||gameplay.status!=='playing'||!gameplay.player.seated||gameplay.player.caught||!gameplay.drawer?.open||gameplay.drawer.drawnSlot!==null||drawerFocus<.9)return null;

    camera.updateMatrixWorld(true);itemRay.setFromCamera(neutralPointer,camera);
    // Exact mesh hits first; a small local bounds margin makes a garlic clove
    // usable without enlarging the model or allowing a pick through furniture.
    const previousFar=itemRay.far;itemRay.far=Math.min(previousFar,2.5);
    try{const blockers=[room,...furnitureRows.values(),variants.group,...variants.specialRoots,drawerItems.parent];for(const root of blockers)root?.updateWorldMatrix(true,true);return pickDrawerItem(itemRay,drawerSlotProps.flatMap(slot=>slot.pickTargets),blockers);}
    finally{itemRay.far=previousFar;}
  }
  function seatDrawerTarget(player){
    const cabinet=variants.cabinetFor(player.bedId??player.seatId);
    return cabinet?.bodyTarget||cabinet?.target||
      (mapKind(mapVariant)==='computer'?variants.drawers:drawerRecords).get(player.seatId)?.group;
  }
  const campusTargets=campus.getTargets();
  const isObjectVisible=object=>{for(let n=object;n;n=n.parent)if(!n.visible&&!n.userData.rigidInstanceSource)return false;return true;};
  const campusTargetObject=(kind,id)=>kind?.startsWith('clean-')?(kind==='clean-drawer'||kind==='clean-stock'?drawerRecords.get(Number(id.split('-').at(-1)))?.[kind==='clean-stock'?'stockItem':'group']:variants.cleanTargets(gameplay).find(t=>t.id===id)?.object):kind==='cooler-lid'?variants.coolerLid(id):kind==='ground-item'?looseItems.get(id):kind==='cooler-item'?variants.coolerTarget(id):kind==='toilet-bowl'?(mapVariant==='pool'?variants.seatTarget(id):variants.toilet.seats.get(id)?.mouth):kind==='radio'?variants.radioTarget(mapVariant):variants.upper.target(kind,id,gameplay)||(kind==='sports-bar'||kind==='plunger'?mapActivityView.target(kind,id):kind==='rear-door'?campusTargets.doors.find(d=>d.id===(id||'rear'))?.object:kind==='office-desk'?campusTargets.officeDesks.find(d=>d.id===(id||OFFICE_DESK.id))?.drawer:kind==='office-chair'?campusTargets.officeChairs.find(c=>c.id===(id||OFFICE_CHAIR.id))?.object:kind==='locker'?(mapVariant==='bus'?variants.bus.lockers:campusTargets.lockers)[0]?.object.getObjectByName('role-locker-'+id):kind==='dorm-light'?variants.dorm.switches.get(id)?.target:kind==='dorm-door'?variants.dorm.doors.get(id)?.target:kind==='toilet-door'?variants.toilet.doors.get(id)?.target:kind==='bed'?variants.dorm.beds.get(id)?.target:kind==='vending'?variants.vendingTargets.get(id)?.button:kind==='vending-food'?variants.vendingTargets.get(id)?.pickup:kind==='chair'?variants.seatTarget(id)||chairTargets.get(id):kind==='pen'?deskPens.get(id):null);
  const servingBounds=new THREE.Box3(),servingPoint=new THREE.Vector3();
  function getInteraction(){return interactionAt(neutralPointer);}
  function liftKeyAt(clientX,clientY){
    if(gameplay?.stage!=='gathering'||gameplay.elevator?.phase!=='idle')return null;
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return null;
    // Tap coordinates are CSS pixels, including when the 3D buffer is scaled.
    const point={x:2*(clientX-rect.left)/rect.width-1,y:1-2*(clientY-rect.top)/rect.height};
    if(Math.abs(point.x)>1||Math.abs(point.y)>1)return null;
    const hit=interactionAt(point);
    return hit?.kind==='lift'||hit?.kind==='lift-confirm'?hit:null;
  }
  function interactionAt(aimPoint){
    if(gameplay?.flight||gameplay?.player.clampedBy!=null)return null;
    if(!gameplay||gameplay.paused||gameplay.status!=='playing'||gameplay.player.still||gameplay.player.hiddenInShadow||gameplay.player.caught||gameplay.exam?.mode==='card'||gameplay.elevator?.phase==='travel')return null;
    if(aimPoint===neutralPointer&&gameplay.interaction?.kind){
      const held=heldDoorTarget(gameplay,camera.position.y);
      if(held)return held;
    }
    const player=gameplay.player,preClass=gameplay.stage&&gameplay.stage!=='class';
    const hasStalls=mapVariant==='toilet'||mapVariant==='bus'&&player.busDeck!==1;
    const ownStall=hasStalls&&currentSeats[player.seatId]?.surface==='toilet'&&player.seated&&!player.officeChair&&Number.isInteger(player.seatId);
    const nearRadio=radioAvailable(mapVariant,gameplay.stage)&&reachesRadio(mapVariant,player,gameplay.radioCorner);
    const radioReach=nearRadio&&mapVariant!=='playground'?3.85:2.46;
    const previousFar=itemRay.far;
    itemRay.far=Math.min(previousFar,Math.max(radioReach,gameplay.role==='teacher'&&gameplay.radar?3.2:0,ownStall?toiletDoorReach(player,player.seatId):gameplay.exam?4.5:2.5));
    try{
    camera.updateMatrixWorld(true);itemRay.setFromCamera(aimPoint,camera);
    const candidates=[];
    const add=(object,result,max=2.2)=>{if(!object||!isObjectVisible(object))return;object.updateWorldMatrix(true,true);const hit=itemRay.intersectObject(object,true).find(h=>h.distance<max&&isObjectVisible(h.object));if(hit){candidates.push({object,result,hit});return hit;}};
    if(mapVariant==='cleanup'&&gameplay.role!=='teacher'){
      if(gameplay.rescueAim!=null)add(pupilRecords[gameplay.rescueAim]?.actor?.group,{kind:'rescue',id:gameplay.rescueAim},2.5);
      for(const entry of variants.cleanTargets(gameplay))add(entry.object,{kind:entry.kind,id:entry.id},2.55);
      if(!preClass)for(const seat of currentSeats){
        if(Math.hypot(seat.deskX-player.x,seat.deskZ-player.z)>2.5)continue;
        const tray=drawerRecords.get(seat.id),stock=gameplay.cleanup?.drawers[seat.id];
        if(gameplay.drawer?.drawnSlot!=null&&!stock?.open)continue;
        // The item is a child of the drawer. Resolve a direct item hit first;
        // a closer hit on the lip, side panel or desktop still occludes it.
        if(gameplay.drawer?.drawnSlot==null&&stock?.open&&stock.stock&&tray?.open>=.90&&!tray.stockReveal&&tray.stockItem?.userData.stockAction===stock.stock)
          add(tray.stockItem,{kind:'clean-stock',id:'clean-stock-'+seat.id},2.4);
        add(tray?.group,{kind:'clean-drawer',id:'clean-drawer-'+seat.id,open:!!stock?.open},2.4);
      }
    }
    if(hasStalls&&!preClass&&gameplay.role!=='teacher'&&gameplay.drawer?.drawnSlot!=null){
      for(const [id,fixture] of variants.toilet.seats){
        if(player.seated&&player.seatId!==id||Math.hypot(player.x-fixture.x,player.z-fixture.z)>1.7)continue;
        add(gameplay.selected==='plunger'&&gameplay.toiletClogs?.[id]?fixture.target:fixture.mouth,{kind:'toilet-bowl',id,clogged:!!gameplay.toiletClogs?.[id],blocked:Boolean(gameplay.toiletClogs?.[id]||gameplay.toiletFlushes?.[id]?.end>gameplay.elapsed)},2.15);
      }
    }
    if(mapVariant==='pool'&&!preClass&&gameplay.role!=='teacher'&&gameplay.drawer?.drawnSlot!=null){
      for(const seat of currentSeats)if(seat.surface==='toilet'&&(!player.seated||seat.id===player.seatId))add(variants.seatTarget(seat.id),{kind:'toilet-bowl',id:seat.id,clogged:!!gameplay.toiletClogs?.[seat.id],blocked:!!gameplay.toiletClogs?.[seat.id]},2.15);
    }
    if(mapVariant==='hotpot'&&!preClass&&gameplay.role!=='teacher'){
      for(const pot of gameplay.hotpots||[]){
        const pouring=gameplay.selected==='hotpotPlate'&&gameplay.drawer?.drawnSlot!=null;
        const mouth=(pouring?variants.hotpot.pourTargets:variants.hotpot.targets)[pot.id];
        if(!mouth||!pointingAtPot(player,variants.hotpot.tables[pot.id],pouring))continue;
        const ready=pot.pieces.find(p=>p.readyAt<=gameplay.elapsed+.00001);
        const kind=gameplay.drawer?.drawnSlot==null&&ready?'cooked-piece':'hotpot';
        add(mouth,{kind,id:pot.id,piece:ready?.id,cooking:pot.pieces.length>0},POT_MOUTH.reach);
      }
    }
    if(mapVariant==='cafeteria'||mapVariant==='exam')for(const entry of variants.upper.targets(gameplay)){
      if(entry.kind!=='exam-question'){
        const {object,...target}=entry;
        // Moving servings get a four-centimetre margin. Preserve the
        // physical pickup id/lap, ray range and the usual wall/desk check.
        if(!add(object,target)&&target.kind==='meal'&&isObjectVisible(object)){
          servingBounds.setFromObject(object).expandByScalar(.04);
          if(itemRay.ray.intersectBox(servingBounds,servingPoint)){
            const distance=itemRay.ray.origin.distanceTo(servingPoint);
            if(distance<2.2)candidates.push({object,result:target,hit:{distance},margin:true});
          }
        }
        continue;
      }
      add(entry.object,{kind:'exam-question',id:gameplay.exam.hint});
    }
    if(gameplay.exam&&player.seated&&gameplay.exam.mode!=='card'&&gameplay.exam.copies<2&&gameplay.drawer.drawnSlot==null){
      for(const s of gameplay.students){
        if(s.id===player.id||!s.seated||!s.examWritten||!(s.examWritten&~gameplay.exam.answered)||Math.hypot(s.x-player.x,s.z-player.z)>4.5)continue;
        add(pupilRecords[s.id]?.actor?.group,{kind:'exam-copy',id:s.id},4.5);
      }
    }
    if(gameplay.role!=='teacher'&&gameplay.drawer?.drawnSlot==null){
      for(const item of gameplay.groundItems||[]){
        if(item.tossed||lockedWaste(gameplay,item)||player.seated&&item.action==='plunger'||Math.hypot(item.x-player.x,item.z-player.z)>=2.85)continue;
        if(mapVariant!=='bus'||busSight(player,item,renderLayout))add(looseItems.get(item.id),{kind:'ground-item',id:item.id,action:item.action,litter:item.litter},2.5);
      }
    }
    if(mapVariant==='playground'&&gameplay.role!=='teacher'){
      (gameplay.coolerLids||[gameplay.coolerOpen]).forEach((open,id)=>{
        if(open||gameplay.drawer?.drawnSlot==null)add(variants.coolerLid(id),{kind:'cooler-lid',id},2.5);
      });
      gameplay.coolerSlots?.forEach((action,i)=>{if(action&&(gameplay.coolerLids?.[Math.floor(i/3)]??gameplay.coolerOpen))add(variants.coolerTarget(i),{kind:'cooler-item',id:i},2.5);});
    }
    if(nearRadio)add(variants.radioTarget(mapVariant),{kind:'radio'},radioReach);
    const bus=mapVariant==='bus'?variants.bus:null,activeLift=campus.liftPanel;
    const liftBounds=mapVariant==='bus'?BUS.lift:LIFT;
    if(gameplay.stage==='gathering'&&gameplay.startBellAvailable)add(bus?.bell??startBellModel,{kind:'bell'});
    if(gameplay.elevator?.disabled===false&&gameplay.stage==='gathering'&&!player.seated&&player.x>liftBounds.minX&&player.x<liftBounds.maxX&&player.z>liftBounds.minZ&&player.z<liftBounds.maxZ){
      activeLift.updateWorldMatrix(true,true);
      const hit=itemRay.intersectObject(activeLift,true).find(({object,distance})=>distance<2.5&&(object.userData.floorMap||object.userData.liftConfirm));
      if(hit){
        const {floorMap:map,floor,liftConfirm}=hit.object.userData;
        candidates.push({object:hit.object,hit,result:liftConfirm?{kind:'lift-confirm'}:{kind:'lift',map,floor,current:map===mapVariant}});
      }
    }
    if(gameplay.stage==='gathering'&&!player.seated)for(const target of bus?.lockers??campusTargets.lockers){
      for(const bay of target.object.children){
        const role=bay.userData.lockerRole;
        if(role)add(bay,{kind:'locker',id:role,role},2.5);
      }
    }
    if(player.seated&&gameplay.role!=='teacher'&&player.penTaken&&!player.officeChair)add(chairTargets.get(player.seatId),{kind:'chair',id:player.seatId},2.15);
    if(!player.seated&&gameplay.role!=='teacher'){
      const occupied=new Set((gameplay.students||[]).filter(p=>p.seated&&!p.caught).map(p=>p.seatId));
      if(mapVariant==='toilet'){
        for(const [id,fixture] of variants.toilet.seats){
          if(!occupied.has(id)&&Math.hypot(player.x-fixture.x,player.z-fixture.z)<2.3)add(fixture.target,{kind:'chair',id},2.5);
        }
      }else if(mapVariant==='pool'){for(const seat of currentSeats)if(seat.surface==='toilet'&&!occupied.has(seat.id))add(variants.seatTarget(seat.id),{kind:'chair',id:seat.id},2.5);
      }else if(!['playground','cleanup'].includes(mapKind(mapVariant)))for(const [id,chair]of chairTargets)if(!occupied.has(id)&&(mapVariant!=='bus'||currentSeats[id]?.busDeck===(player.busDeck||0)))add(variants.seatTarget(id)||chair,{kind:mapKind(mapVariant)==='dorm'?'bed':'chair',id},2.15);
    }
    if(!player.seated&&gameplay.role!=='teacher'&&!player.mapActivity)for(const t of mapActivityView.targets(gameplay))add(t.object,{kind:t.kind,id:t.id},2.4);
    if(mapVariant==='dorm'&&canSwitchLights(gameplay.stage)&&!player.seated&&!gameplay.flight){
      for(const [id,sw] of variants.dorm.switches)if(facesSwitch(player,sw.point))add(sw.target,{kind:'dorm-light',id},2);
    }
    if(gameplay.stage!=='gathering'&&gameplay.stage!=='dismissal'&&mapKind(mapVariant)==='dorm'&&!player.seated)for(const[id,door]of variants.dorm.doors)add(door.target,{kind:'dorm-door',id,open:door.open>.5},2.4);
    if(gameplay.stage!=='gathering'&&gameplay.stage!=='dismissal'&&hasStalls)for(const[id,door]of variants.toilet.doors)add(door.target,{kind:'toilet-door',id,open:door.open>.5},toiletDoorReach(player,id));
    if(mapKind(mapVariant)==='playground'&&gameplay.role!=='teacher'&&gameplay.drawer?.drawnSlot==null&&!player.mapActivity){
      for(const [id,v] of variants.vendingTargets){
        if(canReachVending(player,v.machine,'button'))add(v.button,{kind:'vending',id,ready:true},2.2);
      }
    }
    if(!player.seated&&!['dorm','bus'].includes(mapVariant))for(const door of campusTargets.doors){
      const closed=gameplay[door.id+'DoorClosed'];
      if(canOpenSchoolDoor(gameplay.stage,gameplay,door.id,!closed))add(door.object,{kind:'rear-door',id:door.id,doorId:door.id,closed});
    }
    if(!preClass){
      if(gameplay.role==='teacher'&&!player.seated&&gameplay.radar)add(supplyView.radar,{kind:'radar'},3.2);
      if(gameplay.role==='teacher')for(const target of surveillanceView.targets(gameplay))add(target.object,{kind:'surveillance',id:target.id,installed:target.installed,ready:target.ready},2.5);
      if(!player.seated)for(const c of campusTargets.officeChairs)add(c.object,{kind:'office-chair',id:c.id});
      for(const d of campusTargets.officeDesks)add(d.drawer,{kind:'office-desk',id:d.id});
      if(mapKind(mapVariant)==='computer'&&gameplay.role==='student'&&gameplay.drawer?.drawnSlot==null&&!player.officeChair&&!player.mapActivity&&(!player.captivity||player.captivity==='free')){
        for(const [id,screen] of variants.screens){
          if(!withinComputerReach(player,currentSeats[id]))continue;
          if(!player.seated&&gameplay.students.some(s=>s.id!==player.id&&(s.seated&&s.seatId===id||s.computer?.active&&s.computer.stationId===id)))continue;
          const target={kind:'computer',id},hit=add(screen,target);
          if(hit?.uv)target.app=desktopAppAtUV(hit.uv.x,hit.uv.y);
        }
      }
      if(player.seated){
        const slot=pickDrawerSlot();if(slot!==null)return{kind:'item',slot};

        if(!player.officeChair){
          if(player.onBed){
            // Exact food hits above take priority. The cupboard remains
            // targetable as its shutter rises above the shelves.
            if(!player.lying){
              const cabinet=variants.cabinetFor(player.bedId);
              add(cabinet?.bodyTarget,{kind:'desk',id:player.bedId});
              add(cabinet?.door,{kind:'desk',id:player.bedId,shutter:true});
            }
          }else add(seatDrawerTarget(player),{kind:'desk'});
          const book=deskBooks.get(player.seatId);if((mapVariant!=='bus'||currentSeats[player.seatId]?.surface==='bus-table')&&!['computer','toilet','dorm','playground','pool','exam','cleanup'].includes(mapKind(mapVariant))){add(book,{kind:'book'});if(!player.penTaken&&gameplay.drawer?.drawnSlot===null)add(deskPens.get(player.seatId),{kind:'pen',id:player.seatId});}
        }
      }
    }
    candidates.sort((a,b)=>(a.margin||0)-(b.margin||0)||a.hit.distance-b.hit.distance);
    // No selection through walls or an intervening desktop. Repeated prop
    // source meshes stay raycastable even though GPU submission is instanced.
    if(!preClass&&gameplay.role==='teacher'&&gameplay.teacher?.carriedId!=null&&gameplay.bindPost!=null)
      return {kind:'post',id:gameplay.bindPost};
    if(candidates.length){
      const blockerRoots=[room,teachingEnd,variants.group,...variants.specialRoots,...furnitureRows.values()].filter(o=>o.visible);
      for(const candidate of candidates)if(candidate.result.kind==='office-desk')blockerRoots.push(candidate.object.parent);
      for(const root of blockerRoots)root.updateWorldMatrix(true,true);
      const blockers=itemRay.intersectObjects(blockerRoots,true).filter(h=>isObjectVisible(h.object)&&h.object.material?.visible!==false&&!h.object.material?.transparent);
      for(const c of candidates){const barrier=blockers.find(h=>h.distance<c.hit.distance-.035);if(!barrier)return c.result;let ancestor=barrier.object;while(ancestor&&ancestor!==c.object)ancestor=ancestor.parent;if(ancestor===c.object)return c.result;}
    }
    if(preClass)return null;
    if(gameplay.role==='teacher'&&gameplay.releaseStudent!=null)return{kind:'release',id:gameplay.releaseStudent};
    if(gameplay.role==='teacher'&&gameplay.writeBoardAvailable)return{kind:'blackboard'};
    if(gameplay.role==='teacher')return gameplay.bindPost!=null?{kind:'post',id:gameplay.bindPost}:gameplay.teacherAim?{kind:'student',...gameplay.teacherAim}:null;
    if(gameplay.rescueAim!=null)return{kind:'rescue',id:gameplay.rescueAim};
    return null;
    }finally{itemRay.far=previousFar;}
  }
  function updateItemHover(){
    const target=getInteraction();aimedComputer=target?.kind==='computer'?target:null;hoveredSlot=target?.kind==='item'?target.slot:null;
    const cookingTarget=target?.kind==='cooked-piece'||target?.kind==='hotpot'&&gameplay.selected==='hotpotPlate'&&gameplay.drawer?.drawnSlot!=null;
    let prop=cookingTarget?variants.hotpot.pourTargets[target.id]:campusTargetObject(target?.kind,target?.id);
    if(target?.kind==='radar')prop=supplyView.radar;
    if(target?.kind==='student'&&target.grabReady)prop=pupilRecords[target.id]?.actor?.group;
    if(target?.kind==='lift'){
      const panel=campus.liftPanel;
      prop=panel.children.find(button=>button.userData.floorMap===target.map);
    }
    if(target?.kind==='lift-confirm')prop=campus.liftPanel.getObjectByName('lift-confirm');
    if(target?.kind==='desk'&&target.shutter)prop=variants.cabinetFor(target.id)?.door;
    if(!prop)prop=target?.kind==='bell'?(mapVariant==='bus'?variants.bus.bellCap:startBellCap):target?.kind==='post'?(mapVariant==='playground'?variants.playground.postTarget(target.id):postModels[target.id]):['rescue','release'].includes(target?.kind)?pupilRecords[target.id]?.actor?.group:hoveredSlot===null?target?.kind==='computer'?variants.screens.get(target.id):target?.kind==='book'?deskBooks.get(gameplay.player.seatId):target?.kind==='desk'?seatDrawerTarget(gameplay.player):null:drawerSlotProps[hoveredSlot]?.props.get(gameplay.drawer.slots[hoveredSlot].action);
    let blockers=null;
    if(target?.kind==='clean-drawer'||target?.kind==='clean-stock'){
      const tray=drawerRecords.get(Number(target.id.split('-').at(-1)));
      blockers=target.kind==='clean-stock'?tray?.stockBlockers:tray?.drawerBlockers;
    }
    itemOutline.select(prop||null,blockers);
    canvas.dataset.hoveredSlot=hoveredSlot===null?'':String(hoveredSlot);canvas.dataset.interaction=target?JSON.stringify(target):'';
    if(gameplay?.drawer?.open)canvas.dataset.drawerTargets=JSON.stringify(drawerSlotProps.map((slot,id)=>{const p=slot.group.getWorldPosition(new THREE.Vector3());p.project(camera);return{id,x:(p.x+1)/2,y:(1-p.y)/2};}));
  }
  const wrappedAngle=(a)=>Math.atan2(Math.sin(a),Math.cos(a));
  function isErasing(t){
    return !t.writing&&t.carriedId==null&&t.phase!=='stunned'&&t.attackKind==='eraser'&&t.attackAge!=null&&t.attackAge<.48;
  }
  function updateTeacher(state,dt){
    if(!teacher)return;
    const beat=broadcastScale(broadcastBeat(state));
    teacherRoot.scale.setScalar(1);
    // Before the bell the solo teacher moves as the lobby player, while
    // the unused classroom teacher waits in the office.
    const t=mapVariant==='toilet'&&state.stage==='gathering'&&state.player?.id===-1
      ?{...state.teacher,...state.player}:state.teacher||{};
    const writing=!t.seated&&t.phase!=='stunned'&&t.carriedId==null&&(t.writing||t.markingBoard||t.phase==='board'&&t.intent==='write');
    const erasing=isErasing(t),casting=!writing&&t.phase!=='stunned'&&t.carriedId==null&&t.variant!=='doubao';
    teacher.castChalk?.(erasing?Math.min(1,(t.attackAge+.04)/.46):casting?t.castProgress||0:0,!erasing&&casting);
    if(!t.still&&!t.seated&&!writing&&t.carriedId==null&&viewRole()!=='teacher'){
      teacherRoot.scale.x*=beat.width;teacherRoot.scale.y*=beat.height;teacherRoot.scale.z*=beat.width;
    }
    const phase=t.phase||'board',walk=phase==='patrol',progress=THREE.MathUtils.clamp(t.walkProgress||0,0,1);
    if(Number.isFinite(t.x)&&Number.isFinite(t.z)&&Number.isFinite(t.yaw)){
      // Sample actual movement before posing the teacher at the writing surface.
      const elapsed=Number.isFinite(state.sceneElapsed)?state.sceneElapsed:Number.isFinite(state.elapsed)?state.elapsed:gameTime;
      teacherWorldSample=sampleActorMotion(teacherWorldSample,t,elapsed,!state.paused);teacherWorldSpeed=teacherWorldSample.speed;
      teacherRoot.position.set(t.x,actorFloorHeight(t,mapVariant),t.z);teacherWorldHeading=sampleActorHeading(teacherWorldHeading,{...t,captivity:phase==='stunned'?'stunned':'free'},elapsed);teacherRoot.rotation.y=teacherWorldHeading.yaw;
      const board=writing?boardSurface(mapVariant):null;
      if(board)faceBoard(teacherRoot,board,t.yaw);
      const walking=t.still||state.paused||writing?0:THREE.MathUtils.clamp(teacherWorldSpeed/1.35,0,1);
      teacher.update(t.still?0:state.actorsFrozenAt??gameTime,{torchOn:state.stage==='class'&&['dorm','night'].includes(mapVariant)&&t.carriedId==null?t.torchOn??true:null,restDesk:t.seated&&!(state.role==='teacher'?state.drawer?.open:state.officeDrawers?.some(d=>d.id===t.officeDeskId&&d.open))?deskRestSurface(null,true):null,jumpHeight:t.jumpHeight||0,inkLeft:t.inkLeft||0,seated:Boolean(t.seated),crawling:Boolean(t.crouched&&t.carriedId==null),walking,board,speed:writing?0:teacherWorldSpeed,sprinting:Boolean(t.sprinting),backwards:teacherWorldSample.backwards,lookYaw:wrappedAngle(t.yaw-teacherRoot.rotation.y),lookPitch:writing?-.155+.15*(t.pitch||0):t.pitch||0,phase:writing?'board':t.castProgress>0||t.carriedId!=null?'watching':phase,alert:Math.max((state.suspicion||0)/100,feedbackKind==='caught'?feedbackTime/.55:0)});
      lastTeacherPhase=phase;return;
    }
    teacherWorldSample=null;teacherWorldSpeed=0;
    teacherTarget.set(BOARD.x,floorHeight(BOARD.x,BOARD.z,mapVariant),BOARD.z);
    if(phase==='watching')teacherTarget.z=3.55;
    if(walk)teacherTarget.z=4.4-5.1*Math.sin(progress*Math.PI);
    teacherRoot.position.lerp(teacherTarget,1-Math.exp(-dt*(walk?12:2.8)));
    let yaw=0;
    if(phase==='turning')yaw=-Math.PI*THREE.MathUtils.smoothstep((t.phaseTime||0)/Math.max(.01,t.phaseDuration||.8),0,1);
    else if(phase==='watching')yaw=Math.atan2(playerPosition.x-teacherRoot.position.x,playerPosition.z-teacherRoot.position.z);
    else if(walk)yaw=t.looking?Math.atan2(playerPosition.x-teacherRoot.position.x,playerPosition.z-teacherRoot.position.z):progress<.5?-Math.PI:0;
    // Shortest-path easing preserves the turn instead of flipping the teacher model.
    const angleDelta=wrappedAngle(yaw-teacherRoot.rotation.y);
    teacherRoot.rotation.y+=angleDelta*(1-Math.exp(-dt*(phase==='turning'?12:6)));
    let headLook=0;
    if(walk&&t.looking){const bearing=Math.atan2(playerPosition.x-teacherRoot.position.x,playerPosition.z-teacherRoot.position.z);headLook=THREE.MathUtils.clamp(wrappedAngle(bearing-teacherRoot.rotation.y),-.8,.8);}
    teacher.update(gameTime,{walking:walk?1:teacherRoot.position.distanceTo(teacherTarget)>.1?.5:0,look:headLook,phase,alert:Math.max((state.suspicion||0)/100,feedbackKind==='caught'?feedbackTime/.55:0)});
    lastTeacherPhase=phase;
  }
  const stageTimes={};let stageStart=0;
  const markStage=name=>{if(!profile)return;const now=performance.now();stageTimes[name]=(stageTimes[name]??(now-stageStart))*.92+(now-stageStart)*.08;stageStart=now;};
  let last=performance.now(),time=0,frame=0,lastDebugTime=0,lastHandsDebug=0,frameAverage=16.7,renderAverage=0,updateAverage=0,sceneDrawCalls=0,sceneTriangles=0;
  function render(now){const cpuStart=performance.now();if(!alive||!renderActive){frame=0;return;}frame=requestAnimationFrame(render);if(document.hidden){last=now;return;}
    // The first RAF timestamp can predate activation when asset or shader work
    // delayed this frame. Elapsed visual time must never run backwards.
    const frameMs=Math.max(0,now-last),dt=Math.min(frameMs/1000,.08);last=Math.max(last,now);
    stageStart=performance.now();const frozen=Boolean(gameplay?.paused);
    seatedMusic.restore();
    surveillanceView.prepare(gameplay,now);
    let mirror=null,reflectedSelf=null;
    if(!gameplay){
      if(motion)time+=dt;
      smoothPointer.lerp(motion?pointer:neutralPointer,.035);
      const angle=tourEnabled?dragYaw:(motion?Math.sin(time*.09)*.013:0);
      menuOffset.copy(basePosition).sub(look).applyAxisAngle(upAxis,angle);
      camera.position.copy(look).add(menuOffset);camera.position.x+=smoothPointer.x*.20;camera.position.y+=smoothPointer.y*.10;camera.lookAt(look);
      updatePupils(null,time,motion?dt:0);advanceDrawers(null,dt);updateDrawerItems(null);
    }else{
      const simulationTime=Number.isFinite(gameplay.sceneElapsed)?gameplay.sceneElapsed:Number.isFinite(gameplay.elapsed)?gameplay.elapsed:gameTime+(frozen?0:dt);
      const activeDt=frozen?0:Math.max(0,simulationTime-gameTime);
      gameTime=simulationTime;
      if(!frozen)entryTime=Math.min(.7,entryTime+dt);
      const player=gameplay.player||{...SEATS[PLAYER_SEAT],seated:true,yaw:0,pitch:0},seated=player.seated!==false,crouched=Boolean(player.crouched),caught=Boolean(player.caught);
      drawerFocus=THREE.MathUtils.damp(drawerFocus,seated&&!caught&&gameplay.drawer?.open?1:0,8,activeDt);
      const basePitch=Number.isFinite(player.pitch)?player.pitch:0;
      firstPersonMotion=sampleFirstPersonMotion(firstPersonMotion,player,gameTime,!gameplay.workshop);
      advanceDrawers(gameplay,activeDt);
      const officeTray=player.officeChair?(campus.officeDrawers.get(player.officeDeskId)||campus.officeDrawer):null,deskTrayRecord=mapKind(mapVariant)==='computer'?variants.drawers.get(player.seatId):
        mapVariant==='bus'?variants.bus.cabinets.get(player.seatId):drawerRecords.get(player.seatId);
      const previousDrawerAmount=officeTray?Math.max(0,Math.min(1,(-officeTray.position.z-.08)/.52)):deskTrayRecord?.open||0,drawerTarget=gameplay.drawer?.open?1:0;
      const currentDrawerAmount=officeTray?THREE.MathUtils.damp(previousDrawerAmount,drawerTarget,14,activeDt):previousDrawerAmount;
      firstPersonDrawer=gameplay.exam?.mode==='card'||['toilet','dorm','playground','pool'].includes(mapKind(mapVariant))?null:drawerHandTarget({player,drawer:gameplay.drawer,seats:currentSeats,map:mapVariant,amount:currentDrawerAmount,geometry:officeTray?.userData.handTarget});
      if(firstPersonDrawer)firstPersonDrawer.aspect=camera.aspect;
      if(firstPersonDrawer&&gameplay.exam&&!gameplay.exam.complete&&!player.officeChair)firstPersonDrawer.examCards=true;
      if(firstPersonDrawer&&!officeTray&&Number.isFinite(deskTrayRecord?.slide)&&mapKind(mapVariant)!=='bus'){
        const lab=mapKind(mapVariant)==='computer';
        const handleY=lab ? .701 : importedDesk ? .741 : .714;
        const handleOffset=lab||!importedDesk ? .374 : .326;
        firstPersonDrawer.handle={slide:deskTrayRecord.slide,y:handleY,z:firstPersonDrawer.centerZ+handleOffset};
      }
      const drawnSlot=gameplay.drawer?.drawnSlot;
      transferSlot=drawnSlot??null;
      // Use the actual pocket (including the mirrored or rotated desks)
      // rather than starting every pickup beside the left wrist.
      if(firstPersonDrawer&&drawnSlot!=null&&gameplay.drawer.open&&!gameplay.workshop){
        const source=drawerSlotProps[drawnSlot]?.props.get(gameplay.selected);
        if(source&&drawerItems.visible){
          const pos=source.getWorldPosition(drawerPickup);
          const heading=(player.seatYaw||0)+Math.PI,c=Math.cos(heading),s=Math.sin(heading);
          const dx=pos.x-player.x,dz=pos.z-player.z;
          firstPersonDrawer.pickup=pos.set(c*dx-s*dz,firstPersonDrawer.floor+.076,s*dx+c*dz);
        }
      }
      const blowingGum=player.bubble?.kind==='pink'&&player.bubble.blowing;
      const itemInHand=drawnSlot!=null&&!blowingGum;
      const playerSeat=seated&&!player.officeChair?currentSeats[player.seatId]:null;
      const bookAmount=seated?(gameplay.books?.find(b=>b.id===player.seatId)?.amount||0):0;
      const lapSeat=playerSeat?.surface==='bus-seat';
      const deskTool=gameplay.exam?.mode==='paper';
      studentView.ordinary=!gameplay.workshop;
      studentView.updateSeat(gameTime,seated,viewRole()==='student'&&!caught&&!crouched&&!player.onBed&&
        !lapSeat&&playerSeat?.surface!=='toilet'&&mapKind(mapVariant)!=='toilet');
      hands.update(gameTime,{aiming:gameplay.aiming,clamping:player.clampId!=null,animationPose:viewRole()==='teacher'?null:customHandAnimation.sample({role:'student',character:player.character??pupilRecords[PLAYER_SEAT]?.variant,foodItem:FOOD_ITEM_KINDS.includes(gameplay.selected)||Boolean(SUPPLIES[gameplay.selected]?.food)||isEnergy(gameplay.selected),freeLook:true,seated,crouched,carrying:itemInHand||deskTool,holding:Boolean(!blowingGum&&gameplay.selected!=='phone'&&gameplay.holding),eating:Boolean(player.eating),penWriting:Boolean(player.penWriting),penTwirling:Boolean(player.penTwirling),drawerOpen:Boolean(gameplay.drawer?.open),captivity:player.captivity,caught,computer:player.computerActive,bookAmount,movement:firstPersonMotion.amount,walkPhase:firstPersonMotion.phase,crawlBlend:firstPersonMotion.crawlBlend,crawlPhase:firstPersonMotion.crawlPhase},gameTime),drawer:firstPersonDrawer,eyeHeight:firstPersonEyeHeight(player,'student'),coachSeat:lapSeat?playerSeat.surface:null,deskSurface:!player.onBed&&mapKind(mapVariant)!=='toilet'&&playerSeat?.surface!=='toilet'&&!lapSeat,mealDish:gameplay.drawer?.source?.dish,cardQuestion:player.cardQuestion,examPen:variants.upper.penContact(gameplay),action:deskTool?'pen':gameplay.selected,penWriting:Boolean(player.penWriting),penTwirling:Boolean(player.penTwirling),holding:Boolean(!blowingGum&&gameplay.holding&&!caught),eating:Boolean(player.eating&&!caught),carrying:(itemInHand||deskTool)&&gameplay.selected!=='plunger'&&!caught,progress:gameplay.actionProgress,alert:feedbackKind==='caught'?feedbackTime/.55:(gameplay.suspicion||0)/150,seated,crouched,caught,freeLook:true,viewPitch:basePitch,computer:gameplay.player.computerActive,typing:Boolean(player.computerActive),answerCard:gameplay.exam?.mode==='card',bookAmount:gameplay.exam?.mode==='card'?.60:!player.officeChair&&!playerSeat?.hideBook&&!['computer','toilet','dorm','playground','pool','exam','cleanup'].includes(mapKind(mapVariant))?bookAmount:0,office:Boolean(player.officeChair),throwAge:player.itemThrowAge??Infinity,movement:firstPersonMotion.amount,walkPhase:firstPersonMotion.phase,crawlBlend:firstPersonMotion.crawlBlend,crawlPhase:firstPersonMotion.crawlPhase});
      markStage('hands');const focus=THREE.MathUtils.clamp(hands.getFocus?.()||0,0,1),handState=hands.getItemState();canvas.dataset.itemReady=String(focus>.92&&gameplay.holding&&(handState?.extension??1)>=.99&&entryTime>=.7);
      const yaw=Number.isFinite(player.yaw)?player.yaw:0,pitch=THREE.MathUtils.clamp(basePitch,-Math.PI/2,Math.PI/2);
      const desiredHeight=firstPersonEyeHeight(player,viewRole());
      const bed=player.onBed&&player.lying&&playerSeat?.surface==='bed'?playerSeat:null;
      if(viewBedId!==(bed?.id??null)){
        bedFrom.copy(camera.position);bedFromRotation.copy(camera.quaternion);
        viewBedId=bed?.id??null;bedTransition=0;
      }
      bedTransition=Math.min(1,bedTransition+(frozen?0:dt)/(bed?.50:.43));
      const proneView=!seated&&!caught&&viewRole()==='student'&&firstPersonMotion.crawlTransition;
      if(proneView){
        // Match the body transition and arrive at the actual eye, even on
        // a slow frame. Pitch and the interaction ray retain the same axis.
        eyeHeight=(player.small?SMALL_SCALE:1)*THREE.MathUtils.lerp(STUDENT_VIEW_HEIGHT,CRAWL_TUNING.eyeHeight,THREE.MathUtils.smoothstep(firstPersonMotion.crawlBlend,0,1));
      }else eyeHeight=eyeHeight===null||bed||bedTransition<1?desiredHeight:THREE.MathUtils.damp(eyeHeight,desiredHeight,13,activeDt);
      playerPosition.set(bed?.headX??player.x??SEATS[PLAYER_SEAT].x,eyeHeight,bed?.headZ??player.z??SEATS[PLAYER_SEAT].z);
      if(player.captivity==='carried'&&gameplay.teacher?.carriedId===player.id)placeCarriedStudent(playerPosition,gameplay.teacher.yaw);
      targetQuaternion.setFromEuler(playerEuler.set(-pitch,yaw+Math.PI,bed?DORM_REST_VIEW.roll:0,'YXZ'));
      const blend=THREE.MathUtils.smoothstep(entryTime/.7,0,1);
      const lift=player.jumpHeight||0,floor=actorFloorHeight(player,mapVariant,gameplay.teacher)-lift;
      // Footfalls follow discrete risers; the eye eases over a step instead of popping.
      const floorBlend=bed||bedTransition<1?1:1-Math.exp(-dt*18);viewFloor+=(floor-viewFloor)*floorBlend;
      playerPosition.y+=viewFloor+lift;
      // At the four seats around the table the eyes sit just behind the
      // hip pivot. Keep the offset in the seat frame when turning the head.
      if(playerSeat?.surface==='bus-table'&&!caught){
        playerPosition.x-=.11*Math.sin(playerSeat.yaw);
        playerPosition.z-=.11*Math.cos(playerSeat.yaw);
      }
      if(player.still){
        eyeHeight=desiredHeight;viewFloor=floor;
        camera.position.set(playerPosition.x,eyeHeight+floor,playerPosition.z);
        camera.quaternion.copy(targetQuaternion);
      }else if(blend<1){
        camera.position.lerpVectors(entryPosition,playerPosition,blend);camera.quaternion.slerpQuaternions(entryQuaternion,targetQuaternion,blend);
      }else if(bedTransition<1){
        const amount=THREE.MathUtils.smoothstep(bedTransition,0,1);
        camera.position.lerpVectors(bedFrom,playerPosition,amount);camera.quaternion.slerpQuaternions(bedFromRotation,targetQuaternion,amount);
      }else{camera.position.copy(playerPosition);camera.quaternion.copy(targetQuaternion);}
      const answering=seated&&!caught&&gameplay.exam?.mode==='paper';
      if(answering){
        const heading=player.seatYaw||0;
        camera.position.x+=.20*Math.sin(heading);
        camera.position.z+=.20*Math.cos(heading);
        camera.position.y+=.025;
      }
      const transitioningBed=bedTransition<1;
      const handRoll=transitioningBed?bedHandEuler.setFromQuaternion(camera.quaternion,'YXZ').z:bed?DORM_REST_VIEW.roll:0;
      // A lift turns the shoulders with the carrier. The saved free-walk
      // heading may now point behind the student, even with the head level.
      const carriedYaw=player.captivity==='carried'||player.clampedBy!=null?captureBodyYaw(player,gameplay):null;
      const handMotion=Number.isFinite(carriedYaw)?{...firstPersonMotion,bodyYaw:carriedYaw}:firstPersonMotion;
      firstPersonView.align(player,handMotion,transitioningBed?camera.position:playerPosition,handRoll);
      // Rest empty hands near the lap on a bunk. Retain the authored
      // first-person grip and the original eye position when using an item.
      if(player.onBed&&!player.lying&&!itemInHand&&!gameplay.holding){
        const lap=firstPersonView.anchor;
        lap.position.y-=.23;
        lap.translateZ(.14);
        lap.updateMatrixWorld(true);
      }
      const readingBook=seated&&bookAmount>0&&hands.group.visible?deskBooks.get(player.seatId):null;
      gripBook=readingBook?.visible?readingBook:null;mapActivityView.updateFirstPerson(gameplay,hands);
      const pc=player.computer;
      const framed=pc?.active&&COMPUTER_GAMES.includes(pc.app)?monitorFrame(pc.stationId??player.seatId):null;
      const baseFov=gameFov();
      const atDesk=seated&&!caught&&viewRole()==='student'&&!player.officeChair&&
        ['classroom','night','tiered','cafeteria','hotpot'].includes(mapKind(mapVariant));
      const tableView=playerSeat?.surface==='bus-table';
      const targetFov=tableView?deskViewFov(Math.max(baseFov,74),camera.aspect):
        atDesk?deskViewFov(baseFov,camera.aspect):baseFov;
      const normalFov=THREE.MathUtils.lerp(entryFov,targetFov,blend);
      const reduction=framed?Math.max(0,normalFov-Math.max(12,framed.fov)):0;
      computerZoom=THREE.MathUtils.damp(computerZoom,reduction,12,activeDt);
      // Fit the physical landscape sheet on wide and narrow screens.
      const paperFov=2*THREE.MathUtils.radToDeg(Math.atan(.78/Math.min(2.18,camera.aspect)));
      if(gameplay.flight){
        const {pitch,yaw}=gameplay.flight;
        const eye=gameplay.network?droneCamera(gameplay.flight,mapVariant,renderLayout).camera:gameplay.flight.camera;
        camera.position.copy(eye);
        camera.rotation.set(-pitch,yaw+Math.PI,0,'YXZ');
        camera.updateMatrixWorld(true);
        gripBook=null;
      }
      const nextFov=gameplay.flight?baseFov:gameplay.aiming?normalFov*.77:answering?Math.min(normalFov,Math.max(46,paperFov)):normalFov-computerZoom;if(Math.abs(camera.fov-nextFov)>.001){camera.fov=nextFov;camera.updateProjectionMatrix();}
      if(!gameplay.paused)feedbackTime=Math.max(0,feedbackTime-dt);
      flash.visible=feedbackTime>0;flashMat.opacity=feedbackKind==='caught'?.045*Math.sin(Math.min(1,feedbackTime/.55)*Math.PI):.018*Math.sin(Math.min(1,feedbackTime/.4)*Math.PI);
      startBellCap.position.x=gameplay.stage==='seating'?BELL_FACE.pressedX:BELL_FACE.capX;
      updateDrawerItems(gameplay,handState);updateTeacher(gameplay,activeDt);
      if(teacher&&teacherRoot.visible&&gameplay.teacher?.seated)seatedMusic.apply(teacher,broadcastScale(broadcastBeat(gameplay)));
      markStage('teacherDrawers');
      if(mapVariant==='toilet'){
        const pane=variants.toilet.mirror;
        if(pane?.prepare(camera,now,mobileRendering))mirror=pane;
      }
      reflectedSelf=updatePupils(gameplay,gameplay.actorsFrozenAt??gameTime,gameplay.stage==='dismissal'?0:activeDt,mirror);
      markStage('pupils');
      if(gameplay.workshop&&!workshopFX)workshopFX=createWorkshopFX(THREE,scene,{floorAt:effectFloor});
      if(gameplay.workshop&&!patrolFX)patrolFX=createPatrolFX(THREE,scene,camera);
      patrolFX?.update(gameplay.stage==='class'?gameplay:null);
      workshopFX?.update(gameplay.stage==='class'?gameplay:null);
      updateSmoke(gameplay);bubbleEffects.update(gameplay);updateTeacherFeedback(gameplay,activeDt);
    }
    if(motion&&!frozen){const ambientTime=gameplay?gameTime:time;fans.forEach((f,i)=>f.rotation.y=ambientTime*(1.7+i*.08));curtains.forEach((c,i)=>{c.rotation.z=Math.sin(ambientTime*.65+i)*.006;c.rotation.x=Math.sin(ambientTime*.8+i)*.010;});}
    chalkPowder.update(frozen?0:dt);
    // prepare() above already updates the fixtures, beam shadow volumes
    // and feed UI from this same frame's snapshot.
    supplyView.update(gameplay,frozen?0:dt);
    if(!mobileRendering)surveillanceView.update(gameplay);
    campus.update(gameplay,frozen?0:dt);updateLayoutDoors(renderLayout,{doorMotion:campus.getDoorMotion()});variants.update(gameplay,frozen?0:dt);
    // The exam grip already follows the selected card or the pen tip. Do not
    // apply the ordinary third-person desk rest to that wrist a second time.
    if(gameplay?.exam?.mode==='card'){
      const slip=variants.upper.gripAnswerSlip(hands.getHand('left'),hands.wrapShaft);
      if(slip){hands.applyItemGrip('answerCard','left',slip);studentView.left=true;}
    }else if(gameplay?.exam?.mode==='paper')studentView.right=true;
    looseItems.update(gameplay?.groundItems,mapVariant);mapActivityView.update(gameplay);schoolFinish.update(mapVariant);updateTeacherTools(gameplay,frozen?0:dt);markStage('environment');updateItemHover();markStage('picking');
    if(mapVariant==='pool'){
      const immersion=THREE.MathUtils.smoothstep(-camera.position.y,.07,.40);
      scene.fog.color.copy(dryMist).lerp(poolMist,immersion);
      scene.fog.near=28*(1-immersion);scene.fog.far=55-41*immersion;
    }
    const plunge=gameplay?.player?.mapActivity;
    if(hands.group.visible&&plunge?.kind==='plunge')sceneGrip.apply('plunger',mapActivityView.target('plunger',plunge.id));
    else if(hands.group.visible&&gameplay?.selected==='plunger'&&gameplay.drawer?.drawnSlot!=null)sceneGrip.apply('plunger',mapActivityView.carriedTool(gameplay.player.id));
    else if(gameplay&&hands.group.visible&&gripBook)sceneGrip.apply('book',gripBook);
    supplyView.frame(gameplay,camera,hands.group,frozen?0:dt,gameTime,firstPersonMotion);
    const player=gameplay?.player,asTeacher=viewRole()==='teacher';
    const viewHands=asTeacher?teacherHands:hands,alignment=asTeacher?teacherSeatHands:studentSeatHands;
    // Both long tools live in the world pass. Keep the back fingers
    // behind the handle when they wrap around it.
    const workingTool=player?.broomPose&&!player.broomPose.occupied||plunge?.kind==='plunge'||
      gameplay?.selected==='plunger'&&gameplay.drawer?.drawnSlot!=null;
    let seatedHandsInWorld=Boolean(!asTeacher&&workingTool);
    const tongView=!asTeacher&&hands.group.visible&&hands.frameTongs(camera,player?.clampId!=null?pupilRecords[player.clampId]?.actor?.bones:null);
    const lifted=captureMotionKind(player)==='carried';
    const poseTime=gameplay?.actorsFrozenAt??gameTime;
    const performing=!asTeacher&&(lifted
      ?gestureView.struggle(Math.max(0,poseTime-(pupilRecords[player.id]?.motionAt??poseTime)),camera.aspect)
      :player?.gesture&&gestureView.apply(player.gesture,gameTime,camera.aspect,player.pitch));
    if(!tongView&&!performing&&player?.seated&&!player.onBed&&!player.caught&&viewHands.group.visible){
      const item=viewHands.getItemState(),local=pupilRecords[player.id];
      const actor=asTeacher?teacher:local?.actors.get(local.variant);
      const studyPen=!asTeacher&&(player.penWriting||player.penTwirling)&&item.active==='pen'&&item.visible?actor?.group.getObjectByName('school-writing-pen'):null;
      const studyBook=!asTeacher&&!item.visible?gripBook:null;
      seatedHandsInWorld=alignment.apply(actor,viewHands.getProp(item.active),item.active==='pen'?'right':'left',{
        pen:studyPen?.parent.visible?studyPen:null,twirling:player.penTwirling,book:studyBook,
        sheet:studyPen?deskBooks.get(player.seatId):null,view:asTeacher?null:studentView,
        rest:!asTeacher&&!item.visible&&!studyBook&&!player.drawerOpen&&!player.officeChair&&!player.mapActivity
      });
    }
    // Sitting can move both the hand and its food just for this draw.
    // Sample that final pose before the alignment is restored.
    if(gameplay)itemEffects50.update(gameplay,!asTeacher&&hands.group.visible&&player?.eating?hands.getProp(gameplay.selected):null);
    const atPage=seatedHandsInWorld&&!asTeacher&&player?.seated&&!player.drawerOpen&&!player.officeChair&&!gripBook&&!isNightFloor();
    const writingTool=player?.penWriting||gameplay?.exam?.mode==='paper'?hands.getProp('pen'):null;
    const bookPads=updatePageContact(atPage&&deskBooks.get(player.seatId)?.visible?studentSeatHands:null,writingTool);
    const examPads=variants.upper.updateExamContact(atPage&&mapVariant==='exam'?studentSeatHands:null,writingTool);
    handShadows.end(examPads??bookPads);
    firstPersonView.occludeWithBook(!seatedHandsInWorld&&gameplay&&hands.group.visible?gripBook:null);
    rigidProps.sync();markStage('instances');
    const renderStart=performance.now();updateAverage+=(renderStart-cpuStart-updateAverage)*.08;renderer.info.reset();
    if(mirror){
      if(player?.id===-1&&player.visible!==false&&!player.hiddenInShadow&&!player.invisible)reflectedSelf=teacherRoot;
      mirror.render(renderer,scene,camera,reflectedSelf,{mobile:mobileRendering,glassInView,smokes:gameplay.smokes,beams:surveillanceView.beams});
      renderer.info.reset();
    }
    // A desk or partition hides the seated player's hands at the same depth as a classmate's.
    if(seatedHandsInWorld)scene.add(firstPersonView.anchor);
    const restoreCarry=carryView&&!seatedHandsInWorld?stageCarry(carryView,firstPersonView.scene):null;
    try{
      stageGestureShadow();
      // Sample the beam after the patrol lamp and live door poses update.
      smokeEffects.update(gameplay?.smokes||[],gameplay,variants.light,renderLayout);
      smokeEffects.render(scene,camera,quality,surveillanceView.beams,Boolean(gameplay)&&!isNightFloor());
      sceneDrawCalls=renderer.info.render.calls;sceneTriangles=renderer.info.render.triangles;
      itemOutline.render(camera,seatedHandsInWorld?viewHands.group:null);
      // The teacher's beam originates at eye height for aiming. Their own
      // hands are behind the torch lens, while students can enter its beam.
      if(gameplay&&!seatedHandsInWorld)firstPersonView.render(asTeacher?variants.light:null);
    }finally{
      restoreGestureShadow();restoreCarry?.();
      if(seatedHandsInWorld)firstPersonView.scene.add(firstPersonView.anchor);
      gestureView.restore();alignment.restore();sceneGrip.restore();
    }
    staminaVision.render(gameplay,dt);surveillanceView.render(now);
    workshopCut?.render(gameplay,now,motion);
    if(gameplay&&now-lastHandsDebug>200){lastHandsDebug=now;const handDebug=(viewRole()==='teacher'?teacherHands:hands).getDebug?.();canvas.dataset.handsDebug=JSON.stringify({...handDebug,gameTime,cameraPitch:playerEuler.x*-1,entryTime,bodyLocked:firstPersonMotion?.locked,bodyYaw:firstPersonMotion?.bodyYaw,crawlBlend:firstPersonMotion?.crawlBlend,walkAmount:firstPersonMotion?.amount});}
    frameAverage+=(dt*1000-frameAverage)*.08;renderAverage+=(performance.now()-renderStart-renderAverage)*.08;
    // Performance work must not silently lower the selected image quality.
    if(now-lastDebugTime>1000){lastDebugTime=now;const stats={stages:profile?stageTimes:undefined,frameMs:Number(frameAverage.toFixed(2)),renderMs:Number(renderAverage.toFixed(2)),updateMs:Number(updateAverage.toFixed(2)),visibleStudents:pupilRecords.filter(r=>r.group.visible).length,rigidBatches:rigidProps.batchCount,rigidSources:rigidProps.sourceCount,drawCalls:sceneDrawCalls,triangles:sceneTriangles,totalDrawCalls:renderer.info.render.calls,totalTriangles:renderer.info.render.triangles,pixelRatio:renderer.getPixelRatio(),renderWidth:canvas.width,renderHeight:canvas.height,mobile:mobileRendering,renderScale:renderBudget.scale,quality,fov:camera.fov,fatigue:staminaVision.diagnostics().intensity,gameplay:Boolean(gameplay),teacherPhase:gameplay?lastTeacherPhase:null,seats:currentSeats.length,player:gameplay?{x:camera.position.x,z:camera.position.z,y:camera.position.y}:null};canvas.dataset.sceneDebug=JSON.stringify(stats);canvas.dataset.frameMs=String(stats.frameMs);canvas.dataset.drawCalls=String(stats.drawCalls);}
  }
  let entryWarmTimer=0;
  function warmAfterEntry(){
    if(!alive||!renderActive)return;
    entryPrints?.start();
    if(!corridorEntry)return;
    restoreOfficeBoardGrain(surfaces?.board);
    if(!classAssetsReady)prepareClassAssets().catch(error=>console.warn('Class assets pending',error));
  }
  function setActive(value){
    const next=Boolean(value)&&alive;if(next===renderActive)return;
    renderActive=next;canvas.dataset.renderActive=String(next);cancelAnimationFrame(frame);frame=0;
    clearTimeout(entryWarmTimer);
    if(next){
      last=performance.now();resize();frame=requestAnimationFrame(render);
      // Leave the first drawn frames to the controls. Joining a lesson or ringing
      // the bell still prepares the needed class immediately through prepareEntry.
      entryWarmTimer=setTimeout(warmAfterEntry,350);
    }
  }
  setSeats(currentSeats,true);
  canvas.dataset.renderActive=String(renderActive);
  // A hidden room enters through setGameplay. Building the entire attract-mode
  // class here would skin pupils and upload textures for a frame nobody sees.
  if(renderActive){
    updatePupils(null,0,0);
    renderer.render(scene,camera);
    frame=requestAnimationFrame(render);
  }
  let entryGraphicsPrimed=false;
  function primeEntryGraphics(){
    if(entryGraphicsPrimed||!alive||renderActive||gameplay||!canvas.hidden)return;
    entryGraphicsPrimed=true;
    // A single draw on the hidden game canvas pays the actual corridor's GPU upload
    // and shader compilation during menu idle time. No input or game clock runs here.
    const view=camera.clone();
    view.position.set(STUDENT_ENTRY.x,1.53,STUDENT_ENTRY.z);
    view.lookAt(STUDENT_ENTRY.x,1.53,STUDENT_ENTRY.z-1);
    renderer.render(scene,view);
  }
  onReady?.();
  return {
    setGameplay,setMap,setSeats,setActive,primeEntryGraphics,prepareEntry,prepareClassAssets,get classAssetsReady(){return classAssetsReady;},
    getRolePreviews:appearance=>resolveTeacherAppearance(appearance)==='doubao'?getDoubaoPreviews():getRolePreviews(),
    getDrawerLook(state){
      const player=state.player;
      if(!player.officeChair&&(player.onBed||['toilet','dorm','bus','pool','playground'].includes(mapKind(state.map))))return null;
      const office=player.officeChair?(campus.officeDrawers.get(player.officeDeskId)||campus.officeDrawer):null;
      const tray=drawerHandTarget({player,drawer:state.drawer,seats:currentSeats,map:state.map,amount:1,geometry:office?.userData.handTarget});
      if(!tray)return null;
      const forward=Math.max(.04,-tray.centerZ-tray.depth*.16);
      return {yaw:(player.seatYaw||0)+Math.atan2(-tray.centerX,forward),
        pitch:Math.atan2(firstPersonEyeHeight(player,state.role)-tray.floor-.045,Math.hypot(tray.centerX,forward))};
    },
    isDeskSliding:()=>firstPersonDrawer?.handle?.slide>0&&firstPersonDrawer.handle.slide<1,
    getAimedComputer:()=>aimedComputer,getComputerFrame:monitorFrame,setComputerHover:(id,app)=>screenContent.setHover(id,app),
    getComputerPlayback:()=>(screenContent.getPlayback?.()??{playing:false,visible:false,mediaTime:0}),
    playWorkshopUltimate(event){
      if(!gameplay?.workshop||gameplay.stage!=='class'||event.kit!==gameplay.workshop.kit)return;
      if(!workshopCut)workshopCut=createWorkshopCut(renderer,kit=>{
        if(kit==='teacher'){
          const actor=teacher?.createClone();
          if(actor)setWorkshopTeacher(actor,true);
          return actor;
        }
        if(!importedStudents.has(kit))return;
        const actor=importedStudents.createStudent({variant:kit,seated:false,seed:4});
        setWorkshopUniform(actor,true);setWorkshopHead(actor,true);
        return actor;
      });
      workshopCut.start(event,gameplay);
    },
    playWorldEffect(event){if(event.type==='chalk-hit')chalkPowder.emit(event);else supplyView.emit(event);},
    getHoveredSlot:()=>pickDrawerSlot(),getInteraction,liftKeyAt,
    playFeedback(kind){if(!gameplay)return;feedbackKind=kind;feedbackTime=kind==='caught'?.55:kind==='chalk'?.22:['complete','bell','help'].includes(kind)?.4:0;flashMat.color.set(kind==='chalk'?'#fcf6dc':'#ffd4a1');},
    setPicture(light,shade,colour){dayPicture.set(light,shade,colour);},
    setQuality(value){const next=initialQuality(value,mobileRendering);if(next!==quality){renderBudget.reset();if(next==='low')dayPicture.bind(scene);}quality=next;const size=Math.min(renderer.capabilities.maxTextureSize,quality==='low'?1024:quality==='ultra'&&!mobileRendering?3072:2048);if(sun.shadow.mapSize.x!==size){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(size,size);sun.shadow.needsUpdate=true;}setNightShadows(Boolean(gameplay)&&isNightFloor());resize();},
    setMotion(value){motion=Boolean(value);},
    setMode(value){mode=value;pupilRecords[27].lastUpdate=-Infinity;},
    setCharacter(value){const record=pupilRecords[PLAYER_SEAT],variant=STUDENT_VARIANTS.includes(value)?value:'boy';if(record.variant===variant)return;record.variant=variant;record.glasses=variant==='glasses';record.lastUpdate=-Infinity;record.lastMood='';canvas.dataset.playerCharacter=variant;},
    tour(value){tourEnabled=Boolean(value);if(!tourEnabled){dragYaw=0;dragPitch=0;}canvas.style.cursor=tourEnabled&&!gameplay?'grab':'';},
    dispose(){rims.dispose();supplyView.dispose();workshopCut?.dispose();patrolFX?.dispose();workshopFX?.dispose();clearTimeout(entryWarmTimer);contacts.mesh.dispose();carryCuff.dispose();writingCuff.dispose();playerNames.dispose();mapActivityView.dispose();schoolFinish.dispose();customHandAnimation.dispose();rolePortraits?.dispose();staminaVision.dispose();chalkPowder.dispose();surveillanceView.dispose();itemEffects50.dispose();bubbleEffects.dispose();rigidProps.dispose();variants.dispose();smokeEffects.dispose();itemOutline.dispose();for(const record of pupilRecords)for(const actor of record.actors.values())actor.dispose?.();teacher?.dispose?.();alive=false;cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('pointermove',move);canvas.removeEventListener('pointerdown',down);window.removeEventListener('pointerup',up);const geometries=new Set(),mats=new Set();for(const tree of [scene,firstPersonView.scene])tree.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>mats.add(m));});geometries.forEach(g=>g.dispose());assets.forEach(a=>a.dispose?.());materials.forEach(m=>m.dispose());mats.forEach(m=>m.dispose());renderer.dispose();}
  };
}
