import * as T from './vendor/three.module.js';

// Linear HDR until the final pass. The low preset sometimes draws straight
// to the screen, and first-person hands have their own direct pass. Three
// defines TONE_MAPPING only on those final draws, never on the scene target.
export function createDayPicture(){
 const controls={value:new T.Vector2(1,1)},shade={value:1},bound=new WeakSet();
 let brightness=1,saturation=1,shadow=1,night=false;
 function sync(){
  controls.value.set(night?1:brightness,night?1:saturation);
  shade.value=night?1:shadow;
 }
 function bindMaterial(m,resolve=false){
  if(!m?.toneMapped||!m.colorWrite||m.userData.fixedAlcove||bound.has(m))return;
  bound.add(m);
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   if(shader.uniforms.dayControls415||!shader.fragmentShader.includes('#include <tonemapping_fragment>'))return;
   shader.uniforms.dayControls415=controls;
   shader.uniforms.dayShade416=shade;
   // On direct draws fog is applied after the colour transform. Sample
   // the same *visible* tones there as in the resolved HDR scene.
   const last=shader.fragmentShader.includes('#include <fog_fragment>')?'#include <fog_fragment>':'#include <colorspace_fragment>';
   shader.fragmentShader='uniform vec2 dayControls415;\nuniform float dayShade416;\n'+shader.fragmentShader.replace(last,`$&
    #ifdef TONE_MAPPING
     if(${resolve?'!fixedAlcove && ':''}(dayControls415.x!=1.||dayControls415.y!=1.||dayShade416!=1.)){
      vec3 rgb416=clamp(gl_FragColor.rgb,0.,1.);
      float y416=dot(rgb416,vec3(.2126,.7152,.0722));
      // Use the unedited display value, including the original shadows.
      // Protect the shaded stone measured below desks (~157/255) with
      // headroom for texture. Both curves have unit slope at the join.
      const float toe416=.675;
      if(y416>toe416){
       float t416=(y416-toe416)/(1.-toe416);
       // The squared bell moves the soft shadows and leaves white fixed.
       float bell416=t416*(1.-t416);
       float penumbra416=t416+3.2*(1.-dayShade416)*bell416*bell416;
       float lift416=max(dayControls415.x-1.,0.)*6.;
       float dim416=max(1.-dayControls415.x,0.)*2.4;
       float lit416=penumbra416*(1.+lift416*penumbra416)/(1.+penumbra416*(dim416+lift416*penumbra416));
       float saturation416=mix(1.,dayControls415.y,smoothstep(0.,.60,t416));
       gl_FragColor.rgb=mix(vec3(y416),rgb416,saturation416)*(mix(toe416,1.,lit416)/y416);
      }
     }
    #endif`);
  };
  m.customProgramCacheKey=()=>key+(resolve?'-resolve416':'-day-picture416');
  m.needsUpdate=true;
 }
 function bind(root){
  root.traverse(o=>{
   if(Array.isArray(o.material)){for(const m of o.material)bindMaterial(m);}
   else bindMaterial(o.material);
  });
 }
 return {
  bind,bindMaterial,
  set(light,strength,colour=1){brightness=light;shadow=strength;saturation=colour;sync();},
  setNight(value){night=value;sync();},
  get shadowStrength(){return shade.value;}
 };
}

// The existing scene target uses alpha below .94 for frosted glass and
// .96 for faces. This unused RGBA8 value marks opaque recess materials.
// No screen-space rectangle, extra texture or second scene render.
export const ALCOVE_ALPHA=242/255;

// Reuse the real shadow map, spotlights, surface normals and skylight
// direction. The entire lift recess, including bright trim, uses the
// original lighting independent of its luminance. The sun is the first
// (and only shadow-casting) directional light in the classroom.
const alcoveLights=T.ShaderChunk.lights_fragment_begin
 .replace('directionalLight = directionalLights[ i ];',`$&
  #if UNROLLED_LOOP_INDEX == 0
   directionalLight.color=alcoveSun;
  #endif
  if(!alcoveDay)directionalLight.color*=.56;`)
 .replace('directionalLightShadow = directionalLightShadows[ i ];',`$&
  #if UNROLLED_LOOP_INDEX == 0
   directionalLightShadow.shadowIntensity=alcoveShadow;
  #endif`)
 .replace('hemisphereLights[ i ], geometryNormal',
          'HemisphereLight(hemisphereLights[ i ].direction,alcoveSky,alcoveGround), geometryNormal');

export function createAlcoveLight(materials,entry,storage,backX){
 // In the unlit recess the only daytime bounce is through its open
 // side. Use actual surface depth, even on instanced trim and the whiteboard.
 const uniforms={alcoveDay:{value:true},
  alcoveOpening:{value:new T.Vector4(entry.wallX,entry.minZ,entry.maxZ,entry.height)},
  alcoveStand:{value:new T.Vector3(storage.x,storage.z,backX)},
  alcoveForward:{value:new T.Vector2(Math.sin(storage.yaw),Math.cos(storage.yaw))},
  alcoveCasters:{value:new T.Vector2(storage.roller,storage.post)},
  alcoveSun:{value:new T.Color()},alcoveSky:{value:new T.Color()},
  alcoveGround:{value:new T.Color()},alcoveShadow:{value:1}};
 for(const m of materials){
  m.userData.fixedAlcove=true;
  // The exterior sky haze must not fill this enclosed space with distance.
  m.fog=false;
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   Object.assign(shader.uniforms,uniforms);
   shader.fragmentShader='uniform bool alcoveDay;\nuniform vec4 alcoveOpening;\nuniform vec3 alcoveStand;\nuniform vec2 alcoveCasters,alcoveForward;\nuniform vec3 alcoveSun,alcoveSky,alcoveGround;\nuniform float alcoveShadow;\n'+shader.fragmentShader
    .replace('#include <lights_fragment_begin>',alcoveLights)
    .replace('#include <opaque_fragment>',`#include <opaque_fragment>
     vec3 bayP=cameraPosition-vViewPosition*mat3(viewMatrix);
     if(bayP.y<.29){
      // The four wheels touch the floor independently. Keep the opening
      // below the tray clear, with softer occlusion directly below the feet.
      vec2 offsetBay=bayP.xz-alcoveStand.xy;
      vec2 feetBay=abs(vec2(dot(offsetBay,alcoveForward),dot(offsetBay,vec2(alcoveForward.y,-alcoveForward.x))));
      vec2 gapBay=abs(feetBay-alcoveCasters);
      float wheelBay=1.-smoothstep(.02,.115,length(vec3(gapBay,bayP.y)));
      float footBay=1.-smoothstep(.02,.29,length(vec3(max(0.,feetBay.x-alcoveCasters.x),gapBay.y,bayP.y)));
      gl_FragColor.rgb*=1.-.24*footBay-.42*wheelBay;
     }
     if(alcoveDay){
      float depthBay=max(0.,alcoveOpening.x-bayP.x);
      // The ceiling cuts off almost all sky return after the first metre.
      // Roll off steadily so looking in from the side never reveals a plane.
      float d2=depthBay*depthBay;
      float bounceBay=.017+.983/(1.+3.40*d2*(1.+.10*d2));
      float jambBay=min(bayP.z-alcoveOpening.y,alcoveOpening.z-bayP.z);
      float endBay=min(bayP.y,alcoveOpening.w-bayP.y);
      float backBay=bayP.x-alcoveStand.z;
      // Distance to the second nearest surface, so only a junction
      // receives the corner shade. A single flat wall stays continuous.
      float seamBay=min(max(jambBay,endBay),max(backBay,min(jambBay,endBay)));
      float jointBay=1.-smoothstep(.02,.43,seamBay);
      float veilBay=smoothstep(0.,1.6,depthBay);
      vec3 greyBay=vec3(dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722)));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,greyBay,.80*veilBay);
      float radianceBay=max(max(gl_FragColor.r,gl_FragColor.g),gl_FragColor.b);
      gl_FragColor.rgb*=bounceBay*(1.-veilBay*.34*jointBay)/
       (1.+veilBay*1.04*max(0.,radianceBay-.26));
     }
     #ifndef TONE_MAPPING
      gl_FragColor.a=${ALCOVE_ALPHA.toFixed(7)};
     #endif`);
  };
  m.customProgramCacheKey=()=>key+'-fixed-alcove417';
 }
 return function setAlcoveLight(sun,sky,night=false){
  uniforms.alcoveDay.value=!night;
  uniforms.alcoveSun.value.copy(sun.color).multiplyScalar(sun.intensity);
  uniforms.alcoveShadow.value=sun.shadow.intensity;
  // Reduce the indirect moonlight only. A torch still lights the board.
  const indirect=sky.intensity*(night?.56:1);
  uniforms.alcoveSky.value.copy(sky.color).multiplyScalar(indirect);
  uniforms.alcoveGround.value.copy(sky.groundColor).multiplyScalar(indirect);
 };
}
