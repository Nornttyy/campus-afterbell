import {Matrix4,Vector3,Vector4} from './vendor/three.module.js';

// Each finger casts a soft local shadow on the skin facing it. Use centres
// fitted to the actual skin rather than joint origins (some lie in the palm).
// Work in the mesh frame so a saved scale or camera zoom cannot change the gap.
const fingers=['Index','Middle','Pinky','Thumb'];
const fitCache=new WeakMap();
function fitPads(mesh,delta){
 const {geometry,skeleton,bindMatrix}=mesh;
 const key=delta||geometry;
 if(fitCache.has(key))return fitCache.get(key);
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
   if(delta)center.addScaledVector(v.fromBufferAttribute(delta,i),w);
   weight+=w;
  }
  if(!weight)throw Error('Missing view hand skin for '+name+n);
  center.divideScalar(weight).applyMatrix4(bindMatrix).applyMatrix4(skeleton.boneInverses[index]);
  return {center,index};
 }));
 fitCache.set(key,pads);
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

// Half extents in the unscaled prop mesh. Cylinders use an XZ radius.
// Slender or asymmetric tools receive the finger shadows alone, so empty
// space between the handles cannot darken the hand.
const gripBounds={
 smoke:[.043,.079,.043,1],flash:[.045,.085,.045,1],drink:[.033,.053,.033,1],
 burger:[.059,.034,.059,1],lunch:[.106,.025,.076,0],ink:[.037,.046,.037,1],
 chips:[.059,.079,.026,0],noodles:[.058,.078,.016,0],snack:[.06,.10,.01,0],
 gum:[.061,.024,.008,0],phone:[.054,.101,.009,0],plunger:[.018,.32,.018,1],
 drone:[.035,.061,.019,0],fakeBell:[.072,.08,.009,0],blowpipe:[.016,.144,.016,1],
 coconutPowder:[.046,.051,.046,1],dragonFruit:[.047,.055,.047,1],
 invisibility:[.035,.075,.035,1],shrink:[.035,.075,.035,1],
 steamedBun:[.057,.034,.057,1],cakeSlice:[.042,.038,.048,0],
 friedChicken:[.061,.043,.061,1],fries:[.063,.066,.029,0],
 tongs:null,drumstick:null,banana:null,bananaPeel:null
};
export function useViewHandShadows(mesh,teacher){
 const rest=fitPads(mesh);
 const wrap=mesh.morphTargetDictionary?.TorchWrap;
 const closed=wrap==null?null:fitPads(mesh,mesh.geometry.morphAttributes.position[wrap]);
 const centers=rest.map(()=>new Vector3());
 const gripShape=new Vector4(0,0,0,0),toGrip=new Matrix4();
 const contacts=[];
 // This runs after the temporary desk/pen alignment, for visible hands only.
 mesh.onBeforeRender=()=>{
  const pads=closed&&mesh.morphTargetInfluences[wrap]===1?closed:rest;
  for(let i=0;i<pads.length;i++){
   const {center,index}=pads[i];
   centers[i].copy(center).applyMatrix4(mesh.skeleton.bones[index].matrixWorld).applyMatrix4(mesh.bindMatrixInverse);
  }
  gripShape.set(0,0,0,0);
  for(const {prop,shape} of contacts){
   if(!prop.visible||!prop.parent)continue;
   gripShape.copy(shape);
   toGrip.copy(prop.matrixWorld).invert().multiply(mesh.matrixWorld);
   break;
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
  shader.uniforms.gripShape={value:gripShape};
  shader.uniforms.toGrip={value:toGrip};
  shader.vertexShader=varyings+`
   uniform mat4 toGrip;
   uniform vec4 gripShape;
   varying float gripContact;
  `+shader.vertexShader.replace('#include <skinning_vertex>',`
   #include <skinning_vertex>
   viewSkinPosition=transformed;
   viewSkinNormal=objectNormal;
   gripContact=0.;
   if(gripShape.x>0.){
    vec3 p=abs((toGrip*vec4(transformed,1.)).xyz);
    vec3 gap=p-gripShape.xyz;
    if(gripShape.w>0.)gap.xz=vec2(length(p.xz)-gripShape.x,0.);
    gripContact=1.-smoothstep(.0,.024,length(max(gap,vec3(0.))));
   }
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
  shader.fragmentShader=shadows+'varying float gripContact;\n'+shader.fragmentShader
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
    contact*=1.-gripContact*vec3(.48,.59,.62);
    #ifdef CAMPUS_NIGHT
     diffuseColor.rgb*=mix(vec3(1.),contact,.36);
    #else
     vec3 heel=vec3(1.)-handRegion.y*vec3(.044,.096,.102);
     diffuseColor.rgb*=contact*heel;
    #endif
   `);
 };
 mesh.material=material;
 // In the view pass the world shadow map is read-only. Cast a small, soft
 // footprint from each moving fingertip instead of a second shadow pass.
 // The hand receives the matching cylinder or box in prop-local metres.
 if(teacher)return;
 return props=>{
  const tips=[rest[2],rest[5],rest[8],rest[11]];
  const atEye=tips.map(()=>new Vector3());
  function shade(source){
   // HUD-style displays, printed text and emitters use unlit materials.
   if(!source.isMeshStandardMaterial&&!source.isMeshPhongMaterial)return source;
   const held=source.clone();
   held.customProgramCacheKey=()=>source.customProgramCacheKey()+'-finger-contact';
   // A corridor start clones the geometry before the inventory finishes
   // loading. Refresh that copy once the source receives the real material.
   // Keep the fingertip shader and the view-only uniforms on this instance.
   let sourceVersion=source.version;
   held.onBeforeRender=(renderer,scene,camera)=>{
    if(sourceVersion!==source.version){
     held.copy(source);
     held.needsUpdate=true;
     sourceVersion=source.version;
    }
    for(let i=0;i<tips.length;i++){
     const {center,index}=tips[i];
     atEye[i].copy(center).applyMatrix4(mesh.skeleton.bones[index].matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    }
   };
   held.onBeforeCompile=function(shader,renderer){
    source.onBeforeCompile.call(this,shader,renderer);
    shader.uniforms.gripTips={value:atEye};
    shader.fragmentShader='uniform vec3 gripTips[4];\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float contact2=1.;
     for(int i=0;i<4;i++){
      vec3 d=gripTips[i]+vViewPosition;
      contact2=min(contact2,dot(d,d));
     }
     // Pad centres lie about 16 mm above the surface in the closed pose.
     float occlusion=1.-smoothstep(.013,.031,sqrt(contact2));
     outgoingLight*=1.-occlusion*vec3(.53,.59,.63);
     #include <opaque_fragment>
    `);
   };
   return held;
  }
  function bind(kind,prop){
   if(!prop||!Object.hasOwn(gripBounds,kind))return;
   const bounds=gripBounds[kind];
   if(bounds)contacts.push({prop,shape:new Vector4(...bounds)});
   prop.traverse(part=>{
    if(part.isMesh)part.material=Array.isArray(part.material)?part.material.map(shade):shade(part.material);
   });
  }
  for(const kind of Object.keys(props))bind(kind,props[kind]);
  return bind;
 };
}
