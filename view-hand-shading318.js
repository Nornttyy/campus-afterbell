import {Vector3} from './vendor/three.module.js';

// Each finger casts a soft local shadow on the skin facing it. Use centres
// fitted to the actual skin rather than joint origins (some lie in the palm).
// Work in the mesh frame so a saved scale or camera zoom cannot change the gap.
const fingers=['Index','Middle','Pinky','Thumb'];
const fitCache=new WeakMap();
function fitPads(mesh){
 const {geometry,skeleton,bindMatrix}=mesh;
 if(fitCache.has(geometry))return fitCache.get(geometry);
 const {position,skinIndex,skinWeight}=geometry.attributes;
 const pads=fingers.flatMap(name=>[1,2,3].map(n=>{
  const index=skeleton.bones.findIndex(b=>b.name.endsWith('Hand'+name+n));
  const center=new Vector3(),v=new Vector3();
  let weight=0;
  for(let i=0;i<position.count;i++)for(let k=0;k<4;k++){
   if(skinIndex.getComponent(i,k)!==index)continue;
   const w=skinWeight.getComponent(i,k);
   if(w<=.30)continue;
   center.addScaledVector(v.fromBufferAttribute(position,i),w);
   weight+=w;
  }
  if(!weight)throw Error('Missing view hand skin for '+name+n);
  center.divideScalar(weight).applyMatrix4(bindMatrix).applyMatrix4(skeleton.boneInverses[index]);
  return {center,index};
 }));
 fitCache.set(geometry,pads);
 return pads;
}

const varyings=`
 varying vec3 viewSkinPosition,viewSkinNormal,handRegion;
 varying vec4 ownDigit;
`;
const shadows=varyings+`
 uniform vec3 viewPads[12];
 // Occlusion falls with the angle and apparent size of the nearer segment.
 vec3 toLink(vec3 p,vec3 a,vec3 b){
  vec3 d=b-a;
  return a+d*clamp(dot(p-a,d)/max(dot(d,d),1.e-8),0.,1.)-p;
 }
 float fingerShade(vec3 p,vec3 n,vec3 a,vec3 b,vec3 c,float r){
  vec3 u=toLink(p,a,b),v=toLink(p,b,c);
  vec3 dir=dot(u,u)<dot(v,v)?u:v;
  float inv=inversesqrt(max(1.e-8,dot(dir,dir)));
  float facing=smoothstep(-.20,.85,dot(n,dir)*inv);
  float extent=min(1.,r*inv);
  return facing*extent*extent;
 }
`;

export function useViewHandShadows(mesh,teacher){
 const pads=fitPads(mesh);
 const centers=pads.map(()=>new Vector3());
 // This runs after the temporary desk/pen alignment, for visible hands only.
 mesh.onBeforeRender=()=>{
  for(let i=0;i<pads.length;i++){
   const {center,index}=pads[i];
   centers[i].copy(center).applyMatrix4(mesh.skeleton.bones[index].matrixWorld).applyMatrix4(mesh.bindMatrixInverse);
  }
 };
 // Keep uniforms local to each posed hand, even if a second rig was cloned.
 const source=mesh.material,material=source.clone();
 material.userData.sceneDaylight=true;
 material.defaultAttributeValues=source.defaultAttributeValues;
 material.customProgramCacheKey=()=>source.customProgramCacheKey()+'-hand318-'+teacher;
 material.onBeforeCompile=function(shader,renderer){
  source.onBeforeCompile.call(this,shader,renderer);
  shader.uniforms.viewPads={value:centers};
  shader.vertexShader=varyings+shader.vertexShader.replace('#include <skinning_vertex>',`
   #include <skinning_vertex>
   viewSkinPosition=transformed;
   viewSkinNormal=objectNormal;
   // The pads move. Use the rest coordinates only to distinguish the
   // wrist, back of hand and digit surfaces that receive their shadows.
   float digits=max(smoothstep(.025,.073,position.y),smoothstep(.071,.102,abs(position.x)));
   float wrist=smoothstep(-.072,-.046,position.y)*(1.-smoothstep(-.046,.004,position.y));
   handRegion=vec3(digits,wrist,smoothstep(-.012,.034,position.z));
   // Skin indices in the 317 rigs. Keep a curling finger from casting
   // an isolated dark patch on the skin covering its own joint.
   ownDigit=vec4(0.);
   for(int k=0;k<4;k++){
    vec4 distanceToJoint=abs(vec4(skinIndex[k])-vec4(3.,6.,9.,15.));
    ownDigit+=skinWeight[k]*(1.-step(vec4(1.5),distanceToJoint));
   }
  `);
  shader.fragmentShader=shadows+shader.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    // Retain a little local pigment, not a fixed shadow on every edge.
    #ifndef CAMPUS_NIGHT
     diffuseColor.rgb=mix(${teacher?'vec3(.958,.773,.421)':'vec3(.858,.477,.37)'},diffuseColor.rgb,.51);
     // The original palette already included a daylight lift. Leave room
     // for real sun and overhead lamps without clipping the knuckles.
     #ifdef CAMPUS_SCENE_DAYLIGHT
      diffuseColor.rgb*=${teacher?'.66':'.75'};
     #endif
    #endif
    // Apply local contact to the skin before the light passes so that
    // tube fill and window bounce respect the same gaps as direct sun.
    vec3 nHand=normalize(viewSkinNormal);
    float shade=0.;
    for(int k=0;k<4;k++){
     int i=k*3;
     float r=k==3 ? .024 : .022;
     float shadow=fingerShade(viewSkinPosition,nHand,viewPads[i],viewPads[i+1],viewPads[i+2],r);
     shade=max(shade,shadow*(1.-ownDigit[k]));
    }
    float receive=handRegion.x*(1.-.55*handRegion.z);
    float fold=smoothstep(.008,${teacher?'.36':'.74'},shade);
    vec3 contact=mix(vec3(1.),${teacher?'vec3(.51,.34,.22)':'vec3(.197,.088,.072)'},fold*receive);
    #ifdef CAMPUS_NIGHT
     diffuseColor.rgb*=mix(vec3(1.),contact,.36);
    #else
     vec3 heel=vec3(1.)-handRegion.y*vec3(.044,.096,.102);
     diffuseColor.rgb*=contact*heel;
    #endif
   `);
 };
 mesh.material=material;
}
