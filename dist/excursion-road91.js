// A fixed pool of street sections sits in station/world coordinates. Only a
// section that has left the camera's range is redressed for the road ahead.
import * as T from './vendor/three.module.js';
import {ROAD_SECTION_LENGTH as LENGTH,ROAD_RADIUS,roadSectionAt,sectionRandom} from './excursion-journey91.js?v=campus-93';
import {cityGlazing,leafCards,streetCrown} from './excursion-city93.js?v=campus-296&rev=428';

const PLASTER=['#d9c6a7','#b5c8c7','#c7b0a0','#c0b5a4'];
const TREE=['#60732a','#8f9a2d','#526e24','#697f31','#446537','#78862a'];
const position=new T.Vector3(),scale=new T.Vector3(),angle=new T.Euler(),orientation=new T.Quaternion(),matrix=new T.Matrix4(),tint=new T.Color();

export function createExcursionRoad(parent,{asphalt,facade,cityAtlas,leaves}={}){
 const box=new T.BoxGeometry(1,1,1),face=new T.PlaneGeometry(1,1),crown=leaves?leafCards():streetCrown();
 // Road lamps are one bent metal tube each. Reuse the same geometry
 // through the entire drive, including when a section wraps to the rear.
 const V=(y,z)=>new T.Vector3(0,y,z),arm=new T.CurvePath();
 arm.add(new T.LineCurve3(V(0,0),V(4.96,0)));
 arm.add(new T.CubicBezierCurve3(V(4.96,0),V(5.71,0),V(6.014,.44),V(6.014,1.22)));
 const lamp=new T.TubeGeometry(arm,22,.054,7,false);
 const solid=new T.MeshStandardMaterial({color:0xffffff,roughness:.83});
 // Shade the foot of trunks, lamp posts and façades where they meet the
 // verge. Use section coordinates so driving and wrapping cannot slide it.
 solid.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 streetFace;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   streetFace=vec2((instanceMatrix*vec4(position,1.)).y,1.-abs(normal.y));`);
  shader.fragmentShader='varying vec2 streetFace;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float foot=1.-smoothstep(.03,1.10,streetFace.x);
   diffuseColor.rgb*=1.-.36*foot*streetFace.y;`);
 };
 // The foliage casts directional shadows only inside the light camera.
 // Keep soft local contact on the grass as the coach crosses section seams.
 const patch=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const contact=new T.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 contact.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 planting;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   planting=vec3(position.xz*2.,step(10.,instanceMatrix[0].x));`);
  shader.fragmentShader='varying vec3 planting;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float d=length(planting.xy);
   float footing=max(abs(planting.x),abs(planting.y));
   diffuseColor.a=mix(.37*(1.-smoothstep(.08,1.,d))+.29*(1.-smoothstep(0.,.35,d)),
    .52*(1.-smoothstep(.68,1.,footing)),planting.z);
   #include <opaque_fragment>`);
 };
 const fallbackRoad=asphalt?null:new T.MeshStandardMaterial({color:0x696157,roughness:.96});
 // B 06:05 shows a warm grey road with the white and yellow marks
 // distinct from it. The station uses its own dark paving.
 if(asphalt?.map){
  asphalt.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    diffuseColor.rgb*=vec3(1.96,1.61,1.34);
    float across=abs(vMapUv.y-11.8);
    float curb=smoothstep(10.27,10.66,across);
    float divider=1.-smoothstep(.05,.39,abs(across-5.63));
    diffuseColor.rgb*=1.-.34*curb-.16*divider;`);
  };
 }
 const glazing=cityGlazing(cityAtlas,facade);
 // Keep the distance cue on street geometry independent of the cabin's
 // tinted windows. Far blocks still fade out before a section is recycled.
 for(const material of [solid,glazing]){
  const base=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
   base.call(this,shader,renderer);
   shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
    #ifdef USE_FOG
     float bank428=smoothstep(9.,72.,vFogDepth);
     float far428=smoothstep(64.,117.,vFogDepth);
     float veil428=mix(.38*bank428,1.,far428);
     gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,veil428);
    #endif`);
  };
  material.customProgramCacheKey=()=>key+'-street-air428';
 }
 const greenery=leaves?new T.MeshLambertMaterial({color:0xffffff,map:leaves,alphaTest:.44,side:T.DoubleSide,vertexColors:true,emissive:'#323b1c',emissiveIntensity:.22}):new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.96});
 // Each leaf card represents a rounded tuft. Use the same soft, outward
 // facing normal on both sides so a moving camera never sees a black cross.
 if(leaves){
  greenery.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    if(!gl_FrontFacing) normal=-normal;
    normal=normalize(normal+vec3((vMapUv.x-.50)*.66,(vMapUv.y-.5)*.57,.16));`);
  };
  greenery.customProgramCacheKey=()=>'road-leaf-clusters295';
 }
 // Counts cover the densest street section. Lights, curbs and window rows
 // are instanced; building a new section never allocates geometry or textures.
 // At most (11 trees x 5 clumps + 12 shrubs + 5 distant clumps) per bank.
 const specs={ground:[box,solid,108,false],asphalt:[box,asphalt||fallbackRoad,2,false],shell:[box,solid,256,false],lamps:[lamp,solid,6,false],windows:[face,glazing,72,false],foliage:[crown,greenery,144,true],contact:[patch,contact,40,false]};
 const sections=Array.from({length:2*ROAD_RADIUS+1},()=>{
  const root=new T.Group();root.name='excursion-road-section';parent.add(root);
  const batches={};for(const [id,[geometry,material,max,shadow]] of Object.entries(specs)){
   const instanceGeometry=id==='windows'?geometry.clone():geometry;
   if(id==='windows')instanceGeometry.setAttribute('elevation',new T.InstancedBufferAttribute(new Float32Array(max),1).setUsage(T.DynamicDrawUsage));
   const mesh=new T.InstancedMesh(instanceGeometry,material,max);mesh.name='road-'+id;
   mesh.castShadow=shadow;mesh.receiveShadow=id!=='foliage';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   root.add(mesh);batches[id]=mesh;
  }
  return {root,batches,key:null};
 });
 let lastCentre=null,lastSeed=null,lastStop=null;
 function dress(slot,key,seed,stationX){
  const random=sectionRandom(seed,key);
  // Each side has a character for several adjacent sections, with lots and
  // setbacks determined by the full section index rather than a short cycle.
  const district=sectionRandom(seed^0x78c430,Math.floor(key/3)),parks=[district()<.29,district()<.31];
  const counts={ground:0,asphalt:0,shell:0,lamps:0,windows:0,foliage:0,contact:0};
  function put(kind,color,x,y,z,w,h,d,yaw=0,style=0){
   // Reserve the station at its real arrival position too. Checking each
   // primitive with its extent also catches foliage or rail ends from the next lot.
   if(kind!=='ground'&&kind!=='asphalt'){
    const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
    // The canopy is a unit-radius sphere; the box and plane have unit widths.
    const half=kind==='foliage'?1:.5,depth=kind==='windows'?0:d;
    const rx=half*(w*c+depth*s),rz=half*(w*s+depth*c),worldX=key*LENGTH+x;
    if(z+rz>=-8.0&&z-rz<=12.55&&worldX+rx>=stationX-8.8&&worldX-rx<=stationX+15.7)return;
   }
   const batch=slot.batches[kind],i=counts[kind]++;
   matrix.compose(position.set(x,y,z),orientation.setFromEuler(angle.set(0,yaw,0)),scale.set(w,h,d));
   batch.setMatrixAt(i,matrix);batch.setColorAt(i,tint.set(color));
   if(kind==='windows')batch.geometry.getAttribute('elevation').setX(i,style);
  }
  const ground=(color,x,y,z,w,h,d)=>put('ground',color,x,y,z,w,h,d);
  const structure=(color,x,y,z,w,h,d)=>put('shell',color,x,y,z,w,h,d);
  function tree(x,z,size,rng=random){
   structure('#68513d',x,1.33*size,z,.25*size,2.66*size,.24*size);
   structure('#74604b',x-.22*size,2.07*size,z,.54*size,.18*size,.17*size);
   put('contact','#202b23',x,.002,z,6.4*size,1,4.7*size);
   const leaf=TREE[Math.floor(rng()*TREE.length)],t=size*(1.02+rng()*.32);
   for(const [dx,dy,dz,rx,ry,rz] of [[-.86,3.06,-.18,1.50,.98,1.24],[.71,3.21,.34,1.48,1.23,1.52],[-.25,4.02,-.29,1.39,1.12,1.29],[.26,3.76,.86,1.16,.97,1.04],[-.39,3.41,-.94,1.37,.93,1.07]])put('foliage',leaf,x+dx*t,dy*size,z+dz*t,rx*t,ry*t,rz*t,rng()*3);
  }
  function tower(x,z,w,h,depth,side,style,wall,base=0,near=false){
   if(!base)put('contact','#26352d',x,.002,z,w+4,1,depth+3);
   structure(wall,x,base+h*.5,z,w,h,depth);
   const trim=style===0?'#d3cfc0':style===1?'#d9d5c8':'#b0aba0';
   const eave=near?.47:.14;
   structure(trim,x,base+h+.09,z,w+eave,.18,depth+eave);
   const front=z-side*(depth*.5+.028),width=w-.18,height=h-.34,y=base+h*.5;
   put('windows','#ffffff',x,y,front,width,height,1,side>0?Math.PI:0,style);
   for(const edge of [-1,1])put('windows',edge>0?'#dce2eb':'#f5f4ec',x+edge*(w*.5+.028),y,z,depth-.18,height,1,edge*Math.PI*.5,style);
   // Only the close blocks need physical reveals. Keep piers / ledges in
   // phase with the atlas on the *side* walls too, visible down the aisle.
   if(!near||style>1)return;
   if(style===0){
    const floors=Math.round(height/2.72);
    for(let f=0;f<floors;f++){
     const sill=base+.17+height*(f+.18)/floors;
     structure(trim,x,sill,z,w+.39,.32,depth+.39);
     structure('#85877e',x,sill-.21,z,w+.32,.105,depth+.32);
    }
    for(const edge of [-1,1])structure('#b4b3a8',x+edge*(w*.5-.12),y,front,.39,h,.42);
   }else{
    const columns=Math.round(width/2.45),returns=Math.round((depth-.18)/2.45);
    for(let j=0;j<=columns;j++){
     const corner=j===0||j===columns;
     structure(trim,x+width*(j/columns-.5),y,front,corner?.46:.23,h,.44);
    }
    for(const edge of [-1,1])for(let j=1;j<=returns;j++)
     structure(trim,x+edge*w*.5,y,z+side*(depth-.18)*(j/returns-.5),.44,h,j===returns?.46:.22);
    structure('#dbd7c9',x,h*.19,z,w+.48,.42,depth+.48);
   }
  }
  const middle=LENGTH/2;
  const axis=-13.3;
  // A wide boulevard and a quiet verge separate the moving railings,
  // intermediate trees and distant blocks. Exclude the real station from
  // the curb, lane markings and street furniture at both ends of the trip.
  ground('#738351',middle,-.48,axis,LENGTH,.50,223);
  put('asphalt','#ffffff',middle,-.129,axis,LENGTH,.17,23.6);
  const left=stationX-8.9-key*LENGTH,right=stationX+15.8-key*LENGTH;
  function strip(color,y,z,height,depth){
   if(z+depth/2<-8.1){ground(color,middle,y,z,LENGTH,height,depth);return;}
   for(const [a,b] of [[0,Math.min(LENGTH,left)],[Math.max(0,right),LENGTH]]){
    if(b>a)ground(color,(a+b)/2,y,z,b-a,height,depth);
   }
  }
  // White shoulders, broken centre stripe and two narrow return lanes.
  for(const side of [-1,1]){
   // A separate shoulder reaches the foot of the buildings and trees.
   // It stops at the station so it cannot bleed through the bay's paving.
   strip('#667642',-.117,axis+side*61.97,.23,99.2);
   strip('#a4a297',.004,axis+side*27.12,.051,1.84);
   for(const d of [5.03,6.17,10.38])strip('#f3eeda',-.036,axis+side*d,.01,.103);
   strip('#a29a8e',-.058,axis+side*11.6,.184,1.85);
   strip('#b6b0a4',.078,axis+side*10.76,.17,.23);
   strip('#77766f',.282,axis+side*5.63,.215,.123);
   strip('#95948e',.423,axis+side*5.63,.072,.16);
   for(let x=1.5;x<LENGTH;x+=3){
    if(side===1&&x>left-.15&&x<right+.15)continue;
    ground('#696d64',x,.137,axis+side*5.63,.111,.35,.103);
    if(x%12===1.5)ground('#e18549',x,.337,axis+side*5.63,.16,.677,.17);
   }
  }
  for(let x=3;x<LENGTH;x+=6){
   ground('#ffde78',x,-.035,axis,2.48,.01,.117);
   ground('#eeebe4',x,-.035,axis-8.3,2.5,.01,.095);
   if(x<left-1.25||x>right+1.25)ground('#eeebe4',x,-.035,axis+8.3,2.5,.01,.095);
  }
  for(const side of [-1,1]){
   const park=parks[side>0?1:0],nearZ=axis+side*14.1;
   // One strong elevation and an open view per side. From the saloon
   // the blue fins pass on one bank while the opposite bank opens to sky.
   // Break the alignment of the two banks without changing the road axis.
   const bank=side>0?1:0,first=key===-1?bank:(key+bank)&1;
   const primary=key===0||key===-1?bank:Math.floor(random()*2);
   for(let i=0;i<2;i++){
    const x=12+i*24+(random()-.5)*6;
    const main=i===first;
    const atPlatform=key===0||key===-1;
    const occupied=main?(!park||key===0||(key===-1&&bank===1)):(!atPlatform&&!park&&random()<.27);
    if(occupied){
     const style=main?primary:2+Math.floor(random()*2);
     const w=main?14+random()*4:10+random()*4,depth=8+random()*4;
     // Keep the complete elevation behind the station at both stops.
     // Otherwise clipping individual pieces can leave fins without a wall.
     const setback=main?14.8+random()*3.9:19+random()*4;
     const z=nearZ+side*(setback+depth*.5);
     const floors=main?4+Math.floor(random()*3):2+Math.floor(random()*2);
     const h=floors*(main?2.72:2.68)+.34;
     const wall=main?(style?'#9cabb4':'#bdbbad'):PLASTER[Math.floor(random()*PLASTER.length)];
     tower(x,z,w,h,depth,side,style,wall,0,true);
     structure('#78796f',x,.14,z,w+.56,.28,depth+.56);
     if(style>=2){
      const front=z-side*depth*.5;
      structure('#6c8d88',x,2.45,front-side*.26,w*.82,.25,.75);
      structure('#587075',x,.99,front-side*.043,w*.71,1.59,.058);
      for(const dx of [-1,0,1])structure('#c1bcb0',x+dx*w*.23,1.04,front-side*.084,.08,1.69,.062);
     }
     if(random()>.30)structure('#a6aca8',x+.81,h+.44,z,w*.54,.80,depth*.55);
    }
    // Cluster trees in the gaps instead of a moving fence of equal crowns.
    // Keep the entrance clear without cutting off just part of a tree.
    const grove=occupied?0:1+Math.floor(random()*(park?4:2));
    for(let j=0;j<grove;j++){
     const tx=x+(j-(grove-1)/2)*4.2+random()*1.6;
     const tz=nearZ+side*(5.6+random()*8);
     const wx=key*LENGTH+tx;
     if(side>0&&wx>stationX-14&&wx<stationX+21)continue;
     tree(tx,tz,.76+random()*.39);
    }
   }
   // A second, nearer line of crowns crosses the glass faster than
   // the facades. Keep gaps for the lamps and the whole station footprint.
   // Use its own stream to avoid reshuffling the districts or buildings.
   const verge=sectionRandom(seed^(side<0?0x796b:0x635d),key);
   for(const lot of [10,26,42]){
    const tx=lot-3+verge()*7,wx=key*LENGTH+tx;
    if(side>0&&wx>stationX-13&&wx<stationX+20)continue;
    if(lot===26&&verge()<.36)continue;
    // The widest crown reaches almost four metres beyond its trunk.
    const tz=axis+side*(14.84+verge()*1.53);
    tree(tx,tz,.98+verge()*.32,verge);
    // A low mass of shaded leaves links the verge to the tree trunks.
    // Reuse the foliage batch and keep the station and sidewalk clear.
    for(const dx of [-1.9,-.34,1.2,2.76]){
     const h=.87+.22*Math.cos(tx*dx);
     put('foliage',dx>0?'#637b24':'#446719',tx+dx,h*.52,tz+.85*side,1.56,h,1.08,.55*dx);
    }
   }
   // A staggered line of foliage closes the bare horizon between blocks.
   // Reuse the leaf batch at a second depth so the verge still moves past
   // it. Stay behind the station and in front of the nearest facade.
   const canopy=sectionRandom(seed^(side<0?0x3aae:0x74cb),key);
   for(let j=0;j<5;j++){
    const x=(j+.5)*LENGTH/5+(canopy()-.5)*5;
    const z=axis+side*(20.4+canopy()*2.15);
    const ry=1.37+canopy()*.84;
    const color=TREE[Math.floor(canopy()*TREE.length)];
    put('foliage',color,x,ry*.74,z,3.85+canopy()*2.2,ry,2.33,canopy()*.32);
   }
   for(const x of [4,20,36]){
    if(side>0&&x>left-.4&&x<right+.4)continue;
    const z=axis+side*10.92;
    put('lamps','#292930',x,.03,z,1,1,1,side<0?0:Math.PI);
    structure('#32313a',x,.28,z,.148,.56,.148);
    structure('#373335',x,6.024,z-side*1.36,.198,.105,.51);
    structure('#e3ce9d',x,5.958,z-side*1.38,.158,.04,.39);
   }
   // Towers occupy two deeper streets. Step-backs vary independently of the
   // near buildings so neither window sees the same repeated block receding.
   const count=park?0:1;
   for(let i=0;i<count;i++){
    const x=(i+.5)*LENGTH/count+(random()-.5)*6;
    const w=11+random()*5,d=9+random()*6;
    const z=nearZ+side*(35+d*.5+random()*5);
    const h=12+random()*11,style=Math.floor(random()*4);
    tower(x,z,w,h,d,side,style,PLASTER[style]);
    if(random()<.32)tower(x+.37,z,w*.69,2.6+random()*4,d*.66,side,style,'#a7b7bf',h+.17);
   }
   const distantX=12+random()*24,distantZ=nearZ+side*(57+random()*8);
   tower(distantX,distantZ,10+random()*7,15+random()*13,11,side,1,'#aebfca');
  }
  for(const [kind,batch] of Object.entries(slot.batches)){
   batch.count=counts[kind];batch.instanceMatrix.needsUpdate=true;if(batch.instanceColor)batch.instanceColor.needsUpdate=true;if(kind==='windows')batch.geometry.getAttribute('elevation').needsUpdate=true;batch.computeBoundingSphere();
  }
  slot.key=key;slot.root.position.x=key*LENGTH;slot.root.userData.section=key;
 }
 function update(distance,seed,stationX=0){
  const centre=roadSectionAt(distance);
  if(centre===lastCentre&&seed===lastSeed&&stationX===lastStop)return;
  for(let key=centre-ROAD_RADIUS;key<=centre+ROAD_RADIUS;key++){
   const i=((key%sections.length)+sections.length)%sections.length,slot=sections[i];
   if(lastSeed!==seed||slot.key!==key||stationX!==lastStop)dress(slot,key,seed,stationX);
  }
  lastCentre=centre;lastSeed=seed;lastStop=stationX;
 }
 function dispose(){
  for(const {root,batches} of sections){batches.windows.geometry.dispose();for(const mesh of Object.values(batches))mesh.dispose();root.removeFromParent();}
  patch.dispose();contact.dispose();box.dispose();lamp.dispose();face.dispose();crown.dispose();greenery.dispose();solid.dispose();glazing.dispose();fallbackRoad?.dispose();
 }
 return {update,dispose};
}
