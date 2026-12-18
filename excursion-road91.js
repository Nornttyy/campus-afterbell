// A fixed pool of street sections sits in station/world coordinates. Only a
// section that has left the camera's range is redressed for the road ahead.
import * as T from './vendor/three.module.js';
import {ROAD_SECTION_LENGTH as LENGTH,ROAD_RADIUS,roadSectionAt,sectionRandom} from './excursion-journey91.js?v=campus-93';
import {cityGlazing,leafCards,streetCrown} from './excursion-city93.js?v=campus-296&rev=296';

const PLASTER=['#d9c6a7','#b5c8c7','#c7b0a0','#c0b5a4'];
const TREE=['#627f42','#88974b','#687e4d','#7c9345','#4f744d','#799447'];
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
 const specs={ground:[box,solid,108,false],asphalt:[box,asphalt||fallbackRoad,2,false],shell:[box,solid,256,false],lamps:[lamp,solid,6,false],windows:[face,glazing,72,false],foliage:[crown,greenery,112,true]};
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
  const district=sectionRandom(seed^0x78c430,Math.floor(key/3)),parks=[district()<.32,district()<.38];
  const counts={ground:0,asphalt:0,shell:0,lamps:0,windows:0,foliage:0};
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
  function tree(x,z,size){
   structure('#68513d',x,1.33*size,z,.25*size,2.66*size,.24*size);
   structure('#74604b',x-.22*size,2.07*size,z,.54*size,.18*size,.17*size);
   const leaf=TREE[Math.floor(random()*TREE.length)],t=size*(1.02+random()*.32);
   for(const [dx,dy,dz,rx,ry,rz] of [[-.86,3.06,-.18,1.50,.98,1.24],[.71,3.21,.34,1.48,1.23,1.52],[-.25,4.02,-.29,1.39,1.12,1.29],[.26,3.76,.86,1.16,.97,1.04],[-.39,3.41,-.94,1.37,.93,1.07]])put('foliage',leaf,x+dx*t,dy*size,z+dz*t,rx*t,ry*t,rz*t,random()*3);
  }
  function tower(x,z,w,h,depth,side,style,wall,base=0){
   structure(wall,x,base+h*.5,z,w,h,depth);
   structure(style<2?'#9bafba':'#b0aba0',x,base+h+.09,z,w+.21,.18,depth+.21);
   const front=z-side*(depth*.5+.028);
   put('windows','#ffffff',x,base+h*.502,front,w-.18,h-.34,1,side>0?Math.PI:0,style);
   for(const edge of [-1,1])put('windows',edge>0?'#e3ebf1':'#f3f5ef',x+edge*(w*.5+.028),base+h*.502,z,depth-.18,h-.34,1,edge*Math.PI*.5,style);
  }
  const middle=LENGTH/2;
  const axis=-13.3;
  // A wide boulevard and a quiet verge separate the moving railings,
  // intermediate trees and distant blocks. Exclude the real station from
  // the curb, lane markings and street furniture at both ends of the trip.
  ground('#777a61',middle,-.48,axis,LENGTH,.50,223);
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
   strip('#777a61',-.117,axis+side*61.97,.23,99.2);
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
   for(let i=0;i<4;i++){
    const x=i*12+5+random()*2.2,worldX=key*LENGTH+x;
    // Leave space for the real starting station and its entrance.
    if(side>0&&worldX>-15&&worldX<19)continue;
    const setback=9+random()*10,depth=6+3.5*random(),z=nearZ+side*(setback+depth*.5);
    if(i%2===(side>0?0:1)&&(!park||random()>.63)){
     const style=random()<.22?2+Math.floor(random()*2):Math.floor(random()*2);
     const w=9.7+random()*5.6,h=6.5+Math.floor(random()*(park?3:5))*2.66,wall=PLASTER[Math.floor(random()*PLASTER.length)];
     tower(x,z,w,h,depth,side,style,wall);
     const front=z-side*depth*.5;
     structure('#b8b6a9',x,.19,z,w+.16,.38,depth+.16);
     if(style>=2){
      structure(['#6c8d88','#ac7660','#b29d69'][i%3],x,2.45,front-side*.26,w*.82,.25,.75);
      structure('#587075',x,.99,front-side*.043,w*.71,1.59,.058);
      for(const dx of [-1,0,1])structure('#c1bcb0',x+dx*w*.23,1.04,front-side*.084,.08,1.69,.062);
     }
     if(random()>.30)structure('#b2b7ad',x+.81,h+.44,z,1.65,.80,1.39);
    }else{
     tree(x+1.2,nearZ+side*(4+random()*5),1.03+random()*.33);
     if(random()>.4){structure('#987953',x,.52,nearZ,.49,.13,1.8);structure('#686e66',x-.10,.26,nearZ-.56,.11,.49,.12);structure('#686e66',x-.10,.26,nearZ+.56,.11,.49,.12);}
    }
    if(i%2===0||park||i===1)tree(x-2.1,nearZ+side*(1.25+random()*1.95),.94+random()*.4);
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
   for(let i=0;i<3;i++){
    const x=4+i*15+random()*6,z=nearZ+side*(36+i%2*13+random()*9),w=8+random()*8,d=7+random()*6;
    const h=(park?10:13)+random()*15+(i===2?4:0),style=random()<.59?0:1;
    tower(x,z,w,h,d,side,style,style?'#b2c1c6':'#849eac');
    if(i!==1){const bh=2.6+random()*4;tower(x+.37,z,w*.69,bh,d*.66,side,style,'#a7b7bf',h+.17);}
   }
   const distantX=8+random()*30,distantZ=nearZ+side*(67+random()*10),height=21+random()*23;
   tower(distantX,distantZ,13,height,11,side,1,'#aebfca');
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
  box.dispose();lamp.dispose();face.dispose();crown.dispose();greenery.dispose();solid.dispose();glazing.dispose();fallbackRoad?.dispose();
 }
 return {update,dispose};
}
