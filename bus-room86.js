import {fitLiftPier} from './lift-cabin376.js?v=campus-376&rev=465';
import {streamedMap} from './streamed-map456.js?v=campus-456&rev=456';
import {hallPrintUV} from './hall-signs448.js?v=campus-448&rev=450';
import {mountBell} from './bell-hardware439.js?v=campus-439&rev=465';
import {BELL_FACE,startBellPosition} from './start-bell431.js?v=campus-431&rev=465';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
// Ground-floor excursion stop. The driver's partition, stair opening and each
// seat originate from the same measurements used by both room authorities.
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import {instanceRigidProps} from './rigid-instances.js?v=campus-83';
import {coachDistanceAt,COACH_BRAKE_SECONDS,ROAD_SECTION_LENGTH,sectionRandom} from './excursion-journey91.js?v=campus-93';
import {createPanoramaBinding,anchorPanorama} from './campus-skyline284.js?v=campus-284&rev=430';
import {createExcursionRoad} from './excursion-road91.js?v=campus-296&rev=463';
import {END_ORIGIN} from './campus-ends.js?v=campus-101&rev=461';
import {makeSchoolChair} from './school-furniture91.js?v=campus-283&rev=463';
import {BUS,coachWindowBays,COACH_STORAGE,COACH_PANEL,coachPanelPose,coachStorageFor,coachItemOffset,coachSeatAhead,hasCoachBulkhead,BUS_LIFT_OFFSET,BUS_RESTROOM,BUS_SEATS,BUS_DECK_SLABS,COACH_CUSHION} from './bus-layout86.js?v=campus-299&rev=464';
import {coachFoot,coachPostOffset,coachLockerShell,coachLinerCenter,seatPads,stationGlazing,stationFrost,stationSunlight,coachFloorOcclusion,queuePrint} from './coach-finish93.js?v=campus-299&rev=464';
import {paintCityBays,paintFoliage} from './excursion-city93.js?v=campus-296&rev=430';
import {wallRuns} from './wall-finish190.js?v=campus-296&rev=450';
import {createToiletRoom} from './toilet-room70.js?v=campus-299&rev=465';

// Adjacent lockers share a single framed panel on the aisle side. Keep their
// seat IDs, moving drawers and collision volumes independent.
export function coachPanelSpans(){
 const {endWidth}=COACH_STORAGE,spans=[];
 const ends=BUS_SEATS.filter(hasCoachBulkhead).sort((a,b)=>a.deskZ-b.deskZ);
 for(const {busDeck,deskX,deskZ} of ends){
  const start=deskZ-endWidth/2,end=deskZ+endWidth/2;
  const span=spans.find(p=>p.busDeck===busDeck&&p.deskX===deskX&&Math.abs(p.end-start)<1e-6);
  if(span)span.end=end;
  else spans.push({busDeck,deskX,start,end});
 }
 return spans;
}

export function createBusRoom({scene,box,rounded,mat,texture,bakeStatic,stationDoorModel,roleLocker,hallPhone,outing,schoolBell,hallLamp,boardInk,stationFloor,fluorescents,finishes={}}){
 const group=new T.Group();group.name='excursion-ground-floor';scene.add(group);group.visible=false;
 const shells=[],chairs=new Map(),cabinets=new Map(),lockers=[],owned=new Set(),ownedTextures=[],leaves=[],wheels=[];
 // Keep the four wooden table chairs and the driver outside the cloth mask.
 const padIndex=new Map();
 for(const seat of BUS_SEATS)if(seat.surface==='bus-seat')padIndex.set(seat.id,padIndex.size);
 const occupied=new Float32Array(padIndex.size);
 const world=new T.Group(),vehicle=new T.Group();world.name='excursion-route-world';vehicle.name='excursion-moving-coach';group.add(world);world.add(vehicle);
 const liftDock=new T.Group();liftDock.name='station-lift-mount';
 let road=null,restroom=null;
 let stop=null,batches=null,built=false,bell=null,bellCap=null,driverGate=null,stationLeaf=null,sky=null,doorAmount=null,driverAmount=null,disposed=false;
 function build(){
  if(built)return;built=true;
  const coach=new T.Group();stop=new T.Group();stop.name='excursion-origin-station';world.add(stop);vehicle.add(coach);shells.push(stop,coach);let fixed=stop;
  const C=(color,rough=.75,extra={})=>mat(color,{roughness:rough,...extra});
  const paint=C('#fac61d',.33,{metalness:.08}),edge=C('#cfa944',.51),night=C('#293442',.55),tire=C('#28272c',.93);
  paint.userData.campusReflection=.36;
  // A saturated yellow finish should hold its colour on the sunlit flank.
  // Compress the brightest diffuse response before adding specular light.
  paint.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 diffuseCoat=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse;
    float peakCoat=max(diffuseCoat.r,max(diffuseCoat.g,diffuseCoat.b));
    float coatShoulder=max(0.,peakCoat-.74);
    outgoingLight-=diffuseCoat*((coatShoulder-.24*coatShoulder/(.24+coatShoulder))/max(.001,peakCoat));
    // The long side of the bus reflects a soft broken horizon. The
    // reflection follows the observer; it does not travel with the wheels.
    vec3 nPaint=normal*mat3(viewMatrix);
    vec3 rPaint=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
    float horizon=1.-smoothstep(.018,.31,abs(rPaint.y-.12));
    float road=smoothstep(.08,.58,-rPaint.y);
    float plane=1.-smoothstep(.18,.74,abs(nPaint.y));
    // Preserve ochre in the shade of posts and passengers.
    outgoingLight-=reflectedLight.indirectDiffuse*vec3(.20,.33,.44)*plane;
    outgoingLight*=1.-.14*road*plane;
    float sunWash=smoothstep(.10,.67,reflectedLight.directDiffuse.r);
    outgoingLight+=sunWash*plane*vec3(.177,.072,.018);
    outgoingLight+=vec3(.074,.066,.041)*horizon*plane;
    #include <opaque_fragment>`);
  };
  paint.customProgramCacheKey=()=>'coach-enamel327';
  const iron=C('#94a1a3',.36,{metalness:.61}),cream=C('#e0dfd5',.69),lip=C('#596c65',.66),amber=C('#be5b26');
  const red=C('#ce1428',.35,{metalness:.09}),white=C('#f0eedd'),cab=C('#d9c8aa',.61,{vertexColors:true}),rubber=C('#505963',.92);
  const lit=C('#fff7d6',.38,{emissive:'#ffefb2',emissiveIntensity:.5});
  const plaster=C('#ddd2ba',.88,{map:finishes.wall||null});
  const B=(m,x,y,z,w,h,d,parent=fixed,rot=null)=>box(m,[x,y,z],[w,h,d],rot,parent);
  const R=(m,x,y,z,w,h,d,bevel=.04,parent=fixed,rot=null)=>rounded(m,[x,y,z],[w,h,d],bevel,rot,parent);
  function shape(geo,m,x,y,z,parent=fixed){owned.add(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=!m.transparent;o.receiveShadow=true;parent.add(o);return o;}
  function rod(m,a,b,r,parent=fixed,n=8){const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start),o=shape(new T.CylinderGeometry(r,r,v.length(),n),m,...start.clone().lerp(end,.5).toArray(),parent);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;}
  function label(words,bg,ink,size=80){return C('#ffffff',.85,{map:texture(640,256,(c,w,h)=>{if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h);}c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';c.fillText(words,w/2,h/2,w*.94);}),transparent:!bg,depthWrite:!!bg});}
  function sign(m,x,y,z,w,h,angle=0,parent=fixed){const face=shape(new T.PlaneGeometry(w,h),m,x,y,z,parent);face.rotation.y=angle;face.castShadow=false;return face;}
  function groundPrint(map,x,y,z,w,d,parent=fixed){
   const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false});owned.add(m);
   const face=shape(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),m,x,y,z,parent);face.castShadow=false;return face;
  }
  function tiledSlab(material,x,y,z,w,h,d,tile){
   const geometry=new T.BoxGeometry(w,h,d),{position,normal,uv}=geometry.attributes;
   for(let i=0;i<position.count;i++){
    const xx=x+position.getX(i),yy=y+position.getY(i),zz=z+position.getZ(i);
    uv.setXY(i,(Math.abs(normal.getX(i))>.5?zz:xx)/tile,(Math.abs(normal.getY(i))>.5?zz:yy)/tile);
   }
   return shape(geometry,material,x,y,z);
  }
  const wall=(x,y,z,w,h,d)=>tiledSlab(plaster,x,y,z,w,h,d,1.05);
  function art(name){const tex=streamedMap(name.replace('190.webp',''),new URL('./assets/posters/'+name,import.meta.url).href);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;ownedTextures.push(tex);return tex;}
  const fabric={map:finishes.upholstery||null,vertexColors:true};
  const felt=C(finishes.upholstery?'#ffbcac':'#bb5129',.74,fabric);
  const cushionTop=C(finishes.upholstery?'#f2d2b0':'#bc652c',.75,fabric);
  const oak=C(finishes.veneer?'#ffce92':'#d9902b',.42,{map:finishes.veneer||null,vertexColors:true});
  const desktop=C(finishes.veneer?'#fff28d':'#f5bc47',.41,{map:finishes.veneer||null,vertexColors:true});
  // The exposed horizontal laminate catches the sky. Keep the cut edge
  // darker and warmer, with continuous grain across the softly bevelled rim.
  desktop.color.multiplyScalar(1.21);
  // Reuse the upholstery albedo for the small-scale nap. The diffuse
  // weave and the wider, soft grazing highlight share the same direction.
  felt.color.multiplyScalar(.915);
  felt.userData.campusReflection=.09;
  cab.userData.campusReflection=.19;
  const laminate=texture(256,256,(c,w,h)=>{
   c.fillStyle='#fffdf8';c.fillRect(0,0,w,h);
   const random=sectionRandom(321,8);
   for(let i=0;i<310;i++){
    const x=random()*w,dy=random()*h;
    c.strokeStyle=i%5?'rgba(108,77,38,.011)':'rgba(112,70,31,.019)';
    c.lineWidth=.4+random()*1.2;
    c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+random()*3,dy,x-2,dy,x,h);c.stroke();
   }
  });
  laminate.wrapS=laminate.wrapT=T.RepeatWrapping;
  cab.map=laminate;
  const doorLaminate=C('#c9ae88',.62,{map:laminate});
  doorLaminate.userData.campusReflection=.19;
  const doorPanels=new Map(),lockerShells=new Map();
  const grain=texture(256,256,(c,w,h)=>{
   c.fillStyle='#484c4e';c.fillRect(0,0,w,h);
   const random=sectionRandom(210,3);
   for(let i=0;i<9000;i++){
    const size=.6+random()*1.6;c.fillStyle=i%3?'rgba(15,23,29,.21)':'rgba(179,186,179,.29)';
    c.fillRect(random()*w,random()*h,size,size*.81);
   }
  });
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  const asphalt=C('#fff',.96,{map:grain}),floor=C('#798d9c',.89),deck=C('#828c90',.91);
  // The two decks use continuous metric UVs. Keep the rubber grain subtle
  // at eye height; light, not a grid of bright studs, defines the floor.
  const tread=texture(256,256,(c,w,h)=>{
   c.fillStyle='#eeeef0';c.fillRect(0,0,w,h);
   // Shallow coin rubber. At a distance the paired rims average into the
   // blue-grey base; the tread relief reads only near the player's feet.
   for(let j=0;j<12;j++)for(let i=0;i<12;i++){
    const x=(i+.5)*w/12,y=(j+.5)*h/12;
    c.fillStyle='#e5e5e9';c.beginPath();c.arc(x,y+.64,6.5,0,Math.PI*2);c.fill();
    c.fillStyle='#f5f5f7';c.beginPath();c.arc(x,y-.64,6.5,0,Math.PI*2);c.fill();
    c.fillStyle='#eaecee';c.beginPath();c.arc(x,y,5.9,0,Math.PI*2);c.fill();
   }
   const rand=sectionRandom(294,4);
   for(let n=0;n<5900;n++){
    c.fillStyle=n%3?'rgba(30,50,74,.037)':'rgba(255,255,255,.27)';
    c.fillRect(rand()*w,rand()*h,1.6,.95);
   }
  });
  tread.wrapS=tread.wrapT=T.RepeatWrapping;
  for(const m of [floor,deck]){
   m.map=tread;m.bumpMap=tread;m.bumpScale=.00028;m.roughness=.82;
   m.userData.campusReflection=.18;
  }
  const body=BUS.body,L=BUS.low,U=BUS.high;
  // Station, painted skirting, glazed bays and triangular paper garlands.
  const floorStart=-6.905,floorEnd=BUS.station.maxZ-.10;
  // Keep the terrazzo aggregate shared but isolate its albedo and texel
  // density from the sunlit classroom. The station is shaded at both ends.
  const terrazzo=stationFloor?C('#c2bfb6',.84,{map:stationFloor.map,bumpMap:stationFloor.bumpMap,bumpScale:stationFloor.bumpScale}):plaster;
  tiledSlab(terrazzo,9.82,-.08,(floorStart+floorEnd)/2,5.24,.16,floorEnd-floorStart,1.98);
  const hallRoofY=3.63,hallRoofDepth=15.97,hallRoofThickness=.13;
  const ceilingTile=texture(256,256,(c,w,h)=>{
   c.fillStyle='#d5d6cc';c.fillRect(0,0,w,h);
   const random=sectionRandom(210,8);
   for(let i=0;i<5800;i++){c.fillStyle=i%3?'rgba(74,78,76,.11)':'rgba(255,255,249,.32)';c.fillRect(random()*w,random()*h,1,1);}
   for(const y of [0,h/2]){c.fillStyle='#abb2ab';c.fillRect(0,y,w,1.6);c.fillStyle='#e2e3db';c.fillRect(0,y+1.6,w,1);}
   c.fillStyle='#abb2ab';c.fillRect(0,0,1.6,h);c.fillStyle='#e2e3db';c.fillRect(1.6,0,1,h);
  });
  ceilingTile.wrapS=ceilingTile.wrapT=T.RepeatWrapping;
  const ceiling=C('#dedfcc',.93,{map:ceilingTile});
  tiledSlab(ceiling,9.815,hallRoofY,1.02,5.41,hallRoofThickness,hallRoofDepth,1.2);
  const sx=BUS.station;
  groundPrint(texture(384,1024,stationSunlight),(sx.minX+sx.maxX)/2,.007,(floorStart+floorEnd)/2,sx.maxX-sx.minX,floorEnd-floorStart);
  const meadow=texture(768,160,(c,w,h)=>{const wash=c.createLinearGradient(0,0,0,h);wash.addColorStop(0,'#cda53e');wash.addColorStop(.10,'#e3bf54');wash.addColorStop(.73,'#ebc652');wash.addColorStop(1,'#d5b44b');c.fillStyle=wash;c.fillRect(0,0,w,h);c.fillStyle='#80aa3c';c.beginPath();c.moveTo(0,h);for(let i=0;i<=w;i+=4)c.lineTo(i,124+11*Math.sin(i*Math.PI/128)+5*Math.sin(i*Math.PI/48));c.lineTo(w,h);c.fill();for(let i=0;i<22;i++){const x=(i*101)%w,y=141+Math.sin(i*2)*8;c.fillStyle='#fffcda';for(let j=0;j<5;j++){c.beginPath();c.arc(x+3*Math.cos(j*1.26),y+3*Math.sin(j*1.26),2,0,7);c.fill();}c.fillStyle='#eeb337';c.fillRect(x-1,y-1,2,2);}});
  meadow.wrapS=T.RepeatWrapping;
  const flower=C('#fff2bf',.81,{map:meadow});
  const frost=texture(1536,208,stationFrost);
  // Only the far side of the station needs the painted skyline. The
  // other opening looks directly onto the walkable boarding area.
  const windows=C('#a1bfca',.45,{map:frost,metalness:.045});
  const stationPane=stationDoorModel.getObjectByName('classroom-door-glass')?.material;
  const seal=C('#495956',.87);
  // Station meshes are batched in the stop's local coordinates. The shade
  // against the cove and the skirting must travel with the stop on arrival.
  for(const m of [plaster,flower,ceiling,windows]){
   m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vHallPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHallPoint=position;');
    shader.fragmentShader='varying vec3 vHallPoint;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
     float sideDist=max(0.,min(vHallPoint.x-7.24,12.38-vHallPoint.x));
     float endDist=max(0.,min(vHallPoint.z+6.85,8.70-vHallPoint.z));
     float rim=1.-smoothstep(0.,.48,min(sideDist,endDist));
     float junction=(1.-smoothstep(0.,.37,3.565-vHallPoint.y))*rim;
     float corners=(1.-smoothstep(0.,.42,sideDist))*(1.-smoothstep(0.,.48,endDist));
     float base=1.-smoothstep(.08,.34,vHallPoint.y);
     float glazing=1.-smoothstep(0.,3.20,max(${stationGlazing.start}-vHallPoint.z,vHallPoint.z-${stationGlazing.end}));
     reflectedLight.indirectDiffuse*=(.77+.23*glazing)*(1.-max(max(.46*junction,.37*corners),.35*base));`);
   };
   m.customProgramCacheKey=()=>'station-wall-junctions';
  }
  const frame=C('#435b59',.44,{metalness:.29}),edgeLight=C('#81948f',.39,{metalness:.45});
  const travelInk=C('#fff',.85,{map:outing||art('outing449.webp')});
  const posters={trip:travelInk,route:travelInk,journal:C('#fff',.85,{map:art('journal190.webp')}),thanks:C('#fff',.85,{map:art('thanks190.webp')})};
  function excursionPoster(side,x,z,which,w,h,y=2.055){
   const m=posters[which];
   const poster=sign(m,x+side*.076,y,z,w,h,side*Math.PI/2);
   poster.name='station-'+which;
   if(m===travelInk)hallPrintUV(poster.geometry,which);
  }
  const hallTop=hallRoofY-hallRoofThickness/2;
  function fitStationGlazing(){
   const {start,end,lights,mullion}=stationGlazing;
   const opening=end-start,centre=(start+end)*.5;
   const frontZ=-6.85,backZ=sx.maxZ-.10;
   const trim=.0275,head=3.125,sill=.994,bed=sill+.052,top=3.18;
   const ends=.086,lipWidth=.012,rail=.079;
   const fullStart=start-ends/2,fullEnd=end+ends/2;
   const posts=Array.from({length:lights+1},(_,j)=>{
    const z=start+j*opening/lights,width=(j===0||j===lights)?ends:mullion;
    return {z,width,lo:z-width/2,hi:z+width/2};
   });
   const rails=[bed+rail/2,2.71,top-rail/2];
   for(const [side,x] of [[1,7.18],[-1,12.45]]){
    const door=side===1?BUS.stationDoor:null;
    // The shell ends on the rear face of each return. Cut the opening
    // through the plaster first, then pack the jambs into that opening.
    const panel=(a,b,y,h)=>{
     if(b>a)wall(x,(y+h)*.5,(a+b)*.5,.14,h-y,b-a).name='station-side-wall';
    };
    if(door){
     panel(frontZ,door.minZ-trim,0,hallTop);
     panel(door.minZ-trim,door.maxZ+trim,head,hallTop);
    }
    panel(door?door.maxZ+trim:frontZ,fullStart,0,hallTop);
    panel(fullEnd,backZ,0,hallTop);
    panel(fullStart,fullEnd,0,sill);
    panel(fullStart,fullEnd,top,hallTop);
    B(frame,x+side*.107,3.47,(frontZ+backZ)/2,.074,.135,backZ-frontZ).name='station-cornice';
    if(door){
     const width=door.maxZ-door.minZ,doorZ=(door.minZ+door.maxZ)*.5;
     const clear=head-.09,rebate=Math.hypot(width,.060)-width+.00025;
     B(frame,x,clear/2,door.maxZ+trim/2,.18,clear,trim).name='station-door-jamb';
     B(frame,x,clear/2,door.minZ-(trim+rebate)/2,.18,clear,trim-rebate).name='station-door-jamb';
     B(frame,x-.08,clear/2,door.minZ-rebate/2,.02,clear,rebate).name='station-door-stop';
     B(frame,x,head-.045,doorZ,.18,.09,width+2*trim).name='station-door-head';
     stationLeaf=stationDoorModel.clone(true);stationLeaf.name='station-corridor-door';
     stationLeaf.position.set(x,0,door.maxZ);stationLeaf.rotation.y=0;stationLeaf.visible=true;
     stop.add(stationLeaf);
    }
    if(side<0 || !stationPane){
     const backdrop=sign(windows,x-side*.073,(bed+top)/2,centre,fullEnd-fullStart,top-bed,side*Math.PI/2);
     backdrop.name='station-frost';
     const uv=backdrop.geometry.attributes.uv;
     for(let i=0;i<uv.count;i++)uv.setX(i,(centre+6.95+(uv.getX(i)-.5)*(fullEnd-fullStart))/15.82);
    }
    // Build eight separate lights per bay. Merge the glass only after
    // cutting out posts and rails, retaining a single draw per glazed side.
    const panes=[],postX=x+side*.016;
    for(const {z,width} of posts)
     B(frame,postX,(bed+top)/2,z,.172,top-bed,width).name='station-window-post';
    for(let j=0;j<lights;j++){
     const a=posts[j].hi,b=posts[j+1].lo,z=(a+b)*.5;
     for(const y of rails){
      B(frame,postX,y,z,.164,rail,b-a).name='station-window-rail';
      B(edgeLight,x+side*.101,y+.017,z,.006,.018,b-a).name='station-window-bead';
     }
     for(let row=0;row<rails.length-1;row++){
      const lo=rails[row]+rail/2,hi=rails[row+1]-rail/2,y=(lo+hi)/2;
      for(const q of [a+lipWidth/2,b-lipWidth/2])
       B(seal,postX,y,q,.072,hi-lo,lipWidth).name='station-window-rubber';
      for(const q of [lo+lipWidth/2,hi-lipWidth/2])
       B(seal,postX,q,z,.072,lipWidth,b-a-2*lipWidth).name='station-window-rubber';
      if(stationPane)panes.push(new T.BoxGeometry(.012,hi-lo-2*lipWidth,b-a-2*lipWidth)
       .translate(0,y-2.10,z-centre));
     }
    }
    if(panes.length){
     const glass=shape(mergeGeometries(panes,false),stationPane,x,2.10,centre);
     glass.name='station-glazing';glass.castShadow=false;
     for(const pane of panes)pane.dispose();
    }
    B(frame,x+side*.120,1.84,centre,.036,.16,.038).name='station-window-latch';
    B(edgeLight,x+side*.1505,1.84,centre-.025,.025,.037,.081).name='station-window-handle';
    B(edgeLight,x+side*.046,1.02,centre,.232,.052,fullEnd-fullStart).name='station-window-sill';
    if(side===1){
     excursionPoster(side,x,3.58,'trip',1.415,2.245,2.185);
     const ink='#2c4669',mark=shape(new T.RingGeometry(.394,.43,48),C(ink),x+.076,2.38,5.18);
     mark.rotation.y=Math.PI/2;mark.castShadow=false;
     sign(label('G',null,ink,185),x+.077,2.38,5.18,2.12,.85,Math.PI/2);
    }else{
     excursionPoster(side,x,3.23,'journal',.88,1.32);
     excursionPoster(side,x,4.35,'thanks',.965,1.29);
     excursionPoster(side,x,-2.726,'route',1.35,1.045,2.13);
     if(hallPhone){
      const call=hallPhone.clone(true);call.name='station-phone';
      call.position.set(x-.09,1.484,-3.668);call.scale.setScalar(1.21);stop.add(call);
     }
    }
   }
  }
  fitStationGlazing();
  // The painted meadow stays in the station's own coordinates as the
  // bus pulls away. One physical repeat covers 3.60 m on every face.
  const walls={minX:7.25,maxX:12.38,minZ:-6.85,maxZ:sx.maxZ-.10};
  const gaps={west:[[BUS.stationDoor.minZ-.0275,BUS.stationDoor.maxZ+.0275]],
   north:[[BUS.lift.minX-.245,BUS.lift.maxX+.245]]};
  for(const [m,y,h,reach] of [[lip,.07,.14,.018],[edge,.913,.064,.052]]){
   for(const b of wallRuns(walls,gaps,reach)){
    B(m,b.x,y,b.z,b.w,h,b.d).name=m===edge?'station-cap':'station-base';
   }
  }
  for(const b of wallRuns(walls,gaps,.003)){
   const {alongZ,sign:inward,x,z,lo,hi}=b;
   const angle=alongZ?inward*Math.PI/2:inward===1?0:Math.PI;
   const px=alongZ?x+inward*.0015:x,pz=alongZ?z:z+inward*.0015;
   const panel=sign(flower,px,.506,pz,hi-lo,.75,angle);
   panel.name='station-meadow';panel.castShadow=false;
   const {uv,position}=panel.geometry.attributes;
   const repeat=.75*768/160;
   for(let i=0;i<uv.count;i++){
    const u=position.getX(i)*(alongZ?-inward:inward);
    uv.setX(i,(px+pz+u)/repeat);
   }
  }
  const mural=art('bus-excursion86.webp');
  wall(9.815,hallTop/2,-6.91,5.41,hallTop,.12).name='station-end-wall';
  const muralInk=C('#fff',.9,{map:mural,transparent:true,depthWrite:false});
  muralInk.onBeforeCompile=shader=>{
   shader.uniforms.paperColor={value:new T.Color(0xfef2c9)};
   shader.fragmentShader='uniform vec3 paperColor;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     diffuseColor.a*=smoothstep(.06,.19,distance(diffuseColor.rgb,paperColor));`);
  };
  // Keep the bottom of the bus mural above the cap and preserve its aspect.
  const muralWidth=3.59,muralHeight=muralWidth*683/1024;
  sign(muralInk,9.65,.986+muralHeight/2,-6.835,muralWidth,muralHeight).name='station-bus-mural';
  sign(label('秋游出发站',null,'#173b2f',118),9.65,2.835,-6.817,3.65,1.30);
  const flags=[C('#f4c934'),C('#a9bd4b'),C('#f5dd67')];
  for(const z of [-5.50,-1.60,2.50,6.40])for(let i=0;i<11;i++){
   const x=7.23+i*.468,y0=3.47-.20*Math.sin(Math.PI*i/11),y1=3.47-.20*Math.sin(Math.PI*(i+1)/11);
   rod(lip,[x,y0,z],[x+.468,y1,z],.009);const geo=new T.BufferGeometry();
   geo.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,.5,0],2));geo.setAttribute('position',new T.Float32BufferAttribute([x+.026,y0,z,x+.44,y1,z,x+.225,(y0+y1)/2-.25,z+.025],3));geo.computeVertexNormals();
   const m=flags[i%3];m.side=T.DoubleSide;shape(geo,m,0,0,0);
  }
  const stationLamps=[];
  for(const z of [-3.65,2.0,7.3]){
   if(hallLamp){const fitting=hallLamp.clone(true);fitting.position.set(9.83,-.94,z);fitting.rotation.y=Math.PI/2;fixed.add(fitting);}
   else {B(lip,9.83,3.46,z,.38,.10,1.39);B(lit,9.83,3.393,z,.31,.045,1.31);}
   stationLamps.push({x:9.83,y:hallLamp?hallLamp.userData.tubeHeight-.94:3.393,z});
  }
  fluorescents?.registerStation({...BUS.station,height:hallRoofY-hallRoofThickness/2,lamps:stationLamps,power:6.2});
  const car=BUS.lift,doorZ=BUS.station.maxZ,carX=(car.minX+car.maxX)/2,carW=car.maxX-car.minX;
  for(const [jamb,outer] of [[car.minX,7.11],[car.maxX,12.52]])
   fitLiftPier(jamb,outer,doorZ,hallTop,-1,wall).name='station-lift-pier';
  wall(carX,(3.12+hallTop)/2,doorZ,carW,hallTop-3.12,.20);
  // The school cabin stays at full scale. This mount is the same end-room
  // frame on G, translated only along the corridor to meet the station wall.
  liftDock.position.set(END_ORIGIN.x,0,END_ORIGIN.z+BUS_LIFT_OFFSET);
  liftDock.rotation.y=Math.PI;stop.add(liftDock);
  const mount=startBellPosition('bus');
  bell=schoolBell?.clone(true)??new T.Group();
  bellCap=schoolBell?bell.getObjectByName('school-start-button'):mountBell(bell,BELL_FACE.y);
  bell.position.set(mount.x,0,mount.z);bell.visible=true;stop.add(bell);
  bell.traverse(o=>{if(o.isMesh)o.userData.animated=true;});
  if(roleLocker){const locker=roleLocker.clone(true);locker.rotation.y=0;locker.position.set(12.08,0,BUS.lockerZ);
   stop.add(locker);locker.traverse(o=>{if(o.isMesh)o.userData.animated=true;});lockers.push({id:'role',object:locker});
  }
  // The yard and a continuous road beyond the coach windows.
  tiledSlab(asphalt,3.4,-.10,-13.15,38,.19,12.60,1);
  tiledSlab(asphalt,-.65,-.103,-2.06,15.88,.19,10.43,1);
  for(const x of [-7.9,-3.65,.6,4.85]){
   B(edge,x,.002,-3.21,.054,.012,4.21);
   const start=x-.035,end=Math.min(x+3.835,BUS.forecourt.maxX-.10);
   B(edge,(start+end)/2,.003,-1.14,end-start,.013,.056);
  }
  for(const x of [-7.99,-3.75,.51,4.75])R(iron,x+.2,.17,3.22,2.03,.35,.44,.052);
  sign(label('候车区','#f9e79c','#385a46',103),-7.77,1.88,-6.20,.99,.38);
  rod(iron,[-7.77,0,-6.23],[-7.77,1.99,-6.23],.043);
  const waitingMark=texture(224,352,queuePrint);
  for(const z of [-8.65,-7.39])for(const x of [-.50,1.02,2.54,4.06,5.58,7.10])groundPrint(waitingMark,x,.018,z,1.26,.93);
  for(const [a,b]of [[-8.5,8.92],[11.15,15.35]])B(edge,(a+b)*.5,.009,-9.88,b-a,.014,.095);
  const cityAtlas=texture(1024,256,paintCityBays);cityAtlas.anisotropy=8;
  const roadGrain=grain.clone();roadGrain.repeat.set(ROAD_SECTION_LENGTH,23.6);ownedTextures.push(roadGrain);
  road=createExcursionRoad(world,{asphalt:C('#fff',.96,{map:roadGrain,emissive:'#66594c',emissiveIntensity:.36}),facade:finishes.facade,cityAtlas,leaves:texture(256,256,paintFoliage)});
  road.update(0,0);
  const coachShell=new T.Group();coachShell.name='coach-shell-and-passenger-cabin';coach.add(coachShell);fixed=coachShell;
  // Wheel arches, laminated glass, sloping cab windscreen and double belt line.
  const min=body.minX,max=body.maxX,near=body.maxZ,far=body.minZ,midZ=(near+far)/2;
  const nose=BUS.nose,axles=[-4.83,nose.axle];
  // Cross sections keep the two side skins, windscreen and front overhang
  // in a single local frame. The upper deck still ends at the original rail.
  function profile(material,path,z,d){
   const outline=new T.Shape(path.map(([x,y])=>new T.Vector2(x,y)));
   outline.closePath();
   return shape(new T.ExtrudeGeometry(outline,{depth:d,bevelEnabled:false,steps:1}),material,0,0,z);
  }
  const blackSeal=C('#24212a',.64),windowPost=C('#2c2c32',.53);
  // A continuous patch beneath the chassis is visible at the stop and
  // during travel. It follows the vehicle through the streamed sections.
  const underbody=texture(512,128,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   for(const [k,opacity] of [[0,0],[.069,.45],[.133,.81],[.27,.95],[.74,.95],[.87,.81],[.93,.45],[1,0]])
    g.addColorStop(k,'rgba(15,14,21,'+opacity+')');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   const ends=c.createLinearGradient(0,0,w,0);
   for(const [q,a] of [[0,0],[.042,1],[.956,1],[1,0]])ends.addColorStop(q,'rgba(0,0,0,'+a+')');
   c.globalCompositeOperation='destination-in';c.fillStyle=ends;c.fillRect(0,0,w,h);
  });
  groundPrint(underbody,(min+nose.tip)/2,.016,midZ,nose.tip-min+1.32,6.56);
  B(night,3.35,.43,midZ,19.58,.32,4.69);tiledSlab(floor,3.35,L-.085,midZ,20.09,.17,5.04,.72);
  for(const [level,finish] of [floor,deck].entries()){
   const ao=texture(1024,256,(c,w,h)=>coachFloorOcclusion(c,w,h,level));
   // tiledSlab uses metres / .72 on the upper faces of both slabs.
   ao.colorSpace=T.NoColorSpace;
   ao.repeat.set(.72/(max-min),-.72/(near-far));
   ao.offset.set(-min/(max-min),near/(near-far));
   finish.aoMap=ao;finish.aoMapIntensity=1;
  }
  // A single two-sided plane per bay keeps the coloured band on the glass
  // both inside and outside. The upper area remains clear enough to see out.
  const tint=texture(32,256,(c,w,h)=>{
   const grad=c.createLinearGradient(0,0,0,h);
   for(const [t,value] of [[0,'rgba(15,40,74,.605)'],[.18,'rgba(17,42,89,.655)'],
    [.42,'rgba(26,33,101,.75)'],[.59,'rgba(26,22,85,.835)'],
    [.81,'rgba(33,21,88,.835)'],[1,'rgba(56,36,91,.845)']])grad.addColorStop(t,value);
   c.fillStyle=grad;c.fillRect(0,0,w,h);
  });
  const windowInset=.04,seatLine=1.773,roofLine=3.0245;
  const rebate=.019,glassBottom=1.788+rebate,glassTop=2.963-rebate;
  const windowY=(glassBottom+glassTop)/2,windowHeight=glassTop-glassBottom;
  const doorSeal=.032,entryEdge=BUS.entry.minX-doorSeal,cabStart=BUS.entry.maxX+doorSeal;
  const sideGlass=new T.MeshBasicMaterial({map:tint,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false,fog:false});
  sideGlass.forceSinglePass=true;owned.add(sideGlass);
  // Laminated glass picks up more of the ceiling at a grazing angle.
  sideGlass.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec4 coachPaneEye;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    coachPaneEye=vec4(mvPosition.xyz,dot(normalize(normalMatrix*normal),mvPosition.xyz));`);
   shader.fragmentShader='varying vec4 coachPaneEye;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float graze=1.-clamp(abs(coachPaneEye.w)/max(.001,length(coachPaneEye.xyz)),0.,1.);
    float coachFresnel=graze*graze;
    float skyBand=smoothstep(.53,.98,vMapUv.y);
    // The lower laminate reflects the bright opposite sill. Keep this
    // in the glazing only, so the pavement still moves behind it.
    float sillBand=1.-smoothstep(.17,.35,vMapUv.y);
    outgoingLight+=vec3(.003,.008,.024)*sillBand;
    outgoingLight+=vec3(.008,.049,.088)*coachFresnel*skyBand;
    // The lower part of the laminated pane reflects the opposite
    // window. Keep a through view at eye height and a dark rubber edge.
    float clear=smoothstep(.407,.64,vMapUv.y);
    float inner=smoothstep(.025,.093,vMapUv.y)*(1.-clear);
    vec3 glass=mix(vec3(.021,.015,.092),vec3(.117,.098,.238),inner);
    outgoingLight=mix(glass,outgoingLight+vec3(.0,.012,.031),clear);
    diffuseColor.a=mix(1.,.73,clear)*diffuseColor.a;
    diffuseColor.a+=.225*coachFresnel*(1.-diffuseColor.a);
    #include <opaque_fragment>`);
  };
  sideGlass.customProgramCacheKey=()=>'coach-glazing';
  const gasket=C('#20202c',.66),belt=C('#32313b',.61),skirt=C('#3d4950',.67);
  // The sill and roof coving are formed lengths with closed ends. Their
  // profiles are measured inwards from the glass, mirrored per side.
  function moulding(material,a,b,z,inward,section){
   const outline=new T.Shape(section.map(([d,h])=>new T.Vector2(d,h)));
   outline.closePath();
   const geo=new T.ExtrudeGeometry(outline,{depth:b-a,bevelEnabled:false});
   geo.rotateY(-inward*Math.PI*.5);
   return shape(geo,material,inward>0?b:a,0,z);
  }
  function skirtPanel(a,b,z,dir){
   if(b-a<.02)return;const outline=new T.Shape();outline.moveTo(a,1.22);outline.lineTo(b,1.22);outline.lineTo(b,.45);
   const arches=[...axles].reverse().filter(x=>x+.66>=a&&x-.66<=b);
   for(const x of arches){outline.lineTo(Math.min(b,x+.66),.45);for(let k=0;k<=20;k++){
    const angle=k*Math.PI/20,px=x+.66*Math.cos(angle);if(px<a||px>b)continue;outline.lineTo(px,.48+.68*Math.sin(angle));
   }}
   outline.lineTo(a,.45);outline.closePath();const geo=new T.ExtrudeGeometry(outline,{depth:.056,bevelEnabled:false});
   shape(geo,paint,0,0,z+(dir<0?-.066:.010));for(const x of arches){
    const arch=new T.TorusGeometry(.626,.044,6,26,Math.PI);shape(arch,skirt,x,.53,z+dir*.077);
   }
  }
  for(const z of [far+windowInset,near-windowInset]){const dir=z<-13?-1:1,segments=dir>0?[[min,entryEdge],[cabStart,nose.tip-.013]]:[[min,nose.tip-.013]];
   for(const [a,b]of segments){
    skirtPanel(a,b,z,dir);
    B(paint,(a+b)/2,1.481,z,b-a,.584,.13);
    // Deep lower belt and a fine stripe just below the window line.
    B(blackSeal,(a+b)/2,1.487,z+dir*.077,b-a,.133,.024);
    B(blackSeal,(a+b)/2,1.638,z+dir*.077,b-a,.039,.024);
    let start=a;for(const wheel of [...axles,b+.73]){
     const end=Math.min(b,wheel-.73);
     if(end>start)B(skirt,(start+end)/2,.53,z+dir*.078,end-start,.16,.024);
     start=Math.max(start,wheel+.73);
    }
    const end=Math.min(b,max);
    B(cream,(a+end)/2,1.2035,z-dir*.086,end-a,.937,.042);
    moulding(windowPost,a,end,z,-dir,[
     [.065,1.773],[.159,1.773],[.170,1.769],[.178,1.753],[.179,1.730],
     [.174,1.719],[.165,1.714],[.126,1.694],[.115,1.672],[.065,1.672]
    ]);
    for(let x=a+1.10;x<b-.50;x+=2.23){if(axles.some(wheel=>Math.abs(x-wheel)<.86))continue;B(amber,x,.81,z+dir*.071,.015,.56,.012);B(belt,x+.15,1.12,z+dir*.080,.16,.036,.018);}
   }
   // The broad bays end in inset tinted glass. The dark reveals sit on
   // the inside and a continuous painted header ties both decks together.
   const end=dir>0?entryEdge:BUS.entry.maxX;
   // One set of post faces drives both tracks. The short quarter light
   // has a wider post, and the port aft light starts after the lavatory.
   const bays=coachWindowBays(dir>0);
   const posts=bays.map(({from},i)=>{
    const small=dir>0&&i===bays.length-1;
    const width=small?.166:.119;
    const axis=i===0&&dir<0?BUS_RESTROOM.stalls[1].x-1.14:from+.045;
    return {left:Math.max(min,axis-width/2),right:axis+width/2,small};
   });
   const foot=glassBottom-rebate,head=glassTop+rebate,run=end-min;
   const blind=posts[0].left-min;
   if(blind>0){
    B(paint,min+blind/2,windowY,z,blind,head-foot,.135).name='coach-blind-bay';
    B(cream,min+(blind+.1585)/2,windowY,z-dir*.088,blind-.1585,head-foot,.041).name='coach-blind-liner';
   }
   posts.push({left:end-.076,right:end});
   for(const [i,{left,right,small}] of posts.entries()){
    const x=(left+right)/2,w=right-left;
    B(windowPost,x,windowY,z,w,head-foot,.147).name='coach-window-post';
    R(windowPost,x,windowY,z-dir*.0845,w-.008,windowHeight,.022,.009).name='coach-post-return';
    if(small)B(paint,x,windowY,z+dir*.084,.101,head-foot,.021).name='coach-quarter-trim';
    if(!posts[i+1])continue;
    const stop=posts[i+1].left,span=stop-right,centre=(stop+right)/2;
    for(const edge of [right+rebate/2,stop-rebate/2])
     B(gasket,edge,windowY,z,rebate,windowHeight,.10).name='coach-vertical-seal';
    for(const edge of [foot+rebate/2,head-rebate/2])
     B(gasket,centre,edge,z,span,rebate,.108).name='coach-horizontal-seal';
    const pane=sign(sideGlass,centre,windowY,z,span-rebate*2,windowHeight,dir>0?0:Math.PI);
    pane.name='coach-side-glass';
   }
   for(const [a,b] of [[seatLine,foot],[head,roofLine]]){
    B(windowPost,(min+end)/2,(a+b)/2,z,run,b-a,.15).name='coach-window-rail';
    B(belt,(min+end)/2,(a+b)/2,z+dir*.081,run,Math.min(.023,b-a),.012).name='coach-rail-bead';
   }
   // Fold the bodywork around the deck instead of closing its end
   // with coincident faces of floor finish, ceiling and yellow enamel.
   const underside=BUS_DECK_SLABS[0].minY;
   moulding(paint,min,max,z,-dir,[
    [-.0825,roofLine],[.0825,roofLine],[.0825,underside],[-windowInset,underside],
    [-windowInset,U],[.0825,U],[.0825,3.3355],[-.0825,3.3355]
   ]).name='coach-deck-fascia';
   B(windowPost,(min+.1585+end)/2,(head+roofLine)/2,z-dir*.1015,run-.1585,roofLine-head,.053).name='coach-inner-header';
   for(const wheelX of axles){
    const hub=new T.Group();hub.position.set(wheelX,.55,z);vehicle.add(hub);wheels.push(hub);
    rod(tire,[0,0,-dir*.18],[0,0,dir*.16],.60,hub,24);rod(night,[0,0,dir*.161],[0,0,dir*.172],.457,hub,24);rod(red,[0,0,dir*.173],[0,0,dir*.19],.38,hub,22);
    // Separate the sidewall, the pressed lip and the axle cap so the
    // red hub reads as a deep wheel even before the coach departs.
    shape(new T.TorusGeometry(.513,.078,8,28),tire,0,0,dir*.109,hub);
    shape(new T.TorusGeometry(.381,.022,6,24),red,0,0,dir*.186,hub);
    rod(blackSeal,[0,0,dir*.187],[0,0,dir*.206],.181,hub,18);
    rod(iron,[0,0,dir*.202],[0,0,dir*.227],.145,hub,18);
    shape(new T.TorusGeometry(.139,.012,6,18),iron,0,0,dir*.227,hub);
    for(let k=0;k<6;k++){const a=k*Math.PI/3,dx=.257*Math.sin(a),dy=.257*Math.cos(a);rod(night,[dx,dy,dir*.19],[dx,dy,dir*.207],.035,hub);}
    bakeStatic(hub);
   }
  }
  // One rear window above the aisle. The old full-height central pillar
  // hid the outside horizon behind the stairs.
  const rearHalf=2.039,rearWidth=2*rearHalf,rearPost=rearHalf+.076;
  const rearBase=1.816,rearTop=2.887,outer=(near-far)*.5-windowInset-.075;
  B(paint,min+.015,1.140,midZ,.09,1.20,2*outer);
  B(cream,min+.100,1.235,midZ,.08,1.010,2*outer);
  for(const side of [-1,1]){
   B(cream,min+.088,2.3695,midZ+side*(rearPost+outer)*.5,.141,1.259,outer-rearPost).name='coach-rear-return';
   B(blackSeal,min+.081,(rearTop+rearBase)/2,midZ+side*(rearHalf+.038),.151,rearTop-rearBase,.076).name='coach-rear-post';
  }
  B(cream,min+.085,2.981,midZ,.12,.036,2*rearPost);
  const returnZ=outer-.0075;
  profile(paint,[
   [min-.047,2.999],[min+.071,2.999],[min+.071,BUS_DECK_SLABS[0].minY],
   [min,BUS_DECK_SLABS[0].minY],[min,U],[min+.071,U],[min+.071,3.331],[min-.047,3.331]
  ],midZ-returnZ,2*returnZ).name='coach-rear-fascia';
  sign(sideGlass,min+.076,(rearTop+rearBase)/2,midZ,rearWidth,rearTop-rearBase,Math.PI/2).name='coach-rear-glass';
  for(const y of [rearBase-.038,rearTop+.038])B(blackSeal,min+.081,y,midZ,.15,.076,2*rearPost).name='coach-rear-seal';
  // Raked windscreen, raised scuttle, projecting bonnet and wraparound
  // bumper. The profile spans the full width including the curved shoulders.
  const {tip,glassBase:toe,glassTop:crest,sill,brow}=nose;
  const rake=Math.atan2(toe-crest,brow-sill);
  const screenBottom=1.8965,screenTop=2.934;
  const screenX=y=>toe+(crest-toe)*(y-sill)/(brow-sill);
  const glassHeight=(screenTop-screenBottom)/Math.cos(rake);
  const screenHalf=(near-far)/2-.039-.087;
  // Join the two extruded returns on one raked edge. Sharing the side
  // face as well would produce a sawtooth seam at shallow camera angles.
  const cabFoot=1.7935,cabHead=brow-.045;
  const cap=[[crest-.26,3.335],[max-.05,3.335],[max+.084,3.256],[max+.14,3.13],
   [toe+.232,sill+.06],[toe+.18,sill-.012],[screenX(cabFoot),cabFoot],[screenX(cabHead),cabHead],[crest-.033,brow-.01],[crest-.26,brow]];
  const hood=[[max-.37,1.54],[max-.37,1.884],[toe+.17,1.884],[tip-.083,1.764],[tip,1.677],[tip,1.04],[tip-.088,.55],[tip-.76,.43],[max-.37,.43]];
  profile(paint,hood,far+.062,near-far-.124);
  R(blackSeal,tip-.013,.543,midZ,.206,.21,4.97,.035);
  B(blackSeal,tip+.011,1.175,midZ,.038,.483,3.034);
  for(const y of [1.075,1.195,1.315])B(skirt,tip+.035,y,midZ,.035,.028,2.98);
  B(blackSeal,tip+.013,1.487,midZ,.037,.133,4.96);
  B(blackSeal,tip+.013,1.638,midZ,.037,.039,4.96);
  R(edge,tip+.064,.748,midZ,.031,.198,.73,.009);
  const midScreen=(screenBottom+screenTop)/2;
  const windshield=shape(new T.PlaneGeometry(2*screenHalf,glassHeight),sideGlass,screenX(midScreen),midScreen,midZ);
  windshield.name='coach-windscreen';
  windshield.rotation.set(0,Math.PI/2,rake,'ZYX');windshield.castShadow=false;
  B(windowPost,crest,2.995,midZ,.127,.122,2*screenHalf).name='coach-screen-head';
  B(windowPost,toe-.032,1.855,midZ,.13,.083,2*screenHalf).name='coach-screen-base';
  B(cream,crest-.205,3.053,midZ,.393,.111,4.948);
  profile(paint,[[crest-.036,3.013],[crest+.013,2.968],[max+.134,3.123],[max+.079,3.252],
   [max,3.322],[max-.06,3.327],[max-.06,3.157]],far+.122,near-far-.244);
  // There is a separate triangular side light to either side of the dash.
  for(const side of [-1,1]){
   const z=midZ+side*((near-far)/2-.039),outside=z+side*.095;
   profile(paint,cap,z-.087,.174);
   // The rake of the nose sets both ends of the side pane. Close each
   // corner with one black return from the screen to the fixed sash.
   const a=side>0?cabStart:BUS.entry.maxX,left=a+.113;
   const low=cabFoot,high=cabHead;
   const lower=screenX(low)-.139,upper=screenX(high)-.139;
   const pane=new T.BufferGeometry();
   pane.setAttribute('position',new T.Float32BufferAttribute([left,low,z,lower,low,z,upper,high,z,left,high,z],3));
   pane.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,(upper-left)/(lower-left),1,0,1],2));
   pane.setIndex([0,1,2,0,2,3]);pane.computeVertexNormals();
   const glassPane=shape(pane,sideGlass,0,0,0);glassPane.castShadow=false;glassPane.name='coach-cab-glass';
   profile(blackSeal,[[lower,low],[screenX(low),low],[screenX(high),high],[upper,high]],z-.087,.174).name='coach-cab-return';
   B(windowPost,(a+left)/2,(low+high)/2,z,left-a,high-low,.144).name='coach-cab-post';
   B(windowPost,(a+lower)/2,(seatLine+low)/2,z,lower-a,low-seatLine,.152).name='coach-cab-base';
   B(windowPost,(a+upper)/2,(high+roofLine)/2,z,upper-a,roofLine-high,.15).name='coach-cab-head';
   B(blackSeal,tip-.007,1.487,z,.069,.133,.161);
   B(blackSeal,tip-.007,1.638,z,.069,.039,.161);
   R(blackSeal,tip-.021,1.178,midZ+side*1.94,.095,.34,.679,.023);
   R(lit,tip+.024,1.191,midZ+side*1.94,.064,.236,.55,.014);
   R(lit,11.582,1.562,outside,.216,.189,.039,.009);
   B(red,min-.055,1.27,z-side*.2,.055,.29,.21);B(lit,min-.057,.98,z-side*.2,.055,.12,.21);
   const mirror=[crest+.67,2.958,outside+side*.336];
   R(blackSeal,crest-.10,2.99,outside,.145,.232,.091,.012);
   rod(blackSeal,[crest-.10,3.026,outside],mirror,.022);
   rod(blackSeal,mirror,[mirror[0]+.12,2.635,mirror[2]],.021);
   R(blackSeal,mirror[0]+.078,2.72,mirror[2],.133,.288,.191,.027);
   R(iron,mirror[0]+.012,2.72,mirror[2],.019,.254,.157,.004);
  }
  for(const v of BUS_DECK_SLABS){
   const x=(v.minX+v.maxX)/2,z=(v.minZ+v.maxZ)/2,w=v.maxX-v.minX,d=v.maxZ-v.minZ;
   // The thick slab shades the cabin. The 12 mm finish only receives
   // shadows, so its underside cannot stripe the surface at a low sun angle.
   B(cream,x,(v.minY+v.maxY-.012)/2,z,w,v.maxY-v.minY-.012,d);
   tiledSlab(deck,x,U-.006,z,w,.012,d,.72).castShadow=false;
  }
  const linerPrint=texture(512,256,(c,w,h)=>{
   const arch=c.createLinearGradient(0,0,0,h);
   for(const [stop,color] of [[0,'#bdb5aa'],[.115,'#eae3d9'],[.145,'#fffdf7'],[.20,'#efeadf'],[.80,'#efeadf'],[.855,'#fffdf7'],[.885,'#eae3d9'],[1,'#bdb5aa']])arch.addColorStop(stop,color);
   c.fillStyle=arch;c.fillRect(0,0,w,h);
   for(const y of [h*.145,h*.855]){
    c.fillStyle='#d3cbbd';c.fillRect(0,y-1,w,1.5);c.fillStyle='#fff9ef';c.fillRect(0,y+1,w,3);
   }

  });
  linerPrint.wrapS=T.RepeatWrapping;
  const liner=C('#eae8de',.91,{map:linerPrint});
  const cove=C('#626465',.76),returnLip=C('#f7f1e6',.64,{emissive:'#fff3df',emissiveIntensity:.13});
  const seam=C('#b5ad9e',.75),hatch=C('#cabfb0',.86);
  for(const slab of BUS_DECK_SLABS){
   const x=(slab.minX+slab.maxX)*.5,z=(slab.minZ+slab.maxZ)*.5,w=slab.maxX-slab.minX,d=slab.maxZ-slab.minZ,ceiling=slab.minY-.008;
   // The narrow bridges outside each stair are only 23–24 cm across.
   // A full 36 cm ceiling cove would project into both open flights.
   if(d<.36){
    const base=roofLine;
    B(cream,x,(base+slab.minY)/2,z,w,slab.minY-base,d);
    continue;
   }
   const skin=new T.PlaneGeometry(w,d).rotateX(Math.PI*.5),pos=skin.attributes.position,uv=skin.attributes.uv;
   for(let i=0;i<pos.count;i++)uv.setXY(i,(x+pos.getX(i)-min)/2.2,(z+pos.getZ(i)-far)/(near-far));
   shape(skin,liner,x,ceiling,z).castShadow=false;
   // The small covers run beside the ceiling folds. Keep the centre
   // of the roof clear, and clip each run at the actual stair cutout.
   for(const bayX of [-3.55,.85,5.25,9.65])for(const bayZ of [midZ-1.46,midZ+1.46]){
    if(bayX-.15<slab.minX||bayX+.15>slab.maxX||bayZ-.17<slab.minZ||bayZ+.17>slab.maxZ)continue;
    B(seam,bayX,ceiling-.015,bayZ,.281,.036,.321);
    B(hatch,bayX,ceiling-.035,bayZ,.273,.009,.311);
   }
   // Valances compress the edges of the cabin, leaving the full headroom
   // over the aisle. They stop at the actual openings of both staircases.
   for(const sideZ of [far+.18,near-.18])if(sideZ>slab.minZ&&sideZ<slab.maxZ){
    const inward=sideZ<midZ?1:-1;
    // A shallow sloping cove hides the deck beam behind the window
    // rubber. Only the edge facing the aisle catches the sky.
    const wallZ=sideZ-inward*.18;
    // Stop each strip at the inner face of the rear bulkhead and
    // at the raked windscreen header on the opposite end.
    const trimStart=Math.max(slab.minX,min+.071),trimEnd=Math.min(slab.maxX,crest-.045),run=trimEnd-trimStart;
    if(run<=0)continue;
    const centre=trimStart+run*.5;
    moulding(cove,trimStart,trimEnd,wallZ,inward,[
     [.121,.008],[.116,-.122],[.182,-.153],[.228,-.149],[.267,-.137],
     [.301,-.119],[.336,-.088],[.373,-.055],[.413,-.032],[.462,-.017],
     [.535,.004]
    ].map(([d,t])=>[d,ceiling+t]));
    B(gasket,centre,ceiling-.16,wallZ+inward*.169,run,.022,.1);
    B(returnLip,centre,ceiling-.022,wallZ+inward*.468,run,.010,.025);
   }
  }
  const railFoot=new T.CylinderGeometry(.036,.061,.033,10);
  function bentRail(a,b,z,parent=fixed){
   const r=.096,y=U+.822,path=new T.CurvePath(),V=(x,h)=>new T.Vector3(x,h,z);
   path.add(new T.LineCurve3(V(a,U+.40),V(a,y-r)));path.add(new T.QuadraticBezierCurve3(V(a,y-r),V(a,y),V(a+r,y)));
   path.add(new T.LineCurve3(V(a+r,y),V(b-r,y)));path.add(new T.QuadraticBezierCurve3(V(b-r,y),V(b,y),V(b,y-r)));
   path.add(new T.LineCurve3(V(b,y-r),V(b,U+.40)));
   // Sample the bends independently. Equal-length samples over a long
   // straight run used to turn the corners into a single diagonal facet.
   const segment=(t,method)=>{
    const u=t*5,i=Math.min(4,Math.floor(u));
    return path.curves[i][method](u-i);
   };
   path.getPointAt=t=>segment(t,'getPoint');
   path.getTangentAt=t=>segment(t,'getTangent');
   shape(new T.TubeGeometry(path,20,.035,10,false),red,0,0,0,parent);
   // Swaged feet bridge the tube and the lip of the yellow body panel.
   const lipHeight=parent===coachShell?.4565:.4325;
   for(const x of [a,b])shape(railFoot,red,x,U+lipHeight+.014,z,parent);
  }
  const endClearance=.28,railGap=.154,railPitch=(max-min-2*endClearance+railGap)/10;
  for(const z of [far+.13,near-.13]){for(let i=0;i<10;i++){const x=min+endClearance+i*railPitch;bentRail(x,x+railPitch-railGap,z);}
   // Wrap the yellow shoulder round the upper end rail, following
   // the angle of the windscreen instead of ending it in a square step.
   const runEnd=max-.24;
   B(paint,(min+runEnd)/2,U+.209,z,runEnd-min-.08,.447,.149);
   B(paint,(min+runEnd)/2,U+.439,z,runEnd-min-.10,.035,.157);
   profile(paint,[[runEnd-.064,U+.005],[runEnd-.064,U+.455],[max-.16,U+.455],
    [max-.083,U+.434],[max-.034,U+.38],[max-.003,U+.294],[max-.003,U+.005]],z-.076,.152);
   B(skirt,(min+max)/2,U+.033,z+Math.sign(midZ-z)*.082,max-min-.30,.066,.023);}
  for(const x of [min+.15,max-.16]){
   B(paint,x,U+.209,midZ,.156,.447,near-far-.13);
   B(skirt,x-Math.sign(x)*.082,U+.033,midZ,.023,.066,near-far-.402);
   const turn=new T.Group();turn.position.set(x,0,midZ);turn.rotation.y=Math.PI/2;
   fixed.add(turn);
   const reach=(near-far)/2-endClearance;
   bentRail(-reach,-railGap/2,0,turn);bentRail(railGap/2,reach,0,turn);
  }
  // One closed stepped flight. Sloping solid cheeks keep the diagonal
  // legible from both ends of the aisle. The movement ramp is shared.
  // Limit local contact to the lip and the stringers. The wide face
  // receives oblique sunlight through the opening and the side window.
  const stepContact=texture(192,48,(c,w,h)=>{
   const across=c.createLinearGradient(0,0,w,0);
   for(const [u,col] of [[0,'#8596a5'],[.064,'#edefef'],[.16,'#fff'],[.87,'#fff'],[.95,'#edefef'],[1,'#8898a5']])across.addColorStop(u,col);
   c.fillStyle=across;c.fillRect(0,0,w,h);
   const edge=c.createLinearGradient(0,0,0,h);
   for(const [v,alpha] of [[0,.42],[.065,.07],[.17,0],[.60,0],[.84,.115],[.96,.285],[1,.51]])edge.addColorStop(v,'rgba(21,36,52,'+alpha+')');
   c.fillStyle=edge;c.fillRect(0,0,w,h);
  });
  const stepRubber=C('#554f44',.68),stepNose=C('#ffdc66',.42,{metalness:.07});
  const riser=C('#889ba5',.76,{map:stepContact});
  // The two flights face opposite directions. The rear one sits in
  // permanent shade below the landing, the front faces the bright cab.
  const rearRiser=C('#53697a',.81,{map:stepContact});
  const sillRubber=C('#413a32',.61);
  const stepWall=C('#ded8d2',.81),stepFoot=C('#1c305e',.75);
  for(const S of BUS.flights){
   const bottom=S.rise>0?S.minX:S.maxX,run=(S.maxX-S.minX)*S.rise,z=(S.minZ+S.maxZ)/2;
   const count=S.treads,tread=Math.abs(run)/count,rise=(U-L)/count,span=S.maxZ-S.minZ;
   // Fit the side plates inside the deck cut instead of straddling it.
   const cheek=.0385,inside=span-2*cheek;
   for(let i=0;i<count;i++){
    const x=bottom+run*(i+.5)/count,h=L+(i+1)*rise;
    const width=i?inside:span;
    B(S.rise>0?riser:rearRiser,x,h-rise*.5-.014,z,tread,rise-.028,width).name='coach-step-riser';
    B(stepRubber,x,h-.014,z,tread,.028,width).name='coach-step-tread';
    // Bullnose, light catching bevel and a narrow inlay on the tread.
    const edge=x-S.rise*tread*.5;
    B(sillRubber,edge-S.rise*.008,h-.024,z,.016,.036,width);
    profile(sillRubber,[[edge,h-.006],[edge,h],[edge-S.rise*.011,h],[edge-S.rise*.016,h-.006]],
     z-width/2,width);
    B(stepNose,edge+S.rise*.03,h+.0015,z,.044,.003,width-.03);
   }
   // The upper stringer carries the whole run clear of the floor.
   const at=t=>bottom+run*t,lip=1/count,cap=L+rise*2;
   // The soffit follows the lower corners of the risers all the
   // way up. Its end is a full rise below the top tread.
   const heel=lip*3,join=cap,end=U-rise;
   profile(stepWall,[[at(heel),join],[at(1),end],
     [at(1),end-rise*.32],[at(heel),join-rise*.32]],S.minZ+cheek,inside).name='coach-stair-soffit';
   for(const side of [-1,1]){
    const edge=z+side*(span-cheek)/2;
    // The first tread is exposed. A low plinth under the flight carries
    // the sloping stringer, which terminates flush with the deck cut-out.
    // The dark base ends below the third tread. The upper run has a
    // sloping underside, visible past the front seat divider (03:20).
    profile(stepFoot,[[at(lip),L],[at(lip),cap],[at(heel),join],[at(heel),L]],edge-cheek/2,cheek);
    profile(stepWall,[[at(lip),cap],[at(lip),cap+rise*.55],
      [at(1-1.55*lip),U],[at(1),U],[at(1),end-rise*.32],[at(heel),join-rise*.32],[at(heel),join]],edge-cheek/2,cheek).name='coach-stair-stringer';
   }
  }
  // Passenger access is a single flight fitted between solid side plates.
  // Derive the rise and run from the same entry span as busFloorHeight.
  const entry=BUS.entry,entryRun=entry.maxZ-near,entryWidth=entry.maxX-entry.minX;
  const threshold=(entry.minX+entry.maxX)/2,steps=4;
  for(let i=0;i<steps;i++){
   const z=entry.maxZ-(i+.5)*entryRun/steps,h=L*(i+1)/steps;
   const edge=z+entryRun/(2*steps);
   B(skirt,threshold,(h-.032)*.5,z,entryWidth-.064,h-.032,entryRun/steps);
   B(stepRubber,threshold,h-.016,z-.0045,entryWidth-.06,.032,entryRun/steps-.009);
   B(sillRubber,threshold,h-.016,edge,entryWidth-.06,.032,.018);
   B(stepNose,threshold,h+.0025,edge-.026,entryWidth-.06,.005,.026);
  }
  const trimPlate=C('#d6d4c8',.54,{metalness:.13});
  for(const x of [entry.minX,entry.maxX]){
   const cheek=new T.Shape();
   cheek.moveTo(0,0);cheek.lineTo(0,L/steps+.028);
   cheek.lineTo(entryRun,L+.075);cheek.lineTo(entryRun,0);cheek.closePath();
   const sidePlate=shape(new T.ExtrudeGeometry(cheek,{depth:.06,bevelEnabled:false}),trimPlate,x-.03,0,entry.maxZ);
   sidePlate.rotation.y=Math.PI/2;
   const outside=x===entry.minX?-1:1;
   // The rubber return seats on the deck. Below deck the entry
   // stair has its own continuous cheek, inset from the kerb.
   B(blackSeal,x+outside*doorSeal/2,(L+2.885)/2,near,doorSeal,2.885-L,.13).name='coach-boarding-jamb';
  }
  // Return the rubber across the inside of the painted door head.
  B(blackSeal,threshold,(2.885+roofLine)/2,near-.032,entryWidth+2*doorSeal,roofLine-2.885,.196).name='coach-boarding-head';
  for(const side of [-1,1]){
   const jamb=new T.Group(),knuckle=new T.Group(),half=entryWidth/4;
   jamb.position.set(threshold+side*entryWidth/2,L-.35,near+.015);knuckle.position.x=-side*half;jamb.add(knuckle);vehicle.add(jamb);
   for(const hinge of [jamb,knuckle]){
    const leaf=new T.Group(),x=-side*half*.5;hinge.add(leaf);
    const paneWidth=half-.080;
    B(paint,x,.26575,0,paneWidth,.3985,.067,leaf);
    B(blackSeal,x,.043,0,half,.047,.074,leaf);
    for(const dx of [-1,1])B(gasket,x+dx*(half*.5-.020),1.27575,0,.040,2.4185,.077,leaf).name='coach-door-stile';
    for(const y of [.49,1.0,2.51])B(gasket,x,y,0,y>2?half:paneWidth,.050,.079,leaf).name='coach-door-rail';
    for(const [a,b] of [[1.025,2.485],[.515,.975]])
     sign(sideGlass,x,(a+b)/2,0,paneWidth,b-a,0,leaf).name='coach-door-glass';
    bakeStatic(leaf);
   }
   leaves.push({o:jamb,knuckle,side});
  }
  // Keep the driver's compartment as a separate assembly inside the coach.
  // Its door remains a movable module while the surrounding shell stays fixed.
  const cockpit=new T.Group();cockpit.name='coach-driver-cockpit-assembly';coach.add(cockpit);
  const pads=seatPads(COACH_CUSHION['bus-seat']),ivory=C('#e9b988',.64);
  const padFabric={base:cushionTop,back:felt,head:felt,lip:ivory,piping:ivory,shoulder:ivory};
  // The deck chairs lose sky visibility toward the underside of the
  // table. Keep the curved back more reflective than the shaded seat.
  oak.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 deckChair;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    deckChair=cameraPosition+mvPosition.xyz*mat3(viewMatrix);`);
   shader.fragmentShader='varying vec3 deckChair;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 wall=abs(deckChair.xz-vec2(${BUS.table.x},${BUS.table.z}));
    float gap=max(wall.x,wall.y)-${(BUS.table.size*.5).toFixed(3)};
    float seatFace=smoothstep(.65,.95,(normal*mat3(viewMatrix)).y);
    float covered=seatFace*(1.-smoothstep(.17,.39,gap));
    vec3 chairLight=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse;
    outgoingLight*=mix(vec3(1.01,.84,.31),vec3(1.54,1.47,.65),seatFace);
    outgoingLight*=mix(vec3(1.),vec3(.74,.64,.56),covered);
    float angle=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    outgoingLight+=vec3(.11,.088,.067)*chairLight.r*angle*angle;
    #include <opaque_fragment>`);
  };
  oak.customProgramCacheKey=()=>'coach-chair-shellac327';
  const tableChair=makeSchoolChair(oak,C('#d0d5d2',.36,{metalness:.24}),night);
  tableChair.traverse(o=>{
   if(!o.isMesh)return;
   o.castShadow=o.receiveShadow=true;
   owned.add(o.geometry);
  });
  bakeStatic(tableChair);
  const partition=BUS.cab,stairEdge=BUS.flights[0].maxZ;
  const {doorX,half,z:wallZ}=partition;
  // Terminate the cab at the underside of the deck, including the glazed
  // transom. A full deck-to-deck jamb would be visible through the floor.
  const partitionH=BUS_DECK_SLABS[0].minY-L+.009;
  B(cream,partition.minX,L+partitionH/2,(stairEdge+wallZ)/2,.11,partitionH,wallZ-stairEdge,cockpit);
  for(const [a,b] of [[partition.minX,doorX-half],[doorX+half,partition.maxX]]){
   B(cream,(a+b)/2,L+partitionH/2,wallZ,b-a,partitionH,.11,cockpit);
  }
  // The front of the cabin reads as one light bulkhead. Keep the small
  // glazed panel, the dark header and the recess within the sliding leaf.
  const enamel=C('#f5f7f4',.48),trim=C('#a2b4b9',.38,{metalness:.32}),navy=C('#14396f',.56);
  for(const edge of [doorX-half,doorX+half])B(trim,edge,L+partitionH/2,wallZ,.037,partitionH,.133,cockpit);
  driverGate=new T.Group();driverGate.name='coach-driver-partition-door';
  driverGate.position.set(doorX,L,wallZ-.148);driverGate.rotation.y=Math.PI/2;vehicle.add(driverGate);
  const leafHeight=2.14;
  // Keep the pocket in the leaf open on both sides. A solid white panel
  // behind the glass would hide the interior regardless of pane opacity.
  const leafWidth=2*half+.072,openingSize=.746,sillY=1.518-openingSize/2,headY=1.518+openingSize/2;
  B(enamel,0,sillY/2,0,.108,sillY,leafWidth,driverGate);
  B(enamel,0,(headY+leafHeight)/2,0,.108,leafHeight-headY,leafWidth,driverGate);
  for(const side of [-1,1])B(enamel,0,1.518,side*(leafWidth+openingSize)/4,.108,openingSize,(leafWidth-openingSize)/2,driverGate);
  sign(sideGlass,0,1.518,0,openingSize,openingSize,Math.PI/2,driverGate);
  const legend=texture(768,216,(c,w,h)=>{
   c.fillStyle='#132849';c.textAlign='center';
   c.font='bold 109px "PingFang SC","Microsoft YaHei",sans-serif';c.fillText('驾驶室',w*.57,109);
   c.font='58px "PingFang SC","Microsoft YaHei",sans-serif';c.fillText('非工作人员勿入',w*.5,193);
   c.strokeStyle='#132849';c.lineWidth=9;c.beginPath();c.arc(181,69,43,0,2*Math.PI);c.stroke();
   c.beginPath();c.moveTo(141,58);c.lineTo(181,76);c.lineTo(221,58);c.moveTo(181,76);c.lineTo(181,111);c.stroke();
  });
  const ink=C('#f8fcff',.89,{transparent:true,map:legend,depthWrite:false});
  for(const side of [-1,1]){
   B(navy,side*.056,leafHeight-.122,0,.012,.199,2*half,driverGate);
   for(const edge of [-1,1]){
    B(trim,side*.066,1.518+edge*.388,0,.025,.031,.807,driverGate);
    B(trim,side*.066,1.518,edge*.388,.025,.745,.031,driverGate);
    B(iron,side*.069,1.518+edge*.371,0,.011,.007,.738,driverGate).rotation.z=side*edge*.65;
   }
   sign(ink,side*.059,.996,0,.938,.243,side*Math.PI/2,driverGate);
   for(const z of [-.529,.529]){
    B(trim,side*.06,.949,z,.014,.196,.073,driverGate);
    B(skirt,side*.068,.949,z,.006,.168,.051,driverGate);
    B(iron,side*.075,.949,z+Math.sign(z)*.017,.014,.153,.012,driverGate);
   }
  }
  // From the passenger stair (00:56, 05:20) a recessed louvre fills the
  // lower panel. It slides behind the blackboard with the door.
  B(navy,-.057,.379,0,.012,.736,2*half,driverGate);
  B(trim,-.065,.392,0,.018,.60,.941,driverGate);
  B(blackSeal,-.076,.392,0,.012,.55,.882,driverGate);
  for(let i=0;i<10;i++){
   const y=.148+i*.054;
   B(skirt,-.087,y,0,.032,.012,.872,driverGate).rotation.z=.55;
   B(trim,-.101,y-.008,0,.006,.006,.87,driverGate);
  }
  B(trim,doorX,L+leafHeight+.024,wallZ,2*half,.066,.14,cockpit);
  const transomBase=leafHeight+.054;
  sign(sideGlass,doorX,L+(partitionH+transomBase)/2,wallZ,2*half,partitionH-transomBase,0,cockpit);
  bakeStatic(driverGate);
  // Reuse the same shaped upholstery and piping as passenger seats, then add
  // a proper pedestal and arm supports instead of assembling the seat from boxes.
  const helm=BUS.driverSeat;
  const driverSeat=new T.Group();driverSeat.name='driver-seat-module';driverSeat.position.set(helm.x,L,helm.z);driverSeat.rotation.y=Math.PI/2;cockpit.add(driverSeat);
  const driverPads=seatPads({top:.55,width:helm.width,depth:helm.depth,centerZ:0});
  for(const [part,geo]of Object.entries(driverPads))shape(geo,padFabric[part],0,0,0,driverSeat);
  R(night,0,.078,0,.46,.075,.43,.04,driverSeat);
  shape(new T.CylinderGeometry(.055,.086,.29,14),iron,0,.265,0,driverSeat);
  for(const side of [-1,1]){
   B(iron,side*.17,.115,0,.045,.035,.38,driverSeat);
   R(night,side*helm.arm,.655,-.005,helm.armWidth,.065,.43,.025,driverSeat);
   B(iron,side*helm.arm,.525,-.175,.035,.215,.045,driverSeat);
  }
  // Layered fascia, framed gauges and reachable controls make the front cabin
  // read as one assembled station instead of unrelated primitive props.
  const dash=C('#39484c',.66),controls=new T.Group();controls.name='driver-instrument-and-controls';cockpit.add(controls);
  const dz=helm.z;
  R(dash,12.97,L+.84,midZ,.64,.35,near-far-.44,.09,controls);
  R(gasket,12.80,L+1.08,dz,.43,.22,1.16,.055,controls);
  const instruments=texture(512,160,(c,w,h)=>{
   c.fillStyle='#263135';c.fillRect(0,0,w,h);
   for(const [cx,ratio] of [[101,.38],[250,.55],[409,.27]]){
    const cy=83,r=65;c.strokeStyle='#b4c1bd';c.lineWidth=3;c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.stroke();
    for(let i=0;i<=12;i++){const a=2.35+i*4.7/12;c.lineWidth=i%3?2:4;c.beginPath();c.moveTo(cx+Math.cos(a)*57,cy+Math.sin(a)*57);c.lineTo(cx+Math.cos(a)*(i%3?51:47),cy+Math.sin(a)*(i%3?51:47));c.stroke();}
    const a=2.35+4.7*ratio;c.strokeStyle='#f88d57';c.lineWidth=4;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a)*43,cy+Math.sin(a)*43);c.stroke();
   }
  });
  for(const side of [-1,1]){
   B(night,12.568,L+1.10,dz+side*.555,.035,.315,.038,controls);
   B(iron,12.568,L+1.10,dz+side*.526,.038,.255,.018,controls);
  }
  B(night,12.568,L+1.267,dz,.035,.035,1.13,controls);B(night,12.568,L+.933,dz,.035,.035,1.13,controls);
  sign(C('#fff',.58,{map:instruments}),12.576,L+1.10,dz,1.01,.209,-Math.PI/2,controls);
  for(const ventZ of [dz-.89,dz+.89]){
   R(night,12.63,L+1.10,ventZ,.12,.18,.32,.025,controls);
   for(let i=0;i<3;i++)B(iron,12.565,L+1.045+i*.052,ventZ,.025,.012,.24,controls);
  }
  const wheelGroup=new T.Group();wheelGroup.name='steering-wheel-module';wheelGroup.position.set(12.46,L+1.04,dz);wheelGroup.rotation.z=-.55;controls.add(wheelGroup);
  const rim=shape(new T.TorusGeometry(.237,.025,8,32),night,0,0,0,wheelGroup);rim.rotation.y=Math.PI/2;
  rod(skirt,[.23,0,0],[0,0,0],.041,wheelGroup);
  for(const a of [-1.57,.48,2.66])rod(night,[0,0,0],[0,.23*Math.sin(a),.23*Math.cos(a)],.020,wheelGroup);
  R(night,-.016,0,0,.072,.111,.136,.025,wheelGroup);
  for(const [i,z] of [-14.96,-14.65].entries())B(skirt,12.64,L+.16,z,.11,.05,i?.12:.16,controls,[0,0,-.33]);
  for(let i=0;i<5;i++)R(i===4?red:night,12.84,L+1.032,-13.72+i*.094,.11,.033,.068,.012,controls);
  const glassX=y=>toe+.023-(y-sill)*Math.tan(rake);
  for(const z of [-14.15,-12.21]){
   rod(gasket,[glassX(1.88),1.88,z],[glassX(2.32),2.32,z-.48],.016,controls);
   rod(night,[glassX(2.18),2.18,z-.67],[glassX(2.56),2.56,z-.36],.023,controls);
  }
  R(night,12.59,L+.18,dz+.57,.20,.15,.23,.035,controls);
  rod(iron,[12.59,L+.245,dz+.57],[12.52,L+.50,dz+.57],.024,controls,10);
  R(night,12.52,L+.535,dz+.57,.083,.075,.085,.03,controls);
  R(night,12.79,L+.04,dz,.46,.045,.59,.018,controls);
  for(const pedalZ of [dz-.19,dz+.19])R(iron,12.78,L+.13,pedalZ,.18,.045,.105,.018,controls,[0,0,-.18]);
  const boardFace=C('#285647',.94),board=BUS.board;
  B(iron,board.x,L+1.36,board.faceZ-.045,2.09,1.09,.07,cockpit);
  sign(boardFace,board.x,L+1.36,board.faceZ-.004,2.04,1.01);
  if(boardInk)sign(boardInk,board.x,L+1.36,board.faceZ,2.01,.99);
  const cabinetFace=C('#536968',.69),cabinetFrame=C('#51524d',.56);
  // Recessed panel in the transverse partitions. The reflected return
  // and contact strip are part of the finish, not coplanar trim meshes.
  cabinetFace.map=texture(1024,256,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   for(const [u,color] of [[0,'#c8d6d7'],[.24,'#fff'],[1,'#c6d7d8']])g.addColorStop(u,color);
   c.fillStyle=g;c.fillRect(0,0,w,h);
   for(const [inset,width,color] of [[0,5,'#3b373a'],[4,4,'#dcd8ce'],[7,3,'#55565b'],[10,1,'#b5c5c6']]){
    c.strokeStyle=color;c.lineWidth=width;c.strokeRect(inset,inset,w-inset*2,h-inset*2);
   }
  });
  const coachHardware=C('#39383b',.47,{metalness:.23});
  const lockerBack=C('#604332',.89,{map:laminate});
  // Suspend the radio by its fixed rear plate, leaving room for the cone
  // and cabinet to pulse beneath the window header.
  const radio=BUS.speaker,drop=glassTop+rebate-radio.y;
  B(windowPost,radio.x,radio.y+drop/2,far+windowInset+.1035,.115,drop,.057,coachShell).name='coach-speaker-mount';
  // Side-window skylight reaches the upper seat backs before it reaches the
  // footwell. Height and cross-coach distance are stable while the bus travels.
  const paneFilter={value:tint},paneDensity={get value(){return sideGlass.visible?sideGlass.opacity:0;}};
  for(const material of [felt,cushionTop,ivory,cab,doorLaminate,cream,stepWall,cabinetFace,cabinetFrame,floor,deck,liner,riser,rearRiser]){
   const ground=material===floor||material===deck;
   material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vCoachPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
     vec4 seatPoint=vec4(transformed,1.0);
     #ifdef USE_INSTANCING
      seatPoint=instanceMatrix*seatPoint;
     #endif
     vCoachPoint=(modelMatrix*seatPoint).xyz;`);
    shader.uniforms.coachPane=paneFilter;
    shader.uniforms.coachPaneDensity=paneDensity;
    shader.fragmentShader='varying vec3 vCoachPoint; uniform sampler2D coachPane; uniform float coachPaneDensity;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
     float height=vCoachPoint.y-${L.toFixed(3)};
     float across=abs(vCoachPoint.z-(${midZ.toFixed(3)}));
     #if NUM_DIR_LIGHTS > 0
      // Follow the shadow-casting sun back to the actual tinted bay.
      // Rays up through the open stairwell miss the glazing entirely.
      vec3 toSun=directionalLights[0].direction*mat3(viewMatrix);
      float toSide=(${(far+windowInset).toFixed(3)}-vCoachPoint.z)/min(-.001,toSun.z);
      vec2 hit=vCoachPoint.xy+toSun.xy*toSide;
      float paneV=.5+(hit.y-${windowY})/${windowHeight};
      if(toSun.z<0. && toSide>0. && hit.x>${min.toFixed(3)} && hit.x<${BUS.entry.maxX.toFixed(3)} && paneV>0. && paneV<1.){
       vec4 pane=textureLod(coachPane,vec2(.5,paneV),0.);
       vec3 transmission=vec3(1.)-coachPaneDensity*pane.a*(vec3(.53)-.48*pane.rgb);
       reflectedLight.directDiffuse*=transmission;
       reflectedLight.directSpecular*=transmission;
      }
     #endif
     ${ground?`
     // The rubber receives the actual moving shadow map. Retain the
     // narrow contact footprint even where the sun reaches under a seat.
     #ifdef USE_AOMAP
      reflectedLight.directDiffuse*=mix(1.,ambientOcclusion,.63);
      reflectedLight.directSpecular*=mix(1.,ambientOcclusion,.38);
     #endif
     float aisle=1.-smoothstep(.42,2.47,across);
     if(height<1.){
      reflectedLight.indirectDiffuse*=mix(vec3(.847,.829,.813),vec3(1.063,1.012,.949),aisle);
      // Let the window highlights taper off before the sun
      // desaturates the rubber. Preserve the dark mounting points.
      reflectedLight.directDiffuse*=vec3(.768,.735,.668);
      #ifdef USE_AOMAP
       // The floor AO already masks the sky. Return a little light
       // from the pale sidewall under the pan, away from the steel foot.
       float footwell=smoothstep(.01,.19,ambientOcclusion)*(1.-smoothstep(.23,.78,ambientOcclusion));
       reflectedLight.indirectDiffuse*=1.+footwell*vec3(.40,.34,.32);
      #endif
      // The rubber picks up a broad reflection of the end windows when
      // looking down the aisle. Keep the contact shadow underneath the seats.
      vec3 eye=normalize(vCoachPoint-cameraPosition);
      vec3 reflected=reflect(eye,normal*mat3(viewMatrix));
      vec3 aperture=vec3(reflected.x<0. ? ${(min+.076).toFixed(3)} : ${crest.toFixed(3)},2.354,${midZ.toFixed(3)});
      float through=smoothstep(.70,.954,dot(reflected,normalize(aperture-vCoachPoint)));
      float edge=1.-smoothstep(.24,.86,abs(eye.y));
      reflectedLight.indirectSpecular+=reflectedLight.indirectDiffuse*vec3(.251,.252,.236)*through*edge*aisle;
     }else{
      // Yellow side panels warm the shaded rubber along the rail.
      float railReturn=smoothstep(1.47,2.48,across);
      reflectedLight.indirectDiffuse*=vec3(.291,.315,.361)+vec3(.156,.137,.112)*railReturn;
      reflectedLight.directDiffuse*=vec3(.425,.463,.483)*(1.-.24*railReturn);
      // An overcast sky reflection spreads across the deck at grazing angles.
      float graze=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
      reflectedLight.indirectSpecular+=reflectedLight.indirectDiffuse*graze*vec3(.36,.48,.59);
     }
     `:material===liner?`
     // Warm light returned by the aisle reaches the bowed center,
     // with cooler daylight at the rim and occlusion behind the coves.
     float rim=smoothstep(.32,2.21,across);
     float lining=smoothstep(1.20,1.72,across)*(1.-smoothstep(1.72,2.12,across));
     reflectedLight.indirectDiffuse*=mix(vec3(.826,.929,1.146),vec3(.612,.746,.891),rim)
      +vec3(.09,.11,.17)*lining;
     reflectedLight.indirectDiffuse*=1.-.27*smoothstep(1.75,2.12,across);
     `:material===riser||material===rearRiser?`
     // The open side of each flight admits more sky than the edge
     // below the stringer. Keep the bright part responsive to the sun.
     float broad=1.;
     #ifdef USE_MAP
      broad=smoothstep(.0,.30,min(vMapUv.x,1.-vMapUv.x));
     #endif
     reflectedLight.indirectDiffuse*=vec3(.91,.963,.996)*mix(.39,1.21,broad);
     reflectedLight.directDiffuse*=5.3;
     `:`
     if(height<${(U-L).toFixed(3)} && across<2.60){
      float windowBand=smoothstep(.04,1.24,height);
      float windowEdge=smoothstep(.08,2.22,across);
      float ceiling=1.0-.28*smoothstep(1.96,2.45,height);
      float seatBay=1.-smoothstep(2.9,4.9,abs(vCoachPoint.x-1.48));
      float occlusion=1.-.33*seatBay*windowEdge*(1.-windowBand);
      vec3 skylight=mix(vec3(.648,.682,.72),vec3(1.165,1.139,1.113),windowBand*(.81+.19*windowEdge));
      // Warm return off the seat squabs and the sunlit aisle.
      float bounce=smoothstep(.025,.46,height)*(1.-smoothstep(.58,1.10,height));
      reflectedLight.indirectDiffuse*=(skylight+vec3(.271,.217,.169)*bounce)*ceiling*occlusion;
      ${material===felt?`
       // Broad light from the side windows reaches the vertical seat backs.
       // Keep the gap below the cushion and the headrest seam in shade.
       float upright=1.-smoothstep(.14,.80,abs(dot(normal,viewMatrix[1].xyz)));
       reflectedLight.indirectDiffuse*=1.+.181*upright*smoothstep(.44,.92,height);
      `:''}
      ${material===cream?`
       // The shelf casts a soft contact band down the wall below the sill.
       float sidewall=smoothstep(2.295,2.39,across);
       float underSill=1.-smoothstep(0.,.145,abs(height-.995));
       float foot=1.-smoothstep(.02,.20,height);
       // Near the windows the seats shade the wall as well as the floor.
       float lowerWall=1.-smoothstep(.18,.94,height);
       reflectedLight.indirectDiffuse*=1.-sidewall*(.52*underSill+.22*foot+.32*lowerWall);
      `:''}
      ${material===cab||material===doorLaminate?`
       // Shallow boxes between the seats receive sky on top and cooler
       // rubber-floor bounce below. Their vertical backs face the cushions.
       vec3 caseN=normal*mat3(viewMatrix);
       float casing=smoothstep(.27,.94,height);
       reflectedLight.indirectDiffuse*=mix(vec3(.63,.659,.697),vec3(.997,1.01,1.035),casing);
       float upright=1.-abs(caseN.y);
       float shade=1.-smoothstep(.54,1.45,across);
       // Shade the end grain against the seat, keeping the top edge
       // bright. The box returns that face the aisle catch reflected light.
       reflectedLight.indirectDiffuse*=1.-.54*max(0.,-caseN.y);
       reflectedLight.indirectDiffuse*=1.-.19*upright*(1.-shade)*abs(caseN.z);
      `:''}
     }else if(across<2.60){
      float upperEdge=smoothstep(.05,.96,height-${(U-L).toFixed(3)});
      reflectedLight.indirectDiffuse*=mix(vec3(.55,.55,.62),vec3(1.01),upperEdge);
      ${material===cab?`
       // The overhanging top masks the sky above all four drawer fronts.
       vec2 offset=vCoachPoint.xz-vec2(${BUS.table.x},${BUS.table.z});
       float below=${(U+BUS.table.top-BUS.table.thickness).toFixed(3)}-vCoachPoint.y;
       float under=1.-smoothstep(${BUS.table.size/2-.025},${BUS.table.size/2+.025},max(abs(offset.x),abs(offset.y)));
       vec3 exposure=mix(vec3(.115,.098,.084),vec3(.50,.48,.46),smoothstep(.0,.22,below));
       reflectedLight.indirectDiffuse*=mix(vec3(1.),exposure,under);
       #if NUM_DIR_LIGHTS > 0
        // The lip is thinner than a texel at some shadow-map settings.
        // Test the actual sun ray so an open tray can leave its shadow.
        vec2 underside=abs(offset+toSun.xz*(below/max(.01,toSun.y)));
        float shade=1.-smoothstep(${BUS.table.size/2-.025},${BUS.table.size/2+.025},max(underside.x,underside.y));
        reflectedLight.directDiffuse*=1.-.84*shade;
        reflectedLight.directSpecular*=1.-.84*shade;
       #endif
      `:''}
     }`}`);
    if(material===felt){
     // Use seat-local coordinates so the contact follows the bus and the
     // occupied seats. Empty seats and the uninstanced driver stay clear.
     shader.uniforms.coachOccupied={value:occupied};
     shader.vertexShader=`uniform float coachOccupied[${occupied.length}];
      #ifdef USE_INSTANCING
       attribute float coachIndex;
      #endif
      varying vec4 vCoachLap;
     `+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      #ifdef USE_INSTANCING
       vCoachLap=vec4(position,coachOccupied[int(coachIndex)]);
      #else
       vCoachLap=vec4(position,0.);
      #endif`);
     shader.fragmentShader='varying vec4 vCoachLap;\n'+shader.fragmentShader;
     shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      #ifdef USE_MAP
       // One extra, mip-filtered sample; tone variation dies away over
       // a row of seats without a high-frequency procedural grid.
       float nap=texture2D(map,vMapUv*vec2(2.1,3.1)).r;
       float variation=clamp(nap-.48,-.11,.11);
       float closeUp=1.-smoothstep(1.0,3.8,length(vViewPosition));
       diffuseColor.rgb*=1.+.31*variation*closeUp;
       roughnessFactor=clamp(.74-.57*variation,.60,.88);
      #endif`).replace('#include <opaque_fragment>',`
       // Limit the broad daylight highlight on dyed cloth, leaving
       // a soft roll-off while the piping still catches direct sunlight.
       // Avoid a white sheen on the sunlit side of the cloth.
       float hotCloth=max(0.,outgoingLight.r-.415);
       outgoingLight*=mix(vec3(1.),vec3(.61,.43,.22),smoothstep(.17,1.02,hotCloth));
       outgoingLight*=(1.-.59*hotCloth/(.43+hotCloth));
       float roll=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       vec3 napLight=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse;
       float seatHeight=height-(height>${(U-L).toFixed(3)}?${(U-L).toFixed(3)}:0.);
       // The cushion blocks the sky inside the lumbar fold. The head
       // roll catches a broader reflection of the adjacent window.
       float lumbar=1.-smoothstep(.0,.315,abs(seatHeight-${COACH_CUSHION['bus-seat'].top}));
       vec3 clothN=normal*mat3(viewMatrix);
       float panel=1.-smoothstep(.01,.72,abs(clothN.y));
       float side=smoothstep(.35,.96,abs(clothN.z));
       float headLip=smoothstep(1.01,1.24,seatHeight);
       // A narrow contact pocket where the headrest beds into the back.
       float seatJoin=${(COACH_CUSHION['bus-seat'].headTop-.197).toFixed(3)};
       float rollBase=1.-smoothstep(.002,.045,abs(seatHeight-seatJoin));
       // The cushion faces the sky while the join is shaded by
       // both panels. Do not add this return to the outside shell.
       // The body has three distinct faces: amber squab, rust back
       // and an umber side return. Keep the upholstery dye continuous
       // across the rolled edge, using the shape rather than mesh IDs.
       float squab=smoothstep(.36,.93,clothN.y)*(1.-headLip);
       vec3 dye=mix(vec3(.838,.78,.67),vec3(.894,.931,.765),panel);
       dye=mix(dye,vec3(1.018,1.095,.769),squab);
       outgoingLight*=dye;
       outgoingLight*=1.-.68*rollBase;
       outgoingLight*=mix(vec3(1.),vec3(.39,.19,.29),lumbar*panel*(1.-.52*side));
       outgoingLight*=mix(vec3(.984,.886,.89),vec3(.582,.642,.864),side);
       outgoingLight*=1.-.105*max(0.,-clothN.x);
       outgoingLight+=vec3(1.,.41,.095)*(.105*headLip+.044*max(0.,clothN.y))*napLight.r;
       outgoingLight+=vec3(1.,.71,.56)*(.013+.174*napLight.r)*roll*roll;
       // Contact under the hips and each thigh. Fade across the rounded
       // lip instead of leaving a black patch on the front of the pan.
       vec2 lap=vCoachLap.xz;
       vec2 leg=vec2(abs(lap.x)-.093,max(.0,.075-lap.y));
       float hipShade=1.-smoothstep(.055,.236,length(lap-vec2(0.,.04)));
       float thighShade=1.-smoothstep(.034,.144,length(leg));
       float contact=max(.76*hipShade,.61*thighShade)*vCoachLap.w;
       outgoingLight*=1.-contact*squab;
       #include <opaque_fragment>`);
    }
    if(material===doorLaminate){
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      #ifdef USE_MAP
       // Soft return along the edges of the lacquered door.
       vec2 d=min(vMapUv,1.-vMapUv);
       float bevel=1.-smoothstep(.001,.031,min(d.x,d.y));
       diffuseColor.rgb*=1.-.23*bevel;
       // A shallow inset along the hinge and a diffuse rolled edge.
       float trough=1.-smoothstep(.004,.041,d.y);
       diffuseColor.rgb*=1.-trough*vec3(.074,.088,.11);
       // The pull shades the door underneath it even in the lower saloon.
       vec2 gripDistance=max(abs(vMapUv-vec2(.5,${COACH_PANEL.gripFraction}))-vec2(.204,.031),vec2(0.));
       diffuseColor.rgb*=1.-.32*(1.-smoothstep(.0,.089,length(gripDistance)));
      #endif`);
    }
   };
   material.customProgramCacheKey=()=>'coach-window-transmission327-'+(ground?'rubber':material===liner?'liner':material===riser||material===rearRiser?'step':material===felt?'cloth':material===cream?'wall':material===cab?'case':material===doorLaminate?'door':'base');
  }
  for(const {busDeck,deskX,start,end} of coachPanelSpans()){
   const {depth,top,endDepth,faceDepth,faceInset}=COACH_STORAGE;
   const x=deskX+depth/2,y=(busDeck?U:L)+(top+.077)/2,z=(start+end)/2;
   B(cabinetFrame,x-endDepth/2,y,z,end-start,top+.077,endDepth,coachShell,[0,Math.PI/2,0]);
   B(cabinetFace,x+faceDepth/2-faceInset,y,z,end-start-.004,top+.042,faceDepth,coachShell,[0,Math.PI/2,0]);
  }
  for(const s of BUS_SEATS){const h=s.busDeck?U:L,g=new T.Group();g.position.set(s.x,h,s.z);g.rotation.y=s.yaw;vehicle.add(g);chairs.set(s.id,g);
   const tableSeat=s.surface==='bus-table';
   if(tableSeat){
    // A wooden chair keeps the view open below the table and above the back.
    g.name='coach-table-chair-'+s.id;
    g.add(tableChair.clone(true));
   }else{
    g.name='coach-passenger-chair-'+s.id;
    const cushion=COACH_CUSHION[s.surface];
    for(const [part,geo] of Object.entries(pads))shape(geo,padFabric[part],0,0,0,g);
    const rise=cushion.top-cushion.thickness;
    const z=cushion.centerZ+coachFoot.forward,post=coachPostOffset(s.z);
    // The flanges meet the centre post. Keep the whole pedestal within
    // the seat footprint and join its pieces in the existing hardware batch.
    R(coachHardware,post,rise/2,z,.072,rise-.028,.079,.006,g);
    R(coachHardware,post,.009,z,coachFoot.width,.018,coachFoot.length,.004,g);
    R(coachHardware,post,.028,z,.094,.022,.094,.005,g);
    R(coachHardware,post,rise-.009,z,.264,.018,.132,.005,g);
    bakeStatic(g);
   }
   // Seat-back lockers hang clear of the deck. The shallow drawer below a
   // writing surface has its own size and leaves room for the sitter's knees.
   const {width,depth,bottom,shelf,top,inset}=coachStorageFor(s),cabinet=new T.Group();
   cabinet.position.set(s.deskX-Math.sin(s.yaw)*inset,h,s.deskZ-Math.cos(s.yaw)*inset);
   cabinet.rotation.y=s.yaw;vehicle.add(cabinet);
   const height=top-bottom,face=-depth/2;
   const bulkhead=hasCoachBulkhead(s);
   // Stop the shelves at the end panel, keeping the drawer face aligned.
   const insetBack=bulkhead?COACH_STORAGE.endDepth:0;
   const gap=tableSeat||bulkhead?0:Math.round((coachSeatAhead(s).x-s.deskX)*1000)/1000;
   if(tableSeat){
    // A folding lid needs space *behind* the hinge even when closed.
    // Rebate the sill by the 14.5 mm half-thickness and a small running gap.
    const rebate=.016;
    for(const side of [-1,1])B(cab,side*(width/2-.015),(bottom+top+.0155)/2,0,.03,height-.0155,depth,cabinet);
    B(cab,0,bottom,rebate/2,width,.031,depth-rebate,cabinet);
   }else{
    // Each row pitch has its own fitted shell. Quantise the measurement to
    // keep rows on the same pitch in one instance batch.
    if(!lockerShells.has(gap))lockerShells.set(gap,coachLockerShell(COACH_STORAGE,insetBack,gap));
    shape(lockerShells.get(gap),cab,0,0,0,cabinet);
   }
   // Put the full thickness of the wood liner on the locker side of
   // the transverse partition. Its visible face must not share the metal plane.
   const linerDepth=bulkhead?.005:.028;
   const back=bulkhead?depth/2-insetBack-linerDepth:coachLinerCenter(depth,gap)-linerDepth/2;
   const rearTop=tableSeat?top:top-.0155,rearBottom=bottom+.0155;
   B(tableSeat?cab:lockerBack,0,(rearTop+rearBottom)/2,back+linerDepth/2,width-.06,rearTop-rearBottom,linerDepth,cabinet);
   if(!tableSeat){
    // End the shelf at the liner. Keep the kick plate inside the 17 mm
    // pull-out stroke so the shutter clears it everywhere on its way down.
    const front=face+.020,base=bottom+.0155,upper=shelf-.0125;
    B(cab,0,shelf,(back+front)/2,width-.06,.025,back-front,cabinet);
    B(cab,0,(upper+base)/2,face+.007,width-.062,upper-base,.020,cabinet);
   }
   bakeStatic(cabinet);
   const drawer=new T.Group();drawer.position.set(0,shelf,face);cabinet.add(drawer);
   const doorHeight=tableSeat?top-shelf-.012:COACH_PANEL.height;
   // Rounded extrusions supply signed model coordinates on the caps.
   // Remap both door sizes once, leaving the common geometry cache intact.
   const leafWidth=width-(tableSeat?.063:.045);
   const leaf=R(tableSeat?cab:doorLaminate,0,doorHeight/2,0,leafWidth,doorHeight,tableSeat?.029:.024,.005,drawer);
   if(!doorPanels.has(leaf.geometry)){
    const panel=leaf.geometry.clone(),{position,uv}=panel.attributes;
    for(let i=0;i<position.count;i++){
     uv.setXY(i,.5+position.getX(i)/leafWidth,.5+position.getY(i)/doorHeight);
    }
    doorPanels.set(leaf.geometry,panel);owned.add(panel);
   }
   leaf.geometry=doorPanels.get(leaf.geometry);
   const grip=doorHeight*(tableSeat?.55:COACH_PANEL.gripFraction);
   if(tableSeat){
    R(coachHardware,0,grip,-.0175,.166,.036,.006,.002,drawer);
   }else{
    const handle=leafWidth*.408;
    for(const side of [-1,1])B(coachHardware,side*(handle/2-.01),grip,-.0175,.020,.025,.011,drawer);
    R(coachHardware,0,grip,-COACH_PANEL.gripDepth,handle,.029,.022,.006,drawer);
   }
   bakeStatic(drawer);
   const anchor=new T.Group();anchor.visible=false;
   cabinet.add(anchor);
   const rec={target:cabinet,drawer,foodAnchor:anchor,open:0};
   if(tableSeat)anchor.position.set(0,shelf+.03,coachItemOffset(0));
   else{
    // Keep all three hit targets in separate bays on the shelf, even on
    // the lower rows where the raked seat back limits available depth.
    const front=face+.020,slotWidth=(width-.06)/3;
    anchor.position.set(0,shelf+.0125,(back+front)/2);
    rec.shelfSpace={width:slotWidth,depth:back-front,height:top-shelf-.028,maxScale:1};
    rec.foodAnchors=[-1,0,1].map(i=>{
     const level=new T.Object3D();level.position.x=i*slotWidth;anchor.add(level);return level;
    });
   }
   cabinets.set(s.id,rec);
  }
  const table=BUS.table;
  const tableTop=R(desktop,table.x,U+table.top-table.thickness/2,table.z,table.size,table.thickness,table.size,.034);
  // Extruded bevels have different default UVs on every edge; project the
  // veneer from the same sheet on the top and along the cut edge.
  const topGeo=tableTop.geometry.clone(),topPos=topGeo.attributes.position,topUV=topGeo.attributes.uv,topN=topGeo.attributes.normal;
  const topTone=[];
  for(let i=0;i<topPos.count;i++){
   const x=topPos.getX(i),y=topPos.getY(i),z=topPos.getZ(i);
   const lamination=T.MathUtils.smoothstep(topN.getY(i),.17,.95);
   // The lower edge sits in the shade of the rolled lip.
   const rim=T.MathUtils.smoothstep(y,-.5*table.thickness,.45*table.thickness);
   topTone.push(.50+.59*rim,.18+.34*rim+.79*lamination,.041+.035*rim+.81*lamination);
   topUV.setXY(i,(Math.abs(topN.getX(i))>.7?z:x)/1.58,(Math.abs(topN.getY(i))>.7?z:y)/.79);
  }
  topGeo.setAttribute('color',new T.Float32BufferAttribute(topTone,3));
  tableTop.geometry=topGeo;owned.add(topGeo);
  // Gloss follows the viewing angle and the actual sun shadow.
  desktop.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    float facing=clamp(dot(normal,mat3(viewMatrix)*vec3(0.,1.,0.)),0.,1.);
    vec3 windowReturn=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse;
    outgoingLight*=mix(vec3(.69,.62,.26),vec3(.975,1.13,.40),facing);
    // The varnish reflects a broad patch of sky and warms towards the rim.
    // Modulate the reflection by the incident light, including moving shadows.
    vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float skyPatch=smoothstep(.14,.46,reflected.y)*(1.-smoothstep(.53,.85,reflected.y));
    float coat=.025+.144*grazing*grazing+.128*skyPatch;
    outgoingLight+=vec3(.905,1.,.55)*facing*coat*windowReturn.r;
    // The table lip reflects the sky near its top bevel and the
    // darker rubber toward the lower edge.
    float up=(normal*mat3(viewMatrix)).y;
    float lip=smoothstep(-.24,.56,up);
    outgoingLight*=mix(.52,1.,lip);
    outgoingLight+=vec3(.115,.081,.018)*windowReturn.r*(1.-facing)*grazing;
    #include <opaque_fragment>`);
  };
  desktop.customProgramCacheKey=()=>'coach-laminate329';
  // Preserve the paint, window transmission and laminate reflection hooks.
  // The moving coach and its seat drawers keep local texture coordinates.
  for(const m of [paint,edge,frame,red,stepWall,stepFoot,stepNose,enamel,navy,cabinetFace,cabinetFrame,cream,hatch])surfaceDetail(m,'enamel',.9);
  for(const m of [iron,edgeLight,trim,trimPlate,coachHardware])surfaceDetail(m,'steel');
  for(const m of [rubber,tire,stepRubber,sillRubber,seal,blackSeal,gasket])surfaceDetail(m,'rubber');
  for(const m of [night,windowPost,cove,dash,ivory,cab])surfaceDetail(m,'polymer',1.1);
  // The pale doors have their own fine-grain laminate. Reserve the
  // strongly figured oak for the top and its four school chairs.
  for(const m of [desktop,oak])surfaceDetail(m,'oak',.59);
  for(const m of [felt,cushionTop])surfaceDetail(m,'fabric',.40);

  const legInset=table.size/2-.09,legHeight=table.top-table.thickness;
  for(const dx of [-legInset,legInset])for(const dz of [-legInset,legInset])B(iron,table.x+dx,U+legHeight/2,table.z+dz,.043,legHeight,.043);
  fixed=stop;
  for(const [x,z] of [[-7.45,-10.38],[-7.45,-9.63],[13.93,-10.03]]){B(tire,x,.031,z,.33,.06,.33);shape(new T.ConeGeometry(.121,.60,12),red,x,.36,z);rod(white,[x,.33,z],[x,.39,z],.067);}
  // A blue zenith, bright horizon and sparse summer clouds stay outside all
  // shadow casters. Distant buildings drift only after the door actually closes.
  const skyM=new T.MeshBasicMaterial({side:T.BackSide,fog:false,depthWrite:false,toneMapped:false});
  const bindSky=finishes.bindSky||createPanoramaBinding(t=>ownedTextures.push(t));
  bindSky(skyM);
  // Match the distant skyline to the road fog without tinting glass, seats
  // or the foreground. Use the viewing ray so the horizon stays at eye level.
  skyM.onBeforeCompile=shader=>{
   shader.uniforms.horizonColor={value:scene.fog?.color||new T.Color('#cee3e1')};
   anchorPanorama(shader);
   shader.vertexShader='varying vec3 skyRay;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n skyRay=position;');
   shader.fragmentShader='varying vec3 skyRay; uniform vec3 horizonColor;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float altitude=normalize(skyRay).y;
    // The open upper deck sees the same cloud bank as the lower cabin.
    // Only the low sky blends into the distant boulevard.
    float blue=smoothstep(.05,.53,outgoingLight.g-outgoingLight.r);
    vec3 coachBlue=mix(vec3(.345,.82,.814),vec3(.067,.717,.736),smoothstep(.06,.38,altitude));
    // The lower panes frame only the bottom strip of sky. Shorten the
    // blend here so the outdoor haze and the glass don't veil it twice.
    float deck=smoothstep(2.80,3.41,cameraPosition.y);
    vec3 sky=mix(outgoingLight,coachBlue,blue*mix(.06,.79,deck));
    outgoingLight=mix(horizonColor,sky,smoothstep(-.01,mix(.078,.246,deck),altitude));
    #include <opaque_fragment>`);
  };
  skyM.customProgramCacheKey=()=>'coach-outing430';
  sky=shape(new T.SphereGeometry(151,50,24),skyM,2,0,-10,group);sky.castShadow=false;sky.receiveShadow=false;sky.renderOrder=-100;
  sky.frustumCulled=false;sky.raycast=()=>{};
  bakeStatic(stop);bakeStatic(coachShell);bakeStatic(cockpit);fluorescents?.bind(stop);
  restroom=createToiletRoom({parent:vehicle,box,rounded,mat,texture,bakeStatic,finishes,plan:BUS_RESTROOM,standaloneFloor:false});
  restroom.group.position.y=L;
  const furniture=[...chairs.values(),...[...cabinets.values()].map(c=>c.target)];
  shells.push(...furniture);batches=instanceRigidProps(furniture,vehicle);
  // Match each instance to its actual deck-local anchor once. Geometry
  // grouping may split the cloth across batches, each with its own indices.
  const anchor=new T.Matrix4();
  for(const batch of vehicle.children){
   if(!batch.isInstancedMesh||batch.material!==felt)continue;
   const indices=new Float32Array(batch.count);
   for(let i=0;i<batch.count;i++){
    batch.getMatrixAt(i,anchor);
    const a=anchor.elements;
    const seat=BUS_SEATS.find(s=>s.surface==='bus-seat'&&
     Math.abs(s.x-a[12])<.001&&Math.abs(s.z-a[14])<.001&&Math.abs(s.supportHeight-a[13])<.001);
    if(seat)indices[i]=padIndex.get(seat.id);
   }
   batch.geometry.setAttribute('coachIndex',new T.InstancedBufferAttribute(indices,1));
  }
 }
 function setActive(active){if(active)build();else doorAmount=driverAmount=null;group.visible=active;if(active)batches?.sync();}
 function update(state,dt){
  if(!group.visible)return;
  restroom.update(state,dt);
  if(bellCap)bellCap.position.x=state.stage==='seating'?BELL_FACE.pressedX:BELL_FACE.capX;
  // The first snapshot can already be on the road with both doors shut.
  // Initialise at that state and animate subsequent changes only.
  const approach=(x,target,speed)=>x==null||Math.abs(x-target)<.0005?target:T.MathUtils.damp(x,target,speed,Math.min(dt,.15));
  doorAmount=approach(doorAmount,state.busDeparted?0:(state.doorMotion?.front?.amount??(state.frontDoorClosed?0:1)),8);driverAmount=approach(driverAmount,state.officeDoorClosed??state.officeLocked?0:1,8);
  stationLeaf.rotation.y=-Math.PI/2*(state.doorMotion?.rear?.amount??(state.rearDoorClosed?0:1));
  for(const {o,side,knuckle}of leaves){
   o.rotation.y=-side*doorAmount*1.48;knuckle.rotation.y=-2*o.rotation.y;
  }
  driverGate.position.x=BUS.cab.doorX+driverAmount*(BUS.cab.half*2+.05);
  // The station and road have fixed route coordinates; the coach and all its
  // furniture travel on +X. The render origin follows the coach so interaction
  // rays, remote players and cameras keep metre precision on long journeys.
  const distance=coachDistanceAt(state.sceneElapsed,state.busDepartureAt,state.busBrakeAt);
  vehicle.position.x=distance;
  world.position.x=-distance;
  for(const wheel of wheels)wheel.rotation.z=-(distance/.60)%(2*Math.PI);
  stop.position.x=Number.isFinite(state.busBrakeAt)?coachDistanceAt(state.busBrakeAt+COACH_BRAKE_SECONDS,state.busDepartureAt,state.busBrakeAt):0;
  stop.visible=Math.abs(stop.position.x-distance)<150;
  fluorescents?.setStationOffset(stop.position.x-distance);
  road.update(distance,state.busRouteSeed??state.layoutSeed??0,stop.position.x);
  const openIds=new Set();
  occupied.fill(0);
  for(const p of state.students||[]){
   if(!p.seated)continue;
   if(p.drawerOpen)openIds.add(p.seatId);
   const index=padIndex.get(p.seatId);
   if(index!==undefined&&p.visible!==false)occupied[index]=1;
  }
  if(state.player?.seated){
   if(state.drawer?.open)openIds.add(state.player.seatId);
   const index=padIndex.get(state.player.seatId);
   if(index!==undefined)occupied[index]=1;
  }
  let movingDrawer=false;
  for(const [id,rec]of cabinets){
   const target=openIds.has(id)?1:0;
   if(rec.open===target)continue;
   const next=approach(rec.open,target,13);
   rec.open=Math.abs(target-next)<.001?target:next;
   if(rec.foodAnchors){
    const {y,z}=coachPanelPose(rec.open);
    rec.drawer.position.set(0,y,z);
   }else{
    rec.drawer.rotation.x=-rec.open*Math.PI*.49;
    rec.foodAnchor.position.z=coachItemOffset(rec.open);
   }
   rec.foodAnchor.visible=rec.open>0;
   movingDrawer=true;
  }
  if(movingDrawer)batches.sync();
 }
 function dispose(){disposed=true;restroom?.dispose();road?.dispose();batches?.dispose();for(const geo of owned)geo.dispose();for(const t of ownedTextures)t.dispose();sky?.material.dispose();group.removeFromParent();}
 return {group,setActive,update,dispose,chairs,cabinets,lockers,shells,get restroom(){return restroom;},get bell(){return bell;},get bellCap(){return bellCap??bell;},liftDock};
}
