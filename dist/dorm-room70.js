import {streamedMap} from './streamed-map456.js?v=campus-456&rev=456';
import {hallPrintTexture,hallPrintUV} from './hall-signs448.js?v=campus-448&rev=450';
import {circuits} from './dorm-lighting439.js?v=campus-439&rev=461';
import {DORM_SWITCHES} from './dorm-switch439.js?v=campus-439&rev=461';
import {createSchoolDoorLeaf} from './school-door-leaf393.js?v=campus-393&rev=462';
import {createWallFinish,DORM_SKIRT} from './wall-finish190.js?v=campus-296&rev=450';
import * as T from './vendor/three.module.js';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import {HALL} from './campus-ends.js?v=campus-101&rev=461';
import {DORM_FOUNTAIN,DORM_RATING_FOUNTAIN,DORM_BENCH_PARTS,DORM_CHAIR_PARTS,DORM_CHAIR,DORM_LOCKER,dormNumberOffset,DORM_BOARD} from './dorm-layout70.js?v=campus-299&rev=461';
import {BED_REST,DORM_BUNKS,DORM_BEDS,DORM_SEATS,DORM_SOLIDS,DORM_WALK_SOLIDS,DORM_PILLOW,DORM_CABINET,DORM_RUNGS,DORM_SHELVES,DORM_ROOM_BOUNDS,DORM_WINDOW,DORM_ROOMS,DORM_SHELL_SOLIDS,DORM_CORRIDOR_SOLIDS,DORM_CEILINGS,DORM_HALL_CABINETS,DORM_TABLE_Z,DORM_BUNK_ROWS,dormDoorPose,dormDoorSolids,dormPoint,dormCabinetDoorPose,dormCabinetDoorSolids} from './dorm-layout70.js?v=campus-299&rev=461';
export * from './dorm-layout70.js?v=campus-299&rev=461';

const stateValue=(source,id,fallback)=>{const entry=source instanceof Map?source.get(id):source?.[id];return entry==null?fallback:typeof entry==='number'?Math.max(0,Math.min(1,entry)):typeof entry==='object'?!!entry.open:!!entry;};
const damp=(a,b,dt)=>a+(b-a)*(1-Math.exp(-10*Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0))));
export function createDormRoom({hallPrint=null,schoolPrint=null,parent,box,rounded,mat,texture,bakeStatic,finishes={},boardInk}){
 const group=new T.Group();group.name='dorm-classroom-furniture';parent.add(group);
 const fixed=new T.Group();fixed.name='dorm-fixed-furniture';group.add(fixed);
 const geometries=new Set(),materials=new Set(),textures=new Set(),borrowed=new Set();
 const own=g=>(geometries.add(g),g),material=(c,o={})=>{const m=mat(c,o);materials.add(m);return m;};
 const render=(g,m,p,root=fixed,r=null)=>{const o=new T.Mesh(g,m);o.position.set(...p);if(r)o.rotation.set(...r);o.castShadow=o.receiveShadow=true;root.add(o);return o;};
 // Stream one set for all four rooms when this floor is first prepared.
 // Keep the fallback if a request fails. Never change the source of a
 // cloned fallback, since the other maps still share it.
 let disposed=false;
 const loader=typeof Image!=='undefined'&&typeof document!=='undefined'?new T.ImageLoader():null;
 function tile(file,color,u,v,fallback){
  const map=fallback?.clone()||texture(2,2,c=>{c.fillStyle=color;c.fillRect(0,0,2,2);});
  textures.add(map);
  map.name=file;map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
  map.offset.set(0,0);map.repeat.set(u,v);map.anisotropy=4;
  loader?.load(new URL('./assets/materials/'+file,import.meta.url).href,image=>{
   if(disposed)return;
   // A fallback might already be resident with a different texture size.
   // Upload to new storage and swap every user of this tile together.
   const next=new T.Texture(image);
   next.name=map.name;next.colorSpace=map.colorSpace;
   next.wrapS=map.wrapS;next.wrapT=map.wrapT;
   next.repeat.copy(map.repeat);next.anisotropy=map.anisotropy;
   for(const m of materials)if(m.map===map)m.map=next;
   next.needsUpdate=true;
   textures.add(next);textures.delete(map);map.dispose();
  });
  return map;
 }
 const woodMap=tile('dorm-ash393.webp','#d9cbb4',1.46,.81);
 const plaidMap=tile('dorm-linen393.webp','#aba79d',1,1,finishes.cloth);
 const tableWood=material('#a56f53',{map:woodMap,roughness:.44});
 const wood=material('#efe3d7',{map:woodMap,roughness:.56}),cupboardWood=material('#b3aaa8',{map:woodMap,roughness:.53}),endWood=material('#927b63',{roughness:.71}),bracket=material('#55594f',{metalness:.38,roughness:.55});
 // The frame rails share their local Y axis with the posts even when
 // rotated. Author their UVs in metres before the room is batched. Cache
 // one UV layout per section without touching the global unit box.
 const timberSections=new Map();
 function timberBox(position,size,rotation,parent,finish=wood){
  const mesh=box(finish,position,size,rotation,parent),key=size.join(',');
  if(!timberSections.has(key)){
   // Cut a narrow bevel into the existing envelope. Normals are stored
   // in unit-box space so they remain round after the nonuniform scale.
   // The shutter moves along Y, so its corners only turn in XZ.
   const rail=finish===wood,slide=size[2]===DORM_CABINET.doorDepth;
   const r=rail?.0045:.0025,ends=slide||rail?1:3;
   const geo=own(new T.BoxGeometry(1,1,1,3,ends,3)),{position,normal,uv}=geo.attributes;
   const faceUV=(t,length)=>t<.01?-r:t>.99?length+r:t<.5?0:length;
   for(let i=0;i<uv.count;i++){
    const span=Math.abs(normal.getX(i))>.5?size[2]:size[0];
    const run=Math.abs(normal.getY(i))>.5?size[2]:size[1];
    uv.setXY(i,faceUV(uv.getX(i),span),ends===1?uv.getY(i)*run:faceUV(uv.getY(i),run));
    if(ends===1&&Math.abs(normal.getY(i))>.5){
     // The end-grain caps have the same outline but a flat top normal.
     uv.setY(i,faceUV(uv.getY(i),run));
    }
    const p=new T.Vector3().fromBufferAttribute(position,i);
    const axis=new T.Vector3(Math.abs(p.x)>.49?Math.sign(p.x):0,ends===3&&Math.abs(p.y)>.49?Math.sign(p.y):0,Math.abs(p.z)>.49?Math.sign(p.z):0).normalize();
    const inset=(v,n,length)=>Math.sign(v)*(.5-r/length)+n*r/length;
    position.setXYZ(i,inset(p.x,axis.x,size[0]),ends===1?p.y:inset(p.y,axis.y,size[1]),inset(p.z,axis.z,size[2]));
    if(ends===3||Math.abs(normal.getY(i))<.5){
     axis.set(axis.x*size[0],axis.y*size[1],axis.z*size[2]).normalize();
     normal.setXYZ(i,axis.x,axis.y,axis.z);
    }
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
 const floorMap=tile('dorm-floor393.webp','#aba79d',4,6,finishes.floor);
 const plasterMap=tile('dorm-plaster393.webp','#dfdaca',1,1);
 const plaster=material('#f9fcff',{map:plasterMap,roughness:.92}),trim=material(DORM_SKIRT.color,{roughness:.72}),paint=material('#a8bdb9',{roughness:.62}),steel=material('#a2b0a6',{metalness:.28,roughness:.55}),blue=material('#497d83',{roughness:.68}),curtainMat=material('#43878b',{roughness:.96,side:T.DoubleSide});
 const doors=new Map();
 const shadowTrim=material('#32484b',{roughness:.75});
 const drape=DORM_WINDOW.curtain;
 const sillTop=DORM_WINDOW.sillY+DORM_WINDOW.sillHeight/2;
 const heading=drape.y+drape.height/2,hem=sillTop+drape.drop+.014;
 const clothHeight=heading-hem;
 const curtainGeo=own(new T.PlaneGeometry(drape.width,clothHeight,36,6));
 const pleats=curtainGeo.attributes.position;
 for(let i=0;i<pleats.count;i++){
  const x=pleats.getX(i),y=pleats.getY(i),drop=.5-y/clothHeight;
  const fold=Math.cos(x*61.8+.7*drop);
  pleats.setXYZ(i,x*(.93+(drape.flare-.93)*drop),y+drape.drop*drop*fold,drape.wave*fold);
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
 // Compress only the direct beam on close surfaces. Scale by incident
 // light, before the final tone curve, so the pale grain and the dark
 // lines inside the same pool of light stay distinguishable.
 // The teacher is adapted to the bright spot. Students in the same
 // room retain their night vision; the projected direct light is shared.
 const nightVision={value:1};
 const torchResponse=`
    float incident=reflectedLight.directDiffuse.g/max(.045,diffuseColor.g);
    float falloff=inversesqrt(1.+.11*incident*incident);
    reflectedLight.directDiffuse*=falloff;
    reflectedLight.directSpecular*=falloff;`;
 function roomBounce(surface,table=false){
  surface.onBeforeCompile=shader=>{
   shader.uniforms.dormPortals={value:portals};
   shader.uniforms.nightVision=nightVision;
   if(surface===plaster){
    // Project the limewash continuously in metres across unequal wall
    // sections. All four rooms are axis-aligned after static batching.
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
     vec4 wp=vec4(position,1.);
     vec3 wn=normal;
     #ifdef USE_INSTANCING
      wp=instanceMatrix*wp;
      wn=mat3(instanceMatrix)*wn;
     #endif
     vec3 xyz=(modelMatrix*wp).xyz;
     vec3 axis=abs(normalize(mat3(modelMatrix)*wn));
     vMapUv=(axis.y>.5?xyz.xz:(axis.x>.5?xyz.zy:xyz.xy))*.78;`);
   }
   if(surface===cupboardWood||surface===wood){
    // Tinted satin finish. Keep ash pores visible in the beam without
    // turning the whole cupboard into alternating bright and dark lines.
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     vec3 ashMean=vec3(.737,.624,.488);
     diffuseColor.rgb=diffuse*mix(ashMean,sampledDiffuseColor.rgb,${surface===cupboardWood?'.32':'.65'});`);
   }
   if(surface===wood||surface===cupboardWood||table){
    // Varnish is slightly duller in the pores. Keep this response tied
    // to the same grain sample even as the cupboard slides up.
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     roughnessFactor=clamp(roughnessFactor+(.56-sampledDiffuseColor.g)*.46,.32,.84);`);
   }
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
     // Keep the actual yarn crossings and dyed checks. Only the side
     // ticking and edge binding differ from the printed upper sheet.
     float yarn=dot(diffuseColor.rgb,vec3(.24,.61,.15));
     vec3 check=diffuseColor.rgb*vec3(.81,.88,1.01)*mix(.48,1.,smoothstep(.15,.67,yarn));
     float sideBand=smoothstep(.025,.051,belowTop);
     float piping=1.-smoothstep(.002,.007,abs(belowTop-.029));
     // Warp stripes run vertically around both ends. Filter out threads
     // smaller than one screen pixel, retaining the wider dyed bands.
     float warp=(abs(dormLocal.x)+dormLocal.z)*11.;
     float thread=cos(6.283185*warp)*(1.-smoothstep(.16,.48,fwidth(warp)));
     vec3 linen=vec3(.50,.56,.59)*(.57+.54*yarn+.11*thread);
     diffuseColor.rgb=mix(mix(check,linen,sideBand),vec3(.012,.021,.025),piping);
     diffuseColor.rgb*=1.-.72*smoothstep(.214,.246,belowTop);`);
   }
   shader.fragmentShader='uniform float nightVision; varying vec3 dormLocal;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
    ${torchResponse}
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
    float bedShadow=1.-${surface===plaster?'.35':'.69'}*shade*underShelf;
    bounce*=bedShadow;
    reflectedLight.indirectDiffuse*=bedShadow;
    ${surface===mattressMat?`
     // The head switches ends on the opposite wall. Derive contact
     // from the real pillow footprint, in the same mirrored room frame.
     float along=dormLocal.z+sign(dormLocal.x)*${Math.abs(DORM_PILLOW.x)};
     float pillowEnd=min(abs(along-${DORM_BUNK_ROWS[0]}),abs(along-${DORM_BUNK_ROWS[1]}));
     vec2 dist=vec2(pillowEnd,abs(abs(dormLocal.x)-${rowX}))-vec2(${DORM_PILLOW.width*.42},${DORM_PILLOW.depth*.42});
     float beddingAO=mix(.32,1.,smoothstep(.0,.14,length(max(dist,vec2(0.)))));
     float underFace=clamp(-dot(normal,viewMatrix[1].xyz),0.,1.);
     float ticking=(1.-upwards)*(1.-underFace);
     bounce+=vec3(.151,.172,.164)*ticking*(.67+.33*windowSide);
     // Occlusion where the sheet turns down against the wall and posts.
     float edgeAO=1.-.64*smoothstep(2.44,2.85,abs(dormLocal.x));
     beddingAO*=edgeAO*mix(1.,.18,underFace);
     bounce*=beddingAO*mix(1.,.87,upwards);
     bounce+=vec3(.016,.029,.026)*upwards*beddingAO*(1.-smoothstep(.0,.60,abs(lower)));
     reflectedLight.indirectDiffuse*=beddingAO;
     reflectedLight.directDiffuse*=beddingAO;
     // The broad fill from the lamp softens dark checks on the lit fabric.
     float glare=smoothstep(.25,2.8,incident);
     reflectedLight.directDiffuse+=vec3(.19,.17,.14)*glare*beddingAO*(.25+.75*upwards);`:''}
    ${surface===wood?`
     float wall=smoothstep(2.42,3.09,abs(dormLocal.x));
     // A shallow return lights the varnished tops, not the undersides.
     float front=abs(dot(normal,viewMatrix[0].xyz));
     float down=clamp(-dot(normal,viewMatrix[1].xyz),0.,1.);
     bounce*=mix(.22,.085,wall)*(.67+.33*front);
     bounce+=vec3(.075,.079,.065)*upwards*(.47+.53*windowSide);
     // Grazing reflection on the eased end of a cross rail.
     float rim=1.-abs(dot(normal,normalize(vViewPosition)));
     bounce+=vec3(.015,.018,.017)*rim*rim*(.12+.88*upwards);
     bounce*=.32+.68*smoothstep(.19,1.56,dormLocal.y);
     reflectedLight.indirectDiffuse*=mix(.51,.13,down);`:''}
    ${surface===cupboardWood?`
     // Fold the mirrored cupboard banks into a shared shelf cross section.
     float inward=abs(dormLocal.x)-${rowX-DORM_CABINET.z-DORM_CABINET.depth*.5};
     float level=abs(abs(dormLocal.y-${DORM_CABINET.bottom+DORM_CABINET.height*.5+DORM_CABINET.levelStep*.5})-${DORM_CABINET.levelStep*.5});
     float face=abs(dot(normal,viewMatrix[0].xyz));
     float recess=smoothstep(.0,.34,inward);
     float shadeInside=mix(1.,.115,recess);
     if(inward<-.001){
      // The sliding door's UV origin follows its lower edge. Detail at
      // the pull therefore retracts with the handle instead of stretching.
      vec2 shutter=vMapUv/vec2(1.46,.81);
      vec2 handle=abs(shutter-vec2(${DORM_CABINET.width*.5},${DORM_CABINET.height*.44-.012}));
      float pull=length(max(handle-vec2(.090,.004),vec2(0.)));
      float lip=min(min(shutter.x,${DORM_CABINET.width}-shutter.x),shutter.y);
      float bevel=(1.-smoothstep(.001,.006,lip))*(1.-face);
      shadeInside*=mix(.24,1.,smoothstep(.0,.032,pull));
      bounce+=vec3(.034,.033,.028)*bevel;
     }else{
      // Inside corners of the back, dividers and side panels. Exclude
      // the surface's own plane when measuring the adjacent obstruction.
      float along=abs(dot(normal,viewMatrix[2].xyz));
      float sideGap=mix(max(0.,.206-rows),1.,face);
      float shelfGap=mix(max(0.,min(level-.017,.256-level)),1.,abs(dot(normal,viewMatrix[1].xyz)));
      float rearGap=mix(max(0.,.346-inward),1.,along);
      float corner=smoothstep(.002,.084,min(sideGap,min(shelfGap,rearGap)));
      float outer=step(.221,rows)*face;
      shadeInside=mix(shadeInside*(.36+.64*corner),mix(1.,.68,recess),outer);
      shadeInside=mix(1.,shadeInside,smoothstep(.0,.021,inward));
     }
     float cabinetAO=shadeInside*(1.-.14*face);
     float exposed=1.-smoothstep(.0,.043,inward);
     bounce+=vec3(.014,.017,.007)*exposed+vec3(.019,.017,.013)*upwards;
     bounce+=vec3(.011,.012,.012)*face;
     bounce=(bounce+vec3(.0,.0,.006))*cabinetAO;
     reflectedLight.indirectDiffuse*=cabinetAO;
     reflectedLight.indirectSpecular*=cabinetAO;
     reflectedLight.directDiffuse*=mix(.52,1.,shadeInside);`:''}
    ${table?`
     vec2 point=dormLocal.xz-vec2(0.,${DORM_TABLE_Z});
     vec2 extent=point/vec2(.51,.72);
     float pool=1.-smoothstep(.02,1.63,dot(extent,extent));
     bounce+=vec3(.28,.13,.08)*pool*upwards;
     float flask=length(point-vec2(-.24,-.28));
     float cup=min(length(point-vec2(.12,.40)),length(point-vec2(.30,.32)));
     float contact=min(smoothstep(.076,.177,flask),smoothstep(.027,.080,cup));
     float occlusion=mix(.26,1.,contact);
     reflectedLight.directDiffuse*=occlusion;
     reflectedLight.indirectDiffuse*=occlusion;
     bounce*=occlusion;`:''}
    ${surface===paint?`
     // Off-white legs catch the pool of light reaching the centre table.
     float apron=(1.-smoothstep(.55,.80,abs(dormLocal.x)))*(1.-smoothstep(.73,.92,abs(dormLocal.z-${DORM_TABLE_Z})));
     reflectedLight.directDiffuse*=1.+.55*apron;`:''}
    ${surface===ceilingMat?`
     float rim=min(${w*.5}-abs(dormLocal.x),min(dormLocal.z,${d}-dormLocal.z));
     bounce=vec3(.126,.132,.133)*(.59+.57*windowSide)*(.15+.85*smoothstep(.0,.66,rim));
     reflectedLight.indirectDiffuse*=.43;
     reflectedLight.directDiffuse*=1.48;`:''}
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*bounce;
    ${surface===plaster?`
     float ceilingFade=1.-.88*smoothstep(2.92,3.45,dormLocal.y);
     reflectedLight.indirectDiffuse*=ceilingFade;
     // Indirect light catches the wall above both bunks. The cabinet
     // shadow falls away from the entrance, on the wall, not the shutter.
     float rowDist=rows;
     float levelDist=abs(dormLocal.y-${DORM_CABINET.bottom+DORM_CABINET.height*.5});
     levelDist=min(levelDist,abs(dormLocal.y-${DORM_CABINET.bottom+DORM_CABINET.levelStep+DORM_CABINET.height*.5}));
     float shelfDist=length(max(vec2(0.),vec2(rowDist,levelDist)-vec2(${DORM_CABINET.width*.5},${DORM_CABINET.height*.5})));
     float wallLight=(.15+.85*nearWall)*(1.-.39*smoothstep(.14,.71,levelDist));
     // A diffuse pool on the plaster, broadest beside the window.
     wallLight*=.44+.56*smoothstep(.19,1.27,rowDist);
     reflectedLight.indirectDiffuse*=mix(.29,1.,nearWall);
     reflectedLight.indirectDiffuse*=1.-.18*smoothstep(.0,1.1,dormLocal.z-${DORM_BUNK_ROWS[1]});
     reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.037,.046,.038)*wallLight*bedShadow*ceilingFade;
     float backRow=min(abs(dormLocal.z-${DORM_BUNK_ROWS[0]+.105}),abs(dormLocal.z-${DORM_BUNK_ROWS[1]+.105}));
     float castDist=length(max(vec2(backRow,levelDist)-vec2(.235,.27),vec2(0.)));
     float cupboardShadow=mix(.52,1.,smoothstep(.0,.13,shelfDist))*mix(.48,1.,smoothstep(.0,.38,castDist));
     reflectedLight.indirectDiffuse*=cupboardShadow;
     reflectedLight.directDiffuse*=mix(1.,cupboardShadow,.58);`:''}
    reflectedLight.indirectDiffuse*=nightVision;
    reflectedLight.indirectSpecular*=nightVision;`);
  };
  surface.customProgramCacheKey=()=>surface===ceilingMat?'dorm-ceiling-return':surface===paint?'dorm-painted-return':table?'dorm-table-bounce':surface===plaster?'dorm-cupboard-wall':surface===mattressMat?'dorm-plaid-wrap':surface===cupboardWood?'dorm-cupboard-depth':surface===wood?'dorm-rail-bounce':'dorm-window-bounce';
 }
 for(const surface of [wood,cupboardWood,endWood,mattressMat,pillowMat,lampMat,plaster,paint,curtainMat])roomBounce(surface);
 roomBounce(tableWood,true);
 roomBounce(bracket);
 const glassMap=texture(64,128,(c,w,h)=>{
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#334b58');sky.addColorStop(.26,'#72949e');sky.addColorStop(.86,'#506e81');sky.addColorStop(1,'#2a4752');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  const edge=c.createLinearGradient(0,0,w,0);
  for(const [x,a] of [[0,.48],[.08,.05],[.5,0],[.92,.05],[1,.48]])edge.addColorStop(x,`rgba(12,30,48,${a})`);
  c.fillStyle=edge;c.fillRect(0,0,w,h);
 });textures.add(glassMap);
 const sashMat=material('#2e404a',{roughness:.47});
 const floorGeo=own(new T.PlaneGeometry(w,d)),floorMat=material('#e6effc',{map:floorMap,roughness:.78}),ceilingMat=material('#748380',{roughness:.96}),pane=material('#cedee8',{map:glassMap,roughness:.34,transparent:true,opacity:.83,depthWrite:false,emissive:'#526d8e',emissiveMap:glassMap,emissiveIntensity:.087});
 // Return from the blue glass dies away above the bunks and along the
 // ceiling perimeter. The same room coordinates work after static baking.
 roomBounce(ceilingMat);
 // Use room-local metres for the feet of the table and the two opposing bunk rows.

 floorMat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   ${torchResponse}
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
 const footprintGLSL=[DORM_CHAIR,{minX:DORM_LOCKER.x-.34,maxX:DORM_LOCKER.x+.37,minZ:DORM_LOCKER.z-1.4,maxZ:DORM_LOCKER.z+1.4},...DORM_HALL_CABINETS,DORM_FOUNTAIN[0],DORM_RATING_FOUNTAIN[0],...DORM_BENCH_PARTS.slice(1)].map(c=>{
  const rect=[(c.minX+c.maxX)*.5,(c.minZ+c.maxZ)*.5,(c.maxX-c.minX)*.5,(c.maxZ-c.minZ)*.5];
  return 'shadowDistance=min(shadowDistance,dormEdge(dormPoint378.xz,vec4('+rect.map(x=>x.toFixed(3)).join(',')+')));';
 }).join('\n');
 function hallReturn(m,kind='wall'){
  const original=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=function(shader,renderer){
   original.call(this,shader,renderer);
   shader.uniforms.nightVision=nightVision;
   shader.vertexShader='varying vec3 dormPoint378;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
    vec4 dormVertex=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     dormVertex=instanceMatrix*dormVertex;
    #endif
    dormPoint378=(modelMatrix*dormVertex).xyz;`);
   shader.fragmentShader=`uniform float nightVision; varying vec3 dormPoint378;
    float dormEdge(vec2 pos,vec4 rect){return length(max(abs(pos-rect.xy)-rect.zw,vec2(0.)));}
    `+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
    ${torchResponse}
    vec3 pDorm=dormPoint378;
    float edgeDistance=${(hallWidth*.5).toFixed(3)}-abs(pDorm.x-${midX});
    float heightGlow=smoothstep(.01,1.20,pDorm.y)*(1.-smoothstep(2.58,4.50,pDorm.y));
    float endFalloff=1.-.45*smoothstep(5.,13.9,pDorm.z);
    vec3 hallLight=vec3(.082,.083,.072)*(.32+.68*heightGlow)*endFalloff;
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
    // Unpowered corridor finishes can only modulate the night fill.
    // Keep the stone texture and fixture contacts out of the direct beam.
    reflectedLight.indirectDiffuse*=.80+1.65*hallLight;
    reflectedLight.indirectDiffuse*=mix(.36,1.,nightVision);`);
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
  const {id,minY,maxY}=wall;
  let {minZ,maxZ}=wall;
  // The two room banks are mirrored. Cut both plaster skins to the
  // casing, leaving the door pose, lock target and collision span intact.
  if(id.endsWith('-entry-left')||id.endsWith('-entry-right')){
   const atMax=(id.endsWith('-entry-left')===(wall.maxX<midX));
   if(atMax)maxZ-=.056;else minZ+=.056;
  }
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
   const {depth,height}=DORM_SKIRT;
   box(trim,[left?HALL.minX+depth/2:HALL.maxX-depth/2,height/2,z],[depth,height,maxZ-minZ],null,fixed);
  }
 }
 // Wall-mounted, with no legs or freestanding obstruction in the aisle.
 // Keep the animated ink sheet out of static batching. It belongs to the
 // shared lesson renderer, so disposing this floor must not dispose its atlas.
 {
  const {x,y,z,width:w,height:h}=DORM_BOARD,ledge=y-h/2-.046;
  const rail=hallReturn(material('#a8b7ac',{roughness:.56,metalness:.16}),'door');
  const dark=hallReturn(material('#263e38',{roughness:.85}));
  const face=hallReturn(material(finishes.board?'#fcfff6':'#1e493e',{map:finishes.board||null,roughness:.96}));
  box(dark,[x+.046,y,z],[.073,h+.092,w+.092],null,fixed).name='dorm-board-back';
  const panel=own(new T.PlaneGeometry(w,h));
  const uv=panel.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*w/h);
  const enamel=render(panel,face,[x+.005,y,z],fixed,[0,-Math.PI/2,0]);
  enamel.name='dorm-board-face';enamel.castShadow=false;
  for(const side of [-1,1]){
   rounded(rail,[x+.014,y,z+side*(w/2+.027)],[.061,h+.102,.043],.005,null,fixed);
   rounded(rail,[x+.014,y+side*(h/2+.027),z],[.061,.043,w+.012],.005,null,fixed);
  }
  box(rail,[x-.024,ledge,z],[.14,.022,w+.10],null,fixed);
  box(rail,[x-.09,ledge+.016,z],[.012,.046,w+.1],null,fixed);
  box(dark,[x-.036,ledge+.021,z-.78],[.078,.02,.184],null,fixed);
  rounded(hallReturn(material('#cf873d')),[x-.036,ledge+.047,z-.78],[.078,.032,.184],.006,null,fixed);
  const chalk=hallReturn(material('#fff7e6'),'door');
  for(const offset of [.14,.265])box(chalk,[x-.05,ledge+.021,z+offset],[.017,.018,.093],[0,offset,0],fixed);
  if(boardInk){
   const ink=render(own(new T.PlaneGeometry(w-.022,h-.02)),boardInk,[x,y,z],group,[0,-Math.PI/2,0]);
   ink.name='dorm-board-ink';ink.castShadow=false;
  }
 }
 // Looking at the lift, the two prints sit beyond room 2's post, over
 // the drinking fountain. The opposite wall carries the tutorial.
 const waterZ=(DORM_FOUNTAIN[0].minZ+DORM_FOUNTAIN[0].maxZ)/2;
 for(const [index,key] of ['dormclean','dormday'].entries()){
  const map=streamedMap(key,new URL('./assets/posters/'+key+'190.webp',import.meta.url).href);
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
 const caseMat=hallReturn(material('#8a9bab',{roughness:.52,metalness:.09}),'door');
 const trayMat=hallReturn(material('#495b65',{roughness:.41,metalness:.16}),'door');
 const hotTap=hallReturn(material('#b55235'),'door');
 function drinkingFountain(parts,name){
  const fountain=new T.Group();fountain.name=name;fixed.add(fountain);
  const [pedestal,back]=parts,waterZ=(pedestal.minZ+pedestal.maxZ)/2;
  for(const bounds of parts){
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
   box(side===1?hotTap:trayMat,[back.minX-.01,1.48,z],[.023,.042,.093],null,fountain);
  }
 }
 drinkingFountain(DORM_FOUNTAIN,'dorm-hall-drinking-fountain');
 drinkingFountain(DORM_RATING_FOUNTAIN,'dorm-hall-ratings-fountain');
 const hallWood=hallReturn(material('#ac5d35',{roughness:.62}),'cabinet'),inset=hallReturn(material('#603523',{roughness:.75}),'cabinet');
 // The chair under the number is fixed. It cannot occupy the swing
 // envelope or intercept the lamp switch at the opposite jamb.
 {
  const dark=hallReturn(material('#34302e',{roughness:.64}),'cabinet');
  const tube=hallReturn(material('#3c4040',{roughness:.57,metalness:.20}),'door');
  for(const {id,minX:x,maxX:x2,minY:y,maxY:y2,minZ:z,maxZ:z2} of DORM_CHAIR_PARTS){
   const leg=id.includes('leg');
   rounded(leg?tube:dark,[(x+x2)/2,(y+y2)/2,(z+z2)/2],[x2-x,y2-y,z2-z],leg?.004:.012,null,fixed).name=id;
  }
 }
 // Both signs use the hallway's night fill and respond to flashlights.
 {
  const map=hallPrint||hallPrintTexture();if(!hallPrint)textures.add(map);
  const paper=hallReturn(material('#fff',{map,roughness:.94}),'number');
  const [base]=DORM_RATING_FOUNTAIN,z=(base.minZ+base.maxZ)/2;
  const inspectionSheet=schoolPrint||hallPrintTexture('school');
  if(!schoolPrint)textures.add(inspectionSheet);
  const inspection=hallReturn(material('#fff',{map:inspectionSheet,roughness:.94}),'number');
  const ratingWidth=2.35,ratingHeight=1.22;
  box(inset,[HALL.maxX-.025,2.53,z],[.05,ratingHeight+.076,ratingWidth+.076],null,fixed);
  const rating=render(own(hallPrintUV(new T.PlaneGeometry(ratingWidth,ratingHeight),'inspection')),inspection,
    [HALL.maxX-.052,2.53,z],fixed,[0,-Math.PI/2,0]);
  rating.name='dorm-hall-ratings';rating.castShadow=false;
  const banner=render(own(hallPrintUV(new T.PlaneGeometry(2.94,.647),'quiet')),paper,
    [HALL.minX+.009,2.82,.06],fixed,[0,Math.PI/2,0]);
  banner.name='dorm-hall-quiet';banner.castShadow=false;
 }
 {
  const [seat,...supports]=DORM_BENCH_PARTS;
  const bench=new T.Group();bench.name='dorm-hall-bench';fixed.add(bench);
  const x=(seat.minX+seat.maxX)/2,z=(seat.minZ+seat.maxZ)/2,w=seat.maxX-seat.minX,length=seat.maxZ-seat.minZ;
  const enamel=hallReturn(material('#d4d9d6',{metalness:.15,roughness:.55}),'door');
  const varnish=hallReturn(material('#b9723d',{roughness:.55}),'cabinet');
  for(let i=-1;i<=1;i++)rounded(varnish,[x+i*w/3,seat.maxY-.025,z],[w/3-.006,.05,length],.009,null,bench);
  for(const leg of supports){
   const at=(leg.minZ+leg.maxZ)/2;
   box(enamel,[x,seat.minY+.014,at],[leg.maxX-leg.minX,.03,.066],null,bench);
   for(const foot of [leg.minX+.028,leg.maxX-.028]){
    box(enamel,[foot,leg.maxY/2+.01,at],[.056,leg.maxY-.02,.057],null,bench);
    box(trayMat,[foot,.016,at],[.062,.032,.065],null,bench);
   }
  }
  for(const side of [-1,1])box(enamel,[x+side*(w/2-.06),seat.minY+.015,z],[.035,.03,length-.038],null,bench);
 }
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
 const doorMetal=material('#b2beb6',{roughness:.44,metalness:.5}),numberGeo=own(new T.PlaneGeometry(.69,.69));
 // Preserve the room's own night reflections through both openings.
 const edge=material('#aabdbb',{metalness:.18,roughness:.49}),seal=material('#455c5a',{roughness:.8});
 const {schoolDoorLeaf,leafEnamel,schoolJamb,hingeJamb}=createSchoolDoorLeaf({
  texture,mat:material,assets:geometries,rounded,seal,edge,frostedGlass:pane,thickness:.05,
  B:(m,p,s,parent)=>box(m,p,s,null,parent),
  mesh:(g,m,p,s,r,parent)=>{const part=render(g,m,p,parent,r);part.scale.set(...s);return part;}
 });
 textures.add(leafEnamel.map);
 for(const panel of [leafEnamel,schoolJamb,seal,edge,doorMetal,blue])hallReturn(panel,'door');
 surfaceDetail(leafEnamel,'enamel',.34);
 surfaceDetail(seal,'rubber',.8);
 for(const m of [paint,trim,sashMat,blue,enamel,aqua,...cups])surfaceDetail(m,'enamel');
 for(const m of [bracket,steel,doorMetal,edge])surfaceDetail(m,'steel',1,.72);
 for(const m of [hallWood,inset])surfaceDetail(m,'oak',.50,.43);
 surfaceDetail(endWood,'oak',1.16,.86);
 for(const m of [wood,cupboardWood,tableWood])surfaceDetail(m,'polymer',.6);
 surfaceDetail(curtainMat,'fabric',1.15);
 surfaceDetail(mattressMat,'fabric',.38);
 surfaceDetail(pillowMat,'fabric',.65);
 // Keep each circuit's emissive tubes distinct from the A/C and from the
 // other rooms. The switch faces are movers, outside the static mesh bake.
 const lights=circuits(),tubes=new Map(),switches=new Map();
 const plate=material('#dedbd4',{roughness:.52});
 const recess=material('#451f19',{roughness:.75});
 const switchMap=texture(192,256,(c,w,h)=>{
  c.fillStyle='#ba1d1a';c.fillRect(0,0,w,h);
  c.fillStyle='#fffdf0';c.font='bold 47px sans-serif';c.textAlign='center';
  c.fillText('ON',w/2,61);c.fillText('OFF',w/2,231);
 });
 textures.add(switchMap);
 const face=material('#fff',{map:switchMap,roughness:.55});
 const switchFace=own(new T.PlaneGeometry(.132,.184));
 // The button remains legible in a dark room. Only its small red cap
 // glows. Each rocker moves to the current position of its own circuit.
 const rocker=material('#df271e',{roughness:.47,emissive:0x61140e,emissiveIntensity:.93});
 for(const point of DORM_SWITCHES){
  const target=new T.Group();target.name=point.id;
  target.position.set(point.x,point.y,point.z);target.rotation.y=point.yaw;group.add(target);
  rounded(plate,[0,0,-.030],[.208,.277,.035],.008,null,target);
  rounded(recess,[0,0,-.011],[.15,.207,.013],.005,null,target);
  render(switchFace,face,[0,0,-.003],target);
  const lever=rounded(rocker,[0,-.018,.012],[.097,.074,.031],.004,null,target);
  lever.name='rocker';lever.rotation.x=.26;
  switches.set(point.id,{target,point,lever});
 }
 for(const room of DORM_ROOMS){
  const tube=material('#dbdad0',{emissive:0xfff8e0,emissiveIntensity:0,roughness:.93});
  tube.name='dorm-tubes-'+room.id;tubes.set(1<<(room.id-1),tube);
  const interior=new T.Group();interior.name='dorm-interior-'+room.id;interior.position.set(room.x,0,room.z);interior.rotation.y=room.yaw;fixed.add(interior);
  const floor=render(floorGeo,floorMat,[0,.009,d/2],interior,[-Math.PI/2,0,0]);floor.name='dorm-terrazzo-floor-'+room.id;floor.castShadow=false;
  // Fill the thickness of the portal with the same floor material.
  // The door inlay lies on the shared slab. Its walkable top stays at 5 mm.
  box(floorMat,[0,.0025,-.1],[1.6,.005,.2],null,interior).name='dorm-threshold-cap';
  for(const x of[-3.085,3.085])box(trim,[x,.09,d/2],[.03,.18,d],null,interior);
  box(trim,[0,.09,d-.015],[w-.06,.18,.03],null,interior);
  for(const side of [-1,1])box(trim,[side*(w/2-.03+.856)/2,.09,.015],[w/2-.03-.856,.18,.03],null,interior);
  // Match the classroom metal returns but keep the dorm's lower ceiling,
  // 1.60 m clear opening, fixed transom and existing hinge clearance.
  hingeJamb(interior,-.8,-.1,-1,3.06,.24);
  const clearance=Math.hypot(1.60,.025)-1.60+.00025;
  box(schoolJamb,[.828+clearance/2,1.53,-.1],[.056-clearance,3.06,.24],null,interior).name='dorm-strike-jamb';
  box(schoolJamb,[.8+clearance/2,1.53,-.195],[clearance,3.06,.05],null,interior).name='dorm-strike-stop';
  box(schoolJamb,[0,3.095,-.1],[1.712,.07,.24],null,interior).name='dorm-header';
  for(const x of [-.828,.828])box(schoolJamb,[x,3.29,-.1],[.056,.32,.20],null,interior).name='dorm-header-jamb';
  for(const x of[-.77,.77])box(schoolJamb,[x,3.255,-.10],[.06,.25,.16],null,interior);
  box(schoolJamb,[0,3.415,-.10],[1.60,.07,.16],null,interior);
  const transom=box(pane,[0,3.255,-.10],[1.48,.25,.03],null,interior);
  transom.name='dorm-transom-'+room.id;transom.castShadow=false;
  for(const x of[-3.075,3.075])box(trim,[x,3.402,d/2],[.05,.096,d],null,interior);
  for(const z of[.026,d-.026])box(trim,[0,3.402,z],[6.10,.096,.052],null,interior);
  const windowGroup=new T.Group();windowGroup.name='dorm-end-window-'+room.id;windowGroup.position.set(0,DORM_WINDOW.centre,d-DORM_WINDOW.inset);interior.add(windowGroup);
  // Back panel reaches the plaster at maxZ. Its front is the back plane
  // of the eight lights. Neither it nor the moulding passes through the sill.
  const back=DORM_WINDOW.inset,panelTop=1.064,face=-.0605;
  box(blue,[0,(sillTop+panelTop)/2,(back+face)/2],
   [4.56,panelTop-sillTop,back-face],null,windowGroup).name='dorm-window-bed';
  // Meet the actual edges of the centre rails, including the narrow
  // transom. The blue backing stays behind all eight panes.
  const pitch=1.1,stile=.045,railY=.523;
  for(const i of [-1.5,-.5,.5,1.5])for(const [lo,hi] of [[-1.025,railY-stile/2],[railY+stile/2,1.03]]){
   box(pane,[i*pitch,(lo+hi)/2,-.073],[pitch-stile,hi-lo,.025],null,windowGroup).castShadow=false;
  }
  for(const x of[-pitch,0,pitch])box(sashMat,[x,0,face-.0325],[stile,2.12,.065],null,windowGroup).name='dorm-window-stile';
  for(const cell of [-1.5,-.5,.5,1.5])
   box(sashMat,[cell*pitch,railY,face-.034],[pitch-stile,stile,.068],null,windowGroup).name='dorm-window-rail';
  const projection=DORM_WINDOW.sillOffset+DORM_WINDOW.sillDepth/2;
  box(paint,[0,DORM_WINDOW.sillY,(back-projection)/2],
   [DORM_WINDOW.sillWidth,DORM_WINDOW.sillHeight,projection+back],null,windowGroup).name='dorm-sill-'+room.id;
  for(const x of[-drape.x,drape.x])render(curtainGeo,curtainMat,[x,(heading+hem)/2,drape.z],windowGroup).name='dorm-curtain-'+room.id+'-'+(x<0?'l':'r');
  for(const side of [-1,1]){
   const pullWidth=.05,x=side*(stile+pullWidth)/2;
   box(sashMat,[x,-.25,-.115],[pullWidth,.19,.047],null,windowGroup).name='dorm-sash-pull';
   box(steel,[x,-.25,-.152],[.024,.116,.027],null,windowGroup).name='dorm-sash-handle';
  }
  box(shadowTrim,[0,panelTop+.035,(back-.138)/2],[4.61,.07,back+.138],null,windowGroup).name='dorm-window-head';
  box(steel,[0,heading+.0175,(back+drape.z-drape.wave)/2],
   [5.39,.035,back-drape.z+drape.wave],null,windowGroup).name='dorm-curtain-track';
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
   for(const dx of[-.059,.059])box(tube,[x+dx,3.343,d/2],[.038,.028,1.12],null,interior);
  }
  // Number plaque stays on the wall when the door swings, as in the reference.
  const numberMap=texture(256,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle=c.fillStyle='#fcfff6';c.beginPath();c.arc(w/2,h/2,116,0,Math.PI*2);c.lineWidth=8;c.stroke();c.font='bold 166px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(room.id),w/2,h/2+5);});textures.add(numberMap);
  render(numberGeo,hallReturn(material('#fff',{map:numberMap,transparent:true,roughness:.84,depthWrite:false}),'number'),[dormNumberOffset(room.id),2.33,-.214],interior,[0,Math.PI,0]).name='dorm-number-'+room.id;
  const pose=dormDoorPose(room.id),hinge=new T.Group();hinge.name='dorm-room-door-hinge-'+room.id;hinge.position.set(pose.x,pose.y,pose.z);hinge.rotation.y=pose.angle;group.add(hinge);
  // The shared leaf runs along local +Z. The dorm opens along +X.
  const leaf=new T.Group();leaf.rotation.y=Math.PI/2;hinge.add(leaf);
  const panel=schoolDoorLeaf(leaf,1.60,3.04);
  panel.name='dorm-room-door-'+room.id;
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
    const repeat=width>1?1.54:1;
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
  // The cap is a triangle fan. At its anchor the adjacent side triangles
  // otherwise bias the sheet normal in a different direction to the rest.
  for(let i=0;i<count;i++){
   geo.attributes.normal.setXYZ(last+i,0,1,0);
   geo.attributes.normal.setXYZ(i,0,-1,0);
  }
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
 // All pillows share one draw. Per-bed transforms are dirty only while
 // someone rolls up against the pillow, settles back, or changes beds.
 const cushions=new T.InstancedMesh(pillowGeo,pillowMat,DORM_BEDS.length);
 cushions.name='dorm-pillows';cushions.castShadow=cushions.receiveShadow=true;
 cushions.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(cushions);
 const occupants=Array(DORM_BEDS.length).fill(null);
 function propPillow(bed,t){
  const p=bed.pillow,fit=BED_REST[bed.level];
  // Keep the pillow tucked against the mattress while rotating it.
  const x=DORM_PILLOW.x+(fit.pillowX-DORM_PILLOW.x)*t;
  const h=DORM_PILLOW.aboveMattress+(fit.pillowY-DORM_PILLOW.aboveMattress)*t;
  p.position.set(bed.lieX+Math.cos(bed.bunkYaw)*x,bed.supportHeight+h,bed.lieZ-Math.sin(bed.bunkYaw)*x);
  p.rotation.set(0,bed.bunkYaw,t*fit.angle,'YXZ');p.updateMatrix();
  cushions.setMatrixAt(bed.id,p.matrix);cushions.instanceMatrix.needsUpdate=true;
  cushions.boundingSphere=null;
 }
 for(const b of DORM_BUNKS){
  const frame=new T.Group();frame.name='dorm-bunk-'+b.id;frame.position.set(b.x,0,b.z);frame.rotation.y=b.yaw;fixed.add(frame);
  // Open long sides and one crossbar at each end of the bunks, visible
  // from both the door and opposite upper bed (BV1KPCyzhEmT, 06:41, 07:29).
  for(const x of[-1.22,1.22])for(const z of[-.65,.65]){timberBox([x,1.5175,z],[.12,2.985,.10],null,frame);box(endWood,[x,.05,z],[.125,.10,.105],null,frame);}
  for(const level of[0,1]){
   const bed=DORM_BEDS[b.id*2+level],base=bed.supportHeight-.64;
   // Both runs end on the inside face of the posts. Only their
   // hidden tenons would continue into the corners.
   for(const z of[-.65,.65])timberBox([0,.404+base,z],[.066,2.32,.070],[0,0,Math.PI/2],frame);
   for(const x of[-1.22,1.22]){timberBox([x,.404+base,0],[.10,1.20,.066],[Math.PI/2,0,0],frame);timberBox([x,.955+base,0],[.10,1.20,.095],[Math.PI/2,0,0],frame);}
   // Exposed timber slats below the padded surface (28:50, looking up).
   for(let i=0;i<9;i++)box(endWood,[(i-4)*.264,.402+base,0],[.104,.038,1.23],null,frame);
   render(mattressGeo,mattressMat,[0,.55+base,0],frame).name='dorm-mattress-'+bed.id;
   const pillow=new T.Object3D();pillow.name='dorm-pillow-'+bed.id;group.add(pillow);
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
   const rec={...bed,group:frame,target,bed:target,seatTarget,lieTarget,exitTarget,pillow,progress:0,rise:0};
   propPillow(rec,0);beds.set(bed.id,rec);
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
  panel.geometry=own(panel.geometry.clone());
  panel.name='dorm-cabinet-door-'+bed.id;
  panel.userData={animated:true,bedId:bed.id,seatId:bed.id,cabinetId:bed.id,interaction:'cabinet'};
  // Keep the pull at a fixed offset above the moving lower edge.
  for(const x of[-.088,.088])box(bracket,[x,c.height*.44,.0215],[.019,.024,.015],null,door);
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
 for(const m of materials)lights.connect(m,{floor:m===floorMat});
 if(bakeStatic){bakeStatic(fixed);fixed.traverse(o=>{if(o.isMesh&&!borrowed.has(o.geometry))geometries.add(o.geometry);});}
 return{group,beds,seats:beds,cabinets,doors,switches,solids:DORM_SOLIDS,walkSolids:DORM_WALK_SOLIDS,
  update(state={},dt=0){
   if(disposed)return;
   nightVision.value=state.role==='teacher'?.36:1;
   const lit=state.dormLights||0;
   lights.set(lit);
   for(const [mask,tube] of tubes)tube.emissiveIntensity=(lit&mask)?1.38:0;
   for(const {lever,point} of switches.values()){
    const position=lit&point.mask?1:-1;
    lever.position.y=dt?damp(lever.position.y,.018*position,dt*3):.018*position;
    lever.rotation.x=-.26*lever.position.y/.018;
   }
   const people=[...(state.students||[]),...(state.player?[state.player]:[])];
   occupants.fill(null);
   for(const p of people)if(p.onBed&&p.seated)occupants[p.bedId??p.seatId]=p;
   for(const bed of beds.values()){
    const person=occupants[bed.id],to=person&&!person.lying?1:0;
    const changed=bed.occupant!==person?.id;
    bed.occupant=person?.id;
    if(bed.progress===to)continue;
    const step=Math.min(.1,Math.max(0,dt))/(to?.60:.68);
    bed.progress=changed||!person?to:T.MathUtils.clamp(bed.progress+(to?step:-step),0,1);
    bed.rise=T.MathUtils.smoothstep(bed.progress,0,1);
    propPillow(bed,bed.rise);
   }
   for(const [id,door] of doors){
    door.open=stateValue(state.dormDoors,id,1);
    door.group.rotation.y=dormDoorPose(id,state.doorSwing?.[id]??door.open).angle;
   }
   for(const[id,c]of cabinets){
    const local=(state.player?.bedId??state.player?.seatId)===id&&state.player?.seated&&state.drawer?.open,remote=people.some(p=>(p.bedId??p.seatId)===id&&p.seated&&(p.drawerOpen??p.drawer?.open));const cabinetState=stateValue(state.dormCabinets,id,!!(local||remote));
    const next=typeof cabinetState==='number'?cabinetState:damp(c.open,cabinetState?1:0,dt);
    if(next===c.open)continue;
    c.openness=c.open=next;
    const pose=dormCabinetDoorPose(id,c.open);
    c.door.position.y=pose.y;
    c.panel.position.y=pose.height/2;
    if(c.panel.scale.y!==pose.height){
     // The shutter retracts into a track. Crop the grain along with the
     // top of the board rather than compressing it on the moving front.
     c.panel.scale.y=pose.height;
     const {uv,normal,position}=c.panel.geometry.attributes;
     for(let i=0;i<uv.count;i++)if(Math.abs(normal.getY(i))<.5)
      uv.setY(i,(position.getY(i)+.5)*pose.height);
     uv.needsUpdate=true;
    }
   }
  },
  dynamicSolids(){return[...[...cabinets].flatMap(([id,c])=>dormCabinetDoorSolids(id,c.open)),...[...doors].flatMap(([id,d])=>dormDoorSolids(id,d.open))];},
  dispose(){if(disposed)return;disposed=true;cushions.dispose();group.removeFromParent();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();}
 };
}
