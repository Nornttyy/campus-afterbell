import * as T from './vendor/three.module.js';

// Linear HDR until the final pass. The low preset sometimes draws straight
// to the screen, and first-person hands have their own direct pass. Three
// defines TONE_MAPPING only on those final draws, never on the scene target.
export function createDayPicture(){
 const controls={value:new T.Vector2(1,1)},bound=new WeakSet();
 let brightness=1,saturation=1,shadow=1,night=false;
 function sync(){controls.value.set(night?1:brightness,night?1:saturation);}
 function bindMaterial(m,resolve=false){
  if(!m?.toneMapped||!m.colorWrite||m.userData.fixedAlcove||bound.has(m))return;
  bound.add(m);
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   if(shader.uniforms.dayControls415||!shader.fragmentShader.includes('#include <tonemapping_fragment>'))return;
   shader.uniforms.dayControls415=controls;
   shader.fragmentShader='uniform vec2 dayControls415;\n'+shader.fragmentShader
    .replace('#include <tonemapping_fragment>',`
     #ifdef TONE_MAPPING
      vec2 picture415=${resolve?'fixedAlcove ? vec2(1.) : ':''}dayControls415;
      gl_FragColor.rgb*=picture415.x;
     #endif
     #include <tonemapping_fragment>`)
    .replace('#include <colorspace_fragment>',`#include <colorspace_fragment>
     #ifdef TONE_MAPPING
      if(picture415.y!=1.){
       vec3 rgb415=clamp(gl_FragColor.rgb,0.,1.);
       float luma415=dot(rgb415,vec3(.213,.715,.072));
       gl_FragColor.rgb=mix(vec3(luma415),rgb415,picture415.y);
      }
     #endif`);
  };
  m.customProgramCacheKey=()=>key+(resolve?'-resolve415':'-day-picture415');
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
  set(light,shade,colour=1){brightness=light;shadow=shade;saturation=colour;sync();},
  setNight(value){night=value;sync();},
  get shadowStrength(){return night?1:shadow;}
 };
}

// The existing scene target uses alpha below .94 for frosted glass and
// .96 for faces. This unused RGBA8 value marks opaque recess materials.
// No screen-space rectangle, extra texture or second scene render.
export const ALCOVE_ALPHA=242/255;

// Reuse the real shadow map, spotlights, surface normals and skylight
// direction. Only the three light parameters changed by the shadow slider
// come from the floor's original lighting here. The sun is the first
// (and only shadow-casting) directional light in the classroom.
const alcoveLights=T.ShaderChunk.lights_fragment_begin
 .replace('directionalLight = directionalLights[ i ];',`$&
  #if UNROLLED_LOOP_INDEX == 0
   directionalLight.color=alcoveSun;
  #endif`)
 .replace('directionalLightShadow = directionalLightShadows[ i ];',`$&
  #if UNROLLED_LOOP_INDEX == 0
   directionalLightShadow.shadowIntensity=alcoveShadow;
  #endif`)
 .replace('hemisphereLights[ i ], geometryNormal',
          'HemisphereLight(hemisphereLights[ i ].direction,alcoveSky,alcoveGround), geometryNormal');

export function createAlcoveLight(materials){
 const uniforms={alcoveSun:{value:new T.Color()},alcoveSky:{value:new T.Color()},
  alcoveGround:{value:new T.Color()},alcoveShadow:{value:1}};
 for(const m of materials){
  m.userData.fixedAlcove=true;
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   Object.assign(shader.uniforms,uniforms);
   shader.fragmentShader='uniform vec3 alcoveSun,alcoveSky,alcoveGround;\nuniform float alcoveShadow;\n'+shader.fragmentShader
    .replace('#include <lights_fragment_begin>',alcoveLights)
    .replace('#include <opaque_fragment>',`#include <opaque_fragment>
     #ifndef TONE_MAPPING
      gl_FragColor.a=${ALCOVE_ALPHA.toFixed(7)};
     #endif`);
  };
  m.customProgramCacheKey=()=>key+'-fixed-alcove415';
 }
 return function setAlcoveLight(sun,sky){
  uniforms.alcoveSun.value.copy(sun.color).multiplyScalar(sun.intensity);
  uniforms.alcoveShadow.value=sun.shadow.intensity;
  uniforms.alcoveSky.value.copy(sky.color).multiplyScalar(sky.intensity);
  uniforms.alcoveGround.value.copy(sky.groundColor).multiplyScalar(sky.intensity);
 };
}
