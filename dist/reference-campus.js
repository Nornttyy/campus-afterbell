import {LECTURE_PIER_DEPTH,pressedReflector} from './school-fixtures463.js?v=campus-463&rev=463';
import {bindAlcoveFloor,createAlcoveLight} from './daylight-picture415.js?v=campus-415&rev=463';
import {createSchoolDoorLeaf} from './school-door-leaf393.js?v=campus-393&rev=462';
import {fitFieldLanding,bindLandingFloor} from './lift-landing377.js?v=campus-377&rev=462';
import {platformGeometry,platformFinish} from './teaching-platform336.js?v=campus-336&rev=464';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import {createWindowCampus} from './campus-skyline284.js?v=campus-284&rev=430';
import {createWallFinish,drawWashroomTiles,wallRuns,DORM_SKIRT} from './wall-finish190.js?v=campus-296&rev=450';
import {DORM_LOCKER} from './dorm-layout70.js?v=campus-299&rev=461';
import {createBoardInk} from './board-ink93.js?v=campus-93&rev=196';
import {makeOfficeFloor,fitOfficeInterior,staffroomFinish} from './staff-office92.js?v=campus-289&rev=462';
import {cloneFurniture67,placeFurniture67} from './furniture-assets67.js?v=campus-99';
import {INTERACTION_SECONDS} from './item-rules50.js?v=campus-117';
import {createSchoolDoorMotion,copySchoolDoorMotion,setSchoolDoorTargets,advanceSchoolDoors,schoolDoorSnapshot} from './school-door-motion65.js?v=campus-92&rev=465';
import {fitPrint} from './print-fit191.js?v=campus-117&rev=191';
import * as T from './vendor/three.module.js';
import {createCampusWallProps} from './campus-wall-props54.js?v=campus-334&rev=465';
import {buildDesktop55} from './computer-hardware55.js?v=campus-334&rev=465';
import {surfaceHeight,drawBoardSurface,setWallSurfaceUV} from './surface-materials.js?v=campus-270&rev=456';
import {createFluorescentLighting} from './fluorescent-lighting262.js?v=campus-290&rev=465';
import {createClassroomDaylight} from './classroom-daylight88.js?v=campus-334&rev=465';
import {FIELD_LANDING,CLASS_TURN,turnedClass,hasWideCourtyard,hasLongHallWindow,HALL_WINDOW,LIFT_ALCOVE,ALCOVE_ENTRY,ALCOVE_STORAGE,REAR_CLASS_CABINET,frontTray,rearTray,displayPose,hallPhone,PARTITIONS,DOORS,LECTERN,ELEVATOR_ENABLED,CORRIDOR,OFFICE as OFFICE_WORLD,OFFICE_DESKS as OFFICE_WORLD_DESKS,campusFloor,CLASSROOM,CEILING_HEIGHT,TIERED_CEILING_HEIGHT,teachingRoomHeight,PODIUM,DAY_PODIUM,DAY_LECTERN,podiumForMap,START_BELL_POSITION,ROLE_LOCKER,mapKind,floorTiles,lectureRisers,TIER_STEPS} from './classroom-layout.js?v=campus-334&rev=465';
import {buildLiftCabin,fitLiftPier} from './lift-cabin376.js?v=campus-376&rev=465';
import {END_ORIGIN,endPoint,officeOffset,officePlan as OFFICE,liftPlan as LIFT,officeDeskPlans as OFFICE_DESKS,officeChairPlans as OFFICE_CHAIRS,officeBoardPlan as OFFICE_BOARD,officeShelfCenters,officeBinPlan} from './campus-ends.js?v=campus-101&rev=461';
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
 const frameGroove=mat('#637a7b',{metalness:.10,roughness:.55}),frameLip=mat('#8da6a8',{metalness:.12,roughness:.62}),windowCloth=mat('#467872',{side:T.DoubleSide,roughness:.95,vertexColors:true});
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
 const wallGreen=mat('#e3e2d3',{roughness:.78});
 // One office pier is recessed 6 mm. Allow for its corridor face only;
 // the inner office surfaces sit another .21 m behind the boundary.
 const finish=createWallFinish(assets,{minX:CLASSROOM.minX-.12,maxX:CORRIDOR.maxX+.02,
  minZ:CORRIDOR.minZ-.01,maxZ:CORRIDOR.maxZ+.005},CLASSROOM);
 for(const paint of [cream,wallGreen,officePaint])finish.bind(paint);
 // The apron and header meet the piers on the same plane, with the
 // same plaster coordinates. Only the narrow reveal falls into shade.
 const revealPaint=mat(cream.color,{map:cream.map??null,bumpMap:cream.bumpMap,bumpScale:cream.bumpScale,
  roughness:cream.roughness,vertexColors:true});
 finish.bind(revealPaint);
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
 const hallBase=new T.Group();hallBase.name='school-hall-skirting';
 const roomBase=new T.Group();roomBase.name='classroom-skirting';
 const cornice=new T.Group();cornice.name='ordinary-perimeter-moulding';
 const ceilingRig=new T.Group(),upperWalls=new T.Group();ceilingRig.name='classroom-ceiling-rig';upperWalls.name='tiered-upper-walls';upperWalls.visible=false;
 const B=(m,p,s,parent=room)=>{const object=box(m,p,s,null,parent);return surfaces&&m===cream?setWallSurfaceUV(object,assets):object;};
 // Only continuous upper walls: overlapping pier infills made coplanar flicker.
 const upperColumn=(x,z,w,d)=>{return B(cream,[x,(CEILING_HEIGHT+TIERED_CEILING_HEIGHT)/2,z],[w,TIERED_CEILING_HEIGHT-CEILING_HEIGHT,d],upperWalls);};
 // A recessed aluminium section, not a line painted on the glass. One shared
 // extrusion serves mullions and rails, with a real channel between the lips.
 const section=new T.Shape();for(const [i,p]of [[-.075,-.055],[.072,-.055],[.100,-.045],[.100,-.029],[.080,-.021],[.080,.021],[.100,.029],[.100,.045],[.072,.055],[-.075,.055]].entries()){if(i===0)section.moveTo(...p);else section.lineTo(...p);}section.closePath();
 const frameSection=new T.ExtrudeGeometry(section,{depth:1,steps:1,bevelEnabled:false});frameSection.translate(0,0,-.5);assets.add(frameSection);
 // A 72 mm section has the same envelope as the head and bottom rails.
 // The glass and the moving leaves use the *inside* edges of the section.
 const railHalf=.036,postWidth=.056;
 function profile(x,y,z,length,vertical,inward,parent){
  const frame=mesh(frameSection,sashPaint,[x,y,z],[.75,railHalf/.055,length],null,parent);
  frame.name=vertical?'window-mullion':'window-transom';
  frame.rotation.y=inward<0?Math.PI:0;if(vertical)frame.rotateX(Math.PI/2);
  const dims=vertical?[.005,length,.020]:[.005,.020,length];
  B(frameGroove,[x+inward*.0625,y,z],dims,parent).name='window-profile-groove';
  const lip=vertical?[.006,length,.009]:[.006,.009,length];
  const p=vertical?[x+inward*.078,y,z-.024]:[x+inward*.078,y-.024,z];
  B(frameLip,p,lip,parent).name='window-profile-edge';
 }
 function strip(x,z,w,d,parent,base=true,topParent=parent){
  // Reveal the inner trim face in front of the wall instead of coplanar with it.
  const face=Math.abs(x-westWallX)<.001?1:Math.abs(x-7.30)<.001?-1:0;
  const tx=face?x+face*(w*.5+.014):x;
  if(face)w=.028;
  if(topParent===ceilingRig)topParent=cornice;
  // The two end caps own the corners. Butt the side rails against them
  // and mitre just the pitched profile, where both runs project inwards.
  B(skirting,[tx,4.35,z],[w,.20,d],topParent);B(edge,[tx,4.47,z],[w,.040,d],topParent);B(blue,[tx,4.23375,z],[w,.0325,d],topParent);
  if(topParent===cornice){
   // A pitched green face catches the daylight differently from its narrow
   // underside. It projects into the room below the pale ceiling lip.
   const side=!!face,length=side?d:w-2*.028,toward=side?face:(z<0?1:-1);
   const section=new T.Shape();section.moveTo(0,0);section.lineTo(.09,0);
   section.lineTo(.13,.065);section.lineTo(.16,.16);section.lineTo(0,.16);section.closePath();
   // A continuous, tapered return behind the two camera heads. The
   // centre of each side run shares the wall mount axis at trimCentre.
   // Keep the mitres full depth and never cut through the plaster.
   const geo=new T.ExtrudeGeometry(section,{depth:length,steps:side?5:1,bevelEnabled:false});
   geo.translate(0,0,-length/2);assets.add(geo);
   const line=geo.attributes.position;
   for(let i=0;i<line.count;i++){
    const z=line.getZ(i),r=Math.abs(z)/length;
    if(r>.4)line.setZ(i,Math.sign(z)*(length/2-line.getX(i)));
    else{
     line.setZ(i,Math.sign(z)*(r>.2?.294:.135));
     if(r<.2)line.setX(i,line.getX(i)*.46);
    }
   }
   geo.computeVertexNormals();
   const cove=new T.Mesh(geo,skirting);cove.name='classroom-green-cornice';
   cove.rotation.y=side?(toward>0?0:Math.PI):-toward*Math.PI/2;
   cove.position.set(side?tx+toward*w*.5:tx,4.177,side?z:z+toward*d*.5);
   cove.receiveShadow=true;topParent.add(cove);
  }
  if(base){
   const trim=topParent===cornice?roomBase:hallBase;
   B(skirting,[tx,.065,z],[w,.13,d],trim).name='lower-wall-skirting';
   B(edge,[tx,.136,z],[w,.012,d],trim).name='lower-wall-edge';
  }
 }
 const {schoolDoorLeaf,leafEnamel,schoolJamb,hingeJamb}=createSchoolDoorLeaf({texture,mat,assets,mesh,B,rounded,seal,edge,frostedGlass});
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
  // Frame, glass and projected sunlight share the same clear opening.
  const steelHalf=.049/2,stile=.043;
  const rail=parent===facades[1]?.040:regular?.058:.086;
  const inset=clerestory?{edge:stile,middle:stile/2,horizontal:steelHalf}:
   {edge:postWidth+rail,middle:railHalf+rail,horizontal:railHalf+rail};
  openings.push({side,x,inset,minZ:z-width/2,maxZ:z+width/2,bottom,top,transom,lights,facade:bay?0:facades.indexOf(parent),bay,covered,longHall:parent.userData.longHall===true});
  // One opening, in wall coordinates. The apron meets the underside
  // of the sill. Only the face trim extends onto the surrounding plaster.
  const lo=z-width/2,pitch=width/lights;
  const sillTop=bottom-railHalf,sillHeight=.060;
  windowWall(parent,x,z,width,0,clerestory?bottom-steelHalf:sillTop-sillHeight,inward,true);
  windowWall(parent,x,z,width,top+(clerestory?steelHalf:railHalf),CEILING_HEIGHT,inward,false);
  if(clerestory){
   // A single pane behind the middle muntins, captured by the outer frame.
   const a=bottom+steelHalf,b=top-steelHalf;
   for(const y of [bottom,top])
    B(washSteel,[x+.067,y,z],[.098,steelHalf*2,width],parent).name='high-window-rail';
   for(const sign of [-1,1])
    B(washSteel,[x+.067,mid,z+sign*(width-stile)/2],[.098,b-a,stile],parent).name='high-window-jamb';
   const pane=B(washGlass,[x+.024,mid,z],[.012,b-a,width-2*stile],parent);
   pane.castShadow=false;pane.name='clear-exterior-pane';
   for(let i=1;i<lights;i++)
    B(washSteel,[x+.073,mid,lo+i*pitch],[.086,b-a,stile],parent).name='high-window-post';
   for(let i=0;i<lights;i++){
    const l=lo+i*pitch+(i?stile/2:stile),r=lo+(i+1)*pitch-(i+1===lights?stile:stile/2);
    const rail=B(washSteel,[x+.071,transom,(l+r)/2],[.082,steelHalf*2,r-l],parent);
    rail.name='high-window-transom';rail.castShadow=false;
   }
   return;
  }
  const base=bottom+railHalf,head=top-railHalf;
  for(const y of [bottom,top])
   B(sashPaint,[x,y,z],[.20,2*railHalf,width],parent).name='window-outer-rail';
  for(const sign of [-1,1])
   B(sashPaint,[x,mid,z+sign*(width-postWidth)/2],[.20,head-base,postWidth],parent).name='window-outer-jamb';
  // Divide the space between the outer jambs first. The transom stops
  // on each mullion, and each sash stops on the two rails around it.
  const dividers=parent===dayWest?glazingTrim:parent;
  for(let i=1;i<lights;i++)profile(x,mid,lo+i*pitch,head-base,true,inward,dividers);
  const rows=[[base,transom-railHalf,false],[transom+railHalf,head,true]];
  for(let i=0;i<lights;i++){
   const l=lo+i*pitch+(i?railHalf:postWidth);
   const r=lo+(i+1)*pitch-(i+1<lights?railHalf:postWidth);
   const zz=(l+r)/2,bay=i%2,px=x+inward*(bay===0?.030:.004);
   const paneWidth=r-l-2*rail,doubleRail=parent===dayWest&&side===-1;
   profile(x,transom,zz,r-l,false,inward,dividers);
   for(const [low,high,isTop] of rows){
    const cy=(low+high)/2,paneHeight=high-low-2*rail;
    for(const edgeZ of [l+rail/2,r-rail/2]){
     const trim=doubleRail&&Math.abs(edgeZ-z)<width/2-.1?glazingTrim:parent;
     B(sashPaint,[px,cy,edgeZ],[.052,high-low,rail],trim).name='window-sash-stile';
     const lipZ=edgeZ+(edgeZ<zz?1:-1)*(rail/2-.007);
     B(frameLip,[px+inward*.0295,cy,lipZ],[.007,paneHeight,.010],trim).name='window-sash-bead';
    }
    for(const y of [low+rail/2,high-rail/2]){
     const trim=doubleRail&&Math.abs(y-transom)<.10?glazingTrim:parent;
     B(sashPaint,[px-inward*.0025,y,zz],[.052,rail,paneWidth],trim).name='window-sash-crosspiece';
    }
    // Seat the glass on the centreline of its own sliding track.
    const clear=doubleRail&&!isTop&&i===(z<0?1:2);
    const pane=B(side===1?(isTop?upperGlass:frostedGlass):clear?clearLeaf:glass,
     [px,cy,zz],[.012,paneHeight,paneWidth],parent);
    pane.castShadow=false;pane.name=side===1?'pale-blue-interior-pane':'clear-exterior-pane';
    if(!isTop){
     const grip=Math.min(rail/2,rail-.024),handleZ=bay===0?r-grip:l+grip;
     rounded(frameGroove,[px+inward*.041,cy-.07,handleZ],[.030,.13,.022],.005,null,parent).name='window-sash-pull';
     for(const track of [.065,.087])
      B(frameGroove,[x+inward*track,base+.004,zz],[.008,.008,r-l],parent).name='window-track';
    }
   }
  }
  // Separate the full-depth seat from the part projecting into the room.
  // The edge strip bears on the nose and the drip bears on the underside.
  const reach=width+(side===2?.12:.15),sillY=sillTop-sillHeight/2;
  B(sashPaint,[x,sillY,z],[.20,sillHeight,width],parent).name='school-sill-seat';
  B(sashPaint,[x+inward*.170,sillY,z],[.14,sillHeight,reach],parent).name='school-window-sill';
  B(frameGroove,[x+inward*.1515,bottom-.109,z],[.103,.026,reach-.048],parent).name='window-drip';
  B(frameLip,[x+inward*.242,bottom-.042,z],[.004,.012,reach-.014],parent).name='window-sill-edge';
  B(sashPaint,[x+inward*.232,bottom-.102,z],[.016,.012,reach],parent).name='window-sill-fold';
  // The partition has two visible sides. A shallow casing on each face
  // turns the corner over the cut edge, clear of the wet-room tile stop.
  const lecture=side===1&&parent===facades[1];
  // The tiled nosing terminates at the masonry edge. Its casing must
  // remain inside the opening, on both the room and corridor faces.
  const casingLap=parent===facades[2]?0:.016;
  for(const face of (side===1?[inward,-inward]:[inward])){
   const inside=face===inward,thick=inside?.022:.012,lip=x+face*(.10+thick/2);
   const over=inside&&!lecture?.020:0;
   for(const sign of [-1,1]){
    const end=z+sign*(width/2+casingLap-.032);
    B(sashPaint,[lip,mid-railHalf,end],[thick,height,.064],parent).name='window-jamb-cover';
    B(frameGroove,[x+face*(.103+thick),mid-railHalf,end-sign*.016],[.006,height,.012],parent).name='window-jamb-bead';
   }
   B(sashPaint,[lip,top+over/2,z],[thick,2*railHalf+over,width+2*casingLap],parent).name='window-head-cover';
   B(frameGroove,[x+face*(.103+thick),top+.006,z],[.006,.018,width+2*casingLap],parent).name='window-head-bead';
   if(!inside)B(sashPaint,[lip,bottom-.066,z],[thick,.060,width+2*casingLap],parent).name='window-back-sill';
  }
  if(top<3.2&&!lecture){
   // The lecture room's high band sits on the wall face above the head.
   const face=x+inward*.10;
   for(const [m,low,high,depth,extra] of [
    [sashPaint,.056,.1325,.015,.15],[sashPaint,.1325,.1875,.0475,.19],
    [frameLip,.1875,.1995,.049,.19],[sashPaint,.1995,.2335,.015,.15]
   ])B(m,[face+inward*depth/2,top+(low+high)/2,z],[depth,high-low,width+extra],parent).name='lecture-head-fold';
   B(frameGroove,[face+inward*.018,top+.075,z],[.006,.029,width+.12],parent).name='lecture-fold-bead';
  }
  if(side!==-1||bottom>=1.5||parent===facades[1])return;
  const railY=top+.091,heading=railY-.031;
  B(frameGroove,[x+.117,railY,z],[.034,.070,width+.092],parent).name='curtain-return';
  B(sashPaint,[x+.185,railY,z],[.102,.070,width+.17],parent).name='curtain-track';
  // A narrow channel holds the fabric. Only the gathered heading sits
  // inside the runner. The two lips stop short of the moving folds.
  for(const lip of [.152,.216])
   B(frameGroove,[x+lip,railY-.0395,z],[.012,.009,width+.13],parent).name='curtain-hem';
  B(frameLip,[x+.239,railY+.017,z],[.006,.015,width+.164],parent).name='curtain-lip';
  for(const s of [-1,1]){
   // The header gathers the cloth. Folds soften and flare out above
   // the sill. Their small self-shadows travel with the existing sway.
   const length=heading-sillTop-.042;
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
   const cloth=new T.Mesh(g,windowCloth);cloth.rotation.order='YXZ';cloth.rotation.y=Math.PI/2;cloth.position.set(x+.184,heading,z+s*(width/2-takeUp));cloth.castShadow=wideCloth;cloth.userData.animated=true;parent.add(cloth);curtains.push(cloth);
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
   // The high rear platform formerly cut right through the window.
   // Keep a single wall profile on the three stair plans. Pass the raised
   // aperture to the daylight field as well as the physical sill.
   const lecture=parent===facades[1],rear=lo>noticeZ;
   const bottom=lecture&&rear?TIER_STEPS.at(-1).height+.16:1.10;
   buildWindow(-1,(lo+hi)/2,hi-lo,parent,lecture?2.95:3.60,bottom,4);
  }
 }
 const trimCentre=(CLASSROOM.minZ+CLASSROOM.maxZ)/2,trimRun=CLASSROOM.maxZ-CLASSROOM.minZ-.080;
 strip(westWallX,trimCentre,.20,trimRun,room,true,ceilingRig);
 // Pale blue internal panes read as glass without opening an unreal sightline
 // through every lower panel. Masonry sections include the interaction bell.
 const railPaint=mat('#157668',{roughness:.63}),basePaint=mat('#7d8d85',{roughness:.78});
 // The rail returns into the door jambs. Stop the top edge at each actual
 // sill on the corridor wall so the low glazing and the bell remain usable.
 function tileTrim(x,z,length,side,cap=true,base=true){
  const strip=(material,y,height,depth)=>{
   const at=side?x:z,plane=side?(x<0?CLASSROOM.minX:CLASSROOM.maxX):(z<0?CLASSROOM.minZ:CLASSROOM.maxZ);
   const reach=depth/2+Math.abs(plane-at),mid=plane-Math.sign(plane)*reach/2;
   const run=Math.min(length,CLASSROOM.maxZ-CLASSROOM.minZ-2*(depth/2+.006));
   return B(material,side?[mid,y,z]:[x,y,mid],side?[reach,height,run]:[length,height,reach],facades[2]);
  };
  if(cap){
   strip(railPaint,1.19525,.1145,.079).name='washroom-dado-rail';
   strip(railPaint,1.26025,.0155,.091).name='washroom-dado-edge';
  }
  if(base)strip(basePaint,.069,.135,.083).name='washroom-skirt';
 }
 for(const end of [CLASSROOM.minZ+.006,CLASSROOM.maxZ-.006])tileTrim(classMidX,end,classWidth,false);
 tileTrim(CLASSROOM.minX+.004,noticeZ,CLASSROOM.maxZ-CLASSROOM.minZ,true);
 // The school side of the running track shares the actual classroom wall,
 // including its two full-size doors. Only the opposite facade stays indoors.
 const schoolFrames=new T.Group();schoolFrames.name='indoor-school-door-frames';
 // Only the infill above the crossbar changes with the height of the
 // adjacent windows. The thresholds, leaves and catches stay shared.
 const standardTransoms=new T.Group();standardTransoms.name='standard-school-transoms';
 const tallTransoms=new T.Group();tallTransoms.name='high-school-transoms';
 // On the low floors even the top edge of the glass would otherwise
 // pass through the slab. Keep the full wall above the shorter frame.
 const lowTransoms=new T.Group();lowTransoms.name='low-school-transoms';
 const lectureHead=3.46;
 const jamb=.0275,lintelY=3.08,lintelHalf=.045;
 function transom(d,top,parent,frame){
  const bottom=lintelY+lintelHalf,h=top-.07-bottom,center=bottom+h/2;
  const width=d.maxZ-d.minZ+2*jamb,edge=.072;
  for(const side of [-1,1])
   B(frame,[7.30,center,d.center+side*(width-edge)/2],[.16,h,edge],parent).name='school-light-jamb';
  B(frame,[7.30,top-.035,d.center],[.16,.07,width],parent).name='school-light-head';
  const pane=B(upperGlass,[7.30,center,d.center],[.03,h,width-2*edge],parent);
  pane.castShadow=false;pane.name=parent===lectureBay?'school-door-transom':'upper-door-light';
  B(cream,[7.30,(CEILING_HEIGHT+top)/2,d.center],[.20,CEILING_HEIGHT-top,width],parent).name='school-light-header';
 }
 // In the lecture room a folded green head runs from the outer jamb
 // to the shallow centre pier. Keep it clear of the camera switch.
 const pierZ=(CLASSROOM.minZ+CLASSROOM.maxZ)/2,pierHalf=.345;
 const lectureBay=facades[1];
 const bandBase=2.95+railHalf;
 const pierFace=CLASSROOM.maxX-LECTURE_PIER_DEPTH,trimHeight=.13;
 B(cream,[pierFace+LECTURE_PIER_DEPTH/2,(TIERED_CEILING_HEIGHT+trimHeight)/2,pierZ],
  [LECTURE_PIER_DEPTH,TIERED_CEILING_HEIGHT-trimHeight,pierHalf*2],lectureBay).name='lecture-bell-pier';
 // Meet the continuous return of the skirt without covering it twice.
 B(skirting,[pierFace+LECTURE_PIER_DEPTH/2-.012,trimHeight/2,pierZ],
  [LECTURE_PIER_DEPTH,trimHeight,pierHalf*2],lectureBay).name='lecture-pier-skirt';
 for(const [a,b] of [[DOORS[0].maxZ+.0275,pierZ-pierHalf],[pierZ+pierHalf,DOORS[1].minZ-.0275]]){
  const z=(a+b)/2,edge=lectureHead-.072;
  B(sashPaint,[CLASSROOM.maxX-.0175,(bandBase+edge)/2,z],[.035,edge-bandBase,b-a],lectureBay).name='lecture-window-head';
  B(frameGroove,[CLASSROOM.maxX-.035,lectureHead-.036,z],[.070,.072,b-a],lectureBay).name='lecture-window-cap';
  B(blue,[CLASSROOM.maxX-.0525,3.032,z],[.035,.077,b-a],lectureBay).name='lecture-window-lip';
 }
 for(const p of PARTITIONS){
  const windows=p.minZ<bellZ&&p.maxZ>bellZ?[[p.minZ+.28,bellZ-1.46],[bellZ+1.05,p.maxZ-.44]]:[];
  const from=p.minZ+(p.minZ>CLASSROOM.minZ?jamb:0);
  const to=p.maxZ-(p.maxZ<CLASSROOM.maxZ?jamb:0);
  let edgeZ=from;
  for(const [lo,hi] of windows){
   B(cream,[7.30,wallY,(edgeZ+lo)/2],[.20,wallHeight,lo-edgeZ],schoolFrames).name='school-partition';
   for(const [skin,parent] of facades.entries())buildWindow(1,(lo+hi)/2,hi-lo,parent,skin===1?2.95:3.83,1.10,skin===1?4:2);
   edgeZ=hi;
  }
  B(cream,[7.30,wallY,(edgeZ+to)/2],[.20,wallHeight,to-edgeZ],schoolFrames).name='school-partition';
  // A real surface lip, not a second face exactly on the plaster plane.
  B(skirting,[7.406,.065,(from+to)/2],[.012,.13,to-from],hallBase).name='partition-base-trim';
  const z0=Math.max(from,CLASSROOM.minZ+.040),z1=Math.min(to,CLASSROOM.maxZ-.040);
  B(skirting,[7.194,.065,(z0+z1)/2],[.012,.13,z1-z0],roomBase).name='partition-base-trim';
  let start=Math.max(CLASSROOM.minZ+.0515,p.minZ+.055);
  const end=Math.min(CLASSROOM.maxZ-.0515,p.maxZ-.055);
  tileTrim(CLASSROOM.maxX,(start+end)/2,end-start,true,false);
  const panes=openings.filter(o=>o.side===1&&o.facade===2&&o.minZ>start&&o.maxZ<end);
  for(const {minZ:lo,maxZ:hi} of [...panes,{minZ:end,maxZ:end}]){
   tileTrim(CLASSROOM.maxX,(start+lo)/2,lo-start,true,true,false);
   start=hi;
  }
 }
 strip(7.30,trimCentre,.20,trimRun,enclosure,false,ceilingRig);
 const markDynamic=g=>g.traverse(o=>{if(o.isMesh)o.userData.animated=true;});
 // A flush metal inlay sits on the continuous floor. It does not form
 // a second raised slab across the bottom of a swinging door.
 const threshold=new T.PlaneGeometry(.27,1);
 assets.add(threshold);
 const thresholdFinish=mat('#aabdbb',{metalness:.18,roughness:.49,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const doors=new Map(),targets={doors:[],officeDesks:[],officeChairs:[],lockers:[]};
 for(const d of DOORS){
  const clear=lintelY-lintelHalf;
  // A square-edged 60 mm slab sweeps just past the strike as the
  // free corner starts to turn. Rebate the stop on the corridor side.
  const span=d.maxZ-d.minZ,rebate=Math.hypot(span,.060)-span+.00025;
  B(schoolJamb,[7.30,clear/2,d.maxZ+jamb/2],[.24,clear,jamb],schoolFrames).name='school-entry-jamb';
  B(schoolJamb,[7.30,clear/2,d.minZ-(jamb+rebate)/2],[.24,clear,jamb-rebate],schoolFrames).name='school-entry-jamb';
  B(schoolJamb,[7.205,clear/2,d.minZ-rebate/2],[.05,clear,rebate],schoolFrames).name='school-entry-stop';
  B(schoolJamb,[7.30,lintelY,d.center],[.24,2*lintelHalf,d.maxZ-d.minZ+2*jamb],schoolFrames).name='school-entry-head';
  transom(d,4.24,tallTransoms,schoolJamb);
  transom(d,3.70,lowTransoms,schoolJamb);
  transom(d,lectureHead,lectureBay,sashPaint);
  const leaf=new T.Group();leaf.name=`classroom-${d.id}-door`;leaf.position.set(7.30,0,d.maxZ);leaf.rotation.y=-Math.PI/2;
  // Offset the slab to the hinge knuckle. The pivot, interactive target
  // and travel stay fixed. Both edges clear the jambs through the turn.
  const panel=new T.Group();
  panel.position.x=-.030;panel.rotation.y=Math.PI;
  leaf.add(panel);schoolDoorLeaf(panel,span,3.02);enclosure.add(leaf);markDynamic(leaf);
  leaf.traverse(o=>{if(o.isMesh)o.userData.campusTarget={type:'door',id:d.id};});
  doors.set(d.id,leaf);targets.doors.push({id:d.id,object:leaf,point:new T.Vector3(7.30,1.30,d.center),duration:INTERACTION_SECONDS});
  const plate=mesh(threshold,thresholdFinish,[7.30,0,d.center],[1,span,1],[-Math.PI/2,0,0],schoolFrames);
  plate.name='school-entry-threshold';plate.castShadow=false;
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
 B(officePaint,[(OFFICE.minX+OFFICE.doorMinX-.056)/2,wallY,8.91],[OFFICE.doorMinX-.056-OFFICE.minX,wallHeight,.22],ends).name='office-entry-left-pier';
 // With the teaching end turned to -Z the dado rail used to run through
 // the hanging set squares. Keep the complete plaster wall visible here,
 // and retain both pieces of the dado together on the other floors.
 const endDado=new T.Group();endDado.name='end-wall-dado';
 const panelEdges=new T.Group();panelEdges.name='plain-wall-dado-edges';
 for(const z of [CLASSROOM.minZ,CLASSROOM.maxZ]){
  const side=z<0?1:-1;
  B(wallGreen,[classMidX,.63725,z+side*.014],[classWidth,.9905,.028],endDado);
  B(edge,[classMidX,1.145,z+side*.0235],[classWidth,.025,.047],panelEdges);
 }
 strip(classMidX,-9.98,classWidth,.04,room,true,ceilingRig);strip(classMidX,8.78,classWidth,.04,enclosure,true,ceilingRig);
 const lesson=texture(1024,512,(c,w,h)=>{
  drawBoardSurface(c,w,h,surfaces?.board);
  // The classroom board has a cooler enamel than the outdoor writing face.
  // Keep the grain and the ink layer independent of this glaze.
  c.fillStyle='rgba(30,68,111,.105)';c.fillRect(0,0,w,h);
 });
 // The writing plane stays exactly where the aim and ink logic expect it.
 // Seat the enamel behind the rounded aluminium rails and narrow rubber seal.
 B(frameGroove,[0,2.40,8.757],[7.49,2.17,.086],teachingFixtures).name='teaching-board-frame';
 const boardEnamel=mat('#ffebff',{map:lesson,roughness:.92});
 B(boardEnamel,[0,2.40,8.69575],[7.356,2.048,.0365],teachingFixtures).name='teaching-board-enamel';
 for(const side of [-1,1]){
  rounded(edge,[side*3.722,2.4025,8.683],[.056,2.175,.062],.007,null,teachingFixtures).name='teaching-board-rail';
  B(seal,[side*3.686,2.40,8.686],[.016,2.048,.038],teachingFixtures);
  rounded(edge,[0,2.40+side*1.064,8.683],[7.388,.052,.062],.006,null,teachingFixtures).name='teaching-board-rail';
  B(seal,[0,2.40+side*1.031,8.686],[7.388,.014,.038],teachingFixtures);
 }
 // Keep the floor of the trough flush with the felt pad and chalk. The
 // ordinary room already supplies the raised front lip with its rulers.
 B(frameGroove,[0,1.304,frontTray.z],[frontTray.width,.022,frontTray.depth],teachingFixtures);
 B(frameGroove,[0,1.320,8.588],[7.512,.010,.128],teachingFixtures);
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
 rounded(edge,[0,1.276,rearTray.z],[rearTray.width,.022,rearTray.depth],.005,null,mural);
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
 const conduct=new T.Group(),conductZ=DOORS.find(d=>d.id==='front').maxZ+.48;
 wallPrint('corridor-conduct-poster','nospar',.70,.99,[7.407,2.30,conductZ],Math.PI/2,conduct);
 markDynamic(conduct);enclosure.add(conduct);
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
 const switches=campusWallProps.controls;
 // Keep the two switch plates in one movable batch, separate from the plaster.
 switches.removeFromParent();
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
 const platformDay={get value(){return daylight.isClassroom||daylight.isLecture;}};
 const mapleFinish=(stage,desk)=>platformFinish(mat('#efdbc5',{map:surfaces?.veneer||woodGrain,roughness:.65,vertexColors:true}),stage,desk,false,platformDay);
 const stageGrain=mapleFinish(PODIUM,LECTERN),dayGrain=mapleFinish(DAY_PODIUM,DAY_LECTERN);
 const stageGeo=platformGeometry(PODIUM),dayStage=platformGeometry(DAY_PODIUM);
 assets.add(stageGeo);assets.add(dayStage);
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
 const teachingDesk=new T.Group();teachingDesk.name='teaching-lectern';
 teachingFixtures.add(teachingDesk);
 const cabinetBase={value:PODIUM.height};
 const lectern=placeFurniture67(teachingDesk,'cabinet',lx,0,lz);
 if(lectern)lectern.traverse(o=>{
  if(!o.isMesh)return;
  const finish=o.material.clone();materials.add(finish);
  o.material=platformFinish(finish,PODIUM,LECTERN,true,platformDay,cabinetBase);
  surfaceDetail(finish,'oak',.085,.30);
 });
 else{
  const width=LECTERN.maxX-LECTERN.minX,depth=LECTERN.maxZ-LECTERN.minZ;
  rounded(M.wood,[lx,1.11,lz],[width,.075,depth],.022,null,teachingDesk);
  rounded(cream,[lx,.56,lz+.035],[width-.075,1.025,depth-.12],.016,null,teachingDesk);
  B(edge,[lx,.0275,lz+.035],[width-.06,.055,depth-.09],teachingDesk);
 }
 // The cabinet's local space is baked before the wall turns. Anchor the
 // foot to the deck and keep handles, top and shadow on the same axes.
 const cabinetBounds=new T.Box3().setFromObject(teachingDesk,true);
 function fitTeachingDesk(wide){
  if(!wide||cabinetBounds.isEmpty()){
   teachingDesk.position.set(0,0,0);teachingDesk.scale.set(1,1,1);cabinetBase.value=PODIUM.height;return;
  }
  const d=DAY_LECTERN,{min,max}=cabinetBounds;
  const sx=(d.maxX-d.minX)/(max.x-min.x),sy=(d.maxY-d.minY)/(max.y-min.y),sz=(d.maxZ-d.minZ)/(max.z-min.z);
  teachingDesk.scale.set(sx,sy,sz);
  teachingDesk.position.set(d.minX-min.x*sx,d.minY-min.y*sy,d.minZ-min.z*sz);
  cabinetBase.value=min.y;
 }
 // Two mutually exclusive outer walls. The ground plan stays closed.
 // The long bank is one continuous opening over painted or tiled plaster.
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
 const landingWall=new T.Group(),longWall=new T.Group(),landingPanels=new T.Group();
 landingWall.name='corridor-landing-window-wall';landingPanels.name='corridor-landing-window-panels';
 longWall.name='corridor-long-window-wall';longWall.userData.longHall=true;longWall.visible=false;
 const corridorWallX=CORRIDOR.maxX+.10,outerWindowZ=CORRIDOR.maxZ-6.7,windowHalf=2.72;
 for(const [lo,hi]of [[CORRIDOR.minZ,outerWindowZ-windowHalf],[outerWindowZ+windowHalf,CORRIDOR.maxZ+.20]]){
  const length=hi-lo,z=(lo+hi)/2;
  B(cream,[corridorWallX,wallY,z],[.20,wallHeight,length],landingWall).name='corridor-solid-outer-wall';
  const innerEnd=Math.min(hi,CORRIDOR.maxZ);
  lowerWallPanels(landingPanels,(lo+innerEnd)/2,innerEnd-lo,true);
 }
 const upperSash=new T.Group();upperSash.name='upper-landing-sash';
 for(const offset of [-1,1]){
  buildWindow(2,outerWindowZ+offset*1.35,2.58,offset>0?upperSash:landingWall);
  B(cream,[corridorWallX,wallY,outerWindowZ+offset*2.68],[.20,wallHeight,.08],landingWall);
 }
 B(cream,[corridorWallX,wallY,outerWindowZ],[.20,wallHeight,.12],landingWall);
 const {start,end,sill:longSill,top:longTop}=HALL_WINDOW;
 for(const [lo,hi]of [[CORRIDOR.minZ,start],[end,CORRIDOR.maxZ+.20]]){
  B(cream,[corridorWallX,wallY,(lo+hi)/2],[.20,wallHeight,hi-lo],longWall).name='corridor-long-wall-pier';
 }
 buildWindow(2,(start+end)/2,end-start,longWall,longTop,longSill,4);
 // The long sill is above the cap. Continue the same finish beneath it.
 const longPanels=new T.Group();longPanels.name='long-window-wainscot';
 lowerWallPanels(longPanels,corridorMidZ,corridorLength,true);
 // The posters follow the last exterior sash, before the elevator reveal.
 const upperLiftPrints=new T.Group();upperLiftPrints.name='upper-landing-posters';
 for(const [i,key] of ['antibully','thanks'].entries()){
  wallPrint('corridor-'+key,key,.60,.85,[CORRIDOR.maxX-.009,2.05,outerWindowZ+windowHalf+.50+i*.75],-Math.PI/2,upperLiftPrints);
 }
 strip(CORRIDOR.maxX-.025,corridorMidZ,.05,corridorLength,corridorSkin);
 function lowerWallPanels(parent,z,length,outside=false){
  const x=outside?CORRIDOR.maxX:CORRIDOR.minX,s=outside?-1:1;
  B(wallGreen,[x+s*.014,.63725,z],[.028,.9905,length],parent).name='hall-panel';
  B(edge,[x+s*.0235,1.145,z],[.047,.025,length],parent).name='hall-panel-cap';
 }
 for(const [lo,hi] of [[CORRIDOR.minZ,CLASSROOM.minZ-.20],[CLASSROOM.maxZ+.22,entry.minZ],[entry.maxZ,CORRIDOR.maxZ+.20]]){
  const z=(lo+hi)/2,length=hi-lo;
  const pier=B(cream,[7.30,wallY,z],[.20,wallHeight,length],corridorSkin);
  pier.name='corridor-extension-inner-wall';
  if(lo===entry.maxZ)faceIntoBay(pier,5);
  if(hi===entry.minZ)faceIntoBay(pier,4);
  const end=Math.min(hi,CORRIDOR.maxZ);
  lowerWallPanels(corridorLowerPanels,(lo+end)/2,end-lo);
  strip(7.425,(lo+end)/2,.05,end-lo,corridorSkin);
 }
 faceIntoBay(B(cream,[entry.wallX-.10,(entry.height+wallHeight)/2,(entry.minZ+entry.maxZ)/2],
  [.20,wallHeight-entry.height,entry.maxZ-entry.minZ],alcove),3);
 B(officePaint,[(OFFICE.doorMaxX+.056+CORRIDOR.maxX)/2,wallY,8.91],[CORRIDOR.maxX-OFFICE.doorMaxX-.056,wallHeight,.22],ends).name='office-entry-right-pier';
 const pierSlab=(x,y,z,w,h,d)=>B(cream,[x,y,z],[w,h,d],ends);
 fitLiftPier(LIFT.minX,CORRIDOR.minX,LIFT.maxZ+.10,wallHeight,1,pierSlab).name='lift-entry-left-pier';
 // The bay opens off the inner wall past the end of the classroom.
 // Continue only the corridor finish and its shallow right jamb. The
 // plaster walls, floor, and lighting inside still use the full recess.
 const {rightWidth,rightDepth}=entry,returnZ=entry.minZ+rightWidth/2;
 const returnX=entry.wallX-rightDepth/2,returnEdge=entry.minZ+rightWidth;
 faceIntoBay(B(cream,[returnX,entry.height/2,returnZ],[rightDepth,entry.height,rightWidth],alcove),1,4).name='lift-recess-right-jamb';
 B(skirting,[entry.wallX+.025,.065,returnZ],[.05,.13,rightWidth],alcove);
 B(edge,[entry.wallX+.025,.136,returnZ],[.05,.012,rightWidth],alcove);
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
 fitLiftPier(LIFT.maxX,CORRIDOR.maxX,LIFT.maxZ+.10,wallHeight,1,pierSlab).name='lift-entry-right-pier';

 // Keep the chalk drawing entirely on the pier between phone and sash.
 let studentTutorial=null;
 if(artwork.studentTutorial){
  const tutorial=new T.Group();tutorial.name='corridor-student-tutorial';tutorial.position.set(CORRIDOR.maxX-.004,2.05,CORRIDOR.minZ+7.8);tutorial.rotation.y=-Math.PI/2;scene.add(tutorial);studentTutorial=tutorial;
  const geo=new T.PlaneGeometry(5.2,2.6);assets.add(geo);
  // Composite wall ink before any glazed opening. Sorting by the centre
  // of an entire window batch reverses this order as the camera turns.
  tutorial.renderOrder=-1;
  mesh(geo,mat('#ffffff',{map:artwork.studentTutorial,transparent:true,depthWrite:false,roughness:.96}),[0,0,0],[1,1,1],null,tutorial);
 }
 const mountPhone=(phone,map)=>{
  const {x,y,z,yaw,scale}=hallPhone(map);
  phone.position.set(x,y,z);phone.rotation.y=yaw;phone.scale.setScalar(scale);
 };
 const phone=new T.Group();phone.name='corridor-green-wall-phone';mountPhone(phone,'classroom');corridorSkin.add(phone);
 const phoneGreen=mat('#457659',{roughness:.65}),receiver=mat('#304b39',{roughness:.63});
 rounded(phoneGreen,[0,0,.055],[.34,.46,.105],.025,null,phone);
 rounded(receiver,[-.094,0,.132],[.047,.27,.045],.020,null,phone);
 for(const y of [-.147,.147])rounded(receiver,[-.094,y,.135],[.098,.073,.074],.024,null,phone);
 B(cabinetBack,[.047,.119,.113],[.124,.058,.01],phone);
 for(let row=0;row<4;row++)for(let col=0;col<3;col++)B(edge,[.012+col*.035,.053-row*.035,.116],[.023,.019,.009],phone);
 tube([[-.096,-.168,.14],[-.115,-.29,.13],[-.065,-.32,.10],[-.025,-.21,.08]],.009,receiver,phone);
 // Reuse the phone geometry. Its dorm location is on the same
 // wall as the lift-side lockers, independently of the daytime wall.
 // The static batching pass empties the live group before the station is built.
 const phoneTemplate=phone.clone(true);
 const dormPhone=phone.clone(true);dormPhone.name='dorm-call-box';
 mountPhone(dormPhone,'dorm');dormPhone.visible=false;markDynamic(dormPhone);enclosure.add(dormPhone);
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
 // The door lights and fixed transom are backed, unlike the five
 // exterior windows. Keep them out of the transparent daylight pass.
 const officePrivacy=mat('#d4e4e3',{map:officeGlazing.map,roughness:.47,metalness:.035});
 officePrivacy.name='staffroom-opaque-door-insert';
 // Two fixed panes above the moving pair. Keep the lintel solid on
 // the corridor side up to its higher ceiling.
 const entryWidth=OFFICE.doorMaxX-OFFICE.doorMinX,leafWidth=entryWidth/2;
 const entryZ=END_ORIGIN.z-OFFICE_WORLD.doorZ;
 const lintel=OFFICE.height-.23;
 for(const side of [-1,1]){
  const x=OFFICE.doorX+side*leafWidth;
  hingeJamb(office,x,entryZ,side,3.02,.25);
  B(schoolJamb,[x+side*.028,(lintel+3.02)/2,entryZ],[.056,lintel-3.02,.25],office).name='office-header-jamb';
 }
 for(const [y,h] of [[3.06,.08],[lintel-.03,.06]])B(schoolJamb,[OFFICE.doorX,y,entryZ],[entryWidth,h,.25],office).name='office-header';
 const transomH=lintel-.06-3.10,transomY=3.10+transomH/2;
 B(schoolJamb,[OFFICE.doorX,transomY,entryZ],[.056,transomH,.166],office).name='office-header-stile';
 for(const side of [-1,1]){
  const pane=B(officePrivacy,[OFFICE.doorX+side*(leafWidth+.028)/2,transomY,entryZ],[leafWidth-.028,transomH,.042],office);
  pane.name='staffroom-transom';pane.castShadow=true;
 }
 B(officePaint,[OFFICE.doorX,(lintel+CEILING_HEIGHT)/2,entryZ],[entryWidth+.112,CEILING_HEIGHT-lintel,.22],office);
 const officeDoors=[];for(const [i,x]of [OFFICE.doorMinX,OFFICE.doorMaxX].entries()){
  const hinge=new T.Group();hinge.name='office-countdown-door';hinge.position.set(x,0,entryZ);const panel=new T.Group();panel.rotation.y=i===0?Math.PI/2:-Math.PI/2;hinge.add(panel);schoolDoorLeaf(panel,leafWidth,3.02,officePrivacy,i===1,i===0?1:-1);office.add(hinge);markDynamic(hinge);officeDoors.push(hinge);hinge.traverse(o=>{if(o.isMesh){o.userData.campusTarget={type:'door',id:'office'};if(o.material===officePrivacy)o.castShadow=true;}});targets.doors.push({id:'office',object:hinge,point:new T.Vector3(x,1.30,entryZ),duration:INTERACTION_SECONDS});
 }
 const books=['#754438','#344758','#a28b53','#526951','#adac93','#615569'].map(c=>mat(c,{roughness:.83}));
 for(const z of officeShelfCenters){
  // Fit the back and shelves between the uprights. Front and end
  // faces meet at their edges so the grain cannot alternate with view angle.
  B(darkWood,[OFFICE.minX+.08,1.4,z],[.06,2.78,2.20],office);
  for(const zz of [z-1.13,z+1.13])B(officeWood,[OFFICE.minX+.35,1.4,zz],[.60,2.78,.06],office);
  for(let r=0;r<=4;r++){const y=.79+r*.49;B(officeWood,[OFFICE.minX+.38,y,z],[.54,.045,2.20],office);if(r===4)continue;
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
  // Centre the front inside the rolled opening. Its lower return and
  // the solid bearer at 722 mm must both clear the underside of the pan.
  officeDrawer.add(importedFront);importedFront.position.sub(officeDrawer.position);
  importedFront.scale.set(.991,.916,1);
  importedFront.position.add(new T.Vector3(0,.074,-.0155));
  // Tie the recessed rear lip of the pressed front to the sliding tray.
  B(officeWood,[-.255,.131,-.305875],[1.088,.15,.02775],officeDrawer);
  B(darkWood,[-.255,.060,.027],[1.088,.012,.638],officeDrawer);
  for(const x of[-.79,.28])B(officeWood,[x,.136,.018],[.018,.14,.620],officeDrawer);
  B(officeWood,[-.255,.136,.337],[1.088,.14,.018],officeDrawer);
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
  B(lockerShell,[-.01475,1.13,z],[.6455,2.26,.82],bay);
  rounded(lockerFace,[-.355,1.13,z],[.035,2.20,.76],.008,null,bay).name='locker-door';
  for(const y of [.21,1.91])for(let n=0;n<(y<1?9:4);n++)B(seal,[-.376,y+n*.026,z],[.007,.011,.36],bay);
  rounded(seal,[-.3885,1.09,z-.27],[.032,.14,.03],.007,null,bay);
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
  mesh(badgeGeometry,mat('#fff',{map:badge,transparent:true,depthWrite:false}),[-.3735,.96,z],[1,1,1],[0,-Math.PI/2,0],bay);
  B(edge,[-.3765,1.61,z],[.008,.092,.36],bay);
  if(role)bay.traverse(o=>{if(o.isMesh)o.userData.campusTarget={type:'locker',id:role,role};});
 }
 const lockerPoint=new T.Vector3(ROLE_LOCKER.x-.44,1.2,ROLE_LOCKER.z);
 markDynamic(locker);targets.lockers.push({id:'role',object:locker,point:lockerPoint});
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
  B(skirting,[CLASSROOM.maxX-.006,.065,(lo+hi)/2],[.012,.13,hi-lo],landing1).name='field-outer-skirt';
 }
 const edgeZ=(wallStart+wallEnd)/2,span=wallEnd-wallStart;
 // End the fascia on the slab edge at x=7.30. Fold the cap over the
 // roof without carrying a second underside into the hallway ceiling.
 B(cream,[7.22,CEILING_HEIGHT+.0625,edgeZ],[.16,.125,span],landing1).name='field-hall-fascia';
 B(skirting,[7.1895,CEILING_HEIGHT+.154,edgeZ],[.221,.058,span],landing1);
 B(skirting,[7.3325,CEILING_HEIGHT+.1715,edgeZ],[.065,.023,span],landing1);
 B(frameGroove,[7.132,CEILING_HEIGHT-.0155,edgeZ],[.136,.031,span],landing1);
 const fieldBounce={value:false};
 // Intervals stop at the outer edges of the school, office and lift
 // casings. The field floor alone has no opening into the dark bay.
 const hallGaps={
  west:DOORS.map(d=>[d.minZ-.0275,d.maxZ+.0275]),
  south:[[OFFICE_WORLD.doorMinX-.056,OFFICE_WORLD.doorMaxX+.056]],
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
 const breaks=side=>openings.filter(o=>o.side===side&&o.facade===2)
  .map(o=>[o.minZ,o.maxZ]);
 const tiledGaps={...hallGaps,
  west:[...hallGaps.west,...breaks(1),[returnEdge,entry.maxZ]].sort((a,b)=>a[0]-b[0]),
  east:[]
 };
 for(const [y,h,depth] of [[1.19525,.1145,.018],[1.26025,.0155,.025]]){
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
 const riser=mat('#b4b7a9',{roughness:.94,vertexColors:true});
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
     if(edges.some(o=>a>=o.x0&&c<=o.x1&&d>=o.z0&&e<=o.z1))quad(sides,corners,[.794,.794,.794,.794]);
     else quad(top,corners);
    }
   }
   for(const {x,z,u,v,top:h,bottom} of risers){
    const band=(y0,y1,ca,cb)=>quad(sides,[[u,y1,v],[x,y1,z],[x,y0,z],[u,y0,v]],[cb,cb,ca,ca]);
    const lip=h-.017,foot=bottom+Math.min(.07,(h-bottom)*.42);
    // The stone front catches ground bounce except at the joint.
    band(lip,h,.651,.837);
    band(foot,lip,.524,.633);
    band(bottom,foot,.266,.524);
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
 upperColumn(westWallX,-.59,.20,19.22);
 // The east half of this pier sits on the corridor ceiling.
 upperColumn(7.25,-.59,.10,19.22);
 upperColumn(classMidX,-10.10,classWidth,.20);upperColumn(classMidX,8.91,classWidth,.22);
 // The three slabs meet at shared boundaries. The former office slab began
 // at 8.80 while both school slabs ended at 9.01, causing coplanar flicker.
 const classroomCeiling=B(ceilingMaterial,[classMidX+.05,4.59,(CLASSROOM.minZ+CLASSROOM.maxZ)/2],[classWidth+.10,.16,CLASSROOM.maxZ-CLASSROOM.minZ],ceilingRig);
 classroomCeiling.name='campus-ceiling-classroom';markDynamic(classroomCeiling);
 B(ceilingMaterial,[corridorMidX-.05,4.59,corridorMidZ],[corridorWidth+.10,.16,corridorLength],enclosure).name='campus-ceiling-corridor';
 B(officeCeiling,[officeMidX,OFFICE.height+.08,(OFFICE.minZ+OFFICE.maxZ)/2],[officeWidth,.16,OFFICE.maxZ-OFFICE.minZ],office).name='campus-ceiling-office';
 const tubeHeight=4.142;
 const lamp=mat('#f3f1db',{emissive:'#fff6d6',emissiveIntensity:.48,roughness:.3});
 // A shared folded reflector section for the corridor, office and bus stop.
 // The sockets hold the tubes at the same height as the lighting samples.
 const reflectorGeo=pressedReflector(1.32,assets);
 reflectorGeo.rotateY(Math.PI/2);
 const officeTube=mat('#f3f2e7',{emissive:'#fff7de',emissiveIntensity:1.55,roughness:.3});
 officeTube.name='staffroom-powered-tubes';
 function fluorescent(x,z,parent,tubeMaterial=lamp){
  mesh(reflectorGeo,edge,[x,tubeHeight,z],[1,1,1],null,parent).name='school-lamp-reflector';
  B(seal,[x,tubeHeight+.048,z],[1.32,.004,.159],parent);
  const top=CEILING_HEIGHT-.02,base=tubeHeight+.075;
  for(const side of [-1,1]){
   const xx=x+side*.45;
   B(edge,[xx,CEILING_HEIGHT-.01,z],[.085,.02,.082],parent);
   B(blue,[xx,(base+top)/2,z],[.012,top-base,.012],parent);
   B(edge,[x+side*.67,tubeHeight+.038,z],[.020,.078,.248],parent);
   for(const end of [-1,1])
    B(edge,[x+end*.61,tubeHeight+.013,z+side*.054],[.05,.066,.049],parent);
   cylinder(tubeMaterial,[x,tubeHeight,z+side*.054],[.018,1.17,.018],[0,0,Math.PI/2],parent);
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
  rounded(grilleBody,[x,y-.0335,z],[.99,.067,1.17],.015,null,office);
  B(grilleWell,[x,y-.074,z],[.78,.014,.88],office);
  for(let i=0;i<11;i++)B(grilleBody,[x,y-.090,z-.41+i*.082],[.746,.018,.026],office);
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
 rounded(grilleBody,[switchX,1.45,OFFICE.minZ+.020],[.175,.160,.04],.008,null,office);
 for(const dx of [-.041,.041])for(const dy of [-.032,.032])B(rim,[switchX+dx,1.45+dy,OFFICE.minZ+.047],[.059,.052,.022],office);
 rounded(grilleBody,[switchX+.206,1.45,OFFICE.minZ+.020],[.161,.165,.04],.008,null,office);
 B(mat('#769a85',{roughness:.44}),[switchX+.206,1.475,OFFICE.minZ+.043],[.126,.063,.012],office);
 for(const side of [-1,1])B(rim,[switchX+.206+side*.034,1.418,OFFICE.minZ+.043],[.045,.016,.012],office);
 // Return the small corner column into the skirting on both walls.
 const col=OFFICE.corner,xCol=OFFICE.maxX-col/2,zCol=OFFICE.minZ+col/2;
 B(officePaint,[xCol,OFFICE.height/2,zCol],[col,OFFICE.height,col],office);
 B(officeTrim,[xCol-.023,.065,zCol+.023],[col+.046,.13,col+.046],office);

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
 for(const finish of [stageGrain,dayGrain])surfaceDetail(finish,'oak',.22,.32);
 for(const m of books)surfaceDetail(m,'paper',1.18,1.45);
 surfaceDetail(riser,'stone',.91);
 const daylight=createClassroomDaylight(openings,hallLampCenters,assets,classroomLamps,[glass,washGlass,officeGlazing]);
 for(const finish of [stageGrain,dayGrain])daylight.bind(finish,'landing');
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
   if(fieldLanding && vCampusPosition88.x>${(CORRIDOR.minX-.02).toFixed(3)} && vCampusPosition88.z>${(gateEnd-1.1).toFixed(3)}){
    vec3 p=vCampusPosition88;
    // The opening opposite the short sash has no wall joint. Blend
    // reflected landing light across the whole opening, including its head.
    float approach=smoothstep(-1.10,1.10,p.z-${gateEnd.toFixed(3)});
    vec3 corridorLight=outgoingLight;
    float dc=${soffit.toFixed(3)}-p.y;
    float endGap=${landingEnd.toFixed(3)}-p.z;
    float up=smoothstep(.00,.52,dc);
    float bounce=smoothstep(.0,3.85,endGap);
    outgoingLight*=mix(vec3(1.26,1.19,1.14),vec3(1.45,1.43,1.34),bounce)*(.48+.52*up);
    float reveal=smoothstep(.0,.12,min(abs(p.x-${CORRIDOR.minX.toFixed(3)}),abs(p.x-${CORRIDOR.maxX.toFixed(3)})));
    outgoingLight*=.90+.10*max(reveal,smoothstep(.0,.24,endGap));
    // Diffuse reflection off the pale floor fills the wall below the sign.
    outgoingLight+=vec3(.026,.022,.018)*up*smoothstep(1.15,2.,p.y);
    outgoingLight=mix(corridorLight,outgoingLight,approach);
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
 const courtyard=createWindowCampus({room,assets,materials,bakeStatic});
 const schoolDoorMotion=createSchoolDoorMotion();let schoolDoorSignature='';
 let officeLocked=false,rearDoorClosed=false,drawerOpen=false,liftAmount=ELEVATOR_ENABLED?1:0,liftTarget=ELEVATOR_ENABLED?1:0;const drawerAmounts=new Map();
 placeLiftDoors(liftAmount);
 const placeSchoolDoors=state=>{
  for(const [id,leaf] of doors){
   const open=state?.doorSwing?.[id]??schoolDoorMotion[id].amount;
   leaf.rotation.y=open?-Math.PI/2*open:0;
  }
  officeDoors.forEach((g,i)=>g.rotation.y=(i===0?-1:1)*Math.PI/2*schoolDoorMotion.office.amount);
 };
 const setDoors=state=>{
  lightKeys(state?.map||'classroom',state?.elevator);
  officeLocked=!!state?.officeLocked;rearDoorClosed=!!state?.rearDoorClosed;liftTarget=!ELEVATOR_ENABLED||state?.elevator?.doorClosed?0:1;
  setSchoolDoorTargets(schoolDoorMotion,{rear:rearDoorClosed,front:!!state?.frontDoorClosed,office:!!(state?.officeDoorClosed??officeLocked)});
  if(state?.doorMotion){const signature=JSON.stringify(state.doorMotion);if(signature!==schoolDoorSignature){copySchoolDoorMotion(schoolDoorMotion,state.doorMotion);schoolDoorSignature=signature;}}
  placeSchoolDoors(state);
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
 return{bindSky:courtyard.bindSky,boardInk,setAlcoveLight,setLectureSurface,fluorescents,classroomLamps,hallLamp:sharedHallLamp,roleLocker:locker,hallPhone:phoneTemplate,enclosure,indoorEnclosure,corridorSkin,landing1,ceilingMaterial,ceilingRig,upperWalls,curtains,tiered,lift,liftPanel,liftDoors,facades,doors,officeDoors,officeDrawer,officeDrawers,officeScreens,
  attachUpperArchitecture(){
   bakeStatic(switches);indoorEnclosure.add(switches);
   bakeStatic(roomBase);room.add(roomBase);
   bakeStatic(hallBase);corridorSkin.add(hallBase);
   bakeStatic(endDado);bakeStatic(panelEdges);endDado.add(panelEdges);room.add(endDado);
   bakeStatic(alcove);alcove.add(returnPanels);corridorSkin.add(alcove);
   bakeStatic(classroomCabinet);classroomCabinet.removeFromParent();rearDisplays.removeFromParent();
   certificates.removeFromParent();mural.removeFromParent();notices.removeFromParent();
   bakeStatic(certificates);bakeStatic(mural);bakeStatic(notices);rearDisplays.add(certificates,mural,notices);
   bakeStatic(rearFixtures);rearFixtures.add(classroomCabinet,rearDisplays);teachingDesk.removeFromParent();
   bakeStatic(teachingDesk);bakeStatic(teachingFixtures);teachingFixtures.add(teachingDesk);
   room.add(rearFixtures);indoorEnclosure.add(teachingFixtures);
   bakeStatic(teachingHeader);teachingFixtures.add(teachingHeader);
   bakeStatic(campusWallProps.ordinaryFront);teachingFixtures.add(campusWallProps.ordinaryFront);
   for(const group of [posterBay,standardBay]){bakeStatic(group);facades[0].add(group);}
   bakeStatic(dayWest);bakeStatic(sharedWest);
   bakeStatic(glazingTrim);dayWest.add(glazingTrim);
   posterBay.add(dayWest,sharedWest);
   for(const group of [cornice,extraClassFixtures,singleHallFixtures,dayHallFixtures,corridorLowerPanels])bakeStatic(group);
   bakeStatic(tallTransoms);bakeStatic(lowTransoms);bakeStatic(schoolFrames);
   standardTransoms.add(tallTransoms,lowTransoms);schoolFrames.add(standardTransoms);
   bakeStatic(hallReturns);bakeStatic(dormReturns);enclosure.add(hallReturns,dormReturns);bakeStatic(landing1);bakeStatic(upperLiftPrints);bakeStatic(upperSash);
   for(const outer of [landingWall,landingPanels,longWall,longPanels])bakeStatic(outer);
   longWall.add(longPanels);
   corridorLowerPanels.add(landingPanels);
   corridorSkin.add(schoolFrames,corridorLowerPanels,upperLiftPrints,upperSash,landingWall,longWall);
   ceilingRig.add(cornice,extraClassFixtures);enclosure.add(singleHallFixtures,dayHallFixtures,ceilingRig,upperWalls,indoorEnclosure,corridorSkin);
  },
  daylight,setDaylight(active){
   daylight.setActive(active);
   courtyard.setDaylight(daylight.isClassroom,active);
   clearLeaf.opacity=daylight.isClassroom ? .045 : glass.opacity;
   dayHallFixtures.visible=active;extraClassFixtures.visible=singleHallFixtures.visible=corridorLowerPanels.visible=returnPanels.visible=!active;
  },
  getTargets(){return targets;},setDoors,getDoorMotion:()=>schoolDoorSnapshot(schoolDoorMotion),
  setOfficeDrawer(open){drawerOpen=!!open;},
  setMap(map,liftDock=ends,mapScale=1){
   courtyard.setFloor(campusFloor(map),mapKind(map));
   daylight.setWindowPlan(mapKind(map));
   longWall.visible=hasLongHallWindow(map);
   longPanels.visible=mapKind(map)!=='toilet';
   landingWall.visible=landingPanels.visible=upperSash.visible=!longWall.visible;
   upperLiftPrints.position.z=longWall.visible?end+1.65-(outerWindowZ+windowHalf+.50):0;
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
   standardTransoms.visible=!stepped;
   lowTransoms.visible=teachingRoomHeight(map)<CEILING_HEIGHT&&mapKind(map)!=='playground';
   tallTransoms.visible=!lowTransoms.visible;
   roomBase.visible=mapKind(map)!=='toilet';
   hallBase.visible=mapKind(map)!=='playground';
   switches.position.x=(stepped?pierFace:CLASSROOM.maxX)-.001;
   cornice.visible=!stepped&&roomBase.visible;
   rearFixtures.visible=!stepped;
   rearFixtures.position.y=stepped?TIER_STEPS.at(-1).height:0;
   mural.position.y=mapKind(map)==='toilet'?.018:0;
   // Window sills stay put. Keep the two chalk marks below them on the
   // board-side wall instead of burying them under the raised back rows.
   for(const {decal,z} of marginNotes)decal.position.z=stepped?Math.min(CLASS_TURN.z-z,TIER_STEPS[0].minZ-.5):z;
   classroomCabinet.visible=['classroom','cleanup'].includes(mapKind(map));
   const ordinary=mapKind(map)==='classroom';
   // Counter the warm classroom return on the enamel, leaving chalk on its own layer.
   boardEnamel.color.set(ordinary ? '#a7d5ff' : '#ffebff');
   // Keep narrow reveals between the mural, notices and certificates.
   const {x:printX,scale:printScale}=displayPose(map);
   rearDisplays.scale.set(printScale,printScale,1);
   rearDisplays.position.set(printX,.02,0);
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
   const fullDeck=podiumForMap(map,{mapScale})===DAY_PODIUM;
   landing.geometry=washroom?tileSteps:fullDeck?dayStage:stageGeo;
   landing.material=washroom?stepFinish:fullDeck?dayGrain:stageGrain;
   fitTeachingDesk(fullDeck);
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
    const kind=mapKind(map);
    studentTutorial.visible=!['bus','cafeteria','hotpot','toilet','computer','cleanup','exam','dorm'].includes(kind);
    const centre=hasLongHallWindow(kind)?(ROLE_LOCKER.z+2.29+HALL_WINDOW.start)/2:CORRIDOR.minZ+7.8;
    studentTutorial.scale.setScalar(hasLongHallWindow(kind)?.92:1);
    studentTutorial.position.set(CORRIDOR.maxX-.004,kind==='playground'?2.36:2.05,centre);
   }
   const variant=mapKind(map),raised=variant==='tiered',field=variant==='playground',dorm=variant==='dorm';
   const indoor=!dorm&&!field&&variant!=='pool'&&variant!=='bus';
   recessFloor.value=indoor;
   const lockerPose=dorm?DORM_LOCKER:ROLE_LOCKER;
   locker.position.set(lockerPose.x,0,lockerPose.z);locker.rotation.y=dorm?Math.PI:0;
   lockerPoint.set(lockerPose.x+(dorm?.44:-.44),1.2,lockerPose.z);
   dormPhone.visible=dorm;conduct.position.z=dorm?-1.28-conductZ:0;
   const markParent=dorm?enclosure:corridorSkin;
   if(levelMark.parent!==markParent)markParent.add(levelMark);
   if(dorm){levelMark.position.z=6.52;levelMark.scale.setScalar(1.13);}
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
  update(state,dt=1/60){boardInk.update(state?.teacher);setDoors(state);advanceSchoolDoors(schoolDoorMotion,dt);placeSchoolDoors(state);const step=Math.max(0,Math.min(.1,dt));liftAmount+=Math.sign(liftTarget-liftAmount)*Math.min(Math.abs(liftTarget-liftAmount),step*2.5);placeLiftDoors(liftAmount);drawerOpen=!!(state?.officeDeskOpen??state?.office?.open??drawerOpen);const openById=new Map((state?.officeDrawers||[]).map(d=>[d.id,d.open]));for(const[id,drawer]of officeDrawers){const open=openById.has(id)?openById.get(id):id===OFFICE_DESK.id?drawerOpen:false,old=drawerAmounts.get(id)||0,amount=old+((open?1:0)-old)*(1-Math.exp(-step*14));drawerAmounts.set(id,amount);drawer.position.z=-.08-amount*.52;}},
  setNight(night){
   courtyard.setNight(night);officeDay.value=!night;sky.color.set(night?'#0d172e':'#c9e8f5');officeLight.intensity=night?4.8:0;lamp.emissiveIntensity=night?.01:1.55;}
 };
}
