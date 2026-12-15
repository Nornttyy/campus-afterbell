import {DAY_SUN_SCALE} from './room-lighting58.js?v=campus-289&rev=289';
import * as T from './vendor/three.module.js';
import {CLASSROOM,CORRIDOR,OFFICE,teachingRoomHeight} from './classroom-layout.js?v=campus-289&rev=289';
// The three colour channels store window bounce near the floor, window bounce
// at eye height, and diffuse light near the suspended hall tubes. One bilinear
// lookup covers the architecture on both desktop and touch devices.
const margin=.44;
const left=CLASSROOM.minX-margin,right=CORRIDOR.maxX+margin;
const back=CORRIDOR.minZ-margin,front=CORRIDOR.maxZ+margin;
const partition=(CLASSROOM.maxX+CORRIDOR.minX)/2;
const width=80,height=112;


// Diffuse contact beneath each furniture cluster. Built only when its seats move.
// Coordinates are shared with the real desks, including rotated classroom layouts.
function makeSeatShade(){
 const w=256,h=320,data=new Uint8Array(w*h),texture=new T.DataTexture(data,w,h,T.RedFormat);
 texture.minFilter=texture.magFilter=T.LinearFilter;texture.name='classroom-seat-occlusion';
 const pixelX=(CLASSROOM.maxX-CLASSROOM.minX)/w,pixelZ=(CLASSROOM.maxZ-CLASSROOM.minZ)/h;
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
 function setSeats(seats){
  data.fill(0);
  for(const seat of seats){
   const yaw=seat.yaw||0;
   footprint(seat.deskX,seat.deskZ,yaw,.40,.19,.63,.30);
   const supports=[[seat.deskX,seat.deskZ,.532,.325]];
   // During cleanup the chair rests upside down on the desk.
   if(!seat.standing){
    footprint(seat.x,seat.z,yaw,.42,.40,.55);
    supports.push([seat.x,seat.z,.225,.25]);
   }
   for(const [cx,cz,fx,fz] of supports)
    for(const a of [-fx,fx])for(const b of [-fz,fz])
     footprint(cx+Math.cos(yaw)*a+Math.sin(yaw)*b,cz-Math.sin(yaw)*a+Math.cos(yaw)*b,0,.103,.103,.76);
  }
  texture.needsUpdate=true;
 }
 return {texture,setSeats};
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

function makeBounceMap(openings,lamps){
 const data=new Uint8Array(width*height*4);
 for(let row=0;row<height;row++)for(let col=0;col<width;col++){
  const x=left+(col+.5)/width*(right-left),z=back+(row+.5)/height*(front-back);
  const hall=x>partition;
  let low=0,high=0,nearestLamp=Infinity;
  for(const pane of openings){
   if(hall?pane.side===-1:pane.side===2)continue;
   const dx=Math.max(.36,Math.abs(x-pane.x)),dz=Math.max(0,pane.minZ-z,z-pane.maxZ);
   const d=Math.hypot(dx,dz),arc=Math.atan2(pane.maxZ-z,dx)-Math.atan2(pane.minZ-z,dx);
   const weight=arc*(pane.side===1?(hall?.42:.23):1);
   low+=weight*(Math.atan2(pane.top-.28,d)-Math.atan2(pane.bottom-.28,d));
   high+=weight*(Math.atan2(pane.top-2.05,d)-Math.atan2(pane.bottom-2.05,d));
  }
  if(hall)for(const p of lamps)nearestLamp=Math.min(nearestLamp,(x-p.x)**2+Math.max(0,Math.abs(z-p.z)-.58)**2);
  const edge=hall?Math.min(x-partition,CORRIDOR.maxX-x,z-CORRIDOR.minZ,CORRIDOR.maxZ-z)
   :Math.min(x-CLASSROOM.minX,partition-x,z-CLASSROOM.minZ,CLASSROOM.maxZ-z);
  const i=(row*width+col)*4;
  data[i]=Math.round(255*(1-Math.exp(-1.05*low)));
  data[i+1]=Math.round(255*(1-Math.exp(-.83*high)));
  data[i+2]=Math.round(255*Math.exp(-nearestLamp/1.65));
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
function makeWindowMask(openings){
 const w=256,h=64,data=new Uint8Array(w*h*4),height=4.51,span=CLASSROOM.maxZ-CLASSROOM.minZ;
 const side=openings.filter(o=>o.side===-1);
 for(let row=0;row<h;row++)for(let col=0;col<w;col++){
  const z=CLASSROOM.minZ+(col+.5)*span/w,y=(row+.5)*height/h;
  const pane=side.find(o=>z>o.minZ&&z<o.maxZ&&y>o.bottom&&y<o.top);
  let value=0;
  if(pane){
   const jamb=Math.min(z-pane.minZ,pane.maxZ-z,y-pane.bottom,pane.top-y);
   const stile=Math.abs(z-(pane.minZ+pane.maxZ)/2),rail=Math.abs(y-pane.transom);
   value=T.MathUtils.smoothstep(Math.min(jamb-.065,stile-.035,rail-.04),0,.075);
  }
  const index=(row*w+col)*4;data[index]=data[index+1]=data[index+2]=Math.round(value*255);data[index+3]=255;
 }
 const mask=new T.DataTexture(data,w,h,T.RGBAFormat);mask.name='ordinary-window-transmission';
 mask.minFilter=T.LinearMipmapLinearFilter;mask.magFilter=T.LinearFilter;mask.generateMipmaps=true;mask.needsUpdate=true;return mask;
}
const sunlight=`
 uniform sampler2D campusWindow94;
 uniform vec3 directionToSun;
 uniform bool ordinaryClass103;
 float windowTransmission94(vec3 p,float blur){
  float distanceToWindow=max(0.0,p.x-${f(CLASSROOM.minX-.10)});
  // Project back to the pane along the same world-space ray as the shadow map.
  vec2 hit=p.zy+distanceToWindow*directionToSun.zy/max(.001,-directionToSun.x);
  vec2 uv=(hit-vec2(${f(CLASSROOM.minZ)},0.0))/vec2(${f(CLASSROOM.maxZ-CLASSROOM.minZ)},4.51);
  if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))return 0.0;
  // Penumbra grows away from the opening, independent of camera distance.
  vec2 texels=uv*vec2(textureSize(campusWindow94,0));
  float footprint=max(length(dFdx(texels)),length(dFdy(texels)));
  float penumbra=1.0+distanceToWindow*blur*.13;
  return textureLod(campusWindow94,uv,log2(max(footprint,penumbra))).r;
 }
`;
const portableSun=`
 #ifndef USE_SHADOWMAP
  reflectedLight.directDiffuse*=mix(.42,1.0,hall88?0.0:windowTransmission94(p88,1.5));
 #endif`;

const finishes={
 fixture:`float aperture=windowTransmission94(p88,2.8);
  float facesWindow=max(0.0,dot(normal,mat3(viewMatrix)*directionToSun));
  diffuseColor.rgb*=mix(vec3(.80,.84,.89),vec3(1.08,1.055,1.015),aperture*facesWindow);
  `,
  wall:`diffuseColor.rgb*=mix(vec3(.84,.858,.86),vec3(1.035,1.01,.965),day88);
  if(ordinaryClass103&&!hall88){
   // One axis is on the wall, the other measures distance to its return.
   float endWall=max(min(p88.x-${f(CLASSROOM.minX)},${f(CLASSROOM.maxX)}-p88.x),min(p88.z-${f(CLASSROOM.minZ)},${f(CLASSROOM.maxZ)}-p88.z));
   float cove=1.0-smoothstep(.02,.58,schoolCeilingY-p88.y);
   if(classroomDay){
    float floorBounce=smoothstep(.15,1.65,p88.y)*(1.0-smoothstep(2.3,3.95,p88.y));
    // Reflected window light fades into each return. The small strip
    // above the skirting stays a little darker than the upper plaster.
    float lowWall=1.-smoothstep(.10,1.06,p88.y);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.78,.72),lowWall);
    diffuseColor.rgb*=mix(vec3(.966,.954,.944),vec3(1.12,1.07,.986),day88);
    diffuseColor.rgb*=mix(vec3(.867,.86,.887),vec3(1.06,1.035,1.),day88)*mix(.95,1.02,floorBounce);
   }
   diffuseColor.rgb*=vec3(1.02,.985,.965)*mix(.81,1.0,smoothstep(.0,.85,endWall))*(1.0-.19*cove);
  }
  if(hall88){
   float end88=smoothstep(0.0,4.0,${f(CORRIDOR.maxZ)}-p88.z);
   float cove88=smoothstep(0.0,.48,4.50-p88.y);
   diffuseColor.rgb*=mix(.83,1.0,end88)*mix(.89,1.0,cove88);
  }
  diffuseColor.rgb*=1.0-.095*(1.0-smoothstep(.06,.65,p88.y));`,
 frame:`diffuseColor.rgb*=mix(vec3(.75,.74,.66),vec3(.90,.87,.82),day88);
  if(classroomDay&&!hall88&&p88.y>.75){
   float grey=dot(diffuseColor.rgb,vec3(.21,.72,.07));
   diffuseColor.rgb=mix(vec3(grey),diffuseColor.rgb,.72);
   float upFacing=max(0.0,dot(normal,mat3(viewMatrix)*vec3(0.0,1.0,0.0)));
   diffuseColor.rgb*=mix(.87,1.09,upFacing);
  }`,
 floor:`diffuseColor.rgb*=mix(vec3(.65,.74,.73),vec3(.95,.97,.95),day88);
  diffuseColor.rgb*=mix(.88,1.0,field88.a);
  if(hall88){
   diffuseColor.rgb*=mix(vec3(.92,.96,1.),vec3(1.17,1.15,1.06),smoothstep(.08,.80,field88.r))*mix(.84,1.04,field88.a);
  }
  if(!hall88){
   float pool=windowTransmission94(p88,ordinaryClass103?3.75:2.8)*${f(DAY_SUN_SCALE)};
   if(ordinaryClass103){
    vec2 seatUv=(p88.xz-vec2(${f(CLASSROOM.minX)},${f(CLASSROOM.minZ)}))/vec2(${f(CLASSROOM.maxX-CLASSROOM.minX)},${f(CLASSROOM.maxZ-CLASSROOM.minZ)});
    float belowDesk=texture2D(seatShade,seatUv).r;
    if(classroomDay){
     // Quiet the fine aggregate while keeping the texture's larger stone chips.
     const vec3 cement=vec3(.39,.376,.346);
     vec3 fleck=diffuseColor.rgb-cement;
     float sizeContrast=smoothstep(.07,.22,abs(dot(fleck,vec3(.27,.60,.13))));
     diffuseColor.rgb=cement+fleck*mix(.45,.82,sizeContrast);
    }
    float grey=dot(diffuseColor.rgb,vec3(.27,.60,.13));
    diffuseColor.rgb=mix(vec3(grey),diffuseColor.rgb,.40)*vec3(1.17,1.085,1.055);
    diffuseColor.rgb*=mix(vec3(.76,.807,.86),vec3(1.25,1.17,1.05),pool)*(1.0-belowDesk*.86);
    if(classroomDay){
     // Offsetting the projected footprint toward the light leaves a soft
     // shadow on the aisle side of each real desk, including in rotated rows.
     vec2 shadowOffset=-directionToSun.xz*.23/max(.18,directionToSun.y)/vec2(${f(CLASSROOM.maxX-CLASSROOM.minX)},${f(CLASSROOM.maxZ-CLASSROOM.minZ)});
     float penumbra=texture2D(seatShade,seatUv-shadowOffset).r;
     diffuseColor.rgb*=mix(.90,1.17,pool)*(1.0-.54*penumbra);
    }
   }else{
    diffuseColor.rgb*=mix(vec3(.88,.91,.96),vec3(1.07,1.045,1.01),pool);
    if(upperFloorSeats){
     vec2 uv=(p88.xz-vec2(${f(CLASSROOM.minX)},${f(CLASSROOM.minZ)}))/vec2(${f(CLASSROOM.maxX-CLASSROOM.minX)},${f(CLASSROOM.maxZ-CLASSROOM.minZ)});
     diffuseColor.rgb*=1.0-.61*texture2D(seatShade,uv).r;
    }
   }
  }`,
 furniture:`float wood88=smoothstep(1.22,1.72,diffuseColor.r/max(.001,diffuseColor.g))*(1.0-smoothstep(.50,.86,diffuseColor.b/max(.001,diffuseColor.g)));
  vec3 finish88=ordinaryClass103?vec3(1.04,1.04,.78):vec3(.90,1.04,.89);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*finish88,wood88);
  if(ordinaryClass103&&schoolMaple){
   // Preserve the maple fibres close to the player. Mip filtering merges
   // them across the aisle. Use the existing veneer for both scales.
   float face=abs(dot(normal,viewMatrix[1].xyz));
   vec3 grain=diffuseColor.rgb;
   #ifdef USE_MAP
    vec2 grainUv=vec2(vMapUv.x,vMapUv.y*2.);
    vec3 fibres=texture2D(map,grainUv).rgb;
    float tone=clamp(fibres.g-.395,-.115,.115);
    grain*=1.+vec3(.87,1.32,1.52)*tone;
   #endif
   vec3 honey=vec3(.952,.555,.145);
   diffuseColor.rgb=mix(grain,honey,.09+.23*face);
   diffuseColor.rgb*=mix(vec3(1.01,.78,.57),vec3(1.075,1.025,.981),face);
   if(classroomDay){
    float aperture=windowTransmission94(p88,2.2)*${f(DAY_SUN_SCALE)};
    diffuseColor.rgb*=mix(vec3(.93,.865,.795),vec3(1.24,1.19,1.09),aperture*face);
   }
  }`,
 ceiling:`if(hall88){
   vec2 course88=vec2((p88.x-${f(CORRIDOR.minX)})/.67,p88.z/2.8);
   course88.y+=.5*mod(floor(course88.x),2.0);
   vec2 cell88=abs(fract(course88+.5)-.5),aa88=max(fwidth(course88),vec2(.00025));
   vec2 joint88=(1.0-smoothstep(vec2(0.0),aa88+vec2(.0045,.0012),cell88))*min(vec2(1.0),vec2(.015,.005)/aa88);
   diffuseColor.rgb*=vec3(.765,.763,.734)*mix(.84,1.30,.32*day88+.68*field88.b)*mix(.78,1.0,field88.a);
   diffuseColor.rgb*=1.0-.18*max(joint88.x,joint88.y);
  }else{
   if(classroomDay){
    float toWall=min(min(p88.x-${f(CLASSROOM.minX)},${f(CLASSROOM.maxX)}-p88.x),min(p88.z-${f(CLASSROOM.minZ)},${f(CLASSROOM.maxZ)}-p88.z));
    diffuseColor.rgb*=mix(vec3(.695,.72,.737),vec3(1.045,1.02,1.01),smoothstep(.02,1.55,toWall));
   }
   vec3 perimeter=mix(vec3(.80,.82,.80),vec3(.88,.90,.91),field88.a);
   diffuseColor.rgb*=perimeter*mix(.84,1.06,day88)*mix(.78,1.0,field88.a);
   if(ordinaryClass103)diffuseColor.rgb*=vec3(.97,1.0,1.015)*mix(.79,1.0,smoothstep(.02,1.05,min(min(p88.x-${f(CLASSROOM.minX)},${f(CLASSROOM.maxX)}-p88.x),min(p88.z-${f(CLASSROOM.minZ)},${f(CLASSROOM.maxZ)}-p88.z))));
  }`,
 glass:`vec2 border88=min(vPaneUv88,1.0-vPaneUv88);
  float edge88=smoothstep(.015,.19,min(border88.x,border88.y));
  float grazing88=1.0-max(0.0,abs(dot(normal,normalize(vViewPosition))));
  diffuseColor.rgb*=mix(vec3(.70,.69,.70),vec3(.89,.83,.86),.52*vPaneUv88.y+.35*(1.0-edge88)+.13*day88);
  if(classroomDay&&!hall88)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.41,.61,.66),.43);
  float overhead=smoothstep(.16,.96,vPaneUv88.y);
  diffuseColor.rgb*=mix(vec3(.81,.88,.92),vec3(1.06,1.035,.98),overhead);
  float viewAngle=clamp(.25*(1.-edge88)+.75*grazing88,0.0,1.0);
  diffuseColor.a=mix(.20,.50,viewAngle);`
};

export function createClassroomDaylight(openings,lamps,assets){
 const seatShade=makeSeatShade();
 const ceilingY={value:0},bounce={value:null},transmission={value:null},plans=new Map();
 function setWindowPlan(map){
  ceilingY.value=teachingRoomHeight(map);
  const key=map==='classroom'?'poster':map==='tiered'||map==='toilet'||map==='hotpot'?map:'standard';
  let plan=plans.get(key);
  if(!plan){
   const facade={poster:0,standard:0,tiered:1,toilet:2,hotpot:3}[key];
   const panes=openings.filter(p=>p.side===2||(p.facade===facade&&(!p.bay||p.bay===key)));
   plan={bounce:makeBounceMap(panes,lamps),mask:makeWindowMask(panes)};
   assets.add(plan.bounce);assets.add(plan.mask);plans.set(key,plan);
  }
  bounce.value=plan.bounce;transmission.value=plan.mask;
 }
 setWindowPlan('classroom');
 const directionToSun={value:new T.Vector3(-17,6.75,2.4).normalize()};
 const enabled={value:false},ordinary={value:false},classroom={value:false},upperFloorSeats={value:false},bound=new Set(),glassMaterials=[];
 // Include both poses of the swinging classroom doors and the office door.
 const paneBounds=[
  new T.Box3(new T.Vector3(partition-1.7,1.04,CLASSROOM.minZ-.2),new T.Vector3(partition+1.7,4.22,CLASSROOM.maxZ+.2)),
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
   shader.uniforms.seatShade={value:seatShade.texture};
   shader.uniforms.directionToSun=directionToSun;
   shader.uniforms.schoolCeilingY=ceilingY;
   shader.uniforms.schoolMaple={value:material.name==='School-maple'};
   shader.uniforms.upperFloorSeats=upperFloorSeats;shader.uniforms.classroomDay=classroom;shader.uniforms.ordinaryClass103=ordinary;shader.uniforms.campusWindow94=transmission;shader.uniforms.campusDay88=enabled;shader.uniforms.campusBounce88=bounce;
   const vary='varying vec3 vCampusPosition88;\n'+(finish==='glass'?'varying vec2 vPaneUv88;\n':'');
   shader.vertexShader=vary+shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
    vec4 local88=vec4(transformed,1.0);
    #ifdef USE_BATCHING
     local88=batchingMatrix*local88;
    #endif
    #ifdef USE_INSTANCING
     local88=instanceMatrix*local88;
    #endif
    vCampusPosition88=(modelMatrix*local88).xyz;
    ${finish==='glass'?'vPaneUv88=uv;':''}`);
   shader.fragmentShader=sunlight+vary+ 'uniform float schoolCeilingY;uniform bool upperFloorSeats;uniform bool classroomDay;uniform sampler2D seatShade;uniform bool schoolMaple;uniform bool campusDay88;\nuniform sampler2D campusBounce88;\n'+shader.fragmentShader
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     ${location}
     float day88=0.0;vec4 field88=vec4(1.0);
     if(campusDay88&&inside88){
      field88=texture2D(campusBounce88,uv88);
      day88=mix(field88.r,field88.g,smoothstep(.4,2.25,p88.y));
      ${finishes[finish]}
     }`)
    .replace('#include <aomap_fragment>',`#include <aomap_fragment>
     if(campusDay88&&inside88){
      reflectedLight.indirectDiffuse*=mix(vec3(.63,.69,.78),vec3(1.28,1.215,1.12),day88);
      if(ordinaryClass103&&!hall88){
       // A cool shadow at the far aisle, a soft warm return from the courtyard.
       reflectedLight.indirectDiffuse*=mix(vec3(.83,.87,.96),vec3(1.07,1.01,.965),day88);
      }
      ${portableSun}
     }`);
  };
  const finishSpec=finish==='furniture'?({'School-tubular-steel':.34,'School-drawer-enamel':.13,'School-maple':.075}[material.name]||0):0;
  if(finishSpec>0){
   const drawer=material.name==='School-drawer-enamel';
   const base=material.onBeforeCompile;
   material.onBeforeCompile=function(shader,renderer){
    base.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`if(campusDay88&&inside88&&!hall88){
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float strip=smoothstep(.36,.74,abs(ray.x))*(1.0-smoothstep(.18,.65,abs(ray.y-.18)));
      float glancing=pow(1.0-max(0.0,dot(normal,normalize(vViewPosition))),3.0);
      ${drawer?`if(classroomDay){
       float gapsUnderTop=1.0-smoothstep(.0,.16,abs(p88.y-.835));
       float downFacing=max(0.0,-dot(normal,viewMatrix[1].xyz));
       outgoingLight*=1.0-.26*gapsUnderTop-.30*downFacing;
      }`:''}
      if(schoolMaple&&ordinaryClass103){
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
       float coat=west*pane*(.18+.41*glancing);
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
  material.customProgramCacheKey=()=>key+'-window-light285-'+finish+'-'+finishSpec;material.needsUpdate=true;
 }
 return{get map(){return bounce.value;},get windowMask(){return transmission.value;},
  worldToUV:new T.Vector4(1/(right-left),1/(front-back),-left/(right-left),-back/(front-back)),
  setWindowPlan,seatShade:seatShade.texture,setSeats:seatShade.setSeats,sky:makeDaySky(),afternoonSky:makeDaySky(true),fieldSky:makeDaySky(false,{horizon:[225,237,224],zenith:[38,189,211]}),coachSky:makeDaySky(false,{horizon:[224,231,227],zenith:[77,165,204]}),coolSky:makeDaySky(false,{horizon:[225,235,237],zenith:[91,169,204]}),bind,setOrdinary(value,classroomActive=false,upperSeats=false){ordinary.value=value;classroom.value=classroomActive;upperFloorSeats.value=upperSeats;},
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
   return paneBounds.some(box=>frustum.intersectsBox(box));
  }
 };
}
