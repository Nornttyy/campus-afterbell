// Fixed tube irradiance in room coordinates, shared by architecture and moving
// meshes. One trilinear lookup covers every fitting in the current room.
import * as T from './vendor/three.module.js';

const cap=3.0, halfTube=.585;
const clamp01=value=>Math.max(0,Math.min(1,value));
const distanceToRoom=(v,min,max)=>Math.max(min-v,0,v-max);

function deskTransmission(desks,x,y,z,lampX,lampY,lampZ,top=.98){
 if(!desks.length||y>=top||lampY<=y)return 1;
 // All desks share a light ray, but on stairs they intersect it at
 // different heights. Express the ray in metres of rise.
 const slopeX=(lampX-x)/(lampY-y),slopeZ=(lampZ-z)/(lampY-y);
 let edge=.12;
 for(const desk of desks){
  const rise=(desk.top??top)-y;
  if(rise<=0||rise>=lampY-y)continue;
  const dx=x+slopeX*rise-desk.x,dz=z+slopeZ*rise-desk.z;
  const outside=Math.max(Math.abs(dx*desk.cos-dz*desk.sin)-desk.width/2,
                         Math.abs(dx*desk.sin+dz*desk.cos)-desk.depth/2);
  edge=Math.min(edge,outside);
  if(edge<=-.12)return .13;
 }
 return .13+.87*T.MathUtils.smoothstep(edge,-.12,.12);
}

function bake(rooms,previous=null,updateBelow=Infinity){
 const minY=-.04-Math.max(...rooms.map(r=>r.maxLift??0));
 const min=new T.Vector3(Math.min(...rooms.map(r=>r.minX))-.15,minY,Math.min(...rooms.map(r=>r.minZ))-.15);
 const max=new T.Vector3(Math.max(...rooms.map(r=>r.maxX))+.15,Math.max(...rooms.map(r=>r.height))+.07,Math.max(...rooms.map(r=>r.maxZ))+.15);
 const span=max.clone().sub(min);
 const w=Math.ceil(span.x/.40)+1,h=Math.ceil(span.y/.28)+1,d=Math.ceil(span.z/.40)+1;
 const data=previous?.texture.image.data??new Uint8Array(w*h*d*4);
 const blockers=new Map(rooms.map(room=>[room,(room.desks||[]).map(desk=>({...desk,cos:Math.cos(desk.yaw),sin:Math.sin(desk.yaw)}))]));
 const emitters=new Map(rooms.map(room=>[room,room.lamps.flatMap(lamp=>[-1,1].map(sign=>({
  x:lamp.x+(lamp.alongX?sign*lamp.halfLength*.57:0),y:lamp.y,
  z:lamp.z+(lamp.alongX?0:sign*(lamp.halfLength??halfTube)*.57),output:lamp.output??1,board:lamp.alongX
 })))]));
 for(let iz=0;iz<d;iz++)for(let ix=0;ix<w;ix++){
  const x=min.x+span.x*ix/(w-1),z=min.z+span.z*iz/(d-1);
  let nearest=rooms[0],closest=Infinity;
  for(const r of rooms){
   const distance=distanceToRoom(x,r.minX,r.maxX)**2+distanceToRoom(z,r.minZ,r.maxZ)**2;
   if(distance<closest){nearest=r;closest=distance;}
  }
  if(previous&&nearest!==rooms[2])continue;
  const desks=blockers.get(nearest),samples=emitters.get(nearest),indirect=nearest.housingSpill??.17;
  for(let iy=0;iy<h;iy++){
   const y=min.y+span.y*iy/(h-1);
   if(y>=updateBelow)break;
   let energy=0,mx=0,my=0,mz=0;
   for(const lamp of samples){
    const dx=lamp.x-x,dy=lamp.y-y,dz=lamp.z-z;
    const rr=dx*dx+dy*dy+dz*dz;if(rr>85)continue;
    const inv=1/Math.sqrt(Math.max(.0025,rr));
    const cosine=clamp01(dy*inv);
    // The classroom fitting has a downward reflector. A normalised cosine
    // squared lobe concentrates its existing flux beneath the two rows.
    // The tilted board shades face the chalk surface, keeping the
    // central row clear of a second pool directly under the reflector.
    const aim=lamp.board?clamp01((dy*.606+dz*.796)*inv):0;
    const directed=lamp.board?2.5*aim*aim*aim*aim:nearest.reflector?1.5*cosine*cosine:cosine;
    const emission=indirect+(1-indirect)*directed;
    const cutoff=1-T.MathUtils.smoothstep(rr,41,85);
    const light=.5*lamp.output*nearest.power*emission*cutoff/(1.05+rr)*deskTransmission(desks,x,y,z,lamp.x,lamp.y,lamp.z,nearest.deskHeight);
    energy+=light;mx+=light*dx*inv;my+=light*dy*inv;mz+=light*dz*inv;
   }
   const i=4*((iz*h+iy)*w+ix),scale=127.5/Math.max(.0001,energy);
   data[i]=Math.round(127.5+mx*scale);data[i+1]=Math.round(127.5+my*scale);data[i+2]=Math.round(127.5+mz*scale);
   data[i+3]=Math.round(255*(1-Math.exp(-energy/cap)));
  }
 }
 if(previous){previous.texture.needsUpdate=true;return previous;}
 const texture=new T.Data3DTexture(data,w,h,d);
 texture.name='school-fluorescent-irradiance';texture.format=T.RGBAFormat;
 texture.minFilter=texture.magFilter=T.LinearFilter;texture.needsUpdate=true;
 // Texel centres correspond to measured points, including both ends of each wall.
 const step=new T.Vector3((w-1)/(w*span.x),(h-1)/(h*span.y),(d-1)/(d*span.z));
 const bias=new T.Vector3(.5/w,.5/h,.5/d).addScaledVector(min.clone().multiply(step),-1);
 return {texture,step,bias};
}

const header=`
 uniform bool schoolTubesOn,staffTubesOnly;
 uniform highp sampler3D schoolTubeField;
 uniform vec4 schoolTubeRoomA,schoolTubeRoomB,schoolClassBounds;
 uniform vec3 schoolTubeStep,schoolTubeBias;
 uniform float schoolStationOffset,schoolClassLift,schoolClassOutput;
 uniform vec3 schoolTubeHeights;
 bool inTubeRoom(vec2 p,vec4 b){return all(greaterThanEqual(p,b.xy))&&all(lessThanEqual(p,b.zw));}
`;
function bounds(target,room){
 if(room)target.set(room.minX-.045,room.minZ-.045,room.maxX+.045,room.maxZ+.045);
 else target.set(1.,1.,-1.,-1.);
}

export function createFluorescentLighting(campusRooms,assets){
 const uniforms={
  schoolTubesOn:{value:false},staffTubesOnly:{value:false},schoolTubeField:{value:null},schoolTubeRoomA:{value:new T.Vector4()},schoolTubeRoomB:{value:new T.Vector4()},
  schoolTubeStep:{value:new T.Vector3()},schoolTubeBias:{value:new T.Vector3()},schoolStationOffset:{value:0},schoolTubeHeights:{value:new T.Vector3()},
  schoolClassBounds:{value:new T.Vector4()},schoolClassLift:{value:0},schoolClassOutput:{value:1}
 };
 const mainTubes=campusRooms[2]?.lamps;
 const classTubes=mainTubes&&campusRooms[2].boardLamps?[...mainTubes,...campusRooms[2].boardLamps]:mainTubes;
 const bound=new WeakSet(),plans={campus:{rooms:[...campusRooms]},station:null};
 // The lamp volume is shared between floors. Changing layouts only
 // invalidates cells below the higher of the old and new writing surfaces.
 let deskLayout='',selected=null;
 function setClassroomDesks(seats){
  const plan=plans.campus,room=plan.rooms[2];
  if(!room)return;
  const key=seats.map(s=>[s.deskX,s.deskZ,s.yaw||0,s.deskTop,s.unit].join(',')).join('|');
  if(key===deskLayout)return;
  deskLayout=key;
  const desks=seats.map(s=>({
   x:s.deskX,z:s.deskZ,yaw:s.yaw||0,width:1.198*(s.unit??1),depth:.846*(s.unit??1),top:s.deskTop??.875
  }));
  const deskHeight=Math.max(0,...desks.map(d=>d.top));
  plan.rooms[2]={...room,deskHeight,desks};
  if(plan.field)bake(plan.rooms,plan.field,Math.max(room.deskHeight??.98,deskHeight));
 }
 function activate(day,map,classroomLift=0,suspensionDrop=0){
  const plan=map==='bus'?plans.station:plans.campus;
  uniforms.schoolTubesOn.value=Boolean(day&&plan);
  // The classroom breaker does not cut power to the staffroom. Keep
  // that circuit on its own bounds, including first load on a dark floor.
  uniforms.staffTubesOnly.value=Boolean(!day&&plan?.rooms[1]&&(map==='night'||map==='dorm'));
  if(!plan||(!day&&!uniforms.staffTubesOnly.value))return;
  // On a room change the transverse bank has to light the entire front
  // wall. Reuse the volume and shader bindings, including on the way back.
  if(plan===plans.campus&&mainTubes){
   const room=plan.rooms[2],lamps=map==='classroom'?classTubes:mainTubes;
   if(room.lamps!==lamps){
    plan.rooms[2]={...room,lamps};
    if(plan.field)bake(plan.rooms,plan.field);
   }
  }
  bounds(uniforms.schoolClassBounds.value,classroomLift!=null?plan.rooms[2]:null);
  // Move the irradiance with the suspended tubes. The ceiling still bounds
  // the room even when two floors share the same baked texture.
  uniforms.schoolClassLift.value=(classroomLift??0)-suspensionDrop;
  uniforms.schoolTubeHeights.value.z=(plan.rooms[2]?.height??0)+.035+suspensionDrop;
  uniforms.schoolClassOutput.value=map==='cleanup'?.29:map==='tiered'?.82:map==='computer'?.86:1;
  if(!plan.field){plan.field=bake(plan.rooms);assets.add(plan.field.texture);}
  // The staffroom doors sit astride the last Z plane. On dark floors
  // stop at their mid-plane so the corridor face receives no tube light.
  // Recompute on day/night swaps even when the baked volume is shared.
  const staff=plan.rooms[1];
  bounds(uniforms.schoolTubeRoomB.value,staff);
  if(uniforms.staffTubesOnly.value)uniforms.schoolTubeRoomB.value.w=staff.maxZ;
  if(plan===selected)return;
  selected=plan;
  const field=plan.field;uniforms.schoolTubeField.value=field.texture;
  uniforms.schoolTubeStep.value=field.step;uniforms.schoolTubeBias.value=field.bias;
  uniforms.schoolTubeHeights.value.x=plan.rooms[0].height+.035;
  uniforms.schoolTubeHeights.value.y=(plan.rooms[1]?.height??0)+.035;
  uniforms.schoolStationOffset.value=0;
  bounds(uniforms.schoolTubeRoomA.value,plan.rooms[0]);
 }
 function bindMaterial(m){
  // A night rig only needs the volume on maps with an independently
  // powered office. Preview rigs without a room keep their unlit shader.
  if(!m||bound.has(m)||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial)||
     (m.userData.characterNight&&!uniforms.staffTubesOnly.value)||
     (m.transparent&&m.opacity<.55))return;
  bound.add(m);
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   const installed=Boolean(shader.uniforms.schoolTubeField);
   Object.assign(shader.uniforms,uniforms);
   if(installed)return;
   // vViewPosition includes batching, instancing and skinning. Reconstructing
   // from it also works in the surveillance and handheld camera views.
   shader.fragmentShader=header+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(schoolTubesOn||staffTubesOnly){
     vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);p.x-=schoolStationOffset;
     bool inClass=inTubeRoom(p.xz,schoolClassBounds);
     bool staff=p.y<schoolTubeHeights.y&&inTubeRoom(p.xz,schoolTubeRoomB);
     bool powered=schoolTubesOn&&((inClass&&p.y<schoolTubeHeights.z+schoolClassLift)||
         (p.y<schoolTubeHeights.x&&inTubeRoom(p.xz,schoolTubeRoomA)));
     if(p.y>-.035&&(powered||staff)){
      if(inClass)p.y-=schoolClassLift;
      vec4 field=texture(schoolTubeField,p*schoolTubeStep+schoolTubeBias);
      vec3 n=normal*mat3(viewMatrix);
      float direct=max(0.,dot(n,field.rgb*2.-1.));
      vec3 lamp=vec3(.975,1.,1.)*${cap.toFixed(1)}*field.a*(.19+.91*direct);
      if(staffTubesOnly){
       // Four overhead pairs and warm plaster return. Leave contrast
       // between the shelf, desk top and sheltered floor below it.
       lamp=vec3(1.,.97,.87)*(.76+field.a*(1.25+4.1*direct));
      }else if(inClass)lamp*=schoolClassOutput;
      // Convert tube irradiance to diffuse radiance in the same units as the daylight pass.
      outgoingLight+=lamp*RECIPROCAL_PI*${m.isMeshStandardMaterial?'material.diffuseColor':'diffuseColor.rgb*.64'};
     }
    }
    #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>key+'-fluorescent378';m.needsUpdate=true;
 }
 function bind(root){root.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])bindMaterial(m);});}
 return {activate,bind,setClassroomDesks,registerStation(room){plans.station={rooms:[room]};},
  setStationOffset(x){if(selected===plans.station)uniforms.schoolStationOffset.value=x;}};
}
