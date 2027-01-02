import {DORM_ROOMS,DORM_ROOM_BOUNDS} from './dorm-layout70.js?v=campus-299&rev=461';

// A single uniform for four separate circuits. Use the shaded point's
// world position, not the camera room. The same batched rail or skinned
// pupil may span two banks. A light cannot cross the partition or corridor.
const banks=[...DORM_ROOMS].sort((a,b)=>a.z-b.z||a.x-b.x);
const bits=banks.map(b=>1<<(b.id-1));
const f=x=>Number(x).toFixed(3);
const left=banks[0].x,right=banks[1].x,north=banks[0].z,south=banks[2].z;
const {maxZ,maxX,height}=DORM_ROOM_BOUNDS;
export function circuits(){
  const power={value:new Float32Array(4)},active={value:false};
  let last=0;
  function set(mask=0){
    mask&=15;
    if(last===mask)return;
    last=mask;active.value=!!mask;
    for(let i=0;i<4;i++)power.value[i]=mask&bits[i]?1:0;
  }
  // Character shaders keep the same hook across day and night. MeshBasicMaterial
  // has no vViewPosition, so only compile the lighting path for the night variant.
  function illuminate(shader,{floor=false,nightOnly=false}={}){
    shader.uniforms.dormPower=power;shader.uniforms.dormActive=active;
    const lamp=`
      if(dormActive){
        vec3 wpLight=cameraPosition-vViewPosition*mat3(viewMatrix);
        vec2 bankLight=step(vec2(${f((left+right)/2)},${f((north+south)/2)}),wpLight.xz);
        float power=mix(mix(dormPower.x,dormPower.y,bankLight.x),mix(dormPower.z,dormPower.w,bankLight.x),bankLight.y);
        vec2 local=wpLight.xz-mix(vec2(${f(left)},${f(north)}),vec2(${f(right)},${f(south)}),bankLight);
        local.x-=(2.*bankLight.x-1.)*${f(maxZ/2)};
        if(power>.5&&abs(local.x)<${f(maxZ/2+.013)}&&abs(local.y)<${f(maxX+.013)}&&wpLight.y<${f(height+.02)}){
          vec3 ray=vec3(-local.x,3.34-wpLight.y,1.03*sign(local.y)-local.y);
          float illumination=max(.0,dot(normal,mat3(viewMatrix)*normalize(ray+vec3(.0,.012,.0))));
          float pool=1./(1.+.083*dot(ray,ray));
          float upward=clamp(dot(normal,viewMatrix[1].xyz)*.5+.5,0.,1.);
          vec3 lamp=vec3(1.,.943,.836)*(.235+.073*upward+(.23+.87*illumination)*pool);
          lamp*=1.-.33*smoothstep(3.06,3.46,wpLight.y);
          lamp*=.72+.28*smoothstep(.01,.68,wpLight.y);
          ${floor?'lamp*=contact;':''}
          outgoingLight+=diffuseColor.rgb*lamp;
        }
      }`;
    const inject=nightOnly?'#ifdef CAMPUS_NIGHT\n'+lamp+'\n#endif':lamp;
    shader.fragmentShader='uniform bool dormActive; uniform vec4 dormPower;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',inject+'\n#include <opaque_fragment>');
  }
  function connect(m,{floor=false}={}){
    if(!(m.isMeshLambertMaterial||m.isMeshStandardMaterial||m.isMeshPhongMaterial))return;
    const setup=m.onBeforeCompile,key=m.customProgramCacheKey();
    m.onBeforeCompile=function(shader,renderer){
      setup.call(this,shader,renderer);
      illuminate(shader,{floor});
    };
    m.customProgramCacheKey=()=>key+'-room-switch439'+(floor?'-floor':'');
  }
  return {set,connect,illuminate};
}
