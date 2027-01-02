import {deskDrawerInset} from './drawer-hand-target58.js?v=campus-334&rev=465';
import {DAY_SUN_SCALE,DAY_STONE_SCALE} from './room-lighting58.js?v=campus-297&rev=463';
import * as T from './vendor/three.module.js';
import {diningPlanForSeats} from './hotpot-layout70.js?v=campus-298&rev=424';
import {SERVING_SOLIDS} from './upper-floors85.js?v=campus-296&rev=454';
import {toiletPlanForSeats,TOILET_STALL_SIZE,stallPoint} from './toilet-layout70.js?v=campus-299&rev=452';
import {CLASSROOM,CEILING_HEIGHT,CLASS_TURN,PODIUM,DAY_PODIUM,CORRIDOR,OFFICE,LAB_DIVIDER,teachingRoomHeight,hasWideCourtyard,hasLongHallWindow,floorTiles} from './classroom-layout.js?v=campus-334&rev=465';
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
// Interpolate four depth comparisons on floors with small shadow
// maps. The large atlas can soften the sash with the engine filter;
// rubber feet are independent of the real-time shadow atlas.
const floorShadows=T.ShaderChunk.shadowmap_pars_fragment.replace(
 '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )',
 `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
   if(campusDay88 && (classroomDay||lecture) && !lateCleanup && shadowMapSize.x<1536. && vCampusPosition88.x<${partition.toFixed(4)}){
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
 // Project local furniture measurements to the floor grid exactly
 // once, including contact centres. Elevations stay in metres.
 let unit=1;
 let contactsActive=false;
 // Pack two lobes in one filtered fetch. Red is the rubber touching
 // the floor. Green is the angular extent of the lower tube seen against
 // the broad courtyard sky, strongest at its foot. It also exists in
 // shadow, independent of the much longer real-time sun silhouette.
 const dx=(CLASSROOM.maxX-CLASSROOM.minX)/fw,dz=(CLASSROOM.maxZ-CLASSROOM.minZ)/fh;
 function stamp(x,z,radius,topX,topZ,height,levels,level){
  radius*=unit;height*=unit;
  const pixels=feet.value.image.data;
  // The lower tubing screens a wide side window. Its soft trace
  // runs across the aisle, close to the bearing of the direct sun.
  const endX=topX+.56*height,endZ=topZ-.074*height;
  const vx=endX-x,vz=endZ-z,inv=1/Math.max(1e-8,vx*vx+vz*vz);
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
    const contact=.84*Math.exp(-5650*d*d)+.16*Math.exp(-585*d*d);
    pixels[k]=Math.max(pixels[k],Math.round(255*contact));
   }
   const t=Math.min(1,Math.max(0,(u*vx+v*vz)*inv));
   const spread=.049+.24*height*t;
   const lateral=((u-t*vx)**2+(v-t*vz)**2)/(spread*spread);
   if(lateral>3)continue;
   const cover=Math.exp(-1.5*lateral)*(.049/spread)*(1-t*t);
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
  sx*=unit;sz*=unit;softEdge*=unit;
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
  a*=unit;b*=unit;height*=unit;
  const c=Math.cos(yaw),s=Math.sin(yaw),h2=height*height;
  function edge(d,lo,hi){
   const inv=1/Math.sqrt(h2+d*d);
   return d*inv*(Math.atan(hi*inv)-Math.atan(lo*inv));
  }
  function sky(u,v){
   return edge(a-u,-b-v,b-v)+edge(a+u,-b-v,b-v)+edge(b-v,-a-u,a-u)+edge(b+v,-a-u,a-u);
  }
  const gain=depth/sky(0,0),r=Math.hypot(a,b)+height*1.2;
  const x0=Math.max(0,Math.floor((x-r-CLASSROOM.minX)/pixelX)),x1=Math.min(w,Math.ceil((x+r-CLASSROOM.minX)/pixelX));
  const z0=Math.max(0,Math.floor((z-r-CLASSROOM.minZ)/pixelZ)),z1=Math.min(h,Math.ceil((z+r-CLASSROOM.minZ)/pixelZ));
  for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
   const dx=CLASSROOM.minX+(i+.5)*pixelX-x,dz=CLASSROOM.minZ+(j+.5)*pixelZ-z;
   const r2=(dx*dx+dz*dz)/(r*r);
   if(r2>=1)continue;
   const k=j*w+i;
   if(levels&&levels[k]!==level)continue;
   const u=c*dx-s*dz,v=s*dx+c*dz;
   // Keep the full contact under the tray. The floor just outside
   // the footprint also sees the next open aisle, even for paired desks.
   const du=Math.max(0,Math.abs(u)-a),dv=Math.max(0,Math.abs(v)-b);
   const shelter=1-T.MathUtils.smoothstep((du*du+dv*dv)/h2,.06,1.44);
   const shade=sky(u,v)*gain*shelter;
   data[k]+=Math.round((255-data[k])*shade);
  }
 }
 function setSeats(seats){
  unit=seats[0]?.unit??1;
  data.fill(0);
  const map=seats[0]?.map,flat=flatDesks.has(map);
  const stepped=map==='tiered',lab=map==='computer',sharedTables=map==='hotpot';
  // The side window is the largest diffuse source in the ordinary room.
  // Integrate the underside offset towards the far aisle in the existing
  // contact field. The rubber feet stay on the real contact points.
  const day=map==='classroom';
  const detail=stepped||lab||sharedTables||(flat&&map!=='night');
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
  if(sharedTables){
   // One shadow per tabletop, regardless of the number of diners.
   const dining=diningPlanForSeats(seats);
   for(const t of dining.tables){
    const half=t.size*.5;
    // The outer lip shelters an open knee space. Let the contact of
    // the much smaller stone foot fall away before the chairs.
    panel(t.x,t.z,0,half-.03,half-.03,.86,.618);
   }
   for(const plinth of dining.solids){
    if(!plinth.id.startsWith('hotpot-foot-'))continue;
    footprint((plinth.minX+plinth.maxX)*.5,(plinth.minZ+plinth.maxZ)*.5,0,
     (plinth.maxX-plinth.minX)*.5,(plinth.maxZ-plinth.minZ)*.5,.851,.192);
   }
   for(const s of dining.screens)footprint(s.x,s.z,s.yaw,s.width*.5,s.depth*.5,.79,.29);
  }
  for(const seat of seats){
   const yaw=seat.yaw||0,ca=Math.cos(yaw)*unit,sa=Math.sin(yaw)*unit;
   if(lab){
    // The lab stations are supported by two continuous end panels,
    // each inset over a runner. There are no school desk feet here.
    const {deskX:x,deskZ:z}=seat;
    panel(x,z,yaw,LAB_DIVIDER.width*.5,LAB_DIVIDER.depth*.5,.797,.565);
    for(const sign of [-1,1]){
     const edge=sign*LAB_DIVIDER.side,bar=sign*.53;
     footprint(x+ca*edge,z-sa*edge,yaw,LAB_DIVIDER.thickness*.5,.39,.658,.146);
     footprint(x+ca*bar+sa*.15,z-sa*bar+ca*.15,yaw,.04,.235,.831,.082);
     // Crossed folding legs. The two rails do not share the same
     // width or rake (computer-chair273), even on the end stations.
     for(const [a,b,d] of [[.227,-.303,.158],[.251,.237,-.090]]){
      const u=seat.x+ca*sign*a,v=seat.z-sa*sign*a;
      stamp(u+sa*b,v+ca*b,.0158,u+sa*d,v+ca*d,.40);
     }
    }
    panel(seat.x,seat.z,yaw,.234,.21,.399,.474);
    continue;
   }
   const supports=[];
   const level=levels?.[cell(seat.x,seat.z)];
   if(!sharedTables){
    if(detail){
     // One top and one rolled steel tray. Only the elevations and the rail
     // inset differ between the flat floor and the three stepped plans.
     const tray=deskDrawerInset(seat)-.0295;
     const dx=day?.065*unit:0,dz=day?-.009*unit:0;
     panel(seat.deskX+dx,seat.deskZ+dz,yaw,.589,.403,.795,.411,levels,level);
     panel(seat.deskX+sa*tray+.65*dx,seat.deskZ+ca*tray+.65*dz,yaw,.492,.308,day?.483:.532,day?.383:.377,levels,level);
     if(map==='cleanup')panel(seat.deskX+.265*sa,seat.deskZ+.265*ca,yaw,.242,.219,1.074,.222);
    }else if(flat){
     footprint(seat.deskX,seat.deskZ,yaw,.43,.24,.45,seat.standing ? .27 : .42);
     footprint(seat.deskX,seat.deskZ,yaw,.35,.16,.53,.28);
    }else footprint(seat.deskX,seat.deskZ,yaw,.40,.19,.63,.30);
    supports.push([seat.deskX,seat.deskZ,.563,[-.394,.394]]);
   }
   // During cleanup the chair rests upside down on the desk.
   if(!seat.standing&&map!=='cleanup'){
    if(detail)panel(seat.x+(day?.074*unit:0),seat.z-(day?.010*unit:0),yaw,.249,.224,.417,day?.59:.542,levels,level);
    else footprint(seat.x,seat.z,yaw,.42,.40,.55);
    // The tubular chair is slightly deeper behind the seat centre.
    supports.push([seat.x,seat.z,.225,detail||flat?[-.277,.224]:[-.25,.25]]);
   }
   for(const [cx,cz,fx,ends] of supports)
    for(const a of [-fx,fx])for(const b of ends){
     const x=cx+ca*a+sa*b,z=cz-sa*a+ca*b;
     if(detail){
      // Splayed tubes narrow towards the runners. Rotate the leg, but
      // keep the sky source outside the same wall on all seating plans.
      const desk=fx>.4;
      const tx=Math.sign(a)*(desk?.532:b<0?.242:.225);
      const tz=desk?Math.sign(b)*.256:b<0?-.252:.214;
      stamp(x,z,desk?.0215:.018,cx+ca*tx+sa*tz,cz-sa*tx+ca*tz,desk?.822:.389,levels,level);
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
function makeWindowMask(openings,precise=false,wideSash=false){
 // Keep several texels across each slim sash, including on the short axis.
 const w=precise?1024:256,h=precise?256:64,data=new Uint8Array(w*h*4),height=4.51,span=CLASSROOM.maxZ-CLASSROOM.minZ;
 const side=openings.filter(o=>o.side===-1);
 for(let row=0;row<h;row++)for(let col=0;col<w;col++){
  const z=CLASSROOM.minZ+(col+.5)*span/w,y=(row+.5)*height/h;
  const pane=side.find(o=>z>o.minZ&&z<o.maxZ&&y>o.bottom&&y<o.top);
  let value=0,beam=0;
  if(pane){
   const covered=pane.covered||0;
   const jamb=Math.min(z-pane.minZ-covered,pane.maxZ-z-covered,y-pane.bottom,pane.top-y);
   const pitch=(pane.maxZ-pane.minZ)/(pane.lights??2);
   const stile=Math.abs(z-pane.minZ-Math.round((z-pane.minZ)/pitch)*pitch),rail=Math.abs(y-pane.transom);
   value=precise?T.MathUtils.smoothstep(Math.min(jamb-.036,stile-.025,rail-.028),0,.024)
                :T.MathUtils.smoothstep(Math.min(jamb-.065,stile-.035,rail-.04),0,.075);
   // Reflection sees the reveal. For the solar ray, remove the actual
   // woodwork, overlapping curtain and transom once each, in metres.
   const frame=pane.inset;
   const end=Math.min(z-pane.minZ,pane.maxZ-z)-Math.max(covered,frame.edge);
   const stop=Math.min(end,stile-frame.middle,
    Math.min(rail,y-pane.bottom,pane.top-y)-frame.horizontal);
   beam=T.MathUtils.smoothstep(stop,precise?-.008:-.038,precise?.022:.038);
  }
  const direct=wideSash?beam*T.MathUtils.smoothstep(y,1.195,1.27)*(1-T.MathUtils.smoothstep(y,3.38,3.47)):beam;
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
 uniform bool largeLanding;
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
  diffuseColor.rgb*=mix(vec3(.857,.891,.987),vec3(.994,1.004,1.075),day88)*(1.-.757*underPanel);`,
 toiletPanel:`float rim=smoothstep(.16,2.155,p88.y);
  diffuseColor.rgb*=mix(vec3(.65,.709,.804),vec3(1.048,1.059,1.068),rim)*mix(.9,1.04,day88);`,
 fixture:`float aperture=windowTransmission94(p88,2.8);
  float facesWindow=max(0.0,dot(normal,mat3(viewMatrix)*directionToSun));
  diffuseColor.rgb*=mix(vec3(.80,.84,.89),vec3(1.08,1.055,1.015),aperture*facesWindow);
  `,
  wall:`diffuseColor.rgb*=mix(vec3(.895,.875,.838),vec3(1.00,1.005,1.01),day88);
  if(!hall88){
   // One axis is on the wall, the other measures distance to its return.
   float endWall=max(min(p88.x-${f(CLASSROOM.minX)},${f(CLASSROOM.maxX)}-p88.x),min(p88.z-${f(CLASSROOM.minZ)},${f(CLASSROOM.maxZ)}-p88.z));
   float cove=1.0-smoothstep(.02,.58,schoolCeilingY-p88.y);
   if(!lecture&&!lateCleanup){
    // Plaster in the reveals stays cool. Just above the sill and on
    // the returns the floor contributes a warmer, weaker secondary light.
    float rim=1.-smoothstep(.08,.52,min(abs(p88.x-${f(CLASSROOM.minX)}),abs(p88.x-${f(CLASSROOM.maxX)})));
    float reveal=rim*(1.-smoothstep(.14,.94,abs(p88.y-3.64)));
    diffuseColor.rgb*=mix(vec3(.894,.899,.90),vec3(.783,.868,.898),reveal);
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
    diffuseColor.rgb*=mix(vec3(.964,.944,.904),vec3(.742,.704,.676),smoothstep(2.38,4.78,p88.y));
    cove*=.48;
   }
   if(!lecture){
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
     float landingWidth=largeLanding?${f(DAY_PODIUM.halfWidth)}:${f(PODIUM.halfWidth)};
     float along=1.-smoothstep(landingWidth,landingWidth+.6,abs(p88.x-${f(CLASS_TURN.x)}));
     float towardWindow=smoothstep(-2.4,3.6,${f(CLASS_TURN.x)}-p88.x);
     float landingY=largeLanding?${f(DAY_PODIUM.height)}:${f(PODIUM.height)};
     float bottom=smoothstep(landingY,landingY+.07,p88.y);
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
   if(p88.x>7.05){
    float sheen=1.-smoothstep(.008,.23,abs(p88.y-3.155));
    float windowLight=.34+.66*smoothstep(.35,.76,day88);
    diffuseColor.rgb+=vec3(.083,.114,.103)*windowLight*sheen;
   }
   roughnessFactor=.57;
  }
  if(!lecture&&!hall88&&p88.y>.75){
   float grey=dot(diffuseColor.rgb,vec3(.21,.72,.07));
   diffuseColor.rgb=mix(vec3(grey),diffuseColor.rgb,.72);
   float upFacing=max(0.0,dot(normal,mat3(viewMatrix)*vec3(0.0,1.0,0.0)));
   diffuseColor.rgb*=mix(1.16,1.24,upFacing);
   diffuseColor.rgb*=mix(vec3(.675,.769,.785),vec3(.792,.929,.974),upFacing);
  }`,
 floor:`diffuseColor.rgb*=mix(vec3(.85,.85,.82),vec3(1.02,1.028,1.025),day88);
  // Keep aggregate size, finish and chip colours fixed. The room controls
  // illumination through the openings and below the furniture, not the stone.
  const vec3 cement88=vec3(.395,.38,.346);
  vec3 fleck88=diffuseColor.rgb-cement88;
  float value88=dot(fleck88,vec3(.27,.60,.13));
  float dark88=1.-smoothstep(-.18,-.037,value88);
  float chip88=1.-smoothstep(-.205,-.124,value88);
  float ochre88=smoothstep(.081,.161,fleck88.r-fleck88.b);
  float close88=1.-smoothstep(2.3,5.6,length(vViewPosition));
  float stone88=mix(.243,.425,dark88)+.15*chip88+.088*close88;
  vec3 grain88=vec3(0.);
  #ifdef USE_MAP
   grain88=texture2D(map,p88.xz*.068+vec2(.31,.66),3.4).rgb-vec3(.447,.425,.375);
  #endif
  vec3 cast88=cement88+fleck88*stone88+grain88*.204+vec3(.115,.078,-.041)*ochre88;
  float grey88=dot(cast88,vec3(.27,.60,.13));
  diffuseColor.rgb=max(vec3(.066),mix(vec3(grey88),cast88,.636)*vec3(1.066,1.06,1.054));
  roughnessFactor=clamp(.655+1.48*abs(grey88-.395),.655,.849);
  diffuseColor.rgb*=mix(.88,1.0,field88.a);
  if(hall88){
   diffuseColor.rgb*=mix(vec3(.883,.93,.976),vec3(1.025,1.043,1.072),smoothstep(.08,.80,field88.r))*mix(.84,1.04,field88.a);
  }else if(ordinaryClass103||flatSchoolDesks||upperFloorSeats){
    vec2 seatUv=(p88.xz-vec2(${f(CLASSROOM.minX)},${f(CLASSROOM.minZ)}))/vec2(${f(CLASSROOM.maxX-CLASSROOM.minX)},${f(CLASSROOM.maxZ-CLASSROOM.minZ)});
    float belowDesk=min(1.,texture2D(seatShade,seatUv).r*shadowStrength88);
    vec2 foot=texture2D(footContacts,seatUv).rg*shadowStrength88;
    // Split the broad shade under a work surface from the tiny area at
    // the rubber tip. A gap between tubes can still admit a shaft of sun.
    diffuseShelter=max(.014,(1.-belowDesk)*(1.-.355*foot.g));
    diffuseColor.rgb*=1.-.556*foot.r;
    if(dayRoom){
     float inner=smoothstep(.25,.93,1.-day88);
     diffuseColor.rgb*=mix(vec3(.81,.801,.79),vec3(.994,.984,.97),inner);
    }
    if(flatSchoolDesks||lecture){
     float towardsPane=smoothstep(.20,.85,day88)*diffuseShelter*diffuseShelter;
     diffuseColor.rgb*=mix(vec3(.96,.967,.979),vec3(1.08,1.081,1.07),towardsPane);
     roughnessFactor=mix(roughnessFactor,.604,towardsPane);
    }
    vec2 deck=dayRoom&&largeLanding?vec2(${f(DAY_PODIUM.halfWidth)},${f(CLASS_TURN.z-DAY_PODIUM.front)}):
       vec2(${f(PODIUM.halfWidth+PODIUM.tread)},${f(CLASS_TURN.z-PODIUM.front+PODIUM.tread)});
    if(ordinaryClass103&&p88.y<.02&&p88.z<deck.y+.22){
     vec2 edge=vec2(abs(p88.x-${f(CLASS_TURN.x)}),p88.z)-deck;
     float gap=length(max(vec2(0.),edge));
     diffuseColor.rgb*=.58+.27*smoothstep(.0,.044,gap)+.15*smoothstep(.01,.21,gap);
    }
  }`,
 furniture:`float wood88=smoothstep(1.22,1.72,diffuseColor.r/max(.001,diffuseColor.g))*(1.0-smoothstep(.50,.86,diffuseColor.b/max(.001,diffuseColor.g)));
  vec3 finish88=vec3(1.028,1.039,.837);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*finish88,wood88);
  if(lecture&&!hall88){
   // The same tray and feet travel with the raised desk. The green
   // channel stores floor elevation, not distance from the room origin.
   vec2 landingUv=(p88.xz-vec2(${f(CLASSROOM.minX)},${f(CLASSROOM.minZ)}))/vec2(${f(CLASSROOM.maxX-CLASSROOM.minX)},${f(CLASSROOM.maxZ-CLASSROOM.minZ)});
   furnitureHeight-=texture2D(terrace88,landingUv).g*(255./160.);
  }
  if((flatSchoolDesks||lecture)&&!hall88&&!schoolMaple){
   // Use local height above the support on every floor. Shadow the rail
   // and the rubber boot, leaving the long lit edge of each tube legible.
   float under=smoothstep(.405,.801,furnitureHeight)*(1.-smoothstep(.825,.86,furnitureHeight));
   float foot=1.-smoothstep(.032,.291,furnitureHeight);
   float down=max(0.,-dot(normal,viewMatrix[1].xyz));
   diffuseColor.rgb*=(1.-.304*under-.241*foot-.122*down)*mix(vec3(.931,.952,.963),vec3(1.035,1.069,1.083),day88);
  }
  if((ordinaryClass103||flatSchoolDesks)&&schoolMaple){
   // Preserve the maple fibres close to the player. Mip filtering merges
   // them across the aisle. Use the existing veneer for both scales.
   float face=abs(dot(normal,viewMatrix[1].xyz));
   vec3 grain=diffuseColor.rgb;
   #ifdef USE_MAP
    vec2 cut=veneerOffset;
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
    grain*=1.+vec3(.62,1.12,1.39)*grainFalloff*(tone+.38*localGrain);
   #endif
   vec3 honey=vec3(.925,.545,.139);
   diffuseColor.rgb=mix(grain,honey,.075+.205*face);
   // Pressed edges retain the darker amber stain. Overhead bounce
   // spreads across the face of the panel without washing out the fibres.
   float up=dot(normal,viewMatrix[1].xyz);
   float top=smoothstep(.63,.97,up);
   diffuseColor.rgb*=mix(vec3(.86,.62,.44),vec3(1.01,1.07,.95),top);
   diffuseColor.rgb*=mix(.73,1.,smoothstep(-1.,.0,up));
   {
    // Blonde maple, warmer pressed edges, and a broad satin highlight.
    // Keep the measured maple lightness variation under the stain.
    vec3 veneer=mix(grain,vec3(1.,.692,.169),.365);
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
    if((flatSchoolDesks||lecture)&&!hall88){
     // Each pressed top is 1.198 by .846 m with its own veneer UVs.
     // Keep the blonde writing face distinct from the amber cut edge.
     float lip=max(smoothstep(.469,.514,panelUv.x),smoothstep(.377,.418,panelUv.y));
     float writing=top*smoothstep(.82,.864,furnitureHeight)*(1.-smoothstep(.88,.91,furnitureHeight));
     diffuseColor.rgb*=mix(vec3(1.),vec3(.897,.754,.642),writing*lip);
     roughnessFactor=clamp(roughnessFactor+.071+.047*lip-.58*tone-.28*localGrain*grainFalloff,.389,.724);
    }
   #endif
   if((flatSchoolDesks||lecture)&&!dayRoom){
    float aperture=windowTransmission94(p88,2.2)*${f(DAY_SUN_SCALE)};
    diffuseColor.rgb*=mix(vec3(1.07,1.068,1.04),vec3(1.13,1.09,1.02),aperture*face);
   }
  }`,
 ceiling:`if(hall88){
   vec2 course88=vec2((p88.x-${f(CORRIDOR.minX)})/.67,p88.z/2.8);
   course88.y+=.5*mod(floor(course88.x),2.0);
   vec2 cell88=abs(fract(course88+.5)-.5),aa88=max(fwidth(course88),vec2(.00025));
   vec2 joint88=(1.0-smoothstep(vec2(0.0),aa88+vec2(.0045,.0012),cell88))*min(vec2(1.0),vec2(.015,.005)/aa88);
   float plaster88=dot(diffuseColor.rgb,vec3(.21,.72,.07));
   diffuseColor.rgb=mix(vec3(plaster88),diffuseColor.rgb,.22)*vec3(.634,.636,.652)*mix(.88,1.22,.32*day88+.68*field88.b)*mix(.78,1.0,field88.a);
   // The return over the dining landing reads as recessed, staggered slabs.
   // Locally attenuate the hall fixtures; the dining room stays unchanged.
   if(diningCounters){
    float foyer=smoothstep(-1.0,11.0,p88.z);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.55,.51),foyer);
    diffuseColor.rgb*=1.-mix(.23,.56,foyer)*max(joint88.x,joint88.y);
   }else diffuseColor.rgb*=1.0-.18*max(joint88.x,joint88.y);
  }else{
   float toWall=min(min(p88.x-${f(CLASSROOM.minX)},${f(CLASSROOM.maxX)}-p88.x),min(p88.z-${f(CLASSROOM.minZ)},${f(CLASSROOM.maxZ)}-p88.z));
   float edge88=smoothstep(.02,1.42,toWall);
   // Lift only the ceiling finish that actually needs a dusk return.
   // Use the light bank field for the broad pool over each fitting.
   float source88=lateCleanup?.812:lecture?.591:.581;
   diffuseColor.rgb*=vec3(1.005,1.019,1.042)*source88*mix(.679,1.,edge88);
   diffuseColor.rgb*=mix(.67,1.,field88.a)*mix(.918,1.,day88);
   diffuseColor.rgb*=1.+vec3(.124,.144,.168)*field88.b;
  }`,
 glass:`// Both sliding tracks straddle the room boundary. A pane's finish
  // follows its material and the view, independently of its track or hinge.
  vec2 border88=min(vPaneUv88,1.0-vPaneUv88);
  float edge88=1.-smoothstep(.0,.073,min(border88.x,border88.y));
  vec3 sight88=normalize(vViewPosition);
  float grazing88=1.0-abs(dot(normal,sight88));
  float sky88=smoothstep(-.27,.44,dot(reflect(-sight88,normal),viewMatrix[1].xyz));
  vec3 film88=mix(vec3(.265,.438,.494),vec3(.53,.735,.778),sky88);
  if(!lateCleanup)film88=mix(film88,vec3(.332,.558,.634),.52);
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
  largeLanding.value=seats[0]?.map==='classroom'&&seats[0]?.mapScale>1;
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
   plan[mask]=makeWindowMask(plan.panes,map==='classroom'||map==='tiered',map==='classroom');
   assets.add(plan[mask]);
  }
  bounce.value=plan.bounce;transmission.value=plan[mask];
 }
 setWindowPlan('classroom');
 const directionToSun={value:new T.Vector3(-17,6.75,2.4).normalize()};
 const largeLanding={value:false};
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
   if(finish==='landing'){
    // The lectern and stage pivot as a unit. Sample actual world positions
    // on the boards, risers and nosing, never the unturned board UVs.
    const varying='varying vec3 stagePoint;\n';
    Object.assign(shader.uniforms,{campusWindow94:transmission,directionToSun,lecture});
    shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',
     '#include <project_vertex>\n stagePoint=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=varying+sunlight+shader.fragmentShader.replace('#include <lights_fragment_begin>',
     `float roomSunVisibility=1.;
      float beam=mapleDay?windowTransmission94(stagePoint,lecture?6.55:9.1):1.;
      float extraWindowLight=mapleDay ? 1.11*beam-.82 : 0.;
      `+roomSunPass).replace('#include <aomap_fragment>',`#include <aomap_fragment>
      if(mapleDay){
       float shade=1.-beam*roomSunVisibility;
       reflectedLight.indirectDiffuse*=mix(vec3(1.145,1.095,1.286),vec3(.82,.79,.912),shade);
       reflectedLight.indirectSpecular*=1.-.53*shade;
      }`);
    return;
   }
   if(finish==='floor'||finish==='furniture'){
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',
     `float roomSunVisibility=1.;
      float extraWindowLight=0.;
      if(campusDay88&&inside88&&!hall88&&!lateCleanup)
       extraWindowLight=${finish==='floor'?'lecture ? .76 : dayRoom ? .56 : .385':'lecture ? .424 : dayRoom ? .34 : .29'};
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
   shader.uniforms.upperFloorSeats=upperFloorSeats;shader.uniforms.classroomDay=classroom;shader.uniforms.ordinaryClass103=ordinary;shader.uniforms.largeLanding=largeLanding;shader.uniforms.campusWindow94=transmission;shader.uniforms.campusDay88=enabled;shader.uniforms.campusBounce88=bounce;
   if(finish==='floor'){
    // Use the same metre scale on the landing, the walk and every step.
    // The material UVs already span joins. Sample albedo and bump together.
    const scale='(campusDay88 ? '+DAY_STONE_SCALE+' : 1.)';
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
     ${finish==='glass'?'if(campusDay88&&(lecture||classroomDay)&&!lateCleanup)hall88=false;':''}
     ${finish==='furniture'?'float furnitureHeight=p88.y;':''}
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
      // Contact follows the actual ceiling height in each room.
      // The shared hall still meets its plaster at the regular lintel.
      float topY=inside88&&!hall88?schoolCeilingY:${f(CEILING_HEIGHT)};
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
        returnedLight*=vec3(.969,.964,.962);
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
      if(hall88){
       // Skylight varies with the glazing, but the electric fill on the same
       // corridor follows a shared neutral surface. Do not tint the paint.
       returnedLight*=lateCleanup?vec3(1.,1.06,1.13):vec3(1.02,1.038,1.053);
      }
      ${finish==='floor'?`
       if(!hall88&&lecture){
        float pane=windowTransmission94(p88,6.55);
        // The opening is applied here, including on low quality devices.
        float receiving=pane*roomSunVisibility;
        float depth=smoothstep(.0,9.2,p88.x-${f(CLASSROOM.minX)});
        float occlusion=1.-diffuseShelter;
        // The ceiling and riser return some light into a sheltered row.
        // A soft sky term keeps the legs separate even with paired desks.
        float sky=.102+.898*diffuseShelter*mix(.54,1.,diffuseShelter);
        returnedLight=mix(vec3(.737,.724,.693),vec3(.84,.805,.783),depth)*sky;
        returnedLight*=mix(vec3(1.),vec3(.965,.942,.853),occlusion);
        returnedLight*=mix(1.017,.964,smoothstep(.08,.71,occlusion));
        reflectedLight.indirectSpecular*=.12+.88*sky;
        reflectedLight.directDiffuse*=pane*mix(.237,.349,diffuseShelter);
        reflectedLight.directSpecular*=pane*.19;
        roomSunVisibility=receiving;
       }else if(!hall88&&!dayRoom){
        // Occlusion belongs to the light reaching the tile. A second
        // offset copy of the seats would darken the next open passage.
        bool lab=ordinaryClass103&&!lateCleanup;
        bool dining=upperFloorSeats&&!flatSchoolDesks;
        float openness=clamp(diffuseShelter,0.,1.);
        float roomFill=lateCleanup?.86:dining?.928:diningCounters?.88:lab?.812:.804;
        float floorBounce=lateCleanup?.036:dining?.052:lab?.122:.093;
        float diffuse=mix(floorBounce,1.,openness*mix(.396,1.,openness));
        vec3 tint=diningCounters||dining?vec3(1.24,1.03,.865):
          lateCleanup?vec3(1.138,.963,.94):lab?vec3(.89,.987,1.083):vec3(.965,.97,1.);
        if(lateCleanup)diffuse*=mix(.72,1.,openness);
        returnedLight*=mix(tint,vec3(1.),openness)*diffuse*roomFill;
        returnedLight*=mix(vec3(1.46,1.37,1.235),vec3(1.19,1.155,1.105),windowWeight);
        // Diffuse glass in the lab; longer, amber sun below the inverted
        // chairs in the afternoon. In both cases let the casters cut it.
        float aperture=windowTransmission94(p88,lab?8.1:4.05);
        float beam=lab?.212:lateCleanup?.581:dining?.562:diningCounters?.335:.424;
        reflectedLight.directDiffuse*=aperture*beam*mix(.51,1.,openness);
        reflectedLight.directSpecular*=.206*aperture;
        reflectedLight.indirectSpecular*=mix(.21,.91,openness);
        roomSunVisibility*=aperture;
       }
      `:''}
      if(dayRoom){
       ${finish==='floor'||finish==='furniture'?`
        // Keep the beam continuous where it passes from a tile onto a leg
        // or a writing surface. Low quality uses the same aperture alone.
        float aperture=windowTransmission94(p88,9.1);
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
        float underSill=1.-smoothstep(1.08,3.55,p88.x-${f(CLASSROOM.minX)});
        returnedLight=mix(vec3(.825,.865,.881),vec3(.774,.832,.849),inner);
        // The end walls limit the solid angle of the bright floor. Preserve
        // the sunlit strip itself all the way to the lectern.
        float endWall=min(p88.z-${f(CLASSROOM.minZ)},${f(CLASSROOM.maxZ)}-p88.z);
        returnedLight*=mix(.72,1.,smoothstep(.08,3.8,endWall));
        returnedLight*=1.-.34*underSill;
        float depth=p88.x-${f(CLASSROOM.minX)};
        float beyondStep=smoothstep(1.40,4.42,p88.z-${f(CLASSROOM.minZ)});
        aisleBounce=smoothstep(3.55,6.62,depth)*beyondStep;
        returnedLight*=1.-.118*hallReturn;
        returnedLight+=vec3(.044,.052,.057)*hallReturn;
        // Integrate the brightness of the visible sky and floor only
        // once. At the join between desks a smaller sky angle always
        // means a darker floor. Diffuse light must not track the camera.
        openFloor=smoothstep(.04,1.,diffuseShelter);
        float windowSide=1.-smoothstep(3.24,6.8,depth);
        float sky=diffuseShelter*mix(.68,1.,diffuseShelter);
        float sideReturn=mix(.115,.151,windowSide);
        float fill=mix(sideReturn,.936,sky*mix(.756,1.,sky));
        fill*=1.-.075*aisleBounce;
        returnedLight*=mix(vec3(1.57,1.51,1.35),vec3(1.718,1.608,1.486),openFloor)*fill;
        // The desk already casts a real shadow along the window ray.
        // Leave gaps between tubes open instead of sampling a second,
        // displaced copy of the entire cupboard and chair silhouette.
        reflectedLight.directDiffuse*=mix(.181,.346,openFloor);
        reflectedLight.directSpecular*=.115;
        reflectedLight.indirectSpecular*=mix(.20,.86,openFloor);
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
        reflectedLight.indirectSpecular+=vec3(.068,.074,.078)*reflectedPane*openFloor*(1.22-roughnessFactor);
       `:finish==='furniture'?`
        returnedLight=mix(returnedLight,vec3(.958,.973,.943),inner*.66);
        if(schoolMaple){
         // A satin top scatters the beam into the grain. Preserve the
         // difference between a sunlit desk and an adjacent white page.
         float upward=smoothstep(-.25,.80,dot(normal,viewMatrix[1].xyz));
         returnedLight*=mix(.90,1.022,upward);
         // More light reaches the outer half of a pair of desks. The
         // varnish reflects the window even when the timber is in shade.
         returnedLight*=mix(vec3(1.035,1.002,.962),vec3(1.092,1.069,1.018),windowWeight);
         reflectedLight.directDiffuse*=vec3(.801,.748,.638);
         reflectedLight.directSpecular*=.72;
        }
       `:finish==='wall'?`
        float baseStrip=smoothstep(.03,1.15,p88.y);
        returnedLight*=vec3(.994,.98,.944)*mix(.916,1.,baseStrip);
       `:finish==='ceiling'?`
        returnedLight=mix(returnedLight,vec3(.961,.919,.904),.42);
       `:''}
      }
      ${finish==='floor'||finish==='furniture'?`
       // Leave the hallway, the ceiling and the undersides to their own
       // bounce model. Window shadows belong to the upward-facing surfaces.
       if(!hall88){
        float receiving=smoothstep(.50,.94,dot(normal,viewMatrix[1].xyz));
        float cover=(1.-roomSunVisibility)*receiving;
        ${finish==='floor'?`
         if(lecture)cover*=mix(.451,.176,diffuseShelter);
         else if(dayRoom)cover*=mix(.50,.538-.10*aisleBounce,openFloor);
         else cover*=lateCleanup ? .705 : ordinaryClass103 ? .396 : .647;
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
      ${finish==='floor'||finish==='furniture'?`if(${finish==='floor'?'hall88':'!dayRoom'}){${portableSun}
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
       if(flatSchoolDesks||lecture){
        // Light reflected from the sill runs down the curved tube, stopping
        // above the rubber cap. The tray still shades its upper attachment.
        float lowTube=1.-smoothstep(.13,.53,furnitureHeight);
        float rim=smoothstep(.045,.084,furnitureHeight)*smoothstep(.68,.986,abs(ray.x));
        float visibility=mix(.853,1.,roomSunVisibility)+.035*lowTube;
        outgoingLight*=visibility*mix(vec3(.854,.854,.836),vec3(1.015,1.019,1.004),reflection);
        outgoingLight+=vec3(.101,.11,.116)*rim*(.45+.55*lowTube)+vec3(.029,.031,.032)*(1.-lowTube);
       }
      `:''}
      ${drawer?`if(flatSchoolDesks||lecture){
       float gapsUnderTop=1.0-smoothstep(.0,.16,abs(furnitureHeight-.835));
       float downFacing=max(0.0,-dot(normal,viewMatrix[1].xyz));
       outgoingLight*=1.0-.343*gapsUnderTop-.251*downFacing;
       {
        // A folded metal drawer is shaded directly below its rolled edge.
        float returnAtBase=1.-smoothstep(.61,.83,furnitureHeight);
        vec3 sideReturn=mix(vec3(.745,.770,.784),vec3(.98,1.017,1.029),returnAtBase);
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
       float coat=west*pane*(.142+.231*glancing);
       outgoingLight*=mix(vec3(1.04,.870,.691),vec3(1.084,1.019,.749),topFace);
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
  material.customProgramCacheKey=()=>key+'-window-light463-'+finish+'-'+finishSpec;material.needsUpdate=true;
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
