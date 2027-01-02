import {circuits} from './dorm-lighting439.js?v=campus-439&rev=461';
import {DAY_SUN_SCALE} from './room-lighting58.js?v=campus-297&rev=463';
import {CLASSROOM} from './classroom-layout.js?v=campus-334&rev=465';
import {handSkinShading} from './first-person-skin112.js?v=campus-281&rev=281';
import * as T from './vendor/three.module.js';

// Keep the authored colour texture, including palm-cap vertex colours.
// Share replacements across classmates without changing source GLB materials.
const baseMaterials=new WeakMap();
const nightMaterials=new WeakMap(),windowMaterials=new WeakMap(),dayMaterials=new WeakMap();
// A character can occupy only a few shadow texels across a sleeve. Blend
// comparisons over the depth of roughly two texels, so the PCF taps do
// not pop one at a time as a curved surface turns through the light.
// Only installed on the daylight actor receiver, never the world or caster.
// Read the current map width at uniform upload. The graphics setting can
// resize it without changing floors or recompiling the material.
let actorShadow=null;
const actorDepthSpan={
 get value(){
  const camera=actorShadow?.camera,width=actorShadow?.mapSize?.x;
  if(!camera?.isOrthographicCamera||!(width>0&&camera.far>camera.near))return .0006;
  const pitch=(camera.right-camera.left)/(camera.far-camera.near);
  return T.MathUtils.clamp(2.45*pitch/width,.00005,.0016);
 }
};
const actorDepthMetres={
 get value(){
  const camera=actorShadow?.camera;
  return camera?.isOrthographicCamera&&camera.far>camera.near?camera.far-camera.near:64;
 }
};
const actorShadows=`
// A single daylight key illuminates this cast. Both Lambert lighting and
// the painted skin response use the same shadow. Do not run the filter
// twice per fragment or introduce frame history on fast-moving limbs.
#if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF_SOFT) && NUM_DIR_LIGHT_SHADOWS == 1 && NUM_SPOT_LIGHT_SHADOWS == 0 && NUM_POINT_LIGHT_SHADOWS == 0
 #define CAST_SINGLE_SUN
 uniform float actorDepthMetres;
 float castVisibility=-1.;
 vec3 castFilter;
 float castDepth(float gap){
  // Fade between a smooth, local response and actual blockers at
  // full contrast, in metres rather than shadow-buffer coordinates.
  float contact=1.-smoothstep(.044/actorDepthMetres,castFilter.x,gap);
  return mix(smoothstep(-actorDepthSpan,actorDepthSpan,-gap),castFilter.y*contact,castFilter.z);
 }
#endif
`+T.ShaderChunk.shadowmap_pars_fragment
 .replace('float getShadow(', 'float sampleSceneShadow(')
 .replace('return step( compare, depth );',`
   #ifdef CAST_SINGLE_SUN
    return castDepth(compare-depth);
   #else
    return smoothstep(-actorDepthSpan,actorDepthSpan,depth-compare);
   #endif`)
 .replace('return step( depth, compare );',`
   #ifdef CAST_SINGLE_SUN
    return castDepth(depth-compare);
   #else
    return smoothstep(-actorDepthSpan,actorDepthSpan,compare-depth);
   #endif`)+`
#ifdef USE_SHADOWMAP
 #ifdef CAST_SINGLE_SUN
 // Narrow window bars cross a walking character in less than a frame.
 // On indoor high-resolution maps spread their edge over five texels.
 // Keep the original PCF footprint on the field and on lower resolutions.
 float windowCast(sampler2D depths,vec2 size,float strength,float bias,vec4 coord){
  vec3 q=coord.xyz/coord.w;
  if(any(lessThan(q.xy,vec2(0.)))||any(greaterThan(q,vec3(1.))))return 1.;
  vec2 at=q.xy*size,origin=floor(at)+.5;
  float sum=0.,weight=0.;
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){
   vec2 p=origin+vec2(float(x),float(y));
   vec2 w=1.-smoothstep(vec2(1.50),vec2(2.50),abs(p-at));
   float tap=w.x*w.y;
   sum+=tap*texture2DCompare(depths,p/size,q.z+bias);
   weight+=tap;
  }
  return mix(1.,sum/weight,strength);
 }
 #endif
 float getShadow(sampler2D depthMap,vec2 size,float strength,float bias,float radius,vec4 coord){
  #ifdef CAST_SINGLE_SUN
   if(castVisibility<0.){
    float pitch=actorDepthSpan*actorDepthMetres;
    float coarse=smoothstep(.033,.137,pitch);
    float facing=dot(normalize(classroomNormalV),mat3(viewMatrix)*campusActorSunDir);
    castFilter=vec3((.225+.195*coarse)/actorDepthMetres,
     .19+.81*smoothstep(-.72,.45,facing),mix(.75,.982,coarse));
    castVisibility=pitch<.079?windowCast(depthMap,size,strength,bias,coord):
     sampleSceneShadow(depthMap,size,strength,bias,radius,coord);
   }
   return castVisibility;
  #else
   return sampleSceneShadow(depthMap,size,strength,bias,radius,coord);
  #endif
 }
#endif
`;
const classroomDay={value:false};
const roomLight=circuits();
export function setCharacterDormLights(mask){roomLight.set(mask);}
const daylightDirection={value:new T.Vector3(-17,6.75,2.4).normalize()};
const daySkyTint={value:new T.Color(1,1,1)},dayGroundTint={value:new T.Color(1,1,1)},daySunTint={value:new T.Color(1,1,1)};
const skyShare={value:.55};
const windowLight={
 actorClassDay:{value:false},
 actorCoachBounds:{value:new T.Vector4()},actorCoachDeck:{value:0},
 actorLegShade:{value:null},actorWindowsOn:{value:false},actorWindowMap:{value:null},actorWindowUV:{value:new T.Vector4()},
 actorRoom:{value:new T.Vector4(CLASSROOM.minX,CLASSROOM.minZ,CLASSROOM.maxX,CLASSROOM.maxZ)}
};
export function setCharacterClassroomDay(active,sun,sky,daylight=null,coach=null){
 windowLight.actorCoachDeck.value=active&&coach?coach.high:0;
 if(active&&coach){
  const {minX,minZ,maxX,maxZ}=coach.body;
  windowLight.actorCoachBounds.value.set(minX,minZ,maxX,maxZ);
 }
 classroomDay.value=Boolean(active);
 actorShadow=active?sun?.shadow:null;
 windowLight.actorWindowsOn.value=Boolean(active&&daylight);
 windowLight.actorClassDay.value=Boolean(active&&daylight?.isClassroom);
 windowLight.actorWindowMap.value=active&&daylight?daylight.map:null;
 windowLight.actorLegShade.value=active&&daylight?daylight.legShade:null;
 if(active&&daylight)windowLight.actorWindowUV.value.copy(daylight.worldToUV);
 if(active&&sun){
  daylightDirection.value.subVectors(sun.position,sun.target.position).normalize();
  daySunTint.value.setRGB(1,1,1).lerp(sun.color,.68);
  daySkyTint.value.setRGB(1,1,1);dayGroundTint.value.setRGB(1,1,1);skyShare.value=.55;
  if(sky){
   daySkyTint.value.lerp(sky.color,.52);
   dayGroundTint.value.lerp(sky.groundColor??sky.color,.60);
   skyShare.value=T.MathUtils.clamp(sky.intensity/(sun.intensity+sky.intensity),.30,.71);
  }
 }
}
function classroomShading(shader){
 shader.uniforms.classroomDay=classroomDay;shader.uniforms.daylightDirection=daylightDirection;
 shader.vertexShader='attribute float campusOcclusion; varying float cavity; varying vec3 classroomNormalV;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  #if defined(USE_SKINNING) || defined(USE_ENVMAP)
   vec3 classroomNormal=transformedNormal;
  #else
   vec3 classroomNormal=normalMatrix*normal;
  #endif
  cavity=campusOcclusion;
  classroomNormalV=normalize(classroomNormal);`);
 // Bring back narrow paint boundaries in the atlas without sharpening lighting,
 // skin gradients or distant mip levels. Only two extra samples on cloth.
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  #ifdef USE_MAP
   vec3 pigment=diffuseColor.rgb;
   float chroma=max(max(pigment.r,pigment.b),pigment.g)-min(min(pigment.r,pigment.b),pigment.g);
   if(pigment.b>pigment.r&&chroma>.065){
    vec2 texel=1./vec2(textureSize(map,0));
    vec2 delta=texel*vec2(.85,.85);
    vec3 a=texture2D(map,vMapUv-delta).rgb*diffuse;
    vec3 b=texture2D(map,vMapUv+delta).rgb*diffuse;
    float footprint=max(length(dFdx(vMapUv)/texel),length(dFdy(vMapUv)/texel));
    diffuseColor.rgb=clamp(pigment+clamp(pigment-(a+b)*.5,-.045,.045)*(1.-smoothstep(1.,3.,footprint)),0.,1.);
   }
  #endif`);
 shader.fragmentShader='varying float cavity; uniform bool classroomDay; uniform vec3 daylightDirection; varying vec3 classroomNormalV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  if(classroomDay){
   // The blue textile catches cyan window light. Preserve the paper, sclera
   // and skin hues; the broad wrap gives the chin and sleeve a shaded side.
   vec3 col=diffuseColor.rgb;
   float cloth=smoothstep(.07,.29,col.b-max(col.r,col.g))*smoothstep(.12,.46,col.b);
   diffuseColor.rgb=mix(col,vec3(col.r*.84+.009*col.b,col.g*.82+.032*col.b,col.b*.98),cloth);
  }`);
 // Apply shading after the eye, hair and shirt pigments have been restored.
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  if(classroomDay){
   // Broad window light and warm desk bounce read on curved surfaces. Neither
   // depends on camera yaw. Soft cloth catches a wider lobe than skin.
   vec3 n=normalize(classroomNormalV);
   vec3 win=mat3(viewMatrix)*daylightDirection;
   float facing=smoothstep(-.68,.91,dot(n,win));
   float top=dot(n,viewMatrix[1].xyz);
   float down=smoothstep(.04,.97,-top);
   vec3 paint=diffuseColor.rgb;
   float skin=smoothstep(.11,.30,paint.r-paint.b)*smoothstep(.035,.12,paint.g-paint.b);
   float blue=smoothstep(.07,.25,paint.b-paint.r)*smoothstep(.08,.40,paint.b);
   vec3 sky=mix(vec3(.57,.615,.69),vec3(1.16,1.12,1.065),facing);
   sky+=down*vec3(.052,.036,.022);
   sky+=skin*(1.-facing)*vec3(.12,.040,.005);
   float textile=pow(max(dot(n,win),0.),4.)*blue;
   #ifndef CAMPUS_SCENE_DAYLIGHT
    #ifdef CAMPUS_PALM
     sky=mix(vec3(1.04,1.03,1.02),sky,.52);
    #endif
    outgoingLight=outgoingLight*sky+textile*vec3(.012,.018,.024);
   #endif
  }
  #ifndef CAMPUS_NIGHT
   outgoingLight*=mix(vec3(1.),vec3(.46,.395,.375),smoothstep(.025,.76,cavity));
  #endif
  #include <opaque_fragment>`);
 roomLight.illuminate(shader,{nightOnly:true});
}
function baseColorMaterial(source){
 if(source.userData.characterBaseColor)return source;
 let material=baseMaterials.get(source);
 if(!material){
  if(source.map&&source.map.anisotropy<4){source.map.anisotropy=4;source.map.needsUpdate=true;}
  material=new T.MeshBasicMaterial({
   map:source.map||null,alphaMap:source.alphaMap||null,
   color:source.color||0xffffff,vertexColors:!!source.vertexColors,
   side:source.side,transparent:source.transparent,opacity:source.opacity,
   alphaTest:source.alphaTest,alphaHash:source.alphaHash,
   depthWrite:source.depthWrite,depthTest:source.depthTest,
   blending:source.blending,premultipliedAlpha:source.premultipliedAlpha,
   polygonOffset:source.polygonOffset,polygonOffsetFactor:source.polygonOffsetFactor,
   polygonOffsetUnits:source.polygonOffsetUnits,
   toneMapped:false,fog:false
  });
  material.name=source.name;material.defaultAttributeValues={campusOcclusion:[0]};
  material.onBeforeCompile=source.userData.handSkin?shader=>{classroomShading(shader);handSkinShading(shader,source.userData.teacherSkin);}:classroomShading;
  material.customProgramCacheKey=()=>source.userData.teacherSkin?'campus-teacher-skin281':source.userData.handSkin?'campus-bare-skin112':'campus-character-window-cloth109';
  material.userData={...source.userData,characterBaseColor:true};
  baseMaterials.set(source,material);
 }
 return material;
}

// Apply only to a character's model, before attaching held objects.
// Daytime keeps authored colours; the power-cut variant enables diffuse light.
export function useCharacterBaseColor(model){
 model.traverse(mesh=>{
  if(!mesh.isMesh)return;
  mesh.material=Array.isArray(mesh.material)?mesh.material.map(baseColorMaterial):baseColorMaterial(mesh.material);
  mesh.receiveShadow=false;
  mesh.userData.characterSurface=true;
 });
 return model;
}

// The authored daytime colour remains untouched. In the power-cut classroom
// use real diffuse lighting, so white eyes, clothes and hands cannot glow in
// darkness. Cache both states; switching floors does not recreate textures.
export function setCharacterNight(model,night=false,windowShadows=false){
 function select(source){
  const day=dayMaterials.get(source)||source;
  if(!night&&!windowShadows)return day;
  const cache=night?nightMaterials:windowMaterials;
  let lit=cache.get(day);
  if(!lit){
   lit=new T.MeshLambertMaterial();
   for(const key of ['map','alphaMap','vertexColors','side','shadowSide','transparent','opacity','alphaTest','alphaHash','depthWrite','depthTest','blending','premultipliedAlpha','polygonOffset','polygonOffsetFactor','polygonOffsetUnits'])lit[key]=day[key];
   lit.color.copy(day.color);lit.emissive.set(0);lit.toneMapped=true;lit.fog=true;
   lit.name=day.name+(night?'-night':'-window');lit.userData={...day.userData,characterNight:night};
   lit.defaultAttributeValues={campusOcclusion:[0]};
   lit.onBeforeCompile=day.onBeforeCompile;lit.customProgramCacheKey=day.customProgramCacheKey;
   if(night)lit.defines={...lit.defines,CAMPUS_NIGHT:1};
   if(!night){
    lit.defines={...lit.defines,CAMPUS_DAY_LIGHT:1};
    if(day.userData.sceneDaylight)lit.defines.CAMPUS_SCENE_DAYLIGHT=1;
    if(day.defines?.CAMPUS_PALM)lit.defines.CAMPUS_PALM=1;
    // The direct-to-canvas path uses the same display transform as the compositor.
    lit.fog=false;
    lit.onBeforeCompile=function(shader,renderer){
     day.onBeforeCompile.call(this,shader,renderer);
     shader.uniforms.daySkyTint=daySkyTint;shader.uniforms.dayGroundTint=dayGroundTint;shader.uniforms.daySunTint=daySunTint;shader.uniforms.skyShare=skyShare;
     shader.uniforms.campusActorSunDir=daylightDirection;
     shader.uniforms.actorDepthSpan=actorDepthSpan;
     if(day.userData.smoothCastShadow){
      shader.uniforms.actorDepthMetres=actorDepthMetres;
     }
     const shadows=day.userData.smoothCastShadow?actorShadows:'#include <shadowmap_pars_fragment>';
     Object.assign(shader.uniforms,windowLight);
     shader.fragmentShader=(day.userData.smoothCastShadow?'#define CAMPUS_CAST_LIGHT 1\n':'')+`uniform float actorDepthSpan;
      uniform vec3 daySkyTint,dayGroundTint,daySunTint,campusActorSunDir;
      uniform float skyShare;
      uniform bool actorWindowsOn,actorClassDay;
      uniform sampler2D actorWindowMap,actorLegShade;
      uniform vec4 actorWindowUV,actorRoom,actorCoachBounds;
      uniform float actorCoachDeck;
      vec3 localWindowFill;
      // Local floor return from the same filtered window/fixture field
      // as the room. Zero on other floors and outside the classroom.
      float classroomReturn=0.;
      float classroomShade=0.;
      vec3 actorWindowBounce(vec3 p,vec3 viewNormal){
       // Reflected daylight from the coach windows. Use the same world
       // height for moving riders, eye shells and their uniforms. The ramp
       // through an open stairwell must not switch colour at its midpoint.
       if(actorCoachDeck>0.&&all(greaterThanEqual(p.xz,actorCoachBounds.xy))&&all(lessThanEqual(p.xz,actorCoachBounds.zw))){
        float side=abs(p.z-.5*(actorCoachBounds.y+actorCoachBounds.w));
        float sill=smoothstep(actorCoachDeck-2.36,actorCoachDeck-1.12,p.y);
        float sky=smoothstep(actorCoachDeck-.64,actorCoachDeck+.48,p.y);
        vec3 cabin=mix(vec3(.94,.93,.98),vec3(1.32,1.29,1.19),sill);
        cabin+=sill*smoothstep(.3,2.22,side)*vec3(.035,.092,.15);
        vec3 coach=mix(cabin,vec3(1.08,1.12,1.10),sky);
        #ifdef CAMPUS_CAST_LIGHT
         vec2 edge=min(p.xz-actorCoachBounds.xy,actorCoachBounds.zw-p.xz);
         coach=mix(vec3(1.),coach,smoothstep(0.,.27,min(edge.x,edge.y)));
        #endif
        return coach;
       }
       if(!actorWindowsOn||any(lessThan(p.xz,actorRoom.xy))||any(greaterThan(p.xz,actorRoom.zw)))return vec3(1.);
       vec3 field=texture2D(actorWindowMap,p.xz*actorWindowUV.xy+actorWindowUV.zw).rgb;
       float light=mix(field.r,field.g,smoothstep(.4,2.25,p.y));
       vec3 bounced=mix(vec3(.88,.91,.96),vec3(1.14,1.13,1.08),smoothstep(.09,.78,light));
       #ifdef CAMPUS_CAST_LIGHT
        vec2 edge=min(p.xz-actorRoom.xy,actorRoom.zw-p.xz);
        float inside=smoothstep(0.,.32,min(edge.x,edge.y));
        if(actorClassDay){
         // The two heights describe the view of the sky above/below
         // a desk. The third channel is the footprint of the real lamps.
         float sky=smoothstep(.175,.88,light);
         float lamp=field.b*smoothstep(.12,1.95,p.y);
         // More sky is visible by the west windows, but only the
         // outward side faces the glass. Express the room axis in
         // view space so turning the camera cannot turn the light.
         float pane=smoothstep(.44,.89,field.g);
         float away=smoothstep(-.24,.82,dot(viewNormal,viewMatrix[0].xyz));
         float openSky=1.-.39*pane*away;
         // A pupil at an end wall loses part of the sky hemisphere.
         // By the windows the fabric facing into the room is in its
         // own shade. Both terms go to zero across the sill/door.
         float endWall=1.-smoothstep(.59,2.19,edge.y);
         float backlit=smoothstep(.433,.627,field.g)*(.225+.775*away);
         // The opposite wall screens the cool sky. Ceiling fixtures
         // and the borrowed light through the inner windows remain.
         float hall=(1.-smoothstep(.54,3.64,actorRoom.z-p.x))*(1.-.67*lamp);
         classroomShade=inside*max(max(.684*endWall,backlit),.34*hall)*(1.-.14*lamp);
         classroomReturn=inside*(.14+.65*field.r*openSky+.21*lamp)*(1.-.23*classroomShade);
         bounced=mix(vec3(.79,.79,.842),vec3(1.18,1.23,1.24),sky)*openSky
           +lamp*vec3(.119,.113,.099);
         bounced*=1.-.23*classroomShade;
         bounced*=mix(vec3(1.),vec3(.927,.90,.862),hall);
        }
       #endif
       if(p.y<2.17){
        vec2 relief=texture2D(actorLegShade,(p.xz-actorRoom.xy)/(actorRoom.zw-actorRoom.xy)).rg;
        float below=1.-smoothstep(.43,.89,p.y-relief.g*(255./160.));
        bounced*=1.-.52*smoothstep(.035,.59,relief.r)*below;
       }
       #ifdef CAMPUS_CAST_LIGHT
        bounced=mix(vec3(1.),bounced,inside);
       #endif
       return bounced;
      }
      vec3 campusHemisphereTint(float upward){
       return mix(dayGroundTint,daySkyTint,upward)*localWindowFill;
      }
     `+shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',shadows+'\n#include <shadowmask_pars_fragment>')
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',`float sunVisibility=getShadowMask();
       localWindowFill=actorWindowBounce(cameraPosition-vViewPosition*mat3(viewMatrix),normal);
       vec3 skyLight=(.27+.69*skyShare)*vec3(.98,1.,1.07)*daySkyTint*localWindowFill;
       float fromWindow=smoothstep(-.38,.86,dot(normal,mat3(viewMatrix)*campusActorSunDir));
       vec3 directLightOnCloth=(1.-skyShare)*vec3(1.50,1.44,1.34)*daySunTint*sunVisibility*(.27+.73*fromWindow);
       #ifdef CAMPUS_SCENE_DAYLIGHT
        // Use the map's actual diffuse illumination once. The previous
        // normalised light followed by another facing multiplier dulled white
        // uniforms independently of the room and left eyes much brighter.
        vec3 outgoingLight=reflectedLight.directDiffuse+totalEmissiveRadiance;
        float up=dot(normal,viewMatrix[1].xyz);
        float wrap=smoothstep(-.65,.80,dot(normal,mat3(viewMatrix)*campusActorSunDir)+.25*up);
        vec3 bounce=mix(vec3(.92,.955,1.02),vec3(1.10,1.084,1.038),wrap);
        // Diffuse cloth scatters light back around the cylinder of a
        // sleeve, even on the side turned away from the sun.
        float clothBlue=smoothstep(.23,.59,diffuseColor.b-diffuseColor.r);
        bounce+=vec3(.22,.17,.13)*clothBlue*(1.-.67*wrap);
        outgoingLight+=reflectedLight.indirectDiffuse*localWindowFill*bounce;
        // A soft return from the window and overhead fixtures on curved
        // surfaces. Keep the light in world space as the camera turns.
        float roll=smoothstep(-.48,1.,up+.47*wrap);
        // Preserve white shoulder panels. Dark materials receive the broad
        // reflection of the sky even when another student blocks the sun.
        float white=smoothstep(.31,.78,min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b));
        float skyReturn=mix(.023,.061,roll)*(1.-.84*white);
        #ifdef CAMPUS_DARK_HAIR
         // Narrow the broad sky reflection while preserving lit tips.
         if(CAMPUS_DARK_HAIR)skyReturn*=mix(.16,.42,roll*roll);
        #endif
        if(actorCoachDeck>0.){
         // A shaded passenger catches cool side light, while the same
         // traveller on the open deck receives more of the sky.
         float deckHeight=cameraPosition.y-dot(vViewPosition,viewMatrix[1].xyz);
         skyReturn*=mix(.36,.78,smoothstep(actorCoachDeck-.52,actorCoachDeck+.74,deckHeight));
        }
        vec3 reflectedSky=mix(vec3(.90,.81,.72),vec3(1.,.98,.94),wrap);
        outgoingLight+=reflectedSky*skyReturn*localWindowFill;
       #else
        vec3 outgoingLight=diffuseColor.rgb*(skyLight+${DAY_SUN_SCALE.toFixed(2)}*directLightOnCloth);
       #endif`);
    };
    lit.customProgramCacheKey=()=>day.customProgramCacheKey()+'-map-day327-'+Boolean(day.userData.sceneDaylight)+(day.userData.smoothCastShadow?'-cast410':'');
   }
   cache.set(day,lit);dayMaterials.set(lit,day);
   day.addEventListener('dispose',()=>{lit.dispose();cache.delete(day);dayMaterials.delete(lit);});
  }
  return lit;
 }
 model.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.userData.characterSurface)return;
  mesh.material=Array.isArray(mesh.material)?mesh.material.map(select):select(mesh.material);
  mesh.receiveShadow=Boolean(night||windowShadows);
 });
}
