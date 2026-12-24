import {MathUtils,Matrix4,Vector2,Vector3} from './vendor/three.module.js';
import {useCharacterBaseColor} from './character-materials.js?v=campus-300&rev=300';

// Coordinates on the original head, in Blender's modelling units. The pupil
// is inset behind the convex surface. Projecting from there gives the same
// parallax on a turning, skinned head and in a character portrait.
const eyes={
 boy:[64.25,10,6.025], glasses:[64.25,10,4.2],
 girl:[62.25,9,8.1], ponytail:[63,12,11.3]
};
// Units are the Blender pattern coordinates, stored separately from the
// bind pose so bending a wrist or folding the jacket cannot move a seam.
// Each panel retains its baked occlusion. Only filter the edge over a pixel.
function garmentShader(role){
 const boy=role==='boy',male=boy||role==='glasses';
 return `
  float panel300(float d){
    float aa=clamp(.55*fwidth(d),.45,4.);
    return smoothstep(-aa,aa,d);
  }
  vec3 uniform300(vec4 patternCoord){
    vec3 p=patternCoord.xyz*640.-vec3(320.,0.,128.);
    float x=abs(p.x),y=p.y,z=p.z;
    vec3 blue=${boy?'vec3(.0,.223,.701)':'vec3(.001,.289,.811)'};
    vec3 rib=${boy?'vec3(.001,.061,.326)':male?'vec3(.002,.091,.495)':'vec3(.002,.192,.616)'};
    vec3 white=${boy?'vec3(.672,.687,.716)':'vec3(.98,.971,.953)'};
    vec3 cloth;
    if(y<205.){
      vec3 sole=${boy?'vec3(.776,.761,.73)':'vec3(.964,.925,.91)'};
      vec3 shoe=${boy?'vec3(.61,.0075,.023)':male?'vec3(.716,.012,.025)':'vec3(.001,.25,.193)'};
      ${male?`
      float side=54.-z+.25*(y-13.);
      float top=y-59.;
      float corner=max(0.,14.-abs(top-side));
      float edge=max(top,side)+corner*corner/56.;
      shoe=mix(sole,shoe,panel300(edge));`:''}
      cloth=mix(sole,shoe,panel300(y-13.));
      cloth=mix(cloth,white,panel300(y-96.));
      cloth=mix(cloth,rib,panel300(y-107.));
      cloth=mix(cloth,blue,panel300(y-118.));
    }else{
      // One continuous yoke across the chest, back and sleeve.
      float front=smoothstep(1.,40.,z);
      float shoulder=${male?'554.-9.*smoothstep(69.,110.,x)':'mix(552.,505.+min(x,78.)*.62,front)'};
      float yoke=min(y-shoulder,176.-x+.10*z);
      cloth=mix(blue,white,panel300(yoke));
      cloth=mix(cloth,rib,panel300(x-287.));
      ${male?`
      // The side piping follows the shirt opening up to the collar.
      float w=79.-.069*max(y-380.,0.)-4.*(1.-smoothstep(340.,355.,y))
        -4.*smoothstep(590.,625.,y)-24.*smoothstep(620.,642.,y);
      float strip=x-w;
      vec3 piping=vec3(.007,.046,.232);
      vec3 shirt=mix(${boy?'vec3(.68,.672,.658)':'vec3(.911,.877,.844)'},piping,panel300(strip+2.2));
      float hem=341.5+.00038*x*x;
      cloth=mix(cloth,shirt,panel300(min(min(2.2-strip,y-hem),z-17.)));`:`
      cloth=mix(cloth,vec3(.801,.926,.935),panel300(min(min(2.-x,y-341.),z-17.)));`}
    }
    return cloth*patternCoord.w;
  }
 `;
}

// The frame, lens and eye are separate meshes. A milky pane should block
// the pupil from the front and still leave the side of the eye visible.
const paneMaterials=new WeakMap();
function schoolGlasses(source){
 let pane=paneMaterials.get(source);
 if(pane)return pane;
 pane=source.clone();
 pane.defaultAttributeValues=source.defaultAttributeValues;
 pane.transparent=false;pane.opacity=1;pane.depthWrite=true;
 pane.userData.sceneDaylight=true;
 pane.customProgramCacheKey=()=>source.customProgramCacheKey()+'-frosted-301';
 pane.onBeforeCompile=(shader,renderer)=>{
  source.onBeforeCompile(shader,renderer);
  const vary='varying vec2 paneUV;\n';
  shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   paneUV=uv-.5;`);
  shader.fragmentShader=vary+shader.fragmentShader.replace('#include <opaque_fragment>',`
   #ifdef CAMPUS_DAY_LIGHT
    // Use the room's daylight, window bounce and any actual sun occlusion.
    // Keep the two panes individually lit without a glow on dark floors.
    vec3 paneNormal=normalize(classroomNormalV);
    float key=dot(paneNormal,mat3(viewMatrix)*campusActorSunDir);
    float beam=sunVisibility*smoothstep(-.42,.86,key)*(1.-skyShare);
    vec3 frost=diffuseColor.rgb;
    vec3 light=skyLight+beam*daySunTint*vec3(.83,.78,.65);
    vec3 tint=actorWindowsOn?vec3(1.165,1.19,1.145):vec3(.895,.85,.737);
    float offset=paneUV.y-.43*paneUV.x+.12+.075*paneNormal.x;
    float spread=clamp(.65*fwidth(offset),.009,.08);
    float sheen=1.-smoothstep(.064-spread,.064+spread,abs(offset));
    float glint=1.-smoothstep(.018-spread,.018+spread,abs(offset+.138));
    float angle=smoothstep(.14,.90,abs(paneNormal.z));
    vec3 paneLight=frost*light*tint;
    paneLight+=light*(sheen*.061+glint*.018)*angle*(actorWindowsOn?1.:.38);
    outgoingLight=mix(outgoingLight,paneLight,.86);
   #endif
   #include <opaque_fragment>`);
 };
 paneMaterials.set(source,pane);
 return pane;
}

export function prepareCast300(model){
 useCharacterBaseColor(model);
 let head,castUnit,variant;
 const eyeOrigin=new Vector3();
 const gaze={value:new Vector2()},direction=new Vector3(),headSpace=new Matrix4();
 const lids={value:0},ink={value:0},owned=[];
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  if(!mesh.userData.cast300){
   if(mesh.name==='Lenses'){
    mesh.material=schoolGlasses(mesh.material);
    mesh.castShadow=false;
   }else mesh.material.userData.sceneDaylight=true;
   return;
  }
  const role=mesh.userData.cast300,eye=eyes[role],glasses=role==='glasses';
  variant=role;
  castUnit=mesh.userData.unitScale*(eye ? .00145 : role==='male' ? .00182 : .0018);
  const joint=mesh.skeleton.bones.findIndex(b=>b.name.endsWith('Head'));
  head={bone:mesh.skeleton.bones[joint],inverse:mesh.skeleton.boneInverses[joint]};
  // An actor owns its status uniforms but reuses geometry and the compiled program.
  const source=mesh.material,material=mesh.material=source.clone();
  owned.push(material);
  material.defaultAttributeValues={campusOcclusion:[0]};
  material.userData.sceneDaylight=true;
  material.customProgramCacheKey=()=>source.customProgramCacheKey()+'-cast300-'+role;
  material.onBeforeCompile=(shader,renderer)=>{
   source.onBeforeCompile(shader,renderer);
   shader.uniforms.castLids=lids;shader.uniforms.castInk=ink;
   shader.uniforms.castUnit={value:castUnit};shader.uniforms.castGaze=gaze;
   const vary=(eye?'varying vec4 pattern300;\n':'')+'varying vec2 faceMask300; varying vec2 pupilRay300; varying float eyelidY300;\n';
   shader.vertexShader=vary+(eye?'attribute vec4 _garment;\n':'')+'uniform float castUnit; uniform vec2 castGaze;\n'+shader.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
    faceMask300=uv;
    eyelidY300=position.y;
    pupilRay300=vec2(0.);
    ${eye?`
     pattern300=_garment;
     if(uv.y>.5){
      mat3 axes=mat3(modelViewMatrix*bindMatrixInverse*boneMatX*bindMatrix);
      axes=mat3(normalize(axes[0]),normalize(axes[1]),normalize(axes[2]));
      vec3 anchor=vec3(${eye[0].toFixed(3)}*sign(position.x),${(795+eye[1]).toFixed(3)},
       ${glasses?'117.5':'109.8'}+${glasses?'6.5':'13.5'}*pow(abs(axes[0].z),6.));
      vec3 delta=position/castUnit-anchor;
      delta.xy-=castGaze;
      pupilRay300=(axes*delta).xy;
      eyelidY300=delta.y;
     }`:`eyelidY300=position.y/castUnit-${role==='male'?'865.':'837.'};`}`);
   shader.fragmentShader=vary+(eye?garmentShader(role):'')+'uniform float castLids,castInk;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(faceMask300.y>.5){
     ${eye?`
     float d=length(pupilRay300);
     float aa=max(.36,.55*fwidth(d));
     float pupil=1.-smoothstep(${eye[2].toFixed(4)}-aa,${eye[2].toFixed(4)}+aa,d);
     diffuseColor.rgb=mix(vec3(.93,.889,.875),vec3(.005,.003,.004),pupil);`:''}
     float crease=1.-smoothstep(1.,3.,abs(eyelidY300));
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(1.,.68,.47),vec3(.05,.02,.01),crease),castLids);
    }
    ${eye?`
    if(pattern300.w>0.)diffuseColor.rgb=uniform300(pattern300);`:''}
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.002,.002,.003),max(0.,faceMask300.x)*castInk);`);
  };
 });
 return {
  eyes:{
   setGaze(yaw,pitch,target){
    gaze.value.set(0,0);
    if(!target||!head)return;
    // Transform the nib/page centre back to the head's unposed coordinates.
    head.bone.updateWorldMatrix(true,false);
    headSpace.multiplyMatrices(head.bone.matrixWorld,head.inverse).invert();
    direction.copy(target).applyMatrix4(headSpace).divideScalar(castUnit);
    direction.sub(eyeOrigin.set(0,795+eyes[variant][1],110)).normalize();
    gaze.value.set(direction.x,direction.y).multiplyScalar(variant==='glasses'?6:15);
   },
   diagnostics:()=>({enabled:!!head,inset:true,gaze:gaze.value.toArray()}),
   dispose(){gaze.value.set(0,0);}
  },
  update({stunned=false,inkLeft=0}={},dt=0,reset=false){
   const target=stunned?1:0;
   lids.value=reset?target:MathUtils.damp(lids.value,target,stunned?28:12,Math.max(0,dt));
   ink.value=MathUtils.smoothstep(Math.max(0,Number(inkLeft)||0),0,1.5);
  },
  diagnostics:()=>({closed:lids.value,ink:ink.value}),
  dispose(){for(const m of owned)m.dispose();owned.length=0;}
 };
}
