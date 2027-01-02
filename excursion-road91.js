// A fixed pool of street sections sits in station/world coordinates. Only a
// section that has left the camera's range is redressed for the road ahead.
import * as T from './vendor/three.module.js';
import {ROAD_SECTION_LENGTH as LENGTH,ROAD_RADIUS,roadSectionAt,sectionRandom} from './excursion-journey91.js?v=campus-93';
import {cityGlazing,leafCards,streetCrown} from './excursion-city93.js?v=campus-296&rev=430';

const PLASTER=['#cac6b8','#c8c9ca','#bcb7a9','#bebfb4'];
const TREE=['#859031','#a9a731','#5d8422','#86a643','#55813d','#909d2c'];
const position=new T.Vector3(),scale=new T.Vector3(),angle=new T.Euler(),orientation=new T.Quaternion(),matrix=new T.Matrix4(),tint=new T.Color();

export function createExcursionRoad(parent,{asphalt,facade,cityAtlas,leaves}={}){
 const box=new T.BoxGeometry(1,1,1),face=new T.PlaneGeometry(1,1),crown=leaves?leafCards():streetCrown();
 // One segment for the straight shaft, nine for the bend. The paired
 // lamps use fewer triangles per section than the old six uniform tubes.
 const V=(y,z)=>new T.Vector3(0,y,z);
 const stem=new T.LineCurve3(V(0,0),V(5.47,0));
 const bend=new T.CubicBezierCurve3(V(5.47,0),V(6.43,0),V(6.76,.49),V(6.76,1.27));
 const arm=new T.Curve();
 arm.getPointAt=(u,out)=>u<=.1?stem.getPoint(u*10,out):bend.getPoint((u-.1)/.9,out);
 arm.getTangentAt=(u,out)=>u<=.1?stem.getTangent(u*10,out):bend.getTangent((u-.1)/.9,out);
 const lamp=new T.TubeGeometry(arm,10,.044,7,false);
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
    diffuseColor.rgb*=vec3(1.73,1.48,1.21);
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
 // The upper deck sees the same veil along the boulevard and through
 // the side windows. Eye-space Z alone made a tower change contrast when
 // turning the camera in place. Include leaves, rails and tarmac as well.
 for(const material of [solid,glazing,greenery,asphalt||fallbackRoad,contact]){
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
   compile.call(this,shader,renderer);
   shader.vertexShader='varying vec3 streetView;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    streetView=mvPosition.xyz;`);
   shader.fragmentShader='varying vec3 streetView;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
    #ifdef USE_FOG
     float span=length(streetView);
     float air=.33*smoothstep(8.,56.,span)+.43*smoothstep(37.,93.,span);
     // The tinted lower windows already supply part of this veil.
     // Always meet the sky before a road section can be recycled.
     air*=mix(.53,1.,smoothstep(2.80,3.41,cameraPosition.y));
     air=mix(air,1.,smoothstep(74.,121.,span));
     // A neutral, sunlit haze sits below the cyan sky. Preserve
     // the cool colour of the curtain wall even under direct sun.
     vec3 mist=mix(fogColor,vec3(.761,.804,.793),.72);
     vec3 wall=mix(gl_FragColor.rgb,gl_FragColor.rgb*vec3(.81,.833,.836),smoothstep(9.,35.,span));
     gl_FragColor.rgb=mix(wall,mix(mist,fogColor,smoothstep(70.,115.,span)),air);
    #endif`);
  };
  material.customProgramCacheKey=()=>key+'-street-air430';
 }
 // All moving scenery, including curved curtain wall panels, shares the
 // same seven batches. The station cut-out can only reduce these counts.
 const specs={ground:[box,solid,108,false],asphalt:[box,asphalt||fallbackRoad,2,false],shell:[box,solid,256,false],lamps:[lamp,solid,11,false],windows:[face,glazing,72,false],foliage:[crown,greenery,144,true],contact:[patch,contact,40,false]};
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
  // Consecutive sections make up one district. Decorations use separate
  // streams so a platform cut-out can't reshuffle the following skyline.
  const district=sectionRandom(seed^0x78c430,Math.floor(key/3));
  const broadGreen=district()<.34,roundLot=Math.floor(3*district());
  const breakLot=(roundLot+(district()<.5?1:2))%3;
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
   if(!base)put('contact','#26352d',x,.005,z,w+4,1,depth+3);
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
   structure('#858881',x,.215,z,w+.39,.43,depth+.41);
   structure('#6a746f',x,.48,z,w+.26,.096,depth+.26);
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
  // A curved glass corner catches a moving strip of sky as the coach
  // passes. Use chords in the existing facade batch, with a shared soffit
  // and a recessed plant room. Every chord is registered to the same floor.
  function glassTower(x,z,w,h,d){
   const r=Math.min(w,d)*.29,turn=Math.PI/2;
   const a=w/2-r,b=d/2-r;
   for(let i=0;i<4;i++){
    const yaw=i*turn,dx=Math.sin(yaw),dz=Math.cos(yaw);
    put('windows','#ffffff',x+dx*w/2,h/2,z+dz*d/2,(i%2?2*b:2*a)+.004,h,1,yaw,4);
    const cx=x+a*(dx+dz),cz=z+b*(dz-dx);
    for(let j=0;j<3;j++){
     const angle=yaw+turn*(j+.5)/3,apothem=r*Math.cos(turn/6);
     put('windows','#ffffff',cx+Math.sin(angle)*apothem,h/2,cz+Math.cos(angle)*apothem,
      2*r*Math.sin(turn/6)+.004,h,1,angle,4);
    }
   }
   structure('#668798',x,h-.37,z,w*.83,.67,d*.83);
   structure('#859598',x,h+.54,z,w*.64,1.1,d*.63);
   put('contact','#223645',x,.002,z,w+3,1,d+2);
  }
  const middle=LENGTH/2;
  const axis=-13.3;
  // Seen from the upper deck, the tree-lined shoulder and the return
  // carriageway have different depths. The station is cut from every
  // raised element on the positive-Z bank, including the zebra of rails.
  ground('#82866e',middle,-.48,axis,LENGTH,.50,223);
  put('asphalt','#ffffff',middle,-.129,axis,LENGTH,.17,23.6);
  const left=stationX-8.9-key*LENGTH,right=stationX+15.8-key*LENGTH;
  function strip(color,y,z,height,depth){
   if(z+depth/2<-8.1||z-depth/2>12.60){
    ground(color,middle,y,z,LENGTH,height,depth);return;
   }
   for(const [a,b] of [[0,Math.min(LENGTH,left)],[Math.max(0,right),LENGTH]]){
    if(b>a)ground(color,(a+b)/2,y,z,b-a,height,depth);
   }
  }
  for(const side of [-1,1]){
   const curb=side>0?19.76:10.76;
   const edge=curb+1.60;
   // Only cut as far as the back of the station. Pads and their
   // contact shadows beyond it still need continuous ground under them.
   const farEdge=side>0?26:111.57;
   strip(side>0?'#737867':'#637238',-.117,axis+side*(edge+farEdge)*.5,.23,farEdge-edge);
   if(side>0)ground('#737867',middle,-.117,axis+(26+111.57)*.5,LENGTH,.23,111.57-26);
   strip('#a8a698',.014,axis+side*(curb+1.32),.066,2.77);
   if(side>0){
    // The shoulder meets the asphalt at 11.8 m; extend its thin wearing
    // course over the last 455 mm. Keep the road UVs and station cutout.
    strip('#645f5a',-.116,axis+15.8575,.15,8.115);
    strip('#645f5a',-.0425,axis+11.5725,.003,.455);
    strip('#aaa89e',.0135,axis+10.85,.115,.55);
    strip('#eae7db',-.033,axis+11.45,.009,.097);
   }
   for(const d of [5.03,6.17,10.32])strip('#f5f1de',-.036,axis+side*d,.01,.112);
   strip('#bdb9ac',.084,axis+side*curb,.17,.225);
   strip('#8b8984',.282,axis+side*5.63,.215,.123);
   strip('#bdbab1',.438,axis+side*5.63,.082,.168);
   strip('#5b5954',.348,axis+side*5.63,.033,.14);
   for(let x=1.5;x<LENGTH;x+=3){
    if(side===1&&x>left-.15&&x<right+.15)continue;
    ground('#636660',x,.154,axis+side*5.63,.114,.40,.144);
    if(x%12===1.5)ground('#ddd9c6',x,.337,axis+side*5.63,.144,.677,.177);
   }
  }
  for(let x=3;x<LENGTH;x+=6){
   ground('#ffde78',x,-.035,axis,2.48,.01,.117);
   ground('#eeebe4',x,-.035,axis-8.3,2.5,.01,.095);
   if(x<left-1.25||x>right+1.25){
    ground('#eeebe4',x,-.035,axis+8.3,2.5,.01,.095);
    ground('#eeebe4',x,-.030,axis+15.48,2.5,.01,.115);
   }
  }
  function post(x,distance,side,scale=1){
   if(distance>0&&x>left-.9&&x<right+.9)return;
   const z=axis+distance;
   put('lamps','#1b2023',x,.03,z,1,scale,1,side<0?0:Math.PI);
   structure('#363638',x,.34,z,.153,.65,.153);
   structure('#252829',x,.03+6.77*scale,z-side*1.38,.203,.108,.61);
   structure('#eee0c0',x,.03+6.77*scale-.064,z-side*1.4,.161,.032,.477);
  }
  // Paired stems on the median, staggered with the single lamps next to
  // the trees. The visible section length is an integer number of spans.
  for(const x of [6,22,38]){
   post(x,-10.96,-1);
   post(x+4,5.87,1,.956);
   post(x+4.52,5.87,1,.956);
  }
  for(const x of [2,26])post(x,19.84,1);
  // The long horizontal strip beyond the lamps is a paved frontage.
  // It recedes behind the trees, with a step and shade at the pavement.
  ground('#848077',middle,.008,axis+34.96,LENGTH,.028,2);
  ground('#535452',middle,.042,axis+33.94,LENGTH,.088,.12);
  ground('#858880',middle,.011,axis-25.7,LENGTH,.026,1.67);
  ground('#6e756b',middle,.061,axis-24.92,LENGTH,.138,.12);
  for(const side of [-1,1]){
   const green=side<0;
   const lot=sectionRandom(seed^(green?0x78a1:0xab30),key);
   const mainX=13+lot()*22;
   const end=mainX>24?6.6:41.4;
   // Light, projecting slabs on the closer bank. Across the return lanes
   // there are longer breaks between the slender, vertical towers.
   if(green){
    const height=(7+Math.floor(lot()*(broadGreen?5:3)))*2.72+.34;
    const width=14.2+lot()*6.5,depth=11.3+lot()*3.6;
    const z=axis-(27.7+lot()*4.5+depth*.5);
    if(key===0||lot()>(broadGreen?.31:.17)){
     tower(mainX,z,width,height,depth,side,0,'#b8baac',0,true);
     structure('#b5bcaf',mainX+.6,height+.76,z,width*.57,1.4,depth*.67);
     structure('#dad7cb',mainX+.6,height+1.46,z,width*.6,.23,depth*.69);
    }
    if(lot()<.54&&Math.abs(end-mainX)>17.2){
     const w=9.2+lot()*1.8;
     tower(end,axis-37.5,w,2.68*(3+Math.floor(lot()*2))+.34,8.12,side,3,PLASTER[3]);
    }
   }else{
    const width=9.9+lot()*3.9,depth=10.1+lot()*3.4;
    const z=axis+36.74+lot()*9.41+depth*.5;
    const h=2.72*(6+Math.floor(lot()*4))+.34;
    const phase=key-Math.floor(key/3)*3;
    if(phase===roundLot){
     glassTower(mainX,z,width+1.7,h,depth);
    }else if(key===0||phase!==breakLot||lot()<.32){
     tower(mainX,z,width,h,depth,side,1,PLASTER[1],0,true);
     structure('#9baab2',mainX,h+.7,z,width*.8,1.25,depth*.76);
     structure('#d5d4c9',mainX,h+1.43,z,width*.85,.28,depth*.79);
    }
   }
   const verge=sectionRandom(seed^(green?0x796b:0x635d),key);
   // Small, uneven stands behind the pavement leave visible gaps. On
   // the opposite bank the trees are beyond all of the return lanes.
   const groups=green?2+(verge()<.49?1:0):1;
   for(let g=0;g<groups;g++){
    const center=(g+.5)*LENGTH/groups+(verge()-.5)*9;
    const count=green?2+Math.floor(verge()*2):3+Math.floor(verge()*3);
    for(let j=0;j<count;j++){
     const x=center+(j-(count-1)*.5)*(3.67+verge()*.75);
     const depth=green?(j===0?15.94+verge()*.98:17.5+verge()*4.85):30.41+verge()*2.46;
     const z=axis+side*depth;
     tree(x,z,(green?1.04:.79)+verge()*.48,verge);
     for(const dx of [-1.16,1.11]){
      const size=.63+.49*verge();
      put('foliage',dx>0?'#85962f':'#63772c',x+dx,size*.63,z-side*1.47,1.9,size,1.37,verge());
     }
    }
   }
   // Stagger the far silhouettes against the gaps in the first bank.
   // There is always an open longitudinal gap on both sides of each lot.
   const far=sectionRandom(seed^(green?0x35bb:0x776f),key);
   const x=end+(end<24?4:-4)+(far()-.5)*4;
   const w=11.9+far()*4.1,d=9.2+far()*3.15;
   const z=axis+side*((green?50:59)+far()*3.8+d*.5);
   const h=2.72*(5+Math.floor(far()*6))+.34;
   const style=far()<.60?1:green?2:0;
   // Let a gap continue across two streets occasionally so the lower
   // saloon can see all the way to a distant silhouette, even at speed.
   if(far()>(green?.20:.24)){
    tower(x,z,w,h,d,side,style,PLASTER[style]);
    if(far()<.59)tower(x+.41,z,w*.73,2.72*(1+Math.floor(far()*2))+.34,d*.66,side,style,'#a7b7bf',h+.17);
   }
   for(let i=0;i<2;i++){
    if(i===1&&far()<.57)continue;
    const dx=11.6+i*24+(far()-.5)*5;
    const depth=(green?76:84)+far()*7;
    const type=far()>.8?3:1;
    tower(dx,axis+side*depth,9+far()*7,12+far()*22,9.6,side,type,PLASTER[type]);
   }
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
