import {DAY_SUN_SCALE} from './room-lighting58.js?v=campus-297&rev=456';
import * as T from './vendor/three.module.js';
import {diningPlanForSeats} from './hotpot-layout70.js?v=campus-298&rev=424';
import {SERVING_SOLIDS} from './upper-floors85.js?v=campus-296&rev=454';
import {toiletPlanForSeats,TOILET_STALL_SIZE,stallPoint} from './toilet-layout70.js?v=campus-299&rev=452';
import {CLASSROOM,CEILING_HEIGHT,CLASS_TURN,PODIUM,CORRIDOR,OFFICE,teachingRoomHeight,hasWideCourtyard,hasLongHallWindow,floorTiles} from './classroom-layout.js?v=campus-334&rev=456';
// The three colour channels store window bounce near the floor, window bounce
// at eye height, and light near the suspended tubes in each room. One bilinear
// lookup covers the architecture on both desktop and touch devices.
// Reuse the filtered sun visibility already computed for the direct beam.
// The desk and floor can then retain the cast silhouette under bright sky
// fill. No second shadow lookup, including on the low quality path.
// The teaching and fill lights are directional too. Only scale the beam
// that points back toward the windows. This also covers the mobile path
// with no shadow atlas, where the order of the lights can differ.
const roomSunPass=T.ShaderChunk.lights_fragment_begin.replace(
 'getDirectionalLightInfo( directionalLight, directLight );',
 '$&\n directLight.color *= 1. + extraWindowLight * step(.999, dot(directLight.direction,mat3(viewMatrix)*directionToSun));'
).replace(
 /directLight\.color \*= ([^;]*getShadow\( directionalShadowMap\[ i \][^;]*);/,
 'roomSunVisibility = $1; directLight.color *= roomSunVisibility;'
);
const margin=.44;
const left=CLASSROOM.minX-margin,right=CORRIDOR.maxX+margin;
const back=CORRIDOR.minZ-margin,front=CORRIDOR.maxZ+margin;
const partition=(CLASSROOM.maxX+CORRIDOR.minX)/2;
const width=80,height=112;

// A soft 3x3 filter can erase the shadow of a single tubular leg.
// Interpolate four depth comparisons for ordinary floors and small shadow
// maps. The full lecture pass can soften the sash with the engine filter;
// rubber feet are independent of the real-time shadow atlas.
const floorShadows=T.ShaderChunk.shadowmap_pars_fragment.replace(
 '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )',
 `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
   if(campusDay88 && (classroomDay||lecture) && !lateCleanup && (shadowMapSize.x<1536.||!lecture) && vCampusPosition88.x<${partition.toFixed(4)}){
    vec2 stepUV=1./shadowMapSize;
    vec2 pixel=shadowCoord.xy*shadowMapSize-.5;
    vec2 uv=(floor(pixel)+.5)*stepUV;
    vec2 t=fract(pixel);
    float a=texture2DCompare(shadowMap,uv,shadowCoord.z);
    float b=texture2DCompare(shadowMap,uv+vec2(stepUV.x,0.),shadowCoord.z);
    float c=texture2DCompare(shadowMap,uv+vec2(0.,stepUV.y),shadowCoord.z);
    float d=texture2DCompare(shadowMap,uv+stepUV,shadowCoord.z);
    return mix(1.,mix(mix(a,b,t.x),mix(c,d,t.x),t.y),shadowIntensity);
   }`
);

// Only these rooms have the standard school desk at ground level. In
// particular, a raised seat must never cast this pattern on a lower stair.
const flatDesks=new Set(['classroom','night','cleanup','exam','cafeteria']);

// Diffuse contact beneath each furniture cluster. Built only when its seats move.
// Coordinates are shared with the real desks, including rotated classroom layouts.
function makeSeatShade(assets){
 // A 28 mm chair tube is narrower than one cell of the broad sky mask.
 // Resolve the actual foot contacts separately, only on layout changes.
 const w=256,h=320,detailScale=3,fw=w*detailScale,fh=h*detailScale;
 const feet={value:null};
 let contactsActive=false;
 // Pack two lobes in one filtered fetch. Red is the rubber touching
 // the floor. Green is the angular extent of the lower tube seen against
 // the broad courtyard sky, strongest at its foot. It also exists in
 // shadow, independent of the much longer real-time sun silhouette.
 const dx=(CLASSROOM.maxX-CLASSROOM.minX)/fw,dz=(CLASSROOM.maxZ-CLASSROOM.minZ)/fh;
 function stamp(x,z,radius,topX,topZ,height,levels,level){
  const pixels=feet.value.image.data;
  // The lower tubing screens a wide side window. Its soft trace
  // runs across the aisle, close to the bearing of the direct sun.
  const endX=topX+.78*height,endZ=topZ-.026*height;
  const vx=endX-x,vz=endZ-z,inv=1/(vx*vx+vz*vz);
  const pad=.10+.26*height;
  const minI=Math.max(0,Math.floor((Math.min(x,endX)-pad-CLASSROOM.minX)/dx));
  const maxI=Math.min(fw,Math.ceil((Math.max(x,endX)+pad-CLASSROOM.minX)/dx));
  const minJ=Math.max(0,Math.floor((Math.min(z,endZ)-pad-CLASSROOM.minZ)/dz));
  const maxJ=Math.min(fh,Math.ceil((Math.max(z,endZ)+pad-CLASSROOM.minZ)/dz));
  for(let j=minJ;j<maxJ;j++)for(let i=minI;i<maxI;i++){
   const u=CLASSROOM.minX+(i+.5)*dx-x,v=CLASSROOM.minZ+(j+.5)*dz-z;
   if(levels&&levels[Math.floor(j/detailScale)*w+Math.floor(i/detailScale)]!==level)continue;
   const k=(j*fw+i)*2,r2=u*u+v*v;
   if(r2<.0144){
    const d=Math.max(0,Math.sqrt(r2)-radius);
    const contact=.83*Math.exp(-3300*d*d)+.17*Math.exp(-530*d*d);
    pixels[k]=Math.max(pixels[k],Math.round(255*contact));
   }
   const t=Math.min(1,Math.max(0,(u*vx+v*vz)*inv));
   const spread=.052+.25*height*t;
   const lateral=((u-t*vx)**2+(v-t*vz)**2)/(spread*spread);
   if(lateral>3)continue;
   const cover=Math.exp(-1.5*lateral)*(.052/spread)*(1-t*t);
   pixels[k+1]+=Math.round((255-pixels[k+1])*cover);
  }
 }
 const data=new Uint8Array(w*h),texture=new T.DataTexture(data,w,h,T.RedFormat);
 texture.minFilter=texture.magFilter=T.LinearFilter;texture.name='classroom-seat-occlusion';
 const pixelX=(CLASSROOM.maxX-CLASSROOM.minX)/w,pixelZ=(CLASSROOM.maxZ-CLASSROOM.minZ)/h;
 // A tabletop only occludes the landing that supports it. Store heights
 // on the broad mask's grid, also shared by the finer foot pass.
 const cell=(x,z)=>Math.max(0,Math.min(w-1,Math.floor((x-CLASSROOM.minX)/pixelX)))+
    w*Math.max(0,Math.min(h-1,Math.floor((z-CLASSROOM.minZ)/pixelZ)));
 function footprint(x,z,yaw,sx,sz,strength,softEdge=0){
  const radius=2*Math.max(sx,sz)+softEdge,c=Math.cos(yaw),s=Math.sin(yaw);
  const col0=Math.max(0,Math.floor((x-radius-CLASSROOM.minX)/pixelX)),col1=Math.min(w,Math.ceil((x+radius-CLASSROOM.minX)/pixelX));
  const row0=Math.max(0,Math.floor((z-radius-CLASSROOM.minZ)/pixelZ)),row1=Math.min(h,Math.ceil((z+radius-CLASSROOM.minZ)/pixelZ));
  for(let row=row0;row<row1;row++)for(let col=col0;col<col1;col++){
   const dx=CLASSROOM.minX+(col+.5)*pixelX-x,dz=CLASSROOM.minZ+(row+.5)*pixelZ-z;
   const u=c*dx-s*dz,v=s*dx+c*dz;
   // The broad tabletop shelters a rectangular area. Only the small feet
   // and the rounded seat make individual oval contacts.
   const falloff=softEdge?(Math.max(0,Math.abs(u)-sx)**2+Math.max(0,Math.abs(v)-sz)**2)/(softEdge*softEdge)
                         :(u/sx)**2+(v/sz)**2;
   const shade=strength*Math.exp(-1.65*falloff),i=row*w+col;
   data[i]+=Math.round((255-data[i])*shade);
  }
 }
 // Project each horizontal panel onto the sky hemisphere seen by a tile.
 // Integrate over its four edges once per layout. No flat centre or hard
 // rectangular outline, even where several desks meet at a corner.
 function panel(x,z,yaw,a,b,height,depth,levels,level){
  const c=Math.cos(yaw),s=Math.sin(yaw),h2=height*height;
  function edge(d,lo,hi){
   const inv=1/Math.sqrt(h2+d*d);
   return d*inv*(Math.atan(hi*inv)-Math.atan(lo*inv));
  }
  function sky(u,v){
   return edge(a-u,-b-v,b-v)+edge(a+u,-b-v,b-v)+edge(b-v,-a-u,a-u)+edge(b+v,-a-u,a-u);
  }
  const gain=depth/sky(0,0),r=Math.hypot(a,b)+height*1.65;
  const x0=Math.max(0,Math.floor((x-r-CLASSROOM.minX)/pixelX)),x1=Math.min(w,Math.ceil((x+r-CLASSROOM.minX)/pixelX));
  const z0=Math.max(0,Math.floor((z-r-CLASSROOM.minZ)/pixelZ)),z1=Math.min(h,Math.ceil((z+r-CLASSROOM.minZ)/pixelZ));
  for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
   const dx=CLASSROOM.minX+(i+.5)*pixelX-x,dz=CLASSROOM.minZ+(j+.5)*pixelZ-z;
   const r2=(dx*dx+dz*dz)/(r*r);
   if(r2>=1)continue;
   const k=j*w+i;
   if(levels&&levels[k]!==level)continue;
   const shade=sky(c*dx-s*dz,s*dx+c*dz)*gain*(1-T.MathUtils.smoothstep(r2,.48,1));
   data[k]+=Math.round((255-data[k])*shade);
  }
 }
 function setSeats(seats){
  data.fill(0);
  const map=seats[0]?.map,flat=flatDesks.has(map);
  const stepped=map==='tiered',detail=stepped||flat&&map!=='night';
  const levels=stepped?new Uint8Array(w*h):null;
  if(stepped){
   const px=x=>Math.max(0,Math.min(w,Math.round((x-CLASSROOM.minX)/pixelX)));
   const pz=z=>Math.max(0,Math.min(h,Math.round((z-CLASSROOM.minZ)/pixelZ)));
   for(const tile of floorTiles(map,seats)){
    const x0=px(tile.minX),x1=px(tile.maxX),y1=pz(tile.maxZ);
    const height=Math.round(tile.height*160);
    for(let j=pz(tile.minZ);j<y1;j++)levels.fill(height,w*j+x0,w*j+x1);
   }
  }
  if(detail&&!feet.value){
   const t=new T.DataTexture(new Uint8Array(fw*fh*2),fw,fh,T.RGFormat);
   t.name='rubber-foot-contacts';t.generateMipmaps=true;
   t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
   assets.add(t);feet.value=t;
  }
  if(feet.value&&(detail||contactsActive)){
   feet.value.image.data.fill(0);
   feet.value.needsUpdate=true;
  }
  contactsActive=detail;
  if(map==='cafeteria'){
   // Real runs and elbows, including the open transverse walk between runs.
   // Two scales separate the tight contact at the toe from the broad return.
   for(const part of SERVING_SOLIDS){
    const x=(part.minX+part.maxX)/2,z=(part.minZ+part.maxZ)/2;
    const sx=(part.maxX-part.minX)/2,sz=(part.maxZ-part.minZ)/2;
    footprint(x,z,0,sx-.07,sz-.07,.87,.20);
    footprint(x,z,0,sx-.12,sz-.12,.49,.37);
   }
  }
  if(seats[0]?.map==='toilet'){
   // The tile shares the classroom's bounds. Only shade fixed panels in the
   // current layout. A moving door must not leave its shadow across an exit.
   const plan=toiletPlanForSeats(seats);
   for(const s of plan.stalls){
    // A joined enclosure has one area of soft shade. Overlapping one
    // footprint per bowl would imply partitions through the shared space.
    if(s.id!==s.groupStart)continue;
    const center=stallPoint(s,(s.groupSize-1)*TOILET_STALL_SIZE.width/2,-.25);
    footprint(center.x,center.z,s.yaw,TOILET_STALL_SIZE.width*(s.groupSize*.5-.08),TOILET_STALL_SIZE.depth*.36,.23,.49);
   }
   for(const part of plan.solids){
    if(part.minY>.2)continue;
    const atFloor=part.minY===0;
    footprint((part.minX+part.maxX)*.5,(part.minZ+part.maxZ)*.5,0,
     (part.maxX-part.minX)*.5,(part.maxZ-part.minZ)*.5,atFloor?.60:.32,atFloor?.19:.34);
   }
   texture.needsUpdate=true;
   return;
  }
  const sharedTables=seats[0]?.map==='hotpot';
  if(sharedTables){
   // One shadow per tabletop, regardless of the number of diners.
   const dining=diningPlanForSeats(seats);
   for(const t of dining.tables){
    const half=t.size*.5;
    footprint(t.x,t.z,0,half-.31,half-.31,.60,.65);
   }
   for(const plinth of dining.solids){
    if(!plinth.id.startsWith('hotpot-foot-'))continue;
    footprint((plinth.minX+plinth.maxX)*.5,(plinth.minZ+plinth.maxZ)*.5,0,
     (plinth.maxX-plinth.minX)*.5,(plinth.maxZ-plinth.minZ)*.5,.79,.27);
   }
   for(const s of dining.screens)footprint(s.x,s.z,s.yaw,s.width*.5,s.depth*.5,.79,.29);
  }
  for(const seat of seats){
   const yaw=seat.yaw||0;
   const supports=[];
   const level=levels?.[cell(seat.x,seat.z)];
   if(!sharedTables){
    if(stepped){
     panel(seat.deskX+.043,seat.deskZ-.012,yaw,.587,.394,.714,.49,levels,level);
     panel(seat.deskX,seat.deskZ,yaw,.48,.278,.469,.425,levels,level);
    }else if(flat){
     // Broad occlusion from the laminated top, then the darker drawer
     // beneath it. Raised cleanup chairs leave no contact in the aisle.
     if(map==='classroom'){
      // The tray is lower than the writing surface. The stool sits lower
      // still, so its occlusion falls off over a much shorter distance.
      panel(seat.deskX,seat.deskZ,yaw,.58,.397,.76,.39);
      panel(seat.deskX,seat.deskZ,yaw,.49,.30,.586,.343);
     }else{
      if(detail){
       // A raised chair adds no shadow at ground level. Keep only the
       // real desk, its tray and the four tube ends on this landing.
       panel(seat.deskX,seat.deskZ,yaw,.58,.396,.70,.43);
       panel(seat.deskX,seat.deskZ,yaw,.49,.29,.526,.40);
      }else{
       footprint(seat.deskX,seat.deskZ,yaw,.43,.24,.45,seat.standing ? .27 : .42);
       footprint(seat.deskX,seat.deskZ,yaw,.35,.16,.53,.28);
      }
     }
    }else footprint(seat.deskX,seat.deskZ,yaw,.40,.19,.63,.30);
    supports.push([seat.deskX,seat.deskZ,.563,[-.394,.394]]);
   }
   // During cleanup the chair rests upside down on the desk.
   if(!seat.standing){
    if(stepped){
     panel(seat.x,seat.z,yaw,.242,.227,.388,.564,levels,level);
    }else if(detail)panel(seat.x,seat.z,yaw,.249,.221,.45,.515);
    else footprint(seat.x,seat.z,yaw,.42,.40,.55);
    // The tubular chair is slightly deeper behind the seat centre.
    supports.push([seat.x,seat.z,.225,(flat||stepped)?[-.277,.224]:[-.25,.25]]);
   }
   for(const [cx,cz,fx,ends] of supports)
    for(const a of [-fx,fx])for(const b of ends){
     const x=cx+Math.cos(yaw)*a+Math.sin(yaw)*b,z=cz-Math.sin(yaw)*a+Math.cos(yaw)*b;
     if(detail){
      // Splayed tubes narrow towards the runners. Rotate the leg, but
      // keep the sky source outside the same wall on all seating plans.
      const desk=fx>.4;
      const tx=Math.sign(a)*(desk?.532:b<0?.242:.225);
      const tz=desk?Math.sign(b)*.256:b<0?-.252:.214;
      stamp(x,z,desk?.019:.016,cx+Math.cos(yaw)*tx+Math.sin(yaw)*tz,
       cz-Math.sin(yaw)*tx+Math.cos(yaw)*tz,desk?.822:.389,levels,level);
     }else{
      if(flat)footprint(x,z,0,.175,.175,.28);
      footprint(x,z,0,.103,.103,.76);
     }
    }
  }
  texture.needsUpdate=true;
 }
 return {texture,feet,setSeats};
}
function makeDaySky(afternoon=false,palette=null){
 const w=256,h=128,pixels=new Uint8Array(w*h*4);
 const horizon=palette?.horizon??(afternoon?[245,188,149]:[192,218,215]),zenith=palette?.zenith??(afternoon?[154,145,176]:[103,178,212]);
 for(let y=0;y<h;y++){
  const altitude=Math.sin(((y+.5)/h-.5)*Math.PI);
  const rise=Math.pow(Math.max(0,altitude),.70);
  for(let x=0;x<w;x++){
   const towardWindows=.5-.5*Math.cos(((x+.5)/w-.5)*2*Math.PI);
   const haze=towardWindows*.08*(1-rise);
   const i=(y*w+x)*4;
   for(let c=0;c<3;c++)pixels[i+c]=Math.round(T.MathUtils.lerp(horizon[c],zenith[c],rise*(1-haze)));
   pixels[i+3]=255;
  }
 }
 const sky=new T.DataTexture(pixels,w,h,T.RGBAFormat);
 sky.name=afternoon?'class-cleaning-afternoon-sky':'ordinary-classroom-day-sky';sky.mapping=T.EquirectangularReflectionMapping;
 sky.colorSpace=T.SRGBColorSpace;sky.magFilter=sky.minFilter=T.LinearFilter;sky.needsUpdate=true;return sky;
}

function makeBounceMap(openings,lamps,classroomLamps){
 const data=new Uint8Array(width*height*4);
 for(let row=0;row<height;row++)for(let col=0;col<width;col++){
  const x=left+(col+.5)/width*(right-left),z=back+(row+.5)/height*(front-back);
  const hall=x>partition;
  let low=0,high=0,nearestLamp=Infinity;
  for(const pane of openings){
   if(hall?pane.side===-1:pane.side===2)continue;
   // A gathered curtain transmits some diffuse light even where it blocks a beam.
   const inset=(pane.covered||0)*.69;
   const dx=Math.max(.36,Math.abs(x-pane.x)),dz=Math.max(0,pane.minZ+inset-z,z-pane.maxZ+inset);
   const d=Math.hypot(dx,dz),arc=Math.atan2(pane.maxZ-inset-z,dx)-Math.atan2(pane.minZ+inset-z,dx);
   const weight=arc*(pane.side===1?(hall?.42:.23):1);
   low+=weight*(Math.atan2(pane.top-.28,d)-Math.atan2(pane.bottom-.28,d));
   high+=weight*(Math.atan2(pane.top-2.05,d)-Math.atan2(pane.bottom-2.05,d));
  }
  // Use the existing blue channel for the local glow of each linear fitting.
  // Never let a light on the other side of the wall illuminate this ceiling.
  for(const p of hall?lamps:classroomLamps){
   const dz=Math.max(0,Math.abs(z-p.z)-(p.halfLength??.58));
   nearestLamp=Math.min(nearestLamp,(x-p.x)**2+dz*dz);
  }
  const edge=hall?Math.min(x-partition,CORRIDOR.maxX-x,z-CORRIDOR.minZ,CORRIDOR.maxZ-z)
   :Math.min(x-CLASSROOM.minX,partition-x,z-CLASSROOM.minZ,CLASSROOM.maxZ-z);
  const i=(row*width+col)*4;
  data[i]=Math.round(255*(1-Math.exp(-1.05*low)));
  data[i+1]=Math.round(255*(1-Math.exp(-.83*high)));
  data[i+2]=Math.round(255*Math.exp(-nearestLamp/(hall?1.65:1.35)));
  data[i+3]=Math.round(255*T.MathUtils.smoothstep(edge,-.15,1.35));
 }
 const map=new T.DataTexture(data,width,height,T.RGBAFormat);
 map.name='ordinary-classroom-window-bounce';map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
 return map;
}

// Parentheses keep a negative building coordinate from forming the GLSL
// decrement token when it follows a subtraction in a projected ray.
const f=n=>'('+n.toFixed(4)+')';
const location=`
 vec3 p88=vCampusPosition88;
 bool hall88=p88.x>${f(partition)};
 bool inside88=p88.x>${f(left)}&&p88.x<${f(right)}&&p88.z<(hall88?${f(front)}:${f(CLASSROOM.maxZ+margin)})&&p88.z>(hall88?${f(back)}:${f(CLASSROOM.minZ-margin)});
 vec2 uv88=(p88.xz-vec2(${f(left)},${f(back)}))/vec2(${f(right-left)},${f(front-back)});
`;

// A mipmapped transmission mask follows the actual aperture, aluminium meeting
// rail and transom of each window. Distant light pools have broader penumbrae.
function makeWindowMask(openings,precise=false){
 // Keep several texels across each slim sash, including on the short axis.
 const w=precise?1024:256,h=precise?256:64,data=new Uint8Array(w*h*4),height=4.51,span=CLASSROOM.maxZ-CLASSROOM.minZ;
 const side=openings.filter(o=>o.side===-1);
 for(let row=0;row<h;row++)for(let col=0;col<w;col++){
  const z=CLASSROOM.minZ+(col+.5)*span/w,y=(row+.5)*height/h;
  const pane=side.find(o=>z>o.minZ&&z<o.maxZ&&y>o.bottom&&y<o.top);
  let value=0;
  if(pane){
   const covered=pane.covered||0;
   const jamb=Math.min(z-pane.minZ-covered,pane.maxZ-z-covered,y-pane.bottom,pane.top-y);
   const pitch=(pane.maxZ-pane.minZ)/(pane.lights??2);
   const stile=Math.abs(z-pane.minZ-Math.round((z-pane.minZ)/pitch)*pitch),rail=Math.abs(y-pane.transom);
   value=precise?T.MathUtils.smoothstep(Math.min(jamb-.036,stile-.025,rail-.028),0,.024)
                :T.MathUtils.smoothstep(Math.min(jamb-.065,stile-.035,rail-.04),0,.075);
  }
  // R retains the whole pane for reflected sky. G measures direct sunlight:
  // the courtyard parapet shades the sill and the eave cuts the top strip.
  const direct=precise?value*T.MathUtils.smoothstep(y,1.55,1.68)*(1-T.MathUtils.smoothstep(y,3.34,3.44)):value;
  const index=(row*w+col)*4;
  data[index]=Math.round(value*255);data[index+1]=Math.round(direct*255);data[index+3]=255;
 }
 const mask=new T.DataTexture(data,w,h,T.RGBAFormat);mask.name='ordinary-window-transmission';
 mask.minFilter=T.LinearMipmapLinearFilter;mask.magFilter=T.LinearFilter;mask.generateMipmaps=true;mask.needsUpdate=true;return mask;
}
const sunlight=`
 uniform sampler2D campusWindow94;
 uniform vec3 directionToSun;
 uniform bool ordinaryClass103;
 uniform bool flatSchoolDesks;
 uniform bool lecture;
 uniform bool diningCounters;
 uniform bool lateCleanup;
 uniform bool nightClass;
 float windowTransmission94(vec3 p,float blur){
  float distanceToWindow=max(0.0,p.x-${f(CLASSROOM.minX-.10)});
  // Project back to the pane along the same world-space ray as the shadow map.
  vec2 hit=p.zy+distanceToWindow*directionToSun.zy/max(.001,-directionToSun.x);
  vec2 uv=(hit-vec2(${f(CLASSROOM.minZ)},0.0))/vec2(${f(CLASSROOM.maxZ-CLASSROOM.minZ)},4.51);
  if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))return 0.0;
  // Penumbra grows away from the opening, independent of camera distance.
  vec2 texels=uv*vec2(textureSize(campusWindow94,0));
  float footprint=max(length(dFdx(texels)),length(dFdy(texels)));
  float penumbra=1.0+distanceToWindow*blur*.087;
  return textureLod(campusWindow94,uv,log2(max(footprint,penumbra))).g;
 }
`;
const portableSun=`
 #ifndef USE_SHADOWMAP
  reflectedLight.directDiffuse*=mix(.42,1.0,hall88?0.0:windowTransmission94(p88,1.5));
 #endif`;

// The outage keeps the actual flashlight and moonlit terrazzo. Only the
// furniture and floor inside this room use the live night seat layout.
const nightFinishes={
 floor:`vec2 nightUv=(p88.xz-vec2(${f(CLASSROOM.minX)},${f(CLASSROOM.minZ)}))/vec2(${f(CLASSROOM.maxX-CLASSROOM.minX)},${f(CLASSROOM.maxZ-CLASSROOM.minZ)});
  float covered=min(1.,texture2D(seatShade,nightUv).r*shadowStrength88);
  vec4 sky=texture2D(campusBounce88,uv88);
  diffuseColor.rgb*=mix(vec3(.75,.79,.86),vec3(.92,1.02,1.22),sky.r);
  diffuseColor.rgb*=(1.-.82*covered)*mix(.66,1.,sky.a);`,
 furniture:`float sky=texture2D(campusBounce88,uv88).g;
  if(schoolMaple){
   float face=smoothstep(.61,.94,dot(normal,viewMatrix[1].xyz));
   diffuseColor.rgb*=mix(vec3(.73,.59,.49),vec3(1.30,1.04,.84),face);
   diffuseColor.rgb*=mix(.91,1.15,sky);
  }else{
   diffuseColor.rgb*=mix(.48,.93,smoothstep(.04,.46,p88.y));
  }`
};

const finishes={
 // Door enamel sees the same window return as the room. It is smoother
 // and less yellow than the surrounding plaster, on both faces of the door.
 enamel:`float footShade=smoothstep(.03,1.28,p88.y);
  diffuseColor.rgb*=mix(vec3(.74,.78,.81),vec3(1.06,1.08,1.09),footShade);
  roughnessFactor=.48;`,
 toiletFloor:`vec2 tileUV=(p88.xz-vec2(${f(CLASSROOM.minX)},${f(CLASSROOM.minZ)}))/vec2(${f(CLASSROOM.maxX-CLASSROOM.minX)},${f(CLASSROOM.maxZ-CLASSROOM.minZ)});
  float underPanel=texture2D(seatShade,tileUV).r*min(1.,shadowStrength88);
  diffuseColor.rgb*=mix(vec3(.92,.95,1.015),vec3(1.04,1.04,1.08),day88)*(1.-.66*underPanel);`,
 toiletPanel:`float rim=smoothstep(.22,2.24,p88.y);
  diffuseColor.rgb*=mix(vec3(.72,.76,.815),vec3(1.14,1.15,1.175),rim)*mix(.9,1.04,day88);`,
 fixture:`float aperture=windowTransmission94(p88,2.8);
  float facesWindow=max(0.0,dot(normal,mat3(viewMatrix)*directionToSun));
  diffuseColor.rgb*=mix(vec3(.80,.84,.89),vec3(1.08,1.055,1.015),aperture*facesWindow);
  `,
  wall:`diffuseColor.rgb*=mix(vec3(.895,.875,.838),vec3(1.00,1.005,1.01),day88);
  if(ordinaryClass103&&!hall88){
   // One axis is on the wall, the other measures distance to its return.
   float endWall=max(min(p88.x-${f(CLASSROOM.minX)},${f(CLASSROOM.maxX)}-p88.x),min(p88.z-${f(CLASSROOM.minZ)},${f(CLASSROOM.maxZ)}-p88.z));
   float cove=1.0-smoothstep(.02,.58,schoolCeilingY-p88.y);
   if(dayRoom){
    // Plaster in the reveals stays cool. Just above the sill and on
    // the returns the floor contributes a warmer, weaker secondary light.
    float rim=1.-smoothstep(.08,.52,min(abs(p88.x-${f(CLASSROOM.minX)}),abs(p88.x-${f(CLASSROOM.maxX)})));
    float reveal=rim*(1.-smoothstep(.14,.94,abs(p88.y-3.64)));
    diffuseColor.rgb*=mix(vec3(.86,.875,.88),vec3(.742,.846,.892),reveal);
    // Read the actual west openings: a solid pier cannot cast a sill
    // shadow. The lip cuts the strongest light at the top of the return.
    if(p88.x<${f(CLASSROOM.minX+.31)}&&p88.y<1.10){
     vec2 sillUV=vec2((p88.z-${f(CLASSROOM.minZ)})/${f(CLASSROOM.maxZ-CLASSROOM.minZ)},1.85/4.51);
     float sill=textureLod(campusWindow94,sillUV,4.45).r;
     float lip=smoothstep(.64,1.04,p88.y);
     diffuseColor.rgb*=1.-sill*vec3(.137,.162,.205)*(.66+lip);
    }
    cove=max(cove,1.-smoothstep(.19,1.22,schoolCeilingY-p88.y));
   }
   if(lecture){
    // The window heads are low and the ceiling is tall. Preserve a warm
    // strip of light above the panes without bleaching the upper wall.
    diffuseColor.rgb*=mix(vec3(.978,.908,.838),vec3(.688,.648,.612),smoothstep(2.38,4.78,p88.y));
    cove*=.48;
   }
   if(classroomDay){
    float floorBounce=smoothstep(.15,1.65,p88.y)*(1.0-smoothstep(2.3,3.95,p88.y));
    // Reflected window light fades into each return. The small strip
    // above the skirting stays a little darker than the upper plaster.
    float lowWall=1.-smoothstep(.10,1.06,p88.y);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.94,.916,.88),lowWall);
    diffuseColor.rgb*=mix(vec3(1.07,1.00,.944),vec3(1.02,1.02,1.01),day88);
    diffuseColor.rgb*=mix(vec3(.948,.904,.87),vec3(1.,1.,1.01),day88)*mix(.95,1.02,floorBounce);
   }
   diffuseColor.rgb*=vec3(.962,.974,1.)*mix(.77,1.0,smoothstep(.0,.93,endWall))*(1.0-.32*cove);
   if(p88.z<${f(CLASSROOM.minZ+.10)}){
    // The projecting chalk tray screens a wider strip than the board rim.
    vec2 delta=abs(p88.xy-vec2(${f(CLASS_TURN.x)},2.4))-vec2(3.75,1.09);
    float rim=1.-smoothstep(.0,.104,length(max(delta,vec2(0.))));
    float lip=(1.-smoothstep(.0,.235,abs(p88.y-1.278)))*(1.-smoothstep(.0,.16,delta.x));
    diffuseColor.rgb*=1.-.20*rim-.24*lip;
    if(dayRoom){
     // Warm return from the maple landing. The floor-level darkening in
     // the rest of the room should not extend over the raised platform.
     float rise=1.-smoothstep(.35,1.22,p88.y);
     float along=1.-smoothstep(${f(PODIUM.halfWidth)},${f(PODIUM.halfWidth+.6)},abs(p88.x-${f(CLASS_TURN.x)}));
     float towardWindow=smoothstep(-2.4,3.6,${f(CLASS_TURN.x)}-p88.x);
     float bottom=smoothstep(.16,.23,p88.y);
     diffuseColor.rgb*=1.+along*rise*mix(vec3(.62,.57,.43),vec3(.99,.92,.69),towardWindow);
     diffuseColor.rgb*=mix(.82,1.,bottom);
    }
   }
  }
  if(hall88){
   float end88=smoothstep(0.0,4.0,${f(CORRIDOR.maxZ)}-p88.z);
   float cove88=smoothstep(0.0,.48,4.50-p88.y);
   diffuseColor.rgb*=mix(vec3(.87,.80,.75),vec3(.998,.959,.905),end88)*mix(.73,1.0,cove88);
  }
  if(!lateCleanup){
   float chalk=1.-smoothstep(.08,.32,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.955,1.01,1.075),chalk);
  }
  diffuseColor.rgb*=1.0-.165*(1.0-smoothstep(.06,.65,p88.y));`,
 frame:`diffuseColor.rgb*=mix(vec3(.75,.74,.66),vec3(.90,.87,.82),day88);
  if(lecture&&!hall88&&p88.y>.75){
   // Fade the painted head towards the light spilling from the glazing.
   float head=smoothstep(2.965,3.21,p88.y);
   diffuseColor.rgb*=mix(vec3(.88,1.01,1.085),vec3(2.16,1.85,1.55),head);
   roughnessFactor=.68;
  }
  if(classroomDay&&!hall88&&p88.y>.75){
   float grey=dot(diffuseColor.rgb,vec3(.21,.72,.07));
   diffuseColor.rgb=mix(vec3(grey),diffuseColor.rgb,.72);
   float upFacing=max(0.0,dot(normal,mat3(viewMatrix)*vec3(0.0,1.0,0.0)));
   diffuseColor.rgb*=mix(1.16,1.24,upFacing);
   if(dayRoom)diffuseColor.rgb*=mix(vec3(.575,.705,.755),vec3(.745,.938,.975),upFacing);
  }`,
 floor:`diffuseColor.rgb*=mix(vec3(.85,.85,.82),vec3(1.02,1.028,1.025),day88);
  if(!hall88 && lecture)diffuseColor.rgb*=vec3(.84,.81,.78);
  diffuseColor.rgb*=mix(.88,1.0,field88.a);
  if(hall88){
   diffuseColor.rgb*=mix(vec3(.92,.96,1.),vec3(1.15,1.15,1.11),smoothstep(.08,.80,field88.r))*mix(.84,1.04,field88.a);
  }
  if(!hall88){
   float pool=dayRoom ? 0. : windowTransmission94(p88,ordinaryClass103?2.35:2.8)*${f(DAY_SUN_SCALE)};
   if(ordinaryClass103||flatSchoolDesks){
    vec2 seatUv=(p88.xz-vec2(${f(CLASSROOM.minX)},${f(CLASSROOM.minZ)}))/vec2(${f(CLASSROOM.maxX-CLASSROOM.minX)},${f(CLASSROOM.maxZ-CLASSROOM.minZ)});
    float belowDesk=min(1.,texture2D(seatShade,seatUv).r*shadowStrength88);
    {
     // Quiet the fine aggregate while keeping the texture's larger stone chips.
     const vec3 cement=vec3(.395,.38,.346);
     vec3 fleck=diffuseColor.rgb-cement;
     float sizeContrast=smoothstep(.10,.255,abs(dot(fleck,vec3(.27,.60,.13))));

     // Keep small dark aggregate legible on the shaded side of the aisle.
     float chip=1.-smoothstep(-.19,-.10,dot(fleck,vec3(.27,.60,.13)));
     if(dayRoom||lecture){
      // Cream stone, grey chips and a handful of ochre inclusions.
      // Broad variation in the cement is independent of the 1.62m joints.
      // A slight low pass on the sharp white chips avoids sparkling at
      // floor level. Preserve the chipped edges of the darker aggregate.
      vec3 grain=vec3(0.);
      #ifdef USE_MAP
       grain=texture2D(map,p88.xz*.068+vec2(.31,.66),3.4).rgb-vec3(.447,.425,.375);
      #endif
      float dark=1.-smoothstep(-.18,-.02,dot(fleck,vec3(.27,.60,.13)));
      float closeStone=1.-smoothstep(2.25,5.50,length(vViewPosition));
      float sillSide=1.-smoothstep(1.8,4.15,p88.x-${f(CLASSROOM.minX)});
      float stone=lecture?mix(.257,.447,dark)+.11*chip+.061*closeStone:mix(.165,.381,dark)+.087*chip+.141*closeStone+.1*sillSide;
      float ochre=smoothstep(.072,.157,fleck.r-fleck.b);
      diffuseColor.rgb=max(vec3(.07),cement+fleck*stone+grain*.18+vec3(.175,.097,-.056)*ochre);
     }else diffuseColor.rgb=max(vec3(.065),cement+fleck*(mix(.217,.47,sizeContrast)+.138*chip));
    }
    float grey=dot(diffuseColor.rgb,vec3(.27,.60,.13));
    diffuseColor.rgb=mix(vec3(grey),diffuseColor.rgb,dayRoom?.66:.40)*vec3(1.11,1.105,1.08);
    // The outdoor openings are already in the sun shadow map. Keep the
    // terrazzo diffuse and let direct light carry the panes, not the albedo.
    if(lecture){
     vec2 toe=texture2D(footContacts,seatUv).rg*shadowStrength88;
     diffuseShelter=max(.02,(1.-belowDesk)*(1.-.39*toe.g));
     diffuseColor.rgb*=1.-.65*toe.r;
     roughnessFactor=.81;
    }else if(dayRoom){
     float inner=smoothstep(.25,.93,1.-day88);
     diffuseColor.rgb*=mix(vec3(.739,.706,.679),vec3(.945,.94,.91),inner);
     // Do not bake the soft silhouette into the stone. Light through
     // a gap in the desk legs is independent of the sky hidden by its top.
     diffuseShelter=1.-belowDesk;
     // A contact only attenuates the surface immediately next to a tip.
     // Do not offset it a second time with the directional shadow.
     vec2 contact=texture2D(footContacts,seatUv).rg*shadowStrength88;
     diffuseColor.rgb*=1.-.746*contact.r;
     diffuseShelter*=1.-.32*contact.g;
     roughnessFactor=clamp(.56+2.4*abs(grey-.404),.56,.84);
    }else{
     diffuseColor.rgb*=mix(vec3(.95,.94,.88),vec3(1.084,1.08,1.04),pool)*(1.0-belowDesk*.71);
    }
    if(flatSchoolDesks){
     if(!dayRoom&&!nightClass){
      vec2 foot=texture2D(footContacts,seatUv).rg*shadowStrength88;
      diffuseColor.rgb*=max(.07,(1.-.55*foot.r)*(1.-.345*foot.g));
     }
     // The nearby side of each bank is exposed to the courtyard. Blend
     // two distances down-sun so chair feet never repeat as sharp dots.
     vec2 ray=directionToSun.xz/max(.24,directionToSun.y);
     vec2 shift=.23*ray/vec2(${f(CLASSROOM.maxX-CLASSROOM.minX)},${f(CLASSROOM.maxZ-CLASSROOM.minZ)});
     float soft=dayRoom?belowDesk:
       .57*texture2D(seatShade,seatUv+shift*.48).r+.43*texture2D(seatShade,seatUv+shift).r;
     // Tabletops hide more of the sky on the window side. The real
     // directional shadow still follows students and the window frames.
     float blocked=soft*(.24+.23*pool);
     vec3 shadowTint=diningCounters?vec3(.80,.97,1.09):lateCleanup?vec3(.93,1.01,1.08):vec3(1.06,1.,.90);
     // Keep the long cast shadows independent of the local foot marks.
     if(!dayRoom)diffuseColor.rgb*=mix(1.045,1.09,pool)*(1.-shadowTint*blocked);
     // Warm bounce below the tall orange counter edge, fading out in the gaps.
     if(diningCounters)diffuseColor.rgb*=mix(vec3(1.),vec3(1.24,.99,.79),belowDesk);
     float exposed=(1.-belowDesk)*(1.-soft);
     float towardsPane=smoothstep(.20,.85,day88)*exposed;
     diffuseColor.rgb*=mix(vec3(.95,.96,.99),vec3(1.10,1.105,1.09),towardsPane);
     if(!dayRoom)roughnessFactor=mix(roughnessFactor,.48,towardsPane);
    }
    if(ordinaryClass103&&p88.y<.02&&p88.z<${f(CLASS_TURN.z-PODIUM.front+PODIUM.tread+.22)}){
     vec2 edge=vec2(abs(p88.x-${f(CLASS_TURN.x)})-${f(PODIUM.halfWidth+PODIUM.tread)},p88.z-${f(CLASS_TURN.z-PODIUM.front+PODIUM.tread)});
     float gap=length(max(vec2(0.),edge));
     diffuseColor.rgb*=.58+.27*smoothstep(.0,.044,gap)+.15*smoothstep(.01,.21,gap);
    }
   }else{
    diffuseColor.rgb*=mix(vec3(.88,.91,.96),vec3(1.07,1.045,1.01),pool);
    if(upperFloorSeats||lecture||ordinaryClass103){
     vec2 uv=(p88.xz-vec2(${f(CLASSROOM.minX)},${f(CLASSROOM.minZ)}))/vec2(${f(CLASSROOM.maxX-CLASSROOM.minX)},${f(CLASSROOM.maxZ-CLASSROOM.minZ)});
     // The plan is rebuilt on every change of desk positions. Treads use
     // the same world XZ projection as the furniture above each landing.
     diffuseColor.rgb*=1.0-(lecture ? .78 : .70)*min(1.,shadowStrength88*texture2D(seatShade,uv).r);
    }
   }
  }`,
 furniture:`float wood88=smoothstep(1.22,1.72,diffuseColor.r/max(.001,diffuseColor.g))*(1.0-smoothstep(.50,.86,diffuseColor.b/max(.001,diffuseColor.g)));
  vec3 finish88=ordinaryClass103?vec3(1.04,1.04,.78):vec3(.90,1.04,.89);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*finish88,wood88);
  if(lecture&&!hall88&&!schoolMaple){
   // The same tray and feet travel with the raised desk. The green
   // channel stores floor elevation, not distance from the room origin.
   vec2 landingUv=(p88.xz-vec2(${f(CLASSROOM.minX)},${f(CLASSROOM.minZ)}))/vec2(${f(CLASSROOM.maxX-CLASSROOM.minX)},${f(CLASSROOM.maxZ-CLASSROOM.minZ)});
   float aboveStep=p88.y-texture2D(terrace88,landingUv).g*(255./160.);
   float lip=smoothstep(.60,.83,aboveStep);
   float bottom=1.-smoothstep(.04,.48,aboveStep);
   float down=max(0.,-dot(normal,viewMatrix[1].xyz));
   diffuseColor.rgb*=mix(vec3(.779,.813,.824),vec3(.546,.627,.651),lip)*(1.-.25*bottom-.29*down);
  }
  if(flatSchoolDesks&&!hall88&&!schoolMaple){
   // The metal tray sits immediately under the board. Its lip shelters
   // the uprights, with a second contact darkening only near the floor.
   float under=smoothstep(.41,.81,p88.y)*(1.-smoothstep(.825,.86,p88.y));
   float foot=1.-smoothstep(.025,.31,p88.y);
   if(dayRoom){
    diffuseColor.rgb*=(1.-.28*under-.15*foot)*mix(vec3(1.03,1.01,.98),vec3(1.14,1.12,1.07),day88);
   }else diffuseColor.rgb*=(1.-.40*under-.42*foot)*mix(vec3(.94,.94,.96),vec3(1.125,1.11,1.09),day88);
  }
  if((ordinaryClass103||flatSchoolDesks)&&schoolMaple){
   // Preserve the maple fibres close to the player. Mip filtering merges
   // them across the aisle. Use the existing veneer for both scales.
   float face=abs(dot(normal,viewMatrix[1].xyz));
   vec3 grain=diffuseColor.rgb;
   #ifdef USE_MAP
    vec2 cut=dayRoom?veneerOffset:vec2(0.);
    vec2 grainUv=vec2(vMapUv.x,vMapUv.y*2.)+cut;
    vec3 fibres=texture2D(map,grainUv).rgb;
    // Close up the long fibres break up the lacquer without drawing
    // noise across the room. Repeat the same veneer at a finer scale.
    vec3 pores=texture2D(map,vMapUv*vec2(1.35,5.3)+cut.yx).rgb;
    float localGrain=clamp(pores.g-.405,-.14,.14);
    float grainFalloff=1.-smoothstep(.85,3.9,length(vViewPosition));
    grain*=1.+vec3(.87,1.17,1.35)*localGrain*grainFalloff;
    float tone=clamp(fibres.g-.395,-.115,.115);
    grain*=1.+vec3(.87,1.32,1.52)*tone;
    if(dayRoom)grain*=1.+vec3(.62,1.12,1.39)*grainFalloff*(tone+.38*localGrain);
   #endif
   vec3 honey=vec3(.925,.545,.139);
   diffuseColor.rgb=mix(grain,honey,.075+.205*face);
   // Pressed edges retain the darker amber stain. Overhead bounce
   // spreads across the face of the panel without washing out the fibres.
   float up=dot(normal,viewMatrix[1].xyz);
   float top=smoothstep(.63,.97,up);
   diffuseColor.rgb*=mix(vec3(.86,.62,.44),vec3(1.01,1.07,.95),top);
   diffuseColor.rgb*=mix(.73,1.,smoothstep(-1.,.0,up));
   if(dayRoom){
    // Blonde maple, warmer pressed edges, and a broad satin highlight.
    // Keep the measured maple lightness variation under the stain.
    vec3 veneer=mix(grain,vec3(1.,.776,.236),.448);
    // Only the writing board has a dark exposed laminate. The
    // chair back is amber on both sides, including at the same height.
    vec3 pressed=mix(diffuseColor.rgb,vec3(.875,.377,.054),.34);
    #ifdef USE_MAP
     float sideBand=smoothstep(.235,.32,max(abs(vMapUv.x-.5),abs(vMapUv.y-.5)));
     pressed=mix(pressed,grain*vec3(.74,.50,.295),sideBand);
    #endif
    diffuseColor.rgb=mix(pressed,veneer,top);
   }
   #ifdef USE_MAP
    vec2 panelUv=abs(vMapUv-.50);
    float plane=1.-smoothstep(.05,1.,dot(panelUv*panelUv,vec2(3.63,5.7)));
    float faceOfChair=1.-smoothstep(.10,.49,face);
    float plywoodEdge=smoothstep(.09,.146,panelUv.y);
    diffuseColor.rgb+=faceOfChair*(1.-.80*plywoodEdge)*vec3(.086,.068,.023);
    diffuseColor.rgb+=top*plane*vec3(.056,.045,.021)*(.56+.44*day88);
    if(flatSchoolDesks&&!hall88){
     // Each pressed top is 1.198 by .846 m with its own veneer UVs.
     // Keep the blonde writing face distinct from the amber cut edge.
     float lip=max(smoothstep(.469,.514,panelUv.x),smoothstep(.377,.418,panelUv.y));
     float writing=top*smoothstep(.82,.864,p88.y)*(1.-smoothstep(.88,.91,p88.y));
     if(dayRoom){
      diffuseColor.rgb*=mix(vec3(1.),vec3(.94,.82,.71),writing*lip);
      roughnessFactor=clamp(roughnessFactor+.075-.64*tone-.24*localGrain*grainFalloff,.38,.69);
     }else{
      diffuseColor.rgb*=mix(vec3(1.),vec3(.82,.63,.46),writing*lip);
      diffuseColor.rgb*=mix(vec3(.82,.74,.66),vec3(1.10,1.09,1.04),day88);
      diffuseColor.rgb*=1.+vec3(.82,1.23,1.51)*tone;
      roughnessFactor=clamp(roughnessFactor+.19*lip-.60*tone-.54*localGrain*grainFalloff,.275,.73);
     }
    }
   #endif
   if(flatSchoolDesks&&!dayRoom){
    float aperture=windowTransmission94(p88,2.2)*${f(DAY_SUN_SCALE)};
    diffuseColor.rgb*=mix(vec3(1.07,1.068,1.04),vec3(1.13,1.09,1.02),aperture*face);
   }
  }`,
 ceiling:`if(hall88){
   vec2 course88=vec2((p88.x-${f(CORRIDOR.minX)})/.67,p88.z/2.8);
   course88.y+=.5*mod(floor(course88.x),2.0);
   vec2 cell88=abs(fract(course88+.5)-.5),aa88=max(fwidth(course88),vec2(.00025));
   vec2 joint88=(1.0-smoothstep(vec2(0.0),aa88+vec2(.0045,.0012),cell88))*min(vec2(1.0),vec2(.015,.005)/aa88);
   diffuseColor.rgb*=vec3(.755,.746,.724)*mix(.82,1.25,.32*day88+.68*field88.b)*mix(.78,1.0,field88.a);
   // The return over the dining landing reads as recessed, staggered slabs.
   // Locally attenuate the hall fixtures; the dining room stays unchanged.
   if(diningCounters){
    float foyer=smoothstep(-1.0,11.0,p88.z);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.55,.51),foyer);
    diffuseColor.rgb*=1.-mix(.23,.56,foyer)*max(joint88.x,joint88.y);
   }else diffuseColor.rgb*=1.0-.18*max(joint88.x,joint88.y);
  }else{
   if(classroomDay){
    float toWall=min(min(p88.x-${f(CLASSROOM.minX)},${f(CLASSROOM.maxX)}-p88.x),min(p88.z-${f(CLASSROOM.minZ)},${f(CLASSROOM.maxZ)}-p88.z));
    diffuseColor.rgb*=mix(vec3(.695,.72,.737),vec3(1.045,1.02,1.01),smoothstep(.02,1.55,toWall));
    if(dayRoom){
     // Warm reflected light thins towards the corners of the ceiling.
     diffuseColor.rgb*=mix(vec3(.50,.51,.54),vec3(.524,.553,.574),smoothstep(.16,2.55,toWall));
    }
   }
   if(lecture)diffuseColor.rgb*=vec3(.533,.536,.574);
   if(!lateCleanup)diffuseColor.rgb*=vec3(1.085,1.01,.94);
   vec3 perimeter=mix(vec3(.80,.82,.80),vec3(.88,.90,.91),field88.a);
   // High plaster reflects some of the light from the floor. The six
   // tubes give soft, local highlights; their housings still have a dark edge.
   vec3 returned=mix(vec3(.90,.90,.89),vec3(.985,.99,1.),day88);
   diffuseColor.rgb*=perimeter*returned*mix(.63,1.,field88.a);
   diffuseColor.rgb*=1.+vec3(.155,.19,.235)*field88.b;
   if(ordinaryClass103)diffuseColor.rgb*=vec3(.99,.99,1.0)*mix(.73,1.0,smoothstep(.02,1.05,min(min(p88.x-${f(CLASSROOM.minX)},${f(CLASSROOM.maxX)}-p88.x),min(p88.z-${f(CLASSROOM.minZ)},${f(CLASSROOM.maxZ)}-p88.z))));
  }`,
 glass:`// Both sliding tracks straddle the room boundary. A pane's finish
  // follows its material and the view, independently of its track or hinge.
  vec2 border88=min(vPaneUv88,1.0-vPaneUv88);
  float edge88=1.-smoothstep(.0,.073,min(border88.x,border88.y));
  vec3 sight88=normalize(vViewPosition);
  float grazing88=1.0-abs(dot(normal,sight88));
  float sky88=smoothstep(-.27,.44,dot(reflect(-sight88,normal),viewMatrix[1].xyz));
  vec3 film88=mix(vec3(.265,.438,.494),vec3(.53,.735,.778),sky88);
  if(dayRoom)film88=mix(film88,vec3(.482,.466,.46),.61);
  if(lecture&&!hall88)film88=mix(film88,vec3(.43,.605,.692),.46);
  diffuseColor.rgb=mix(diffuseColor.rgb,film88,.81)*(.96+.065*vPaneUv88.y-.17*edge88);
  diffuseColor.a=min(.94,opacity+.17*grazing88*grazing88+.035*edge88);`
};

export function createClassroomDaylight(openings,lamps,assets,classroomLamps=[],exteriorGlass=[]){
 const seatShade=makeSeatShade(assets),shadowStrength={value:1};
 // A single bilinear lookup gives a leg both the nearby occlusion and
 // the height of its landing. Rebuild only when the furniture moves.
 const aw=128,ah=160,lower=new Uint8Array(aw*ah*2);
 const legShade=new T.DataTexture(lower,aw,ah,T.RGFormat);
 legShade.name='under-desk-irradiance';
 legShade.magFilter=legShade.minFilter=T.LinearFilter;assets.add(legShade);
 function updateFurniture(seats){
  seatShade.setSeats(seats);
  const map=seats[0]?.map;
  lower.fill(0);
  if(map!=='toilet'&&map!=='night'){
   const pixels=seatShade.texture.image.data;
   for(let i=0;i<aw*ah;i++){
    const p=4*aw*Math.floor(i/aw)+2*(i%aw);
    lower[2*i]=Math.round(.25*(pixels[p]+pixels[p+1]+pixels[p+2*aw]+pixels[p+2*aw+1]));
   }
   if(map==='tiered'){
    const px=x=>Math.round(aw*(x-CLASSROOM.minX)/(CLASSROOM.maxX-CLASSROOM.minX));
    const pz=z=>Math.round(ah*(z-CLASSROOM.minZ)/(CLASSROOM.maxZ-CLASSROOM.minZ));
    for(const tile of floorTiles(map,seats)){
     const x1=px(tile.minX),x2=px(tile.maxX),z2=pz(tile.maxZ);
     for(let z=pz(tile.minZ);z<z2;z++)for(let x=x1;x<x2;x++)lower[2*(z*aw+x)+1]=Math.round(tile.height*160);
    }
   }
  }
  legShade.needsUpdate=true;
 }
 const lecture={value:false},flatSchoolDesks={value:false},nightClass={value:false},diningCounters={value:false},lateCleanup={value:false};
 let outerBounds=[];
 const ceilingY={value:0},bounce={value:null},transmission={value:null},plans=new Map();
 function setWindowPlan(map){
  lecture.value=map==='tiered';
  ceilingY.value=teachingRoomHeight(map);
  flatSchoolDesks.value=flatDesks.has(map);
  nightClass.value=map==='night';diningCounters.value=map==='cafeteria';lateCleanup.value=map==='cleanup';
  const key=map==='classroom'||map==='hotpot'||map==='tiered'||map==='toilet'?map:hasWideCourtyard(map)?'poster':'standard';
  const longHall=hasLongHallWindow(map),planKey=longHall?key+'-long-hall':key;
  let plan=plans.get(planKey);
  if(!plan){
   const facade={classroom:0,poster:0,standard:0,tiered:1,toilet:2,hotpot:3}[key];
   const panes=openings.filter(p=>p.side===2?!!p.longHall===longHall:p.facade===facade&&(!p.bay||p.bay===key));
   // Cull individual bays. A single box around the building would force
   // a full-screen resolve even when a mobile player faces a solid wall.
   const exterior=panes.filter(p=>p.side!==1).map(p=>new T.Box3(
    new T.Vector3(p.x-.10,p.bottom,p.minZ),new T.Vector3(p.x+.10,p.top,p.maxZ)));
   plan={panes,exterior,bounce:makeBounceMap(panes,lamps,classroomLamps)};
   assets.add(plan.bounce);plans.set(planKey,plan);
  }
  outerBounds=map==='bus'?[]:map==='playground'?plan.exterior.filter(box=>box.min.x>0):plan.exterior;
  const mask=map==='classroom'?'fineMask':'mask';
  if(!plan[mask]){
   plan[mask]=makeWindowMask(plan.panes,map==='classroom'||map==='tiered');
   assets.add(plan[mask]);
  }
  bounce.value=plan.bounce;transmission.value=plan[mask];
 }
 setWindowPlan('classroom');
 const directionToSun={value:new T.Vector3(-17,6.75,2.4).normalize()};
 const enabled={value:false},ordinary={value:false},classroom={value:false},upperFloorSeats={value:false},bound=new Set(),glassMaterials=[...exteriorGlass];
 // Include both poses of the swinging classroom doors and the office door.
 const paneBounds=[
  new T.Box3(new T.Vector3(partition-1.7,1.04,CLASSROOM.minZ-.2),new T.Vector3(partition+1.7,4.22,CLASSROOM.maxZ+.2)),
  new T.Box3(new T.Vector3(OFFICE.minX,1.,OFFICE.minZ-.12),new T.Vector3(OFFICE.maxX,3.44,OFFICE.minZ+.12)),
  new T.Box3(new T.Vector3(OFFICE.doorMinX-.2,1.28,OFFICE.doorZ-1.7),new T.Vector3(OFFICE.doorMaxX+.2,4.22,OFFICE.doorZ+1.7))
 ];
 const frustum=new T.Frustum(),viewProjection=new T.Matrix4();
 function bind(material,finish){
  if(!material?.isMeshStandardMaterial||bound.has(material))return;
  bound.add(material);
  if(finish==='glass')glassMaterials.push(material);
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   if(finish==='floor'||finish==='furniture'){
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',
     `float roomSunVisibility=1.;
      float extraWindowLight=0.;
      if(campusDay88&&inside88&&!hall88&&!lateCleanup)
       extraWindowLight=${finish==='floor'?'lecture ? .87 : dayRoom ? .56 : .33':'lecture ? .49 : dayRoom ? .34 : .22'};
      `+roomSunPass);
   }
   shader.uniforms.shadowStrength88=shadowStrength;
   shader.uniforms.seatShade={value:seatShade.texture};
   if(finish==='floor')shader.uniforms.footContacts=seatShade.feet;
   if(finish==='furniture')shader.uniforms.terrace88={value:legShade};
   Object.assign(shader.uniforms,{lecture,flatSchoolDesks,nightClass,diningCounters,lateCleanup});
   shader.uniforms.directionToSun=directionToSun;
   shader.uniforms.schoolCeilingY=ceilingY;
   shader.uniforms.schoolMaple={value:material.name==='School-maple'};
   shader.uniforms.upperFloorSeats=upperFloorSeats;shader.uniforms.classroomDay=classroom;shader.uniforms.ordinaryClass103=ordinary;shader.uniforms.campusWindow94=transmission;shader.uniforms.campusDay88=enabled;shader.uniforms.campusBounce88=bounce;
   if(finish==='floor'){
    // Albedo and relief must sample the same chips. Keep the 1.62 m joints
    // and the hall, alcove, tiled rooms and night materials independent.
    const scale=`(campusDay88 && vCampusPosition88.x<${f(partition)} && vCampusPosition88.z>${f(CLASSROOM.minZ)} && vCampusPosition88.z<${f(CLASSROOM.maxZ)}
      ? (lecture ? .295 : lateCleanup ? .362 : classroomDay ? .259 : (flatSchoolDesks||ordinaryClass103||upperFloorSeats) ? .326 : 1.) : 1.)`;
    shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',floorShadows).replace('#include <map_fragment>',
     T.ShaderChunk.map_fragment.replace('vMapUv','vMapUv * '+scale))
     .replace('#include <bumpmap_pars_fragment>',
      T.ShaderChunk.bumpmap_pars_fragment.replaceAll('vBumpMapUv','(vBumpMapUv * '+scale+')'));
   }
   const vary='varying vec3 vCampusPosition88;\n'+(finish==='furniture'?'varying vec2 veneerOffset;\n':'')+(finish==='glass'?'varying vec2 vPaneUv88;\n':'');
   shader.vertexShader=vary+shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
    vec4 local88=vec4(transformed,1.0);
    #ifdef USE_BATCHING
     local88=batchingMatrix*local88;
    #endif
    #ifdef USE_INSTANCING
     local88=instanceMatrix*local88;
    #endif
    vCampusPosition88=(modelMatrix*local88).xyz;
    ${finish==='furniture'?`
    #ifdef USE_MAP
     // Select a distinct cut of the same veneer for each writing surface.
     // Use the board's origin, never the camera or a changing draw index.
     vec4 origin=vec4(0.,0.,0.,1.);
     #ifdef USE_BATCHING
      origin=batchingMatrix*origin;
     #endif
     #ifdef USE_INSTANCING
      origin=instanceMatrix*origin;
     #endif
     vec2 anchor=(modelMatrix*origin).xz;
     veneerOffset=fract(mat2(.153,.317,.243,-.171)*anchor);
    #endif`:''}
    ${finish==='glass'?'vPaneUv88=uv;':''}`);
   shader.fragmentShader=sunlight+vary+(finish==='furniture'?'uniform sampler2D terrace88;\n':'')+(finish==='floor'?'uniform sampler2D footContacts;\n':'')+ 'uniform float shadowStrength88;uniform float schoolCeilingY;uniform bool upperFloorSeats;uniform bool classroomDay;uniform sampler2D seatShade;uniform bool schoolMaple;uniform bool campusDay88;\nuniform sampler2D campusBounce88;\n'+shader.fragmentShader
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     ${location}
     bool dayRoom=classroomDay&&!lateCleanup&&!hall88;
     ${finish==='floor'?'float diffuseShelter=1.,openFloor=1.,aisleBounce=0.;':''}
     float day88=0.0;vec4 field88=vec4(1.0);
     if(campusDay88&&inside88){
      field88=texture2D(campusBounce88,uv88);
      day88=mix(field88.r,field88.g,smoothstep(.4,2.25,p88.y));
      ${finish==='wall'||finish==='ceiling'?`
       // A tall room has no windows in its upper storey. Blend the
       // individual window lobes into a continuous return above the beam.
       if(lecture&&!hall88)day88=mix(day88,.49,.94*smoothstep(2.94,4.09,p88.y));
      `:''}
      ${finishes[finish]}
     }
     ${nightFinishes[finish]?`if(nightClass&&!campusDay88&&inside88&&!hall88){
      ${nightFinishes[finish]}
     }`:''}`)
    .replace('#include <aomap_fragment>',`#include <aomap_fragment>
     ${finish==='wall'?`
      // Contact follows the elevated ceiling only inside the lecture room.
      // The shared hall still meets its plaster at the regular lintel.
      float topY=lecture&&inside88&&!hall88?schoolCeilingY:${f(CEILING_HEIGHT)};
      float lowerContact=1.-smoothstep(.13,.43,p88.y);
      float ceilingContact=1.-smoothstep(0.,.22,abs(p88.y-topY));
      reflectedLight.indirectDiffuse*=1.-.16*lowerContact-.12*ceilingContact;`:''}
     if(campusDay88&&inside88){
      // Preserve light at corridor lamps. Inside the teaching room, model
      // a separate cool return below the sill and a wider bright window bay.
      float windowWeight=hall88?day88:smoothstep(.02,.96,day88);
      // Keep the blue skylight directional. Surfaces facing into a
      // window receive a broad bounce; surfaces under the same ledge
      // still receive the softer light returning from the room.
      if(!hall88){
       float skyFace=dot(normal,mat3(viewMatrix)*vec3(-.905,.425,0.));
       float facing=smoothstep(-.85,.72,skyFace);
       float courtyard=1.-smoothstep(0.,13.5,p88.x-${f(CLASSROOM.minX)});
       windowWeight=clamp(windowWeight*.62+courtyard*(.11+.44*facing),0.,1.);
      }
      vec3 returnedLight=mix(vec3(.72,.777,.80),vec3(1.22,1.215,1.195),windowWeight);
      if(!hall88){
       float vertical=smoothstep(.06,1.38,p88.y);
       returnedLight*=mix(vec3(.82,.86,.91),vec3(1.05,1.045,1.035),vertical+(1.-vertical)*windowWeight);
       // Cool plaster returns light to the ceiling, leaving down-facing
       // surfaces beneath desks sheltered even at lit windows.
       float up88=dot(normal,viewMatrix[1].xyz);
       float below88=(1.-smoothstep(.78,1.04,p88.y))*(1.-smoothstep(-.88,-.28,up88));
       returnedLight*=1.-.32*below88;
       // Keep the painted surfaces distinct from the warm, shaded stone.
       if(upperFloorSeats&&!diningCounters&&flatSchoolDesks)
        returnedLight*=vec3(.89,.80,.74);
       if(lecture)returnedLight*=vec3(.958,.922,.869);
       if(!lateCleanup)returnedLight+=vec3(.09,.099,.103)*smoothstep(1.65,3.70,p88.y);
       else{
        // In late afternoon the warm window light hits the upturned
        // chairs. The aisle receives much less light below the desks.
        vec3 dusk=mix(vec3(.911,.924,1.03),vec3(1.14,1.015,.938),windowWeight);
        float floorReturn=mix(.56,.89,windowWeight);
        returnedLight*=mix(.73,.42,smoothstep(-3.,8.,p88.z));
        reflectedLight.directDiffuse*=vec3(.85,.73,.65);
        returnedLight*=dusk*mix(floorReturn,1.,smoothstep(.04,1.13,p88.y));
       }
      }
      if(hall88)returnedLight*=1.105;
      ${finish==='floor'?`
       if(!hall88&&lecture){
        float pane=windowTransmission94(p88,11.3);
        // The opening is applied here, including on low quality devices.
        float receiving=pane*roomSunVisibility;
        float depth=smoothstep(.0,9.2,p88.x-${f(CLASSROOM.minX)});
        float occlusion=1.-diffuseShelter;
        // The ceiling and riser return some light into a sheltered row.
        // A soft sky term keeps the legs separate even with paired desks.
        float sky=.041+.959*diffuseShelter*mix(.224,1.,diffuseShelter);
        returnedLight=mix(vec3(.897,.842,.765),vec3(.994,.938,.842),depth)*sky;
        returnedLight*=mix(vec3(1.),vec3(.99,.965,.773),occlusion);
        returnedLight*=mix(1.017,.964,smoothstep(.08,.71,occlusion));
        reflectedLight.indirectSpecular*=.12+.88*sky;
        reflectedLight.directDiffuse*=pane*.348;
        reflectedLight.directSpecular*=pane*.19;
        roomSunVisibility=receiving;
       }else if(!hall88&&!dayRoom){
        // Match the diffuse terrazzo in the other teaching rooms too.
        // The real sun and the shelf / chair footprints stay independent.
        float albedo=lateCleanup?.736:upperFloorSeats?(diningCounters?.795:.695):ordinaryClass103?.79:1.;
        returnedLight*=albedo*mix(vec3(1.46,1.37,1.235),vec3(1.19,1.155,1.105),windowWeight);
        // Narrow returns in the study and dining rooms soften the hard
        // edge of the beam. Let the real casters interrupt the direct ray.
        float through=upperFloorSeats||ordinaryClass103?windowTransmission94(p88,6.2):1.;
        reflectedLight.directDiffuse*=.63*through;
        reflectedLight.directSpecular*=.45*through;
       }
      `:''}
      if(dayRoom){
       ${finish==='floor'||finish==='furniture'?`
        // Keep the beam continuous where it passes from a tile onto a leg
        // or a writing surface. Low quality uses the same aperture alone.
        float aperture=windowTransmission94(p88,7.35);
        roomSunVisibility*=aperture;
        reflectedLight.directDiffuse*=aperture;
        reflectedLight.directSpecular*=aperture;
       `:''}
       // Diffuse bounce from the adjoining hall lifts the far aisle. Reduce
       // the near-window fill so the sunlit stone retains its aggregate.
       float inner=smoothstep(.3,.94,1.-windowWeight);
       ${finish==='floor'?`
        // The corridor provides a second, gentler strip of light.
        float hallReturn=1.-smoothstep(.63,2.72,${f(CLASSROOM.maxX)}-p88.x);
        // The narrow strip below the sill is in shadow even though
        // the actual sun beam farther inside is bright.
        float underSill=1.-smoothstep(2.05,4.16,p88.x-${f(CLASSROOM.minX)});
        returnedLight=mix(vec3(.84,.891,.89),vec3(.764,.824,.84),inner);
        // The end walls limit the solid angle of the bright floor. Preserve
        // the sunlit strip itself all the way to the lectern.
        float endWall=min(p88.z-${f(CLASSROOM.minZ)},${f(CLASSROOM.maxZ)}-p88.z);
        returnedLight*=mix(.72,1.,smoothstep(.08,3.8,endWall));
        returnedLight*=1.-.508*underSill;
        // The front step has a clean direct beam. The open aisle receives
        // more diffuse return than the strip between the window and desks.
        float depth=p88.x-${f(CLASSROOM.minX)};
        float beyondStep=smoothstep(1.40,4.42,p88.z-${f(CLASSROOM.minZ)});
        aisleBounce=smoothstep(3.55,6.62,depth)*beyondStep;
        // The opposite glazing looks into a shaded corridor. At floor
        // level its return is weak. Preserve the darker strip by the wall.
        returnedLight*=1.-.118*hallReturn;
        returnedLight+=vec3(.044,.052,.057)*hallReturn;
        // Only bounced light is occluded by the desk and seat above.
        // The grazing return of the stone remains softer than the overhead
        // light. Foot contacts and the moving direct shadow remain separate.
        openFloor=smoothstep(.04,1.,diffuseShelter);
        float grazing=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
        float sheen=grazing*grazing*grazing*grazing;
        float sky=diffuseShelter*diffuseShelter;
        float windowSide=1.-smoothstep(3.32,6.78,depth);
        float underDesk=1.-openFloor;
        float steep=.174+.826*sky;
        float shallow=.21+.79*diffuseShelter;
        float fill=mix(steep,shallow,sheen);
        // The narrow sill supplies very little low-angle fill. Beyond
        // the aisle, pale corridor walls can still reach under a desk.
        fill+=(.155*inner+.089*windowSide)*underDesk*smoothstep(.22,.72,grazing);
        fill*=1.-.138*windowSide*underDesk;
        // Retain the narrow shadows of runners and rubber feet against
        // the warmer, wider shadow from the underside of the desk.
        fill*=1.-.066*aisleBounce;
        fill*=mix(.812,1.088,smoothstep(.10,.94,openFloor));
        // The window-facing edge of a bank gets more sky than the
        // opposite edge. Filter the blockage at a drawer's elevation.
        vec2 toPane=.647*directionToSun.xz/max(.24,directionToSun.y);
        vec2 tile=(p88.xz+toPane-vec2(${f(CLASSROOM.minX)},${f(CLASSROOM.minZ)}))/vec2(${f(CLASSROOM.maxX-CLASSROOM.minX)},${f(CLASSROOM.maxZ-CLASSROOM.minZ)});
        float tray=texture2D(seatShade,tile).r*min(1.,shadowStrength88);
        fill*=1.-(.138+.115*windowSide)*tray;
        // A soft grazing reflection from the pale walls lifts both shaded
        // and exposed stone. Keep it attenuated by the occlusion above.
        // Rough aggregate diffuses the return with distance, so the
        // far wall stays distinct from the edge of the direct beam.
        float reach=1.-smoothstep(3.,6.,length(vViewPosition));
        fill*=1.+.24*smoothstep(.714,.850,grazing)*reach;
        // At a low viewpoint the near edge still sees the wall, but
        // the board cuts that bounce off under the centre of the seat.
        fill+=.21*inner*underDesk*reach*(1.-windowSide)*diffuseShelter;
        returnedLight*=mix(vec3(1.62,1.647,1.435),vec3(1.74,1.562,1.488),openFloor)*fill;
        returnedLight*=mix(vec3(.929,.926,.897),vec3(.991,.976,.947),openFloor);
        // A desk hides the overhead sky, but its sides are open to the
        // warm reflection from the adjacent floor. Return that horizontal
        // component once, independent of neighbouring trays and the sill.
        // The foot-contact albedo and direct-light occlusion still apply.
        float sideReturn=underDesk*mix(.455,1.,windowSide);
        returnedLight+=vec3(.493,.419,.332)*sideReturn;
        // Trace the incoming beam back to drawer height. Light in a
        // gap passes at full strength, even very near an occluded leg.
        float shelf=smoothstep(.113,.317,tray)*smoothstep(.45,.68,windowSide);
        float beneath=smoothstep(.22,.79,underDesk);
        reflectedLight.directDiffuse*=mix(.67,.194,openFloor)*(1.-.19*underSill);
        reflectedLight.directDiffuse*=1.+(.245-1.225*shelf)*beneath;
        reflectedLight.directDiffuse*=1.-.147*aisleBounce*openFloor;
        // Near a sunlit pane, some of the reflected sky already appears
        // in the specular lobe. Reduce only the diffuse part on bare stone.
        returnedLight*=1.-.111*windowSide*roomSunVisibility*openFloor;
        reflectedLight.directSpecular*=.16;
        // Rough stone picks up a broad, faint reflection of the side
        // windows. Project the eye ray onto the glass independently of the
        // solar beam; the unlit side of the room has no painted highlight.
        vec3 reflected=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
        float windowX=${f(CLASSROOM.minX-.10)};
        float hitDistance=(p88.x-windowX)/max(.08,-reflected.x);
        vec2 pane=p88.zy+hitDistance*reflected.zy;
        vec2 uv=(pane-vec2(${f(CLASSROOM.minZ)},0.))/vec2(${f(CLASSROOM.maxZ-CLASSROOM.minZ)},4.51);
        float facing=smoothstep(.08,.38,-reflected.x);
        float opening=textureLod(campusWindow94,uv,4.8).r;
        float reflectedPane=facing*opening*(1.-smoothstep(3.3,4.7,pane.y));
        reflectedLight.indirectSpecular+=vec3(.068,.074,.078)*reflectedPane*openFloor*(1.44-roughnessFactor);
       `:finish==='furniture'?`
        returnedLight=mix(returnedLight,vec3(.98,1.,.93),inner*.70);
        if(schoolMaple){
         // A satin top scatters the beam into the grain. Preserve the
         // difference between a sunlit desk and an adjacent white page.
         float upward=smoothstep(-.25,.80,dot(normal,viewMatrix[1].xyz));
         returnedLight*=mix(.974,1.197,upward);
         // More light reaches the outer half of a pair of desks. The
         // varnish reflects the window even when the timber is in shade.
         returnedLight*=mix(vec3(1.05,1.017,1.016),vec3(1.12,1.097,1.167),windowWeight);
         reflectedLight.directDiffuse*=vec3(.88,.788,.69);
         reflectedLight.directSpecular*=.72;
        }
       `:finish==='wall'?`
        float baseStrip=smoothstep(.03,1.15,p88.y);
        returnedLight*=vec3(.933,.901,.83)*mix(.96,1.,baseStrip);
       `:finish==='ceiling'?`
        returnedLight=mix(returnedLight,vec3(1.01,.98,.96),.37);
       `:''}
      }
      ${finish==='floor'||finish==='furniture'?`
       // Leave the hallway, the ceiling and the undersides to their own
       // bounce model. Window shadows belong to the upward-facing surfaces.
       if(!hall88){
        float receiving=smoothstep(.50,.94,dot(normal,viewMatrix[1].xyz));
        float cover=(1.-roomSunVisibility)*receiving;
        ${finish==='floor'?`
         if(lecture)cover*=mix(.596,.185,diffuseShelter);
         else if(dayRoom)cover*=mix(.67,.48-.12*aisleBounce,openFloor);
         else cover*=lateCleanup ? .66 : .78;
        `:''}
        returnedLight*=1.-cover*${finish==='floor'?'vec3(.40,.38,.34)':'vec3(.27,.245,.21)'};
       }
      `:''}
      ${finish==='wall'||finish==='ceiling'?`
       if(!hall88){
        returnedLight*=1.06;
        if(!lateCleanup){
         float lit=smoothstep(.07,.85,windowWeight);
         returnedLight*=lecture?mix(1.087,1.165,lit):mix(.991,1.136,lit);
        }
       }`:''}
      reflectedLight.indirectDiffuse*=returnedLight;
      if(ordinaryClass103&&!hall88){
       // A cool shadow at the far aisle, a soft warm return from the courtyard.
       reflectedLight.indirectDiffuse*=mix(vec3(.97,.96,.955),vec3(1.01,1.02,1.025),day88);
      }
      ${finish==='floor'||finish==='furniture'?`if(!dayRoom${finish==='floor'?'&&(!lecture||hall88)':''}){${portableSun}
      }`:portableSun}
     }`);
  };
  const finishSpec=finish==='furniture'?({'School-tubular-steel':.34,'School-drawer-enamel':.13,'School-maple':.075}[material.name]||0):0;
  if(finishSpec>0){
   const drawer=material.name==='School-drawer-enamel',tube=material.name==='School-tubular-steel';
   const base=material.onBeforeCompile;
   material.onBeforeCompile=function(shader,renderer){
    base.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`if(campusDay88&&inside88&&!hall88){
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float strip=smoothstep(.36,.74,abs(ray.x))*(1.0-smoothstep(.18,.65,abs(ray.y-.18)));
      float glancing=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.0);
      ${tube?`
       // A narrow window return on the upper half of a cylindrical tube,
       // a darker horizon and a warmer floor return below it.
       float reflection=smoothstep(.04,.28,ray.y)*(1.-smoothstep(.44,.84,ray.y));
       float low=1.-smoothstep(-.55,-.025,ray.y);
       float skyWeight=.32+.68*day88;
       outgoingLight*=1.-.24*(1.-reflection)-.13*low;
       outgoingLight+=vec3(.29,.32,.33)*skyWeight*reflection*(.35+.65*abs(ray.x));
       outgoingLight+=vec3(.061,.046,.027)*low*skyWeight;
       if(dayRoom){
        // Light reflected from the sill runs down the curved tube, stopping
        // above the rubber cap. The tray still shades its upper attachment.
        float lowTube=1.-smoothstep(.13,.53,p88.y);
        float rim=smoothstep(.045,.084,p88.y)*smoothstep(.68,.986,abs(ray.x));
        float visibility=mix(.92,1.,roomSunVisibility)+.045*lowTube;
        outgoingLight*=visibility*mix(vec3(.77,.785,.768),vec3(.99,.99,.977),reflection);
        outgoingLight+=vec3(.115,.115,.102)*rim*(.45+.55*lowTube)+vec3(.049,.046,.034)*(1.-lowTube);
       }
      `:''}
      ${drawer?`if(classroomDay){
       float gapsUnderTop=1.0-smoothstep(.0,.16,abs(p88.y-.835));
       float downFacing=max(0.0,-dot(normal,viewMatrix[1].xyz));
       outgoingLight*=1.0-.40*gapsUnderTop-.33*downFacing;
       if(dayRoom){
        // A folded metal drawer is shaded directly below its rolled edge.
        float returnAtBase=1.-smoothstep(.61,.83,p88.y);
        vec3 sideReturn=mix(vec3(.75,.83,.86),vec3(1.02,1.07,1.09),returnAtBase);
        outgoingLight*=mix(sideReturn,vec3(.41,.51,.53),downFacing);
       }
       outgoingLight+=vec3(.061,.068,.073)*strip*(.35+.65*day88);
      }`:''}
      if(schoolMaple&&(ordinaryClass103||flatSchoolDesks)){
       // Reflect the high panes in the clear coat. The virtual light source
       // stays at the wall as a viewer moves past the desk. Spread it over
       // a narrow band instead of a pin-sized white specular highlight.
       float topFace=smoothstep(.70,.97,dot(normal,viewMatrix[1].xyz));
       float west=1.-smoothstep(-.86,-.24,ray.x);
       // Project the reflected ray into the real row of windows. Mip
       // blur increases with the distance to the glass, as on satin lacquer.
       float reach=(p88.x-${f(CLASSROOM.minX)})/max(.18,-ray.x);
       vec2 hit=p88.zy+reach*ray.zy;
       vec2 glassUv=(hit-vec2(${f(CLASSROOM.minZ)},0.))/vec2(${f(CLASSROOM.maxZ-CLASSROOM.minZ)},4.51);
       vec2 edgeDist=min(glassUv,1.-glassUv);
       vec2 vanish=smoothstep(vec2(.0),vec2(.056,.120),edgeDist);
       float insidePane=vanish.x*vanish.y;
       float pane=textureLod(campusWindow94,glassUv,clamp(1.45+reach*.26,1.5,4.5)).r*insidePane;
       float along=abs(ray.x)*.46+.54;
       float coat=west*pane*(dayRoom ? .164+.235*glancing : .23+.45*glancing);
       if(dayRoom)outgoingLight*=mix(vec3(1.03,.91,.709),vec3(1.063,.972,.823),topFace);
       // Round the thin pressed lip with a glancing highlight just before
       // it turns down into the darker amber edge.
       float rim=smoothstep(.14,.62,topFace)*(1.-smoothstep(.64,1.,topFace));
       outgoingLight+=vec3(1.,.925,.817)*(topFace*coat+rim*along*(.05+.24*glancing));
      }
      outgoingLight+=vec3(.80,.91,1.0)*${finishSpec.toFixed(3)}*(.23+.77*glancing)*strip;
     }
     #include <opaque_fragment>`);
   };
  }
  material.customProgramCacheKey=()=>key+'-window-light457-'+finish+'-'+finishSpec;material.needsUpdate=true;
 }
 return{get isLecture(){return enabled.value&&lecture.value;},get isClassroom(){return enabled.value&&classroom.value&&!lateCleanup.value;},
  get map(){return bounce.value;},get windowMask(){return transmission.value;},
  worldToUV:new T.Vector4(1/(right-left),1/(front-back),-left/(right-left),-back/(front-back)),
  setWindowPlan,legShade,shadowStrength,seatShade:seatShade.texture,setSeats:updateFurniture,sky:makeDaySky(),afternoonSky:makeDaySky(true),fieldSky:makeDaySky(false,{horizon:[225,237,224],zenith:[38,189,211]}),coachSky:makeDaySky(false,{horizon:[224,231,227],zenith:[77,165,204]}),coolSky:makeDaySky(false,{horizon:[225,235,237],zenith:[91,169,204]}),bind,setOrdinary(value,classroomActive=false,upperSeats=false){ordinary.value=value;classroom.value=classroomActive;upperFloorSeats.value=upperSeats;},
  setSun(sun){directionToSun.value.subVectors(sun.position,sun.target.position).normalize();},
  setActive(value){
   if(enabled.value===Boolean(value))return;
   enabled.value=Boolean(value);
   // Keep normal source-alpha colour. Clear only the destination alpha at
   // visible frosted fragments, so the compositor can identify the real panes.
   for(const m of glassMaterials){
    m.blending=value?T.CustomBlending:T.NormalBlending;
    m.blendSrcAlpha=m.blendDstAlpha=value?T.ZeroFactor:null;
   }
  },
  glassInView(camera){
   if(!enabled.value)return false;
   frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   return paneBounds.some(box=>frustum.intersectsBox(box))||outerBounds.some(box=>frustum.intersectsBox(box));
  }
 };
}
