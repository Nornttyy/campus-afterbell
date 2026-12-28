import {createWallFinish} from './wall-finish190.js?v=campus-296&rev=373';
import * as T from './vendor/three.module.js';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import {HALL} from './campus-ends.js?v=campus-101&rev=380';
import {DORM_FOUNTAIN} from './dorm-layout70.js?v=campus-299&rev=392';
import {DORM_BUNKS,DORM_BEDS,DORM_SEATS,DORM_SOLIDS,DORM_WALK_SOLIDS,DORM_PILLOW,DORM_CABINET,DORM_RUNGS,DORM_SHELVES,DORM_ROOM_BOUNDS,DORM_ROOMS,DORM_SHELL_SOLIDS,DORM_CORRIDOR_SOLIDS,DORM_CEILINGS,DORM_HALL_CABINETS,DORM_TABLE_Z,DORM_BUNK_ROWS,dormDoorPose,dormDoorSolids,dormPoint,dormCabinetDoorPose,dormCabinetDoorSolids} from './dorm-layout70.js?v=campus-299&rev=392';
export * from './dorm-layout70.js?v=campus-299&rev=392';

const stateValue=(source,id,fallback)=>{const entry=source instanceof Map?source.get(id):source?.[id];return entry==null?fallback:typeof entry==='number'?Math.max(0,Math.min(1,entry)):typeof entry==='object'?!!entry.open:!!entry;};
const damp=(a,b,dt)=>a+(b-a)*(1-Math.exp(-10*Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0))));
export function createDormRoom({parent,box,rounded,mat,texture,bakeStatic,finishes={}}){
 const group=new T.Group();group.name='dorm-classroom-furniture';parent.add(group);
 const fixed=new T.Group();fixed.name='dorm-fixed-furniture';group.add(fixed);
 const geometries=new Set(),materials=new Set(),textures=new Set(),borrowed=new Set();
 const own=g=>(geometries.add(g),g),material=(c,o={})=>{const m=mat(c,o);materials.add(m);return m;};
 const render=(g,m,p,root=fixed,r=null)=>{const o=new T.Mesh(g,m);o.position.set(...p);if(r)o.rotation.set(...r);o.castShadow=o.receiveShadow=true;root.add(o);return o;};
 // BV1KPCyzhEmT 06:41, 07:29. The bed frames are pale beside the warmer tabletop.
 const woodMap=texture(256,512,(c,w,h)=>{
  c.fillStyle='#e6e1d6';c.fillRect(0,0,w,h);
  for(let i=0;i<108;i++){
   const x=(i*37.71)%w;
   c.strokeStyle=i%4?'rgba(74,44,21,.12)':'rgba(255,245,224,.27)';
   c.lineWidth=i%9 ? .7+(i%3)*.4 : 4.2;
   c.beginPath();c.moveTo(x,0);
   c.bezierCurveTo(x+Math.sin(x*.07)*6,h*.3,x+Math.cos(x*.09)*8,h*.7,x,h);c.stroke();
  }
 });
 textures.add(woodMap);woodMap.wrapS=woodMap.wrapT=T.MirroredRepeatWrapping;
 woodMap.repeat.set(2,1);woodMap.anisotropy=4;
 const plaidMap=finishes.cloth||texture(512,512,(c,w,h)=>{c.fillStyle='#839699';c.fillRect(0,0,w,h);for(let i=0;i<4;i++){const n=i*128;c.fillStyle='rgba(204,204,180,.42)';c.fillRect(n+8,0,49,h);c.fillRect(0,n+8,w,49);c.fillStyle='rgba(25,46,53,.68)';c.fillRect(n+72,0,24,h);c.fillRect(0,n+72,w,24);c.fillStyle='rgba(9,27,36,.80)';c.fillRect(n+101,0,5,h);c.fillRect(0,n+101,w,5);c.fillStyle='rgba(220,221,198,.72)';c.fillRect(n+111,0,3,h);c.fillRect(0,n+111,w,3);}for(let y=0;y<h;y+=4){c.fillStyle=y%8?'rgba(230,230,213,.045)':'rgba(15,34,38,.055)';c.fillRect(0,y,w,1);}});if(!finishes.cloth)textures.add(plaidMap);
 const tableWood=material('#a2765a',{map:finishes.veneer||woodMap,roughness:.48});
 const wood=material('#e6dbc8',{map:woodMap,roughness:.62}),cupboardWood=material('#af9674',{map:woodMap,roughness:.66}),endWood=material('#927b63',{roughness:.71}),bracket=material('#55594f',{metalness:.38,roughness:.55});
 // The frame rails share their local Y axis with the posts even when
 // rotated. Author their UVs in metres before the room is batched. Cache
 // one UV layout per section without touching the global unit box.
 const timberSections=new Map();
 function timberBox(position,size,rotation,parent,finish=wood){
  const mesh=box(finish,position,size,rotation,parent),key=size.join(',');
  if(!timberSections.has(key)){
   const geo=own(mesh.geometry.clone()),{normal,uv}=geo.attributes;
   for(let i=0;i<uv.count;i++){
    const span=Math.abs(normal.getX(i))>.5?size[2]:size[0];
    const run=Math.abs(normal.getY(i))>.5?size[2]:size[1];
    uv.setXY(i,uv.getX(i)*span,uv.getY(i)*run);
   }
   timberSections.set(key,geo);
  }
  mesh.geometry=timberSections.get(key);return mesh;
 }
 // One shared, mipmapped weave. The broader yarn bands remain legible on
 // the unlit side of the pillow when the fine cross threads fade at range.
 const pillowFabric=texture(256,256,(c,w,h)=>{
  c.fillStyle='#d9dcdf';c.fillRect(0,0,w,h);
  for(let i=0;i<w;i+=2){
   c.fillStyle=i%4?'rgba(36,46,61,.11)':'rgba(255,255,255,.21)';
   c.fillRect(i,0,1,h);c.fillRect(0,i,w,1);
   c.fillStyle=i%6?'rgba(255,255,255,.18)':'rgba(45,53,68,.14)';
   c.fillRect(i,(i*47)%h,1,8+i%23);c.fillRect((i*23)%w,i,11+i%17,1);
  }
  for(let i=-h;i<w;i+=16){
   c.strokeStyle='rgba(51,67,81,.055)';c.lineWidth=4;
   c.beginPath();c.moveTo(i,0);c.lineTo(i+h,h);c.stroke();
  }
 });
 textures.add(pillowFabric);pillowFabric.wrapS=pillowFabric.wrapT=T.RepeatWrapping;pillowFabric.repeat.set(3,3);
 const mattressMat=material('#fffdf6',{map:plaidMap,roughness:.94,vertexColors:true}),pillowMat=material('#dad9d1',{map:pillowFabric,roughness:.98,vertexColors:true}),lampMat=material('#dbdad0',{roughness:.98});
 if(!finishes.cloth)plaidMap.wrapS=plaidMap.wrapT=T.RepeatWrapping;
 // A separate enclosed dormitory, not the classroom shell with beds pasted in.
 const floorMap=finishes.floor?.clone()||texture(512,512,(c,w,h)=>{c.fillStyle='#a6a7a1';c.fillRect(0,0,w,h);let seed=801;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);for(let i=0;i<2400;i++){const x=rand()*w,y=rand()*h,size=1+rand()*3;c.fillStyle=['#b7bdb8','#748282','#c4c6bc','#818d8b'][i%4];c.beginPath();c.moveTo(x,y);c.lineTo(x+size,y+.4);c.lineTo(x+size*.4,y+size);c.closePath();c.fill();}c.strokeStyle='#7e8988';c.lineWidth=1;c.strokeRect(.5,.5,w-1,h-1);});textures.add(floorMap);floorMap.wrapS=floorMap.wrapT=T.RepeatWrapping;floorMap.offset.set(0,0);
 const plasterMap=texture(256,256,(c,w,h)=>{c.fillStyle='#dfdaca';c.fillRect(0,0,w,h);for(let i=0;i<1800;i++){c.fillStyle=i%2?'rgba(95,95,81,.035)':'rgba(255,255,245,.05)';c.fillRect((i*83.7)%w,(i*37.41)%h,1+i%3,1);}});textures.add(plasterMap);
 const plaster=material('#fff',{map:plasterMap,roughness:.92}),trim=material('#5b7f79',{roughness:.72}),paint=material('#a8bdb9',{roughness:.62}),steel=material('#a2b0a6',{metalness:.28,roughness:.55}),blue=material('#497d83',{roughness:.68}),curtainMat=material('#43878b',{roughness:.96,side:T.DoubleSide});
 const doors=new Map();
 const signalPlate=material('#b4241b',{roughness:.53}),shadowTrim=material('#32484b',{roughness:.75});
 const curtainGeo=own(new T.PlaneGeometry(.61,2.48,36,6));
 const pleats=curtainGeo.attributes.position;
 for(let i=0;i<pleats.count;i++){
  const x=pleats.getX(i),y=pleats.getY(i),drop=.5-y/2.48;
  const fold=Math.cos(x*61.8+.7*drop);
  pleats.setXYZ(i,x*(.93+.14*drop),y+.013*drop*fold,.048*fold);
 }
 curtainGeo.computeVertexNormals();
 const b=DORM_ROOM_BOUNDS,w=b.maxX-b.minX,d=b.maxZ-b.minZ;
 // BV1LsWj6eEEU 30:00 and 30:40. Lighter upward-facing rails and cloth
 // catch the window return. Keep the lower bunks and the ceiling in shade.
 // Resolve the mirrored rooms after static batching, including the moving
 // cabinet doors. No extra light or shadow maps are needed.
 const xs=DORM_ROOMS.map(room=>room.x),zs=DORM_ROOMS.map(room=>room.z);
 const rowX=Math.abs(DORM_BUNKS[0].z-DORM_ROOMS[0].z);
 const portals=new T.Vector4(Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs));
 function roomBounce(surface,table=false){
  surface.onBeforeCompile=shader=>{
   shader.uniforms.dormPortals={value:portals};
   shader.vertexShader='varying vec3 dormLocal; uniform vec4 dormPortals;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
    vec4 vertex=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     vertex=instanceMatrix*vertex;
    #endif
    vec3 pos=(modelMatrix*vertex).xyz;
    vec2 bank=step(.5*(dormPortals.xz+dormPortals.yw),pos.xz);
    vec2 delta=pos.xz-mix(dormPortals.xz,dormPortals.yw,bank);
    float side=2.*bank.x-1.;
    dormLocal=vec3(-side*delta.y,pos.y,side*delta.x);`);
   if(surface===mattressMat){
    // BV1LsWj6eEEU 30:30 / 31:20. A lighter linen ticking wraps
    // the sides, with a narrow darker welt and blue checks on top.
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     float belowTop=min(abs(dormLocal.y-${DORM_BEDS[0].supportHeight}),abs(dormLocal.y-${DORM_BEDS[1].supportHeight}));
     // Preserve the woven flannel grain. The navy bands are grouped
     // around the warp/weft lines, leaving a wide ivory field between.
     vec2 weave=vMapUv*4.-.215;
     vec2 q=abs(fract(weave+.5)-.5);
     vec2 aa=clamp(fwidth(weave)*.55,.003,.18);
     vec2 ink=(1.-smoothstep(.045-aa,.045+aa,q))*.91
             +(1.-smoothstep(.018-aa,.018+aa,abs(q-.079)))*.72
             +(1.-smoothstep(.012-aa,.012+aa,abs(q-.126)))*.66
             +(1.-smoothstep(.009-aa,.009+aa,abs(q-.45)))*.36;
     float coverage=1.-(1.-min(1.,ink.x))*(1.-min(1.,ink.y));
     float yarn=dot(diffuseColor.rgb,vec3(.24,.61,.15));
     vec3 check=mix(vec3(.82,.802,.725),vec3(.01,.026,.064),coverage);
     check*=.72+.64*yarn;
     float sideBand=smoothstep(.025,.055,belowTop);
     float piping=1.-smoothstep(.002,.007,abs(belowTop-.029));
     vec3 linen=vec3(.60,.60,.575)*(.80+.40*yarn-.19*ink.x);
     diffuseColor.rgb=mix(mix(check,linen,sideBand),vec3(.012,.021,.025),piping);
     diffuseColor.rgb*=1.-.72*smoothstep(.214,.246,belowTop);`);
   }
   shader.fragmentShader='varying vec3 dormLocal;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
    float upwards=clamp(dot(normal,viewMatrix[1].xyz),0.,1.);
    float windowSide=smoothstep(.7,${d},dormLocal.z);
    float high=smoothstep(.18,1.92,dormLocal.y)*(1.-smoothstep(2.9,3.48,dormLocal.y));
    vec3 bounce=vec3(.030,.024,.011)*(.32+.68*high+.72*upwards);
    bounce+=vec3(.011,.021,.036)*windowSide*(.15+.85*upwards);
    // Return from the open end of the aisle. The area below an upper
    // mattress stays shaded, with a soft band of light on the side wall.
    float aisleReturn=1.-smoothstep(2.05,3.10,abs(dormLocal.x));
    float underBunk=(1.-smoothstep(.9,1.24,dormLocal.y))*(1.-aisleReturn);
    bounce+=vec3(.020,.023,.020)*(.28+.72*high)*(.35+.65*aisleReturn);
    bounce*=1.-.69*underBunk;
    // Both mattress edges cast a soft contact band on the adjoining wall.
    float nearWall=smoothstep(2.28,3.09,abs(dormLocal.x));
    float rows=min(abs(dormLocal.z-${DORM_BUNK_ROWS[0]}),abs(dormLocal.z-${DORM_BUNK_ROWS[1]}));
    float lower=dormLocal.y-${DORM_BEDS[0].supportHeight},upper=dormLocal.y-${DORM_BEDS[1].supportHeight};
    float shade=(1.-smoothstep(1.11,1.52,rows))*nearWall;
    float underShelf=max(1.-smoothstep(.07,.67,abs(lower+.23)),1.-smoothstep(.07,.69,abs(upper+.23)));
    float bedShadow=1.-.69*shade*underShelf;
    bounce*=bedShadow;
    reflectedLight.indirectDiffuse*=bedShadow;
    ${surface===mattressMat?`
     // The head switches ends on the opposite wall. Derive contact
     // from the real pillow footprint, in the same mirrored room frame.
     float along=dormLocal.z+sign(dormLocal.x)*${Math.abs(DORM_PILLOW.x)};
     float pillowEnd=min(abs(along-${DORM_BUNK_ROWS[0]}),abs(along-${DORM_BUNK_ROWS[1]}));
     vec2 dist=vec2(pillowEnd,abs(abs(dormLocal.x)-${rowX}))-vec2(${DORM_PILLOW.width*.42},${DORM_PILLOW.depth*.42});
     float beddingAO=mix(.32,1.,smoothstep(.0,.14,length(max(dist,vec2(0.)))));
     bounce+=vec3(.050,.061,.068)*(.38+.62*windowSide)*(.72+.28*aisleReturn);
     bounce*=beddingAO;
     reflectedLight.indirectDiffuse*=beddingAO;
     reflectedLight.directDiffuse*=beddingAO;`:''}
    ${surface===wood?`
     float wall=smoothstep(2.42,3.09,abs(dormLocal.x));
     bounce*=mix(.33,.18,wall);
     bounce+=vec3(.023,.018,.012)*upwards;
     bounce*=.55+.45*smoothstep(.19,1.56,dormLocal.y);`:''}
    ${surface===cupboardWood?`
     // Both banks face the aisle. Light falls off inside the open shelves.
     float depth=smoothstep(${rowX-DORM_CABINET.z-DORM_CABINET.depth*.5},${rowX-DORM_CABINET.z+DORM_CABINET.depth*.35},abs(dormLocal.x));
     float recess=mix(.90,.24,depth);
     bounce=(bounce+vec3(.015,.011,.008)*upwards)*recess;
     reflectedLight.indirectDiffuse*=recess;
     reflectedLight.directDiffuse*=mix(.64,1.,recess);`:''}
    ${table?`
     vec2 point=dormLocal.xz-vec2(0.,${DORM_TABLE_Z});
     vec2 extent=point/vec2(.51,.72);
     float pool=1.-smoothstep(.02,1.63,dot(extent,extent));
     bounce+=vec3(.22,.11,.067)*pool*upwards;
     float flask=length(point-vec2(-.24,-.28));
     float cup=min(length(point-vec2(.12,.40)),length(point-vec2(.30,.32)));
     float contact=min(smoothstep(.076,.177,flask),smoothstep(.027,.080,cup));
     float occlusion=mix(.26,1.,contact);
     reflectedLight.directDiffuse*=occlusion;
     reflectedLight.indirectDiffuse*=occlusion;
     bounce*=occlusion;`:''}
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*bounce;
    ${surface===plaster?`
     float stripe=1.-smoothstep(.22,.89,abs(dormLocal.y-1.79));
     float ceilingFade=1.-.85*smoothstep(2.79,3.45,dormLocal.y);
     reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.041,.042,.022)*stripe*bedShadow*(.55+.45*windowSide);
     reflectedLight.indirectDiffuse*=ceilingFade;
     // Each cabinet casts a short soft return on the wall behind it.
     // Fold the mirrored rooms, rows and levels into one local distance.
     float rowDist=min(abs(dormLocal.z-${DORM_BUNK_ROWS[0]}),abs(dormLocal.z-${DORM_BUNK_ROWS[1]}));
     float levelDist=abs(dormLocal.y-${DORM_CABINET.bottom+DORM_CABINET.height*.5});
     levelDist=min(levelDist,abs(dormLocal.y-${DORM_CABINET.bottom+DORM_CABINET.levelStep+DORM_CABINET.height*.5}));
     float shelfDist=length(max(vec2(0.),vec2(rowDist,levelDist)-vec2(${DORM_CABINET.width*.5},${DORM_CABINET.height*.5})));
     float cupboardShadow=mix(.47,1.,smoothstep(.0,.14,shelfDist));
     reflectedLight.indirectDiffuse*=cupboardShadow;
     reflectedLight.directDiffuse*=mix(1.,cupboardShadow,.58);`:''}`);
  };
  surface.customProgramCacheKey=()=>table?'dorm-table-bounce':surface===plaster?'dorm-cupboard-wall':surface===mattressMat?'dorm-plaid-wrap':surface===cupboardWood?'dorm-cupboard-depth':surface===wood?'dorm-rail-bounce':'dorm-window-bounce';
 }
 for(const surface of [wood,cupboardWood,endWood,mattressMat,pillowMat,lampMat,plaster,paint,curtainMat])roomBounce(surface);
 roomBounce(tableWood,true);
 const glassMap=texture(64,128,(c,w,h)=>{
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#334b58');sky.addColorStop(.26,'#72949e');sky.addColorStop(.86,'#506e81');sky.addColorStop(1,'#2a4752');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  const edge=c.createLinearGradient(0,0,w,0);
  for(const [x,a] of [[0,.48],[.08,.05],[.5,0],[.92,.05],[1,.48]])edge.addColorStop(x,`rgba(12,30,48,${a})`);
  c.fillStyle=edge;c.fillRect(0,0,w,h);
 });textures.add(glassMap);
 const sashMat=material('#385567',{roughness:.47});
 const floorGeo=own(new T.PlaneGeometry(w,d)),floorMat=material('#fff',{map:floorMap,roughness:.88}),ceilingMat=material('#748380',{roughness:.96}),pane=material('#cedee8',{map:glassMap,roughness:.34,transparent:true,opacity:.83,depthWrite:false,emissive:'#526d8e',emissiveMap:glassMap,emissiveIntensity:.16});
 // Cool, indirect window return on the unlit ceiling above the timber.
 ceilingMat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.028,.055,.074);`);
 };
 ceilingMat.customProgramCacheKey=()=> 'dorm-ceiling-return';
 // Use room-local metres for the feet of the table and the two opposing bunk rows.
 floorMap.repeat.set(4,6);
 floorMat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   vec2 roomUV=vMapUv/vec2(4.,6.);
   vec2 localXZ=vec2(abs(roomUV.x-.5)*${w},(1.-roomUV.y)*${d});
   vec2 desk=vec2(localXZ.x,abs(localXZ.y-${DORM_TABLE_Z}));
   vec2 bunk=vec2(abs(localXZ.x-${rowX}),min(abs(localXZ.y-${DORM_BUNK_ROWS[0]}),abs(localXZ.y-${DORM_BUNK_ROWS[1]})));
   float foot=min(length(desk-vec2(.445,.65)),length(bunk-vec2(.65,1.22)));
   float tableEdge=length(max(vec2(0.),desk-vec2(.34,.56)));
   float bedEdge=length(max(vec2(0.),bunk-vec2(.57,1.12)));
   float contact=(.36+.64*smoothstep(.02,.17,foot))*(.74+.26*smoothstep(.0,.46,min(tableEdge,bedEdge)));
   float lightEnd=1.-smoothstep(.04,.64,roomUV.y);
   float sash=(1.-smoothstep(.29,.48,abs(roomUV.x-.5)))*smoothstep(.018,.07,abs(roomUV.x-.5));
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*(vec3(.011,.009,.006)+vec3(.014,.024,.033)*lightEnd*sash);
   contact*=mix(.44,.91,smoothstep(.0,.52,bedEdge));
   reflectedLight.indirectDiffuse*=contact*mix(.74,1.0,smoothstep(.06,.28,min(roomUV.x,1.-roomUV.x)));
   reflectedLight.directDiffuse*=contact;`);
 };floorMat.customProgramCacheKey=()=> 'dorm-window-on-floor91';
 const hallPaint=material('#fff',{map:plasterMap,roughness:.92});
 const finish=createWallFinish(textures);finish.set('dorm');finish.bind(hallPaint);
 // The hallway is lit by soft returns from the two ends. Keep this on
 // the dorm materials so the flashlights and the dark classroom keep
 // their shared night settings. World space also covers the moving doors.
 const hallWidth=HALL.maxX-HALL.minX,hallLength=HALL.maxZ-HALL.minZ;
 const midX=(HALL.minX+HALL.maxX)*.5,midZ=(HALL.minZ+HALL.maxZ)*.5;
 const footprintGLSL=[...DORM_HALL_CABINETS,DORM_FOUNTAIN[0]].map(c=>{
  const rect=[(c.minX+c.maxX)*.5,(c.minZ+c.maxZ)*.5,(c.maxX-c.minX)*.5,(c.maxZ-c.minZ)*.5];
  return 'shadowDistance=min(shadowDistance,dormEdge(dormPoint378.xz,vec4('+rect.map(x=>x.toFixed(3)).join(',')+')));';
 }).join('\n');
 function hallReturn(m,kind='wall'){
  const original=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=function(shader,renderer){
   original.call(this,shader,renderer);
   shader.vertexShader='varying vec3 dormPoint378;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
    vec4 dormVertex=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     dormVertex=instanceMatrix*dormVertex;
    #endif
    dormPoint378=(modelMatrix*dormVertex).xyz;`);
   shader.fragmentShader=`varying vec3 dormPoint378;
    float dormEdge(vec2 pos,vec4 rect){return length(max(abs(pos-rect.xy)-rect.zw,vec2(0.)));}
    `+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
    vec3 pDorm=dormPoint378;
    float edgeDistance=${(hallWidth*.5).toFixed(3)}-abs(pDorm.x-${midX});
    float heightGlow=smoothstep(.01,1.20,pDorm.y)*(1.-smoothstep(2.58,4.50,pDorm.y));
    float endFalloff=1.-.45*smoothstep(5.,13.9,pDorm.z);
    vec3 hallLight=vec3(.141,.132,.102)*(.35+.65*heightGlow)*endFalloff;
    ${kind==='floor'?`
     // The existing aggregate texture supplies the stone, without a second
     // depth pass for the cabinet contacts or extra per-pixel light sources.
     float shadowDistance=8.;
     ${footprintGLSL}
     float shade=mix(.18,1.,smoothstep(.0,.42,shadowDistance));
     shade*=mix(.62,1.,smoothstep(.01,.61,edgeDistance));
     vec3 stone=diffuseColor.rgb;
     vec3 averageStone=vec3(.483,.45,.393);
     stone=clamp(averageStone+(stone-averageStone)*1.65,.07,.91);
     hallLight=vec3(.168,.195,.209)*(.70+.30*endFalloff)*(stone/max(diffuseColor.rgb,vec3(.03)));
     reflectedLight.indirectDiffuse*=shade;
     hallLight*=shade;`:kind==='lid'?`
     vec2 tile=pDorm.xz/vec2(.84,1.60);
     vec2 seam=min(fract(tile),1.-fract(tile));
     float line=smoothstep(.002,.013,min(seam.x,seam.y));
     hallLight=vec3(.213,.246,.24)*(.24+.76*smoothstep(-.1,1.8,edgeDistance))*mix(.58,1.,line);
     hallLight*=endFalloff;`:kind==='cabinet'?`
     float sideFace=abs(dot(normal,viewMatrix[0].xyz));
     float heightFade=smoothstep(.0,.87,pDorm.y);
     hallLight=vec3(.363,.271,.216)*(.25+.75*heightFade)*mix(1.,.76,sideFace);
     hallLight+=vec3(.050,.063,.085)*max(0.,dot(normal,viewMatrix[1].xyz));`:kind==='number'?`
     hallLight=vec3(.335,.321,.275);`:kind==='door'?`
     hallLight=vec3(.203,.216,.209)*(.62+.38*heightGlow);`:`
     float ceilingShade=smoothstep(3.30,4.51,pDorm.y);
     hallLight*=1.-.63*ceilingShade;`}
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*hallLight;`);
  };
  m.customProgramCacheKey=()=>key+'-dorm-hall-'+kind;
  return m;
 }
 const hallFloor=hallReturn(material('#fff',{map:finishes.floor||floorMap,roughness:.87}),'floor');
 const hallStone=own(new T.PlaneGeometry(hallWidth,hallLength)),stoneUV=hallStone.attributes.uv;
 for(let i=0;i<stoneUV.count;i++){
  const u=stoneUV.getX(i),v=stoneUV.getY(i);
  stoneUV.setXY(i,(HALL.minX+u*hallWidth)/1.60,(HALL.maxZ-v*hallLength)/1.60);
 }
 const floorFace=render(hallStone,hallFloor,[midX,.009,midZ],fixed,[-Math.PI/2,0,0]);
 floorFace.name='dorm-hall-aggregate';floorFace.castShadow=false;
 const hallLid=hallReturn(material('#718480',{roughness:.94}),'lid');
 const upper=render(own(new T.PlaneGeometry(hallWidth,hallLength)),hallLid,[midX,4.50,midZ],fixed,[Math.PI/2,0,0]);
 upper.name='dorm-hall-ceiling';upper.castShadow=false;
 for(const x of [HALL.minX+.044,HALL.maxX-.044])box(trim,[x,4.405,midZ],[.088,.19,hallLength],null,fixed);
 hallReturn(hallPaint);
 // Finish the end of each perpendicular partition with the hallway
 // plaster. Stop the ceiling slab at the inside face of the door header,
 // so it cannot share pixels with the wall above the room.
 for(const wall of [...DORM_SHELL_SOLIDS,...DORM_CORRIDOR_SOLIDS,...DORM_CEILINGS]){
  const {id,minY,maxY,minZ,maxZ}=wall;
  const lid=id.startsWith('dorm-ceiling-'),cross=id.endsWith('-west')||id.endsWith('-east');
  const hall=id.startsWith('dorm-hall-')||id.includes('-entry-');
  const z=(minZ+maxZ)/2,y=(minY+maxY)/2,left=wall.maxX<midX;
  let {minX,maxX}=wall;
  // Glass closes the header in the collision shell. Its visible frame
  // stays on the wall when the door swings (BV1LsWj6eEEU 30:10).
  if(id.endsWith('-entry-header'))continue;
  if(id.includes('-entry-')){
   // Only the outside face carries the corridor's yellow paint band.
   const split=(minX+maxX)/2;
   box(plaster,[left?split-.05:split+.05,y,z],[.10,maxY-minY,maxZ-minZ],null,fixed).name=id+'-inside';
   if(left)minX=split;else maxX=split;
  }
  if(cross||lid){
   if(left)maxX-=.20;else minX+=.20;
   if(cross)box(hallPaint,[left?maxX+.10:minX-.10,y,z],[.20,maxY-minY,maxZ-minZ],null,fixed);
  }
  box(lid?ceilingMat:hall?hallPaint:plaster,[(minX+maxX)/2,y,z],[maxX-minX,maxY-minY,maxZ-minZ],null,fixed).name=id;
  if((hall||cross)&&minY===0){
   box(trim,[left?HALL.minX+.015:HALL.maxX-.015,.09,z],[.03,.18,maxZ-minZ],null,fixed);
  }
 }
 // Looking at the lift, the two prints sit beyond room 2's post, over
 // the drinking fountain. The opposite wall carries the tutorial.
 const [pedestal,back]=DORM_FOUNTAIN,waterZ=(pedestal.minZ+pedestal.maxZ)/2;
 for(const [index,key] of ['dormclean','dormday'].entries()){
  const map=typeof Image==='undefined'?new T.Texture():new T.TextureLoader().load(new URL('./assets/posters/'+key+'190.webp',import.meta.url).href);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;textures.add(map);
  const sheet=render(own(new T.PlaneGeometry(.85,1.275)),hallReturn(material('#fff',{map,roughness:.96})),[HALL.maxX-.008,2.04,waterZ-.99+index*.99],fixed,[0,-Math.PI/2,0]);
  sheet.name='dorm-hall-print-'+index;sheet.castShadow=false;
 }
 const levelMap=texture(192,192,c=>{
  c.strokeStyle=c.fillStyle='#1a313c';c.lineWidth=7;
  c.beginPath();c.arc(96,96,86,0,Math.PI*2);c.stroke();
  c.font='bold 86px sans-serif';c.textAlign='center';c.fillText('8F',96,126,146);
 });textures.add(levelMap);
 const level=render(own(new T.PlaneGeometry(.87,.87)),hallReturn(material('#fff',{map:levelMap,transparent:true,depthWrite:false})),[HALL.maxX-.014,2.72,5.69],fixed,[0,-Math.PI/2,0]);
 level.name='dorm-hall-floor-mark';level.castShadow=false;
 const fountain=new T.Group();fountain.name='dorm-hall-drinking-fountain';fixed.add(fountain);
 const caseMat=hallReturn(material('#8a9bab',{roughness:.52,metalness:.09}),'door');
 const trayMat=hallReturn(material('#495b65',{roughness:.41,metalness:.16}),'door');
 for(const bounds of DORM_FOUNTAIN){
  const {minX,maxX,minZ,maxZ,minY,maxY,id}=bounds;
  rounded(caseMat,[(minX+maxX)/2,(minY+maxY)/2,waterZ],[maxX-minX,maxY-minY,maxZ-minZ],.027,null,fountain).name=id;
 }
 const lip=pedestal.maxY,center=(back.minX+pedestal.minX)/2;
 rounded(trayMat,[center,lip+.008,waterZ],[.30,.019,.706],.008,null,fountain);
 for(let j=-4;j<=4;j++)box(caseMat,[center,lip+.021,waterZ+j*.072],[.235,.008,.022],null,fountain);
 rounded(trayMat,[back.minX-.005,1.045,waterZ],[.021,.63,.705],.009,null,fountain);
 for(const side of [-1,1]){
  const z=waterZ+side*.18;
  rounded(caseMat,[back.minX-.08,1.19,z],[.15,.058,.087],.012,null,fountain);
  box(trayMat,[back.minX-.127,1.137,z],[.051,.058,.051],null,fountain);
  box(side===1?hallReturn(material('#b55235'),'door'):trayMat,[back.minX-.01,1.48,z],[.023,.042,.093],null,fountain);
 }
 const hallWood=hallReturn(material('#ac5d35',{roughness:.62}),'cabinet'),inset=hallReturn(material('#603523',{roughness:.75}),'cabinet');
 for(const cab of DORM_HALL_CABINETS){
  const x=(cab.minX+cab.maxX)/2,z=(cab.minZ+cab.maxZ)/2,w=cab.maxX-cab.minX,d=cab.maxZ-cab.minZ;
  const cabinet=new T.Group();cabinet.name=cab.id;fixed.add(cabinet);
  cabinet.position.set(x,0,z);cabinet.rotation.y=w>d?Math.PI:-Math.PI/2;
  const length=Math.max(w,d),depth=Math.min(w,d),step=length/4;
  box(inset,[0,.49,0],[length,.94,depth],null,cabinet);
  box(hallWood,[0,.955,0],[length+.03,.05,depth+.028],null,cabinet);
  for(const [i,n] of [-1.5,-.5,.5,1.5].entries()){
   const u=step*n;
   box(hallWood,[u,.401,depth/2],[step-.014,.63,.018],null,cabinet);
   box(hallWood,[u,.825,depth/2],[step-.014,.17,.018],null,cabinet);
   box(bracket,[u,.825,depth/2+.02],[.122,.023,.028],null,cabinet);
   box(bracket,[u+(i%2?-.12:.12),.59,depth/2+.02],[.026,.12,.022],null,cabinet);
  }
 }
 const cups=[material('#bf645c',{roughness:.58}),material('#637d97',{roughness:.58})];
 const turned=profile=>own(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),20));
 const bottleGeo=turned([[0,0],[.087,0],[.095,.01],[.095,.027],[.091,.033],[.091,.29],[.088,.305],[.074,.326],[.072,.34],[0,.34]]);
 const capGeo=turned([[.074,.322],[.083,.331],[.083,.347],[.066,.35],[.062,.373],[.048,.383],[.048,.397],[.044,.405],[0,.405]]);
 const enamel=material('#c9d6cf',{roughness:.33}),aqua=material('#337ca5',{roughness:.42,metalness:.12});
 for(const surface of [enamel,aqua,...cups])roomBounce(surface);
 const handle=own(new T.TorusGeometry(.07,.012,5,12,Math.PI));
 // BV1otWu6EEu9 00:15–17: a pair of tall cups at the far side of the table,
 // and a cloth hanging from the wall-side rail above the lower pillow.
 const cupGeo=turned([[0,0],[.05,0],[.055,.005],[.062,.163],[.059,.17],[.055,.169],[.049,.012],[0,.012]]);
 const towelGeo=own(new T.PlaneGeometry(.48,.57,16,12)),cloth=towelGeo.attributes.position;
 for(let i=0;i<cloth.count;i++){
  const x=cloth.getX(i),y=cloth.getY(i),v=(.285-y)/.57;
  cloth.setXYZ(i,x,y-.036*(1-(x/.24)**2),(.009+.008*v)*Math.cos(x*38+v)+.028*Math.exp(-((v-.09)**2)/.002));
 }
 towelGeo.computeVertexNormals();
 const doorPaint=material('#aec6c6',{roughness:.7}),doorDark=material('#466e75',{roughness:.68}),doorMetal=material('#b2beb6',{roughness:.44,metalness:.5}),numberGeo=own(new T.PlaneGeometry(.69,.69));
 // Both faces share a single night pane. Cut the vision opening through
 // the paint and trim so a closed leaf still shows the dim space beyond.
 function piercedPanel(width,height,depth,centreY,holeW,holeH){
  const outline=new T.Shape(),hole=new T.Path(),x=width/2,y=height/2;
  outline.moveTo(-x,-y);outline.lineTo(-x,y);outline.lineTo(x,y);outline.lineTo(x,-y);outline.closePath();
  const u=holeW/2,a=centreY-holeH/2,b=centreY+holeH/2;
  hole.moveTo(-u,a);hole.lineTo(u,a);hole.lineTo(u,b);hole.lineTo(-u,b);hole.closePath();
  outline.holes.push(hole);
  return own(new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false}).translate(0,0,-depth/2));
 }
 const doorLeaf=piercedPanel(1.6,3.04,.05,.6,1.07,1.14),doorBead=piercedPanel(1.08,1.15,.076,0,.94,1.01);
 for(const panel of [doorPaint,doorDark,doorMetal,blue])hallReturn(panel,'door');
 // Keep the night bounce on painted metal and fabric, including the
 // thermos and towel. Their detail follows the existing lighting shader.
 for(const m of [doorPaint,doorDark,paint,trim,sashMat,blue,enamel,aqua,...cups])surfaceDetail(m,'enamel');
 for(const m of [bracket,steel,doorMetal])surfaceDetail(m,'steel',1,.72);
 for(const m of [hallWood,inset])surfaceDetail(m,'oak',.50,.43);
 surfaceDetail(endWood,'oak',1.16,.86);
 for(const m of [wood,cupboardWood,tableWood])surfaceDetail(m,'polymer',.6);
 surfaceDetail(curtainMat,'fabric',1.15);
 surfaceDetail(mattressMat,'fabric',.72);
 surfaceDetail(pillowMat,'fabric',.65);
 for(const room of DORM_ROOMS){
  const interior=new T.Group();interior.name='dorm-interior-'+room.id;interior.position.set(room.x,0,room.z);interior.rotation.y=room.yaw;fixed.add(interior);
  const floor=render(floorGeo,floorMat,[0,.009,d/2],interior,[-Math.PI/2,0,0]);floor.name='dorm-terrazzo-floor-'+room.id;floor.castShadow=false;
  // Fill the thickness of the portal with the same floor material.
  box(floorMat,[0,-.015,-.1],[1.6,.04,.2],null,interior);
  for(const x of[-3.085,3.085])box(trim,[x,.09,d/2],[.03,.18,d],null,interior);
  box(trim,[0,.09,d-.015],[w,.18,.03],null,interior);
  for(const x of[-1.95,1.95]){box(trim,[x,.09,.015],[2.3,.18,.03],null,interior);}
  for(const x of[-.835,.835])box(blue,[x,1.53,-.1],[.07,3.06,.25],null,interior);box(blue,[0,3.065,-.1],[1.74,.07,.25],null,interior);
  for(const x of[-.77,.77])box(blue,[x,3.27,-.10],[.06,.36,.20],null,interior);
  box(blue,[0,3.417,-.10],[1.48,.066,.20],null,interior);
  const transom=box(pane,[0,3.242,-.10],[1.48,.284,.012],null,interior);
  transom.name='dorm-transom-'+room.id;transom.castShadow=false;
  for(const x of[-3.075,3.075])box(trim,[x,3.402,d/2],[.05,.096,d],null,interior);
  for(const z of[.026,d-.026])box(trim,[0,3.402,z],[6.10,.096,.052],null,interior);
  // The red plate is visible in the hall opposite the room number.
  const plateX=room.id===2?1.12:-1.12;
  box(signalPlate,[plateX,1.61,-.217],[.14,.19,.034],null,interior);
  box(doorMetal,[plateX,1.64,-.239],[.075,.028,.012],null,interior);
  const windowGroup=new T.Group();windowGroup.name='dorm-end-window-'+room.id;windowGroup.position.set(0,1.99,d-.13);interior.add(windowGroup);
  box(blue,[0,0,0],[4.56,2.21,.12],null,windowGroup);
  for(const x of[-1.65,-.55,.55,1.65]){
   box(pane,[x,-.27,-.073],[1.045,1.51,.025],null,windowGroup).castShadow=false;
   box(pane,[x,.795,-.073],[1.045,.47,.025],null,windowGroup).castShadow=false;
  }
  for(const x of[-1.1,0,1.1])box(sashMat,[x,0,-.103],[.045,2.12,.04],null,windowGroup);
  box(sashMat,[0,.523,-.106],[4.47,.045,.045],null,windowGroup);
  box(paint,[0,-1.126,-.03],[4.70,.07,.28],null,windowGroup);
  for(const x of[-2.34,2.34])render(curtainGeo,curtainMat,[x,-.08,-.21],windowGroup);
  for(const x of[-.058,.058]){
   box(sashMat,[x,-.25,-.115],[.05,.19,.047],null,windowGroup);
   box(steel,[x,-.25,-.149],[.024,.116,.027],null,windowGroup);
  }
  box(shadowTrim,[0,1.099,-.092],[4.61,.07,.092],null,windowGroup);
  box(steel,[0,1.24,-.16],[5.39,.035,.035],null,windowGroup);
  const table=new T.Group();table.name='dorm-centre-table-'+room.id;table.position.set(0,0,DORM_TABLE_Z);interior.add(table);
  rounded(tableWood,[0,.7575,0],[1.02,.045,1.44],.009,null,table);
  for(const x of[-.445,.445])for(const z of[-.65,.65])box(paint,[x,.3675,z],[.044,.735,.044],null,table);
  // High apron with a clear opening underneath (BV1KPCyzhEmT 06:41).
  for(const x of[-.445,.445])box(paint,[x,.684,0],[.036,.102,1.26],null,table);
  for(const z of[-.65,.65])box(paint,[0,.684,z],[.85,.102,.036],null,table);
  render(bottleGeo,enamel,[-.24,.78,-.28],table).name='dorm-thermos-'+room.id;
  render(capGeo,aqua,[-.24,.78,-.28],table);
  render(handle,aqua,[-.325,.98,-.28],table,[0,0,Math.PI/2]);
  for(const [i,x] of [.12,.30].entries())render(cupGeo,cups[i],[x,.78,.40-i*.08],table).name='dorm-cup-'+room.id+'-'+i;
  const unitZ=DORM_BUNK_ROWS[0];
  rounded(lampMat,[-2.96,3.212,unitZ],[.25,.33,1.21],.03,null,interior).name='dorm-air-conditioner-'+room.id;
  box(shadowTrim,[-2.835,3.107,unitZ],[.024,.078,1.055],null,interior);
  box(paint,[-2.809,3.098,unitZ],[.05,.014,1.01],[0,0,-.30],interior);
  box(steel,[-2.832,3.184,unitZ],[.008,.009,1.16],null,interior);
  for(const x of[-1.03,1.03]){
   box(paint,[x,3.405,d/2],[.23,.07,1.29],null,interior);
   box(shadowTrim,[x,3.362,d/2],[.203,.016,1.17],null,interior);
   for(const dx of[-.059,.059])box(lampMat,[x+dx,3.343,d/2],[.038,.028,1.12],null,interior);
  }
  // Number plaque stays on the wall when the door swings, as in the reference.
  const numberMap=texture(256,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle=c.fillStyle='#fcfff6';c.beginPath();c.arc(w/2,h/2,116,0,Math.PI*2);c.lineWidth=8;c.stroke();c.font='bold 166px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(room.id),w/2,h/2+5);});textures.add(numberMap);
  render(numberGeo,hallReturn(material('#fff',{map:numberMap,transparent:true,roughness:.84,depthWrite:false}),'number'),[room.id===2?-1.22:1.22,2.33,-.214],interior,[0,Math.PI,0]).name='dorm-number-'+room.id;
  const pose=dormDoorPose(room.id),hinge=new T.Group();hinge.name='dorm-room-door-hinge-'+room.id;hinge.position.set(pose.x,pose.y,pose.z);hinge.rotation.y=pose.angle;group.add(hinge);
  const panel=render(doorLeaf,doorPaint,[.8,1.52,0],hinge);panel.name='dorm-room-door-'+room.id;
  render(doorBead,doorDark,[.8,2.12,0],hinge);
  box(pane,[.8,2.12,0],[.94,1.01,.012],null,hinge).castShadow=false;
  for(const side of[-1,1]){
   box(doorDark,[.8,.53,side*.029],[1.19,.57,.016],null,hinge);box(doorPaint,[.8,.53,side*.042],[1.06,.44,.012],null,hinge);
   rounded(doorMetal,[1.42,1.12,side*.063],[.06,.25,.06],.012,null,hinge);rounded(doorDark,[1.34,1.16,side*.10],[.2,.035,.04],.009,null,hinge);
  }
  hinge.traverse(o=>{o.userData.animated=true;o.userData.interaction='dorm-door';o.userData.roomId=room.id;});
  doors.set(room.id,{group:hinge,panel,target:hinge,open:1});
 }
 const screwGeo=own(new T.CylinderGeometry(.018,.018,.008,8)),pickGeo=own(new T.BoxGeometry(2.27,.10,1.18)),pickMaterial=new T.MeshBasicMaterial({visible:false});materials.add(pickMaterial);
 const beds=new Map(),cabinets=new Map();
 // The visible cabinet is baked into the shell. Keep a separate pick hull
 // in the bed frame so the open door can also be shut from the shelf.
 const cupboardHull=own(new T.BoxGeometry(DORM_CABINET.width,DORM_CABINET.height,DORM_CABINET.depth));
 // Each ring describes height, inset from the side and the cloth's tonal
 // variation. The seam is part of the fabric, including around each corner.
 function bedding(width,depth,radius,profile){
  const pos=[],uv=[],colors=[],indices=[];
  const top=profile[profile.length-1][0],count=16;
  for(const [row,[y,inset,tone]] of profile.entries()){
   for(let i=0;i<count;i++){
    const angle=(Math.floor(i/4)+i%4/3)*Math.PI/2,nx=Math.cos(angle),nz=Math.sin(angle);
    const r=Math.max(.014,radius-inset*.4);
    const x=(i<4||i>=12?1:-1)*(width/2-inset-r)+nx*r;
    const z=(i<8?1:-1)*(depth/2-inset-r)+nz*r;
    pos.push(x,y,z);
    // Continue the plaid down the vertical faces in metres, so the same
    // check keeps its size across the top, the rolled rim and the side.
    const repeat=width>1?.80:1;
    uv.push(repeat*(x+nx*(top-y)),repeat*(z+nz*(top-y)));
    colors.push(tone,tone,tone);
    if(row){
     const a=(row-1)*count+i,b=(row-1)*count+(i+1)%count;
     indices.push(a,a+count,b,b,a+count,b+count);
    }
   }
  }
  const last=(profile.length-1)*count;
  for(let i=1;i<count-1;i++)indices.push(0,i,i+1,last,last+i+1,last+i);
  const geo=own(new T.BufferGeometry());
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
 }
 const mattressGeo=bedding(2.34,1.23,.062,[
  [-.166,.018,.57],[-.144,.004,.72],[-.017,0,1],[.026,.002,1.12],[.051,.011,1],
  [.059,.009,.65],[.065,.002,1.34],[.077,.009,1.16],[.09,.039,1]
 ]);
 const pillowGeo=bedding(DORM_PILLOW.width,DORM_PILLOW.depth,.095,[
  [-DORM_PILLOW.height/2,.098,.46],[-.036,.045,.58],[-.018,.024,.65],[-.002,0,1.26],
  [.005,.013,.73],[.022,.019,.88],[.048,.046,1.02],[.063,.089,1.08],[DORM_PILLOW.height/2,.123,1]
 ]);
 // Ease the timber edges and run the grain along each member. Both cross
 // sections and lengths stay within the ladder's existing collision boxes.
 function ladderTimber(width,depth,length,horizontal){
  const x=width/2,y=depth/2,r=.006;
  const shape=new T.Shape([[-x+r,-y],[x-r,-y],[x,-y+r],[x,y-r],[x-r,y],[-x+r,y],[-x,y-r],[-x,-y+r]].map(([a,b])=>new T.Vector2(a,b)));
  const geo=own(new T.ExtrudeGeometry(shape,{depth:length,bevelEnabled:false}));
  const {position,uv}=geo.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.25+position.getX(i)+position.getY(i),position.getZ(i));
  geo.translate(0,0,-length/2);
  return horizontal?geo.rotateY(Math.PI/2):geo.rotateX(-Math.PI/2);
 }
 // Looking up from the aisle should still select the last rung and both
 // stiles. Start above the first rung so aiming down stays unambiguous.
 const ladderBottom=DORM_RUNGS[1]-.12,ladderTop=DORM_RUNGS.at(-1)+.30;
 const ladderPick=own(new T.BoxGeometry(.58,ladderTop-ladderBottom,.13));
 const upright=ladderTimber(.07,.09,2.86,false),tread=ladderTimber(.12,.07,.50,true);
 for(const b of DORM_BUNKS){
  const frame=new T.Group();frame.name='dorm-bunk-'+b.id;frame.position.set(b.x,0,b.z);frame.rotation.y=b.yaw;fixed.add(frame);
  // Open long sides and one crossbar at each end of the bunks, visible
  // from both the door and opposite upper bed (BV1KPCyzhEmT, 06:41, 07:29).
  for(const x of[-1.22,1.22])for(const z of[-.65,.65]){timberBox([x,1.5175,z],[.12,2.985,.10],null,frame);box(endWood,[x,.05,z],[.125,.10,.105],null,frame);}
  for(const level of[0,1]){
   const bed=DORM_BEDS[b.id*2+level],base=bed.supportHeight-.64;
   // Keep the long axis of the timber texture parallel to each rail.
   for(const z of[-.65,.65])timberBox([0,.404+base,z],[.066,2.46,.070],[0,0,Math.PI/2],frame);
   for(const x of[-1.22,1.22]){timberBox([x,.404+base,0],[.10,1.30,.066],[Math.PI/2,0,0],frame);timberBox([x,.955+base,0],[.10,1.30,.095],[Math.PI/2,0,0],frame);}
   // Exposed timber slats below the padded surface (28:50, looking up).
   for(let i=0;i<9;i++)box(endWood,[(i-4)*.264,.402+base,0],[.104,.038,1.23],null,frame);
   render(mattressGeo,mattressMat,[0,.55+base,0],frame).name='dorm-mattress-'+bed.id;
   const p=DORM_PILLOW,cy=bed.supportHeight+p.aboveMattress;
   render(pillowGeo,pillowMat,[p.x,cy,p.z],frame).name='dorm-pillow-'+bed.id;
   const target=new T.Group();target.name='dorm-bed-target-'+bed.id;target.userData={animated:true,bedId:bed.id,seatId:bed.id,interaction:'bed',kind:'dorm'};group.add(target);
   const mattressTarget=render(pickGeo,pickMaterial,[b.x,bed.supportHeight-.05,b.z],target);mattressTarget.rotation.y=b.yaw;
   // The visible ladder provides aisle access to the upper bunk; the solid
   // platform otherwise correctly occludes a target inside the mattress.
   if(level){
    const ladder=dormPoint(b,.885,.86);
    const access=render(ladderPick,pickMaterial,[ladder.x,(ladderBottom+ladderTop)/2,ladder.z],target);
    access.rotation.y=b.yaw;access.name='dorm-upper-ladder-target-'+bed.id;access.userData={...target.userData};
   }
   const seatTarget=new T.Object3D();seatTarget.name='dorm-seat-anchor-'+bed.id;seatTarget.position.set(bed.x,bed.supportHeight,bed.z);group.add(seatTarget);
   const lieTarget=new T.Object3D();lieTarget.position.set(bed.lieX,bed.supportHeight,bed.lieZ);lieTarget.rotation.y=bed.lieYaw;group.add(lieTarget);
   const exitTarget=new T.Object3D();exitTarget.position.set(bed.exitX,0,bed.exitZ);group.add(exitTarget);
   beds.set(bed.id,{...bed,group:frame,target,bed:target,seatTarget,lieTarget,exitTarget});
  }
  for(const x of[.63,1.14])render(upright,wood,[x,1.43,.745],frame);
  for(const y of DORM_RUNGS)render(tread,wood,[.885,y,.745],frame);
  if(b.row===0)render(towelGeo,curtainMat,[DORM_PILLOW.x,1.979,-.598],frame).name='dorm-towel-'+b.id;
  for(const z of[-.705,.705])for(const x of[-1.22,1.22])for(const y of[1.015,2.265,2.785])render(screwGeo,bracket,[x,y,z],frame,[Math.PI/2,0,0]);
 }
 for(const bed of DORM_BEDS){
  const c=DORM_CABINET,y=bed.cabinetY,cabinet=new T.Group();cabinet.name='dorm-cabinet-'+bed.id;cabinet.position.set(bed.cabinetX,y,bed.cabinetZ);cabinet.rotation.y=bed.cabinetYaw;fixed.add(cabinet);
  timberBox([0,c.height/2,-c.depth/2+.017],[c.width,c.height,.034],null,cabinet,cupboardWood);
  for(const x of[-c.width/2+.017,c.width/2-.017])timberBox([x,c.height/2,.017],[.034,c.height,c.depth-.034],null,cabinet,cupboardWood);
  for(const dy of DORM_SHELVES)timberBox([0,dy+.017,.017],[c.width-.068,.034,c.depth-.034],null,cabinet,cupboardWood);
  const pose=dormCabinetDoorPose(bed.id),door=new T.Group();
  door.name='dorm-cabinet-slide-'+bed.id;door.position.set(pose.x,pose.y,pose.z);door.rotation.y=pose.angle;group.add(door);
  const panel=timberBox([0,c.height/2,0],[c.width,c.height,c.doorDepth],null,door,cupboardWood);
  panel.name='dorm-cabinet-door-'+bed.id;
  panel.userData={animated:true,bedId:bed.id,seatId:bed.id,cabinetId:bed.id,interaction:'cabinet'};
  // Keep the pull at a fixed offset above the moving lower edge.
  for(const x of[-.088,.088])box(bracket,[x,c.height*.44,.027],[.019,.024,.027],null,door);
  rounded(bracket,[0,c.height*.44,.041],[.213,.030,.024],.008,null,door);
  door.traverse(o=>{o.userData.animated=true;});
  const foodAnchor=new T.Group();foodAnchor.name='dorm-food-anchor-'+bed.id;foodAnchor.position.set(bed.cabinetX,bed.foodY,bed.cabinetZ);foodAnchor.rotation.y=bed.cabinetYaw;group.add(foodAnchor);
  // The inventory consumes shelf offsets relative to foodAnchor. Passing
  // its world height a second time placed the first item above the cupboard.
  const foodAnchors=DORM_SHELVES.slice(0,-1).map(dy=>{const anchor=new T.Object3D();anchor.position.set(0,dy,.017);foodAnchor.add(anchor);return anchor;});
  const bodyTarget=render(cupboardHull,pickMaterial,[bed.cabinetX,y+c.height/2,bed.cabinetZ],group);
  bodyTarget.name='dorm-cupboard-hit-'+bed.id;
  bodyTarget.rotation.y=bed.cabinetYaw;
  bodyTarget.castShadow=bodyTarget.receiveShadow=false;
  bodyTarget.userData={...panel.userData,dormCabinetTarget:true};
  const shelfSpace={width:c.width-.068,depth:c.depth-.034,height:DORM_SHELVES[1]-.034,maxScale:1.92};
  cabinets.set(bed.id,{shelfSpace,group:cabinet,door,panel,bodyTarget,target:panel,foodAnchor,foodAnchors,open:0,openness:0,bedId:bed.id,solids:()=>dormCabinetDoorSolids(bed.id,cabinets.get(bed.id).open)});
 }
 fixed.traverse(o=>{if(o.isMesh&&!geometries.has(o.geometry))borrowed.add(o.geometry);});
 if(bakeStatic){bakeStatic(fixed);fixed.traverse(o=>{if(o.isMesh&&!borrowed.has(o.geometry))geometries.add(o.geometry);});}
 let disposed=false;
 return{group,beds,seats:beds,cabinets,doors,solids:DORM_SOLIDS,walkSolids:DORM_WALK_SOLIDS,
  update(state={},dt=0){
   if(disposed)return;const people=[...(state.students||[]),...(state.player?[state.player]:[])];
   for(const[id,door]of doors){door.open=stateValue(state.dormDoors,id,1);door.group.rotation.y=dormDoorPose(id,door.open).angle;}
   for(const[id,c]of cabinets){
    const local=(state.player?.bedId??state.player?.seatId)===id&&state.player?.seated&&state.drawer?.open,remote=people.some(p=>(p.bedId??p.seatId)===id&&p.seated&&(p.drawerOpen??p.drawer?.open));const cabinetState=stateValue(state.dormCabinets,id,!!(local||remote));
    const next=typeof cabinetState==='number'?cabinetState:damp(c.open,cabinetState?1:0,dt);
    if(next===c.open)continue;
    c.openness=c.open=next;
    const pose=dormCabinetDoorPose(id,c.open);
    c.door.position.y=pose.y;
    c.panel.position.y=pose.height/2;
    c.panel.scale.y=pose.height;
   }
  },
  dynamicSolids(){return[...[...cabinets].flatMap(([id,c])=>dormCabinetDoorSolids(id,c.open)),...[...doors].flatMap(([id,d])=>dormDoorSolids(id,d.open))];},
  dispose(){if(disposed)return;disposed=true;group.removeFromParent();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();}
 };
}
