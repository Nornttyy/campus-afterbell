import {CanvasTexture,SRGBColorSpace} from './vendor/three.module.js';

// Features are painted in cheek coordinates on the head. The sclerae
// themselves come from the game's original student meshes.
export function workshopFace(role){
 const c=document.createElement('canvas');
 c.width=768;c.height=512;
 const ctx=c.getContext('2d'),ink='#2a1c22';
 function path(d,fill,stroke,width=1){
  const p=new Path2D(d);
  if(fill){ctx.fillStyle=fill;ctx.fill(p);}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p);}
 }
 const line=(d,w=2,color=ink)=>path(d,null,color,w);
 ctx.setTransform(2.4,0,0,2.56,384,204.8);
 ctx.lineCap='round';ctx.lineJoin='round';
 for(const side of [-1,1]){
  ctx.save();ctx.scale(side,1);
  if(role!=='glasses'){
   const wash=ctx.createRadialGradient(64,-1,32,64,-1,52);
   wash.addColorStop(0,'#ad5e455e');wash.addColorStop(1,'#ad5e4500');
   ctx.fillStyle=wash;ctx.fillRect(9,-55,110,110);
   if(role==='boy'){
    path('M22 -54 Q49 -75 99 -59 Q54 -63 25 -49 Z',ink);
    path('M43 45 Q74 52 95 33 Q80 56 51 50 Z',ink);
    line('M91 41 Q90 46 83 50 M30 -59 l-3 -4',1.7);
   }else if(role==='ponytail'){
    path('M20 -46 Q47 -52 100 -69 Q94 -60 53 -49 L26 -41 Z','#191928');
   }else{
    path('M25 -53 Q60 -76 98 -54 Q58 -70 29 -49 Z','#633c29');
    line('M99 -22 L110 -28 M102 -14 L114 -17',3,ink);
   }
  }else path('M5 38 q5 -1 7 3 l-6 0 Z','#57332e');
  ctx.restore();
 }
 if(role==='glasses'){
  path('M-44 66 Q-11 78 30 66 Q40 64 47 56 Q39 78 -6 76 Q-40 75 -44 66 Z','#432123');
  line('M-9 82 Q1 84 12 81',1.7,'#c78364');
 }else if(role==='boy'){
  line('M-37 66 Q-3 72 36 63',3.4);line('M-9 77 Q-1 78 9 76',2,'#875144');
 }else if(role==='ponytail'){
  path('M-30 68 Q2 58 30 68 Q10 65 -30 68','#33242c');
 }else{
  path('M-20 67 Q-6 56 0 60 Q7 56 20 67 Q-2 71 -20 67','#722e30');
  path('M-13 65 Q0 61 13 65 Q0 66 -13 65','#fffaf4');line('M-9 76 Q0 77 8 75',2.5,'#b96157');
 }
 const tex=new CanvasTexture(c);tex.colorSpace=SRGBColorSpace;tex.anisotropy=4;
 return tex;
}

export function paintWorkshopFace(material,atlas,{gaze,lids,ink}){
 const previous=material.onBeforeCompile;
 material.customProgramCacheKey=()=> 'workshop-student-face310';
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  Object.assign(shader.uniforms,{portrait310:{value:atlas},look310:gaze,close310:lids,ink310:ink});
  shader.vertexShader='varying vec2 head310; varying vec3 ray310; uniform vec2 look310;\n'+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   head310=uv;
   ray310=vec3(0.);
   if(uv.y>1.5){
    mat3 axes=mat3(modelViewMatrix);
    axes=mat3(normalize(axes[0]),normalize(axes[1]),normalize(axes[2]));
    vec3 anchor=vec3(64.*sign(position.x),776.,105.8+13.5*pow(abs(axes[0].z),6.));
    vec3 delta=position-anchor;
    delta.xy-=look310;
    ray310=vec3((axes*delta).xy,position.y-anchor.y);
   }`);
  shader.fragmentShader='varying vec2 head310; varying vec3 ray310; uniform sampler2D portrait310; uniform float close310,ink310;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(head310.y>1.5){
    float d=length(ray310.xy);
    float aa=max(.36,.55*fwidth(d));
    float pupil=1.-smoothstep(6.1-aa,6.1+aa,d);
    float crease=1.-smoothstep(1.,3.,abs(ray310.z));
    vec3 iris=mix(vec3(.93,.889,.875),vec3(.005,.003,.004),pupil);
    diffuseColor.rgb=mix(iris,mix(vec3(1.,.68,.47),vec3(.05,.02,.01),crease),close310);
   }else if(head310.y>0. && head310.y<1.){
    vec4 art=texture2D(portrait310,head310);
    diffuseColor.rgb=mix(diffuseColor.rgb,art.rgb,art.a);
   }
   if(head310.x>=0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.002,.002,.003),ink310);
  `);
 };
}
