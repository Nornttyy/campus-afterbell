import {bindAlcoveFloor,createAlcoveLight} from './daylight-picture415.js?v=campus-415&rev=421';
import {createSchoolDoorLeaf} from './school-door-leaf393.js?v=campus-393&rev=393';
import {fitFieldLanding,bindLandingFloor} from './lift-landing377.js?v=campus-377&rev=423';
import {platformGeometry,platformFinish} from './teaching-platform336.js?v=campus-336&rev=347';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import {courtyardBlocks,createCampusSkyline} from './campus-skyline284.js?v=campus-284&rev=284';
import {createWallFinish,drawWashroomTiles,wallRuns,DORM_SKIRT} from './wall-finish190.js?v=campus-296&rev=423';
import {DORM_CORRIDOR_SOLIDS} from './dorm-layout70.js?v=campus-299&rev=424';
import {createBoardInk} from './board-ink93.js?v=campus-93&rev=196';
import {makeOfficeFloor,fitOfficeInterior,staffroomFinish} from './staff-office92.js?v=campus-289&rev=383';
import {cloneFurniture67,placeFurniture67} from './furniture-assets67.js?v=campus-99';
import {INTERACTION_SECONDS} from './item-rules50.js?v=campus-117';
import {createSchoolDoorMotion,copySchoolDoorMotion,setSchoolDoorTargets,advanceSchoolDoors,schoolDoorSnapshot} from './school-door-motion65.js?v=campus-92&rev=334';
import {fitPrint} from './print-fit191.js?v=campus-117&rev=191';
import * as T from './vendor/three.module.js';
import {createCampusWallProps} from './campus-wall-props54.js?v=campus-334&rev=424';
import {buildDesktop55} from './computer-hardware55.js?v=campus-334&rev=424';
import {surfaceHeight,drawBoardSurface,setWallSurfaceUV,addWallContact} from './surface-materials.js?v=campus-270&rev=270';
import {createFluorescentLighting} from './fluorescent-lighting262.js?v=campus-290&rev=415';
import {createClassroomDaylight} from './classroom-daylight88.js?v=campus-334&rev=424';
import {FIELD_LANDING,CLASS_TURN,turnedClass,hasWideCourtyard,LIFT_ALCOVE,ALCOVE_ENTRY,ALCOVE_STORAGE,REAR_CLASS_CABINET,PARTITIONS,DOORS,LECTERN,ELEVATOR_ENABLED,CORRIDOR,OFFICE as OFFICE_WORLD,OFFICE_DESKS as OFFICE_WORLD_DESKS,campusFloor,CLASSROOM,CEILING_HEIGHT,TIERED_CEILING_HEIGHT,teachingRoomHeight,PODIUM,START_BELL_POSITION,ROLE_LOCKER,mapKind,floorTiles,lectureRisers,TIER_STEPS} from './classroom-layout.js?v=campus-334&rev=424';
import {buildLiftCabin} from './lift-cabin376.js?v=campus-376&rev=424';
import {END_ORIGIN,endPoint,officeOffset,officePlan as OFFICE,liftPlan as LIFT,officeDeskPlans as OFFICE_DESKS,officeChairPlans as OFFICE_CHAIRS,officeBoardPlan as OFFICE_BOARD,officeShelfCenters,officeBinPlan} from './campus-ends.js?v=campus-101&rev=380';
const [OFFICE_DESK]=OFFICE_DESKS,[OFFICE_CHAIR]=OFFICE_CHAIRS;

// Editable architecture based on the observed classroom/corridor, not a flat photo.
export function buildReferenceCampus({room,scene,M,mat,box,rounded,cylinder,mesh,texture,assets,materials,floorMat,surfaces=null,artwork={},bakeStatic=()=>{}}){
 const classWidth=CLASSROOM.maxX-CLASSROOM.minX,classMidX=(CLASSROOM.minX+CLASSROOM.maxX)/2,westWallX=CLASSROOM.minX-.10,corridorWidth=CORRIDOR.maxX-CORRIDOR.minX,corridorLength=CORRIDOR.maxZ-CORRIDOR.minZ,corridorMidX=(CORRIDOR.minX+CORRIDOR.maxX)/2,corridorMidZ=(CORRIDOR.minZ+CORRIDOR.maxZ)/2,liftOffset=LIFT.maxZ+.20-CLASSROOM.minZ;
 const enclosure=new T.Group();enclosure.name='classroom-cutaway-walls';scene.add(enclosure);
 const ends=new T.Group();ends.name='campus-end-rooms';ends.position.set(END_ORIGIN.x,0,END_ORIGIN.z);ends.rotation.y=Math.PI;enclosure.add(ends);
 const bellZ=START_BELL_POSITION.z;
 const plaster=surfaces?.wall||texture(512,512,(c,w,h)=>{c.fillStyle='#e9e7dc';c.fillRect(0,0,w,h);let seed=71;for(let i=0;i<9000;i++){seed=(seed*16807)%2147483647;const x=seed%w;seed=(seed*16807)%2147483647;const y=seed%h;c.fillStyle=i%3?'rgba(119,119,100,.025)':'rgba(255,255,245,.13)';c.fillRect(x,y,1+i%2,1);}});
 const blue=mat('#748e8f',{metalness:.12,roughness:.48}),edge=mat('#aabdbb',{metalness:.18,roughness:.49}),cream=mat(surfaces?'#f2eee2':'#f6eddb',{map:plaster,bumpMap:surfaces?surfaceHeight(plaster,assets):null,bumpScale:.0007,roughness:.86}),glass=mat('#a9d9ea',{transparent:true,opacity:.23,depthWrite:false,roughness:.10});
 const sashPaint=mat('#748e8f',{metalness:.12,roughness:.48});
 const officeDay={value:true},classPane={get value(){return daylight.isClassroom;}};
 // Keep the glancing reflection independent of the scatter pass. Base
 // opacity applies at night, with a little more sky return during the day.
 glass.name='courtyard-clear-pane';
 glass.onBeforeCompile=shader=>{
  shader.uniforms.dayPane284=officeDay;shader.uniforms.classPane=classPane;
  shader.fragmentShader='uniform bool dayPane284,classPane;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(dayPane284){
    vec3 eye=normalize(vViewPosition);
    float grazing=1.-abs(dot(eye,normal));
    float up=dot(reflect(-eye,normal),viewMatrix[1].xyz);
    vec3 sheen=mix(vec3(.30,.51,.55),vec3(.59,.76,.80),smoothstep(-.2,.45,up));
    outgoingLight=mix(outgoingLight,sheen,.75);
    diffuseColor.a=opacity+.24+.26*grazing*grazing;
    vec3 windowPoint=cameraPosition-vViewPosition*mat3(viewMatrix);
    if(windowPoint.x>${(CORRIDOR.maxX-.08).toFixed(3)} && windowPoint.z>4.69){
     // The high panes take their colour from the sky. At eye level
     // the glass reflects the opposite wall without losing the view.
     outgoingLight=mix(vec3(.148,.303,.295),vec3(.27,.485,.58),smoothstep(1.67,3.55,windowPoint.y));
     diffuseColor.a=opacity+.47+.17*grazing;
    }
    if(classPane&&windowPoint.x<0.){
     // The upper panes reflect the ceiling, the lower panes pick up the
     // soft green of the opposite wall. Keep the courtyard visible.
     float transom=smoothstep(-.04,.36,up);
     outgoingLight=mix(vec3(.261,.349,.362),vec3(.418,.542,.568),transom);
     diffuseColor.a=opacity+.294+.085*transom+.162*grazing*grazing;
    }
   }
   #include <opaque_fragment>`);
 };
 glass.customProgramCacheKey=()=> 'courtyard-window383';
 // One sliding leaf in each four-light run has a clear sightline. Its
 // normal alpha blend leaves the scene coverage intact for the glass pass.
 const clearLeaf=mat('#a9d9ea',{transparent:true,opacity:glass.opacity,depthWrite:false,roughness:.10});
 clearLeaf.name='classroom-clear-sash';
 const officePaint=staffroomFinish(mat('#d7cfb6',{map:plaster,roughness:.91}),'wall',officeDay);
 const frostedGlass=mat('#a4d9eb',{transparent:true,opacity:.67,depthWrite:false,roughness:.38,metalness:0}),upperGlass=mat('#b2dce6',{transparent:true,opacity:.57,depthWrite:false,roughness:.38});
 const frameGroove=mat('#637a7b',{metalness:.10,roughness:.55}),frameLip=mat('#a6bfc4',{metalness:.18,roughness:.43}),windowCloth=mat('#467872',{side:T.DoubleSide,roughness:.95,vertexColors:true});
 // Hem lines belong to the cut of the fabric, so they use the original
 // curtain UVs while the much smaller woven yarn follows metres.
 windowCloth.map=texture(192,1344,(c,w,h)=>{
  c.fillStyle='#fff';c.fillRect(0,0,w,h);
  c.fillStyle='#dededc';
  c.fillRect(0,0,w,23);c.fillRect(0,h-15,w,15);
  for(const side of [0,w-8])c.fillRect(side,0,8,h);
  c.fillStyle='#bababa';
  for(const x of [8,w-9])c.fillRect(x,0,1,h);
  for(const y of [23,h-16])c.fillRect(0,y,w,1);
  c.fillStyle='#949995';
  for(let i=1;i<w;i+=4)for(const y of [20,h-13])c.fillRect(i,y,2,1);
  for(let i=1;i<h;i+=4)for(const x of [6,w-7])c.fillRect(x,i,1,2);
 });
 const seal=mat('#455c5a',{roughness:.8}),recess=mat('#879b95',{roughness:.82}),skirting=mat('#667d6c',{roughness:.72});
 const wallGreen=mat('#e3e2d3',{roughness:.78});addWallContact(cream);addWallContact(wallGreen);
 // One office pier is recessed 6 mm. Allow for its corridor face only;
 // the inner office surfaces sit another .21 m behind the boundary.
 const finish=createWallFinish(assets,{minX:CLASSROOM.minX-.12,maxX:CORRIDOR.maxX+.02,
  minZ:CORRIDOR.minZ-.01,maxZ:CORRIDOR.maxZ+.005},CLASSROOM);
 for(const paint of [cream,wallGreen,officePaint])finish.bind(paint);
 // The apron and header meet the piers on the same plane, with the
 // same plaster coordinates. Only the narrow reveal falls into shade.
 const revealPaint=mat(cream.color,{map:cream.map??null,bumpMap:cream.bumpMap,bumpScale:cream.bumpScale,
  roughness:cream.roughness,vertexColors:true});
 addWallContact(revealPaint);finish.bind(revealPaint);
 function windowWall(parent,x,z,width,y0,y1,inward,lower){
  const h=y1-y0,geo=new T.BoxGeometry(.20,h,width,1,4,4);
  const {position,normal,uv}=geo.attributes,tint=[];
  const reach=Math.min(h,.43);
  const levels=[0,.095*reach,.27*reach,.67*reach,h];
  const shade=lower?[.60,.70,.87,.986,1]:[.74,.89,.98,1,1];
  for(let i=0;i<position.count;i++){
   const k=Math.round((.5+(lower?-1:1)*position.getY(i)/h)*4);
   const dist=levels[k];
   const y=lower?y1-dist:y0+dist;
   const l=Math.round((position.getZ(i)/width+.5)*4);
   // Round the ends outwards by a micron. A Float32 half-span may
   // otherwise round inside the neighbouring pier on both sides.
   const u=[-.000001,.083,width/2,width-.083,width+.000001][l];
   position.setY(i,y-(y0+y1)/2);position.setZ(i,u-width/2);
   uv.setXY(i,z+u-width/2,y);
   const occlusion=l===0||l===4?0:1-shade[k];
   const tone=1-occlusion*(inward*normal.getX(i)>.5?1:.41);
   tint.push(tone,tone,tone);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));assets.add(geo);
  mesh(geo,revealPaint,[x,(y0+y1)/2,z],[1,1,1],null,parent).name=lower?'window-plaster-apron':'window-plaster-header';
 }
 const ceilingMaterial=new T.MeshStandardMaterial({color:'#dfd2c7',roughness:.93});materials.add(ceilingMaterial);
 const curtains=[],openings=[],hallLampCenters=[],sky=new T.MeshBasicMaterial({color:'#c9e8f5'});materials.add(sky);
 const washGlass=mat('#50d6e0',{emissive:'#2fbfc7',emissiveIntensity:.22,transparent:true,opacity:.81,depthWrite:false,roughness:.26});
 const washSteel=mat('#293f46',{roughness:.51,metalness:.1});
 const facades=[new T.Group(),new T.Group(),new T.Group(),new T.Group()];facades[0].name='high-classroom-windows';facades[1].name='tiered-low-classroom-windows';scene.add(...facades);facades[2].name='toilet-clerestory-windows';facades[3].name='hotpot-window-piers';for(const facade of facades.slice(1))facade.visible=false;
 // Kept detached until the caller has baked the common enclosure. They are
 // baked separately, then attached back to it so its menu cutaway still works.
 const cornice=new T.Group();cornice.name='ordinary-perimeter-moulding';
 const ceilingRig=new T.Group(),upperWalls=new T.Group();ceilingRig.name='classroom-ceiling-rig';upperWalls.name='tiered-upper-walls';upperWalls.visible=false;
 const B=(m,p,s,parent=room)=>{const object=box(m,p,s,null,parent);return surfaces&&m===cream?setWallSurfaceUV(object,assets):object;};
 // Only continuous upper walls: overlapping pier infills made coplanar flicker.
 const upperColumn=(x,z,w,d)=>{return B(cream,[x,(CEILING_HEIGHT+TIERED_CEILING_HEIGHT)/2,z],[w,TIERED_CEILING_HEIGHT-CEILING_HEIGHT,d],upperWalls);};
 // A recessed aluminium section, not a line painted on the glass. One shared
 // extrusion serves mullions and rails, with a real channel between the lips.
 const section=new T.Shape();for(const [i,p]of [[-.075,-.055],[.072,-.055],[.100,-.045],[.100,-.029],[.080,-.021],[.080,.021],[.100,.029],[.100,.045],[.072,.055],[-.075,.055]].entries()){if(i===0)section.moveTo(...p);else section.lineTo(...p);}section.closePath();
 const frameSection=new T.ExtrudeGeometry(section,{depth:1,steps:1,bevelEnabled:false});frameSection.translate(0,0,-.5);assets.add(frameSection);
 function profile(x,y,z,length,vertical,inward,parent){
  // Rotate the same section on the opposite wall; a negative scale would
  // invert its triangle winding when the scene is baked into static geometry.
  if(!vertical)x-=inward*.0163; // Horizontal rails sit in a separate glazing channel.
  const frame=mesh(frameSection,sashPaint,[x,y,z],[.75,.70,length],null,parent);frame.rotation.y=inward<0?Math.PI:0;if(vertical)frame.rotateX(Math.PI/2);
  const dims=vertical?[.005,length,.020]:[.005,.020,length];B(frameGroove,[x+inward*.061,y,z],dims,parent);
  const lip=vertical?[.006,length,.007]:[.006,.007,length],p=vertical?[x+inward*.076,y,z-.028]:[x+inward*.076,y-.028,z];B(frameLip,p,lip,parent);
 }
 function strip(x,z,w,d,parent,base=true,topParent=parent){
  // Reveal the inner trim face in front of the wall instead of coplanar with it.
  const tx=Math.abs(x-westWallX)<.001?x+.028:Math.abs(x-7.30)<.001?x-.028:x;
  if(topParent===ceilingRig)topParent=cornice;
  B(skirting,[tx,4.35,z],[w,.20,d],topParent);B(edge,[tx,4.47,z],[w,.035,d+.012],topParent);B(blue,[tx,4.235,z],[w,.035,d+.015],topParent);
  if(topParent===cornice){
   // A pitched green face catches the daylight differently from its narrow
   // underside. It projects into the room below the pale ceiling lip.
   const side=d>w,length=side?d:w,toward=side?(x<0?1:-1):(z<0?1:-1);
   const section=new T.Shape();section.moveTo(0,0);section.lineTo(.09,0);
   section.lineTo(.13,.065);section.lineTo(.16,.16);section.lineTo(0,.16);section.closePath();
   const geo=new T.ExtrudeGeometry(section,{depth:length,bevelEnabled:false});geo.translate(0,0,-length/2);assets.add(geo);
   const cove=new T.Mesh(geo,skirting);cove.name='classroom-green-cornice';
   cove.rotation.y=side?(toward>0?0:Math.PI):-toward*Math.PI/2;
   cove.position.set(side?tx+toward*w*.47:tx,4.177,side?z:z+toward*d*.47);
   cove.receiveShadow=true;topParent.add(cove);
  }
  if(base){B(skirting,[tx,.065,z],[w,.13,d],parent);B(edge,[tx,.137,z],[w,.012,d+.006],parent);}
 }
 const {schoolDoorLeaf,leafEnamel,schoolJamb}=createSchoolDoorLeaf({texture,mat,assets,mesh,B,rounded,seal,edge,frostedGlass});
 function buildWindow(side,z,width,parent,top=3.83,bottom=1.10,lights=2){
  const x=side===-1?westWallX:side===1?7.30:CORRIDOR.maxX+.10;
  const wideWest=parent===dayWest||parent===sharedWest;
  const regular=side!==2&&(parent===facades[0]||wideWest||parent===standardBay);
  if(regular||parent===facades[2]&&side===1)top=3.60;
  if(side!==2&&width>1.72&&(side===1||lights===2)){
   let start=z-width/2,end=z+width/2;
   for(const [sign,at] of [[-1,start],[1,end]]){
    // Pairs of sliding sashes share a thin central pier; the plaster columns
    // between pairs rise unbroken to the ceiling and take the wall notices.
    const bayJoint=Math.round((at-CLASSROOM.minZ)/bayDepth);
    const jamb=regular?Math.min(width*.16,side===1?.33:bayJoint%2===0?.38:.085):Math.min(side===1?.21:.155,width*.075);
    B(cream,[x,CEILING_HEIGHT/2,at-sign*jamb/2],[.20,CEILING_HEIGHT,jamb],parent);
    if(sign<0)start+=jamb;else end-=jamb;
   }
   z=(start+end)/2;width=end-start;
  }
  // High washroom windows have a shallow transom just below the ceiling.
  const clerestory=parent===facades[2]&&side===-1;
  const height=top-bottom,mid=(bottom+top)/2,inward=side===-1?1:-1,transom=clerestory?top-.26:top-(regular?.60:.50);
  const bay=parent===dayWest?'classroom':parent===sharedWest?'poster':parent===standardBay?'standard':null;
  // The long runs have gathered cloth over the outside edges of the glazing.
  // Leave the narrow bays on the unpowered floor at their original width.
  const wideCloth=wideWest||parent===facades[3];
  const clothWidth=wideCloth?.69:.37;
  const takeUp=wideCloth?clothWidth*.5+.015:.21;
  const covered=wideCloth?takeUp+.46*clothWidth:0;
  openings.push({side,x,minZ:z-width/2,maxZ:z+width/2,bottom,top,transom,lights,facade:bay?0:facades.indexOf(parent),bay,covered});
  windowWall(parent,x,z,width,0,bottom-.036,inward,true);
  windowWall(parent,x,z,width,top+.036,CEILING_HEIGHT,inward,false);
  const pitch=width/lights;
  // These short fixed panes have one dark crossbar and a narrow transom.
  // Keep the same clear opening and daylight mask as the wall above the stalls.
  if(clerestory){
   for(let i=0;i<=lights;i++)B(washSteel,[x+.073,mid,z-width/2+i*pitch],[.087,height+.072,.043],parent);
   for(const y of [bottom,transom,top]){
    const rail=B(washSteel,[x+.069,y,z],[.086,.049,width+.044],parent);
    if(y===transom)rail.castShadow=false;
   }
   const pane=B(washGlass,[x+.048,mid,z],[.012,height,width],parent);
   pane.castShadow=false;pane.name='clear-exterior-pane';
   return;
  }
  // The transmission mask already contains these meeting rails. Keep
  // their visible extrusions, but do not cast a second, solid grid on
  // top of the filtered one. Outer jambs still cast onto the reveals.
  const dividers=parent===dayWest?glazingTrim:parent;
  for(let i=0;i<=lights;i++)profile(x,mid,z-width/2+i*pitch,height+.08,true,inward,i>0&&i<lights?dividers:parent);
  for(const y of [bottom,transom,top])profile(x,y,z,width+.11,false,inward,y===transom?dividers:parent);
  // Alternate pairs share one sill and header. Offset the
  // sliding tracks in depth so their overlap and seals are readable obliquely.
  const slim=regular;
  const rail=slim?.068:.10,offset=slim?.060:.085,upperInset=slim?.060:.080;
  const rows=[[bottom+offset,transom-upperInset,false],[transom+offset,top-upperInset,true]];
  for(let i=0;i<lights;i++)for(const [low,high,isTop]of rows){
   const bay=i%2,zz=z-width/2+(i+.5)*pitch;
   const paneWidth=pitch-(slim?.12:.16),paneHeight=high-low,cy=(low+high)/2,px=x+inward*(bay===0?.030:.004);
   // The old 43mm sash rails stopped 20mm short of the structural mullions.
   // Join the physical profiles; do not conceal the opening with extra glass.
   const doubleRail=parent===dayWest&&side===-1;
   for(const edgeZ of [zz-paneWidth/2,zz+paneWidth/2]){
    const trim=doubleRail&&Math.abs(edgeZ-z)<width/2-.1?glazingTrim:parent;
    B(sashPaint,[px,cy,edgeZ],[.052,paneHeight+rail,rail],trim);
    B(frameLip,[px+inward*.030,cy,edgeZ-rail*.37],[.007,paneHeight,.007],trim);
   }
   for(const y of [low,high]){
    const trim=doubleRail&&Math.abs(y-transom)<.1?glazingTrim:parent;
    B(sashPaint,[px-inward*.0025,y,zz],[.052,rail,paneWidth-rail],trim);
   }
   const clear=doubleRail&&!isTop&&i===(z<0?1:2);
   const pane=B(side===1?(isTop?upperGlass:frostedGlass):clear?clearLeaf:glass,[px-inward*.010,cy,zz],[.012,paneHeight-rail+.004,paneWidth-rail+.004],parent);pane.castShadow=false;pane.name=side===1?'pale-blue-interior-pane':'clear-exterior-pane';
   if(!isTop){rounded(frameGroove,[px+inward*.052,cy-.07,zz+(bay===0?1:-1)*(paneWidth/2-.07)],[.030,.13,.022],.005,null,parent);for(const track of [-.025,.025])B(frameGroove,[x+inward*(.035+track),bottom+.034,zz],[.008,.008,paneWidth],parent);}
  }
  // Continuous folded sill with a rolled leading edge. Join each jamb to
  // its narrow reveal instead of leaving the sliding track inside the wall.
  const reach=width+.15;
  const base=x+inward*.09;
  B(sashPaint,[base,bottom-.066,z],[.30,.06,reach],parent).name='school-window-sill';
  B(frameGroove,[x+inward*.149,bottom-.109,z],[.113,.026,reach-.048],parent);
  B(frameLip,[x+inward*.235,bottom-.038,z],[.016,.012,reach-.014],parent);
  B(sashPaint,[x+inward*.236,bottom-.077,z],[.015,.062,reach],parent);
  for(const sign of [-1,1]){
   const end=z+sign*(width/2+.022);
   B(sashPaint,[x+inward*.084,mid,end],[.076,height+.072,.054],parent);
   B(frameGroove,[x+inward*.124,mid,end-sign*.015],[.008,height+.072,.012],parent);
  }
  B(sashPaint,[x+inward*.087,top+.027,z],[.070,.058,width+.098],parent);
  B(frameGroove,[x+inward*.119,top+.006,z],[.013,.018,width+.029],parent);
  if(top<3.2){
   B(sashPaint,[x+inward*.020,top+.075,z],[.19,.115,width+.15],parent);
   B(frameGroove,[x+inward*.103,top+.070,z],[.012,.029,width+.12],parent);
   B(sashPaint,[x+inward*.035,top+.160,z],[.225,.055,width+.19],parent);
   B(frameLip,[x+inward*.140,top+.191,z],[.018,.012,width+.19],parent);
   B(sashPaint,[x+inward*.020,top+.216,z],[.19,.035,width+.15],parent);
  }
  if(side!==-1||bottom>=1.5||parent===facades[1])return;
  // The moving heading stays inside the fixed rail. Shoes at the ends
  // and centre keep the track tied to the plaster above the window.
  const railY=top+.095;
  B(sashPaint,[x+.185,railY,z],[.102,.070,width+.17],parent).name='curtain-track';
  B(frameGroove,[x+.184,railY-.037,z],[.054,.009,width+.13],parent);
  B(frameLip,[x+.237,railY+.017,z],[.006,.009,width+.164],parent);
  for(const end of [-1,0,1]){
   B(sashPaint,[x+.121,railY,z+end*(width/2-.04)],[.065,.094,.052],parent);
  }
  for(const s of [-1,1]){
   // The header gathers the cloth. Folds soften and flare out above
   // the sill. Their small self-shadows travel with the existing sway.
   const length=railY-bottom-.035;
   const g=new T.PlaneGeometry(clothWidth,length,wideCloth?42:32,10);assets.add(g);
   const {position:a,uv}=g.attributes,tint=[];
   for(let i=0;i<a.count;i++){
    const u=uv.getX(i),v=uv.getY(i),drop=1-v;
    const phase=(wideCloth?9.8:6.4)*Math.PI*u+.28*Math.sin(drop*4.0+z)+.15*s;
    const fold=Math.cos(phase);
    const gather=.87+.24*drop*drop;
    a.setXYZ(i,a.getX(i)*gather+s*(.032*drop*drop-.016),-length*drop+.008*fold*drop,
     (.013+.032*Math.min(1,drop*5))*fold+.016*drop*drop);
    const light=(.87+.21*fold)*(.78+.22*Math.sin(Math.PI*(.12+.74*v)))*(1-.27*Math.exp(-drop*17));
    tint.push(light*(wideCloth?.76:.89),light,light*(wideCloth?1.15:.96));
   }
   g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.computeVertexNormals();
   const cloth=new T.Mesh(g,windowCloth);cloth.rotation.order='YXZ';cloth.rotation.y=Math.PI/2;cloth.position.set(x+.184,railY-.027,z+s*(width/2-takeUp));cloth.castShadow=wideCloth;cloth.userData.animated=true;parent.add(cloth);curtains.push(cloth);
  }
 }
 function exteriorWindow(z,width){
  const side=-1;
  buildWindow(side,z,width,standardBay);
  const aperture=Math.min(1.42,width-.12),pier=(width-aperture)/2;
  for(const sign of [-1,1])B(cream,[westWallX,CEILING_HEIGHT/2,z+sign*(aperture+pier)/2],[.20,CEILING_HEIGHT,pier],facades[2]);
  buildWindow(side,z,aperture,facades[2],teachingRoomHeight('toilet')-.105,2.87);
 }
 // A shared physical floor is built at the larger dimensions. No existing prop
 // is stretched to enlarge the school; desks retain their original metre size.
 function floor(minX,maxX,minZ,maxZ,material=floorMat,parent=room){
  const x=(minX+maxX)/2,z=(minZ+maxZ)/2,g=new T.BoxGeometry(maxX-minX,.20,maxZ-minZ),p=g.attributes.position,u=g.attributes.uv;
  for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)+x)/1.6,(p.getZ(i)+z)/1.6);assets.add(g);const surface=mesh(g,material,[x,-.10,z],[1,1,1],null,parent);surface.name='campus-continuous-floor';return surface;
 }
 floor(CLASSROOM.minX,CLASSROOM.maxX,CLASSROOM.minZ,CLASSROOM.maxZ);
 floor(CLASSROOM.maxX,CORRIDOR.maxX,CLASSROOM.minZ,CLASSROOM.maxZ,floorMat,enclosure);
 floor(CORRIDOR.minX,CORRIDOR.maxX,CORRIDOR.minZ,CLASSROOM.minZ,floorMat,enclosure);
 floor(CORRIDOR.minX,CORRIDOR.maxX,CLASSROOM.maxZ,CORRIDOR.maxZ,floorMat,enclosure);
 const wallHeight=4.51,wallY=wallHeight/2;
 // Exterior windows retain genuinely clear glazing and a visible courtyard.
 const bays=6,bayDepth=(CLASSROOM.maxZ-CLASSROOM.minZ)/bays,noticeZ=CLASS_TURN.z/2;
 // Batch the sliding trim independently. In the ordinary classroom the
 // internal grid casts through the transmission mask. The profiles
 // remain visible and retain their mesh shadows on the other floors.
 const glazingTrim=new T.Group();glazingTrim.name='courtyard-sliding-trim';
 const posterBay=new T.Group(),standardBay=new T.Group();standardBay.visible=false;
 // Keep the shorter opening local to the daytime classroom. The other
 // wide-window rooms retain their existing panes and curtain locations.
 const dayWest=new T.Group(),sharedWest=new T.Group();
 dayWest.name='classroom-west-day';sharedWest.name='classroom-west-shared';sharedWest.visible=false;
 // Only the narrow-window variants have five intervening masonry joints.
 // Avoid baking any of these piers across the wide glazing.
 for(let i=0;i<bays;i++)exteriorWindow(CLASSROOM.minZ+(i+.5)*bayDepth,bayDepth-.22);
 function westPier(parent,lo,hi,name){
  B(cream,[westWallX,wallY,(lo+hi)/2],[.20,wallHeight,hi-lo],parent).name=name;
 }
 const westStart=CLASSROOM.minZ+.11,westEnd=CLASSROOM.maxZ-.11;
 westPier(room,CLASSROOM.minZ-.20,westStart,'classroom-exterior-end-pier');
 westPier(room,westEnd,CLASSROOM.maxZ+.22,'classroom-exterior-end-pier');
 for(let i=1;i<bays;i++){
  const center=CLASSROOM.minZ+i*bayDepth;
  for(const parent of [standardBay,facades[2]])westPier(parent,center-.11,center+.11,'classroom-exterior-window-pier');
 }
 // Keep the camera and switch on solid plaster at the room centreline.

 // Two four-light runs on the stepped floor. Their centre pier aligns
 // with the camera mount. The clear run faces the side stairs.
 for(const parent of [dayWest,sharedWest,facades[1],facades[3]]){
  // Keep solid plaster by the teaching platform. The rear bay extends
  // past the last desk, with a short return next to the award wall.
  // Pass the same opening to the glass, curtains, frame and daylight mask.
  const frontReturn=parent===dayWest?2.50:bayDepth/2;
  const rearReturn=parent===dayWest?.68:frontReturn;
  const halfPier=(parent===dayWest||parent===sharedWest) ? .55 : .70;
  westPier(parent,westStart,CLASSROOM.minZ+frontReturn,'courtyard-front-return');
  westPier(parent,noticeZ-halfPier,noticeZ+halfPier,'courtyard-notice-pier');
  westPier(parent,CLASSROOM.maxZ-rearReturn,westEnd,'courtyard-rear-return');
  for(const [lo,hi] of [[CLASSROOM.minZ+frontReturn,noticeZ-halfPier],[noticeZ+halfPier,CLASSROOM.maxZ-rearReturn]]){
   buildWindow(-1,(lo+hi)/2,hi-lo,parent,parent===facades[1]?2.95:3.60,1.10,4);
  }
 }
 strip(westWallX,-.59,.20,19.22,room,true,ceilingRig);
 // Pale blue internal panes read as glass without opening an unreal sightline
 // through every lower panel. Masonry sections include the interaction bell.
 const railPaint=mat('#157668',{roughness:.63}),basePaint=mat('#7d8d85',{roughness:.78});
 // The rail returns into the door jambs. Stop the top edge at each actual
 // sill on the corridor wall so the low glazing and the bell remain usable.
 function tileTrim(x,z,length,side,cap=true,base=true){
  const strip=(material,y,height,depth)=>B(material,[x,y,z],
   side?[depth,height,length]:[length,height,depth],facades[2]);
  if(cap){
   strip(railPaint,1.203,.13,.079).name='washroom-dado-rail';
   strip(railPaint,1.259,.013,.091);
  }
  if(base)strip(basePaint,.069,.135,.083).name='washroom-skirt';
 }
 for(const end of [CLASSROOM.minZ+.006,CLASSROOM.maxZ-.006])tileTrim(classMidX,end,classWidth,false);
 tileTrim(CLASSROOM.minX+.004,noticeZ,CLASSROOM.maxZ-CLASSROOM.minZ-.09,true);
 // The school side of the running track shares the actual classroom wall,
 // including its two full-size doors. Only the opposite facade stays indoors.
 const schoolFrames=new T.Group();schoolFrames.name='indoor-school-door-frames';
 for(const p of PARTITIONS){
  const windows=p.minZ<bellZ&&p.maxZ>bellZ?[[p.minZ+.28,bellZ-1.46],[bellZ+1.05,p.maxZ-.44]]:[];
  let edgeZ=p.minZ;
  for(const [lo,hi] of windows){
   B(cream,[7.30,wallY,(edgeZ+lo)/2],[.20,wallHeight,lo-edgeZ],schoolFrames);
   for(const [skin,parent] of facades.entries())buildWindow(1,(lo+hi)/2,hi-lo,parent,skin===1?2.95:3.83,1.10,skin===1?4:2);
   edgeZ=hi;
  }
  B(cream,[7.30,wallY,(edgeZ+p.maxZ)/2],[.20,wallHeight,p.maxZ-edgeZ],schoolFrames);
  // A real surface lip, not a second face exactly on the plaster plane.
  B(skirting,[7.30,.065,(p.minZ+p.maxZ)/2],[.224,.13,p.maxZ-p.minZ],schoolFrames).name='partition-base-trim';
  let start=Math.max(CLASSROOM.minZ+.045,p.minZ+.055);
  const end=Math.min(CLASSROOM.maxZ-.045,p.maxZ-.055);
  tileTrim(CLASSROOM.maxX,(start+end)/2,end-start,true,false);
  const panes=openings.filter(o=>o.side===1&&o.facade===2&&o.minZ>start&&o.maxZ<end);
  for(const {minZ:lo,maxZ:hi} of [...panes,{minZ:end,maxZ:end}]){
   tileTrim(CLASSROOM.maxX,(start+lo)/2,lo-start,true,true,false);
   start=hi;
  }
 }
 strip(7.30,-.59,.20,19.22,enclosure,false,ceilingRig);
 const markDynamic=g=>g.traverse(o=>{if(o.isMesh)o.userData.animated=true;});
 const doors=new Map(),targets={doors:[],officeDesks:[],officeChairs:[],lockers:[]};
 for(const d of DOORS){
  for(const z of [d.minZ,d.maxZ])B(schoolJamb,[7.30,1.54,z],[.24,3.08,.055],schoolFrames);
  B(schoolJamb,[7.30,3.08,d.center],[.24,.09,1.65],schoolFrames);
  for(const z of[d.minZ+.025,d.maxZ-.025])B(schoolJamb,[7.30,3.655,z],[.16,1.15,.06],schoolFrames);
  B(schoolJamb,[7.30,4.205,d.center],[.16,.07,1.65],schoolFrames);
  B(upperGlass,[7.30,3.645,d.center],[.03,1.09,1.52],schoolFrames).castShadow=false;
  B(cream,[7.30,4.37,d.center],[.20,.28,1.60],schoolFrames);
  const leaf=new T.Group();leaf.name=`classroom-${d.id}-door`;leaf.position.set(7.30,0,d.maxZ);leaf.rotation.y=-Math.PI/2;
  const panel=new T.Group();panel.rotation.y=Math.PI;leaf.add(panel);schoolDoorLeaf(panel,1.60,3.02);enclosure.add(leaf);markDynamic(leaf);
  leaf.traverse(o=>{if(o.isMesh)o.userData.campusTarget={type:'door',id:d.id};});
  doors.set(d.id,leaf);targets.doors.push({id:d.id,object:leaf,point:new T.Vector3(7.30,1.30,d.center),duration:INTERACTION_SECONDS});
  B(edge,[7.30,.012,d.center],[.27,.024,1.60],schoolFrames);
 }
 // The numbered inspection-room door is part of the leaf, so it follows its
 // complete opening animation. It is only shown on the dormitory floor.
 const lockerBounds=REAR_CLASS_CABINET,cx=(lockerBounds.minX+lockerBounds.maxX)/2,cz=(lockerBounds.minZ+lockerBounds.maxZ)/2;
 const cabinetWidth=lockerBounds.maxX-lockerBounds.minX,cabinetDepth=lockerBounds.maxZ-lockerBounds.minZ;
 const teachingFixtures=new T.Group(),rearFixtures=new T.Group(),teachingHeader=new T.Group();
 teachingHeader.name='clock-and-school-motto';teachingHeader.position.set(0,3.92,8.785);
 const classroomCabinet=new T.Group();classroomCabinet.name='rear-class-cabinet';classroomCabinet.position.set(cx,0,cz);rearFixtures.add(classroomCabinet);
 const cabinetEnamel=mat('#deded9',{roughness:.51,metalness:.09});
 B(frameGroove,[0,.065,0],[cabinetWidth-.06,.13,cabinetDepth-.04],classroomCabinet);
 rounded(cabinetEnamel,[0,.78,0],[cabinetWidth-.014,1.31,cabinetDepth-.025],.008,null,classroomCabinet);
 for(const sign of [-1,1]){
  B(cabinetEnamel,[sign*cabinetWidth*.248,.78,cabinetDepth/2-.009],[cabinetWidth*.49,1.275,.018],classroomCabinet);
  rounded(edge,[sign*.048,.82,cabinetDepth/2+.004],[.018,.12,.02],.004,null,classroomCabinet);
 }
 B(M.wood,[0,1.452,0],[cabinetWidth,.036,cabinetDepth],classroomCabinet);
 const dormDoorNumber=new T.Group();dormDoorNumber.name='dorm-door-number';doors.get('rear').add(dormDoorNumber);dormDoorNumber.visible=false;
 const dormNumberMap=texture(256,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#e8ede2';c.beginPath();c.arc(w/2,h/2,115,0,Math.PI*2);c.fill();c.strokeStyle='#7c918e';c.lineWidth=10;c.stroke();c.fillStyle='#49636a';c.font='bold 165px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('1',w/2,h/2+6);});
 const dormNumberMat=mat('#fff',{map:dormNumberMap,transparent:true,roughness:.84,depthWrite:false}),dormNumberGeo=new T.PlaneGeometry(.56,.56);assets.add(dormNumberGeo);
 for(const side of[-1,1])mesh(dormNumberGeo,dormNumberMat,[side*.041,2.12,-.8],[1,1,1],[0,side*Math.PI/2,0],dormDoorNumber);
 markDynamic(dormDoorNumber);
 // End walls, blackboards, teaching platform, wall trim and ceiling form a
 // continuous shell at exactly the same boundaries as walking/throw collisions.
 B(cream,[classMidX,wallY,-10.10],[classWidth,wallHeight,.20]).name='classroom-rear-end-wall';
 // The partition owns x=7.20..7.40 at this corner. Split the perpendicular
 // wall at that exact join instead of duplicating its visible end face.
 B(cream,[classMidX,wallY,8.91],[classWidth,wallHeight,.22],enclosure).name='classroom-front-end-wall';
 B(officePaint,[(OFFICE.minX+OFFICE.doorMinX)/2,wallY,8.914],[OFFICE.doorMinX-OFFICE.minX,wallHeight,.216],ends).name='office-entry-left-pier';
 // With the teaching end turned to -Z the dado rail used to run through
 // the hanging set squares. Keep the complete plaster wall visible here,
 // and retain both pieces of the dado together on the other floors.
 const endDado=new T.Group();endDado.name='end-wall-dado';
 const panelEdges=new T.Group();panelEdges.name='plain-wall-dado-edges';
 B(wallGreen,[classMidX,.57,-9.983],[classWidth-.02,1.14,.025],endDado);
 B(edge,[classMidX,1.145,-9.966],[classWidth-.02,.025,.030],panelEdges);
 B(wallGreen,[classMidX,.57,8.785],[classWidth,1.14,.025],endDado);B(edge,[classMidX,1.145,8.768],[classWidth,.025,.030],panelEdges);
 strip(classMidX,-9.98,classWidth,.04,room,true,ceilingRig);strip(classMidX,8.78,classWidth,.04,enclosure,true,ceilingRig);
 const lesson=texture(1024,512,(c,w,h)=>{
  drawBoardSurface(c,w,h,surfaces?.board);
  // The classroom board has a cooler enamel than the outdoor writing face.
  // Keep the grain and the ink layer independent of this glaze.
  c.fillStyle='rgba(30,68,111,.105)';c.fillRect(0,0,w,h);
 });
 // The writing plane stays exactly where the aim and ink logic expect it.
 // Seat the enamel behind the rounded aluminium rails and narrow rubber seal.
 B(frameGroove,[0,2.40,8.75],[7.49,2.17,.10],teachingFixtures).name='teaching-board-frame';
 const boardEnamel=mat('#ffebff',{map:lesson,roughness:.92});
 B(boardEnamel,[0,2.40,8.69],[7.36,2.05,.025],teachingFixtures);
 for(const side of [-1,1]){
  rounded(edge,[side*3.722,2.40,8.683],[.056,2.18,.062],.007,null,teachingFixtures).name='teaching-board-rail';
  B(seal,[side*3.686,2.40,8.686],[.016,2.05,.038],teachingFixtures);
  rounded(edge,[0,2.40+side*1.064,8.683],[7.388,.052,.062],.006,null,teachingFixtures).name='teaching-board-rail';
  B(seal,[0,2.40+side*1.031,8.686],[7.388,.014,.038],teachingFixtures);
 }
 // Keep the floor of the trough flush with the felt pad and chalk. The
 // ordinary room already supplies the raised front lip with its rulers.
 B(frameGroove,[0,1.304,8.610],[7.55,.022,.20],teachingFixtures);
 B(frameGroove,[0,1.320,8.605],[7.512,.010,.162],teachingFixtures);
 for(const side of [-1,1])rounded(edge,[side*3.768,1.320,8.604],[.016,.056,.194],.003,null,teachingFixtures);
 const boardInk=createBoardInk({mat,texture}),chalkPlane=new T.PlaneGeometry(7.33,2.035);assets.add(chalkPlane);
 const frontInk=mesh(chalkPlane,boardInk.material,[0,2.40,8.675],[1,1,1],[0,Math.PI,0],teachingFixtures);frontInk.name='teaching-board-writing';frontInk.castShadow=false;
 const motto=texture(1536,164,(c,w,h)=>{
  c.fillStyle='#ae211a';c.font='bold 130px "PingFang SC","Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';
  for(const [i,ch] of Array.from('立德树人追求卓越').entries())c.fillText(ch,(i+.56+(i>=4?.95:0))*w/9.05,h*.52);
 });
 const lettering=mat('#fff',{map:motto,transparent:true,alphaTest:.35,roughness:.88});
 const mottoGeometry=new T.PlaneGeometry(5.55,.54);assets.add(mottoGeometry);
 mesh(mottoGeometry,lettering,[0,0,-.037],[1,1,1],[0,Math.PI,0],teachingHeader).name='front-wall-school-motto';
 const rearDisplays=new T.Group();rearDisplays.name='classroom-rear-display-group';
 rearDisplays.scale.set(.95,.95,1);rearDisplays.position.set(.16,.02,0);rearFixtures.add(rearDisplays);
 const poster=artwork.chalkNewspaper||texture(1024,512,(c,w,h)=>{drawBoardSurface(c,w,h,surfaces?.board);c.fillStyle='#eee6ba';c.textAlign='center';c.font='bold 66px "Kaiti SC",serif';c.fillText('迎接新世纪',w/2,105);c.strokeStyle='#c9d4b8';c.lineWidth=3;for(const x of [45,355,665]){c.strokeRect(x,160,280,300);c.font='30px "Kaiti SC",serif';c.fillText(['团结友爱','认真学习','文明班级'][(x-45)/310],x+140,220);for(let j=0;j<7;j++){c.fillStyle='#b5c7b3';c.fillRect(x+25,255+j*22,230-j%3*32,3);}}});
 // Recessed chalk surface, real corner joints and a hollow lower tray. Keep
 // the original wall position/extent; the detail does not alter navigation.
 const mural=new T.Group();mural.name='rear-chalk-panel';rearDisplays.add(mural);
 B(frameGroove,[0,2.5,-9.958],[5.50,2.4,.046],mural);
 const newspaperMaterial=mat('#fff',{map:poster,roughness:.96});
 const newspaper=B(newspaperMaterial,[0,2.5,-9.925],[5.38,2.28,.012],mural);
 const newspaperScale=newspaper.scale.x;
 for(const x of[-2.735,2.735])rounded(edge,[x,2.5,-9.898],[.055,2.40,.07],.009,null,mural);
 for(const y of[1.32,3.68])rounded(edge,[0,y,-9.898],[5.43,.04,.07],.007,null,mural);
 B(frameGroove,[0,1.286,-9.82],[5.51,.018,.18],mural);
 rounded(edge,[0,1.276,-9.82],[5.56,.022,.20],.005,null,mural);
 rounded(edge,[0,1.302,-9.723],[5.56,.034,.014],.004,null,mural);
 for(const x of[-2.77,2.77])rounded(edge,[x,1.302,-9.82],[.026,.034,.20],.004,null,mural);
 // Positions are measured in a 960 by 640 design area. Preserve each sheet's printed aspect.
 const noticeLayout=[
  [8,50,229,214,'duty'],
  [254,66,190,176,'schedule'],
  [647,49,186,343,'charter'],
  [12,308,222,208,'notice'],
  [262,292,148,134,'hours'],
  [561,411,103,193,'library'],
  [434,439,86,166,'rota'],
  [257,472,147,138,'activities'],
  [464,54,152,135,'lost']
 ];
 const notices=new T.Group();notices.name='classroom-rear-notices';rearDisplays.add(notices);
 B(frameGroove,[-4.46,2.64,-9.965],[3.3,2.28,.07],notices);
 B(mat('#458e78',{roughness:1}),[-4.46,2.64,-9.92],[3.18,2.16,.022],notices);
 for(const x of[-6.09,-2.83])rounded(edge,[x,2.64,-9.898],[.045,2.28,.06],.006,null,notices);
 for(const y of[1.52,3.76])rounded(edge,[-4.46,y,-9.898],[3.22,.04,.06],.006,null,notices);
 const printAspects={duty:1.065,schedule:1.079,charter:0.543,notice:1.067,hours:1.104,library:0.536,rota:0.517,activities:1.06,lost:1.122,
  daily:94/140,study:96/159,nospar:.75,thanks:.75,antibully:.75};
 const pinMaterial=mat('#c2ac78',{metalness:.24,roughness:.38});
 function pinNotices(parent,boardWidth,boardHeight,layout=noticeLayout){
  for(const [i,[x,y,w,h,key]] of layout.entries()){
   if(!artwork[key])continue;
   const [width,height]=fitPrint(w/960*boardWidth,h/640*boardHeight,printAspects[key]);
   const geo=new T.PlaneGeometry(width,height,3,5);
   const p=geo.attributes.position,uv=geo.attributes.uv;
   for(let j=0;j<p.count;j++){
    const u=uv.getX(j),v=uv.getY(j);
    p.setZ(j,(1-v)**3*(.004+.009*u*u)+(i%3-1)*.002*Math.sin(u*Math.PI)*(1-v));
   }
   geo.computeVertexNormals();assets.add(geo);
   const px=((x+w/2)/960-.5)*boardWidth,py=(.5-(y+h/2)/640)*boardHeight;
   const sheet=mesh(geo,mat('#fff',{map:artwork[key],roughness:.95}),[px,py,0],[1,1,1],null,parent);
   sheet.name='notice-paper-'+key;
   cylinder(pinMaterial,[px,py+height/2-.018,.004],[.011,.012,.010],[Math.PI/2,0,0],parent);
  }
 }
 const rearPapers=new T.Group();rearPapers.position.set(-4.46,2.64,-9.898);notices.add(rearPapers);
 pinNotices(rearPapers,3.18,2.16);
 const framedArt=(name,image,w,h,p,yaw=0,parent=room,backing=M.white)=>{
  const group=new T.Group();group.name=name;group.position.set(...p);group.rotation.y=yaw;parent.add(group);
  B(blue,[0,0,0],[w+.07,h+.07,.035],group);
  B(backing,[0,0,.019],[w,h,.002],group);
  const face=new T.PlaneGeometry(w,h);assets.add(face);const material=mat('#ffffff',{map:image,transparent:true,depthWrite:false,roughness:.85});
  mesh(face,material,[0,0,.022],[1,1,1],null,group);return group;
 };
 // The hotpot print sits on a full pier between the outside windows.
 if(artwork.hotpotVegetables)framedArt('hotpot-vegetables-print',artwork.hotpotVegetables,.92,1.38,[CLASSROOM.minX+.023,2.22,noticeZ],Math.PI/2,facades[3]);
 // To a pupil facing +Z, the bulletin is on the right of the teaching board.
 const frontPapers=new T.Group();frontPapers.name='front-class-notices';frontPapers.position.set(-4.83,2.40,8.744);frontPapers.rotation.y=Math.PI;teachingFixtures.add(frontPapers);
 B(blue,[0,0,0],[2.12,2.12,.035],frontPapers);
 B(mat('#458775',{roughness:.91}),[0,0,.020],[2.065,2.065,.009],frontPapers);
 const frontNotices=[
  [9,8,386,412,'daily'],[408,12,244,147,'schedule'],[679,8,257,146,'hours'],
  [37,447,137,152,'library'],[182,442,190,167,'notice'],
  [438,291,110,124,'rota'],[566,342,163,143,'charter'],
  [436,468,122,135,'activities'],[579,493,266,132,'duty']
 ];
 const paperFace=new T.Group();paperFace.position.z=.031;frontPapers.add(paperFace);pinNotices(paperFace,2.065,2.065,frontNotices);
 function wallPrint(name,key,w,h,position,yaw,parent){
  if(!artwork[key])return;
  const g=new T.PlaneGeometry(...fitPrint(w,h,printAspects[key]));assets.add(g);
  mesh(g,mat('#fff',{map:artwork[key],roughness:.96}),position,[1,1,1],[0,yaw,0],parent).name=name;
 }
 wallPrint('classroom-pillar-notice','daily',.71,1.16,[7.185,2.44,bellZ],-Math.PI/2,posterBay);
 wallPrint('classroom-window-notice','study',.71,1.16,[westWallX+.107,2.44,noticeZ],Math.PI/2,posterBay);
 wallPrint('corridor-conduct-poster','nospar',.70,.99,[7.407,2.30,DOORS.find(d=>d.id==='front').maxZ+.48],Math.PI/2,enclosure);
 const certificates=new T.Group();
 certificates.name='classroom-rear-certificates';rearDisplays.add(certificates);
 const award=artwork.classroomAward||texture(768,512,(c,w,h)=>{
  c.fillStyle='#ead4a1';c.fillRect(0,0,w,h);c.strokeStyle='#bd473b';c.lineWidth=16;c.strokeRect(14,14,w-28,h-28);c.lineWidth=3;c.strokeRect(37,37,w-74,h-74);c.fillStyle='#b43f33';c.textAlign='center';c.font='bold 90px "Kaiti SC",serif';c.fillText('奖 状',w/2,147);c.fillStyle='#66513c';c.font='41px "Kaiti SC",serif';c.fillText('文明班级',w/2,268);c.font='27px "Kaiti SC",serif';c.fillText('团结 · 友爱 · 进步',w/2,345);c.strokeStyle='#b43f33';c.lineWidth=4;c.beginPath();c.arc(621,415,45,0,Math.PI*2);c.stroke();c.font='20px sans-serif';c.fillText('学校',621,422);
 });
 const awardMaterial=mat('#ffffff',{map:award,roughness:.92}),awardGeometry=new T.PlaneGeometry(.89,.593);assets.add(awardGeometry);
 for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  const sheet=mesh(awardGeometry,awardMaterial,[3.20+col*.94,3.00-row*.63,-9.94],[1,1,1],null,certificates);sheet.name='classroom-red-award';
 }
 const campusWallProps=createCampusWallProps({parent:enclosure,teachingWall:teachingHeader,mat,box,rounded,mesh,texture,assets});
 // Two independent generated chalk decals, following the visible margin-doodle
 // treatment in steam-09 and the user's exact wording. Keep them below sills.
 const marginNotes=[];
 for(const [key,name,z,width,ratio] of [
  ['graffitiSnack','classroom-graffiti-snack',4.8,.72,1],
  ['graffitiHomework','classroom-graffiti-homework',1.6,.78,1295/1214]
 ])if(artwork[key]){
  const geo=new T.PlaneGeometry(width,width/ratio);assets.add(geo);
  const material=mat('#ffffff',{map:artwork[key],transparent:true,opacity:.62,depthWrite:false,roughness:1});
  const decal=mesh(geo,material,[CLASSROOM.minX+.015,.60,z],[1,1,1],[0,Math.PI/2,0],room);decal.name=name;
  markDynamic(decal);marginNotes.push({decal,z});
 }
 const woodGrain=texture(1024,256,(c,w,h)=>{c.fillStyle='#e1cfac';c.fillRect(0,0,w,h);for(let i=0;i<150;i++){const y=i*59%h;c.strokeStyle=i%3?'rgba(80,40,18,.07)':'rgba(255,249,220,.18)';c.lineWidth=.5+i%3*.3;c.beginPath();for(let x=0;x<=w;x+=16){const yy=y+Math.sin(x*.009+i*.5)*(1+i%6)+Math.sin(x*.022+i)*1.5;x?c.lineTo(x,yy):c.moveTo(x,yy);}c.stroke();}});
 woodGrain.wrapS=woodGrain.wrapT=T.RepeatWrapping;
 const officePlanks=texture(1024,1024,(c,w,h)=>{c.fillStyle='#c1a47c';c.fillRect(0,0,w,h);for(let row=0;row<8;row++){const y=row*128;c.fillStyle=['#c8ac84','#cbb18b','#bfa27c','#d0b58f'][row%4];c.fillRect(0,y,w,127);for(let line=0;line<27;line++){c.strokeStyle=line%3?'rgba(83,53,24,.045)':'rgba(255,240,198,.12)';c.lineWidth=1;c.beginPath();for(let x=0;x<=w;x+=16){const yy=y+3+line*4.55+Math.sin(x*.013+line+row)*1.4;x?c.lineTo(x,yy):c.moveTo(x,yy);}c.stroke();}c.fillStyle='rgba(65,48,28,.25)';c.fillRect(0,y,w,1.2);for(let cut=0;cut<2;cut++){const x=(row%2?256:0)+cut*512;c.fillRect(x,y,1.4,128);}}});officePlanks.wrapS=officePlanks.wrapT=T.RepeatWrapping;
 const officeWood=mat('#a56847',{map:woodGrain,roughness:.62}),darkWood=mat('#73503b',{map:woodGrain,roughness:.72}),cabinetPaint=mat('#b6cbc4',{roughness:.58}),cabinetBack=mat('#687b75',{roughness:.82}),officeFloor=mat('#ead8bc',{map:surfaces?.officeOak||officePlanks,vertexColors:true,roughness:.68});
 const stageGrain=platformFinish(mat('#efdbc5',{map:surfaces?.veneer||woodGrain,roughness:.65,vertexColors:true}),PODIUM,LECTERN,false,classPane);
 const stageGeo=platformGeometry(PODIUM);
 assets.add(stageGeo);
 const landing=mesh(stageGeo,stageGrain,[0,0,0],[1,1,1],null,teachingFixtures);
 landing.name='classroom-maple-landing';
 markDynamic(landing);
 // The washroom steps in the 02:06 view have the same small tiles as
 // the aisle and a dark nosing. Retain the actual podium profile and its
 // walkable height. Replace only the UVs and the maple board colours.
 const tileSteps=stageGeo.clone();assets.add(tileSteps);
 const stepTiles=texture(256,256,drawWashroomTiles);
 stepTiles.wrapS=stepTiles.wrapT=T.RepeatWrapping;
 const stepFinish=mat('#c6c5c6',{map:stepTiles,roughness:.83,vertexColors:true});
 const {position:stepP,uv:stepUV,normal:stepN,color:stepC}=tileSteps.attributes;
 for(let i=0;i<stepP.count;i++){
  const x=stepP.getX(i),y=stepP.getY(i),z=stepP.getZ(i);
  const flat=stepN.getY(i)>.99;
  // Keep the 250 mm grid in register when the teaching end turns.
  const u=!flat&&Math.abs(stepN.getX(i))>.5?CLASS_TURN.z-z-CLASSROOM.minZ:CLASS_TURN.x-x-CLASSROOM.minX;
  stepUV.setXY(i,u/2,flat?(z-CLASS_TURN.z+CLASSROOM.maxZ)/2:y/2);
  // Each quad of the stepped profile has independent corners. Give the
  // whole bevel a single tone, regardless of the original plank stain.
  const q=i-i%4,cy=(stepP.getY(q)+stepP.getY(q+2))*.5,cz=(stepP.getZ(q)+stepP.getZ(q+2))*.5;
  const border=flat?cy>PODIUM.height-.001&&cz<PODIUM.front+.04:
    cy%(PODIUM.height/2)>(PODIUM.height/2)-.02;
  const shade=border?.14:flat?1:.69;
  stepC.setXYZ(i,shade,shade,shade);
 }
 const lx=(LECTERN.minX+LECTERN.maxX)/2,lz=(LECTERN.minZ+LECTERN.maxZ)/2;
 const lectern=placeFurniture67(teachingFixtures,'cabinet',lx,0,lz);
 if(lectern)lectern.traverse(o=>{
  if(!o.isMesh)return;
  const finish=o.material.clone();materials.add(finish);
  o.material=platformFinish(finish,PODIUM,LECTERN,true,classPane);
  surfaceDetail(finish,'oak',.085,.30);
 });
 else{
  const width=LECTERN.maxX-LECTERN.minX,depth=LECTERN.maxZ-LECTERN.minZ;
  rounded(M.wood,[lx,1.11,lz],[width,.075,depth],.022,null,teachingFixtures);
  rounded(cream,[lx,.65,lz+.035],[width-.075,.87,depth-.12],.016,null,teachingFixtures);
  B(edge,[lx,.23,lz+.035],[width-.06,.055,depth-.09],teachingFixtures);
 }
 // Only the section beside the lift is glazed. The remaining wall is solid,
 // as in the supplied walkthrough; its physical outer boundary never opens.
 const corridorSkin=new T.Group();corridorSkin.name='ordinary-corridor-skin';
 const corridorLowerPanels=new T.Group();corridorLowerPanels.name='corridor-lower-wall-panels';
 const entry=ALCOVE_ENTRY;
 const alcove=new T.Group();alcove.name='indoor-lift-alcove';
 const bayPlaster=mat('#d3cdb9',{map:plaster,roughness:.97,vertexColors:true});
 // Box face groups run +X, -X, +Y, -Y, +Z, -Z. Give only the inward
 // faces the sheltered finish. They batch with the existing plaster.
 const faceIntoBay=(wall,...inside)=>{
  wall.material=wall.geometry.groups.map(({materialIndex})=>inside.includes(materialIndex)?bayPlaster:cream);
  return wall;
 };
 const pierStart=CLASSROOM.maxZ+.22,pierWidth=entry.minZ-pierStart;
 const corridorWallX=CORRIDOR.maxX+.10,outerWindowZ=CORRIDOR.maxZ-6.7,windowHalf=2.72;
 for(const [lo,hi]of [[CORRIDOR.minZ-.20,outerWindowZ-windowHalf],[outerWindowZ+windowHalf,CORRIDOR.maxZ+.20]]){
  const length=hi-lo,z=(lo+hi)/2;
  B(cream,[corridorWallX,wallY,z],[.20,wallHeight,length],corridorSkin).name='corridor-solid-outer-wall';
  B(wallGreen,[CORRIDOR.maxX-.014,.57,z],[.025,1.14,length],corridorLowerPanels);
  B(edge,[CORRIDOR.maxX-.032,1.145,z],[.030,.025,length],corridorLowerPanels);
 }
 const upperSash=new T.Group();upperSash.name='upper-landing-sash';
 for(const offset of [-1,1]){
  buildWindow(2,outerWindowZ+offset*1.35,2.58,offset>0?upperSash:corridorSkin);
  B(cream,[corridorWallX,wallY,outerWindowZ+offset*2.68],[.20,wallHeight,.08],corridorSkin);
 }
 B(cream,[corridorWallX,wallY,outerWindowZ],[.20,wallHeight,.12],corridorSkin);
 // The posters follow the last exterior sash, before the elevator reveal.
 const upperLiftPrints=new T.Group();upperLiftPrints.name='upper-landing-posters';
 for(const [i,key] of ['antibully','thanks'].entries()){
  wallPrint('corridor-'+key,key,.60,.85,[CORRIDOR.maxX-.009,2.05,outerWindowZ+windowHalf+.50+i*.75],-Math.PI/2,upperLiftPrints);
 }
 strip(CORRIDOR.maxX-.025,corridorMidZ,.05,corridorLength,corridorSkin);
 function lowerWallPanels(parent,z,length){
  B(wallGreen,[7.415,.57,z],[.025,1.14,length],parent);
  B(edge,[7.432,1.145,z],[.030,.025,length],parent);
 }
 for(const [lo,hi] of [[CORRIDOR.minZ,CLASSROOM.minZ-.20],[CLASSROOM.maxZ+.22,entry.minZ],[entry.maxZ,CORRIDOR.maxZ+.20]]){
  const z=(lo+hi)/2,length=hi-lo;
  const pier=B(cream,[7.30,wallY,z],[.20,wallHeight,length],corridorSkin);
  pier.name='corridor-extension-inner-wall';
  if(lo===entry.maxZ)faceIntoBay(pier,5);
  if(hi===entry.minZ)faceIntoBay(pier,4);
  lowerWallPanels(corridorLowerPanels,z,length);
  strip(7.425,z,.05,length,corridorSkin);
 }
 faceIntoBay(B(cream,[entry.wallX-.10,(entry.height+wallHeight)/2,(entry.minZ+entry.maxZ)/2],
  [.20,wallHeight-entry.height,entry.maxZ-entry.minZ],alcove),3);
 B(officePaint,[(OFFICE.doorMaxX+CORRIDOR.maxX)/2,wallY,8.91],[CORRIDOR.maxX-OFFICE.doorMaxX,wallHeight,.22],ends).name='office-entry-right-pier';
 B(cream,[(CORRIDOR.minX+LIFT.minX)/2,wallY,LIFT.maxZ+.10],[LIFT.minX-CORRIDOR.minX,wallHeight,.20],ends).name='lift-entry-left-pier';
 // The bay opens off the inner wall past the end of the classroom.
 // Continue only the corridor finish and its shallow right jamb. The
 // plaster walls, floor, and lighting inside still use the full recess.
 const {rightWidth,rightDepth}=entry,returnZ=entry.minZ+rightWidth/2;
 const returnX=entry.wallX-rightDepth/2,returnEdge=entry.minZ+rightWidth;
 faceIntoBay(B(cream,[returnX,entry.height/2,returnZ],[rightDepth,entry.height,rightWidth],alcove),1,4).name='lift-recess-right-jamb';
 B(skirting,[entry.wallX+.025,.065,returnZ],[.05,.13,rightWidth],alcove);
 // The adjacent metal cap projects 3 mm beyond the old corner.
 B(edge,[entry.wallX+.025,.137,returnZ+.003],[.05,.012,rightWidth],alcove);
 const returnPanels=new T.Group();returnPanels.name='lift-recess-right-panels';
 lowerWallPanels(returnPanels,returnZ,rightWidth);
 const bay=LIFT_ALCOVE,bayMidX=(bay.minX+bay.maxX)/2,bayMidZ=(bay.minZ+bay.maxZ)/2;
 const alcoveDepth=bay.maxZ-bay.minZ,bayWidth=bay.maxX-bay.minX;
 const baySkirt=mat('#69796a',{roughness:.91,vertexColors:true});
 const bayFloor=mat('#cbc7b8',{map:floorMat.map,roughness:.93,vertexColors:true});
 floor(bay.minX,bay.maxX,bay.minZ,bay.maxZ,bayFloor,alcove);
 B(bayPlaster,[bay.minX-.10,entry.height/2,bayMidZ],[.20,entry.height,alcoveDepth],alcove);
 for(const sign of [-1,1]){
  const sideZ=sign<0?bay.minZ:bay.maxZ;
  B(bayPlaster,[bayMidX-.10,entry.height/2,sideZ+sign*.10],[bayWidth-.20,entry.height,.20],alcove);
  const inset=sign<0?rightDepth+.024:0;
  B(baySkirt,[bayMidX-inset/2,.08,sideZ-sign*.012],[bayWidth-inset,.16,.024],alcove);
 }
 // Wrap the existing recess skirting around the return without crossing the floor.
 B(baySkirt,[entry.wallX-rightDepth-.012,.08,returnZ+.012],[.024,.16,rightWidth+.024],alcove);
 B(baySkirt,[returnX,.08,returnEdge+.012],[rightDepth,.16,.024],alcove);
 B(bayPlaster,[bayMidX-.10,entry.height+.08,bayMidZ],[bayWidth-.20,.16,alcoveDepth],alcove);
 for(const part of alcove.children.filter(o=>o.isMesh&&[bayPlaster,bayFloor,baySkirt].includes(o.material))){
  // Local bounce from the opening falls off toward the blind end. Shared
  // unit boxes must keep their original colours for the rest of the building.
  const geo=part.geometry.clone();assets.add(geo);part.geometry=geo;part.updateMatrix();
  const verts=geo.attributes.position,colors=[],v=new T.Vector3();
  for(let i=0;i<verts.count;i++){
   v.fromBufferAttribute(verts,i).applyMatrix4(part.matrix);
   const depth=Math.max(0,entry.wallX-v.x);
   const light=.245+.59*Math.exp(-.52*depth);
   colors.push(light,light*.975,light*.925);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 }
 // The open recess receives light through its mouth. The plaster, floor and
 // stored objects provide real depth even from inside the entry.
 B(cream,[(LIFT.maxX+CORRIDOR.maxX)/2,wallY,LIFT.maxZ+.10],[CORRIDOR.maxX-LIFT.maxX,wallHeight,.20],ends).name='lift-entry-right-pier';

 // The dorm has room doors on both sides. Mount the chalk drawing on the
 // full-height wall between the lift and room 1, above the corridor stripe.
 const dormTutorialWall=DORM_CORRIDOR_SOLIDS.find(wall=>wall.id==='dorm-hall-left-end');
 let studentTutorial=null;
 if(artwork.studentTutorial){
  const tutorial=new T.Group();tutorial.name='corridor-student-tutorial';tutorial.position.set(CORRIDOR.maxX-.004,2.05,CORRIDOR.minZ+7.8);tutorial.rotation.y=-Math.PI/2;scene.add(tutorial);studentTutorial=tutorial;
  const geo=new T.PlaneGeometry(5.2,2.6);assets.add(geo);
  mesh(geo,mat('#ffffff',{map:artwork.studentTutorial,transparent:true,depthWrite:false,roughness:.96}),[0,0,0],[1,1,1],null,tutorial);
 }
 const phone=new T.Group();phone.name='corridor-green-wall-phone';phone.position.set(CORRIDOR.maxX-.02,1.43,ROLE_LOCKER.z+1.98);phone.rotation.y=-Math.PI/2;corridorSkin.add(phone);
 const phoneGreen=mat('#457659',{roughness:.65}),receiver=mat('#304b39',{roughness:.63});
 rounded(phoneGreen,[0,0,.055],[.34,.46,.105],.025,null,phone);
 rounded(receiver,[-.094,0,.132],[.047,.27,.045],.020,null,phone);
 for(const y of [-.147,.147])rounded(receiver,[-.094,y,.135],[.098,.073,.074],.024,null,phone);
 B(cabinetBack,[.047,.119,.113],[.124,.058,.01],phone);
 for(let row=0;row<4;row++)for(let col=0;col<3;col++)B(edge,[.012+col*.035,.053-row*.035,.116],[.023,.019,.009],phone);
 tube([[-.096,-.168,.14],[-.115,-.29,.13],[-.065,-.32,.10],[-.025,-.21,.08]],.009,receiver,phone);
 // A parked double-sided whiteboard, with the same pale metal and dark
 // casters as the office board. Keep the tutorial artwork in the office.
 const boardFace=mat('#f4f6f2',{roughness:.51});
 const boardFrame=mat('#a8b7b7',{roughness:.45,metalness:.19});
 const boardTrim=mat('#425965',{roughness:.63,metalness:.05});
 const boardTyre=mat('#202629',{roughness:.93});
 const setAlcoveLight=createAlcoveLight([bayPlaster,bayFloor,baySkirt],[boardFace,boardFrame,boardTrim,boardTyre],entry,ALCOVE_STORAGE,bay.minX);
 function parkWhiteboard({x,z,yaw,width,height,bottom,post,baseDepth,roller}){
  const rack=new T.Group();rack.name='recessed-hall-storage';
  rack.position.set(x,0,z);rack.rotation.y=yaw;alcove.add(rack);
  const mid=bottom+height/2,half=width/2,axis=[0,0,Math.PI/2];
  const panel=new T.Group();panel.name='alcove-mobile-whiteboard';rack.add(panel);
  rounded(boardFrame,[0,mid,0],[width,height,.056],.013,null,panel);
  B(boardTrim,[0,mid,0],[width-.052,height-.052,.060],panel);
  B(boardFace,[0,mid,0],[width-.066,height-.066,.064],panel).name='whiteboard-enamel';
  for(const side of [-1,1]){
   for(const y of [bottom+.032,bottom+height-.032]){
    rounded(boardTrim,[side*(half-.032),y,0],[.065,.065,.071],.009,null,panel);
   }
   // Bearing, tightening knob and upright, all on the same horizontal axle.
   const u=side*post;
   cylinder(boardTrim,[side*(half+post)*.5,mid,0],[.031,post-half+.01,.031],axis,rack);
   cylinder(boardTrim,[u+side*.043,mid,0],[.052,.038,.052],axis,rack);
   B(boardFrame,[u,(.15+mid+.065)/2,0],[.052,mid+.065-.15,.064],rack);
   B(boardTrim,[u,mid+.070,0],[.054,.012,.066],rack);
   rounded(boardFrame,[u,.153,0],[.073,.054,baseDepth],.011,null,rack);
   for(const end of [-1,1]){
    const caster=new T.Group();caster.name='whiteboard-caster';rack.add(caster);
    caster.position.set(u,0,end*roller);caster.rotation.y=end*.94+side*.25;
    cylinder(boardTrim,[0,.115,0],[.026,.034,.026],null,caster);
    for(const axle of [-.023,.023])B(boardTrim,[axle,.081,0],[.009,.067,.036],caster);
    cylinder(boardTyre,[0,.053,0],[.053,.036,.053],axis,caster).name='whiteboard-wheel';
    cylinder(boardFrame,[0,.053,0],[.022,.059,.022],axis,caster);
   }
  }
  B(boardFrame,[0,.42,0],[post*2,.05,.036],rack);
  // Folded pen tray with a raised lip, one capped marker and a felt eraser.
  const length=width-.16;
  B(boardFrame,[0,bottom-.012,.081],[length,.024,.156],rack);
  B(boardFrame,[0,bottom+.002,.154],[length,.034,.012],rack);
  B(boardTyre,[.48,bottom+.009,.09],[.166,.018,.079],rack);
  rounded(boardTrim,[.48,bottom+.034,.09],[.166,.034,.079],.008,null,rack);
  cylinder(boardFace,[-.49,bottom+.013,.076],[.013,.120,.013],axis,rack);
  cylinder(boardTrim,[-.57,bottom+.014,.076],[.014,.044,.014],axis,rack);
 }
 parkWhiteboard(ALCOVE_STORAGE);
 // Office shares the north wall with the classroom and can actually be entered.
 const office=new T.Group();office.name='walkable-teacher-office';ends.add(office);
 makeOfficeFloor(staffroomFinish(officeFloor,'floor',officeDay),assets,mesh,office);
 const officeWidth=OFFICE.maxX-OFFICE.minX,officeMidX=(OFFICE.minX+OFFICE.maxX)/2,officeStart=CLASSROOM.maxZ,officeEnd=OFFICE.maxZ+.20,officeDepth=officeEnd-officeStart,officeMidZ=(officeStart+officeEnd)/2;
 const ceilingSheet=texture(768,768,(c,w,h)=>{
  c.fillStyle='#f9f9f7';c.fillRect(0,0,w,h);
  c.fillStyle='#c4c5c0';
  for(let i=0;i<16;i++){
   c.fillRect(i*w/16,0,1.45,h);
   for(let j=0;j<7;j++)c.fillRect(i*w/16,(j+(i%2)*.5)*h/7,w/16,1.3);
  }
 });
 const officeCeiling=staffroomFinish(mat('#d5d7cc',{map:ceilingSheet,roughness:.95}),'ceiling',officeDay);
 for(const x of[OFFICE.minX-.10,OFFICE.maxX+.10])B(officePaint,[x,wallY,officeMidZ],[.20,wallHeight,officeDepth],office);
 const officeTrim=mat('#385647',{roughness:.87});
 const officeGlazing=fitOfficeInterior({certificate:artwork.certificate,parent:office,B,rounded,mat,mesh,texture,assets,clock:campusWallProps.clock,cream:officePaint,edge,blue,skirting:officeTrim,cabinetPaint,cabinetBack,seal,wood:officeWood,paper:M.paper,blackboard:mat('#29453a',{map:surfaces?.board??null,roughness:.96}),glass});
 // Two fixed panes above the moving pair. Keep the lintel solid on
 // the corridor side up to its higher ceiling.
 const entryWidth=OFFICE.doorMaxX-OFFICE.doorMinX,leafWidth=entryWidth/2;
 const entryZ=END_ORIGIN.z-OFFICE_WORLD.doorZ;
 const lintel=OFFICE.height-.23;
 for(const x of [OFFICE.doorMinX,OFFICE.doorMaxX])B(schoolJamb,[x,lintel/2,entryZ],[.056,lintel,.25],office);
 for(const [y,h] of [[3.06,.08],[lintel-.03,.06]])B(schoolJamb,[OFFICE.doorX,y,entryZ],[entryWidth-.056,h,.25],office);
 const transomH=lintel-.06-3.10,transomY=3.10+transomH/2;
 B(schoolJamb,[OFFICE.doorX,transomY,entryZ],[.056,transomH,.166],office);
 for(const side of [-1,1]){
  const pane=B(officeGlazing,[OFFICE.doorX+side*leafWidth/2,transomY,entryZ],[leafWidth-.056,transomH,.042],office);
  pane.castShadow=false;pane.name='staffroom-transom';
 }
 B(officePaint,[OFFICE.doorX,(lintel+CEILING_HEIGHT)/2,entryZ],[entryWidth,CEILING_HEIGHT-lintel,.22],office);
 const officeDoors=[];for(const [i,x]of [OFFICE.doorMinX,OFFICE.doorMaxX].entries()){
  const hinge=new T.Group();hinge.name='office-countdown-door';hinge.position.set(x,0,entryZ);const panel=new T.Group();panel.rotation.y=i===0?Math.PI/2:-Math.PI/2;hinge.add(panel);schoolDoorLeaf(panel,leafWidth,3.02,officeGlazing,i===1);office.add(hinge);markDynamic(hinge);officeDoors.push(hinge);hinge.traverse(o=>{if(o.isMesh)o.userData.campusTarget={type:'door',id:'office'};});targets.doors.push({id:'office',object:hinge,point:new T.Vector3(x,1.30,entryZ),duration:INTERACTION_SECONDS});
 }
 const books=['#754438','#344758','#a28b53','#526951','#adac93','#615569'].map(c=>mat(c,{roughness:.83}));
 for(const z of officeShelfCenters){
  B(darkWood,[OFFICE.minX+.08,1.4,z],[.06,2.78,2.32],office);for(const zz of [z-1.13,z+1.13])B(officeWood,[OFFICE.minX+.35,1.4,zz],[.60,2.78,.06],office);
  for(let r=0;r<=4;r++){const y=.79+r*.49;B(officeWood,[OFFICE.minX+.35,y,z],[.60,.045,2.32],office);if(r===4)continue;
   for(let n=0;n<15;n++){if((r*13+n*7+Math.round(z))%19===0)continue;const h=.26+(n*7+r)%6*.029,zz=z-1+n*.14;
    const book=B(books[(n*5+r+Math.round(z))%6],[OFFICE.minX+.415,y+h/2+.026,zz],[.31,h,.095+(n%3)*.012],office);book.rotation.x=((n+2*r)%9===0?.07:0);
    if(n%3!==0)B(M.paper,[OFFICE.minX+.574,y+h*.66,zz],[.008,.035,.069],office);
   }
  }
  for(const side of [-1,1]){const zz=z+side*.55;B(officeWood,[OFFICE.minX+.63,.41,zz],[.062,.73,1.07],office);B(darkWood,[OFFICE.minX+.668,.41,zz],[.018,.57,.86],office);B(edge,[OFFICE.minX+.695,.57,zz-side*.34],[.033,.085,.019],office);}

 }
 // The lunch drawer slides out as a whole tray; target meshes survive static
 // geometry baking so interaction follows the visible drawer, not a hidden box.
 const desk=new T.Group();desk.name='office-openable-lunch-desk';desk.position.set(OFFICE_DESK.x,0,OFFICE_DESK.z);desk.rotation.y=OFFICE_DESK.yaw;office.add(desk);
 function addOfficeBody(table){
  const imported=cloneFurniture67('office-desk');
  if(imported){
   imported.traverse(o=>{if(o.isMesh)surfaceDetail(o.material,'oak',.64);});
   table.add(imported);const front=imported.getObjectByName('office-desk-drawer-front');front?.removeFromParent();return front;}
  rounded(officeWood,[0,.94,0],[2.20,.09,1.02],.018,null,table);for(const x of[-.89,.89]){B(darkWood,[x,.46,.06],[.30,.86,.87],table);B(seal,[x,.04,.06],[.29,.08,.84],table);}B(darkWood,[0,.58,.44],[1.55,.60,.04],table);return null;
 }
 const importedFront=addOfficeBody(desk);
 const officeDrawer=new T.Group();officeDrawer.name='teacher-lunch-drawer';officeDrawer.position.set(0,.67,-.08);desk.add(officeDrawer);
 if(importedFront){
  officeDrawer.add(importedFront);importedFront.position.sub(officeDrawer.position);
  B(darkWood,[-.255,.055,0],[1.065,.022,.70],officeDrawer);
  for(const x of[-.79,.28])B(officeWood,[x,.135,0],[.018,.14,.70],officeDrawer);
  B(officeWood,[-.255,.135,.34],[1.065,.14,.018],officeDrawer);
  officeDrawer.userData.itemFloor=.737;officeDrawer.userData.itemX=-.255;
  officeDrawer.userData.handTarget={floor:.744,lip:.905,width:1.04,depth:.68,x:-.255};
 }else{
  B(darkWood,[0,-.12,0],[1.44,.04,.76],officeDrawer);for(const x of[-.72,.72])B(officeWood,[x,.01,0],[.035,.25,.76],officeDrawer);B(officeWood,[0,.01,.37],[1.45,.25,.035],officeDrawer);rounded(officeWood,[0,.01,-.39],[1.52,.28,.055],.006,null,officeDrawer);rounded(edge,[0,.04,-.43],[.24,.025,.035],.006,null,officeDrawer);
 }
 markDynamic(desk);desk.traverse(o=>{if(o.isMesh)o.userData.campusTarget={type:'officeDesk',id:OFFICE_DESK.id};});
 function drawerPoint(plan){const p=officeOffset(plan,0,-.45);return new T.Vector3(p.x,.98,p.z);}
 targets.officeDesks.push({id:OFFICE_DESK.id,object:desk,drawer:officeDrawer,itemParent:officeDrawer,point:drawerPoint(OFFICE_DESK)});
 const officeDrawers=new Map([[OFFICE_DESK.id,officeDrawer]]);
 const mobileBoard=new T.Group();mobileBoard.name='office-mobile-board';mobileBoard.position.set(OFFICE_BOARD.x,0,OFFICE_BOARD.z);office.add(mobileBoard);B(edge,[0,1.78,0],[2.70,1.40,.06],mobileBoard);B(M.white,[0,1.78,-.038],[2.61,1.31,.016],mobileBoard);if(artwork.teacherTutorial){const tutorialGeo=new T.PlaneGeometry(2.54,1.27);assets.add(tutorialGeo);const tutorial=mesh(tutorialGeo,mat('#fff',{map:artwork.teacherTutorial,transparent:true,depthWrite:false,roughness:.82}),[0,1.78,-.050],[1,1,1],[0,Math.PI,0],mobileBoard);tutorial.name='teacher-tutorial-whiteboard';}for(const x of[-1.20,1.20]){B(edge,[x,1.14,0],[.04,2.20,.04],mobileBoard);rounded(edge,[x,.10,0],[.06,.045,.70],.008,null,mobileBoard);for(const z of[-.28,.28])cylinder(seal,[x,.045,z],[.045,.027,.045],[0,0,Math.PI/2],mobileBoard);}B(edge,[0,1.06,-.10],[2.60,.025,.16],mobileBoard);
 // Keep one exercise book and a single pen on the office desk, just as the
 // classroom surface does. The lunch is created by the item system inside.
 rounded(M.paper,[.55,1.005,.08],[.37,.035,.29],.005,[0,.12,0],desk);cylinder(blue,[.22,1.004,-.06],[.006,.18,.006],[0,0,Math.PI/2],desk);
 const officeScreens=new Map();
 for(const d of OFFICE_DESKS){
  let table=desk;
  if(d!==OFFICE_DESK){table=new T.Group();table.name=d.id;table.position.set(d.x,0,d.z);table.rotation.y=d.yaw;office.add(table);addOfficeBody(table);rounded(M.paper,[.55,1.005,.08],[.37,.035,.29],.005,[0,.12,0],table);cylinder(blue,[.22,1.004,-.06],[.006,.18,.006],[0,0,Math.PI/2],table);
   const drawer=officeDrawer.clone(true);drawer.name=d.id+'-drawer';table.add(drawer);officeDrawers.set(d.id,drawer);markDynamic(table);table.traverse(o=>{if(o.isMesh)o.userData.campusTarget={type:'officeDesk',id:d.id};});targets.officeDesks.push({id:d.id,object:table,drawer,itemParent:drawer,point:drawerPoint(d)});
  }
  const computer=buildDesktop55({parent:table,box,rounded,mat,x:-.42,y:.985,z:0,id:d.id+'-computer',bakeStatic});assets.add(computer.screen.geometry);materials.add(computer.screen.material);officeScreens.set(d.id,computer.screen);
 }
 function tube(points,radius,material,parent){const g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'centripetal'),points.length*5,radius,8,false);assets.add(g);return mesh(g,material,[0,0,0],[1,1,1],null,parent);}
 const upholstery=mat('#363e3e',{roughness:.87}),chairMetal=mat('#8d9898',{metalness:.65,roughness:.34});
 for(const c of OFFICE_CHAIRS){const chair=new T.Group();chair.name=c===OFFICE_CHAIR?'office-sittable-chair':c.id;chair.position.set(c.x,0,c.z);chair.rotation.y=c.yaw;office.add(chair);
 const swivelChair=placeFurniture67(chair,'office-chair');
 if(swivelChair)swivelChair.traverse(o=>{if(o.isMesh)surfaceDetail(o.material,'fabric',.54);});
 else{
 rounded(upholstery,[0,.485,0],[.70,.075,.55],.025,null,chair);rounded(upholstery,[0,.89,-.29],[.65,.45,.08],.022,[-.08,0,0],chair);
 for(const x of [-.29,.29]){tube([[x,.04,.34],[x,.04,-.30],[x,.10,-.34],[x,.48,-.28],[x,1.08,-.32]],.018,chairMetal,chair);tube([[x,.46,-.25],[x,.46,.24],[x,.39,.27],[x,.04,.34]],.018,chairMetal,chair);for(const z of [-.30,.34])rounded(seal,[x,.02,z],[.065,.04,.066],.010,null,chair);}
 }
 markDynamic(chair);chair.traverse(o=>{if(o.isMesh)o.userData.campusTarget={type:'officeChair',id:c.id};});targets.officeChairs.push({id:c.id,object:chair,point:new T.Vector3(c.x,.6,c.z)});}
 // Physical pre-match changing lockers; each door is an independent target.
 const locker=new T.Group();locker.name='role-changing-locker';locker.position.set(ROLE_LOCKER.x,0,ROLE_LOCKER.z);enclosure.add(locker);
 const lockerShell=mat('#78899c',{metalness:.26,roughness:.56}),lockerFace=mat('#d5dce0',{metalness:.20,roughness:.59});
 const badgeGeometry=new T.PlaneGeometry(.37,.40);assets.add(badgeGeometry);
 for(const [i,z] of [-.99,0,.99].entries()){
  // Keep the retired teacher door in the scenery. Each active bay
  // carries its own role, including on the bus station's cloned locker.
  const role=[null,'student','teacher'][i],bay=new T.Group();
  bay.name='role-locker-'+(role??'inactive');locker.add(bay);
  bay.userData.lockerRole=role;
  B(lockerShell,[0,1.13,z],[.68,2.26,.82],bay);
  rounded(lockerFace,[-.355,1.13,z],[.035,2.20,.76],.008,null,bay).name='locker-door';
  for(const y of [.21,1.91])for(let n=0;n<(y<1?9:4);n++)B(seal,[-.375,y+n*.026,z],[.009,.011,.36],bay);
  rounded(seal,[-.389,1.09,z-.27],[.032,.14,.03],.007,null,bay);
  const badge=texture(128,144,c=>{
   c.fillStyle='#252927';
   function person(x,y,size,skirt){
    c.save();c.translate(x,y);c.scale(size,size);c.beginPath();c.arc(0,-27,8,0,2*Math.PI);c.fill();
    c.lineCap='round';c.lineWidth=6;c.strokeStyle='#252927';
    for(const side of [-1,1]){c.beginPath();c.moveTo(side*8,-10);c.lineTo(side*16,10);c.moveTo(side*5,9);c.lineTo(side*6,33);c.stroke();}
    c.beginPath();c.moveTo(-8,-16);c.lineTo(8,-16);c.lineTo(skirt?14:8,13);c.lineTo(skirt?-14:-8,13);c.fill();c.restore();
   }
   if(i===1){person(37,70,.87,false);person(89,70,.87,true);}else person(64,68,i===0?.94:1.23,i===0);
  });
  mesh(badgeGeometry,mat('#fff',{map:badge,transparent:true,depthWrite:false}),[-.379,.96,z],[1,1,1],[0,-Math.PI/2,0],bay);
  B(edge,[-.375,1.61,z],[.011,.092,.36],bay);
  if(role)bay.traverse(o=>{if(o.isMesh)o.userData.campusTarget={type:'locker',id:role,role};});
 }
 markDynamic(locker);targets.lockers.push({id:'role',object:locker,point:new T.Vector3(ROLE_LOCKER.x-.44,1.2,ROLE_LOCKER.z)});
 const {lift,liftPanel,liftDoors,placeLiftDoors,lightKeys,displayFloor}=buildLiftCabin({
  ends,offset:liftOffset,texture,assets,mat,mesh,box:B,floor,markDynamic
 });
 box(cream,[LIFT.x,(3.12+CEILING_HEIGHT)/2,-10.1+liftOffset],
  [LIFT.maxX-LIFT.minX,CEILING_HEIGHT-3.12,.2],null,ends).name='lift-entry-lintel';
 // Seal the storage recess on the field floor only. The hall ceiling and
 // both classroom transoms continue at their ordinary, unscaled height.
 const landing1=new T.Group();landing1.name='field-lift-landing';landing1.visible=false;
 const {minZ:gateEnd,maxZ:landingEnd}=FIELD_LANDING;
 const soffit=CEILING_HEIGHT;
 B(cream,[entry.wallX-.10,wallY,(entry.minZ+entry.maxZ)/2],
  [.20,wallHeight,entry.maxZ-entry.minZ],landing1).name='field-closed-recess';
 const run=landingEnd-gateEnd,landingZ=(gateEnd+landingEnd)/2;
 const innerFace=new T.PlaneGeometry(run,soffit);assets.add(innerFace);
 const lining=mesh(innerFace,cream,[CORRIDOR.minX+.016,soffit/2,landingZ],[1,1,1],[0,Math.PI/2,0],landing1);
 lining.name='field-lift-wall-lining';
 // Return the exterior skirting to the fence posts. Leave the shared
 // central trim and both aluminium sills uncovered. A continuous cap
 // hides the different slab thicknesses above the office and the hall.
 const wallStart=OFFICE_WORLD.minZ-.20,wallEnd=CORRIDOR.maxZ+.20;
 for(const [lo,hi] of [[wallStart,PARTITIONS[0].minZ],[PARTITIONS.at(-1).maxZ,wallEnd]]){
  B(skirting,[7.30,.065,(lo+hi)/2],[.224,.13,hi-lo],landing1).name='field-outer-skirt';
 }
 const edgeZ=(wallStart+wallEnd)/2,span=wallEnd-wallStart;
 B(cream,[7.25,CEILING_HEIGHT+.066,edgeZ],[.22,.176,span],landing1).name='field-hall-fascia';
 B(skirting,[7.222,CEILING_HEIGHT+.154,edgeZ],[.286,.058,span],landing1);
 B(frameGroove,[7.133,CEILING_HEIGHT-.031,edgeZ],[.138,.031,span],landing1);
 const fieldBounce={value:false};
 // Intervals stop at the outer edges of the school, office and lift
 // casings. The field floor alone has no opening into the dark bay.
 const hallGaps={
  west:DOORS.map(d=>[d.minZ-.0275,d.maxZ+.0275]),
  south:[[OFFICE_WORLD.doorMinX-.028,OFFICE_WORLD.doorMaxX+.028]],
  north:[[LIFT.minX-.245,LIFT.maxX+.245]]
 };
 const hallReturns=new T.Group();hallReturns.name='hall-finish-returns';
 // The shared partition has a 12 mm lip. Bring only the corridor side
 // out to the same depth as the adjoining skirting without covering a jamb.
 for(const [i,p] of PARTITIONS.entries()){
  const lo=hallGaps.west[i-1]?.[1]??p.minZ,hi=hallGaps.west[i]?.[0]??p.maxZ;
  const z=(lo+hi)/2;
  B(skirting,[CORRIDOR.minX+.031,.065,z],[.038,.13,hi-lo],hallReturns);
  B(edge,[CORRIDOR.minX+.025,.137,z],[.05,.012,hi-lo],hallReturns);
 }
 for(const [m,y,h,depth] of [[skirting,.065,.13,.05],[edge,.137,.012,.05]]){
  for(const b of wallRuns(CORRIDOR,hallGaps,depth)){
   if(b.alongZ)continue;
   B(m,[b.x,y,b.z],[b.w,h,b.d],hallReturns).name='hall-'+b.side+'-base';
  }
 }
 const dormReturns=new T.Group();dormReturns.name='dorm-finish-returns';
 const dormTrim=mat(DORM_SKIRT.color,{roughness:.72});
 for(const b of wallRuns(CORRIDOR,hallGaps,DORM_SKIRT.depth)){
  if(!b.alongZ)B(dormTrim,[b.x,DORM_SKIRT.height/2,b.z],[b.w,DORM_SKIRT.height,b.d],dormReturns);
 }
 // Stop the tiled rail at window reveals, the entrance to the bay and both
 // door casings. Keep the long wall and the returns at one joint height.
 const breaks=side=>openings.filter(o=>o.side===side&&(side===2||o.facade===2))
  .map(o=>[o.minZ,o.maxZ]);
 const tiledGaps={...hallGaps,
  west:[...hallGaps.west,...breaks(1),[returnEdge,entry.maxZ]].sort((a,b)=>a[0]-b[0]),
  east:breaks(2)
 };
 for(const [y,h,depth] of [[1.203,.13,.018],[1.259,.013,.025]]){
  for(const b of wallRuns(CORRIDOR,tiledGaps,depth)){
   B(railPaint,[b.x,y,b.z],[b.w,h,b.d],facades[2]).name='washroom-hall-cap';
  }
 }
 const landingStone=fitFieldLanding({group:landing1,box:B,mat,texture,assets,cream,skirting,veneer:surfaces?.veneer,
  bounds:FIELD_LANDING,hall:CORRIDOR,openings:hallGaps,top:soffit,windowStart:outerWindowZ+.06,windowEnd:outerWindowZ+windowHalf-.08,
  wallHeight,portalWidth:LIFT.maxX-LIFT.minX});
 wallPrint('field-landing-thanks','thanks',1.00,1.25,[CORRIDOR.maxX-.012,1.995,landingEnd-3.35],-Math.PI/2,landing1);
 const floorPaint=mat('#ffffff',{transparent:true,depthWrite:false,roughness:.95});
 const paintGeometry=new T.PlaneGeometry(.75,.75);assets.add(paintGeometry);
 const levelMark=mesh(paintGeometry,floorPaint,[entry.wallX+.012,2.13,pierStart+pierWidth/2],[1,1,1],[0,Math.PI/2,0],corridorSkin);
 levelMark.name='hall-floor-mark';
 levelMark.scale.setScalar(Math.min(1,(pierWidth-.04)/.75));
 markDynamic(levelMark);
 const floorSigns=new Map();
 function showFloor(number){
  displayFloor(number);
  if(!floorSigns.has(number)){
   const caption=number===0?'G':number+'F';
   const paint=texture(192,192,c=>{
    c.strokeStyle=c.fillStyle='#285672';c.lineWidth=6;
    c.beginPath();c.arc(96,96,86,0,Math.PI*2);c.stroke();
    c.font=number===1?'bold 93px sans-serif':'bold 72px sans-serif';c.textAlign='center';c.fillText(caption,96,120,148);
   });
   floorSigns.set(number,paint);
  }
  floorPaint.map=floorSigns.get(number);
 }
 showFloor(campusFloor('classroom'));
 // Two actual paper strips lie just in front of the closed leaves. Separate
 // depths prevent flicker where the strips cross; the door geometry stays intact.
 if(!ELEVATOR_ENABLED){
  const sealInk=texture(1024,128,(c,w,h)=>{
   c.fillStyle='#f5e8ca';c.fillRect(0,0,w,h);
   c.strokeStyle='#ae302a';c.lineWidth=3;c.strokeRect(12,10,w-24,h-20);
   c.fillStyle='#9f2924';c.textAlign='center';c.textBaseline='middle';c.font='bold 88px "Kaiti SC","STKaiti","KaiTi",serif';
   for(const x of [w*.19,w*.5,w*.81])c.fillText('封',x,h*.53);
  });
  const paper=mat('#fff',{map:sealInk,roughness:.97,metalness:0});
  for(const [i,angle]of [-.42,.42].entries()){
   const strip=B(paper,[LIFT.x,1.62,-10.012+i*.009],[LIFT.maxX-LIFT.minX+.06,.255,.004],lift);
   strip.rotation.z=angle;strip.name='lift-paper-seal-'+i;
  }
 }
 // Stair profile is shared by floorHeight, navigation support and the render.
 const tiered=new T.Group();tiered.name='tiered-classroom-floor';scene.add(tiered);tiered.visible=false;
 // One top and one riser mesh per layout, built only when selected. Switching
 // rounds replaces both together, so no old surfaces or ray targets remain.
 const riser=mat('#b4b1a5',{roughness:.87,vertexColors:true});
 const lectureMeshes=new Map();
 let installedTiles=null;
 function setLectureSurface(seats){
  const tiles=floorTiles('tiered',seats);
  if(tiles===installedTiles)return;
  installedTiles=tiles;
  while(tiered.children.length)tiered.remove(tiered.children[0]);
  if(!lectureMeshes.has(tiles)){
   const top={p:[],uv:[],c:[]},sides={p:[],uv:[],c:[]};
   function quad(dest,pts,colors){
    for(const i of [0,1,2,0,2,3]){
     const [x,y,z]=pts[i];
     dest.p.push(x,y,z);dest.uv.push(x/1.6,z/1.6);
     if(colors)dest.c.push(colors[i],colors[i],colors[i]);
    }
   }
   // Cast stone nosing along exposed landings (16:56, 50:18). Cut
   // it from the actual tread, so trim never floats above the walking
   // plane or crosses a joint between two tiles at the same elevation.
   const risers=lectureRisers(tiles);
   for(const t of tiles){
    const {minX:l,maxX:r,minZ:f,maxZ:b,height:h}=t;
    const xs=new Set([l,r]),zs=new Set([f,b]),edges=[];
    for(const {x,z,u,v,top} of risers){
     if(top!==h)continue;
     // Riser winding points into the landing on its right. Narrow steps
     // are mostly solid cap; the wider platforms retain a terrazzo inlay.
     const dx=Math.sign(v-z)*.166,dz=Math.sign(x-u)*.166;
     const x0=Math.max(l,Math.min(x,u,x+dx)),x1=Math.min(r,Math.max(x,u,x+dx));
     const z0=Math.max(f,Math.min(z,v,z+dz)),z1=Math.min(b,Math.max(z,v,z+dz));
     if(x1<=x0||z1<=z0)continue;
     xs.add(x0);xs.add(x1);zs.add(z0);zs.add(z1);edges.push({x0,x1,z0,z1});
    }
    const X=[...xs].sort((a,b)=>a-b),Z=[...zs].sort((a,b)=>a-b);
    for(let i=1;i<X.length;i++)for(let j=1;j<Z.length;j++){
     const a=X[i-1],c=X[i],d=Z[j-1],e=Z[j];
     const corners=[[a,h,d],[a,h,e],[c,h,e],[c,h,d]];
     if(edges.some(o=>a>=o.x0&&c<=o.x1&&d>=o.z0&&e<=o.z1))quad(sides,corners,[.91,.91,.91,.91]);
     else quad(top,corners);
    }
   }
   for(const {x,z,u,v,top:h,bottom} of risers){
    const band=(y0,y1,ca,cb)=>quad(sides,[[u,y1,v],[x,y1,z],[x,y0,z],[u,y0,v]],[cb,cb,ca,ca]);
    const lip=h-.017,foot=bottom+Math.min(.07,(h-bottom)*.42);
    band(lip,h,.57,1.07);
    band(foot,lip,.48,.68);
    band(bottom,foot,.23,.48);
   }
   const parts=[];
   for(const [data,finish,name] of [[top,floorMat,'treads'],[sides,riser,'risers']]){
    const g=new T.BufferGeometry();
    for(const [key,values,n] of [['position',data.p,3],['uv',data.uv,2],['color',data.c,3]]){
     if(values.length)g.setAttribute(key,new T.Float32BufferAttribute(values,n));
    }
    g.computeVertexNormals();g.computeBoundingSphere();assets.add(g);
    const part=new T.Mesh(g,finish);part.name='lecture-'+name;
    part.receiveShadow=part.castShadow=true;parts.push(part);
   }
   lectureMeshes.set(tiles,parts);
  }
  tiered.add(...lectureMeshes.get(tiles));
 }
 setLectureSurface(null);
 for(const x of [westWallX,7.30])upperColumn(x,-.59,.20,19.22);
 upperColumn(classMidX,-10.10,classWidth,.20);upperColumn(classMidX,8.91,classWidth,.22);
 // The three slabs meet at shared boundaries. The former office slab began
 // at 8.80 while both school slabs ended at 9.01, causing coplanar flicker.
 const classroomCeiling=B(ceilingMaterial,[classMidX,4.59,(CLASSROOM.minZ+CLASSROOM.maxZ)/2],[classWidth+.20,.16,CLASSROOM.maxZ-CLASSROOM.minZ+.20],ceilingRig);
 classroomCeiling.name='campus-ceiling-classroom';markDynamic(classroomCeiling);
 B(ceilingMaterial,[corridorMidX+.05,4.59,corridorMidZ+.01],[corridorWidth+.30,.16,corridorLength+.42],enclosure).name='campus-ceiling-corridor';B(officeCeiling,[officeMidX,OFFICE.height+.08,(9.02+officeEnd)/2],[officeWidth+.32,.16,officeEnd-9.02],office).name='campus-ceiling-office';
 const tubeHeight=4.142;
 const lamp=mat('#f3f1db',{emissive:'#fff6d6',emissiveIntensity:.48,roughness:.3});
 // A shared folded reflector section for the corridor, office and bus stop.
 // The sockets hold the tubes at the same height as the lighting samples.
 const reflector=new T.Shape();
 reflector.moveTo(-.135,-.041);
 for(const [w,h] of [[-.135,-.022],[-.111,.026],[.111,.026],[.135,-.022],[.135,-.041],
  [.118,-.041],[.104,-.005],[-.104,-.005],[-.118,-.041]])reflector.lineTo(w,h);
 reflector.closePath();
 const reflectorGeo=new T.ExtrudeGeometry(reflector,{depth:1.32,bevelEnabled:false});
 reflectorGeo.translate(0,0,-.66);reflectorGeo.rotateY(Math.PI/2);assets.add(reflectorGeo);
 const officeTube=mat('#f3f2e7',{emissive:'#fff7de',emissiveIntensity:1.55,roughness:.3});
 officeTube.name='staffroom-powered-tubes';
 function fluorescent(x,z,parent,tubeMaterial=lamp){
  mesh(reflectorGeo,edge,[x,4.19,z],[1,1,1],null,parent).name='school-lamp-reflector';
  B(seal,[x,4.18,z],[1.32,.012,.208],parent);
  for(const side of [-1,1]){
   const xx=x+side*.45;
   B(edge,[xx,CEILING_HEIGHT-.01,z],[.085,.02,.082],parent);
   B(blue,[xx,4.353,z],[.012,.274,.012],parent);
   B(edge,[x+side*.67,4.18,z],[.020,.073,.27],parent);
   B(edge,[x+side*.61,4.154,z],[.05,.048,.207],parent);
   cylinder(tubeMaterial,[x,tubeHeight,z+side*.065],[.018,1.17,.018],[0,0,Math.PI/2],parent);
  }
 }
 // The observed classroom has a plain plaster ceiling. The old dense tile
 // grid added visual noise and was not supported by the reference.
 const sharedHallLamp=new T.Group();sharedHallLamp.name='school-fluorescent';sharedHallLamp.userData.tubeHeight=tubeHeight;fluorescent(0,0,sharedHallLamp);
 const extraClassFixtures=new T.Group(),singleHallFixtures=new T.Group(),dayHallFixtures=new T.Group();
 dayHallFixtures.name='daytime-paired-hall-lights';singleHallFixtures.name='single-row-hall-lights';
 for(const z of [-6.05,.23,5.38]){
  const fitting=new T.Group();fitting.position.z=z;fitting.rotation.y=Math.PI/2;
  extraClassFixtures.add(fitting);fluorescent(0,0,fitting);
 }
 for(let z=CORRIDOR.minZ+3;z<CORRIDOR.maxZ-1;z+=4.5){
  fluorescent(corridorMidX,z,singleHallFixtures);
  for(const x of [corridorMidX-1.16,corridorMidX+1.16]){
   const fitting=new T.Group();fitting.position.set(x,0,z);fitting.rotation.y=Math.PI/2;
   dayHallFixtures.add(fitting);fluorescent(0,0,fitting);hallLampCenters.push({x,y:tubeHeight,z});
  }
 }
 // A short return at the upper edge of each long wall catches the light
 // above the tubes. It stops at the hall wall, clear of every door opening.
 for(const wallX of [CORRIDOR.minX,CORRIDOR.maxX]){
  const inward=wallX===CORRIDOR.minX?1:-1;
  B(skirting,[wallX+inward*.033,4.395,corridorMidZ],[.066,.17,corridorLength],dayHallFixtures);
  B(recess,[wallX+inward*.056,4.475,corridorMidZ],[.111,.025,corridorLength],dayHallFixtures);
 }
 const officeLampCenters=[],officeFixtures=new T.Group();officeFixtures.position.y=OFFICE.height-CEILING_HEIGHT;office.add(officeFixtures);
 for(const x of [officeMidX-officeWidth*.255,officeMidX+officeWidth*.255])for(const z of [OFFICE.minZ+2.09,OFFICE.maxZ-1.96]){
  const fixture=new T.Group();fixture.position.set(x,0,z);fixture.rotation.y=Math.PI/2;
  officeFixtures.add(fixture);fluorescent(0,0,fixture,officeTube);
  officeLampCenters.push({...endPoint(x,z),y:tubeHeight+officeFixtures.position.y});
 }
 const grilleBody=mat('#c3c5ba',{roughness:.82}),grilleWell=mat('#626b67',{roughness:.91});
 for(const z of [OFFICE.minZ+2.09,OFFICE.maxZ-1.96]){
  const x=officeMidX,y=OFFICE.height;
  rounded(grilleBody,[x,y-.033,z],[.99,.067,1.17],.015,null,office);
  B(grilleWell,[x,y-.071,z],[.78,.014,.88],office);
  for(let i=0;i<11;i++)B(grilleBody,[x,y-.083,z-.41+i*.082],[.746,.024,.026],office);
 }
 const bin=new T.Group();bin.position.set(officeBinPlan.x,0,officeBinPlan.z);office.add(bin);
 const shell=mat('#9daaa3',{roughness:.66}),rim=mat('#c2cbc2',{roughness:.62});
 const {width:bw,depth:bd,height:bh}=officeBinPlan;
 bin.name='staffroom-open-bin';
 rounded(shell,[0,(bh-.11)/2,0],[bw-.02,bh-.11,bd-.02],.022,null,bin);
 B(seal,[0,bh-.11,0],[bw-.035,.012,bd-.035],bin);
 for(const side of [-1,1]){
  B(shell,[side*(bw/2-.02),bh-.075,0],[.02,.10,bd-.02],bin);
  B(shell,[0,bh-.075,side*(bd/2-.02)],[bw-.06,.10,.02],bin);
  rounded(rim,[side*(bw/2-.018),bh-.018,0],[.036,.036,bd],.007,null,bin);
  rounded(rim,[0,bh-.018,side*(bd/2-.018)],[bw-.072,.036,.036],.007,null,bin);
 }
 const recycle=texture(128,160,(c,w,h)=>{
  c.strokeStyle='#387a82';c.lineWidth=8;c.lineCap='round';c.lineJoin='round';
  c.translate(w/2,h*.42);
  for(let i=0;i<3;i++){
   c.beginPath();c.moveTo(-43,6);c.lineTo(-12,-46);c.quadraticCurveTo(-4,-60,5,-46);c.lineTo(21,-18);c.stroke();
   c.beginPath();c.moveTo(3,-22);c.lineTo(21,-18);c.lineTo(26,-35);c.stroke();
   c.rotate(2*Math.PI/3);
  }
  c.fillStyle='#387a82';c.fillRect(-42,61,84,5);
 });
 const recyclePrint=mat('#ffffff',{map:recycle,transparent:true,depthWrite:false,roughness:.95});
 const label=B(recyclePrint,[0,.31,bd/2-.009],[.16,.20,.001],bin);
 label.castShadow=false;
 const switchX=OFFICE.doorMaxX+.20;
 rounded(grilleBody,[switchX,1.45,OFFICE.minZ+.018],[.175,.160,.04],.008,null,office);
 for(const dx of [-.041,.041])for(const dy of [-.032,.032])B(rim,[switchX+dx,1.45+dy,OFFICE.minZ+.047],[.059,.052,.022],office);
 rounded(grilleBody,[switchX+.206,1.45,OFFICE.minZ+.018],[.161,.165,.04],.008,null,office);
 B(mat('#769a85',{roughness:.44}),[switchX+.206,1.475,OFFICE.minZ+.043],[.126,.063,.012],office);
 for(const side of [-1,1])B(rim,[switchX+.206+side*.034,1.418,OFFICE.minZ+.043],[.045,.016,.012],office);
 // Return the small corner column into the skirting on both walls.
 const col=OFFICE.corner,xCol=OFFICE.maxX-col/2,zCol=OFFICE.minZ+col/2;
 B(officePaint,[xCol,OFFICE.height/2,zCol],[col,OFFICE.height,col],office);
 B(officeTrim,[xCol-.021,.065,zCol+.021],[col+.046,.13,col+.046],office);

 const doorwayZ=OFFICE_WORLD.doorZ;
 // Positions are local to the movable classroom ceiling, as are the fixtures.
 // The front row of low reflectors is transverse to the two banks
 // over the desks. Set out the housings and their light samples together.
 // The ordinary front rotates with the teaching end, the volume does not.
 const boardLamps=[-1.48,1.48].map(dx=>({x:CLASS_TURN.x+dx,y:3.966,z:-6.22,halfLength:.937,alongX:true,output:.535}));
 const boardHousing=mat('#85aab4',{metalness:.17,roughness:.45});
 const diffuser=mat('#e9f6f2',{emissive:'#f7fff9',emissiveIntensity:.56,roughness:.51});
 const boardTop=teachingRoomHeight('classroom');
 for(const {x,y,z,halfLength} of boardLamps){
  const localX=CLASS_TURN.x-x,localZ=CLASS_TURN.z-z;
  const span=halfLength*2+.10,top=y+.113;
  const carrier=new T.Group();
  carrier.name='chalkboard-floodlight';
  carrier.position.set(localX,0,localZ);
  campusWallProps.ordinaryFront.add(carrier);
  const reflector=new T.Group();
  reflector.position.y=y+.049;
  reflector.rotation.x=-.92;
  carrier.add(reflector);
  B(boardHousing,[0,.033,0],[span,.067,.207],reflector);
  B(edge,[0,-.004,0],[span-.056,.012,.174],reflector);
  for(const sign of [-1,1]){
   const u=sign*halfLength*.76;
   B(edge,[u,boardTop-.009,0],[.08,.018,.065],carrier);
   cylinder(edge,[u,(top+boardTop-.018)/2,0],[.008,boardTop-.018-top,.008],null,carrier);
   B(boardHousing,[sign*(span/2-.017),0,0],[.034,.106,.21],reflector);
   B(boardHousing,[0,-.024,sign*.099],[span,.049,.015],reflector);
   cylinder(diffuser,[0,-.046,sign*.047],[.021,halfLength*2,.021],[0,0,Math.PI/2],reflector);
  }
 }
 const classroomLamps=[-6.40,-.70,4.58].flatMap(z=>[-3.60,3.64].map(x=>({x,y:4.090,z,halfLength:.755})));
 const fluorescents=createFluorescentLighting([
  {...CORRIDOR,minZ:doorwayZ,height:CEILING_HEIGHT,lamps:hallLampCenters,power:6.9,housingSpill:.22},
  {...OFFICE_WORLD,maxZ:doorwayZ,lamps:officeLampCenters,power:13.2,desks:OFFICE_WORLD_DESKS},
  {...CLASSROOM,height:CEILING_HEIGHT,lamps:classroomLamps,boardLamps,power:6.9,housingSpill:.065,reflector:true,maxLift:TIERED_CEILING_HEIGHT-CEILING_HEIGHT}
 ],assets);
 // The door moves independently of the fixed frame. Apply the finish to
 // each original material before daylight and fluorescent light are bound.
 for(const m of [blue,sashPaint,skirting,baySkirt,cabinetEnamel,cabinetPaint,cabinetBack,lockerShell,lockerFace])surfaceDetail(m,'enamel');
 surfaceDetail(leafEnamel,'enamel',.34);
 surfaceDetail(boardFace,'enamel',.24);
 surfaceDetail(boardFrame,'steel',.66);
 surfaceDetail(boardTrim,'polymer',.62);
 surfaceDetail(boardTyre,'rubber',.6);
 for(const m of [edge,frameLip,frameGroove,chairMetal])surfaceDetail(m,'steel');
 for(const m of [seal,receiver])surfaceDetail(m,'rubber',.8);
 surfaceDetail(phoneGreen,'polymer');
 surfaceDetail(windowCloth,'fabric',1.03,1.25);
 surfaceDetail(upholstery,'fabric');
 for(const m of [officeWood,darkWood])surfaceDetail(m,'oak',.72);
 surfaceDetail(stageGrain,'oak',.22,.32);
 for(const m of books)surfaceDetail(m,'paper',1.18,1.45);
 surfaceDetail(riser,'stone',.91);
 const daylight=createClassroomDaylight(openings,hallLampCenters,assets,classroomLamps,[glass,washGlass,officeGlazing]);
 daylight.bind(stepFinish,'toiletFloor');
 assets.add(daylight.seatShade);assets.add(daylight.sky);assets.add(daylight.afternoonSky);assets.add(daylight.fieldSky);assets.add(daylight.coachSky);assets.add(daylight.coolSky);
 for(const m of [cream,wallGreen,revealPaint])daylight.bind(m,'wall');
 daylight.bind(leafEnamel,'enamel');
 for(const m of [blue,frameLip,frameGroove,skirting,sashPaint])daylight.bind(m,'frame');
 for(const m of [frostedGlass,upperGlass])daylight.bind(m,'glass');
 daylight.bind(floorMat,'floor');daylight.bind(ceilingMaterial,'ceiling');
 bindLandingFloor(floorMat,fieldBounce,landingStone,FIELD_LANDING,{get value(){return liftAmount;}});
 const recessFloor=bindAlcoveFloor(floorMat,bayFloor,entry);
 // Local wall return beside the lift. The plaster adjacent to
 // the lift and the raised trim darkens where it meets the steel and wood.
 const wallFinish=cream.onBeforeCompile,wallKey=cream.customProgramCacheKey();
 cream.onBeforeCompile=function(shader,renderer){
  wallFinish.call(this,shader,renderer);
  shader.uniforms.fieldLanding=fieldBounce;
  shader.fragmentShader='uniform bool fieldLanding;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(fieldLanding && vCampusPosition88.x>${(CORRIDOR.minX-.02).toFixed(3)} && vCampusPosition88.z>${gateEnd.toFixed(3)}){
    vec3 p=vCampusPosition88;
    float dc=${soffit.toFixed(3)}-p.y;
    float endGap=${landingEnd.toFixed(3)}-p.z;
    float up=smoothstep(.00,.52,dc);
    float bounce=smoothstep(.0,3.85,endGap);
    outgoingLight*=mix(vec3(1.26,1.19,1.14),vec3(1.45,1.43,1.34),bounce)*(.48+.52*up);
    float reveal=smoothstep(.0,.12,min(abs(p.x-${CORRIDOR.minX.toFixed(3)}),abs(p.x-${CORRIDOR.maxX.toFixed(3)})));
    outgoingLight*=.90+.10*max(reveal,smoothstep(.0,.24,endGap));
    // Diffuse reflection off the pale floor fills the wall below the sign.
    outgoingLight+=vec3(.026,.022,.018)*up*smoothstep(1.15,2.,p.y);
   }else if(nightClass && vCampusPosition88.x>7.37 && vCampusPosition88.z>-11.8){
    vec3 p=vCampusPosition88;
    float edge=smoothstep(.0,.8,p.y)*(1.-smoothstep(2.55,4.38,p.y));
    outgoingLight+=diffuseColor.rgb*vec3(.031,.040,.037)*edge*(.43+.57*smoothstep(4.,12.,p.z));
   }else if(diningCounters && vCampusPosition88.x>${(CORRIDOR.minX-.02).toFixed(3)} && vCampusPosition88.z>0.){
    // Keep the dining hall's ochre paint and break up the solid colour
    // with the same fine plaster below, including the return by the sill.
    vec3 p=vCampusPosition88;
    float textureGrain=0.;
    #ifdef USE_MAP
     textureGrain=clamp((texture2D(map,vMapUv).g-.8)*.75,-.085,.08);
    #endif
    float lower=(1.-smoothstep(.95,1.23,p.y))*smoothstep(0.,3.,p.z);
    float lip=1.-smoothstep(.0,.23,p.y);
    outgoingLight*=mix(vec3(1.),vec3(.94,1.04,.97)*(.97+textureGrain-.20*lip),lower);
   }
   #include <opaque_fragment>`);
 };
 cream.customProgramCacheKey=()=>wallKey+'-foyer377';
 // The exterior shares meshes with every teaching floor. Apply its weather
 // and sky response only on the field side, leaving the hallway paint intact.
 function fieldFinish(materials,key,code){
  for(const m of materials){
   const base=m.onBeforeCompile,cache=m.customProgramCacheKey();
   m.onBeforeCompile=function(shader,renderer){
    base.call(this,shader,renderer);
    shader.uniforms.trackFacade=fieldBounce;
    // Sample the outdoor lighting before the classroom and staffroom apply
    // their separate interior bounce. Keep the renderer's real sun shadows.
    if(key==='plaster')shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
     #include <lights_fragment_end>
     vec3 fieldDiffuse=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;`);
    shader.fragmentShader='uniform bool trackFacade;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     if(trackFacade){
      vec3 face=cameraPosition-vViewPosition*mat3(viewMatrix);
      ${code}
     }
     #include <opaque_fragment>`);
   };
   m.customProgramCacheKey=()=>cache+'-track381-'+key;
  }
 }
 // Use the physical openings for the occlusion under each rolled sill and
 // around the jambs. All parts of the render share metric plaster coordinates.
 const fieldBays=openings.filter(o=>o.side===1&&o.facade===0);
 fieldFinish([cream,revealPaint,officePaint],'plaster',`
  if(abs(face.x-${CLASSROOM.maxX.toFixed(3)})<.006){
   float top=${CEILING_HEIGHT.toFixed(3)}-face.y;
   float contact=.30*(1.-smoothstep(.035,.36,top))+.16*(1.-smoothstep(.125,.61,face.y));
   ${fieldBays.map(o=>`{
    vec2 d=abs(face.zy-vec2(${((o.minZ+o.maxZ)/2).toFixed(3)},${((o.top+o.bottom)/2).toFixed(3)}))-vec2(${((o.maxZ-o.minZ)/2).toFixed(3)},${((o.top-o.bottom)/2).toFixed(3)});
    contact+=.24*(1.-smoothstep(.018,.17,length(max(d,vec2(0.)))));
    contact+=.19*(1.-smoothstep(.02,.15,d.x))*(1.-smoothstep(.025,.23,abs(face.y-${(o.bottom-.11).toFixed(3)})));
   }`).join('')}
   float grain=0.;
   #ifdef USE_MAP
    grain=clamp((texture2D(map,face.zy/2.45).g-.74)*2.25,-.105,.105);
   #endif
   float jamb=min(${DOORS.map(d=>`abs(face.z-(${d.center.toFixed(3)}))`).join(',')})-.80;
   contact+=.22*(1.-smoothstep(0.,.145,max(jamb,face.y-4.20)));
   vec3 plasterTone=mix(vec3(.445,.435,.38),vec3(.60,.56,.485),smoothstep(.12,1.28,face.y));
   outgoingLight=fieldDiffuse/max(material.diffuseColor,vec3(.04))*plasterTone*(1.-contact+grain);
  }`);
 fieldFinish([sashPaint,frameGroove,frameLip,schoolJamb,leafEnamel],'enamel',`
  if(abs(face.x-7.25)<.19 && face.y<4.41 && cameraPosition.x<7.30){
   float up=max(0.,dot(normal,viewMatrix[1].xyz));
   outgoingLight*=mix(vec3(.61,.75,.80),vec3(.96,1.,1.),up);
  }`);
 fieldFinish([frostedGlass,upperGlass],'reflection',`
  vec3 skyRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  float high=smoothstep(-.17,.52,skyRay.y);
  vec3 skyTint=mix(vec3(.195,.337,.36),vec3(.46,.71,.79),high);
  vec2 bead=min(vPaneUv88,1.-vPaneUv88);
  float border=smoothstep(.0,.045,min(bead.x,bead.y));
  // The lit sky faces the track. From inside only a small return remains.
  outgoingLight=mix(outgoingLight,skyTint,skyRay.x<0. ? .73 : .19)*(.78+.22*border);`);
 dayHallFixtures.visible=false;
 const officeLight=new T.PointLight('#fff3db',0,4.08,1.6);officeLight.position.set(officeMidX,OFFICE.height-.72,officeMidZ);office.add(officeLight);
 // Keep the courtyard visible through genuinely transparent exterior panes.
 const yard=mat('#bebcad',{roughness:.93}),grass=mat('#96a47d',{roughness:.97}),curb=mat('#b7c0b0',{roughness:.88});B(yard,[1.25,-.21,6],[58,.20,58]);
 for(const x of [-15.1,14.1]){B(grass,[x,-.15,1],[3.6,.12,34]);for(const xx of [x-1.82,x+1.82])B(curb,[xx,-.085,1],[.08,.13,34]);}
 // A courtyard with real building depth: the front face is piers and spandrels,
 // so each window has an open reveal instead of a pane pasted onto a slab.
 const school=new T.Group();school.name='courtyard-school-wings';room.add(school);
 const block=mat('#d2d4c4',{roughness:.89}),pier=mat('#ccab77',{roughness:.79}),ledge=mat('#f1e8d3',{roughness:.76}),reveal=mat('#697c7c',{roughness:.86}),windowMetal=mat('#9bbec6',{metalness:.38,roughness:.35});
 const reflection=texture(256,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#31525c');g.addColorStop(.57,'#659597');g.addColorStop(1,'#507478');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='rgba(236,249,242,.35)';c.beginPath();c.moveTo(12,25);c.lineTo(181,25);c.lineTo(245,87);c.lineTo(76,87);c.closePath();c.fill();c.fillStyle='rgba(48,93,111,.16)';c.fillRect(0,190,w,7);});
 const pane=mat('#ffffff',{map:reflection,metalness:.20,roughness:.28});
 // Tall green panes seen between the concrete floor bands across the court.
 // All the mullions have depth so a sideways look reveals the jambs.
 const courtPane=mat('#328069',{map:reflection,metalness:.12,roughness:.32});
 const courtBands=mat('#997f65',{roughness:.87});
 // The same courtyard is visible from several floors. Pick finishes for
 // the ordinary classroom's exposure without an extra set of programs.
 const yardFinishes=[
  [courtPane,'#36bba1'],[courtBands,'#514b42'],[pier,'#4c493e'],
  [reveal,'#313d3d'],[windowMetal,'#304e47'],[ledge,'#857f6d'],
  [block,'#768174'],[yard,'#827e70'],[grass,'#798329'],[curb,'#939687']
 ].map(([material,swatch])=>({material,base:material.color.clone(),day:new T.Color(swatch)}));
 function schoolWing(x,z,rotation,bays=8){
  const wing=new T.Group();wing.name='school-wing';wing.position.set(x,0,z);wing.rotation.y=rotation;school.add(wing);
  const west=x<0,bay=west?2.30:2.75,length=bays*bay,depth=4.1,floors=3,storey=2.75;
  const band=west?courtBands:block;
  B(reveal,[depth-.10,4.06,0],[.20,8.28,length],wing);
  for(const end of [-length/2,length/2])B(block,[depth/2,4.06,end],[depth,8.28,.24],wing);
  B(pier,[depth/2,-.04,0],[depth+.25,.16,length+.25],wing);
  for(let row=0;row<=floors;row++){
   const y=row*storey;B(ledge,[depth/2-.16,y,0],[depth+.44,.15,length+.34],wing);
   if(row===floors){B(pier,[-.05,y+.18,0],[.30,.30,length+.14],wing);B(ledge,[-.17,y+.36,0],[.56,.08,length+.45],wing);}
  }
  for(let row=0;row<floors;row++){
   const base=row*storey;
   B(band,[.02,base+.42,0],[.24,.70,length],wing);B(band,[.02,base+2.55,0],[.24,.25,length],wing);
   for(let col=0;col<=bays;col++)B(pier,[.0,base+1.62,-length/2+col*bay],[.33,1.74,.25],wing);
   for(let col=0;col<bays;col++){
    const zz=-length/2+(col+.5)*bay,ww=bay-.30,yy=base+1.59,hh=1.71;
    for(const edgeZ of [zz-ww/2,zz+ww/2])B(reveal,[.26,yy,edgeZ],[.52,hh,.06],wing);
    B(reveal,[.26,base+.75,zz],[.52,.055,ww],wing);B(reveal,[.26,base+2.45,zz],[.52,.055,ww],wing);
    B(west?courtPane:pane,[.49,yy,zz],[.025,hh-.09,ww-.09],wing);
    const divisions=west?3:2;
    for(let i=0;i<=divisions;i++)B(windowMetal,[.455,yy,zz+(i/divisions-.5)*(ww-.11)],[.07,hh-.045,.045],wing);
    for(const y of [base+.79,base+1.96,base+2.41])B(windowMetal,[.455,y,zz],[.07,.045,ww-.055],wing);
    B(ledge,[-.08,base+.73,zz],[.53,.09,ww+.14],wing);
   }
  }
  // The lower covered walkway projects into the courtyard, with a readable
  // soffit, supporting columns and continuous ground-level contact.
  B(ledge,[-.66,2.71,0],[1.66,.16,length+.28],wing);B(pier,[-1.46,2.64,0],[.13,.19,length+.30],wing);
  B(block,[-.68,-.015,0],[1.70,.11,length+.30],wing);
  for(let col=0;col<=bays;col+=2)B(block,[-1.32,1.30,-length/2+col*bay],[.24,2.60,.27],wing);
 }
 // Keep the visible break between the opposite classroom wings. At
 // seated height the player can see beyond them into the far courtyard.
 schoolWing(-24.8,-9.55,Math.PI,6);schoolWing(-27.5,8.45,Math.PI,5);
 schoolWing(23.4,1.1,0);schoolWing(2.5,28.3,-Math.PI/2,6);
 // Opaque foliage stays legible at distance. Anchor the shared sprays on
 // the actual outside of each crown so they break up the silhouette.
 // A single tile of soft clumps echoes the outer sprays. Wrap the
 // clusters across the seam so the canopy has no vertical colour cut.
 const leafShade=texture(256,128,(c,w,h)=>{
  c.fillStyle='#d6e6d7';c.fillRect(0,0,w,h);
  for(let i=0;i<236;i++){
   const x=(i*113.43)%w,y=(i*57.76+17*Math.sin(i))%h;
   c.fillStyle=['#aed1b3','#f1f2cd','#b0cfab','#dfedca','#c1dea8'][i%5];
   for(const dx of [-w,0,w]){
    if(x+dx<-19||x+dx>w+19)continue;
    c.beginPath();c.ellipse(x+dx,y,7+i%10,6+i%6,Math.sin(i)*.4,0,Math.PI*2);c.fill();
   }
  }
 });
 leafShade.wrapS=T.RepeatWrapping;
 const branchMat=mat('#8a7857',{roughness:.96}),crownMat=mat('#ffffff',{map:leafShade,vertexColors:true,roughness:1});
 const leafImage=texture(256,256,(c,w,h)=>{
  c.clearRect(0,0,w,h);
  const leaves=['#506f39','#709542','#90b155','#638044','#7a9d48'];
  for(let i=0;i<95;i++){
   const a=i*2.39996,r=Math.sqrt(i/95)*(101+12*Math.cos(a*4));
   const x=w*.5+Math.cos(a)*r,y=h*.5+Math.sin(a)*r*.85;
   c.fillStyle=leaves[i%leaves.length];c.beginPath();
   c.ellipse(x,y,12+i%5,7+i%4,a+.30*Math.sin(i),0,Math.PI*2);c.fill();
  }
 });
 const leafMat=mat('#ffffff',{map:leafImage,alphaTest:.39,side:T.DoubleSide,roughness:1});
 const leafGeo=new T.PlaneGeometry(.76,.66);assets.add(leafGeo);
 function canopy(seed){
  const g=new T.SphereGeometry(1,12,6),p=g.attributes.position,colors=[],dark=new T.Color('#30553b'),light=new T.Color('#98be50');
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),band=Math.sqrt(Math.max(0,1-y*y));
   const lobe=1+band*(.14*Math.sin(a*3+seed+y*2.1)+.09*Math.cos(a*5-seed-y*3.6));
   p.setXYZ(i,x*lobe*1.38+.15*y,y*1.03+.10*band*Math.sin(a*4+seed),z*lobe*1.23);
   const shade=T.MathUtils.clamp(.19+.53*(y+1)*.5+band*(.21*Math.sin(a*3+seed+y*4)+.065*Math.cos(a*5+seed)),.06,1),col=dark.clone().lerp(light,shade);colors.push(col.r,col.g,col.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();assets.add(g);return g;
 }
 const crowns=[canopy(.4),canopy(2.3),canopy(4.8)];
 // The office now occupies the old rear garden. Keep the complete crowns
 // beyond its rear wall, rather than only relocating their trunk origins.
 const rearTreeZ=endPoint(0,OFFICE.maxZ+3.2).z;
 const trees=[[-17.8,-14.2,2.20],[-18.6,.02,1.35],[-17.8,13.25,2.23],[CORRIDOR.maxX+3.0,-6.1,3.28],[CORRIDOR.maxX+3.5,.3,2.93],[CORRIDOR.maxX+2.9,6.6,3.37],[13.0,rearTreeZ,3.10],[18.0,rearTreeZ,3.50]];
 for(const [n,[x,z,top]]of trees.entries()){
  const tree=new T.Group();tree.name='courtyard-branched-tree';tree.position.set(x,0,z);tree.rotation.y=n*.61;room.add(tree);
  cylinder(branchMat,[0,top*.40-.055,0],[.080,top*.80+.11,.11],null,tree);
  for(let b=0;b<5;b++){const a=b*2.39996+n*.33,reach=.74+(b%2)*.18,ex=Math.sin(a)*reach,ez=Math.cos(a)*reach,ey=top-.36+(b%3)*.14;const curve=new T.CatmullRomCurve3([new T.Vector3(0,top*.53,0),new T.Vector3(ex*.40,top*.78,ez*.40),new T.Vector3(ex,ey,ez)]),g=new T.TubeGeometry(curve,4,.027,5,false);assets.add(g);mesh(g,branchMat,[0,0,0],[1,1,1],null,tree);}
  for(let k=0;k<3;k++){
   const angle=k*2.39996+n*.33,scale=(k===0?.71:.55)*(n===1?.63:1);
   const cx=Math.sin(angle)*.46,cz=Math.cos(angle)*.42,cy=top+.21-k*.14;
   const crown=crowns[(n+k)%3],height=scale*(1.12-k*.05);
   mesh(crown,crownMat,[cx,cy,cz],[scale,height,scale],null,tree);
   const points=crown.attributes.position;
   // Each ring on this sphere has 12 segments plus the closing vertex.
   // Stagger the clumps, keeping their centres just inside the canopy.
   for(let j=0;j<9;j++){
    const row=[2,3,4][j%3],i=row*13+((j*5+n+2*k)%12);
    const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
    const f=(1.02+.17*Math.sin(angle+j*3.4))*scale;
    mesh(leafGeo,leafMat,[cx+x*scale*.98,cy+y*height*.98,cz+z*scale*.98],
     [f,f,1],[-.56*y,Math.atan2(x,z),.57*Math.cos(j+n)],tree);
   }
  }
 }

 // Keep the skyline independent of the interior shadow batch. Looking
 // through an end window sees the city beyond the courtyard, never a room.
 const distantBlocks=createCampusSkyline(courtyardBlocks,{courtyard:true});
 distantBlocks.userData.animated=true;
 assets.add(distantBlocks.geometry);materials.add(distantBlocks.material);room.add(distantBlocks);
 const schoolDoorMotion=createSchoolDoorMotion();let schoolDoorSignature='';
 let officeLocked=false,rearDoorClosed=false,drawerOpen=false,liftAmount=ELEVATOR_ENABLED?1:0,liftTarget=ELEVATOR_ENABLED?1:0;const drawerAmounts=new Map();
 placeLiftDoors(liftAmount);
 const placeSchoolDoors=()=>{for(const[id,leaf]of doors)leaf.rotation.y=schoolDoorMotion[id].amount?-Math.PI/2*schoolDoorMotion[id].amount:0;officeDoors.forEach((g,i)=>g.rotation.y=(i===0?-1:1)*Math.PI/2*schoolDoorMotion.office.amount);};
 const setDoors=state=>{
  lightKeys(state?.map||'classroom',state?.elevator);
  officeLocked=!!state?.officeLocked;rearDoorClosed=!!state?.rearDoorClosed;liftTarget=!ELEVATOR_ENABLED||state?.elevator?.doorClosed?0:1;
  setSchoolDoorTargets(schoolDoorMotion,{rear:rearDoorClosed,front:!!state?.frontDoorClosed,office:!!(state?.officeDoorClosed??officeLocked)});
  if(state?.doorMotion){const signature=JSON.stringify(state.doorMotion);if(signature!==schoolDoorSignature){copySchoolDoorMotion(schoolDoorMotion,state.doorMotion);schoolDoorSignature=signature;}}
  placeSchoolDoors();
 };
 setDoors({officeLocked:false,rearDoorClosed:false});
 enclosure.visible=false;
 const indoorEnclosure=new T.Group();indoorEnclosure.name='indoor-classroom-enclosure';
 enclosure.updateMatrixWorld(true);
 const indoorObjects=[];
 function collectIndoor(o){
  if(o===ends||o.userData.animated)return;
  let animated=false;o.traverse(child=>{animated ||= !!child.userData.animated;});
  const b=new T.Box3().setFromObject(o);
  if(!animated&&!b.isEmpty()&&b.max.x<7.41&&b.max.z<9.03&&b.min.z>=CLASSROOM.minZ-.25){indoorObjects.push(o);return;}
  for(const child of o.children)collectIndoor(child);
 }
 for(const target of [...targets.officeDesks,...targets.officeChairs,...targets.doors.filter(d=>d.id==='office')]){
  const {x,z}=endPoint(target.point.x,target.point.z);target.point.set(x,target.point.y,z);
 }
 for(const child of enclosure.children)collectIndoor(child);
 for(const object of indoorObjects)indoorEnclosure.attach(object);
 return{boardInk,setAlcoveLight,setLectureSurface,fluorescents,classroomLamps,hallLamp:sharedHallLamp,roleLocker:locker,enclosure,indoorEnclosure,corridorSkin,landing1,ceilingMaterial,ceilingRig,upperWalls,curtains,tiered,lift,liftPanel,liftDoors,facades,doors,officeDoors,officeDrawer,officeDrawers,officeScreens,
  attachUpperArchitecture(){
   bakeStatic(endDado);bakeStatic(panelEdges);endDado.add(panelEdges);room.add(endDado);
   bakeStatic(alcove);alcove.add(returnPanels);corridorSkin.add(alcove);
   bakeStatic(classroomCabinet);classroomCabinet.removeFromParent();rearDisplays.removeFromParent();
   certificates.removeFromParent();mural.removeFromParent();notices.removeFromParent();
   bakeStatic(certificates);bakeStatic(mural);bakeStatic(notices);rearDisplays.add(certificates,mural,notices);
   bakeStatic(rearFixtures);rearFixtures.add(classroomCabinet,rearDisplays);bakeStatic(teachingFixtures);room.add(rearFixtures);indoorEnclosure.add(teachingFixtures);
   bakeStatic(teachingHeader);teachingFixtures.add(teachingHeader);
   bakeStatic(campusWallProps.ordinaryFront);teachingFixtures.add(campusWallProps.ordinaryFront);
   for(const group of [posterBay,standardBay]){bakeStatic(group);facades[0].add(group);}
   bakeStatic(dayWest);bakeStatic(sharedWest);
   bakeStatic(glazingTrim);dayWest.add(glazingTrim);
   posterBay.add(dayWest,sharedWest);
   for(const group of [cornice,extraClassFixtures,singleHallFixtures,dayHallFixtures,corridorLowerPanels])bakeStatic(group);
   bakeStatic(schoolFrames);bakeStatic(hallReturns);bakeStatic(dormReturns);enclosure.add(hallReturns,dormReturns);bakeStatic(landing1);bakeStatic(upperLiftPrints);bakeStatic(upperSash);
   corridorSkin.add(schoolFrames,corridorLowerPanels,upperLiftPrints,upperSash);
   ceilingRig.add(cornice,extraClassFixtures);enclosure.add(singleHallFixtures,dayHallFixtures,ceilingRig,upperWalls,indoorEnclosure,corridorSkin);
  },
  daylight,setDaylight(active){
   daylight.setActive(active);
   for(const {material,base,day} of yardFinishes)material.color.copy(daylight.isClassroom?day:base);
   clearLeaf.opacity=daylight.isClassroom ? .045 : glass.opacity;
   dayHallFixtures.visible=active;extraClassFixtures.visible=singleHallFixtures.visible=corridorLowerPanels.visible=returnPanels.visible=!active;
  },
  getTargets(){return targets;},setDoors,getDoorMotion:()=>schoolDoorSnapshot(schoolDoorMotion),
  setOfficeDrawer(open){drawerOpen=!!open;},
  setMap(map,liftDock=ends){
   daylight.setWindowPlan(mapKind(map));
   dayWest.visible=mapKind(map)==='classroom';
   sharedWest.visible=!dayWest.visible;
   for(const part of glazingTrim.children)part.castShadow=!dayWest.visible;
   alcove.visible=mapKind(map)!=='playground';
   const bay=alcove.visible?upperSash:landing1;
   const unused=alcove.visible?landing1:upperSash;
   if(unused.parent)unused.removeFromParent();
   if(!bay.parent)corridorSkin.add(bay);
   fieldBounce.value=landing1.visible=!alcove.visible;upperLiftPrints.visible=alcove.visible;
   const diningWall=mapKind(map)==='cafeteria';
   levelMark.position.set(entry.wallX+(alcove.visible?.012:.025),alcove.visible?2.13:2.648,
    diningWall?entry.minZ-.42:alcove.visible?pierStart+pierWidth/2:landingEnd-3.64);
   levelMark.scale.setScalar(diningWall?1:alcove.visible?Math.min(1,(pierWidth-.04)/.75):1.32);
   if(lift.parent!==liftDock)liftDock.add(lift);
   showFloor(campusFloor(map));finish.set(mapKind(map));teachingHeader.visible=mapKind(map)!=='exam';
   newspaperMaterial.map=['classroom','computer','toilet','exam','cleanup','cafeteria'].includes(mapKind(map))&&artwork.dayChalkboard?artwork.dayChalkboard:poster;
   newspaper.scale.x=newspaperScale*fitPrint(5.38,2.28,newspaperMaterial.map===artwork.dayChalkboard?1921/819:1881/836)[0]/5.38;
   const turn=turnedClass(map);
   sashPaint.color.set(['classroom','cleanup','tiered','computer','exam','hotpot'].includes(mapKind(map))?'#67898a':'#748e8f');
   for(const group of [teachingFixtures,rearFixtures]){
    group.rotation.y=turn?Math.PI:0;
    group.position.set(turn?CLASS_TURN.x:0,0,turn?CLASS_TURN.z:0);
   }
   const stepped=mapKind(map)==='tiered';
   cornice.visible=!stepped&&mapKind(map)!=='toilet';
   rearFixtures.visible=!stepped;
   rearFixtures.position.y=stepped?TIER_STEPS.at(-1).height:0;
   // Window sills stay put. Keep the two chalk marks below them on the
   // board-side wall instead of burying them under the raised back rows.
   for(const {decal,z} of marginNotes)decal.position.z=stepped?Math.min(CLASS_TURN.z-z,TIER_STEPS[0].minZ-.5):z;
   classroomCabinet.visible=['classroom','cleanup'].includes(mapKind(map));
   const ordinary=mapKind(map)==='classroom';
   // Counter the warm classroom return on the enamel, leaving chalk on its own layer.
   boardEnamel.color.set(ordinary ? '#a7d5ff' : '#ffebff');
   // Keep narrow reveals between the mural, notices and certificates.
   const printScale=ordinary ? .854 : .95;
   rearDisplays.scale.set(printScale,printScale,1);
   rearDisplays.position.set(ordinary ? .48 : .16,.02,0);
   // Shorter notice pinboard with its own proportions and sheet spacing.
   notices.scale.y=ordinary ? .76 : 1;
   notices.position.y=ordinary ? .59 : 0;
   mural.scale.set(ordinary ? .92 : 1,ordinary ? .88 : 1,1);
   mural.position.set(ordinary ? -.106 : 0,ordinary ? .22 : 0,0);
   certificates.position.set(ordinary ? -.015 : 0,ordinary ? -.148 : 0,0);
   const washroom=mapKind(map)==='toilet';
   // Print on the plaster itself. An extra 1.14 m light panel would
   // peek out above the shorter dining-room and hotpot finishes.
   endDado.visible=!ordinary&&(!finish.painted||mapKind(map)==='computer');
   dormReturns.visible=mapKind(map)==='dorm';
   hallReturns.visible=finish.painted&&!dormReturns.visible;
   panelEdges.visible=!finish.painted;
   landing.geometry=washroom?tileSteps:stageGeo;
   landing.material=washroom?stepFinish:stageGrain;
   campusWallProps.ordinaryFront.visible=ordinary;
   // The slab still casts sunlight onto the room. Its indoor face is lit by
   // window bounce and the tubes; sampling its own sun shadow made it ripple.
   classroomCeiling.receiveShadow=!ordinary;
   const height=teachingRoomHeight(map),corniceBottom=height-(CEILING_HEIGHT-4.177);
   const headerScale=Math.min(1,(corniceBottom-3.49-.05)/.54);
   teachingHeader.scale.setScalar(headerScale);
   teachingHeader.position.y=Math.min(3.92,corniceBottom-.025-.27*headerScale);
   ceilingRig.position.y=height-CEILING_HEIGHT;
   upperWalls.visible=height>CEILING_HEIGHT;
   if(upperWalls.visible){
    const scale=(height-CEILING_HEIGHT)/(TIERED_CEILING_HEIGHT-CEILING_HEIGHT);
    upperWalls.scale.y=scale;upperWalls.position.y=CEILING_HEIGHT*(1-scale);
   }
   if(studentTutorial){
    const kind=mapKind(map),dorm=kind==='dorm';
    studentTutorial.visible=!['bus','cafeteria','hotpot','toilet'].includes(kind);
    studentTutorial.rotation.y=dorm?Math.PI/2:-Math.PI/2;
    if(dorm)studentTutorial.position.set(dormTutorialWall.maxX+.012,2.68,(dormTutorialWall.minZ+dormTutorialWall.maxZ)/2);
    else studentTutorial.position.set(CORRIDOR.maxX-.004,kind==='playground'?2.36:kind==='computer'?2.50:2.05,CORRIDOR.minZ+7.8);
   }
   const variant=mapKind(map),raised=variant==='tiered',field=variant==='playground',dorm=variant==='dorm';
   const indoor=!dorm&&!field&&variant!=='pool'&&variant!=='bus';
   recessFloor.value=indoor;
   room.visible=indoorEnclosure.visible=ceilingRig.visible=indoor;
   schoolFrames.visible=indoor||field;
   doors.get('front').visible=doors.get('rear').visible=!dorm;
   dormDoorNumber.visible=false;corridorSkin.visible=!dorm;tiered.visible=raised;
   posterBay.visible=indoor&&hasWideCourtyard(variant);
   standardBay.visible=indoor&&!posterBay.visible;
   // The east sash assemblies live directly in facade 0. The opposite
   // windows, curtains and piers live in its two switchable west groups.
   facades[0].visible=field||(indoor&&!raised&&variant!=='toilet'&&variant!=='hotpot');
   facades[1].visible=raised;facades[2].visible=variant==='toilet';facades[3].visible=variant==='hotpot';
  },
  update(state,dt=1/60){boardInk.update(state?.teacher);setDoors(state);advanceSchoolDoors(schoolDoorMotion,dt);placeSchoolDoors();const step=Math.max(0,Math.min(.1,dt));liftAmount+=Math.sign(liftTarget-liftAmount)*Math.min(Math.abs(liftTarget-liftAmount),step*2.5);placeLiftDoors(liftAmount);drawerOpen=!!(state?.officeDeskOpen??state?.office?.open??drawerOpen);const openById=new Map((state?.officeDrawers||[]).map(d=>[d.id,d.open]));for(const[id,drawer]of officeDrawers){const open=openById.has(id)?openById.get(id):id===OFFICE_DESK.id?drawerOpen:false,old=drawerAmounts.get(id)||0,amount=old+((open?1:0)-old)*(1-Math.exp(-step*14));drawerAmounts.set(id,amount);drawer.position.z=-.08-amount*.52;}},
  setNight(night){
   distantBlocks.visible=!night;officeDay.value=!night;sky.color.set(night?'#0d172e':'#c9e8f5');officeLight.intensity=night?4.8:0;lamp.emissiveIntensity=night?.01:1.55;}
 };
}
