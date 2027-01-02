import {createHallSigns} from './hall-details449.js?v=campus-449&rev=465';
import {createHallPrints} from './hall-signs448.js?v=campus-448&rev=450';
import {createCleanupView} from './cleanup-view215.js?v=campus-334&rev=465';
import {createBusRoom} from './bus-room86.js?v=campus-299&rev=465';
import {createPoolRoom} from './pool-room.js?v=campus-299&rev=465';
import {VisibleGroup} from './visible-group158.js?v=campus-117&rev=158';
import {mountCooler} from './field-fixtures116.js?v=campus-334&rev=465';
import {mountFieldRadio,mountSchoolRadio} from './radio-model93.js?v=campus-334&rev=465';
import {createUpperFloorView} from './upper-floor-view85.js?v=campus-334&rev=465';
import {createToiletRoom} from './toilet-room70.js?v=campus-299&rev=465';
import {createDormRoom} from './dorm-room70.js?v=campus-299&rev=463';
import {createPlaygroundRoom} from './playground-room70.js?v=campus-334&rev=465';
import {diningPlanForSeats} from './hotpot-layout70.js?v=campus-298&rev=424';
import {createHotpotRoom} from './hotpot-room70.js?v=campus-334&rev=465';
import {placeFurniture67,hasComputer67,MONITOR67} from './furniture-assets67.js?v=campus-99';
import * as T from './vendor/three.module.js';
import {advanceDeskDrawer} from './drawer-hand-target58.js?v=campus-334&rev=465';
import {buildLaptop55,buildComputerDrawer55,computerDrawerMaterials} from './computer-hardware55.js?v=campus-334&rev=465';
import {createComputerChair} from './computer-chair273.js?v=campus-273&rev=330';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import {CLASSROOM,SEATS,MAX_CAMPUS_SEATS,TEACHER_EYE_HEIGHT,OFFICE,LAB_LAPTOP,LAB_MONITOR,LAB_DIVIDER,mapKind,floorHeight} from './classroom-layout.js?v=campus-334&rev=465';
// Static baking puts the divider strips and writing surface in workstation
// coordinates. Reuse those coordinates across all instances and seat layouts.
function labBounce(material,desk,imported=false){
 const prepare=material.onBeforeCompile,cacheKey=material.customProgramCacheKey();
 const divider=LAB_DIVIDER;
 material.onBeforeCompile=function(shader,renderer){
  prepare.call(this,shader,renderer);
  shader.uniforms.labExtents={value:new T.Vector4(divider.side,divider.depth*.5,divider.bottom,divider.top)};
  shader.uniforms.labScreenZ={value:LAB_MONITOR.forward};
  const varying='varying vec3 stationPoint;\n';
  shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstationPoint=position;');
  shader.fragmentShader=varying+'uniform vec4 labExtents;uniform float labScreenZ;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float sideRoom=max(0.,labExtents.x-abs(stationPoint.x));
   float backRoom=max(0.,labExtents.y-stationPoint.z);
   float screenDistance=abs(stationPoint.z-labScreenZ);
   ${desk?`// The stand interrupts the diffuse return from the upper partitions.
    vec2 d=max(vec2(0.),vec2(abs(stationPoint.x),screenDistance)-vec2(.145,.109));
    float baseContact=1.-smoothstep(.0,.084,length(d));
    vec2 keyEdge=max(vec2(0.),abs(stationPoint.xz-vec2(-.08,-.19))-vec2(.284,${imported?'.094':'.074'}));
    float keyContact=1.-smoothstep(.0,.035,length(keyEdge));
    float mouseContact=1.-smoothstep(.70,1.55,length((stationPoint.xz-vec2(${imported?'-.46':'.39'},-.18))/vec2(.034,.071)));
    // The hood above the stand casts a broad return shadow. It fades
    // towards the front of the desk, before reaching the keyboard.
    float hood=(1.-smoothstep(.19,.51,abs(stationPoint.x)))*(1.-smoothstep(.00,.29,screenDistance));
    diffuseColor.rgb*=1.-.36*hood;
    float surround=smoothstep(.0,.125,min(sideRoom,backRoom));
    diffuseColor.rgb*=mix(.44,1.02,surround)*(1.-.56*baseContact)*(1.-.48*max(keyContact,mouseContact));`:`
    float height=smoothstep(labExtents.z,labExtents.w,stationPoint.y);
    float corner=1.-smoothstep(.005,.283,max(sideRoom,backRoom));
    float behind=1.-smoothstep(.0,.34,backRoom);
    float nearScreen=1.-smoothstep(.02,.43,screenDistance);
    float openFace=smoothstep(labScreenZ-.32,labScreenZ+.16,stationPoint.z);
    float occlusion=(.56*corner+.24*behind+.26*openFace)*(1.-.59*height);
    diffuseColor.rgb*=mix(.90,1.15,height)*(1.-.65*occlusion);
    float edge=max(sideRoom,backRoom);
    diffuseColor.rgb+=vec3(.026,.026,.024)*nearScreen;
    diffuseColor.rgb*=.82+.18*smoothstep(.0,.047,min(labExtents.y+stationPoint.z,edge));`}
  `);
  if(!desk){
   // Each strip is still a closed box for picking. Ignore its horizontal
   // end faces so the adjacent strips read as one sheet of glass.
   // A normal in view space already includes the workstation's rotation.
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    if(abs(dot(normal,viewMatrix[1].xyz))>.98)discard;
    float labGlance=1.-clamp(abs(dot(normal,normalize(vViewPosition))),.0,1.);
    // Thin, angled reflection on clear panes. Frost is diffuse, so
    // the four bands remain distinct even from the end of the aisle.
    float glint=labGlance*labGlance;
    diffuseColor.a+=.31*(1.-diffuseColor.a)*glint;
    diffuseColor.rgb+=vec3(.08,.09,.10)*glint;`);
  }
 };
 material.customProgramCacheKey=()=>cacheKey+(desk?'-lab-top-'+imported:'-lab-etched');
}
export function createRoomVariants({daylight,scene,box,rounded,mat,texture,bakeStatic,batchHardware,boardInk,finishes={},vegetables=null,drawerRecords=null,screenContent=null,officeScreens=new Map(),coachFixtures}){
 const hallPrints=createHallPrints();
 const signs=createHallSigns({scene,box,mat,rounded,bakeStatic,hallPrints});
 const upper=createUpperFloorView({hallPrints,daylight,scene,box,mat,texture,bakeStatic,drawerRecords,finishes});
 const builders={
  cleanup:parent=>createCleanupView(parent),
  bus:parent=>createBusRoom({outing:hallPrints.outing,scene:parent,box,rounded,mat,texture,bakeStatic,boardInk,finishes,...coachFixtures}),
  hotpot:parent=>createHotpotRoom({daylight,parent,box,rounded,mat,texture,bakeStatic,finishes,dining:hallPrints.dining,outing:hallPrints.outing,vegetables,seats}),
  toilet:parent=>createToiletRoom({hallPrint:hallPrints.campus,daylight,parent,box,rounded,mat,texture,bakeStatic,batchHardware,finishes,layoutSeats:seats}),
  dorm:parent=>createDormRoom({hallPrint:hallPrints.hall,schoolPrint:hallPrints.school,parent,box,rounded,mat,texture,bakeStatic,finishes,boardInk}),
  pool:parent=>createPoolRoom({parent,box,rounded,mat,texture,bakeStatic,boardInk}),
  playground:parent=>createPlaygroundRoom({hallPrint:hallPrints.campus,parent,finishes,boardInk})
 };
 // Keep stable roots for raycasting and materials. A floor's furnishings are
 // built once when its elevator is called, or immediately on direct entry.
 const rooms={};
 for(const name of Object.keys(builders)){
  const root=new VisibleGroup();root.name='floor-'+name;root.visible=false;scene.add(root);
  rooms[name]={root,view:null};
 }
 function prepareFloor(name){
  const slot=rooms[name];if(!slot)return null;
  if(!slot.view){slot.view=builders[name](slot.root);slot.view.group.visible=slot.root.visible;}
  return slot.view;
 }
 let coolers=[],fieldRadio;
 const radioTools={box,rounded,mat,texture,bakeStatic},radio=mountSchoolRadio(scene,radioTools);
 const group=new VisibleGroup(),screens=new Map(),stations=new Map(),chairs=new Map(),drawers=new Map(),hardwareRoots=[];group.name='computer-lab-workstations';scene.add(group);group.visible=false;
 let laptop,teacherScreen,screenGeo,cableGeometry,hardwareBatch,chairModel,keyRow,labMonitorGeometry;
 // In the supplied lab footage (BV1bU1SzXEBm, 11:38 and 11:58), the
 // rectangular foot spans a little over one third of the bezel. The
 // monitor-v67 mesh has its case above .09 m and the foot below .035 m.
 // Refit the shell and stand once, keeping the screen plane and its
 // picking rectangle at the original resolution and world coordinates.
 function placeLabMonitor(display){
  const monitor=placeFurniture67(display,'monitor');
  const shell=monitor?.getObjectByName('monitor-surface');
  if(!shell?.isMesh)return;
  if(!labMonitorGeometry){
   labMonitorGeometry=shell.geometry.clone();
   const pos=labMonitorGeometry.attributes.position;
   for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),x=pos.getX(i),z=pos.getZ(i);
    // The source has a tall chin below the display. Fit the surround
    // to the live image, leaving a narrow dark reveal behind the metal.
    if(y>=.094){
     pos.setXY(i,x*(MONITOR67.width+.042)/.66,MONITOR67.y+(y-.2952)*(MONITOR67.height+.042)/.4024);
    }else if(y<.036)pos.setXYZ(i,x*.92,y*.58,z*.84);
    else pos.setXYZ(i,x*.38,.036*.58+(y-.036)*(.120-.036*.58)/.058,z*.84);
   }
   labMonitorGeometry.computeBoundingBox();
   labMonitorGeometry.computeBoundingSphere();
   labMonitorGeometry.computeVertexNormals();
  }
  shell.geometry=labMonitorGeometry;
 }
 function buildLab(){
  if(laptop)return;
  const labTop=texture(512,336,(c,w,h)=>{
   c.fillStyle='#d1caba';c.fillRect(0,0,w,h);
   let seed=94;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   for(let i=0;i<21000;i++){c.fillStyle=i%2?'rgba(70,85,80,.10)':'rgba(245,246,224,.19)';c.fillRect(rand()*w,rand()*h,1.1,1);}
   const shade=(x,y,r,dx,dy)=>{c.save();c.translate(x,y);c.scale(dx,dy);const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'rgba(41,53,52,.26)');g.addColorStop(.66,'rgba(42,55,54,.12)');g.addColorStop(1,'rgba(50,59,51,0)');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();};
   shade(w*.51,h*.70,51,1.5,.63);shade(w*.44,h*.24,58,1.85,.52);
  });
  // The top rail projects over the side plates. Put its contact shade in
  // the panel UVs, independent of the fine enamel grain and window lighting.
  const panelShade=texture(4,128,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   for(const [v,value] of [[0,143],[.025,198],[.17,251],[.44,255],[.78,245],[1,216]])g.addColorStop(v,`rgb(${value},${value},${value})`);
   c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  const drawerMaterials=computerDrawerMaterials(mat);
  const wire=mat('#343c39',{roughness:.82});
  cableGeometry=new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.13,.866,.19),new T.Vector3(.23,.87,.22),new T.Vector3(.256,.869,.277),new T.Vector3(.303,.869,.328),new T.Vector3(.314,.868,.346)]),10,.004,5,false);
  const shell=surfaceDetail(mat('#29292c',{roughness:.48}),'polymer');
  const keys=surfaceDetail(mat('#49494a',{roughness:.57}),'polymer',.8);
  const base=surfaceDetail(mat('#909ba9',{metalness:.35,roughness:.44}),'steel');
  const top=surfaceDetail(mat('#fff',{map:labTop,roughness:.60}),'polymer',.7);
  const trim=surfaceDetail(mat('#425366',{roughness:.62}),'polymer');
  const shadow=surfaceDetail(mat('#27353d',{roughness:.85}),'rubber');
  let keyFinish;
  const endPanel=surfaceDetail(mat('#1489b9',{map:panelShade,roughness:.51}),'enamel',1.18);
  const rail=surfaceDetail(mat('#144872',{roughness:.49}),'enamel');
  // The seated and aisle views show a light brushed face, unlike the dark
  // end channels and pedestal. Keep the GLB shell visible around the lip.
  // Long, soft window highlights run across the warm brushed frame.
  // Both pairs of bars sample the same strip. No extra overlay geometry.
  const reflection=texture(128,4,(c,w,h)=>{
   const ramp=c.createLinearGradient(0,0,w,0);
   for(const [u,v] of [[0,'#8f8075'],[.14,'#d4c5af'],[.28,'#f6f0dc'],[.45,'#bdad99'],[.76,'#a89a88'],[.97,'#857569'],[1,'#ad9b88']])ramp.addColorStop(u,v);
   c.fillStyle=ramp;c.fillRect(0,0,w,h);
  });
  const bezel=surfaceDetail(mat('#fff6e9',{map:reflection,metalness:.14,roughness:.42}),'steel',.84);
  daylight?.bind(bezel,'fixture');
  const frame=surfaceDetail(mat('#2e2926',{metalness:.29,roughness:.39}),'steel',.84);
  // BV1LsWj6eEEU 22:20–22:40. The neighbouring monitor and occupants
  // remain visible between the milky bands, including across paired desks.
  // Keep depth testing against the solid desk, frame and monitor. Writing
  // depth here would hide further strips submitted in the same instance batch.
  const frost=surfaceDetail(mat('#e5dbce',{transparent:true,opacity:.80,roughness:.75,depthWrite:false}),'polymer',.55);
  const stripe=mat('#ab9987',{transparent:true,opacity:.42,roughness:.39,depthWrite:false});
  for(const m of [top,trim,base,frost,stripe,endPanel])daylight?.bind(m,'fixture');
  frost.userData.campusReflection=.22;stripe.userData.campusReflection=.35;
  const imported=hasComputer67();
  labBounce(top,true,imported);labBounce(frost,false);labBounce(stripe,false);
  // Top of the home row in seat space. The supplied keyboard has lower
  // keycaps and a wider front rim than the fallback keyboard.
  keyRow=Object.freeze(imported?{top:.894,reach:.562}:{top:.901,reach:.535});
  chairModel=createComputerChair();
  const desktopMat=mat('#a2bec7',{emissive:'#85a0a7',emissiveIntensity:.25});screenGeo=new T.PlaneGeometry(imported?MONITOR67.width:.586,imported?MONITOR67.height:.326);
  for(let id=0;id<MAX_CAMPUS_SEATS;id++){
   const station=new T.Group();station.name=`computer-station-${id}`;group.add(station);stations.set(id,station);const hardware=new T.Group();station.add(hardware);hardwareRoots.push(hardware);
   const chair=chairModel.group.clone(true);chair.name=`computer-chair-${id}`;chairs.set(id,chair);group.add(chair);bakeStatic(chair);
   // Lab furniture replaces the ordinary yellow desktop, not a monitor pasted
   // over books. School desks keep their designed physical dimensions.
   rounded(top,[0,.83,0],[LAB_DIVIDER.width,.065,LAB_DIVIDER.depth],.018,null,hardware);box(trim,[0,.789,0],[1.18,.025,.77],null,hardware);
   for(const x of[-.53,.53]){rounded(base,[x,.41,.15],[.045,.78,.46],.008,null,hardware);rounded(shadow,[x,.024,.15],[.08,.045,.47],.008,null,hardware);}box(base,[0,.22,.33],[1.05,.04,.045],null,hardware);
   // 11:53 side view, 11:58 from the seat: four frosted bands with
   // clear margins at both ends. Only the uprights reach the top.
   const d=LAB_DIVIDER,bands=9,band=(d.top-d.bottom)/bands;
   for(const side of [-1,1]){
    const x=side*d.side;
    // 22:30 and 22:40. Paired end panels read as one blue return.
    // Recess both channels inside the desk depth. Even the opposed backs
    // with a 4 mm joint must not share cap faces or overlap their glass.
    const post=.019;
    box(endPanel,[x,.414,0],[d.thickness,.806,d.depth],null,hardware);
    for(let i=0;i<bands;i++)box(i%2?frost:stripe,[x,d.bottom+(i+.5)*band,0],[d.thickness,band,d.depth-2*post],null,hardware);
    box(rail,[x,.844,0],[d.thickness,.054,d.depth-.008],null,hardware);
    for(const z of [-(d.depth-post)/2,(d.depth-post)/2])box(frame,[x,(d.bottom+d.top)/2,z],[d.thickness+.005,d.top-d.bottom+.002,post],null,hardware);
   }
   const backZ=(d.depth-d.thickness)/2,backWidth=2*d.side-d.thickness;
   for(let i=0;i<bands;i++)box(i%2?frost:stripe,[0,d.bottom+(i+.5)*band,backZ],[backWidth,band,d.thickness],null,hardware);
   box(rail,[0,.844,backZ-.004],[backWidth,.054,d.thickness],null,hardware);
   const m=LAB_MONITOR,display=new T.Group();display.position.set(0,m.deskTop,m.forward);display.scale.setScalar(m.scale);hardware.add(display);
   if(imported){
    placeFurniture67(hardware,'computer-tower',.35,.002,0);placeLabMonitor(display);
    // The narrow satin lip ends just behind the active screen. Keep the
    // existing case, UVs and display plane intact, including mouse picking.
    const {width,height,z}=MONITOR67,lip=.017;
    for(const side of [-1,1]){
     box(bezel,[side*(width+lip)*.5,m.screenY,z+.0025],[lip,height,.004],null,display);
     box(bezel,[0,m.screenY+side*(height+lip)*.5,z+.0025],[width+2*lip,lip,.004],null,display);
    }
    const keyboard=placeFurniture67(hardware,'keyboard',-.08,.8625,-.19)?.getObjectByName('keyboard-surface');
    if(keyboard?.isMesh){
     keyFinish??=surfaceDetail(mat('#525054',{map:keyboard.material.map??null,roughness:.54,side:keyboard.material.side}),'polymer',.65);
     keyboard.material=keyFinish;
    }
    placeFurniture67(hardware,'mouse',-.46,.8625,-.18);
   }else{
   rounded(shell,[.40,.43,.15],[.22,.50,.43],.013,null,hardware);box(shadow,[.40,.43,-.071],[.17,.43,.009],null,hardware);for(let k=0;k<5;k++)box(base,[.40,.32+k*.035,-.077],[.13,.009,.006],null,hardware);box(keys,[.40,.59,-.078],[.025,.025,.008],null,hardware);
   rounded(shell,[0,m.screenY,0],[.66,.40,.092],.018,null,display);box(base,[0,.095,0],[.075,.19,.075],null,display);rounded(base,[0,.011,0],[.32,.022,.20],.008,null,display);
   rounded(shell,[-.08,.88,-.19],[.58,.028,.16],.008,null,hardware);for(let r=0;r<3;r++)for(let k=0;k<11;k++)box(keys,[-.32+k*.046,.897,-.245+r*.045],[.035,.008,.029],null,hardware);rounded(shell,[.39,.886,-.18],[.08,.035,.12],.016,null,hardware);
   }
   hardware.add(new T.Mesh(cableGeometry,wire));
   rounded(wire,[.314,.864,.346],[.043,.007,.025],.003,null,hardware);
   // The screen sits in front of the bezel; it remains individually raycastable.
   const screen=new T.Mesh(screenGeo,desktopMat);screen.scale.setScalar(m.scale);screen.position.set(0,m.deskTop+m.scale*m.screenY,m.forward+m.scale*(imported?MONITOR67.z:-.048));screen.rotation.y=Math.PI;screen.userData.seatId=id;screen.userData.animated=true;station.add(screen);screens.set(id,screen);
   drawers.set(id,buildComputerDrawer55({parent:station,box,rounded,mat,id:`computer-drawer-${id}`,bakeStatic,materials:drawerMaterials}));
   bakeStatic(hardware);
  }
  laptop=buildLaptop55({parent:group,box,rounded,mat,...LAB_LAPTOP,bakeStatic});
  laptop.root.rotation.y=LAB_LAPTOP.yaw;teacherScreen=laptop.screen;
  hardwareBatch=batchHardware?.([...hardwareRoots,...chairs.values(),...Array.from(drawers.values(),d=>d.group)],scene);
  // Ray tests use the hidden sources and skip translucent materials.
  // Retain the original four blocking bands on those sources only. The
  // GPU instances keep their own etched material and the same transforms.
  if(hardwareBatch)for(const root of hardwareRoots)root.traverse(o=>{
   if(o.userData.rigidInstanceSource&&o.material===frost)o.material=frame;
  });
 }
 // The lab hardware is rigid. Its transforms only change with the seating
 // plan, floor visibility and actual drawer travel. Monitor pixels stay live.
 const activeScreens=new Map(),emptyScreens=new Map();
 let currentMap='classroom',seats=SEATS,hardwareDirty=false;
 function syncLab(){
  if(!hardwareDirty)return;
  hardwareBatch?.sync();hardwareDirty=false;
 }
 function setSeats(next){if(!Array.isArray(next)||!next.length||next.length>MAX_CAMPUS_SEATS)return;seats=next;
  if(next[0].map==='toilet'&&rooms.toilet.view&&rooms.toilet.view.pattern!==next[0].pattern){rooms.toilet.view.dispose();rooms.toilet.view=null;if(currentMap==='toilet')prepareFloor('toilet');}
  // Both directions share a pattern name. The elevator may have preloaded
  // the default plan before the destination's actual seat data arrived.
  if(next[0].map==='hotpot'&&rooms.hotpot.view&&rooms.hotpot.view.tables!==diningPlanForSeats(next).tables){
   rooms.hotpot.view.dispose();rooms.hotpot.view=null;
   if(currentMap==='hotpot')prepareFloor('hotpot');
  }
  hardwareDirty=true;activeScreens.clear();
  upper.setSeats(next);const active=new Set(next.map(s=>s.id));for(const[id,station]of stations){
   station.visible=active.has(id);
   if(station.visible&&screens.has(id))activeScreens.set(id,screens.get(id));
  }
  for(const[id,chair]of chairs)chair.visible=active.has(id);for(const s of seats){const station=stations.get(s.id);if(!station)continue;const yaw=s.yaw||0,height=floorHeight(s.deskX,s.deskZ,currentMap);const unit=s.unit??1;
   station.position.set(s.deskX,height,s.deskZ);station.rotation.y=yaw;station.scale.set(unit,1,unit);
   const chair=chairs.get(s.id);chair.position.set(s.x,height,s.z);chair.rotation.y=yaw;chair.scale.set(unit,1,unit);chair.updateMatrix();
  }
 }
 setSeats(seats);
 // A linear radial intensity profile modulates the existing shadowed
 // spotlight. One small lookup, shared by all views, no fullscreen pass.
 let reflector=null;
 function patrolProfile(){
  if(reflector)return reflector;
  const n=96,values=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
   const u=(2*(i%n)+1)/n-1,v=(2*Math.floor(i/n)+1)/n-1;
   const radius2=u*u+v*v;
   const strength=.21+.79*Math.exp(-3.35*radius2);
   values.fill(Math.round(255*strength),4*i,4*i+3);
   values[4*i+3]=255;
  }
  reflector=new T.DataTexture(values,n,n);
  reflector.name='dorm-reflector';
  reflector.magFilter=reflector.minFilter=T.LinearFilter;
  reflector.needsUpdate=true;
  return reflector;
 }
 const light=new T.SpotLight('#fff4d5',75,17,.43,.65,1.4);light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.bias=-.001;scene.add(light,light.target);light.visible=false;
 // Faint spill from the high windows in the outage room (BV1LsWj6eEEU
 // 12:20). Use the middle of the two outer pairs of bays. Each falloff
 // ends before the opposite wall. Only the moving torch casts a shadow.
 const windowSpill=new T.Group();windowSpill.name='blackout-window-spill';
 windowSpill.visible=false;scene.add(windowSpill);
 const bayDepth=(CLASSROOM.maxZ-CLASSROOM.minZ)/6;
 for(const bay of [1,4]){
  const z=CLASSROOM.minZ+(bay+.5)*bayDepth,x=CLASSROOM.minX+.10;
  const spill=new T.SpotLight('#ffe8ca',1.70,8.5,.76,.94,1.55);
  spill.position.set(x,3.22,z);
  spill.target.position.set(x+4.08,.875,z-.98);
  windowSpill.add(spill,spill.target);
 }
 function updateDrawers(state,dt=0){
  const player=state?.player,localSeat=player?.seated&&!player.caught&&!player.officeChair?player.seatId:null;
  const openSeats=new Set((state?.students||[]).filter(s=>s.id!==player?.id&&s.seated&&!s.caught&&!s.officeChair&&(s.drawerOpen??s.drawer?.open)).map(s=>s.seatId));
  if(localSeat!=null&&state?.drawer?.open)openSeats.add(localSeat);
  for(const[id,drawer]of drawers){
   const target=group.visible&&stations.get(id)?.visible&&openSeats.has(id)?1:0;
   advanceDeskDrawer(drawer,target,Math.max(0,dt));
   const z=-drawer.travel*drawer.open;
   if(drawer.group.position.z!==z){hardwareDirty=true;drawer.group.position.z=z;}
  }
 }
 return{group,upper,get keyRow(){return keyRow;},cleanTargets:s=>rooms.cleanup.view?.targets(s)||[],get bus(){return prepareFloor('bus');},get hotpot(){return prepareFloor('hotpot');},get toilet(){return currentMap==='bus'?rooms.bus.view.restroom:prepareFloor('toilet');},get dorm(){return prepareFloor('dorm');},get playground(){return prepareFloor('playground');},
  get vendingTargets(){return prepareFloor('playground').vendingTargets;},
  get fieldPackets(){return currentMap==='playground'?rooms.playground.view?.fieldPackets:null;},
  coolerLid:(i=0)=>coolers[i]?.root,coolerTarget:i=>coolers[Math.floor(i/3)]?.slots[i%3],radioTarget(map){if(map!==currentMap)return null;return map==='playground'?fieldRadio:radio.target.visible?radio.target:null;},specialRoots:[upper.root,...Object.values(rooms).map(s=>s.root)],
  cabinetFor(id){if(currentMap==='bus')return rooms.bus.view.cabinets.get(id)||rooms.bus.view.restroom.cabinets.get(id);return mapKind(currentMap)==='toilet'?rooms.toilet.view.cabinets.get(id):mapKind(currentMap)==='dorm'?rooms.dorm.view.cabinets.get(id):null;},
  seatTarget(id){if(mapKind(currentMap)==='computer')return chairs.get(id);if(currentMap==='bus')return rooms.bus.view.chairs.get(id)||rooms.bus.view.restroom.seats.get(id)?.target;if(currentMap==='pool')return rooms.pool.view?.seatTargets.get(id);return mapKind(currentMap)==='toilet'?rooms.toilet.view.seats.get(id)?.target:mapKind(currentMap)==='dorm'?rooms.dorm.view.beds.get(id)?.target:null;},screens,stations,chairs,drawers,hardwareRoots,get teacherScreen(){return teacherScreen;},light,setSeats,updateDrawers,
  setMap(map){
   currentMap=map;const kind=mapKind(map);signs.show(kind);if(kind==='computer')buildLab();
   const active=prepareFloor(kind);
   for(const [name,slot] of Object.entries(rooms)){
    slot.root.visible=name===kind;
    if(slot.view)slot.view.group.visible=slot.root.visible;
   }
   if(kind==='bus')active.setActive(true);
   if(kind==='playground'&&!fieldRadio)fieldRadio=mountFieldRadio(active.group,radioTools);
   if(kind==='playground'&&!coolers.length)coolers=active.layout.coolers.map((cart,id)=>mountCooler(active.group,radioTools,cart,id,active.cartPrint,active.coolerFoam,active.fieldPackets));
   windowSpill.visible=kind==='night';
   // The handheld beam has a small core and a long penumbra. Keep the
   // outage classroom's eye-mounted torch independent of this profile.
   const patrol=kind==='dorm';
   light.map=patrol?patrolProfile():null;
   light.color.set(patrol?'#fff4e4':'#fff4d5');
   light.angle=patrol?.426:.43;
   light.penumbra=patrol?.93:.65;
   light.decay=patrol?.905:1.4;
   light.intensity=patrol?66:75;
   light.shadow.normalBias=patrol?.008:0;
   upper.setMap(map);group.visible=kind==='computer';light.visible=kind==='night'||kind==='dorm';setSeats(seats);syncLab();
  },
  update(state,dt=0){
   radio.update(state,currentMap);
   if(state?.elevator?.phase==='travel'){if(state.elevator.targetMap==='computer')buildLab();else prepareFloor(state.elevator.targetMap);}
   if(group.visible)syncLab();
   if(upper.root.visible)upper.update(state,dt);
   const active=rooms[currentMap]?.view;
   if(active){
    if(currentMap==='playground'){
     fieldRadio.userData.update(state,dt);
     active.update(state?.sceneElapsed??state?.elapsed??0,state?.vendingStock,state?.posts,state?.seed,state?.fixtureUse,state?.player);
     coolers.forEach((cart,i)=>cart.update(state?.coolerSlots?.slice(i*3,i*3+3),state?.coolerLids?.[i]??(i===0&&state?.coolerOpen),dt));
    }
    else if(currentMap==='hotpot')active.update(state?.elapsed||0,state?.hotpots||[]);
    else active.update(state||{},dt);
   }
   screenContent?.update(state,group.visible?activeScreens:emptyScreens,group.visible?teacherScreen:null,officeScreens);
   // The lobby still has a teacher spawn in the snapshot. It has no
   // patrol lamp. Re-evaluate on every step, including after a round reset.
   const t=state?.teacher;
   light.visible=(currentMap==='night'||currentMap==='dorm')&&
    (state?.stage??'class')==='class'&&!!t&&t.visible!==false&&t.torchOn!==false&&
    !state.officeLocked&&!(state.officeDoorClosed&&t.z<=OFFICE.doorZ);
   if(light.visible){
    const pitch=state?.role==='teacher'?state.player.pitch:(t.pitch??.08);
    const height=TEACHER_EYE_HEIGHT+floorHeight(t.x,t.z,state?.map);
    const sx=Math.sin(t.yaw),sz=Math.cos(t.yaw);
    if(currentMap==='dorm'){
     // In the camera basis, a torch below and to the left throws a
     // visible shadow beyond each post. Converge on the aisle at 3 m.
     const cp=Math.cos(pitch),sp=Math.sin(pitch);
     const forward=.20*cp-.14*sp;
     light.position.set(t.x+.12*sz+forward*sx,height-.14*cp-.20*sp,t.z-.12*sx+forward*sz);
     light.target.position.set(t.x+3*cp*sx,height-3*sp,t.z+3*cp*sz);
    }else{
     light.position.set(t.x,height,t.z);
     light.target.position.set(t.x+sx*6,height-Math.tan(pitch)*6,t.z+sz*6);
    }
   }
  },dispose(){signs.dispose();windowSpill.removeFromParent();radio.dispose();upper.dispose();for(const slot of Object.values(rooms)){slot.view?.dispose();slot.root.removeFromParent();}hallPrints.dispose();screenContent?.dispose();hardwareBatch?.dispose();chairModel?.dispose();labMonitorGeometry?.dispose();screenGeo?.dispose();cableGeometry?.dispose();laptop?.screen.geometry.dispose();reflector?.dispose();light.shadow.map?.dispose();}
 };
}
